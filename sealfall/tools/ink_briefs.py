"""Sealfall art briefs for ink_art.py: what each card shows. usage: not run by itself (see ink_art.py --help).

BRIEFS[card] = (who, look, place, options); ALTS[card] = (action, place, options) keeps the look of the card.
{R} in a text becomes the description of a drawn magic circle. Options: body, pose, az, el, zoom, shift, fov, roll, light, change
(anatomy model of Kinema) and photos (reference pictures in Kinema's cards/refs). Without a body the picture is painted freely.
"""
RING = "a faint drift of glowing sparks in the air"

BRIEFS = {
"ch_vael": ("a fire mage of about forty, a man with a broken nose, short rough red-brown hair, stubble and a burn scar on one cheek, looking straight at us while he finishes drawing in the air", "He wears a long heavy hooded cloak with a worn embroidered hem over a leather smith's coat, a thick brass pen in his ink-stained hand", "an old forge used as a workshop, ink bottles and rolled papers on shelves, sparks; just drawn and starting to burn, {R}", dict(body="human", pose="cast", az=66, el=-3, fov=36, zoom=1.45, shift=[0, -.27])),
"c_pup": ("a young lean black wolf running at full stretch towards us", "Short dense charcoal coat, singed along the spine where a thin line of embers still glows between the hairs; amber eyes, mouth a little open", "a burnt hillside with low smoke and drifting ash; its paws leap through {R} lying on the ground, and pieces of the ring fly off as ink drops", dict(body="wolf", pose="run", az=52, el=-4, fov=50, roll=-6, zoom=.92, shift=[-.04, .06], photos=["wolf/run_1"])),
"c_imp": ("a fire salamander climbing over a hot stone, seen close, its tail curled up behind it", "Smooth glossy wet black skin with bright orange blotches, a broad flat head with round dark eyes, four short legs with small soft toes and no claws", "a ring of small ink circles around the stone, one of them catching fire, sparks rising", dict(photos=["salamander/side_1", "salamander/side_2"])),
"c_fox": ("a red fox in a long low leap to the right, its body stretched, its bushy tail trailing", "Dense fur, black stockings on the legs, white throat; the tip of the tail burns with a real flame that leaves a line of sparks", "dry grass on a dark slope at night, the flame drawing a curved burning line of ink in the air behind it", dict(photos=["fox/side_1", "fox/head_1"])),
"c_tort": ("a huge old giant tortoise planted firmly, its head raised, seen from low down", "Its domed shell is a crust of black slag split by thin glowing seams, wrinkled leather skin, heavy column legs", "steam and cooling slag on the floor of a forge yard, {R} pressed into the ground under its feet", dict(body="tortoise", pose="stand", az=48, el=-8, fov=50, zoom=1.1, photos=["tortoise/side_1", "tortoise/head_1"])),
"c_sprite": ("a young woman fire mage with cropped dark curly hair and brown skin, spinning on one foot, laughing, her short cloak flying out around her", "Practical layered travelling clothes with an embroidered hem, bare forearms stained with ink, a pen in each hand", "ribbons of ink drawn by her two pens turn into flames and close {R} around her", {}),
"c_rat": ("a wiry old man with a long face, grey stubble and round workman's goggles pushed up on his forehead, crouching and grinning as he lights a fuse with the tip of his pen", "A patched hooded coat covered in pockets, soot on his hands", "a cluttered tunnel with barrels and rolled plans, on the round clay bomb in his hands a tiny magic circle has been drawn in ink and begins to glow", {}),
"c_ram": ("an enormous old ram charging head down straight past us, dust flying", "Massive ridged horns of black iron worn bright at the edges, thick dark wool singed at the tips, split hooves", "a quarry road, sparks where its hooves strike the stone, broken pieces of {R} scattering in front of its horns", dict(body="ram", pose="charge", az=44, el=-6, fov=54, zoom=1.05, photos=["ram/head_1", "ram/head_2"])),
"c_drake": ("a dark red dragon diving out of the smoke with its wings half folded, a man in a long hooded cloak riding low on its shoulders and holding a long burning lance", "Pebbled lizard skin, leather wings with visible finger bones, two swept horns; the rider has a real weathered face", "above a burning valley at dusk, {R} opening in the smoke ahead of them", dict(body="dragon", pose="leap", az=46, el=-12, fov=56, photos=["monitor/head_1"])),
"c_colossus": ("an enormous old rhinoceros charging at us with its head low", "Skin in thick folds and plates like cooled lava with deep dark cracks, orange embers glowing deep inside the cracks; a chipped long front horn and a short second horn behind it on the nose", "a plain of black volcanic ground, dust behind it, a smoking mountain, and low behind it like a setting sun {R}", dict(body="rhino", pose="charge", az=48, el=-4, fov=58, roll=5, zoom=1.12, shift=[-.1, .1], photos=["rhino/head_1", "rhino/head_2"])),
"c_shimmer": ("a weathered hand holding up a round bronze shield, seen from behind the shield arm", "The air in front of the shield ripples with heat and bends the far hills", "a hot dry plain, around the rim of the shield {R}, small sparks die on it", {}),
"c_scorch": ("an old spell book lying open on burnt ground, a narrow column of fire shooting straight up out of the circle drawn on its page", "Real paper with curling burnt edges, flames with dark smoke at their edges", "black scorched earth with cracks spreading away from the book, flying ash", {}),
"c_drums": ("two great war drums of hide and black iron, beaten at the same moment by the strong arms of two drummers who are cut off by the edge of the picture", "On each drum skin a magic circle is drawn in ink, and the stroke makes its rings jump into the air", "a mountain camp at dusk with smoke and torches", {}),
"c_brand": ("a tall woman of about fifty with a grey braid and a lined sunburnt face, striding up a slope and lifting a burning banner with both hands, shouting", "A heavy embroidered cloak over bronze scale armour", "wind, smoke, a crowd of small hooded figures far behind her, on the cloth of the banner {R}", {}),
"c_thrower": ("a huge bald man with a thick black beard, roaring as he hurls a ball of fire with his whole body, one leg far forward", "Bare scarred arms, one shoulder in scorched iron, a leather apron and a ragged short cape", "a ruined wall at night, the ball of fire leaves his hand through {R}", {}),
"c_volley": ("a dense flight of burning arrows coming over a hill towards us, seen from low in the grass", "Real wooden arrows with feathers and flaming iron heads, smoke trails", "a dark red evening sky in which {R} hangs, and every arrow flies out of it", {}),
"c_dancer": ("a woman of about thirty with dark skin and long black hair tied in a knot, dancing with two curved knives, her body twisted, one knee high", "Wide pleated trousers and a wrapped sash with an embroidered edge, gold rings on her arms", "her knives draw two burning arcs of ink that meet in {R} around her, dark courtyard, embers", {}),
"c_bellows": ("a huge warty toad sitting with its throat blown up into a great round sac", "Brown bumpy skin with a dull glow of coals shining through the thin skin of its throat, golden eyes with flat pupils, four thick legs", "the hearth of a forge, sparks blown from its mouth over hot coals, on the stretched throat a magic circle drawn in ink", dict(photos=["frog/side_1"])),
"c_phoenix": ("a great bird of prey rising out of a burning nest, wings thrown wide, its beak open", "Real layered feathers of dark red and gold that break into flame and flying ash at their tips, a long tail of burning plumes", "a nest of charred branches on a kiln chimney, smoke, behind the bird {R}", dict(body="eagle", pose="strike", az=62, el=-10, fov=48, zoom=1.0, photos=["eagle/fly_1", "eagle/head_1"])),
"c_wildfire": ("a wall of fire racing through tall dry grass towards us, hares and birds fleeing in front of it", "Real flames with heavy dark smoke", "seen from above the front of the fire follows the rings of {R} burnt into the field", {}),
"ch_ashka": ("a short sturdy old woman mage with brown wrinkled skin, white hair in a loose knot and bright eyes, smiling as dozens of small living sparks circle her raised hand", "A thick quilted hooded cloak with a burnt hem and a belt of little ink bottles", "a night market street, the sparks in the air draw {R} around her hand", {}),

"ch_oma": ("a very old woman druid with long white hair full of leaves, deep wrinkles and a calm strong face, kneeling and pressing one hand flat on the earth", "A heavy moss-green cloak of bark cloth with embroidered roots, a staff of living wood on her knees", "an ancient forest, from her hand {R} spreads over the ground and young shoots stand up along its lines", {}),
"g_mite": ("a small hedgehog standing upright on a mossy log and sniffing the air", "Real banded spines with bits of moss and three tiny mushrooms caught in them, pointed wet nose, bright black eyes", "deep forest floor with ferns, a little magic circle of ink drawn on the bark in front of it glows between its paws", dict(photos=["hedgehog/side_1", "hedgehog/side_2"])),
"g_sprout": ("a green tree frog jumping towards us off a thorny stem, all four legs spread, toes with round pads", "Smooth wet skin, pale belly, large golden eyes", "bramble stems with long thorns curl into the rings of {R} behind it", dict(photos=["frog/side_1", "frog/side_2"])),
"g_guard": ("a tall broad man of about forty with a brown beard and a quiet face, bracing himself behind a round shield", "Armour made of woven brambles and bark over a rough hooded cloak, scratched hands", "a narrow forest path, on the wooden shield {R}, thorns growing out from its lines", {}),
"g_seed": ("a young woman with freckles and a long loose braid, leaning over her cupped hands in which a seed splits open and shines", "A wide straw hat hangs on her back, an earth-stained linen robe with many small seed pouches", "a greenhouse of old glass full of hanging plants, around her hands {R} no bigger than a plate", {}),
"g_boar": ("a huge old wild boar charging through undergrowth, head low", "Bristling dark hair, its back and shoulders covered with flat mossy stones grown into the hide, long yellow tusks, split hooves", "torn ferns and flying earth, a forest of thick trunks", dict(body="boar", pose="charge", az=50, el=-8, fov=54, zoom=1.0, photos=["boar/head_1", "boar/field_1"])),
"g_stag": ("a great red stag standing proud and turning its head to us, breath steaming", "Wide many-pointed antlers with small glass lanterns and hanging moss tied to the points, thick neck hair", "misty forest at blue hour, fireflies, between its antlers {R}", dict(body="stag", pose="walk", az=56, el=-6, fov=44, zoom=.95, photos=["stag/head_1", "stag/side_1"])),
"g_ent": ("an enormous bull moose blocking a forest path, head lowered and turned to us", "Huge flat antlers overgrown with bark, small branches and fresh leaves, a long heavy nose, hanging throat hair, rough dark coat with roots grown around its legs", "old forest, the trunks behind it close together like a wall", dict(photos=["moose/side_1", "moose/head_1"])),
"g_elder": ("an immense ancient tortoise as big as a hill walking slowly out of a misty valley", "A small forest of real trees grows on its shell, hanging moss under its jaw, deeply wrinkled skin, wise dark eye", "a tiny hooded traveller with a lantern stands in front of it and shows its size", dict(body="tortoise", pose="walk", az=40, el=-12, fov=60, zoom=1.15, photos=["tortoise/head_1", "tortoise/side_1"])),
"g_titan": ("a gigantic bison bull breaking out of the trees with its head down", "Thick shaggy dark fur on the hump and front legs, ferns, moss and two small trees growing on its back, short curved horns", "falling trunks and flying leaves, small birds fleeing, behind it through the trees {R}", dict(body="bull", pose="charge", az=46, el=-10, fov=58, zoom=1.05, photos=["bison/head_1", "bison/side_1"])),
"g_bark": ("an old hand drawing a magic circle with a pen on the trunk of a giant tree, the bark swelling up into a thick ridged shield around the lines", "Real ridged oak bark with lichen and fresh leaves", "soft forest light", {}),
"g_tangle": ("thick thorned vines bursting out of the ground and closing tightly around a sword and the gloved arm that holds it", "Real bramble stems with long thorns and torn leaves", "the vines grow from the lines of {R} on the forest floor", {}),
"g_surge": ("an open spell book on a tree stump from which a wave of leaves, roots and flowers pours out and lifts the pages", "Real plants, each leaf different", "quiet dark forest around it, the drawn circle on the page shines", {}),
"g_archer": ("a lean woman ranger of about thirty-five with short dark hair and a scar through one eyebrow, drawing a longbow to her cheek, seen from the front and a little below", "A hooded cloak of leaves and dark wool, leather arm guard, the tip of the arrow pointed past us", "branches of a high tree, small rings of ink around the arrow tip", {}),
"g_warden": ("a huge bear standing on its hind legs and roaring, one paw raised to strike", "Dark shaggy fur hanging in clumps over chest and belly, shoulder plates of carved wood tied with rope, moss on its back", "a ring of old standing stones in the forest, on the ground {R}", dict(body="bear", pose="swipe", az=54, el=-8, fov=50, zoom=1.0, photos=["bear/stand_1", "bear/head_1"])),
"g_spring": ("a dead grey tree stump with one bright new shoot opening its first leaves", "Cracked weathered wood, snow still lying in its shadow", "a ray of light falls on it, around the stump {R} has melted the snow", {}),
"g_hedge": ("a big hedgehog curled half into a ball and turning its spines towards us", "Very long sharp spines mixed with bramble thorns, small angry face between the front paws", "a broken arrow and torn leaves lie in front of it on the forest floor", dict(photos=["hedgehog/side_1", "hedgehog/side_2"])),
"g_bear": ("a very large brown bear walking heavily towards us out of the rain", "Its back is a meadow of thick moss, small ferns and bracket mushrooms, wet fur in clumps, long worn claws", "a stream in an old forest, light through one gap in the leaves", dict(body="bear", pose="walk", az=34, el=-6, fov=54, zoom=1.05, photos=["bear/side_1", "bear/head_1"])),
"g_shepherd": ("a tall old black man with a short white beard and kind eyes, walking with a long crook, young deer and goats pressing around his legs", "A wide grey-green felt cloak with a deep hood and embroidered leaves", "a clearing in morning mist, from the tip of his crook a line of ink draws {R} over the herd", {}),
"g_seedfall": ("thousands of winged maple seeds and dandelion seeds falling through a shaft of light, spinning", "Real seeds drawn one by one, large in front and tiny far away", "a forest clearing, where they land they mark out the lines of {R}", {}),
"ch_rowan": ("a lean man of about thirty-five with brown skin, long dark hair tied back and a short beard, walking towards us and planting a living staff into the ground with force", "A long layered green-grey cloak with a deep hood and a hem of real leaves, gardening tools and ink bottles on his belt", "a ruined abbey overgrown with trees, from the staff {R} breaks open in the paving stones and roots climb out", {}),

"ch_seren": ("a woman mage of about forty-five with black skin and short silver hair, calm, looking at us over a sphere of sea water that floats between her hands", "A long dark blue hooded cloak with wave embroidery and silver clasps", "a stone observatory above the sea at night, inside the sphere a storm with a tiny ship, around the sphere {R}", {}),
"t_minnow": ("a young man of about twenty with wet short hair, diving steeply down through clear water with a short spear, air bubbles streaming", "Simple sleeveless diving clothes, rope belt with a glass ink bottle, bare feet", "shafts of light, a sunken stone arch, small fish fleeing, around his spear tip rings of ink dissolve in the water", {}),
"t_fry": ("a flying fish gliding just above a wave towards the right, its long wing-like fins spread", "Slim silver-blue body with fine scales, big round eye, forked tail still drawing a line in the water", "spray and mist, a school of others behind it", dict(photos=["flyingfish/side_1", "flyingfish/side_2"])),
"t_seer": ("an old woman with a bald head and fine wave tattoos, eyes closed, kneeling beside a still pool and touching the water with one fingertip", "A heavy wet hooded cloak spread around her on the stones", "a sea cave with a round opening to the sky, from her finger the ripples in the pool become {R}", {}),
"t_crab": ("a large shore crab raising both claws at us on wet stones", "One broad shell with barnacles and small corals, eight jointed walking legs, two heavy claws, small eyes on stalks", "waves breaking behind it, on the shell a worn magic circle drawn in ink", dict(photos=["crab/top_1", "crab/top_2"])),
"t_heron": ("a tall grey heron striking down at the water with its long neck, wings half open for balance", "Feathers thin and clear like glass at their tips so that light passes through, long black legs, yellow eye", "shallow moonlit water with reeds, the rings on the water make {R}", dict(photos=["heron/side_1", "heron/fly_1"])),
"t_newt": ("a strong woman of about thirty with long black wet hair and brown skin, standing waist-deep in the surf and throwing both arms up", "A cloak of fishing net and dark cloth, shell beads, fine ink lines drawn along her arms", "behind her a huge wave rises in the curve of {R}", {}),
"t_eel": ("a giant moray eel coming out of a wreck towards us with its mouth wide open", "Thick smooth scaleless skin, dark with a pattern of pale rings that glow faintly, needle teeth, small white eye, low fin along the back", "broken ship ribs in deep dark water, silver fish fleeing", dict(body="moray", pose="lunge", az=44, el=0, fov=58, zoom=1.15, photos=["moray/head_1", "moray/head_2"])),
"t_ray": ("a giant manta ray breaking out of the sea, its whole body in the air", "Broad pointed wings, two curled lobes at the head, dark back with pale patches, long thin tail, water pouring off, thin lightning along the edges of the wings", "storm clouds and a wild sea, in the clouds above {R}", dict(photos=["manta/top_1", "manta/top_2"])),
"t_levi": ("a colossal sea serpent rising out of the sea with its jaws open, built like a giant moray eel", "Thick wet dark skin with barnacles and old scars on the head, pale throat, a low ragged fin along the whole back, thin needle teeth, small pale eye", "a grey stormy sea, foam pouring off the neck, one very small sailing ship far behind, the sea below turning in wide rings like a drawn circle", dict(body="moray", pose="lunge", az=52, el=-10, fov=58, roll=-4, zoom=1.2, shift=[-.11, .1], photos=["moray/head_1", "moray/head_2"])),
"t_veil": ("a tall breaking wave standing still in the air like an arch, mist pouring from its edge, a small hooded figure safe below it with one hand raised", "Real water with foam and spray", "grey morning sea, in the mist {R}", {}),
"t_rip": ("a violent spiral current in dark water pulling down a helmet, a broken spear and torn rope", "Streams of bubbles and sand that show the flow", "seen from above into the depth, the current follows the rings of {R}", {}),
"t_insight": ("a giant clam lying open on the sea floor, its pearl showing a clear starry sky inside", "Wavy ridged shell covered with weed and small corals, soft folded mantle", "deep quiet water, one shaft of light, on the sand around it {R}", {}),
"t_gull": ("a white gull flying hard against the wind towards us with a small brass message tube tied to its leg", "Grey wings with black tips, ruffled feathers, yellow beak open, crying", "spray and a harbour with crooked towers below", dict(body="eagle", pose="glide", az=52, el=-6, fov=48, zoom=1.0, roll=8, photos=["gull/fly_1", "gull/fly_2"])),
"t_turtle": ("an enormous sea turtle swimming up out of the deep towards us, front flippers spread", "A wise old face with a beak, patterned leathery skin, on its broad shell stand the ruins of a small stone fortress with towers and weed", "shafts of light, a swarm of fish under it", dict(photos=["seaturtle/side_1", "seaturtle/side_2"])),
"t_maelstrom": ("a gigantic whirlpool in a stormy sea seen from high above, a sailing ship tilting on its edge", "Real heavy water with long lines of foam", "lightning, the foam draws the rings of {R}", {}),
"t_jelly": ("a large moon jellyfish pulsing upward", "A clear bell with four pale rings inside, fine fringe, long thin trailing arms, soft light from within", "dark still water with the moon seen from below, small plankton, its rings look like a drawn magic circle", dict(photos=["jellyfish/side_1", "jellyfish/side_2"])),
"t_octo": ("a common octopus sitting on a pile of old books under water, writing with a pen held in one arm, other arms holding a lens and an ink bottle", "Real textured skin, eight arms with two rows of suckers, clever eye with a flat pupil", "a sunken library, ink curling away from the pen into {R}", dict(photos=["octopus/side_1", "octopus/side_2"])),
"t_siren": ("a pale woman of about thirty with long red-brown hair floating in the water, singing with her mouth open, one hand reaching towards us", "A long high-necked cloak with wide sleeves that spreads like fins, sea weed and small shells, her legs lost in the dark folds of the cloth", "a coral reef at night, circles of sound drawn in ink spread from her mouth", {}),
"t_mirror": ("a round still pool in a rocky shore that reflects a different sky, with stars, while a hooded person bends over it and their reflection looks back and smiles", "Real wet rock and weed", "evening, the edge of the pool is {R}", {}),
"ch_nereo": ("a thin old man mage with a long white beard and sea-grey eyes, standing on a rock with his staff raised and counting on the fingers of the other hand", "A very long dark blue cloak with rows of embroidered waves, dripping wet, knotted counting cords at his belt", "a line of huge waves coming in behind him one after another, above them {R}", {}),

"ch_vesper": ("a tall gaunt shadow mage of about fifty, a woman with a lined pale face, deep-set open eyes, long black hair streaked with white and a thin crown of black iron thorns, looking at us", "She wears a wide layered black velvet cloak with a high collar and moth patterns embroidered along its edge", "a ruined library hall at dusk, tall broken windows, a few candles, moths in the air, and behind her head like a halo {R}", dict(body="human", pose="stand", az=112, el=-2, fov=34, zoom=1.45, shift=[0, -.27], light=[50, 48])),
"d_moth": ("a large hawk moth just opening its wings on a closed book, seen from above and a little in front", "Furry body, two feathered antennae, four wings with a grey pattern like an old drawing of rings", "a candle beside it, dust of its wings floating in the light", dict(photos=["moth/top_1", "moth/top_2"])),
"d_wisp": ("a barn owl flying silently straight towards us, wings high, feet forward holding a small lit candle", "White heart-shaped face, dark eyes, soft speckled feathers", "a dark graveyard alley, the smoke of the candle draws a thin ring around it", dict(body="owl", pose="strike", az=58, el=-6, fov=48, zoom=1.0, photos=["barnowl/fly_1", "barnowl/fly_2"])),
"d_shade": ("a black raven landing on a stone post with its wings still raised and its beak open", "Glossy feathers, shaggy throat, strong beak, one pale eye, an iron key on a string around its neck", "old cemetery gate in the fog, crows far away", dict(body="eagle", pose="strike", az=64, el=-4, fov=44, zoom=1.0, photos=["raven/side_1", "raven/side_2"])),
"d_thief": ("a thin young man with short fair hair and a crooked smile, running over a roof ridge with a glowing lantern pressed to his chest, looking back over his shoulder", "A black patched cloak with the hood blown back, soft boots", "steep roofs and chimneys at night, the light of the lantern falls through a small drawn magic circle and throws its shadow on the wall", {}),
"d_guard": ("a grim old man with a grey beard and a scarred face, kneeling behind a tall shield made from a carved gravestone", "Rusty heavy armour under a torn cloak, both hands on the stone", "rows of graves and candles in the rain, on the gravestone {R}", {}),
"d_mourner": ("a woman standing very still under a long black veil that the wind lifts, only her mouth and chin clearly seen, a candle between her hands", "Layers of thin black lace and heavy cloth drawn fold by fold", "an avenue of bare trees, her shadow on the ground has the shape of {R}", {}),
"d_digger": ("a hunched old man with a long thin white beard and a wide-brimmed hat, pushing a spade into the ground and looking up at us", "A long dirty coat, roots and pale flowers sticking out of his pockets", "a garden where white flowers grow among old bones, freshly dug furrows that follow the lines of {R}", {}),
"d_fencer": ("a pale man of about thirty with short black hair, lunging at us with a thin rapier, his back leg stretched long", "A dark coat with a high collar, the cloak spreading behind him like the wings of a bat", "a moonlit stone bridge, the tip of the blade draws a line of ink that curves into {R}", {}),
"d_bat": ("a very large fruit bat flying towards us with its wings fully spread", "Fox-like furry face with big ears and dark eyes, thin wing skin with long finger bones and veins", "a violet evening sky with a huge moon, ruined towers", dict(body="bat", pose="fly", az=54, el=-8, fov=50, zoom=.95, photos=["bat/fly_1"])),
"d_banshee": ("a woman with long white hair streaming upwards, screaming with her whole face, hands clawed beside her head", "A torn grey long-sleeved dress that breaks into drops of ink and smoke", "a moor at night, the scream spreads as black rings of ink through the air, birds falling", {}),
"d_reaper": ("a towering gaunt old king with a long white beard and hollow cheeks, climbing out of an open grave and leaning on a great scythe", "A tarnished crown, rotten royal cloak with earth falling from it, thin strong hands", "leaning gravestones under a black sky, behind his crown {R}", {}),
"d_shroud": ("an empty hooded cloak standing in the air as if someone wore it, its folds opened wide to protect a small cat in its shadow", "Heavy black velvet with silver moth embroidery, nothing but darkness inside the hood", "a dusty hall with one window, on the floor below it {R}", {}),
"d_snuff": ("two thin old fingers pinching out the flame of a candle, seen very close", "Wrinkled skin with ink stains, melted wax, the last spark and a twisting line of smoke", "darkness closing in from the sides, the smoke bends into {R}", {}),
"d_requiem": ("a great cracked bronze bell swinging in an open tower above old graves", "Green-stained bronze with an old inscription of plain lines, rope and beams", "pale mist figures rise from the graves below, the sound spreads as rings of ink", {}),
"d_terror": ("an old man sitting up in a bed and seeing the huge shadow on the wall behind him, with long claws and many pale eyes", "The shadow is made of wet black ink running down the wall", "an old castle bedroom with one candle, hard light from below", {}),
"d_adder": ("a thick adder rising out of the eye of an old skull and striking towards us with its mouth open", "Dark zigzag pattern along the back, keeled scales, copper eye with a slit pupil, two thin fangs", "dry grass and leaning stones of a forgotten grave", dict(photos=["adder/side_1", "adder/side_2"])),
"d_weaver": ("a woman of about sixty with grey hair pulled back, sitting at a tall loom and pulling a shining thread out of a candle flame", "Dark layered robe with rolled sleeves, thin skilled hands, spectacles", "the half-finished cloth on the loom shows faces and {R} in its pattern, dark attic", {}),
"d_ferry": ("a tall thin man of about fifty with a hood and a lantern on a pole, pushing a flat boat through black water", "A long wet cloak, half of his bony face lit by the lantern", "pale hands reach out of the river around the boat, fog, the light draws a wide ring on the water", {}),
"d_bargain": ("two hands shaking over an open grave, one living and ink-stained, the other only bones", "Between them a burning contract with a magic circle instead of a signature", "night, candle light from below", {}),
"ch_lazar": ("an elegant gaunt man mage of about sixty with black and grey hair combed back, rising from his chair at the head of a very long table and lifting a glass to us", "A long dark wine-coloured cloak with gold moth clasps over a black coat, thin ringed hands", "a candlelit hall, the chairs along the table are filled with pale half-drawn ghosts, behind him on the wall {R}", {}),

"ch_zeph": ("a woman mage of about thirty with short wind-blown black hair and East Asian features, standing on a cliff edge and pulling lightning down with a raised pen", "A cloak of grey feathers and pale cloth whipping in the wind, flying goggles around her neck", "above a sea of clouds, in the sky over her {R} with lightning running along its lines", {}),
"s_wren": ("a tiny wren darting straight at us, wings spread", "Round brown barred body, short cocked tail, thin beak, bright black eye, every feather drawn", "wind shown as fine curved ink lines, blurred reeds", dict(photos=["wren/side_1", "wren/side_2"])),
"s_swift": ("a swift diving steeply with its long sickle wings bent back", "Dark sooty feathers, short forked tail, big dark eye, small sparks leaving the wing tips", "the towers of a town far below, long thin speed lines of ink", dict(photos=["swift/fly_1", "swift/fly_2"])),
"s_kite": ("a young woman of about twenty with a short ponytail, jumping from one roof to the next and holding the string of a big paper kite", "A short cloak, rolled trousers, an ink pen behind her ear", "a windy town of steep roofs, on the paper of the kite {R} that lifts her", {}),
"s_owl": ("a great horned owl on a mountain rock spreading its wings wide to defend itself, head low", "Mottled feathers with every bar drawn, two ear tufts, huge round yellow eyes, feathered feet with black talons", "snow in the wind, dark peaks", dict(body="owl", pose="strike", az=70, el=-4, fov=46, zoom=.95, photos=["owl/head_1", "owl/fly_1"])),
"s_hawk": ("a giant hawk climbing steeply with a young man riding low on its back, one hand in the feathers, a short spear in the other", "Barred brown feathers, leather harness; the rider has curly brown hair, goggles and a flying cloak", "towering clouds at sunrise, small mountains below", dict(body="eagle", pose="fly", az=50, el=-10, fov=52, zoom=.95, photos=["eagle/fly_1", "eagle/head_1"])),
"s_ram": ("a white bighorn ram leaping from one rock needle to another high above the clouds", "Thick pale wool blown by the wind, large curled ridged horns, strong legs with split hooves", "deep gap below, thin ladders and rope bridges far away", dict(body="ram", pose="leap", az=56, el=-10, fov=52, zoom=1.0, photos=["ram/head_1", "ram/side_1"])),
"s_chanter": ("a black woman of about forty with long thin braids, singing with her head thrown back and both arms open", "Wide pale robes and a long scarf that the wind pulls into loops", "a stone terrace above the clouds, the wind carries leaves and lines of ink from her mouth into {R}", {}),
"s_griffin": ("a griffin leaping from a rock with its wings open, the head and wings of a golden eagle on the body of a lion", "Dark brown ruffled feathers with gold on the neck that break up into short tawny fur behind the shoulders, one smooth hooked beak without teeth, pale fierce eye", "a bare mountain top above the clouds, wind, rain far away, behind it {R}", dict(body="griffin", pose="pounce", az=44, el=-6, fov=46, roll=4, zoom=1.15, shift=[-.04, .08], photos=["eagle/head_1", "eagle/fly_1"])),
"s_roc": ("a giant golden eagle diving with its talons thrown forward and its beak open, small ships of the air fleeing below it", "Dark wet feathers with a golden neck, some long wing feathers broken, yellow scaled feet with black talons", "a black storm cloud with one break of white light, lightning", dict(body="eagle", pose="dive", az=60, el=-10, fov=55, roll=8, zoom=1.15, photos=["eagle/head_1", "eagle/fly_1"])),
"s_djinn": ("a huge muscular man with a shaved head and a short black beard, arms crossed, his body growing out of a turning column of storm cloud", "Heavy gold bracelets, skin with fine scars like lightning", "the cloud pours out of a small open ink bottle that stands on a rock, above him {R}", {}),
"s_wyrm": ("a very long horned serpent dragon winding through storm clouds towards us, mouth open", "Pale scales like a python, head of a monitor lizard with swept horns, long whiskers and a ragged mane, four short clawed legs", "lightning runs along its spine, the loops of its body close into {R}", dict(photos=["monitor/head_1", "snake/head_1"])),
"s_gust": ("a strong gust of wind tearing dozens of written pages out of an open book and sweeping them over a hill", "Real paper sheets, each one bent by the wind, on some of them drawn circles", "tall grass pressed flat, wide sky with long thin ink lines of wind", {}),
"s_bolt": ("one huge branching bolt of lightning striking a mountain peak", "Rock exploding, hard white light with deep black shadows", "a black cloud in which {R} opens exactly above the peak", {}),
"s_updraft": ("paper lanterns, feathers and a hooded traveller with an open cloak lifted together by a rising spiral of wind", "The cloak full of air like a sail, boots off the ground, surprised happy face of an old man", "a deep canyon below, the spiral is drawn with fine rings of ink", {}),
"s_squall": ("a wall of black cloud and slanting rain rolling over a mountain ridge towards a small stone watchtower", "Real heavy cloud with torn edges, the tower's one lit window", "inside the cloud small lightnings, wind bending the last trees", {}),
"s_juno": ("a tall woman of about forty-five with a grey streak in her black hair, blowing a long curved horn on a tower top, cloak and hair flying", "Light armour of brass plates over pale cloth, a satchel of messages", "behind her many birds take off, the sound leaves the horn as rings of ink", {}),
"s_crane": ("a tall crane dancing in the wind, wings wide, one leg lifted, its neck stretched up", "Grey feathers with black tips, red crown, long thin legs", "snow and bent reeds, the sweep of its wings leaves a curved line of ink", dict(photos=["crane/side_1", "crane/fly_1"])),
"s_flock": ("a huge flock of starlings turning in the evening sky, the nearest birds big and sharp in front of us, the far ones like dust", "Speckled glossy feathers, pointed wings and beaks", "above a marsh, the whole flock bends into the rings of {R}", dict(photos=["starling/fly_1", "starling/fly_2"])),
"s_chain": ("lightning jumping through a row of iron towers one after another towards us", "White branching bolts, sparks, melting iron", "a bare ridge at night, on each tower a small drawn magic circle lights up", {}),
"ch_ravik": ("a strong man mage of about thirty-five with dark brown skin and a shaved head, throwing his third punch at us with lightning around his fist", "A sleeveless long coat and a torn half-cloak, the third one shining", "a rooftop in heavy rain at night, two broken magic circles hang in the air behind him and he strikes through {R}", {}),

"ch_brokk": ("a broad old king with a long braided grey beard and a plain iron crown, sitting forward on a stone throne with both hands on a great stone hammer", "A heavy fur cloak over mail, small kind stern eyes, big worn hands", "a carved hall inside the mountain, light from above, on the floor in front of him {R} cut into the stone", {}),
"r_pebble": ("a pika sitting upright on a rock and holding a shining pebble in its front paws", "Round grey-brown furry body, short round ears, whiskers, no visible tail", "high mountain stones with lichen, on the pebble a tiny drawn magic circle", dict(photos=["pika/side_1", "pika/side_2"])),
"r_mole": ("a mole breaking up out of the ground with both front paws spread", "Velvet black fur, pink naked snout, very broad pink digging hands with long claws, hardly visible eyes", "flying crumbs of earth, roots, lantern light in the tunnel behind it", dict(photos=["mole/side_1", "mole/side_2"])),
"r_shield": ("a strong young woman with a thick blonde braid, pushing forward behind a big round iron-bound shield, teeth clenched", "Fur-trimmed tunic, mail, a short grey cloak", "snow blown against her, deep footprints, on the shield {R}", {}),
"r_goat": ("an alpine ibex climbing an almost vertical cliff, looking down at us", "Very long backward-curving ridged horns, short beard, sturdy grey-brown body, split hooves on tiny ledges", "bare rock face with ice, a valley far below", dict(photos=["ibex/side_1", "ibex/side_2"])),
"r_smith": ("a stout woman of about fifty with red braided hair and strong arms, cutting a glowing line into a stone tablet with hammer and chisel", "Leather apron, rolled sleeves, spectacles, stone dust on her face", "a workshop deep in the mountain, on the tablet {R} almost finished", {}),
"r_golem": ("a giant armadillo turning towards us and raising its armoured back", "A banded shell of cracked red-brown plates like baked clay, long snout, small upright ears, four short legs with large digging claws, armoured tail", "a clay pit with broken pots, dust", dict(photos=["armadillo/side_1", "armadillo/side_2"])),
"r_bear": ("a huge cave bear coming out of its cave and roaring", "Very heavy shoulders with a hump, broad steep forehead, thick shaggy brown fur, long claws", "snow in front of the cave, old hand prints and animals painted on the rock", dict(body="bear", pose="roar", az=40, el=-6, fov=52, zoom=1.05, photos=["bear/head_1", "bear/side_1"])),
"r_miner": ("a short sturdy man with a dark beard and a candle on his leather helmet, swinging a pickaxe over his shoulder at a wall of rock", "Dusty clothes, thick gloves, rope and lamp", "a narrow shaft, crystals in the rock light up in the shape of {R}", {}),
"r_ogre": ("a giant old silverback gorilla standing upright and lifting a huge boulder above its head with both arms, roaring", "Powerful chest, long arms, dark fur grey on the back, plates of grey stone grown on its shoulders", "a mountain pass, smaller stones rolling down", dict(photos=["gorilla/side_1", "gorilla/head_1"])),
"r_wurm": ("a colossal python bursting out of a rock face towards us, jaws open", "Thick body covered with heavy grey scales like slate, broad wedge head, pale mouth with rows of curved teeth", "breaking rocks and dust, a tiny miner running away with a lamp", dict(body="serpent", pose="lunge", az=46, el=-8, fov=58, zoom=1.15, photos=["python/head_1", "snake/head_1"])),
"r_titan": ("a colossal woolly mammoth walking through a mountain valley towards us", "Long shaggy brown fur to its knees, two very long curved tusks, high domed head, long trunk, on its back a snowy ridge with small pines", "the valley houses are no higher than its feet, snow clouds", dict(photos=["elephant/head_1", "elephant/side_1"])),
"r_wall": ("a hand pressing a drawn paper circle on the ground, and a thick wall of rough stone blocks rising right in front of it", "Real heavy granite with earth still falling from it", "a storm of arrows breaks on the far side, on the wall {R}", {}),
"r_crush": ("huge boulders and dust tumbling down a steep mountain slope at us", "Real broken granite, splinters, one tree snapped in half", "high on the slope the broken edge has the curve of {R}", {}),
"r_forge": ("a stone anvil with a hammer striking it, held by a strong arm, and the lines of a magic circle jumping up from the anvil as sparks", "Scarred anvil, glowing metal, flying scale", "a dark forge inside the mountain", {}),
"r_mend": ("two old hands joining the halves of a cracked round stone seal, gold running into the crack", "Carved stone with rings and simple marks, molten gold, dust", "a workbench with brushes, pens and small bowls of gold", {}),
"r_beetle": ("a big stag beetle standing its ground with open jaws, seen from very low in front", "Black shell polished like onyx, six jointed legs, two antler-like jaws, a worn magic circle drawn on its wing covers", "pebbles and dry grass that look huge", dict(photos=["beetle/top_1", "beetle/top_2"])),
"r_tor": ("a great shaggy yak bull sliding down a scree slope in a cloud of stones, head low", "Black hair hanging to the ground, wide curved horns hung with small bells and prayer cords, heavy hump", "a landslide behind it, a high pass with stone piles", dict(body="bull", pose="charge", az=52, el=-8, fov=54, roll=-8, zoom=1.0, photos=["bison/side_1", "bison/head_1"])),
"r_giant": ("a giant ground sloth asleep, curled on its side like a hill, under snow and small pine trees", "Coarse grey fur, huge curved claws folded, a broad peaceful face", "a traveller has put up a small tent against its shoulder without noticing, stars, its breath makes mist", {}),
"r_quake": ("a street of old stone houses breaking apart as the ground lifts in great plates", "Cracks, falling tiles, dust, a cart sliding", "seen from above the cracks in the ground follow {R}", {}),
"ch_marga": ("a big heavy woman mage of about sixty with short grey hair and a square calm face, standing in an open gateway with her feet planted and one palm held out to stop us", "A thick grey wool cloak with a stone clasp and embroidered walls along the hem, an iron key ring at her belt", "a mighty mountain gate built of huge stones, in front of her palm {R}, arrows hanging still in the air", {}),
}

