# Llavisé — story stream: STATUS for the successor

**28 December 2026: the player said yes** to the whole proposal («sí, aunque luego añadiremos más cosas»), so every
recommendation of 10.1 stands, and `llavise/STORY.md` is now the new bible. Phase 2 is under way, in this order:
the thirteen existing scripts, the Alameda (`ch03b`), then the other new chapters and the encounters.

**Chapters 8 to 12, the epilogue, and the new 8b, 10b and 10c are written** (branch `llavise-historia-b`): ink, compiled
json, codex and the strings of their chapter scripts. **ch08b is built and plays** (29 December, branch
`llavise-caridad`, see the end of 6.3). **ch10c is built and plays** (29 December, branch `llavise-estacion`, see the end of 6.5).
What is still to be built, as far as that branch knows: the level and script of ch10b (`CH10B.md` in this folder) and the hooks of the
encounters (`HOOKS_B.md`). `js/codex.js` does not import `ch10b.js` there yet. New since section 6: the flag `albaran` (ch10
`carcel`, read in ch10b) and a third value of `tren`, `"carmen"`. Section 1 describes the files as they were before this.


Written by the script helper on 2026-12-28, just before the project moved from the cloud container to the
player's own PCs. Everything a new writer needs is in this file; nothing else of mine exists outside the
repository. Read it together with `llavise/STORY.md` (the OLD bible, see section 1).

Contents: 1 state of the files · 2 the request and the decisions · 3 audit against the novel · 4 the new
lore and spine · 5 "was → becomes" (cast, incident, chapters, revelations, with line pointers) · 6 new
chapters · 7 encounters per district · 8 length budget, numbering and code cost · 9 written andaluz ·
10 open decisions and leftovers from the earlier passes · 11 how to work and check.

---------------------------------------------------------------------------------------------------------

## 1. State of the files (exact)

**Nothing has been rewritten towards the new spine.** `llavise/STORY.md`, the thirteen ink files
(`llavise/story/ch01.ink` … `ch12.ink`, `ch12b.ink`), their compiled `.json`, the codex (`llavise/js/codex/*.js`)
and every string in `llavise/js/chapters/*.js` are still the OLD story (the one the player called "demasiado
parecida a Neverwhere"). They are internally consistent and shippable as the old story:

- `node tools/build_story.mjs` (run inside `llavise/`) ends with `2263 spoken lines, about 31492 words`, no errors.
- `chk.sh` printed `modules checked`.
- Last commit that contains my work: `6a1f584` ("…second script pass"). My two finished passes are in it:
  pass 1 (only sevillanos speak sevillano; continuity), pass 2 (Puerta Real key, the `truth` wish thinned in
  ch08, duplicate names, small contradictions, interface spelling). Nothing of mine is uncommitted.

So: **old canon = every file in the repository. New canon = this document only.** Phase 2 (rewriting the
bible, the ink, the codex and the strings, and writing the new chapters) has not started.

The only place in the repository that names the novel is the credits list in
`llavise/js/chapters/ch12b.js` line 83 (`['«Neverwhere»', 'Neil Gaiman · la idea de una ciudá debajo de la
ciudá']`); `README.md` and `STORY.md` do not mention it. Decide with the player whether that credit stays
as an honest "inspired by" line once the story is its own (my advice: keep a thanks, reworded, see 10).

No partial files, no scripts worth keeping (my helpers were ten-line Python replacers: a dict of
`(old, new)` pairs per ink file, each asserted to occur exactly once before writing; rebuild with
`node tools/build_story.mjs`). Recreate that pattern rather than hand-editing: other people edit the same
chapter scripts, and an exact-count assertion is what kept my edits from landing on changed text.

---------------------------------------------------------------------------------------------------------

## 2. The request, in the player's words, and the decisions since

Player (Spanish, to the coordinator), in order:

1. "si hay un turista, no puede hablar en andaluz, busca otras cosas como esa que no tengan sentimientos
   y cambialas" (read as "que no tengan sentido") → pass 1, done (rule: **only sevillanos speak
   sevillano**).
2. "la historia: en general mola, pero es demasiado parecida a neverwhere, haz que no sea un plagio."
   (History: the player originally asked for a story "similar to the plot and world of Neverwhere"; it was
   built that way; now it must stand as its own work.)
3. "el cocodrilo y demás también me han gustado mucho." → the Lagarto and every figure taken from Seville's
   own legends stay **in voice and character as they are**, and get more scenes and more say in the plot
   (the roles the borrowed figures had).
4. "añade más cosas así, como Hércules en la alameda de Hércules y haz la historia más larga." → more
   chapters (four to six), more legend figures, each met in the real place that bears its name or story.
5. **The lore, given by the player and therefore canon:** "el lore es que todas las ciudades tienen su
   ciudad de abajo, y los habitantes, que se creen muertos en las ciudades de arriba, viajan de una a otra.
   por eso, puedes añadir personajes históricos o recientes de la historia de sevilla o de otras partes."

Coordinator's brief (what must stay): a hidden Seville under Seville; Espe the locksmith and lock-picking as
her way through the world; Maese Pérez as a main character; the Inquisition (the Office) as the police-like
authority in red sotanas with roperas; the cuélebre under Sierpes, from Asturias, who grants wishes; the
beggars of above as gatekeepers of below; the thirteen gates and their keys; **the districts and chapter
order as built (levels, set pieces, mechanics, cast models)**; everything spoken in written andaluz; the
eccentric cast mixing eras; the humour.

What must go: everything a reader of Gaiman's novel would recognise as his, renamed or not (list in section
3), including the structure if our chapters walk his plot beat for beat.

Coordinator's reading of the lore: (1) every city has its Below; (2) its people are those the city above
**takes for dead** ("dados por muertos"; the other reading, "who believe themselves dead", may be used as a
wrinkle for a character or two, not as the rule); (3) they travel between cities' Belows; (4) so the
historical dead, of Seville or elsewhere, can turn up. Suggested and adopted: an opening in which Seville
above takes Espe for dead (her death notice on her door, the neighbours at her wake, the flat sealed).

