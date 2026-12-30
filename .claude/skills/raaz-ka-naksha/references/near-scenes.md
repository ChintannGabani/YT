# Near scenes: the painted places

Since 30 December 2026 a film of this channel has two kinds of pictures. The **map** shows where everybody was. A **near scene** shows the people at eye level in a painted place: faces, hands, lies, tears. The engine changes between them with a short dive of the camera. You write nothing special: a scene whose `place.type` has a file in `box/paint/` is drawn near, every other scene is the map.

Model film: `videos/raaz-ka-naksha/bhola-ka-jhooth/film.json` (80 seconds, 20 shots). Copy its way of writing.

## When near, when map

| Near scene | Map |
|---|---|
| Somebody speaks, lies, cries, is afraid | Where are the ways out? Who stood where? |
| The moment itself: light goes out, chair is empty | Way of a person, time, distance |
| A clue in the hand or from very near | Two clues side by side, the count, the solution |

- Start near, with a person in the first picture. The map comes when the first question about a place comes (second 10 to 15).
- Go to the map for 2 or 3 shots, then back. About one third map, two thirds near.
- A dive is a cut that people feel. Not more than one in 8 seconds.

## The script: every line needs three things

1. **What does the person do?** An act: `salute`, `stop`, `shrug`, `pick`, `point`, `pray`, `cry`, `hips` …
2. **What does the person feel?** A `mood`: calm, happy, sad, worried, angry, shock, sly, cry, scared …
3. **Whom does the person look at?** `look` or `turn` to a person or to the thing that matters.

A line without these three is two dolls that wait. More rules for the words:

- One short sentence in one shot. The next sentence gets the next shot.
- The words say one thing, the picture shows another: Bhola says "मैं नहीं हिला", then we see the empty chair.
- After a caught lie: 1.5 seconds without words, only the face.
- A wrong answer before the right question. Pihu says what the viewer thinks, Master ji breaks it.
- The first four seconds: how many people, one person, then something goes wrong.
- The end asks one question that the viewer can answer from what was shown. All clues must be in the film. Do not tell the answer of a long case in a short film.

`node src/cli.ts story <name>` gives points for time and shape. Aim for 90 or more.

## Camera in a near scene

`"camera": { "look": …, "size": …, "move": … }`

- `look`: a person, a spot, `[x, z]`, or the name of a near picture of the place (`cctv`, `sandal`).
- `size`: `wide` 3.6 m high, `full` 2.3, `half` 1.7, `face` 0.7, `eyes` 0.48.
- `move`: `push-in`, `creep`, `pull-out`, `left`, `right`, `static`, `drift`, `follow`.
- Change the size with every cut: wide, half, face. About one face in four shots.
- At `full` the picture is about 4 m wide. People at the edge get cut: keep them within 1.7 m of the middle.
- The captions lie low in the middle. A small thing on the floor must lie at the side of them.

## The places

| Place | What | Near pictures | Switches (`show`, `hide`, `move`) |
|---|---|---|---|
| `gate` | wedding gate at night, guard, red chair, camera on the wall | `cctv` | |
| `manch` | stage with the gold chair of the bride | `sandal` | `andhera` 0 to 1 (power cut), `sandal`, `rui` 0 to 1 (cotton comes out) |

Spots are in the file of the place, under `spots`.

Power cut: `andhera` to 1 in 0.12 s, half a second later to 0.7, so the eye gets used to the dark and sees the shape that runs. The light comes back with a flicker: 0.35, 0.8, 0.

## A new place: `box/paint/<id>.ts`

Take `manch.ts` as the pattern. Three parts, in this order:

1. **Painted once** (`paint()`): sky, far things, back wall, big furniture, floor, dark shapes near the camera. Here goes all the detail, because it costs time only once.
2. **Drawn for every picture** (`draw(s)`): put the sheets in order from far to near, then lamps that glow, cloth and petals that move.
3. **The list**: spots, lamps, tones, switches, near pictures.

What makes it rich and not flat:

- Five depths or more: sky, far, wall, people, near and out of focus.
- Something moves in every depth: far guests dance, small lamps glow, petals fall.
- Dark at the edges, warm light where the people stand. `gloom: 0.45` for a feast, 1 only for horror.
- Flowers come from `phool.ts` (`flower`, `garland`, `hanging`). Never use `shadowBlur` for many small things: it hung for a minute.
- One strong colour for each place: red for the stage, blue night and gold for the gate.

## A new person, near

The person needs a second look for near scenes: `"paint": { "look": { … } }` in `box/people/*.json`. Same colours as on the map, so the viewer knows them again. Clothes and hair: `engine/library/paint/people.ts` (OUTFITS, HAIR, WEARS). One thing that nobody else has: cap, ponytail and bag, bald head with glasses, purple sari, red veil.

## Look at it before you show it

- Still of every shot first, then the small preview, then full size.
- Does a hand cover a face? (`listen` and `scratch` do.) Take another act.
- Is somebody cut in half at the edge? Is the clue behind the words?
- In the dark: can you still see what happens?
