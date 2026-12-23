// The games. They all use the player's own letters and weak spots, through words().
import { rnd, fxTile, propTile, ballTile, RW, RH } from './room.js';

const put = (span, x, y) => { span.style.left = x / RW * 100 + '%'; span.style.top = y / RH * 100 + '%'; };
const show = (span, w, i) => { span.innerHTML = ''; const b = document.createElement('b'); b.textContent = w.slice(0, i); span.append(b, w.slice(i)); };

// words drift past as fireflies; finish a word and the creature leaps for it
export function playFireflies({ room, actor, labels, keys, words, sound, record }) {
  return new Promise(done => {
    const list = words(60), flies = []; let t = 0, next = .4, score = 0, missed = 0, cur = null, last = 0, ended = false, n = 0;
    const hud = document.createElement('span'); hud.className = 'hud'; labels.append(hud);
    const ready = () => actor.start('sit', { for: 99, look: 0 }); actor.now('walk', { to: 128, toY: 104, run: 1 }).then(ok => ok && ready());
    const spawn = () => { const used = flies.map(f => f.w[0]); let k = list.findIndex(w => !used.includes(w[0])); if (k < 0) return; const w = list.splice(k, 1)[0]; if (list.length < 10) list.push(...words(30)); const dir = n++ % 2 ? 1 : -1, s = document.createElement('span'); s.textContent = w; labels.append(s); flies.push({ w, i: 0, dir, x: dir > 0 ? 26 : 230, y: rnd(26, 52), v: rnd(9, 13) + t * .09, s, p: rnd(0, 6) }); };
    // success = caught out of caught + escaped; flies still out when time runs out don't count
    const end = () => { if (ended) return; ended = true; keys(null); flies.forEach(f => f.s.remove()); done({ id: 'fireflies', score, unit: 'fireflies caught', success: score / Math.max(1, score + missed) }); };
    room.tick = dt => {
      t += dt; next -= dt; hud.textContent = `${score} caught   ${Math.max(0, Math.ceil(60 - t))}s`;
      if (next <= 0 && flies.filter(f => !f.hit).length < 5) { spawn(); next = Math.max(1.1, 2.6 - t * .02); }
      for (const f of flies) { if (f.hit) { f.hit -= dt; if (f.hit <= 0) { f.gone = true; score++; sound.chirp(actor.stage); room.burst(f.x, f.y, 8); } continue; } f.x += f.v * f.dir * dt; f.y += Math.sin(t * 2 + f.p) * 5 * dt; put(f.s, f.x, f.y + 6); if (f.x < 20 || f.x > 236) { f.gone = true; missed++; if (cur === f) cur = null; } }
      for (let i = flies.length - 1; i >= 0; i--) if (flies[i].gone) { flies[i].s.remove(); flies.splice(i, 1); }
      if (t >= 60) end();
    };
    room.drawExtra = () => { for (const f of flies) room.img(fxTile('firefly.' + (Math.floor(room.t * 12 + f.p) % 2)), f.x, f.y); };
    keys(e => {
      if (e.key === 'Escape') return end(); if (e.key.length !== 1 || e.repeat) return; e.preventDefault(); const now = performance.now();
      if (!cur) { cur = flies.filter(f => !f.hit && f.w[0] === e.key)[0] || null; if (!cur) return; cur.s.classList.add('on'); last = 0; }
      const ok = e.key === cur.w[cur.i]; record(cur.w[cur.i], cur.w[cur.i - 1], ok, last ? now - last : 0); last = now; if (!ok) return;
      cur.i++; show(cur.s, cur.w, cur.i);
      if (cur.i === cur.w.length) { const f = cur; cur = null; f.hit = .3; f.s.remove(); sound.word(); actor.now('leap', { x: Math.max(30, Math.min(226, f.x)), h: Math.max(10, (actor.y - f.y) - 20), T: .6 }).then(ok2 => ok2 && !ended && ready()); }
    });
  });
}

