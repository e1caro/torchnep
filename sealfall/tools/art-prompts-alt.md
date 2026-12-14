# Alternate art prompts (soft storybook style)

Same cards as `ART_PROMPTS.md`, painted in a second style for alternate art:

    venv\Scripts\python scripts\stills.py <this file> OUT --seeds 1 --only <ids>

then `python tools/pick-art.py STILLS --alt-from OUT`.

## Style block (put it before every prompt)

> Soft storybook fantasy anime illustration, elegant thin delicate line art, gentle faces with large soft expressive
> eyes, a well drawn face and hands, graceful proportions, flowing cloaks and layered robes with fine trim, warm muted
> palette of cream, soft gold, dusty teal, sage green and rose with accents in the faction colours, soft
> watercolour-like shading with gentle gradients, warm golden light, whimsical magical atmosphere, one single
> character filling the upper two thirds of the picture with the face in the upper half, detailed cosy painted
> background, full colour, vertical 5:7 composition, original design, no text, no border, no frame, no logo,
> no watermark, no signature.

## Rite style block (for the rows that start with "No character portrait:": creatures and rites)

> Soft storybook fantasy anime illustration, elegant thin delicate line art, warm muted palette of cream, soft gold,
> dusty teal, sage green and rose with accents in the faction colours, soft watercolour-like shading, warm golden
> light, one single creature or object drawn large and filling the upper two thirds of the picture, detailed cosy
> painted background, full colour, vertical 5:7 composition, original design, not a human, no person, no girl,
> no human face, no text, no border, no frame, no logo, no watermark, no signature.

Faction backgrounds: **Cinder Vanguard** = forge glow, embers, warm vermilion and orange. **Verdant Circle** = sunlit
forest, drifting leaves, green and gold. **Glass Tide** = sea and sky, glassy waves and bubbles, blue and teal. **Umbral Court** = violet
dusk, candle flames and moths, purple and grey.

Each card is painted twice: try 1 is the card's picture, try 2 is its alternate art (`art/<id>_alt.jpg`).

## Cinder Vanguard

| id | card | prompt |
|---|---|---|
| `ch_vael` | Vael, the Kilnheart (Champion) | Heroic human knight-commander of a forge army, weathered face with a scar, short flame-red hair, blackened plate armour glowing orange at the seams, a burning greatsword resting on the shoulder, confident stare. |
| `c_pup` | Pip, Ash Runner | No character portrait: A small ember hound made of cracked black rock with fire glowing in the cracks, running, bright orange eyes, sparks trailing behind. |
| `c_imp` | Flick, Spark Imp | No character portrait: A tiny mischievous fire imp creature with a round body of glowing coals, small horns and a flame for a tail, jumping out from behind a shield. |
| `c_fox` | Kessa, Quickflame | No character portrait: A sleek fire fox spirit with three tails of living flame, leaping forward, fur of orange and gold fire. |
| `c_tort` | Brom, Slag Shield | No character portrait: A huge armoured tortoise with a shell of cooled slag and glowing lava veins, standing firm like a wall, steam rising. |
| `c_sprite` | Tani, Kiln Dancer | A fire salamander dancer, humanoid lizard with red scales and a crest of flame, spinning with ribbons of fire. |
| `c_rat` | Fuse, the Sapper | A cunning goblin sapper in soot-stained leather with goggles, holding a lit bomb with a sparking fuse, wicked grin. |
| `c_ram` | Garran, Anvilhorn | No character portrait: A massive war ram beast with horns of black iron shaped like anvils, charging, embers flying from its hooves. |
| `c_drake` | Ryze, Pyre Lancer | An armoured knight riding a red winged dragon with horns, scales and a long tail in flight, long burning lance pointed forward, wings spread. |
| `c_colossus` | Ignar, the Colossus | No character portrait: A towering magma giant of black stone and molten lava, burning eyes, one fist raised above a tiny battlefield. |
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
| `g_sprout` | Burr, Thorn Sprout | No character portrait: A small brave seedling creature with a round green body, stubby legs and a ring of thorns, holding one big leaf in front of it like a shield. |
| `g_guard` | Thorne, Bramble Guard | A knight made of woven brambles and thorns holding a round wooden shield, green light glowing inside the helmet. |
| `g_seed` | Mila, Seedkeeper | A gentle dryad with bark skin and flowers in her hair, cupping a glowing seed in her hands. |
| `g_boar` | Dorn, Stonehide | No character portrait: A great forest boar with a hide of mossy stone plates and long tusks, snorting, ready to charge. |
| `g_stag` | Elowen, Lanternhorn | No character portrait: A majestic white stag with glowing lanterns of fireflies hanging from its huge antlers, standing in mist. |
| `g_ent` | Bael, Rootwall | No character portrait: A broad treant, an ancient walking oak with a bearded face of bark and arms like roots, blocking the way. |
| `g_elder` | Mossback, the Elder | No character portrait: An immense ancient dragon-turtle with a forest growing on its shell, wise old eyes, moss hanging from its jaw. |
| `g_titan` | Yggra, Worldroot Titan | No character portrait: A colossal titan made of a whole living tree, crown of branches in the clouds, roots as legs, glowing green heart in its chest. |
| `g_archer` | Wren, Thicket Archer | A hooded elf ranger with a longbow of living wood, drawing an arrow tipped with green light, leaves in the cloak. |
| `g_warden` | Hollis, Grovewarden | No character portrait: A huge bear with moss-covered fur and wooden armour plates, standing on its hind legs, guardian of the grove. |
| `g_bark` | Barkskin | No character portrait: an arm and shoulder covered by thick growing tree bark armour, green magic runes glowing in the grooves. |
| `g_tangle` | Entangle | No character portrait: thick thorned vines bursting from the ground and wrapping tight around a sword and shield. |
| `g_surge` | Verdant Surge | No character portrait: a wave of green energy with leaves and flowers bursting upward from the forest floor. |
| `g_spring` | Second Spring | No character portrait: a dead tree stump with one bright new sprout glowing in a ray of golden light, petals falling. |