ALTS = {
"ch_vael": ("seen from below as he jumps down from a burning wall straight at us, his cloak full of fire, one hand throwing a blazing magic circle towards us", "a night city on fire, molten metal raining, orange against deep blue", {}),
"ch_ashka": ("seen from above as she spins in the middle of the street, hundreds of sparks in every colour of fire whirling around her like a galaxy, laughing", "lanterns and fireworks over the roofs, hot orange, pink and gold", {}),
"c_ram": ("crashing through a burning gate towards us, horns first, splinters everywhere", "red-hot iron flying, orange and deep crimson light", dict(body="ram", pose="leap", az=34, el=-12, fov=64, zoom=1.1, photos=["ram/head_1", "ram/head_2"])),
"c_drake": ("seen from below as the dragon breathes a stream of fire past us and the rider stands in the saddle with the burning lance raised", "sunset clouds in red, gold and violet", dict(body="dragon", pose="pounce", az=36, el=-24, fov=66, zoom=1.0, photos=["monitor/head_1"])),
"c_colossus": ("breaking out of a lava lake at us, its horn up, liquid rock running off its back", "fountains of lava, glowing orange and black, violet smoke", dict(body="rhino", pose="rear", az=40, el=-16, fov=64, zoom=1.0, photos=["rhino/head_1", "rhino/head_2"])),
"c_thrower": ("in the air above us with a great fireball held over his head in both hands", "a battlefield at dusk far below, yellow and crimson fire light, teal smoke", {}),
"c_bellows": ("leaping right at us with its glowing throat blown up and a long jet of fire from its mouth, legs stretched behind", "a forge exploding with sparks, orange, gold and dark blue", dict(photos=["frog/side_1"])),
"c_phoenix": ("diving at us with wings swept back, its tail of fire drawing a burning spiral behind it", "a violet dawn sky with golden clouds", dict(body="eagle", pose="dive", az=44, el=-16, fov=64, roll=-14, zoom=1.1, photos=["eagle/fly_1", "eagle/head_1"])),
"ch_oma": ("rising into the air on a giant root with her white hair and cloak flying, both arms open", "a whole forest bursting into blossom around her at once, emerald, gold and pink", {}),
"ch_rowan": ("leaping over us from a huge root with his living staff swung high, leaves bursting from his cloak", "golden evening light through green leaves, red berries and petals in the air", {}),
"g_ent": ("bursting out of a river at full gallop, water and leaves flying from its huge antlers", "autumn forest in scarlet, orange and gold, blue water", dict(photos=["moose/side_1", "moose/head_1"])),
"g_elder": ("seen from directly below as it steps over us, roots and waterfalls falling from its shell forest", "rainbow in the spray, bright green and turquoise light", dict(body="tortoise", pose="walk", az=30, el=-26, fov=70, zoom=1.2, photos=["tortoise/head_1", "tortoise/side_1"])),
"g_titan": ("rearing up among falling giant trees, bellowing at the sky", "a green storm of leaves and flowers, golden light behind", dict(body="bull", pose="rear", az=48, el=-18, fov=62, zoom=1.0, photos=["bison/head_1", "bison/side_1"])),
"g_warden": ("striking down at us with both paws, mouth wide open", "moonlit forest with glowing blue mushrooms and green fireflies", dict(body="bear", pose="pounce", az=34, el=-14, fov=64, zoom=1.05, photos=["bear/head_1", "bear/stand_1"])),
"g_shepherd": ("running down a hillside in the middle of a stampede of deer, goats and birds, crook held high, laughing", "a meadow full of poppies and cornflowers, warm morning light", {}),
"ch_seren": ("floating upside down in the middle of a huge turning sphere of sea water, cloak and hair streaming, whales of light around her", "turquoise, deep blue and coral pink light", {}),
"ch_nereo": ("surfing on the crest of a gigantic wave with his staff pointed at us, his long beard and cloak in the wind", "twelve waves behind each other under a blazing orange sunset, emerald water", {}),
"t_newt": ("leaping out of a curling wave, her hands pulling long ropes of water after her", "sunlit emerald and turquoise water, golden spray", {}),
"t_eel": ("twisting in a tight spiral around a sunken lantern, its jaws open right in front of us", "glowing coral reef in violet, pink and electric blue", dict(body="moray", pose="lunge", az=30, el=-12, fov=70, roll=14, zoom=1.2, photos=["moray/head_1", "moray/head_2"])),
"t_ray": ("seen from below against the sun as it flies over us out of the water, wings wide", "a rainbow in the spray, turquoise sea, orange thunderheads", dict(photos=["manta/top_1", "manta/top_2"])),
"t_levi": ("coiling around a whole sailing ship and roaring down at us", "a green and violet storm sky, glowing sea, lightning", dict(body="moray", pose="lunge", az=36, el=-24, fov=70, roll=-10, zoom=1.15, photos=["moray/head_1", "moray/head_2"])),
"t_turtle": ("banking hard through a coral canyon, a whole lit town with tiny windows on its shell", "a thousand coloured fish, turquoise, orange and magenta corals", dict(photos=["seaturtle/side_1", "seaturtle/side_2"])),
"t_siren": ("rushing up at us from the deep with her arms open and her hair spread like red fire, singing", "glowing jellyfish, violet and teal water, golden rings of sound", {}),
"ch_vesper": ("rising above a broken throne as her black cloak bursts into a storm of hundreds of violet moths, one hand reaching at us", "stained glass exploding in violet, magenta and gold light", {}),
"ch_lazar": ("leaping onto the long table and running at us along it with his glass in one hand, plates and candles flying, ghosts cheering", "violet ghost light and golden candle light, deep red cloth", {}),
"d_digger": ("swinging his spade high as giant pale flowers and skeleton arms burst out of the ground around him", "toxic green and violet moonlight, huge orange moon", {}),
"d_fencer": ("falling from the sky towards us with his rapier first, cloak open like bat wings", "a blood red moon over violet clouds and cathedral towers", {}),
"d_bat": ("bursting out of a stained glass window straight at us, wings filling the whole picture", "splinters of coloured glass, magenta, violet and amber light", dict(body="bat", pose="strike", az=30, el=-14, fov=70, zoom=1.15, photos=["bat/fly_1"])),
"d_banshee": ("flying at us in a spiral, her scream tearing the sky open", "icy turquoise and violet light, broken rings of sound", {}),
"d_reaper": ("swinging his great scythe in a wide arc at us, his crown burning with violet fire", "an army of ghosts behind him, violet, acid green and gold", {}),
"d_ferry": ("standing in his boat as it plunges down a waterfall of glowing souls, lantern thrown forward, cloak flying", "turquoise ghost light, deep violet, golden lantern", {}),
"ch_zeph": ("falling backwards through the sky and laughing, drawing a blazing circle of lightning above herself with both hands", "sunrise above the clouds in gold, rose and bright blue", {}),
"ch_ravik": ("in the air with his knee up, smashing his lightning fist down into the ground in front of us", "neon blue and gold lightning, wet roofs, violet rain", {}),
"s_griffin": ("diving at us through a ring of clouds with its claws open", "golden sunrise light, deep blue sky, rays", dict(body="griffin", pose="leap", az=32, el=-18, fov=66, roll=-10, zoom=1.05, photos=["eagle/head_1", "eagle/fly_1"])),
"s_roc": ("carrying off a whole ship's mast in its talons, wings beating over us", "a burning orange sky with a violet thunderstorm", dict(body="eagle", pose="strike", az=40, el=-24, fov=68, roll=10, zoom=1.0, photos=["eagle/fly_1", "eagle/head_1"])),
"s_djinn": ("exploding out of the clouds with both arms reaching for us, lightning between his hands", "gold, turquoise and violet storm light", {}),
"s_wyrm": ("looping around a floating mountain temple and rushing at us with open jaws", "scales shining gold, jade and rose, bright clouds at sunset", dict(photos=["monitor/head_1", "snake/head_1"])),
"ch_brokk": ("swinging his great stone hammer in a full circle at us, beard and fur cloak flying, the ground jumping up in blocks", "molten gold in the cracks, crystals in blue and amber", {}),
"ch_marga": ("slamming both palms forward as a gigantic glowing gate of stone rises behind her and arrows shatter", "amber and turquoise light in the marks, snow and sparks", {}),
"r_ogre": ("jumping down at us with a glowing boulder held in both hands, roaring", "volcanic orange light, blue mountain night, sparks", dict(photos=["gorilla/head_1", "gorilla/side_1"])),
"r_wurm": ("shooting up out of a crystal cave in a spiral, jaws open above us", "amethyst, emerald and amber crystals glowing", dict(body="serpent", pose="lunge", az=34, el=-24, fov=70, roll=12, zoom=1.1, photos=["python/head_1", "snake/head_1"])),
"r_titan": ("rearing with its trunk and huge tusks raised above us, snow flying from its fur", "northern lights in green and magenta over snowy mountains", dict(photos=["elephant/head_1", "elephant/side_1"])),
"r_tor": ("leaping over a chasm in an avalanche, coloured prayer flags torn along by its horns", "bright blue sky, flags in red, yellow, green and blue, sunlit snow", dict(body="bull", pose="leap", az=44, el=-16, fov=62, zoom=1.0, photos=["bison/side_1", "bison/head_1"])),
"r_giant": ("awake at last and rising up with snow and trees falling from its back, one huge clawed arm reaching over us", "sunrise in orange and rose over blue snow", {}),
}

SHORT = {
"ch_vael": "a fire mage of about forty, a man with a broken nose, short rough red-brown hair, stubble and a burn scar on one cheek",
"ch_ashka": "a short sturdy old woman mage with brown wrinkled skin, white hair in a loose knot and bright eyes",
"c_ram": "an enormous old ram",
"c_drake": "a dark red dragon with a man in a long hooded cloak riding on its shoulders",
"c_colossus": "an enormous old rhinoceros",
"c_thrower": "a huge bald man with a thick black beard, roaring",
"c_bellows": "a huge warty toad",
"c_phoenix": "a great bird of prey made of feathers and fire",
"ch_oma": "a very old woman druid with long white hair full of leaves, deep wrinkles and a strong face",
"ch_rowan": "a lean man of about thirty-five with brown skin, long dark hair tied back and a short beard",
"g_ent": "an enormous bull moose",
"g_elder": "an immense ancient tortoise as big as a hill",
"g_titan": "a gigantic bison bull",
"g_warden": "a huge bear",
"g_shepherd": "a tall old black man with a short white beard and kind eyes",
"ch_seren": "a woman mage of about forty-five with black skin and short silver hair",
"ch_nereo": "a thin old man mage with a long white beard and sea-grey eyes",
"t_newt": "a strong woman of about thirty with long black wet hair and brown skin",
"t_eel": "a giant moray eel",
"t_ray": "a giant manta ray",
"t_levi": "a colossal sea serpent built like a giant moray eel",
"t_turtle": "an enormous sea turtle",
"t_siren": "a pale woman of about thirty with long red-brown hair",
"ch_vesper": "a tall gaunt shadow mage of about fifty, a woman with a lined pale face, long black hair streaked with white and a thin crown of black iron thorns",
"ch_lazar": "an elegant gaunt man mage of about sixty with black and grey hair combed back",
"d_digger": "a hunched old man with a long thin white beard and a wide-brimmed hat",
"d_fencer": "a pale man of about thirty with short black hair",
"d_bat": "a very large fruit bat",
"d_banshee": "a screaming woman with long white hair",
"d_reaper": "a towering gaunt old king with a long white beard and hollow cheeks",
"d_ferry": "a tall thin man of about fifty with a hood",
"ch_zeph": "a woman mage of about thirty with short wind-blown black hair and East Asian features",
"ch_ravik": "a strong man mage of about thirty-five with dark brown skin and a shaved head",
"s_griffin": "a griffin, the head and wings of a golden eagle on the body of a lion",
"s_roc": "a giant golden eagle",
"s_djinn": "a huge muscular man with a shaved head and a short black beard whose lower body is a column of storm cloud",
"s_wyrm": "a very long horned serpent dragon with four short clawed legs",
"ch_brokk": "a broad old king with a long braided grey beard and a plain iron crown",
"ch_marga": "a big heavy woman mage of about sixty with short grey hair and a square face",
"r_ogre": "a giant old silverback gorilla",
"r_wurm": "a colossal python",
"r_titan": "a colossal woolly mammoth",
"r_tor": "a great shaggy yak bull",
"r_giant": "a giant ground sloth as big as a hill",
}

PAPER = "Realistic black ink drawing with pen and brush on warm cream paper: deep black brush shadows, very fine hatching, diluted ink washes for the air"
UI = {
"title": ((768, 1344), "The tall page of an old storybook. In the upper half crooked stone towers with bridges, ladders and lit windows stand at the far left and the far right edge, tiny hooded mages with pens on the balconies, and between the towers in the empty pale sky hangs {R}, very big and very light. The whole middle of the sky and the whole lower half of the page are empty cream paper. " + PAPER + ", almost no colour except one muted wash of burnt vermilion in the clouds at the edges. No text, no letters, no frame."),
"title_wide": ((1408, 768), "A single wide ink drawing that fills the whole picture to every edge, no book, no fold: an old town of steep roofs, towers and bridges on hills along the bottom, tiny hooded mages on the roofs drawing in the air with pens, and above the town in a big empty pale sky {R}, gigantic and very light, some birds. The upper two thirds are mostly empty cream paper. " + PAPER + ", almost no colour except one muted wash of burnt vermilion near the horizon. No text, no letters, no frame."),
"table": ((768, 1344), "One empty sheet of old warm cream drawing paper seen from straight above, filling the whole picture: soft fibres, a few very pale tea stains, a few tiny dried ink drops near the edges, slightly darker worn edges. Nothing is drawn on it. Even soft light, very quiet, no objects, no text."),
"table_wide": ((1408, 768), "One empty wide sheet of old warm cream drawing paper seen from straight above, filling the whole picture: soft fibres, a few very pale tea stains, a few tiny dried ink drops near the edges, slightly darker worn edges. Nothing is drawn on it. Even soft light, very quiet, no objects, no text."),
"cinder": ((1152, 640), "A wide landscape of a volcano with a fortress of forges and chimneys on its slope, smoke, glowing openings, tiny figures on a stair. " + PAPER + ", one muted wash of burnt vermilion. The edges fade into empty cream paper. No text, no frame."),
"grove": ((1152, 640), "A wide landscape of an ancient forest with giant trees, small houses and stairs built around the trunks, ferns, mist. " + PAPER + ", one muted wash of moss green. The edges fade into empty cream paper. No text, no frame."),
"tide": ((1152, 640), "A wide landscape of a rocky sea coast with a round observatory tower, huge waves, gulls and small sailing ships. " + PAPER + ", one muted wash of deep sea blue. The edges fade into empty cream paper. No text, no frame."),
"dusk": ((1152, 640), "A wide landscape of a ruined cathedral and old graveyard at dusk, bare trees, moths and a row of tiny lanterns. " + PAPER + ", one muted wash of dusty violet. The edges fade into empty cream paper. No text, no frame."),
"storm": ((1152, 640), "A wide landscape of sharp mountain peaks above the clouds with wooden towers, rope bridges and flying birds, far lightning. " + PAPER + ", one muted wash of old gold. The edges fade into empty cream paper. No text, no frame."),
"stone": ((1152, 640), "A wide landscape of a giant gate and halls carved into a snowy mountain wall, stairs, tiny travellers with a cart. " + PAPER + ", one muted wash of bronze brown. The edges fade into empty cream paper. No text, no frame."),
}

BRIEFS.update({'g_archer': ('a lean weathered woman ranger of about thirty-five seen in full profile, drawing a longbow: her front arm straight out holding the middle of the bow, her back hand pulling the string to her cheek, one arrow pointing to the right', 'Short dark hair, a scar through one eyebrow, a hooded cloak of leaves and dark wool, leather arm guard; the two curved limbs of the bow are equal above and below her fist', 'the branches of a high tree, small rings of ink around the arrow tip', {}), 'g_warden': ('a huge wild brown bear rearing on its hind legs with its mouth open in a roar, both front paws hanging in front of its belly with the long curved claws pointing down', 'A real animal with round heavy body, short hind legs, no clothes; dark shaggy fur in clumps, moss and small ferns growing on its shoulders and back', 'a ring of old standing stones in the forest, on the ground {R}', {'photos': ['bear/stand_1', 'bear/head_1']}), 't_minnow': ('a sunburnt working diver of about forty with a broken nose, stubble and wet short hair, diving steeply down through clear water with a short spear held in one hand, air bubbles streaming', 'Simple sleeveless linen diving clothes, rope belt with a glass ink bottle, bare feet, strong lined realistic face', 'shafts of light, a sunken stone arch, small fish fleeing', {}), 't_fry': ('a flying fish in the air seen from above and behind, its two very long side fins spread flat left and right like the wings of a glider, as long as its body', 'Slim torpedo-shaped silver-blue body, transparent fins with fine rays, smooth back, big round eye, forked tail whose lower half still draws a line in the water', 'just above a breaking wave, spray, others gliding far behind', {'photos': ['flyingfish/side_1', 'flyingfish/side_2']}), 't_eel': ('a giant moray eel gliding out of a hole in a wreck, its long thick ribbon of a body in one big S curve, its mouth open', 'A fish without any legs or arms: smooth scaleless dark skin with a pattern of pale rings, one low soft fin running along the whole back, needle teeth, small white eye', 'broken ship ribs in deep dark water, silver fish fleeing', {'photos': ['moray/head_1', 'moray/head_2']}), 't_ray': ('a giant manta ray leaping out of the sea seen from below, showing its flat white belly', 'A flat diamond-shaped body with two broad pointed wings, five gill slits on each side of the belly, a very wide straight mouth between two curled lobes, small eyes far out at the sides of the head, thin whip tail, water pouring off', 'storm clouds and a wild sea, in the clouds above {R}', {'photos': ['manta/top_1', 'manta/top_2']}), 't_gull': ('a white herring gull in flight seen from the side and a little below, both grey wings raised, a small brass message tube tied to one pink leg', 'Two wings with black tips, clean white head, yellow beak open in a cry, pale yellow eye with a black pupil', 'spray and a harbour with crooked towers below', {'photos': ['gull/fly_1', 'gull/fly_2']}), 't_octo': ('a common octopus sitting on a pile of old books under water, the thin tip of one arm curled around a pen, another arm curled around a glass ink bottle', 'Every limb is an octopus arm with two rows of suckers, eight arms in all; soft bag-like head, textured skin, clever eye with a flat pupil', 'a sunken library, ink curling away from the pen into {R}', {'photos': ['octopus/side_1', 'octopus/side_2']}), 'd_moth': ('one large hawk moth resting with open wings, seen straight from above, perfectly symmetrical', 'Furry body, two feathered antennae, two long front wings and two short back wings with a grey pattern like an old drawing of rings', 'an old stone wall at night, dust of its wings floating in candle light', {'photos': ['moth/top_1', 'moth/top_2']}), 'd_wisp': ('a barn owl flying straight towards us, both wings spread wide to the left and right, its feet forward holding a small lit candle', 'White heart-shaped face in the middle of the picture, dark eyes, soft speckled feathers, two equal wings', 'a dark graveyard alley, the smoke of the candle draws a thin ring around it', {'photos': ['barnowl/fly_1', 'barnowl/fly_2']}), 'd_thief': ('a thin man of about forty-five with a gaunt lined face, grey stubble and a crooked smile, running over a roof ridge with a glowing lantern pressed to his chest, looking back over his shoulder', 'A black patched cloak with the hood blown back, thinning fair hair, soft boots', 'steep roofs and chimneys at night, the light of the lantern throws the shadow of a magic circle on the wall', {}), 'd_fencer': ('a pale nobleman of about forty-five with a long lined face, hollow cheeks and grey at the temples, lunging at us with a thin rapier, his back leg stretched long', 'A dark coat with a high collar, a torn cloak spreading behind him', 'a moonlit stone bridge, the tip of the blade draws a line of ink that curves into {R}', {}), 'd_snuff': ('a burning candle in an iron holder being snuffed out by a small brass candle snuffer lowered from above on a thin handle', 'Melted wax, the last bright spark and a twisting line of smoke rising past the snuffer', 'darkness closing in from the sides, the smoke bends into {R}', {}), 'd_requiem': ('a great cracked bronze bell swinging in an open tower above old graves', 'Smooth green-stained bronze without any writing, two plain raised bands, one long crack, rope and beams', 'pale mist figures rise from the graves below, the sound spreads as rings of ink', {}), 'd_bargain': ('one living old hand and one skeleton hand shaking hands, seen from the side, exactly two arms coming in from the left and the right edge', 'Ink stains and a worn black sleeve on the living arm, clean bones and a rotten lace cuff on the other, wax dripping from between their palms', 'night over an open grave, candle light from below, under the hands {R}', {}), 'ch_zeph': ('a weathered woman mage of about forty-five with East Asian features, strong cheekbones, lines around her narrowed eyes and wind-blown black hair with one white streak, standing on a cliff edge and pulling lightning down with a raised pen', 'A cloak of grey feathers and pale cloth whipping in the wind, flying goggles around her neck, real portrait face', 'above a sea of clouds, in the sky over her {R} with lightning running along its lines', {}), 's_swift': ('a common swift in a steep dive, its two very long narrow wings curved back like one thin sickle, much longer than its small body', 'A small cigar-shaped sooty black body, tiny beak, pale throat, big dark eye, short forked tail, legs not visible', 'the towers of a town far below, long thin speed lines of ink', {'photos': ['swift/fly_1', 'swift/fly_2']}), 's_hawk': ('a giant hawk gliding with both broad wings spread wide, a bearded man of about thirty-five riding low on its back, one hand in the feathers, a short spear in the other', 'Barred brown feathers, leather harness, yellow hooked beak; the rider has curly brown hair, leather goggles and a flying cloak', 'towering clouds at sunrise, small mountains below', {'photos': ['eagle/fly_1', 'eagle/head_1']}), 's_griffin': ('a griffin standing proud on a rock in profile, both great eagle wings raised behind it: the feathered head of a golden eagle with a big hooked yellow beak, eagle front feet with talons, and the body, back legs and tufted tail of a lion', 'Dark brown feathers with gold on the neck that break up into short tawny fur behind the shoulders, pale fierce eye', 'a bare mountain top above the clouds, wind, behind it {R}', {'photos': ['eagle/head_1', 'lion/side_1']}), 's_chain': ('a chain of lightning jumping from the tip of one old crooked stone tower to the next, four medieval towers in a row coming towards us', 'White branching bolts, sparks, slates flying off the pointed roofs', 'a bare ridge at night, over each tower a small drawn magic circle lights up', {}), 'r_goat': ('an alpine ibex standing on a tiny ledge of a steep cliff, its whole body seen from the side, head turned to us', 'Two thick ridged horns of equal length curving backwards over its neck, short beard, sturdy grey-brown body, four thin legs with split hooves', 'bare rock face with ice, a valley far below', {'photos': ['ibex/side_1', 'ibex/side_2']}), 'r_ogre': ('a giant old silverback gorilla leaning on the knuckles of one long arm and holding a huge boulder on its shoulder with the other, roaring', 'A real gorilla: high crest on the head, wide flat nose, big round belly covered in dark fur, short bent back legs, very long arms, silver fur on the back, grey stone plates grown on its shoulders', 'a mountain pass, smaller stones rolling down', {'photos': ['gorilla/side_1', 'gorilla/head_1']}), 'r_forge': ("a heavy smith's hammer striking a glowing bar on a stone anvil, one strong bare forearm coming in from the right holding the wooden handle near its end, the hammer head down on the metal", 'Scarred anvil, glowing metal, flying scale, the lines of a magic circle jumping up from the anvil as sparks', 'a dark forge inside the mountain', {}), 'r_mend': ('a cracked round stone seal standing upright on a block, molten gold running down into its crack from a small iron ladle that pours from above', 'Carved stone with rings and simple marks, bright gold, steam and dust', 'an old vaulted workshop, pens and small bowls in the shadow', {}), 'r_beetle': ('a big stag beetle standing its ground, seen from above and to the side like in an old natural history book', 'Black shell polished like onyx, a small flat head with two large antler-like jaws in front and two thin bent feelers, a shield behind the head, closed wing covers with a worn magic circle drawn on them, exactly six jointed legs', 'pebbles and dry grass that look huge', {'photos': ['beetle/top_1', 'beetle/top_2']}), 'ch_marga': ('a big heavy woman mage of about sixty with short grey hair and a square calm face, standing in an open gateway with her feet planted and one open palm raised towards us to stop us', 'A thick grey wool cloak with a stone clasp and embroidered walls along the hem, an iron key ring at her belt', 'a mighty mountain gate built of huge stones, on the paving around her feet {R}, broken arrows on the ground', {})})

ALTS.update({'c_colossus': ('charging straight at us through a lake of lava, its one head low and its big horn pointing at us, liquid rock flying from its feet', 'fountains of lava, glowing orange and black, violet smoke', {'photos': ['rhino/head_1', 'rhino/head_2']}), 'g_titan': ('galloping straight at us out of the forest on its four legs, head low, horns forward, earth and torn roots flying', 'a green storm of leaves and flowers, golden light behind', {'photos': ['bison/head_1', 'bison/side_1']}), 'g_shepherd': ("running down a hillside in the middle of a stampede of deer, goats and birds, holding a long shepherd's crook taller than himself in one hand, laughing", 'a meadow full of poppies and cornflowers, warm morning light', {}), 'ch_seren': ('standing upright in the air in the upper half of the picture inside a huge turning sphere of sea water, arms thrown wide, cloak and hair streaming upwards, whales of light circling her', 'turquoise, deep blue and coral pink light', {}), 't_ray': ('leaping high over us out of the water and seen from directly below, its flat white belly with five gill slits on each side, both broad wings spread left and right, its wide straight mouth between two curled lobes', 'a rainbow in the spray, turquoise sea, orange thunderheads', {'photos': ['manta/top_1', 'manta/top_2']}), 'ch_nereo': ('walking barefoot down the curling crest of a gigantic wave as if it were a stair, his long wooden staff pointed at us, his long beard and cloak in the wind', 'more giant waves behind each other under a blazing orange sunset, emerald water', {}), 'd_fencer': ('leaping down from a roof towards us with his rapier first, coat and torn cloak flying behind him', 'a blood red moon over violet clouds and cathedral towers', {}), 'd_bat': ('bursting out of a stained glass window straight at us, its one furry fox-like head in the middle, both leathery wings spread wide to the left and right edges of the picture, two small feet hanging below', 'splinters of coloured glass, magenta, violet and amber light', {'photos': ['bat/fly_1']}), 'ch_zeph': ('leaping through the sky and laughing, drawing a blazing circle of lightning above herself with both hands', 'sunrise above the clouds in gold, rose and bright blue', {}), 'ch_ravik': ('leaping at us through the rain with one fist pulled back and the other fist forward full of lightning, both boots in the air', 'a narrow street at night, electric blue and violet light, splashing puddles', {}), 'r_titan': ('marching straight at us through deep snow on its four thick legs, trunk raised high, two long curved tusks', 'an aurora in green and magenta over snowy mountains, snow flying', {'photos': ['elephant/head_1', 'elephant/side_1']}), 'r_giant': ('bursting up out of deep snow towards us on all four paws with its mouth open, pine trees and snow sliding off its back', 'a pink and orange winter sunrise over blue snow, snow dust flying', {'photos': ['bear/head_1', 'bear/field_1']})})
SHORT.update({'d_fencer': 'a pale nobleman of about forty-five with a long lined face, hollow cheeks and grey at the temples', 'ch_zeph': 'a weathered woman mage of about forty-five with East Asian features, strong cheekbones, lines around her eyes and wind-blown black hair with one white streak', 'd_bat': 'a very large fruit bat, a real animal with exactly one head', 'c_colossus': 'one enormous old rhinoceros, a real animal with one head', 'r_titan': 'a colossal woolly mammoth, a real animal with long shaggy brown fur'})
ALTS["r_giant"] = ("awake at last, bursting up out of deep snow towards us, broad peaceful sloth face, two long shaggy arms with three huge curved claws each reaching forward, pine trees and snow sliding off its back", "a pink and orange winter sunrise over blue snow, snow dust flying", {})

BRIEFS.update({
"c_drake": ("a dark red dragon gliding towards us out of the smoke with both of its wings spread wide to the left and to the right, a man in a long hooded cloak sitting on its shoulders and holding on to its neck with both hands", "Pebbled lizard skin, two leather wings with visible finger bones, two swept horns, four legs tucked under the belly; the rider has a real weathered face", "above a burning valley at dusk, {R} opening in the smoke behind them", {"photos": ["monitor/head_1"]}),
"c_drums": ("one huge round war drum of hide and black iron standing on a wooden frame, a strong bald man behind it striking the skin with two thick padded drumsticks, one stick in each raised fist", "Sweat on his bare arms, a leather vest, rope lacing all around the drum", "a mountain camp at dusk with torches on poles, the stroke throws {R} out of the drum skin like a ripple", {}),
"c_bellows": ("a huge warty toad squatting low on its four legs, its throat blown up into a great smooth round sac and its wide mouth closed", "Brown bumpy skin, a dull orange glow of coals shining through the thin skin of the throat sac, golden eyes with flat pupils", "the stone floor of a forge with an anvil and glowing coals behind it, {R} drawn on the floor under it", {"photos": ["frog/side_1"]}),
"g_sprout": ("a green tree frog sitting on a thick bramble stem and gripping it firmly with the round pads of all its toes, about to jump", "Smooth wet skin, pale belly, large golden eyes", "bramble leaves with long thorns, {R} behind it", {"photos": ["frog/side_1", "frog/side_2"]}),
"g_bark": ("the trunk of one giant old oak with a thick round shield of living bark growing out of it, {R} carved into the bark shield and glowing softly", "Real ridged oak bark with lichen, moss and fresh leaves, three arrows stuck in the shield without getting through", "soft forest light", {}),
"g_tangle": ("a knight's straight sword stuck upright in the ground and completely wrapped in thick thorned vines that hold it fast", "Real bramble stems with long thorns and torn leaves, one simple steel sword with a cross guard, a leather grip and a round pommel", "the vines grow from the lines of {R} on the forest floor", {}),
"g_hedge": ("a big hedgehog curled half into a ball and turning its spines towards us", "Very long sharp spines mixed with bramble thorns, small angry face between the front paws", "fallen oak leaves and acorns on the forest floor, {R} behind it", {"photos": ["hedgehog/side_1", "hedgehog/side_2"]}),
"g_shepherd": ("a tall old black man with a short white beard and kind eyes, walking towards us with a plain straight wooden walking staff in his right hand, a grown deer walking on his left side and a goat on his right side", "A wide grey-green felt cloak with a deep hood and embroidered leaves, clear skin tones with light on his face", "a clearing in morning mist, {R} in the mist behind him", {}),
"t_crab": ("a large shore crab on a wet rock seen from the front and a little from above, both claws raised, four jointed walking legs on its left side and four on its right side", "One broad shell with barnacles and small corals, small eyes on stalks", "waves breaking behind it, {R} in the spray", {"photos": ["crab/top_1", "crab/top_2"]}),
"t_rip": ("a small wooden rowing boat being pulled sideways into a violent whirlpool, seen from above", "The boat is empty, its two oars floating beside it, white foam lines show the spin of the dark water", "the rings of the whirlpool follow the rings of {R}", {}),
"d_bat": ("a very large fruit bat flying straight towards us, exactly one left wing and one right wing fully spread", "Fox-like furry face with big ears and dark eyes, thin wing skin with long finger bones and veins", "a violet evening sky with a huge moon, ruined towers", {"photos": ["bat/fly_1"]}),
"d_reaper": ("a towering gaunt old king with a long white beard and hollow cheeks, climbing out of an open grave and pulling himself up with both hands on a leaning gravestone", "A tarnished crown, rotten royal cloak with earth falling from it, thin strong hands", "leaning gravestones under a black sky, behind his crown {R}", {}),
"d_adder": ("a thick adder coiled around a weathered gravestone with its head raised and its forked tongue out, mouth closed", "Dark zigzag pattern along the back, keeled scales, copper eye with a slit pupil", "dry grass of a forgotten graveyard in violet mist", {"photos": ["adder/side_1", "adder/side_2"]}),
"d_weaver": ("a woman of about sixty with grey hair pulled back, sitting at a wooden loom and passing a shuttle of shining thread through the stretched threads", "Dark layered robe with rolled sleeves, thin skilled hands, spectacles", "the half-finished dark cloth on the loom shows {R} in its pattern, an attic at night with a lantern on the wall", {}),
"s_kite": ("a young woman of about twenty with a short ponytail, running along a roof ridge and holding a string that goes up to a big diamond paper kite high in the sky", "A short cloak, rolled trousers, boots", "a windy town of steep roofs, {R} painted on the paper of the kite, the kite has a long tail with bows", {}),
"s_flock": ("a huge flock of starlings turning in the evening sky like smoke, one single starling large and sharp in front with its wings open, all the others far away and small", "Speckled glossy feathers, pointed wings and beak", "above a marsh with reeds, the whole flock bends into the rings of {R}", {"photos": ["starling/fly_1", "starling/fly_2"]}),
"ch_ravik": ("a strong man mage of about thirty-five with dark brown skin and a shaved head in a boxing stance, one fist close to his chin and the other fist punching towards us with lightning around it", "A sleeveless long coat and boots", "a flat rooftop in heavy rain at night, one single {R} behind him", {}),
"ch_brokk": ("a broad old king with a long braided grey beard and a plain iron crown, sitting on a stone throne, a huge war hammer standing on the floor between his boots with its heavy square stone head down and both his hands resting on the top end of its upright handle", "A heavy fur cloak over mail, small kind stern eyes, big worn hands", "a carved hall inside the mountain, light from above, on the floor in front of him {R} cut into the stone", {}),
"r_smith": ("a stout woman of about fifty with red braided hair and strong arms, carving a stone tablet: her left hand holds an iron chisel against the stone and her right hand raises a wooden mallet above it", "Leather apron, rolled sleeves, spectacles, stone dust on her face", "a workshop deep in the mountain, {R} glowing in the cut lines of the tablet", {}),
"r_miner": ("a short sturdy man with a dark beard and a leather cap, swinging a pickaxe with both hands at a wall of rock, the pickaxe raised above his right shoulder with a straight wooden handle and one curved iron head", "Dusty clothes, thick gloves, a coil of rope on his belt", "a narrow mine shaft with wooden beams and an oil lamp standing on the floor, crystals in the rock light up in the shape of {R}", {}),
"ch_oma": ("a very old woman druid with long white hair full of leaves, deep wrinkles and a calm strong face, kneeling and pressing both hands flat on the earth", "A heavy moss-green cloak of bark cloth with embroidered roots", "an ancient forest, from her hands {R} spreads over the ground and young shoots stand up along its lines", {}),
})
ALTS.update({
"c_drake": ("flying low over us with both wings spread wide to the left and right edges of the picture, breathing a stream of fire past us, the rider crouched on its shoulders holding the reins", "sunset clouds in red, gold and violet", {"photos": ["monitor/head_1"]}),
"g_warden": ("running straight at us on all four paws with its mouth wide open, moss and small ferns growing in the fur of its back, mud flying", "moonlit forest with glowing blue mushrooms and green fireflies", {"photos": ["bear/head_1", "bear/side_1"]}),
"ch_rowan": ("leaping down from a huge root and swinging one long wooden staff with both hands, green shoots and leaves bursting out of the staff, his cloak flying", "golden evening light through green leaves, petals in the air", {}),
"t_newt": ("leaping out of a curling wave with both arms spread, two ribbons of clear water flying from her open hands, spray in her hair", "sunlit emerald and turquoise water, golden spray", {}),
"t_eel": ("swimming out of a cave in the reef straight at us, jaws open with thin needle teeth, its long smooth body winding away behind it", "glowing coral reef in violet, pink and electric blue, small fish fleeing", {"photos": ["moray/head_1", "moray/head_2"]}),
"d_reaper": ("rising out of the ground towards us with one thin hand stretched out to seize us, his crown burning with violet fire, his torn cloak flying", "an army of ghosts behind him, violet, acid green and gold", {}),
"ch_lazar": ("running at us along the top of a long dining table, cloak flying, both hands open with violet smoke pouring from them, candles and plates knocked over, ghosts cheering on both sides", "violet ghost light and golden candle light, deep red cloth", {}),
})
BRIEFS.update({
"g_warden": ("a huge brown bear walking towards us on all four paws out of the forest, head low, mouth open in a roar", "Thick shaggy fur all over, moss and small ferns growing in the fur of its shoulders and back", "standing stones and old trees in green mist, {R} behind it", {"photos": ["bear/head_1", "bear/side_1"]}),
"t_fry": ("a single flying fish gliding low over a wave, seen exactly from the side, its one long wing-like fin open towards us, one forked tail behind", "Slim silver-blue body like a herring, one big round eye, small closed mouth, fine scales", "blue waves with spray under it, {R} behind it", {}),
"t_gull": ("a herring gull standing on a wooden harbour post with folded wings, holding a small rolled letter with a blue ribbon crosswise in its closed yellow beak", "White head and chest, grey back, black wing tips, pink legs with webbed feet", "a harbour town with sailing boats, {R} in the sky behind it", {}),
"d_wisp": ("a white barn owl flying towards us at night with both wings spread, its two feet together gripping the iron ring on top of a small closed lantern that hangs straight down under it", "Heart-shaped face, dark eyes, speckled pale feathers", "an empty old alley in violet mist, a pale flame inside the glass of the lantern, {R} around it", {"photos": ["barnowl/fly_1", "barnowl/fly_2"]}),
"d_fencer": ("a pale nobleman of about fifty-five with a long lined face and grey hair tied back, standing sideways in a fencing lunge, his right arm stretched out with one straight thin rapier pointing to the right, his left arm bent behind his back with the open empty hand visible", "A long black coat and high boots", "an old stone bridge at night with a pale moon, {R} behind him", {}),
"s_swift": ("a common swift gliding fast through the sky with its two long sickle-shaped wings stretched out to the left and to the right", "Sooty black feathers, pale throat, a very short tiny beak, short forked tail", "far below a town with church towers, {R} in the clouds", {}),
"r_beetle": ("a big black stag beetle seen from the side on a flat stone, exactly six jointed legs, three on this side and three partly hidden behind, one pair of antler-shaped jaws at the front of its head", "Hard glossy wing cases with fine scratches", "dry grass and pebbles, {R} behind it", {}),
})
UI.update({
"back": ((800, 1120), "The back side of one playing card seen exactly from the front, filling the whole picture to every edge: deep black ink paper covered with a fine symmetrical drawing in cream coloured ink. In the middle a big plain empty round medallion inside {R}; around it flames, oak leaves, curling waves, moths, feathers and mountain crystals woven into each other, a double thin line along the edge. Only black and cream. No figures, no text, no letters, no table."),
"pack": ((704, 1120), "One closed flat packet of playing cards standing upright, seen exactly from the front and filling most of the picture: wrapped in warm cream paper with sharp folds, tied with one dark red cloth ribbon down the middle and one across, and in the middle where the ribbons cross one big round seal of dark red wax with a smooth empty surface. Faint magic circles printed in thin black ink on the paper. " + PAPER + ", one muted wash of vermilion. Plain empty cream background. No text, no letters, no hands."),
})
ALTS.update({
"t_ray": ("leaping out of the sea, seen from the side and a little from above: its dark back towards us, two broad pointed wings like a cloak, two small curled lobes at the front of its head, a long thin whip tail, water streaming off it", "a rainbow in the spray, turquoise sea, orange thunderheads", {}),
"d_bat": ("flying straight at us at night with both thin leathery wings stretched wide to the left and right edges of the picture, every finger bone visible in the wing skin, its small feet tucked under its body", "a huge magenta moon behind it, violet clouds, splinters of amber light over ruined towers", {"photos": ["bat/fly_1"]}),
})
SHORT["d_bat"] = "a giant fruit bat, a real bat with dark brown fur, a small narrow face, big round dark eyes and small bare ears"
BRIEFS.update({
"r_smith": ("a stout woman of about fifty with red braided hair and strong arms, swinging a long sledgehammer: both her hands on its one straight wooden handle, the one heavy iron head just above a big block of stone split by a clean crack", "Leather apron, rolled sleeves, spectacles, stone dust on her face", "a workshop deep in the mountain, {R} glowing in lines cut into the block", {}),
"r_miner": ("a short sturdy man with a dark beard and a leather cap pushing a low wooden mine cart towards us, both gloved hands on its rim, the cart heaped with rough crystals", "Dusty clothes, thick gloves, a coil of rope on his belt", "a dark narrow mine shaft with wooden beams, no lamp, two iron rails on the floor, the crystals themselves glow and their light draws {R} on the rock", {}),
})
ALTS.update({
"t_newt": ("leaping out of a curling wave with both arms spread, two ribbons of clear water flying from her open hands, dressed in a long sleeved dark blue mage tunic closed up to the neck, wide trousers and a cloak of fishing net", "sunlit emerald and turquoise water, golden spray", {}),
"t_eel": ("seen from the side, its very long snake body swimming in one big S curve across the whole picture, the head at the lower left with the jaws half open, one low fin along the whole back down to the tip of the tail, no side fins", "glowing coral reef in violet, pink and electric blue, small fish fleeing", {"photos": ["moray/body_1", "moray/head_1"]}),
})
SHORT["t_newt"] = "a strong woman mage of about thirty with long black wet hair and brown skin"
SHORT["t_eel"] = "a giant moray eel with brown skin covered in pale rings"
BRIEFS.update({
"s_wyrm": ("a colossal horned sky serpent, a giant snake without any legs, its one unbroken body winding down through storm clouds in big bends to the thin tip of its tail, the jaws open", "Completely legless: no legs, no arms, no claws anywhere, only one smooth round snake body; pale overlapping scales, broad belly plates, a ragged mane down the neck, two swept horns, long whiskers, rows of small sharp teeth", "storm clouds with lightning between the bends of its body, behind the head {R}", {"clay": True}),
})
ALTS.update({
"s_wyrm": ("with shining jade green scales, a golden belly, rose red fins of mane and golden horns, coiling down out of the sunset towards us in one huge loop, the jaws wide open, the thin tail far behind in the clouds", "bright clouds at sunset in gold, rose and violet, small mountain peaks far below", {"clay": True}),
"t_ray": ("flying low over the sea, seen from above like from a bird: its smooth dark back with two pale shoulder patches, two broad pointed wings, two flat soft lobes of skin pointing forward from its broad head, one long thin whip tail, water streaming off the wing tips", "a wide turquoise sea with waves up to a low horizon and an orange evening sky, sunlight on the water, spray, a piece of rainbow in the spray", {"clay": True}),
})
SHORT["s_wyrm"] = "a colossal horned sky serpent, a giant snake without any legs"
SHORT["t_ray"] = "a giant manta ray"
BRIEFS["t_ray"] = (BRIEFS["t_ray"][0], "A flat diamond-shaped fish with two broad pointed wings, smooth wet skin, no face to be seen, no back fin, thin whip tail, water pouring off", *BRIEFS["t_ray"][2:])