// the ball comes in an arc; type the word before it lands and the creature heads it back
export function playToss({ room, actor, labels, keys, words, sound, record }) {
  return new Promise(done => {
    let list = words(40), w, i, t, T, score = 0, drops = 0, phase = 'in', ended = false, last = 0, ball = { x: 30, y: 60, r: 0 }, spot = 150, from = 24;
    const hud = document.createElement('span'); hud.className = 'hud'; const s = document.createElement('span'); s.className = 'on'; labels.append(hud, s);
    const ready = () => { actor.dir = -1; actor.start('stand', { for: 99, look: 2, up: 1 }); };
    const serve = () => { if (list.length < 5) list = words(40); w = list.shift(); i = 0; t = 0; last = 0; T = Math.max(1.5, 1.6 + w.length * .55 - score * .05) ; phase = 'in'; from = 24; show(s, w, 0); s.hidden = false; };
    const end = () => { if (ended) return; ended = true; keys(null); done({ id: 'toss', score, unit: 'balls returned', success: score / Math.max(1, score + drops) }); };
    const h = () => actor.headTop() - 4;
    actor.now('walk', { to: spot + 10, toY: 104, run: 1 }).then(() => { ready(); serve(); });
    phase = 'wait'; s.hidden = true;
    room.tick = dt => {
      hud.textContent = `${score} returned   ${'o'.repeat(3 - drops)}${'.'.repeat(drops)}`; if (phase === 'wait') return; t += dt; ball.r += dt * 7;
      const arc = (a, b, ya, yb, u, top) => { ball.x = a + (b - a) * u; ball.y = ya + (yb - ya) * u - 4 * u * (1 - u) * top; };
      if (phase === 'in') { const u = Math.min(1, t / T); arc(from, spot, 70, h(), u, 34); if (u >= 1) { if (i >= w.length) { phase = 'out'; t = 0; score++; sound.bat(); room.burst(ball.x, ball.y, 5); actor.now('hop', { times: 1, eye: score % 5 ? 'happy' : 'wide' }).then(ok => ok && !ended && ready()); s.hidden = true; } else { phase = 'drop'; t = 0; drops++; s.hidden = true; ball.y0 = ball.y; sound.oops(actor.stage); actor.now('startle'); } } }
      else if (phase === 'out') { const u = Math.min(1, t / .8); arc(spot, 24, ball.yh ?? h(), 70, u, 30); if (u >= 1) serve(); }
      else if (phase === 'drop') { const fall = Math.min(1, t / .3); ball.x = spot - Math.min(1.2, t) * 46; ball.y = t < .3 ? ball.y0 + (102 - ball.y0) * fall * fall : 102 - Math.abs(Math.sin((t - .3) * 6)) * 12 * Math.max(0, 1 - (t - .3)); if (t > 1.2) { phase = 'fetch'; actor.now('walk', { to: ball.x + 12, run: 1 }).then(() => { if (ended) return; actor.now('hop', { times: 1 }); ball.x = -20; setTimeout(() => { if (ended) return; if (drops >= 3) return end(); actor.now('walk', { to: spot + 10, run: 1 }).then(() => { ready(); serve(); }); }, 600); }); } }
      if (!s.hidden) put(s, ball.x, Math.max(16, ball.y - 18));
    };
    room.drawExtra = () => { if (phase !== 'wait') room.img(ballTile(ball.r), ball.x, ball.y + 5); };
    keys(e => {
      if (e.key === 'Escape') return end(); if (e.key.length !== 1 || e.repeat || phase !== 'in' || i >= w.length) return; e.preventDefault(); const now = performance.now(), ok = e.key === w[i];
      record(w[i], w[i - 1], ok, last ? now - last : 0); last = now; if (!ok) return; i++; show(s, w, i);
      if (i === w.length) { sound.word(); if (t < T - .45) { const u = t / T; T = .45 / Math.max(.02, 1 - u); t = u * T; } }   // typed early: the ball hurries in
    });
  });
}


// ---------------------------------------------------------------- the four games added 2026-12-22
// Each resolves with { id, score, unit, success } like the two above; success (0..1) decides the fun it gives.

