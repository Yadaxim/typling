# Typling

A typing tutor for kids with a pixel creature to raise.

**Play it at [yadax.im/typling](https://yadax.im/typling)**, or run it on your own computer (below).

![Sam's Wisplet, fully grown, in its flower meadow](sheets/main-screen.png)

Hatch an egg and look after what comes out. Typing lessons earn its food, a calm round earns its affection, and six typing games keep it entertained. Type faster and more accurately and it grows, from hatchling to adult, with something new at every form. Leave it for three days and it sulks; three rounds win it back. It never dies and never leaves.

- Ten creatures, two in each of five homes, and every home laid out a little differently.
- Lessons start with four letters, unlock more as you improve, and keep coming back to your weakest keys and pairs.
- A progress screen: speed and accuracy over time, how each key is going, the days practised, every form so far and a diary.
- Several players on one computer, each with their own creature.
- English only, for now.
- Runs in the browser: nothing to install, no account, no ads. Progress is saved in the browser and never leaves the computer.

## Run it yourself

    ./typling            # needs Python 3; serves web/ at http://127.0.0.1:4646 and opens it
    ./typling --no-open --port 4650

Any static file server works too, e.g. `python3 -m http.server -d web`. There is no build step. The online version is `web/` as it is, published by `.github/workflows/pages.yml` on every push to `main`.

## The creatures

Ten kinds of creature, two to each home. The egg decides which:

| Home | Creatures (and what they eat) |
|---|---|
| forest clearing | Bramblet, a fox-eared critter (berries); Bloomlet, a bud-headed flower-sprite, its face the middle of a daisy (dewdrops) |
| pond | Gillow, an axolotl (shrimp); Shellby, a snail on a long foot, with eye stalks and a spiral shell (lettuce leaves) |
| flower meadow | Duskwing, a moth (blossoms); Wisplet, a round puffball bunny with lop ears and a dandelion clock (clover) |
| rocky ledge | Cindling, a little dragon (chilies); Pebblin, a creature of cut stone, flat-topped and chamfered, with crystal shards (gem candy) |
| snowy hill | Snowpup, a fox pup with a cream ruff (snowberries); Yetling, a stocky shaggy yeti with horns, a bare pale face and short thick legs (pinecones) |

Every creature's home is its own: the creature's id seeds where things go. The bed and the bowl stand on one side or the
other, the framing trees, reeds, flowers, rocks and pines shift, and each home may have none, one or two extras:
forest a fallen log or a ring of toadstools; pond a jetty or a frog on a stone; meadow a fence or a beehive; ledge a
crystal cluster or a stone pillar; snowy hill a frozen pond, an ice arch or a cluster of small pines.

The six newer kinds have their own heads, ears, tails, crests and builds: Bloomlet a green stem with leaf arms,
walking upright on two root legs; Shellby a snail's foot (no legs, the shell over its head from behind); Wisplet a round
puffball on stubby legs; Pebblin a cut-stone head and body on stone legs; Yetling a pear-shaped, shaggy body with long
arms and thick legs; Snowpup a round, thick-coated body, short legs and a soft ruff (`collar.*` in its art file: a layer
under the chin). Faces are the critter's, except Shellby's (a snail's), Pebblin's (smooth stone) and Yetling's (a bare
face patch). A new egg never pairs petals or shards with a coat they would vanish against (`avoid` in `SPECIES`).

Growing up changes more than size: each form from youngster to adult brings something new, the way an evolution would, and none of it depends on the crest (most kinds can hatch without one). Crests still take a new form at each stage on top of that.

| Kind | Youngster | Teen | Adult |
|---|---|---|---|
| Bramblet | plain and round | scruffy cheek tufts | a ruff round its face, cream chest fluff, taller |
| Gillow | one pair of short gills | full gills with glowing tips, a second little pair, glowing spots on its tail | big gills glowing at every tip, the second pair grown, glowing spots down its sides, freckles, taller |
| Duskwing | wing buds, a wisp of fuzz | real wings, a fuzzy collar | big wings with pale dusted rims, a full ruff |
| Cindling | small wings | spiky cheek frills | bigger frills, an ember glowing in its chest |
| Bloomlet | a dewdrop on its head | the first little flowers open on its leaf dress | a double bloom, more flowers on its dress |
| Shellby | a banded shell | a spiky conch, two little feelers | a garden on its shell, longer feelers |
| Wisplet | a ring of dandelion leaves | the leaves gone, seed puffs on its cheeks | a puff bib, bigger puffs, taller |
| Pebblin | a crack across its head | the cracks glow gold, gold veins in its body | a moss cap, moss creeping up round its foot |
| Snowpup | frost on its ear tips | an icy tail tip, frost in its cheek fluff, the first ruff | a tail shimmering like the northern lights, the big ruff |
| Yetling | a cowlick | frost on its horns, a fringe of icicles under its chin | a long white beard with icicles in it, bushy brows |

The tools for it, in the species entry: `grow: { ear: { 3: 'S' }, tail: { 4: 'K' } }` picks which set of ears or tail a stage wears (a size held back, or a set drawn for that stage, like Shellby's conch `K`), and `ear2: { 5: 'S' }` adds a second, smaller pair at the head's `ear2` anchor. Collars (`collar.front.N`, `collar.side.N`) appear, change or go by stage. `I J K` are three ice colours for frost. Before and after: `sheets/critter-growing-up.png`, `sheets/growing-up-the-other-nine.png` (the first pass) and `sheets/evolving.png` (this one).

`viewer.html` (same address) shows all six stages of a random creature and plays every animation. `sheets/` holds the same as images.

Plain JavaScript modules and a canvas: no build step, no dependencies. Progress is kept in the browser's localStorage (`typling.v1`) for that address, so another port or browser starts empty, and clearing site data erases it.

## Rules of the game

- **Growth = skill**, on one fixed scale (`MARKS` in `web/js/lessons.js`): hatchling 5 wpm / 80 %, cub 14 / 88, youngster 25 / 91, teen 40 / 93, adult 60 / 95. Average of the last five rounds. From youngster on, only rounds with the whole alphabet count. Creatures never shrink.
- **Care = coming back**, the same for everyone: food comes in berries (each species has its own: berry, shrimp, blossom, chili): a lesson with 80% clean keys earns two. The food bar is the tummy (10 berries, empty in 24 h); a berry is eaten at once if it fits, otherwise it goes on the plate (up to 5, 12 more hours), and the creature eats from the plate by itself as the tummy empties. Fun lasts 36 h, affection 48 h; a calm round adds 8–16 to love (by accuracy), a game 0–16 to fun in proportion to its success (see the games below). After 72 h without practice it sulks, and three rounds win it back. It never dies or leaves.
- **Six games**, each giving a success share that decides the fun:
  - *Fireflies*: type a word to catch its light; caught out of caught + escaped.
  - *Ball toss*: type the word before the ball lands; three drops end it; returned out of returned + dropped.
  - *Tug of war*: every right key pulls the rope, a finished word pulls hard, a friend of the same kind pulls back a little harder every second. At your usual speed you win in about half a minute. A win is 100%; otherwise how close the flag came to your line.
  - *Bubbles*: single letters float up; pop them before they reach the top; popped out of popped + lost. Only keys, no words, so it suits the youngest.
  - *Stepping stones*: type the word on the next stone to hop across a river of 20; a stone sinks a few seconds after you land; three splashes end it. Bigger creatures get bigger stones.
  - *Tower*: each word typed without a slip adds a block, a slip knocks the top one off; clean words out of all words.
- **Lessons** start at four letters (or where the placement text puts you), unlock groups as speed and accuracy allow, and pick words that contain your slowest and most-missed letters and pairs.
- Errors are marked with an underline and honey colour, never with red against green.

## Files

| | |
|---|---|
| `web/art/*.txt` | every sprite, drawn as a grid: one character = one pixel |
| `web/js/sprite.js` | reads the grids, composes them |
| `web/js/creature.js` | palettes, species, how the parts fit together |
| `web/js/actor.js` | every animation, as poses over time |
| `web/js/brain.js` | what it does when left alone, per mood |
| `web/js/room.js` | the scene: time of day, props, effects; paints the creature's home |
| `web/js/habitats.js` | five homes, two species each (forest clearing, pond, flower meadow, rocky ledge, snowy hill), painted from hand-drawn pieces placed by the creature's own seed, so every home differs a little but stays the same for that creature |
| `web/art/pond.txt` | the pond's pieces: reeds, cattails, lily pads and flowers, stones, clouds, the lily-pad bed |
| `web/art/meadow.txt` | the meadow's pieces: foxgloves, daisies, bluebells, buttercups, moonflowers (they glow after dark), the open-flower bed |
| `web/art/ledge.txt` | the ledge's pieces: boulders, rock slabs, dry tufts, the bed of warm stones; mountains, the smoking volcano and glowing cracks are drawn by habitats.js |
| `web/art/snow.txt` | the snowy hill's pieces: big and small pines, drifts, frosted rocks (one with icicles), the frozen pond, the bed in a drift lined with pine needles; peaks, falling snow and the night aurora are drawn by habitats.js |
| `web/art/bloomlet.txt` … `yetling.txt` | the six newer species: heads, ears, tails, crests |
| `web/js/lessons.js`, `words.js` | lesson engine, English word list |
| `web/js/store.js` | players, needs, saving |
| `web/js/log.js` | the record over time (`p.log`): one entry per day and the diary. Players from before it get their days back from the saved rounds |
| `web/js/stats.js` | the progress screen: album, charts, keyboard map, calendar, games, diary |
| `web/js/hands.js` | see-through hands on the helper keyboard (SVG, not pixel art): one drawn left hand (palm, thumb pad, wrist, fingers with coloured nails), mirrored for the right. The finger for the next key turns on its knuckle and stretches or shortens to reach it, filled with its key colour |
| `web/js/games.js`, `sound.js`, `main.js` | six games, sounds, screens |
| `web/check.html` | checks the art files for missing parts, unknown colours, uneven rows |
| `tools/shot.py` | headless Chromium screenshots and scripted runs (needs Python `websockets`) |
| `tools/test.py`, `tools/browser.py` | the tests (see below) |
| `web/tests/` | unit tests (`unit.js`, also runnable by hand at `tests/unit.html`) and the helpers the flow tests inject |

For testing, `index.html?speed=5` runs the animations faster, and `typling.force('night')` in the console sets the time of day.

## Tests

    python3 tools/test.py          # all: unit, art, flows (about 2 minutes)
    python3 tools/test.py unit     # or: art, flows

- **unit**: care (berries, the plate, how fast the bars run down, sulking), lessons (weak keys and pairs, unlocking,
  growth marks), every species at every stage and pose, random creatures, every home at every time of day (the same
  seed always paints the same home, two seeds differ, no holes).
- **art**: `check.html` over every art file: missing parts, unknown colours, parts running off the buffer.
- **flows**: the real game, played by a script in a fresh page each: a new player hatching an egg into its species and
  home, lessons that earn or miss a berry or fill the plate, a calm round, all six games, the player and egg screens without
  a scene, delete and start over, no word jumping lines, the helper keyboard and hands.

A flow also fails on any page or console error. New features add their tests here.

## Adding a species

1. Create `web/art/<name>.txt`: `head`, `stand` and `sit` for stages 1 to 5, its ears and tails in sizes T S M L, and wings if it has them. Whatever is missing is borrowed from `critter.txt`. Optional: `collar.front.N` and `collar.side.N`, a layer under the chin; a collar is never borrowed from the critter. In the species entry: `shell: true` draws the tail over the head when seen from behind, `biped: true` draws one near and one far leg, `legless: true` says its legs are empty on purpose, `avoid: { part: [palettes] }` keeps new eggs off those pairs, `grow` picks the ears or tail a stage wears and `ear2` adds a second pair (see above).
2. Register it in `SPECIES` in `web/js/creature.js`.
3. Open `check.html`, then `viewer.html`.

Grid format: `@name ox,oy anchor=x,y`, then rows. `mirror` draws the left half only. Letters: `o` outline, `s b l h` fur from shade to highlight, `c d w` belly, `p q` inner ear, `m M n` markings, `k` eye, `i j` iris, `W` glint.

## Licence and credits

Code and art: MIT (see `LICENSE`). Fonts: Silkscreen and JetBrains Mono, both under the SIL Open Font License (texts in `web/fonts/`).

Made by Adair, with Claude Code.
