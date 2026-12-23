// Everything is kept in this browser (localStorage): several players, one creature each.
import { SPECIES } from './creature.js';
import { newSkill } from './lessons.js';
const KEY = 'typling.v1', HOUR = 3600e3;
const rand = a => a[Math.floor(Math.random() * a.length)];

export const db = load();
function load() { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d?.players) return d; } catch { /* start fresh */ } return { players: [], sound: true, current: null }; }
export function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* private window: play without saving */ } }

export function randomDna(species = rand(Object.keys(SPECIES))) {
  const s = SPECIES[species], dna = { species };
  for (const k in s.parts) dna[k] = rand(s.parts[k]);
  // some parts vanish against some coats (yellow petals on a yellow head): pick another coat
  for (let n = 0; n < 20 && Object.values(dna).some(v => s.avoid?.[v]?.includes(dna.palette)); n++) dna.palette = rand(s.parts.palette);
  return dna;
}
export function newPlayer(name, dna) {
  const p = { id: Date.now().toString(36), name, born: Date.now(), dna, stage: 0, petName: '', needs: { food: 45, love: 60, fun: 60 }, plate: 0, seen: Date.now(), practised: Date.now(), trust: 3, days: [], combo: 0, skill: newSkill() };
  db.players.push(p); db.current = p.id; save(); return p;
}
// Needs run down in real time, whatever your level: food in a day, play in a day and a half, affection in two days.
// A calm round or a game adds 0-8 (see main.js), so a steady creature takes about ten short rounds of each a day.
// Food comes in berries (2026-12-22): the food bar is the tummy, 10 berries. A lesson with 80% clean keys earns one;
// it is eaten at once if there is room for it, otherwise it goes on the plate (5 at most, 12 more hours). The
// creature eats from the plate by itself whenever a whole berry fits in its tummy again.
const LIFE = { food: 24, fun: 36, love: 48 };
export const BERRY = 10, PLATE = 5, BERRY_ACC = .8;
export function age(p, now = Date.now()) {
  const h = Math.max(0, (now - p.seen) / HOUR);
  if (p.stage > 0) for (const k in LIFE) {
    if (k !== 'food') { p.needs[k] = Math.max(0, p.needs[k] - h * 100 / LIFE[k]); continue; }
    // tummy and plate as one store, eaten from the plate first: the tummy stays above 90 while berries are left
    const all = Math.max(0, p.needs.food + BERRY * (p.plate || 0) - h * 100 / LIFE.food);
    p.plate = Math.max(0, Math.min(PLATE, Math.ceil((all - 100) / BERRY))); p.needs.food = all - BERRY * p.plate;
  }
  p.seen = now;
  if (p.stage > 0 && now - p.practised > 72 * HOUR) p.trust = 0;       // three days away: it sulks
}
export function care(p, kind, amount) {
  p.needs[kind] = Math.min(100, p.needs[kind] + amount);
  const was = p.trust; p.trust = Math.min(3, p.trust + 1); p.practised = p.seen = Date.now();
  const d = new Date().toLocaleDateString('sv'); if (p.days.at(-1) !== d) p.days.push(d);
  return was < 3 && p.trust === 3;                                    // true = just forgiven you
}
// a finished lesson: 'ate' (eaten at once), 'plate' (it was full: the berry waits on the plate), 'full' (tummy and
// plate full, no berry) or 'none' (under 80% clean keys). It counts as coming back either way.
export function feed(p, acc) {
  const forgave = care(p, 'food', 0); p.plate = p.plate || 0;
  const got = acc < BERRY_ACC ? 'none' : p.needs.food <= 100 - BERRY ? 'ate' : p.plate < PLATE ? 'plate' : 'full';
  if (got === 'ate') p.needs.food += BERRY; if (got === 'plate') p.plate++;
  return { got, forgave };
}
export function mood(p) {
  if (!p.stage) return 'egg';
  if (p.trust < 3) return 'sulking';
  const n = p.needs, low = Object.entries(n).sort((a, b) => a[1] - b[1])[0];
  if (low[1] < 30) return { food: 'hungry', love: 'lonely', fun: 'bored' }[low[0]];
  return n.food + n.love + n.fun > 215 ? 'happy' : 'content';
}