// tug of war: every right key pulls the flag your way, a finished word pulls hard; the rival pulls back all the
// time, a little harder every second. Its strength follows your own speed, so it is a close match at any level.
export function playTug({ room, actor, rival, labels, keys, words, sound, record, wpm }) {
  return new Promise(done => {
    let list = words(40), w = '', i = 0, t = 0, p = 0, best = 0, score = 0, ended = false, last = 0;
    const hud = document.createElement('span'); hud.className = 'hud'; const s = document.createElement('span'); s.className = 'on'; labels.append(hud, s);
    const cps = Math.max(.8, (wpm || 12) * 5 / 60), PER = 1 / (cps * 25), LIMIT = 60;   // keys a second you usually type; one key's pull
    // at your usual pace (word bonus included) you win in about half a minute; at half your pace it is a close thing
    const next = () => { if (list.length < 5) list = words(40); w = list.shift(); i = 0; show(s, w, 0); };
    const end = win => { if (ended) return; ended = true; keys(null); s.remove(); const success = win ? 1 : (best + 1) / 2;   // a win is full fun; otherwise how close the flag came to your line
      (win ? actor.now('cheer') : actor.now('startle')).then(() => done({ id: 'tug', score, unit: win ? 'words, and you won!' : win === false ? 'words, it won this time' : 'words, time is up', success })); };
    actor.x = 172; actor.y = 103; actor.dir = -1; rival.x = 84; rival.y = 103; rival.dir = 1;
    actor.now('pull', { for: 99 }); rival.start('pull', { for: 99 }); next();
    room.tick = dt => {
      if (ended) { rival.update(dt, () => ['stand', { for: 9 }]); return; }
      t += dt; rival.update(dt, () => ['pull', { for: 99 }]);
      const pullBack = .55 / 25 * (1 + t / 60);                                          // per second, a little stronger all the time
      p -= pullBack * dt; if (Math.random() < dt * 1.2) rival.pulse = 1;
      p = Math.max(-1, Math.min(1, p)); best = Math.max(best, p); const off = p * 34; actor.x = 172 + off; rival.x = 84 + off;
      hud.textContent = `${score} words   ${Math.max(0, Math.ceil(LIMIT - t))}s`;
      put(s, 128 + off, 56);
      if (p >= 1) end(true); else if (p <= -1) end(false); else if (t >= LIMIT) end(null);
    };
    room.drawUnder = c => { c.fillStyle = '#e8d9b0'; for (const x of [128 - 34, 128 + 34]) for (let k = 0; k < 10; k += 2) c.fillRect(x, 100 + k, 1, 1); rival.render(c); };   // the two lines on the ground, and the friend
    room.drawExtra = c => {
      const off = p * 34, y = 97, x0 = rival.x + 8, x1 = actor.x - 8;
      c.fillStyle = '#7a5a34'; c.fillRect(Math.round(x0), y + 1, Math.round(x1 - x0), 1); c.fillStyle = '#c9a463'; c.fillRect(Math.round(x0), y, Math.round(x1 - x0), 1);
      c.fillStyle = '#7a5a34'; for (let x = Math.round(x0) + ((t * 30 | 0) % 3); x < x1; x += 3) c.fillRect(x, y, 1, 1);
      room.img(fxTile('fx.flag'), 128 + off, y + 1);
    };
    keys(e => {
      if (e.key === 'Escape') return end(null); if (ended || e.key.length !== 1 || e.repeat) return; e.preventDefault();
      const now = performance.now(), ok = e.key === w[i]; record(w[i], w[i - 1], ok, last ? now - last : 0); last = now;
      if (!ok) { p -= .02; sound.oops(actor.stage); return; }
      i++; p += PER; show(s, w, i);
      if (i === w.length) { score++; p += PER * 2; actor.pulse = 1; sound.word(); room.burst(128 + p * 34, 92, 5); next(); }
    });
  });
}

