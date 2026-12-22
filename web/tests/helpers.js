// Helpers injected into the game page by the flow tests (tools/test.py). Not loaded by the game itself.
// seed(o) builds a player directly and reloads; key() presses a key; zz() waits; auto() types the current round.
window.seed = o => {
  const d = { species: 'critter', ear: 'fox', tail: 'fox', mark: 'blaze', crest: 'sprout', eye: 'round', palette: 'ember', ...o.dna };
  const keys = {}, L = 'fjdkslaeiruntohgycmwpbvxqz', g = o.groups ?? 11;
  for (const c of L) keys[c] = { n: 30, err: o.err ?? .02, ms: 12000 / (o.wpm || 50) };
  const p = { id: o.id || 't' + Math.random(), name: o.name || 'Adair', born: 0, dna: d, stage: o.stage ?? 5, petName: o.pet || 'Pip',
    needs: { food: 80, love: 80, fun: 80, ...o.needs }, plate: o.plate || 0, seen: Date.now() - (o.hoursAway || 0) * 3600e3,
    practised: Date.now() - (o.hoursAway || 0) * 3600e3, trust: o.trust ?? 3, days: [], combo: 0,
    skill: { groups: g, extra: o.extra || 0, keys: o.fresh ? {} : keys, pairs: {}, rounds: o.rounds ?? Array(5).fill({ wpm: o.wpm || 50, acc: o.acc || .96, full: true, kind: 'lesson', t: 0 }) } };
  localStorage.setItem('typling.v1', JSON.stringify({ players: [...(o.more || []), p], sound: false, current: p.id }));
  location.reload();
};
window.key = k => dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
window.zz = ms => new Promise(r => setTimeout(r, ms));
window.until = async (f, ms = 20000) => { const t = performance.now(); while (!f()) { if (performance.now() - t > ms) throw new Error('timed out waiting for ' + f); await zz(50); } };
// type the current round; err = chance of a wrong key before each right one
window.auto = async (gap = 12, err = 0) => { const R = typling.round; while (typling.round === R && R.i < R.text.length) { if (Math.random() < err) key('#'); key(R.text[R.i]); await zz(gap); } };
window.button = t => [...document.querySelectorAll('button')].find(b => b.offsetParent && b.textContent.includes(t));
// a valid dna for any species: its first choice of every part
window.dnaOf = async (species, palette) => { const C = await import('/js/creature.js'); const d = { species }; for (const k in C.SPECIES[species].parts) d[k] = C.SPECIES[species].parts[k][0]; d.palette = palette || Object.keys(C.PALETTES)[0]; return d; };
'helpers ok';

// plays the named game from the clearing by reading the words (or bubbles) on screen; gap = ms between keys.
// Resolves with the results text, once the results are up.
window.playGame = async (name, gap = 60, slip = 0, limit = 90000) => {
  key('3'); await zz(300); button(name).click(); await zz(800); const t0 = performance.now();
  while (!document.querySelector('.nums') && performance.now() - t0 < limit) {
    const on = document.querySelector('#labels span.on:not([hidden])'), bub = [...document.querySelectorAll('#labels span.bubble')];
    if (bub.length) { key(bub[0].textContent); await zz(gap); continue; }
    if (on) { const w = on.textContent, done = on.querySelector('b')?.textContent.length || 0; if (done < w.length) { if (slip && Math.random() < slip) key('#'); key(w[done]); } await zz(gap); } else await zz(60);
  }
  await until(() => !typling.busy, 20000); return document.querySelector('.nums')?.innerText.replace(/\s+/g, ' ') || 'no results';
};