**Care with real people (coordinator's rule, binding):** nobody living, ever. The long dead: freely, true to
the public record. The recently dead (roughly the last seventy years): only brief, affectionate cameos
consistent with their public image, nothing demeaning, no invented private matters, never villains or butts
of the joke; no private individuals at all. If in doubt, an unnamed figure a Sevillian would recognise by a
gesture is better than a named one.

Technical constraints that still hold: keep knot names, tags and variables wherever possible; in `.js` only
exact targeted string edits (never rewrite a file; no git checkout/stash/reset; no commit: the coordinator
commits); do not touch `js/ui.js`, `css/`, `js/audio.js`, `js/lock.js`, `js/districts/`, `js/people.js`,
`js/chars.js` (report instead); character ids stay, display names may change. Map data covers longitude
−6.0120 to −5.9780, latitude 37.3740 to 37.4060: every new place must lie inside (all of mine do; Santa
Justa station and Itálica do not, so they are not used).

For new chapters the writer delivers ink plus a beat outline naming the points and actors expected; level
and chapter-script builders work from that. For encounters in existing chapters the writer delivers the ink
knot and the hook it needs (who stands where, label, knot) and does not edit the chapter script.

---------------------------------------------------------------------------------------------------------

## 3. Audit against the novel, element by element

Closeness: **A** = the same device, a reader of the novel recognises it at once; **B** = recognisable
family resemblance; **C** = genre furniture or Seville's own, defensible as it stands. Line numbers are of
the ink as committed in `6a1f584`.

| # | Element of the novel | Where ours has it | Closeness | Verdict |
|---|---|---|---|---|
| 1 | An ordinary person stops to help a hurt girl in the street and, for that kindness, falls out of the upper world | ch01: Madeja bleeding against the wall (`ch01.ink` 70–71 «que estás sangrando… A mí no me ven. Y a ti tampoco te van a ver, si te quedas»; 91 «sangre fresca en el escalón»); `ch01.js` 54 spawns her with `pose: 'down'`; `ch02.ink` 20 «Apertura de urgencia, nocturna, con herida» | **A** | Goes. New incident in section 4.2 |
| 2 | She becomes unseen and unremembered above: home let to others, vehicle taken, people look through her, phone dead | all of ch02 (the flat with another lock, moto towed, neighbours, `ch02.ink` 219 «Menos mal que no me ve nadie»; `ch03.ink` 211 «No me ve nadie, Madeja. Mi casa tiene otra cerradura…»; `ch03.ink` 304; `ch08.ink` 323 «Bastante me han borrao ya Arriba») and the epilogue's `fin_visto` variants | **A** | Goes as *erasure*. Becomes "Seville has given her up for dead" (same level, same beats, other meaning: section 5.3, ch02) |
| 3 | The girl: last of a noble family all murdered, with the family gift of opening doors, hunting whoever ordered it | Madeja Llavisé: bible "What really happened"; `ch06` Registro «siete renglones tachaos»; `ch08.ink` 137, 347; `ch12.ink` 86 «Usté mandó matar a mi madre» | **A** | Goes. The Llavisés were *banished through their own gates*, not killed; Madeja wants them home |
| 4 | A pair of ageless hired killers, one who talks in flourishes and one brute | El Amolao and el Chiflo, the two knife-grinders (talker with a fine word wrong; mute who whistles) | **A** in function, **C** in matter (the afilador and his chiflo are pure Seville street) | Keep the two men, their trade, voices and comedy; change what they *are*: informers (soplones), not killers. Nobody is knifed by them on screen or off |
| 5 | A courteous higher being whom the heroes trust, who turns out to have ordered the murders, has steered the whole quest, and needs the girl to open one last door for him | Fray Lucero: `ch04` cédula scene, `ch08.ink` 155 «Una muchacha herida contra un muro es una razón», `ch10.ink` 363 «Tráigase a la que abre. La niña, de reclamo», ch12 | **A** | Goes as a twist. The Office is the declared adversary from its first scene; it did not place the call, did not stage anything, is never trusted. It still wants the thirteenth gate, openly and for a reason of its own (section 4.1) |
| 6 | "Who hired the killers / who made the call" as the mystery, answered late | the `truth` wish (`ch10.ink` 302–363, `ch11.ink` 23, `ch12b.ink` 45) | **A/B** | The question stays (it is a good wish) but the answer changes: **Maese Pérez called**, through the organ pipes (section 4.3) |
| 7 | A legendary bodyguard hired at the market who has her own hunt and betrays the party | La Giganta (the Giraldillo): hired through the Lagarto at El Jueves (`ch03.ink` 254–269), turns at the Baños (`ch05.ink` 324 «El Lagarto pagó hasta esta puerta»), `ch07.ink` 23 | **B** | Keep the Giganta (she is the weather vane of the Giralda: ours). Remove hire and betrayal: she follows the draught of every door Espe opens, and when she turns she is *signalling the wind*, which she says beforehand |
| 8 | A trickster lord who deals only in favours owed, with his life hidden elsewhere | El Lagarto «un favorcito por un favorcito» (`ch03.ink` 254, 269; `ch11.ink` 134; `ch12.ink` 58) | **B** | Keep the crocodile, his voice, tears and third person (the player loves him). Replace the *favour economy*: he is the oldest stranded ambassador (the Sultan's gift of 1260) and deals in what embassies deal in: safe-conducts, asylum, protocol, and the answer he never dared take home |
| 9 | The travelling market under truce, where no one may harm another | El Jueves as hub (ch03) | **C/B** | El Jueves is a real weekly market in calle Feria since the thirteenth century, fixed, with no truce. Keep; make sure no line speaks of a truce or of the market "moving" (none: a search for «tregua» in the ink finds nothing) |
| 10 | A dark crossing that takes one of the party | not found in ours (ch04 Calle de la Muerte is a stealth street with Susona's skull) | **C** | Nothing to remove. Do not add one |
| 11 | An ordeal that a religious order sets for a key it keeps | ch06 has the convent's turn and the sacristan; no ordeal of the self | **C** | Keep as is. The new Caridad chapter must *not* become an ordeal for a key (it gives a paper, by a puzzle and a theft) |
| 12 | The beast in the labyrinth that must be killed | the Cuélebre is talked to, granted and freed, never fought | **C** | Keep. He is ours and Asturias's |
| 13 | Return above, hollow restored life, choice to go back below through a door drawn on a wall | shut ending + `ch12b.ink` («No vengo a quedarme», `ojo` «Estoy diciendo adiós»), `adios_arriba` in ch12 | **A/B** | Recast: Espe does not abandon Above. She is a locksmith of both cities («Abro y, si hace falta, cierro»), comes and goes by trade; no farewell to the upper world, no "I don't belong here" |
| 14 | Place names taken literally as the engine of the world | bible rule 1 "Names are literal"; some invented puns | **B** | Rule replaced by: **Seville's own legends are residents** (each one where its street, statue, tile or saying is). A legend that already explains a name (Sierpes, Susona, Cabeza del Rey Don Pedro, Hombre de Piedra) is ours by right; no new invented pun on a name |
| 15 | The bottle/label of "what was taken from her" and the offer to give her old life back | Paqui's label «contiene: un nombre, un portal, una moto, la gente que la conoce»; `ch08` offer (mother's photo «cuenta dos») | **B** | Re-read under the lore: what the Office holds is her *entry* (who is written is believed dead); the offer becomes a bureaucratic one: «se la da por viva» in exchange for her hand at the thirteenth gate |
| 16 | A city under the city, reached by those who fall through the cracks | premise | **C** | Now the player's own lore, with a different rule (taken for dead; travel between cities). The phrase "fall through the cracks" and the idea "the forgotten/homeless are the underside" must not be the rule. Beggars are *gatekeepers by office* (Monipodio's brotherhood), alive, seen, and on a payroll of alms |
| 17 | Narration and tone: urbane fairy-tale menace | ours is spoken andaluz, guild humour, receipts, call-out rates | **C** | Ours already. Keep leaning on trade talk and paperwork |

Things checked and judged safe as they are: tolls paid in intangible things (voice, first lock, sleep,
coffee): folk-tale stock, keep; stealth by lantern light; the Head of King Don Pedro; the Niño; the Vieja
del Candil; Maese Pérez and the Mass (Bécquer, public domain, and the heart of ours).

---------------------------------------------------------------------------------------------------------

## 4. The new lore and the new spine

Status of everything in sections 4 to 8: **designed, not written into any file, not yet shown to the
player.** The coordinator saw none of it before the handover either: treat it as a proposal that follows
the brief, and take the short Spanish summary (in the hand-back report) to the player before Phase 2.

### 4.1 The world, as rules for the bible (replaces "The world" intro and rule 1 of `STORY.md`)

1. **Every city has its city Below** («su ciudá de abajo»). Seville's is Sevilla de Abajo. There is a Cádiz
   de Abajo, a Córdoba, a Madrid, a Lisboa, an Oviedo, a Fez, a London de Abajo.
2. **Nobody dies: Above gives you up for dead, and you go on living Below.** «Dar por muerto» is the
   passport. It covers people (the buried, the drowned, the exiled, those who never came back, those turned
   into a street, a statue or a saying) and also things: abolished institutions, dead trades (knife-grinders,
   water-sellers, night watchmen), the gates pulled down in the 1860s, the lagoon that was drained, the arm of
   the river that was buried. What is given up for *lost* comes down too (Paqui's stall, the Cuélebre's
   hoard). Below keeps everything Above lost (the wall, the gates, the lagoon, the castle, the bridge of
   boats, the aqueduct). What still stands Above stands Below as well, older (do not make a hard rule of
   "what Above has, Below lacks": the built levels of the Giralda, Santa Inés and the Arenal contradict it).
3. **The people of Below travel from one city's Below to another's.** The roads leave Seville by the
   **twelve gates of the old wall**; each gate is the road its name says (Córdoba, Carmona, Jerez, Triana and
   Portugal, the Macarena and the north, the Arenal and the sea…). That is why Sevilla de Abajo is full of
   people who are not from Seville and never died here, and why historical figures of any city may be met.
4. **Nobody opens a gate Below: a Llavisé shuts it, and the day opens it.** The Llavisés shut the gates
   when the river rose and cried «¡Ya avisé!»; at dawn, with the bells, the gates stood open again. This
   keeps the bible's "A Llavisé shuts. She cannot open" and makes an *opener* something Below has never had.
5. **It is always the eve** (unchanged rule 2), and now it has a cause and a cost: no dawn, so no gate has
   reopened since that Nochebuena. Everybody who was passing through is still here.
6. **To be seen is to be judged** (unchanged rule 3). The Office rules by light and by file.
7. **Above does not look at its dead.** Somebody given up for dead who walks Above is an *ánima*: people
   feel a chill, cross themselves, look away, leave a plate or a candle, and talk about her in the past
   tense with great affection. To be believed alive again somebody has to look you in the face and say your
   name as of a living person. (This replaces the novel's "unseen and forgotten": Espe is not forgotten,
   she is *mourned*, loudly and wrongly, which is funnier and is ours.)
8. **Seville's own legends are residents** (replaces "Names are literal"). Each lives where its street,
   statue, tile or saying is. A legend that already explains a name is ours by right (Sierpes, Susona, la
   Cabeza del Rey Don Pedro, el Hombre de Piedra, «lagarto, lagarto»). No new invented pun on a place name.
   El Jueves "is Thursday" survives as a consequence of rule 5 (the eve fell on a Thursday and never ended).
9. The beggars of Above are the Porteros (unchanged): alive, a guild with tolls and rules, heirs of
   Monipodio's brotherhood, written in nobody's book, which is why the Office has no power over them.

### 4.2 The spine in ten lines

1. Every city has a city Below, where whoever the city above gives up for dead goes on living, and the
   people of Below travel from one to another. Seville's roads leave by the twelve gates of its old wall; a
   thirteenth, the Puerta Real, opens upward.
2. The Llavisés kept the gates: they shut them when the river rose and cried «¡Ya avisé!»; dawn opened them.
3. The Holy Office, given up for dead Above in 1834, came down an authority without a kingdom and made
   itself the border police. On a Nochebuena of flood it decreed a curfew «por su seguridá» until the Misa
   del Gallo should end, and then stopped the Mass: Maese Pérez was lifted from the organ, the bells were
   wrapped. Since then it is always the eve and the twelve gates have never reopened.
4. The Llavisés cried their warning against the Office and were **put out through their own gates**, one
   by one, their keys left half-turned in the locks, hidden or seized. A child was left behind: Madeja.
5. The Office wants what its own law forbids everybody else: to go back up and be believed. For the Puerta
   Real («Dios abrirá, rey entrará») it needs the ring of keys, a king (Don Pedro's head, in custody) and a
   hand that can open what has no keyhole. Below has no such hand.
6. Maese Pérez, who hears every street through the pipes, calls locksmiths of Above through them one August
   night until one answers: Espe Bravo, 24 hours. «Una puerta que no abre. Se paga en mano.»
7. The job is a lock-out: a girl who can only shut has shut herself out of a postern in the Callejón del
   Agua. Espe opens it. Two knife-grinders, informers of the Office, see her open. By morning the Office has
   written her down, and Seville has given her up for dead: death notice on her portal, the neighbours at
   her wake, crape on her door, her moto towed as «la de la difunta».
8. She goes down to get herself struck off and to collect on an invoice, and stays because a city where
   every gate is stuck is the job of a locksmith's life. With Madeja she gathers the ring, gate by gate and
   legend by legend, with the Office openly after her and openly offering her work.
9. On the way she learns who built the city and who walled it (the Alameda), what lies outside the wall
   (the Macarena), what the Office is (the Castle), who says when somebody is dead (the Caridad), where the
   roads go (the station) and who her people are (Monipodio's patio).
10. At the Puerta Real she chooses. **Open**: return is possible for everybody, the Office included, which
    walks up into a city that no longer fears it. **Lock and warn**: the Office is denied, the Mass ends,
    dawn comes Below and the twelve roads open by themselves. Either way she does not leave either city:
    she is the locksmith of both («Abro y, si hace falta, cierro»).

### 4.3 What really happened (replaces that section of the bible)

- The Office did **not** kill anybody (the bible already says "to be caught is to be arrested, never
  killed"). It banished the Llavisés «extramuros, cada uno por su puerta», on the denunciation of the two
  grinders, who showed the lanterns the house. The Registro has seven Llavisé lines not struck but
  annotated EXTRAMUROS.
- A key cannot be drawn from a lock in mid-turn. Where a Llavisé was dragged from her gate before finishing
  the turn, the key is still in it, and only a Llavisé can finish the turn and free it (chapter 4). Other
  keys the family hid (the crypt of Santa Inés; fired inside a jar in Triana), the Office seized (the
  Registro) or were lost (the Cuélebre's hoard). The key of the Puerta Real never left its gate and does
  not turn: that one wants a hand (already written so in pass 2).
- **The call** at 3:40 was Maese Pérez's. The pipes of the organ run under every street, and the wall of
  the Callejón del Agua really carried the water pipes of the Alcázar: his voice reached a telephone
  through them. He tried fourteen locksmiths; she was the only one who picked up. He hides it out of shame,
  because his call got her written down. The `truth` wish reveals it. He also holds, sealed in the *voz
  humana* stop, the Office's decree of the curfew and the banishment.
- The grinders did not call and were not sent: they were on their beat, heard a lock give, and reported.
  The Office did not stage anything and is never mistaken for a friend. From its first scene (chapter 4)
  it says what it wants: the gates shut, one gate opened by a licensed hand, and that hand on its payroll.
- La Vieja del Candil (the witness of King Don Pedro's legend) saw the night of the lanterns from her
  window: who was put out by which gate.
- Madeja was not bait. She had locked herself out (she can only shut). What she wants is her mother home.
- The Office's secret is small and bureaucratic, and Espe reads it in the Registro (chapter 8) and has it
  confirmed at the Caridad: the Office itself is entered as «difunto desde 1834, pendiente de entierro».

### 4.4 The endings and the epilogue

Both endings keep their knots, flags and stagings (`ch12.ink`: `abre_ya`, `nariz`, `lejos`, `cae`, `sigue`,
`adios_madeja`, `detras`, `cerrar`, `adios_arriba`, `avise`, `cartel`, `oficio`).

- **Open («Dios abrirá»).** The way up stands open for whoever wants to be believed again. The Office goes
  up first, in procession, and Seville takes it for a brotherhood out of season: nobody is afraid («Yo soy
  fray Lucero. Yo. Yo estoy aquí.» stays). The King declines to enter («Ya entramos. No mereció la pena»).
- **Shut («¡Ya avisé!»).** Espe and Madeja lock the thirteenth with two hands; the Mass ends, dawn comes
  Below, and the other twelve open on their own; the banished walk in. The Office stays Below as what it
  is: a counter with a queue.
- **Maese Pérez** falls at the Elevation in both and the organ plays on (Bécquer). Under the lore nobody
  Below has ever seen anyone die: people leave. One line for Madeja: he has gone travelling.
- **Epilogue (`ch12b.ink`), recast.** What must go is the novel's shape: a farewell to a hollow upper
  world. Espe never says goodbye to Seville. If `fin_visto` (formula unchanged, `ch12b.js` line 38: open
  ending, entry struck or wish `home`): she is believed alive again and has to explain a wake (Manolo:
  «¡Que te dábamos por muerta! ¡Con esquela y to!»; the wreath from the guild to be returned). Otherwise
  she stays on the books as dead and becomes **one more legend of Seville**: the locksmith of twenty to
  four, to whom the locked-out say «Espe, ábreme» and the door gives. Encarna leaves the plate knowing very
  well who it is for. The line «Estoy diciendo adiós» in knot `ojo` becomes «Estoy cerrando». The game
  about legends ends by making one.

### 4.5 Travellers, voices and the care rules, applied

- Only sevillanos speak sevillano. Every traveller speaks as where and when they are from (section 9).
- Long dead, used freely and true to the record: Hércules and Julio César (legend and statues), Susona,
  Pedro I, María de Padilla, María Coronel, al-Mutamid and Itimad, Miguel Mañara, Murillo, Valdés Leal,
  Cervantes and his Monipodio, Colón and Hernando Colón, Elcano, Bonifaz, Rodrigo de Triana, Casiodoro de
  Reina, Blanco White, Bécquer, Larra, Borrow, Mérimée, Washington Irving, Santa Justa and Santa Rufina.
- Fictional and legendary, free: Don Juan, Fígaro, Carmen, Rinconete and Cortadillo, el Hombre de Piedra.
- **Recently dead (seventy-year rule):** nobody is named. Three presences only, all affectionate and
  unnamed: a woman's voice singing por tangos far off across the Alameda; an old gentleman from the palace
  of Dueñas with a crumpled paper in his coat pocket among those who come home; a thin man by the river
  who talks only of bulls and books. If the player wants them named, that is the player's decision.
- **Flag for the existing script:** `ch03.ink` has a stall-holder whose speaker label is «Niña de los
  Peines» (line 67), a literal-name joke on the stage name of a singer who died in 1969. Under the care
  rule and rule 8 she should stop bearing that name as hers: make her «la de los peines», a child who sells
  combs and is tired of being asked to sing («Que yo vendo peines, señora. La que canta es otra»). Her
  actor id stays; the label must still normalise to it (see section 11).
- No living person, no private individual, anywhere. The villain is an institution. Ortiz and Benítez are
  invented. Fray Lucero takes his name, his birthplace (Moguer) and his nickname «el Tenebrero» from Diego
  Rodríguez Lucero, inquisitor of Córdoba around 1500, long dead and of a record that supports the part;
  under the lore he is himself a traveller (he came from Córdoba de Abajo), which is worth one line.

---------------------------------------------------------------------------------------------------------

## 5. Was → becomes

### 5.1 The cast (ids, models and voices do not change; only what each one *is* in the plot)

| Who | Was | Becomes |
|---|---|---|
| **Espe Bravo** | Helps a hurt girl, is erased Above, wants her life back | Answers a paid call-out, is seen opening, is given up for dead Above. Wants: her entry struck, her invoice paid, her mother to stop mourning; then the job itself. Never leaves either city |
| **Madeja Llavisé** | Last of a murdered family, hunted, hunting | The child left behind when the family was banished. Can only shut (locks herself out: that is the call-out). Wants her mother home. Says `tú` to Espe |
| **Maese Pérez** | Blind organist; heard the murder order and dared not play it | Same man, bigger part: his Mass is the clock of the world, **he placed the call**, he holds the decree in the *voz humana*. His guilt is the call, not silence about a killing |
| **Fray Lucero / the Office** | Trusted, courteous, secretly the murderer and the mind behind the quest | The open adversary from his first scene. Banished, did not kill. Offers Espe a contract every time they meet. Wants the Puerta Real so that the Office can go up and be believed |
| **Ortiz, Benítez, the familiares** | Police | Unchanged (they were always ours) |
| **Don Amolao and el Chiflo** | Sworn-in killers who placed the call and knifed the family | A dead trade living on tips: the Office's informers (the *chiflo* is the *soplo*). Master and apprentice nephew, promised papers to go back up. They denounce, follow, point; they never kill. Dropped by the Office in ch11 |
| **El Lagarto** | Dealer in favours owed | Dean of the stranded travellers, the Sultan's ambassador since 1260 who never dared carry the infanta's «no» home. Deals in safe-conducts, asylum under his roof, protocol. Asks Espe for one thing: to carry a letter when there is a road. Voice, tears, third person: untouched |
| **La Giganta** | Bodyguard hired on credit who betrays when the pay ends | The weather vane of a city with no wind. Follows Espe because each door she opens makes a draught. Says beforehand that she turns with the wind; when she turns it is a signal. `giganta_debt` = «debe un viento» |
| **Los Porteros** (Remedios, el Tieso, el Niño de las Monedas…) | Gatekeepers, "the ones nobody looks at" | Gatekeepers by office, a guild with a chapter house (Monipodio's patio). Alive, between both cities. El Tieso can sign a *fe de vida* on a bus ticket |
| **Paqui** (lost property) | Keeps Espe's existence in a tagged box | Keeps what Above gives up for lost. Espe's box is «efectos de la difunta»: what the neighbours cleared from her flat |
| **La Vieja del Candil** | Saw the killing | Saw the night of the lanterns: who went out by which gate |
| **Susona** | Tells 1481 | Unchanged; now also the mirror of the informers (she denounced, and has paid for it since) |
| **La Cabeza del Rey Don Pedro** | The Office's captive king | Unchanged |
| **El Cuélebre** | Grants a wish, wants the river opened | Unchanged; under the lore he is a traveller from Asturias de Abajo, stuck like the rest |
| **Mateo, Loli, Gaspar, Rosario, Colás, Ginés, doña Rocío, Eulogio…** | Small parts | Unchanged |

### 5.2 The inciting incident

Was: kindness to a wounded stranger; falling through. Becomes: **a locksmith answers a lock-out**.
`ch01.js` line 54 spawns Madeja with `pose: 'down'`: keep it and read it as a girl lying with her eye to
the gap under a door she has shut on herself, a fistful of keys beside her, none of which opens. Espe
opens (the timed lock stays: the chiflo is coming), goes through to be paid, hides while the grinders pass
(the first stealth stays), Madeja shuts and the door is a wall again, and pays on account with the red
thread. What condemns Espe is not kindness: she was **seen opening**, the one thing the Office polices.

Lines to replace in `ch01.ink`: 70–71 (blood, «A mí no me ven…»), 91 (Amolao's «sangre fresca en el
escalón» → oil fresh in the keyhole, read by the nose of a man who sharpens); in `ch02.ink` line 20 the
invoice loses «con herida».

### 5.3 Chapter by chapter: purpose and revelations under the new spine

Numbers are the ids of the files that exist. "Cost" is what changes outside the ink.

**ch01 La calor** (`santacruz`, night, Above). *Purpose:* Espe at work; the rule "she opens"; the call.
*Reveals:* nothing yet; plants the voice on the telephone and the red thread. *Changes:* section 5.2.
*Cost:* none (strings only if an objective mentions helping her).

**ch02 Nadie → «No somos nadie»** (`santacruz_morning`). *Purpose:* Seville gives Espe up for dead, and
it is a comedy of a wake. Same beats, new meaning: the tow truck takes «la moto de la difunta» (knots
`grua`, `g_*`); the tourists walk into a chill (`turista`: British, phrasebook Spanish, unchanged); her
phone (`movil`) is full of condolences and her own contact reads «Espe (q.e.p.d.)»; her key does not fit
(`llave`) because the landlord has changed the lock and hung crape; the letterbox (`buzon`) holds the
death notice; the bell (`timbre`) and the blind (`persiana`) show neighbours praising her in the past
tense, forgiving her what they owed her. Objectives of the kind «Haz que te mire» keep their mechanics
under rule 7 (nobody looks at an ánima). Existing barks such as «Qué fresquito más bueno ha pasao» and
«Se me ha puesto la carne de gallina» already fit. *Reveals:* rule 7; only the Porteros look at her; el
Tieso: «A ti te han dao por muerta, hija. Eso arriba no tiene arreglo». *Cost:* chapter title in
`js/chapters/index.js` line 4; objective and toast strings in `ch02.js`; a prop the level may want (a
death notice on the portal, a wreath) is the district owner's call, not required.

**ch03 El Jueves** (`jueves`). *Purpose:* the rules of Below, learnt by getting them wrong; the stranded
travellers seen for the first time (the market is full of people who were passing through); Madeja found
through Paqui; the Lagarto as consul. *Reveals:* every city has its Below; the gates are shut; Espe is
written down and has no cédula. *Changes:* `ch03.ink` 211 («No me ve nadie…»), 254 and 269 (the
«favorcito» lines → a letter to be carried), the hiring of the Giganta (she turns to Espe when Espe opens
a stall shutter: an introduction, not a hire), Paqui's label, the «Niña de los Peines» label (4.5), and
the last lines if the Alameda follows (section 6). *Cost:* codex `ch03.js` entries for Lagarto, Giganta,
El Jueves, Paqui.

**ch04 La Calle de la Muerte** (`muerte`). *Purpose:* what a denunciation does (Susona); the first gate,
its key stuck in mid-turn; the Office in person. *Reveals:* the Llavisés were put out, not killed; a
Llavisé shuts and frees the key (key 2); what the Office wants, said by Lucero himself (knots `lucero1`
to `lucero3`): a provisional cédula «de difunta en tránsito» and an offer of work. Susona, not Lucero,
sends them to the witness in the Baños. *Cost:* codex `ch04.js`.

**ch05 Los Baños** (`banos`). *Purpose:* the witness and the lamp. *Reveals:* the night of the lanterns;
two grinders showed the house; which Llavisé went out by which gate; her mother went out last. *Changes:*
the Vieja's testimony («Dos individuos», line 192, stays as the clerk's version of two informers); line 324
(«El Lagarto pagó hasta esta puerta» → the wind). *Cost:* codex `ch05.js`.

**ch06 Maese Pérez** (`santaines`). *Purpose:* the heart: the Mass that would end the eve; picking by
ear. *Reveals:* the decree, in Lucero's voice, out of the *voz humana*, and under it Madeja's mother
crying «¡Ya avisé!»; her family is alive and outside. Plants the call (he starts to say something about a
telephone and plays instead). *Changes:* every line that says killed, murdered, «tachaos». *Cost:* codex
`ch06.js`.

**ch07 Triana** (`triana`). *Purpose:* the Silver Key by ear; the Portero of Triana; capture. *Reveals:*
the Giganta turns, as she said she would. *Changes:* line 23 («¿A ti ahora quién te paga?»), her lines at
the capture. *Cost:* none beyond codex `ch07.js`.

**ch08 El Santo Oficio** (`castillo`). *Purpose:* the Office from inside; the offer; the king; the book.
*Reveals:* the Registro is the list of the given-up-for-dead, and writing somebody in it is how the Office
makes Seville give them up; Espe's entry and its margin («Denunciada por dos afiladores. Gratificados.»);
the Office's own entry («difunto desde 1834, pendiente de entierro»); what the Puerta Real needs (the
Head). The offer (knot `oferta`): «se la da a usté por viva» for one opening. The choice `registro`
(struck / written) keeps its mechanics and now means exactly what it says. *Changes:* lines 137, 155, 347
and the rest of `juicio3`; `madeja1`. *Cost:* codex `ch08.js`.

**ch09 La Giralda** (`giralda`). *Purpose:* the wind; the bells unwrapped are the first crack in the eve.
*Reveals:* nothing new of plot. Barely changes.

**ch10 Sierpes** (`sierpes`). *Purpose:* the wish; the last keys. *Reveals (wish `truth`):* the call was
Maese's (the recording stays: «Las llamadas también se pierden»); line 363, the work order «La niña, de
reclamo», becomes the grinders' denunciation slip. The `home` wish keeps its wording («y que me vean»
is right under rule 7). *Cost:* codex `ch10.js`.

**ch11 La Cadena** (`arenal`). *Purpose:* the city gathers; the river opens; the grinders' end.
*Reveals:* the Office disowns its informers; their end by `c11_rage` (mercy: shut in the Atarazanas with
ten thousand blunt swords, «techo y trabajo»; rage: set adrift, the first to leave Seville by the open
river). Line 23 (`truth`) reworded for Maese. *Cost:* codex `ch11.js`.

**ch12 Dios abrirá** (`puertareal`, `real`). Section 4.4. Line 86 («Usté mandó matar a mi madre») →
banishment; lines 111, 311, 346 (the `truth` variants) for Maese. *Cost:* strings in `ch12.js`.

**ch12b Agosto** (epilogue). Section 4.4. Line 45 (`truth`). Credits line 83 of `ch12b.js` (section 10).

### 5.4 The revelations, in order (so that no chapter gives one away early)

1. ch02: Above takes me for dead. 2. ch03: every city has a Below and the roads are shut. 3. ch04: the
Llavisés were put out; the Office wants a hand. 4. new Alameda: there are thirteen gates, twelve roads
and one way up. 5. ch05: who was put out where. 6. new Macarena: they are alive outside. 7. ch06: the
decree; the Mass is the clock. 8. ch08: the Registro makes the dead; the Office is on its own list.
9. new Caridad: nobody dies; a paper of life exists. 10. ch10: who called (optional). 11. new station:
the roads, and the Office's own departure. 12. new Monipodio: the Porteros choose a side. 13. ch12: the
choice.

### 5.5 Flags: none renamed, none added to existing chapters

`keys` keeps its values (2 after ch04, 3 after ch06, nine after ch08, 10 after ch09, 12 after ch10, never
13). **No new chapter gives a key**: each gives something else (a plan, a thread, a paper, a ticket, a
vote), so no count in the existing ink moves. `wish`, `tieso_toll`, `nino_toll`, `arenal_toll`,
`registro`, `lucero_offer`, `c11_rage`, `freed_mateo`, `king_nose`, `giganta_debt` and the `fin_*`
variables keep names and values. New flags are proposed per new chapter in section 6.

---------------------------------------------------------------------------------------------------------

## 6. The new chapters (five), Alameda de Hércules first

### 6.0 Order, ids, links

Play order proposed (17 chapters and the epilogue). New ones carry a `b`/`c` suffix after the chapter they
follow, as `ch12b` already does, so no existing id, file, save key, bot name or codex file is renamed:

| Pos. | Id | Title | District | Place (lat, lon; all inside the map box) |
|---|---|---|---|---|
| 1 | ch01 | La calor | santacruz | |
| 2 | ch02 | No somos nadie | santacruz_morning | |
| 3 | ch03 | El Jueves | jueves | |
| **4** | **ch03b** | **La Alameda** («Hércules me edificó») | new `alameda` | Alameda de Hércules, 37.3995, −5.9935 |
| 5 | ch04 | La Calle de la Muerte | muerte | |
| 6 | ch05 | Los Baños | banos | |
| **7** | **ch05b** | **Extramuros** | new `macarena` | Arco de la Macarena 37.4027, −5.9893, wall east to the Puerta de Córdoba 37.4018, −5.9843; outside, the Hospital de las Cinco Llagas 37.4045, −5.9885 |
| 8 | ch06 | Maese Pérez | santaines | |
| 9 | ch07 | Triana | triana | |
| 10 | ch08 | El Santo Oficio | castillo | |
| **11** | **ch08b** | **La Caridad** («El peor hombre del mundo») | new `caridad` | Hospital de la Santa Caridad, calle Temprado, 37.3845, −5.9955 |
| 12 | ch09 | La Giralda | giralda | |
| 13 | ch10 | Sierpes | sierpes | |
| **14** | **ch10b** | **El patio de Monipodio** | new `monipodio` | Triana, calle Troya by tradition, about 37.3838, −6.0020 |
| **15** | **ch10c** | **Plaza de Armas** («Vuelva usté mañana») | new `estacion` | the old Estación de Córdoba, 37.3915, −6.0035 |
| 16 | ch11 | La Cadena | arenal | |
| 17 | ch12 | Dios abrirá | puertareal, real | |
| — | ch12b | Agosto | santacruz_morning | |

All coordinates and several facts below are **from memory, not checked against a source** (the container
had no reason to fetch them): verify each on the map data in `llavise/tools/map/` and in a reference before
building. Doubtful ones are marked (?).

Links to rewrite where a new chapter is inserted (two to five lines each side):
- ch03 ends with the escape through the arco condenao into the Calle de la Muerte → it must end on calle
  Feria running down to the lagoon; ch03b ends by boat down the buried arm of the river (something very
  large moves under the boat near Sierpes: the first sign of the Cuélebre); ch04 `llegada` opens wet.
- ch05 ends in the flooding vaults → out through the conduit of the Caños de Carmona, which runs along
  the wall (the wall of the Callejón del Agua really carried the water), and north along the adarve past
  gate after gate to the Macarena; ch06 `llegada` must not say they come straight from the Baños.
- ch08 ends «Río abajo» → ch08b opens with the Brothers of the Caridad fishing two drowned out at the
  Arenal bank; ch09 opens 350 m away at the cathedral.
- ch10 ends at the hoard → by the buried river to Triana (ch10b); the Porteros open a postern on to the
  strip between wall and river (ch10c); ch11 opens with the Office already marching.
- ch06→ch07 (river door to the bridge of boats) and ch07→ch08 (capture) stay adjacent, untouched.

Saves and the chapter list (the coordinator owns `js/chapters/index.js`): insert five entries in the
order above; derive the displayed chapter number from the position, never from the id; keep saves keyed by
id. A save made before the change that already stands at ch04 or later has not played ch03b: unlock the
new chapters in the chapter menu rather than forcing them, and **every ink conditional on a new flag must
have a branch for "not set"**, so that any chapter plays correctly whether or not the new ones were played.

### 6.1 ch03b — La Alameda: «Hércules me edificó»

**Place.** The Alameda de Hércules was laid out in 1574 on a lagoon, the Laguna de Feria, an old arm of
the river that flooded every winter. Above drained it; Below, therefore, it is still water: a black
lagoon between rows of poplars, with duckboards, reeds and boats. At its south end stand two Roman
columns brought in 1574 from the temple in calle Mármoles (three more still stand there; tradition says a
sixth broke when King Pedro tried to move it (?)). On top, statues of **Hércules** and **Julio César**, with
the faces of Carlos V and Felipe II. At the north end, two later columns with **lions** holding shields.
The inscription that used to be on the Puerta de Jerez says: «Hércules me edificó, Julio César me cercó
de muros y torres altas, y el rey santo me ganó con Garci Pérez de Vargas.» Real distance from El Jueves
(calle Feria): three hundred metres.

**Figures.**
- **Hércules**, founder. In legend he also opened the Strait with his hands: he is the only other *opener*
  in the game and recognises Espe as a colleague. Has been sitting on a column for four and a half
  centuries with vertigo and somebody else's face («Esta cara no es mía. Es de un emperador de Gante. Pesa
  una barbaridad de la parte de abajo»). The thirteenth gate was his: Puerta de Goles, which is what was
  left of «Hércules» in the mouths of Seville. Voice: very old strongman, short plain Castilian, no
  andaluz, calls everybody «criatura».
- **Julio César**, who walled the city. Speaks of himself in the third person, in clipped administrative
  Castilian with a Latin tag now and then («César no baja. César cerca.»). Keeps in a strongbox at the foot
  of his column the **plan of the wall**: thirteen gates and where each road goes. Proud of the wall,
  offended by what the Office does with it («César hizo trece puertas. Para entrar»).
- The two have not spoken since 1574: each holds that the city is his.
- **El Sereno de la Alameda** (invented, a dead trade: the night watchman with pike, unlit lantern and
  the keys of every portal). Sevillano. Poles the boat, calls the hour, always the same one («¡Las doce
  menos cuarto y sereno!»). A colleague and rival of Espe's: he had every key and never needed to pick.
- **The two lions** (north columns): heraldic, pompous, speak in turn; optional.
- **A woman's voice, far across the water, singing por tangos.** Never seen, never named (care rule).
  Sereno: «La que canta. Chitón, que eso es gloria.»

**Purpose in the plot.** States the theme (who founds and who walls; who opens and who shuts). Gives the
**itinerary**: twelve roads, each to another city's Below, all closed, and one gate that goes up. Gives
Espe the principle she needs in chapter 12 for what has no keyhole («To cede por algún lao, criatura. Yo
abrí un mar»). No key.

**What the player does.** (1) Crosses the lagoon by boat and duckboards while lantern boats of the Office
patrol: stealth by light on water, reeds and poplar shadows as cover. (2) Carries messages between two
statues who will not address each other, three rounds; each time chooses how to deliver (word for word,
softened, sharpened). (3) Pushes the broken drum of the sixth column through the shallows to make a step
up to César's plinth (physics). (4) Picks César's strongbox (the lever kind). (5) Reads the plan. (6) Gets
out by boat when the chiflo sounds across the water: the grinders have a boat too, and a lantern.

**Cast and looks.** Hércules and César: twice life size if the engine allows a scale on a spawn, otherwise
life size seated on the capitals; weathered white stone like Mateo the Man of Stone in ch08 (reuse that
material), lion skin and club, laurel and a short cloak (`a_mantle`), both with the long Habsburg jaw;
they turn the head and one arm, never stand: cheap to animate. Sereno: long grey capote, peaked cap,
pike with a hook, a lantern that is out, a ring of fifty keys at the belt. Lions: props. Lantern boats:
the patrol lantern on a pole at the prow, two familiares.

**Beats (proposed knots; points and actors the level needs).**
1. `orilla` — point `orilla`; actors `sereno`. Espe and Madeja reach the water. The Sereno: nobody
   crosses without him, and he charges in gossip. Explains the lagoon in one line.
2. `barca` — point `barca`; first lantern boat. Stealth tutorial for water. The voice singing far off.
3. `hercules1` — point `col_h`; actor `hercules`. He will not look down. Asks what the other one is saying.
4. `cesar1` — point `col_c`; actor `cesar`. He has the plan and will show it to whoever brings him an
   apology from the founder.
5. `recado1`, `recado2`, `recado3` — choices; sets `columnas` ("paz" | "guerra" | "tablas").
6. `tambor` — point `tambor`; prop the broken drum. Push it to `plinto`.
7. `leones` — optional; actors `leon1`, `leon2`.
8. `arca` — lock; thing `arca` at `plinto`.
9. `plano` — the plan read aloud by Madeja, gate by gate (codex entry «El plano de la cerca»).
10. `goles` — Hércules on the thirteenth gate and on opening what has no eye.
11. `chiflo` — the grinders' boat; `huida` — chase across the water; `canal` — into the buried arm.

**New flag:** `columnas`. Pays off in the encounter `marmoles` (ch04) and in `goles` at the Puerta Real.

### 6.2 ch05b — Extramuros (La Macarena)

**Built (28 December 2026), branch `llavise-macarena`.** Place `js/districts/macarena.js` with `js/muralla.js`
(wall, towers, fence of doors, field of lights, lantern beams), script `js/chapters/ch05b.js`, pictures and
shapes in `assets/macarena/` (made by `tools/macarena/`). Nine beats and the optional `tomasa`, both endings.

- Flags: writes `extramuros` = `"torno"` or `"blanco"`; uses `candil`; reads `trust_lucero`. It gives no key.
- The plan follows the real order of the wall (Puerta de Córdoba, seven square towers, Torre Blanca, arch) but
  the lengths along it are about a third of the real ones, and the hospital stands nearer. No map data was fetched.
- Tested on the desktop PC on top of `8386720d`: test player on low, medium and high, and on low following the
  arrows, always 0 warps and 0 errors; every scripted shot looked at on medium and high; resumed from the title
  menu in each of the nine beats; ch05, ch05b and ch06 in one go. Before the last merges it was also played with
  real keys to both endings (the locks were opened by the test, not solved by hand).
- Not tested: ultra, a real phone, and a person playing it.
- Wanted from the people stream, in this order: Blanco White (wears Irving's body and now his face too),
  Tía Tomasa, the man with the canary, the neighbour, the Físico.
- A lesson for districts: a cloned material that shares its picture with `M.x` must not be marked
  `userData.own`; `clearWorld` throws the picture away with it and later chapters lose it.

**Place.** The longest stretch of wall still standing: from the Arco de la Macarena to the Puerta de
Córdoba, with its barbican, seven square towers and the octagonal Torre Blanca. Outside, facing the arch,
the Hospital de las Cinco Llagas (a hospital from the sixteenth century until 1972), and the fields where
the plague of 1649 buried half the city. Leave the basilica and its brotherhood out altogether (living
devotion; not ours to joke with).

Below, the Macarena is the one gate the Office works for itself: its key was the first seized. Under the
arch sits the **Aduana**: a desk, a barrier that turns one way, a stamp that says SALIDA SIN RETORNO. The
barbican in front has been fenced with **confiscated doors**, hundreds, nailed shut side by side.

**Figures.**
- **José María Blanco White** (Seville 1775 – Liverpool 1841): priest, exile, wrote in English about the
  city he could not come back to. He has come home from Liverpool de Abajo and has been outside the fence
  ever since. A sevillano with thirty years of England on him: careful Spanish with English turns
  («Estoy mirando adelante a entrar»). Stands under an open umbrella, which inside the walls needs a
  licence. One reference to his sonnet on night and death is enough: if light hides the stars, what might
  life be hiding.
- **The people of 1649**, camped by the hospital, who are sure they are dead and very relaxed about it
  («Ya no hay bulla ninguna»), and **the Físico**, their doctor, who examines everybody and certifies
  them dead, Espe included («Difunta. La siguiente»). This is the lore's second reading ("who believe
  themselves dead") used as a wrinkle, as the coordinator allowed.
- **The banished**: a woman of the camp who knew Madeja's mother. The mother is not there: she went on
  along the road to try another gate.
- **La Tía Tomasa**, the duende-woman whom legend puts in the Torre Blanca (?): optional, sevillana, lets
  them up her stairs for gossip.
- **Familiar of the Aduana** (invented): a clerk who has stamped the same form since the curfew.

**Purpose.** Shows the border and the people outside it: the lore's travel, stopped. Proves to Madeja
that her family is alive. First temptation of exile, for Madeja: one step through the turnstile and she
is with them, and can never come back in. No key.

**What the player does.** (1) Reads the Aduana: three stamps on three desks make a pass; the forms can be
taken by sleight while the clerk recites. (2) Walks the adarve between towers under lanterns: narrow
stealth with nowhere to step aside except the towers, whose doors must be picked quickly (the warded
kind). (3) On the barbican, uses the **candil** (from ch05) to find, among hundreds of nailed doors, the
one that still has hinges: the lamp shows it and shows her to every lantern. (4) Opens its hatch and
talks across. (5) Madeja throws her skein over the fence; a thread comes back with the Llavisé knot.
(6) The grinders arrive with shears: keep the thread from being cut while it is hauled in (they sharpen
scissors; nobody is hurt). (7) Choice: jam the turnstile so that nobody else is put out, or open the
hatch long enough to let one man in. Then away along the wall.

**Cast and looks.** Blanco White: black clerical frock coat gone green (`b_frock`), white neckcloth,
spectacles, umbrella. The camp: shrouds worn as cloaks, people lying in tidy rows playing cards. Físico:
long dark gown, a sponge of vinegar held to the nose, a slate where he chalks crosses. Clerk: scarlet
sotana with ink sleeves. The woman of the camp: a red thread in her hair.

**Beats.** 1. `adarve0` arrival along the wall, the gates seen from above. 2. `aduana` (point `aduana`,
actor `aduanero`). 3. `sellos` (three desks). 4. `tomasa` optional (point `torre_blanca`). 5. `adarve`
stealth, two tower doors. 6. `puertas` the fence of doors, candil. 7. `postigo_b` the hatch; `blanco1`
(actor `blanco`), `fisico` (actor `fisico`), `difuntos`. 8. `hilo` the skein; `vecina` (actor `vecina`):
news of the mother. 9. `tijeras` the grinders. 10. `torno` the choice. 11. `vuelta` Madeja does not go.

**New flag:** `extramuros` ("blanco" | "torno" | ""). If "blanco", he turns up for two lines in ch12 and
in the epilogue, walking calle Jamerdana, where he was born.

### 6.3 ch08b — La Caridad: «El peor hombre del mundo»

**Place.** The Hospital de la Santa Caridad, calle Temprado, in the Arenal, built against the old royal
shipyards. Its brotherhood existed to bury the drowned of the river and the executed; **Miguel Mañara**
(1627–1679) made it a hospital for the poor. In its church hang Valdés Leal's two paintings of the last
things: «In ictu oculi» (a skeleton putting out a candle: in the blink of an eye) and «Finis gloriae
mundi» (a bishop and a knight rotting, and a pair of scales marked NI MÁS and NI MENOS), and Murillo's
works of mercy, several of which Marshal Soult carried off in 1810. Mañara's slab at the door asks to be
trodden on: «Aquí yacen los huesos y cenizas del peor hombre que ha habido en el mundo.» His rose bushes
still flower in the patio. Legend says he once met his own funeral in the street, and (wrongly: the play
is older than he is) that he was Don Juan.

Below, the Caridad is **the house that receives**: whoever has just been given up for dead Above arrives
confused, and the Brothers give soup, a bed and a line in the **Libro de Entradas**. It is the one house
the Office does not enter without knocking.

**Figures.**
- **Mañara.** Wrote a whole *Discurso de la Verdad* on dust and worms, arrived Below and found that
  nobody dies: three and a half centuries of embarrassment, borne with humour. Sweeps his own slab and
  asks visitors to step on it. Has seen his own funeral, like Espe: they compare notes. Jealous of his
  title now that there is Fray Lucero («Ese título es mío. Está en piedra»). Denies being Don Juan to
  everybody who asks. A sevillano of 1660, gentleman: sevillano speech, dry.
- **Murillo** (warm, sevillano; his paintings travel more than he does: London, Saint Petersburg) and
  **Valdés Leal** (sevillano, sour), bickering. The remark tradition gives Murillo about the rotting
  bishop goes in whole: «Compadre, esto hay que verlo con la mano en la nariz.»
- **The Brothers**, kindly and unstoppable: «A la difunta no se la contraría.»
- Ortiz at the door with a warrant, knocking, as the rule requires.

**Purpose.** Answers "who says somebody is dead". The Registro of the Office says who *is to be taken*
for dead; the Caridad's book says who *arrived*. Espe is in the first and not in the second: she was
written dead by the Office before anybody Above had given her up, and the death notice came after. The
Office itself is in neither as arrived: it has never accepted that it was given up in 1834. **It is the
one resident of Below that will not admit where it is**, and its whole plan follows from that. Espe leaves
with a **fe de vida** signed by the worst man in the world, good the day somebody Above looks at her and
says her name. No key.

**What the player does.** (1) Wakes on a bier in a funeral procession (her third funeral in one story)
and gets off it without the Brothers noticing: stealth among people who mean well. (2) Crosses the church
while familiares search it: the candles of «In ictu oculi» go out and relight in blinks, and she moves in
the dark between them (timed cover). (3) Balances the scales of «Finis gloriae mundi» with what lies about
the church (physics, weights; NI MÁS, NI MENOS) to open the sacristy. (4) Picks the **arca de tres
llaves** that holds the book: three locks of three kinds in a row, as such chests really had three keys
in three hands. (5) Reads the book. (6) Gets the paper signed and leaves through the rose garden while
Ortiz is still knocking.

**Cast and looks.** Mañara: black habit of the brotherhood with the red cross of Calatrava, broom, thin,
amused. Brothers: black cloaks, a handbell, the bier. Murillo: paint-stained smock over a doublet, round
and cheerful. Valdés Leal: black, a rag over his nose out of habit. The newly arrived: people of every
century in nightshirts, holding bowls.

**Beats.** 1. `andas` (points `andas`, `cortejo`; actors `hermano1`, `hermano2`). 2. `bajarse`. 3. `sopa`
the newly arrived, one line each. 4. `manara1` (actor `manara`, point `losa`). 5. `ictu` the church.
6. `pintores` (actors `murillo`, `valdes`). 7. `balanza` the scales. 8. `arca3` the chest. 9. `libro_c`
the book: Espe's line that is not there, the Office's line that is not there. 10. `fe` the paper.
11. `ortiz_llama` and `rosales` the way out.

**New flag:** `fe_vida` (true). Used for one variant line in ch12 and two in the epilogue.

**Built (29 December 2026).** Level `js/districts/caridad.js` (with `caridad_obra.js`, the builder, and `caridad_cosas.js`, the
things), script `js/chapters/ch08b.js`, eleven beats: `andas bajarse sopa losa ictu pintores balanza arca3 libro_c fe rosales`.
The pictures (In ictu oculi, Finis gloriae mundi, the altarpiece, the tile panels, the dome) are ours; what makes them is in
`tools/caridad/`. Emblem place 15, plate `assets/placas/ch08b*.webp`, the place `caridad` on the map.
- Checked with main d34a7bfa joined: the test player goes from ch08 `rio` through ch08b into ch09 on low touch, med touch and high,
  no warps, no errors; every beat starts for a person who goes on with a saved game; seen while getting off the bier, wrong weights
  on the scales, caught in the church and again; `recorre_story` clean; no holes to the void; the three waters right.
- Ink lines changed: «Encima de la puerta, un cuadro con un esqueleto.» is now «Al fondo, al lao de la puerta de la calle, un cuadro
  con un esqueleto.»; `# sfx:st_reveal` is now `# music:st_reveal`.
- Left: `suelos.mjs` names 0.4 m2 under the iron frame of the well, on no path. Not tried: a real phone; failing a lock by hand.
- The Brothers wear a brown habit dyed black by `luto()` in `ch08b.js`; it can go when they have one of their own. Bodies wanted:
  Facundo, Bernardo, Purificación, the usher, Eusebio.
- No perras lie in this chapter: `MONTONES` in `js/tiendas/perras.js` has no `ch08b` line. The rim of the north fountain is a good place.

### 6.4 ch10b — El patio de Monipodio

**Place.** Cervantes's *Rinconete y Cortadillo* (1613): the house of Monipodio, where the thieves and
beggars of Seville keep their brotherhood, with statutes, a novitiate, a share for the saint and an
arrangement with the alguacil. The text gives no street; a tile of the Cervantine series puts it in
Triana, calle Troya (?). The patio is in the text: a floor of brick so clean it seems to shed carmine, a
three-legged bench, a jar with a broken lip, a rush mat, a pot of basil, a bad print of Our Lady with a
basket for alms.

Below, it is the chapter house of the **Porteros**.

**Figures** (all Cervantes's, public domain, used as written).
- **Monipodio**: tall, dark, joined brows, a forest of chest hair at the open shirt, a cloak to the feet
  and enormous shoes; father, master and shelter of his people; cannot read; gets fine words wrong in the
  very ways the text records («naufragio» for sufragio, «estupendo» for estipendio, «adversario» for
  aniversario, «popa y soledá» for pompa y solemnidad). Sevillano: written andaluz plus the thieves' cant
  of the text, sparingly.
- **La Pipota** (old, devout, keeps the loot and lights the candles), **Chiquiznaque** and **Maniferro**
  (bravos; the second has an iron hand), **Rinconete** and **Cortadillo** (two boys from Castile: plain
  Castilian, «vuesa merced»; Rinconete reads the account book for a master who cannot).
- **Cervantes** himself, a tax collector with one good hand and, by his own account, six teeth, sitting
  in the corner because he is owed a correction: «Yo no inventé nada. Apunté.» From Alcalá: Castilian.
- **Ortiz**, who comes for his share (the Office is «sometimes bribable with pipas»), and **Benítez**, who
  raids in spite of the arrangement.

**Why the grinders fit here.** Amolao's one fine word slightly wrong is Monipodio's own habit. Make it a
fact of the world: **the two grinders were novices of this house and were expelled for informing**, the
brotherhood's one unforgivable sin. Monipodio: «Ese se examinó aquí. Lo suspendimos por soplón.»
Monipodio's wrong words are the churchy ones of the text; Amolao's stay the scientific ones he has.

**Purpose.** The Porteros «see both cities and belong to neither»: for them to stand against the Office
takes a vote. Espe is examined as a member of the guild in the noble art of the picklock, and has to
answer the question the whole game has been asking: «¿Y tú a quién le abres?» (her answer by now: to
whoever is shut out of what is theirs). The house opens the posterns for chapter 11. No key.

**What the player does.** (1) Finds the door and gives the countersign. (2) Lock tournament against
Maniferro's time: three locks of three kinds. (3) Reads Monipodio's book of commissions with Rinconete:
among them, an unpaid denunciation in two names. (4) Ortiz comes for his share: hide in plain sight
among the brotherhood (the candil stays covered). (5) Benítez raids: over the roofs and down the well
while la Pipota stalls him with a rosary. (6) The vote, with black and white beans in the broken jar.

**Cast and looks.** As above; the brotherhood are the existing beggar kits plus capes and wide hats
(`b_ropilla` for the bravos). Cervantes: worn black doublet, ruff gone soft, left hand held still, a
ledger. Rinconete and Cortadillo: two ragged boys with a pack of cards and a pair of scissors.

**Beats.** 1. `santo_sena` the door (point `puerta_m`, actor `centinela`). 2. `patio` (actors
`monipodio`, `pipota`, `chiquiznaque`, `maniferro`, `rincon`, `cortado`). 3. `examen1` to `examen3` the
locks. 4. `pregunta` the question (choice of three answers; all pass; sets `examen`). 5. `memoria` the
book. 6. `cervantes` (actor `cervantes`, point `rincon_c`). 7. `ortiz_cobra`. 8. `redada` and `tejados`.
9. `cabildo` the vote: sets `cabildo` ("todos" | "justos") from `examen`, `tieso_toll`, `nino_toll`; it
never fails, it only changes who speaks up in ch11. 10. `postigo_m` the way to the river strip.

**New flags:** `examen`, `cabildo`.

### 6.5 ch10c — Plaza de Armas: «Vuelva usté mañana»

**Place.** The Estación de Córdoba in the Plaza de Armas (iron and Neo-Mudéjar brick, opened 1901,
closed to trains in 1990: Above gave it up, so Below it is a station). It stands **outside** the old wall,
on the strip between wall and river, beside where the Puerta Real stood. Bécquer's remains came home to
Seville from Madrid by train in 1913 (to this station (?)).

Below, the railway is the newest of the roads between cities and is shut like the rest: every signal at
danger «por orden», every line on the board CANCELADO. In the last line the Office has chalked its own:
«ARRIBA · vía única · medianoche · SERVICIO OFICIAL». On the far platform its train is being loaded with
crates marked ARCHIVO: the Office is packing the Registro to take it up.

**Figures: the Seville that other cities invented, and those who came back to it.** None of them speaks
sevillano except Bécquer and the staff.
- **Gustavo Adolfo Bécquer** (Seville 1836 – Madrid 1870), arrived from Madrid de Abajo on the last
  train before the curfew and has sat in the cantina since, not daring to walk to Santa Inés and find out
  whether Maese Pérez, whom he wrote, is there. Everybody recites the swallows at him; he would give
  anything never to hear it again; and the poem is about what does not return. Soft, educated sevillano.
  Espe tells him the organ is playing.
- **Larra** (Madrid 1809–1837), on the customer's side of the window, being told «Vuelva usted mañana»,
  the title of his own article, in a city where it is always the eve. Dry Madrid Castilian. Nothing about
  his death.
- **George Borrow**, «don Jorgito el inglés», who sold Bibles across Spain in the 1830s and lived a year
  in Seville: delighted to be prosecuted at last by the real thing. Spanish with English bones and a word
  of caló.
- **Mérimée and Carmen.** He is French and wrote her death; she has come to ask him why. She is nobody's
  cliché: plain sharp Castilian, tired of being sung. The joke is on the authors.
- **Fígaro**, barber of a Seville he has never seen before today («Yo soy de Sevilla de toa la vida.
  Desde París»), shaving in the cantina.
- **El Jefe de Estación** (invented, sevillano): red cap, flag, a watch that says a quarter to twelve.
- Ortiz, checking the Office's crates and in no hurry to go up: «A mí Arriba no se me ha perdío na.»

**Purpose.** The lore's travel made visible; what the Office is about to do and by when (the clock for
the last two chapters); word sent out along the one line Espe manages to clear; the temptation of exile
for Espe (somewhere else nobody has hung her death notice: «viva en Madrí y muerta en Sevilla», which
she weighs for exactly one line). No key.

**What the player does.** (1) The windows: three counters that send her to one another for ever; she
ends the loop as a locksmith does, by opening the shutter marked CERRADO and stamping her own form.
(2) Platforms: lanterns cannot see through steam; the engines vent in turns, and she crosses in the
clouds (timed cover, a new flavour of the light stealth). (3) The signal box: an interlocking lever
frame is a lock the size of a room (no lever moves until the right ones are set): the lever kind of
lock, large. (4) One train can leave, the mail. It takes one thing per traveller: **the Lagarto's letter
to the Sultan**, or **word to Madeja's mother** of which gate to come to. (5) The far platform: reads
the crates, is seen by Ortiz, who looks the other way or does not (`mercy_ortiz` as it stands).

**Cast and looks.** Frock coats and tail coats (`b_frock`, `b_tail`), top hats, carpet bags. Bécquer:
the cloak and moustache of his portrait. Larra: a dandy, yellow gloves. Borrow: very tall, white hair,
a satchel of Bibles. Carmen: no fan, no flower; a shawl and a look. Fígaro: striped waistcoat, razor
and towel. Steam, lamps, a great clock stopped.

**Beats.** 1. `anden0` arrival by the postern (point `postigo_e`). 2. `tablon` the board (thing
`tablon`). 3. `ventanilla1` to `ventanilla3` (actors `taquillero`, `larra`). 4. `cerrado` the shutter.
5. `cantina` (actors `becquer`, `figaro`, `borrow`, `merimee`, `carmen`; one knot each: `becquer1`,
`golondrinas`, `figaro1`, `jorgito`, `carmen1`). 6. `vapor` platforms. 7. `enclavamiento` the lever
frame. 8. `correo` the choice: sets `tren` ("carta" | "aviso" | ""). 9. `archivo` the crates; `ortiz_anden`.
10. `medianoche` the clock; out to the Arenal.

**New flag:** `tren`. "carta": the Lagarto, freed of 766 years of putting it off, weeps differently in
ch12. "aviso": in the shut ending Madeja's mother is among the first through the gate.

**Built (29 December 2026).** Level `js/districts/estacion.js` (with `estacion_piezas.js`, the trains and the props), script
`js/chapters/ch10c.js` (with `ch10c_gente.js`, who wears what), ten beats: `anden0 tablon ventanillas cerrado cantina vapor
enclavamiento correo archivo medianoche`. What makes the pieces is in `tools/estacion/`. Emblem place 17 (16 is left empty for
ch10b), plates `assets/placas/ch10c.webp` and `ch10c_v.webp`, the place `estacion` on the map. No ink line changed.
- Optional: Paqui's stall, Fígaro (`figaro1`), Borrow (`jorgito`), the trunk of the left luggage (a lock, three duendes).
- Whoever is caught in the steam comes back to the last platform won (flag `c10c_paso`: 1, 2; 3 when it is over).
- Checked: the test player goes through it on low touch and on high at speed 8, no warps, no errors, also in one run from the last
  scene of ch10 into ch11; every beat starts by itself; a
  picture of every line of every beat has been seen on high, and of four beats on low; the three choices of the mail; caught in
  the steam after the first and the second platform; `recorre_story` clean.
- `suelos.mjs` still names the trestle of the way up (behind its chain), edges of the sand and tops of things nobody can reach;
  `vacios.mjs` names two places at the water's edge of the canal (-12.5, 32.5 and 27.5, 32.5) where the picture shows water.
- Not tried: a real phone, a person at the controls, failing a lock by hand. The music `estacion` is
  asked for and does not exist in this branch.
- An unlit material (`MeshBasicMaterial`) on something that moves stays behind in the batches of `js/lote.js`; `renderOrder = 1` takes
  it out of them (the lit windows of the mail do that).
- Bodies wanted, first the one that matters most: Carmen, Bécquer, Larra, Fígaro, Borrow, Mérimée, the clerk, the stationmaster, the
  traveller.

### 6.6 A sixth, if the player wants still more

The Real Fábrica de Tabacos (37.3808, −5.9915), for Carmen's own ground and the Seville of opera. Folded
into ch10c for now. Do not build it before the five above exist.

---------------------------------------------------------------------------------------------------------

## 7. Optional legend encounters in the existing districts

Each is a short knot the player may walk past. The writer delivers the knot; the owner of the chapter
script adds the hook (an actor or thing at a point, a label, `g.say('<knot>')`). "Lines" is the size to
aim at. Actor ids are proposals: the speaker label in the ink must normalise to the id (section 11).
Facts marked (?) are from memory and need checking.

| District (chapter) | Knot | Who and where | What they ask or give | Lines |
|---|---|---|---|---|
| santacruz_morning (ch02) | `irving` | **Washington Irving** at his window in the Callejón del Agua, where he lodged in 1828 (plaque). American, bookish Spanish | The only one who greets Espe all morning, before she knows why. Plants rule 7 from the other side: she can now see the others | 8 |
| | `donjuan` | **Don Juan** by the Hostería del Laurel and the Plaza de los Venerables; crosses the street to avoid a statue | Asks if that statue has moved. Castilian in half-verses | 8 |
| | `murillo_sc` | A man pacing out the Plaza de Santa Cruz: **Murillo**, buried under it in a church the French pulled down | «Sigo sin encontrarme.» Pays off in ch08b | 6 |
| jueves (ch03) | `aguador` | **Velázquez's water-seller**, a dead trade, with the fig in the glass | Sells a glass; says trades come down too | 8 |
| | `pendon` | The weavers of the **Pendón Verde** (the hunger riot of the Feria quarter, 1521), still marching with the green banner | Ask Espe to open the granary padlock: optional lock, reward in duende | 12 |
| | `peines` | **La de los peines** (existing actor, see 4.5) | Rewrite of her existing lines | 6 |
| muerte (ch04) | `marmoles` | **The three columns of calle Mármoles**, speaking as one | Ask after their two brothers taken to the Alameda; news if `columnas` is set | 10 |
| | `sefardi` | An unnamed traveller from Salónica de Abajo with **the key of his family's house** in the Judería, kept since 1492 as Sephardic families did | Does not want the door picked: wants the key to turn. Madeja turns it. Written with respect, light Judeo-Spanish, no joke at his expense. The encounter closest to the theme | 12 |
| | `vida` | The tile of **calle Vida**, which really adjoins calle Susona | Replaces the invented «calle Alegría» joke (`ch03.ink` 228) | 2 |
| banos (ch05) | `padilla` | **María de Padilla** at her baths | Wants to be left alone; the courtier who would not drink the bathwater («no sea que, probada la salsa, se me antoje la perdiz») is told by her. Court Castilian with `vos` | 10 |
| | `barro` | **Itimad**, kneading perfumed mud (the legend of the day of mud) | A message for al-Mutamid if Espe meets him (sets `barro`) | 8 |
| | `canos` | The keeper of the **Caños de Carmona** (the aqueduct pulled down in 1912) | Required link to ch05b, not optional | 6 |
| santaines (ch06) | `coronel` | **Doña María Coronel**, abbess, veiled (she burnt her own face to be rid of King Pedro); long dead and locally venerated: with respect | Will not have the Head of Don Pedro under her roof «ni en cabeza» | 10 |
| | `demandadera` | The convent's errand-woman who tells the tale in **Bécquer** | Gossip on everybody who comes in to Mass | 10 |
| | `hija` | **Maese Pérez's daughter**, who will not touch the keyboard since it played alone | Deepens ch06 | 8 |
| triana (ch07) | `justa_rufina` | **Santa Justa and Santa Rufina**, potters, shutting the stall early to go and hold the Giralda up; warmly, they are the city's patrons | Seen again for three lines in ch09 holding the tower while the bells ring | 10 + 3 |
| | `rodrigo` | **Rodrigo de Triana**, the Porteros' lookout, who shouts «¡Agua!» where he once shouted «¡Tierra!»; still owed ten thousand maravedís; quietly from Lepe (?) | A claim to carry to the Admiral (sets `maravedis`) | 10 |
| | `rio_toros` | Optional and for the player to approve: an unnamed thin man at the river who speaks one line about fear and bulls (a recently dead figure, never named) | Nothing | 3 |
| castillo (ch08) | `estatua` | The **straw effigy of Casiodoro de Reina**, burnt in his place in 1562 while he translated the Bible abroad | Shows that declaring the absent dead is the Office's oldest habit | 10 |
| | `olavide` | **Pablo de Olavide**, the Office's last famous prisoner, who had the first plan of Seville drawn (1771); born in Lima | A hint on the castle's layout | 10 |
| giralda (ch09) | `colon` | **Colón** in his tomb, the most travelled dead man there is (Valladolid, Seville, Santo Domingo, Havana, Seville), coy about where he is from | Asks Espe to open the urn and check that he is inside: «Poco, pero estoy.» Changes the subject if `maravedis` | 12 |
| | `hernando` | **Hernando Colón** and his library | Asks who has not returned a book | 8 |
| | `colgaos` | The Lagarto's old companions hanging in the cloister: the tusk, the bit and the rod | Ask when he will stop crying | 8 |
| sierpes (ch10) | `cerrajeria` | The masters of **calle Cerrajería**, the locksmiths' street off Sierpes, whose iron cross of 1692 now stands in the Plaza de Santa Cruz where the game begins | They make locks and hold that opening them is for bad people. Espe meets her guild | 12 |
| | `carcel` | A voice through the grille of the **Cárcel Real**, asking for paper (Cervantes, before ch10b) | Paper | 6 |
| | `tertulia` | Unnamed gentlemen of a Sierpes café arguing whether the serpent exists as it passes under the table | Nothing | 10 |
| arenal (ch11) | `elcano` | **Elcano and the eighteen**, given up for dead and back in 1522, barefoot with candles | Advice on coming back: first give thanks, then collect. Basque-built Castilian | 12 |
| | `bonifaz` | **Ramón Bonifaz**, who broke the chain in 1248 and says so | Where the chain gives: a hint for the lock | 8 |
| | `mutamid` | **Al-Mutamid**, poet-king, home by river from his exile once the chain is down | Two lines of his own verse; Itimad's message if `barro` | 8 |
| puertareal (ch12) | `goles` | **Hércules**, down from his column if `columnas` | His gate and his name | 6 |
| | `duenas` | An unnamed old gentleman among those who come home, a crumpled paper in his coat pocket (recently dead figure, never named; for the player to approve) | Nothing | 3 |

About 30 knots, some 270 lines. New flags, all optional and all with a "not set" branch: `barro`,
`maravedis` (and `columnas`, `extramuros`, `fe_vida`, `tren`, `examen`, `cabildo` from section 6).

---------------------------------------------------------------------------------------------------------

## 8. Length budget and cost

**Now** (measured by `node tools/build_story.mjs` on 28 December): 2263 spoken lines, about 31,500 words,
in 13 ink files. Per file, lines / words: ch01 84 / 1514 · ch02 176 / 3256 · ch03 247 / 3975 · ch04 159 /
2925 · ch05 193 / 3461 · ch06 219 / 3998 · ch07 173 / 3475 · ch08 199 / 3894 · ch09 167 / 3131 · ch10
199 / 3952 · ch11 235 / 5150 · ch12 147 / 3710 · ch12b 40 / 1055. The bible asks 15 to 25 minutes a
chapter: four to five hours in all.

**Planned.**

| Block | Lines | Words |
|---|---|---|
| The thirteen existing files, rewritten (about the same length, a little longer) | 2,350 | 33,000 |
| Five new chapters at 170 to 200 lines each | 900 | 16,500 |
| About thirty encounters | 270 | 4,000 |
| **Total** | **about 3,500** | **about 53,000** |

Seventeen chapters and an epilogue; six and a half to eight hours at the present pace.

**How much of each existing file changes** (my estimate from having edited every line twice; not
measured): ch01 a quarter · ch02 more than half (same beats, every line re-meant) · ch03 a quarter · ch04
a third (the three Lucero knots) · ch05 a fifth · ch06 a quarter · ch07 a tenth · ch08 a third (`juicio1`
to `oferta`, `madeja1`, `libro`) · ch09 almost nothing · ch10 a sixth · ch11 a fifth · ch12 a third ·
ch12b most of it.

**Cost outside the ink.**
- Existing levels, set pieces, mechanics, cast models, knot names, tags and flags: **unchanged**. That was
  the constraint and the design keeps it.
- Strings: chapter title of ch02 in `js/chapters/index.js`; objectives and toasts in `js/chapters/ch01.js`,
  `ch02.js`, `ch03.js`, `ch08.js`, `ch12.js`, `ch12b.js` wherever they speak of blood, of being unseen as
  erasure, of the favour, of the killing; every codex file (`js/codex/ch02.js` to `ch12.js`, `base.js`);
  the credits line in `ch12b.js`; `README.md` if it summarises the plot (I did not read it: it has
  uncommitted changes by another stream, so re-read before touching).
- New work for other streams: five districts (`alameda`, `macarena`, `caridad`, `monipodio`, `estacion`),
  five chapter scripts, five codex files, about twenty new named actors, two new stealth flavours (water,
  steam: both are "light does not reach here", which the engine already has), one large lever-frame lock
  (a reskin of the lever kind), the scales (physics), and the hooks for thirty encounters.
- Music, by the player's "ajusta la musica a lo que pida cada escena": the five new chapters each need a
  cue; tell the music stream what each scene is (lagoon at night and a far voice; a frontier and a camp;
  a church of the last things, wry; a thieves' patio, festive; a great iron station, waiting).

---------------------------------------------------------------------------------------------------------

## 9. The written andaluz, and every other voice

The rule from the player: **only sevillanos speak sevillano.** The bible's conventions, as applied in the
two passes over all thirteen files:

- Always: `pa`, `pal`, `na`, `to / toa / tos / toas`, `mu`, `po`.
- Participles and the like: `-ao` for -ado, `-á` for -ada, `-ío` for -ido; **-ida stays**.
- Final d gone: `verdá`, `usté`, `ciudá`, `mitá`, `paré`, `salú`, `Madrí`.
- Words: `miarma`, `quillo / quilla`, `illo`, `ojú`, `ea`, `enga`, `una mijita`, `la calor`, `la bulla`,
  `malaje`, `coraje`, `fatiga`, `ajolá`. `deos` (not dedos), `to el mundo`, `Edá Media`.
- `ustedes`, never `vosotros`. No leísmo. No textbook Castilian in a sevillano's mouth.
- **Never** written: aspirated or dropped s, seseo or ceceo, l for r (the one exception is `miarma`),
  infinitives without their r.
- Punctuation: ¿ ¡, accents, «comillas». Short lines.
- Contractions vary on purpose and were left as found: `pacá`, `pabajo`, `mu parriba` beside `pa arriba`,
  `pa atrás`.
- Interface text (objectives, toasts): a lighter andaluz, in Espe's voice. «Madeja» without article.
- Madeja says `tú` to Espe and `usté` to Maese, the Cuélebre and her elders.
- The Office: paperwork and anything printed is in formal written Castilian; what its people *say* is
  andaluz (they are from here), except Lucero. Receipts read «Recibí… Firmado».

Voices that are **not** sevillano, as they stand in the script:

| Who | Voice |
|---|---|
| Fray Lucero | An educated priest from Moguer: always `usté`, full participles, `-dá` endings, «este Santo Oficio», never slang |
| The Head of King Don Pedro | Royal old Castilian: «Nos», `vos` forms |
| El Cuélebre | Light Asturian: `ye`, `nun`, `nin`, `ho`, `prestar`, `-áu / -íu`, enclitics («Dijéronte»); calls Espe `guaja` |
| El Amolao | Florid andaluz with one fine word slightly wrong per speech («muy palpitaria», «discrecionalidá») |
| The British tourists (ch02) | Phrasebook Spanish |

Voices for the new figures (proposed): Hércules, plain short Castilian, «criatura» · César, third person,
clipped, a Latin tag · Blanco White, careful Spanish with English turns · the Físico, medical Latin and
verdicts · Mañara, Murillo, Valdés Leal, Monipodio and his house, Bécquer, the Sereno, the Jefe de
Estación, the saints of Triana: sevillanos, so written andaluz (Monipodio with the text's cant and wrong
words; Bécquer softly) · Rinconete, Cortadillo, Cervantes: Castilian with «vuesa merced» · Larra: dry
Madrid Castilian · Borrow: English bones, a word of caló · Mérimée: French turns · Carmen: plain, sharp ·
Fígaro: flourish · Irving: bookish · Colón: «el Almirante», a foreign vowel here and there · Elcano:
Basque word order · Al-Mutamid, Itimad: courtly, measured · María de Padilla, María Coronel: old Castilian
with `vos` · the traveller with the key: light Judeo-Spanish.

Left alone on purpose in the first pass, **and still waiting for the player's answer**: the ancients of
Below (Susona, the Vieja, Maese Pérez) and the Lagarto speak sevillano although they are centuries old or
come from Egypt. The player then said they like the crocodile as he is, which settles him. For the
others my advice is the same: they have lived in Seville longer than anybody; leave them.

Also left alone, because they are painted into textures and not text: the doormat «BIENVENÍO» and
Paqui's handwritten labels.

---------------------------------------------------------------------------------------------------------

## 10. Open decisions, contradictions and leftovers

### 10.1 For the player to decide (ask before Phase 2; my recommendation is given with each)

1. **The spine itself** (4.2). Nothing of it has been shown to the player. Recommended: show the six
   sentences of the hand-back report and the list of new chapters, and start only on a yes.
2. **Nobody dies in this story.** The Llavisés are banished, the grinders inform, Maese "leaves".
   Recommended: yes; it follows from the player's own lore.
3. **Maese Pérez made the call.** Recommended: yes. It makes him the main character the player asked for.
4. **Five new chapters and their order** (6.0); whether to build them all, and which first. Recommended:
   Alameda first (the player named it), then Caridad, Monipodio, the station, the Macarena.
5. **Three unnamed presences of recently dead people** (4.5; knots `rio_toros`, `duenas`, the voice in
   the Alameda), and the renaming of the stall-holder labelled «Niña de los Peines». Recommended: keep the
   voice and the gentleman, drop the man at the river, rename the stall-holder.
6. **The credit to the novel** (`js/chapters/ch12b.js` line 83). Recommended: once the story is ours, change
   the line to a thanks that claims no borrowing that is no longer there, for example «Neil Gaiman · por
   las ganas de mirar debajo», and add the real sources: Bécquer (already there), Cervantes, the legends
   of Seville, the Asturian cuélebre.
7. **The epilogue in which Espe becomes a legend of Seville** when she is not believed alive (4.4).
   Recommended: yes.
8. **Whether the ancients of Below keep speaking sevillano** (section 9). Recommended: yes.
9. **Espe's grandmother.** The script says she died in 2006 (`ch01.ink` 47; `ch06.ink` 61, the bollitos of
   Santa Inés). Under the lore she is alive somewhere Below, and a player will ask. Recommended: one line
   in ch03 when Espe learns the rule («¿Dos mil seis? Esa habrá cogío puerta. Las abuelas no paran»), and,
   in the shut ending, an old woman among the first through the gates with a paper bag from the convent:
   «Niña. ¿Tú has comío?» She is invented, so no care rule applies.

### 10.2 Points of the design that the successor must check against the built chapters before writing

- **ch04, the first gate.** The ink already has «Era la de mi tía Amparo. Le hicieron... lo otro, con
  ella agarrá a la llave. Y la llave no la han podío sacar» (line 172) and «La llave de mi tía. ¿La tengo
  que entregar?» (220). The device of 4.3 (dragged from the gate in mid-turn; the key will not come out
  until a Llavisé finishes the turn) was designed to fit exactly this: «lo otro» becomes «la sacaron».
- **Susona's father** (`ch04.ink` 110–130: «Los quemaron… que nadie se siente en la silla de mi padre»).
  The burning of 1481 is history and stays. Under the lore he lives Below and has never come to her door.
  That is worth two lines and must be written gravely, not explained away.
- **ch02**: read every knot for a line that only makes sense as erasure (someone else living in her flat,
  a neighbour who has never heard of her). Under the wake reading nobody has forgotten her.
- **Words of death Below**: a count of lines with muert-, matar, morir, difunt- gives ch01 1, ch02 2,
  ch03 5, ch04 6, ch05 2, ch06 1, ch08 1, ch09 1, ch10 1, ch12 2. Review each: Above people "die" (that
  is what Above believes); Below nobody says that anybody died Below.
- **No truce** is mentioned anywhere in the ink (checked by search for «tregua»). Keep it so.
- **Flags reach the ink by name**: `js/story.js` (lines 35–42) copies every ink global variable to the
  game flags and back. A new flag works as soon as each ink file that reads it declares `VAR name = ""`
  (or `false`), which also gives the "not set" branch for old saves.
- **Scale of the statues** in ch03b: whether `g.spawn` takes a scale is not known to me; ask the owner of
  `js/people.js`.
- **Facts marked (?)** in sections 6 and 7, and every coordinate.
- The order of ch10b and ch10c is the reverse of what I first told the coordinator (station, then
  patio). Reason for the change: Triana first by the buried river, then the Porteros open the postern on
  to the strip where the station is, and the station supplies the clock for ch11.

### 10.3 Left over from the first two passes (all reported to the coordinator, none resolved)

- **Ginés** (`js/chapters/ch12.js` line 64, seed 1140) still carries the parrot prop on his model, though
  since pass 2 the parrot is Colás's «arca con voces». A seed that does not select the parrot is needed
  (I suggested 997; never seen on screen).
- **`js/lock.js`** (not mine to edit) has interface text outside the conventions: «Muy fuerte» twice
  (about lines 243 and 254) → «Mu fuerte»; «La Madeja lleva el aire.» (about 356) → «Madeja lleva el
  aire.»; «pon el dedo» (about 518) → «pon el deo». The lock work has moved on since: search for the
  strings, not the line numbers.
- **Street names to check on the real map**: «callejón de los relojes» (`js/chapters/ch03.js` about line
  215: invented); «La calle de Santa Inés» (`story/ch06.ink` line 13: the convent is on calle Doña María
  Coronel); «El postigo de San Jorge» (`js/chapters/ch07.js` about line 225); «la calle Alegría»
  (`story/ch03.ink` line 228: a joke; replace with calle Vida, encounter `vida`).
- **Two men called Cosme**: I renamed the sacristan of ch06 to Eulogio Cano (speaker `Eulogio:`, actor
  `eulogio` in `js/chapters/ch06.js`; the knot is still called `cosme`) and kept the Cosme of ch10,
  whose actor id doubles as a spawn point in `js/districts/sierpes.js`.
- The codex still describes the grinders as secret police who kill (`js/codex/` entries for Amolao and
  Chiflo; the bible calls Amolao "Killer for hire" and the Giganta "Bodyguard"): to be rewritten with 5.1.
- Nothing in the script was ever played by me. Both passes were checked by compiling the ink and by the
  module check only. The test player (section 11) was never run on any chapter after my edits.

---------------------------------------------------------------------------------------------------------

## 11. What is left, in order, and how to work

### 11.1 Phase 2, in order

1. Player's yes on 10.1.
2. **`llavise/STORY.md` first**: replace "The world" opening and rule 1 with 4.1; the cast notes with
   5.1; "What really happened" with 4.3; the chapter list with 5.3 and section 6 (seventeen chapters);
   add the care rules and the voices of section 9. Everybody else works from the bible.
3. Tell the coordinator at once what other streams need (section 8, "new work for other streams"), so
   that districts and cast can start while the ink is rewritten.
4. Ink of the existing chapters, in play order, one file at a time: ch01, ch02, ch03, ch04, ch05, ch06,
   ch07, ch08, ch09, ch10, ch11, ch12, ch12b. After each file: build, module check, and a read of the
   file from top to bottom as a player would hear it.
5. Codex (`js/codex/*.js`) and the strings in `js/chapters/*.js` and `index.js`, by exact replacement.
6. Ink and beat outline of ch03b; then ch08b, ch10b, ch10c, ch05b. Hand each outline to the coordinator.
7. Encounter knots (section 7), each with its hook written out for the owner of the chapter script.
8. Link lines between chapters (6.0).
9. README, credits.
10. Test player on every chapter; then a full read-through for continuity: counts of keys, who knows
    what when (5.4), names, and the conventions of section 9.

### 11.2 Rules that keep the script from breaking the game

- Knot names, tags (`# auto`, `# auto:3.4`, `# wait:0.8`, `# shot:…`, `# sfx:…`), variables and the
  order of choices are read by the chapter scripts. Change words, not structure. A new knot is safe; a
  renamed or removed one is not.
- **Speaker labels become actor ids.** `js/story.js` line 15 lowercases the label, strips accents, strips
  a leading `el`, `la`, `don`, `doña` (and joins `fray`), and drops everything but letters and digits;
  line 16 holds an alias table (for example `viejadelcandil → vieja`, `rey → cabeza`, `maeseperez →
  maese`, `fraylucero → lucero`). A new speaker needs a label that normalises to its actor's id, or an
  alias, or the line is spoken by nobody on screen. `build_story.mjs` counts as speech only labels of at
  most 28 characters that begin with a capital.
- In `.js` files, edit only the text inside string literals, by exact replacement asserted to match once.
  Other streams are in the same files.
- Do not touch `js/ui.js`, `css/`, `js/audio.js`, `js/lock.js`, `js/districts/`, `js/people.js`,
  `js/chars.js`: report what they need to their owners.

### 11.3 Tools

- Build the dialogue: in `llavise/`, `node tools/build_story.mjs`. It compiles every `story/*.ink` to
  `story/*.json` (files sort by name, so `ch03b` falls after `ch03`), prints `ok` or `FAIL` per file and
  the totals, and exits non-zero on any failure. Needs only Node; works on Windows as it is.
- Module check: `handoff/tools/chk.sh` parses every game script as an ES module and prints `modules
  checked`. It has the Linux path `/home/user/torchnep/llavise` written in: change it to the checkout's
  path and run it from Git Bash, or run the same `node --input-type=module --check < file` loop in
  PowerShell.
- Test player: `handoff/tools/run.mjs` (with `slot.sh`) drives a headless browser through one chapter
  with `?bot=chNN&speed=8&q=low` against a local server on port 8801 and writes screenshots and a log.
  In the container it took about ten minutes a chapter and I never ran it. On a PC with a graphics card
  simply play the chapter. The paths inside both scripts are Linux paths under
  `/tmp/claude-0/s/125024575263/scratchpad/`: see `handoff/tools/` and `handoff/HANDOFF.md` for what the
  coordinator changed.
- Nothing external has to be fetched again for the story. For the facts marked (?), a reference work or
  the city's own pages; the map data is in `llavise/tools/map/`.
