import { loadArt, draw, palette, drawShell, SPECIES, STAGES } from './creature.js';
import { HOME_OF } from './habitats.js';
import { Buffer, MID, GROUND } from './sprite.js';
import { Room, loadWorld, Actor, RW, RH, fxTile, timeOfDay } from './room.js';
import { idle, stir } from './brain.js';
import { db, save, age, care, feed, mood, newPlayer, randomDna, PLATE, EARN, BERRY_ACC } from './store.js';
import * as L from './lessons.js';
import { playFireflies, playToss, playTug, playBubbles, playStones, playTower } from './games.js';
import { ensureLog, logRound, logGame, note } from './log.js';
import { statsView } from './stats.js';
import { sound } from './sound.js';
import { drawHands, FC } from './hands.js';

const $ = s => document.querySelector(s), panel = $('#panel'), SPEED = +new URLSearchParams(location.search).get('speed') || 1, now = () => performance.now() / 1000 * SPEED;   // ?speed=4 is for testing
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const wait = ms => new Promise(r => setTimeout(r, ms / SPEED));
let room, actor, me, onKey = null, round = null, brain, sayT;

const name = () => me.petName || (me.stage ? SPECIES[me.dna.species].name : 'the egg');
function say(t, ms = 3600) { const s = $('#say'); s.textContent = t; clearTimeout(sayT); if (ms) sayT = setTimeout(() => { s.textContent = ''; }, ms); }

// ---------- boot ----------
(async () => {
  await Promise.all([...Object.keys(SPECIES).map(s => loadArt(s)), loadWorld()]);
  room = new Room($('#scene')); $('#bSound').onclick = () => { db.sound = !db.sound; save(); soundLabel(); }; soundLabel();
  $('#bPlayers').onclick = () => { if (!busy) players(); };
  addEventListener('keydown', e => { stir(now()); if (e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === 'INPUT') return; onKey?.(e); });
  $('#scene').addEventListener('pointerdown', stroke);
  document.addEventListener('visibilitychange', () => { if (me) { age(me); save(); if (!document.hidden && !round) refresh(); } });
  setInterval(() => { room.time = forced || timeOfDay(); if (me && !round && !busy) { age(me); save(); refresh(); } }, 30000);
  let last = now();
  const frame = () => { requestAnimationFrame(frame); const t = now(), dt = Math.min(.1 * SPEED, t - last); last = t; actor?.update(dt, brain); room.update(dt); room.tick?.(dt); room.render(); };
  me = db.players.find(p => p.id === db.current);
  if (me && db.players.length === 1) enter(me); else if (db.players.length) players(); else newcomer();
  frame(); window.typling = { db, room, get actor() { return actor; }, get me() { return me; }, get round() { return round; }, get busy() { return busy; }, L, home, save, evolve, hatch, force: t => { forced = t; room.time = t || timeOfDay(); } };
})();
let forced = null, busy = false;
const soundLabel = () => { $('#bSound').textContent = db.sound ? 'Sound on' : 'Sound off'; };

// ---------- pictures ----------
function portrait(dna, stage, scale = 2, pose = {}, silhouette, tight) {
  const pal = palette(dna.palette), p = silhouette ? Object.fromEntries(Object.keys(pal).map(k => [k, hexc('#4d3b57')])) : pal;
  const c = draw(dna, stage, { body: 'sit', ...pose }, new Buffer()).toCanvas(p), o = document.createElement('canvas');
  if (tight) { o.width = 38; o.height = 32; o.getContext('2d').drawImage(c, 37, GROUND - 29, 38, 32, 0, 0, 38, 32); return o; }
  o.width = 76; o.height = 72; o.getContext('2d').drawImage(c, 20, GROUND - 69, 76, 72, 0, 0, 76, 72); return o;
}
const hexc = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

