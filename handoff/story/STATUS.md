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
