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

> Beautiful detailed fantasy animal illustration in the manner of a naturalist wildlife field guide plate,
> anatomically correct animal with realistic natural proportions, correct number of legs, wings and eyes, a clearly
> drawn head with detailed eyes, detailed fur, feathers or scales, elegant fine black ink line art with delicate
> hatching, soft watercolour colouring in full rich colour, one single animal in a calm simple natural pose, the whole animal clearly visible and
> filling most of the picture, no extra limbs, lit so that every part of the body can be seen, detailed atmospheric background in the
> faction colours, warm paper tone, vertical 5:7 composition, original design, not a human, no person, no girl,
> no cartoon, no chibi, no text, no border, no frame, no logo, no watermark, no signature.

Faction backgrounds: **Cinder Vanguard** = forge glow, embers, warm vermilion and orange. **Verdant Circle** = sunlit
forest, drifting leaves, green and gold. **Glass Tide** = sea and sky, glassy waves and bubbles, blue and teal. **Umbral Court** = violet
dusk, candle flames and moths, purple and grey. **Storm Aerie** = high cloudscape at sunrise, lightning far away, gold and pale
blue. **Stone Hold** = mountain crags and carved stone halls, grey rock, bronze and snow.

Each card is painted twice: try 1 is the card's picture, try 2 is its alternate art (`art/<id>_alt.jpg`).

## Cinder Vanguard

| id | card | prompt |
|---|---|---|
| `ch_vael` | Vael, the Kilnheart (Champion) | Heroic human knight-commander of a forge army, weathered face with a scar, short flame-red hair, blackened plate armour glowing orange at the seams, a burning greatsword resting on the shoulder, confident stare. |
| `c_pup` | Pip, Ash Runner | No character portrait: A young black wolf standing still in side view on a warm rock, exactly four legs, pointed ears, bushy tail, charcoal black fur with a line of glowing ember-orange markings along its back, bright amber eye, a few sparks in the air. |
| `c_imp` | Flick, Spark Imp | No character portrait: A fire salamander lizard perched on a glowing rock, glossy black skin with bright orange spots, four short legs with small toes, long tail with a small flame at its tip, alert round eyes. |
| `c_fox` | Kessa, Quickflame | No character portrait: A sleek fire fox spirit with three tails of living flame, leaping forward, fur of orange and gold fire. |
| `c_tort` | Brom, Slag Shield | No character portrait: A huge armoured tortoise with a shell of cooled slag and glowing lava veins, standing firm like a wall, steam rising. |
| `c_sprite` | Tani, Kiln Dancer | A fire salamander dancer, humanoid lizard with red scales and a crest of flame, spinning with ribbons of fire. |
| `c_rat` | Fuse, the Sapper | A wiry young man sapper with messy short black hair and a stubble beard, masculine face, strong jaw, male, not a girl, soot-stained leather coat and goggles on his forehead, holding a round bomb with a sparking fuse, wicked grin. |
| `c_ram` | Garran, Anvilhorn | No character portrait: A massive war ram beast with horns of black iron shaped like anvils, charging, embers flying from its hooves. |
| `c_drake` | Ryze, Pyre Lancer | A young man knight with short dark hair and no helmet, masculine face, strong jaw, male, not a girl, in red and black plate armour, riding a red winged dragon in flight, long burning lance pointed forward. |
| `c_colossus` | Ignar, the Colossus | No character portrait: An enormous rhinoceros charging, thick armour plates of black volcanic rock over its body, glowing orange lava in the cracks between the plates, one great curved horn, small fierce eyes, four heavy legs, dust and embers around its feet. |
| `c_brand` | Sera, Brandbearer | A human war priestess in red and bronze armour raising a burning war banner, hair blown by hot wind. |
| `c_thrower` | Hask, Emberthrower | A huge muscular bald man with a thick black beard, masculine face, strong jaw, male, not a girl, broad shoulders, scorched iron armour on one arm, hurling a ball of fire with a roar, burning brazier strapped to his back. |
| `c_shimmer` | Heat Shimmer | No character portrait: a round bronze shield held up inside rippling waves of heat, the air bending like glass, sparks drifting. |
| `c_scorch` | Scorch | No character portrait: a column of white-orange fire striking the ground and bursting outward, scorched earth. |
| `c_drums` | War Drums | No character portrait: two great war drums of hide and black iron with fire burning around them, drumsticks in mid-strike, shockwaves in the air. |
| `c_volley` | Flare Volley | No character portrait: a volley of burning arrows arcing across a red night sky toward the viewer, trails of fire. |

