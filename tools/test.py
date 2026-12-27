#!/usr/bin/env python3
"""Typling's tests, in a headless Chromium (needs chromium-browser and the websockets package).

    python3 tools/test.py            # everything
    python3 tools/test.py flows      # only the flow tests (or: unit, art)

unit:  web/tests/unit.js, run in a page (care, lessons, art, homes).
art:   web/check.html, the sprite checker (missing parts, unknown colours, parts leaving the buffer).
flows: the real game page, driven like a player would (each flow in a fresh page).
A flow fails on a wrong result, on any page error, or on a console error.
"""
import asyncio, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from browser import Browser, ROOT

HELPERS = open(os.path.join(ROOT, 'tests', 'helpers.js')).read()

# name, seed (JS object for seed(), or None for an empty browser), scenario (JS returning 'ok' or what went wrong)
FLOWS = [
    ('a new player takes an egg, it hatches into that species and moves into its home', None, r"""
      await until(() => button('Take this one'));
      document.querySelector('input').value = 'Kid'; document.querySelectorAll('.eggs button')[1].click(); await zz(400);
      const sp = typling.me.dna.species; button('just starting').click(); await zz(600);
      await until(() => typling.round); await auto(20);
      await until(() => button('its name'), 30000); document.querySelector('input').value = 'Bob'; button('its name').click(); await zz(800);
      const H = await import('/js/habitats.js');
      if (typling.me.stage !== 1) return 'stage ' + typling.me.stage;
      if (typling.actor.dna.species !== sp) return 'actor is ' + typling.actor.dna.species + ', egg was ' + sp;
      if (typling.room.home !== H.HOME_OF[sp]) return 'home ' + typling.room.home + ' for ' + sp;
      if (typling.me.petName !== 'Bob') return 'name ' + typling.me.petName;
      return 'ok';"""),
    ('a clean lesson feeds the creature a berry at its bowl, and the bars show on the results', "{stage:5,needs:{food:40}}", r"""
      key('1'); await until(() => typling.round); await auto(12);
      await until(() => document.querySelector('.nums')); const bars = document.querySelectorAll('.nums ~ .care .meter').length;
      await until(() => !typling.busy, 20000);
      if (bars !== 3) return 'bars on results: ' + bars;
      if (Math.abs(typling.actor.x - typling.room.bowlX) > 40) return `ate at x ${typling.actor.x}, the bowl is at ${typling.room.bowlX}`;
      if (Math.round(typling.me.needs.food) !== 60) return 'food ' + typling.me.needs.food;
      return 'ok';"""),
    ('a sloppy lesson earns no berry', "{stage:5,needs:{food:40}}", r"""
      key('1'); await until(() => typling.round); const R = typling.round;
      while (typling.round === R && R.i < R.text.length) { if (R.i % 2 === 0) key('#'); key(R.text[R.i]); await zz(10); }
      await until(() => !typling.busy && document.querySelector('.nums'), 20000);
      return Math.round(typling.me.needs.food) === 40 ? 'ok' : 'food ' + typling.me.needs.food;"""),
    ('a full tummy puts the berry on the plate', "{stage:5,needs:{food:96},plate:2}", r"""
      key('1'); await until(() => typling.round); await auto(12); await until(() => !typling.busy && document.querySelector('.nums'), 20000);
      return typling.me.plate === 4 ? 'ok' : 'plate ' + typling.me.plate;"""),
    ('a calm round raises love', "{stage:5,needs:{love:40}}", r"""
      key('2'); await until(() => typling.round); await auto(30); await until(() => !typling.busy && document.querySelector('.nums'), 20000);
      return typling.me.needs.love > 40 ? 'ok' : 'love ' + typling.me.needs.love;"""),
    ('fireflies: most caught, and fun follows the share caught', "{stage:5,needs:{fun:40}}", r"""
      key('3'); await zz(300); button('Fireflies').click(); await zz(1200);
      const t0 = performance.now();
      while (!document.querySelector('.nums') && performance.now() - t0 < 70000) { const s = [...document.querySelectorAll('#labels span')].find(x => !x.classList.contains('hud') && x.textContent.trim()); if (s) { for (const c of s.textContent.trim()) { key(c); await zz(40); } await zz(250); } else await zz(80); }
      await zz(500); const t = document.querySelector('.nums')?.innerText || '', pct = +(t.match(/(\d+)%/) || [])[1];
      if (!(pct >= 80)) return 'caught only ' + pct + '%: ' + t;
      return Math.abs(typling.me.needs.fun - (40 + 16 * pct / 100)) < .6 ? 'ok' : `fun ${typling.me.needs.fun} for ${pct}%`;"""),
    ('ball toss ends after 3 drops, and fun follows the share returned', "{stage:5,needs:{fun:40}}", r"""
      key('3'); await zz(300); button('Ball toss').click(); await zz(1500); let done = 0, prev = '';
      const t0 = performance.now();
      while (!document.querySelector('.nums') && performance.now() - t0 < 60000) { const s = [...document.querySelectorAll('#labels span')].find(x => !x.classList.contains('hud') && !x.hidden && x.textContent.trim()); const w = s?.textContent.trim(); if (w && w !== prev && done < 3) { prev = w; for (const c of w) { key(c); await zz(40); } done++; await zz(300); } else await zz(200); }
      await zz(500); const t = document.querySelector('.nums')?.innerText || '', m = t.match(/(\d+)\s*balls returned\s*(\d+)%/);
      if (!m) return 'result: ' + t;
      const pct = Math.round(100 * m[1] / (+m[1] + 3)); if (+m[2] !== pct) return `${m[1]} returned shows ${m[2]}%, expected ${pct}%`;
      return Math.abs(typling.me.needs.fun - (40 + 16 * m[1] / (+m[1] + 3))) < .6 ? 'ok' : `fun ${typling.me.needs.fun}`;"""),
    ('tug of war: it ends, gives a success share, and fun in proportion', "{stage:4,needs:{fun:30}}", r"""
      const r = await playGame('Tug of war', 40, 0), pct = +(r.match(/(\d+)%/) || [])[1];
      if (!(pct >= 0 && pct <= 100)) return 'results: ' + r;
      if (!(/won/.test(r))) return 'unexpected: ' + r;
      return Math.abs(typling.me.needs.fun - (30 + 16 * pct / 100)) < .7 ? 'ok' : `fun ${typling.me.needs.fun} for ${r}`;"""),
    ('bubbles: it ends, gives a success share, and fun in proportion', "{stage:4,needs:{fun:30}}", r"""
      const r = await playGame('Bubbles', 120, 0), pct = +(r.match(/(\d+)%/) || [])[1];
      if (!(pct >= 0 && pct <= 100)) return 'results: ' + r;
      if (!(pct >= 80)) return 'unexpected: ' + r;
      return Math.abs(typling.me.needs.fun - (30 + 16 * pct / 100)) < .7 ? 'ok' : `fun ${typling.me.needs.fun} for ${r}`;"""),
    ('stepping stones: it ends, gives a success share, and fun in proportion', "{stage:4,needs:{fun:30}}", r"""
      const r = await playGame('Stepping stones', 40, 0), pct = +(r.match(/(\d+)%/) || [])[1];
      if (!(pct >= 0 && pct <= 100)) return 'results: ' + r;
      if (!(/across/.test(r))) return 'unexpected: ' + r;
      return Math.abs(typling.me.needs.fun - (30 + 16 * pct / 100)) < .7 ? 'ok' : `fun ${typling.me.needs.fun} for ${r}`;"""),
    ('tower: blocks stack with no gaps even when words come fast; it ends, gives a success share, and fun in proportion', "{stage:4,needs:{fun:30}}", r"""
      let bad = '', watch = setInterval(() => { const b = typling.room.blocks || []; b.forEach((x, k) => { if (!bad && x.y !== 104 - k * 7) bad = `block ${k} of ${b.length} at y ${x.y}, not ${104 - k * 7}`; }); }, 30);
      let sd = 11; Math.random = () => (sd = sd * 16807 % 2147483647) / 2147483647;     // the same slips every run
      const r = await playGame('Tower', 25, 0.08), pct = +(r.match(/(\d+)%/) || [])[1]; clearInterval(watch);
      if (bad) return 'the stack has a gap or an overlap: ' + bad;
      if (!(pct >= 0 && pct <= 100)) return 'results: ' + r;
      if (!(pct < 100 && pct > 50)) return 'unexpected: ' + r;
      return Math.abs(typling.me.needs.fun - (30 + 16 * pct / 100)) < .7 ? 'ok' : `fun ${typling.me.needs.fun} for ${r}`;"""),
    ('a lesson and a game land in the log and on the progress screen, and survive a save', "{stage:3,wpm:20}", r"""
      key('1'); await until(() => typling.round); await auto(12); await until(() => !typling.busy && document.querySelector('.nums'), 20000);
      key('Escape'); await zz(200); await playGame('Bubbles', 120, 0); const saved = JSON.parse(localStorage.getItem('typling.v1')).players.at(-1).log;
      const d = Object.values(saved.days).at(-1); if (d.g !== 1 || !(d.ms > 0) || saved.games.bubbles !== 1) return 'saved: ' + JSON.stringify(saved);
      key('Escape'); await zz(200); key('4'); await zz(300);
      if (!document.querySelector('.stats .chart')) return 'no charts'; if (getComputedStyle(document.querySelector('#window')).display !== 'none') return 'the scene is still there';
      document.querySelector('.kmap button').click(); if (!/^q: /.test(document.querySelector('.kmap ~ p.note').textContent)) return 'key says: ' + document.querySelector('.kmap ~ p.note').textContent;
      key('Escape'); await zz(300); return document.querySelector('.care') && getComputedStyle(document.querySelector('#window')).display !== 'none' ? 'ok' : 'Escape did not go back';"""),
    ('growing up is written in the diary', "{stage:2,wpm:30}", r"""
      key('1'); await until(() => typling.round); await auto(12); await until(() => typling.me.stage === 3 && !typling.busy, 40000);
      return typling.me.log.notes.some(n => n.k === 'stage' && n.v === 3) ? 'ok' : JSON.stringify(typling.me.log.notes);"""),
    ('the player screen and the egg screen show no scene', "{stage:3}", r"""
      document.querySelector('header button:last-child').click(); await zz(300);
      if (getComputedStyle(document.querySelector('#window')).display !== 'none') return 'scene on the player screen';
      button('New player').click(); await zz(300);
      if (getComputedStyle(document.querySelector('#window')).display !== 'none') return 'scene on the egg screen';
      return 'ok';"""),
    ('delete needs the name typed; start over keeps the name and gives a new egg', "{stage:3,name:'Adair',more:[{id:'z1',name:'Zoe',born:0,dna:{species:'critter',ear:'hare',tail:'puff',mark:'none',crest:'none',eye:'round',palette:'snow'},stage:2,petName:'Mo',needs:{food:50,love:50,fun:50},plate:0,seen:Date.now(),practised:Date.now(),trust:3,days:[],combo:0,skill:{groups:2,extra:0,keys:{},pairs:{},rounds:[]}}]}", r"""
      document.querySelector('header button:last-child').click(); await zz(300);
      document.querySelectorAll('.pcard')[0].querySelector('.small:last-child').click(); await zz(200);
      const n = document.querySelector('input'); n.value = 'zo'; n.dispatchEvent(new Event('input'));
      if (!button('Delete').disabled) return 'delete allowed with half the name';
      n.value = 'ZOE'; n.dispatchEvent(new Event('input')); button('Delete').click(); await zz(300);
      if (typling.db.players.map(p => p.name).join() !== 'Adair') return 'left: ' + typling.db.players.map(p => p.name);
      document.querySelectorAll('.pcard')[0].querySelector('.small').click(); await zz(200);
      const m = document.querySelector('input'); m.value = 'adair'; m.dispatchEvent(new Event('input')); button('Start over').click(); await zz(300);
      if (document.querySelector('input').value !== 'Adair') return 'name not kept';
      if (typling.db.players.length !== 1) return 'old player removed too early';
      document.querySelector('.eggs button').click(); await zz(500);
      return typling.db.players.length === 1 && typling.me.stage === 0 && typling.me.name === 'Adair' ? 'ok' : 'after the egg: ' + JSON.stringify(typling.db.players.map(p => [p.name, p.stage]));"""),
    ('no word jumps between lines while it is typed', "{stage:3}", r"""
      key('1'); await until(() => typling.round); const R = typling.round; let jumps = 0, prev = R.spans.map(s => s.offsetTop);
      while (R.i < R.text.length - 1) { key(R.text[R.i]); await zz(8); const now = R.spans.map(s => s.offsetTop); if (now.some((v, j) => Math.abs(v - prev[j]) > 8)) jumps++; prev = now; }
      return jumps ? jumps + ' jumps' : 'ok';"""),
    ('the helper keyboard lights the key and the finger for it', "{stage:3}", r"""
      key('1'); await until(() => typling.round); await zz(400);
      const want = typling.round.text[0], k = [...document.querySelectorAll('.keys [data-k]')].find(x => x.dataset.k === want.toLowerCase());
      if (!k || !k.classList.contains('next')) return 'key ' + want + ' not lit';
      if (!document.querySelector('svg.phantom path')) return 'no hands';
      const probe = document.createElement('i'); probe.style.color = getComputedStyle(k).getPropertyValue('--f'); document.body.append(probe);
      if (getComputedStyle(k).backgroundColor !== getComputedStyle(probe).color) return 'key ' + want + ' is ' + getComputedStyle(k).backgroundColor + ', its finger is ' + getComputedStyle(probe).color;
      return /finger|thumb/.test(document.querySelector('#finger').textContent) ? 'ok' : 'hint: ' + document.querySelector('#finger').textContent;"""),
    ('at night, left alone, it goes to sleep in its bed, on whichever side the bed is', "{stage:4,id:'sleepy-left'}", r"""
      typling.force('night'); const t0 = performance.now();
      while (typling.actor.act !== 'sleep' && performance.now() - t0 < 40000) await zz(250);
      if (typling.actor.act !== 'sleep') return 'still ' + typling.actor.act + ' after 40 s';
      return Math.abs(typling.actor.x - typling.room.bed.x) < 4 ? 'ok' : `asleep at ${typling.actor.x}, the bed is at ${typling.room.bed.x}`;"""),
    ('every home shows in the game for its species, at every time of day', "{stage:4}", r"""
      const H = await import('/js/habitats.js'), C = await import('/js/creature.js'), out = [];
      for (const sp in C.SPECIES) for (const t of ['day', 'dawn', 'dusk', 'night']) { typling.force(t); typling.room.setHome(H.HOME_OF[sp], 'x' + sp, C.SPECIES[sp].food); await zz(80); if (typling.room.home !== H.HOME_OF[sp]) out.push(sp); }
      return out.length ? 'missing ' + out : 'ok';"""),
]


