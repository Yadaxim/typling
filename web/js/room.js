// The clearing: backdrop, props, effects, and the creature(s) inside it.
import { parseArt, Buffer, hex } from './sprite.js';
import { Actor, pick, rnd } from './actor.js';
import { HOMES, seeded } from './habitats.js';

export const RW = 256, RH = 115, FLOOR = 84;

// A B C D sky | E F far trees | G H I leaves | J K L bark | M N O P grass | Q R S soil | U V X water, Z pink
// W white petal, Y yellow, b blue flower, e f embers, g light stone
const TIMES = {
  day:   'A:#8fd0dd B:#a9dfe0 C:#c8ecdd D:#e6f5d6 E:#7fb9a4 F:#93c9ab G:#2f6a4c H:#448a52 I:#73b35b J:#5a3b38 K:#7b5446 L:#a1745a M:#3d7a4b N:#5a9c50 O:#7dba58 P:#a9d76c Q:#5f4238 R:#7b5847 S:#8f8577 U:#3f8a96 V:#5fb0b5 X:#c4ece2 Z:#f08aa8 W:#f4f1e6 Y:#f2c94c b:#7d9fe0 e:#d9542f f:#ffb347 g:#c9c2b8',
  dawn:  'A:#8aa6d6 B:#b7b4df C:#eebfcb D:#ffdcb4 E:#8e8fb4 F:#a59dbd G:#2f5a55 H:#477a5a I:#82a561 J:#553a41 K:#77524e L:#b07a62 M:#3d6b52 N:#5d8c56 O:#85aa5c P:#bcc872 Q:#5a3f40 R:#74544c S:#8d8078 U:#4f6f9a V:#7d8fbc X:#f2d0cc Z:#e889a6 W:#f3dfe0 Y:#f0bf63 b:#8a93d0 e:#e2603e f:#ffbc6a g:#c8b9bb',
  dusk:  'A:#4b4a86 B:#7c5b98 C:#c9718f D:#f7a873 E:#5d4a7c F:#74568a G:#25404f H:#3a5c55 I:#68804f J:#3f2b3c K:#5d3f48 L:#94605a M:#34554f N:#4d7252 O:#718c52 P:#a8ab5e Q:#472f3b R:#5e4145 S:#786a70 U:#3c3d6e V:#6a5590 X:#f1a37a Z:#c86a8c W:#e7c7c8 Y:#e9a75b b:#6c6fb0 e:#f06a3a f:#ffc070 g:#a6949d',
  night: 'A:#121a3a B:#1a2750 C:#243a68 D:#33557f E:#1c2f55 F:#243a62 G:#0f2433 H:#1a3a42 I:#2c5650 J:#1e1b30 K:#30293f L:#4a4054 M:#1b3a42 N:#28514c O:#3a6a55 P:#5a8a5f Q:#241d30 R:#33293a S:#4a4555 U:#0d1634 V:#1b2c54 X:#4f70a0 Z:#7a4a6e W:#9aa6c8 Y:#9a9a6a b:#3c4f86 e:#e0582f f:#ffb050 g:#5e6278',
};
const PROPS = 'o:#e9805f O:#ffc09a p:#b06ad0 P:#eab3f5 b:#7a5a34 B:#a9824a Y:#d8b56a k:#2a1a24 q:#4a3040 Q:#35212c z:#2a1a24 T:#7fa8c9 t:#56789c r:#c23b52 R:#f0707a W:#ffffff y:#f0a23c S:#9a93a6 s:#6d677c G:#5f9a3c g:#376b3a';
const BALL = { k: '#2a1a24', Y: '#ffe08a', y: '#f2b23e', r: '#3f7fb5', R: '#7fbfe0', W: '#ffffff' };
const FX = 'k:#2a1a24 R:#f2607c r:#b8345a W:#ffffff Y:#ffe27a C:#9fdcf5 B:#3f7fb4 P:#a3cf5a O:#5f9a3c S:#b9b3a6 J:#4a3a2e';
const parse = s => Object.fromEntries(s.split(' ').map(e => [e[0], hex(e.slice(2))]));
const obj = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, hex(v)]));

export const timeOfDay = (h = new Date().getHours()) => h >= 21 || h < 6 ? 'night' : h < 8 ? 'dawn' : h >= 18 ? 'dusk' : 'day';