// ---------- players and eggs ----------
function players() {
  document.body.classList.add('lobby');   // no scene here: a home belongs to a creature, and none is chosen yet
  room.setHome('forest', ''); actor = room.actor = null; me = null; room.thought = null; onKey = null; $('#who').textContent = '';
  panel.replaceChildren(el('<h2>Who is typing?</h2>')); const box = el('<div class="players"></div>');
  for (const p of db.players) { age(p); const b = el('<button type="button"></button>'); b.append(portrait(p.dna, p.stage, 2, { body: p.stage && p.trust < 3 ? 'back' : 'sit' }), esc(p.name), el(`<small>${p.stage ? esc(p.petName || SPECIES[p.dna.species].name) + ', ' : ''}${STAGES[p.stage]}</small>`)); b.onclick = () => enter(p); const card = el('<div class="pcard"></div>'), tools = el('<div class="tools"></div>');
    const over = el('<button type="button" class="small">Start over</button>'), del = el('<button type="button" class="small">Delete</button>');
    over.onclick = () => confirmGone(p, 'over'); del.onclick = () => confirmGone(p, 'delete'); tools.append(over, del); card.append(b, tools); box.append(card); }
  panel.append(box); const add = el('<button type="button" class="main">New player</button>'); add.onclick = () => newcomer(); panel.append(add);
}
// deleting a player, or starting over with a new egg. A kid could do it to a sibling by accident, so the name has to
// be typed to confirm (it is a typing game, after all).
function confirmGone(p, mode) {
  const who = esc(p.name), pet = p.stage ? esc(p.petName || SPECIES[p.dna.species].name) : 'the egg', del = mode === 'delete';
  panel.replaceChildren(el(`<h2>${del ? `Delete ${who}?` : `Start over for ${who}?`}</h2>`), el(`<p class="note">${del
    ? `${who} and ${pet} will be gone for good: the creature, its home and ${who}'s typing record. This can't be undone.`
    : `${pet} goes away and ${who} gets a new egg. ${who}'s typing record starts again too, so the new creature grows from the very beginning. This can't be undone.`}</p>`));
  const f = el(`<div class="row"><label>Type <b>${who}</b> to confirm <input maxlength="14" autocomplete="off" spellcheck="false"></label></div>`), n = f.querySelector('input');
  const row = el('<div class="row"></div>'), go = el(`<button type="button" class="main" disabled>${del ? 'Delete' : 'Start over'}</button>`), back = el('<button type="button">Cancel<kbd>Esc</kbd></button>'); row.append(go, back);
  n.oninput = () => { go.disabled = n.value.trim().toLowerCase() !== p.name.toLowerCase(); };
  go.onclick = () => { if (go.disabled) return; if (!del) return newcomer(p); db.players = db.players.filter(x => x !== p); if (db.current === p.id) db.current = null; save(); db.players.length ? players() : newcomer(); };
  back.onclick = players; onKey = e => { if (e.key === 'Escape') players(); if (e.key === 'Enter' && document.activeElement === n) go.click(); };
  panel.append(f, row); n.focus();
}
// a new player, or (old) a player starting over: same name, new egg; the old one is removed once an egg is taken
function newcomer(old) {
  document.body.classList.add('lobby');   // no scene while choosing an egg either
  actor = room.actor = null; me = null; onKey = null;
  let eggs = [];
  panel.replaceChildren(el('<h2>Three eggs in the moss</h2>'), el('<p class="note">Each one holds a different creature. The shell gives away a little: its colour, its markings. Write your name and pick one.</p>'));
  const f = el('<div class="row"><label>Your name <input maxlength="14" autocomplete="off" spellcheck="false"></label></div>'), box = el('<div class="eggs"></div>'), more = el('<button type="button">Look for other eggs</button>');
  const roll = () => { const sp = Object.keys(SPECIES).sort(() => Math.random() - .5); eggs = []; while (eggs.length < 3) { const d = randomDna(sp[eggs.length % sp.length]); if (!eggs.some(e => e.palette === d.palette)) eggs.push(d); } box.replaceChildren(...eggs.map(d => { const b = el('<button type="button">Take this one</button>'); b.prepend(portrait(d, 0, 2, {}, false, true)); b.onclick = () => { const n = f.querySelector('input'); const v = n.value.trim(); if (!v) { n.focus(); say('Write your name first'); return; } if (old) db.players = db.players.filter(x => x !== old); enter(newPlayer(v, d)); }; return b; })); };
  more.onclick = roll; roll(); panel.append(f, box, more); if (old) f.querySelector('input').value = old.name; f.querySelector('input').focus();
}
function enter(p) {
  document.body.classList.remove('lobby'); me = p; db.current = p.id; ensureLog(p); age(p); save(); stir(now()); room.setHome(HOME_OF[p.dna.species], p.id, SPECIES[p.dna.species].food); room.backdrop();
  actor = new Actor(p.dna, p.stage, 128, 103); room.setActor(actor); brain = idle(room, () => mood(me), now); room.cine = null;
  if (p.stage && p.trust < 3) { actor.x = room.bed.x + (room.bed.x > 128 ? 4 : -4); actor.y = 97; actor.start('sulk', { for: 14 }); }
  else if (p.stage) { actor.x = 60; actor.start('walk', { to: 128, toY: 106, run: 1 }); }
  home();
}

