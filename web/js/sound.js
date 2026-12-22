// Tiny square-wave voices. The creature's pitch drops as it grows.
import { db } from './store.js';
let ac;
function beep(list, vol = .035, type = 'square') {
  if (!db.sound) return;
  try { ac = ac || new AudioContext(); let t = ac.currentTime; for (const [f, d, to] of list) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.linearRampToValueAtTime(to, t + d); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); t += d * .8; } } catch { /* no audio */ }
}
const P = s => [1, 1.5, 1.3, 1.12, .95, .8][s] || 1;
export const sound = {
  chirp: s => beep([[620 * P(s), .07, 880 * P(s)], [880 * P(s), .09, 760 * P(s)]]),
  joy: s => beep([[660 * P(s), .07], [880 * P(s), .07], [1100 * P(s), .14, 1320 * P(s)]]),
  oops: s => beep([[420 * P(s), .1, 300 * P(s)]], .025),
  munch: () => beep([[180, .05, 120]], .03),
  word: () => beep([[1250, .035]], .012, 'triangle'),
  crack: () => beep([[210, .04, 90], [160, .05, 70]], .05),
  grow: () => beep([[392, .12], [494, .12], [587, .12], [784, .34]], .04),
  bat: () => beep([[300, .06, 520]], .035),
};
