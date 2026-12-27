import { parseArt, Buffer, hex, W, H, GROUND, MID } from './sprite.js';

export const STAGES = ['egg', 'hatchling', 'cub', 'youngster', 'teen', 'adult'];
const SIZE = { 1: 'T', 2: 'S', 3: 'M', 4: 'M', 5: 'L' };          // which set of ears and tails
const MSIZE = { 1: 'S', 2: 'S', 3: 'M', 4: 'M', 5: 'L' }, BSIZE = { 1: 'M', 2: 'M', 3: 'M', 4: 'L', 5: 'L' };

// Colour ramps shift hue as they darken, so shadows look coloured and not grey.
// fur: outline, soft outline, shade, base, light, highlight | cream: shade, base, light | ear/nose | iris | marking: shade, base, light
export const PALETTES = {
  ember:   { name: 'Ember',    c: '#3b1726 #7a2f2b #b4472f #e0703a #f59a55 #ffc681', cr: '#d9a88a #f5dcc0 #fff4e2', pk: '#f08a86 #a83a4e', ir: '#ffb347 #a5541f', mk: '#5a2330 #7d3436 #a04d44' },
  moss:    { name: 'Moss',     c: '#1c2b2a #33503a #4d7a43 #79a551 #a9c96a #dbe89a', cr: '#c3c08e #ebe6bd #fbf8e0', pk: '#e79a8c #8c3d4a', ir: '#ffd75e #9a6a1f', mk: '#2c4a3c #3f6647 #5b8552' },
  dusk:    { name: 'Dusk',     c: '#1f1a3a #3d3468 #5a4f95 #8074c2 #a79ee0 #d3cdf7', cr: '#b9a9cf #e3d8ee #f8f3fc', pk: '#f29ab8 #a33f72', ir: '#7fe3e0 #2c7f95', mk: '#33285c #493b7c #66559d' },
  snow:    { name: 'Snow',     c: '#34374f #6f7794 #a3adc4 #d3dbe8 #ecf1f7 #ffffff', cr: '#c9cbd9 #f1f2f7 #ffffff', pk: '#f5aab0 #b0506b', ir: '#79c3f2 #2f67a8', mk: '#5d6784 #7d89a6 #9ba7c1' },
  soot:    { name: 'Soot',     c: '#12121e #24273a #34394f #4c536c #6b748f #97a1b8', cr: '#a59a98 #d8cdc4 #f2ebe2', pk: '#d98797 #8a3350', ir: '#ffc94d #b0661a', mk: '#c9793a #e79b4c #f7bd70' },
  honey:   { name: 'Honey',    c: '#46260f #8a5216 #c98423 #efb13c #fbd065 #ffeaa0', cr: '#dfc294 #f9eccb #fffbec', pk: '#f09a7c #a8433f', ir: '#7cc96b #2f6f43', mk: '#84481c #a8622a #c98040' },
  rose:    { name: 'Rose',     c: '#4a1838 #8d3560 #c65b86 #ec8fae #f9b7c9 #ffdfe6', cr: '#e3b3b5 #fbe3de #fff8f3', pk: '#ff8ea3 #b23260', ir: '#b78bf2 #5f3da3', mk: '#93305f #b54a78 #d46f95' },
  lagoon:  { name: 'Lagoon',   c: '#0f2b3d #1c5466 #2c8290 #4fb3b3 #85d5c8 #c3f0df', cr: '#b4cdb9 #e2f0da #f9fdf0', pk: '#f59c94 #a5405a', ir: '#ffd166 #a5661f', mk: '#194a66 #256585 #3c84a3' },
  walnut:  { name: 'Walnut',   c: '#2a1a1c #523530 #7a5140 #a57755 #c89c74 #e8c9a0', cr: '#cdb091 #efdfc6 #fdf7ea', pk: '#e0938a #8f3d47', ir: '#8fd0a4 #35705c', mk: '#46302e #5f4239 #7d5a4a' },
  berry:   { name: 'Berry',    c: '#250f33 #512058 #7d3179 #ab4d98 #d07ab6 #f0b3d8', cr: '#d2a6bd #f2d9e1 #fdf5f6', pk: '#ff9ca8 #a82f5c', ir: '#9be36b #3c7f38', mk: '#3f1a52 #582a6d #75408a' },
};

