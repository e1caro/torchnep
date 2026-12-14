# Card illustrations

The game draws every card itself, but any card can carry a real illustration: put an image named after the card's id
in `sealfall/art/` and it replaces the drawing everywhere (hand, board, card viewer, gallery).

    sealfall/art/ch_vael.png      (also .jpg or .webp)

- **Shape:** portrait, 5:7 (for example 1000 x 1400). Other shapes are cropped to fit, keeping the top.
- **Framing:** the face in the upper half and nothing important in the bottom third: the name and rules text cover it
  on the large card, and the small card on the board shows only the top.
- **No text, border, frame, logo or watermark** in the image: the game adds the frame, name and numbers.
- The gallery (title screen > Card gallery) says how many cards are using illustration files.

To make them, paste the style block and then one card's line into an image generator. Generate the three Champions
first and, if the tool takes reference images, reuse one of them as the style reference for the rest so the set looks
like one artist drew it.

## Style block (put it before every prompt)

> Beautiful detailed anime illustration, storybook fantasy, elegant fine black ink line art with delicate hatching
> on clothes and hair, soft watercolour colouring in full rich colour, large expressive anime eyes, a well drawn
> face and hands, ornate flowing costume with fine patterns, dynamic pose, one single character filling the upper
> two thirds of the picture with the face in the upper half, detailed atmospheric background in the faction colours,
> warm paper tone, high quality manga cover art, vertical 5:7 composition, original design, no text, no border,
> no frame, no logo, no watermark, no signature.

## Rite style block (for the rows that start with "No character portrait:": creatures and rites)

> Beautiful detailed anime fantasy illustration, storybook fantasy, elegant fine black ink line art with delicate
> hatching, soft watercolour colouring in full rich colour, one single creature or object drawn large and filling
> the upper two thirds of the picture, clear simple silhouette, detailed atmospheric background in the faction
> colours, warm paper tone, high quality manga cover art, vertical 5:7 composition, original design, not a human,
> no person, no girl, no human face, no text, no border, no frame, no logo, no watermark, no signature.

Faction backgrounds: **Cinder Vanguard** = forge glow, embers, warm vermilion and orange. **Verdant Circle** = sunlit
forest, drifting leaves, green and gold. **Glass Tide** = sea and sky, glassy waves and bubbles, blue and teal. **Umbral Court** = violet
dusk, candle flames and moths, purple and grey.

Each card is painted twice: try 1 is the card's picture, try 2 is its alternate art (`art/<id>_alt.jpg`).

## Cinder Vanguard

| id | card | prompt |
|---|---|---|
| `ch_vael` | Vael, the Kilnheart (Champion) | Heroic human knight-commander of a forge army, weathered face with a scar, short flame-red hair, blackened plate armour glowing orange at the seams, a burning greatsword resting on the shoulder, confident stare. |
| `c_pup` | Pip, Ash Runner | No character portrait: Close-up of a small ember hound puppy filling most of the picture, a body of dark grey rock with bright orange fire glowing in the cracks, big bright orange eyes, a happy open mouth, running forward with sparks trailing behind. |
| `c_imp` | Flick, Spark Imp | No character portrait: Close-up of a small round mischievous fire imp creature filling most of the picture, bright orange body with a cheeky grin, big round eyes, two tiny horns and a flame for a tail, leaping forward with its arms spread. |
| `c_fox` | Kessa, Quickflame | No character portrait: A sleek fire fox spirit with three tails of living flame, leaping forward, fur of orange and gold fire. |
| `c_tort` | Brom, Slag Shield | No character portrait: A huge armoured tortoise with a shell of cooled slag and glowing lava veins, standing firm like a wall, steam rising. |
| `c_sprite` | Tani, Kiln Dancer | A fire salamander dancer, humanoid lizard with red scales and a crest of flame, spinning with ribbons of fire. |
| `c_rat` | Fuse, the Sapper | A cunning goblin sapper in soot-stained leather with goggles, holding a lit bomb with a sparking fuse, wicked grin. |
| `c_ram` | Garran, Anvilhorn | No character portrait: A massive war ram beast with horns of black iron shaped like anvils, charging, embers flying from its hooves. |
| `c_drake` | Ryze, Pyre Lancer | An armoured knight riding a red winged dragon with horns, scales and a long tail in flight, long burning lance pointed forward, wings spread. |
| `c_colossus` | Ignar, the Colossus | No character portrait: Close-up of a towering magma giant seen from the chest up, a huge body of cracked black stone with bright glowing orange lava in every crack, a broad craggy face with two burning yellow eyes and a jaw of molten rock, one enormous fist raised, lit strongly from below so every detail of the face and body is clearly visible. |
| `c_brand` | Sera, Brandbearer | A human war priestess in red and bronze armour raising a burning war banner, hair blown by hot wind. |
| `c_thrower` | Hask, Emberthrower | A hulking ogre in scorched iron armour hurling a ball of fire, burning brazier strapped to its back. |
| `c_shimmer` | Heat Shimmer | No character portrait: a round bronze shield held up inside rippling waves of heat, the air bending like glass, sparks drifting. |
| `c_scorch` | Scorch | No character portrait: a column of white-orange fire striking the ground and bursting outward, scorched earth. |
| `c_drums` | War Drums | No character portrait: two great war drums of hide and black iron with fire burning around them, drumsticks in mid-strike, shockwaves in the air. |
| `c_volley` | Flare Volley | No character portrait: a volley of burning arrows arcing across a red night sky toward the viewer, trails of fire. |