UI["title_wide"] = ((1408, 768), "A single wide ink drawing that fills the whole picture to every edge, no book, no fold: an old town of steep roofs, towers and a stone bridge on hills along the bottom quarter. Six tiny hooded mages, each smaller than a door of the houses, stand safely where people can stand: two on a flat stone terrace with a parapet, two on tower balconies behind railings, two on the bridge. All of them face the middle of the sky and raise long pens toward it, and from every pen tip one thin faint line of ink rises in a gentle curve up to the rim of {R}, which hangs centred above the town, gigantic and very light, as if the mages were drawing it together. Some birds. The upper two thirds are mostly empty cream paper. " + PAPER + ", almost no colour except one muted wash of burnt vermilion near the horizon. No text, no letters, no frame.")
HAND = "Every visible hand is drawn from life: a palm, four fingers and one thumb, clearly apart, joined to a wrist"
BRIEFS.update({
    "ch_oma": ("a very old woman druid with long white hair full of leaves, deep wrinkles and a calm strong face, kneeling on one knee with her right palm laid flat on the earth, its fingers together, while her left hand grips a gnarled wooden staff planted beside her", BRIEFS["ch_oma"][1] + ". " + HAND, "an ancient forest, from her right hand {R} spreads over the ground and young shoots stand up along its lines", {}),
    "ch_seren": ("a woman mage of about forty-five with black skin and short silver hair, calm, looking at us; a sphere of sea water floats just above the open palm of her raised right hand, its fingers together and gently curled, her left hand holds the edge of her cloak", BRIEFS["ch_seren"][1] + ". " + HAND, BRIEFS["ch_seren"][2], {}),
    "t_newt": ("a strong woman of about thirty with long black wet hair and brown skin, standing waist-deep in the surf with both arms raised high and both hands closed into strong fists", BRIEFS["t_newt"][1] + ". " + HAND, BRIEFS["t_newt"][2], {}),
    "d_weaver": ("a woman of about sixty with grey hair pulled back, sitting at a wooden loom; her right hand holds a wooden shuttle shaped like a small boat, four fingers under it and the thumb on top, her left hand rests flat on the woven cloth with the fingers together", "Dark layered robe with rolled sleeves, thin skilled hands, spectacles. " + HAND, BRIEFS["d_weaver"][2], {}),
    "d_bargain": ("a living old hand coming in from the left edge drops one gold coin into the open bony palm of a skeleton hand coming in from the right edge, seen from the side, the two hands do not touch, exactly two arms", "Ink stains and a worn black sleeve on the living arm, the coin held between its thumb and first finger; clean bones and a rotten lace cuff on the skeleton arm, five bony fingers curled up into a cupped palm", BRIEFS["d_bargain"][2], {}),
    "ch_lazar": ("an elegant gaunt man mage of about sixty with black and grey hair combed back, standing at the head of a very long table and lifting a wine glass to us in his right hand, four fingers around the bowl and the thumb on the other side, his left hand resting on the back of his chair", "A long dark wine-coloured cloak with gold moth clasps over a black coat, thin hands. " + HAND, BRIEFS["ch_lazar"][2], {}),
    "r_ogre": ("a giant old silverback gorilla walking on all fours in side view, its weight on the folded knuckles of its two long arms and on its two short legs, head turned to us, roaring", BRIEFS["r_ogre"][1], BRIEFS["r_ogre"][2], BRIEFS["r_ogre"][3]),
    "c_bellows": ("a huge warty toad squatting low, seen from the front at an angle, its throat blown up into a great smooth round sac and its wide mouth closed; its two short front legs stand straight with four thick toes on each front foot, its two folded hind legs lie at its sides with five long toes on each hind foot", BRIEFS["c_bellows"][1], BRIEFS["c_bellows"][2], BRIEFS["c_bellows"][3]),
    "d_thief": ("a thin man of about forty-five with a gaunt lined face, grey stubble and a crooked smile, running over a roof ridge and looking back over his shoulder, a glowing lantern swinging from his right fist by its wire handle, his left arm swinging back", BRIEFS["d_thief"][1] + ". " + HAND, BRIEFS["d_thief"][2], {}),
    "c_rat": ("a wiry old man with a long face, grey stubble and round workman's goggles pushed up on his forehead, crouching and grinning; a round clay bomb sits on the open palm of his left hand with the fingers curled around it, and his right fist holds a long pen whose glowing tip lights the short fuse", BRIEFS["c_rat"][1] + ". " + HAND, BRIEFS["c_rat"][2], {}),
})
ALTS.update({
    "c_thrower": ("in the air above us lifting a great fireball over his head, both hands open against its underside with the fingers together, the flames licking over his fingertips. " + HAND, ALTS["c_thrower"][1], ALTS["c_thrower"][2]),
    "t_newt": ("leaping out of a curling wave with both arms spread wide and both hands closed into fists, two ribbons of clear water streaming from her fists, dressed in a long sleeved dark blue mage tunic closed up to the neck, wide trousers, soft dark boots and a cloak of fishing net. " + HAND, ALTS["t_newt"][1], ALTS["t_newt"][2]),
    "d_banshee": ("flying at us in a spiral with both arms swept back behind her, her hands hidden in long torn trailing sleeves, her scream tearing the sky open", ALTS["d_banshee"][1], ALTS["d_banshee"][2]),
    "d_reaper": ("rising out of the ground towards us, both fists gripping the long wooden shaft of a great scythe held across his body, one fist above the other, his crown burning with violet fire, his torn cloak flying. " + HAND, ALTS["d_reaper"][1], ALTS["d_reaper"][2]),
    "r_ogre": ("smashing both great fists into the ground in front of us, roaring, glowing cracks and flying rocks bursting around its knuckles", ALTS["r_ogre"][1], ALTS["r_ogre"][2]),
    "ch_rowan": ("leaping down from a huge root and swinging one long wooden staff with both fists closed around it one above the other, green shoots and leaves bursting out of the staff, his cloak flying. " + HAND, ALTS["ch_rowan"][1], ALTS["ch_rowan"][2]),
    "ch_vael": ("seen from below as he jumps down from a burning wall straight at us, his cloak full of fire, his right fist punching towards us wrapped in flame with a blazing magic circle bursting in front of the knuckles, his left hand closed at his side. " + HAND, ALTS["ch_vael"][1], ALTS["ch_vael"][2]),
})
BRIEFS["t_newt"] = (BRIEFS["t_newt"][0], "A long-sleeved dark tunic closed up to the neck, a cloak of fishing net over it, shell beads, fine ink lines drawn on the backs of her hands. " + HAND, BRIEFS["t_newt"][2], {})
BRIEFS["c_bellows"] = (BRIEFS["c_bellows"][0] + "; the toes are soft and blunt with rounded tips, a real toad has no claws or nails", BRIEFS["c_bellows"][1], BRIEFS["c_bellows"][2], BRIEFS["c_bellows"][3])
BRIEFS["t_siren"] = ("a pale woman of about thirty with long red-brown hair floating in the water, singing with her mouth open, her right hand held out towards us with the palm up and the fingers together, her left hand hidden in her wide sleeve", BRIEFS["t_siren"][1] + ". " + HAND, BRIEFS["t_siren"][2], BRIEFS["t_siren"][3])
BRIEFS["t_turtle"] = ("an enormous sea turtle swimming up out of the deep towards us, with exactly four flippers: two long front flippers, one on each side of the shell, spread wide, and two small rear flippers beside the short tail", BRIEFS["t_turtle"][1], BRIEFS["t_turtle"][2], BRIEFS["t_turtle"][3])
BRIEFS["g_seed"] = ("a young woman with freckles and a long loose braid, leaning over her two cupped hands held side by side like a bowl, a seed splitting open and shining in them, all ten fingertips showing along the rim of the bowl. " + HAND, BRIEFS["g_seed"][1], BRIEFS["g_seed"][2], BRIEFS["g_seed"][3])
BRIEFS["r_forge"] = ("a heavy smith's hammer striking a glowing bar on a stone anvil, one strong bare forearm coming in from the right, the hand closed round the wooden handle near its end: the thumb wrapped over the top and four fingers wrapped round the underside, the little finger nearest the end of the handle. " + HAND, BRIEFS["r_forge"][1], BRIEFS["r_forge"][2], BRIEFS["r_forge"][3])
BRIEFS["c_imp"] = (BRIEFS["c_imp"][0], BRIEFS["c_imp"][1] + "; the toes are short, rounded and blunt like soft fingertips, an amphibian, never a lizard", BRIEFS["c_imp"][2], BRIEFS["c_imp"][3])
BRIEFS["r_mole"] = (BRIEFS["r_mole"][0] + ", each front paw a broad pink hand turned outwards with exactly five long digging claws side by side", BRIEFS["r_mole"][1], BRIEFS["r_mole"][2], BRIEFS["r_mole"][3])
BRIEFS["s_griffin"] = (BRIEFS["s_griffin"][0] + "; its two back legs are a lion's hind legs ending in round furry lion paws, only the front feet are an eagle's", BRIEFS["s_griffin"][1], BRIEFS["s_griffin"][2], BRIEFS["s_griffin"][3])
BRIEFS["s_crane"] = (BRIEFS["s_crane"][0] + ", each foot with three long thin front toes and one small back toe", BRIEFS["s_crane"][1], BRIEFS["s_crane"][2], BRIEFS["s_crane"][3])
ALTS["ch_lazar"] = (ALTS["ch_lazar"][0] + ". " + HAND, ALTS["ch_lazar"][1], ALTS["ch_lazar"][2])
ALTS["ch_marga"] = (ALTS["ch_marga"][0] + ". " + HAND, ALTS["ch_marga"][1], ALTS["ch_marga"][2])
ALTS["ch_brokk"] = (ALTS["ch_brokk"][0] + ", both fists closed round the long handle one above the other. " + HAND, ALTS["ch_brokk"][1], ALTS["ch_brokk"][2])
ALTS["g_elder"] = (ALTS["g_elder"][0] + "; a tortoise has exactly four legs, one at each corner of the shell", ALTS["g_elder"][1], ALTS["g_elder"][2])
ALTS["d_bat"] = (ALTS["d_bat"][0] + "; each wing is held up by four long finger bones and a small thumb claw at the top edge, and each foot has five small hooked toes", ALTS["d_bat"][1], ALTS["d_bat"][2])
ALTS["t_eel"] = ("seen from the side, its very long smooth snake body swimming in one big S curve across the whole picture, the head at the lower left with the jaws half open; a moray has no side fins at all, only one low fin running along the back and round the tail", ALTS["t_eel"][1], ALTS["t_eel"][2])
ALTS["t_turtle"] = (ALTS["t_turtle"][0] + "; the turtle has exactly four flippers: two long front flippers, one on each side, and two small rear flippers by the tail", ALTS["t_turtle"][1], ALTS["t_turtle"][2])
BRUSH = "a long ink brush with a wooden handle and a soft pointed tip of dark hair"
def _brush(t):
    for a, z in (("a thick brass pen", "a long ink brush with a brass handle"), ("a pen in each hand", "an ink brush in each hand"), ("her two pens", "her two ink brushes"), ("a long pen whose glowing tip", "a long ink brush whose glowing tip"), ("curled around a pen", "curled around a long ink brush"), ("away from the pen", "away from the brush"), ("a raised pen", "a raised long ink brush"), ("pens and small bowls", "ink brushes and small bowls")):
        t = t.replace(a, z)
    return t
for _k in ("ch_vael", "c_sprite", "c_rat", "t_octo", "ch_zeph", "r_mend"):
    BRIEFS[_k] = tuple(_brush(x) if isinstance(x, str) else x for x in BRIEFS[_k])
    if _k in ALTS:
        ALTS[_k] = (ALTS[_k][0] + ", holding " + BRUSH, ALTS[_k][1], ALTS[_k][2])
BRIEFS["t_turtle"] = ("an enormous sea turtle swimming towards us near the surface, seen from slightly above so its whole broad domed shell shows, a small ruined stone castle with towers built right on top of the middle of its shell, carried on its back, no island and no land anywhere; exactly four flippers: two long front flippers, one on each side, and two small rear flippers by the tail", "A wise old face with a beak, patterned leathery skin, weed and barnacles on the shell round the castle walls", BRIEFS["t_turtle"][2], BRIEFS["t_turtle"][3])
BRIEFS["t_eel"] = (BRIEFS["t_eel"][0] + "; a moray has no side fins at all, only one low fin running along the back and round the tail", BRIEFS["t_eel"][1], BRIEFS["t_eel"][2], BRIEFS["t_eel"][3])
BRIEFS["r_goat"] = (BRIEFS["r_goat"][0] + "; exactly four legs, two front legs under the chest and two hind legs under the rump, each with a split hoof", BRIEFS["r_goat"][1], BRIEFS["r_goat"][2], BRIEFS["r_goat"][3])
BRIEFS["d_bat"] = (BRIEFS["d_bat"][0] + "; each wing held up by four long finger bones and a small thumb claw, each foot with five small hooked toes", BRIEFS["d_bat"][1], BRIEFS["d_bat"][2], BRIEFS["d_bat"][3])
BRIEFS["s_hawk"] = ("a giant hawk gliding with both broad wings spread wide, a bearded man of about thirty-five riding low on its back, his left hand gripping the feathers of its neck and his right hand holding a short spear, two arms and two hands only. " + HAND, BRIEFS["s_hawk"][1], BRIEFS["s_hawk"][2], BRIEFS["s_hawk"][3])
BRIEFS["s_chanter"] = (BRIEFS["s_chanter"][0] + ", both hands open with the fingers spread. " + HAND, BRIEFS["s_chanter"][1], BRIEFS["s_chanter"][2], BRIEFS["s_chanter"][3])
BRIEFS["t_minnow"] = (BRIEFS["t_minnow"][0] + ", his other hand reaching forward open with the fingers spread. " + HAND, BRIEFS["t_minnow"][1], BRIEFS["t_minnow"][2], BRIEFS["t_minnow"][3])
BRIEFS["g_sprout"] = (BRIEFS["g_sprout"][0] + "; each front foot has four toes and each hind foot five long toes, every toe ending in a round sticky pad", BRIEFS["g_sprout"][1], BRIEFS["g_sprout"][2], BRIEFS["g_sprout"][3])
BRIEFS["r_bear"] = (BRIEFS["r_bear"][0], BRIEFS["r_bear"][1], "snow in front of the cave, old red hand prints and a few simple deer painted on the rock, each painted deer with four legs", BRIEFS["r_bear"][3])
BRIEFS["s_griffin"] = ("a griffin seen fully from the side, walking on all four legs across a rock like a big cat: the front half is a golden eagle with a feathered head, big hooked yellow beak and two scaly front legs with talons, the back half is a lion with a tawny furry body, two strong furry hind legs ending in round lion paws and a long tail with a dark tuft; two great eagle wings raised from its shoulders", BRIEFS["s_griffin"][1], BRIEFS["s_griffin"][2], BRIEFS["s_griffin"][3])
GRIPS = [
    (r"\bbrush", "the ink brush is held the way a calligrapher holds it: upright between the thumb and the first two fingers just above the metal ferrule, the ring and little fingers curled lightly underneath, the wrist lifted"),
    (r"\bswords?\b|\bblade\b|\bsaber|\brapier", "the sword hand closes round the grip in a firm fist, four fingers wrapped under it and the thumb wrapped over them, the index finger just below the crossguard, the pommel showing past the little finger, the wrist in line with the blade"),
    (r"\bsword.{0,40}(rest|planted|point down)", "the sword stands point down on the ground with both hands stacked on the pommel"),
    (r"\baxe\b|\bcleaver|\bbig blade", "the heavy blade hangs low in one fist with its weight, or is held two-handed across the body with the haft along the forearm"),
    (r"\bbook\b|\btome", "the book lies open on one forearm or is held against the chest, the other hand turning a page"),
    (r"\bknife|\bdagger", "the knife sits in a firm fist, the thumb pressed on the back of the grip along the blade"),
    (r"(?<!the )\bbow\b(?! of)|\barrow", "the bow hand pushes the grip with slanted knuckles and the thumb on the inside; the drawing hand hooks the string with three fingers, the index above the arrow, thumb and little finger relaxed, the string drawn back to the jaw"),
    (r"\bspear|\blance|\bpole\b|\boar\b|\bscythe|\bcrook", "a long shaft is held in full fists, thumbs wrapped over the fingers, two hands a forearm's length apart and the knuckles of both hands facing the same way, the shaft running in line with the forearms"),
    (r"\bstaff", "a staff is held upright in one relaxed fist at shoulder height, the fingers wrapped round it and the thumb resting along it, its foot on the ground, or across the body in two fists"),
    (r"\bhammer|\baxe\b|\bmaul|\bmace", "the hammer is gripped near the end of the handle in a full fist, thumb wrapped over the fingers, the heavy head pulling the wrist"),
    (r"\bshield", "the forearm goes through the shield strap and the hand closes on the inner grip behind the rim, so only the knuckles or fingertips show over the edge"),
    (r"\blantern", "the lantern hangs from its wire handle hooked over the bent fingers, the thumb resting on top of the handle"),
    (r"\bglass\b|\bgoblet|\bwine", "the glass is held by its stem between the thumb and the first two fingers, the other fingers curled under the foot"),
    (r"\bcup\b|\bbowl\b|\bmug", "the bowl is cradled in the palms, fingers spread underneath and thumbs on the rim"),
    (r"\breins", "the reins run through loose fists, between the ring and little fingers and out over the index finger under the thumb"),
    (r"\btorch", "the torch is held in a full fist low on the handle, the thumb wrapped over the fingers, the flame well above the hand"),
]
CALM = {
    "c_sprite": ("laughing", "smiling with her mouth closed"), "c_rat": ("grinning", "with a small sly smile, mouth closed"),
    "c_brand": ("shouting", "calling out with a steady voice, mouth barely open"), "t_siren": ("singing with her mouth open", "singing softly, lips barely parted"),
    "d_banshee": ("screaming", "keening with a grieving face, lips parted"), "s_chanter": ("singing", "singing quietly with her eyes closed"),
}
CALM_ALT = {"ch_ashka": ("laughing", "with a fierce calm smile"), "t_siren": ("singing", "singing softly, lips barely parted"),
            "ch_lazar": ("cheering", "watching"), "d_banshee": ("scream", "grieving cry"), "ch_zeph": ("laughing", "with a calm, focused smile")}
import re as _re
for _k, (_a, _z) in CALM.items():
    BRIEFS[_k] = tuple(_x.replace(_a, _z) if isinstance(_x, str) else _x for _x in BRIEFS[_k])
for _k, (_a, _z) in CALM_ALT.items():
    ALTS[_k] = tuple(_x.replace(_a, _z) if isinstance(_x, str) else _x for _x in ALTS[_k])
def _grip(t):
    add = [g for p, g in GRIPS if _re.search(p, t, _re.I)]
    return t + ("; " + "; ".join(add) if add else "")
for _k in BRIEFS:
    _v = BRIEFS[_k]
    BRIEFS[_k] = (_grip(_v[0]),) + tuple(_v[1:])
for _k in ALTS:
    _v = ALTS[_k]
    ALTS[_k] = (_grip(_v[0]),) + tuple(_v[1:])
STUDY_ALTS = {
    "ch_vael": ("striding along a burning street at night, seen three-quarter from a low camera, drawing a line of fire through the air with his ink brush held between thumb and two fingers like a pen, his other forearm raised to shield his eyes from the heat, looking at the fire he draws, cloak blowing back",
                "a narrow night street on fire, a cart wheel and a broken beam in the near foreground, orange fire against deep blue night"),
    "ch_seren": ("standing in the bow of a small boat in a storm, seen in profile from slightly below, one hand raised calmly towards a great wave rising beside the boat, the other hand gripping a rope, hood blown back, her eyes on the wave",
                 "a dark green storm sea at dusk, spray in the air, the wet gunwale of the boat in the near foreground"),
    "ch_zeph": ("standing on the edge of a high cliff in a gale, seen from just behind her left shoulder, raising her ink brush to draw a line of lightning across the clouds, her other hand holding her fur cloak closed, looking out at the storm",
                "storm clouds lit gold by a low sun, rain slanting, the rock edge and tufts of grass in the near foreground"),
    "ch_brokk": ("in a mine gallery, seen three-quarter from a low camera, bringing his great stone hammer down two-handed onto a glowing crystal seam, the haft running along his forearms, both fists closed round it one above the other, his eyes on the strike",
                 "a timbered mine gallery, sparks and shards of amber and blue crystal flying, a lantern hanging on a post in the near foreground"),
}
for _k, (_p, _s) in STUDY_ALTS.items():
    ALTS[_k] = (_grip(_p), _s, ALTS[_k][2])
_b = BRIEFS["ch_brokk"]
BRIEFS["ch_brokk"] = ("a broad old king with a long braided grey beard and a plain iron crown, seated on a stone throne turned three-quarter to us, leaning forward, both big hands stacked on the end of the handle of his huge war hammer, whose square stone head rests on the floor, looking aside at someone out of the picture",
                      _b[1], "a carved hall inside the mountain, a shaft of light from high on one side, the arm of the throne in the near foreground", _b[3])
def _fix(k, a, z):
    BRIEFS[k] = tuple(x.replace(a, z) if isinstance(x, str) else x for x in BRIEFS[k])
_fix("ch_vael", "looking straight at us while he finishes drawing in the air", "turned three-quarter, his eyes on the line of fire he is drawing in the air with one ink brush, never a quill or a feather")
_fix("ch_seren", "calm, looking at us;", "calm, her eyes on the sphere;")
BRIEFS["ch_zeph"] = (BRIEFS["ch_zeph"][0] + "; she holds only that one ink brush, no blade, no staff and no second object",) + tuple(BRIEFS["ch_zeph"][1:])
BRUSH_REAL = "the ink brush is a real calligraphy brush: a straight bamboo handle as long as a forearm and a soft pointed tuft of black hair at the tip, never a feather, a quill, a pen or a blade"
for _k in ("ch_vael", "ch_zeph"):
    BRIEFS[_k] = (BRIEFS[_k][0] + "; " + BRUSH_REAL,) + tuple(BRIEFS[_k][1:])
    ALTS[_k] = (ALTS[_k][0] + "; " + BRUSH_REAL,) + tuple(ALTS[_k][1:])
_fix("ch_brokk", "whose square stone head rests on the floor", "a real smith's war hammer with a short iron head the size of a loaf, its head resting on the floor between his boots and the handle rising up to his hands")
ALTS["ch_seren"] = ("standing in the bow of a small boat in a storm, seen in profile from slightly below, her right arm raised calmly towards a great wave rising beside the boat with the open hand flat, fingers together, holding the wave back, her left hand low at her hip gripping a wet rope that runs down to the boat, hood blown back, her eyes on the wave, her mouth closed and nothing near her face",) + tuple(ALTS["ch_seren"][1:])
HAND3 = "Every visible hand is drawn from life: the fingers lie together in one group with only the forefinger a little apart, the thumb opposite them, the knuckles and the back of the hand clear"
JOB = "the hands do one real job, gripping, pulling or resting on something; never an empty open palm shown to us, never fingers fanned out"
def _all(a, z):
    for _d in (BRIEFS, ALTS):
        for _k in _d:
            _d[_k] = tuple(x.replace(a, z) if isinstance(x, str) else x for x in _d[_k])
_all(HAND, HAND3)
_all("; the bow hand pushes the grip with slanted knuckles and the thumb on the inside; the drawing hand hooks the string with three fingers, the index above the arrow, thumb and little finger relaxed, the string drawn back to the jaw", "")
GRIPS = [(r"\blongbow|\bdrawing (a|the|his|her) bow", g) if "bow hand" in g else (p, g) for p, g in GRIPS]
BRIEFS["g_archer"] = (_grip(BRIEFS["g_archer"][0]),) + tuple(BRIEFS["g_archer"][1:])
RAPIER = "the forefinger is hooked over the crossguard of the rapier and the other three fingers close round the grip, the thumb on top"
THIRD = {
    "c_sprite": "a young woman fire mage with cropped dark curly hair and brown skin, turning on the ball of one foot in a slow dance, seen three-quarter from behind her shoulder, her right hand trailing a ribbon of flame low beside her hip with the fingers loosely together, her left hand holding the edge of her short cloak, her eyes on the flame, mouth closed",
    "c_thrower": "a huge bald man with a thick black beard, seen three-quarter from the side at the end of a throw, his weight on the front leg, his throwing arm stretched forward after the ball of fire that flies away from him, that hand relaxed after the release, his other fist pulled back at his hip, mouth shut and jaw set",
    "c_dancer": "a woman of about thirty with dark skin and long black hair tied in a knot, dancing a slow knife dance in three-quarter view, her body turning, one curved knife held low in a firm fist with the blade along her forearm, the other knife raised beside her head in a firm fist, her eyes on the low blade, mouth closed",
    "c_drums": "one huge round war drum of hide and black iron standing on a wooden frame, a strong bald man behind it seen three-quarter, bringing one thick padded drumstick down on the skin while the other is raised to shoulder height, each stick held near its end loosely between the thumb and the curled fingers, his eyes on the drum, mouth closed",
    "ch_ashka": "a short sturdy old woman mage with brown wrinkled skin and white hair in a loose knot, seen three-quarter in a market street at dusk, lighting a hanging lantern with one small spark that sits on the tip of her raised forefinger while the other fingers stay curled, her other hand holding the little door of the lantern open, a small calm smile with the mouth closed",
    "ch_marga": "a big heavy woman mage of about sixty with short grey hair and a square calm face, standing in an open gateway turned three-quarter, her shoulder and her flat palm pressed against the great oak gate to hold it shut against a blow from outside, the fingers together, her other fist gripping the iron ring of the gate, boots braced, eyes on the gate",
    "ch_nereo": "a thin old man mage with a long white beard and sea-grey eyes, standing on a rock in three-quarter view and leaning on his tall staff held upright in one fist at shoulder height, his other hand resting over the first on top of the staff, looking out to sea at a coming wave",
    "ch_vesper": "a tall gaunt shadow mage of about fifty, a woman with a lined pale face, deep-set eyes, long black hair streaked with white and a thin crown of black iron thorns, seated sideways on a dark throne, her cheek resting against the back of her loosely curled hand, the other hand lying on the arm of the throne with one moth settled on its forefinger, looking down at the moth",
    "ch_ravik": "a strong man mage of about thirty-five with dark brown skin and a shaved head, seen three-quarter in a boxing guard, both fists closed with the thumbs folded over the fingers, the front fist at eye height and the rear fist by his chin, his eyes on an opponent past the edge of the picture, lightning crawling along his forearms, mouth closed",
    "ch_rowan": "a lean man of about thirty-five with brown skin, long dark hair tied back and a short beard, walking in three-quarter view and planting a living staff into the ground beside his foot, one fist round the staff at chest height, his other hand pushing a branch aside, eyes on the path",
    "ch_lazar": "an elegant gaunt man mage of about sixty with black and grey hair combed back, standing at the head of a very long table in three-quarter view, raising a wine glass by its stem towards the guests along the table, his left hand resting on the back of his chair, a thin polite smile with the mouth closed",
    "t_newt": "a strong woman of about thirty with long black wet hair and brown skin, standing waist-deep in the surf in three-quarter view, both fists hauling in a thick rope of water hand over hand like a fishing line, her weight leaning back, eyes on the sea",
    "t_siren": "a pale woman of about thirty with long red-brown hair floating in the water, seen in profile, singing softly with the lips barely parted, one hand trailing through the water beside her, the other holding a strand of her hair",
    "s_chanter": "a black woman of about forty with long thin braids, standing on a tower top singing quietly with her eyes closed and her head tilted back a little, one hand resting on the stone parapet, the other laid flat on her chest",
    "s_djinn": "a broad-shouldered man with a shaved head and a short black beard, a strong but ordinary build and not a bodybuilder, his body growing out of a turning column of storm cloud, turned three-quarter, one forearm resting on the other, looking down at a small brass lamp on the rock below",
    "s_juno": "a tall woman of about forty-five with a grey streak in her black hair, seen in profile on a tower top blowing a long curved horn, one fist round the horn near the mouthpiece and the other hand under its bell, cloak and hair flying",
    "d_banshee": "a woman with long white hair streaming upwards, seen three-quarter, keening with a grieving face and the lips parted, both hands pressed against her chest with the wrists crossed",
    "d_digger": "a hunched old man with a long thin white beard and a wide-brimmed hat, seen three-quarter, his boot on the shoulder of a spade pushing it into the earth, both fists on the top of its handle, looking down into the hole",
    "d_fencer": "a pale nobleman of about fifty-five with a long lined face and grey hair tied back, standing sideways in a fencing lunge, his right arm stretched out with one straight thin rapier pointing to the right, his left hand resting on the small of his back, eyes along the blade; " + RAPIER,
    "r_smith": "a stout woman of about fifty with red braided hair and strong arms, seen three-quarter, the long sledgehammer raised over her right shoulder with both hands at the end of its one straight wooden handle, one hand against the other, its small iron head behind her, eyes on a big block of stone split by a clean crack",
    "r_shield": "a strong young woman with a thick blonde braid, seen three-quarter, leaning her shoulder into a big round iron-bound wooden shield held at an angle in front of her, jaw set and mouth closed; the forearm goes through the shield strap and the hand closes on the inner grip behind the rim, so only the knuckles show over the edge",
    "c_brand": "a tall woman of about fifty with a grey braid and a lined sunburnt face, seen three-quarter striding up a slope, carrying a burning banner on a long pole, one fist high on the pole and the other at her hip, her eyes on the top of the slope, mouth closed",
    "g_shepherd": "a tall old black man with a short white beard and kind eyes, walking in three-quarter view with a plain straight wooden walking staff in his right fist, a grown deer walking on his left side and a goat on his right side, his left hand resting on the deer's neck",
    "s_updraft": "a small old man in a hooded cloak, seen three-quarter, rising on a column of warm air above a gorge, holding the strings of three paper lanterns in one fist, the other hand holding his hood, a calm surprised face with the mouth closed",
    "c_rat": "a wiry old man with a long face, grey stubble and round workman's goggles pushed up on his forehead, crouching in three-quarter view with a sly small smile and the mouth closed; a round clay bomb sits in his left hand with the fingers curled round it, and his right fist holds a long ink brush whose glowing tip lights the short fuse",
}
for _k, _t in THIRD.items():
    BRIEFS[_k] = (_grip(_t),) + tuple(BRIEFS[_k][1:])
THIRD_ALT = {
    "ch_ashka": ("seen three-quarter at street level in a crowded night market, hundreds of sparks whirling up out of an iron brazier beside her, one hand lifting a lantern by its ring, the other holding her shawl closed, a fierce calm smile with the mouth closed", None),
    "ch_marga": ("bracing her shoulder against a great rising wall of stone in three-quarter view, both forearms and flat hands pressed against it with the fingers together, while arrows break on the far side, her face set and the mouth closed", None),
    "ch_oma": ("standing on a giant root that lifts her into the air, seen three-quarter, one fist round her staff, the other hand resting on the bark beside her, white hair and cloak flying", None),
    "ch_lazar": ("striding along the top of a long dining table in three-quarter view, cloak flying, one hand holding a wine glass by its stem, the other pinching out a candle flame between thumb and forefinger, violet smoke rising from the candles, ghosts watching from both sides", None),
    "ch_nereo": ("walking barefoot down the crest of a gigantic wave as if it were a stair, seen from the side, leaning on his long wooden staff held in one fist, his beard and cloak in the wind, looking down at the shore", None),
    "ch_ravik": ("leaping across a rainy street seen from the side, in the middle of a punch at a foe past the edge of the picture, both fists closed with the thumbs folded over the fingers, the front fist full of lightning, eyes on the target, mouth closed", None),
    "t_newt": ("leaping out of a curling wave in three-quarter view, both fists hauling two ropes of clear water like fishing lines, her weight thrown back, dressed in a long sleeved dark blue mage tunic closed up to the neck, wide trousers, soft dark boots and a cloak of fishing net", None),
    "t_siren": ("rising from the deep seen in profile, one arm drawn back through the water, the other hand holding her red hair away from her face, singing softly with the lips barely parted", None),
    "s_djinn": ("bursting out of the clouds turned three-quarter, one fist pulled back with lightning gathered in it, the other hand gripping the edge of the cloud, a strong but ordinary build and not a bodybuilder, mouth closed, eyes on a ship far below", None),
    "c_thrower": ("seen from below at the moment he hurls a great fireball away from him, his throwing arm following through, the other fist at his hip, his weight on the front leg, mouth shut", None),
    "ch_vesper": ("rising above a broken throne as her black cloak breaks up into hundreds of violet moths, turned three-quarter, one hand holding the clasp of her cloak, the other lowered with moths settling on the back of it, eyes on the moths", None),
    "d_fencer": ("leaping down from a roof at a foe below, seen from the side, rapier first, coat and torn cloak flying behind him; " + RAPIER, None),
    "g_shepherd": ("running down a hillside in three-quarter view among a stampede of deer, goats and birds, a long shepherd's crook in one fist, the other arm swinging, smiling with the mouth closed", None),
    "d_digger": ("swinging his spade back over his shoulder with both fists on the handle, as giant pale flowers and skeleton arms burst out of the ground around him, eyes on the ground", None),
}
for _k, (_t, _s) in THIRD_ALT.items():
    ALTS[_k] = (_grip(_t), _s or ALTS[_k][1], ALTS[_k][2])
for _k in ("g_warden", "s_wyrm"):
    ALTS[_k] = tuple(x.replace("wide open", "half open") if isinstance(x, str) else x for x in ALTS[_k])
_fix("ch_brokk", "a real smith's war hammer with a short iron head the size of a loaf", "a real war hammer built like a big blacksmith's hammer: a long plain wooden handle and a small forged iron head no wider than his hand, flat on one face, made of iron and never of stone")
_fix("t_minnow", ", his other hand reaching forward open with the fingers spread", ", his other hand gripping the edge of the rock")
BRIEFS["ch_brokk"] = ("a broad old king with a long braided grey beard and a plain iron crown, seated on a stone throne turned three-quarter to us, leaning forward, his war hammer standing upright between his knees: its small forged iron head on the floor and its straight wooden handle rising vertically to his hands, both big hands stacked one on top of the other on the top end of the handle, looking aside at someone out of the picture; the hammer is one straight piece, the handle never bends and is never held across the knees",) + tuple(BRIEFS["ch_brokk"][1:])
_fix("ch_zeph", BRUSH_REAL, "the ink brush is short like a writing brush: a thin bamboo handle no longer than her hand and forearm to the wrist, with a soft pointed tuft of black hair, held like a pen near the tip, never a spear, a staff, a feather, a quill or a blade")
BRIEFS["ch_vael"] = (BRIEFS["ch_vael"][0] + "; he holds only that one brush, his other hand rests on the workbench, there is no second brush, rod or staff anywhere",) + tuple(BRIEFS["ch_vael"][1:])
STRIKE = {
    "ch_ashka": "spinning hard on one heel in a crowded night market, seen from a low camera, her shawl flaring out, swinging a lantern on its ring in a wide arc so that hundreds of sparks stream out of it in a spiral round her, her other fist holding the shawl, a fierce focused face with the mouth closed",
    "ch_marga": "seen from a low camera, driving her shoulder and both flat forearms into a great wall of stone that she heaves up out of the ground, her whole body one long diagonal, one boot braced far behind her, arrows shattering on the far side of the wall, jaw set",
    "ch_oma": "riding a giant root that bursts up out of the earth, seen from below, crouched low on it with one fist round her staff and the other hand gripping the bark, white hair and cloak streaming behind her",
    "ch_lazar": "leaping along a long dining table, seen low from the end of the table, cloak flying, sweeping one arm so that a whole row of candle flames bends after his hand and turns into violet smoke, the other hand holding a wine glass by its stem without spilling it, a thin smile with the mouth closed",
    "ch_nereo": "striding down the crest of a gigantic wave, seen from a low camera, driving the foot of his staff into the water with both fists so that a wall of spray bursts up beside him, beard and cloak flying",
    "ch_ravik": "in the middle of a leap across a rainy street, seen from below, his whole body coiled into a hook punch at a foe beyond the picture, the punching fist full of lightning, the other fist guarding his chin, the thumbs folded over the fingers, eyes on the target",
    "t_newt": "bursting out of a curling wave with her body twisted, seen from below, hauling two ropes of clear water in her fists that whip in curves around her, dressed in a long sleeved dark blue mage tunic closed up to the neck, wide trousers, soft dark boots and a cloak of fishing net",
    "t_siren": "shooting up from the deep towards the light, seen from below, her body one long curve, one arm pulling back through the water, the other hand trailing beside her, red hair streaming like fire, lips barely parted",
    "s_djinn": "bursting out of the storm clouds, seen from below, his torso twisted as he hurls a spear of lightning held in one fist, the other hand gripping the torn edge of the cloud, a strong but ordinary build and not a bodybuilder, jaw set",
    "c_thrower": "seen from a low camera at the peak of a throw, his body twisted like a discus thrower, the great fireball just leaving his hand, the other arm flung back for balance, jaw set and mouth closed",
    "ch_vesper": "rising off a broken throne as her black cloak tears apart into hundreds of violet moths, seen from below, her body arched back, one hand tearing open the clasp at her throat, the other arm sweeping the moths outwards",
    "ch_seren": "bracing in the bow of a small boat that climbs a gigantic wave, seen from below, her body leaning hard into the wind, her right arm thrust up with the flat hand holding back the breaking crest, the fingers together, her left fist hauling on a wet rope, hood blown back, mouth closed",
    "ch_zeph": "leaping off a cliff edge into the gale, seen from below, her fur cloak spread wide like wings, slashing one line of lightning across the clouds with a short ink brush held like a pen, her other fist gripping the cloak, eyes on the line she draws",
    "ch_vael": "leaping down from a burning wall, seen from below, slashing one line of fire through the night air with a short ink brush held like a pen, his other forearm raised against the heat, cloak full of fire, eyes on the line he draws",
    "ch_brokk": "seen from a low camera at the top of his swing, the war hammer raised high over his head in both fists one above the other, his body arched back, about to strike a glowing crystal seam in a mine gallery, sparks and shards hanging in the air; the hammer is a real war hammer with one long straight wooden handle and a small forged iron head no wider than his hand",
}
SHORT_BRUSH = "the ink brush is short like a writing brush, a thin bamboo handle no longer than a hand and a soft pointed tuft of black hair, never a spear, a staff, a feather or a blade"
for _k, _t in STRIKE.items():
    if "ink brush" in _t:
        _t += "; " + SHORT_BRUSH
    ALTS[_k] = (_grip(_t), ALTS[_k][1], ALTS[_k][2])