## Verdant Circle

| id | card | prompt |
|---|---|---|
| `ch_oma` | Oma, Deeproot Sage (Champion) | Heroic elf druid elder woman with long green-silver hair, crown of antlers and leaves, robe of bark and moss, staff of a living branch with a glowing green crystal, calm powerful gaze. |
| `g_mite` | Nib, Moss Scout | No character portrait: A small hedgehog standing on a mossy log, its spines covered with green moss and three tiny mushrooms, pointed snout, bright black eyes, small paws. |
| `g_sprout` | Burr, Thorn Sprout | No character portrait: A small green tree frog sitting calmly on a big leaf in side view, two short front legs and two folded hind legs, smooth bright green skin, pale belly, one large round golden eye, thorny bramble stems behind it. |
| `g_guard` | Thorne, Bramble Guard | A tall man knight with short brown hair and a calm bearded face, masculine face, strong jaw, male, not a girl, armour made of woven brambles, bark and thorns, holding a round wooden shield, standing guard among trees. |
| `g_seed` | Mila, Seedkeeper | A gentle dryad with bark skin and flowers in her hair, cupping a glowing seed in her hands. |
| `g_boar` | Dorn, Stonehide | No character portrait: A great forest boar with a hide of mossy stone plates and long tusks, snorting, ready to charge. |
| `g_stag` | Elowen, Lanternhorn | No character portrait: A majestic white stag with glowing lanterns of fireflies hanging from its huge antlers, standing in mist. |
| `g_ent` | Bael, Rootwall | No character portrait: An enormous bull moose standing across a forest path and blocking it, huge broad antlers that look like oak branches with fresh leaves growing on them, rough bark-brown fur, long legs, a calm heavy head with a beard. |
| `g_elder` | Mossback, the Elder | No character portrait: An immense ancient dragon-turtle with a forest growing on its shell, wise old eyes, moss hanging from its jaw. |
| `g_titan` | Yggra, Worldroot Titan | No character portrait: An enormous European bison standing still in side view in a forest clearing, exactly four legs, huge shoulder hump, shaggy dark brown fur, short curved horns, thick moss, ferns and two small tree saplings growing on its back. |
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
| `t_minnow` | Finn, Drift Diver | A cheerful teenage boy diver with short spiky blue hair, a boy, male, not a girl, bare arms, blue fin-like ears, swimming upward through shafts of light holding a small coral spear. |
| `t_gull` | Pell, Gull Courier | No character portrait: A white sea gull with a silver message tube on its leg, flying over waves, wings wide. |
| `t_fry` | Skim, Mist Fry | No character portrait: A flying fish gliding just above a wave in side view, slim silver-blue body, long pectoral fins spread wide like wings, forked tail, large round eye, drops of water and mist trailing behind. |
| `t_seer` | Lune, Pool Seer | A hooded merfolk mystic with pale scales looking into a floating sphere of water that shows visions. |
| `t_crab` | Carro, Reef Sentinel | No character portrait: A large red-brown crab on wet sand seen from above, one broad smooth oval shell, two big claws held up at the front, eight walking legs with four on each side, two small eyes on short stalks, bits of coral on its shell. |
| `t_heron` | Sable, Glassfeather | No character portrait: A tall elegant heron with feathers of translucent glass, wings spread, standing in shallow moonlit water. |
| `t_newt` | Nix, Wavecaller | A naga sea witch with a serpent tail and coral crown, raising both hands to lift a wave. |
| `t_turtle` | Oro, Tidewall | No character portrait: Close-up of an enormous sea turtle filling the picture, a wise old face with a beak, front flippers raised, a fortress wall of stone and coral with small towers built on its shell, rising from the surf. |
| `t_eel` | Morrow, Undertow | No character portrait: A monstrous deep-sea eel with glowing blue stripes and rows of teeth, coiling through dark water. |
| `t_ray` | Kael, Stormray | No character portrait: A giant manta ray seen from above in three-quarter view gliding over the sea, broad diamond-shaped wings, two cephalic fins at the front of its head, long thin tail, dark blue back with pale spots, thin blue lightning running along the edges of its wings, storm clouds behind. |
| `t_levi` | Levia, Abyss Empress | No character portrait: Close-up of the head and long neck of a colossal sea serpent leviathan filling the picture, shining blue and teal scales, a crown of horns, glowing golden eyes, open jaws with fangs, towering above a tiny ship on the waves. |
| `t_veil` | Mist Veil | No character portrait: A tall wave frozen in mid-air forming a protective arch of white mist and spray over calm water, sunlight glowing through the mist. |
| `t_rip` | Riptide | No character portrait: a violent spiral current in the sea pulling a broken spear and helmet into the deep. |
| `t_insight` | Deep Insight | No character portrait: an open giant clam shell with a glowing pearl that shows a starry sky inside it, deep under water. |
| `t_maelstrom` | Maelstrom | No character portrait: a gigantic whirlpool in a stormy sea seen from above, lightning striking its centre. |