// the swappable parts of each species
export const SPECIES = {
  critter: { name: 'Bramblet', food: { name: 'berry', big: 'berry', small: 'berry.s' }, parts: { ear: ['fox', 'round', 'hare', 'tuft', 'flop'], tail: ['fox', 'dormouse', 'puff', 'curl', 'leaf'], mark: ['none', 'mask', 'blaze', 'spots', 'stripes', 'socks'], crest: ['sprout', 'antler', 'shroom', 'leaf'], eye: ['round', 'almond', 'sleepy', 'button'], palette: Object.keys(PALETTES) } },
  axolotl: { name: 'Gillow', grow: { ear: { 3: 'S', 4: 'GM', 5: 'GL' }, ear2: { 4: 'T', 5: 'S' }, tail: { 4: 'GM' } }, food: { name: 'shrimp', big: 'shrimp', small: 'shrimp.s' }, parts: { ear: ['feather', 'coral', 'frond', 'bud'], tail: ['fin', 'ribbon', 'paddle'], mark: ['none', 'spots', 'stripes', 'socks', 'blaze'], crest: ['none', 'sprout', 'leaf', 'shroom'], eye: ['round', 'button', 'almond', 'sleepy'], palette: ['rose', 'snow', 'honey', 'lagoon', 'dusk', 'moss', 'soot', 'berry', 'ember', 'walnut'] } },
  moth: { name: 'Duskwing', food: { name: 'blossom', big: 'blossom', small: 'blossom.s' }, parts: { ear: ['feather', 'club', 'curl', 'twig'], tail: ['tuft'], wing: ['owl', 'luna', 'leaf', 'round'], mark: ['none', 'spots', 'stripes', 'socks', 'blaze', 'mask'], crest: ['none', 'none', 'sprout', 'leaf', 'shroom'], eye: ['round', 'button', 'almond', 'sleepy'], palette: Object.keys(PALETTES) } },
  bloomlet: { name: 'Bloomlet', grow: { ear: { 3: 'S' }, ear2: { 5: 'R' } }, biped: true, avoid: { daisy: ['snow'], tulip: ['honey', 'rose', 'snow'], sunny: ['snow', 'honey', 'rose'], leafy: ['moss', 'honey'] }, food: { name: 'dewdrop', big: 'dewdrop', small: 'dewdrop.s' }, parts: { ear: ['daisy', 'tulip', 'sunny', 'leafy'], tail: ['stem', 'puff', 'leaf'], mark: ['none', 'spots', 'mask', 'blaze'], crest: ['bud', 'bud', 'sprout', 'none'], eye: ['round', 'button', 'almond', 'sleepy'], palette: ['honey', 'rose', 'moss', 'berry', 'snow', 'lagoon', 'dusk'] } },
  shellby: { name: 'Shellby', grow: { tail: { 3: 'B', 4: 'K' } }, legless: true, shell: true, food: { name: 'lettuce leaf', big: 'lettuce', small: 'lettuce.s' }, parts: { ear: ['stalk', 'curl'], tail: ['cream', 'marked', 'amber'], mark: ['none', 'spots', 'blaze'], crest: ['none', 'none', 'sprout', 'leaf'], eye: ['round', 'button', 'sleepy', 'almond'], palette: ['lagoon', 'moss', 'snow', 'rose', 'honey', 'walnut', 'dusk'] } },
  puffkin: { name: 'Wisplet', grow: { ear: { 3: 'S' }, tail: { 3: 'S' } }, food: { name: 'clover', big: 'clover', small: 'clover.s' }, parts: { ear: ['lop', 'lop', 'hare', 'round'], tail: ['puff', 'puff', 'dormouse'], mark: ['none', 'spots', 'socks', 'blaze', 'mask'], crest: ['dandelion', 'none', 'sprout', 'dandelion'], eye: ['round', 'button', 'almond', 'sleepy'], palette: ['snow', 'honey', 'rose', 'dusk', 'walnut', 'berry', 'lagoon'] } },
  pebblin: { name: 'Pebblin', grow: { ear: { 3: 'S' }, tail: { 3: 'S' } }, avoid: { mint: ['moss', 'walnut'], amber: ['honey'], rose: ['soot'] }, food: { name: 'gem candy', big: 'gemcandy', small: 'gemcandy.s' }, parts: { ear: ['rose', 'mint', 'amber'], tail: ['pebbles', 'pebbles', 'puff'], mark: ['none', 'spots', 'spots', 'mask', 'blaze'], crest: ['geode', 'none', 'geode', 'sprout'], eye: ['round', 'button', 'almond', 'sleepy'], palette: ['soot', 'walnut', 'snow', 'dusk', 'lagoon', 'moss', 'honey'] } },
  snowpup: { name: 'Snowpup', grow: { ear: { 3: 'IS', 4: 'IM', 5: 'IL' }, tail: { 3: 'S', 4: 'IM', 5: 'AL' } }, food: { name: 'snowberry', big: 'snowberry', small: 'snowberry.s' }, parts: { ear: ['peak', 'peak', 'muff'], tail: ['fox', 'puff', 'curl'], mark: ['none', 'mask', 'blaze', 'socks', 'spots'], crest: ['none', 'frost', 'frost', 'sprout'], eye: ['round', 'almond', 'button', 'sleepy'], palette: ['snow', 'snow', 'soot', 'dusk', 'lagoon'] } },     // winter coats only: in warm colours it was Bramblet
  yetling: { name: 'Yetling', grow: { ear: { 3: 'S', 4: 'IM', 5: 'IL' } }, food: { name: 'pinecone', big: 'pinecone', small: 'pinecone.s' }, parts: { ear: ['horn', 'nub'], tail: ['puff', 'puff', 'dormouse'], mark: ['none', 'socks', 'blaze', 'spots'], crest: ['none', 'pine', 'pine', 'none'], eye: ['round', 'button', 'almond', 'sleepy'], palette: ['snow', 'walnut', 'dusk', 'lagoon', 'soot', 'honey', 'berry'] } },
  dragon: { name: 'Cindling', food: { name: 'chili', big: 'chili', small: 'chili.s' }, parts: { ear: ['ram', 'spike', 'prong', 'fin'], tail: ['spade', 'flame', 'club'], wing: ['bat', 'feather', 'leaf'], mark: ['none', 'spots', 'stripes', 'socks', 'mask', 'blaze'], crest: ['ridge', 'none', 'sprout', 'leaf'], eye: ['round', 'almond', 'sleepy', 'button'], palette: Object.keys(PALETTES) } },
};

