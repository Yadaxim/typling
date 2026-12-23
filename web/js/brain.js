// What the creature decides to do when nobody is telling it anything. Mood shows in behaviour, not in a label.
import { pick, rnd } from './actor.js';
const spot = () => rnd(48, 208);
const table = {
  content: [[4, () => [['walk', { to: spot(), toY: rnd(97, 106) }]]], [3, () => [['sit', { for: rnd(3, 6) }]]], [2, () => [['stand', { for: rnd(1.5, 3) }]]], [1, () => [['groom']]], [1, () => [['lie', { for: rnd(4, 8) }]]], [.6, () => [['yawn']]], [.6, () => [['stretch']]], [.5, () => [['tailchase']]], [.5, 'butterfly'], [.5, 'ball']],
  happy: [[3, () => [['walk', { to: spot(), toY: rnd(98, 107), run: Math.random() < .4 }]]], [2, 'glass'], [2, () => [['hop', { times: 2 }]]], [1.5, 'ball'], [1, 'butterfly'], [1, () => [['tailchase']]], [2, () => [['sit', { for: 4 }]]], [.7, () => [['groom']]]],
  // paces around the bowl, looks into it, looks at you
  hungry: [[3, 'bowl'], [2, 'pace'], [1, () => [['lie', { for: 4, sigh: 1 }]]]],
  bored: [[3, () => [['walk', { to: spot(), slow: 1, eye: 'sleepy', mouth: 'sad' }], ['kick'], ['sit', { for: 2, look: 1 }]]], [2, () => [['lie', { for: 7, sigh: 1 }]]], [1, () => [['yawn']]], [1, () => [['tailchase'], ['lie', { for: 4, sigh: 1 }]]], [1, 'stareball']],
  lonely: [[3, 'plead'], [1, () => [['walk', { to: spot(), sad: 1, slow: 1 }]]], [1, () => [['lie', { for: 5, sigh: 1 }]]]],
  sulking: [[1, 'corner']],
};
const scripts = {
  butterfly(a, room) { if (!room.butterfly && room.time !== 'night') room.butterfly = { cx: rnd(90, 170), cy: 62, x: 0, y: 0, t: 0, life: 7 }; const x = room.butterfly?.cx ?? 128; return [['stand', { for: .8, up: 1 }], ['walk', { to: Math.max(50, x - 18), run: 1, toY: 102 }], ['hop', { times: 1, eye: 'wide', high: 1.3 }], ['hop', { times: 1, eye: 'wide', high: 1.5 }], ['sit', { for: 1.5 }]]; },
  ball(a, room) { const b = room.ball; if (!b.show) return [['sit', { for: 2 }]]; const side = a.x < b.x ? -1 : 1; return [['walk', { to: b.x + side * 20, toY: b.y - 1, run: 1 }], ['call', { fn: () => { a.dir = -side; b.vx = -side * rnd(55, 80); b.vz = 55; } }], ['hop', { times: 1 }], ['stand', { for: .6 }]]; },
  stareball(a, room) { const b = room.ball; return [['walk', { to: b.x - 22, toY: b.y - 1, slow: 1, eye: 'sleepy', mouth: 'sad' }], ['call', { fn: () => { a.dir = 1; } }], ['plead', { for: 4 }]]; },
  glass: () => [['walk', { to: rnd(112, 144), toY: 108, run: 1 }], ['sit', { for: 1.2, look: 0 }], ['petted', { for: 1.6 }], ['sit', { for: 2.5, look: 0 }]],
  // the bowl may stand on either side of the room: s points from the bowl towards the middle
  bowl: (a, room) => { const s = room.bowlX < 128 ? 1 : -1; return [['walk', { to: room.bowlX + s * 22, toY: 102, sad: 1 }], ['call', { fn: () => { a.dir = -s; } }], ['beg', { for: 7.8 }]]; },
  pace: (a, room) => { const b = room.bowlX, s = b < 128 ? 1 : -1; return [['walk', { to: b - s * rnd(2, 22), toY: 102, sad: 1 }], ['walk', { to: b + s * rnd(26, 42), sad: 1 }], ['walk', { to: b + s * 22, sad: 1 }]]; },
  plead: () => [['walk', { to: rnd(116, 140), toY: 108, slow: 1, sad: 1 }], ['plead', { for: 8 }]],
  corner: (a, room) => { const x = room.bed.x + (room.bed.x > 128 ? 4 : -4); return Math.abs(a.x - x) > 4 ? [['walk', { to: x, toY: 97, slow: 1, sad: 1 }], ['sulk', { for: 14 }]] : [['sulk', { for: 14 }]]; },
};
let quietSince = 0;
export function idle(room, mood, now) {
  return a => {
    if (!a.stage) return ['egg', {}];
    a.mood = mood();
    // at night, left alone for a while, it goes to its nest
    if (room.time === 'night' && a.mood !== 'sulking' && now() - quietSince > 25 && !['hungry'].includes(a.mood)) { if (Math.abs(a.x - room.bed.x) > 3) return ['walk', { to: room.bed.x, toY: 98, slow: 1, eye: 'sleepy' }]; return ['sleep', { for: 20 }]; }
    const t = table[a.mood] || table.content; let r = Math.random() * t.reduce((s, e) => s + e[0], 0), e = t.find(x => (r -= x[0]) <= 0) || t[0];
    const list = typeof e[1] === 'string' ? scripts[e[1]](a, room) : e[1]();
    list.slice(1).forEach(([n, o]) => a.do(n, o || {}));
    return list[0];
  };
}
export const stir = t => { quietSince = t; };
