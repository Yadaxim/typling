// The creature as an actor: what it does from moment to moment, and the pose for every instant.
import { draw, palette, measure } from './creature.js';
import { Buffer, W, H, GROUND, MID } from './sprite.js';

const FPS = 12;                                   // poses change on twelfths of a second, like hand-drawn frames
const step = t => Math.floor(t * FPS);
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const per = (arr, n) => arr[((n % arr.length) + arr.length) % arr.length];

// per stage: walking speed (px/s), how far the head drops to reach food, hop height
const SPEED = [0, 10, 15, 20, 27, 27], HOP = [0, 5, 8, 11, 13, 12], HEADX = [0, 1, 2, 3, 4, 5];

const WALK = [[1, 2, 2, 1], [0, 3, 3, 0], [2, 1, 1, 2], [3, 0, 0, 3]];
const RUN = [[1, 2, 1, 2], [3, 3, 3, 3], [2, 1, 2, 1], [3, 3, 3, 3]];

// Every action: (t, a, o) => pose, or null when finished. a = actor, o = options given to do().
// pose extras: lift (px above ground), vx (px/s in facing direction), flip, fx (name of an effect to emit)
const ACT = {
  sit(t, a, o) {
    if (t > (o.for ?? 4)) return null;
    const f = step(t);
    const look = o.look ?? per([0, 0, 1, 1, 0, -1, -1, 0], Math.floor(t / 1.3 + a.seed));
    return { body: 'sit', headDy: per([0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1], f), tail: per([0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1], f), face: look * 2, mouth: a.mood === 'happy' ? 'smile' : 'calm' };
  },
  stand(t, a, o) {
    if (t > (o.for ?? 2.5)) return null;
    const f = step(t);
    return { body: 'stand', crouch: per([0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1], f), tail: per([0, 0, 0, 0, 1, 1, 1, 1], f), face: o.look ?? per([2, 2, 2, 0, 0, 2], Math.floor(t / .8)), headDy: o.up ? -1 : 0 };
  },
  // o.to = x to reach
  walk(t, a, o) {
    if (o.to !== undefined) { o.to = Math.max(22, Math.min(234, o.to)); if (Math.abs(o.to - a.x) < 1.5) return null; a.dir = o.to > a.x ? 1 : -1; } else if (t > 2) return null;
    const run = o.run, f = Math.floor(t * (run ? 11 : 7)), k = f % 4;
    const p = { body: 'stand', legs: (run ? RUN : WALK)[k], crouch: run ? 0 : per([1, 0, 1, 0], f), headDy: per(run ? [0, -1, 0, 1] : [0, 0, 1, 0], f), tail: per([0, 0, 1, 1], f), face: 2, vx: SPEED[a.stage] * (run ? 2.3 : o.slow ? .6 : 1), lift: run ? per([0, 2, 0, 2], f) : 0 };
    if (o.eye) p.eye = o.eye; if (o.mouth) p.mouth = o.mouth; if (o.sad) { p.ear = 'down'; p.headDy += 2; p.tailDy = 2; }
    if (run) p.mouth = o.mouth || 'open';
    return p;
  },
  // crouch, leap, land. o.times, o.spin, o.high, o.vx
  hop(t, a, o) {
    const dur = .62, n = Math.floor(t / dur), k = (t % dur) / dur;
    if (n >= (o.times || 1)) return null;
    const happy = { eye: o.eye || 'happy', mouth: o.mouth || 'open', tail: step(t) % 4 < 2 ? 0 : 1, blush: 1, face: 1 };
    const flip = o.spin && n % 2 === 1;
    if (k < .2) return { body: 'stand', crouch: 3, headDy: 1, ...happy, flip };
    if (k > .86) return { body: 'stand', crouch: 2, headDy: 2, ...happy, flip };
    const u = (k - .2) / .66, lift = Math.round(4 * u * (1 - u) * HOP[a.stage] * (o.high || 1));
    return { body: 'stand', legs: u < .55 ? [2, 2, 2, 2] : [1, 1, 1, 1], headDy: u < .5 ? -1 : 0, earDy: u < .5 ? 1 : -1, lift, vx: o.vx || 0, ...happy, flip };
  },
  eat(t, a, o) {
    const down = a.reach, hx = HEADX[a.stage];
    if (t < .25) return { body: 'stand', headDy: Math.round(down * .5), headDx: 1, face: 2, mouth: 'open' };
    const n = (t - .25) / .9;
    if (n >= (o.bites || 4)) return t < .25 + .9 * (o.bites || 4) + .7 ? { body: 'stand', eye: 'happy', mouth: 'smile', blush: 1, tail: step(t) % 4 < 2 ? 0 : 1, face: 2 } : null;
    const k = n % 1;
    if (k < .3) return { body: 'stand', crouch: 2, headDy: down, headDx: hx, face: 2, eye: 'closed', mouth: 'open', fx: k < .08 ? 'bite' : null };
    return { body: 'stand', crouch: 1, headDy: down - 2 - (step(t) % 4 < 2 ? 1 : 0), headDx: hx, face: 2, mouth: step(t) % 4 < 2 ? 'chew1' : 'chew2', tail: step(t) % 6 < 3 ? 0 : 1, eye: 'happy', fx: step(t) % 6 === 0 ? 'crumb' : null };
  },
  sleep(t, a, o) {
    if (t > (o.for ?? 12)) return null;
    const f = Math.floor(t * 1.1) % 4;
    return { body: 'loaf', eye: 'closed', mouth: f === 1 ? 'small' : 'calm', headDy: a.stage > 2 ? (f < 2 ? 2 : 3) : (f < 2 ? 0 : 1), ear: 0, earDy: 1, noBlink: 1, fx: step(t) % 24 === 0 ? 'z' : null };
  },
  lie(t, a, o) {
    if (t > (o.for ?? 5)) return null;
    const f = step(t), sigh = o.sigh && t % 3.4 > 2.6;
    return { body: 'loaf', eye: sigh ? 'closed' : o.eye || 'sleepy', headDy: sigh ? 2 : per([0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1], f), earDy: o.sigh ? 1 : 0, tail: t % 1.6 < .3 ? 1 : 0, mouth: o.sigh ? 'sad' : 'calm', face: per([0, 2, 2, -2], Math.floor(t / 1.4)), fx: sigh && step(t) % 10 === 0 ? 'puff' : null };
  },
  petted(t, a, o) {
    if (t > (o.for ?? 2.4)) return null;
    const f = Math.floor(t * 4);
    return { body: 'sit', eye: 'happy', mouth: 'smile', blush: 1, headDx: per([0, 1, 1, 0, -1, -1], f), headDy: per([0, 1, 1, 0, 1, 1], f), face: per([0, 1, 1, 0, -1, -1], f), earDy: 1, tail: f % 2, fx: step(t) % 8 === 0 ? 'heart' : null };
  },
  sulk(t, a, o) {
    if (t > (o.for ?? 7)) return null;
    // faces away; now and then it checks whether you are still there, then turns back
    const k = t % 7;
    if (k > 4.6 && k < 5.8) return { body: 'sit', eye: 'sad', mouth: 'sad', face: -3, ear: 'down', earDy: 1, headDy: 1, tail: 0 };
    return { body: 'back', wing: 1, ear: 'down', headDy: k > 2 && k < 2.8 ? 2 : 1, tail: step(t) % 20 < 3 ? 1 : 0, fx: k > 2 && k < 2.1 ? 'puff' : null };
  },
  flinch(t, a) {
    if (t > .42) return null;
    const j = per([-1, 1, 0], step(t));
    return { body: 'sit', eye: 'wince', mouth: 'wobble', ear: 'down', headDx: t < .25 ? j : 0, headDy: 2, noBlink: 1, fx: t < .05 ? 'drop' : null };
  },
  perk(t, a) {
    if (t > .9) return null;
    return { body: 'sit', eye: 'wide', mouth: 'open', headDy: t < .15 ? 1 : -1, earDy: -1, tail: step(t) % 4 < 2 ? 0 : 1, noBlink: 1, blush: 1, fx: t < .05 ? 'star' : null };
  },
  startle(t, a) {
    if (t > .8) return null;
    return { body: 'stand', eye: 'wide', mouth: 'gasp', ear: 'down', lift: t < .25 ? Math.round(4 * Math.sin(t / .25 * Math.PI)) : 0, noBlink: 1, fx: t < .05 ? 'bang' : null };
  },
  yawn(t, a, o) {
    if (t > 1.9) return null;
    const open = t > .4 && t < 1.4;
    return { body: 'sit', eye: 'closed', mouth: open ? 'gasp' : 'small', headDy: open ? -2 : 1, earDy: open ? 2 : 0, noBlink: 1 };
  },
  stretch(t, a) {
    if (t > 1.8) return null;
    const down = t > .3 && t < 1.4;
    return { body: 'stand', legs: down ? [1, 0, 1, 0] : [0, 0, 0, 0], headDy: down ? Math.round(a.reach * .6) : 0, headDx: down ? 3 : 0, crouch: down ? 2 : 0, eye: 'closed', mouth: down ? 'gasp' : 'calm', tail: 1, tailDy: down ? -2 : 0, face: 2, noBlink: 1 };
  },
  groom(t, a) {
    if (t > 3) return null;
    const f = Math.floor(t * 5);
    return { body: 'sit', eye: 'closed', mouth: f % 2 ? 'chew2' : 'small', headDx: 2, headDy: 3 + f % 2, face: 2, earDy: 0, noBlink: 1 };
  },
  shake(t, a) {
    if (t > .9) return null;
    const s = per([-2, 0, 2, 0], step(t));
    return { body: 'stand', headDx: s, face: Math.sign(s), eye: 'closed', earDy: step(t) % 2, tail: step(t) % 2, noBlink: 1, fx: a.dusty && step(t) % 2 ? 'dust' : null };
  },
  tailchase(t, a) {
    if (t > 3) return t < 4 ? { body: 'sit', eye: 'wide', mouth: 'wobble', headDx: per([-1, 0, 1, 0], step(t)) } : null;
    const f = Math.floor(t * 11);
    return { body: 'stand', legs: RUN[f % 4], flip: Math.floor(t * 4.5) % 2 === 1, face: -2, headDy: 2, mouth: 'open', tail: f % 2, vx: 0 };
  },
  // looks at the bowl and back at you
  beg(t, a, o) {
    if (t > (o.for ?? 5)) return null;
    const k = t % 2.6, down = k < 1.2;
    return { body: 'sit', eye: 'sad', mouth: down ? 'sad' : 'wobble', face: down ? 2 : 0, headDy: down ? 3 : 0, headDx: down ? 2 : 0, ear: down ? 'down' : 0, tail: !down && step(t) % 6 < 3 ? 1 : 0, fx: step(t) % 30 === 10 ? 'growl' : null };
  },
  plead(t, a, o) {
    if (t > (o.for ?? 5)) return null;
    const tilt = Math.floor(t / 1.2) % 2;
    return { body: 'sit', eye: 'sad', mouth: 'small', headDx: tilt ? 1 : -1, headDy: 1, face: tilt ? 1 : -1, ear: t % 3 > 2.2 ? 0 : 'down', tail: t % 1.2 < .4 ? 1 : 0 };
  },
  kick(t, a, o) {
    if (t > 1) return null;
    if (t < .35) return { body: 'stand', legs: [2, 0, 0, 0], face: 2, headDy: 2, eye: 'sleepy', mouth: 'sad' };
    return { body: 'stand', legs: [t < .6 ? 1 : 0, 0, 0, 0], face: 2, headDy: 1, eye: 'sleepy', mouth: 'sad', fx: t < .35 + 1 / FPS ? 'kick' : null };
  },
  cheer(t, a) {                                       // the dance: hops, then a wiggle, then a star pose
    if (t < 1.24) return ACT.hop(t, a, { times: 2, spin: true });
    const u = t - 1.24;
    if (u < 1.4) { const f = Math.floor(u * 8); return { body: 'sit', eye: 'happy', mouth: 'open', blush: 1, headDx: per([-2, 0, 2, 0], f), face: per([-1, 0, 1, 0], f), headDy: f % 2 ? -1 : 0, earDy: f % 2, tail: f % 2, fx: f % 3 === 0 && step(u) % 4 === 0 ? 'note' : null }; }
    return null;
  },
  // tug of war: braced and leaning back on the rope; a.pulse > 0 = a hard pull just now (a word landed)
  pull(t, a, o) {
    if (t > (o.for ?? 99)) return null;
    const f = step(t), hard = a.pulse > 0; if (hard) a.pulse -= .34;
    return { body: 'stand', crouch: hard ? 3 : 1, legs: per([[3, 0, 0, 3], [2, 1, 1, 2]], Math.floor(f / 4)), headDy: hard ? 2 : 1, face: 2, mouth: hard ? 'open' : o.strain ? 'sad' : 'calm', eye: hard ? 'closed' : 'open', tail: f % 4 < 2 ? 0 : 1, noBlink: hard };
  },
  // sits close and follows your typing. o.prog() = 0..1 through the line, a.pulse = a key was just hit
  watch(t, a, o) {
    const f = step(t), g = o.prog ? o.prog() : .5, tap = a.pulse > 0; if (tap) a.pulse -= 1;
    return { body: 'sit', face: Math.round(g * 4 - 2), headDy: (tap ? 1 : 0) + per([0, 0, 0, 0, 0, 0, 1, 1, 1, 1], Math.floor(f / 2)) - (a.keen ? 1 : 0), earDy: tap ? -1 : 0, tail: a.keen ? Math.floor(t * 6) % 2 : per([0, 0, 0, 0, 0, 1, 1], Math.floor(f / 3)), mouth: a.keen ? 'smile' : 'calm', blush: a.keen ? 1 : 0 };
  },
  // jump from here to o.x, reaching height o.h on the way; used for catching things
  leap(t, a, o) {
    const T = o.T || .5, u = t / T; if (a.leapFrom === undefined || t < .03) { a.leapFrom = a.x; a.dir = o.x >= a.x ? 1 : -1; }
    if (u >= 1.25) { a.leapFrom = undefined; return null; }
    if (u < 1) a.x = a.leapFrom + (o.x - a.leapFrom) * u;
    const happy = u > .5;
    return u < 1 ? { body: 'stand', legs: u < .5 ? [2, 2, 2, 2] : [1, 1, 1, 1], lift: Math.round(4 * u * (1 - u) * o.h), eye: happy ? 'happy' : 'wide', mouth: 'open', face: 1, earDy: u < .5 ? 1 : -1, tail: 1 } : { body: 'stand', crouch: 2, eye: 'happy', mouth: 'smile', face: 1 };
  },
  call(t, a, o) { o.fn?.(); return null; },
  pose(t, a, o) { return t > (o.for ?? 1) ? null : { ...o.pose }; },
  egg(t, a, o) {                                      // the egg sits, and every few seconds something moves inside
    const k = (t + a.seed) % (o.busy ? 1.6 : 4.2), w = o.busy ? .9 : .7;
    return { lean: k < w ? per([1, 1, 0, -1, -1, 0], Math.floor(k * 12)) : 0, dy: 0, crack: o.crack || 0 };
  },
};

