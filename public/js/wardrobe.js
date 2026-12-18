// Who runs home: four people to choose from, before the first run and whenever the lobby's chip is pressed.
// The 3D stage is View3D.lineUp() (wardrobe3d.js); without 3D each card carries a drawn portrait.
// The choice is Progress.data.look ({ id, at }): kept with the account, and the newest choice wins on every device.
// LOOKS mirrors models3d.js (which is a module, and may be missing in 2D).

const LOOKS = [
    { id: 'kai', name: 'Kai', zh: '阿凯', skin: '#e9b48c', hair: '#1f1b24', accent: '#17a69f', line: 'Stays up late. Knows every shortcut.', lineZh: '熬夜冠军，认得每一条近路。' },
    { id: 'mira', name: 'Mira', zh: '米拉', skin: '#8c5636', hair: '#22150f', accent: '#f4a51c', line: 'Laughs first, runs fastest.', lineZh: '笑得最早，跑得最快。' },
    { id: 'juno', name: 'Juno', zh: '朱诺', skin: '#f6d3bd', hair: '#15151b', accent: '#e8364a', line: 'Calm, precise, never late. Until today.', lineZh: '冷静、精准，从不迟到。除了今天。' },
    { id: 'bo', name: 'Bo', zh: '波波', skin: '#f1c193', hair: '#c4572b', accent: '#3fae5a', line: 'Trips a lot. Gets up every time.', lineZh: '常常摔倒，每次都爬起来。' }
];
const lookOf = id => LOOKS.find(look => look.id === id) || LOOKS[0];

const Wardrobe = {
    // first: before the first run, there is no way back, only on. Resolves with the id chosen, or null if closed
    open({ first = false } = {}) {
        if (this.closing) return this.closing;
        const now = Progress.data.look?.id, start = Math.max(0, LOOKS.findIndex(look => look.id === now));
        const el = document.createElement('div');
        el.id = 'wardrobe';
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-modal', 'true');
        el.setAttribute('aria-labelledby', 'wardrobeTitle');
        el.innerHTML = `
            <div class="wardrobe-head">
                <small>${first ? 'Before you run · 出发之前' : 'Change who runs home · 换个模样'}</small>
                <h2 id="wardrobeTitle">Who’s running home? <span lang="zh">谁在回家的路上？</span></h2>
            </div>
            <div class="wardrobe-stage"><canvas id="wardrobeCanvas" aria-hidden="true"></canvas></div>
            <div class="wardrobe-cards" role="radiogroup" aria-label="Who runs home">
                ${LOOKS.map((look, i) => `
                <button class="look-card" role="radio" data-i="${i}" style="--accent:${look.accent}">
                    <canvas class="look-face" width="160" height="160" aria-hidden="true"></canvas>
                    <b>${look.name} <span lang="zh">${look.zh}</span></b>
                    <span class="look-line">${look.line}</span>
                    <span class="look-line" lang="zh">${look.lineZh}</span>
                </button>`).join('')}
            </div>
            <div class="wardrobe-foot">
                ${first ? '' : '<button id="wardrobeCancel" class="link-btn">Back</button>'}
                <button id="wardrobeGo"></button>
            </div>`;
        document.body.append(el);
        const three = !!window.View3D;
        el.classList.toggle('flat', !three);
        const cards = [...el.querySelectorAll('.look-card')];
        if (!three) cards.forEach((card, i) => drawPortrait(card.querySelector('canvas'), LOOKS[i]));
        let stage = null;
        try { if (three) stage = View3D.lineUp(el.querySelector('#wardrobeCanvas')); } catch { el.classList.add('flat'); cards.forEach((card, i) => drawPortrait(card.querySelector('canvas'), LOOKS[i])); }

        let chosen = start;
        const go = el.querySelector('#wardrobeGo');
        const show = (i, sound) => {
            chosen = (i + LOOKS.length) % LOOKS.length;
            cards.forEach((card, k) => { card.classList.toggle('on', k === chosen); card.setAttribute('aria-checked', k === chosen); card.tabIndex = k === chosen ? 0 : -1; });
            const look = LOOKS[chosen];
            go.innerHTML = first ? `Run home as ${look.name} &#9654;<small lang="zh">就是${look.zh}，出发</small>` : `Be ${look.name}<small lang="zh">就是${look.zh}</small>`;
            go.style.setProperty('--accent', look.accent);
            stage?.choose(chosen);
            if (sound) Sfx.tone?.('triangle', 392 * 2 ** (chosen / 6), 392 * 2 ** (chosen / 6), 0.08, 0.05);
        };
        show(chosen);
        stage?.choose(chosen);

        return this.closing = new Promise(resolve => {
            const close = id => {
                document.removeEventListener('keydown', onKey, true);
                window.removeEventListener('resize', onResize);
                stage?.dispose();
                el.classList.add('leaving');
                setTimeout(() => el.remove(), REDUCED_MOTION ? 0 : 260);
                this.closing = null;
                if (id) {
                    Progress.setLook(id);
                    window.View3D?.setLook(id);
                    Sfx.tone?.('triangle', 523.25, 523.25, 0.12, 0.06);
                    Sfx.tone?.('triangle', 783.99, 783.99, 0.2, 0.05, 0.09);
                }
                resolve(id);
            };
            const onKey = e => {
                e.stopPropagation();
                if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); show(chosen + 1, true); cards[chosen].focus(); }
                else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); show(chosen - 1, true); cards[chosen].focus(); }
                else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); close(LOOKS[chosen].id); }
                else if (e.key === 'Escape' && !first) close(null);
                else if (/^[1-4]$/.test(e.key)) show(+e.key - 1, true);
            };
            const onResize = () => stage?.resize();
            document.addEventListener('keydown', onKey, true);
            window.addEventListener('resize', onResize);
            cards.forEach((card, i) => {
                card.addEventListener('click', () => { if (chosen === i && card.dataset.twice) close(LOOKS[i].id); else { show(i, true); card.dataset.twice = '1'; } });
                card.addEventListener('pointerenter', () => stage?.point(i));
                card.addEventListener('pointerleave', () => stage?.point(-1));
                card.addEventListener('blur', () => delete card.dataset.twice);
            });
            const canvas = el.querySelector('#wardrobeCanvas');
            canvas.addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); stage?.point(stage.pick(e.clientX - r.left, e.clientY - r.top)); });
            canvas.addEventListener('pointerleave', () => stage?.point(-1));
            canvas.addEventListener('click', e => { const r = canvas.getBoundingClientRect(), i = stage?.pick(e.clientX - r.left, e.clientY - r.top); if (i >= 0) show(i, true); });
            go.addEventListener('click', () => close(LOOKS[chosen].id));
            el.querySelector('#wardrobeCancel')?.addEventListener('click', () => close(null));
            requestAnimationFrame(() => { el.classList.add('in'); cards[chosen].focus({ preventScroll: true }); });
        });
    }
};

