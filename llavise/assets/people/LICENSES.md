# People: sources and licences

| What | Source | Licence |
| --- | --- | --- |
| Every head, body and garment (`h_*.glb`, `b_*.glb`, `a_*.glb`), the skeletons (`rigs.json`) and the motion clips (`anims_*.glb`) | Microsoft Rocketbox avatar library, https://github.com/microsoft/Microsoft-Rocketbox | MIT, Copyright (c) 2020 Microsoft |
| The glTF conversion they were taken from | rocketbox-threejs v0.3.0, https://github.com/ch-bas/rocketbox-threejs (converted avatars released under the Rocketbox licence; its own code, not used here, is MIT) | MIT |
| The new clips (`moves_*.glb`, `moves.json`) | made for this game in Blender with `tools/anim/`; hips, trunk and arms of the gaits mix the Rocketbox walk with cycles from Gait Motion, https://github.com/na-bey/gait-motion (unchanged copy with its notice in `tools/anim/gait_motion/`) | MIT (both) |
| The captured walks, runs, starts, stops and turns (`marcha.bin`), from Rocketbox | Microsoft Rocketbox avatar library, animations, https://github.com/microsoft/Microsoft-Rocketbox | MIT, Copyright (c) 2020 Microsoft (`vendor/licencias/Microsoft-Rocketbox-LICENSE.txt`) |
| The other captured walks in `marcha.bin` | The 100STYLE Dataset - Ian Mason, https://zenodo.org/records/8127870. Changed: cut, thinned and put on another skeleton with `tools/anim/capturas.py` | CC BY 4.0 (`vendor/licencias/100STYLE.txt`) |
| How they are searched and joined (`js/marcha.js`, `js/motor.js`) | port of parts of Motion-Matching by Daniel Holden, https://github.com/orangeduck/Motion-Matching (code only) | MIT (`vendor/licencias/Motion-Matching-LICENSE.txt`) |
| The hands of everybody (`manos.bin`, `mano_*.webp`) | the left hand of MHR, Momentum Human Rig, https://github.com/facebookresearch/MHR, release 1.2.2. Changed: fitted to these skeletons, cut, carved into eleven kinds of hand and painted (`tools/manos/`) | Apache 2.0, Copyright (c) Meta Platforms, Inc. and affiliates (`vendor/licencias/MHR-LICENSE.txt`) |
| `vendor/three-addons/` (GLTFLoader, BufferGeometryUtils) | three.js 0.180.0, https://www.npmjs.com/package/three | MIT, Copyright (c) 2010-2025 three.js authors |
| `vendor/three-addons/libs/meshopt_decoder.module.js` | meshoptimizer, https://github.com/zeux/meshoptimizer (copy shipped with three.js) | MIT, Copyright (c) 2016-2024 Arseny Kapoulkine |

Changes made for Llavisé: heads and bodies separated and recombined, textures recoloured, aged, soiled and resized, coats and the
hooded mantle lengthened and refitted, a beard added, garments of several centuries recut from them, face shapes reduced to 15, clips reduced to 7 per skeleton, skin weights softened at the armpits and in the skirts (`tools/anim/weights.mjs`).
Hats, tools, lamps, badges and every other prop, and their painted atlas, are made in code in `js/people.js`; no outside source.
Not affiliated with or endorsed by Microsoft.

## MIT License (Microsoft Rocketbox)

Copyright (c) 2020 Microsoft

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
