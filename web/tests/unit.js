// Unit tests, run in a real browser by tools/test.py (open tests/unit.html to run them by hand).
// Each test is a function that throws when something is wrong. Results land in window.RESULTS.
import * as S from '../js/store.js';
import * as L from '../js/lessons.js';
import * as G from '../js/log.js';
import { statsView, sentence, keyStep } from '../js/stats.js';
import { SPECIES, STAGES, PALETTES, loadArt, draw, palette } from '../js/creature.js';
import { Room, loadWorld, tile } from '../js/room.js';
import { HOMES, HOME_OF, seeded } from '../js/habitats.js';

const T = [], test = (name, fn) => T.push([name, fn]);
const eq = (a, b, what = '') => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${what} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); };
const ok = (v, what) => { if (!v) throw new Error(what); };
const near = (a, b, what = '', d = .01) => { if (Math.abs(a - b) > d) throw new Error(`${what} expected ~${b}, got ${a}`); };
const H = 3600e3;
const pet = (o = {}) => ({ stage: 3, needs: { food: 50, love: 50, fun: 50, ...o.needs }, plate: o.plate ?? 0, trust: o.trust ?? 3, days: [], seen: Date.now(), practised: Date.now(), ...o.rest });

// ---------------------------------------------------------------- care: feeding, the plate, the bars running down
test('a lesson at 80% or more earns two berries, eaten at once when they fit', () => {
  const p = pet({ needs: { food: 50 } }); eq(S.feed(p, .95).got, 'ate'); eq(p.needs.food, 70); eq(p.plate, 0);
  const q = pet({ needs: { food: 50 } }); eq(S.feed(q, .8).got, 'ate', 'exactly 80%');
});
test('under 80% clean keys earns no berry', () => { const p = pet({ needs: { food: 50 } }); eq(S.feed(p, .79).got, 'none'); eq(p.needs.food, 50); });
test('with a full tummy the berry goes on the plate, up to 5', () => {
  const p = pet({ needs: { food: 95 } }); eq(S.feed(p, 1).got, 'plate'); eq(p.plate, 2); eq(p.needs.food, 95);
  const f = pet({ needs: { food: 100 } }); eq([1, 2, 3, 4].map(() => S.feed(f, 1).kept), [2, 2, 1, 0], 'filling the plate'); eq(f.plate, 5);
  const h = pet({ needs: { food: 85 } }), r = S.feed(h, 1); eq([r.got, r.ate, r.kept, h.needs.food, h.plate], ['ate', 1, 1, 95, 1], 'room for one');
  const q = pet({ needs: { food: 95 }, plate: 5 }); eq(S.feed(q, 1).got, 'full'); eq(q.plate, 5);
});
test('a lesson counts as coming back even without a berry', () => { const p = pet({ trust: 1 }); S.feed(p, .5); eq(p.trust, 2); });
test('food empties in 24 h, fun in 36 h, love in 48 h', () => {
  const p = pet({ needs: { food: 100, love: 100, fun: 100 }, rest: { seen: Date.now() - 12 * H } }); S.age(p);
  near(p.needs.food, 50, 'food'); near(p.needs.fun, 100 - 100 * 12 / 36, 'fun'); near(p.needs.love, 75, 'love');
});
test('the creature eats from the plate as the tummy empties', () => {
  for (const [h, food, plate] of [[6, 95, 3], [12, 100, 0], [18, 75, 0], [24, 50, 0], [36, 0, 0], [50, 0, 0]]) {
    const p = pet({ needs: { food: 100 }, plate: 5, rest: { seen: Date.now() - h * H } }); S.age(p); near(p.needs.food, food, `food after ${h} h`, .05); eq(p.plate, plate, `plate after ${h} h`);
  }
});
test('an egg does not get hungry', () => { const p = pet({ needs: { food: 40 }, rest: { stage: 0, seen: Date.now() - 30 * H } }); p.stage = 0; S.age(p); eq(p.needs.food, 40); });
test('three days without practice: it sulks; three rounds win it back', () => {
  const p = pet({ rest: { practised: Date.now() - 73 * H, seen: Date.now() - 73 * H } }); S.age(p); eq(p.trust, 0); eq(S.mood(p), 'sulking');
  S.care(p, 'love', 5); S.care(p, 'love', 5); eq(S.care(p, 'love', 5), true, 'forgiven on the third'); eq(p.trust, 3);
});
test('moods follow the lowest bar', () => {
  eq(S.mood(pet({ needs: { food: 20, love: 80, fun: 80 } })), 'hungry'); eq(S.mood(pet({ needs: { food: 80, love: 10, fun: 80 } })), 'lonely');
  eq(S.mood(pet({ needs: { food: 80, love: 80, fun: 5 } })), 'bored'); eq(S.mood(pet({ needs: { food: 90, love: 90, fun: 90 } })), 'happy');
});
test('a new player starts as an egg with an empty plate', () => {
  const before = JSON.stringify(S.db); const p = S.newPlayer('Test', S.randomDna('critter'));
  S.db.players = S.db.players.filter(x => x !== p); Object.assign(S.db, JSON.parse(before));   // leave the stored players alone
  eq(p.stage, 0); eq(p.plate, 0); ok(p.skill && p.skill.groups === 1, 'first letter group');
});
// ---------------------------------------------------------------- the log and the progress screen
const typist = (o = {}) => ({ name: 'Kid', born: Date.now() - 10 * 24 * H, stage: 2, days: [], combo: 0, dna: S.randomDna('critter'), skill: { ...L.newSkill(), ...o.skill }, ...o.rest });
const R = (wpm, days = 0, kind = 'lesson', acc = .9) => ({ wpm, acc, kind, t: Date.now() - days * 24 * H });
test('a player from before the log gets their days back from the saved rounds, and nothing is made up', () => {
  const p = typist({ skill: { rounds: [R(8, 3), R(12, 3), R(20, 1)] }, rest: { days: [G.dayKey(Date.now() - 5 * 24 * H)] } }); G.ensureLog(p);
  const t = G.totals(p); eq(t.days, 3); eq(t.lessons, 3); eq(t.fastest, 20); eq(t.ms, 0); eq(p.log.notes.map(n => n.k), ['egg']);
  ok(Date.now() - p.log.since < 5000, 'time counts from now'); const s = JSON.stringify(p.log); G.ensureLog(p); eq(JSON.stringify(p.log), s, 'done once');
});
test('rounds, calm rounds and games add up; a calm round never counts as speed', () => {
  const p = typist(); G.logRound(p, R(20), 60000); G.logRound(p, R(4, 0, 'calm'), 30000); G.logGame(p, 'tower', 7, true, 30000);
  const t = G.totals(p); eq([t.lessons, t.rounds, t.games, t.ms, t.fastest, t.days], [1, 2, 1, 120000, 20, 1]); eq(p.log.games, { tower: 1 });
});
test('records go in the diary: not the first ones, and one line a day', () => {
  const p = typist(); for (const w of [10, 12, 14, 11, 13]) G.logRound(p, R(w), 1); eq(p.log.notes.length, 1, 'the first five rounds are no news');
  G.logRound(p, R(18), 1); G.logRound(p, R(17), 1); G.logRound(p, R(21), 1); eq(p.log.notes.filter(n => n.k === 'fast').map(n => n.v), [21]);
  G.logGame(p, 'tug', 5, true, 1); eq(p.log.notes.filter(n => n.k === 'best').length, 0); G.logGame(p, 'tug', 9, true, 1); G.logGame(p, 'tower', 3, true, 1); G.logGame(p, 'tower', 4, true, 1);
  eq(p.log.notes.filter(n => n.k === 'best').map(n => [n.g, n.v]), [['tug', 9], ['tower', 4]]);
});
test('the speed line goes by round, then by day, then by week', () => {
  const mk = ds => { const p = typist({ skill: { rounds: ds.map(d => R(20 + d % 3, d)) } }); G.ensureLog(p); return G.series(p); };
  eq(mk([1, 1, 0]).unit, 'round'); const d = mk([9, 9, 4, 1]); eq([d.unit, d.pts.length, d.pts[0].n], ['day', 3, 2]);
  const w = mk([...Array(120).keys()].reverse()); eq(w.unit, 'week'); ok(w.pts.length > 15 && w.pts.length < 20, w.pts.length + ' weeks'); ok(w.pts.every((x, i) => !i || x.x > w.pts[i - 1].x), 'in order');
});
test('the calendar ends today and starts on a Monday', () => {
  const p = typist(); G.logRound(p, R(20), 1); const c = G.calendar(p, 16), all = c.flat(); eq(c.length, 16); eq(new Date(c[0][0].t).getDay(), 1);
  const last = all.filter(Boolean).at(-1); eq(G.dayKey(last.t), G.dayKey(Date.now())); eq(last.d.l, 1);
});
test('the progress screen draws for a new player and an old one, shows no form still to come, and escapes names', () => {
  for (const stage of [1, 3, 5]) for (const n of [0, 1, 2, 30]) {
    const p = typist({ skill: { rounds: Array.from({ length: n }, (_, i) => R(10 + i, n - i)) }, rest: { stage, name: '<b>x' } }); const seen = [];
    const v = statsView(p, { name: '<i>Bo', portrait: (d, s) => { seen.push(s); return document.createElement('canvas'); } });
    eq(seen, [...Array(stage + 1).keys()]); ok(!/NaN|undefined|Infinity/.test(v.innerHTML), `stage ${stage}, ${n} rounds: ` + v.innerHTML.match(/.{30}(NaN|undefined|Infinity)/)?.[0]);
    ok(!v.querySelector('h3 i') && v.textContent.includes('<b>x picked'), 'names are text');
    if (n > 1) eq(v.querySelectorAll('.chart').length, 2);
    for (const later of STAGES.slice(stage + 2)) ok(!v.textContent.includes(later), later + ' given away');
  }
});
test('every kind of diary line reads as a sentence', () => {
  for (const n of [{ k: 'egg' }, { k: 'placed', v: 9 }, { k: 'stage', v: 1 }, { k: 'stage', v: 5 }, { k: 'letters', v: 'ru' }, { k: 'letters', v: 'caps' }, { k: 'fast', v: 30 }, { k: 'best', g: 'stones', v: 4 }]) { const t = sentence(n, { name: 'A' }, 'B'); ok(t.length > 8 && !/undefined/.test(t), JSON.stringify(n) + ': ' + t); }
  eq([12000 / 5, 12000 / 14, 12000 / 60].map(ms => keyStep({ ms })), [0, 1, 4]);
});

