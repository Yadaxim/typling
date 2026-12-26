// The player's record over time: one small entry per day, and a diary of the moments worth remembering.
// Kept in the player (p.log), so it is saved, deleted and started over together with them.
//   days:  { '2026-12-24': { l, c, g: lessons, calm rounds, games; ms: time typing; n, w, a: measured rounds and the
//            sums of their wpm and accuracy; b: fastest lesson } }
//   notes: [{ t, k, v, g }]   k: egg, placed, stage, letters, fast, best
//   games: { tower: times played },  run: longest run of clean words,  since: when counting began
export const dayKey = t => new Date(t).toLocaleDateString('sv');
const DAY = 86400e3, KEEP = 400;

// give a player a log. Someone who played before there was one gets their days back from the rounds already saved;
// what was never written down (time, games, when it grew) stays out, and counts from 'since'.
export function ensureLog(p, now = Date.now()) {
  if (p.log) return p.log;
  const old = p.skill?.rounds || [];
  p.log = { since: old.length || p.stage ? now : p.born, days: {}, notes: p.born ? [{ t: p.born, k: 'egg' }] : [], games: {}, run: p.combo || 0 };
  for (const r of old) if (r.t) measure(day(p, r.t), r);
  for (const d of p.days || []) p.log.days[d] ||= {};
  return p.log;
}
const day = (p, t) => p.log.days[dayKey(t)] ||= {};
const add = (o, k, v = 1) => { o[k] = (o[k] || 0) + v; };
function measure(d, r) { add(d, 'n'); add(d, 'w', r.wpm); add(d, 'a', r.acc); if (r.kind !== 'placement') { add(d, 'l'); d.b = Math.max(d.b || 0, r.wpm); } }

export function note(p, k, v, g, t = Date.now()) {
  const N = ensureLog(p).notes;
  // a record beaten again the same day replaces the earlier line, so a good afternoon isn't twenty lines long
  if (k === 'fast' || k === 'best') { const i = N.findIndex(n => n.k === k && n.g === g && dayKey(n.t) === dayKey(t)); if (i >= 0) N.splice(i, 1); }
  N.push({ t, k, ...(v === undefined ? {} : { v }), ...(g ? { g } : {}) });
  if (N.length > KEEP) N.splice(1, N.length - KEEP);         // the egg stays
}
export const fastest = p => Math.max(0, ...Object.values(ensureLog(p).days).map(d => d.b || 0));
// a finished round of typing. res: { wpm, acc, kind, t }; ms: time spent on the keys
export function logRound(p, res, ms) {
  const L = ensureLog(p), top = fastest(p), before = totals(p).lessons, d = day(p, res.t); add(d, 'ms', Math.round(ms));
  if (res.kind === 'calm') return add(d, 'c');             // slow on purpose: never measured
  measure(d, res);
  if (res.kind === 'lesson' && before >= 5 && Math.round(res.wpm) > Math.round(top)) note(p, 'fast', Math.round(res.wpm), undefined, res.t);
  return L;
}
export function logGame(p, id, score, isBest, ms, t = Date.now()) {
  const L = ensureLog(p), d = day(p, t), first = !L.games[id]; add(d, 'g'); add(d, 'ms', Math.round(ms)); add(L.games, id);
  if (isBest && !first) note(p, 'best', score, id, t);       // the first go at a game is always a best: not news
}
export function totals(p) {
  const D = Object.values(ensureLog(p).days), sum = k => D.reduce((s, d) => s + (d[k] || 0), 0);
  return { days: D.length, lessons: sum('l'), rounds: sum('l') + sum('c'), games: sum('g'), ms: sum('ms'), fastest: fastest(p), run: p.log.run || 0, keys: Object.values(p.skill.keys).reduce((s, k) => s + k.n, 0) };
}
// speed and accuracy over time: one point per round for the first two days, then per day, then per week
export function series(p) {
  const D = Object.entries(ensureLog(p).days).filter(([, d]) => d.n).sort((a, b) => a[0] < b[0] ? -1 : 1);
  if (D.length < 3) return { unit: 'round', pts: p.skill.rounds.slice(-40).map((r, i) => ({ x: i, t: r.t, wpm: r.wpm, acc: r.acc, n: 1 })) };
  const noon = k => new Date(k + 'T12:00').getTime(), weekly = noon(D.at(-1)[0]) - noon(D[0][0]) > 90 * DAY, B = new Map();
  for (const [k, d] of D) {
    const t = noon(k), key = weekly ? monday(t) : t, b = B.get(key) || { x: key, t: key, wpm: 0, acc: 0, n: 0 };
    b.wpm += d.w; b.acc += d.a; b.n += d.n; B.set(key, b);
  }
  return { unit: weekly ? 'week' : 'day', pts: [...B.values()].map(b => ({ ...b, wpm: b.wpm / b.n, acc: b.acc / b.n })) };
}
export function monday(t) { const d = new Date(t); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); }
// the last weeks as columns of seven days, Monday first; days still to come are null
export function calendar(p, weeks = 16, now = Date.now()) {
  const D = ensureLog(p).days, out = [], start = new Date(monday(now)); start.setDate(start.getDate() - 7 * (weeks - 1));
  for (let w = 0; w < weeks; w++) { const col = []; for (let i = 0; i < 7; i++) { const d = new Date(start); d.setDate(d.getDate() + w * 7 + i); const k = dayKey(d); col.push(k > dayKey(now) ? null : { t: d.getTime(), d: D[k] || null }); } out.push(col); }
  return out;
}