const ramp = p => {
  const [o, u, s, b, l, h] = p.c.split(' '), [d, c, w] = p.cr.split(' '), [pp, q] = p.pk.split(' '), [i, j] = p.ir.split(' '), [n, m, M] = p.mk.split(' ');
  const t = { o, u, s, b, l, h, d, c, w, p: pp, q, i, j, n, m, M, k: '#1d1524', W: '#ffffff',
    g: '#5f9a3c', G: '#a3cf5a', f: '#376b3a', t: '#7a5236', T: '#b98a5a', y: '#e0566b', Y: '#ff9a94', z: '#a53358', x: '#f2b63c', X: '#ffe38a',
    I: '#dff4ff', J: '#9fd3f2', K: '#5b9fd0' };          // ice: frost and icicles on the snow kinds
  const out = {}; for (const k in t) out[k] = hex(t[k]);
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  out.r = mix(hex(pp), hex(b), .25); out.R = mix(hex(pp), hex(c), .3);
  return out;
};
export const palette = id => ramp(PALETTES[id]);

const MARK = { s: 'n', b: 'm', l: 'M', h: 'M' };            // a marking keeps the fur's own light and shade
const CREAM = { s: 'd', b: 'c', l: 'w', h: 'w' };
const markMap = (ch, under) => (ch === '+' ? CREAM : MARK)[under];
const FUR = 'sblh';
const FAR = { b: 's', l: 'b', h: 'l', s: 'u', c: 'd', w: 'c' };