let art;
export async function loadWorld(base = 'art/') { const t = await Promise.all(['world', 'pond', 'meadow', 'ledge', 'snow'].map(async n => (await fetch(base + n + '.txt')).text())); art = Object.assign({}, ...t.map(parseArt)); return art; }
const sheet = new Map();
// a grid turned into a small canvas, once per palette
export function tile(name, palName, pal) {
  const k = name + '|' + palName;
  if (!sheet.has(k)) { const g = art[name]; if (!g) return null; const b = new Buffer(g.w, g.h); b.put(g, g.ox, g.oy); const c = b.toCanvas(pal); c.ox = g.ox; c.oy = g.oy; sheet.set(k, c); }
  return sheet.get(k);
}
const fxPal = parse(FX), ballPal = obj(BALL), propPal = parse(PROPS);
export const fxTile = n => tile(n, 'fx', fxPal);
export const propTile = n => tile(n, 'prop', propPal);
export const ballTile = r => tile('ball.' + (((Math.floor(r) % 4) + 4) % 4), 'ball', ballPal);

export class Room {
  constructor(canvas) {
    this.cv = canvas; canvas.width = RW; canvas.height = RH;
    this.ctx = canvas.getContext('2d'); this.ctx.imageSmoothingEnabled = false;
    this.fx = []; this.time = timeOfDay(); this.t = 0; this.plate = 0; this.home = 'forest'; this.seed = ''; this.food = { big: 'berry', small: 'berry.s' }; this.ball = { x: 168, y: 104, vx: 0, z: 0, vz: 0, r: 0, show: true };
    this.pebble = { x: 0, y: 0, vx: 0, on: false }; this.bowlX = 62; this.actor = null; this.flies = []; this.thought = null; this.drawExtra = null; this.butterfly = null;
    this.nightFlies = Array.from({ length: 9 }, () => ({ x: rnd(10, 246), y: rnd(30, 88), s: rnd(0, 9) }));
  }
  // the creature's home, painted from its own seed (habitats.js)
  setHome(home, seed, food) { this.home = HOMES[home] ? home : 'forest'; this.seed = seed || ''; if (food) this.food = food; this.bg = null; }
  // paint the still parts once per time of day
  backdrop() {
    if (this.bg?.key === this.time + this.home + this.seed) return this.bg;
    const pal = parse(TIMES[this.time]), T = n => tile(n, this.time, pal), c = document.createElement('canvas'); c.width = RW; c.height = RH; c.key = this.time + this.home + this.seed;
    const g = c.getContext('2d'), rep = (n, y, dx = 0) => { const i = T(n); for (let x = -dx; x < RW; x += i.width) g.drawImage(i, x, y); };
    this.front = document.createElement('canvas'); this.front.width = RW; this.front.height = 14; const f = this.front.getContext('2d');
    const stars = () => { if (this.time !== 'night') return; g.fillStyle = '#dfe9ff'; for (const [x, y] of [[40, 22], [67, 31], [96, 18], [118, 36], [141, 23], [171, 30], [188, 17], [84, 42], [205, 38], [56, 47], [155, 44]]) g.fillRect(x, y, 1, 1); };
    const H = HOMES[this.home];
    // the bed and the bowl swap sides for half the creatures; extras get their own random numbers, so adding one
    // never moves the rest of a home
    const flip = seeded(this.home + '|' + this.seed + '|side')() < .5, bedX = flip ? RW - H.bed.x : H.bed.x;
    this.bowlX = flip ? RW - 62 : 62;
    const kit = { g, f, T, tile, pal, time: this.time, r: seeded(this.home + '|' + this.seed), r2: seeded(this.home + '|' + this.seed + '|extras'), W: RW, H: RH, FLOOR, rep, stars, bedX, bowlX: this.bowlX };
    H.paint(kit); this.spots = kit.spots;
    this.pal = pal; this.bed = { ...H.bed, x: bedX, img: H.bed.name === 'nest' ? propTile('nest') : T(H.bed.name) };
    this.bg = c; return c;
  }
  setActor(a) { this.actor = a; a.fx = (n, who) => this.emit(n, who); }
  add(name, x, y, o = {}) { this.fx.push({ name, x, y, t: 0, life: 1, vx: 0, vy: 0, g: 0, ...o }); }
  emit(n, a) {
    const top = a.headTop(), d = a.dir, w = [6, 8, 11, 13, 14, 16][a.stage];
    if (n === 'heart') this.add(Math.random() < .5 ? 'fx.heart' : 'fx.heartS', a.x + rnd(-w, w), top, { vy: -14, life: 1.2, sway: 3 });
    if (n === 'z') { this.add('fx.z1', a.x + d * w, top + 4, { vy: -6, vx: 3, life: 2, sway: 2 }); this.add('fx.z2', a.x + d * (w + 6), top - 4, { vy: -6, vx: 3, life: 2, delay: .8, sway: 2 }); }
    if (n === 'star') for (const s of [-1, 1]) this.add('fx.star', a.x + s * (w + 5), top + 4, { vy: -10, vx: s * 8, life: .6 });
    if (n === 'note') this.add('fx.note', a.x + rnd(-w, w), top, { vy: -14, vx: rnd(-6, 6), life: 1.1, sway: 3 });
    if (n === 'drop') this.add('fx.drop', a.x + d * w, top + 6, { vx: d * 10, vy: -14, g: 70, life: .6 });
    if (n === 'bang') this.add('fx.bang', a.x, top - 4, { life: .7 });
    if (n === 'puff') this.add('fx.puff1', a.x + d * (w + 4), a.y - 6, { vx: d * 8, vy: -2, life: .7, next: 'fx.puff2' });
    if (n === 'dust') for (let i = 0; i < 2; i++) this.add('fx.dust', a.x + rnd(-w, w), top + rnd(4, 16), { vx: rnd(-18, 18), vy: rnd(-16, -4), g: 30, life: .9 });
    if (n === 'crumb') this.add('fx.crumb', a.x + d * (w + 4), a.y - 6, { vx: rnd(-14, 14), vy: -16, g: 80, life: .5 });
    if (n === 'bite') { this.plate = Math.max(0, this.plate - (this.mouthful || .25)); this.onBite?.(); }   // four bites eat what the lesson earned
    if (n === 'growl') this.add('fx.puff2', a.x, a.y - 8, { life: .5 });
    if (n === 'kick') Object.assign(this.pebble, { on: true, x: a.x + d * (w + 5), y: a.y, vx: d * 62, vz: 34, z: 0 });
    this.onFx?.(n);
  }
  burst(x, y, n = 14) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; this.add(i % 3 ? 'fx.starS' : 'fx.star', x, y, { vx: Math.cos(a) * rnd(24, 54), vy: Math.sin(a) * rnd(20, 44), life: rnd(.6, 1.1) }); } }
  update(dt) {
    this.t += dt;
    for (const f of this.fx) { if (f.delay > 0) { f.delay -= dt; continue; } f.t += dt; f.vy += f.g * dt; f.x += f.vx * dt; f.y += f.vy * dt; }
    this.fx = this.fx.filter(f => f.t < f.life);
    const b = this.ball; b.x += b.vx * dt; b.r += b.vx * dt / 5; if (b.z > 0 || b.vz) { b.vz -= 190 * dt; b.z += b.vz * dt; if (b.z <= 0) { b.z = 0; b.vz = Math.abs(b.vz) > 26 ? -b.vz * .55 : 0; } } else b.vx *= Math.pow(.18, dt);
    if (b.x < 30 || b.x > 226) { b.vx = -b.vx * .7; b.x = Math.max(30, Math.min(226, b.x)); } if (Math.abs(b.vx) < 2) b.vx = 0;
    const p = this.pebble; if (p.on) { p.x += p.vx * dt; p.vz -= 160 * dt; p.z += p.vz * dt; if (p.z <= 0) { p.z = 0; p.vz = Math.abs(p.vz) > 16 ? -p.vz * .4 : 0; p.vx *= .55; if (Math.abs(p.vx) < 3) { p.vx = 0; p.rest = (p.rest || 0) + dt; if (p.rest > 3) { p.on = false; p.rest = 0; } } } }
    if (this.butterfly) { const f = this.butterfly; f.t += dt; f.x = f.cx + Math.sin(f.t * .9) * 46; f.y = f.cy + Math.sin(f.t * 2.3) * 9; if (f.t > f.life) { f.cy -= 24 * dt; if (f.y < -8) this.butterfly = null; } }
  }
  // a prop sprite in another set of colours (the tower's blocks); light Y, mid B, dark b
  tintedProp(name, set) { const C = { wood: ['#d8b56a', '#a9824a', '#7a5a34'], red: ['#f7a08a', '#e0605a', '#a43a4a'], blue: ['#a9d4f0', '#5f9ad0', '#3c5f9a'], green: ['#c4e08a', '#7fb04a', '#4a7a3a'] }[set] || [];
    return tile(name, 'tint-' + set, { ...propPal, Y: hex(C[0]), B: hex(C[1]), b: hex(C[2]) }); }
  img(i, x, y, flip) { if (!i) return; x = Math.round(x); y = Math.round(y); if (!flip) return this.ctx.drawImage(i, x - i.ox, y - i.oy); this.ctx.save(); this.ctx.translate(x, y); this.ctx.scale(-1, 1); this.ctx.drawImage(i, -i.ox, -i.oy); this.ctx.restore(); }
  render() {
    const c = this.ctx, a = this.actor; c.globalAlpha = 1; c.drawImage(this.backdrop(), 0, 0); HOMES[this.home].live?.(c, this.t, this.pal, this.spots, this.time);
    if (this.time === 'night' || this.time === 'dusk') for (const f of this.nightFlies) { const on = Math.sin(this.t * 1.4 + f.s) > .1; if (on) { c.fillStyle = Math.sin(this.t * 1.4 + f.s) > .7 ? '#ffe98a' : '#b8c25a'; c.fillRect(Math.round(f.x + Math.sin(this.t * .5 + f.s) * 10), Math.round(f.y + Math.sin(this.t * .8 + f.s * 2) * 6), 1, 1); } }
    this.drawUnder?.(c);                         // games: things on the ground, under everyone
    const L = [];
    const bed = this.bed; if (!this.hideBed) L.push([92, () => this.img(bed.img, bed.x, bed.y)]);
    if (!this.hideBowl) L.push([99.5, () => {   // the plate with its berries piled up: three at the back, two in front
      const bx = this.bowlX; this.img(propTile('bowl.0'), bx, 100); const n = Math.ceil(this.plate - 1e-6);
      [[-1, 95], [-6, 96], [4, 96], [-4, 92], [2, 92]].slice(0, n).forEach(([dx, y]) => this.img(propTile(this.food.small), bx + dx, y));   // a row in the bowl, then two on top
      if (n) this.img(propTile('bowl.front'), bx, 100);
    }]);
    const b = this.ball; if (b.show) L.push([b.y, () => { this.shadow(b.x, b.y, 1, .6); this.img(ballTile(b.r), b.x, b.y - b.z); }]);
    const p = this.pebble; if (p.on) L.push([p.y, () => this.img(propTile('pebble'), p.x, p.y - p.z)]);
    if (a) L.push([a.y, () => { this.shadow(a.x, a.y, a.stage < 2 ? 1 : a.stage < 4 ? 2 : 3); a.render(c); if (a.dusty && a.stage) { this.img(fxTile('fx.web'), a.x + 8, a.headTop() + 6); this.img(fxTile('fx.leaf'), a.x - 6, a.headTop() + 2); for (const [x, y] of [[-9, 14], [7, 20], [-3, 25]]) this.img(fxTile('fx.dust'), a.x + x, Math.min(a.y - 3, a.headTop() + y)); } }]);
    L.sort((m, n) => m[0] - n[0]).forEach(e => e[1]());
    if (this.butterfly) { const f = this.butterfly; this.img(tile('butterfly.' + (Math.floor(this.t * 9) % 2), 'fx', fxPal), f.x, f.y); }
    this.drawExtra?.(c);
    for (const f of this.fx) { if (f.delay > 0) continue; const k = f.t / f.life; if (k > .75 && Math.floor(f.t * 16) % 2) continue; this.img(fxTile(f.next && k > .5 ? f.next : f.name), f.x + (f.sway ? Math.sin(f.t * 5) * f.sway : 0), f.y); }
    if (this.thought && a && this.thoughtOn()) { const x = a.x + (a.x > 200 ? -20 : 20), y = Math.max(22, a.headTop() - 1), fl = a.x > 200; this.img(fxTile('bubble'), x, y, fl); const n = this.thought; const im = n === 'food' ? propTile(this.food.big) : n === 'love' ? fxTile('fx.heart') : ballTile(0); this.img(im, x - (n === 'ball' && fl ? 1 : 0), y - { food: 11, love: 13, ball: 9 }[n]); }
    c.drawImage(this.front, 0, RH - 14);
  }
  thoughtOn() { return this.t % 9 < 5; }
  shadow(x, y, n) { const c = this.ctx; c.globalAlpha = .22; this.img(tile('shadow.' + n, 'sh', { '#': [10, 14, 30] }), x, y); c.globalAlpha = 1; }
}
export { Actor, pick, rnd };