// ---------- home ----------
const food = () => SPECIES[me.dna.species].food.name;   // berry, shrimp, blossom or chili
const foods = n => n === 1 ? food() : { shrimp: 'shrimp', chili: 'chilies', 'lettuce leaf': 'lettuce leaves' }[food()] || food().replace(/y$/, 'ie') + 's';
const WANTS = { food: ['Feed', () => `A typing lesson. ${BERRY_ACC * 100}% clean keys earns ${EARN} ${foods(EARN)}.`], love: ['Pet', 'A calm round. No clock, only clean keys.'], fun: ['Play', 'Six games to choose from.'] };
function refresh() {
  if (!me) return; const m = mood(me); actor.dusty = me.stage > 0 && me.trust < 3;
  room.plate = me.plate || 0;
  room.thought = { hungry: 'food', lonely: 'love', bored: 'ball', sulking: 'love' }[m] || null;
  $('#who').textContent = `${me.name}${me.stage ? ' and ' + name() : ''}`;
  const c = panel.querySelector('.care'); if (c) c.replaceWith(careRow());
}
// the three bars; 'was' shows them as they were before a round, so the results screen can show the bar going up
function careRow(was = me) {
  const c = el('<div class="care"></div>'), low = Object.entries(was.needs).sort((a, b) => a[1] - b[1])[0][0];
  Object.entries(WANTS).forEach(([k, [t, d]], i) => { if (typeof d === 'function') d = d(); const n = Math.min(10, k === 'food' ? Math.ceil(was.needs[k] / 10 - 1e-6) : Math.round(was.needs[k] / 10)), pl = was.plate || 0; const b = el(`<button type="button" class="${k === low ? 'want' : ''}"><span class="t">${t}</span><kbd>${i + 1}</kbd><span class="meter" aria-label="${Math.round(was.needs[k])} of 100">${'<i class="f"></i>'.repeat(n)}${'<i></i>'.repeat(10 - n)}</span>${k === 'food' ? `<span class="plate" aria-label="${pl} of ${PLATE} berries on the plate">plate ${'<i class="f"></i>'.repeat(pl)}${'<i></i>'.repeat(PLATE - pl)}</span>` : ''}<small>${d}</small></button>`); b.onclick = () => act(k); c.append(b); });
  return c;
}
const act = k => busy ? null : k === 'food' ? startRound('lesson') : k === 'love' ? startRound('calm') : chooseGame();
function home() {
  document.body.classList.remove('lobby');
  round = null; room.drawExtra = room.drawUnder = null; room.tick = null; room.hideBowl = room.hideBed = false; room.ball.show = true; $('#labels').replaceChildren(); panel.replaceChildren();
  if (!me.stage) return eggHome();
  const pg = el('<button type="button" class="progress">Progress<kbd>4</kbd></button>'); pg.onclick = progress;
  panel.append(careRow(), growth(), pg); refresh();
  const l = mood(me); say({ sulking: `${name()} missed you, and wants you to know it.`, hungry: `${name()} keeps looking at the bowl.`, lonely: `${name()} wants company.`, bored: `${name()} has nothing to do.`, happy: '', content: '' }[l], 5000);
  onKey = e => { const k = { 1: 'food', 2: 'love', 3: 'fun' }[e.key]; if (k) { e.preventDefault(); act(k); } else if (e.key === '4') { e.preventDefault(); progress(); } else if (e.key === 'Enter' && document.activeElement === document.body) act(Object.entries(me.needs).sort((a, b) => a[1] - b[1])[0][0]); };
}
// how it has gone so far: see stats.js. The scene makes room for it, as on the player screen.
function progress() {
  if (busy || round || !me?.stage) return; document.body.classList.add('lobby');
  const head = el(`<div class="statshead"><h2>${esc(me.name)}'s progress</h2></div>`), back = el('<button type="button">Back<kbd>Esc</kbd></button>'); back.onclick = home; head.append(back);
  panel.replaceChildren(head, statsView(me, { name: name(), portrait })); scrollTo(0, 0); onKey = e => { if (e.key === 'Escape') home(); };
}
function growth() {
  // a small table: how you type now, what the next stage needs (each condition ticked or not), what lessons practise.
  // No picture of the next stage: what it turns into is a surprise.
  const l = L.level(me.skill), lf = L.level(me.skill, true), next = L.MARKS[me.stage + 1], u = next?.full && lf.n ? lf : l;
  const box = el('<dl class="growth"></dl>'), row = (k, v) => box.append(el(`<dt>${k}</dt>`), el(`<dd>${v}</dd>`));
  const goal = (ok, text) => `<span class="goal${ok ? ' ok' : ''}"><i>${ok ? '✓' : '○'}</i>${text}</span>`;
  row('Now', l.n ? `<b>${Math.round(u.wpm)}</b> wpm · <b>${Math.round(u.acc * 100)}%</b>` : '<span class="soft">not measured yet</span>');
  if (next) {
    const n = L.letters(me.skill).length, all = !next.full || L.allLetters(me.skill);
    row('Next', `${esc(name())} becomes ${/^[aeiou]/.test(STAGES[me.stage + 1]) ? 'an' : 'a'} ${STAGES[me.stage + 1]} when:`);
    row('', goal(l.n && u.wpm >= next.wpm, `${next.wpm} wpm`) + goal(l.n && u.acc >= next.acc, `${Math.round(next.acc * 100)}%`) + (next.full ? goal(all, all ? 'all 26 letters' : `all 26 letters <span class="soft">(${n} so far)</span>`) : ''));
  } else row('Next', `${esc(name())} is fully grown.`);
  // what the lessons practise most: slow or missed keys, and pairs of keys that trip up when typed one after the other
  const w = L.weakest(me.skill), wp = L.weakPairs(me.skill), show = x => x === ' ' ? 'space' : esc(x);
  if (w.length) row('Practise', w.map(x => `<b class="key">${show(x)}</b>`).join(''));
  if (wp.length) row('Pairs', wp.map(x => `<b class="key">${show(x[0])}<i class="to">→</i>${show(x[1])}</b>`).join(''));
  return box;
}
function eggHome() {
  refresh(); actor.start('egg', {}); room.hideBowl = true;
  const b1 = el('<button type="button" class="main">I can type a bit</button>'), b2 = el('<button type="button">I am just starting</button>'), r = el('<div class="row"></div>'); r.append(b1, b2);
  const d = el('<div class="center"><h2>Something moved in there</h2><p class="note" style="margin-inline:auto">It hatches when it hears you type. A short text shows where your lessons should begin; if the keyboard is new to you, start with four keys.</p></div>'); d.append(r); panel.append(d);
  b1.onclick = () => startRound('placement'); b2.onclick = () => startRound('lesson'); onKey = e => { if (e.key === 'Enter' && document.activeElement === document.body) startRound('placement'); };
}

