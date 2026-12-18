// Starting a level directly: free once you got there on your own feet, otherwise for sale. This is the shortcut.
// Shows the offer and opens PayPal (JavaScript SDK v6). What is open, and what it costs, comes from the server.

const Shop = {
    state: { enabled: false, open: [] },
    sdk: null,       // promise of PayPal's SDK instance, loaded the first time an offer is opened
    open_: null,     // { level, busy } while the dialog is up; busy: 'paypal' (its window is open) or 'confirming'

    async load() {
        try { this.state = await (await fetch('/api/shop')).json(); }
        catch { this.state = { enabled: false, open: [] }; }
        return this.state;
    },

    // Levels go by number in the game, and by key on the server
    isOpenLevel(level) { return level === 1 || this.state.open.includes(LEVELS[level].key) || Progress.has('reached', LEVELS[level].key); },

    // Reached by playing: from now on this level can be started directly, for free
    async reached(level, attempt = 0) {
        const { key } = LEVELS[level];
        if (!this.state.open.includes(key)) this.state.open.push(key);
        Progress.add('reached', key);
        if (!currentUser) return; // a guest's levels move into the account on signing in
        try { this.state.open = (await this.api('/api/shop/reached', { level: key })).open; }
        catch (err) { if (!err.status && attempt < 5) setTimeout(() => this.reached(level, attempt + 1), 4000); }
    },

    get isOpen() { return !!this.open_; },
    get price() { return `$${this.state.price || '4.99'}`; },
    get lock() { return this.state.enabled ? this.price : '🔒'; },

    // Resolves to true once the level may be started, false if the player closed the dialog
    async offer(level) {
        if (this.isOpenLevel(level)) return true;
        if (this.open_) return false;
        const el = id => document.getElementById(id), { state } = this, theme = LEVELS[level];
        return new Promise(resolve => {
            const back = document.activeElement;
            const close = result => {
                if (this.open_?.busy === 'confirming') return; // money is moving: stay until we know
                this.open_ = null;
                el('shop').hidden = true;
                document.removeEventListener('keydown', keys, true);
                back?.focus?.();
                resolve(result);
            };
            const keys = e => { // the menus underneath must not react
                e.stopPropagation();
                if (e.key === 'Escape') { e.preventDefault(); close(false); }
                if (e.key !== 'Tab') return;
                const stops = [...el('shopBox').querySelectorAll('button, a, input, paypal-button, paypal-basic-card-button')].filter(node => node.offsetParent && !node.disabled), edge = e.shiftKey ? stops[0] : stops.at(-1);
                if (document.activeElement === edge) { e.preventDefault(); (e.shiftKey ? stops.at(-1) : stops[0]).focus(); }
            };
            this.open_ = { level, busy: false };
            el('shopLevel').textContent = `Level ${level}`;
            el('shopName').textContent = theme.name;
            el('shopPitch').textContent = theme.pitch;
            el('shopBox').dataset.level = level;
            el('shopPrice').textContent = `${this.price} ${state.currency || 'USD'}`;
            el('shopTest').hidden = !state.enabled || state.mode === 'live';
            el('shopTerms').textContent = state.refundDays ? `One payment, yours for good on this account. Refunds on request within ${state.refundDays} days.` : 'One payment, yours for good on this account.';
            el('shopClose').onclick = el('shopFree').onclick = () => close(false);
            el('shopPlay').onclick = () => close(true);
            el('shopPlay').hidden = true;
            const guest = state.enabled && !currentUser; // a purchase needs an account to belong to
            el('shopSignIn').hidden = !guest;
            el('shopSignIn').onclick = () => { close(false); Results.close(); showAuthScreen(); };
            el('shopPay').hidden = el('shopLegal').hidden = !state.enabled; // no price where nothing can be bought
            el('shopFree').hidden = false;
            el('shop').hidden = false;
            document.addEventListener('keydown', keys, true);
            el('shopClose').focus();
            this.say('');
            if (guest) { this.hideButtons(); this.say('Sign in first, so the level stays yours.'); }
            else if (state.enabled) this.showButtons();
            else { this.hideButtons(); this.say('This scene opens once you get there on your own feet. Then it stays open, free.'); }
        });
    },

    say(text, kind = '') {
        const status = document.getElementById('shopStatus');
        status.textContent = text;
        status.className = kind;
    },

    busy(on) {
        if (this.open_) this.open_.busy = on;
        document.getElementById('shopBox').classList.toggle('busy', !!on);
    },

    hideButtons() { for (const id of ['shopPaypal', 'shopCardBox']) document.getElementById(id).hidden = true; },

    loadSdk() {
        return this.sdk ??= new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.async = true;
            script.src = `https://www.${this.state.mode === 'live' ? '' : 'sandbox.'}paypal.com/web-sdk/v6/core`;
            script.onload = () => window.paypal.createInstance({ clientId: this.state.clientId, components: ['paypal-payments', 'paypal-guest-payments'], pageType: 'checkout' }).then(resolve, reject);
            script.onerror = () => reject(new Error('PayPal did not load'));
            document.head.append(script);
        }).catch(err => { this.sdk = null; throw err; });
    },

    async showButtons() {
        const { level } = this.open_, paypalButton = document.getElementById('shopPaypal'), cardBox = document.getElementById('shopCardBox');
        this.hideButtons();
        this.say('Loading PayPal…');
        try {
            const sdk = await this.loadSdk();
            const methods = await sdk.findEligibleMethods({ currencyCode: this.state.currency });
            if (this.open_?.level !== level) return;

            const callbacks = {
                onApprove: ({ orderId }) => this.capture(orderId),
                onCancel: () => { this.busy(false); this.say('Cancelled. You have not been charged.'); },
                onError: err => { console.warn('PayPal:', err); this.busy(false); this.say(this.failure || 'Something went wrong at PayPal. You have not been charged.', 'bad'); }
            };
            // start() has to run inside the click itself, or the browser blocks PayPal's window: hence createOrder() as a promise
            const start = session => {
                if (this.open_?.busy) return;
                this.failure = '';
                this.busy('paypal');
                this.say('Waiting for PayPal…');
                session.start({ presentationMode: 'auto' }, this.createOrder(level)).catch(callbacks.onError);
            };
            if (methods.isEligible('paypal')) {
                const session = sdk.createPayPalOneTimePaymentSession(callbacks);
                paypalButton.onclick = () => start(session);
                paypalButton.hidden = false;
            }
            // Pay by card without a PayPal account, where PayPal offers that
            try {
                const session = await sdk.createPayPalGuestOneTimePaymentSession({ ...callbacks, onWarn: warning => console.warn('PayPal:', warning) });
                document.getElementById('shopCard').onclick = () => start(session);
                cardBox.hidden = false;
            } catch (err) { console.warn('PayPal card payments unavailable:', err); }
            this.say(paypalButton.hidden && cardBox.hidden ? 'PayPal has no way to pay for your country here.' : '');
        } catch (err) {
            console.warn('PayPal:', err);
            this.say('PayPal could not be loaded. An ad blocker may be in the way.', 'bad');
        }
    },

    async api(path, body) {
        const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw Object.assign(new Error(data.error || 'Server error'), { code: data.code, status: res.status });
        return data;
    },

    async createOrder(level) {
        try { return { orderId: (await this.api('/api/shop/orders', { level: LEVELS[level].key })).id }; }
        catch (err) {
            this.failure = err.status === 401 ? 'Please sign in again first.' : err.message;
            if (err.code === 'open') this.load().then(() => this.isOpenLevel(level) && this.unlocked(level));
            throw err;
        }
    },

    async capture(orderId, attempt = 0) {
        this.busy('confirming');
        this.say('Confirming your payment…');
        try {
            const { status, level: key, open } = await this.api(`/api/shop/orders/${encodeURIComponent(orderId)}/capture`);
            this.state.open = open;
            this.busy(false);
            if (status === 'completed') this.unlocked(+Object.keys(LEVELS).find(n => LEVELS[n].key === key));
            else if (status === 'pending') this.say('PayPal is still processing the payment. The level unlocks by itself when it is done.');
            else this.say('The payment did not go through. Please try another way to pay.', 'bad');
        } catch (err) {
            if (!err.status && attempt < 3) { await new Promise(done => setTimeout(done, 1500)); return this.capture(orderId, attempt + 1); } // our connection dropped, not the payment
            this.busy(false);
            this.say(err.status ? err.message : 'We lost the connection. If you were charged, the level will unlock by itself within a few minutes.', 'bad');
        }
    },

    unlocked(level) {
        document.dispatchEvent(new Event('shop:changed'));
        if (this.open_?.level !== level) return; // closed in the meantime; the lobby shows it anyway
        this.busy(false);
        this.hideButtons();
        for (const id of ['shopPay', 'shopFree']) document.getElementById(id).hidden = true;
        document.getElementById('shopPlay').hidden = false;
        document.getElementById('shopPlay').focus();
        this.say('Thank you! This level is yours.', 'good');
    }
};