_all(", its foot on the ground, or across the body in two fists", ", its foot on the ground; there is only one staff")
_fix("ch_oma", "while her left hand grips a gnarled wooden staff planted beside her", "while her left fist grips one gnarled wooden staff planted beside her; she has two arms only, one hand on the earth and one on the staff")
BRIEFS["c_shimmer"] = ("a weathered forearm coming in from the lower left edge, seen from behind the shield: the forearm passes through the leather strap on the back of a round bronze shield and the fist closes round the wooden grip bar behind its boss, so we see the back of the shield, the strap and the knuckles",) + tuple(BRIEFS["c_shimmer"][1:])
_v = STRIKE["ch_vael"] + "; he carries nothing else at all: no sword, no knife, no staff, no rod and no second brush, his mouth closed; " + SHORT_BRUSH
ALTS["ch_vael"] = (_grip(_v), ALTS["ch_vael"][1], ALTS["ch_vael"][2])
_z = STRIKE["ch_zeph"].replace("her fur cloak spread wide like wings", "her heavy grey fur cloak streaming out behind her shoulders; she is a woman with no wings at all") + "; she carries nothing else at all: no staff, no spear, no bow and no second brush, her mouth closed; " + SHORT_BRUSH
ALTS["ch_zeph"] = (_grip(_z), ALTS["ch_zeph"][1], ALTS["ch_zeph"][2])
BRIEFS["c_phoenix"][3].update({"az": 90, "el": -12, "fov": 48, "zoom": 0.95})
BRIEFS["c_phoenix"] = ("a great bird of prey seen from the front, rising straight up out of a burning nest with both wings thrown wide and level, the bird large in the centre of the picture, its beak open",) + tuple(BRIEFS["c_phoenix"][1:])
BRIEFS["c_imp"] = ("a fire salamander walking over a hot stone, seen close from above at an angle, its long tapering tail lying behind it in a gentle curve, four short legs with splayed blunt toes, four on the front feet and five on the hind feet",) + tuple(BRIEFS["c_imp"][1:3]) + ({**BRIEFS["c_imp"][3], "body": "monitor", "pose": "walk", "az": 40, "el": 25, "fov": 45, "zoom": 1.2},)
_fix("ch_ashka", "her other hand holding the little door of the lantern open", "her other hand holding the small iron lantern by the ring on its top, the lantern a little glass and iron box no bigger than her hand; she wears nothing on her chest but her quilted cloak")
_fix("t_minnow", "a sunburnt working diver of about forty", "a tall lean sunburnt working diver of about forty with a small head and long limbs in true adult proportions")
_fix("g_sprout", "gripping it firmly with the round pads of all its toes", "its thin toes splayed flat on the stem with a round pad at the tip of each, the toes never wrapping round the stem like human fingers")
_fix("ch_seren", "calm, her eyes on the sphere;", "calm, her head turned down towards the sphere and her eyes fixed on it, looking at the sphere and not into the distance;")
_s = STRIKE["ch_seren"] + "; she has only two arms, one thrust at the wave and one on the rope, never a third hand; the boat is a real wooden rowing boat built plank by plank, with ribs inside, a pointed bow, gunwales and oarlocks, its shape whole and correct"
ALTS["ch_seren"] = (_grip(_s), ALTS["ch_seren"][1], ALTS["ch_seren"][2])
_v = ("in the middle of a street fight at night, seen from a low camera, a grown man with a hard lined face, side-stepping the thrust of a swordsman of whom only the arm and the blade show at the edge of the picture, "
      "his body twisted, sweeping a short ink brush held like a pen in one wide stroke so that a ribbon of real fire pours from the brush tip and lashes at his foe, his other hand gripping the edge of his cloak, "
      "a confident crooked smile with the mouth closed, eyes on his foe; he carries nothing else at all: no sword, no knife, no staff and no second brush; " + SHORT_BRUSH)
ALTS["ch_vael"] = (_grip(_v), "a narrow alley of old stone houses at night, wet cobbles shining with the light of his fire, smoke in the air, a barrel in the near foreground", ALTS["ch_vael"][2])
_z = STRIKE["ch_zeph"].replace("her fur cloak spread wide like wings", "her heavy grey fur cloak streaming out behind her shoulders; she is a woman with no wings at all").replace(
    "slashing one line of lightning across the clouds with a short ink brush held like a pen",
    "slashing a short ink brush held like a pen through the air, and the lightning bolt starts at the very tip of her brush and leaps from it across the clouds, plainly drawn by her stroke") + \
    "; she has only two arms, one with the brush and one on the cloak, never a third hand; she carries nothing else at all: no staff, no spear, no bow and no second brush, her mouth closed; " + SHORT_BRUSH
ALTS["ch_zeph"] = (_grip(_z), ALTS["ch_zeph"][1], ALTS["ch_zeph"][2])
import importlib.util as _iu, pathlib as _pl
_spec = _iu.spec_from_file_location("_old_briefs", _pl.Path(__file__).with_name("ink_briefs_master.py"))
_old = _iu.module_from_spec(_spec); _spec.loader.exec_module(_old)
RITES = set("c_drums c_scorch c_shimmer c_volley c_wildfire d_bargain d_requiem d_shroud d_snuff d_terror g_bark g_seedfall g_spring g_surge g_tangle r_crush r_forge r_mend r_quake r_wall s_bolt s_chain s_gust s_squall s_updraft t_insight t_maelstrom t_mirror t_rip t_veil".split())
for _k in RITES:
    BRIEFS[_k] = _old.BRIEFS[_k]
_RW = {
    "c_drums": "one huge round war drum of hide and black iron standing alone on a wooden frame on a mountain pass at night, two thick padded drumsticks lying crossed on its skin, the skin still shaking so that rings of dust jump off it and the torches on poles beside it bend",
    "c_shimmer": "a round bronze shield standing upright on its rim in dry grass, the air in front of it shimmering with heat like a wall of clear glass, the far hills bending and wavering through it, sparks bouncing off its face",
    "r_wall": "a thick wall of rough stone blocks bursting up out of a dusty road, the blocks still rising, earth and pebbles falling from their tops",
    "s_updraft": "paper lanterns, feathers, dry leaves and a torn empty cloak lifted together by a rising spiral of warm wind above a deep gorge",
    "t_mirror": "a round still pool in a rocky shore at dusk that reflects a different sky full of stars and a second moon, although the real sky above it is grey cloud",
    "t_veil": "a tall breaking wave standing still in the air like an arch over a small fishing boat drawn up on the sand, mist pouring from its frozen edge",
}
for _k, _t in _RW.items():
    BRIEFS[_k] = (_t,) + tuple(BRIEFS[_k][1:])
BRIEFS["c_rat"] = ("a wiry old man with a long face, grey stubble and round workman's goggles pushed up on his forehead, crouching in a tunnel and lighting the short fuse of a round clay bomb that he holds in his left hand, his right hand holding one burning match between finger and thumb right at the fuse, the small flame plain to see; he holds nothing else, a sly calm smile with the mouth closed, both eyes on the fuse",) + tuple(BRIEFS["c_rat"][1:])
BRIEFS["t_minnow"] = ("a tall lean sunburnt diver of about forty with a broken nose and short wet hair, seen from the side, swimming head first down through clear blue water with his body stretched out straight, both hands together holding one short spear out ahead of him, his bare feet kicking behind, air bubbles streaming up",) + tuple(BRIEFS["t_minnow"][1:])
_JUNK = sorted({g for _, g in GRIPS} | {HAND, HAND3}, key=len, reverse=True)
_PERSON = _re.compile(r"\b(man|woman|men|women|boy|girl|mage|he|she|his|her|rider|diver|knight|smith|monk|priest|hunter|shepherd|dancer|child|person|warrior|archer|keeper|witch|sailor|miner|ogre)\b", _re.I)
_HOLD = _re.compile(r"\b(hold|holds|holding|held|grip|grips|gripping|swing|swinging|raised|raising|carries|carrying|draws|drawing|strikes|striking|wields|brings|bringing|sweeping|slashing|hauling)\b", _re.I)
def _lean(t):
    for g in _JUNK:
        for pre in ("; ", ". ", ", ", " "):
            t = t.replace(pre + g + ".", "").replace(pre + g, "")
        t = t.replace(g, "")
    t = _re.sub(r"\s*[;.]\s*[;.]+", ";", t).strip(" ;.")
    if _PERSON.search(t) and _HOLD.search(t):
        add = [g for p, g in GRIPS if _re.search(p, t, _re.I)][:1]
        if add:
            t += "; " + add[0]
    return t
for _k in BRIEFS:
    BRIEFS[_k] = (_lean(BRIEFS[_k][0]),) + tuple(BRIEFS[_k][1:])
for _k in ALTS:
    ALTS[_k] = (_lean(ALTS[_k][0]),) + tuple(ALTS[_k][1:])
_HUM = {"body": "human", "pose": "cast", "az": 140, "el": 6, "fov": 40, "zoom": 0.85}
BRIEFS["ch_vael"] = ("a fire mage of about forty, a man with a broken nose, short rough red-brown hair, stubble and a burn scar on one cheek, in his workshop, his raised hand holding one short ink brush like a pen and drawing a thin line of fire in the air with its tip, his eyes on the line of fire, his other hand resting on the workbench at his hip; he holds only that one brush; " + SHORT_BRUSH,) + tuple(BRIEFS["ch_vael"][1:3]) + ({**BRIEFS["ch_vael"][3], **_HUM},)
BRIEFS["ch_seren"] = ("a woman mage of about forty-five with black skin and short silver hair, calm, holding up a sphere of sea water that floats just above the palm of her raised hand, her face turned up to the sphere and her eyes on it, her other hand holding the edge of her cloak at her side",) + tuple(BRIEFS["ch_seren"][1:3]) + ({**BRIEFS["ch_seren"][3], **_HUM},)
_HUMA = {"body": "human", "pose": "cast", "az": 140, "el": -14, "fov": 46, "zoom": 0.9}
_A = {
    "ch_vael": ("a fire mage of about forty, a grown man with a hard lined face, a broken nose, short red-brown hair and stubble, seen from a low camera at night in a narrow stone alley, his body twisted as he sweeps his raised hand in a wide arc; in that hand he holds one short ink brush like a pen and a ribbon of real fire pours out of its tip and curls through the air; his other hand is an empty fist at his side; a confident crooked smile with the mouth closed; he holds nothing else; " + SHORT_BRUSH,
                "a narrow alley of old stone houses at night, wet cobbles shining with the light of his fire, smoke in the air"),
    "ch_zeph": ("a woman storm mage with long black hair and a grey fur cloak streaming behind her, no wings, seen from a low camera on a cliff edge in a storm, her raised hand slashing one short ink brush held like a pen, and a jagged bolt of lightning starts at the very tip of the brush and runs from it up into the clouds; her other hand is an empty fist at her side; mouth closed, eyes on the bolt; she holds nothing else; " + SHORT_BRUSH,
                "storm clouds lit gold by a low sun, slanting rain, the rock edge in the near foreground"),
    "ch_seren": ("a woman sea mage of about forty-five with black skin and short silver hair, a dark blue hooded robe with the hood blown back, seen from a low camera standing on a wet black rock in the sea, her raised flat hand held up against a gigantic green wave that has stopped in mid-break above her, her other hand an empty fist at her side, mouth closed, eyes on the wave; she holds nothing",
                 "a dark green storm sea at dusk, the frozen wave curling over her, spray hanging in the air"),
}
for _k, (_t, _pl) in _A.items():
    ALTS[_k] = (_t, _pl, {**ALTS[_k][2], **_HUMA})
_NOPOSE = _re.compile(r"\b(crouch|crouching|sit|sits|sitting|seated|kneel|kneeling|riding|rides|rider|swim|swimming|diving|fly|flying|leap|leaping|lying|throne|on the back of|on its back)\b", _re.I)
_CAST = _re.compile(r"\b(raised|raising|lifting|lifts|holding up|holds up|throw|throwing|hurls|drawing|draws|casting|pointing|reaching|slashing|sweeping|swing)\b", _re.I)
_GUARD = _re.compile(r"\b(sword|blade|rapier|shield|spear|duel|fight|fighting|guard|axe|club|fists)\b", _re.I)
def _pose_for(t, el):
    if _NOPOSE.search(t):
        return None
    name = "cast" if _CAST.search(t) else "guard" if _GUARD.search(t) else "stand"
    az = (120, 140, 160)[sum(map(ord, t)) % 3]
    return {"body": "human", "pose": name, "az": az, "el": el, "fov": 44, "zoom": 0.88}
for _k, _v in list(BRIEFS.items()):
    if _k in RITES or _v[3].get("body") or _v[3].get("clay") or not _PERSON.search(_v[0]):
        continue
    _p = _pose_for(_v[0], 6)
    if _p:
        BRIEFS[_k] = tuple(_v[:3]) + ({**_v[3], **_p},)
for _k, _v in list(ALTS.items()):
    if _v[2].get("body") or _v[2].get("clay") or not _PERSON.search(_v[0]):
        continue
    _p = _pose_for(_v[0], -12)
    if _p:
        ALTS[_k] = (_v[0], _v[1], {**_v[2], **_p})
BRIEFS["ch_vael"] = (BRIEFS["ch_vael"][0].replace("his other hand resting on the workbench at his hip", "his other hand empty, open and resting flat on the top of the workbench, holding nothing"),) + tuple(BRIEFS["ch_vael"][1:])
BRIEFS["ch_seren"] = (BRIEFS["ch_seren"][0].replace("her face turned up to the sphere and her eyes on it", "the sphere level with her face and her eyes looking straight at it"),) + tuple(BRIEFS["ch_seren"][1:])
for _k in ("ch_vael", "ch_zeph", "ch_seren"):
    ALTS[_k] = (ALTS[_k][0].replace("a confident crooked smile with the mouth closed", "a confident crooked smile with the lips closed, no teeth showing"), ALTS[_k][1], ALTS[_k][2])
BRIEFS["t_minnow"] = ("a tall lean sunburnt diver of about forty with a broken nose and short wet hair, standing on the sandy sea floor, holding one short spear upright beside him in one hand, its butt on the sand, his other hand empty at his side, air bubbles rising from his mouth, small fish around him",) + tuple(BRIEFS["t_minnow"][1:3]) + ({**BRIEFS["t_minnow"][3], "body": "human", "pose": "stand", "az": 140, "el": 6, "fov": 44, "zoom": 0.88},)
BRIEFS["c_drums"] = (BRIEFS["c_drums"][0] + "; nobody is there: no drummer, no person and no hand anywhere in the picture",) + tuple(BRIEFS["c_drums"][1:])
_R2 = {
    "g_tangle": "a long straight sword stuck point-down in the ground, its hilt and blade completely wrapped in thick thorned vines that grow up out of the earth and hold it fast; nobody there, no hand and no person anywhere",
    "d_snuff": "a brass candle snuffer cone resting over the flame of a candle in an iron holder on a wooden table, a thin line of smoke curling up from under the cone; nobody there, no hand and no person anywhere",
    "s_updraft": "paper lanterns, feathers and dry leaves lifted together by a rising spiral of warm wind above a deep gorge; nobody there, no person anywhere",
    "d_shroud": "a large dark wool shawl hanging from a low branch like a small tent, a little cat curled up asleep in its shadow on the ground; nobody there, no person anywhere",
    "c_scorch": "a thick old book lying open flat on cracked burnt ground with both open pages showing, a narrow column of fire rising straight up out of the middle of the open pages; nobody there, no person anywhere",
    "c_shimmer": "a round bronze shield leaning against a big boulder in dry grass, the hot air in front of it rippling like clear glass so that the far hills look wavy through it; nobody there, no person anywhere",
    "c_drums": "one huge round war drum of hide and black iron standing alone on a low wooden frame on a mountain pass at night, two padded drumsticks lying on the ground at its foot, torches on poles beside it; nobody there, no person anywhere",
    "c_volley": "a sky full of burning arrows flying in a high arc over a grassy hill, each arrow iron head first with feathers at the back and a trail of smoke behind it; nobody there, no person anywhere",
    "c_wildfire": "a long line of tall flames running across a wide dry grass plain, two brown hares running away in front of it with their ears back; nobody there, no person anywhere",
    "t_mirror": "a round still pool in a rocky shore at dusk whose water reflects a night sky full of stars and a second moon, while the real sky above it is covered by heavy grey cloud with no stars; nobody there, no person anywhere",
    "d_bargain": "a handshake seen from the side: from the left edge a wrinkled living old hand, from the right edge a skeleton hand of bare white bones with no skin at all; only those two hands and forearms",
    "g_seedfall": "thousands of maple seeds falling through a shaft of light, each a small brown seed with one thin papery wing, spinning like little propellers; nobody there",
    "s_swift": "a common swift gliding fast through the sky: all dark sooty brown with a pale throat, long narrow sickle-shaped wings, a short forked tail, a tiny beak and no legs showing",
    "t_heron": "a tall grey heron standing on its two long legs in shallow water, its long neck stretched down and its beak stabbing into the water, wings half open for balance",
    "t_ray": "a giant manta ray leaping out of the sea seen from below, showing its flat white belly and its two wide wing fins, one thin whip tail and no face",
    "t_octo": "a common octopus on a pile of old books under water, the thin curled tip of one of its arms coiled around a long ink brush; octopus arms have suckers and no fingers",
}
for _k, _t in _R2.items():
    BRIEFS[_k] = (_t,) + tuple(BRIEFS[_k][1:])
for _k, _v in list(BRIEFS.items()):
    _t = _re.sub(r"\b(his|her) other hand [^;.]*", r"\1 other hand empty and relaxed at the side", _v[0])
    if _t != _v[0]:
        BRIEFS[_k] = (_t,) + tuple(_v[1:])
RING = "one great circle painted in a single sweep of a big ink brush, slightly open where the stroke ends, thick and wet where it starts and dry and broken where it lifts, nothing drawn inside it"
_INK = "Real black sumi ink brushwork on plain white paper, scanned flat, sharp bristle texture, no colour, no shadow, no text, no letters"
UI.update({
    "btn_fill": ((1344, 384), "One single wide horizontal stroke of thick black ink laid with a big flat brush across the middle of the picture, from near the left edge to near the right edge, about half the picture high, dry-brush bristle streaks along its top and bottom edges and ragged dry ends where the brush landed and lifted, two or three tiny spatters; everything else is pure white paper. " + _INK + "."),
    "btn_frame": ((1344, 448), "An empty rectangle drawn in four quick strokes with a pointed ink brush, lines that swell and taper, the corners overshooting a little so the strokes cross, the inside and the outside pure white paper. " + _INK + "."),
    "circle": ((1024, 1024), "One single circle painted in one sweep of a big brush, centred, filling most of the picture, slightly open at the top right where the stroke ends, thick and wet where it starts and dry and broken where it lifts, nothing inside it; everything else pure white paper. " + _INK + "."),
})
for _k in ("title", "title_wide", "table", "table_wide"):
    UI[_k] = (UI[_k][0], UI[_k][1].replace("long pens toward it, and from every pen tip one thin faint line of ink rises in a gentle curve up to the rim of", "their arms toward").replace("as if the mages were drawing it together", "as if they had painted it together"))
UI["title"] = (UI["title"][0], "The tall page of an old storybook. In the upper half crooked stone towers with bridges, ladders and lit windows stand at the far left and the far right edge, tiny hooded mages with lanterns on the balconies looking up, a few birds. Between the towers the whole sky is empty pale cream paper with only soft clouds at its edges, nothing drawn in it, no circle, no symbol, no geometry. The whole lower half of the page is empty cream paper. " + PAPER + ", almost no colour except one muted wash of burnt vermilion in the clouds at the edges. No text, no letters, no frame.")
UI["title_wide"] = (UI["title_wide"][0], "A single wide ink drawing that fills the whole picture to every edge, no book, no fold: an old town of steep roofs, towers and bridges on hills along the bottom, tiny hooded mages with lanterns on the roofs looking up, some birds. The upper two thirds are an empty pale sky of cream paper with soft clouds, nothing drawn in it, no circle, no symbol, no geometry. " + PAPER + ", almost no colour except one muted wash of burnt vermilion near the horizon. No text, no letters, no frame.")
UI["pack"] = (UI["pack"][0], UI["pack"][1].replace(" Faint magic circles printed in thin black ink on the paper.", " The paper is plain, nothing printed or drawn on it, no circles, no lines, no symbols."))
UI.update({
    "chip_frame": ((1344, 448), "An empty wide rectangle drawn in four quick thin strokes with a fine pointed ink brush, thin lines that swell a little and taper, the corners overshooting a little so the strokes cross, filling most of the picture, the inside and the outside pure white paper. " + _INK + "."),
    "panel_frame": ((1024, 1024), "An empty square frame drawn with a pointed ink brush close to the four edges of the picture, each side one confident stroke that swells and tapers, the corners overshooting a little so the strokes cross, a second very thin broken line just inside the first, the whole inside pure white paper. " + _INK + "."),
    "rule": ((1344, 256), "One single thin horizontal brush line across the middle of the picture from near the left edge to near the right edge, starting with a small round press of the brush and tapering to a fine dry tip, everything else pure white paper. " + _INK + "."),
    "dot": ((512, 512), "One single round blot of black ink made by pressing a big wet brush once onto paper, centred, filling about half the picture, a slightly uneven edge with a few bristle marks and one tiny spatter; everything else pure white paper. " + _INK + "."),
})
UI.update({
    "card_frame": ((720, 1008), "The empty border of one playing card seen flat from the front, filling the whole picture: one confident stroke of a pointed ink brush running all the way round close to the four edges with softly rounded corners, swelling and tapering, and a second fine pen line a little further inside running parallel to it all the way round; everything inside and outside pure white paper. " + _INK + "."),
    "card_edge": ((720, 1008), "The empty border of one playing card seen flat from the front, filling the whole picture: one single confident stroke of a pointed ink brush running all the way round close to the four edges with softly rounded corners, swelling and tapering, a few dry bristle breaks; everything inside pure white paper. " + _INK + "."),
    "big_frame": ((768, 1280), "An empty tall decorative frame drawn with a pointed ink brush, filling the whole picture: a strong outer line close to the four edges with a small curling flourish in each corner and a small leaf ornament in the middle of the top edge and of the bottom edge, and a thin inner line parallel to the outer one; the whole inside pure white paper. " + _INK + "."),
    "ring_thin": ((512, 512), "One thin circle drawn in one sweep of a fine pointed brush, centred, filling most of the picture, the line swelling a little and tapering where it closes with a small overlap; nothing inside it; everything else pure white paper. " + _INK + "."),
})

_H = {"body": "human", "az": "150", "el": "6", "fov": "44", "zoom": "0.88"}
_R3 = {
    "c_drums": ("the round top of one huge war drum seen from above at a slant, filling most of the picture, its stretched hide skin rippling like water and throwing up sparks, two padded drumsticks lying crossed on the iron rim", "Hide skin with stitched rope lacing, black iron bands, glowing sparks jumping off the skin", "dark night, only the glow of the drum lights the picture; nobody there, no person, no hand anywhere", {}),
    "c_thrower": ("a huge bald man with a thick black beard seen small in the back of the picture just after a throw, his arm stretched forward and his hand open and empty, and in the front of the picture big and close a burning round boulder flying towards us trailing smoke", "Leather apron over bare strong arms, the boulder rough grey stone wrapped in flames, far from his hand", "a rocky slope at dusk, dust kicked up at his feet", dict(_H, pose="cast", az="120")),
    "c_volley": ("five burning arrows seen from the side flying one behind the other in a long high arc across the sky, each one a single straight thin wooden shaft with a small iron point in front, two short feathers at the back and a little flame and a line of smoke behind it", "Plain straight arrows, all five the same size and shape", "a wide evening sky over a low grassy hill; nobody there, no person anywhere", {}),
    "c_dancer": ("a woman of about thirty with dark skin and long black hair tied in a knot, dancing and turning on one foot in three-quarter view, both arms raised straight above her head with her two palms pressed together, a long trail of fire swirling from the hem of her skirt around her legs", "A long red wrap skirt and a short dark top with long sleeves, bare feet, calm closed eyes, both hands together above her head and nothing in them", "a stone courtyard at night with braziers", dict(_H, pose="cast", az="130")),
    "g_seed": ("a young woman with freckles and a long loose braid, seen from the waist up, holding one open hand out flat towards us palm up with a small green shoot growing out of a seed lying on her palm, her other arm down at her side", "A simple green linen dress with rolled sleeves, soil on her fingers, a calm proud smile", "a vegetable garden in morning light", dict(_H, pose="stand", az="170")),
    "g_seedfall": ("hundreds of white fluffy dandelion seeds drifting on the wind across a meadow, each one a tiny seed on a thin stalk with a round white tuft of hairs, and three dandelion clocks in the front of the picture with half of their seeds already flown", "Soft white tufts, thin green stalks, the wind pulling the seeds into long curving streams", "a green meadow at sunset; nobody there, no person anywhere", {}),
    "t_crab": ("a large shore crab half buried in wet sand on the beach, only its wide shell, its two stalked eyes and its two big claws raised high showing above the sand, its legs hidden under the sand", "Rough dark green and orange shell, two thick claws with serrated pincers, wet shine", "a beach at low tide with small waves behind it", {"photos": ["crab/top_1", "crab/top_2"]}),
    "t_heron": ("a tall grey heron standing on its two long thin legs in shallow water, its neck raised in an S curve and a small silver fish held crosswise in the tip of its long beak, water drops falling from the fish", "Grey back, white neck with a black stripe, a black crest feather, a long yellow dagger beak", "a misty river bank with reeds", {"photos": ["heron/side_1", "heron/fly_1"]}),
    "t_newt": ("a strong woman of about thirty with long black wet hair and brown skin, seen from the chest up standing in the sea with the water up to her chest, both arms raised with open palms forward lifting a tall wave that rises behind her", "A dark sleeveless sea tunic, wet shoulders, determined face, only her head, shoulders and raised arms above the water", "the open sea under a grey sky", dict(_H, pose="cast", az="170")),
    "t_ray": ("a giant manta ray seen from directly above, gliding just under the clear surface of the sea, its two wide wing fins spread to the left and the right, one single thin whip tail behind it", "A dark back with a few pale patches on the shoulders, smooth skin, no eyes or face seen from above", "clear blue shallow water over pale sand with ripples of light", {"clay": True, "photos": ["manta/top_1", "manta/top_2"]}),
    "t_octo": ("a common octopus sitting on a pile of old books under water and squirting a big dark cloud of black ink out of its body that billows up through the water", "Reddish brown skin, eight curling arms with pale suckers, golden eyes with flat pupils", "a sunken library, shafts of light from above", {"photos": ["octopus/side_1", "octopus/side_2"]}),
    "t_siren": ("a pale woman of about thirty with long red-brown hair, only her head and bare shoulders rising out of a calm sea, seen in profile, singing softly with her lips barely parted", "Wet hair falling over her shoulders, small shells in her hair, calm closed eyes", "a calm sea at night under a cloudy sky, the water around her smooth and dark, no rings, no ripples and no circles anywhere", dict(_H, pose="stand", az="100", zoom="1.3")),
    "r_shield": ("a big round iron-bound wooden shield seen from the front filling most of the picture, and above its upper rim only the eyes, forehead and blonde braid of the young woman who holds it from behind", "Oak planks, rivets, a dented iron rim, snow on the rim; her hands are hidden behind the shield", "a snowy mountain pass, arrows stuck in the shield", {}),
    "r_smith": ("a stout woman of about fifty with red braided hair seen from the side, bringing a long sledgehammer down onto a glowing iron bar on an anvil, both of her hands together on the hammer handle, looking down at the anvil", "Leather apron, rolled sleeves, strong arms, sparks bursting from the strike", "a dark stone forge with a glowing hearth", dict(_H, pose="cast", az="95")),
    "r_wurm": ("a colossal snake with no legs at all bursting out of a rock face towards us, jaws open, exactly as the long legless body in Image 1", "A real snake: smooth scales, no legs, no feet, no claws, one head", "a cliff of cracked stone with falling rocks", {"clay": True, "photos": ["python/head_1", "snake/head_1"]}),
    "ch_vael": (BRIEFS["ch_vael"][0].split(", in his workshop")[0] + ", seen from the waist up in three-quarter view, holding one open hand up at his shoulder palm up with a small flame floating just above it, his other hand in the pocket of his coat", "He wears a long heavy hooded cloak with a worn embroidered hem over a leather smith's coat, nothing in his hands", "an old forge used as a workshop, ink bottles and rolled papers on shelves, sparks", dict(BRIEFS["ch_vael"][3])),
    "c_sprite": ("a slim adult woman fire mage of about twenty-five with cropped dark curly hair and brown skin, standing in front view with both hands on her hips, little flames dancing around her bare feet", "A short red tunic over dark trousers, a confident grin, an adult face", "a cobbled street at night", dict(_H, pose="stand", az="180")),
    "c_rat": ("a wiry old man with a long face, grey stubble and round workman's goggles pushed up on his forehead, crouching in a tunnel and holding one single round black bomb in both hands in front of his chest, its short fuse already burning with a spark", "Dusty work coat, leather gloves, a grin; only one bomb in the picture", "a narrow mine tunnel with wooden props", {}),
    "c_drake": ("a dark red dragon gliding towards us out of the smoke with both of its wings spread wide to the left and to the right, its jaws open", "Pebbled lizard skin, two leather wings with visible finger bones, exactly two horns swept back from the head, four legs tucked under the belly, no rider", "above a burning valley at dusk", {"photos": ["monitor/head_1"]}),
    "c_shimmer": ("heat haze over a hot dry plain at noon: the far hills and a row of trees wobble, bend and look doubled like a mirage, and a shining fake lake of mirage light lies on the ground in front of them", "Strong sun, dry grass, a bronze shield lying flat on the ground in the front of the picture", "a wide hot plain; nobody there, no person anywhere", {}),
    "ch_vesper": (BRIEFS["ch_vesper"][0].split(" seated")[0] + " seated on a stone throne, both of her hands hidden inside her long wide sleeves folded in her lap", "She wears a wide layered black velvet cloak with a high collar and moth patterns embroidered along its edge", "a ruined library hall at dusk, tall broken windows, a few candles, moths in the air", dict(BRIEFS["ch_vesper"][3])),
    "d_mourner": ("a woman of about sixty standing very still under a long black veil that the wind lifts, seen from the waist up, both of her hands wrapped around one lit candle in front of her chest", "A heavy black mourning dress with a high neck and long sleeves, a lined calm face half hidden by the veil", "a foggy graveyard at dusk", dict(_H, pose="stand", az="170")),
    "d_digger": ("a hunched old man with a long thin white beard and a wide-brimmed hat standing in front view on both feet, leaning on a spade planted in the earth in front of him, both of his hands stacked on the top of its handle", "Patched coat, muddy boots, a tired wry smile", "a graveyard at dusk with a fresh mound of earth", dict(_H, pose="stand", az="175")),
    "d_fencer": (SHORT["d_fencer"] + ", seen from the waist up, holding one thin straight sword upright in front of his face in a salute, his hand on the hilt at his chin", "A black velvet doublet with a white lace collar, one sword only, a cold calm face", "a candle-lit ballroom", dict(_H, pose="stand", az="160")),
    "d_reaper": ("a gaunt old king with a long white beard and hollow cheeks rising out of an open grave, only his head, shoulders and arms out of the earth, both hands gripping the grass edge of the grave", "A tarnished crown, rotten royal cloak with earth falling from it, thin strong hands", "leaning gravestones under a dark cloudy sky with no moon", {}),
    "d_weaver": ("a woman of about sixty with grey hair pulled back sitting at a wooden loom, both of her hands resting flat on the woven cloth, glowing silver threads running from the cloth into the dusk", "A dark shawl, calm eyes, thin hands", "a dim cottage room with a single window", dict(_H, pose="stand", az="140")),
    "s_swift": ("a common swift seen from directly above flying fast over clouds, showing only its dark sooty brown back, its two long narrow sickle-shaped wings and its short forked tail", "All dark brown from above, a tiny head", "a wide sky above white clouds, far below a valley", {}),
    "s_djinn": ("a broad-shouldered man with a shaved head and a short black beard floating in the air, his arms folded across his chest, his body below the waist turning into a column of storm cloud", "A strong but ordinary build, bare arms, a calm face; two arms only, folded", "a stormy sky over a desert", dict(_H, pose="stand", az="160")),
    "s_updraft": ("dry autumn leaves and white feathers lifted in a tall spiral by a rising wind over a deep canyon, seen from below looking up", "Brown, red and yellow leaves, white feathers, swirling lines of wind drawn in ink", "a deep canyon with steep rock walls and a pale sky above; nobody there, no person, no animal anywhere", {}),
}
BRIEFS.update(_R3)
_UP = {"zoom": "1.5", "shift": [0, -0.27]}
for _k, _o in {
    "c_thrower": {"az": "125"}, "c_dancer": {"az": "115"}, "g_seed": dict(_UP, az="105"), "t_newt": dict(_UP, az="95", zoom="1.7", shift=[0, -0.32]),
    "t_siren": dict(_UP, az="175", zoom="2.2", shift=[0, -0.36]), "r_smith": {"az": "175"}, "c_sprite": {"az": "95"}, "d_mourner": dict(_UP, az="100"),
    "d_digger": {"az": "100", "pose": "stand"}, "d_fencer": dict(_UP, az="110"), "d_weaver": {"az": "125"}, "s_djinn": dict(_UP, az="105"),
    "ch_vael": {"zoom": "1.4", "shift": [0, -0.27], "az": "125"},
}.items():
    BRIEFS[_k] = BRIEFS[_k][:3] + (dict(BRIEFS[_k][3], **_o),)
for _k in ("t_siren", "r_smith", "d_weaver"):
    BRIEFS[_k] = BRIEFS[_k][:3] + ({},)
BRIEFS["c_dancer"] = ("a woman of about thirty with dark skin and long black hair tied in a knot, dancing in three-quarter view, her right arm raised high above her head with an open empty hand, her left arm held out low to the side with an open empty hand, a long trail of fire swirling from the hem of her skirt around her legs",) + BRIEFS["c_dancer"][1:]
BRIEFS["c_dancer"] = (BRIEFS["c_dancer"][0], "A long red wrap skirt and a short dark top with long sleeves, bare feet, calm closed eyes, nothing in her hands") + BRIEFS["c_dancer"][2:]
BRIEFS["t_newt"] = ("a strong woman of about thirty with long black wet hair and brown skin, seen from the chest up standing in the sea with the water up to her chest, one arm raised high with the open palm forward lifting a tall wave that rises behind her",) + BRIEFS["t_newt"][1:]
for _k in _R3:
    BRIEFS[_k] = BRIEFS[_k][:3] + ({a: (float(v) if a in ("az", "el", "fov", "zoom") else v) for a, v in BRIEFS[_k][3].items()},)
_R4 = {
    "g_seedfall": ("hundreds of white fluffy dandelion seeds drifting on the wind across a meadow, each one a tiny seed on a thin stalk with a round white tuft of hairs, and in the front of the picture three tall dandelion stalks topped with round white fluffy seed heads, half of their seeds already flown", BRIEFS["g_seedfall"][1], BRIEFS["g_seedfall"][2], {}),
    "t_crab": ("a large shore crab seen from directly above on wet sand, its wide flat shell in the middle, two big claws held forward, and exactly four thin jointed walking legs spread out on its left side and exactly four on its right side like the spokes of a wheel", "Rough dark green and orange shell, serrated pincers, wet shine, every leg a thin tube with joints and a pointed tip", "wet sand at low tide with a thin sheet of water and small shells", {"photos": ["crab/top_1", "crab/top_2"]}),
    "t_newt": ("a strong woman of about thirty with long black wet hair and brown skin standing in the open sea, the water up to her collarbones so that only her head, her shoulders and one raised arm are above the water, her open palm lifting a tall wave that curls up behind her", "A dark sea tunic with long sleeves, determined calm face, everything below her shoulders hidden under the dark water", "the open sea under a grey sky", {}),
    "t_siren": ("a pale woman of about thirty with long red-brown hair, only her head and her shoulders above a calm sea, seen in profile, singing softly with her lips barely parted, a heavy sea-green hooded cloak wrapped closely around her neck and shoulders", "Wet hair over the cloak, small shells in her hair, calm closed eyes, her hands under the water and not seen", "a calm sea at night under a cloudy sky, the water around her smooth and dark, no rings, no ripples and no circles anywhere", {}),
    "r_wurm": ("a colossal snake with no legs at all bursting out of a rock face towards us, jaws open, exactly as the long legless body in Image 1", "A real python: smooth rounded head with no horns and no spikes, smooth scales, no legs, no feet, no claws, one head", BRIEFS["r_wurm"][2], {"clay": True, "photos": ["python/head_1", "snake/head_1"]}),
    "c_shimmer": ("a round bronze shield lying on cracked dry earth glowing dull red with heat, and the air above it drawn as many wavy rising ink lines like heat haze, so the far hills seen through that air are bent and wobbly", "Cracked earth, dry grass, the shield's metal glowing at the rim, wavy heat lines rising from it", "a hot plain at noon; nobody there, no person anywhere", {}),
    "s_djinn": ("a broad-shouldered man with a shaved head and a short black beard floating in a stormy sky, his arms folded across his chest, wearing a dark sleeveless leather vest and a wide red sash at his waist, and below the sash his body turns into a twisting column of grey storm cloud with no legs", "A strong but ordinary build, a calm face, two arms only, folded, no legs", "a stormy sky over a desert", {}),
    "s_swift": ("a common swift seen from directly above flying fast over clouds: a small dark sooty brown bird with a wide flat head, a tiny short beak, two very long narrow sickle-shaped wings swept back like a crescent moon and a short forked tail", "All dark brown from above, tiny beak, no legs", "a wide sky above white clouds, far below a valley", {}),
}
BRIEFS.update(_R4)

