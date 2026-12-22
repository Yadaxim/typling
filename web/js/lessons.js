// What to type next. Letters arrive in small groups; the next group opens when the current ones are
// accurate first and quick second. Every key and letter pair keeps its own record of slips and speed,
// and practice leans towards the words that contain your weakest ones.
import { WORDS, SENTENCES, NUMBERED, PLACEMENT } from './words.js';

export const GROUPS = ['fjdk', 'sla', 'ei', 'ru', 'nt', 'oh', 'gy', 'cm', 'wp', 'bv', 'xqz'];
export const ALPHABET = GROUPS.join('');
export const EXTRA = ['caps', 'numbers'];          // after the alphabet
const NEED = { hits: 12, acc: .9, ms: 1100 };      // a letter is "known" at ~11 wpm pace and 90% right
const mix = (old, v, n) => old + (v - old) * Math.max(.035, 1 / (n + 1));

export const newSkill = () => ({ groups: 1, extra: 0, keys: {}, pairs: {}, rounds: [] });
export const letters = s => GROUPS.slice(0, s.groups).join('');
export const allLetters = s => s.groups >= GROUPS.length;

export function record(skill, ch, prev, ok, ms) {
  const put = (t, k) => { const r = t[k] || (t[k] = { n: 0, err: 0, ms: 0 }); r.err = mix(r.err, ok ? 0 : 1, r.n); if (ok && ms > 0 && ms < 4000) r.ms = r.ms ? mix(r.ms, ms, r.n) : ms; r.n++; };
  put(skill.keys, ch.toLowerCase());
  if (prev && /[a-z]/i.test(prev) && /[a-z]/i.test(ch)) put(skill.pairs, (prev + ch).toLowerCase());
}
// 0 = solid, 1 = needs work. Slips count more than slowness.
export function weakness(r, typical) {
  if (!r || r.n < 3) return .5;
  return Math.min(1, r.err * 3 + Math.max(0, (r.ms / typical - 1)) * .5);
}
export function typicalMs(skill) { const a = Object.values(skill.keys).filter(k => k.ms).map(k => k.ms).sort((x, y) => x - y); return a.length ? a[a.length >> 1] : 600; }
export function known(skill, c) { const r = skill.keys[c]; return !!r && r.n >= NEED.hits && r.err <= 1 - NEED.acc && r.ms <= NEED.ms; }
export function progress(skill, c) { const r = skill.keys[c]; if (!r) return 0; return Math.min(1, r.n / NEED.hits) * .4 + Math.max(0, 1 - Math.max(0, r.err - .1) * 4) * .3 + Math.min(1, NEED.ms / Math.max(1, r.ms)) * .3; }
export function weakest(skill, n = 4) {
  const t = typicalMs(skill);
  return Object.entries(skill.keys).filter(([k, r]) => /[a-z]/.test(k) && r.n >= 8).map(([k, r]) => [k, weakness(r, t)]).filter(e => e[1] > .15).sort((a, b) => b[1] - a[1]).slice(0, n).map(e => e[0]);
}
export function weakPairs(skill, n = 4) {
  const t = typicalMs(skill);
  return Object.entries(skill.pairs).filter(([, r]) => r.n >= 5).map(([k, r]) => [k, weakness(r, t)]).filter(e => e[1] > .25).sort((a, b) => b[1] - a[1]).slice(0, n).map(e => e[0]);
}
// open the next group if every letter so far is known. Returns the new letters, or ''.
export function tryUnlock(skill) {
  if (!allLetters(skill)) { if (![...letters(skill)].every(c => known(skill, c))) return ''; skill.groups++; return GROUPS[skill.groups - 1]; }
  if (skill.extra < EXTRA.length) { const r = skill.rounds.slice(-3); if (r.length === 3 && r.every(x => x.acc >= .93 && x.wpm >= 18 + 7 * skill.extra)) { skill.extra++; return EXTRA[skill.extra - 1]; } }
  return '';
}
// after the placement text: open every group whose letters came out clean
export function place(skill, results) {
  let g = 0;
  for (const grp of GROUPS) { const ok = [...grp].every(c => { const r = results[c]; return r && r.err / r.n <= .34 && r.ms / Math.max(1, r.n) < 1300; }); if (!ok) break; g++; }
  skill.groups = Math.max(1, g);
  return skill.groups;
}

