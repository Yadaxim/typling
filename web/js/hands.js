// See-through hands lying on the helper keyboard, like the diagrams in typing courses.
// The left hand is drawn once below as real hand shapes: a palm with its thumb pad and wrist, and four fingers and a
// thumb, each drawn upright from its knuckle. The right hand is its mirror image. A finger that has to reach another
// key turns on its knuckle and stretches or shortens (seen from above, a curled finger looks shorter), so it is
// always the same drawn finger, never a computed shape. All parts are filled as one silhouette with one outline.

// finger numbers as in main.js: 0..3 left little..index, 4..7 right index..little, 8 = thumbs
export const FC = ['#8fcbe8', '#c9a7e8', '#f2b23e', '#e98ba0', '#e98ba0', '#f2b23e', '#c9a7e8', '#8fcbe8', '#a7d98a'];
const SVG = 'http://www.w3.org/2000/svg', INK = '#f4ead8', PAD = 60, BELOW = 100;

// Left hand, in px, origin on the centre of the a key. Keys are 42 px apart.
// Each finger: knuckle (where it turns), its length when resting on its home key, and its outline drawn pointing
// straight up from the knuckle at (0,0) to the fingertip at (0,-len). 'nail' is the coloured fingertip.
const finger = (w, len) => {
  const h = w / 2, t = -len;
  return {
    len,
    body: `M ${-h * .98} 14 C ${-h * 1.02} -${len * .2} ${-h * 1.04} -${len * .45} ${-h * .98} -${len * .62}
           C ${-h * .94} -${len * .78} ${-h * .9} ${t + h * 1.2} ${-h * .86} ${t + h * .75}
           C ${-h * .8} ${t - h * .15} ${h * .8} ${t - h * .15} ${h * .86} ${t + h * .75}
           C ${h * .9} ${t + h * 1.2} ${h * .94} -${len * .78} ${h * .98} -${len * .62}
           C ${h * 1.04} -${len * .45} ${h * 1.02} -${len * .2} ${h * .98} 14 Z`,
    nail: `M ${-h * .5} ${t + h * 1.1} C ${-h * .56} ${t + h * .25} ${h * .56} ${t + h * .25} ${h * .5} ${t + h * 1.1}
           C ${h * .46} ${t + h * 1.4} ${-h * .46} ${t + h * 1.4} ${-h * .5} ${t + h * 1.1} Z`,
  };
};
const FINGERS = [                       // little, ring, middle, index: knuckle x,y, width, resting length
  { at: [7, 62], ...finger(29, 76) },
  { at: [45, 70], ...finger(33, 84) },
  { at: [85, 73], ...finger(34, 87) },
  { at: [125, 70], ...finger(34, 84) },
];
const THUMB = { at: [128, 126], ...finger(34, 76) };
// palm: from the outside of the little-finger knuckle, along the knuckles, down past the thumb pad to the wrist
const PALM = `M -8 68 C 0 56 18 58 26 64 C 38 70 58 70 66 72 C 74 76 98 78 104 74 C 112 70 132 62 142 72
  C 148 80 152 94 152 108 C 152 124 150 140 142 154 C 136 166 132 178 130 196 L 18 196
  C 16 178 10 160 4 144 C -4 124 -12 100 -12 86 C -12 78 -10 72 -8 68 Z`;

let bob = null;
export function drawHands(board, which, shift, target) {
  clearInterval(bob); let t = 0;
  const go = () => { if (!board.isConnected) return clearInterval(bob); draw(board, which, shift, target, t++ % 2); };
  requestAnimationFrame(go); if (which !== undefined) bob = setInterval(go, 380);
}

