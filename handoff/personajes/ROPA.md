# Garment files: assets/ropa/<name>.glb

Agreed between sastre (makes them) and cuerpos (moves them), 28 December 2026. It replaces what PLAN_REAL.md says about `nudos`, `hilos` and `fijos`: those are not in the files. `js/tela.js` cuts the knots itself from the mesh (150 on a PC, 45 on a phone, one simulation for all levels).

Rest pose, joint names and metres of `base.md`.

1. One skinned mesh per garment (cassock, shoulder cape, long cape, sash). `JOINTS_0`/`WEIGHTS_0` only, four influences, for every vertex, as if the cloth were held by the body: a skirt hangs from Pelvis, Thigh and Calf, blended smoothly across the middle; capes from Spine2, plus UpperArm where they lie over the arm. These weights serve the held part, people far away, and as the place the cloth may not stray far from.
2. Vertex colour: r = looseness, exactly 0 on the fixed lines (cassock at and above the sash, cape under the collar and clasp, sash down to its knot), rising smoothly to 1 within 15 to 25 cm below. g = shade of the folds (AO). b = which fabric: `floor(b * 255 / 16)` is the place in the list `telas` of the mesh.
3. `extras` on each mesh (in three.js: `mesh.userData`): `telas: [{ tela: 'pano', color: '6d1013' }, ...]`, fabric by its name in `telas/telas.json` and colour in sRGB, and `{ clase: 'falda' | 'capa' | 'esclavina' | 'cinta', orden: 0, 1, 2... }`, from the inside out. `falda`: the legs stay inside it. A higher `orden` is kept outside the lower ones. Ortiz: 0 cassock, 1 sash, 2 long cape, 3 shoulder cape. `tela: 'metal'` (the clasp) is not a fabric of `telas.json`: plain metal of that colour, no weave.
4. Colliders are capsules by joint name (Thigh, Calf, Foot, UpperArm, Forearm, Hand, L and R; Pelvis to Spine2; the shoulder line). Only for something bulky (buckle, scabbard): `choques: [[joint, [x,y,z], [x,y,z], radius], ...]`, rest pose, metres.
5. Single sheets, no thickness: both faces are drawn. The hem is turned in 1 cm and its stitched line is in the normals. No lid closing a skirt from below, no second inner skin.
6. Levels of detail are separate meshes `<garment>_1`, `<garment>_2` with the same rest shape.
7. Draped with the arms of the rest pose, but cut with the width for arms down. A cape may also bring its shape with the arms down, as a morph target `brazos_abajo` (optional).

Phones: `assets/ropa/movil/<name>.glb` holds only the levels `_1` and `_2` and a picture of 1024 without AO (use the vertex colour).

Which way the fabric's normals go: UV1 has x across the cloth and y along the thread, upwards, so `getTangentFrame(-vViewPosition, normal, uv1)` serves as it is; pieces may lie turned in UV0. `tests/ropa.html` shows a file that way, bends its bones and paints its vertex colours.

From PLAN_REAL.md, still in force: UV0 = the baked picture, UV1 = the flat pattern in metres; pictures are the normal of the folds and AO only, WebP, no colour and no light in them; budgets.

# Who wears what: assets/ropa/lista.json

`"<kind>": ["<garment>", ["<garment>", ["<colour of the first fabric>", ...]], ...]`, from the inside out. The kind is the one of `js/people.js`; `<kind>+` is worn by those with a stout body, `folkfraile` by whoever of the People of Below got the friar's habit. A part of the old dress gives way when `K.ropa.has('<part>')`, where the part is the name of the garment without the person (`capa`, `abrigo`, `faja`...), or the whole name when it has no second word.

Three more keys, for what a file does not say itself:

- `mangas: { "<garment>": k }`: sleeves are drawn in towards the arm, 0 as sewn, 1 close to it.
- `manda: { "<garment>": zone }`: many layers sewn together follow the layer of that fabric zone, and have no knots of their own.
- `tapa: { "<garment>": ["Thigh", "Calf", ...] }`: the body is not drawn on these bones while the garment is worn. A garment may bring the same list in its extras, and `cortada: true` when what other garments hide was already cut away in the file.