// Without 3D: the head, drawn flat, the way the game draws its posters
function drawPortrait(canvas, look) {
    const c = canvas.getContext('2d'), s = canvas.width / 160;
    c.setTransform(s, 0, 0, s, 0, 0);
    c.clearRect(0, 0, 160, 160);
    const disc = (x, y, r, color, ry = r) => { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, 7); c.fill(); };
    const x = 80, y = 86, r = 46;
    disc(x, 152, 52, look.accent, 22);
    if (look.id === 'mira') for (let i = 0; i < 11; i++) disc(x + Math.cos(i * 0.62 - 3) * 50, y - 14 + Math.sin(i * 0.62 - 3) * 44, 20, look.hair);
    if (look.id === 'juno') { c.fillStyle = look.hair; c.beginPath(); c.roundRect(x - r - 6, y - r - 6, (r + 6) * 2, r * 2 + 4, [r, r, 10, 10]); c.fill(); }
    if (look.id === 'bo') disc(x, y - r - 8, 17, look.hair);
    disc(x, y, r, look.skin);
    c.fillStyle = look.hair;
    c.beginPath(); c.ellipse(x, y - 14, r + 2, r - 6, 0, Math.PI, 0); c.fill();
    if (look.id === 'kai') { c.beginPath(); c.moveTo(x - 30, y - 42); c.quadraticCurveTo(x + 6, y - 78, x + 34, y - 46); c.quadraticCurveTo(x + 6, y - 56, x - 30, y - 42); c.fill(); }
    if (look.id === 'mira') { c.strokeStyle = look.accent; c.lineWidth = 6; c.beginPath(); c.ellipse(x, y - 18, r + 1, r - 12, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); }
    for (const side of [-1, 1]) {
        disc(x + side * 15, y + 2, 5.5, '#21140a', 6.5);
        disc(x + side * 15 + 1.8, y - 0.5, 1.8, '#ffffff');
        disc(x + side * 28, y + 15, 8, 'rgba(255,90,70,0.3)');
        if (look.id === 'kai') { c.strokeStyle = '#2a1c18'; c.lineWidth = 3; c.beginPath(); c.arc(x + side * 15, y + 2, 11, 0, 7); c.stroke(); }
        if (look.id === 'bo') for (const [fx, fy] of [[22, 12], [28, 8], [26, 17]]) disc(x + side * fx, y + fy, 1.6, 'rgba(150,70,30,0.6)');
    }
    c.strokeStyle = '#3a1c10'; c.lineWidth = 3.5; c.lineCap = 'round';
    c.beginPath(); c.arc(x, y + 12, 12, 0.35, Math.PI - 0.35); c.stroke();
}

// The lobby's chip: who runs home now, and the way to change it
function showLook() {
    const chip = document.getElementById('lookButton');
    if (!chip) return;
    const id = Progress.data.look?.id, look = lookOf(id);
    chip.hidden = !id;
    chip.style.setProperty('--accent', look.accent);
    chip.innerHTML = `<canvas width="64" height="64" aria-hidden="true"></canvas><span>Running home as <b>${look.name}</b> <span lang="zh">${look.zh}</span></span><small>Change</small>`;
    drawPortrait(chip.querySelector('canvas'), look);
}

// Every way into a run asks first, once
async function chooseLookFirst() {
    if (Progress.data.look) return;
    const lobby = document.getElementById('gameInstructions'), shown = lobby.style.display;
    lobby.style.display = 'none';
    await Wardrobe.open({ first: true });
    lobby.style.display = shown;
    showLook();
}

document.getElementById('lookButton')?.addEventListener('click', async () => {
    const lobby = document.getElementById('gameInstructions');
    lobby.style.display = 'none';
    await Wardrobe.open();
    lobby.style.display = 'flex';
    showLook();
});