const rand = a => a[Math.floor(Math.random() * a.length)];
function weighted(list, w) { let sum = 0; const acc = list.map(x => (sum += w(x))); const r = Math.random() * sum; return list[Math.max(0, acc.findIndex(v => v >= r))]; }

// pronounceable filler for when there are too few letters to make words
function filler(set, focus) {
  const v = [...set].filter(c => 'aeiou'.includes(c)), c = [...set].filter(x => !'aeiou'.includes(x)), n = 2 + Math.floor(Math.random() * 3);
  let w = '';
  for (let i = 0; i < n; i++) { const pool = v.length ? (i % 2 ? v : c) : c; w += Math.random() < .35 && [...focus].some(x => pool.includes(x)) ? rand([...focus].filter(x => pool.includes(x))) : rand(pool); }
  return w;
}
export function wordScore(skill, w, t = typicalMs(skill)) {
  // the worst key or pair in the word counts most; the rest of the word fills in
  let sum = 0, top = 0, n = 0;
  for (let i = 0; i < w.length; i++) { const k = weakness(skill.keys[w[i]], t), q = i ? weakness(skill.pairs[w[i - 1] + w[i]], t) * .8 : 0; sum += k + q; n += i ? 2 : 1; top = Math.max(top, k, q); }
  return top * .65 + sum / n * .35;
}
// a list of words for one round. kind: lesson | calm | game
export function makeWords(skill, count = 18, kind = 'lesson') {
  const set = letters(skill), fits = WORDS.filter(w => [...w].every(c => set.includes(c)) && (kind === 'lesson' || w.length < 8));
  const fresh = GROUPS[skill.groups - 1], newest = allLetters(skill) && [...fresh].every(c => known(skill, c)) ? '' : fresh;
  const withNew = fits.filter(w => [...newest].some(c => w.includes(c))), t = typicalMs(skill), out = [];
  const enough = fits.length >= 14;
  for (let i = 0; out.length < count && i < count * 8; i++) {
    const r = Math.random(); let w;
    if (!enough && (fits.length < 4 || r < .6)) w = filler(set, newest);
    else if (newest && r < .45) w = withNew.length > 3 ? rand(withNew) : filler(set, newest);
    else if (r < .85) w = weighted(fits, x => Math.pow(wordScore(skill, x, t) + .05, 3));
    else w = rand(fits);
    if (w && !out.slice(-4).includes(w)) out.push(w);
  }
  return out;
}
export function makeText(skill, kind = 'lesson') {
  if (kind === 'placement') return PLACEMENT;
  if (kind === 'lesson' && skill.extra > 0) {
    const sents = skill.extra > 1 && Math.random() < .5 ? NUMBERED : SENTENCES, n = [];
    if (Math.random() < .7) { while (n.join(' ').length < 85) { const s = rand(sents); if (!n.includes(s)) n.push(s); } return n.join(' '); }
  }
  const long = kind === 'calm' ? 70 : skill.groups < 3 ? 70 : 110, w = makeWords(skill, 40, kind); let t = '';
  for (const x of w) { if (t.length + x.length > long) break; t += (t ? ' ' : '') + x; }
  return t;
}

// ---------- growth: one fixed scale for everyone ----------
// wpm and accuracy are the average of the last rounds. From youngster on, only rounds with the whole alphabet count.
export const MARKS = [null, { wpm: 5, acc: .8 }, { wpm: 14, acc: .88 }, { wpm: 25, acc: .91, full: 1 }, { wpm: 40, acc: .93, full: 1 }, { wpm: 60, acc: .95, full: 1 }];
export function level(skill, full = false) {
  const r = skill.rounds.filter(x => !full || x.full).slice(-5);
  if (!r.length) return { wpm: 0, acc: 0, n: 0 };
  return { wpm: r.reduce((s, x) => s + x.wpm, 0) / r.length, acc: r.reduce((s, x) => s + x.acc, 0) / r.length, n: r.length };
}
export function reached(skill, stage) { const m = MARKS[stage]; if (!m) return false; const l = level(skill, !!m.full); return l.n > 0 && Math.round(l.wpm) >= m.wpm && l.acc >= m.acc - .0049; }
