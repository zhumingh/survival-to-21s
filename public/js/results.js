// After a run: what happened, how near it was, and one key to go again. Everything else waits below the fold.
// Reads the state game.js leaves behind when a run ends; `r` is what endGame() worked out.

const Results = {
    panel: null, overlay: null,

    show(r) {
        this.close();
        this.r = r;
        this.overlay = Object.assign(document.createElement('div'), { className: 'go-overlay' });
        const panel = this.panel = Object.assign(document.createElement('div'), { className: 'go-panel' });
        // Try this scene again; where that isn't possible, from the start
        this.from = run.kind !== 'story' || Shop.isOpenLevel(level) ? level : 1;
        this.plan = run.kind === 'story' ? null : { kind: run.kind, rule: run.rule, seed: run.seed, ease: run.ease, day: run.day, rival: run.rival };
        const { livedMs, finalMs } = r, story = run.kind === 'story', aiMsTotal = finalMs - livedMs;

        panel.innerHTML = `
            <div class="go-title">${story ? theme.over : ending ? 'WHAT A RUN' : theme.over}</div>
            <div class="go-cause"><b>${theme.cause}</b> ${r.cause}</div>
            <div class="go-time" id="goTimeCounter">0.00s</div>
            ${this.way()}
            <div class="go-hook">${this.hook()}</div>
            ${story ? this.starRow() : ''}
            <div id="goBoard" class="go-board"></div>
            ${aiMsTotal > 0 ? `<div class="go-lives">
                <div class="go-lives-bar"><i style="width:${100 * livedMs / (finalMs || 1)}%"></i></div>
                <div><span>Seconds you lived</span><b>${(livedMs / 1000).toFixed(2)}</b></div>
                <div class="ai"><span>Seconds AI lived for you</span><b>${(aiMsTotal / 1000).toFixed(2)}</b></div>
            </div>` : ''}
            ${story && endingLine ? `<p class="go-ending">${endingLine}</p>` : ''}
            ${brought.map(n => `<button class="go-home" data-level="${n}">${LEVELS[n].keep.icon} <span>You brought home: <b>${LEVELS[n].keep.name}</b></span></button>`).join('')}
            ${opened.length ? `<div class="go-open">Open to you from now on: ${opened.join(', ')}</div>` : ''}
            ${notOpened ? `<div class="go-open">AI ran part of the way, so ${notOpened} isn’t open to you yet. Get there yourself and it stays open, free.</div>` : ''}
            <button class="go-again" id="goRestart" disabled>${story && this.from !== level ? 'Start again' : 'Try again'} <kbd>Enter</kbd></button>
            <div class="go-actions">
                ${story && level > 1 && this.from !== level ? `<button class="go-lb-btn go-level-btn" id="goOffer">Continue from ${level} · ${theme.name} ${Shop.lock}</button>` : ''}
                ${r.aiRan || localOnly || r.ghost.length < 8 ? '' : `<button class="go-lb-btn" id="goRace">Challenge a friend</button>`}
                <button class="go-lb-btn" id="goCard">Picture</button>
                <button class="go-lb-btn" id="goMenu">Menu</button>
            </div>
            <div id="goSaid" class="go-said" role="status"></div>
            ${story && !currentUser && (scenesDone.length || Progress.allStars > 1) ? '<button class="link-btn" id="goSignIn">Your progress lives in this browser. Sign in to keep it everywhere</button>' : ''}
            <details class="go-more"><summary>More about this run</summary>
                <div id="goPathCanvas"></div>
                <div class="go-stats">${[['Peak heart rate', `♥ ${Math.round(Heart.peak)}`], ['Best ever', `${highScore}s`], ['Best combo', `×${bestCombo}`], ['Enemies dodged', enemiesDodged],
                    ['Closest call', `${closestCall < 1 ? '&lt;1' : Math.round(closestCall)}px`], ['Nerve points', nerve.toLocaleString()]]
                    .map(([label, value]) => `<div class="go-stat"><div class="go-stat-label">${label}</div><div class="go-stat-value">${value}</div></div>`).join('')}</div>
                <div class="go-badges">${[...scenesDone.map(name => `✓ ${name.toUpperCase()}`), clutchSaves && `🫀 CLUTCH ×${clutchSaves}`, bowled && `☕ ${bowled} BOWLED OVER`, weeksSurvived && `🎉 SAW FRIDAY ×${weeksSurvived}`]
                    .filter(Boolean).map(text => `<span class="go-badge">${text}</span>`).join('')}</div>
                <button class="go-lb-btn" id="goLeaderboard">Leaderboard</button>
            </details>`;
        document.body.append(this.overlay, panel);

        const on = (id, what) => panel.querySelector('#' + id)?.addEventListener('click', what);
        on('goRestart', () => this.again());
        on('goOffer', async () => { if (await Shop.offer(level)) { this.from = level; this.again(); } });
        on('goMenu', () => { this.close(); showLobby(); });
        on('goRace', e => this.race(e.currentTarget));
        on('goCard', () => this.savePicture());
        on('goLeaderboard', showLeaderboard);
        on('goSignIn', () => { this.close(); showAuthScreen(); });
        for (const button of panel.querySelectorAll('.go-home')) button.addEventListener('click', () => { this.close(); showHome(+button.dataset.level); });
        panel.querySelector('details').addEventListener('toggle', e => { const box = panel.querySelector('#goPathCanvas'); if (e.target.open && !box.firstChild) drawPathInPanel(box); });

        this.countUp(panel.querySelector('#goTimeCounter'), story ? finalMs : r.inLevel);
        if (run.kind === 'daily') this.ranking(r);

        // Almost at once ("one more go"), but not on a key still held from the run
        this.timer = setTimeout(() => {
            panel.querySelector('#goRestart').disabled = false;
            this.keys = e => {
                if (e.repeat || (e.key !== 'Enter' && e.key !== ' ') || Shop.isOpen || document.getElementById('leaderboardOverlay').style.display === 'flex') return;
                if (e.target.closest?.('button, a, summary, input') && e.target.id !== 'goRestart') return; // that control has the focus
                e.preventDefault();
                this.again();
            };
            document.addEventListener('keydown', this.keys);
        }, 550);
    },

    again() {
        const { from, plan } = this;
        this.close();
        // Whoever is just ahead may have changed with this run
        startGame(from, plan?.kind === 'daily' ? { ...plan, rival: Daily.state?.day === plan.day ? Daily.state.rival : plan.rival } : plan);
    },

    close() {
        clearTimeout(this.timer);
        document.removeEventListener('keydown', this.keys);
        this.panel?.remove();
        this.overlay?.remove();
        this.panel = this.overlay = null;
    },

    // How far it still was, as a path with a house at its end
    way() {
        const { rival } = run, scale = rival ? Math.max(rival.ms, this.r.inLevel, 1) * 1.04 : theme.goal, at = Math.min(100, 100 * this.r.inLevel / scale);
        return `<div class="go-way${ending && !rival ? ' home' : ''}"><i style="width:${at}%"></i>${rival ? `<s style="left:${100 * rival.ms / scale}%" title="${rival.name}"></s>` : ''}<em style="left:${at}%">${playerFace === '💀' ? '💀' : '😴'}</em>${rival ? '' : '<b>🏠</b>'}</div>`;
    },

    hook() {
        const { short, record, livedMs, finalMs, inLevel } = this.r, { rival } = run;
        if (rival) {
            const by = (inLevel - rival.ms) / 1000;
            return by > 0 ? `You outlasted ${rival.name} by ${by.toFixed(1)}s.` : `${rival.name} held on ${(-by).toFixed(1)}s longer.`;
        }
        if (endingLine && finalMs - livedMs > finalMs * 0.1) return `${Math.floor(finalMs / 1000)} seconds passed. How many were yours?`;
        if (short.goal > 0 && short.goal < 6) return `Home was only ${short.goal.toFixed(1)} seconds away.`;
        if (record) return '🏆 New personal best!';
        if (run.kind === 'story' && short.best > 0 && short.best < 3) return `Only ${short.best.toFixed(1)}s off your best.`;
        if (short.goal > 0) return `Home was ${short.goal.toFixed(1)} seconds away.`;
        return run.kind === 'story' ? 'You have seen it all. And still you run.' : 'You made it home, and kept going.';
    },

    starRow() {
        const bits = Progress.data.stars[theme.key] || 0, quest = questLine(), alone = theme.offline ? 'Without your last chance' : 'Without a second of AI';
        const rows = [[STAR.there, `Hold on for ${theme.goal / 1000}s`, ''], [STAR.alone, alone, ''], [STAR.quest, theme.quest.text, theme.quest.none ? '' : quest.progress]];
        return `<ul class="go-stars">${rows.map(([bit, text, progress]) => `<li class="${bits & bit ? 'got' : ''}${freshStars & bit ? ' fresh' : ''}"><b>${bits & bit ? '★' : '☆'}</b> ${text}${bits & bit ? '' : ` <small>${progress}</small>`}</li>`).join('')}</ul>`;
    },

    // Today's run: your place among everybody, and who is next
    async ranking(r) {
        const board = this.panel.querySelector('#goBoard'), { panel } = this;
        board.textContent = 'Finding your place…';
        Progress.add('days', run.day);
        const state = await Daily.finish(run.day, r.inLevel, r.ghost);
        if (this.panel !== panel) return;
        if (!state) { board.textContent = 'The ranking can’t be reached right now.'; return; }
        const place = state.me ? `#${state.me.rank} of ${state.players} today` : `That is place #${state.would} today`;
        board.innerHTML = `<b>${place}</b><span>${state.me ? (state.rival ? `${state.rival.name} is ${state.rival.ms - state.me.ms < 100 ? "a blink" : `${((state.rival.ms - state.me.ms) / 1000).toFixed(1)}s`} ahead. Run again and you run beside them.` : 'Nobody is ahead of you.') : 'Sign in, and your next run takes it.'}</span>`;
        this.place = state.me?.rank;
    },

    countUp(el, total) {
        const start = performance.now(), length = REDUCED_MOTION ? 1 : 900;
        (function tick(now) {
            const p = Math.max(0, Math.min(1, (now - start) / length));
            el.textContent = fmtScore(Math.round(total * p));
            if (p < 1) requestAnimationFrame(tick);
        })(start);
    },

    say(text) { const el = this.panel?.querySelector('#goSaid'); if (el) el.textContent = text; },

    async race(button) {
        button.disabled = true;
        const { r } = this, link = await Race.create({ ...run, level }, Math.min(r.inLevel, 599000), r.ghost);
        button.disabled = false;
        if (!link) return this.say('That didn’t work. Please try again in a minute.');
        Track.event('link', { level: theme.key, kind: run.kind, ms: r.inLevel });
        const text = `I held on for ${(r.inLevel / 1000).toFixed(1)}s in ${theme.name}. Run beside my shadow:`;
        if (TOUCH && navigator.share) { try { await navigator.share({ text, url: link }); return; } catch (err) { if (err.name === 'AbortError') return; } }
        try { await navigator.clipboard.writeText(`${text} ${link}`); this.say('Link copied. Whoever opens it runs beside your shadow.'); }
        catch { this.say(''); const said = this.panel?.querySelector('#goSaid'); if (said) said.append(Object.assign(document.createElement('input'), { value: link, readOnly: true, onfocus() { this.select(); } })); }
    },

    async savePicture() {
        Track.event('share', { level: theme.key, kind: run.kind, ms: this.r.inLevel });
        await keepPicture(await this.picture(), `survival-to-21s-${(this.r.inLevel / 1000).toFixed(1)}s.jpg`, text => this.say(text));
    },

    // 1080 × 1350: the last moment of the run, the time, and why it ended
    async picture() {
        await Promise.all(['700 200px Fredoka', '500 40px Fredoka'].map(font => document.fonts.load(font)));
        const W = 1080, H = 1350, canvas = Object.assign(document.createElement('canvas'), { width: W, height: H }), c = canvas.getContext('2d');
        c.fillStyle = '#0d0d22';
        c.fillRect(0, 0, W, H);
        const view = window.View3D;
        if (view) {
            view.render(); // the drawing buffer is only readable right after a frame
            const from = view.renderer.domElement, scale = Math.max(W / from.width, 900 / from.height), at = view.project(view.me.x, view.me.y, 20);
            const w = from.width * scale, h = from.height * scale, x = Math.max(W - w, Math.min(0, W / 2 - at.x / view.W * w)), y = Math.max(900 - h, Math.min(0, 430 - at.y / view.H * h));
            c.drawImage(from, x, y, w, h);
        }
        c.fillRect(0, 900, W, H - 900); // a tall phone's picture reaches further down
        const shade = c.createLinearGradient(0, 480, 0, 900);
        shade.addColorStop(0, 'rgba(13,13,34,0)'); shade.addColorStop(1, '#0d0d22');
        c.fillStyle = shade;
        c.fillRect(0, 480, W, 422);
        const top = c.createLinearGradient(0, 0, 0, 260);
        top.addColorStop(0, 'rgba(13,13,34,0.85)'); top.addColorStop(1, 'rgba(13,13,34,0)');
        c.fillStyle = top;
        c.fillRect(0, 0, W, 260);

        const write = (text, x, y, size, color, weight = 500, align = 'center', widest = W - 140) => {
            c.font = `${weight} ${size}px Fredoka, "PingFang SC", "Microsoft YaHei", sans-serif`;
            const wide = c.measureText(text).width;
            if (wide > widest) c.font = `${weight} ${size * widest / wide}px Fredoka, "PingFang SC", "Microsoft YaHei", sans-serif`;
            c.textAlign = align;
            c.fillStyle = color;
            c.fillText(text, x, y);
        };
        c.fontKerning = 'none';
        write('SURVIVAL TO 21s', W / 2, 108, 62, '#ffffff', 700);
        const { r } = this, home = r.inLevel >= theme.goal;
        write(rule().name ? `${rule().icon} ${rule().name} · ${run.kind === 'daily' ? run.day : theme.name}` : `${theme.name}`, W / 2, 168, 36, '#ffdca6');
        c.shadowColor = home ? 'rgba(255,190,80,0.6)' : 'rgba(80,255,170,0.45)';
        c.shadowBlur = 60;
        write(fmtScore(run.kind === 'story' ? r.livedMs : r.inLevel), W / 2, 930, 200, home ? '#ffd257' : '#6dffb8', 700);
        c.shadowBlur = 0;
        write(r.cause, W / 2, 1010, 40, '#ffffff');
        write(home ? 'Made it home.  到家了。' : `Home was ${r.short.goal.toFixed(1)} seconds away.  离家${r.short.goal < 6 ? '只' : '还'}差 ${r.short.goal.toFixed(1)} 秒。`, W / 2, 1076, 36, '#b9c4ee');
        if (run.kind === 'story') write('★'.repeat(Progress.stars(theme.key)) + '☆'.repeat(3 - Progress.stars(theme.key)), W / 2, 1160, 62, '#ffd257');
        else if (this.place) write(`#${this.place} today`, W / 2, 1160, 54, '#ffd257', 700);
        c.fillStyle = 'rgba(255,255,255,0.14)';
        c.fillRect(140, 1210, W - 280, 2);
        const where = localOnly || /^(localhost|127\.|\[)/.test(location.hostname) ? '' : `  ·  ${location.host}`;
        write(`Nine worlds. One way home.${where}`, W / 2, 1272, 34, '#dfe6ff');
        write('九个世界，一条回家的路。', W / 2, 1318, 28, '#9aa6d8');
        return canvas;
    }
};