_R5 = {
    "c_thrower": ("a huge bald man with a thick black beard winding up to throw, a burning ball of fire held in his raised right hand behind his head with the fingers spread around it, his left arm stretched forward pointing at the enemy, his body twisted and his weight on the back leg, jaw set and mouth shut. " + HAND, "Bare scarred arms, a leather apron over dark trousers, heavy boots, a ragged short cape swinging behind him", "a rocky slope at dusk, sparks and smoke rising from the fire in his hand", dict(_H, pose="cast", az=120.0, el=4.0, fov=44.0, zoom=0.88)),
    "c_sprite": ("a slim adult woman fire mage of about twenty-five with cropped dark curly hair and brown skin, caught in the middle of a whirling dance, one arm raised high above her head trailing a long ribbon of flame that spirals down around her body, her other arm swinging out to the side, her short cloak flaring out, her eyes on the flame and a calm smile with her mouth closed. " + HAND, "A short red tunic over dark trousers, soft boots, a small embroidered hem", "a cobbled street at night, warm light from the spiral of flame on the walls", dict(_H, pose="cast", az=115.0, el=6.0, fov=44.0, zoom=0.88)),
    "s_swift": ("a common swift seen from below against a bright sky as it races past: a small dark sooty brown bird shaped like an anchor or a crescent moon, two very long narrow sickle-shaped wings swept back, a short forked tail, a small pale throat patch, a round blunt head like a tiny cannonball with the beak so short it is almost hidden, no legs showing", "All dark brown, the tiny black beak only a small point at the front of the round head, big dark eye", "a wide pale evening sky, far below the roofs and church towers of a town, thin speed lines of ink behind the wing tips", {}),
}
BRIEFS.update(_R5)

_ALT_PLACE = {
    "ch_vael": "a narrow alley of old stone houses at night, wet cobbles shining with the warm red light of his fire, smoke in the air, everything else in deep brown shadow",
    "ch_ashka": "a night market under paper lanterns, warm orange light on her face and the crowd, the stalls and roofs in deep brown shadow",
    "c_ram": "a smithy yard, red-hot iron flying, orange fire light, sooty brown shadows",
    "c_drake": "a burning hillside at sunset, orange and red light under grey smoke",
    "c_colossus": "a valley of cracked black rock with lava fountains, orange glow, grey smoke",
    "c_thrower": "a battlefield at dusk far below, orange fire light, grey and brown smoke",
    "c_bellows": "a dark forge bursting with sparks, orange and gold light, sooty walls",
    "c_phoenix": "a grey dawn sky with low smoke, the only strong colour the orange and gold of its own fire",
    "ch_oma": "an old forest bursting into blossom around her, soft green light, brown trunks, a few white petals",
    "ch_rowan": "golden evening light through green leaves, brown earth, a few petals in the air",
    "g_ent": "an autumn forest of brown and rust leaves, a stream of grey-green water",
    "g_elder": "spray from a river crossing, soft green light on the water, brown riverbank",
    "g_titan": "a storm of torn leaves out of a dark green forest, low golden light behind",
    "g_warden": "a moonlit forest, pale green light on moss and mushrooms, deep brown shadows",
    "g_shepherd": "a hillside meadow with a few red poppies, warm morning light, green and brown grass",
    "ch_seren": "a dark green storm sea at dusk, the wave curling over her, grey spray hanging in the air",
    "ch_nereo": "giant grey-green waves one behind the other under a low orange sun",
    "t_newt": "deep green-blue river water, sunlight in the spray",
    "t_eel": "a rocky reef in deep blue water, pale sand, small grey fish fleeing",
    "t_ray": "a wide grey-blue sea with waves up to a low horizon, warm evening light on the spray",
    "t_levi": "a dark storm sea under grey clouds, one flash of lightning, deep blue-green water",
    "t_turtle": "a reef of brown and orange corals in blue-green water, a few small fish",
    "t_siren": "deep blue-green sea water above a dark rocky shore, pale moonlight from above, a few small pale jellyfish far below",
    "ch_vesper": "a ruined chapel at night, a tall stained glass window breaking into shards, pale violet-grey moonlight and warm candle light",
    "ch_lazar": "a crypt lit by golden candle light, pale grey ghost light in the dark, deep red cloth",
    "d_digger": "a graveyard at night under a low orange moon, grey mist, black trees",
    "d_fencer": "cathedral roofs at night under a pale moon, grey clouds, warm light from one window",
    "d_bat": "ruined towers at night under a big pale moon, grey clouds, amber light from one window",
    "d_banshee": "a cold moor at night, pale grey-violet mist, black rocks",
    "d_reaper": "a field of grey mist with pale ghosts fading behind him, dusk light in old gold",
    "d_ferry": "a dark river in a cave, pale grey ghost light, the warm gold of his lantern",
    "ch_zeph": "storm clouds lit gold by a low sun, slanting rain, the rock edge in the near foreground",
    "ch_ravik": "a narrow street at night, pale blue-white light from his fist, splashing puddles, brown shadows",
    "s_griffin": "golden sunrise light breaking through grey clouds, pale sky",
    "s_roc": "an orange evening sky with a grey thunderstorm, mountain peaks far below",
    "s_djinn": "a desert storm of sand and grey cloud, warm gold light",
    "s_wyrm": "bright clouds at sunset in gold and pale rose, small mountain peaks far below",
    "ch_brokk": "a timbered mine gallery, sparks and shards of amber crystal flying, a lantern hanging on a post in the near foreground",
    "ch_marga": "a snowy mountain forge at night, amber light in the marks, snow and sparks",
    "r_ogre": "a mountain pass at night, orange light from the cracks, grey rocks flying",
    "r_wurm": "a mine cave of dark rock with amber crystals glowing",
    "r_titan": "snowy mountains under a grey sky, cold blue snow flying, warm light low on the horizon",
    "r_tor": "a sunlit snowy field, a few faded red flags, pale blue sky",
    "r_giant": "a pale winter sunrise over blue-grey snow, snow dust flying",
}
for _k, _p in _ALT_PLACE.items():
    ALTS[_k] = (ALTS[_k][0], _p, ALTS[_k][2])
ALTS["s_griffin"] = ("diving at us through a gap in the clouds with its claws open",) + ALTS["s_griffin"][1:]

_ALT_PLACE.update({
    "ch_vael": "a narrow alley of old stone houses at night, wet cobbles shining with the red-orange light of his fire against deep blue night shadows, smoke in the air",
    "ch_ashka": "a night market under paper lanterns, hot orange lantern light against a deep blue night sky, sparks of gold",
    "c_ram": "a smithy yard, red-hot iron flying, orange fire light against cold blue dusk",
    "c_drake": "a burning hillside at sunset, red and orange fire against a deep blue evening sky",
    "c_colossus": "a valley of cracked black rock, orange lava fountains against cold blue-grey smoke",
    "c_thrower": "a battlefield at dusk far below, orange fire light against blue-grey smoke and a cold blue sky",
    "c_bellows": "a dark forge bursting with gold sparks, orange fire against deep blue shadows",
    "c_phoenix": "a cold blue dawn sky, the gold and scarlet of its own fire blazing against it",
    "ch_oma": "an old forest bursting into blossom around her, deep green shadows and warm pink blossom in golden light",
    "ch_rowan": "golden evening light through deep green leaves, a few red petals in the air",
    "g_ent": "an autumn forest of scarlet and orange leaves against a cool blue-green stream and sky",
    "g_elder": "spray from a river crossing, golden sunlight in the spray against deep green water",
    "g_titan": "a storm of torn green leaves out of a dark forest, low golden-orange light behind",
    "g_warden": "a moonlit forest, cool blue moonlight against warm green fireflies and moss",
    "g_shepherd": "a hillside meadow of red poppies and blue cornflowers, warm golden morning light",
    "ch_seren": "a dark green-blue storm sea at dusk, the wave curling over her, a band of warm orange light low on the horizon",
    "ch_nereo": "giant deep blue-green waves one behind the other under a blazing orange sunset",
    "t_newt": "deep blue-green river water, warm golden sunlight in the spray",
    "t_eel": "a reef in deep blue water, warm orange and coral red rocks, small fish fleeing",
    "t_ray": "a wide deep blue sea with waves up to a low horizon, an orange evening sky, warm light in the spray",
    "t_levi": "a dark blue storm sea, one yellow-white flash of lightning, warm light breaking low through the clouds",
    "t_turtle": "a reef of orange and coral red corals in deep blue water, a few small fish",
    "t_siren": "deep blue sea water lit from above by warm gold moonlight, a dark rocky shore, a few small pale jellyfish far below",
    "ch_vesper": "a ruined chapel at night, a tall stained glass window breaking into shards, cold violet moonlight against warm gold candle light",
    "ch_lazar": "a crypt with warm gold candle light against cold violet ghost light, deep red cloth",
    "d_digger": "a graveyard at night, a low orange moon against cold violet-blue mist and black trees",
    "d_fencer": "cathedral roofs at night, a blood red moon against cold violet clouds",
    "d_bat": "ruined towers at night, a big orange moon against cold violet clouds",
    "d_banshee": "a cold moor at night, icy blue mist against one warm lantern far away",
    "d_reaper": "a field of cold violet mist with pale ghosts behind him, low gold dusk light",
    "d_ferry": "a dark river in a cave, cold blue-green ghost light against the warm gold of his lantern",
    "ch_zeph": "storm clouds lit gold by a low sun against deep blue rain clouds, slanting rain, the rock edge in the near foreground",
    "ch_ravik": "a narrow street at night, electric blue-white light from his fist against warm orange window light, splashing puddles",
    "s_griffin": "golden sunrise light breaking through clouds against a deep blue sky",
    "s_roc": "an orange evening sky against a dark blue thunderstorm, mountain peaks far below",
    "s_djinn": "a desert storm, warm gold sand light against a deep blue storm sky",
    "s_wyrm": "bright clouds at sunset in gold and rose against a cool blue sky, small mountain peaks far below",
    "ch_brokk": "a timbered mine gallery, warm amber lantern light against cold blue crystal shards flying, a lantern hanging on a post in the near foreground",
    "ch_marga": "a snowy mountain forge at night, warm amber light in the marks against cold blue snow, sparks",
    "r_ogre": "a mountain pass at night, orange light from the cracks against a deep blue night, rocks flying",
    "r_wurm": "a mine cave of dark rock, warm amber crystals against cold green crystals",
    "r_titan": "snowy mountains, cold blue snow flying against a warm pink and orange sky low on the horizon",
    "r_tor": "a sunlit snowy field under a deep blue sky, red and yellow flags",
    "r_giant": "a pink and orange winter sunrise over blue snow, snow dust flying",
})
for _k, _p in _ALT_PLACE.items():
    ALTS[_k] = (ALTS[_k][0], _p, ALTS[_k][2])

ALT_FX = {
    "ch_vael": "a huge ring of roaring fire sweeping round him from his raised hand, lighting the alley walls",
    "ch_ashka": "a spiral of hundreds of sparks streaming out of the swinging lantern round her",
    "c_ram": "the burning gate bursting apart into a wall of flame and flying splinters around its horns",
    "c_drake": "a long river of fire from its jaws rolling past us across the whole picture",
    "c_colossus": "two great fountains of lava bursting up on each side of it",
    "c_thrower": "the great fireball trailing a long tail of flame and smoke across the sky",
    "c_bellows": "a long roaring jet of fire from its mouth, sparks spraying off it",
    "c_phoenix": "its tail of fire drawing a huge burning spiral through the sky behind it",
    "ch_oma": "a column of blossoms and leaves bursting up from the earth with the root",
    "ch_rowan": "a whirl of green shoots, leaves and petals bursting out of the swinging staff",
    "g_ent": "a great splash of river water and whirling autumn leaves thrown off its antlers",
    "g_elder": "waterfalls pouring off the edges of its shell in shining sheets",
    "g_titan": "a storm of torn leaves and earth thrown up in a wave behind it",
    "g_warden": "clouds of glowing green spores and fireflies rising off its back",
    "g_shepherd": "a great wave of birds bursting up into the sky around him",
    "ch_seren": "a towering wave held still by her raised hand, a column of spray climbing beside the boat",
    "ch_nereo": "a towering column of sea water bursting up where his staff strikes",
    "t_newt": "two ropes of water whipping round her in big shining curves",
    "t_eel": "a burst of bubbles and swirling sand along its whole body",
    "t_ray": "a great sheet of spray thrown up off its wing tips",
    "t_levi": "a whirlpool turning round the ship and a column of sea water thrown up by its coils",
    "t_turtle": "a whirling school of small fish spiralling round it in one big curve",
    "t_siren": "a long spiral of bubbles and light rising round her as she sings",
    "ch_vesper": "a storm of hundreds of moths bursting out of her cloak",
    "ch_lazar": "a row of candle flames stretching after his hand into one long burning ribbon",
    "d_digger": "pale flowers and bony arms bursting out of the ground all round him",
    "d_fencer": "a long trail of torn cloak and shattered roof tiles behind him",
    "d_bat": "a burst of shattered glass and moonlight around its wings",
    "d_banshee": "her scream tearing the sky open in a long crack of white light",
    "d_reaper": "a column of pale ghosts rising behind him like smoke",
    "d_ferry": "a waterfall of pale glowing souls pouring past the boat",
    "ch_zeph": "a jagged fork of lightning tearing out of the clouds from her raised hand",
    "ch_ravik": "lightning crackling off his fist and splashing through the puddles",
    "s_griffin": "a funnel of torn cloud spiralling round it as it dives",
    "s_roc": "a storm of torn sails and rope whirling round its wings",
    "s_djinn": "a spear of lightning blazing from his fist, a whirlwind of sand below him",
    "s_wyrm": "a long ribbon of cloud and wind trailing round its loop",
    "ch_brokk": "a burst of sparks and crystal shards from the seam about to be struck",
    "ch_marga": "a wall of stone heaving up out of the ground with rocks and snow pouring off it",
    "r_ogre": "a ring of cracked earth bursting up around its fists, rocks flying",
    "r_wurm": "a spiral of broken crystals flying round its body",
    "r_titan": "a wave of snow bursting up before its chest",
    "r_tor": "an avalanche roaring down behind it, snow and torn flags flying",
    "r_giant": "snow and pine trees sliding off its back in a great white cascade",
}
ALTS["d_bat"] = (ALTS["d_bat"][0] + "; a bat has no long tail: only a thin skin web between its two hind legs, no fur tail and no animal tail at all",) + ALTS["d_bat"][1:]
BRIEFS["c_drake"] = ("a dark red dragon gliding past us in three-quarter view, its long lizard body stretched out level like a crocodile in flight, long neck and long tail in one S curve, both wings spread wide, its jaws open; a rider in a long hooded cloak sits small on the base of its neck, the rider no bigger than the dragon's head, crouched low holding the reins in both fists", "Pebbled lizard skin with no chest muscles, a deep narrow chest and belly of small plates like a crocodile, two leather wings with visible finger bones, exactly two horns swept back from the head, four short clawed legs tucked under the belly", "above a burning valley at dusk", dict(body="dragon", pose="glide", az=40.0, el=-8.0, fov=60.0, zoom=1.0, photos=["monitor/head_1"]))
ALTS["c_drake"] = ("a huge dragon as long as a ship flying low over us with both wings spread wide to the left and right edges of the picture, breathing a stream of fire past us; its body is a long lizard body with no chest muscles; a rider in a long hooded cloak sits small on the base of its neck, the rider no bigger than the dragon's head, crouched low and holding the reins in both fists", "a burning hillside at sunset, red and orange fire against a deep blue evening sky", dict(body="dragon", pose="fly", az=36.0, el=-16.0, fov=64.0, zoom=1.0, photos=["monitor/head_1"]))
SHORT["c_drake"] = "a huge dark red dragon with a small rider in a long hooded cloak on the base of its neck"
ALTS["d_banshee"] = (ALTS["d_banshee"][0] + "; she wears a long loose grey dress with a high closed collar up to the chin and long sleeves, nothing low cut",) + ALTS["d_banshee"][1:]
ALTS["d_reaper"] = ("rising out of the ground towards us, holding ONE great scythe: a single long wooden pole with one curved steel blade fixed at its top end, both fists on that one pole one above the other, nothing else in his hands, his crown burning with cold flame",) + ALTS["d_reaper"][1:]
ALTS["t_eel"] = ("a moray eel shaped like a thick snake, seen from the side swimming in one big S curve across the whole picture, the head at the lower left with the jaws half open; it has no fins on its sides and no tail fin, only one low soft fin running along the top of its back and round the tip of its tail",) + ALTS["t_eel"][1:]
ALTS["s_djinn"] = (ALTS["s_djinn"][0] + "; he wears a long-sleeved dark blue tunic closed up to the neck and a wide sash, his chest and arms covered",) + ALTS["s_djinn"][1:]

def _alt_add(k, extra, **opt):
    a, p, o = ALTS[k]
    ALTS[k] = (a + "; " + extra, p, dict(o, **opt))

_alt_add("ch_vael", "his raised hand is open and empty with the fire pouring straight out of his palm, no stick, no wand, no brush and no torch in either hand, his other hand a loose fist; a hard calm face with no wounds and no blood")
_alt_add("ch_zeph", "her raised hand is open and empty with the lightning leaving her fingertips, no wand, no brush, no stick and no staff; boots on both feet")
_alt_add("c_thrower", "the fireball is still touching the open fingers of his throwing hand at the moment it leaves, nothing in his other hand")
_alt_add("ch_rowan", "both his fists are closed tight round the one wooden staff, one above the other, the staff clearly passing through both hands; boots on both feet")
_alt_add("ch_seren", "her robe is closed down to the ankles with no slit, her legs covered")
_alt_add("ch_vesper", "on her brow only a small plain silver circlet with no spikes and no rays")
_alt_add("d_bat", "it is a real fruit bat like the photo, with no tail at all: between its two clawed feet there is only bare skin")
_alt_add("g_ent", "it is a bull moose with exactly two antlers, one on each side of its head, each a single broad flat palm with short points along the edge")
_alt_add("g_shepherd", "the crook is a plain wooden pole with one simple round hook at the top and nothing else on it")
_alt_add("t_turtle", "seen from above and a little behind: the two long front flippers sweep out to the sides and the two small rear flippers trail by the short tail, four flippers and no more")
_alt_add("ch_ravik", "he has exactly two arms: the right fist punching forward full of lightning, the left fist pulled back at his hip, nothing near his face")
_alt_add("ch_brokk", "both his hands are on the hammer handle and nowhere else, nothing else in his hands")
_alt_add("r_wurm", "a legless snake: no legs, no arms and no claws anywhere on its body")
_alt_add("t_eel", "like the moray in the photos", photos=["moray/head_1", "moray/head_2"])

_DRAKE_FLY = {"wing": 1.0, "legs": "tuck", "flap": 50, "pitch": 14, "fl": [-70, 90, -40, 0], "fr": [-60, 100, -50, 0], "hl": [-80, 40, 30], "hr": [-70, 30, 30], "neck": -10, "head": 6, "tail": -10}
_RIDER = "an adult man rider in a long hooded cloak crouched low along the base of its neck, leaning forward into the wind, his knees gripping its sides and his boots tucked against its shoulders, both fists holding the reins in front of his chest, the rider no bigger than the dragon's head"
BRIEFS["c_drake"] = ("a dark red dragon flying hard through the air in three-quarter view, both wings raised high in a strong beat, its four legs folded up tight under its belly like a flying bird's, its long lizard body and tail stretched out behind it, its jaws open; " + _RIDER, BRIEFS["c_drake"][1], BRIEFS["c_drake"][2], dict(body="dragon", pose=_DRAKE_FLY, az=20.0, el=8.0, fov=60.0, zoom=1.0, photos=["monitor/head_1"]))
ALTS["c_drake"] = ("a huge dragon as long as a ship flying low over us, both wings raised high in a strong beat, its four legs folded up tight under its belly, breathing a stream of fire ahead of it; its body is a long lizard body with no chest muscles; " + _RIDER, ALTS["c_drake"][1], dict(body="dragon", pose=_DRAKE_FLY, az=30.0, el=-4.0, fov=62.0, zoom=1.0, photos=["monitor/head_1"]))
_alt_add("t_eel", "follow the grey model exactly: one smooth snake body with no side fins and no tail fin", body="moray", pose="lunge", az=40.0, el=-6.0, fov=64.0, zoom=1.05)

ALT_WHO = {
    "ch_vesper": "a tall gaunt shadow mage of about fifty, a woman with a lined pale face and long black hair streaked with white, a small plain silver circlet on her brow",
}
ALT_LOOK = {
    "ch_vael": "He wears a long heavy hooded cloak with a worn embroidered hem over a leather smith's coat; both his hands are bare and hold nothing at all",
    "ch_zeph": "A cloak of grey feathers and pale cloth whipping in the wind, flying goggles around her neck, real portrait face; both her hands are bare and hold nothing at all",
    "ch_vesper": "She wears a wide layered black velvet cloak with a high collar and moth patterns embroidered along its edge; her head has only the small smooth silver circlet, nothing standing up from it",
    "d_bat": "A fruit bat: fox-like furry face with big ears and dark eyes, thin wing skin with long finger bones and veins, no tail",
    "g_ent": "A real moose: a long drooping horse-like muzzle with a heavy overhanging upper lip, a hanging bell of skin under the throat, a high hump over the shoulders, long thin legs; broad flat antlers overgrown with bark, small branches and fresh leaves",
    "ch_brokk": "A heavy fur cloak over mail, small kind stern eyes, big worn hands, both hands closed round the one hammer handle",
}
ALTS["ch_vael"] = ("a grown man with a hard lined face, a broken nose, short red-brown hair and stubble, seen from a low camera at night in a narrow stone alley, his body twisted as he sweeps his raised open hand in a wide arc and a ribbon of real fire pours straight out of his bare palm and curls through the air; his other hand is a loose empty fist at his side; a calm hard face with the lips closed, no wounds and no blood", ALTS["ch_vael"][1], ALTS["ch_vael"][2])
ALTS["ch_zeph"] = ("a woman storm mage with long black hair and a grey fur cloak streaming behind her, no wings, seen from a low camera on a cliff edge in a storm, her raised open hand reaching up and a jagged bolt of lightning leaps from her bare fingertips up into the clouds; her other hand is an empty fist at her side; mouth closed, eyes on the bolt; boots on both feet", ALTS["ch_zeph"][1], ALTS["ch_zeph"][2])
ALTS["d_bat"] = (ALTS["d_bat"][0].split("; it is a real fruit bat")[0], ALTS["d_bat"][1], dict(body="bat", pose="fly", az=0.0, el=-10.0, fov=56.0, zoom=1.0))
ALTS["g_ent"] = (ALTS["g_ent"][0], ALTS["g_ent"][1], dict(body="stag", pose="run", change={"horns": None}, az=28.0, el=-8.0, fov=56.0, zoom=1.0))
ALTS["ch_brokk"] = ("seen from a low camera at the top of his swing, one war hammer raised high over his head with both fists wrapped round the end of its one wooden handle, one fist just above the other, his body arched back, about to strike a glowing crystal seam in a mine gallery, sparks and shards hanging in the air; the hammer has one long straight wooden handle and one small forged iron head; nothing else in his hands", ALTS["ch_brokk"][1], {})
ALTS["d_bat"] = (ALTS["d_bat"][0], ALTS["d_bat"][1], dict(body="bat", pose="fly", az=90.0, el=-40.0, fov=56.0, zoom=1.5))
ALTS["g_ent"] = (ALTS["g_ent"][0], ALTS["g_ent"][1], dict(body="stag", pose="run", change={"horns": None}, az=40.0, el=-8.0, fov=56.0, zoom=0.66))

_DRAKE_FLY2 = {"wing": 1.0, "legs": "tuck", "flap": 50, "pitch": 14, "fl": [-120, 50, -20, 0], "fr": [-110, 60, -30, 0], "hl": [-120, 30, 20], "hr": [-110, 20, 20], "neck": -10, "head": 6, "tail": -10}
_RIDER2 = "a small adult man rider in a hooded cloak sits astride the base of its neck exactly where the grey model shows him, leaning forward, knees gripping its sides, both fists holding the reins; he is tiny next to the dragon, his whole body no bigger than the dragon's head"
BRIEFS["c_drake"] = ("a dark red dragon flying fast through the air in three-quarter view, both wings raised high in a strong beat, its four legs folded flat back against its belly and tail like a flying bird's, its long lizard body and tail stretched straight out behind it, its jaws open; " + _RIDER2, BRIEFS["c_drake"][1], BRIEFS["c_drake"][2], dict(body="dragon", pose=_DRAKE_FLY2, rider=[-0.02, 1.12, 0.4], az=20.0, el=8.0, fov=60.0, zoom=1.0, photos=["monitor/head_1"]))
ALTS["c_drake"] = ("a huge dragon flying low over us, both wings raised high in a strong beat, its four legs folded flat back against its belly, breathing a stream of fire ahead of it; its body is a long lizard body with no chest muscles; " + _RIDER2, ALTS["c_drake"][1], dict(body="dragon", pose=_DRAKE_FLY2, rider=[-0.02, 1.12, 0.4], az=30.0, el=-4.0, fov=62.0, zoom=1.0, photos=["monitor/head_1"]))
ALTS["c_drake"] = ("a huge dragon flying fast in three-quarter view, both wings raised high in a strong beat, its four legs folded flat back against its belly and tail like a flying bird's, its long lizard body and tail stretched straight out behind it, its jaws wide open with a stream of fire pouring forward out of its mouth only; " + _RIDER2, ALTS["c_drake"][1], dict(body="dragon", pose=_DRAKE_FLY2, rider=[-0.02, 1.12, 0.4], az=20.0, el=8.0, fov=60.0, zoom=1.0, photos=["monitor/head_1"]))
ALT_FX["c_drake"] = "a long stream of fire roaring forward out of its open jaws and nowhere else"
_alt_add("g_shepherd", "his near hand is closed firmly round the shepherd's staff just below its one hook, the staff's foot planted in the grass beside his stride; his other hand is open and empty")
_alt_add("d_reaper", "he holds ONE scythe with ONE curved blade on one side of the top of its long shaft and nothing on the other side; exactly two hands, both closed round the shaft, one high and one low")
_alt_add("t_siren", "a loose long robe that falls in folds to her ankles, nothing tight and no marks or signs on it")
_alt_add("t_ray", "it is a manta ray: two short flat paddle-shaped head fins curl forward on each side of a wide open mouth at the front edge, small eyes on the sides of the head, nothing standing up on its back, its back plain dark grey")
_alt_add("c_bellows", "a toad has no tail at all: its body ends in two hind legs with webbed feet")
_alt_add("ch_ravik", "plain bare skin with no tattoos, no marks and no letters anywhere")
_alt_add("g_ent", "each antler grows from one base on one side of its head and nothing else grows between them")
_alt_add("ch_brokk", "the hammer head is plain smooth iron with no marks, signs or letters on it")
_alt_add("s_wyrm", "exactly two horns on its head, both rising up from behind the eyes, and nothing else growing from the crest; its whole body is one unbroken coil with one tail end")
ALTS["g_shepherd"] = ("running down a hillside in three-quarter view among a stampede of deer, goats and birds, smiling with the mouth closed; he holds ONE long straight wooden shepherd's crook across his body in both fists, a forearm's length apart, the way the grey model holds its pole; the single round hook is at the upper end of that same pole beside his shoulder; there is no other stick anywhere in the picture", ALTS["g_shepherd"][1], ALTS["g_shepherd"][2])
ALTS["ch_ravik"] = ("in the middle of a leap across a rainy street, seen from below, his whole body coiled into a hook punch at a foe beyond the picture, eyes on the target; he has exactly two arms: the right fist punching forward full of lightning, the left fist pulled back at his hip; he wears a long dark coat with long sleeves buttoned at both wrists, so only his hands and face show", ALTS["ch_ravik"][1], ALTS["ch_ravik"][2])
ALTS["t_ray"] = ("leaping clear out of the sea, seen from the front at water level: its wide flat mouth at the front edge of its broad head, one flat rolled head fin on each side of the mouth curling forward and down like a pair of paddles, its two broad pointed wings raised high, its smooth white belly facing us, one thin whip tail trailing into the water", ALTS["t_ray"][1], {})
_alt_add("g_ent", "exactly four legs; each hoof is split in two like a deer's; a moose has only a short stub of a tail hidden in its rump hair, never a long horse tail")
_alt_add("c_bellows", "each foot has its own toes and nothing more: four thin fingers on each front hand, five webbed toes on each hind foot")
_alt_add("t_siren", "the robe is thick dry wool that hangs in loose heavy folds away from her body")
_DRAKE_FLY3 = dict(_DRAKE_FLY2, fl=[-115, 55, -25, 0], fr=[-115, 55, -25, 0], hl=[-115, 25, 20], hr=[-115, 25, 20])
_alt_add("c_drake", "its two front legs are a matching pair, both folded the same way flat against its chest with the claws curled, the same size and the same length; its two hind legs are a matching pair stretched straight back under its tail", pose=_DRAKE_FLY3)
ALTS["g_shepherd"] = ("running down a hillside in three-quarter view among a stampede of deer, goats and birds, smiling with the mouth closed; he holds ONE plain straight wooden walking staff across his body in both fists, a forearm's length apart, the way the grey model holds its pole; the staff is a single straight pole with two plain rounded ends, no hook, no fork and no loop; there is no other stick anywhere in the picture", ALTS["g_shepherd"][1], ALTS["g_shepherd"][2])
ALTS["t_ray"] = ("gliding just above us, seen from directly below through clear water against the bright surface: its smooth white belly with dark grey wing edges, its two broad pointed wings spread wide to the left and the right, a wide straight mouth across the front edge of its head with one short flat head fin on each side of the mouth pointing forward, one thin whip tail behind", "under the sea surface lit gold by the evening sun, long shafts of light falling through blue water", {})
ALT_FX["t_ray"] = "a great swirl of silver bubbles streaming off its wing tips"
_alt_add("ch_ravik", "both fists tightly closed with each thumb folded flat across the front of the fingers")
_alt_add("g_ent", "it wades knee-deep through the river so all four lower legs and hooves are hidden under the splashing water; its short tail is hidden in the hair of its rump")
_alt_add("c_bellows", "its fingers and toes end in soft round pads with no claws and no nails at all")
_alt_add("ch_ravik", "he wears plain black leather gloves on both hands and the coat sleeves reach down over the gloves, so no skin shows on his arms or hands")
_alt_add("g_ent", "it wades slowly, belly-deep in the river, so its legs are hidden under the water", pose="walk")
ALTS["t_ray"] = ("a giant manta ray gliding low over the sea, seen from above like the photo: one wide diamond-shaped body, two long pointed wings swept back, two short curled head lobes pointing straight forward at the front corners of the head and lying flat, one long thin whip tail; its whole back plain black with no patches, nothing standing up on its back", "a wide deep blue sea with waves up to a low horizon, an orange evening sky, warm light in the spray", {"photos": ["manta/top_1"]})
ALT_FX["t_ray"] = "a great sheet of spray thrown up off its wing tips"
ALTS["g_ent"] = ("a close view of a bull moose's head, antlers and chest as it bursts out of a river toward us, three-quarter view: its long drooping muzzle, the flap of skin under its throat, the hump over its shoulders, two broad flat antlers, one on each side of its head; the picture cuts off at its chest, no legs shown", ALTS["g_ent"][1], dict(ALTS["g_ent"][2], pose="walk", zoom=1.5, el=-4))
_alt_add("ch_ravik", "both fists are seen from the back of the hand, knuckles facing us, so the thumbs are hidden behind the fists")
_alt_add("c_bellows", "its body is exactly the squat tailless shape of the toad in the photos, round rump with nothing growing from it", photos=["frog/side_1", "frog/side_2"])
_alt_add("g_shepherd", "the herd runs on the hillside further behind him, no animal touches or overlaps him, every animal stands clear on its own four legs")
_alt_add("c_drake", "seen more from the side so both front legs line up one behind the other", az=60)
_alt_add("t_ray", "its back is matte dark grey with one soft pale grey V-shaped band across the shoulders, no white blotches; each wing is one single smooth flat fin; the two head fins point straight forward from the front corners of the head, level with the body; the tail starts from the middle of the rear edge")
_alt_add("g_ent", "the moose's long heavy nose hangs over its lower lip like a real moose, its mouth closed; its antlers are clean bone, nothing caught in them, no twigs or leaves on them", zoom=1.0, el=4)
_alt_add("c_bellows", "both front hands are pressed flat on the stone floor under its chest, the fingers tucked under, so only the backs of the hands show")
_alt_add("g_shepherd", "only three antelope walk behind him, each one whole and clearly separate, open grass between them")
_alt_add("t_ray", "seen from directly above, the whole ray inside the picture with sea around it on every side, its back plain dark grey all over with no bands or patches, its two head fins rolled into short tubes pointing straight forward")
ALT_LOOK["g_ent"] = "A real moose like the photos: a long drooping muzzle with a heavy overhanging upper lip, a short tuft of dark hair hanging under the throat, a high hump over the shoulders, long thin legs, a short stub tail; two broad flat antlers of clean pale bone, nothing growing on them"
ALT_LOOK["ch_ravik"] = "A long dark buttoned coat with full sleeves down to the wrists, plain black leather gloves on both hands, dark trousers and boots; no skin shows on his arms, no tattoos"
_alt_add("g_ent", "seen from the side three-quarter like the photos", photos=["moose/side_1", "moose/head_1"], zoom=1.0)
_alt_add("c_bellows", "its hind feet are long webbed toad feet with five round-tipped toes all pointing forward, smooth skin, no claws, no talons, no toe pointing backward; each front hand has four round-tipped fingers")
_alt_add("g_shepherd", "the antelope walk only on the left side of the picture, one behind the other in a single file, nothing on the right of him but grass and flowers")
_alt_add("t_ray", "the two head fins are short flat flaps at the very front corners of the wide mouth, lying level and pointing forward like the photo, never rising from the top of the head; the tail is thin as a whip from base to tip")
_alt_add("g_ent", "its nose is long, bulbous and droops far over its mouth like a real moose's, its tail hidden; seen from the front so its rump is out of sight")
_alt_add("c_bellows", "it sits squat and low on its haunches like a real toad, its hind legs folded under its body so the hind feet are hidden; its front hands rest flat on the stone, fingers tucked under")
_alt_add("g_shepherd", "each of his two hands holds the staff once, nothing else in the sky but small birds")
_alt_add("t_ray", "the head fins are curled into two short blunt scrolls lying flat in front of the mouth")
_alt_add("c_bellows", "a close view of the toad's head, throat and upper chest only, filling the picture, the frame cuts off above its arms, no hands or feet in the picture", zoom=1.8, shift=[0, -0.25])
_alt_add("g_ent", "a close view: only the moose's head, neck and antlers fill the picture, the frame cuts off at the base of its neck, no legs, no body", zoom=1.9, shift=[0, -0.3])
ALTS["g_shepherd"] = ("walking towards us down a hillside in three-quarter view, smiling with the mouth closed, fully dressed in a shirt, trousers and boots under his cloak; his right hand holds ONE plain straight wooden walking staff upright, its foot planted in the grass beside his stride; his left hand is open and empty at his side; three white goats with short curved horns walk in single file behind him on the left, each goat whole and clear of the others, small birds rising into the sky", ALTS["g_shepherd"][1], ALTS["g_shepherd"][2])
_alt_add("g_shepherd", "", pose="walk", az=30)
_alt_add("g_shepherd", "only ONE white goat walks behind him on the left, its two short horns curving back, far from his cloak")
_alt_add("c_bellows", "it sits chest-deep in a stone water trough of the forge, steam rising around it, only its head, throat and shoulders above the water, its hands and feet under the water out of sight")
_alt_add("g_ent", "its head is seen in pure side profile facing right, so its long drooping muzzle shows its full length, longer than a horse's, the upper lip hanging over the lower one", az=90)
_alt_add("g_ent", "", photos=["moose/head_1", "moose/head_2"])

MEDIEVAL = "Everything is medieval, like the year 1350: hand-sewn wool and linen, leather, iron and wood; no goggles, no zips, no modern buttons or collars, no knitwear, no modern haircut"
NEW_HEADS = {
    "ch_kestra": ("a lean woman of about thirty with sun-browned freckled skin and a short braid of copper-red hair, crouched on a roof ridge in strong wind, both hands gripping the cord of a big red kite of cloth stretched on wooden rods flying above her", "A short brown leather jerkin laced over a linen shirt, a red wool hood with a long tail whipping in the wind, leather gloves, a calm focused face. " + MEDIEVAL, "above a medieval town of crooked towers at dusk, sparks rising on the wind, storm clouds behind", {}),
    "ch_oren": ("a tall broad man of about fifty with dark brown skin, a short grey beard and a calm lined face, standing on a harbour wall in the rain, one hand shading his eyes as he looks out to sea, the other hand gripping a tall plain wooden staff planted beside him", "A long hooded wool cloak of dark blue cloth over a belted wool tunic, the hood pushed back, rain running off his shoulders, leather boots. " + MEDIEVAL, "a medieval stone harbour wall in heavy rain, lightning far out over a rough grey sea, a small stone watchtower with a fire on top", {}),
    "ch_liora": ("a sturdy woman of about forty-five with olive skin, black curly hair tied back and laugh lines, kneeling at the edge of a rock pool with both knees on the rock, holding a small shore crab in her open palm; the crab has a flat shell, two claws and eight walking legs", "Rolled-up linen sleeves, a green wool shawl over her shoulders, bare feet, a woven basket of seaweed beside her", "tide pools among mossy rocks and ferns where a forest meets the sea, morning mist", {}),
    "ch_hollin": ("a broad young man of about thirty with pale skin, short sandy hair and a broken nose, carrying a big flat stone in both arms against his chest towards a dry stone wall, his fingers curled under the stone", "A rough wool tunic with rolled sleeves, a leather apron, thick boots, a sprig of rowan berries tucked in his belt, moss on the old stones", "green hills with old burial mounds and standing stones, sheep far off, soft overcast light", {}),
    "ch_dagna": ("a tall strong woman of about sixty with weathered pale skin, an iron-grey braid and a stern calm face, leaning on a long-handled wooden spade with an iron edge driven into the earth, both hands resting on top of its handle", "A long black wool mantle fastened at the shoulder with a bronze brooch over a grey wool gown, a leather belt with a ring of old iron keys, worn leather boots. " + MEDIEVAL, "an old medieval graveyard cut into a mountainside, plain leaning grave stones without writing, crows on a dead tree, low evening fog", {}),
    "ch_teodor": ("a slim man of about twenty-five with light brown skin, long black hair tied back, a short beard and a sly half smile, crouched beside a dying forge and lifting a glowing coal with long iron tongs into a small clay pot", "A patched brown wool tunic, a short hooded cloak, a cloth sack on his back, soft leather shoes. " + MEDIEVAL, "a dark medieval smithy at night, the red glow of the coals lighting his face from below, embers floating in the air", {}),
}
BRIEFS.update(NEW_HEADS)
SHORT.update({k: v[0].split(",")[0] for k, v in NEW_HEADS.items()})

