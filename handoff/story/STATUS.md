# Llavisé — story stream: STATUS for the successor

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
| 9 | The travelling market under truce, where no one may harm another | El Jueves as hub (ch03) | **C/B** | El Jueves is a real weekly market in calle Feria since the thirteenth century, fixed, with no truce. Keep; make sure no line speaks of a truce or of the market "moving" (none found by eye; grep `tregua` when rewriting) |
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
   hoard). **What Above still has, Below lacks or has only as a shadow** (the Giralda Below hangs downward;
   the Arco de la Macarena, which still stands Above, is only a gap Below).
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