test('random dna always uses parts the species has', () => {
  for (const sp in SPECIES) for (let i = 0; i < 40; i++) { const d = S.randomDna(sp); for (const k in SPECIES[sp].parts) ok(SPECIES[sp].parts[k].includes(d[k]), `${sp} ${k}=${d[k]}`); }
});

// ---------------------------------------------------------------- lessons
test('typing records keys and pairs', () => {
  const s = L.newSkill(); L.record(s, 'f', '', true, 300); L.record(s, 'j', 'f', false, 0);
  eq(s.keys.f.n, 1); ok(s.keys.j.err > 0, 'a slip counts'); ok(s.pairs.fj, 'pair fj recorded');
});
test('weak keys and pairs need enough tries, and come out worst first', () => {
  const s = L.newSkill(); s.groups = 11;
  for (const c of 'asdfjkl') s.keys[c] = { n: 30, err: .02, ms: 300 };
  s.keys.j = { n: 30, err: .3, ms: 300 }; s.keys.k = { n: 30, err: .15, ms: 300 }; s.keys.q = { n: 2, err: 1, ms: 900 };
  eq(L.weakest(s)[0], 'j'); ok(!L.weakest(s).includes('q'), 'too few tries to judge q');
  s.pairs.jf = { n: 10, err: .4, ms: 500 }; s.pairs.as = { n: 10, err: 0, ms: 300 }; eq(L.weakPairs(s), ['jf']);
});
test('the next letters open only when every letter so far is known', () => {
  const s = L.newSkill(); eq(L.tryUnlock(s), '');
  for (const c of L.letters(s)) s.keys[c] = { n: 20, err: .02, ms: 400 };
  eq(L.tryUnlock(s), 'sla'); eq(s.groups, 2);
});
test('lessons only use letters already taught', () => {
  const s = L.newSkill(); s.groups = 3; const set = L.letters(s);
  for (const w of L.makeWords(s, 30)) for (const c of w) ok(set.includes(c), `"${w}" uses ${c}`);
});
test('growth marks: speed and accuracy both needed', () => {
  const s = L.newSkill(); s.rounds = Array(5).fill({ wpm: 30, acc: .95, full: true }); ok(L.reached(s, 3), 'youngster at 30 wpm, 95%');
  s.rounds = Array(5).fill({ wpm: 30, acc: .85, full: true }); ok(!L.reached(s, 3), 'not at 85%');
});