// ---------- a round of typing ----------
const ROWS = ['1234567890', 'qwertyuiop', "asdfghjkl;'", 'zxcvbnm,./'], FINGER = { 1: 0, 2: 1, 3: 2, 4: 3, 5: 3, 6: 4, 7: 4, 8: 5, 9: 6, 0: 7, ';': 7, "'": 7, ',': 5, '.': 6, '/': 7, q: 0, a: 0, z: 0, w: 1, s: 1, x: 1, e: 2, d: 2, c: 2, r: 3, f: 3, v: 3, t: 3, g: 3, b: 3, y: 4, h: 4, n: 4, u: 4, j: 4, m: 4, i: 5, k: 5, o: 6, l: 6, p: 7 };
// characters typed with shift, and the key they live on
const SHIFTED = { '!': '1', '@': '2', '#': '3', '$': '4', '%': '5', '&': '7', '*': '8', '(': '9', ')': '0', ':': ';', '"': "'", '<': ',', '>': '.', '?': '/' };
const keyOf = c => SHIFTED[c] || c?.toLowerCase();
const NAMES = ['left little finger', 'left ring finger', 'left middle finger', 'left index finger', 'right index finger', 'right middle finger', 'right ring finger', 'right little finger'];
function keyboard(set, weak) {
  const k = el('<div class="keys" aria-hidden="true"></div>');
  for (const [ri, r] of ROWS.entries()) { if (!ri && !/[0-9]/.test(set)) continue;   // the number row only once numbers are taught
    const d = document.createElement('div'); d.className = 'r' + ri; if (ri === 3) d.append(el('<i class="shift" data-k="shiftL" style="--f:#8fcbe8">shift</i>')); for (const c of r) d.append(el(`<i data-k="${c === "'" ? '&#39;' : c}" style="--f:${FC[FINGER[c]]}" class="${set.includes(c) ? '' : 'off'} ${'fj'.includes(c) ? 'home' : ''} ${weak.includes(c) ? 'weak' : ''}"><span>${c}</span></i>`)); if (ri === 3) d.append(el('<i class="shift wide" data-k="shiftR" style="--f:#8fcbe8">shift</i>')); k.append(d); }
  const s = document.createElement('div'); s.append(el('<i class="space" data-k=" "></i>')); k.append(s); return k;
}
function startRound(kind) {
  stir(now()); const s = me.skill, text = L.makeText(s, kind), calm = kind === 'calm';
  round = { kind, text, i: 0, slips: new Set(), start: 0, last: 0, ms: 0, res: {}, wordSlip: false, words: 0, clean: 0, wrong: 0, flinchAt: 0 };
  $('#say').textContent = ''; room.thought = null; panel.replaceChildren();
  const quit = el('<button type="button">Stop</button>'); quit.onclick = () => { actor.now('stand', { for: .5 }); room.tick = null; room.drawExtra = room.drawUnder = null; home(); };
  const strip = el(`<div class="strip"><span>${{ lesson: s.extra > 1 ? 'Capitals, punctuation and numbers' : s.extra ? 'Capitals and punctuation' : L.allLetters(s) ? 'All letters' : 'Letters: ' + [...L.letters(s)].join(' '), calm: 'Slowly. Every clean word is a stroke.', placement: 'Type this at your own pace.' }[kind]}</span><span id="combo"></span></div>`);
  // each word and the space after it sit in a span that never breaks: the cursor is an inline-block, and a line could
  // otherwise break beside it, so the word (or the space) at the end of a line jumped between lines as you typed it
  const t = el('<p class="text"></p>'); let w = null;
  for (const [i, c] of [...text].entries()) { const x = document.createElement('span'); x.textContent = c; if (!i) x.className = 'c'; if (!w) t.append(w = el('<span class="w"></span>')); w.append(x); if (c === ' ') { w = null; t.append(document.createElement('wbr')); } }
  panel.append(strip, t); const kb = keyboard((kind === 'placement' ? L.ALPHABET : L.letters(s)) + (s.extra ? ";',./" : '') + (s.extra > 1 ? '1234567890' : ''), L.weakest(s)); const board = el('<div class="board" id="hands" aria-hidden="true"></div>'); board.append(kb); panel.append(board, el('<p class="note center" id="finger" style="margin-inline:auto"></p>')); const r = el('<div class="row" style="justify-content:center"></div>'); r.append(quit); panel.append(r);
  round.spans = [...t.querySelectorAll('span:not(.w)')]; round.kb = kb; mark(); combo();
  if (me.stage) { const sit = calm ? 128 : 112; room.ball.show = false; actor.now('walk', { to: sit, toY: 106, run: 1 }).then(ok => { if (ok && round && !round.over) settle(); }); if (calm) { room.tick = moveBrush; round.brush = { x: 150, y: 60, k: 0 }; room.drawExtra = drawBrush; } }
  else actor.start('egg', {});
  onKey = typed;
}
const settle = () => { if (round && me.stage) actor.start('watch', { prog: () => round ? round.i / round.text.length : .5 }, ok => { if (ok) settle(); }); };
// a reaction, then back to watching
function react(n, o) { if (!me.stage) return; actor.now(n, o).then(ok => { if (ok && round && !round.over) settle(); }); }
function mark() {
  const c = round.text[round.i], k = keyOf(c); round.kb.querySelectorAll('.next').forEach(x => x.classList.remove('next')); [...round.kb.querySelectorAll('[data-k]')].find(x => x.dataset.k === k)?.classList.add('next');
  const shift = !!c && c !== k, board = $('#hands'), key = round.kb.querySelector('.next');
  round.kb.querySelectorAll('.shift').forEach(x => x.classList.remove('next')); if (shift) round.kb.querySelector(FINGER[k] < 4 ? '[data-k="shiftR"]' : '[data-k="shiftL"]').classList.add('next');
  drawHands(board, !c ? undefined : c === ' ' ? 8 : FINGER[k], shift, key);
  $('#finger').textContent = !c ? '' : c === ' ' ? 'space: either thumb' : FINGER[k] === undefined ? '' : `${c}: ${NAMES[FINGER[k]]}${c !== k ? ', shift with the other hand' : ''}`;
}
const combo = () => { const c = $('#combo'); if (c) c.textContent = me.combo > 2 ? `${me.combo} clean words in a row` : ''; };
function typed(e) {
  if (e.key === 'Escape') { room.tick = null; room.drawExtra = room.drawUnder = null; actor.now('stand', { for: .3 }); return home(); }
  if (e.key.length !== 1 || !round || round.over) return; e.preventDefault(); if (e.repeat) return;
  const t = now(), want = round.text[round.i], span = round.spans[round.i], prev = round.text[round.i - 1], ok = e.key === want, first = !round.slips.has(round.i);
  if (!round.start) { round.start = t; round.last = t; }
  const ms = (t - round.last) * 1000;
  if (!ok) {
    if (first) { round.slips.add(round.i); if (/\S/.test(want)) { L.record(me.skill, want, prev, false, 0); bump(want, 1, 0); } }
    round.wordSlip = true; me.combo = 0; combo(); span.classList.remove('bad'); void span.offsetWidth; span.classList.add('bad');
    if (t - round.flinchAt > 1.4 && me.stage) { round.flinchAt = t; actor.keen = false; react('flinch'); sound.oops(me.stage); }
    if (!me.stage) actor.o.busy = false;
    return;
  }
  if (first && /\S/.test(want)) { L.record(me.skill, want, prev, true, round.i ? ms : 0); bump(want, 0, ms); }
  round.ms += Math.min(ms, 5000);                        // time on the keys: a walk to the kitchen doesn't count
  round.last = t; span.className = 'd' + (first ? '' : ' e'); round.i++; actor.pulse = 2;
  if (!me.stage) { actor.o.busy = true; const g = round.i / round.text.length, cr = g > .85 ? 2 : g > .5 ? 1 : 0; if (cr > (actor.o.crack || 0)) { actor.o.crack = cr; sound.crack(); } }
  if (want === ' ' || round.i === round.text.length) endWord();
  if (round.i >= round.text.length) return finish();
  round.spans[round.i].classList.add('c'); mark();
}
const bump = (c, e, ms) => { c = c.toLowerCase(); const r = round.res[c] || (round.res[c] = { n: 0, err: 0, ms: 0 }); r.n++; r.err += e; r.ms += Math.min(ms, 2500); };
function endWord() {
  round.words++;
  if (!round.wordSlip) {
    me.combo++; me.log.run = Math.max(me.log.run || 0, me.combo); round.clean++; sound.word(); actor.keen = me.combo >= 5; combo();
    if (me.stage) { if (me.combo % 25 === 0) { react('cheer'); sound.joy(me.stage); } else if (me.combo % 10 === 0) { react('perk'); sound.chirp(me.stage); } else if (round.kind === 'calm') stroke1(); }
  }
  round.wordSlip = false;
  
}

