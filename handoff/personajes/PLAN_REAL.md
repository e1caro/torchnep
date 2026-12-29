# People as current games make them (28 December, evening)

The player, translated: "make the characters quite a lot better, clothes that flow more, 3D models better made, they look like an old game; find out how new games make their characters look real and apply it; download repositories or tools for designing characters and 3D modelling for it". This comes before any other work on people.

## What gives us away (seen in the tests page, high quality)
1. **Clothes** are shells cut in code: folds are regular sine waves, no gravity, no pull at elbow, waist or shoulder, no thickness, no hems or seams, one flat colour without a weave. Capes look like plastic, shoulders like boxes, a sash floats like a tyre. This is the worst of the three.
2. **Light and material**: skin without scattering, cloth without fuzz, no shading where cloth meets skin (collar, belt, under a cape), so everything looks cut out.
3. **Heads** are deformed old meshes (Rocketbox) with shading painted in the picture.

## How current games do it, and what we take
| Piece | In studios | Here |
|---|---|---|
| Clothes | flat patterns sewn and dropped on the body in Marvelous Designer, sculpted detail, baked to a light mesh | patterns with GarmentCode or our own, sewn and simulated on the graphics card (NVIDIA Warp / Newton) or in Blender, baked to a light mesh in Blender |
| Movement | skinning for what is tight, cloth simulation for what is loose, wrinkles that appear with the pose | skinning, plus **knots of cloth simulated in JavaScript (XPBD) that act as extra bones**, plus a second normal map blended in by the bend of elbow, knee and waist |
| Fabric | scanned cloth as a small repeated detail over the baked folds, with sheen | scans of Poly Haven and ambientCG (CC0) as detail, sheen in the shader |
| Faces | scans on one common mesh, with FACS expressions, real eyeball, wet line, lashes | ICT-FaceKit: statistics of real scans on one mesh, 53 expressions, eyes, teeth, lashes |
| Skin | diffusion of light, two speculars, pores | pre-integrated scattering by curvature, two lobes, pores as detail, in the shader of js/people.js |

## Who does what
- **sastre** (branch llavise-sastre): makes the garments as files (tools/sastre, assets/ropa). First Ortiz and Espe.
- **cuerpos** (llavise-cuerpos): puts them on in the game, and js/tela.js, the loose cloth that moves. Skeleton facts and rest bodies: `C:\Users\javic\Apps\llavise-tools\out\cuerpos\base.md` and `base\`.
- **caras** (llavise-caras): the heads. First Espe and Ortiz.
- **piel** (llavise-piel): the shaders of skin, eyes, cloth and hair, and the light on people.
- **barbas** (llavise-barbas): hats, beards and hair.
Order of the cast: Espe, Ortiz and his officers, Madeja, Don Juan, Remedios, Paqui, Candao, Maese Pérez, the rest with a name, then the street (garments shared by many, one drape per body type).

## The garment file (agreed between sastre and cuerpos)
`assets/ropa/<name>.glb`, one skinned mesh per garment over the game's own skeleton (same joint names, rest pose of base.md), metres.
- UV0 = the baked picture of this garment, UV1 = the pattern laid flat **in metres**, so that the scanned weave runs along the thread and turns at the seams.
- Vertex colour: r = how loose (0 tight, 1 free), g = shade of the folds (AO), b = which fabric of the garment.
- Loose parts also carry the knots of the cloth: extras `{ nudos: [[x,y,z],...], hilos: [[a,b],...], fijos: [[i, joint],...] }`, and weights to the four nearest knots.
- Pictures: normal of the folds and AO only (no colour baked in, no light painted in), WebP. Colour and trim are data.
- Real thickness where an edge is seen: hem, cuff, collar, front opening. Seams, topstitching, buttons and buttonholes are modelled or baked, never drawn as lines.
Budget for one dressed person: PC near 20-35k triangles, middle 8k, far 2k, pictures 2048; phone 4-6k near, 1.5k far, pictures 1024 or 512, at most 350 KB. Cloth that moves: 150 knots on a PC, 45 on a phone, and only the 6 nearest people (phone: 3).

## Downloads
The player asked for these tools. Allowed: GarmentCode (MIT), Warp and Newton (Apache 2.0), ICT-FaceKit (MIT), MHR (Apache 2.0), the Python packages they need, and pictures from polyhaven.com and ambientcg.com (CC0). Anything else: ask the main session with name, source, size and licence.
The repository is PUBLIC: only what may be handed on goes in. No MetaHuman, SMPL, FLAME, Hunyuan3D, FaceScape, no scans of a known person. Each download in its own new folder under `~/llavise-taller` (WSL on the desktop) or `C:\Users\javic\Apps\llavise-taller`; programs in their own virtual environment (`uv`), nothing installed system wide. Read the licence file before use. Licence texts go to `llavise/vendor/licencias/`, credit lines to `js/chapters/ch12b.js`.

## When is a person finished
Pictures of the same person before and after, same light: whole body from the front, side and back at 3 m; bust at 1 m; walking, four frames; in their chapter. Honest questions: do the folds start where the cloth is held and fall by weight? Can you tell wool from linen from leather? Is there shade under collar, belt and cape? Does anything float, cut in or shine like plastic? Would you take it for a game of this decade?
Then: bots of the chapters without errors, frame time on the desktop at 1920x1080 high not more than 2 ms worse with six people near, phone set inside its budget. Old garments stay as a fallback until every one is replaced.
