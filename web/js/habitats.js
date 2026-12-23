// Each species has its own home (2026-12-22): the critter's forest clearing, the axolotl's pond, the moth's flower
// meadow and the dragon's rocky ledge.
// A home is painted from hand-drawn pieces (world.txt, pond.txt, meadow.txt, ledge.txt, snow.txt); where they go, how many, and small
// variations come from the creature's own seed, so every creature's home is a little different but always its own.
// Painters get a kit: g (backdrop context), f (front band context), T(name) (a piece in this time of day's colours),
// pal (the time of day's palette), r() (seeded random 0..1), and the room's size. A painter can leave k.spots for
// live(), which draws the moving bits every frame (glints, glowing flowers, smoke, embers).

export const HOME_OF = { critter: 'forest', axolotl: 'pond', moth: 'meadow', dragon: 'ledge', bloomlet: 'forest', shellby: 'pond', puffkin: 'meadow', pebblin: 'ledge', snowpup: 'snow', yetling: 'snow' };

// a small seeded random number generator (mulberry32), from any string
export function seeded(text) {
  let h = 1779033703 ^ text.length;
  for (let i = 0; i < text.length; i++) { h = Math.imul(h ^ text.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
  let a = h >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const between = (r, a, b) => a + r() * (b - a);
const rgb = c => `rgb(${c.join(',')})`, mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
// a ridge of hills or mountains: one column per pixel, its height from a few waves (soft) or a random walk (jagged)
function ridge(g, r, W, base, amp, colour, edge, jagged) {
  const h = []; let y = 0, v = 0;
  const w = Array.from({ length: 3 }, (_, i) => [between(r, .01, .03) * (i + 1), r() * 7, amp / (i + 1.4)]);
  for (let x = 0; x < W; x++) {
    if (jagged) { v += between(r, -.9, .9) - y * .04; v = Math.max(-1.6, Math.min(1.6, v)); y += v; y = Math.max(-amp, Math.min(amp, y)); h.push(base - amp - Math.round(y)); }
    else h.push(base - Math.round(w.reduce((s, [f, ph, a]) => s + Math.sin(x * f + ph) * a, 0)) - amp);
  }
  g.fillStyle = rgb(colour); h.forEach((y, x) => g.fillRect(x, y, 1, base + 40 - y));
  if (edge) { g.fillStyle = rgb(edge); h.forEach((y, x) => { if (x % 2 || h[x - 1] > y) g.fillRect(x, y, 1, 1); }); }
  return h;
}
const mirrored = (g, img, x, y, flip) => { if (!flip) return g.drawImage(img, x - img.ox, y - img.oy); g.save(); g.translate(x, y); g.scale(-1, 1); g.drawImage(img, -img.ox, -img.oy); g.restore(); };

// Extras (2026-12-22): each home has a few things only some creatures' homes have. extras() picks none, one or two,
// with the home's second random stream (k.r2); spot() finds a place on the ground clear of the bed and the bowl.
function extras(k, list) { const r = k.r2, n = r() < .2 ? 0 : r() < .6 ? 1 : 2, pool = [...list], out = []; for (let i = 0; i < n && pool.length; i++) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]); return out; }
function spot(k, w, lo = 34, hi = 222) { for (let i = 0; i < 20; i++) { const x = lo + Math.round(k.r2() * (hi - lo)); if (Math.abs(x - k.bedX) > 22 + w / 2 && Math.abs(x - k.bowlX) > 14 + w / 2) return x; } return k.bedX > 128 ? 90 : 166; }

// the distant tree line, fading into the sky
function farTrees(k, y0, fill) {
  const { g, tile, pal, time, W, FLOOR } = k;
  const far = tile('fartrees', time + 'far', { E: pal.F.map((v, i) => Math.round((v + pal.D[i]) / 2)), F: pal.D });
  for (let x = -20; x < W; x += 64) { g.drawImage(far, x, y0); if (fill) for (let y = y0 + 26; y < FLOOR; y += 6) g.drawImage(far, 0, 20, 64, 6, x, y, 64, 6); }
}

export const HOMES = {
  forest: {
    bed: { name: 'nest', x: 196, y: 95 },
    paint(k) {
      const { g, f, T, r, W, FLOOR, rep } = k;
      rep('sky', 0); k.stars();
      farTrees(k, 42, true);
      rep('fartrees', 58, 52 - Math.floor(r() * 20));
      rep('ground', FLOOR - 1);
      const inward = k.r2() < .4 ? Math.round(10 + k.r2() * 14) : 0, which = k.r2() < .5;
      for (const x of [14 + Math.round(between(r, -3, 2)) + (which ? inward : 0), 238 + Math.round(between(r, -2, 3)) - (which ? 0 : inward)]) { for (let y = 0; y < FLOOR - 7; y += 24) { const h = Math.min(24, FLOOR - 7 - y); g.drawImage(T('trunk'), 0, 0, 22, h, x - 11, y, 22, h); } g.drawImage(T('roots'), x - 19, FLOOR - 7); }
      const c0 = Math.floor(r() * 4); for (let i = 0; i < 4; i++) g.drawImage(T('canopy'), i * 64, [0, -3, -4, 0, -2][(i + c0) % 5]);
      g.drawImage(T('fern'), 30 + Math.round(r() * 10), FLOOR - 11); g.drawImage(T('fern'), 190 + Math.round(r() * 12) - (r() < .5 ? 60 : 0), FLOOR - 12);
      for (const e of extras(k, ['log', 'ring'])) {
        if (e === 'log') mirrored(g, T('log'), spot(k, 30), FLOOR + 1, k.r2() < .5);
        else { const cx = spot(k, 24), n = 4 + Math.floor(k.r2() * 3); for (let i = 0; i < n; i++) { const a = Math.PI * (i / (n - 1)); mirrored(g, T('toadstool'), cx + Math.round(Math.cos(a) * 12), FLOOR + 2 - Math.round(Math.sin(a) * 3), false); } }
      }
      for (let x = 2 + Math.floor(r() * 10); x < W; x += 22 + Math.floor(r() * 40)) f.drawImage(T(r() < .5 ? 'blades.1' : 'blades.2'), x, 5);
    },
  },

  pond: {
    bed: { name: 'bed.pond', x: 196, y: 98 },
    paint(k) {
      const { g, f, T, r, W, FLOOR, rep, pal } = k;
      rep('sky', 0); k.stars();
      for (let i = 0, n = 1 + Math.floor(r() * 3); i < n; i++) mirrored(g, T(r() < .5 ? 'cloud.1' : 'cloud.2'), 20 + (i + r() * .8) * (216 / n), 10 + Math.round(r() * 18), r() < .5);
      farTrees(k, 33, false);
      // the water: light near the far shore, deeper towards the bank, the bands broken by a dither row
      const top = 58, rgb = c => `rgb(${pal[c].join(',')})`;
      g.fillStyle = rgb('X'); g.fillRect(0, top, W, 1);
      g.fillStyle = rgb('V'); g.fillRect(0, top + 1, W, 12);
      g.fillStyle = rgb('U'); g.fillRect(0, top + 13, W, FLOOR + 3 - top - 13);   // under the bank's ragged top edge too
      g.fillStyle = rgb('V'); for (let x = 0; x < W; x += 2) g.fillRect(x + (x / 2 % 2), top + 13, 1, 1);
      // reflections of the far trees just under the shore line, and glints
      g.fillStyle = rgb('F'); for (let x = 0; x < W; x += 1) if ((x * 7 + 3) % 11 < 4) g.fillRect(x, top + 1, 1, 1 + ((x * 5) % 3 === 0));
      g.fillStyle = rgb('X'); for (let i = 0; i < 14; i++) { const y = top + 3 + Math.floor(r() * 20), x = Math.floor(r() * W); g.fillRect(x, y, 2 + Math.floor(r() * 4), 1); }
      // lily pads on the open water, some with a flower
      const pads = []; for (let i = 0, n = 3 + Math.floor(r() * 3); i < n; i++) {
        const x = 50 + Math.round(r() * 156), y = top + 7 + Math.round(r() * 16); if (pads.some(p => Math.abs(p[0] - x) < 16 && Math.abs(p[1] - y) < 5)) continue;
        pads.push([x, y]); mirrored(g, T('lily.' + (1 + Math.floor(r() * 3))), x, y, r() < .5); if (r() < .35) mirrored(g, T('lily.f'), x + Math.round(between(r, -3, 3)), y - 2, false);
      }
      rep('ground', FLOOR - 1);
      // stones where the bank meets the water
      for (let i = 0, n = 1 + Math.floor(r() * 2); i < n; i++) mirrored(g, T(r() < .5 ? 'rock.1' : 'rock.2'), 60 + Math.round(r() * 130), FLOOR + 1, r() < .5);
      // reeds and cattails framing both sides, and a small clump somewhere along the shore
      const clump = (cx, spread, n) => { const items = []; for (let i = 0; i < n; i++) items.push([cx + Math.round(between(r, -spread, spread)), FLOOR + 1 + Math.round(r() * 4), r() < .3 ? 'cattail' : r() < .5 ? 'reed.a' : 'reed.b', r() < .5]); items.sort((a, b) => a[1] - b[1]).forEach(([x, y, n, fl]) => mirrored(g, T(n), x, y, fl)); };
      clump(10, 12, 9); clump(W - 10, 12, 9); clump(70 + Math.round(r() * 110), 6, 3 + Math.floor(r() * 2));
      for (const e of extras(k, ['jetty', 'frog'])) {
        if (e === 'jetty') { const left = k.bedX > 128; mirrored(g, T('jetty'), left ? 0 : W, 70, !left); }
        else mirrored(g, T('frogstone'), 60 + Math.round(k.r2() * 136), top + 14 + Math.round(k.r2() * 6), k.r2() < .5);
      }
      for (let x = 2 + Math.floor(r() * 10); x < W; x += 22 + Math.floor(r() * 40)) f.drawImage(T(r() < .4 ? 'tips' : r() < .5 ? 'blades.1' : 'blades.2'), x, 5);
    },
    // a few glints on the water come and go
    glints: Array.from({ length: 8 }, (_, i) => ({ x: 18 + i * 30, y: 62 + (i * 7) % 19, s: i * 1.7 })),
    live(c, t, pal) {
      c.fillStyle = rgb(pal.X);
      for (const p of this.glints) { const v = Math.sin(t * 1.1 + p.s); if (v > .4) c.fillRect(Math.round(p.x + Math.sin(t * .3 + p.s) * 6), p.y, v > .8 ? 3 : 2, 1); }
    },
  },

  meadow: {
    bed: { name: 'bed.meadow', x: 196, y: 98 },
    paint(k) {
      const { g, f, T, r, W, FLOOR, rep, pal } = k;
      rep('sky', 0); k.stars();
      for (let i = 0, n = 1 + Math.floor(r() * 3); i < n; i++) mirrored(g, T(r() < .5 ? 'cloud.1' : 'cloud.2'), 20 + (i + r() * .8) * (216 / n), 8 + Math.round(r() * 16), r() < .5);
      // two rows of soft hills, the far one fading into the sky; the near one runs down to the ground
      ridge(g, r, W, 56, 8, mix(pal.F, pal.D, .65), mix(pal.F, pal.D, .45));
      const near = ridge(g, r, W, 70, 6, pal.N, pal.O);
      g.fillStyle = rgb(pal.N); g.fillRect(0, 70, W, FLOOR + 3 - 70);
      // flowers dotted over the meadow, more and bigger towards you
      const dots = ['Z', 'W', 'Y', 'b', 'W', 'Z'];
      for (let i = 0; i < 260; i++) { const x = Math.floor(r() * W), d = r(), y = Math.round(near[x] + 2 + d * d * (FLOOR - near[x] - 2)); if (y >= FLOOR) continue; const c = dots[Math.floor(r() * dots.length)]; g.fillStyle = rgb(pal[c]); g.fillRect(x, y, 1, 1); if (d > .55) { g.fillRect(x + 1, y, 1, 1); g.fillStyle = rgb(pal.M); g.fillRect(x, y + 1, 1, 1); } }
      rep('ground', FLOOR - 1);
      // tall flowers framing both sides; a small bunch somewhere in between; moonflowers that glow after dark
      const glow = [], kinds = ['daisy', 'bluebell', 'buttercup', 'reed.b'];
      const bunch = (cx, spread, n, tall) => { const items = []; for (let i = 0; i < n; i++) { const nm = tall && r() < .45 ? 'foxglove' : r() < .12 ? 'moonflower' : kinds[Math.floor(r() * kinds.length)]; items.push([cx + Math.round(between(r, -spread, spread)), FLOOR + 1 + Math.round(r() * 4), nm, r() < .5]); } items.sort((a, b) => a[1] - b[1]).forEach(([x, y, nm, fl]) => { mirrored(g, T(nm), x, y, fl); if (nm === 'moonflower') glow.push([x + (fl ? -0 : 0), y - 8]); }); };
      for (const e of extras(k, ['fence', 'hive'])) {
        if (e === 'fence') { const x0 = Math.round(k.r2() * 120); for (let x = x0; x < x0 + 64 + Math.round(k.r2() * 70); x += 32) g.drawImage(T('fence'), x, FLOOR - 13); }
        else mirrored(g, T('beehive'), spot(k, 14), FLOOR + 1, false);
      }
      bunch(12 + Math.round(k.r2() * 14), 13, 11, true); bunch(W - 12 - Math.round(k.r2() * 14), 13, 11, true);
      for (let i = 0, n = 1 + Math.floor(r() * 2); i < n; i++) bunch(60 + Math.round(r() * 120), 7, 3 + Math.floor(r() * 3), false);
      if (glow.length < 2) for (const x of [40 + Math.round(r() * 20), 170 + Math.round(r() * 20)]) { mirrored(g, T('moonflower'), x, FLOOR + 2, false); glow.push([x, FLOOR - 6]); }
      k.spots = glow.map(([x, y], i) => ({ x, y, s: i * 1.9 }));
      for (let x = 2 + Math.floor(r() * 10); x < W; x += 20 + Math.floor(r() * 36)) f.drawImage(T(r() < .3 ? 'buttercup' : r() < .5 ? 'blades.1' : 'blades.2'), x, r() < .3 ? 6 : 5);
    },
    // moonflowers light up at dusk and at night
    live(c, t, pal, spots, time) {
      if (time !== 'dusk' && time !== 'night') return;
      for (const p of spots || []) { const v = .55 + .45 * Math.sin(t * 1.3 + p.s); c.globalAlpha = .25 * v; c.fillStyle = '#fff3b0'; c.fillRect(p.x - 4, p.y - 3, 9, 7); c.fillRect(p.x - 2, p.y - 5, 5, 11); c.globalAlpha = .7 * v; c.fillRect(p.x - 1, p.y - 1, 3, 3); }
      c.globalAlpha = 1;
    },
  },

  ledge: {
    bed: { name: 'bed.ledge', x: 196, y: 98 },
    paint(k) {
      const { g, f, T, tile, r, W, FLOOR, rep, pal, time } = k;
      rep('sky', 0); k.stars();
      // far mountains with a smoking peak, nearer jagged ridges, then the rock you stand on
      const fc = mix(pal.S, pal.D, .45), far = ridge(g, r, W, 52, 12, fc, mix(pal.S, pal.D, .25), true);
      const vx = 50 + Math.round(r() * 156), vy = far[vx];
      // the volcano: a cone with a glowing rim, lit from the left, reaching down behind the nearer ridge so no sky shows under it
      for (let y = 0; vy - 22 + y < 64; y++) { const w = 7 + Math.round(y * 1.6); g.fillStyle = rgb(fc); g.fillRect(vx - w, vy - 22 + y, 2 * w + 1, 1); g.fillStyle = rgb(mix(pal.S, pal.D, .2)); g.fillRect(vx - w, vy - 22 + y, Math.max(1, Math.round(w * .5)), 1); }
      g.fillStyle = rgb(pal.e); g.fillRect(vx - 6, vy - 23, 13, 1); g.fillStyle = rgb(pal.f); g.fillRect(vx - 3, vy - 23, 6, 1);
      for (let i = 0; i < 3; i++) { g.fillStyle = rgb(pal.e); const lx = vx - 3 + i * 3; for (let y = 0; y < 4 + i * 3; y++) g.fillRect(lx + (y % 3 === 2 ? 1 : 0), vy - 22 + y, 1, 1); }
      ridge(g, r, W, 66, 8, mix(pal.R, pal.D, .35), mix(pal.S, pal.D, .3), true);
      ridge(g, r, W, 78, 5, pal.Q, pal.R, true);
      g.fillStyle = rgb(pal.Q); g.fillRect(0, 78, W, FLOOR + 3 - 78);
      const stone = tile('ground', time + 'stone', { ...pal, M: pal.Q, N: pal.R, O: pal.S, P: pal.g, Q: pal.J, R: pal.K, S: pal.L });
      for (let x = 0; x < W; x += stone.width) g.drawImage(stone, x, FLOOR - 1);
      // warm cracks in the ground (they glow, see live) and pebbles
      const cracks = []; for (let i = 0; i < 5; i++) { const x = 30 + Math.round(r() * 196), y = FLOOR + 6 + Math.round(r() * 18); g.fillStyle = rgb(pal.J); g.fillRect(x, y, 4 + Math.floor(r() * 5), 1); cracks.push({ x: x + 1, y, w: 2 + Math.floor(r() * 3), s: i * 1.3 }); }
      for (let i = 0; i < 4; i++) mirrored(g, T('boulder.3'), 50 + Math.round(r() * 150), FLOOR + 4 + Math.round(r() * 14), r() < .5);
      // rock piles and slabs framing both sides, a boulder or two in between, dry tufts
      const pile = (cx, side) => { mirrored(g, T('slab'), cx + side * 2, FLOOR + 3, side < 0); mirrored(g, T('boulder.1'), cx - side * 10, FLOOR + 4, r() < .5); mirrored(g, T('boulder.2'), cx + side * 14, FLOOR + 5, r() < .5); mirrored(g, T('tuft'), cx - side * 18, FLOOR + 3, r() < .5); };
      pile(10 + Math.round(k.r2() * 12), -1); pile(W - 10 - Math.round(k.r2() * 12), 1);
      for (const e of extras(k, ['crystals', 'pillar'])) mirrored(g, T(e), e === 'pillar' ? (k.bedX > 128 ? 34 + Math.round(k.r2() * 30) : W - 34 - Math.round(k.r2() * 30)) : spot(k, 14), FLOOR + 1, k.r2() < .5);
      for (let i = 0, n = 1 + Math.floor(r() * 2); i < n; i++) mirrored(g, T(r() < .5 ? 'boulder.2' : 'boulder.1'), 70 + Math.round(r() * 110), FLOOR + 2, r() < .5);
      for (let i = 0; i < 3; i++) mirrored(g, T('tuft'), 40 + Math.round(r() * 170), FLOOR + 2 + Math.round(r() * 3), r() < .5);
      k.spots = { cracks, smoke: [vx, vy - 24] };
      for (let x = 6 + Math.floor(r() * 10); x < W; x += 30 + Math.floor(r() * 40)) f.drawImage(T(r() < .5 ? 'tuft' : 'boulder.3'), x, 7);
    },
    // smoke drifting up from the far peak; embers glowing in the cracks
    live(c, t, pal, spots) {
      if (!spots) return;
      const [sx, sy] = spots.smoke;
      for (let i = 0; i < 7; i++) { const u = (t * .08 + i / 7) % 1; c.globalAlpha = .55 * (1 - u); c.fillStyle = rgb(mix(pal.S, pal.D, .3)); const x = Math.round(sx + Math.sin(u * 4 + i) * 3 + u * 18), y = Math.round(sy - u * 34), s = 3 + Math.round(u * 7); c.fillRect(x - (s >> 1), y - (s >> 1), s, s); c.fillRect(x - (s >> 1) - 1, y - (s >> 1) + 1, s + 2, s - 2); }
      for (const p of spots.cracks) { const v = .5 + .5 * Math.sin(t * 2.1 + p.s); c.globalAlpha = .5 + .5 * v; c.fillStyle = rgb(v > .6 ? pal.f : pal.e); c.fillRect(p.x, p.y, p.w, 1); }
      c.globalAlpha = 1;
    },
  },

  // The snowy hill (Snowpup, Yetling): snowy peaks far off, a white hill with small pines, big pines framing the
  // sides, drifts and frosted rocks, a frozen pond. Snow keeps falling; after dark an aurora moves over the peaks.
  snow: {
    bed: { name: 'bed.snow', x: 196, y: 98 },
    paint(k) {
      const { g, f, r, W, FLOOR, rep, pal, tile, time } = k;
      const white = [255, 255, 255], SN = { W: mix(pal.W, white, .55), X: mix(pal.W, pal.A, .3), g: mix(pal.W, pal.A, .55), b: mix(mix(pal.X, pal.A, .45), pal.b, .3), V: mix(pal.X, white, .5), R: pal.K };
      const S = n => tile(n, time + 'snow', { ...pal, ...SN });
      const far = n => tile(n, time + 'snowfar', { ...pal, ...SN, G: mix(pal.F, pal.D, .3), H: mix(pal.F, pal.D, .45), M: mix(pal.F, pal.D, .35), R: mix(pal.F, pal.D, .3) });
      rep('sky', 0); k.stars();
      // far peaks, snow-capped: a jagged ridge in the haze, with a lighter rim
      ridge(g, r, W, 54, 11, mix(mix(SN.g, pal.A, .25), pal.D, .3), mix(SN.W, pal.D, .25), true);
      // the hill: one soft white ridge running down to the ground, little far pines along its top
      const near = ridge(g, r, W, 72, 5, SN.W, SN.X);
      g.fillStyle = rgb(SN.W); g.fillRect(0, 72, W, FLOOR + 3 - 72);
      for (let x = 6 + Math.floor(r() * 14); x < W; x += 14 + Math.floor(r() * 30)) mirrored(g, far('pine.small'), x, near[Math.min(W - 1, x)] + 3 + Math.floor(r() * 4), r() < .5);
      // shade on the snow: soft blue streaks, more towards you
      g.fillStyle = rgb(SN.X); for (let i = 0; i < 90; i++) { const x = Math.floor(r() * W), d = r(), y = Math.round(near[x] + 3 + d * (FLOOR - near[x] - 3)); g.fillRect(x, y, 2 + Math.floor(r() * 5), 1); }
      const ex = extras(k, ['pond', 'arch', 'pines']);
      // the frozen pond, somewhere in the middle distance
      if (ex.includes('pond')) mirrored(g, S('ice.pond'), 70 + Math.round(k.r2() * 110), 78 + Math.round(k.r2() * 2), k.r2() < .5);
      // the ground: the grass tile, snowed over
      const ground = tile('ground', time + 'snowground', { ...pal, M: SN.g, N: SN.X, O: SN.W, P: white });
      for (let x = 0; x < W; x += ground.width) g.drawImage(ground, x, FLOOR - 1);
      // drifts and frosted rocks on the hill, then big pines framing both sides
      for (let i = 0, n = 2 + Math.floor(r() * 3); i < n; i++) mirrored(g, S(r() < .5 ? 'drift.1' : 'drift.2'), 30 + Math.round(r() * 196), FLOOR + 1 - Math.round(r() * 6), r() < .5);
      const rocks = [[34 + Math.round(r() * 30), r() < .5], [196 + Math.round(r() * 30), r() < .5]];
      for (const [x, fl] of rocks) mirrored(g, S(r() < .4 ? 'frock.tall' : 'frock'), x, FLOOR + 1, fl);
      const side = (x0, dir) => { const n = 1 + Math.floor(r() * 2); for (let i = 0; i < n; i++) mirrored(g, S(i ? 'pine.small' : 'pine.big'), x0 + dir * (i * 16 + Math.round(r() * 6)), FLOOR + 2 + i, r() < .5); };
      if (ex.includes('arch')) mirrored(g, S('icearch'), spot(k, 30), FLOOR + 1, false);
      if (ex.includes('pines')) { const cx = spot(k, 30); for (const [dx, dy] of [[-9, 0], [8, 1], [0, 3]]) mirrored(g, S('pine.small'), cx + dx, FLOOR + 1 + dy, k.r2() < .5); }
      side(8 + Math.round(r() * 6) + Math.round(k.r2() * 10), 1); side(W - 8 - Math.round(r() * 6) - Math.round(k.r2() * 10), -1);
      // snow on the front band
      for (let x = 2 + Math.floor(r() * 10); x < W; x += 24 + Math.floor(r() * 30)) f.drawImage(S('drift.2'), x, 10);
      // where the flakes fall from: a fixed scatter, so every creature's snow falls its own way
      k.spots = Array.from({ length: 46 }, () => ({ x: r() * W, y: r() * 120, v: 4 + r() * 6, s: r() * 6, big: r() < .3 }));
    },
    // falling snow, and an aurora at night
    live(c, t, pal, spots, time) {
      if (time === 'night') {
        for (let band = 0; band < 3; band++) {
          c.fillStyle = ['#5fe0a8', '#7fd0e8', '#b58ce8'][band];
          for (let x = 0; x < 256; x += 2) { const y = 10 + band * 5 + Math.round(Math.sin(x * .035 + t * .4 + band * 1.7) * 5 + Math.sin(x * .011 - t * .25) * 4); c.globalAlpha = .1 + .08 * Math.sin(x * .05 + t * .7 + band); c.fillRect(x, y, 2, 7 + Math.round(3 * Math.sin(x * .02 + band))); }
        }
        c.globalAlpha = 1;
      }
      c.fillStyle = time === 'night' ? '#c9d4f0' : '#ffffff';
      for (const p of spots || []) { const y = (p.y + t * p.v) % 118, x = (p.x + Math.sin(t * .8 + p.s) * 3 + 256) % 256; c.fillRect(Math.round(x), Math.round(y), p.big ? 2 : 1, p.big ? 2 : 1); }
    },
  },
};