## Verdant Circle

| id | card | prompt |
|---|---|---|
| `ch_oma` | Oma, Deeproot Sage (Champion) | Heroic elf druid elder woman with long green-silver hair, crown of antlers and leaves, robe of bark and moss, staff of a living branch with a glowing green crystal, calm powerful gaze. |
| `g_mite` | Nib, Moss Scout | No character portrait: A tiny forest sprite of moss and twigs with a leaf cap and big glowing green eyes, peeking over a mushroom. |
| `g_sprout` | Burr, Thorn Sprout | No character portrait: Close-up of a small brave plant creature filling most of the picture, a round green bulb body with big round eyes, a determined little face, stubby legs, a ring of thorns around its head like a mane, holding one big leaf in front of it like a shield. |
| `g_guard` | Thorne, Bramble Guard | A knight made of woven brambles and thorns holding a round wooden shield, green light glowing inside the helmet. |
| `g_seed` | Mila, Seedkeeper | A gentle dryad with bark skin and flowers in her hair, cupping a glowing seed in her hands. |
| `g_boar` | Dorn, Stonehide | No character portrait: A great forest boar with a hide of mossy stone plates and long tusks, snorting, ready to charge. |
| `g_stag` | Elowen, Lanternhorn | No character portrait: A majestic white stag with glowing lanterns of fireflies hanging from its huge antlers, standing in mist. |
| `g_ent` | Bael, Rootwall | No character portrait: Close-up of a broad treant filling the picture, an ancient walking oak with a clear wise bearded face in the bark, two glowing green eyes, thick arms like roots spread wide to block the way, a crown of leafy branches. |
| `g_elder` | Mossback, the Elder | No character portrait: An immense ancient dragon-turtle with a forest growing on its shell, wise old eyes, moss hanging from its jaw. |
| `g_titan` | Yggra, Worldroot Titan | No character portrait: A colossal titan made of a whole living tree, crown of branches in the clouds, roots as legs, glowing green heart in its chest. |
| `g_archer` | Wren, Thicket Archer | A hooded elf ranger with a longbow of living wood, drawing an arrow tipped with green light, leaves in the cloak. |
| `g_warden` | Hollis, Grovewarden | No character portrait: A huge bear with moss-covered fur and wooden armour plates, standing on its hind legs, guardian of the grove. |
| `g_bark` | Barkskin | No character portrait: Close-up of a large round wooden shield growing out of living tree bark, thick ridged bark with fresh leaves sprouting from its rim, green magic runes glowing in the grooves. |
| `g_tangle` | Entangle | No character portrait: thick thorned vines bursting from the ground and wrapping tight around a sword and shield. |
| `g_surge` | Verdant Surge | No character portrait: a wave of green energy with leaves and flowers bursting upward from the forest floor. |
| `g_spring` | Second Spring | No character portrait: a dead tree stump with one bright new sprout glowing in a ray of golden light, petals falling. |

## Glass Tide

