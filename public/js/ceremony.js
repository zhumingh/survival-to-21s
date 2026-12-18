// The moment after a goal: the goal film's key frame stays on screen, the scene's name in two languages,
// three stars landing one by one, what came home, and a picture worth keeping. The run waits until the player goes on.
// Presentation only: reachGoal() (game.js) has already decided the stars and what comes home.

const CHAPTERS = [['I', 'Arriving', '一', '到来'], ['II', 'In between', '二', '之间'], ['III', 'Going home', '三', '归途']];

// A picture to keep: shared on a phone, downloaded elsewhere. Says what happened through `say`
async function keepPicture(canvas, name, say) {
    const blob = await new Promise(done => canvas.toBlob(done, 'image/jpeg', 0.92));
    const file = new File([blob], name, { type: 'image/jpeg' });
    if (TOUCH && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (err) { if (err.name === 'AbortError') return; } }
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: file.name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    say('Picture saved.');
}

const Ceremony = {
    el: null,

    // film: what View3D.playGoal() resolved with (nothing in 2D); got: the STAR bits this run earned here
    show(film = {}, got = STAR.there) {
        return new Promise(resolve => {
            const n = level, [roman, chapter, zhNumber, zhChapter] = CHAPTERS[Math.floor((n - 1) / 3)], { keep, quest } = theme;
            const line = endingLine, caption = film.captions?.filter(c => c.text).find(c => c.text === line || line.startsWith(c.text) || c.text.startsWith(line)) || film.captions?.filter(c => c.text).at(-1);
            const home = ending !== 'ai', fresh = freshStars;
            const stars = [
                [STAR.there, `Held on ${theme.goal / 1000}s`, `坚持 ${theme.goal / 1000} 秒`],
                [STAR.alone, theme.offline ? 'Without the last chance' : 'Without a second of AI', theme.offline ? '没用上最后机会' : '一秒也没靠 AI'],
                [STAR.quest, quest.text, quest.zh]
            ];
            this.info = { n, roman, chapter, zhNumber, zhChapter, line, zh: caption && (caption.text === line || line.startsWith(caption.text)) ? caption.zh : '', home, got, still: film.still };
            const el = this.el = Object.assign(document.createElement('div'), { id: 'ceremony', className: (got & STAR.quest) && (got & STAR.alone) ? 'all' : '' });
            el.setAttribute('role', 'dialog');
            el.setAttribute('aria-label', `${theme.name}: made it home`);
            el.innerHTML = `
                <div class="cer-still"></div><div class="cer-shade"></div><div class="cer-sweep"></div><div class="cer-flecks"></div>
                <div class="cer-box">
                    <div class="cer-chapter">Chapter ${roman} · ${chapter} <span lang="zh">第${zhNumber}章 · ${zhChapter}</span></div>
                    <h2 class="cer-title">${theme.name}<span lang="zh">${theme.zh}</span></h2>
                    <div class="cer-made">${home ? 'Made it home' : 'It made it home'} <span lang="zh">${home ? '到家了' : '它到家了'}</span></div>
                    ${line ? `<p class="cer-line">${line}${this.info.zh ? `<span lang="zh">${this.info.zh}</span>` : ''}</p>` : ''}
                    <ul class="cer-stars">${stars.map(([bit, text, zh], i) => `<li class="${got & bit ? 'got' : ''}${fresh & bit ? ' new' : ''}" style="--i:${i}"><b>${got & bit ? '★' : '☆'}</b><span>${text}<i lang="zh">${zh}</i></span>${fresh & bit ? '<em>NEW</em>' : ''}</li>`).join('')}</ul>
                    ${home ? `<div class="cer-keep"><span class="cer-icon">${keep.icon}</span><div><small>${brought.includes(n) ? 'Brought home' : 'Waiting at home'} · <span lang="zh">${brought.includes(n) ? '带回了家' : '在家里等你'}</span></small><b>${keep.name}</b><span lang="zh">${keep.zh}。${keep.zhText}</span></div></div>`
                        : `<div class="cer-keep empty"><div><small>Nothing came home with you this time · <span lang="zh">这一次，你什么也没带回家</span></small></div></div>`}
                    <div class="cer-stats">${[[tally.grazes || 0, 'near misses', '擦肩而过'], [`×${tally.combo || 0}`, 'best combo', '最高连击'], [`♥ ${Math.round(Heart.peak)}`, 'peak heart rate', '最高心率']].map(([v, text, zh]) => `<div><b>${v}</b><span>${text}<i lang="zh">${zh}</i></span></div>`).join('')}</div>
                    <div class="cer-way" aria-label="${Progress.data.home.length} of 9 at home">${Object.values(LEVELS).map((l, i) => `<i class="${i + 1 === n ? 'now' : Progress.stars(l.key) ? 'done' : ''}" title="${l.name}"></i>`).join('')}</div>
                    <div class="cer-actions">
                        <button class="cer-go" id="cerGo">${n < LAST_LEVEL ? `Next: ${LEVELS[n + 1].name}` : 'Keep running'} <kbd>Enter</kbd></button>
                        <button class="cer-pic" id="cerPic">Picture <kbd>P</kbd></button>
                    </div>
                    <div class="cer-said" role="status"></div>
                </div>`;
            if (film.still) {
                film.still.className = 'cer-frame';
                el.querySelector('.cer-still').append(film.still);
            }
            if (!REDUCED_MOTION && home && (got & STAR.quest || fresh)) { // gold falls only when you came home yourself
                const flecks = el.querySelector('.cer-flecks');
                for (let i = 0; i < 34; i++) flecks.append(Object.assign(document.createElement('i'), { style: `--x:${Math.random() * 100}%;--d:${2.4 + Math.random() * 2.6}s;--w:${0.6 + Math.random() * 3}s;--s:${0.5 + Math.random()}` }));
            }
            document.body.append(el);
            pauseMusic();
            this.sound(got);

            const finish = () => {
                if (!this.el) return;
                document.removeEventListener('keydown', onKey, true);
                clearTimeout(this.armed);
                this.el.remove();
                this.el = null;
                resolve();
            };
            let ready = false;
            this.armed = setTimeout(() => { ready = true; el.classList.add('ready'); el.querySelector('#cerGo').focus({ preventScroll: true }); }, REDUCED_MOTION ? 300 : 1400);
            // Space is the dash key: nothing pressed in the run should carry over, so wait a moment, and take every key but the arrows
            const onKey = e => {
                if (e.key.startsWith('Arrow') || e.key.toLowerCase() === 'v') return;
                e.stopImmediatePropagation();
                if (e.repeat || !ready) { if (e.key === ' ' || e.key === 'Enter') e.preventDefault(); return; }
                if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { e.preventDefault(); finish(); }
                else if (e.key.toLowerCase() === 'p') this.save();
            };
            document.addEventListener('keydown', onKey, true);
            el.querySelector('#cerGo').addEventListener('click', () => { if (ready) finish(); });
            el.querySelector('#cerPic').addEventListener('click', () => this.save());
        });
    },

    // A rising note for every star that lands, a dull one for a missing one, a fanfare for all three
    sound(got) {
        const at = REDUCED_MOTION ? 0.1 : 1.05;
        [STAR.there, STAR.alone, STAR.quest].forEach((bit, i) => {
            if (got & bit) { const f = [523.25, 659.25, 783.99][i]; Sfx.tone('triangle', f, f * 1.5, 0.22, 0.2, at + i * 0.35); Sfx.tone('sine', 140, 60, 0.18, 0.3, at + i * 0.35); }
            else Sfx.tone('sine', 220, 180, 0.2, 0.08, at + i * 0.35);
        });
        if ((got & 7) === 7) [784, 988, 1175, 1568].forEach((f, i) => Sfx.tone('triangle', f, f, 0.3, 0.16, at + 1.2 + i * 0.09));
    },

    async save() {
        const say = text => { const el = this.el?.querySelector('.cer-said'); if (el) el.textContent = text; };
        say('Making the picture…');
        Track.event('share', { level: theme.key, kind: run.kind, ms: theme.goal, detail: 'ceremony' });
        await keepPicture(await this.picture(), `survival-to-21s-${theme.key}.jpg`, say);
    },

    // 1080 × 1350: the film's key frame above, the scene, its line, the stars and what came home below
    async picture() {
        await Promise.all(['700 120px Fredoka', '500 40px Fredoka'].map(font => document.fonts.load(font)));
        const { roman, chapter, zhNumber, zhChapter, line, zh, home, got, still } = this.info;
        const W = 1080, H = 1350, TOP = 860, canvas = Object.assign(document.createElement('canvas'), { width: W, height: H }), c = canvas.getContext('2d');
        c.fillStyle = '#0d0d22';
        c.fillRect(0, 0, W, H);
        if (still) {
            const scale = Math.max(W / still.width, TOP / still.height), w = still.width * scale, h = still.height * scale;
            c.drawImage(still, (W - w) / 2, Math.min(0, (TOP - h) * 0.45), w, h);
        }
        const fade = (y0, y1, from, to) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, from); g.addColorStop(1, to); c.fillStyle = g; c.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0)); };
        fade(0, 230, 'rgba(13,13,34,0.85)', 'rgba(13,13,34,0)');
        fade(470, TOP, 'rgba(13,13,34,0)', '#0d0d22');
        const glow = c.createRadialGradient(W / 2, TOP - 40, 20, W / 2, TOP - 40, 520);
        glow.addColorStop(0, home ? 'rgba(255,190,90,0.32)' : 'rgba(140,170,255,0.22)'); glow.addColorStop(1, 'rgba(255,190,90,0)');
        c.fillStyle = glow;
        c.fillRect(0, TOP - 560, W, 900);

        const write = (text, x, y, size, color, weight = 500, spacing = 0, widest = W - 140) => {
            c.font = `${weight} ${size}px Fredoka, "PingFang SC", "Microsoft YaHei", sans-serif`;
            c.letterSpacing = `${spacing}px`;
            const wide = c.measureText(text).width;
            if (wide > widest) c.font = `${weight} ${size * widest / wide}px Fredoka, "PingFang SC", "Microsoft YaHei", sans-serif`;
            c.textAlign = 'center';
            c.fillStyle = color;
            c.fillText(text, x, y);
            c.letterSpacing = '0px';
        };
        write('SURVIVAL TO 21s', W / 2, 88, 40, '#ffffff', 700, 6);
        write(`CHAPTER ${roman} · ${chapter.toUpperCase()}   第${zhNumber}章 · ${zhChapter}`, W / 2, 136, 26, '#ffdca6', 500, 3);
        c.shadowColor = home ? 'rgba(255,170,60,0.75)' : 'rgba(120,160,255,0.6)';
        c.shadowBlur = 50;
        write(theme.name, W / 2, TOP - 6, 112, '#ffffff', 700);
        c.shadowBlur = 0;
        write(`${theme.zh}  ·  ${home ? 'Made it home  到家了' : 'It made it home  它到家了'}`, W / 2, TOP + 52, 34, '#ffdca6', 500, 2);
        if (line) write(`“${line.replace(/^“|”$/g, '')}”`, W / 2, TOP + 128, 36, '#eef1ff', 500, 0, W - 160);
        if (zh) write(zh, W / 2, TOP + 176, 29, '#9aa6d8', 500, 1, W - 160);
        [STAR.there, STAR.alone, STAR.quest].forEach((bit, i) => {
            c.shadowColor = 'rgba(255,200,80,0.7)';
            c.shadowBlur = got & bit ? 26 : 0;
            write(got & bit ? '★' : '☆', W / 2 + (i - 1) * 104, TOP + 282, 84, got & bit ? '#ffd257' : 'rgba(255,255,255,0.28)', 700);
        });
        c.shadowBlur = 0;
        write(home ? `${theme.keep.icon}  Brought home: ${theme.keep.name}  ·  ${theme.keep.zh}` : 'Nothing came home this time  ·  这一次，什么也没带回家', W / 2, TOP + 352, 31, '#dfe6ff');
        c.fillStyle = 'rgba(255,255,255,0.14)';
        c.fillRect(140, TOP + 392, W - 280, 2);
        const where = localOnly || /^(localhost|127\.|\[)/.test(location.hostname) ? '' : `  ·  ${location.host}`;
        write(`Nine worlds. One way home.  九个世界，一条回家的路。${where}`, W / 2, TOP + 446, 28, '#9aa6d8');
        return canvas;
    }
};