function draw(board, which, shift, target, low) {
  const kb = board.querySelector('.keys'); if (!kb || !kb.offsetWidth) return;
  let svg = board.querySelector('svg.phantom');
  const W = kb.offsetWidth + 2 * PAD, H = kb.offsetHeight + BELOW;
  if (!svg) { svg = document.createElementNS(SVG, 'svg'); svg.classList.add('phantom'); board.append(svg); }
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); Object.assign(svg.style, { left: kb.offsetLeft - PAD + 'px', top: kb.offsetTop + 'px', width: W + 'px', height: H + 'px' });
  const centre = e => [e.offsetLeft - kb.offsetLeft + PAD + e.offsetWidth / 2, e.offsetTop - kb.offsetTop + e.offsetHeight / 2];
  const keyAt = k => { const e = [...kb.querySelectorAll('[data-k]')].find(x => x.dataset.k === k); return e && centre(e); };
  const sp = kb.querySelector('.space'), spc = centre(sp);

  let shape = '', colour = '', defs = '';
  for (const side of [0, 1]) {
    const m = side ? -1 : 1, o = keyAt(side ? ';' : 'a'), ids = side ? [7, 6, 5, 4] : [0, 1, 2, 3];
    const local = p => [(p[0] - o[0]) * m, p[1] - o[1]];                       // screen -> this hand's drawing
    const place = `translate(${o[0]} ${o[1]}) scale(${m} 1)`;
    shape += `<g transform="${place}"><path d="${PALM}"/>`;
    let top = '';
    const part = (f, id, goal, lit) => {
      const [bx, by] = f.at, dx = goal[0] - bx, dy = goal[1] - by;
      const ang = Math.atan2(dx, -dy) * 180 / Math.PI, k = Math.max(.45, Math.hypot(dx, dy) / f.len);
      const tf = `translate(${bx} ${by}) rotate(${ang.toFixed(1)}) scale(1 ${k.toFixed(3)})`;
      shape += `<path transform="${tf}" d="${f.body}"/>`;
      if (lit) {
        defs += `<linearGradient id="g${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${-f.len}" x2="0" y2="0"><stop offset=".45" stop-color="${FC[id]}" stop-opacity=".75"/><stop offset="1" stop-color="${FC[id]}" stop-opacity="0"/></linearGradient>`;
        top += `<path transform="${tf}" d="${f.body}" fill="url(#g${id})"/>`;
      }
      top += `<path transform="${tf}" d="${f.nail}" fill="${FC[id]}" fill-opacity="${lit ? 1 : .7}"/>`;
    };
    FINGERS.forEach((f, i) => {
      const id = ids[i]; let goal = [f.at[0], f.at[1] - f.len], lit = false;
      if (which === id && target) { goal = local(centre(target)); goal[1] += -12 + 3 + low; lit = true; }
      else if (shift && i === 0 && which !== undefined && which !== 8 && (which < 4) === !!side) { goal = local(keyAt(side ? 'shiftR' : 'shiftL')); goal[1] += -8; lit = true; }
      part(f, id, goal, lit);
    });
    const tg = local(spc); tg[0] -= sp.offsetWidth * .1; tg[1] += which === 8 ? -4 + low : -2;
    part(THUMB, 8, tg, which === 8);
    shape += '</g>'; colour += `<g transform="${place}">${top}</g>`;
  }
  svg.innerHTML = `<defs>${defs}
    <filter id="sil" x="-5%" y="-5%" width="110%" height="110%">
      <feMorphology in="SourceAlpha" operator="dilate" radius="1.6" result="big"/>
      <feComposite in="big" in2="SourceAlpha" operator="out" result="edge"/>
      <feFlood flood-color="${INK}" flood-opacity=".75"/><feComposite in2="edge" operator="in" result="line"/>
      <feFlood flood-color="${INK}" flood-opacity=".17"/><feComposite in2="SourceAlpha" operator="in" result="fill"/>
      <feMerge><feMergeNode in="fill"/><feMergeNode in="line"/></feMerge>
    </filter>
    <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="${((H - 70) / H).toFixed(3)}" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <mask id="wrist"><rect width="${W}" height="${H}" fill="url(#fade)"/></mask></defs>
    <g mask="url(#wrist)"><g filter="url(#sil)" fill="#000">${shape}</g>${colour}</g>`;
}