// bubbles: single letters float up; type a letter to pop the lowest bubble that has it. A bubble that reaches the top
// is lost. One minute; for the youngest: no words, only keys.
export function playBubbles({ room, actor, labels, keys, letters, sound, record }) {
  return new Promise(done => {
    let t = 0, nextAt = .3, popped = 0, missed = 0, ended = false, last = 0; const bubbles = [], LIMIT = 60;
    const hud = document.createElement('span'); hud.className = 'hud'; labels.append(hud);
    const pool = () => { const l = letters(); return l[Math.floor(Math.random() * l.length)]; };
    const spawn = () => { const used = bubbles.map(b => b.c); let c = pool(); for (let k = 0; k < 6 && used.includes(c); k++) c = pool(); const s = document.createElement('span'); s.className = 'bubble'; s.textContent = c; labels.append(s); bubbles.push({ c, s, x: rnd(30, 226), y: 112, v: rnd(9, 12) + t * .16, p: rnd(0, 6) }); };
    const end = () => { if (ended) return; ended = true; keys(null); bubbles.forEach(b => b.s.remove()); actor.now('cheer').then(() => done({ id: 'bubbles', score: popped, unit: 'bubbles popped', success: popped / Math.max(1, popped + missed) })); };
    actor.now('walk', { to: 128, toY: 106, run: 1 }).then(ok => ok && !ended && actor.start('sit', { for: 99 }));
    room.tick = dt => {
      if (ended) return; t += dt; nextAt -= dt;
      if (nextAt <= 0 && bubbles.length < 5) { spawn(); nextAt = Math.max(.7, 1.9 - t * .02); }
      for (const b of bubbles) { b.y -= b.v * dt; b.x += Math.sin(t * 1.5 + b.p) * 6 * dt; put(b.s, b.x, b.y - 3.5); if (b.y < 14) { b.gone = true; missed++; sound.oops(actor.stage); } }
      for (let k = bubbles.length - 1; k >= 0; k--) if (bubbles[k].gone) { bubbles[k].s.remove(); bubbles.splice(k, 1); }
      hud.textContent = `${popped} popped   ${Math.max(0, Math.ceil(LIMIT - t))}s`; if (t >= LIMIT) end();
    };
    room.drawExtra = () => { for (const b of bubbles) room.img(fxTile('fx.bubble'), b.x, b.y); };
    keys(e => {
      if (e.key === 'Escape') return end(); if (ended || e.key.length !== 1 || e.repeat) return; e.preventDefault();
      const now = performance.now(), hit = bubbles.filter(b => b.c === e.key).sort((a, b) => a.y - b.y).pop();
      record(hit ? hit.c : e.key, '', !!hit, last ? now - last : 0); last = now;
      if (!hit) return; hit.gone = true; popped++; room.burst(hit.x, hit.y, 7); sound.chirp(actor.stage); actor.pulse = 1; if (popped % 5 === 0) actor.now('hop', { times: 1 }).then(ok => ok && !ended && actor.start('sit', { for: 99 }));
    });
  });
}

