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

> Trading card game character illustration, modern anime style, clean confident line art, cel shading with soft
> painterly gradients, vivid saturated colour, dramatic rim light, dynamic three-quarter pose, bust to waist framing
> with the face in the upper half of the picture, detailed expressive eyes, simple atmospheric background in the
> faction colours with speed lines and floating particles, vertical 5:7 composition, original character, no text, no
> border, no frame, no logo, no watermark.

## Rite style block (for the rows that start with "No character portrait:")

> Trading card game spell illustration, modern anime style, clean confident line art, cel shading with soft painterly
> gradients, vivid saturated colour, dramatic lighting, one bold central subject filling the upper two thirds of the
> picture, dynamic diagonal composition, simple atmospheric background in the faction colours with speed lines and
> floating particles, vertical 5:7 composition, no character portrait, no face in the foreground, no text, no border,
> no frame, no logo, no watermark.

Faction backgrounds: **Cinder Vanguard** = forge glow, embers, crimson and orange smoke. **Verdant Circle** = deep
forest light, drifting leaves, green and gold. **Glass Tide** = moonlit sea, glassy waves and bubbles, blue and cyan. **Umbral Court** = moonless violet night, candle flames
and drifting moths, purple and magenta mist.

## Cinder Vanguard

| File | Card | Prompt |
|---|---|---|
| `ch_vael` | Vael, the Kilnheart (Champion) | Fierce young forge-captain, tan skin, wild spiky flame-orange hair with yellow tips, amber eyes, a scar across one cheek, red headband, long black coat with crimson lining and gold trim, cocky grin, one fist wreathed in fire, forge glow behind. |
| `c_pup` | Pip, Ash Runner | Eager boy courier, spiky light-orange hair, yellow goggles pushed up on the forehead, big orange eyes, dark scarf flying behind him as he sprints, soot on his cheeks, sparks at his heels. |
| `c_fox` | Kessa, Quickflame | Quick fox-eared girl, orange ponytail tied with a yellow ribbon, golden eyes, a small fang showing in her grin, dark red scarf, twin short blades, trailing embers as she dashes forward. |
| `c_tort` | Brom, Slag Shield | Stocky stern guard, short dark-brown hair, spiked steel half-helm, heavy grey riveted armour with gold edges, bracing behind a huge scorched tower shield. |
| `c_sprite` | Tani, Kiln Dancer | Playful fire dancer, pink-red hair in two buns with loose locks, winking magenta eye, red and gold dancing robe, ribbons of flame swirling around her raised hands. |
| `c_rat` | Fuse, the Sapper | Wiry masked saboteur, messy silver hair, orange-lensed goggles, dark cloth mask over the mouth, patched dark cloak, holding a lit fuse bomb, orange sparks in the dark. |
| `c_ram` | Garran, Anvilhorn | Huge brawler with curled ram horns, brown skin, slicked dark hair, golden war paint, a scar over one brow, sleeveless crimson top, grinning as he lowers his horns to charge. |
| `c_drake` | Ryze, Pyre Lancer | Proud lancer, long crimson hair, green eyes, red dragon-crested half-helm, red plate armour with gold spikes, a burning lance levelled at the viewer, smirking. |
| `c_colossus` | Ignar, the Colossus | Towering armoured giant, full black iron helm with a glowing orange visor slit, spiked dark plate with molten cracks, smoke pouring from the joints, seen from below. |
| `c_shimmer` | Heat Shimmer (Rite) | No character portrait: a wide round shield made of rippling orange heat haze floating above cracked glowing ground, a steel sword blade bouncing off it, sparks scattering, crimson sky, empty landscape with no people. |
| `c_scorch` | Scorch (Rite) | No character portrait: a column of white-orange fire bursting from cracked ground, a silhouette thrown back by the blast, embers everywhere. |
| `c_brand` | Sera, Brandbearer | Fiery standard bearer, brown skin, golden-orange hair in two buns, orange eyes, shouting a rallying cry, yellow headband, crimson coat with gold trim, raising a burning banner pole. |
| `c_thrower` | Hask, Emberthrower | Burly siege gunner, tan skin, short dark hair slicked back, thick dark beard, orange-lensed goggles, amber eyes, scowl, heavy dark riveted armour, hefting a glowing round fire bomb. |
| `c_volley` | Flare Volley (Rite) | No character portrait: a volley of burning arrows arcing across a red sky and raining down, long streaks of fire, a silhouetted figure shielding itself below. |
| `c_drums` | War Drums (Rite) | No character portrait: a great red war drum with gold lacing struck by two sticks, visible sound rings rolling out, warriors' silhouettes raising fists behind. |

## Verdant Circle