## Umbral Court

| id | card | prompt |
|---|---|---|
| `ch_vesper` | Vesper, the Hollow Regent (Champion) | Heroic undead queen regent, pale gaunt beautiful woman with long black hair, crown of black iron thorns, dark violet royal armour and tattered cloak, holding a sceptre with a cold violet flame, hollow glowing eyes. |
| `d_moth` | Mote, Moth Page | No character portrait: A hawk moth resting with its wings spread flat, seen from directly above, exactly four wings with two large forewings and two smaller hindwings, one furry grey body in the middle, two feathery antennae, dusty violet and grey wing pattern, a small glowing lantern on the ground beside it. |
| `d_wisp` | Lira, Candle Wisp | No character portrait: A pale barn owl flying silently towards the viewer, heart-shaped white face, dark eyes, wide ghostly white wings, carrying a small lit candle in its talons, violet dusk behind. |
| `d_shade` | Gloam, Shade Usher | No character portrait: A black raven standing still in side view on a stone post, both wings folded neatly against its body, two legs, glossy black feathers with a violet sheen, strong beak, one bright pale eye, a small glowing violet lantern hanging from the post below it. |
| `d_thief` | Sly, Lantern Thief | A sly lean young man rogue with short silver hair and a smirk, masculine face, strong jaw, male, not a girl, black leather hood pushed back, sneaking with a stolen glowing lantern in one hand and a dagger in the other. |
| `d_guard` | Morrin, Grave Warden | A grim old man knight with a grey beard and a scarred face, masculine face, strong jaw, male, not a girl, rusted heavy armour, holding a tower shield made from a carved gravestone, candles behind him. |
| `d_mourner` | Isolde, Veiled Mourner | A ghostly woman in a long black veil floating above the ground, bony hands, violet tears of light. |
| `d_digger` | Crook, Bone Gardener | A hunched old man gravedigger with a long thin white beard and a wide-brimmed hat, masculine face, strong jaw, male, not a girl, leaning on a shovel, pale flowers and a few skulls growing around his feet. |
| `d_fencer` | Raze, Dusk Fencer | A handsome pale man duelist with short black hair and red eyes, masculine face, strong jaw, male, not a girl, dark elegant coat with a high collar, lunging forward with a thin rapier, cloak spreading like bat wings. |
| `d_bat` | Vex, Nightwing | No character portrait: A large fruit bat hanging upside down from a bare branch, its two leathery wings folded around its body like a cloak, a fox-like furry face with big ears and dark eyes, two feet gripping the branch, violet dusk sky. |
| `d_banshee` | Sorrow, the Wailing | A screaming banshee spirit with long white hair streaming upward, open mouth, spectral robes dissolving into mist. |
| `d_reaper` | Mordane, the Unburied | A towering gaunt old king with a long white beard, hollow cheeks and glowing violet eyes, masculine face, strong jaw, male, not a girl, a tarnished crown and worn royal armour, rising from an open grave holding a huge scythe. |
| `d_shroud` | Shroud | No character portrait: A flowing grey and violet cloak floating in the air in the shape of a protecting arch, its folds clearly drawn and embroidered with silver moth patterns, soft violet light glowing under it. |
| `d_snuff` | Snuff Out | No character portrait: two skeletal fingers pinching out a candle flame, a thin trail of violet smoke rising. |
| `d_requiem` | Requiem | No character portrait: a great cracked bronze funeral bell ringing above rows of old graves, pale spirits rising from the ground. |
| `d_terror` | Night Terror | No character portrait: a huge shadow with many pale eyes and long claws spreading across a bedroom wall of an old castle. |

