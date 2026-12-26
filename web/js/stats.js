// The progress screen: the creature's album, speed and accuracy over time, the keyboard, the days, the games, the diary.
import * as L from './lessons.js';
import { STAGES } from './creature.js';
import { series, totals, calendar, ensureLog } from './log.js';

export const GAMES = { fireflies: ['Fireflies', 'caught'], toss: ['Ball toss', 'returned'], tug: ['Tug of war', 'words'], bubbles: ['Bubbles', 'popped'], stones: ['Stepping stones', 'stones'], tower: ['Tower', 'blocks'] };
const el = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = o => t => new Date(t).toLocaleDateString('en-GB', o);
const short = fmt({ day: 'numeric', month: 'short' }), long = fmt({ weekday: 'short', day: 'numeric', month: 'short' }), full = fmt({ day: 'numeric', month: 'long', year: 'numeric' });
const plural = (n, w) => `${n.toLocaleString('en-GB')} ${w}${n === 1 ? '' : 's'}`;
export const duration = ms => { const m = Math.round(ms / 60000); return m < 1 ? 'under 1 min' : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
const an = w => (/^[aeiou]/.test(w) ? 'an ' : 'a ') + w;

// speed of one key, in the same steps as the creature's growth
const STEPS = [[0, 'under 14'], [14, '14 to 24'], [25, '25 to 39'], [40, '40 to 59'], [60, '60 and up']];
export const keySpeed = r => r?.ms ? 12000 / r.ms : 0;
export const keyStep = r => { const v = Math.round(keySpeed(r)); return STEPS.findLastIndex(s => v >= s[0]); };
const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

export function statsView(me, { name, portrait }) {
  const log = ensureLog(me), T = totals(me), box = el('<div class="stats"></div>'), tip = el('<div class="tip" hidden></div>');
  const part = (title, cls, ...kids) => { const s = el(`<section class="${cls}"><h3>${title}</h3></section>`); s.append(...kids.filter(Boolean)); box.append(s); return s; };
  const showTip = (html, x, y) => { tip.innerHTML = html; tip.hidden = false; const b = box.getBoundingClientRect(), w = tip.offsetWidth; tip.style.left = Math.max(0, Math.min(b.width - w, x - b.left - w / 2)) + 'px'; tip.style.top = y - b.top - tip.offsetHeight - 12 + 'px'; };
  const hideTip = () => { tip.hidden = true; };

  // ---- the album: every form so far (never the ones to come: they are a surprise)
  const album = el(`<div class="album up${me.stage}"></div>`), when = s => s ? log.notes.find(n => n.k === 'stage' && n.v === s)?.t : me.born;
  for (let s = 0; s <= me.stage; s++) { const f = el(`<figure><figcaption>${STAGES[s]}<small>${when(s) ? short(when(s)) : '&nbsp;'}</small></figcaption></figure>`); f.prepend(portrait(me.dna, s)); album.append(f); }
  part(`${esc(name)} so far`, 'wide', album);

  // ---- the numbers
  const since = log.since > (me.born || 0) + 60000 ? short(log.since) : '';
  const fact = (v, t) => `<div><b>${v}</b><span>${t}</span></div>`;
  box.append(el(`<div class="nums wide">${T.fastest ? fact(Math.round(T.fastest), 'fastest wpm') : ''}${T.run ? fact(T.run, 'clean words in a row') : ''}${fact(T.keys.toLocaleString('en-GB'), 'letters typed')}${fact(T.days, T.days === 1 ? 'day of practice' : 'days of practice')}${T.ms ? fact(duration(T.ms), 'typing' + (since ? ` since ${since}` : '')) : ''}</div>`));

  // ---- speed and accuracy: two charts, one above the other, sharing the same days
  const S = series(me), P = S.pts;
  if (P.length < 2) part('Speed', 'wide', el('<p class="note">Two more rounds and there is a line to draw here.</p>'));
  else {
    const goal = Math.min(5, me.stage + 1), first = P[0], now = L.level(me.skill), ups = log.notes.filter(n => n.k === 'letters');
    const per = { round: 'One point for each round. After three days of practice, one for each day.', day: 'One point for each day, the average of its rounds.', week: 'One point for each week, the average of its rounds.' }[S.unit];
    // letters that arrived between the previous point and this one explain a dip
    const got = P.map((p, i) => S.unit === 'round' ? [] : ups.filter(n => n.t < p.t + (S.unit === 'week' ? 6.5 : .5) * 86400e3 && (i ? n.t >= P[i - 1].t + (S.unit === 'week' ? 6.5 : .5) * 86400e3 : true)).map(n => n.v));
    const label = p => S.unit === 'round' ? long(p.t) : S.unit === 'week' ? 'week of ' + short(p.t) : long(p.t);
    const text = i => `<b>${Math.round(P[i].wpm)} wpm</b> <b>${Math.round(P[i].acc * 100)}%</b><br>${label(P[i])}${S.unit === 'round' ? '' : ', ' + plural(P[i].n, 'round')}${got[i].length ? `<br>new: ${esc(got[i].map(letterName).join(', '))}` : ''}`;
    const marks = L.MARKS.slice(1, goal + 1).map((m, i) => ({ v: m.wpm, name: STAGES[i + 1] }));
    const top = Math.max(marks.at(-1).v, ...P.map(p => p.wpm)) * 1.12, low = Math.min(80, Math.floor(Math.min(...P.map(p => p.acc)) * 10) * 10);
    const charts = el('<div class="charts"></div>'), A = [];
    const link = i => A.forEach(c => c.point(i));
    A.push(chart({ title: 'Speed, in words per minute', pts: P.map(p => [p.x, p.wpm]), min: 0, max: top, lines: marks, h: 230, news: got.map(g => g.length > 0), over: link, tip: (i, x, y) => i < 0 ? hideTip() : showTip(text(i), x, y) }));
    A.push(chart({ title: 'Clean keys, in %', pts: P.map(p => [p.x, p.acc * 100]), min: low, max: 101, lines: [low, (low + 100) / 2, 100].map(v => ({ v, name: '' })), h: 130, over: link, tip: (i, x, y) => i < 0 ? hideTip() : showTip(text(i), x, y), ends: [label(P[0]), label(P.at(-1))] }));
    charts.append(...A.map(a => a.node));
    const rose = S.unit !== 'round' && now.wpm - first.wpm >= 1 ? el(`<p>${S.unit === 'day' ? 'On your first day' : 'In your first week'} you typed <b>${Math.round(first.wpm)} wpm</b>. Your last five rounds: <b>${Math.round(now.wpm)} wpm</b>.</p>`) : null;
    const table = el(`<details><summary>Show as a table</summary><table><thead><tr><th>${S.unit}</th><th>wpm</th><th>clean keys</th><th>rounds</th></tr></thead><tbody>${P.map((p, i) => `<tr><td>${label(p)}</td><td>${Math.round(p.wpm)}</td><td>${Math.round(p.acc * 100)}%</td><td>${p.n}</td></tr>`).reverse().join('')}</tbody></table></details>`);
    part('Speed and accuracy', 'wide', rose, charts, el(`<p class="note">${per} The dotted lines are the speeds each form needs${got.some(g => g.length) ? '; a small square at the bottom means new letters arrived, which often slows you down for a while' : ''}.</p>`), table);
  }

  // ---- the keyboard
  const kb = el('<div class="kmap"></div>'), read = el('<p class="note" aria-live="polite">Point at a key to see how it is going.</p>'), open = L.letters(me.skill);
  ROWS.forEach((r, i) => { const d = el(`<div style="margin-left:${i * 22}px"></div>`); for (const c of r) {
    const k = me.skill.keys[c], seen = k?.n > 0 && k.ms > 0, miss = seen && k.n >= 8 && k.err > .1;
    const line = !seen ? `<b>${c}</b>: ${open.includes(c) ? 'not typed yet' : 'comes later'}` : `<b>${c}</b>: ${Math.round(keySpeed(k))} wpm, ${Math.round((1 - k.err) * 100)}% clean lately, typed ${plural(k.n, 'time')}`;
    const b = el(`<button type="button" class="${seen ? 's' + keyStep(k) : 'none'}${miss ? ' miss' : ''}" aria-label="${esc(line.replace(/<\/?b>/g, ''))}">${c}</button>`); b.onmouseenter = b.onfocus = b.onclick = () => { read.innerHTML = line; }; d.append(b); } kb.append(d); });
  part('Your keys', '', kb, el(`<p class="legend">${STEPS.map(([, t], i) => `<span><i class="s${i}"></i>${t}</span>`).join('')}<span>wpm</span><span><i class="s1 miss"></i>often missed</span></p>`), read);

  // ---- the days
  const cal = el('<div class="cal"></div>'), weeks = Math.ceil((Date.now() - new Date(Object.keys(log.days).sort()[0] || Date.now())) / 6048e5) + 1, W = calendar(me, Math.max(8, Math.min(18, weeks))), rounds = d => (d.l || 0) + (d.c || 0) + (d.g || 0);
  cal.append(el('<div class="names"><span>Mon</span><span></span><span>Wed</span><span></span><span>Fri</span><span></span><span>Sun</span></div>'));
  W.forEach((col, i) => { const m = fmt({ month: 'short' }), c = el(`<div><small>${col[0] && (!i || m(col[0].t) !== m(W[i - 1][0].t)) ? m(col[0].t) : ''}</small></div>`); for (const x of col) { const n = x?.d ? Math.max(1, rounds(x.d)) : 0, s = el(`<i class="${!x ? 'gone' : n >= 10 ? 's4' : n >= 4 ? 's3' : n ? 's1' : ''}"></i>`); if (x?.d) { const g = x.d.g || 0, r = (x.d.l || 0) + (x.d.c || 0); s.onmouseenter = () => { const b = s.getBoundingClientRect(); showTip(`<b>${long(x.t)}</b><br>${[r && plural(r, 'round'), g && plural(g, 'game'), x.d.ms && duration(x.d.ms)].filter(Boolean).join(', ') || 'practised'}`, b.left + 8, b.top + 8); }; s.onmouseleave = hideTip; } c.append(s); } cal.append(c); });
  part('Your days', '', cal, el('<p class="legend"><span>rounds and games in a day:</span><span><i class="s1"></i>1 to 3</span><span><i class="s3"></i>4 to 9</span><span><i class="s4"></i>10 or more</span></p>'));

  // ---- the games
  part('Games', '', el(`<table><thead><tr><th>game</th><th>best</th><th>played${since ? `<small> since ${since}</small>` : ''}</th></tr></thead><tbody>${Object.entries(GAMES).map(([id, [n, u]]) => `<tr><td>${n}</td><td>${me.best?.[id] ? `<b>${me.best[id]}</b> ${u}` : '–'}</td><td>${log.games[id] || '–'}</td></tr>`).join('')}</tbody></table>`));

  // ---- the diary, newest first
  const list = el('<ol class="diary"></ol>'), N = [...log.notes].sort((a, b) => b.t - a.t); let last = '';
  const more = el('<button type="button">Older pages</button>'); let shown = 0;
  const page = () => { for (const n of N.slice(shown, shown += 12)) { const d = full(n.t); list.append(el(`<li><time>${d === last ? '' : d}</time><span>${sentence(n, me, name)}</span></li>`)); last = d; } more.hidden = shown >= N.length; };
  more.onclick = page; page(); part('Diary', '', list, more);
  box.append(tip); return box;
}
const letterName = v => v === 'caps' ? 'capitals and punctuation' : v === 'numbers' ? 'numbers' : [...v].join(' ');
export function sentence(n, me, name) {
  const pet = esc(name), v = n.v;
  return { egg: () => `${esc(me.name)} picked an egg.`, placed: () => `The first text: <b>${v} wpm</b>.`,
    stage: () => v === 1 ? `The egg hatched: <b>${pet}</b>!` : `${pet} became <b>${an(STAGES[v])}</b>.`,
    letters: () => `${v === 'caps' || v === 'numbers' ? 'New in the lessons' : 'New letters'}: <b>${letterName(v)}</b>.`,
    fast: () => `Faster than ever: <b>${v} wpm</b>.`, best: () => `New best in ${GAMES[n.g]?.[0] || 'a game'}: <b>${v}</b> ${GAMES[n.g]?.[1] || ''}.` }[n.k]?.() || '';
}

// one line chart. All charts on the page answer the pointer together (over), so a day reads across both.
function chart({ title, pts, min, max, lines, h, news = [], ends, over, tip }) {
  const w = innerWidth < 720 ? 420 : 960, l = 44, r = 104, t = 12, b = ends ? 28 : 14, NS = 'http://www.w3.org/2000/svg';
  const x0 = pts[0][0], x1 = pts.at(-1)[0], X = v => l + (v - x0) / (x1 - x0 || 1) * (w - l - r), Y = v => t + (max - v) / (max - min) * (h - t - b);
  const node = el(`<figure class="chart"><figcaption>${title}</figcaption></figure>`), s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.setAttribute('role', 'img'); s.setAttribute('aria-label', `${title}: from ${Math.round(pts[0][1])} to ${Math.round(pts.at(-1)[1])}. The table below has every point.`);
  const dots = pts.length <= 45, P = pts.map(([x, y]) => [X(x), Y(y)]);
  s.innerHTML = lines.map(m => `<line class="grid" x1="${l}" x2="${w - r}" y1="${Y(m.v)}" y2="${Y(m.v)}"/><text class="ax" x="${l - 8}" y="${Y(m.v) + 5}" text-anchor="end">${Math.round(m.v)}</text><text class="ax" x="${w - r + 12}" y="${Y(m.v) + 5}">${m.name}</text>`).join('')
    + P.map(([x], i) => news[i] ? `<rect class="new" x="${x - 4}" y="${h - b - 4}" width="8" height="8"/>` : '').join('')
    + `<polyline class="line" points="${P.map(p => p.map(v => v.toFixed(1)).join()).join(' ')}"/>`
    + P.map(([x, y], i) => dots || i === P.length - 1 ? `<rect class="dot" x="${x - 4}" y="${y - 4}" width="8" height="8"/>` : '').join('')
    + (ends ? `<text class="ax" x="${l}" y="${h - 6}">${ends[0]}</text><text class="ax" x="${w - r}" y="${h - 6}" text-anchor="end">${ends[1]}</text>` : '')
    + `<g class="at" visibility="hidden"><line y1="${t}" y2="${h - b}"/><rect x="-6" width="12" height="12"/></g>`;
  const at = s.querySelector('.at');
  s.onpointermove = s.onpointerdown = e => { const q = s.getBoundingClientRect(), k = q.width / w, x = (e.clientX - q.left) / k; let i = 0; P.forEach((p, j) => { if (Math.abs(p[0] - x) < Math.abs(P[i][0] - x)) i = j; }); over(i); tip(i, q.left + P[i][0] * k, q.top + P[i][1] * k); };
  s.onpointerleave = () => { over(-1); tip(-1); };
  node.append(s);
  return { node, point: i => { at.setAttribute('visibility', i < 0 ? 'hidden' : 'visible'); if (i >= 0) { at.setAttribute('transform', `translate(${P[i][0]} 0)`); at.querySelector('rect').setAttribute('y', P[i][1] - 6); } } };
}
