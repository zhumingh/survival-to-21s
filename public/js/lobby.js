// The way into every run: the story, today's run, a friend's race; and the way home.

const filmsSeen = new Set(); // in this visit: nobody wants the same film twice in a row

let scenesAsked = false; // a newcomer wants to see all nine
// Farthest scene this player may start
const farthest = () => Math.max(...Object.keys(LEVELS).map(Number).filter(n => Shop.isOpenLevel(n)));

function showLobby() {
    const el = id => document.getElementById(id);
    el('authScreen').style.display = el('homeScreen').style.display = 'none';
    el('gameInstructions').style.display = 'flex';
    el('gameInstructions').classList.toggle('guest', !currentUser);
    el('loggedInUsername').textContent = currentUser ? `${countryFlag(currentUser.country)} ${currentUser.username}`.trim() : '';
    el('currentUserDisplay').textContent = el('loggedInUsername').textContent;
    showBest();
    showScenes();
    showLook();
    window.View3D?.setLook(Progress.data.look?.id);
    Shop.load().then(showScenes);
    Daily.load().then(showToday);
    showToday();
    showRace();
}

function showToday() {
    const plan = Daily.plan(), { icon, name } = RULES[plan.rule], { state } = Daily;
    document.getElementById('dailyName').textContent = `${icon} ${name}`;
    document.getElementById('dailyRule').textContent = state?.me ? `#${state.me.rank} of ${state.players} · ${fmtScore(state.me.ms)}` : `${LEVELS[plan.level].name}${state?.players ? ` · ${state.players} playing` : ''}`;
}

async function showRace() {
    const race = Race.open ??= await Race.load(), card = document.getElementById('raceCard');
    card.hidden = !race;
    if (race) document.getElementById('raceText').textContent = `${race.rival.name} held on for ${(race.rival.ms / 1000).toFixed(1)}s in ${LEVELS[race.level].name}${race.rule ? ` (${RULES[race.rule].name})` : ''}. Can you?`;
}

// Every level after the first can be started directly once reached by playing, or bought. Only the seconds lived in such a run count
function showScenes() {
    const box = document.getElementById('sceneButtons'), far = farthest(), begun = far > 1 || Progress.allStars > 0 || scenesAsked;
    document.getElementById('startButton').innerHTML = far > 1 ? `&#9654;&nbsp; Continue <small>${far} · ${LEVELS[far].name}</small>` : '&#9654;&nbsp; Play';
    document.getElementById('homeCount').textContent = `${Progress.data.home.length} of ${LAST_LEVEL} home`;
    document.getElementById('starCount').textContent = `★ ${Progress.allStars} of ${LAST_LEVEL * 3}`;
    document.getElementById('gameInstructions').classList.toggle('new', !begun); // the first visit: one big button
    box.textContent = '';
    for (let n = 1; n <= LAST_LEVEL; n++) {
        const button = document.createElement('button'), mine = Shop.isOpenLevel(n), stars = Progress.stars(LEVELS[n].key);
        button.className = 'scene-btn' + (mine ? '' : ' locked');
        button.innerHTML = `<b>${n}</b><span>${LEVELS[n].name}</span><small>${mine ? `${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}` : Shop.lock}</small>`;
        if (mine) button.setAttribute('aria-label', `${n}, ${LEVELS[n].name}, ${stars} of 3 stars`);
        button.addEventListener('click', async () => { if (await Shop.offer(n)) playStory(n); });
        box.append(button);
    }
    document.getElementById('sceneHint').textContent = far === LAST_LEVEL ? '' : `Get there yourself and it stays open, free.${Shop.state.enabled ? ' Or jump straight in.' : ''}`;
}
document.addEventListener('shop:changed', showScenes);

async function playStory(n) {
    await chooseLookFirst();
    document.getElementById('gameInstructions').style.display = 'none';
    const first = !filmsSeen.has(n) && !(n === 1 && Progress.has('learned', 'intro'));
    filmsSeen.add(n);
    if (first && window.View3D) {
        run = { kind: 'story', rule: '', ease: 1, rival: null, seed: 1 };
        currentElapsedMs = LEVELS[n].start;
        enterLevel(n); // the film needs the scene
        if (n === 1) await View3D.playIntro(); else await View3D.playEnter();
    }
    if (n === 1) Progress.add('learned', 'intro');
    startGame(n);
}

document.getElementById('startButton').addEventListener('click', () => playStory(farthest()));
document.getElementById('dailyButton').addEventListener('click', async () => {
    await chooseLookFirst();
    document.getElementById('gameInstructions').style.display = 'none';
    const plan = Daily.plan();
    startGame(plan.level, { ...plan, rival: Daily.state?.rival || null });
});
document.getElementById('raceButton').addEventListener('click', async () => {
    await chooseLookFirst();
    document.getElementById('gameInstructions').style.display = 'none';
    const { id, ...plan } = Race.open;
    startGame(plan.level, plan);
});
document.getElementById('allScenes').addEventListener('click', () => { scenesAsked = true; showScenes(); document.querySelector('.scene-btn').focus(); });
document.getElementById('signInBtn').addEventListener('click', showAuthScreen);
document.getElementById('authGuest').addEventListener('click', showLobby);

// ===== HOME =====
// The room is drawn by home3d.js; without 3D the list says it all
let homeAt = 0; // the level whose keepsake is being looked at, 0 for the whole room
function showHome(n = 0) {
    document.getElementById('gameInstructions').style.display = 'none';
    document.getElementById('homeScreen').style.display = 'block';
    const box = document.getElementById('homeThings');
    box.textContent = '';
    for (const [m, { key, keep, name }] of Object.entries(LEVELS)) {
        const got = Progress.has('home', key), stars = Progress.stars(key), button = document.createElement('button');
        button.className = 'home-thing' + (got ? '' : ' missing');
        button.innerHTML = `<i>${got ? keep.icon : '?'}</i><small>${got ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : m}</small>`;
        button.setAttribute('aria-label', got ? keep.name : `Something from ${name}`);
        button.addEventListener('click', () => lookAt(+m === homeAt ? 0 : +m));
        box.append(button);
    }
    lookAt(n);
}

function lookAt(n) {
    homeAt = n;
    const words = document.getElementById('homeWords'), count = Progress.data.home.length, say = (text, zh) => { words.innerHTML = `${text}<span lang="zh">${zh}</span>`; };
    document.querySelectorAll('.home-thing').forEach((button, i) => button.classList.toggle('on', i + 1 === n));
    if (n) {
        const { key, keep, name } = LEVELS[n];
        if (Progress.has('home', key)) say(`<b>${keep.name}.</b> ${keep.text}`, `${keep.zh}。${keep.zhText}`);
        else say(`Something is still missing here. Hold on in <b>${name}</b>, and bring it home yourself.`, '这里还空着。亲自跑完那一关，把它带回来。');
    } else if (!count) say('It is dark in here. Every scene you get through brings something home.', '屋里还黑着。每跑完一关，就会带回一样东西。');
    else if (count === LAST_LEVEL) say('Everybody is home.', '都到家了。');
    else say(`${count} of ${LAST_LEVEL} things are home.`, `带回了 ${count} 样，还差 ${LAST_LEVEL - count} 样。`);
}
document.getElementById('homeButton').addEventListener('click', () => showHome());
document.getElementById('homeClose').addEventListener('click', showLobby);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('homeScreen').style.display !== 'none') showLobby(); });

// ===== START =====
Track.event('visit', { kind: 'story', detail: new URLSearchParams(location.search).has('race') ? 'race' : 'direct' });
checkAuth();