// stepping stones: a river; type the word on the next stone and the creature hops onto it. A stone sinks a while
// after it is landed on (a little sooner each time), so a steady pace matters more than bursts. Three splashes and
// the game is over; twenty stones reach the far bank. Bigger creatures get bigger stones, further apart.
// the stone and the gap between stones for a creature of this stage: bigger creatures need more room to land
export const stonesFor = stage => [{ name: 'stone', gap: 34 }, { name: 'stone.mid', gap: 40 }, { name: 'stone.big', gap: 46 }][stage >= 4 ? 2 : stage >= 3 ? 1 : 0];
export function playStones({ room, actor, labels, keys, words, sound, record }) {
  return new Promise(done => {
    let list = words(40), i = 0, crossed = 0, splashes = 0, ended = false, last = 0, t = 0, busy = true, scroll = 0, target = 0;
    const { name: STONE, gap: GAP } = stonesFor(actor.stage), GOAL = 20, stones = [], hud = document.createElement('span'); hud.className = 'hud'; labels.append(hud);
    const s = document.createElement('span'); s.className = 'on'; labels.append(s);
    const word = () => { if (list.length < 5) list = words(40); return list.shift(); };
    for (let k = 0; k <= GOAL; k++) stones.push({ x: 66 + k * GAP, w: k ? word() : '', sink: 0, timer: 0, down: false });
    const at = () => stones[crossed], nextStone = () => stones[crossed + 1];
    const end = () => { if (ended) return; ended = true; keys(null); s.remove(); done({ id: 'stones', score: crossed, unit: crossed >= GOAL ? 'stones, and across the river!' : 'stones crossed', success: crossed / Math.max(1, crossed + splashes) }); };
    const hopTo = async st => { busy = true; actor.dir = 1; await actor.now('leap', { x: st.x - scroll, h: 10, T: .45 }); actor.x = st.x - scroll; actor.y = 102; busy = false; st.timer = Math.max(2.6, 6 - crossed * .18); };
    actor.now('walk', { to: 36, toY: 102, run: 1 }).then(async () => { if (ended) return; actor.dir = 1; await hopTo(stones[0]); actor.start('stand', { for: 99, look: 2 }); });
    room.hideBed = true;
    room.tick = async dt => {
      if (ended) return; t += dt;
      const here = at(), n = nextStone();
      if (!busy) { scroll += (target - scroll) * Math.min(1, dt * 3); if (here) actor.x = here.x - scroll; }      // the river slides along; the creature rides its stone
      if (!busy && here && !here.down) { here.timer -= dt; if (here.timer < 1.2) here.sink = Math.min(4, here.sink + dt * 3.3); }
      if (!busy && here && here.timer <= 0 && !here.down) {               // it sank under the creature: splash, swim to the next stone
        here.down = true; splashes++; sound.oops(actor.stage); room.burst(actor.x, 100, 8); busy = true; s.hidden = true;
        await actor.now('shake'); if (splashes >= 3 || !stones[crossed + 1]) return end();
        crossed++; i = 0; await hopTo(stones[crossed]); target = Math.max(0, stones[crossed].x - 90); actor.start('stand', { for: 99, look: 2 });
      }
      if (n && !busy) { show(s, n.w, i); put(s, n.x - scroll, 76); s.hidden = false; } else s.hidden = true;
      hud.textContent = `${crossed} of ${GOAL}   ${'o'.repeat(3 - splashes)}${'.'.repeat(splashes)}`;
    };
    room.drawUnder = c => {
      c.fillStyle = '#3f8a96'; c.fillRect(46, 94, RW - 46, 21); c.fillStyle = '#5fb0b5'; c.fillRect(46, 94, RW - 46, 2);
      c.fillStyle = '#c4ece2'; for (let k = 0; k < 11; k++) { const x = (k * 37 + t * 14) % (RW - 50) + 48; c.fillRect(Math.round(x), 99 + (k * 5) % 13, 3, 1); }
      c.fillStyle = '#7b5847'; c.fillRect(45, 94, 2, 21);
      for (const st of stones) { const x = st.x - scroll; if (x < 40 || x > RW + 10 || st.down) continue; room.img(propTile(STONE), x, 103 + Math.round(st.sink)); }
    };
    keys(e => {
      if (e.key === 'Escape') return end(); const n = nextStone(); if (ended || busy || !n || e.key.length !== 1 || e.repeat) return; e.preventDefault();
      const now = performance.now(), ok = e.key === n.w[i]; record(n.w[i], n.w[i - 1], ok, last ? now - last : 0); last = now; if (!ok) return;
      i++; show(s, n.w, i);
      if (i === n.w.length) { sound.word(); i = 0; crossed++; s.hidden = true; hopTo(n).then(() => { target = Math.max(0, n.x - 90); if (crossed >= GOAL) { busy = true; actor.now('cheer').then(end); } else actor.start('stand', { for: 99, look: 2 }); }); }
    });
  });
}

