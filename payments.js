// Direct access to every level after the first: free once reached by playing, otherwise bought through PayPal (Orders v2).
//
// The browser is never trusted: it names a level, and everything else (price, buyer, what was paid) is decided or checked
// here. A level is unlocked only after PayPal itself says the money was captured, by one of two routes that may both
// arrive, in any order:
//   1. the buyer's browser asks us to capture the approved order
//   2. PayPal calls the webhook (also covers closed tabs, delayed payments, refunds and chargebacks)

const crypto = require('crypto');

// By key (see public/js/levels.js): the numbers may shift when scenes are added, a purchase must not
const LEVELS = {
  nursery: '3 A.M.', sunday: 'Sunday', shop: 'The Music Shop', wedding: 'The Wedding', ward: 'The Corridor',
  memory: 'The Quiet House', desert: 'Empty Battery', forest: 'The First Forest'
};
const PRICE = '4.99', CURRENCY = 'USD';

function readConfig(env) {
  const mode = env.PAYPAL_MODE === 'live' ? 'live' : 'sandbox';
  const config = {
    mode,
    clientId:  env.PAYPAL_CLIENT_ID || '',
    secret:    env.PAYPAL_CLIENT_SECRET || '',
    webhookId: env.PAYPAL_WEBHOOK_ID || '',
    api: mode === 'live' ? 'https://api-m.paypal.com' : env.PAYPAL_API_BASE || 'https://api-m.sandbox.paypal.com',
    seller:     env.SELLER_NAME || '',
    support:    env.SUPPORT_EMAIL || '',
    refundDays: Number(env.REFUND_DAYS) || 0,
    unlockAll:  mode !== 'live' && env.UNLOCK_ALL_LEVELS === '1' // for trying levels out while developing
  };
  config.enabled = Boolean(config.clientId && config.secret);

  // Real money: refuse to start half-configured rather than lose somebody's purchase
  if (mode === 'live') {
    const missing = ['PAYPAL_CLIENT_ID', 'PAYPAL_CLIENT_SECRET', 'PAYPAL_WEBHOOK_ID', 'SELLER_NAME', 'SUPPORT_EMAIL', 'REFUND_DAYS', 'SESSION_SECRET', 'BASE_URL',
      'DB_PATH' /* on a disk that survives deploys: purchases live in the database */].filter(name => !env[name]);
    if (missing.length) throw new Error(`PAYPAL_MODE=live also needs: ${missing.join(', ')} (see .env.example)`);
  }
  return config;
}