## Storm Aerie

| id | card | prompt |
|---|---|---|
| `ch_zeph` | Zephra, Stormcaller | A young sky priestess with short wind-blown silver hair and a cloak of feathers, standing on a cliff edge above the clouds, one hand raised holding a small crackling ball of lightning, confident smile. |
| `s_wren` | Pim, Gale Wren | No character portrait: A tiny wren bird in flight with wings spread, round brown body, short cocked tail, thin beak, bright eye, small swirls of wind around it. |
| `s_swift` | Tik, Spark Swift | No character portrait: A swift bird diving at speed, long curved sickle-shaped wings, short forked tail, dark blue-grey feathers, small golden sparks trailing from its wing tips. |
| `s_kite` | Aya, Kite Runner | A cheerful young girl with a short ponytail running along a rooftop holding the string of a big diamond-shaped paper kite, scarf flying in the wind. |
| `s_owl` | Hoot, Storm Owl | No character portrait: A great horned owl perched on a mountain rock with wings half open like a shield, mottled grey and gold feathers, two ear tufts, large round yellow eyes, strong talons. |
| `s_hawk` | Ren, Hawk Rider | A young man with short tousled brown hair and a confident grin, masculine face, strong jaw, male, not a girl, light leather flying gear and goggles on his forehead, riding on the back of a giant hawk in flight, holding a short spear, clouds below. |
| `s_ram` | Kumo, Cloud Ram | No character portrait: A bighorn sheep ram standing on a narrow mountain ledge above the clouds, thick white woolly coat, two large curled horns, four strong legs with hooves, calm golden eyes. |
| `s_chanter` | Liss, Wind Chanter | A graceful young woman with long flowing hair singing with her eyes closed, both hands raised, ribbons of wind and small leaves swirling around her, light robes. |
| `s_griffin` | Aquil, Storm Eagle | No character portrait: A griffin standing proudly on a rock, the head, beak, neck and two large feathered wings of a golden eagle, the front legs of an eagle with talons, the body, hind legs and tail of a lion, golden-brown feathers and tawny fur. |
| `s_roc` | Tarn, Thunder Roc | No character portrait: A giant golden eagle diving with wings swept back, hooked beak open, sharp talons stretched forward, dark brown and gold feathers, lightning in the storm clouds behind it. |
| `s_djinn` | Halo, Storm Djinn | A tall muscular bare-chested man spirit with a short pointed black beard and a topknot, masculine face, strong jaw, male, not a girl, golden bracelets, arms crossed, the lower half of his body a swirling column of wind and storm cloud, small lightning around him. |
| `s_wyrm` | Voltara, the Tempest | No character portrait: A long serpentine eastern dragon coiling through storm clouds, a long snake-like body with pale gold scales, a horned head like a lizard with long whiskers and a flowing mane, four short legs with claws, lightning along its spine. |
| `s_gust` | Tailwind | No character portrait: A strong gust of wind drawn as flowing white lines sweeping a swirl of feathers and leaves across a sunrise sky. |
| `s_bolt` | Lightning Bolt | No character portrait: One huge branching bolt of golden lightning striking down from a dark cloud onto a mountain peak. |
| `s_updraft` | Updraft | No character portrait: A rising spiral of warm golden wind lifting feathers and paper lanterns up into a bright sky. |
| `s_squall` | Squall | No character portrait: A wall of dark storm cloud and slanting rain rolling over a mountain ridge, small flashes of lightning inside it. |

