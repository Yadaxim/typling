// The two games. Both use the player's own letters and weak spots, through words().
import { rnd, fxTile, ballTile, RW, RH } from './room.js';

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