export class Actor {
  constructor(dna, stage, x = 128, y = 102) {
    Object.assign(this, { dna, stage, x, y, dir: 1, mood: 'content', dusty: false, seed: Math.random() * 10, queue: [], fx: () => {}, lift: 0 });
    this.pal = palette(dna.palette); this.white = Object.fromEntries(Object.keys(this.pal).map(k => [k, [255, 252, 235]]));
    this.setStage(stage); this.cache = new Map(); this.blinkAt = 2; this.clock = 0; this.start(stage ? 'sit' : 'egg', {}); this.lastFx = -1;
  }
  setStage(s) { this.stage = s; const m = measure(this.dna.species, s); this.top = m.top; this.reach = m.reach; this.neck = m.neck ?? 0; }
  start(name, o = {}, done) { const was = this.done; this.done = null; was?.(false); this.sid = (this.sid || 0) + 1; this.act = name; this.o = o; this.t = 0; this.done = done; this.lastFx = -1; }
  // add to the queue; resolves when the action has finished (or was interrupted)
  do(name, o = {}) { return new Promise(r => this.queue.push([name, o, r])); }
  // drop everything and do this now
  now(name, o = {}) { const q = this.queue; this.queue = []; q.forEach(e => e[2](false)); return new Promise(r => this.start(name, o, r)); }
  get busy() { return this.queue.length > 0; }
  update(dt, idle) {
    this.clock += dt; this.t += dt;
    let p = ACT[this.act](this.t, this, this.o);
    for (let guard = 0; !p && guard < 8; guard++) {
      const d = this.done, id = this.sid; this.done = null; d?.(true);
      if (this.sid !== id) { /* the callback already started something */ }
      else if (this.queue.length) { const [n, o, r] = this.queue.shift(); this.start(n, o, r); }
      else { const n = idle ? idle(this) : ['sit', {}]; this.start(n[0], n[1] || {}); }
      p = ACT[this.act](this.t, this, this.o);
    }
    p = p || { body: 'sit' };
    if (p.vx) { let d = p.vx * this.dir * dt; if (this.act === 'walk' && this.o.to !== undefined) { const left = this.o.to - this.x; if (Math.abs(d) > Math.abs(left)) d = left; } this.x += d; }   // never past the goal, even on a slow frame
    this.x = Math.max(22, Math.min(234, this.x));
    if (this.o.toY !== undefined) { const d = this.o.toY - this.y; this.y += Math.sign(d) * Math.min(Math.abs(d), 10 * dt); }
    if (p.fx) { const f = step(this.t); if (f !== this.lastFx) { this.lastFx = f; this.fx(p.fx, this); } }
    if (!p.noBlink && this.stage) {
      if (this.clock > this.blinkAt + .17) this.blinkAt = this.clock + (Math.random() < .2 ? .12 : rnd(1.6, 5));
      if (this.clock > this.blinkAt && !['happy', 'closed', 'wince'].includes(p.eye)) p.eye = 'closed';
    }
    this.lift = p.lift || 0; this.pose = p;
    return p;
  }
  // small sprites (hatchling, cub) turn their heads less
  fit(p, stage) {
    const q = { ...p }; delete q.fx; delete q.vx; if (q.lift) q.lift = 1; else delete q.lift; delete q.flip; delete q.noBlink;
    const lim = stage <= 1 ? 1 : stage <= 2 ? 2 : 2;
    if (q.face) q.face = Math.max(-lim, Math.min(lim, stage <= 2 ? Math.sign(q.face) * Math.ceil(Math.abs(q.face) / 2) : q.face));
    return q;
  }
  sprite(stage = this.stage, pose = this.pose, white = false) {
    const q = this.fit(pose, stage), key = stage + (white ? 'w' : '') + JSON.stringify(q);
    if (!this.cache.has(key)) {
      if (this.cache.size > 500) this.cache.clear();
      this.cache.set(key, draw(this.dna, stage, q, new Buffer()).toCanvas(white ? this.white : this.pal));
    }
    return this.cache.get(key);
  }
  render(ctx, cam = 0) {
    const p = this.pose, flip = (this.dir < 0) !== !!p.flip;
    this.blit(ctx, this.sprite(), flip, this.x - cam, this.y - this.lift);
  }
  blit(ctx, img, flip, x, y) {
    x = Math.round(x); y = Math.round(y);
    ctx.save(); ctx.translate(x, y); if (flip) ctx.scale(-1, 1);
    ctx.drawImage(img, -MID, -GROUND - 1); ctx.restore();
  }
  headTop() { return this.y - this.lift - this.top * (['loaf'].includes(this.pose?.body) ? .6 : 1); }
}
export { ACT, pick, rnd };