## Stone Hold

| id | card | prompt |
|---|---|---|
| `ch_brokk` | Brokk, the Mountain King | A broad-shouldered old dwarf king with a long braided grey beard and a simple iron crown, heavy fur cloak, both hands resting on a great stone hammer, stern kind eyes, carved stone hall behind. |
| `r_pebble` | Nub, Pebble Sprite | No character portrait: A small pika, a round little mountain animal like a short-eared rabbit, sitting upright on a rock holding a pebble in its front paws, soft grey-brown fur, round ears, bright black eyes. |
| `r_mole` | Dig, Tunnel Mole | No character portrait: A mole coming out of a tunnel in the earth, velvet dark grey fur, pink pointed snout, very large broad front paws with strong digging claws, tiny eyes. |
| `r_shield` | Hilda, Shieldmaiden | A strong young woman with braided blonde hair in a fur-trimmed tunic and chain mail, holding a big round iron-bound wooden shield in front of her, determined look, snowy mountain behind. |
| `r_goat` | Bram, Cliff Goat | No character portrait: An alpine ibex standing sure-footed on a steep cliff, sturdy grey-brown body, two very long backward-curving ridged horns, short beard, four strong legs with split hooves. |
| `r_smith` | Orla, Runesmith | A dwarf woman smith with rolled-up sleeves and a leather apron, red braided hair, carving a glowing rune into a stone tablet with a small hammer and chisel, warm forge light. |
| `r_golem` | Grit, Clayback | No character portrait: A giant armadillo standing still in side view, a banded armour shell of red clay plates covering its back, pointed snout, small upright ears, exactly four short legs with digging claws, a long armoured tail. |
| `r_bear` | Ursa, Cave Bear | No character portrait: A huge brown cave bear standing on all four legs at the mouth of a cave, thick shaggy fur, massive shoulders with a hump, broad head with small round ears, open mouth showing teeth, heavy paws with long claws. |
| `r_miner` | Dorrin, Deep Miner | A sturdy dwarf miner with a short dark beard and a lantern helmet, swinging a pickaxe, gems glittering in the rock wall behind him. |
| `r_ogre` | Thud, Boulder Ogre | No character portrait: A giant mountain gorilla standing upright and lifting a boulder above its head with both arms, powerful chest and long arms, dark fur with plates of grey stone on its shoulders and back, deep-set eyes. |
| `r_wurm` | Gneiss, Rock Wurm | No character portrait: A colossal python bursting out of a rock face, thick coiled snake body covered in heavy grey stone scales, wedge-shaped head, open jaws, broken rocks falling around it. |
| `r_titan` | Kragmor, the Living Peak | No character portrait: A colossal woolly mammoth walking through a mountain valley, long shaggy brown fur, two great curved tusks, long trunk, four pillar-like legs, a snowy mountain peak with small pine trees growing on its back. |
| `r_wall` | Stone Wall | No character portrait: A thick wall of rough grey stone blocks rising out of the ground, a glowing bronze rune carved in its centre. |
| `r_crush` | Rockfall | No character portrait: Huge boulders and dust tumbling down a steep mountain slope. |
| `r_forge` | Rune Forge | No character portrait: A stone anvil with a glowing bronze rune floating above it, a hammer resting beside it, forge fire behind. |
| `r_mend` | Mend the Seal | No character portrait: A cracked round stone seal being joined together again by lines of molten gold, lying on a stone table. |