async def run_unit(b):
    await b.open('tests/unit.html', 1.0)
    for _ in range(300):
        r = await b.eval('window.RESULTS || null')
        if r: break
        await asyncio.sleep(.1)
    else: return [('unit tests', False, 'never finished: ' + '; '.join(b.errors))]
    out = [(x['name'], x['ok'], x.get('err', '')) for x in r]
    if b.errors: out.append(('unit page has no errors', False, '; '.join(b.errors)))
    return out


async def run_art(b):
    await b.open('check.html', 1.0)
    for _ in range(300):
        r = await b.eval('window.report || null')
        if r: break
        await asyncio.sleep(.1)
    bad = [l for l in (r or 'no report').split('\n') if not ('grids,' in l or l.startswith('total') or 'is ' in l and 'expected' in l)]
    return [('sprite check: no missing parts, unknown colours or parts off the edge', not bad and not b.errors, '; '.join(bad[:8] + b.errors))]


async def run_flows(b):
    out = []
    for name, seed, js in FLOWS:
        t = time.time()
        # storage is set up on a blank page of the same site: the game saves itself when it unloads
        await b.open('tests/blank.html', .2)
        await b.eval('localStorage.clear(); 0')
        if seed: await b.eval(HELPERS); await b.eval(f'seed({seed}); 0'); await asyncio.sleep(.3)
        await b.open('index.html?speed=3', 1.0)
        await b.eval(HELPERS)
        await b.eval("typling.force('day'); 0")
        try: r = await b.eval(f'(async () => {{ {js} }})()', timeout=150)
        except Exception as e: r = 'threw ' + str(e).split('\n')[0]
        errs = [e for e in b.errors]
        out.append((name, r == 'ok' and not errs, ('' if r == 'ok' else str(r)) + ('; ' if errs and r != 'ok' else '') + '; '.join(errs)))
        print(f"  {'ok  ' if out[-1][1] else 'FAIL'} {name} ({time.time() - t:.0f} s)", flush=True)
    return out


async def main():
    which = sys.argv[1:] or ['unit', 'art', 'flows']
    results = []
    async with Browser() as b:
        if 'unit' in which: results += await run_unit(b)
        if 'art' in which: results += await run_art(b)
        if 'flows' in which: print('flows:', flush=True); results += await run_flows(b)
    bad = [r for r in results if not r[1]]
    for n, okk, e in results:
        if 'flows' not in which or not any(n == f[0] for f in FLOWS): print(f"{'ok  ' if okk else 'FAIL'} {n}" + (f'\n       {e}' if e and not okk else ''))
    for n, okk, e in bad:
        if any(n == f[0] for f in FLOWS): print(f'FAIL {n}\n       {e}')
    print(f'\n{len(results) - len(bad)} passed, {len(bad)} failed')
    sys.exit(1 if bad else 0)

asyncio.run(main())