| File | Card | Prompt |
|---|---|---|
| `ch_oma` | Oma, Deeproot Sage (Champion) | Serene forest sage, long bright-green hair with yellow-green highlights, gentle green eyes, soft smile, crown of woven branches with one white flower, cream robe with green and gold embroidery, one hand raised as glowing roots and leaves spiral up. |
| `g_mite` | Nib, Moss Scout | Small curious scout, brown bob haircut, large green eyes, mouth open in surprise, hat made of one big leaf, mossy green cloak, peeking out from giant ferns. |
| `g_guard` | Thorne, Bramble Guard | Stoic guard, short dark-green hair, yellow-green eyes, wooden half-helm, green armour wrapped in thorny brambles, a bark shield raised, thorns growing along the spear. |
| `g_seed` | Mila, Seedkeeper | Kind gardener girl, pale-gold twin tails tied with green cord, warm amber eyes, cream robe, a leaf tucked behind her ear, cradling a glowing sprout in both hands. |
| `g_boar` | Dorn, Stonehide | Massive wild fighter, brown skin, shaggy brown hair, carved boar mask with tusks over the lower face, golden eyes, a scar over one eye, stone bracers, fists raised. |
| `g_stag` | Elowen, Lanternhorn | Graceful healer with pale antlers hung with tiny glowing lanterns, long white hair, violet eyes, calm smile, deep-green cloak, warm golden light in the dark forest. |
| `g_ent` | Bael, Rootwall | Hulking tree-man, moss-green bark skin, glowing pale-green eyes under a wooden hood, armour of thick roots and bark plates with green runes, arms crossed like a living wall. |
| `g_elder` | Mossback, the Elder | Ancient sage, long white beard, heavy white brows hiding his eyes, wide moss-covered pointed hat, green robe with gold trim, leaning on a gnarled staff with small mushrooms growing on it. |
| `g_titan` | Yggra, Worldroot Titan | Colossal forest titan queen, moss-green skin, long dark-green hair, glowing golden eyes, great branching antlers and a crown of roots, bark armour with glowing green veins, giant roots tearing up the ground around her. |
| `g_archer` | Wren, Thicket Archer | Sharp-eyed forest archer, tan skin, auburn ponytail tied with green cord, green eyes, half smile, a leaf tucked in the hair, mossy green cloak, drawing a longbow with a vine-wrapped arrow. |
| `g_warden` | Hollis, Grovewarden | Broad bearded guardian, brown skin, short brown hair, yellow-green eyes, wooden half-helm, bark and root armour with green runes, holding a round wooden shield carved with a tree. |
| `g_spring` | Second Spring (Rite) | No character portrait: a cracked round stone seal mending itself as blossoms and green shoots grow through the cracks, petals drifting in warm golden light. |
| `g_bark` | Barkskin (Rite) | No character portrait: a raised forearm covered by fast-growing bark armour stopping a blade, a single bright green leaf on the bark, splinters flying. |
| `g_tangle` | Entangle (Rite) | No character portrait: thick green vines bursting from the ground and coiling tight around the legs and weapons of two silhouetted warriors. |
| `g_surge` | Verdant Surge (Rite) | No character portrait: a sprout erupting from the soil in a burst of white-green light, two big leaves unfolding, energy rings rising. |

## Glass Tide

| File | Card | Prompt |
|---|---|---|
| `ch_seren` | Seren, Glasstide Oracle (Champion) | Calm sea oracle, long deep-indigo hair with cyan highlights flowing like water, luminous cyan eyes, knowing smile, silver crescent-moon hair ornament, white and pale-blue cloak, a floating water orb showing stars between her hands, moonlit sea behind. |
| `t_minnow` | Finn, Drift Diver | Cheerful diver boy, tan skin, spiky teal hair, pale-blue diving goggles on his forehead, bright blue eyes, navy scarf, bursting out of a wave with a big grin. |
| `t_seer` | Lune, Pool Seer | Quiet fortune-teller girl, pale skin, lavender bob with a fringe covering one eye, violet eye, purple hooded cloak, holding a small glass orb with drifting water inside. |
| `t_crab` | Carro, Reef Sentinel | Grim sentinel, tan skin, short dark-red hair, cyan eyes, coral-red crab-shell armour with spikes, half-helm with a crest, one arm ending in a great armoured claw gauntlet held up as a shield. |
| `t_heron` | Sable, Glassfeather | Elegant duelist, long white hair, cool blue eyes, slight smile, a single long feather in the hair, white and teal robe, slender glass rapier drawn in a spray of droplets. |
| `t_newt` | Nix, Wavecaller | Energetic water mage girl, pink twin tails tied with cyan ribbons, bright pink eyes, shouting happily, teal coat with frilled gill-like collar, arm thrust up as a wave rises behind her. |
| `t_eel` | Morrow, Undertow | Dangerous swordsman, pale skin, dark-teal ponytail, fringe over one eye, yellow eye, scar on the cheek, dark teal long coat, curved blade trailing a dark current, smirking. |
| `t_ray` | Kael, Stormray | Storm rider, spiky white-blue hair, yellow eyes, wild grin, blue headband, dark navy cloak spread like a ray's wings, lightning crackling over sea spray. |
| `t_levi` | Levia, Abyss Empress | Terrifying deep-sea empress, blue-grey skin, long dark-violet hair, glowing magenta eyes, fangs in a cruel smile, curved horns, fin-shaped ears, a glowing lure hanging from her crown, dark indigo spiked armour with cyan light, the coils of a sea serpent in the black water behind. |
| `t_gull` | Pell, Gull Courier | Cheerful messenger boy, short white hair, bright blue eyes, big grin, flight goggles on the forehead, pale-blue scarf, a satchel of letters at his side, white gulls flying behind. |
| `t_turtle` | Oro, Tidewall | Calm old sea guard, tan skin, short teal hair and beard, yellow eyes, turtle-shell armour and half-helm in deep teal, bracing a great shell shield as a wave breaks on it. |
| `t_maelstrom` | Maelstrom (Rite) | No character portrait: a huge dark whirlpool under a storm sky with lightning, a silhouetted warrior pulled toward the centre, seen from above. |
| `t_veil` | Mist Veil (Rite) | No character portrait: a steel sword blade cutting through an empty swirl of pale mist above the sea, the mist curling into a faint round shield of fog and water droplets, empty seascape with no people. |
| `t_rip` | Riptide (Rite) | No character portrait: a spiralling cyan whirlpool dragging a silhouetted warrior away, foam and bubbles, seen from above. |
| `t_insight` | Deep Insight (Rite) | No character portrait: one great luminous cyan eye opening beneath dark water, light rays and small fish around it, cards of light drifting upward. |

