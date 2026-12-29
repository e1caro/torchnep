# Encounters: the optional meetings of chapters 4 to 12

Lists followed: `handoff/story/HOOKS_A.md` and `handoff/story/HOOKS_B.md`. All of them are staged, and also "People the endings speak of". Left out by order: `rio_toros`. Chapters 2 and 3 belong to the main session.

## How one is made
`js/chapters/encuentro.js`: `encuentro(g, knot, at, label, { from, to, fov, move, stand, face, r, visit, before, after, icon })`, called from a short function per encounter in the chapter file. For somebody who sits in a long habit, `manta(g, id, color)` in `ch06.js` lays a rug over the knees (the trousers of the street people come through a habit when they sit). Same file: `inHand`, `onBody`, `enBrazo`, `gafas`, `frente`.
`visit` (metres, or `{ r, door, sec }`) makes the test player go and play it; the bot's last line says `seen <knots>`. An encounter without `visit` is not tested by anybody.

| Chapter | Encounters (knots) |
|---|---|
| 4 | marmoles, sefardi, vida |
| 5 | padilla, itimad, canos (not optional: the way out) |
| 6 | demandadera, hija, coronel |
| 7 | rodrigo, justa_rufina |
| 8 | estatua, olavide |
| 9 | colon, hernando, colgaos; Justa and Rufina at the belfry |
| 10 | carcel, tertulia, cerrajeria |
| 11 | elcano, bonifaz, mutamid |
| 12 | goles (Hercules), duenas (the old gentleman, no name given); shut ending: `familia(g)` |

`familia(g)`: great-grandmother in a chair, two aunts, Madeja's mother only if `tren == "aviso"`, Blanco White only if `extramuros == "blanco"` (body `irving`, seed 3, as in Extramuros), the grandmother. Its steps follow the flag `fin_llega` 1 to 4, set by tags in the knot `oficio`. Maese Pérez is hidden before `sigue` in both endings.

## Things others may trip on
- `js/game.js`: the bot's detour (`visit`, `botSeen`, `visit.sec`).
- Chapter 11: beat `fin` starts at `noray` when resumed (at `cantil` it jumped straight to chapter 12). The bot waits there for al-Mutamid.
- Chapter 12: the people who strolled in the side street now stroll in the main one; Hercules stands in its mouth.
- `story/ch04.ink`: first line of `vida` reworded. Everywhere else in the ink only tags (camera, flag, pose, face, wait).
- Solid boxes of chapters 4 to 12 baked again with the new props.

## Checked on 28 December (desktop PC)
- Test player on low, speed 8: chapters 4 to 12 done, 0 warps, 0 errors, every encounter seen. Chapter 12 with both endings, with and without the two flags.
- The same runs once more after the main branch came in (39da568, denser bodies and street things): clean again, chapter 10 without its warps. With the new bodies looked at again on high: coronel, estatua, olavide, colon, elcano, bonifaz, mutamid, duenas and the family of the shut ending. The other encounters were last looked at before that merge.
- `&guia=1` (before that merge): no LOST in these scenes. LOST in chapter 7 (two) and chapter 10 (`huida`, `portales`, with 5 warps) are outside them; the version without the encounters was not run to compare.
- `dialogos.mjs` on chapters 4 to 12, flagged pictures looked at. Run before that merge. Chapter 11 was cut by its time limit, and chapter 12 was run before the family scene, which was looked at line by line with another script. Flagged and left as they are: the traveller of chapter 4 a little close, Espe with her back turned reading «Vida», Bonifaz' picture of the drum.
- `node tools/recorre_story.mjs`: nothing to report.

## Not checked, not done
- A phone, medium and ultra, and a person playing with the keys.
- After `cae` the organ keys do not move by themselves, as HOOKS_B asks.
- Open ending, `lejos`: the neighbour's lit window (voice only).
- Blanco White carries Irving's notebook, not the umbrella of Extramuros.
- `caught` of the grinders (chapter 11): nobody looked whether an animation still raises a blade at Espe.

## Who deserves a body of their own (best first)
1. **La abuela** (12): seventy-five, very short, round; dotted headscarf knotted under the chin, thick glasses, brown coat, flat shoes, convent paper bag.
2. **Al-Mutamid** (11): fifty-five, thin fallen king; faded striped robe, turban coming undone, grey beard, bare feet, iron ring on one ankle.
3. **Elcano** (11): forty, starved and sunburnt; long torn shirt, bare feet, cracked lips, short beard, straight back, lit candle in both hands.
4. **Olavide** (8): fifty, enlightened gentleman in disgrace; powdered wig askew, green embroidered coat, white stockings, irons on wrists, chalk behind the ear.
5. **Colón** (9): fifty-five, tired traveller; white hair, red cap, worn long coat, sitting on a suitcase covered with five contradictory labels.
6. **María Coronel** (6): thirty, tall Clarisa; black veil over half her face, scar of burning oil glimpsed, wool habit, quiet hands.
7. **Rodrigo de Triana** (7): thirty, sailor; striped shirt, wool cap, bare forearms, hand shading his eyes, card «SE ME DEBE» on his chest.
8. **Justa and Rufina** (7, 9): two sisters of about twenty; rolled sleeves, clay to the elbows, aprons, hair tied up, one laughing, one serious.
9. **María de Padilla** (5): twenty-seven, pale lady standing in water; wet gown, loose dark hair with a gold circlet, pearl earrings, amused look.
10. **Itimad** (5): twenty-five, laughing queen; silk robe hitched to the knee, clay on feet and hands, dark braid, bracelets, cinnamon on her fingers.

Good enough with the bodies they have: Bonifaz, Hernando, the novice, the errand woman, the water-pipe man, the traveller of Salónica, the four of the wake, the locksmiths, Madeja's mother, the old gentleman.