| id | card | prompt |
|---|---|---|
| `ch_seren` | Seren, Glasstide Oracle (Champion) | Heroic sea sorceress, a human woman with long dark blue hair and pale skin, silver and pearl armour over flowing robes, holding a crystal orb with a swirling sea inside, calm piercing eyes. |
| `t_minnow` | Finn, Drift Diver | A young merfolk scout with blue fins and a small coral spear, swimming upward through shafts of light. |
| `t_gull` | Pell, Gull Courier | No character portrait: A white sea gull with a silver message tube on its leg, flying over waves, wings wide. |
| `t_fry` | Skim, Mist Fry | No character portrait: Close-up of a silver flying fish filling most of the picture, large round eye, wide glassy wing fins spread open like a dragonfly, leaping high out of a wave in a burst of mist and droplets. |
| `t_seer` | Lune, Pool Seer | A hooded merfolk mystic with pale scales looking into a floating sphere of water that shows visions. |
| `t_crab` | Carro, Reef Sentinel | No character portrait: A giant armoured crab with a shell of coral and barnacles, one huge claw raised like a shield. |
| `t_heron` | Sable, Glassfeather | No character portrait: A tall elegant heron with feathers of translucent glass, wings spread, standing in shallow moonlit water. |
| `t_newt` | Nix, Wavecaller | A naga sea witch with a serpent tail and coral crown, raising both hands to lift a wave. |
| `t_turtle` | Oro, Tidewall | No character portrait: Close-up of an enormous sea turtle filling the picture, a wise old face with a beak, front flippers raised, a fortress wall of stone and coral with small towers built on its shell, rising from the surf. |
| `t_eel` | Morrow, Undertow | No character portrait: A monstrous deep-sea eel with glowing blue stripes and rows of teeth, coiling through dark water. |
| `t_ray` | Kael, Stormray | No character portrait: Close-up of a giant manta ray seen from below and filling the picture, pale belly with spots, wide wings spread from edge to edge, blue lightning crackling along its wings, storm clouds behind. |
| `t_levi` | Levia, Abyss Empress | No character portrait: Close-up of the head and long neck of a colossal sea serpent leviathan filling the picture, shining blue and teal scales, a crown of horns, glowing golden eyes, open jaws with fangs, towering above a tiny ship on the waves. |
| `t_veil` | Mist Veil | No character portrait: A round shield made of swirling silver mist and water droplets floating above calm water, soft glowing rim, curtains of pale mist drifting around it. |
| `t_rip` | Riptide | No character portrait: a violent spiral current in the sea pulling a broken spear and helmet into the deep. |
| `t_insight` | Deep Insight | No character portrait: an open giant clam shell with a glowing pearl that shows a starry sky inside it, deep under water. |
| `t_maelstrom` | Maelstrom | No character portrait: a gigantic whirlpool in a stormy sea seen from above, lightning striking its centre. |

## Umbral Court

| id | card | prompt |
|---|---|---|
| `ch_vesper` | Vesper, the Hollow Regent (Champion) | Heroic undead queen regent, pale gaunt beautiful woman with long black hair, crown of black iron thorns, dark violet royal armour and tattered cloak, holding a sceptre with a cold violet flame, hollow glowing eyes. |
| `d_moth` | Mote, Moth Page | No character portrait: A small moth-winged imp servant with large dark eyes carrying a tiny lantern, dusty grey wings. |
| `d_wisp` | Lira, Candle Wisp | No character portrait: A floating ghost flame shaped like a small sad face above a melting candle, violet fire. |
| `d_shade` | Gloam, Shade Usher | No character portrait: Close-up of a small shadow spirit creature filling most of the picture, shaped like a soft grey-violet hooded cloak with a clear cute face, two big pale round eyes, small hands holding a tiny glowing violet lantern, rising from the ground. |
| `d_thief` | Sly, Lantern Thief | A hooded goblin rogue in black leather sneaking with a stolen glowing lantern, dagger in the other hand. |
| `d_guard` | Morrin, Grave Warden | A skeleton knight in rusted heavy armour with a tower shield made from a gravestone. |
| `d_mourner` | Isolde, Veiled Mourner | A ghostly woman in a long black veil floating above the ground, bony hands, violet tears of light. |
| `d_digger` | Crook, Bone Gardener | A hunched ghoul gravedigger with a shovel, skulls and bones growing like flowers around its feet. |
| `d_fencer` | Raze, Dusk Fencer | A vampire duelist in a dark elegant coat lunging with a thin rapier, red eyes, cloak like bat wings. |
| `d_bat` | Vex, Nightwing | No character portrait: A giant monstrous bat with torn wings and fangs swooping down from a violet moonless sky. |
| `d_banshee` | Sorrow, the Wailing | A screaming banshee spirit with long white hair streaming upward, open mouth, spectral robes dissolving into mist. |
| `d_reaper` | Mordane, the Unburied | A towering lich in a crown and rotting royal armour rising from an open grave, huge scythe, violet fire in the skull. |
| `d_shroud` | Shroud | No character portrait: A flowing grey and violet cloak floating in the air in the shape of a protecting arch, its folds clearly drawn and embroidered with silver moth patterns, soft violet light glowing under it. |
| `d_snuff` | Snuff Out | No character portrait: two skeletal fingers pinching out a candle flame, a thin trail of violet smoke rising. |
| `d_requiem` | Requiem | No character portrait: a great cracked bronze funeral bell ringing above rows of old graves, pale spirits rising from the ground. |
| `d_terror` | Night Terror | No character portrait: a huge shadow with many pale eyes and long claws spreading across a bedroom wall of an old castle. |