// ---------------------------------------------------------------- art and homes
await loadWorld('../art/'); for (const sp in SPECIES) await loadArt(sp, '../art/');
const filled = b => b.px.some(c => c !== '.');
test('every species draws at every stage and pose', () => {
  for (const sp in SPECIES) { const d = { species: sp }; for (const k in SPECIES[sp].parts) d[k] = SPECIES[sp].parts[k][0]; d.palette = 'ember';
    for (let st = 0; st < STAGES.length; st++) for (const body of st ? ['stand', 'sit', 'loaf', 'back'] : ['stand']) ok(filled(draw(d, st, { body })), `${sp} stage ${st} ${body} is empty`); }
});
test('random creatures of every species draw without errors', () => {
  for (const sp in SPECIES) for (let i = 0; i < 25; i++) { const d = S.randomDna(sp); for (let st = 1; st < 6; st++) ok(filled(draw(d, st, { body: 'sit' })), `${sp} ${JSON.stringify(d)} stage ${st}`); }
});
test('every palette has the colours the art uses', () => { for (const id in PALETTES) { const p = palette(id); for (const c of 'oushlbdcw') ok(p[c], `${id} lacks ${c}`); } });
test('every species has a home, a food with both sprites, and a bed', () => {
  for (const sp in SPECIES) { const h = HOME_OF[sp]; ok(HOMES[h], `${sp} has no home`); const f = SPECIES[sp].food; ok(f && tile(f.big, 'x', {}) !== null && tile(f.small, 'x', {}) !== null, `${sp} food sprites`); ok(HOMES[h].bed, `${h} bed`); }
});
test('new eggs never pair a part with a coat it vanishes against, and every part can still be had', () => {
  for (const sp in SPECIES) { const A = SPECIES[sp].avoid; if (!A) continue; const seen = new Set();
    for (let i = 0; i < 600; i++) { const d = S.randomDna(sp); for (const v of Object.values(d)) ok(!A[v]?.includes(d.palette), `${sp}: ${v} on ${d.palette}`); seen.add(d.ear); }
    for (const e of SPECIES[sp].parts.ear) ok(seen.has(e), `${sp}: ${e} never comes up`); }
});
test('lying down, no creature has gaps under its body where the legs were', async () => {
  for (const sp in SPECIES) { const A = await loadArt(sp, '../art/'); for (let st = 1; st < 6; st++) { const g = A[`loaf.${st}`], last = g.rows[g.rows.length - 1], a = last.search(/[^.]/), b = last.length - [...last].reverse().join('').search(/[^.]/);
    for (let x = a; x < b; x++) { if (last[x] !== '.') continue;   // a gap is fine under an outline (between tucked paws), not under fur
      let y = g.rows.length - 1; while (y > 0 && g.rows[y][x] === '.') y--; ok(g.rows[y][x] === 'o', `${sp} loaf.${st} open underneath at x ${x}: ${last}`); } } }
});
test('a two-legged walker draws one near and one far leg, a four-legged one two of each', () => {
  const dna = sp => { const d = { species: sp }; for (const k in SPECIES[sp].parts) d[k] = SPECIES[sp].parts[k][0]; d.palette = 'ember'; return d; };
  const second = sp => { const a = draw(dna(sp), 5, { body: 'stand' }).px, b = draw(dna(sp), 5, { body: 'stand', legDy: [0, -20, 0, -20] }).px; return a.some((c, i) => c !== b[i]); };   // moving the second pair changes the picture
  for (const sp in SPECIES) if (!SPECIES[sp].legless) eq(second(sp), !SPECIES[sp].biped, `${sp} second pair of legs`);
});
test('a mane or a ruff is never borrowed: a kind wears only the collars it draws itself', async () => {
  const { parseArt } = await import('../js/sprite.js');
  for (const sp in SPECIES) { const A = await loadArt(sp, '../art/'), own = parseArt(await (await fetch(`../art/${sp}.txt`)).text()), keys = o => Object.keys(o).filter(k => k.startsWith('collar.')).sort().join(' ');
    eq(keys(A), keys(own), `${sp} collars`); }
});
test('growing up changes more than size: every kind gets something new between youngster and adult', async () => {
  // a part held back a stage, a collar that appears, or a crest that changes form, not only grows
  for (const sp in SPECIES) { const A = await loadArt(sp, '../art/'), G = SPECIES[sp].grow || {};
    const late = Object.values(G).some(m => m[3]), collar = !A['collar.front.3'] && (A['collar.front.4'] || A['collar.front.5']);
    const crestNew = SPECIES[sp].parts.crest.filter(c => c !== 'none').some(c => { const a = A[`crest.${c}.3`], b = A[`crest.${c}.5`]; return a && b && a.rows.join() !== b.rows.join(); });
    ok(late || collar || crestNew, `${sp}: nothing new while growing up`); }
});
test('evolving: every kind brings something new at each stage from youngster to adult, even with no crest', async () => {
  // new colours in the drawing, a collar that appears, changes or goes, a part drawn in its own form for that stage, an extra pair, or a head whose outline grows something
  const plain = new Set(['T', 'S', 'M', 'L']);
  for (const sp in SPECIES) { const A = await loadArt(sp, '../art/'), P = SPECIES[sp].parts, G = SPECIES[sp].grow || {};
    const dna = { species: sp, ear: P.ear[0], tail: P.tail[0], wing: P.wing?.[0], crest: P.crest.includes('none') ? 'none' : P.crest[0], mark: 'none', eye: 'round', palette: P.palette[0] };
    const cols = st => new Set(['sit', 'stand'].flatMap(b => [...draw(dna, st, { body: b }).px].filter(c => c !== '.')));
    const rows = k => A[k]?.rows.join('/') || '';
    for (const st of [4, 5]) {
      const was = cols(st - 1), now = cols(st), newColour = [...now].some(c => !was.has(c));
      const collar = rows(`collar.front.${st}`) !== rows(`collar.front.${st - 1}`);          // one that appears, changes or goes
      const own = ['ear', 'tail'].some(k => G[k]?.[st] && !plain.has(G[k][st])) || G.ear2?.[st];
      const bumps = k => { const xs = (A[k]?.rows || []).map(r => r.search(/[^.]/)).filter(x => x >= 0); let n = 0; for (let i = 1; i < xs.length - 1; i++) if (xs[i] < xs[i - 1] && xs[i] <= xs[i + 1]) n++; return n; };
      const outline = bumps(`head.${st}`) > bumps(`head.${st - 1}`);                        // a frill, tufts or feelers sticking out
      ok(newColour || collar || own || outline, `${sp} ${st}: nothing new since stage ${st - 1}`);
    }
  }
});
test('growing up, the critter\'s body outgrows its head: the adult is more body than the youngster', async () => {
  const A = await loadArt('critter', '../art/'), r = st => A[`sit.${st}`].h / A[`head.${st}`].h;
  ok(r(5) > r(3) + .1, `youngster ${r(3).toFixed(2)}, adult ${r(5).toFixed(2)}`);
});
test('bigger creatures get bigger stepping stones, further apart', async () => {
  const G = await import('../js/games.js'); const s = [1, 2, 3, 4, 5].map(G.stonesFor);
  for (let i = 1; i < s.length; i++) ok(s[i].gap >= s[i - 1].gap, `gap shrinks at stage ${i + 1}`);
  ok(s[4].gap > s[0].gap, 'the biggest stones are the same as the smallest'); for (const x of s) ok(tile(x.name, 'prop', {}) !== null, x.name + ' missing');
});
const paint = (home, seed, time) => { const r = new Room(document.createElement('canvas')); r.time = time; r.setHome(home, seed); const c = r.backdrop(); return c.getContext('2d').getImageData(0, 0, c.width, c.height).data; };
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
test('every home paints at every time of day', () => { for (const h in HOMES) for (const t of ['day', 'dawn', 'dusk', 'night']) ok(paint(h, 'a', t).some(v => v), `${h} at ${t}`); });
test("a creature's home is always the same, and differs from another creature's", () => {
  for (const h in HOMES) { ok(same(paint(h, 'pip', 'day'), paint(h, 'pip', 'day')), `${h} changes between paints`); ok(!same(paint(h, 'pip', 'day'), paint(h, 'zoe', 'day')), `${h} looks the same for two seeds`); }
});
test('no home leaves holes in the backdrop', () => {
  for (const h in HOMES) for (const s of ['a', 'b', 'c']) { const d = paint(h, s, 'day'); let holes = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 255) holes++; eq(holes, 0, `${h}/${s} transparent pixels`); }
});
test('the bed and the bowl sit on either side, the same for one creature every time', () => {
  const side = (h, seed) => { const r = new Room(document.createElement('canvas')); r.time = 'day'; r.setHome(h, seed); r.backdrop(); return [r.bed.x, r.bowlX]; };
  for (const h in HOMES) { const seen = new Set(); for (const s of 'abcdefghijklmnop') { const [bed, bowl] = side(h, s); ok((bed > 128) !== (bowl > 128), `${h}/${s}: bed and bowl on one side`); eq(side(h, s), [bed, bowl], `${h}/${s} moved`); seen.add(bed > 128); } eq(seen.size, 2, `${h}: always the same side`); }
});
test('the seeded random numbers repeat for the same seed', () => { const a = seeded('x'), b = seeded('x'), c = seeded('y'); const A = [a(), a(), a()]; eq([b(), b(), b()], A); ok(c() !== A[0], 'other seed'); });

test('the cracks lean with the egg when it shakes', async () => {
  await loadArt('critter', '../art/'); const dna = { species: 'critter', mark: 'none', palette: 'ember' };
  for (const crack of [1, 2, 3]) {
    const at = lean => { const a = draw(dna, 0, { dx: 0, dy: 0, lean, crack }), b = draw(dna, 0, { dx: 0, dy: 0, lean }); const xs = a.px.flatMap((c, i) => c !== b.px[i] ? [i % a.w] : []); ok(xs.length, 'no crack drawn'); return xs.reduce((s, x) => s + x, 0) / xs.length; };
    ok(at(1) - at(0) > .5, `crack ${crack} stays put leaning right`); ok(at(0) - at(-1) > .5, `crack ${crack} stays put leaning left`);
  }
});

// ---------------------------------------------------------------- run
const RESULTS = [];
for (const [name, fn] of T) { try { await fn(); RESULTS.push({ name, ok: true }); } catch (e) { RESULTS.push({ name, ok: false, err: String(e.message || e) }); } }
window.RESULTS = RESULTS;
document.body.textContent = RESULTS.map(r => (r.ok ? 'ok   ' : 'FAIL ') + r.name + (r.err ? ' — ' + r.err : '')).join('\n');