_MED = {
    "ch_ravik": ("A sleeveless quilted linen gambeson laced at the front, wide leather bracers, loose wool breeches and wrapped leather boots. " + MEDIEVAL, "a medieval town of timber houses and stone towers in heavy rain at night, one single {R} behind him"),
    "s_djinn": ("A sleeveless wool tunic with a wide cloth sash, leather bracers, a long braided black beard, a calm face, two arms only, folded, no legs. " + MEDIEVAL, None),
    "t_minnow": ("Bare chest, a short wrapped linen loincloth held by a rope belt with a small clay flask, bare feet, long wet hair tied back, strong lined realistic face. " + MEDIEVAL, None),
    "s_kite": ("A short belted wool tunic over linen hose, a short hooded cloak, soft leather shoes, a long braid. " + MEDIEVAL, None),
    "t_siren": ("Wet hair over her bare shoulders, small shells in her hair, a thin linen shift, calm closed eyes, her hands under the water and not seen. " + MEDIEVAL, None),
    "ch_ashka": ("A heavy hooded wool cloak lined with fur, its hem burnt, a long wool gown, a leather belt of little clay ink bottles. " + MEDIEVAL, "a medieval night market of wooden stalls and cloth awnings, the sparks in the air draw {R} around her hand"),
    "r_miner": ("A leather hood over his head, a short wool tunic, a leather apron, thick gloves, a coil of rope on his belt. " + MEDIEVAL, "a dark narrow medieval mine with rough wooden props, no rails"),
    "c_rat": ("A patched leather apron over a wool tunic, leather gloves, round brass goggles, a grin; only one bomb in the picture. " + MEDIEVAL, None),
    "c_sprite": ("A short red wool tunic belted over long linen hose, soft leather shoes, a small embroidered hem. " + MEDIEVAL, None),
    "c_dancer": ("A long red wrap skirt and a loose linen blouse with long sleeves, a wide sash, bare feet, calm closed eyes, nothing in her hands. " + MEDIEVAL, None),
    "d_digger": ("A hooded wool cowl, a patched long tunic, muddy wrapped boots, a tired wry smile. " + MEDIEVAL, None),
    "ch_vael": ("He wears a long heavy wool mantle with a hood and a worn embroidered hem over a leather smith's apron and a wool tunic, nothing in his hands. " + MEDIEVAL, None),
}
for _k, (_look, _there) in _MED.items():
    _v = list(BRIEFS[_k])
    _v[0] = _v[0].replace(" and a wide-brimmed hat", " and a hooded cowl").replace("a leather cap pushing a low wooden mine cart", "a leather hood pushing a low wooden barrow").replace(", wearing a dark sleeveless", ", wearing a sleeveless")
    _v[1] = _look
    if _there:
        _v[2] = _there
    BRIEFS[_k] = tuple(_v)
    if _k in ALT_LOOK:
        ALT_LOOK[_k] = _look

_FIX2 = {
    "ch_kestra": ("a lean woman of about thirty with sun-browned freckled skin and one short braid of copper-red hair, crouched on a roof ridge in strong wind, both gloved hands holding a long thin cord that runs far up into the sky to a small red diamond-shaped cloth kite", "A short brown leather jerkin laced over a linen shirt, a short red wool hood with no tail, leather gloves, wool hose and two boots, a calm focused face; nothing hangs from her belt. " + MEDIEVAL),
    "ch_dagna": ("a tall strong woman of about sixty with weathered pale skin, an iron-grey braid and a stern calm face, leaning her weight forward on a long wooden spade whose blade is wood with a thin iron edge, both hands stacked on top of its long handle", "A long black wool mantle fastened at the shoulder with a bronze brooch over a grey wool gown, a plain leather belt tied in a knot with a ring of old iron keys, worn leather boots. " + MEDIEVAL),
    "ch_teodor": ("a slim man of about twenty-five with light brown skin, long black hair tied back, a short beard and a sly half smile, crouched beside a stone forge hearth with a leather bellows, holding long two-armed iron smith's tongs that grip one glowing orange coal over a small clay pot in his other hand", "A plain patched brown wool tunic to the knee with no hood and no strings, wool hose, wrapped leather shoes, a cloth sack on his back with no marks. " + MEDIEVAL),
}
for _k, (_w, _d) in _FIX2.items():
    _v = list(BRIEFS[_k]); _v[0] = _w; _v[1] = _d; BRIEFS[_k] = tuple(_v); SHORT[_k] = _w.split(",")[0]

_v = list(BRIEFS["ch_teodor"])
_v[0] = "a slim man of about twenty-five with light brown skin, long black hair tied back, a short beard and a sly half smile, crouched beside a glowing stone forge hearth, holding one small glowing orange ember in his two cupped bare hands close to his face and blowing on it softly"
BRIEFS["ch_teodor"] = tuple(_v)
SHORT["ch_teodor"] = _v[0].split(",")[0]

for _k, _add in {"ch_ravik": "No tattoos, plain skin.", "ch_ashka": "Lit only by oil lamps, candles and torches; plain clay pots and baskets on the stalls.", "s_kite": "Plain medieval roofs and chimneys with nothing on them; the kite string runs from the kite down into her hand and stops there.", "ch_vael": "Plain glass bottles without labels.", "c_rat": "Two booted feet, no tail.", "r_miner": "Two boots, plain leather gloves.", "c_sprite": "Each hand open with four fingers and a thumb spread."}.items():
    _v = list(BRIEFS[_k]); _v[1] = _v[1] + " " + _add; BRIEFS[_k] = tuple(_v)
    if _k in ALT_LOOK:
        ALT_LOOK[_k] = ALT_LOOK[_k] + " " + _add

_STROKE = "everything else is pure white paper. " + _INK + "."
UI.update({
    "stroke_a": ((1344, 384), "One single short fat horizontal stroke of thick black ink made with a big round brush across the middle of the picture, heavy and round where the brush pressed down on the left, tapering to a sharp point with a small upward flick on the right, dry bristle streaks inside it; " + _STROKE),
    "stroke_b": ((1344, 384), "One single long thin horizontal stroke of black ink across the middle of the picture, rising very slightly from left to right like a gentle arc, even width, its right end breaking into dry ragged bristle lines; " + _STROKE),
    "stroke_c": ((1344, 384), "One single horizontal stroke of black ink across the middle of the picture that starts with a big wet blob of ink on the left and drags to the right getting thinner and drier, the last third only scratchy dry-brush streaks; " + _STROKE),
    "stroke_d": ((1344, 384), "Two quick overlapping horizontal strokes of black ink across the middle of the picture, the second laid a little lower and shorter over the first at a small angle, ragged dry edges; " + _STROKE),
    "stroke_e": ((1344, 384), "One single wide horizontal stroke of black ink across the middle of the picture with a soft wave in it, thick in the middle and thin at both ends, a spray of small ink spatters flying off the right end; " + _STROKE),
})

_v = list(BRIEFS["ch_hollin"])
_v[0] = "a broad young man of about thirty with pale skin, short sandy hair and a broken nose, carrying a big flat grey stone hugged against his chest, both forearms under the stone taking its weight, next to a half-built dry stone wall"
_v[2] = _v[2] + ", plain grass without any marks"
BRIEFS["ch_hollin"] = tuple(_v)

UI["stroke_b"] = ((1344, 384), "One single thick fat horizontal stroke of black ink made with a wide flat brush, filling the middle third of the picture from top to bottom, leaning very slightly upward to the right, square start on the left, the right end breaking into ragged dry bristle streaks; " + _STROKE)
UI["stroke_c"] = ((1344, 384), "One single thick fat horizontal stroke of black ink made with a wide brush, filling the middle third of the picture from top to bottom, even width all along, a rounded soft start on the left, the right end splitting into three dry ragged fingers; " + _STROKE)

_v = list(BRIEFS["ch_ravik"]); _v[1] = _v[1] + " A plain long-sleeved linen shirt under the quilted vest, sleeves down to the wrists, leather bracers over the sleeves."; BRIEFS["ch_ravik"] = tuple(_v)

for _k, _add in {"ch_ashka": "Her light is a small open clay oil lamp with one flame, no glass lantern; no sparks or stars anywhere.", "ch_vael": "Bottles of plain green and brown glass with cork stoppers and nothing stuck on them; his face clean, no cuts or wounds.", "s_kite": "Seen from the side; the kite string is one single thin line from the kite to her raised fist and ends there; no loose ribbons in the sky.", "c_sprite": "Both hands fully seen, open, each with four fingers and a thumb."}.items():
    _v = list(BRIEFS[_k]); _v[1] = _v[1] + " " + _add; BRIEFS[_k] = tuple(_v)
    if _k in ALT_LOOK:
        ALT_LOOK[_k] = ALT_LOOK[_k] + " " + _add

for _k, _add in {"ch_lazar": "He raises a heavy pewter goblet, not a glass; under the cloak a black wool tunic with no collar and no buttons; soft leather boots; he stands at the head of one single long table.", "ch_rowan": "Barefoot, both feet bare; plain leather pouches on his belt, no bottles.", "ch_zeph": "The brush has a plain wooden handle with one black tuft of bristles only at its top end; both feet in the same soft leather boots.", "ch_marga": "A plain cloak hem with no patterns; arrows on the ground snapped in half; heavy iron keys hang from the ring; worn flat leather boots; a huge double gate of oak beams."}.items():
    _v = list(BRIEFS[_k]); _v[1] = _v[1] + " " + _add; BRIEFS[_k] = tuple(_v)
    if _k in ALT_LOOK:
        ALT_LOOK[_k] = ALT_LOOK[_k] + " " + _add

_v = list(BRIEFS["ch_marga"])
_v[0] = "a big heavy woman of about sixty with short grey hair and a square calm face, leaning her back and both flat palms against a huge closed double gate of oak beams to hold it shut, the two gate leaves shut tight with no gap, her feet braced on the flagstones"
_v[1] = "A thick grey wool cloak with a stone clasp and a plain hem, a medieval wool gown under it, a ring of three big black iron keys with round bows at her belt, worn flat leather boots"
_v[2] = "inside a mountain gatehouse of huge stones, splintered arrow shafts and broken arrowheads on the flagstones"
BRIEFS["ch_marga"] = tuple(_v)
for _k, _add in {"ch_lazar": "The guests are pale translucent ghosts in medieval hooded robes seated on wooden benches; on the table only pewter goblets, bread and candles; he wears tall soft leather boots on both feet and a black wool tunic with a high round neck.", "ch_rowan": "His belt carries only two closed leather pouches and a small iron sickle; no bottles, tubes or tools."}.items():
    _v = list(BRIEFS[_k]); _v[1] = _v[1] + " " + _add; BRIEFS[_k] = tuple(_v)
    if _k in ALT_LOOK:
        ALT_LOOK[_k] = ALT_LOOK[_k] + " " + _add

_v = list(BRIEFS["ch_ashka"]); _v[2] = _v[2] + "; the stalls are lit only by candles in clay dishes, bundles of dried herbs hang from the awnings"; BRIEFS["ch_ashka"] = tuple(_v)

_v = list(BRIEFS["ch_ravik"]); _v[1] = _v[1] + " The shirt sleeves are plain undyed linen with no marks, stitching patterns or symbols."; BRIEFS["ch_ravik"] = tuple(_v)

_v = list(BRIEFS["ch_ashka"])
_v[0] = _v[0].replace("lighting a hanging lantern with one small spark that sits on the tip of her raised forefinger while the other fingers stay curled", "lighting a hanging pierced-tin candle lantern: her raised hand is open with the palm up just under the lantern, four fingers together and the thumb apart, and one small spark rises from her palm into it")
BRIEFS["ch_ashka"] = tuple(_v)

_v = list(BRIEFS["ch_ashka"]); _v[2] = _v[2] + "; no glass lamps, no bulbs, no hanging lights except the one pierced-tin lantern hooked on a stall beam"; BRIEFS["ch_ashka"] = tuple(_v)
_v = list(BRIEFS["ch_marga"]); _v[0] = _v[0] + "; both palms flat on the oak boards with four fingers and the thumb spread wide; the gate is plain vertical planks with flat cross boards fixed to it"; _v[2] = _v[2] + "; on the flagstones lie snapped wooden arrow shafts with splintered ends, grey goose fletching and dull dark iron heads, no metal rods"; BRIEFS["ch_marga"] = tuple(_v)

for _k in ("ch_ashka", "ch_marga"):
    _v = list(BRIEFS[_k]); _v[1] = _v[1] + " Clothes close only with laces, toggles or a plain brooch: no zips, no zip pulls, no front seams with tabs. Anything on the belt is a plain leather purse or an unlabelled clay flask with a wooden stopper."; BRIEFS[_k] = tuple(_v)
_v = list(BRIEFS["ch_ashka"]); _v[2] = _v[2] + "; the lantern hangs from an iron hook on a stall beam, never from her hand"; BRIEFS["ch_ashka"] = tuple(_v)

_v = list(BRIEFS["ch_marga"])
_v[0] = _v[0] + "; she is broad and heavy-set; her arms hang down at her sides and both hands are closed in tight fists around the two big iron ring handles of the gate leaves at hip height, so no open fingers show"
_v[1] = _v[1] + " Plain turned-leather ankle shoes with no laces and no heels."
_v[2] = _v[2] + "; the arrows are thin, no thicker than a finger, each snapped in two"
BRIEFS["ch_marga"] = tuple(_v)
_v = list(BRIEFS["ch_marga"])
_v[0] = _v[0].replace("leaning her back and both flat palms against", "leaning her back against").replace("; both palms flat on the oak boards with four fingers and the thumb spread wide", "")
BRIEFS["ch_marga"] = tuple(_v)

_v = list(BRIEFS["ch_marga"])
_v[0] = _v[0] + "; her long wool skirt and cloak reach the flagstones and hide her feet completely"
_v[1] = _v[1].replace(" Plain turned-leather ankle shoes with no laces and no heels.", " No shoes or boots show: the skirt hem rests on the floor.")
BRIEFS["ch_marga"] = tuple(_v)

_v = list(BRIEFS["c_bellows"])
_v[2] = 'the stone floor of a forge with an anvil and glowing coals behind it, soot on the flagstones'
BRIEFS["c_bellows"] = tuple(_v)
_v = list(BRIEFS["c_colossus"])
_v[2] = 'a plain of black volcanic ground, dust behind it, a smoking mountain and a low red sun in the haze'
BRIEFS["c_colossus"] = tuple(_v)
_v = list(BRIEFS["c_imp"])
_v[2] = 'a scatter of glowing embers on the hot stone, one of them catching fire, sparks rising'
BRIEFS["c_imp"] = tuple(_v)
_v = list(BRIEFS["c_phoenix"])
_v[2] = 'a nest of charred branches on a kiln chimney, smoke and flying sparks behind the bird'
BRIEFS["c_phoenix"] = tuple(_v)
_v = list(BRIEFS["c_pup"])
_v[2] = 'a burnt hillside with low smoke and drifting ash; its paws kick up sparks and ash from the scorched ground'
BRIEFS["c_pup"] = tuple(_v)
_v = list(BRIEFS["c_ram"])
_v[2] = 'a quarry road, sparks where its hooves strike the stone, broken rock chips flying in front of its horns'
BRIEFS["c_ram"] = tuple(_v)
_v = list(BRIEFS["c_tort"])
_v[2] = 'steam and cooling slag on the floor of a forge yard, the slag cracking under its feet'
BRIEFS["c_tort"] = tuple(_v)
_v = list(BRIEFS["c_wildfire"])
_v[2] = 'seen from above at a slant, a burnt black strip behind the flames, plain open grassland ahead'
BRIEFS["c_wildfire"] = tuple(_v)
_v = list(BRIEFS["g_guard"])
_v[2] = 'a narrow forest path, a plain wooden shield with thorns growing out of its rim'
BRIEFS["g_guard"] = tuple(_v)
_v = list(BRIEFS["g_hedge"])
_v[2] = 'fallen oak leaves and acorns on the forest floor, ferns behind it'
BRIEFS["g_hedge"] = tuple(_v)
_v = list(BRIEFS["g_sprout"])
_v[2] = 'bramble leaves with long thorns, soft green forest light behind it'
BRIEFS["g_sprout"] = tuple(_v)
_v = list(BRIEFS["g_stag"])
_v[2] = 'misty forest at blue hour, fireflies drifting between its antlers'
BRIEFS["g_stag"] = tuple(_v)
_v = list(BRIEFS["g_titan"])
_v[2] = 'falling trunks and flying leaves, small birds fleeing, dark deep forest behind it'
BRIEFS["g_titan"] = tuple(_v)
_v = list(BRIEFS["g_warden"])
_v[2] = 'standing stones and old trees in green mist behind it'
BRIEFS["g_warden"] = tuple(_v)
_v = list(BRIEFS["r_beetle"])
_v[2] = 'dry grass and pebbles, plain pale sky behind it'
_v[0] = "a big black European stag beetle seen from the side on a flat stone: two huge forked antler-like jaws stick straight forward from the front of its head like a stag's antlers, no horn on its head or back, exactly six jointed legs, three on this side and three partly hidden behind"
BRIEFS["r_beetle"] = tuple(_v)
_v = list(BRIEFS["r_crush"])
_v[2] = 'a high mountain slope with a jagged broken edge where the rock tore away'
BRIEFS["r_crush"] = tuple(_v)
_v = list(BRIEFS["r_pebble"])
_v[2] = 'high mountain stones with lichen, the pebble plain and smooth with a soft shine'
BRIEFS["r_pebble"] = tuple(_v)
_v = list(BRIEFS["r_wall"])
_v[2] = 'a storm of arrows breaks on the far side, arrows stuck in the blocks'
BRIEFS["r_wall"] = tuple(_v)
_v = list(BRIEFS["t_fry"])
_v[2] = 'blue waves with spray under it, open bright sky behind it'
BRIEFS["t_fry"] = tuple(_v)
_v = list(BRIEFS["t_seer"])
_v[2] = 'a sea cave with a round opening to the sky, small ripples spreading from her fingertip across the pool'
_v[0] = 'a very old woman with a soft lined face, a bald head and fine wave tattoos, eyes closed, kneeling beside a still pool and touching the water with one fingertip'
BRIEFS["t_seer"] = tuple(_v)
_v = list(BRIEFS["g_bark"])
_v[0] = 'the trunk of one giant old oak with a thick round shield of living bark growing out of it, the shield ridged, knotted and mossy like the rest of the trunk, no marks drawn on it'
BRIEFS["g_bark"] = tuple(_v)
_v = list(BRIEFS["t_turtle"])
_v[0] = _v[0] + "; the castle walls stand directly on the shell plates and rise from the turtle's back, the turtle's head and front flippers in front of and below the castle"
BRIEFS["t_turtle"] = tuple(_v)
_v = list(BRIEFS["c_volley"])
_v[0] = _v[0] + "; every arrow trails its own small flame"
BRIEFS["c_volley"] = tuple(_v)
_v = list(BRIEFS["c_volley"])
_v[0] = "five burning arrows flying side by side in a neat diagonal row across the sky, all parallel and all pointing the same way, none crossing another, each one a single straight thin wooden shaft with a small iron point in front, two short feathers at the back and a little flame and a line of smoke behind it"
BRIEFS["c_volley"] = tuple(_v)
_v = list(BRIEFS["r_beetle"])
_v[0] = "a big black European stag beetle seen from the side on a flat stone, exactly six jointed legs, three on this side and three partly hidden behind; at the front of its head two long curved reddish-brown pincer jaws like a pair of tongs, smooth and hard with a few short teeth on the inside, never deer antlers, no horn on its head or back"
BRIEFS["r_beetle"] = tuple(_v)
_v = list(BRIEFS["t_fry"])
_v[0] = "a single flying fish gliding low over a wave, seen exactly from the side, two very large clear wing fins spread wide out from its sides just behind the head like the wings of a dragonfly, each fin longer than half its body, a deeply forked tail with a longer lower lobe"
BRIEFS["t_fry"] = tuple(_v)
_v = list(BRIEFS["c_pup"])
_v[0] = "a young lean black wolf galloping straight at us, head-on, at full stretch, front paws reaching towards us"
_o = dict(_v[3]); _o["az"] = 18; _v[3] = _o
BRIEFS["c_pup"] = tuple(_v)
_v = list(BRIEFS["c_ram"])
_v[0] = "an enormous old ram charging head down straight past us, dust flying; a long narrow sheep's face, exactly two horns, each one thick ridged horn curling once round beside its ear"
BRIEFS["c_ram"] = tuple(_v)
_v = list(BRIEFS["c_tort"])
_v[2] = "a forge yard with an anvil and heaps of coal behind it, steam rising from the hot black ground"
BRIEFS["c_tort"] = tuple(_v)
_v = list(BRIEFS["g_bark"])
_v[0] = "the trunk of one giant old oak with a thick bulging round shield of living bark growing out of it like a great burl, ridged, knotted and mossy like the rest of the trunk"
_v[1] = "Real ridged oak bark with lichen, moss and lobed oak leaves, exactly three arrows stuck in the bark shield without getting through"
BRIEFS["g_bark"] = tuple(_v)
_v = list(BRIEFS["g_guard"])
_v[0] = "a tall broad man of about forty with a brown beard and a quiet face, crouched low behind one round wooden shield that he holds in front of his chest with both arms, braced for a blow"
_v[1] = _v[1] + ", leather boots"
BRIEFS["g_guard"] = tuple(_v)
_v = list(BRIEFS["g_hedge"])
_v[0] = "a European hedgehog with short dense spines curled half into a ball, its small face peeking out low at the front, spines pointing at us"
BRIEFS["g_hedge"] = tuple(_v)
_v = list(BRIEFS["r_pebble"])
_v[0] = "a pika, a small round mountain rodent like a tiny rabbit with very short round ears and no tail, never a squirrel, sitting upright on a rock and holding a shining pebble in its front paws"
BRIEFS["r_pebble"] = tuple(_v)
_v = list(BRIEFS["t_seer"])
_v[2] = "a sea cave with a round opening to the sky, the pool perfectly still and clear like a mirror"
BRIEFS["t_seer"] = tuple(_v)
_v = list(BRIEFS["t_turtle"])
_v[0] = _v[0].replace("a small ruined stone castle", "a small ruined stone castle with broken towers and crumbled walls") + "; both long front flippers grow from the front of the shell beside the head, both small rear flippers at the back by the tail"
BRIEFS["t_turtle"] = tuple(_v)
_v = list(BRIEFS["c_imp"])
_v[0] = _v[0] + ", exactly one tail"
BRIEFS["c_imp"] = tuple(_v)
_v = list(BRIEFS["c_volley"])
_v[0] = _v[0].replace("five burning arrows", "four burning arrows")
_v[1] = "Plain straight arrows, all four the same size and shape"
BRIEFS["c_volley"] = tuple(_v)
_v = list(BRIEFS["c_bellows"])
_v[0] = "a huge warty toad squatting low, seen from the front at an angle, its throat blown up into a great smooth round sac and its wide mouth closed; its feet sunk out of sight in a drift of soft grey soot, only the soft round tips of its front toes showing"
BRIEFS["c_bellows"] = tuple(_v)
_v = list(BRIEFS["g_sprout"])
_v[0] = "a green tree frog sitting on a broad bramble leaf with its legs folded tight under its body and its feet tucked away out of sight, about to jump"
BRIEFS["g_sprout"] = tuple(_v)
_v = list(BRIEFS["r_pebble"])
_v[0] = "a fat alpine marmot sitting upright on a rock seen from the front, small round ears close to its head, holding a shining pebble against its chest in both front paws"
_v[1] = "Thick grey-brown fur, pale belly, whiskers"
BRIEFS["r_pebble"] = tuple(_v)
_v = list(BRIEFS["r_beetle"])
_v[0] = "a big black European stag beetle seen straight from above on a flat stone, perfectly symmetrical, its two long curved reddish-brown pincer jaws spread forward in front of its head like open tongs, six jointed legs spread out, three on each side"
BRIEFS["r_beetle"] = tuple(_v)
_v = list(BRIEFS["g_bark"])
_v[0] = "the trunk of one giant old oak with a huge round burl, a dome of thick ridged bark bulging out of the trunk like a shield boss, its edge melting smoothly into the trunk with no rim and no frame"
_v[1] = "Real ridged oak bark with lichen, moss and lobed oak leaves, two arrows stuck in the burl without getting through"
BRIEFS["g_bark"] = tuple(_v)
_v = list(BRIEFS["g_guard"])
_v[0] = "a tall broad man of about forty with a brown beard and a quiet face, crouched low behind one round wooden shield, his left forearm hidden behind it in its leather strap and his right hand gripping the shield's top edge, his head, shoulders and legs showing around it"
_v[1] = "Armour made of woven brambles and bark laced with leather thongs over a rough hooded wool cloak, leather boots"
BRIEFS["g_guard"] = tuple(_v)
_v = list(BRIEFS["t_seer"])
_v[0] = "an old woman with white hair under a dark hood and fine wave tattoos on the backs of her hands, eyes closed, kneeling beside a still pool and holding one open hand flat just above the water without touching it"
_v[2] = "a sea cave with a round opening to the sky, the pool perfectly still and clear like a mirror, no ripples"
BRIEFS["t_seer"] = tuple(_v)
_v = list(BRIEFS["c_bellows"])
_v[0] = "a close portrait of a huge warty toad from the chest up, seen from the front at an angle, its throat blown up into a great smooth round sac and its wide mouth closed; the bottom edge of the picture cuts across its body just below the throat sac, so no legs or feet are in the picture"
BRIEFS["c_bellows"] = tuple(_v)
_v = list(BRIEFS["g_sprout"])
_v[0] = "a close view of a green tree frog peeking over the edge of a broad bramble leaf, only its head, big eyes and one small front foot with four round toe pads resting on the leaf edge, the rest of its body hidden behind the leaf"
BRIEFS["g_sprout"] = tuple(_v)
_v = list(BRIEFS["g_bark"])
_v[0] = "an old oak trunk with a great swollen lump of gnarled bark like a knotted fist bulging out of its side, rough, lumpy and uneven, the same bark as the trunk"
_v[1] = "Real ridged oak bark with lichen, moss and lobed oak leaves, two arrows stuck in the lump without getting through"
BRIEFS["g_bark"] = tuple(_v)
_v = list(BRIEFS["r_beetle"])
_v[0] = "a close low portrait of a big black European stag beetle's head seen from the front, filling the picture, its two long curved reddish-brown pincer jaws spread wide towards us like open tongs, two short elbowed antennae with small combs beside them; its body goes back out of sight behind the head, only its two front legs gripping the edge of a flat stone"
_o = dict(_v[3]); _o.pop("az", None); _v[3] = _o
BRIEFS["r_beetle"] = tuple(_v)
_v = list(BRIEFS["g_bark"])
_v[0] = "an old oak trunk with a great swollen lump of gnarled bark like a knotted fist bulging out of its side, rough, lumpy and uneven, the same bark as the trunk, seen at an angle with soft side light"
_v[1] = "Real ridged oak bark with lichen, moss and lobed oak leaves; no arrows, no weapons, no knot holes"
BRIEFS["g_bark"] = tuple(_v)
_v = list(BRIEFS["r_beetle"])
_v[0] = "a big glossy black dor beetle seen from the side at a low angle, walking over a flat stone, its broad rounded domed back shining like a polished shield, small head with short clubbed antennae, no horns, no jaws showing; three jointed legs on the near side, the far legs mostly hidden behind its body"
_v[1] = "Hard glossy wing cases with fine lengthwise grooves and a faint blue-violet sheen"
_o = dict(_v[3]); _o.pop("az", None); _v[3] = _o
BRIEFS["r_beetle"] = tuple(_v)
UI["title"] = (UI["title"][0], "The tall page of an old storybook. Two crooked stone towers with bridges, ladders and lit windows rise along the far left and the far right edge over the whole height of the page, tiny hooded mages with lanterns on the balconies looking up, a few birds; in the lower half the towers stand on tall rough rocky crags with wooden stairs, moss and small pines, the crags growing paler and paler towards the bottom and melting into soft cream mist. Between the towers, from top to bottom, the whole middle of the page is empty pale cream paper with only soft clouds at its edges, nothing drawn in it, no circle, no symbol, no geometry. " + PAPER + ", almost no colour except one muted wash of burnt vermilion in the clouds at the edges. No text, no letters, no frame.")
UI["title"] = (UI["title"][0], "The tall page of an old storybook at dusk. At the far left edge a crooked dark stone tower very close to us, cut by the frame, its balconies, ladders and lit windows sharp, a tiny hooded figure with a lantern on a balcony looking towards the middle; at the far right edge a second tower further away and smaller; far behind, small and pale in the haze, a third thin tower for depth. The towers stand on tall rough rocky crags with wooden stairs and dark pines that melt into cool blue-grey mist in the lower half. One warm light: low in the middle of the page the evening sky glows soft amber behind the towers, catching a thin warm rim on their inner edges, while their outer sides fall into cool grey shade; warm orange window light is the only other colour. The whole middle of the page, from top to bottom, stays open soft glowing sky and mist, nothing drawn in it, no sun disk, no circle, no symbol, no geometry. Loose painterly edges, sharp detail only on the near tower. " + PAPER + ", limited palette: earth browns, cool greys and one muted burnt vermilion and amber accent. No text, no letters, no frame.")
_HT = " The whole middle of the page from top to bottom stays open soft glowing sky and mist, nothing drawn in it, no sun disk, no moon disk, no circle, no symbol, no geometry. The lower half melts into pale cream mist. Loose painterly edges, sharp detail only on the nearest things. " + PAPER + ", limited palette: earth browns, cool greys and one muted {A} accent. No text, no letters, no frame."
_HOME = {
    "home_1": ("The tall page of an old storybook at night. At the far left edge, very close to us and cut by the frame, the timber and stone wall of a smithy on a dark volcanic crag, its wide open door glowing orange; in the doorway a broad bearded smith in a leather apron holds a glowing iron bar on the anvil with long tongs. At the far right edge, further away, black basalt cliffs with a narrow stone stair and a small forge chimney breathing sparks. Far behind, pale in the smoke, a distant mountain. One warm light: a soft ember-orange glow low in the middle of the sky with a few sparks drifting up; the outer sides fall into cool blue-black shade.", "burnt vermilion and ember orange"),
    "home_2": ("The tall page of an old storybook in the early morning. At the far left edge, very close to us and cut by the frame, the huge trunk of an ancient oak with a rope bridge and a wooden tree house; a ranger woman in a green hood sits on a thick branch with a longbow resting across her knees, one hand on the bark, looking towards the light. At the far right edge, further away, a second giant oak with hanging lanterns and a rope ladder. Far behind, pale trees in fog. One warm light: soft golden morning light low in the middle, falling through the leaves; the outer sides fall into cool green-grey shade.", "moss green and amber"),
    "home_3": ("The tall page of an old storybook at dawn in high mountains. At the far left edge, very close to us and cut by the frame, a heavy stone gate of a monastery carved into the cliff, a big bronze bell hanging in its arch; an old monk in a brown robe pulls the bell rope down with both hands. At the far right edge, further away, a stone stair zigzags up a cliff to a small hall with lit windows. Far behind, pale snowy peaks. One warm light: a soft dawn glow low in the middle; the outer sides fall into cool blue-grey shade with snow.", "ochre and amber"),
    "home_4": ("The tall page of an old storybook at evening by the sea. At the far left edge, very close to us and cut by the frame, the tall wooden stern of a moored sailing ship with ropes, a lantern and a carved railing; a sailor woman on the deck coils a thick rope over her arm. At the far right edge, further away, a stone lighthouse on dark rocks with one small warm window at its top. Far behind, the masts of other ships in mist. One warm light: a soft evening glow low in the middle over a calm sea; the outer sides fall into cool sea-grey shade.", "sea green and amber"),
    "home_5": ("The tall page of an old storybook in a storm on high sea cliffs. At the far left edge, very close to us and cut by the frame, a ruined stone watchtower with a torn banner whipped by the wind; a guard in a heavy cloak stands in its doorway holding a tall spear upright. At the far right edge, further away on a cliff path, a rider on a horse with the cloak blowing, holding the reins. Far behind, grey curtains of rain. One warm light: pale gold light breaking through the storm clouds low in the middle; the outer sides fall into cool slate shade.", "slate blue and pale gold"),
    "home_6": ("The tall page of an old storybook at night over an old town. At the far left edge, very close to us and cut by the frame, steep slate roofs and a tall chimney; a hooded figure crouches on the roof ridge with one hand on the chimney, looking towards the middle. At the far right edge, further away, a slender church spire and rooftops with a few warm lit windows. Far behind, pale rooftops in the fog. One light: soft silver night glow low in the middle among thin clouds; small warm window lights; the outer sides fall into cool blue-grey shade.", "warm window amber"),
}
for _k, (_t, _a) in _HOME.items():
    UI[_k] = ((768, 1344), _t + _HT.replace("{A}", _a))

_HT = _HT.replace("No text, no letters, no frame.", "No rays or radiating lines round any light. No text, no letters, no frame, no paper border: the painting runs to every edge.")
_HOME["home_2"] = (_HOME["home_2"][0].replace("a ranger woman in a green hood", "a ranger woman in a long medieval wool cloak with a deep green hood, a laced leather jerkin and soft leather boots").replace("with a rope bridge and a wooden tree house", "with a wooden tree house and a plank rope bridge running from it towards the right").replace(" and a rope ladder", ""), _HOME["home_2"][1])
_HOME["home_5"] = (_HOME["home_5"][0].replace("a torn banner whipped by the wind", "a plain torn grey-blue cloth banner whipped by the wind, no pattern, no letters, no emblem on it"), _HOME["home_5"][1])
for _k, (_t, _a) in _HOME.items():
    UI[_k] = ((768, 1344), _t + _HT.replace("{A}", _a))

ALTS["c_thrower"] = ("seen from a low camera at the peak of a throw, his body twisted like a discus thrower, the throwing arm stretched forward with the hand hidden behind the great fireball as it leaves, the other arm flung back with the hand closed in a fist, jaw set and mouth closed", ALTS["c_thrower"][1], ALTS["c_thrower"][2])
ALTS["ch_zeph"] = (ALTS["ch_zeph"][0] + "; she wears no goggles, no glasses and nothing modern, only a wool tunic, a leather belt and the fur cloak", ALTS["ch_zeph"][1], ALTS["ch_zeph"][2])
ALTS["r_giant"] = ("awake at last, rising out of deep snow towards us, the real face of a giant ground sloth: small dark eyes, a short blunt dark nose with two clear nostrils, the mouth closed, shaggy brown fur; two long shaggy arms with three huge curved claws each reaching forward, pine trees and snow sliding off its back, its fur clearly separate from the trees", ALTS["r_giant"][1], ALTS["r_giant"][2])
ALTS["r_wurm"] = ("shooting up out of a crystal cave in a spiral, its jaws shut and a thin black forked tongue flicking out, heat pits along its lips; a legless snake: no legs, no arms and no claws anywhere on its body, one single continuous body from head to tail", ALTS["r_wurm"][1], ALTS["r_wurm"][2])
ALT_FX["ch_vael"] = "a long ribbon of fire pouring from his palm and curling along the alley in one open S curve, never closing round him"
ALTS["d_bat"] = (ALTS["d_bat"][0] + "; each wing has only one small thumb claw at its top edge, the feet are tiny bat feet with five short hooked toes, no bird legs, no talons, a thin skin membrane between the hind legs and no tail tuft", ALTS["d_bat"][1], ALTS["d_bat"][2])
ALTS["g_titan"] = ("galloping straight at us out of the forest on its four legs, head low, two short curved black horns ending in clean sharp points, its short tail hidden behind its body, earth and torn roots flying", ALTS["g_titan"][1], ALTS["g_titan"][2])
ALTS["t_levi"] = ("rising out of the sea beside a small sailing ship, one single long body arching up out of the water and back down into it, its head high above the masts roaring down at us; the body never forks and has only one head", ALTS["t_levi"][1], ALTS["t_levi"][2])
ALT_FX["t_levi"] = "spray and sea water thrown up where its body breaks the surface"
ALTS["ch_ashka"] = ("spinning hard on one heel in a crowded night market, seen from a low camera, her shawl flaring out, swinging a lantern on its ring so that sparks stream out of it in one trailing arc behind the lantern, her other fist holding the shawl, a fierce focused face with the mouth closed", ALTS["ch_ashka"][1], ALTS["ch_ashka"][2])
ALT_FX["ch_ashka"] = "one trailing arc of sparks behind the swinging lantern, open, never a ring round her"
ALTS["t_siren"] = (ALTS["t_siren"][0], "deep blue sea water lit from the upper left by warm gold light, the moon itself not visible, a dark rocky shore, a few small pale jellyfish far below", ALTS["t_siren"][2])
ALT_FX["t_siren"] = "a trail of bubbles rising from her streaming hair"
ALTS["ch_rowan"] = ("leaping down from a huge root, swinging one long wooden staff across his body with both hands closed round the shaft one above the other, both thumbs wrapped over the fingers, green shoots and leaves bursting out of the far end of the staff, his cloak flying", ALTS["ch_rowan"][1], ALTS["ch_rowan"][2])
ALTS["c_bellows"] = (ALTS["c_bellows"][0].replace("legs stretched behind", "both front feet tucked under its chin and out of sight, legs stretched behind"), ALTS["c_bellows"][1], ALTS["c_bellows"][2])
ALTS["c_ram"] = ("crashing through a burning gate towards us, head down; exactly two horns, both thick spiral ram horns growing from the top of the skull and curling round beside the ears, nothing else on its head; four legs with cloven hooves, splinters everywhere", ALTS["c_ram"][1], ALTS["c_ram"][2])
ALTS["ch_vesper"] = ("rising off a broken throne as her black cloak tears apart into hundreds of violet moths, seen from below, her body arched back, one hand closed on the clasp at her throat, the other arm sweeping outwards with the hand hidden among the moths; she wears long soft black boots on both feet; on her brow only a small plain silver circlet with no spikes and no rays", ALTS["ch_vesper"][1], ALTS["ch_vesper"][2])
ALTS["g_elder"] = ("seen from below as it steps over us, roots and waterfalls falling from its shell forest; a tortoise has exactly four legs, one at each corner of the shell, thick scaly elephant-like legs with the short blunt claws only on the toes at the ground, nothing growing from the wrists", ALTS["g_elder"][1], ALTS["g_elder"][2])
ALTS["r_tor"] = ("leaping over a chasm in an avalanche, coloured prayer flags torn along on its horns; exactly two horns, one on each side of the head, curving out and up from the top of the skull; four separate legs, each ending in its own cloven hoof", ALTS["r_tor"][1], ALTS["r_tor"][2])
ALTS["t_newt"] = ("bursting out of a curling wave with her body twisted, seen from below, hauling one rope of clear water in her fists that whips out behind her in a long open S curve towards the edge of the picture, dressed in a long sleeved dark blue mage tunic closed up to the neck, wide trousers, soft dark boots and a cloak of fishing net", ALTS["t_newt"][1], ALTS["t_newt"][2])
ALT_FX["t_newt"] = "one long rope of water whipping out behind her in an open S curve, never a ring round her"
_HOME["home_1"] = (_HOME["home_1"][0].replace("holds a glowing iron bar on the anvil with long tongs", "raises a heavy hammer over a black iron anvil shaped like a horned block on a thick tree stump, holding a glowing orange bar flat on the anvil with plain iron tongs").replace("a small forge chimney breathing sparks", "a small forge chimney with a thin plume of grey smoke").replace(" with a few sparks drifting up", ""), _HOME["home_1"][1])
_HOME["home_5"] = (_HOME["home_5"][0].replace("a plain torn grey-blue cloth banner whipped by the wind, no pattern, no letters, no emblem on it", "one single plain torn grey-blue cloth flag on one pole, whipped by the wind, an empty cloth with no pattern, no letters, no emblem and no second flag"), _HOME["home_5"][1])
for _k, (_t, _a) in _HOME.items():
    UI[_k] = ((768, 1344), _t + _HT.replace("{A}", _a))
_HOME["home_1"] = ("The tall page of an old storybook at night. At the far left edge, very close to us and cut by the frame, the timber and stone wall of a smithy on a dark volcanic crag, its wide open door glowing orange from the forge fire inside; in the doorway stands a broad bearded smith in a leather apron, resting after work, both hands folded on the top of the long wooden handle of a big hammer whose iron head rests on the ground at his feet, beside a plain black iron anvil on a thick stump. At the far right edge, further away, black basalt cliffs with a narrow stone stair and a small forge chimney with a thin plume of grey smoke. Far behind, pale in the smoke, a distant mountain. One warm light: a soft ember-orange haze low in the middle of the sky; the outer sides fall into cool blue-black shade.", "burnt vermilion and ember orange")
UI["home_1"] = ((768, 1344), _HOME["home_1"][0] + _HT.replace("{A}", _HOME["home_1"][1]))

