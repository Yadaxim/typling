// Pixel grid loader and compositor.
// Every sprite is a hand-placed grid of characters in web/art/*.txt. One character = one pixel.
// This file never draws shapes; it only stacks grids and looks colours up in a palette.

export const W = 112, H = 88;            // composition buffer, in art pixels
export const GROUND = 80, MID = 56;      // where the feet stand

// file format:
//   @name ox,oy key=x,y key=x,y      ox,oy = the pixel of this grid that lands on its parent's anchor
//   rows...                          "." or space = transparent
//   @name = other                   the same grid as another one
//   @name mirror ...                 only the left half is drawn; the right half is its reflection
export function parseArt(text) {
  const out = {};
  let cur = null;
  for (const raw of text.split('\n')) {
    const line = raw.replace(/\s+$/, '');
    if (line.startsWith('//')) continue;
    if (line.startsWith('@')) {
      const [name, ...rest] = line.slice(1).split(/\s+/);
      cur = { name, rows: [], ox: 0, oy: 0, a: {}, mirror: false };
      if (rest[0] === '=') { cur.alias = rest[1]; out[name] = cur; cur = null; continue; }
      for (const t of rest) {
        if (t === 'mirror') cur.mirror = true;
        else if (t.includes('=')) {
          const [k, v] = t.split('=');
          cur.a[k] = v.split(';').map(p => p.split(',').map(Number));
        } else if (t.includes(',')) [cur.ox, cur.oy] = t.split(',').map(Number);
      }
      out[name] = cur;
    } else if (cur && line.length) cur.rows.push(line);
  }
  for (const g of Object.values(out)) {
    if (g.alias) continue;
    if (g.mirror) g.rows = g.rows.map(r => r + [...r].reverse().join(''));
    g.w = Math.max(0, ...g.rows.map(r => r.length));
    g.h = g.rows.length;
    g.rows = g.rows.map(r => r.padEnd(g.w, '.'));
  }
  return out;
}

export class Buffer {
  constructor(w = W, h = H) { this.w = w; this.h = h; this.px = new Array(w * h).fill('.'); }
  // place grid g so its origin lands on x,y. opt: flip (horizontal), map (char -> char), only (only on these chars),
  // slant (rows above the origin, 0 or less -> pixels to move that row sideways)
  put(g, x, y, opt = {}) {
    if (!g) return;
    const { flip, map, only, slant } = opt;
    for (let r = 0; r < g.h; r++) {
      const row = g.rows[r], sx = slant ? slant(r - g.oy) : 0;
      for (let c = 0; c < g.w; c++) {
        let ch = row[c];
        if (ch === '.' || ch === ' ') continue;
        const px = (flip ? x + g.ox - c : x - g.ox + c) + sx;
        const py = y - g.oy + r;
        if (px < 0 || py < 0 || px >= this.w || py >= this.h) continue;
        const i = py * this.w + px;
        if (only && !only.includes(this.px[i])) continue;
        if (map) ch = typeof map === 'function' ? map(ch, this.px[i]) : (map[ch] || ch);
        if (ch) this.px[i] = ch;
      }
    }
  }
  toCanvas(pal) {
    const cv = document.createElement('canvas');
    cv.width = this.w; cv.height = this.h;
    const ctx = cv.getContext('2d');
    const im = ctx.createImageData(this.w, this.h);
    for (let i = 0; i < this.px.length; i++) {
      const c = pal[this.px[i]];
      if (!c) continue;
      im.data[i * 4] = c[0]; im.data[i * 4 + 1] = c[1]; im.data[i * 4 + 2] = c[2]; im.data[i * 4 + 3] = c[3] ?? 255;
    }
    ctx.putImageData(im, 0, 0);
    return cv;
  }
}

export const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