const art = {};
export async function loadArt(species, base = 'art/') {
  if (species !== 'critter' && !art.critter) await loadArt('critter', base);
  const own = parseArt(await (await fetch(`${base}${species}.txt`)).text()), all = { ...art.critter, ...own };
  // aliases point at the base set, so a species can borrow a smaller pair of legs
  for (const k in own) if (own[k].alias) all[k] = (art.critter || own)[own[k].alias] || own[own[k].alias];
  // a collar (a ruff, a mane) belongs to the kind that draws one, and is never borrowed from the critter
  if (species !== 'critter') for (const k in all) if (k.startsWith('collar.') && !own[k]) delete all[k];
  return (art[species] = all);
}

const BL = (ch, under) => 'cdw'.includes(under) ? 'R' : 'r';
const eyeCache = new Map();
function mirrorEye(e) {
  if (!eyeCache.has(e)) {
    const rows = e.rows.map(r => {
      if (!r.includes('W')) return r;
      const m = r.length - 1, a = [...r].map(c => c === 'W' ? 'k' : c);
      [...r].forEach((c, i) => { if (c === 'W' && a[m - i] !== '.') a[m - i] = 'W'; });
      return a.join('');
    });
    eyeCache.set(e, { ...e, rows });
  }
  return eyeCache.get(e);
}

// how tall the creature sits, and how far a standing head must drop to reach a bowl
export function measure(species, stage) {
  if (!stage) return { top: 26, reach: 0 };
  const A = art[species], sit = A[`sit.${stage}`], st = A[`stand.${stage}`], hd = A[`head.${stage}`], leg = A[`leg.${stage}.0`];
  const chin = (leg.h - 1 - leg.oy) + (st.oy - st.a.near[0][1]) + st.oy - st.a.head[0][1] - (hd.h - 1 - hd.oy);
  // neck: how far in front of the body's middle the head sits when standing (a snail's is far forward, a flower's on top)
  return { top: sit.oy - sit.a.head[0][1] + hd.oy, reach: Math.max(1, chin - (stage < 3 ? 6 : 8)), neck: st.a.head[0][0] - st.ox };
}