// the calm round: a brush strokes its head, once per clean word
function stroke1() { if (!round.brush) return; round.brush.k = 1.1; if (actor.act !== 'petted') react('petted', { for: 1.3 }); }
function moveBrush(dt) { const h = round?.brush; if (!h) return; h.k = Math.max(0, h.k - dt); const top = actor.headTop(), tx = h.k > 0 ? actor.x + Math.sin(h.k * 9) * 7 : actor.x + 34, ty = h.k > 0 ? top + 1 : top - 8; h.x += (tx - h.x) * Math.min(1, dt * 9); h.y += (ty - h.y) * Math.min(1, dt * 9); }
function drawBrush() { const h = round?.brush; if (h && me?.stage) room.img(fxTile('brush.' + (h.k > 0 && Math.floor(h.k * 6) % 2 ? 1 : 0)), h.x, h.y); }
// clicking the creature is a hello, not care: only practice fills the meters
function stroke(e) {
  if (!actor || !me?.stage || busy || round) return; const r = $('#scene').getBoundingClientRect(), x = (e.clientX - r.left) / r.width * RW, y = (e.clientY - r.top) / r.height * RH; stir(now());
  if (Math.abs(x - actor.x) > 20 || y < actor.headTop() - 6 || y > actor.y + 4) { if (me.trust === 3) { actor.now('walk', { to: x, toY: Math.max(96, Math.min(108, y)), run: 1 }); } return; }
  if (me.trust < 3) actor.now('sulk', { for: 6 }); else { actor.now('petted', { for: 1.8 }); sound.chirp(me.stage); }
}