## Glass Tide

| id | card | prompt |
|---|---|---|
| `ch_seren` | Seren, Glasstide Oracle (Champion) | Heroic sea sorceress, a human woman with long dark blue hair and pale skin, silver and pearl armour over flowing robes, holding a crystal orb with a swirling sea inside, calm piercing eyes. |
| `t_minnow` | Finn, Drift Diver | A young merfolk scout with blue fins and a small coral spear, swimming upward through shafts of light. |
| `t_gull` | Pell, Gull Courier | No character portrait: A white sea gull with a silver message tube on its leg, flying over waves, wings wide. |
| `t_fry` | Skim, Mist Fry | No character portrait: A small silver flying fish with wide glassy wing fins leaping out of a wave in a burst of mist and droplets. |
| `t_seer` | Lune, Pool Seer | A hooded merfolk mystic with pale scales looking into a floating sphere of water that shows visions. |
| `t_crab` | Carro, Reef Sentinel | No character portrait: A giant armoured crab with a shell of coral and barnacles, one huge claw raised like a shield. |
| `t_heron` | Sable, Glassfeather | No character portrait: A tall elegant heron with feathers of translucent glass, wings spread, standing in shallow moonlit water. |
| `t_newt` | Nix, Wavecaller | A naga sea witch with a serpent tail and coral crown, raising both hands to lift a wave. |
| `t_turtle` | Oro, Tidewall | No character portrait: An enormous sea turtle with a fortress wall of stone and coral built on its shell, rising from the surf. |
| `t_eel` | Morrow, Undertow | No character portrait: A monstrous deep-sea eel with glowing blue stripes and rows of teeth, coiling through dark water. |
| `t_ray` | Kael, Stormray | No character portrait: A giant manta ray flying above the sea with lightning crackling along its wings, storm clouds behind. |
| `t_levi` | Levia, Abyss Empress | No character portrait: A colossal sea serpent leviathan with a crown of horns and glowing eyes, rising from the abyss above a tiny ship. |
| `t_veil` | Mist Veil | No character portrait: a thick curtain of silver mist over calm water hiding the dim shape of a shield. |
| `t_rip` | Riptide | No character portrait: a violent spiral current in the sea pulling a broken spear and helmet into the deep. |
| `t_insight` | Deep Insight | No character portrait: an open giant clam shell with a glowing pearl that shows a starry sky inside it, deep under water. |
| `t_maelstrom` | Maelstrom | No character portrait: a gigantic whirlpool in a stormy sea seen from above, lightning striking its centre. |

## Umbral Court

| id | card | prompt |
|---|---|---|
| `ch_vesper` | Vesper, the Hollow Regent (Champion) | Heroic undead queen regent, pale gaunt beautiful woman with long black hair, crown of black iron thorns, dark violet royal armour and tattered cloak, holding a sceptre with a cold violet flame, hollow glowing eyes. |
| `d_moth` | Mote, Moth Page | No character portrait: A small moth-winged imp servant with large dark eyes carrying a tiny lantern, dusty grey wings. |
| `d_wisp` | Lira, Candle Wisp | No character portrait: A floating ghost flame shaped like a small sad face above a melting candle, violet fire. |
| `d_shade` | Gloam, Shade Usher | No character portrait: A small shadow spirit creature shaped like a cloak with two pale round eyes, rising from the ground holding a tiny violet lantern. |
| `d_thief` | Sly, Lantern Thief | A hooded goblin rogue in black leather sneaking with a stolen glowing lantern, dagger in the other hand. |
| `d_guard` | Morrin, Grave Warden | A skeleton knight in rusted heavy armour with a tower shield made from a gravestone. |
| `d_mourner` | Isolde, Veiled Mourner | A ghostly woman in a long black veil floating above the ground, bony hands, violet tears of light. |
| `d_digger` | Crook, Bone Gardener | A hunched ghoul gravedigger with a shovel, skulls and bones growing like flowers around its feet. |
| `d_fencer` | Raze, Dusk Fencer | A vampire duelist in a dark elegant coat lunging with a thin rapier, red eyes, cloak like bat wings. |
| `d_bat` | Vex, Nightwing | No character portrait: A giant monstrous bat with torn wings and fangs swooping down from a violet moonless sky. |
| `d_banshee` | Sorrow, the Wailing | A screaming banshee spirit with long white hair streaming upward, open mouth, spectral robes dissolving into mist. |
| `d_reaper` | Mordane, the Unburied | A towering lich in a crown and rotting royal armour rising from an open grave, huge scythe, violet fire in the skull. |
| `d_shroud` | Shroud | No character portrait: a black burial shroud floating in the air, wrapped around an unseen shape, violet light leaking from the folds. |
| `d_snuff` | Snuff Out | No character portrait: two skeletal fingers pinching out a candle flame, a thin trail of violet smoke rising. |
| `d_requiem` | Requiem | No character portrait: a great cracked bronze funeral bell ringing above rows of old graves, pale spirits rising from the ground. |
| `d_terror` | Night Terror | No character portrait: a huge shadow with many pale eyes and long claws spreading across a bedroom wall of an old castle. |