// pose: { body, dx, dy, headDx, headDy, face, eye, mouth, blush, tail, tailDy, ear, earDy, legs:[n,n,f,f] }
export function draw(dna, stage, pose, buf = new Buffer()) {
  // a kind can hold back its ears or tail a stage (gills, petals, a shell still growing): grow: { ear: { 3: 'S' } }
  const A = art[dna.species], G = SPECIES[dna.species]?.grow || {}, S = G.ear?.[stage] || SIZE[stage], TS = G.tail?.[stage] || SIZE[stage];
  const P = { body: 'stand', dx: 0, dy: 0, headDx: 0, headDy: 0, face: 0, faceDy: 0, eye: 'open', mouth: 'calm', tail: 0, tailDy: 0, legs: [0, 0, 0, 0], legDy: [0, 0, 0, 0], ...pose };
  const at = (g, k, x, y, n = 0) => { const p = g.a[k]?.[n]; return p ? [x - g.ox + p[0], y - g.oy + p[1]] : [x, y]; };
  if (stage === 0) return drawEgg(A, dna, P, buf);
  const body = A[`${P.body}.${stage}`], leg = A[`leg.${stage}.0`];
  const gx = MID + P.dx;
  let gy = GROUND + P.dy;
  if (P.body === 'stand') gy -= (leg.h - 1 - leg.oy) - (body.oy - body.a.near[0][1]);
  const ly = gy; gy += P.crouch || 0;
  const tail = A[`tail.${dna.tail}.${TS}.${P.tail}`] || A[`tail.${dna.tail}.${TS}.0`];
  const back = P.body === 'back';
  const putTail = () => { const [x, y] = at(body, 'tail', gx, gy); buf.put(tail, x, y + P.tailDy); };
  // wings: one behind and one in front when seen from the side, a pair when seen from the front or back
  const W = { 2: 'X', 3: 'S', 4: 'M', 5: 'L' }[stage], up = P.wing ?? (P.lift ? P.tail : P.body === 'loaf' ? 1 : P.tail);
  const wing = dna.wing && (A[`wing.${dna.wing}.${W}.${up}`]), WA = { loaf: [-2, -9], back: [-8, -15] };
  const wingAt = side => { if (body.a.wing) { const [x, y] = at(body, 'wing', gx, gy); return side ? [2 * gx - 1 - x, y] : [x, y]; } const o = WA[P.body] || [0, 0], k = [0, .3, .45, .65, .85, 1][stage]; return [gx + (side ? -1 : 1) * Math.round(o[0] * k) - (side ? 1 : 0), gy + Math.round(o[1] * k)]; };
  const putWing = (side, opt) => { const [x, y] = wingAt(side); buf.put(wing, x, y, { flip: !!side, ...opt }); };
  if (wing && P.body === 'stand') { const [x, y] = wingAt(0); buf.put(wing, x + 5, y - 1, { map: FAR }); }
  if (wing && P.body === 'sit') { putWing(0); putWing(1); }
  const shellOnTop = back && SPECIES[dna.species]?.shell;          // a snail's shell is nearer than its head, seen from behind
  if (!back) putTail();
  const legsN = SPECIES[dna.species]?.biped ? 1 : 2;                // a two-legged walker draws one near leg and one far leg
  if (P.body === 'stand') for (let n = 0; n < legsN; n++) { const [x, y] = at(body, 'far', gx, ly, n); buf.put(A[`leg.${stage}.${P.legs[n + 2]}`], x, y + P.legDy[n + 2], { map: FAR }); }
  const mark = (key, x, y, opt = {}) => buf.put(A[`mark.${dna.mark}.${key}`], x, y, { map: markMap, only: FUR, ...opt });
  buf.put(body, gx, gy);
  mark(`${back ? 'sit' : P.body}.${BSIZE[stage]}`, gx, P.body === 'stand' ? gy + (body.h - 1 - body.oy) : gy);
  if (P.body !== 'stand') mark('paws', gx, gy);
  if (P.body === 'stand') for (let n = 0; n < legsN; n++) { const [x, y] = at(body, 'near', gx, ly, n); buf.put(A[`leg.${stage}.${P.legs[n]}`], x, y + P.legDy[n]); if (dna.mark === 'socks') mark('leg', x, GROUND + P.dy); }
  if (wing && (P.body === 'stand' || P.body === 'loaf')) putWing(0);
  if (wing && back) { putWing(0); putWing(1); }
  if (back && !shellOnTop) putTail();
  // a collar some species wear under the chin (ruff, leaves, fluff), at the neck: front view when sitting, side view
  // standing or lying; none from behind
  const collar = !back && A[`collar.${P.body === 'sit' ? 'front' : 'side'}.${stage}`];
  if (collar) { const [cx, cy] = at(body, 'head', gx, gy); buf.put(collar, cx + Math.round(P.headDx / 2), cy + Math.max(0, P.headDy)); }
  // head
  const head = A[`head.${stage}`];
  let [hx, hy] = at(body, 'head', gx, gy); hx += P.headDx; hy += P.headDy;
  const ear = A[`ear.${dna.ear}.${S}${P.ear ? '.' + P.ear : ''}`] || A[`ear.${dna.ear}.${S}`];
  const [ex, ey] = at(head, 'ear', hx, hy);
  const ex2 = 2 * hx - 1 - ex;
  const em = back ? { p: 'b', q: 's' } : undefined;
  if (P.ear && !A[`ear.${dna.ear}.${S}.${P.ear}`]) P.earDy = (P.earDy || 0) + (stage > 2 ? 2 : 1);      // no drawing for "pinned back": let them hang lower
  // a second, smaller pair a kind grows in later (Gillow's extra gills): grow: { ear2: { 5: 'S' } }, drawn behind, at the head's ear2 anchor
  const E2 = G.ear2?.[stage], ear2 = E2 && head.a.ear2 && A[`ear.${dna.ear}.${E2}`];
  if (ear2) { const [x2, y2] = at(head, 'ear2', hx, hy); buf.put(ear2, x2, y2 + (P.earDy || 0), { map: em }); buf.put(ear2, 2 * hx - 1 - x2, y2 + (P.earDy || 0), { flip: true, map: em }); }
  buf.put(ear, ex, ey + (P.earDy || 0), { map: em }); buf.put(ear, ex2, ey + (P.earDy || 0), { flip: true, map: em });
  buf.put(head, hx, hy);
  if (shellOnTop) putTail();
  { const [mx, my] = at(head, 'face', hx, hy), turn = dna.mark === 'mask' || dna.mark === 'blaze'; if (!back || !turn) mark(`head.${MSIZE[stage]}`, mx + (turn ? P.face : 0), my + (turn ? P.faceDy : 0)); }
  const crest = A[`crest.${dna.crest}.${stage}`];
  if (crest) { const [cx, cy] = at(head, 'crest', hx, hy); buf.put(crest, cx, cy); }
  if (!back) {
    const [fx0, fy0] = at(head, 'face', hx, hy), f = P.face, fx = fx0 + f, fy = fy0 + P.faceDy;
    const big = stage >= 3 ? 'L' : 'S', FACE = 'sblhcdwpqnmMkijWr';
    const gap = head.a.eyes ? head.a.eyes[0][0] : 7;
    buf.put(A[`muzzle.${big}`], fx, fy + 3);
    buf.put(A[`nose.${big}`], fx, fy + (big === 'L' ? 2 : 1));
    buf.put(A[`mouth.${P.mouth}.${big}`] || A[`mouth.${P.mouth}`], fx, fy + (big === 'L' ? 3 : 2));
    const e = A[`eye.${P.eye === 'open' ? dna.eye : P.eye}.${big}`];
    if (P.blush) { const b = A[`blush.${big}`]; buf.put(b, fx - gap - 2, fy + 4, { only: FUR + 'cdwnmM', map: BL }); buf.put(b, fx + gap + 1, fy + 4, { only: FUR + 'cdwnmM', map: BL }); }
    buf.put(e, fx - gap, fy, { only: FACE });
    // the right eye mirrors the left, but the glint stays on the same side: both eyes see the same lamp
    buf.put(mirrorEye(e), fx + gap - 1, fy, { flip: true, only: FACE });
  }
  return buf;
}

