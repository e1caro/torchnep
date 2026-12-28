# How the people move

Headless Blender scripts that make the clips in `assets/people/moves_f.glb`, `moves_m.glb` and `moves.json`. Every body with that skeleton shares them.

## Running it on Windows

1. Install Blender (made with 5.3.1; it uses the action API of Blender 5) from blender.org and Node 20 or later. Blender brings its own Python and numpy.
2. In PowerShell, from this folder:

```
npm install --no-save @gltf-transform/core @gltf-transform/extensions meshoptimizer playwright
npx playwright install chromium
$BL = "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe"     # wherever it is
$W  = "$env:TEMP\llavise-anim"

node prep.mjs $W\data                                                          # unpack captured clips and some bodies, which Blender cannot read
& $BL -b --factory-startup -P run.py -- gm.py $W\data\gm                       # Gait Motion: one cycle per kind of walker. The gm folder must not exist yet
& $BL -b --factory-startup -P run.py -- build.py $W\data $W\out --sheet        # build, measure, contact sheets, cast_f.blend and cast_m.blend to open by hand
node pack.mjs $W\out                                                           # write assets/people/moves_*
& $BL -b --factory-startup -P run.py -- deform.py $W\data $W\out b_sotana      # where cloth tears or stretches through the clips
```

Delete `node_modules` and `package*.json` from this folder before committing. Without an installed Blender, `pip install bpy` on Python 3.13 also works, and then each script runs directly: `python build.py ...`.

The running game, with the game served on 8801 from `llavise/`:

```
$env:PLAYWRIGHT = "playwright"
node probe.mjs http://localhost:8801/tests/people.html espe,maese                # foot sliding, knee pops, cost per person
node film.mjs jobs.json sheet.png                                              # contact sheet of the cast as the game moves it
```

`$env:OLD = "path\to\another\people.js"` makes `probe.mjs` measure that version instead, for a before and after.

| File | What it holds |
| --- | --- |
| `gait.py` | the gaits as one table (`GAITS`: speed, period, share of the cycle on the ground, stoop, lift...). Feet are placed first, legs solved to them |
| `acts.py` | gestures, reactions, kneeling, falling, guard and lunge (`TAKES`), as key poses |
| `gm.py`, `bvh.py` | drive Gait Motion and carry its hips, trunk and arms over to our skeleton |
| `rig.py`, `stage.py`, `measure.py` | skeleton maths, the Blender scene, the numbers |
| `run.py` | lets an installed Blender run these scripts |
| `film.mjs`, `probe.mjs` | look at and measure the game itself |
| `weights.mjs` | softens skin weights. **Run once per body**: running it on its own output softens again |

To add a gesture: a `take` in `acts.py`, build, pack, then `person.act('name')` or `actor.setPose('name')`. To give someone another walk: `WALKS` in `js/people.js`.

Gait times run from 0 to 1 (left heel to left heel), so any two gaits mix by phase; acts are in seconds.

`gait_motion/` holds unchanged copies of `gait.py` and `generate.py` from [Gait Motion](https://github.com/na-bey/gait-motion) (commit 2f1475b, MIT), with its licence beside them; nothing else needs fetching. The checks through whole actions follow the method of Conceptual Smooth Rigging (gokayfem); nothing was copied from it.