async function finish() {
  const r = round, s = me.skill, secs = Math.max(1, now() - r.start); r.over = true; onKey = null; room.tick = null; room.drawExtra = room.drawUnder = null; actor.keen = false;
  const chars = r.text.length - 1, res = { wpm: chars / 5 / (secs / 60), acc: 1 - r.slips.size / r.text.replace(/ /g, '').length, full: r.kind === 'placement' || L.allLetters(s), kind: r.kind, t: Date.now() };
  // the calm round is meant to be slow, so it never drags the speed average down
  if (r.kind !== 'calm') { s.rounds.push(res); s.rounds = s.rounds.slice(-200); }
  logRound(me, res, r.ms);
  if (r.kind === 'placement') { L.place(s, r.res); note(me, 'placed', Math.round(res.wpm)); }
  const fresh = r.kind === 'placement' ? '' : L.tryUnlock(s);
  if (fresh) note(me, 'letters', fresh);
  if (!me.stage) { me.practised = me.seen = Date.now(); save(); await hatch(); return naming(res); }
  const was = { needs: { ...me.needs }, plate: me.plate || 0 };
  const fed = r.kind === 'calm' ? null : feed(me, res.acc), forgave = fed ? fed.forgave : care(me, 'love', 16 * (.5 + res.acc / 2)); save();
  await after(res, fresh, forgave, r.kind === 'calm' ? 'love' : 'food', r, fed, was);
}
async function after(res, fresh, forgave, kind, r, fed, was) {
  const got = fed?.got;
  busy = true; results(res, fresh, r, was); actor.dusty = me.trust < 3 || forgave;
  if (kind === 'food') {
    const pl = me.plate || 0;
    // eating: stand so the head, wherever it sits on the body (a snail's far forward, a flower's on top), comes down over the bowl
    if (got === 'ate') { room.plate = pl + fed.ate; room.mouthful = fed.ate / 4; if (fed.kept) say(`${name()} is full. One ${food()} goes on the plate (${pl} of ${PLATE}).`, 5000); const bs = room.bowlX < 128 ? 1 : -1; room.add('fx.starS', room.bowlX, 88, { vy: -8, life: .5 }); await actor.now('walk', { to: room.bowlX + bs * (actor.neck + [0, 13, 13, 15, 20, 20][me.stage]), toY: 101, run: 1 }); actor.dir = -bs; room.onBite = () => sound.munch(); await actor.now('eat', { bites: 4 }); room.onBite = null; room.plate = pl; }
    else if (got === 'plate') { room.plate = pl; room.add('fx.starS', room.bowlX, 88, { vy: -8, life: .5 }); say(`${name()} is full. ${fed.kept === 1 ? `One ${food()} goes` : `The ${foods(2)} go`} on the plate (${pl} of ${PLATE}).`, 5000); await actor.now('hop', { times: 1 }); }
    else if (got === 'full') say(`${name()} is stuffed and the plate is full. No ${foods(2)} needed.`, 5000);
    else say(`No ${foods(2)} this time: they need ${BERRY_ACC * 100}% clean keys.`, 5000);
    refresh();   // the bars on the results screen catch up
  }
  else if (kind === 'love') { await actor.now('petted', { for: 2.4 }); refresh(); }
  if (forgave) { await actor.now('shake'); actor.dusty = false; sound.joy(me.stage); await actor.now('walk', { to: 128, toY: 108, run: 1 }); await actor.now('cheer'); say(`${name()} forgives you.`); }
  else if (me.trust < 3) say(`${name()} is listening. ${3 - me.trust} more and all is forgiven.`);
  else if (res && res.acc >= .97) await actor.now('hop', { times: 2, spin: 1 });
  busy = false; round = null; actor.dusty = me.trust < 3;
  if (me.stage < 5 && L.reached(me.skill, me.stage + 1)) await evolve();
  room.ball.show = true; refresh(); grown();
}
function results(res, fresh, r, was) {
  const slow = Object.entries(r?.res || {}).filter(([c, v]) => /[a-z]/.test(c) && v.err).sort((a, b) => b[1].err / b[1].n - a[1].err / a[1].n).slice(0, 5).map(e => e[0]);
  panel.replaceChildren(el(`<div class="nums"><div><b>${Math.round(res.wpm)}</b><span>wpm</span></div><div><b>${Math.round(res.acc * 100)}%</b><span>clean keys</span></div><div><b>${me.combo}</b><span>clean words in a row</span></div></div>`), careRow(was));
  if (fresh) panel.append(el(`<p><b>${fresh === 'caps' ? 'Capitals and punctuation' : fresh === 'numbers' ? 'Numbers' : 'New letters: ' + [...fresh].join(' ')}</b> from the next lesson on.</p>`));
  if (slow.length) panel.append(el(`<p class="note">Slipped on ${slow.map(c => `<b>${c}</b>`).join(' ')}. They will come back more often.</p>`));
  const row = el('<div class="row"></div>'), a = el('<button type="button" class="main">Another round<kbd>Enter</kbd></button>'), b = el('<button type="button">Back to the clearing<kbd>Esc</kbd></button>'); row.append(a, b); panel.append(row, el('<div id="grow"></div>'));
  const kind = r?.kind === 'calm' ? 'calm' : 'lesson', again = () => { if (!busy) startRound(kind); }, back = () => { if (!busy) { round = null; home(); } };
  a.onclick = again; b.onclick = back; a.disabled = b.disabled = true; onKey = e => { if (e.key === 'Enter') { e.preventDefault(); again(); } if (e.key === 'Escape') back(); };
}
const grown = () => { panel.querySelectorAll('button[disabled]').forEach(b => { b.disabled = false; }); $('#grow')?.replaceChildren(growth()); };