## Umbral Court

| File | Card | Prompt |
|---|---|---|
| `ch_vesper` | Vesper, the Hollow Regent (Champion) | Elegant regent of the night court, pale skin, long violet hair covering one eye, sharp pink eye, faint smirk, thin silver crown, black high-collared coat with purple lining and silver trim, holding a small lantern with a violet flame, moths circling. |
| `d_moth` | Mote, Moth Page | Small shy page, pale-lilac bob haircut, big violet eyes, mouth open in wonder, fluffy moth-wing collar, dusky purple cloak, a white feather in the hair, glowing moths around. |
| `d_wisp` | Lira, Candle Wisp | Gentle candle-bearer girl, pale skin, pale-gold twin tails tied with purple cord, warm orange eyes, soft smile, dark robe with gold trim, cradling a candle whose flame lights her face. |
| `d_thief` | Sly, Lantern Thief | Nimble masked thief, tan skin, short messy indigo hair, yellow eyes, dark cloth mask over the mouth, dark scarf, a stolen lantern swinging from one hand as he leaps. |
| `d_guard` | Morrin, Grave Warden | Stern graveyard guard, short grey hair, violet eyes, iron half-helm, dark riveted armour with purple edges, bracing behind a heavy iron shield shaped like a cemetery gate. |
| `d_mourner` | Isolde, Veiled Mourner | Sorrowful lady in black, pale skin, long black hair with a fringe covering one eye, violet eye, black veil and hooded robe with purple embroidery, a single tear, pale hands clasped. |
| `d_digger` | Crook, Bone Gardener | Cheerful gravedigger, tan skin, slicked grey hair, lime-green eyes, wide grin, a scar on the chin, sleeveless dark work top, a spade over one shoulder, small white flowers growing from dark soil. |
| `d_fencer` | Raze, Dusk Fencer | Dashing duelist, fair skin, magenta ponytail tied with a yellow ribbon, pink eyes, confident smirk, dark purple long coat, thin rapier pointed at the viewer, a streak of violet light. |
| `d_bat` | Vex, Nightwing | Wild night hunter, pale skin, spiky black hair with indigo tips, red eyes, fanged grin, pointed bat-like ears, dark indigo cloak spread like bat wings, small bats behind. |
| `d_banshee` | Sorrow, the Wailing | Ghostly singer, very pale skin, long flowing white hair, glowing pale-cyan eyes, mouth open in a wail, a silver crescent hair ornament, tattered white and lilac robe fading into mist, sound rings in the air. |
| `d_reaper` | Mordane, the Unburied | Towering armoured revenant, full black helm with a glowing violet visor slit and curved horns, spiked dark plate with purple light in the cracks, a great scythe, grave mist around, seen from below. |
| `d_shroud` | Shroud (Rite) | No character portrait: a blade stopped by a curtain of dark violet cloth that ripples like smoke, a faint shield shape in the cloth, small sparks. |
| `d_snuff` | Snuff Out (Rite) | No character portrait: one tall candle standing on a stone slab, its flame just blown out, a thin trail of violet smoke curling upward from the wick, darkness closing in around the candle, still life with no people and no hands. |
| `d_requiem` | Requiem (Rite) | No character portrait: two ghostly hands of pale light rising from an old gravestone, moths and candle flames around, violet mist. |
| `d_terror` | Night Terror (Rite) | No character portrait: one huge magenta eye with a slit pupil opening in the dark above a small silhouetted sleeper, playing cards slipping from a limp hand. |