// tower: each clean word drops a block on the tower; a word with a slip in it knocks the top block off instead.
// It rewards care more than speed. One minute, or twelve blocks high.
export function playTower({ room, actor, labels, keys, words, sound, record }) {
  return new Promise(done => {
    let list = words(40), w = '', i = 0, slip = false, clean = 0, total = 0, ended = false, last = 0, t = 0;
    const blocks = room.blocks = [], falling = [], TOP = 12, X = 104, LIMIT = 60, COLOURS = ['wood', 'red', 'blue', 'green'];
    const hud = document.createElement('span'); hud.className = 'hud'; const s = document.createElement('span'); s.className = 'on'; labels.append(hud, s);
    const next = () => { if (list.length < 5) list = words(40); w = list.shift(); i = 0; slip = false; show(s, w, 0); };
    const end = () => { if (ended) return; ended = true; keys(null); s.remove(); for (const f of falling) if (f.land !== undefined && !f.done && blocks.length < TOP) { f.y = topY(); blocks.push(f); } falling.length = 0; actor.now(blocks.length >= TOP ? 'cheer' : 'hop', { times: 2 }).then(() => done({ id: 'tower', score: blocks.length, unit: blocks.length >= TOP ? 'blocks, all the way up!' : 'blocks high', success: total ? clean / total : 0 })); };
    actor.now('walk', { to: 170, toY: 104, run: 1 }).then(ok => { if (ok && !ended) { actor.dir = -1; actor.start('sit', { for: 99 }); } });
    next();
    const topY = () => 104 - blocks.length * 7;
    room.tick = dt => {
      if (ended) return; t += dt;
      // a block on its way down aims at the first free slot above the ones already landed and the ones falling ahead of it,
      // worked out again every frame, so quick words stack in order and a knocked-off block never leaves a gap
      let ahead = 0;
      for (const f of falling) {
        f.vy += 220 * dt; f.y += f.vy * dt; f.x += f.vx * dt; f.r = (f.r || 0) + dt * f.vx / 8;
        if (f.land !== undefined) { f.land = topY() - ahead * 7; if (f.y >= f.land && !ahead) { f.y = f.land; f.done = true; blocks.push(f); sound.bat(); } else { f.y = Math.min(f.y, f.land); ahead++; } }
        if (f.y > 140) f.done = true;
      }
      for (let k = falling.length - 1; k >= 0; k--) if (falling[k].done) falling.splice(k, 1);
      put(s, X, Math.max(14, topY() - 26)); hud.textContent = `${blocks.length} high   ${Math.max(0, Math.ceil(LIMIT - t))}s`;
      if (t >= LIMIT || blocks.length >= TOP) end();
    };
    const blockTile = c => room.tintedProp('block', c);
    room.drawExtra = () => { for (const b of blocks) room.img(blockTile(b.c), X + b.dx, b.y); for (const f of falling) room.img(blockTile(f.c), f.x, f.y); };
    keys(e => {
      if (e.key === 'Escape') return end(); if (ended || e.key.length !== 1 || e.repeat) return; e.preventDefault();
      const now = performance.now(), ok = e.key === w[i]; record(w[i], w[i - 1], ok, last ? now - last : 0); last = now;
      if (!ok) { if (!slip) { slip = true; actor.now('flinch').then(o => o && !ended && actor.start('sit', { for: 99 })); } return; }
      i++; show(s, w, i); if (i < w.length) return;
      total++;
      if (!slip) { clean++; sound.word(); const up = falling.filter(f => f.land !== undefined), land = topY() - up.length * 7; falling.push({ c: COLOURS[Math.floor(Math.random() * 4)], x: X, y: Math.min(land - 50, ...up.map(f => f.y - 7)), vy: 0, vx: 0, land, dx: Math.round(rnd(-1.4, 1.4)) }); }
      else if (blocks.length) { const b = blocks.pop(); falling.push({ ...b, x: X + b.dx, vy: -40, vx: rnd(30, 50) * (Math.random() < .5 ? -1 : 1) }); sound.oops(actor.stage); }
      next();
    });
  });
}