// ---------- games ----------
function chooseGame() {
  panel.replaceChildren(el('<h2>What shall we play?</h2>')); const r = el('<div class="care"></div>');
  const g = [['Fireflies', 'Type a word and it leaps to catch that light. One minute.', playFireflies], ['Ball toss', 'Type the word before the ball comes down. Three drops and the game is over.', playToss],
    ['Tug of war', 'Every key pulls the rope your way, and a friend pulls back. Bring the flag over your line.', playTug], ['Bubbles', 'Letters float up. Pop them before they reach the top. One minute.', playBubbles],
    ['Stepping stones', 'Type the word on the next stone to hop across the river. Stones sink if you wait too long.', playStones], ['Tower', 'Each word typed without a slip adds a block. A slip knocks one off. One minute.', playTower]];
  g.forEach(([t, d, fn], i) => { const b = el(`<button type="button"><span class="t">${t}</span><kbd>${i + 1}</kbd><small>${d}</small></button>`); b.onclick = () => game(fn); r.append(b); });
  const back = el('<button type="button" style="margin-top:14px">Back</button>'); back.onclick = home; panel.append(r, back);
  onKey = e => { if (g[e.key - 1]) { e.preventDefault(); game(g[e.key - 1][2]); } if (e.key === 'Escape') home(); };
}
async function game(fn) {
  round = { game: 1 }; room.thought = null; $('#say').textContent = ''; room.hideBowl = true; room.ball.show = false;
  const set = k => { onKey = k; }; panel.replaceChildren(el('<p class="note center" style="margin-inline:auto">Type the words you see in the clearing. A wrong key costs nothing but time. Escape ends the game.</p>'));
  const rival = new Actor({ ...randomDna(me.dna.species), species: me.dna.species }, me.stage, 84, 103); rival.fx = () => {};
  const recent = (me.skill.rounds || []).slice(-5), wpm = recent.length ? recent.reduce((a, r) => a + r.wpm, 0) / recent.length : 12;
  const began = now(), out = await fn({ room, actor, rival, wpm, letters: () => L.letters(me.skill), skill: me.skill, labels: $('#labels'), keys: set, stage: me.stage, sound, words: n => L.makeWords(me.skill, n, 'game'), record: (c, p, ok, ms) => L.record(me.skill, c, p, ok, ms) });
  onKey = null; room.tick = null; room.drawExtra = room.drawUnder = null; $('#labels').replaceChildren(); room.hideBowl = room.hideBed = false; room.ball.show = true;
  if (!out.score) { round = null; return home(); }
  me.best = me.best || {}; const best = out.score > (me.best[out.id] || 0); if (best) me.best[out.id] = out.score; logGame(me, out.id, out.score, best, (now() - began) * 1000);
  const was = { needs: { ...me.needs }, plate: me.plate || 0 }, forgave = care(me, 'fun', 16 * out.success);   // in proportion to how well it went: all caught or returned = 16
  save(); busy = true;
  panel.replaceChildren(el(`<div class="nums"><div><b>${out.score}</b><span>${out.unit}</span></div><div><b>${Math.round(out.success * 100)}%</b><span>${{ toss: 'returned', fireflies: 'caught', tug: 'of the way', bubbles: 'popped', stones: 'stepped', tower: 'clean words' }[out.id] || ''}</span></div><div><b>${me.best[out.id]}</b><span>your best</span></div></div>`), careRow(was));
  const row = el('<div class="row"></div>'), a = el('<button type="button" class="main" disabled>Again<kbd>Enter</kbd></button>'), b = el('<button type="button" disabled>Back to the clearing<kbd>Esc</kbd></button>'); row.append(a, b); panel.append(row, el('<div id="grow"></div>'));
  a.onclick = () => { if (!busy) game(fn); }; b.onclick = () => { if (!busy) home(); };
  await actor.now(best ? 'cheer' : 'hop', { times: 2 }); sound.joy(me.stage); refresh(); onKey = e => { if (e.key === 'Enter') { e.preventDefault(); a.click(); } if (e.key === 'Escape') b.click(); };
  if (forgave) { await actor.now('shake'); say(`${name()} forgives you.`); } busy = false; round = null; actor.dusty = me.trust < 3; refresh(); grown();
}

