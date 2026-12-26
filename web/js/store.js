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
// Needs run down in real time, whatever your level: food in a day, play in a day and a half, affection in two
// days. A lesson adds 20, a calm round 8-16 and a game 0-16 (see main.js), so a steady creature takes about 14 short
// rounds a day in all (it was 27 before 2026-12-26: too hard).
// Food comes in berries (2026-12-22): the food bar is the tummy, 10 berries. A lesson with 80% clean keys earns two;
// each is eaten at once if there is room for it, otherwise it goes on the plate (5 at most, 12 more hours). So with a
// full tummy, lessons put 2, 2 and 1 on the plate, and then none. The
// creature eats from the plate by itself whenever a whole berry fits in its tummy again.
const LIFE = { food: 24, fun: 36, love: 48 };
export const BERRY = 10, PLATE = 5, EARN = 2, BERRY_ACC = .8;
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
// a finished lesson: 'ate' (at least one eaten at once; the other may be 'kept' on the plate), 'plate' (it was full: the berry waits on the plate), 'full' (tummy and
// plate full, no berry) or 'none' (under 80% clean keys). It counts as coming back either way.
export function feed(p, acc) {
  const forgave = care(p, 'food', 0); p.plate = p.plate || 0;
  const won = acc < BERRY_ACC ? 0 : EARN, ate = Math.min(won, Math.floor((100 - p.needs.food) / BERRY + 1e-6)), kept = Math.min(won - ate, PLATE - p.plate);
  p.needs.food += ate * BERRY; p.plate += kept;
  return { got: !won ? 'none' : ate ? 'ate' : kept ? 'plate' : 'full', ate, kept, forgave };
}
export function mood(p) {
  if (!p.stage) return 'egg';
  if (p.trust < 3) return 'sulking';
  const n = p.needs, low = Object.entries(n).sort((a, b) => a[1] - b[1])[0];
  if (low[1] < 30) return { food: 'hungry', love: 'lonely', fun: 'bored' }[low[0]];
  return n.food + n.love + n.fun > 215 ? 'happy' : 'content';
}