def _scrub(v):
    if isinstance(v, str):
        return v.replace("flying goggles around her neck, ", "").replace(", round brass goggles", "").replace(", leather goggles", "").replace("no goggles, ", "").replace("round workman's goggles pushed up on his forehead", "a battered leather cap pushed back on his head")
    if isinstance(v, tuple):
        return tuple(_scrub(x) for x in v)
    if isinstance(v, list):
        return [_scrub(x) for x in v]
    return v
for _d in [v for v in list(globals().values()) if isinstance(v, dict)]:
    for _k in list(_d):
        _d[_k] = _scrub(_d[_k])

ALTS["c_bellows"] = ("sitting squat on a heap of glowing coals with its throat blown up and a long jet of fire from its mouth; its front feet are buried in the coals and hidden, only the bent hind legs show; a toad has no tail", ALTS["c_bellows"][1], ALTS["c_bellows"][2])
ALTS["c_ram"] = ("standing in a smithy yard seen from the side, head lowered and ready to charge, exactly two thick spiral horns from the top of the skull, four straight legs each ending in a cloven hoof planted on the ground", "an open smithy yard at dusk, a forge glowing in the background, embers in the air, no arch and no gate", ALTS["c_ram"][2])
ALT_FX["c_ram"] = "embers drifting up past its horns"
ALTS["c_thrower"] = ("standing with both feet planted wide, his right arm raised high with a great fireball floating just above his open palm, his left arm hanging at his side with a relaxed hand; exactly two arms", ALTS["c_thrower"][1], ALTS["c_thrower"][2])
ALT_FX["c_thrower"] = "smoke and sparks rising from the fireball"
ALTS["ch_ashka"] = ("standing in a night market and holding one iron lantern up by its ring in her right hand, her left hand closed on her shawl, looking at the lantern with a fierce focused face, a few sparks drifting up out of the lantern", ALTS["ch_ashka"][1], ALTS["ch_ashka"][2])
ALT_FX["ch_ashka"] = "a few sparks drifting straight up from the lantern"
ALTS["ch_rowan"] = ("standing on a huge root and holding one long wooden staff upright in his right hand, its foot resting on the root, green shoots and leaves sprouting from its top; his left hand resting on his belt; exactly two arms", ALTS["ch_rowan"][1], ALTS["ch_rowan"][2])
ALT_FX["ch_rowan"] = "leaves and petals drifting down from the sprouting staff"
ALTS["ch_vael"] = ("standing in a narrow alley holding his right palm open forward at chest height with one bright flame burning above it, his left hand closed at his side, looking at the flame", ALTS["ch_vael"][1], ALTS["ch_vael"][2])
ALT_FX["ch_vael"] = "sparks drifting straight up from the flame"
ALTS["ch_vesper"] = ("standing in front of a broken throne, both arms down at her sides and both hands hidden in the folds of her long black cloak, violet moths pouring out from the hem of the cloak; exactly two arms", ALTS["ch_vesper"][1], ALTS["ch_vesper"][2])
ALTS["d_bat"] = ("flying towards us at night with both leathery wings spread wide, its small narrow face with the mouth closed, small hooked bat feet tucked under its body and no tail", "ruined towers at night under a starry violet sky, no moon", ALTS["d_bat"][2])
ALTS["g_titan"] = ("standing at the edge of a forest facing us, head low, two short curved black horns, four legs with every hoof split in two and planted on the ground, its tail hidden behind it", ALTS["g_titan"][1], ALTS["g_titan"][2])
ALTS["r_wurm"] = ("rising out of a crystal cave in a coil, its jaws shut and no tongue showing; a legless snake with one single continuous body from head to tail", ALTS["r_wurm"][1], ALTS["r_wurm"][2])
ALTS["t_newt"] = ("standing knee-deep in a river and hauling a heavy wet fishing net up out of the water with both hands, leaning back, dressed in a long sleeved dark blue tunic, wide trousers and a cloak of fishing net; exactly two arms", ALTS["t_newt"][1], ALTS["t_newt"][2])
ALT_FX["t_newt"] = "water spilling and splashing out of the net"

MEDIEVAL = MEDIEVAL.replace("no goggles, ", "")
_HOME["home_1"] = (_HOME["home_1"][0].replace("in the doorway stands a broad bearded smith in a leather apron, resting after work, both hands folded on the top of the long wooden handle of a big hammer whose iron head rests on the ground at his feet, beside a plain black iron anvil on a thick stump", "in front of the doorway a broad bearded smith in a leather apron stands behind a plain black iron anvil on a thick stump, resting after work with both hands flat on the top of the anvil, looking out at the night").replace("The tall page of an old storybook at night.", "The tall page of an old storybook late at night under a deep blue-black starry sky."), _HOME["home_1"][1])
UI["home_1"] = ((768, 1344), _HOME["home_1"][0] + _HT.replace("{A}", _HOME["home_1"][1]))

ALTS["c_bellows"] = ("a huge warty toad sitting squat on a heap of glowing coals with its throat blown up and a long jet of fire from its mouth; its front feet are buried in the coals and hidden, its toes are smooth round pads with no claws at all; a toad has no tail", ALTS["c_bellows"][1], ALTS["c_bellows"][2])
ALTS["c_ram"] = (ALTS["c_ram"][0].replace("each ending in a cloven hoof", "each ending in a clearly split two-toed goat hoof"), ALTS["c_ram"][1], ALTS["c_ram"][2])
ALTS["c_thrower"] = ("standing with both feet planted wide in soft leather boots, his right arm drawn back holding a round clay pot of burning pitch by its short rope handle, ready to throw; his left hand resting on his belt; exactly two arms", ALTS["c_thrower"][1], ALTS["c_thrower"][2])
ALT_FX["c_thrower"] = "flames and smoke rising from the clay pot"
ALTS["ch_ashka"] = ("standing in a night market, her grey hair fully inside her hood, holding up a pierced tin lantern with a candle inside and no glass by its iron ring in her right fist, her left hand closed on her shawl; a plain leather belt with no bottles and no jars", ALTS["ch_ashka"][1], ALTS["ch_ashka"][2])
ALTS["ch_rowan"] = (ALTS["ch_rowan"][0] + "; a plain leather belt with one closed pouch, no bottles and no tools", ALTS["ch_rowan"][1], ALTS["ch_rowan"][2])
ALTS["ch_vael"] = ("standing in a narrow alley holding a burning wooden torch upright in his right fist, his left hand resting on his belt, looking at the flame; soft leather boots, a wool cloak, an unhurt calm face", ALTS["ch_vael"][1], ALTS["ch_vael"][2])
ALT_FX["ch_vael"] = "sparks drifting straight up from the torch"
ALTS["ch_vesper"] = (ALTS["ch_vesper"][0] + "; a plain smooth silver circlet with no marks on it", ALTS["ch_vesper"][1], ALTS["ch_vesper"][2])
ALTS["ch_zeph"] = ("a woman mage standing on a cliff edge and holding a plain wooden staff high in her right fist, a lightning bolt from the clouds striking its tip; her left hand closed on her cloak; a plain cloak and tunic with no straps", ALTS["ch_zeph"][1], ALTS["ch_zeph"][2])
ALTS["d_bat"] = ("flying towards us at night with both leathery wings spread wide, its small fox-like face with the mouth a little open showing two small fangs, its legs hidden behind the skin between them; a bat has no tail", ALTS["d_bat"][1], ALTS["d_bat"][2])
ALTS["g_titan"] = ("seen from the front, head-on, standing at the edge of a forest with its head low, two short curved black horns, its four legs straight with clearly split two-toed hooves planted on the ground", ALTS["g_titan"][1], ALTS["g_titan"][2])
ALTS["t_newt"] = ("standing on a pebble bank beside a river and hauling a heavy wet fishing net out of the water with both fists closed on its rope, leaning back, dressed in a long sleeved dark blue tunic, wide trousers and a cloak of fishing net; exactly two arms", ALTS["t_newt"][1], ALTS["t_newt"][2])
ALT_FX["t_newt"] = "water dripping from the net"

def _nb(k, add):
    v = BRIEFS[k]
    BRIEFS[k] = (v[0] + "; " + add,) + tuple(v[1:]) if isinstance(v, tuple) else v + "; " + add
_nb("s_owl", "a great horned owl with thick feathered legs and toes covered in feathers down to the claws")
_nb("s_wyrm", "a plain cloudy sky behind its head, no sun and no burst of light")
_nb("t_crab", "exactly two big pincer claws at the front and eight thin walking legs, nothing at the back")
_nb("r_beetle", "a hard shell with no tail, two antennae, small hard mandibles, no lips")
_nb("r_mole", "no outer ears, broad flat spade-shaped front paws with five thick claws, tiny eyes")
_nb("d_moth", "exactly four wings and six thin legs all coming from the thorax")
_nb("s_gust", "a plain stone tower with no rings, glows or circles of light anywhere")
_nb("t_rip", "the whirlpool seen from the side as a sloping funnel of water, no rings of light and nothing circling the boat; each oar held in a hand")
_nb("t_seer", "a dark cave behind her with a jagged, irregular opening, not a round one")
_nb("g_seed", "the book pages blank and plain")
_nb("r_mend", "a plain smooth anvil with nothing carved on it")
_nb("s_juno", "the hunting horn held at her lips by one hand, its single bell pointing forward and away from her head")
_nb("s_hawk", "one single spear in the rider's hand and a plain leather strap with no marks")
_nb("r_bear", "its mouth closed in a calm bear face")
_nb("g_bear", "its mouth closed in a calm bear face")
_nb("r_quake", "its mouth closed in a calm goat face")

ALTS["c_bellows"] = ("a huge warty toad seen from the side, sitting squat on a heap of glowing coals with its throat blown up and a long jet of fire from its mouth; a plain pale warty belly; its feet sunk in the coals and hidden; a toad has no tail", ALTS["c_bellows"][1], ALTS["c_bellows"][2])
ALTS["c_ram"] = ("standing knee-deep in tall dry grass in a smithy yard seen from the side, head lowered and ready to charge, exactly two thick spiral horns from the top of the skull, its four legs straight and its feet hidden in the grass", ALTS["c_ram"][1], ALTS["c_ram"][2])
ALTS["ch_rowan"] = (ALTS["ch_rowan"][0].replace("; a plain leather belt with one closed pouch, no bottles and no tools", "; a plain rope belt with nothing hanging from it"), ALTS["ch_rowan"][1], ALTS["ch_rowan"][2])
ALTS["ch_zeph"] = (ALTS["ch_zeph"][0] + "; only one staff in the whole picture", ALTS["ch_zeph"][1], ALTS["ch_zeph"][2])
ALTS["ch_vesper"] = ("seen from the waist up in three-quarter view in front of a broken throne, both arms hidden under her long black cloak so no hands are in the picture, violet moths flying up past her shoulders; a plain smooth silver circlet", ALTS["ch_vesper"][1], ALTS["ch_vesper"][2])
ALTS["d_bat"] = ("seen from behind, flying away from us towards ruined towers with both leathery wings spread wide, its small head turned a little to one side with the mouth shut, its legs hidden behind the skin between them; a bat has no tail", ALTS["d_bat"][1], ALTS["d_bat"][2])

MEDIEVAL = "Everything is medieval, like the year 1350: hand-sewn wool and linen tunics laced at the neck, hooded wool cloaks, leather belts and soft flat leather boots, iron and wood; long or tied-back hair"

def _deep(v, a, b):
    if isinstance(v, str):
        return v.replace(a, b)
    if isinstance(v, tuple):
        return tuple(_deep(x, a, b) for x in v)
    if isinstance(v, list):
        return [_deep(x, a, b) for x in v]
    return v
_OLDMED = "Everything is medieval, like the year 1350: hand-sewn wool and linen, leather, iron and wood; no zips, no modern buttons or collars, no knitwear, no modern haircut"
for _d in [v for v in list(globals().values()) if isinstance(v, dict)]:
    for _k in list(_d):
        _d[_k] = _deep(_d[_k], _OLDMED, MEDIEVAL)
_nb("t_fry", "two long wing fins spread from its sides just behind the gills, nothing on its back")
_nb("r_mole", "a small black velvety mole whose huge pink spade hands turn outwards like shovels")
for _a, _b in [(": no zips, no zip pulls, no front seam", ""), ("Clothes close only with laces, toggles or a plain brooch", "Clothes close with laces, toggles or a plain brooch"), ("a black wool tunic with no collar and no buttons", "a black wool tunic laced at the neck")]:
    for _d in [v for v in list(globals().values()) if isinstance(v, dict)]:
        for _k in list(_d):
            _d[_k] = _deep(_d[_k], _a, _b)
for _a, _b in [(", gardening tools and ink bottles on his belt", ""), (" plain leather pouches on his belt, no bottles.", ""), (" His belt carries only two closed leather pouches and a small iron sickle;", " A plain rope belt with nothing hanging from it;"), (" no bottles, tubes or tools.", "")]:
    BRIEFS["ch_rowan"] = _deep(BRIEFS["ch_rowan"], _a, _b)
ALTS["c_bellows"] = ("a huge warty toad half sunk in a heap of glowing coals so that only its head, blown-up throat and warty back show above them, a long jet of fire from its mouth; all its legs are buried in the coals", ALTS["c_bellows"][1], ALTS["c_bellows"][2])
ALTS["ch_zeph"] = (ALTS["ch_zeph"][0] + "; a clean smooth unmarked face", ALTS["ch_zeph"][1], ALTS["ch_zeph"][2])

_R4 = {
    "c_volley": "a rain of small burning streaks falling from a dusk sky onto a distant wooden palisade on a hill, seen from behind an empty stone battlement",
    "ch_hollin": "a broad young man of about thirty with pale skin, short sandy hair and a broken nose, in a sleeveless brown wool tunic and leather boots, carrying a big flat grey stone hugged against his chest with both forearms under it, beside a half-built dry stone wall",
    "ch_marga": "a big heavy woman of about sixty with short grey hair and a square calm face, in a long wool dress and a leather apron, leaning her back against a huge closed oak double gate to hold it shut, her feet braced on the flagstones and her open hands flat on the planks beside her hips",
    "ch_rowan": "a lean man of about thirty-five with brown skin, long dark hair tied back and a short beard, in a green wool tunic, walking and pushing a plain wooden staff into the soil beside his foot with one fist, his other hand open at his side",
    "ch_vesper": "a tall gaunt woman of about fifty with a lined pale face, deep-set eyes and long black hair streaked with white, in a black wool robe with wide sleeves, seated on a plain stone throne in a dark hall, her hands folded in her lap inside the sleeves",
    "d_ferry": "a tall thin hooded man of about fifty in a long dark wool robe, standing at the back of a flat wooden boat and pushing it through black still water with a long plain wooden pole held in both fists",
    "d_terror": "an old man in a plain long-sleeved linen nightgown sitting up in a wooden bed and gripping the blanket with both hands, staring at the huge shadow of a clawed beast with many pale eyes that fills the wall behind him, one candle on a stool",
    "d_thief": "a thin man of about forty-five with a gaunt lined face and grey stubble, in a dark wool tunic and a short hooded cape, running over a roof ridge at night and looking back over his shoulder, a small cloth sack clutched to his chest in one fist, his other arm swinging back",
    "d_weaver": "a woman of about sixty with grey hair pulled back, in a dark wool dress, sitting at a wooden loom with both hands resting flat on the half-woven cloth, the silver threads of the warp shining softly, a window with a purple dusk sky behind her",
    "g_archer": "a lean weathered woman ranger of about thirty-five in a green hooded wool cloak and a leather jerkin, standing on a rocky ridge and looking out over a valley, an unstrung longbow held upright at her side in one fist, a leather quiver on her back",
    "g_bear": "a very large brown bear walking heavily towards us through the rain in a pine forest, head low, its lips closed over its teeth",
    "g_guard": "a tall broad man of about forty with a brown beard and a quiet face, standing firm behind a round wooden shield held up on his left arm, his right hand holding a short wooden club at his side",
    "g_mite": "a small European hedgehog standing on all four short legs on a mossy log, nose lifted to sniff the air, its round body covered in brown spines from head to rump",
    "g_seed": "a young woman with freckles and a long loose braid, in a linen dress and a wool shawl, seen from the waist up, holding one cupped open hand out towards us with a small green shoot growing from a seed on her palm, her other hand holding the edge of her shawl",
    "g_surge": "a burst of leaves, roots and flowers pouring up out of a split tree stump in a forest clearing, the roots lifting the soil around it",
    "r_bear": "a huge cave bear stepping out of a dark cave mouth onto snow, head raised, its lips closed, plain grey rock around the entrance",
    "r_beetle": "a big glossy black dor beetle walking over a flat stone, seen from the side at a low angle, its broad smooth domed back shining like a polished shield, a small head with two short clubbed antennae, six jointed legs",
    "r_mend": "a blacksmith in a leather apron, seen from the chest down, pouring molten gold from a small iron ladle held in both gloved hands into the crack of a round stone disc standing on an anvil",
    "r_miner": "a short sturdy man with a dark beard and a leather hood walking out of a mine tunnel, carrying a wooden basket of rough crystals on his back by two shoulder straps, both fists gripping the straps",
    "r_mole": "a small black velvety mole pushing up out of a molehill, its broad pink front paws with thick claws resting on the soil, tiny eyes and a pointed pink nose",
    "s_chain": "a single jagged bolt of lightning striking the top of the tallest of three old stone towers on a cliff, under a dark storm sky",
    "s_gust": "a strong gust of wind bending the grass and the trees on a hill and sweeping hundreds of autumn leaves up into a grey sky",
    "s_hawk": "a giant hawk gliding with both broad wings spread wide, a bearded man of about thirty-five in a leather jerkin lying low along its back with both hands buried in the feathers of its neck",
    "s_juno": "a tall woman of about forty-five with a grey streak in her black hair, standing on a tower top and blowing a long curved cow horn held in both hands, her wool cloak blowing",
    "s_owl": "a great horned owl standing on a mountain rock with its wings spread wide and its head low; thick fluffy pale feathers cover its legs and toes down to the black talons",
    "t_crab": "a large green shore crab on wet sand seen from directly above, its wide flat shell in the middle, two big claws held forward and four thin jointed walking legs on each side",
    "t_fry": "a single flying fish gliding low over a wave seen exactly from the side, its two long clear pectoral fins spread like dragonfly wings just behind the gills, a deeply forked tail",
    "t_rip": "a small empty wooden rowing boat being pulled sideways into a whirlpool, seen from above, its two oars lying inside the boat",
    "t_seer": "an old woman with white hair under a dark hood, eyes closed, kneeling beside a still dark pool in a cave and holding one open hand flat above the water",
}
for _k, _v in _R4.items():
    BRIEFS[_k] = (_v,) + tuple(BRIEFS[_k][1:])

_R5 = {
    "c_volley": ("Small orange flames and thin grey smoke trails against the evening sky", "a wide evening sky over a low grassy hill with a wooden fort on top"),
    "ch_marga": ("A thick grey wool cloak with a plain hem over a brown wool gown, sturdy soft leather shoes, a ring of three iron keys at her belt", "inside a mountain gatehouse of huge plain stones, swept flagstones, torchlight"),
    "ch_rowan": ("A green-grey wool cloak with a hem of real leaves, a plain rope belt, bare feet", "a ruined abbey overgrown with trees, roots climbing between the paving stones"),
    "d_terror": ("The shadow is made of wet black ink running down the wall; the old man has thin white hair and a lined face", "an old castle bedroom with plain stone walls, one candle, hard light from below"),
    "d_thief": ("A black patched wool cloak with the hood blown back, thinning fair hair, soft leather shoes", "steep slate roofs and stone chimneys under a full moon"),
    "d_weaver": ("A dark shawl, calm eyes, thin hands with long fingers", "a dim cottage room with plain plaster walls and a small shuttered window"),
    "g_archer": ("Short dark hair, a hooded cloak of dark wool, a leather arm guard, soft leather boots", "a high rocky ridge above a green valley in morning light"),
    "g_mite": ("Banded brown spines with bits of moss caught in them, a pointed wet nose, bright black eyes, small round ears", "deep forest floor with ferns and fallen leaves"),
    "g_seed": ("A long green linen dress with rolled sleeves, a brown wool shawl, soil on her fingers, a calm proud smile", "a vegetable garden in morning light with a wattle fence"),
    "r_bear": ("Very heavy shoulders with a hump, broad steep forehead, thick shaggy brown fur, long claws, small calm eyes", "snow in front of the cave and plain grey rock"),
    "r_mend": ("Smooth grey stone, bright gold, steam", "an old vaulted forge with a glowing hearth in the shadow"),
    "r_miner": ("A leather hood, a short wool tunic laced at the neck, a leather apron, thick gloves", "a dark narrow mine tunnel with rough wooden props and a torch on the wall"),
    "r_mole": ("Velvet black fur with no ears showing, a pink naked snout, very broad pink digging paws with long claws, eyes hidden in the fur, a short stubby tail", "flying crumbs of earth and roots on a meadow at dawn"),
    "s_chain": ("White branching lightning, flying slates from the pointed roof", "a bare ridge at night under heavy storm clouds"),
    "s_gust": ("Hundreds of autumn leaves in the air, each one bent by the wind", "tall grass pressed flat and a wide grey sky"),
    "s_hawk": ("Barred brown feathers, yellow hooked beak; the rider has curly brown hair, a leather jerkin and a flying wool cloak", "towering clouds at sunrise, small mountains below"),
    "s_juno": ("A long blue wool cloak over a brown tunic, a plain leather belt, soft boots", "a stone tower top under a wide morning sky with birds flying up"),
    "s_owl": ("Mottled feathers with every bar drawn, two ear tufts, huge round yellow eyes, thick pale feathers covering legs and toes down to black talons", "snow in the wind, dark peaks"),
    "t_crab": ("Rough dark green and orange shell, two serrated pincers at the front, eight thin jointed legs", "wet sand at low tide with small shells"),
    "t_fry": ("Slim silver-blue body like a herring, one big round eye, small closed mouth, fine scales", "blue waves with spray under it, open bright sky behind it"),
    "t_seer": ("A heavy wet wool cloak spread around her on the stones, bare calm hands", "a dark sea cave with jagged rock walls, the pool perfectly still"),
}
for _k, (_d, _p) in _R5.items():
    _t = list(BRIEFS[_k])
    _t[1], _t[2] = _d, _p
    BRIEFS[_k] = tuple(_t)
_a = list(ALTS["c_bellows"])
_a[0] = "a huge warty toad sunk deep in a heap of glowing coals up to its throat, only its broad head, blown-up throat and warty back above the coals, a long jet of fire from its wide mouth"
ALTS["c_bellows"] = tuple(_a)
BRIEFS["s_hawk"] = ("a giant hawk gliding seen from the side with both broad wings spread, a bearded man of about thirty-five sitting astride its back between the wings and leaning forward, both hands holding the feathers at the base of its neck",) + tuple(BRIEFS["s_hawk"][1:])

_R6 = {
    "ch_marga": ("a big heavy woman of about sixty with short grey hair and a square calm face, leaning her back against a huge closed oak double gate to hold it shut, both palms pressed flat on the planks beside her hips, a ring of three iron keys at her belt",
                 "A long plain brown wool dress reaching the floor and hiding her feet, a wide grey wool shawl wrapped over her shoulders and knotted at the chest, a leather apron"),
    "d_thief": ("a thin man of about forty-five with a gaunt lined face and grey stubble, running barefoot over a roof ridge at night and looking back over his shoulder, a small cloth sack clutched to his chest with both arms",
                "A loose dark wool tunic pulled over the head, plain at the front, a short wool cape, bare feet"),
    "d_weaver": (None,
                 "A long sleeveless dark wool dress over a plain linen undershirt, a grey wool shawl knotted at the chest, calm eyes, thin hands with long fingers",
                 "a dim cottage room with plain plaster walls, dark wooden beams and a small open window"),
    "g_archer": ("a lean weathered woman ranger of about thirty-five standing on a rocky ridge and looking out over a valley, one hand raised flat to shade her eyes, the other hand resting on a boulder, a long bow slung across her back",
                 "Short dark hair, a green wool cloak, a leather jerkin, soft leather boots"),
    "r_mend": (None,
               "A plain leather apron over a rough sackcloth tunic with no collar, bare forearms, thick leather gloves, smooth grey stone, bright gold, steam"),
    "r_miner": ("a short sturdy man with a dark beard and a round leather cap walking out of a mine tunnel, carrying a wooden basket of rough crystals on his back by two shoulder straps, both fists gripping the straps",
                "A sleeveless brown wool tunic, bare muscular arms, a leather apron, a coil of rope on his belt"),
    "r_mole": ("a small black velvety mole with only its head and broad pink front paws poking out of the top of a molehill, its body still hidden in the soil, a pointed pink nose",
               "Velvet black fur, no ears showing, eyes hidden in the fur, very broad pink digging paws with long claws"),
    "s_juno": ("a tall woman of about forty-five with a grey streak in her black hair, standing on a tower top and blowing a long straight brass trumpet with a wide flared bell, held level in both hands, her wool cloak blowing",
               "A long blue wool cloak over a plain brown tunic, a plain leather belt, soft boots"),
    "t_crab": (None,
               "Rough dark green and orange shell, two serrated pincers at the front, eight thin jointed walking legs, four on each side, no tail"),
    "t_seer": ("an old woman with long loose white hair, eyes closed, kneeling beside a still dark pool in a cave and holding one open hand flat above the water, the other hand resting on her knee",
               "A heavy grey wool shawl over a long dark wool dress, bare calm hands with five fingers"),
}
for _k, _v in _R6.items():
    _t = list(BRIEFS[_k])
    for _i, _x in enumerate(_v):
        if _x is not None:
            _t[_i] = _x
    BRIEFS[_k] = tuple(_t)
_a = list(ALTS["c_bellows"])
_a[0] = "a close view of the head and throat of a huge warty toad sunk in glowing coals, a long jet of fire from its wide mouth"
_a[2] = dict(_a[2], zoom=3.0, shift=[0.15, -0.1])
ALTS["c_bellows"] = tuple(_a)
_a = list(ALTS["c_bellows"])
_a[0] = "a close-up portrait of the broad warty head of a huge toad rising out of a heap of glowing coals, the coals covering everything below its chin, golden eyes, a long jet of fire from its wide closed-lipped mouth"
_a[2] = {}
ALTS["c_bellows"] = tuple(_a)

_R7 = {
    "ch_marga": ("a big heavy woman of about sixty with short grey hair and a square calm face, leaning her back against a huge closed oak double gate to hold it shut, her arms folded across her chest with the hands tucked under her arms, a ring of three iron keys at her belt", None,
                 "inside a mountain gatehouse of huge plain stones, swept flagstones, torchlight"),
    "d_thief": ("a thin man of about forty-five with a gaunt lined face, grey stubble and short grey hair, bareheaded, running barefoot over a roof ridge at night and looking back over his shoulder, holding a small cloth sack by its gathered neck in one fist",
                "A loose dark wool tunic with a plain round neck and nothing at the throat, a short wool cape fastened at one shoulder with a plain bone pin, bare feet"),
    "d_weaver": (None, "A long dark wool dress with a plain round neck and long plain sleeves, a grey wool shawl over her shoulders, calm eyes, thin hands with long fingers",
                 "a dim cottage room with plain plaster walls, dark wooden beams and a small window closed with wooden shutters"),
    "g_archer": ("a lean weathered woman ranger of about thirty-five standing waist-deep in tall heather on a rocky ridge and looking out over a valley, one hand raised flat to shade her eyes, the other hand resting on a boulder",
                 "Short dark hair, a long green wool tunic with a plain round neck pulled over the head, a wide leather belt, a green wool cloak over her shoulders"),
    "r_mend": (None, "A plain leather apron over a bare chest, bare muscular arms, thick leather gloves, smooth grey stone, bright gold, steam"),
    "r_miner": ("a short sturdy man with a dark beard and short curly dark hair, bareheaded, walking out of a mine tunnel with one big wooden basket of rough crystals on his back, both fists gripping its two shoulder straps at his chest",
                "A sleeveless brown wool tunic, bare muscular arms, a leather apron, a coil of rope on his belt"),
    "r_mole": ("a small black velvety mole with only its round head and broad pink front paws poking out of the top of a molehill, its head smooth and round like a velvet ball with no ears at all, a long pointed pink nose",
               "Velvet black fur, no ears, eyes hidden in the fur, very broad pink digging paws with five long claws each"),
    "s_juno": ("a tall woman of about forty-five with a grey streak in her black hair, standing behind the stone battlement of a tower top that hides her legs, blowing a long straight thin brass trumpet with no loops and one wide flared bell, held level in both hands, her wool cloak blowing",
               "A long blue wool cloak fastened at one shoulder with a plain bronze pin, a plain brown tunic with a round neck"),
    "t_crab": ("a large green shore crab on wet sand seen from directly above, only the smooth wide top of its shell visible with no face, its two eyes tiny dark dots on short stalks at the front edge, two big claws held forward and four thin jointed walking legs on each side", None),
}
for _k, _v in _R7.items():
    _t = list(BRIEFS[_k])
    for _i, _x in enumerate(_v):
        if _x is not None:
            _t[_i] = _x
    BRIEFS[_k] = tuple(_t)

_C = {"clay": True}
BRIEFS.update({
    "r_shield": ("a strong woman of about thirty with blonde braids, leaning over a big round wooden shield and pressing it into the ground with both hands on its top rim, the last one of a long row of round shields",
                 "A thick brown wool tunic with a plain round neck, a wide leather belt, wool trousers and leather boots; a calm face looking along the row. Each shield is made of oak planks with an iron rim and a round iron boss",
                 "a grey mountain pass in the morning; the shields stand upright in the earth side by side, their rims touching, and the row runs away to the right like a wall", _C),
    "r_forge": ("a thick upright iron tablet with rounded corners, just forged and still orange hot, standing on a bed of red coals and leaning against the dark stone of a hearth, one simple angular rune of three straight strokes raised in the middle of its face",
                "Heavy rough hammered iron with a bevelled edge, darker at the corners; a pair of long iron tongs lies on the stone in front of it",
                "a stone hearth in a cave, all light comes from the hot iron and the coals, deep black shadow around", {}),
    "r_forgeB": ("a thick stone casting bench with three card-shaped moulds cut side by side into its top, seen steeply from above, the first two brim-full of orange molten iron, the third one dark and empty, one simple angular rune in the middle of each mould",
                 "Rough grey stone with scorched edges, bright liquid iron", "a cave forge, red coals behind the bench, all light comes from the hot iron, deep black shadow around", _C),
    "r_mend": ("a big round disc of plain grey stone, broken into five pieces that have been pushed together again on two wooden beams, molten gold filling the cracks between the pieces; the gold runs in one thin stream from the lip of a small iron crucible that hangs tipped between two iron posts at the back",
               "The gold lies in the cracks like shining rivers, the stone is heavy, smooth and worn at the edges",
               "a dark vaulted workshop, light only from the gold and a little red from coals far behind", _C),
    "r_quake": ("a wide jagged crack that tears open the main street of a medieval mountain village, running from the bottom edge up the middle of the street to a square stone gate tower at the end that leans far to the left; the low stone houses with thatched roofs on both sides lean with it, and one wooden hay cart hangs with a wheel over the edge of the crack",
                "Paving stones and roof stones fall into the gap, dust rises from the broken edges, deep black inside the crack",
                "seen from low in the empty street looking along the crack, the horizon tilted, pale daylight through the dust", {}),
    "ch_marga": ("a broad heavy woman of about sixty with short white hair, carrying a square block of pale stone low against her body with both forearms under it, stepping up to a dry stone wall that closes a mountain pass; the top row of the wall has one open gap of the same size as her block",
                 "A grey wool shawl knotted at the chest, a long plain brown wool dress, a ring of iron keys at her leather belt, leather shoes; natural skin colour on her face and arms, both eyes on the gap",
                 "a narrow pass between high cliffs, low evening light from the left", _C),
    "g_mite": ("a small red squirrel hanging head down on the slanting trunk of an old oak, both hind feet hooked into the bark, holding a hazelnut to its teeth with its two front paws; its big tail is one green fern frond that arches over its back and ends in a curled tip",
               "Red-brown fur, white belly, small tufted ears, one shining dark eye; the whole tail is a real fern leaf with many small green leaflets",
               "an oak wood in soft daylight, only a pale green wash behind the trunk", _C),
    "g_bark": ("the iron head of a woodcutter's axe stuck fast in the trunk of a very old oak, the thick bark closing round the blade like plates of armour, the long wooden handle pointing down to the right",
               "Real oak bark in heavy deep-ridged plates with some moss, a chipped grey iron blade, a crack in the handle near the head",
               "soft green forest air behind the trunk, hard light from the right, a few chips of bark on moss at the foot", _C),
    "g_surge": ("a granite boulder as big as a cart, split in two from top to bottom by a young oak tree that has grown straight up through it, the trunk pushing the two halves apart",
                "Strong roots grip both halves of the stone, stone chips fall down the crack, fresh green oak leaves open at the top",
                "an open grassy hillside seen from low in the grass, pale sky, light from the upper left", _C),
    "g_surgeB": ("a granite boulder as big as a cart, split in two from top to bottom by a young oak tree that has grown straight up through it, the trunk pushing the two halves apart",
                "Strong roots grip both halves of the stone, stone chips fall down the crack, fresh green oak leaves open at the top",
                "an open grassy hillside seen from low in the grass, pale sky, light from the upper left", {}),
    "g_bear": ("a huge old brown bear standing upright on its hind legs against an oak and sharpening the claws of both front paws on the trunk, seen from behind and from the side",
               "Its whole broad back is a hillside of thick green moss with small ferns and a few mushrooms; long shaggy brown fur, heavy hind legs, the snout beside the trunk",
               "an old forest, strips of torn bark hanging from the trunk, light from the right", dict(clay=True, photos=["bear/side_1"])),
    "g_seedfall": ("an acorn split open in the dark earth: one thick white root goes down from it and a fresh green shoot with two small oak leaves stands up out of the shell into the light, while above it a few ripe acorns fall from an oak branch at the top left",
                   "Seen exactly from the side in a straight cut through the ground: the line of the grass in the middle, below it dark soil with small stones and thin roots",
                   "a forest floor in soft morning light, plain pale paper behind the branch", {}),
    "ch_hollin": ("a broad-shouldered man of about thirty with short sandy hair and a broken nose, walking up a steep hill path with a big grey boulder on his right shoulder, both hands holding it there; a small holly bush with spiny green leaves and red berries grows from the top of the boulder",
                  "A sleeveless brown wool tunic with a plain round neck, a rope belt, wool trousers, wrapped leather shoes; natural skin colour, both eyes on the path",
                  "a green hillside with a half-built dry stone wall and three sheep far away, early sun from the left", _C),
})
RITES |= {"r_forgeB", "g_surgeB"}
ALTS.update({
    "ch_brokk": ("swinging a long-handled iron hammer with both fists at a great round bronze plate that hangs on two chains from a heavy wooden beam, a moment before the blow",
                 "a rock ledge high over a mountain valley at sunrise; far below on the valley road a small woolly mammoth walks towards him; warm orange sunlight from the right against cold blue shadow in the valley, green pines", _C),
    "r_ogre": ("walking upright on its two short legs and carrying a boulder bigger than itself high over its head on two long straight arms, both palms flat under the stone",
               "a quarry of broken ochre rock, warm low sunlight from the left through dust against a deep teal sky, violet shadow under the boulder", _C),
    "r_giant": ("waking up after a long winter, pushing itself up on its two straight front legs while its hindquarters still lie on the ground, yawning with half-closed eyes, three small pine trees and thick green moss growing on its back, the last snow sliding from its shoulder",
                "a green spring meadow with patches of snow; a tiny stone hut with a chimney stands in front of its paw; yellow morning light from the right against blue misty mountains and violet shade", _C),
    "g_shepherd": ("climbing over the last rock of a mountain ridge at the head of his herd, a straight wooden staff planted in his right hand, his left hand on the curled horn of a big white ram that climbs beside him; behind them a red stag and a brown bear follow along the ridge",
                   "a windy mountain ridge at sunrise, warm orange light from the right against a cold blue valley behind, red heather between the rocks", _C),
})
for _k in ("ch_brokk", "r_ogre", "r_giant", "g_shepherd"):
    ALT_FX.pop(_k, None)
    ALT_WHO.pop(_k, None)
SHORT["r_giant"] = "a giant grey beast as big as a hill, with the heavy body and round-eared head of a bear and a broad flat nose"
ALT_LOOK.update({
    "ch_brokk": "A heavy brown fur cloak blown back, an iron mail shirt, wool trousers and leather boots, mouth closed, both eyes on the bronze plate. The hammer has one straight wooden handle and one square iron head",
    "r_ogre": "Thick black fur with silver on the back, slabs of grey mossy rock grown out of its shoulders, mouth closed, dark eyes looking at the ground ahead",
    "r_giant": "Long coarse grey fur, huge curved claws, a wide soft mouth with small worn teeth",
    "g_shepherd": "A belted homespun wool tunic with a plain round neck, wool leg wraps, soft leather shoes and a hooded grey-green wool cloak blown back by the wind; calm face with the mouth closed, both eyes on the path",
})
BRIEFS.update({
    "g_miteB": ("a red squirrel clinging head down to the trunk of an old oak like a scout, seen from the side, looking out into the wood with a hazelnut in its teeth, all four small feet gripping the bark; its big bushy tail is one long green fern frond, arched up over its back with a curled tip",
                "Red-brown fur, white belly, tufted ears, one shining dark eye; the tail is a real fern leaf with many small green leaflets",
                "an oak wood in soft daylight, only a pale green wash behind the trunk", dict(photos=[])),
    "r_mendB": ("a big round disc of plain grey stone lying on two wooden beams, broken into five pieces that have been pushed together again, bright molten gold filling the cracks between the pieces; the gold runs in one thin stream from the lip of a small tipped iron crucible that hangs from a chain above the disc",
                "The gold lies in the cracks like shining rivers, the stone is heavy, smooth and worn at the edges",
                "a dark vaulted workshop seen from low and close over the front edge of the disc, light only from the gold", {}),
    "g_hollinB": ("a broad-shouldered man of about thirty with short sandy hair and a broken nose, seen three-quarter from the front, walking up a steep hill path bent forward under a big grey boulder that he carries on his shoulders behind his neck, both hands holding it from the sides; a small holly bush with spiny green leaves and red berries grows from the top of the boulder",
                  "A sleeveless brown wool tunic with a plain round neck, a rope belt, wool trousers, wrapped leather shoes; natural skin colour, both eyes on the path",
                  "a green hillside with a half-built dry stone wall and three sheep far away, early sun from the left", {}),
    "g_barkB": ("an iron woodcutter's axe stuck in the trunk of a very old oak, close up, its blade sunk only a finger deep and gripped by the thick plates of bark, its long wooden handle sticking out to the lower right",
                "Real oak bark in heavy deep-ridged plates with some moss, a chipped grey iron axe head",
                "soft green forest air behind the trunk, hard light from the right", {}),
    "r_brokkB": ("a broad old king", "", "", {}),
    "g_shepherdB": ("a tall old man", "", "", {}),
    "r_giantB": ("a giant beast", "", "", {}),
})
RITES |= {"r_mendB", "g_barkB"}
for _a, _b in (("r_brokkB", "ch_brokk"), ("g_shepherdB", "g_shepherd"), ("r_giantB", "r_giant")):
    ALTS[_a] = (ALTS[_b][0], ALTS[_b][1], {})
    ALT_LOOK[_a] = ALT_LOOK[_b]
    SHORT[_a] = SHORT[_b]