// ---------- hatching and growing ----------
async function hatch() {
  busy = true; panel.replaceChildren(); actor.x = 128; actor.y = 103; const c = room.ctx;
  for (const k of [2, 3]) { actor.start('egg', { busy: 1, crack: k }); sound.crack(); await wait(1300); }
  const top = drawShell(me.dna, 'top'), bottom = drawShell(me.dna, 'bottom'); let t = 0, stage = 'peek';
  me.stage = 1; note(me, 'stage', 1); actor.setStage(1); me.practised = me.seen = Date.now(); save(); sound.grow(); room.burst(128, 92);
  actor.render = ctx => {                                   // the lid flies off; the hatchling looks out of the lower half
    const p = { body: 'sit', eye: t < .9 ? 'closed' : t < 1.6 ? 'wide' : t % 2 > 1.85 ? 'closed' : 'open', mouth: t < 1.6 ? 'small' : 'smile', face: t < 1.8 ? 0 : t < 2.6 ? -2 : t < 3.4 ? 2 : 0, headDy: t < .9 ? 4 : t < 1.1 ? 2 : 0 };
    actor.blit(ctx, actor.sprite(1, p), false, 128, 103 - 3);
    if (stage === 'peek') actor.blit(ctx, bottom, false, 128, 103);
    if (t < .8) actor.blit(ctx, top, false, 128 + t * 26, 103 - Math.sin(t / .8 * Math.PI) * 34 + t * 10);
  };
  room.tick = dt => { t += dt; }; await wait(4300); delete actor.render; room.tick = null;
  room.burst(128, 96, 8); await actor.now('hop', { times: 2 }); sound.chirp(1); await actor.now('petted', { for: 1.2 }); busy = false; void c;
}
function naming(res) {
  round = null; refresh(); panel.replaceChildren(el(`<div class="center"><h2>A ${SPECIES[me.dna.species].name}, brand new</h2><p class="note" style="margin-inline:auto">You typed ${Math.round(res.wpm)} wpm at ${Math.round(res.acc * 100)}%. It grows with your speed and accuracy, and it stays happy if you keep coming back. What is it called?</p></div>`));
  const f = el('<form class="row" style="justify-content:center"><input maxlength="12" aria-label="Name" autocomplete="off" spellcheck="false"><button class="main">That is its name</button></form>'); panel.append(f); f.querySelector('input').focus();
  f.onsubmit = e => { e.preventDefault(); me.petName = f.querySelector('input').value.trim() || SPECIES[me.dna.species].name; save(); document.activeElement.blur(); actor.now('hop', { times: 1 }); sound.chirp(1); home(); };
}
async function evolve() {
  busy = true; const from = me.stage, to = from + 1; say('', 0); await actor.now('walk', { to: 128, toY: 104, run: 1 }); await actor.now('shake'); await actor.now('pose', { for: .5, pose: { body: 'sit', eye: 'closed', mouth: 'small', headDy: 1 } });
  let t = 0; const T = 3.4, p = { body: 'sit', eye: 'closed', mouth: 'small' }; room.tick = dt => { t += dt; }; sound.grow();
  actor.render = ctx => {                                   // old and new outlines trade places, faster and faster
    const k = t / T, s = Math.floor(Math.pow(k, 2.2) * 22) % 2 ? to : from, white = k > .12;
    if (Math.random() < .3) room.add('fx.starS', 128 + (Math.random() - .5) * 60, 100 - Math.random() * 50, { vy: -20, life: .5 });
    actor.blit(ctx, actor.sprite(k > .95 ? to : s, p, white), false, 128, 104);
  };
  await wait(T * 1000); delete actor.render; room.tick = null; me.stage = to; note(me, 'stage', to); actor.setStage(to); save(); room.burst(128, 80, 20); sound.joy(to);
  await actor.now('pose', { for: .9, pose: { body: 'sit', eye: 'wide', mouth: 'open' } }); await actor.now('cheer'); say(`${name()} is ${/^[aeiou]/.test(STAGES[to]) ? 'an' : 'a'} ${STAGES[to]} now!`, 6000); busy = false;
}