module.exports = function payments(app, db, requireAuth, env = process.env) {
  const config = readConfig(env);

  // status: created → completed | pending | denied; completed → refunded | reversed. Only 'completed' unlocks
  db.exec(`
    CREATE TABLE IF NOT EXISTS purchases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      level TEXT NOT NULL,
      mode TEXT NOT NULL,
      order_id TEXT NOT NULL UNIQUE,
      capture_id TEXT UNIQUE,
      amount TEXT NOT NULL,
      currency TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'created',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    -- Levels a player got to on their own feet
    CREATE TABLE IF NOT EXISTS reached (user_id INTEGER NOT NULL REFERENCES users(id), level TEXT NOT NULL, at DATETIME DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY (user_id, level));
    CREATE INDEX IF NOT EXISTS purchases_by_user ON purchases(user_id, mode, status);
    CREATE UNIQUE INDEX IF NOT EXISTS one_purchase_per_level ON purchases(user_id, level, mode) WHERE status = 'completed';
  `);
  // Before there were keys, levels 2-5 were stored by number
  for (const table of ['reached', 'purchases']) for (const [number, key] of [[2, 'nursery'], [3, 'sunday'], [4, 'shop'], [5, 'forest']])
    db.prepare(`UPDATE OR IGNORE ${table} SET level = ? WHERE level = ?`).run(key, number);

  const sql = {
    owned:     db.prepare(`SELECT level FROM purchases WHERE user_id = ? AND mode = ? AND status = 'completed' ORDER BY level`),
    reached:   db.prepare('SELECT level FROM reached WHERE user_id = ?'),
    reach:     db.prepare('INSERT OR IGNORE INTO reached (user_id, level) VALUES (?, ?)'),
    byOrder:   db.prepare('SELECT * FROM purchases WHERE order_id = ? AND mode = ?'),
    byCapture: db.prepare('SELECT * FROM purchases WHERE capture_id = ? AND mode = ?'),
    add:       db.prepare('INSERT INTO purchases (user_id, level, mode, order_id, amount, currency) VALUES (?, ?, ?, ?, ?, ?)'),
    set:       db.prepare('UPDATE purchases SET status = ?, capture_id = COALESCE(?, capture_id), updated_at = CURRENT_TIMESTAMP WHERE id = ?'),
    waiting:   db.prepare(`SELECT 1 FROM purchases WHERE user_id = ? AND level = ? AND mode = ? AND status = 'pending'`),
    recent:    db.prepare(`SELECT COUNT(*) AS n FROM purchases WHERE user_id = ? AND created_at > datetime('now', '-1 hour')`)
  };
  // Every level this player may start directly: bought, or reached by playing
  const openLevels = userId => config.unlockAll ? Object.keys(LEVELS)
    : [...new Set([...sql.owned.all(userId, config.mode), ...sql.reached.all(userId)].map(row => row.level))].filter(level => LEVELS[level]);

  // ===== PAYPAL =====
  let token = null;
  async function accessToken() {
    if (token && Date.now() < token.until) return token.value;
    const res = await fetch(`${config.api}/v1/oauth2/token`, {
      method: 'POST',
      headers: { Authorization: 'Basic ' + Buffer.from(`${config.clientId}:${config.secret}`).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'grant_type=client_credentials',
      signal: AbortSignal.timeout(15000)
    });
    if (!res.ok) throw new Error(`PayPal refused the credentials (${res.status}). Are they for ${config.mode} mode?`);
    const data = await res.json();
    token = { value: data.access_token, until: Date.now() + (data.expires_in - 120) * 1000 };
    return token.value;
  }

  // body: an object, or a ready JSON string. requestId makes a repeated call harmless
  async function paypal(method, path, body, requestId) {
    const res = await fetch(config.api + path, {
      method,
      headers: { Authorization: `Bearer ${await accessToken()}`, 'Content-Type': 'application/json', Prefer: 'return=representation', ...(requestId && { 'PayPal-Request-Id': requestId }) },
      body: typeof body === 'object' ? JSON.stringify(body) : body,
      signal: AbortSignal.timeout(30000)
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) return data;
    const issue = data.details?.[0]?.issue || data.name || 'UNKNOWN';
    throw Object.assign(new Error(`PayPal ${method} ${path}: ${res.status} ${issue} (debug id ${data.debug_id || 'none'})`), { issue, status: res.status });
  }

  // ===== SETTLING: the only code that unlocks a level =====
  const STATUS = { COMPLETED: 'completed', PARTIALLY_REFUNDED: 'completed', PENDING: 'pending', DECLINED: 'denied', FAILED: 'denied', REFUNDED: 'refunded' };

  // Brings a purchase in line with what PayPal says about its capture. Safe to call any number of times
  function settle(purchase, capture) {
    const paid = capture.amount || {};
    if (paid.value !== purchase.amount || paid.currency_code !== purchase.currency || (capture.custom_id && capture.custom_id !== `${purchase.user_id}:${purchase.level}`)) {
      console.error(`[payments] MISMATCH on order ${purchase.order_id}, not unlocking. Check it in PayPal`);
      return purchase.status;
    }
    const now = sql.byOrder.get(purchase.order_id, config.mode).status, next = STATUS[capture.status];
    // Once money has gone back, a late "completed" message must not unlock again
    if (!next || next === now || now === 'refunded' || now === 'reversed' || now === 'duplicate') return now;
    try {
      sql.set.run(next, capture.id, purchase.id);
    } catch (err) {
      if (!String(err.message).includes('UNIQUE')) throw err;
      // Paid twice for one level (two tabs at the same moment): give the second payment back
      sql.set.run('duplicate', capture.id, purchase.id);
      paypal('POST', `/v2/payments/captures/${capture.id}/refund`, {}, `dup-${purchase.order_id}`)
        .then(() => console.log(`[payments] refunded duplicate order ${purchase.order_id}`))
        .catch(e => console.error(`[payments] REFUND BY HAND, duplicate order ${purchase.order_id}:`, e.message));
      return 'completed'; // the level is theirs, through the first payment
    }
    console.log(`[payments] order ${purchase.order_id} (level ${purchase.level}): ${now} → ${next}`);
    return next;
  }

  async function captureOrder(purchase) {
    let order;
    try {
      order = await paypal('POST', `/v2/checkout/orders/${purchase.order_id}/capture`, {}, `cap-${purchase.order_id}`);
    } catch (err) {
      if (err.issue !== 'ORDER_ALREADY_CAPTURED') throw err;
      order = await paypal('GET', `/v2/checkout/orders/${purchase.order_id}`);
    }
    const capture = order.purchase_units?.[0]?.payments?.captures?.[0];
    if (!capture) throw new Error(`no capture on order ${purchase.order_id}`);
    return settle(purchase, capture);
  }

  // ===== API =====
  const fail = (res, status, code, error) => res.status(status).json({ code, error });

  // What is for sale, and which levels are open to the signed-in player
  app.get('/api/shop', (req, res) => {
    res.set('Cache-Control', 'no-store').json({
      enabled: config.enabled, mode: config.mode, clientId: config.clientId, price: PRICE, currency: CURRENCY,
      seller: config.seller, support: config.support, refundDays: config.refundDays,
      open: req.session.userId ? openLevels(req.session.userId) : []
    });
  });

  // The player got to a level by running there. The browser reports it, and is believed: the game runs there anyway
  app.post('/api/shop/reached', requireAuth, (req, res) => {
    const level = String(req.body?.level);
    if (!Object.hasOwn(LEVELS, level)) return fail(res, 400, 'level', 'No such level.');
    sql.reach.run(req.session.userId, level);
    res.json({ open: openLevels(req.session.userId) });
  });

  app.post('/api/shop/orders', requireAuth, async (req, res) => {
    const level = String(req.body?.level), userId = req.session.userId;
    if (!config.enabled) return fail(res, 503, 'off', 'Payments are not set up yet.');
    if (!Object.hasOwn(LEVELS, level)) return fail(res, 400, 'level', 'No such level.');
    if (openLevels(userId).includes(level)) return fail(res, 409, 'open', 'This level is already open to you.');
    if (sql.waiting.get(userId, level, config.mode)) return fail(res, 409, 'pending', 'PayPal is still processing your payment for this level. It will unlock by itself.');
    if (sql.recent.get(userId).n >= 30) return fail(res, 429, 'slow', 'Too many attempts. Please try again in an hour.');
    const money = { currency_code: CURRENCY, value: PRICE };
    try {
      const order = await paypal('POST', '/v2/checkout/orders', {
        intent: 'CAPTURE',
        purchase_units: [{
          reference_id: level,
          custom_id: `${userId}:${level}`,
          description: `Survival to 21s: direct access to “${LEVELS[level]}”`,
          amount: { ...money, breakdown: { item_total: money } },
          items: [{ name: LEVELS[level], quantity: '1', unit_amount: money, category: 'DIGITAL_GOODS' }]
        }],
        application_context: { shipping_preference: 'NO_SHIPPING', user_action: 'PAY_NOW', ...(config.seller && { brand_name: config.seller }) }
      }, crypto.randomUUID());
      sql.add.run(userId, level, config.mode, order.id, PRICE, CURRENCY);
      res.json({ id: order.id });
    } catch (err) {
      console.error('[payments]', err.message);
      fail(res, 502, 'paypal', 'PayPal could not be reached. You have not been charged.');
    }
  });

  app.post('/api/shop/orders/:id/capture', requireAuth, async (req, res) => {
    const purchase = sql.byOrder.get(req.params.id, config.mode), userId = req.session.userId;
    if (!purchase || purchase.user_id !== userId) return fail(res, 404, 'order', 'No such order.');
    try {
      let { status } = purchase;
      if (status === 'created') {
        if (openLevels(userId).includes(purchase.level)) return fail(res, 409, 'open', 'This level is already open to you. You have not been charged.');
        status = await captureOrder(purchase);
      }
      res.json({ status, level: purchase.level, open: openLevels(userId) });
    } catch (err) {
      console.error('[payments]', err.message);
      await new Promise(done => setTimeout(done, 1500)); // the webhook may be settling this very order
      if (purchase && sql.byOrder.get(purchase.order_id, config.mode).status === 'completed') return res.json({ status: 'completed', level: purchase.level, open: openLevels(userId) });
      if (err.issue === 'INSTRUMENT_DECLINED') return fail(res, 402, 'declined', 'The payment was declined. Please try another way to pay.');
      if (err.issue === 'ORDER_NOT_APPROVED') return fail(res, 409, 'approval', 'The payment was not approved.');
      fail(res, 502, 'unsure', 'We could not confirm the payment yet. If you were charged, the level will unlock by itself within a few minutes.');
    }
  });

  // ===== WEBHOOK =====
  // PayPal signs its messages; asking PayPal to check the signature keeps anybody else from unlocking levels.
  // The event goes back byte for byte, because the signature covers the original text
  async function isGenuine(req) {
    const h = name => req.get(name) || '';
    const proof = { auth_algo: h('paypal-auth-algo'), cert_url: h('paypal-cert-url'), transmission_id: h('paypal-transmission-id'), transmission_sig: h('paypal-transmission-sig'), transmission_time: h('paypal-transmission-time'), webhook_id: config.webhookId };
    if (Object.values(proof).some(value => !value)) return false;
    const body = `${JSON.stringify(proof).slice(0, -1)},"webhook_event":${req.rawBody.toString('utf8')}}`;
    return (await paypal('POST', '/v1/notifications/verify-webhook-signature', body)).verification_status === 'SUCCESS';
  }

  app.post('/api/shop/webhook', async (req, res) => {
    if (!config.enabled || !config.webhookId) return res.sendStatus(503);
    try {
      if (!await isGenuine(req)) { console.warn('[payments] webhook with a bad signature ignored'); return res.sendStatus(400); }
      const { event_type: type, resource = {} } = req.body;

      if (type === 'CHECKOUT.ORDER.APPROVED') { // approved, but the buyer's browser never came back to us
        const purchase = sql.byOrder.get(resource.id, config.mode);
        if (purchase?.status === 'created' && !openLevels(purchase.user_id).includes(purchase.level)) await captureOrder(purchase);
      } else if (type?.startsWith('PAYMENT.CAPTURE.')) {
        // Refund events carry the refund; the capture they belong to is linked as "up"
        const up = resource.links?.find(link => link.rel === 'up')?.href.match(/\/captures\/([A-Z0-9]+)/i)?.[1];
        const captureId = type === 'PAYMENT.CAPTURE.REFUNDED' || type === 'PAYMENT.CAPTURE.REVERSED' ? up || resource.id : resource.id;
        const purchase = sql.byCapture.get(captureId, config.mode) || sql.byOrder.get(resource.supplementary_data?.related_ids?.order_id || '', config.mode);
        if (purchase && type === 'PAYMENT.CAPTURE.REVERSED') { // chargeback
          sql.set.run('reversed', captureId, purchase.id);
          console.log(`[payments] order ${purchase.order_id}: reversed`);
        } else if (purchase) settle(purchase, await paypal('GET', `/v2/payments/captures/${purchase.capture_id || captureId}`)); // the current state, not the message's
      }
      res.sendStatus(200);
    } catch (err) {
      console.error('[payments] webhook:', err.message);
      res.sendStatus(500); // PayPal will send it again
    }
  });

  console.log(`[payments] PayPal ${config.mode}: ${config.enabled ? 'on' : 'off (no credentials)'}${config.enabled && !config.webhookId ? ', no webhook' : ''}${config.unlockAll ? ', all levels unlocked' : ''}`);
};