ALTS["r_brokkB"] = ("seen from the side in full figure from a low camera, both fists on the long handle of one iron hammer, swinging it at a great round bronze plate that hangs on two chains from a heavy wooden beam at the right", ALTS["ch_brokk"][1], {})
ALTS["g_shepherdB"] = ("seen from a low camera in front, climbing up the last rocks of a mountain ridge towards us with one straight wooden staff in his right hand and his left hand resting on the neck of a big white ram beside him, a red stag and a brown bear walking in line behind them", ALTS["g_shepherd"][1], {})
BRIEFS.update({
    "r_forge2": ("a thick upright iron tablet with rounded corners, just forged, glowing evenly orange hot from edge to edge, standing on a bed of red coals and leaning against the dark stone at the back of a hearth, one simple angular rune shaped like a tree with two branches raised in the middle of its face",
                 "Heavy rough hammered iron with a bevelled edge, the rune darker than the glowing face",
                 "a plain stone hearth in a cave with clean bare flagstones in front, all light comes from the hot iron and the coals, deep black shadow around", {}),
    "r_marga2": ("a broad heavy woman of about sixty with short white hair, carrying a square block of pale stone low against her body with both forearms under it, stepping up beside a dry stone wall that closes a mountain pass; the top row of the wall has one open gap of the same size as her block",
                 "A grey wool shawl knotted at the chest, a wide brown wool dress that falls in heavy folds down to her ankles, a plain leather belt, soft flat leather shoes; natural skin colour on her face and hands, both eyes on the gap",
                 "a narrow pass between high cliffs, low evening light from the left, open sky through the gap", _C),
    "g_hollin2": ("a broad-shouldered man of about thirty with short sandy hair and a broken nose, walking up a steep hill path bent forward under a big grey boulder that lies across his shoulders behind his neck, one hand holding it on each side; a small holly bush with spiny green leaves and red berries grows from the top of the boulder",
                  "A sleeveless brown wool tunic that reaches to his knees, a rope belt, wool cloth bands wound round his lower legs, soft flat leather shoes; natural skin colour, a calm face, both eyes on the path",
                  "a green hillside with a half-built dry stone wall and three sheep far away, early sun from the left", _C),
    "g_bark2": ("a very old oak trunk with a woodcutter's iron axe stuck fast in its side, the edge of the blade buried in the bark, the thick bark plates closing round the iron like armour, the long wooden handle hanging down to the right",
                "Heavy deep-ridged plates of oak bark like the scales of a suit of armour, some moss; a chipped grey iron axe head",
                "soft green forest air behind the trunk, hard light from the right", _C),
    "g_bear2": ("a huge old brown bear standing upright on its hind legs with both front paws resting on the trunk of an oak, looking up into the tree, seen from behind and from the side; its whole back from the neck to the rump is covered with a thick blanket of bright green moss, with small ferns and a few little mushrooms growing out of it",
                "The moss on its back is deep green and soft like a forest floor; shaggy brown fur on the head, arms, sides and heavy hind legs, closed mouth",
                "an old forest in soft light from the right, pale green mist behind", _C),
    "g_seedfall2": ("an acorn lying in dark earth just under the grass, split open at its pointed end: one white root goes down from it into the soil and one fresh green shoot with two oak leaves stands up into the light; two more ripe acorns fall through the air at the right from an oak branch at the top",
                    "Seen exactly from the side in a straight cut through the ground: grass blades along the edge, below them dark soil with small stones and thin roots; the shoot is the brightest spot",
                    "a forest floor in soft morning light, plain pale paper behind the branch", _C),
    "r_quake2": ("the main street of a medieval mountain village torn open by an earthquake, a deep black crack running up the middle of the street to a square stone gate tower that leans far to the right, the stone houses with thatched roofs on both sides leaning with it, a wooden hay cart tipping over the edge of the crack",
                 "Broken paving stones, roof stones falling, dust rising from the edges, solid black inside the crack",
                 "the empty street seen from low above the crack with the whole horizon tilted, pale daylight through the dust, mountains behind", _C),
    "r_quake3": ("a medieval mountain village sliding sideways in an earthquake, everything tilted steeply to the right: the low stone houses with thatched roofs, the square gate tower and the fences all lean over at the same angle, and a wide black crack runs through the middle of the street from the bottom edge to the tower",
                 "Broken paving stones, roof stones falling into the crack, dust rising from its edges",
                 "the empty street seen from low above the crack, the horizon slanting across the picture, pale daylight through the dust", {}),
})
RITES |= {"r_forge2", "g_bark2", "g_seedfall2", "r_quake2", "r_quake3"}

BRIEFS.update({
    "r_forge2": ("a thick upright iron tablet with rounded corners, just forged, glowing evenly orange hot from edge to edge, standing on a bed of red coals and leaning against the dark stone at the back of a hearth, one simple angular rune shaped like an hourglass on a short stem raised in the middle of its face",
                 "Heavy rough hammered iron with a bevelled edge, the rune darker than the glowing face",
                 "a plain stone hearth in a cave with clean bare flagstones in front, all light comes from the hot iron and the coals, deep black shadow around", {}),
    "r_forge3": ("two thick upright iron tablets in the shape of playing cards, just forged and still orange hot, standing side by side on a bed of red coals and leaning against the back of a hearth, one simple angular rune raised in the middle of each: an hourglass on the left one, a diamond with a line through it on the right one",
                 "Heavy rough hammered iron with rounded corners and a bevelled edge, the runes darker than the glowing faces",
                 "a plain stone hearth in a cave with clean bare flagstones in front, all light comes from the hot iron and the coals, deep black shadow around", {}),
    "g_bark3": ("the trunk of a very old oak, close up, its thick bark grown in big overlapping plates like a suit of scale armour, and three arrows stopped by it: they stick only shallowly in the bark plates, one of them with its shaft snapped in the middle",
                "Heavy deep-ridged plates of real oak bark with some green moss; plain wooden arrow shafts with grey goose feathers",
                "soft green forest air behind the trunk, hard light from the right", {}),
})
RITES |= {"r_forge2", "r_forge3", "g_bark3"}

ALTS["g_shepherd"] = ("climbing onto the last grey rocks of a mountain ridge, a straight wooden staff planted in his right hand, his left hand resting on the big curled horn of a white ram that climbs beside him; a red stag follows behind them",
                      "a windy mountain ridge at sunrise, warm orange light from the right against a cold blue valley far below, rough broken rocks with red heather growing between them", {"clay": True})
BRIEFS["g_hollin2"] = (BRIEFS["g_hollin2"][0], "A knee-length brown homespun wool tunic with wide elbow-length sleeves and a slit at the neck, a rope belt, lower legs wound with pale wool cloth bands, soft flat leather turnshoes; natural skin colour, a calm face, both eyes on the path", BRIEFS["g_hollin2"][2], {"clay": True})
BRIEFS["r_marga2"] = (BRIEFS["r_marga2"][0], "A grey wool shawl knotted at the chest, a wide brown wool dress that falls in heavy folds over both legs down to her ankles, a plain leather belt with an iron key, soft pointed leather turnshoes; natural skin colour on her face and hands, both eyes on the gap", BRIEFS["r_marga2"][2], {"clay": True})
_MED = "Everything is medieval, about the year 1350: hand-sewn wool and leather"
_CLAY = {"clay": True}
BRIEFS.update({
    "d_moth": ("one large emperor moth that has settled on the top of a thick burnt-out candle, seen close from the side",
               "A real night moth: broad powdery wings held half raised above its back, soft wavy bands and one dark round eye spot on each wing, a thick furry body like velvet, two short feathery antennae, six thin legs that hold on to the wax. Long drips of wax run down the candle",
               "a stone window sill at night, a last thin thread of smoke rising behind the moth, soft light from the left and deep black shadow on the right", _CLAY),
    "d_moth2": ("one large emperor moth sitting on the top of a thick burnt-out candle, seen close from the side, its broad wings held half raised above its back",
                "A real night moth with powdery wings, soft wavy bands and one dark round eye spot on each wing, a thick furry body like velvet, two short feathery antennae, thin legs that hold on to the wax. Long drips of wax run down the candle",
                "a stone window sill at night, a last thin thread of smoke rising behind the moth, soft light from the left and deep black shadow on the right", {}),
    "d_fencer": ("a lean swordsman of about fifty-five in the middle of a duel, in a deep lunge to the left, his front knee bent and his back leg stretched straight, his right arm stretched out with one long straight sword with a plain cross guard",
                 "Long grey hair tied back, a lined shaven face, a black quilted doublet with a high collar, grey wool hose, soft leather boots to the knee, a short violet cloak flying behind him. " + _MED,
                 "a narrow stone bridge with a low parapet, an old gate tower pale in the mist behind, light from the left", _CLAY),
    "d_banshee": ("a pale mourning woman of about fifty kneeling on the stones at the edge of a dark stream and wringing the water out of a dead soldier's white linen shirt with both hands",
                  "Long loose white hair, a heavy grey wool mantle over a plain long wool dress, tears on her cheeks, her eyes on the wet cloth. An old iron helmet lies on the stones beside her. " + _MED,
                  "a still dark stream with reeds, bare willows in the mist behind, soft light from the upper left", _CLAY),
    "d_shroud": ("a heavy black burial cloth hanging across the stone doorway of a crypt from an iron rail, with arrows caught and held in its folds",
                 "Thick black velvet in deep upright folds, one large silver moth embroidered in the middle of the cloth, the feathered ends of the arrows standing out of it",
                 "the outer wall of an old stone crypt at evening, one worn stone step in front of the doorway", _CLAY),
    "d_snuff": ("a row of candles on a long iron stand; the nearest candle, big in front, has just been put out, its wick a small red point with a thick curl of grey smoke rising high from it",
                "Thick cream wax candles with long drips; small warm yellow flames burn on all the candles behind, the nearest one is dark and smoking",
                "a dark chapel with a black stone vault", _CLAY),
    "d_terror": ("an empty bed in a stone bedroom at night, and on the wall above it the huge black shadow of a hand with long claws reaching down over the pillow",
                 "A heavy wooden bed, a crumpled white sheet, the blanket sliding to the floor, a small stool with a candle that has just gone out and smokes. The shadow lies flat on the wall like the shadow of a bare tree",
                 "an old stone chamber, cold moonlight falling on the wall", _CLAY),
    "d_ferry": ("a gaunt old ferryman of about sixty in a black hooded robe standing at the back of a long narrow wooden boat and pushing it along with one long pole, both fists on the pole, one above the other; in front of him a pale dead soldier sits in the boat, wrapped in a white grave cloth, his hands on his knees",
                "The ferryman leans his weight on the pole, which goes down into the water behind the boat. The boat has one pointed bow at the right and a square stern at the left. " + _MED,
                "a wide calm river in the mist, reeds in the near corner, a dark far bank, pale light from the right where they are going", _CLAY),
    "t_minnow": ("a lean fisherman of about thirty-five wading knee-deep in clear shallow water and pushing one long wooden fish spear down into the water with both hands, seen in full profile",
                 "Short wet brown hair, natural tanned skin, a calm weathered face with light stubble, a sleeveless blue wool tunic to the knee with a rope belt. A few small silver minnows dart away from the tip of the spear. " + _MED,
                 "a quiet tidal shallow in the morning, a low stone jetty with one old mooring post far behind, pale empty sky", _CLAY),
    "t_ray": ("one giant manta ray seen from straight below, its pale white belly large in the picture, and above it on the bright surface the dark hull of a small rowing boat with two oars, pushed aside by its wing",
              "White belly with two rows of short gill slits, a wide mouth between two horn-shaped head fins, dark edges on both wide pointed wings, one thin whip tail",
              "clear blue water seen from the sea floor, soft even light from the surface, a few tiny fish", _CLAY),
    "t_veil": ("a thick curtain of white sea mist hanging between two black rocks at the mouth of a harbour and hiding a stone watchtower; in front, from the left, the carved wooden prow of one longship has stopped before it",
               "The mist falls from the sky down to the water in soft upright folds like a heavy white curtain; the tower and two bare masts show through it only as pale grey shapes",
               "flat dark water on a windless morning, wet black rock walls left and right", _CLAY),
})
RITES = set(RITES) | {"d_shroud", "d_snuff", "d_terror", "t_veil"}
for _k in ("d_digger", "d_fencer", "d_banshee", "t_ray", "t_siren"):
    ALT_FX.pop(_k, None)
ALTS["t_ray2"] = None
BRIEFS["t_ray2"] = BRIEFS["t_ray"]
ALT_WHO.update({
    "d_digger": "an old gravedigger with a long white beard in a purple wool hood and shoulder cape, a grey belted wool coat to the knee and soft leather boots",
    "d_fencer": "a lean swordsman of about fifty-five with long grey hair",
    "d_banshee": "a pale mourning woman of about fifty with long loose white hair",
    "t_ray": "one giant manta ray", "t_ray2": "one giant manta ray",
    "t_siren": "a red-haired woman of about thirty-five with three small sea shells in her long wet hair",
})
ALT_LOOK.update({
    "d_digger": "The knight wears a rusty round iron helmet and a rusty mail shirt with torn cloth; we see him from behind. " + _MED,
    "d_fencer": "A black quilted doublet with a high collar, grey wool hose, soft leather boots to the knee, a torn violet cloak streaming in the wind. " + _MED,
    "d_banshee": "A heavy grey wool mantle over a plain long grey wool dress with long sleeves, tears on her cheeks. " + _MED,
    "t_ray": "White belly with two rows of short gill slits, blue-black back, dark tips on both wide pointed wings, one small eye at each side of the head, one thin tail",
    "t_ray2": "Blue-black back with one white patch on each shoulder, white under the wings, both wide pointed wings the same length, one small eye at each side of the head, one thin tail",
    "t_siren": "A high-necked blue-grey wool dress with long sleeves, a wide leather belt and a long skirt. " + _MED,
})
ALTS.update({
    "d_digger": ("leaning back with his whole weight and pulling a dead knight up out of an open grave: his right hand is clasped with the raised right hand of the knight, his left hand holds the upright wooden handle of his spade; the knight climbs out of the pit, his left hand on the edge of the grave",
                 "a graveyard at night, clods of earth sliding into the grave, leaning headstones and bare black trees behind, warm orange torchlight from the left against the cold blue-violet night", _CLAY),
    "d_fencer": ("crouching on a stone gargoyle high on a cathedral, about to drop into the street, his left hand on the neck of the gargoyle, his right fist holding one long straight sword with a plain cross guard low behind him, both boots on the stone",
                 "high above a medieval town at night, steep tiled roofs and a few small warm windows far below, warm red light from the left along his edge against the cold blue night sky", _CLAY),
    "d_banshee": ("wading through a river at night, leaning forward and hauling a huge soaked red war cloak out of the current over her shoulder, both fists closed on the red cloth in front of her shoulder, the cloth trailing behind her in a long diagonal",
                  "a wide dark river, water breaking white round her skirt, cold blue moonlight from the right against the orange glow of a burning village far away on the left horizon", _CLAY),
    "t_ray": ("bursting out of the sea towards us with both wide wings spread, its wide mouth open between two horn-shaped head fins, sheets of water pouring off its wings; below it a small medieval fishing boat with one mast is thrown aside by the wave",
              "a stormy sea late in the day, cold blue-green waves and grey storm clouds, warm orange light from the left on the wet skin", _CLAY),
    "t_siren": ("kneeling on one knee on the top of a black sea rock and playing a small wooden lyre that rests on her raised knee, her left hand holding its frame and her right hand on the strings, her back straight, her eyes open and looking down at the sea",
                "a wave breaking white behind the rock, one empty round wooden shield floating in the foam below, the wind throwing her hair and skirt to the left, cold blue-green sea against a copper evening sky, warm light along her hair", _CLAY),
})
ALTS["t_ray2"] = ALTS["t_ray"]
BRIEFS["d_shroud2"] = ("a heavy black burial cloth hanging like a curtain in the arched stone doorway of an old crypt, several arrows stuck in the cloth and held fast, their feathered ends pointing out at us",
                       "Thick black velvet in deep upright folds, one large silver moth embroidered in the middle, an iron rail above it fixed to the wall at both ends, one broken arrow on the step",
                       "the outer wall of a stone crypt at evening, seen from the side and a little from below", {})
BRIEFS["d_snuff2"] = ("a brass candle snuffer, a small bell on a long thin wooden handle, resting on its side on an old stone altar beside a thick candle that has just been put out, a big curl of grey smoke rising from its black wick",
                      "Behind it a long row of lit candles runs away into the dark, each with a small warm yellow flame. Thick cream wax with long drips",
                      "a dark chapel with a black stone vault, seen low and close to the altar", {})
BRIEFS["t_veil2"] = ("a thick curtain of white sea mist hanging between two tall black rocks at the mouth of a harbour, a stone watchtower showing through it only as a faint grey shape",
                     "The mist falls from the sky down to the water in soft upright folds like a heavy white curtain. In front of it, from the left, the carved wooden prow of one longship has stopped on the flat water",
                     "flat dark water on a windless morning, seen low over the water, wide view", {})
RITES |= {"d_shroud2", "d_snuff2", "t_veil2"}
_C = {"clay": True}
BRIEFS.update({
    "d_moth": ("one large emperor moth that has settled on the top of a thick burnt-out candle, seen close from the side",
               "A real night moth: broad rounded powdery wings with a soft scalloped edge, held half raised above its back, each with soft wavy bands and one dark round eye spot, a thick furry body like velvet, a small furry head with a small black eye, two short wide feather-shaped antennae like combs, six thin furry legs standing on the rim of the wax. Long drips of cream wax run down the candle",
               "a stone window sill at night, a last thin thread of smoke rising behind the moth, soft light from the left and deep black shadow on the right", _C),
    "d_banshee": ("a pale mourning woman of about fifty kneeling on the stones at the edge of a dark stream and wringing the water out of a dead soldier's white linen shirt with both hands",
                  "Long loose white hair, a dark grey hooded cloak hanging down her back, a plain smooth grey linen dress with long narrow sleeves, wet cheeks, her eyes on the wet cloth. The old pointed iron helmet of a knight lies on the stones beside her. Everything is medieval, about the year 1350: hand-sewn cloth and leather",
                  "a still dark stream with reeds, bare willows in the mist behind, soft light from the upper left", _C),
    "d_shroud": ("a heavy black burial cloth hanging in the arched stone doorway of a crypt from a rough iron bar, with four arrows caught and held in its folds",
                 "Thick black cloth in deep upright folds with a ragged lower hem, one large silver moth embroidered in the middle of it, the wooden shafts and grey feathers of the arrows standing out of the cloth",
                 "the outer wall of an old stone crypt at evening, big worn stones, dark inside the arch above the bar, one worn stone step in front of the doorway", _C),
    "d_terror": ("an empty bed in an old stone bedroom at night; pale moonlight falls on the stone wall above the bed, and in this light lies one huge soft shadow in the shape of a long clawed hand that reaches down to the pillow",
                 "The shadow is flat and grey-black like a stain on the wall, the joints of the stones run through it. A heavy wooden bed, a crumpled white sheet, the blanket sliding to the floor, a small stool with a short candle that has just gone out and smokes",
                 "an old stone chamber with a stone floor, black corners", _C),
    "t_minnow": ("a lean fisherman of about thirty-five wading knee-deep in clear shallow water and pushing one long wooden fish spear with an iron point down into the water with both hands, seen in profile from a little behind",
                 "Short wet brown hair, natural tanned skin, a calm weathered face with light stubble, a loose sleeveless blue wool tunic that hangs down to the knee, a rope belt. A few small silver minnows dart away from the point of the spear. Everything is medieval, about the year 1350: hand-sewn wool and leather",
                 "a quiet tidal shallow in the morning, a low stone jetty with one old mooring post far behind, pale empty sky", _C),
    "t_ray": ("one giant manta ray seen from straight below, its pale white belly large in the picture, and higher up on the bright surface the dark wooden bottom of one small boat, a pointed oval with its keel, also seen from straight below",
              "White belly with two rows of five short gill slits, a wide mouth between two horn-shaped head fins with one small dark eye beside each, dark edges on both wide pointed wings, one long thin whip tail",
              "clear blue water seen from the sea floor, soft even light from the surface, a swell of white foam round the boat, a few tiny fish", _C),
    "t_veil": ("a thick white bank of sea mist standing in the narrow gap between two black rocks at the mouth of a harbour, soft like smoke and as high as the rocks; the top of a stone watchtower shows in it only as a faint grey shape; in front, from the left, the carved wooden prow of one longship has stopped before it",
               "The mist is bare white paper with a few soft grey swirls, its ragged lower edge hangs just above the water and spills round the feet of the rocks",
               "flat dark water on a windless morning, wet black rock walls left and right", _C),
})
RITES |= {"d_shroud", "d_terror", "t_veil"}
ALTS.update({
    "d_digger": ("leaning back with his whole weight and pulling a dead knight up out of an open grave: his right hand holds the raised right hand of the knight, his left hand holds the upright wooden handle of his spade like an anchor; the knight stands waist-deep in the pit and leans his left hand on the edge",
                 "a graveyard at night, clods of earth sliding into the black grave, smooth leaning headstones and bare black trees behind, warm orange torchlight from the left against the cold blue-violet night", _C),
    "d_banshee": ("wading through a river at night, leaning forward and hauling a huge soaked red war cloak out of the current over her shoulder, both fists closed on the red cloth in front of her shoulder, the cloth trailing behind her in a long diagonal",
                  "a wide dark river under an empty black-blue sky, water breaking white round her skirt, cold blue light on her face from the right against the orange glow of a burning village far away on the left horizon", _C),
    "t_ray": ("bursting out of the sea towards us with both wide wings spread, its wide toothless mouth open between two horn-shaped head fins, sheets of water pouring off its wings; below it a small medieval fishing boat with one mast is thrown aside by the wave",
              "a stormy sea late in the day, cold blue-green waves and grey storm clouds, warm orange light from the left on the wet skin", _C),
    "t_siren": ("kneeling on one knee on the top of a black sea rock and playing a small wooden lyre that rests on her raised knee, one hand holding its frame and the fingers of the other hand on the strings, her back straight, her eyes open and looking down at the sea",
                "a wave breaking white behind the rock, the wind throwing her hair and her grey cloak to the left, cold blue-green sea against a copper evening sky, warm light along her hair", _C),
})
ALT_WHO.update({"d_digger": "an old gravedigger with a long white beard in a purple wool hood and shoulder cape, looking down at the knight",
                "d_banshee": "a pale mourning woman of about fifty with long loose white hair",
                "t_siren": "a red-haired woman of about thirty-five with three small sea shells in her long wet hair"})
ALT_LOOK.update({"d_digger": "The gravedigger wears a plain grey wool robe to the knee with a rope belt and soft plain boots. The knight wears a rusty round iron helmet and a shirt of rusty iron rings; we see him from behind. Everything is medieval, about the year 1350",
                 "d_banshee": "A plain smooth grey linen dress with long narrow sleeves and a rope belt, clean pale skin, wet cheeks. Everything is medieval, about the year 1350",
                 "t_ray": "White belly with two rows of five short gill slits, blue-black back, dark tips on both wide pointed wings, one small round eye beside each head fin, one long thin whip tail that hangs down to the water",
                 "t_siren": "A high-necked plain blue-grey linen dress with long sleeves, a wide leather belt, a long skirt and a short grey cloak. Everything is medieval, about the year 1350"})

_G3 = {
    "c_sprite": ("a woman of about thirty with brown skin and short dark curls, a lamp lighter standing on a wooden ladder against a high stone wall: one hand is closed round a rung above her head, the other hand holds a thin wooden stick with a small flame at its end to the coals in an iron fire basket on the wall",
                 "A red wool tunic belted over grey hose, a short grey cloak hanging straight down her back, soft flat leather boots; a calm face, her eyes on the basket",
                 "the outer wall of a stone watch tower high above a small old town at dusk, its roofs far below; the only fire is the small fire in the basket", dict(clay=True)),
    "c_scorch": ("an old dented iron knight's helmet lying on its side in tall dry grass, empty, a thin line of smoke rising out of its opening; one narrow burnt black track with glowing red edges runs straight through the grass from the lower left corner up to the helmet and ends there",
                 "Dark battered iron, a leather chin strap glowing at its end, every blade of dry grass drawn",
                 "a dry meadow in low evening light seen from above, long shadows, the grass on both sides of the track pale and unburnt", {}),
    "c_drums": ("a heavy wooden wagon loaded with three huge round war drums in a row, their pale stretched hides facing us, each drum as tall as a man, seen from low beside the front wheel",
                "Dark wooden drum bodies laced with thick zigzag ropes, pale worn hides with a dark beaten patch in the middle, torn strips of red cloth tied to the rims and blowing in the wind, a spoked wooden wheel",
                "the crest of a bare hill at dusk under a wide red sky; far below in the valley a long line of tiny torch lights, an army on the march", dict(clay=True)),
    "c_thrower": ("a huge bald man of about fifty with a long thick black beard, turning like a hammer thrower: both fists together hold the end of an iron chain in front of his hips, and at the other end of the chain a round clay pot full of burning pitch swings low",
                  "A sleeveless brown leather tunic with a belt, wide dark wool trousers, soft flat leather boots, a short dark cloak; a calm serious face with the mouth closed, his eyes on the field beyond the wall",
                  "the plank walk behind a wall of pointed wooden stakes at dusk; fire and smoke come only out of the pot", dict(clay=True)),
    "c_volley": ("a flight of burning arrows seen from the air just behind them, diving down at a tall wooden siege tower on wheels that stands alone on a dark plain far below",
                 "Long wooden arrows with grey feathers at the back end and burning heads wrapped in cloth, each with a thin line of smoke; the front of the tower is covered with hides, its top floor breaks and leans over, flames where arrows have hit",
                 "a wet flat plain at night seen steeply from above, puddles that mirror the fire, large black shadows", dict(clay=True)),
    "s_flock": ("a common starling standing on top of a weathered wooden fence post, its body turned to the right and its head turned back to the left towards its flock",
                "Glossy black feathers sprinkled with small pale spots, a long thin straight pointed bill, a short square tail, two thin legs with the toes gripping the wood",
                "the edge of a ploughed field in the evening; far behind on the left hundreds of tiny black starlings pour up out of bare winter trees in one thick dark twisting stream across the sky like smoke; low yellow light on the horizon", dict(clay=True)),
}
BRIEFS.update(_G3)
BRIEFS["c_volleyb"] = _G3["c_volley"][:3] + ({},)
RITES = set(RITES) | {"c_volleyb"}
ALT_WHO["ch_vael"] = "a fire mage of about forty, a man with short red-brown hair, a short beard and a broken nose"
ALT_LOOK["ch_vael"] = "A long brown wool cloak blown out behind him, a leather smith's apron over a rust-red wool tunic, soft flat leather boots; a calm face with the mouth closed, his eyes on the flame"
ALTS["ch_vael"] = ("coming down the stone steps of a town gate with a long stride and swinging a long burning torch pole low across his body with both fists, its flame lighting the cloth-wrapped tips of the spears that stand upright in a row in front of him",
                   "the wide steps of a town gate with old green bronze doors at night, orange firelight from below against a deep blue sky, violet smoke", dict(clay=True))
ALT_FX["ch_vael"] = "the fire jumping from the torch to the spear tips"
ALT_WHO["s_griffin"] = "a griffin, the head and wings of a golden eagle on the body of a lion"
ALT_LOOK["s_griffin"] = "Dark brown feathers with a golden neck that turn into short tawny lion fur behind the shoulders, wet from the rain"
ALTS["s_griffin"] = ("landing on the ridge of a castle roof in a thunderstorm: two scaly yellow eagle feet with long talons grip the ridge in front, two furry hind legs with round lion paws stand on the ridge behind them, both wings raised, the head low with the beak closed, the long lion tail with its dark tuft swinging out",
                     "a steep castle roof of grey tiles in heavy rain, a slate-blue storm sky with one fork of lightning behind a far tower; warm orange torchlight from the yard below on its chest, beak and front legs", dict(clay=True, photos=["eagle/head_1"]))
ALT_FX["s_griffin"] = "loosened roof tiles sliding down under its claws"
ALT_WHO["ch_ravik"] = "a strong man of about thirty-five with dark brown skin and a shaved head"
ALT_LOOK["ch_ravik"] = "A sleeveless quilted linen jerkin laced at the front over a linen shirt with rolled sleeves, leather bracers, strips of linen wrapped round his fists, wide wool trousers and soft leather boots; a calm face with the mouth closed, his eyes on the shield"
ALTS["ch_ravik"] = ("driving one fist straight into a round oak shield on a wooden post in a long low lunge seen from the side, the other fist drawn back at his hip; the shield splits down the middle",
                    "the training yard of a castle in heavy rain at night, wet cobbles, timber galleries behind; two more posts with broken smoking shields behind him; cold blue-white light from the strike against warm orange torchlight along his back", dict(clay=True))
ALT_FX["ch_ravik"] = "one jagged bolt of lightning running from his knuckles along the crack in the shield"

ALT_WHO["ch_vael"] = "a fire mage of about forty, a man with short red-brown hair and a short beard"
ALT_LOOK["ch_vael"] = "A long brown wool cloak blown out behind him, a plain leather apron over a loose rust-red linen tunic laced at the neck, wide sleeves, soft high leather boots; clean skin, a calm face with the mouth closed, his eyes on the flame"
ALTS["ch_vael"] = ("coming down the stone steps of a town gate with a long stride, both fists closed round a long wooden pole with a burning torch head at its low end, which he holds to a row of spears standing upright in front of him; each spear has a leaf-shaped steel blade with a strip of tarred cloth tied under it, and the first strips of cloth already burn",
                   "the wide steps of a town gate with old green bronze doors at night, orange firelight from below against a deep blue sky, violet smoke", dict(clay=True))
ALT_FX["ch_vael"] = "the fire passing from the torch to the cloth on the spears"
ALT_WHO["s_griffin"] = "a griffin: its front half is a golden eagle with a smooth feathered head, a hooked yellow beak and two scaly yellow eagle feet with long talons, its back half is a lion with short tawny fur, two furry hind legs that end in big soft round lion paws and a long tail with a dark tuft"
ALT_LOOK["s_griffin"] = "Dark brown wing feathers, golden feathers on head and neck, the lion half plain sandy yellow fur, wet from the rain"
ALTS["s_griffin"] = ("landing on the ridge of a castle roof in a thunderstorm, both wings raised, all four feet on the ridge, the head low with the beak closed",
                     "a steep castle roof of grey tiles in heavy rain, a slate-blue storm sky with one fork of lightning behind a far tower; warm orange torchlight from the yard below on its chest, beak and front legs", dict(clay=True, photos=["eagle/head_1"]))

BRIEFS["c_scorchb"] = ("an old dented iron helmet with an open face and a pointed top lying on its side in tall dry grass, empty and dark inside, a thin line of smoke rising out of it; one narrow burnt black track with glowing red edges runs straight through the grass from the lower left corner up to the helmet and ends there",
                       "Dark battered iron with a rolled rim, a leather chin strap glowing at its end, every blade of dry grass drawn, grass standing around and in front of the helmet",
                       "a dry meadow in low evening light seen from above, long shadows, the grass on both sides of the track pale and unburnt", dict(clay=True))
RITES = set(RITES) | {"c_scorchb"}

_WON = {
    "ch_hollin": "g_hollin2",
    "ch_marga": "r_marga2",
    "g_bark": "g_bark2",
    "g_bear": "g_bear2",
    "g_surge": "g_surgeB",
    "r_forge": "r_forge3",
    "r_quake": "r_quake3",
    "d_snuff": "d_snuff2",
    "c_volley": "c_volleyb"
}
for _k, _v in _WON.items():
    BRIEFS[_k] = BRIEFS[_v]
for _d, _old in ((BRIEFS, ["r_forgeB", "g_surgeB", "g_miteB", "r_mendB", "g_hollinB", "g_barkB", "r_brokkB", "g_shepherdB", "r_giantB", "r_forge2", "r_marga2", "g_hollin2", "g_bark2", "g_bear2", "g_seedfall2", "r_quake2", "r_quake3", "r_forge3", "g_bark3", "d_moth2", "t_ray2", "d_shroud2", "d_snuff2", "t_veil2", "c_volleyb", "c_scorchb"]), (ALTS, ["r_brokkB", "g_shepherdB", "r_giantB", "t_ray2"])):
    for _k in _old:
        _d.pop(_k, None)
_R8 = {
    "c_bellows": "a huge old warty toad sitting on the stone floor of a forge, the whole animal from its nose to its rump, its throat blown up into one great smooth round sac that glows dull orange like coals from inside, its wide mouth closed. Brown bumpy skin, golden eyes with flat dark pupils, one flat round eardrum behind the eye. Each front foot has four plain toes, the hind legs are folded at its sides and end in long feet with five toes, all feet flat on the flagstones. Behind the toad a low stone forge with a bed of glowing coals, an iron hammer lying on the stone block, a little smoke. Seen from the side at an angle, a little from above. Realistic black ink drawing with pen and brush on warm cream paper, like a page of an old storybook: deep black brush shadows, very fine hatching in the lights, true adult proportions, cloth drawn fold by fold, one muted wash of burnt vermilion, everything else ink and bare paper. The drawing fades out into empty cream paper on all four sides. Medieval world, about the year 1350.",
    "ch_vael": "a master of the kilns, a man of about forty with short rough red-brown hair, a short beard and one thin pale old scar on his cheek, standing in front of his kiln, seen from the knees up. One open hand is held out with the palm up, four fingers side by side and the thumb apart, and a small flame floats just above the palm. His other hand is closed around a long straight iron poker that stands on the floor in front of him. He wears a knee-length brown wool tunic with a plain round neck, a long leather smith's apron tied with cords, and a grey wool cloak with its hood lying on his shoulders, fastened with a round bronze pin. A calm face with the mouth closed. Behind him a round brick kiln with a glowing mouth, a shelf with plain clay jars, a stack of bricks, a few sparks. Image 1 is a grey clay model: keep its exact pose, camera angle, proportions, place in the frame and the number of fingers, legs and toes. Image 2 shows the face and the hair of the same man: keep them. Realistic black ink drawing with pen and brush on warm cream paper, like a page of an old storybook: deep black brush shadows, very fine hatching in the lights, true adult proportions, cloth drawn fold by fold, one muted wash of burnt vermilion, everything else ink and bare paper. The drawing fades out into empty cream paper on all four sides. Medieval world, about the year 1350.",
    "d_bargain": "a pair of big old iron scales standing at night on the edge of an open grave: a human skull lies in the left pan and pulls it down, a heap of old gold coins lies in the right pan and is lighter. Each pan hangs on three thin chains from the end of the iron beam. The heavy stone lid of the grave has been pushed aside and carries the scales; in front of it the grave is open, deep and black, thin grass grows around the old stone border. A lonely hill with one bare tree far away under a dark sky with a pale moon behind clouds. Image 1 is a grey clay model: keep its exact camera angle and the place and shape of everything in it. Realistic black ink drawing with pen and brush on warm cream paper, like a page of an old storybook: deep black brush shadows, very fine hatching in the lights, true adult proportions, cloth drawn fold by fold, one muted wash of dusty violet, everything else ink and bare paper. The drawing fades out into empty cream paper on all four sides. Medieval world, about the year 1350.",
    "t_maelstrom": "a gigantic whirlpool lying flat in a dark stormy sea, seen from high above at an angle: one wide oval funnel of heavy water, rings of white foam running round and round it down to a black hole in the middle. On its far rim a small medieval cog, a ship with a round hull of overlapping planks, one mast, one large torn square sail and a small wooden castle at the stern, tips bow first down the inner slope. Long lines of foam, spray blown off the rim, the whole sea turning towards the hole. Image 1 is a grey model: keep its exact camera angle and the place and shape of the funnel and the ship. Realistic black ink drawing with pen and brush on warm cream paper, like a page of an old storybook: deep black brush shadows, very fine hatching in the lights, true adult proportions, cloth drawn fold by fold, one muted wash of deep sea blue, everything else ink and bare paper. The drawing fades out into empty cream paper on all four sides. Medieval world, about the year 1350.",
    "c_drake_alt": "a dark red dragon climbing steeply through the sky with its rider, a lancer. The rider is a lean man of about forty with a short brown beard and a clear calm face, in a brown hooded cloak that blows back from his shoulders, an iron breastplate over a grey wool tunic and leather boots; he sits on a leather saddle at the base of the dragon's neck with his boot in a stirrup, his right fist closed around one long straight wooden lance with an iron point, his left fist holding one leather rein that runs to the bridle on the dragon's jaw. The dragon has pebbled lizard skin, two horns swept back, two big leather wings of the same size, one on each side, and short strong legs folded under its body, every foot with four toes and one curved claw on each toe. A stream of fire pours forward from its open jaws. A burning valley far below at sunset, smoke and sparks. Image 1 is a grey clay model: keep its exact pose, camera angle, proportions, place in the frame and the number of fingers, legs and toes. Image 2 shows the same dragon and the same man: keep the colour of the dragon, its skin and horns, and the face and the cloak of the man. Ink drawing with pen and brush like the best fantasy card art, painted in rich full colour with inks and gouache right up to every edge of the picture: solid black shadows, varied line weight, true adult proportions, a real face drawn from life, a strong diagonal action seen from a low camera, red and orange fire against a deep blue evening sky, deep darks between them. Medieval world.",
    "t_newt_alt": "a strong woman of about thirty with long black wet hair and brown skin, wading through foaming surf, her whole body leaning forward, one arm stretched far out with an open hand that shows the sea where to go, four fingers together and the thumb apart; a gigantic wave rises behind her and curls over her head along the line of her arm. Her other arm swings back with the hand closed. She wears a loose dark blue wool tunic with wide sleeves over a grey linen shirt and a cloth belt, her hair streams back in the wind, a calm determined face with the mouth closed. Below the knees her legs are hidden in thick white foam. The open sea at sunset, low orange light shining through the green water of the wave, spray flying. Image 1 is a grey clay model: keep its exact pose, camera angle, proportions, place in the frame and the number of fingers, legs and toes. Image 2 shows the same woman: keep her face, hair, skin and clothes. Ink drawing with pen and brush like the best fantasy card art, painted in rich full colour with inks and gouache right up to every edge of the picture: solid black shadows, varied line weight, true adult proportions, a real face drawn from life, a strong diagonal action seen from a low camera, warm orange light against deep blue-green shadows, deep darks between them. Medieval world."
}
for _k, _t in _R8.items():
    _d, _n = (ALTS, _k[:-4]) if _k.endswith("_alt") else (BRIEFS, _k)
    _d[_n] = (_t, *_d[_n][1:])

from ink_wave import RITES_2, WAVE, WAVE_ALT, WAVE_WHO
BRIEFS.update(WAVE)
ALTS.update(WAVE_ALT)
ALT_WHO.update(WAVE_WHO)
RITES = set(RITES) | RITES_2

from ink_people import PEOPLE
BRIEFS.update(PEOPLE)

from ink_shop import SHOP
UI.update(SHOP)

from ink_races import RACES, RACE_ALT, RACE_FX, RACE_LOOK, RACE_WHO
BRIEFS.update(RACES)
ALTS.update(RACE_ALT)
ALT_WHO.update(RACE_WHO)
ALT_LOOK.update(RACE_LOOK)
ALT_FX.update(RACE_FX)

from ink_moves import BEASTS, MOVES, SPELLS
for _k, _m in MOVES.items():
    _b = BRIEFS[_k]
    _w = RACE_WHO[_k] if _k in RACES else _b[0].split(", seen ")[0].split(" kneeling on")[0].split(" floating in")[0]
    BRIEFS[_k] = (f"{_w}, {_m}", *_b[1:])
for _k, _m in BEASTS.items():
    BRIEFS[_k] = (_m, "Drawn from life, true to the real animal", BRIEFS[_k][2].replace("{R}", "").strip(" ,") or "open land", {"photos": BRIEFS[_k][3].get("photos", [])})
for _k, _m in SPELLS.items():
    BRIEFS[_k] = (*_m, {})