// pose for the egg: { dx, dy, lean: -1|0|1, crack: 0..3 }
// how far each row of the leaning egg sits from the same row of the upright one: the top tips over, the bottom rocks
// back. The pattern and the cracks move with it, row by row.
const middle = (g, r) => { const s = g.rows[r + g.oy]; return s ? (s.search(/[^.]/) + s.trimEnd().replace(/\.+$/, '').length - 1) / 2 - g.ox : 0; };
export const eggSlant = (A, lean) => lean ? r => lean * Math.floor(middle(A['egg.1'], r) - middle(A['egg.0'], r)) : null;
function drawEgg(A, dna, P, buf) {
  const x = MID + P.dx, y = GROUND + P.dy, g = P.lean ? A['egg.1'] : A['egg.0'], flip = P.lean < 0, slant = eggSlant(A, P.lean);
  buf.put(g, x, y, { flip });
  const shell = (ch, u) => ({ w: 'b', c: 's', d: 's' })[u];
  buf.put(A[`shell.${dna.mark}`], x, y, { only: 'wcd', map: shell, slant });
  if (P.crack) buf.put(A[`crack.${P.crack}`], x, y, { only: 'wcdmMn', slant });
  return buf;
}

// the two halves of a broken shell, with the egg's own pattern. part: 'top' | 'bottom'
export function drawShell(dna, part) {
  const A = art[dna.species], buf = new Buffer(), y = GROUND;
  buf.put(A['shell' + part], MID, part === 'top' ? y - 13 : y);
  buf.put(A[`shell.${dna.mark}`], MID, y, { only: 'wcd', map: (ch, u) => ({ w: 'b', c: 's', d: 's' })[u] });
  return buf.toCanvas(palette(dna.palette));
}
