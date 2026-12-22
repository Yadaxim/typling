// Each species has its own home (2026-12-22): the critter's forest clearing, the axolotl's pond. The moth's meadow
// and the dragon's rocky ledge are still to come; until then they live in the forest.
// A home is painted from hand-drawn pieces (world.txt, pond.txt); where the pieces go, how many, and small
// variations come from the creature's own seed, so every creature's home is a little different but always its own.
// Painters get a kit: g (backdrop context), f (front band context), T(name) (a piece in this time of day's colours),
// pal (the time of day's palette), r() (seeded random 0..1), and the room's size.

export const HOME_OF = { critter: 'forest', axolotl: 'pond', moth: 'forest', dragon: 'forest' };

// a small seeded random number generator (mulberry32), from any string
export function seeded(text) {
  let h = 1779033703 ^ text.length;
  for (let i = 0; i < text.length; i++) { h = Math.imul(h ^ text.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
  let a = h >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const between = (r, a, b) => a + r() * (b - a);
const mirrored = (g, img, x, y, flip) => { if (!flip) return g.drawImage(img, x - img.ox, y - img.oy); g.save(); g.translate(x, y); g.scale(-1, 1); g.drawImage(img, -img.ox, -img.oy); g.restore(); };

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
      for (const x of [14 + Math.round(between(r, -3, 2)), 238 + Math.round(between(r, -2, 3))]) { for (let y = 0; y < FLOOR - 7; y += 24) { const h = Math.min(24, FLOOR - 7 - y); g.drawImage(T('trunk'), 0, 0, 22, h, x - 11, y, 22, h); } g.drawImage(T('roots'), x - 19, FLOOR - 7); }
      const c0 = Math.floor(r() * 4); for (let i = 0; i < 4; i++) g.drawImage(T('canopy'), i * 64, [0, -3, -4, 0, -2][(i + c0) % 5]);
      g.drawImage(T('fern'), 30 + Math.round(r() * 10), FLOOR - 11); g.drawImage(T('fern'), 190 + Math.round(r() * 12) - (r() < .5 ? 60 : 0), FLOOR - 12);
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
      for (let x = 2 + Math.floor(r() * 10); x < W; x += 22 + Math.floor(r() * 40)) f.drawImage(T(r() < .4 ? 'tips' : r() < .5 ? 'blades.1' : 'blades.2'), x, 5);
    },
    // a few glints on the water come and go
    glints: Array.from({ length: 8 }, (_, i) => ({ x: 18 + i * 30, y: 62 + (i * 7) % 19, s: i * 1.7 })),
    live(c, t, pal) {
      c.fillStyle = `rgb(${pal.X.join(',')})`;
      for (const p of this.glints) { const v = Math.sin(t * 1.1 + p.s); if (v > .4) c.fillRect(Math.round(p.x + Math.sin(t * .3 + p.s) * 6), p.y, v > .8 ? 3 : 2, 1); }
    },
  },
};
