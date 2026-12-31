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

## The people: calm comic figures

Since 31 December 2026 the people of near scenes are drawn as in a printed comic: true human proportions, thin ink lines, flat colour with one soft shadow. (`"people": "comic"` in `box/channel.json`, code in `engine/library/paint/comic/`. The horror channel keeps its own painted people.)

The user rejected the figures before them: arms like a cross or crossed wrongly, bodies like rubber, big heads without a neck, a head that shakes while it speaks, hair that disappears. So these rules hold for every shot:

1. **One hand does something, the other one rests.** Never both hands in the air.
2. **One pose for one line.** Change it only on the word where the feeling changes. Not more than two poses in one shot.
3. **Head and chest look the same way.** The body turns a little, the eyes do the rest.
4. **The mouth and the eyes speak, not the head.** The engine keeps the head nearly still.
   A person who had another pose in the last shot starts the new one with `"actors": [{ "who": "guard", "act": "stand" }]`; an `act` at second 0 still shows half a second of the old hand.
5. **No difficult body work in the picture**: no picking up from the floor, no bending down, no hug. Show the thing on the floor near, cut, and the person already holds it.
6. **Standing calm is good, a picture that stays the same is not.** Life comes from the cut, the slow camera (`creep` and `push-in` also slide a little to the side by themselves), lamps, petals and guests behind them.

| Pose (`act`) | Use it for |
|---|---|
| `talk`, `explain` | speaking: one open hand; `explain` with the other hand behind the back (Master ji) |
| `swear` | "me? never": hand on the own chest |
| `stop` | "no!", "nobody went out": palm to the front |
| `point`, `show`, `read` | a direction; a thing held to the side, so that everybody sees it; a paper before the chest |
| `shrug` | "how should I know" |
| `pray` | asks for pardon: folded hands |
| `gasp`, `afraid`, `cry` | hand at the throat; one fist at the chest, the other hand at the belly; hand at the eye |
| `think`, `hips`, `behind`, `wait` | listens and doubts; is angry; old man or policeman listens; hands before the belly |
| `salute`, `stand`, `sit`, `kneel` | guard greets; nothing; bride on the chair with the hands in her lap |

## Arm and body are one piece

The user rejected the shoulders of the first comic people (31 December 2026: "hand position joint with the body is weird"). An arm looked like a tube glued on the chest. How a drawn person must be built, learned from "Kala Kavach":

1. **One line round body and sleeve.** From the neck over the shoulder down the arm in one stroke. No line, no dark edge and no shadow between shoulder and chest. Only a short fold at the armpit says where the arm begins.
2. **The shoulder is round and slopes down from the neck.** Not a ball on top, not a corner.
3. **The chest turns only a little (26 degrees at most), the head turns more.** A body from the side hides one shoulder, and then the arm seems to come out of the chest.
4. **Cloth lies on the shoulder, the arm comes out from under it.** Sari end, scarf and waistcoat go over the shoulder. The lower arm is before all of them. The edge of a waistcoat follows the sleeve.
5. **The elbow is seen.** It hangs down or goes to the side. An arm that points straight at us becomes a short stub: move the hand to the side or across the chest.
6. **Not two fists at the chest.** One hand at the chest, the other at the belly or down.
7. **A thing in the hand is held to the side (`show`), against the empty background.** `read` is for a paper before the chest.

New pose or new clothes? Draw all people with it, large, looking left and right (`samples raaz-ka-naksha near-poses`), and look at the shoulders before anything else. The test "an arm grows out of the body" in `engine/tests/comic.test.ts` finds an edge at the shoulder by itself.

## Neck, collar, folded hands

The user marked these in red on 31 December 2026 ("coller of the shirt look weird, fix in skill for all next character and video"). The engine draws them right for everybody now; these rules are for new clothes and new people.

1. **The neck is a round pillar, not a flat piece of skin.** Shadow of the jaw under the chin, one muscle from behind the ear to the pit of the throat, the throat of a man, collar bones in an open dress. Skin runs from the neck into the neckline without an edge across it.
2. **A collar goes round the neck.** Its inner side is seen behind the neck, the neck comes out of it, no skin beside it or below it. From behind too.
3. **Shirt and uniform**: a band stands at the neck, a leaf with a point falls over it to each side, the top button is open. **Kurta, sherwani**: one even band that meets at the front, below it the strip with the buttons. **Waistcoat**: a V with a seam along its edge, the kurta with its buttons is seen in it.
4. **Folded hands are drawn as one thing**: the back of the near hand, the edge of the far one, the thumb at the chest. Each wrist stays on its own side; sleeves never cross.
5. **Cloth that lies on cloth throws a small shadow**: collar on shirt, waistcoat on kurta.
6. No gap between ear, hair and neck. Drops of sweat run at the temple when somebody wears a cap.

New clothes with a collar (`engine/library/paint/comic/clothes.ts`): give them `behind: nape(colour)`, `hole: opening(…)` and `front: collar(…)` or `band(…)`. Never draw skin over a collar.

## Guests in the background

"What is that object just bouncing in background?" (31 December 2026). The guests were small shapes on three sheets, and each sheet hopped as a whole. Now they are real small people, drawn like the people in front (`engine/library/paint/comic/crowd.ts`):

- `paintGuests({ groups: [...] })` once, `showGuests(s, guests, { slide, drop })` in `draw`. Pattern: `gate.ts`.
- **Groups of 2 to 4 who talk or listen, one or two groups who dance.** Near groups larger and lower in the picture, far ones smaller and higher.
- Everybody has an own beat and stands on the own feet. Never move a whole sheet of people up and down.
- A recording (`cctv`) shows people at their normal speed. Only the clock runs fast.
- A thing that matters must be known at once: the radio on the chair has a handle, a loudspeaker, a window with numbers and an aerial, not only a box.

## The same person on the map and near

A person must look the same everywhere: same face, cap, clothes, colours. Since 31 December 2026 everybody of the cast is drawn on the map, on the cards and in the round window with the drawing of the near scenes (`engine/library/map/comic.ts`). You write nothing for it.

- The look comes by itself from the map look of the person (`engine/library/map/near-look.ts`): suit becomes a long coat, cook and waiter become kurta and shirt. `"paint": { "look": … }` in `box/people` changes single things, for example nose, jaw or a print.
- The crowd stays small dolls. That is right: nobody has to know them again.
- Last map picture before a dive and first near picture: same person, same side, same place, same mood.
- On the map a comic person cannot dance or play the drum (they only stand). Give that to the crowd.

## More about poses

Other act names still work and take the nearest pose. `check` says when a name has none. All poses in one picture: `box/samples/near-poses.png` (new drawing of it: `samples raaz-ka-naksha near-poses`).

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
- `size`: `wide` the place and three people, `full` head to foot, `half` head to belt (the usual picture for speaking), `face` head and shoulders, `eyes`.
- `move`: `push-in`, `creep`, `pull-out`, `left`, `right`, `static`, `drift`, `follow`.
- Change the size or the person with every cut: wide, half, face. About one face in four shots.
- **Two people who talk**: `"look": ["guard", "pihu"], "size": "half"`. Both are seen to the belt, one on each side. Let them stand 1.2 to 1.6 m apart.
- **Over the shoulder**, the strongest picture for a question or a lie: the camera looks at the speaker with `half`, and the listener stands near us with the back to us, `"actors": [{ "who": "pihu", "at": [x + 0.6, 1.3], "face": "away" }]`. The engine makes the listener dark and out of focus.
- The one who speaks is alone and sharp in the picture. Who is not needed gets another place with `actors`, so that nobody is cut in half at the edge.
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

Write the person once in `box/people/*.json`; the near look is made from it. `"paint": { "look": { … } }` only for what should be different near. Then draw the person large, to both sides, from the front and from behind, and look at neck, collar, shoulders and hands. One thing that nobody else has: cap, ponytail and bag, bald head with glasses, purple sari, red veil.

## What other films teach

The user showed three films for this look (31 December 2026). We look and learn, we copy nothing.

| Film | What we take from it |
|---|---|
| "Kala Kavach" (Dark Cherry), the user's favourite | half and face pictures, over the shoulder, calm poses with one hand, dark warm background out of focus, a cut every 2 to 4 seconds; body and sleeve in one line, chest nearly to the front, cloth over the shoulder, the same drawing of a person everywhere |
| "Why Didn't Vishnu Save Jaya and Vijaya?" (Maya Effects) | one warm light for the whole scene, strong shadow on the wall, a dark person near the camera for depth, near pictures of things |
| "What If You Woke Up In The Maratha Empire?" (Homie) | body to the front, one arm works and one hangs, very simple places. More useful for Kal Subah Se |

"Kala Kavach" looks like pictures from an AI tool or a hand drawer. We draw by code: near to it, not the same. Say this honestly.

## Look at it before you show it

- Still of every shot first, then the small preview, then full size.
- **Shoulders first, then hands.** In every shot and for every person: is there one line from the neck over the shoulder to the elbow, without an edge on the chest? Where are both hands? Could you stand like this yourself?
- **Neck and collar.** Is there a shadow under the chin? Does the collar go round the neck? No edge across the skin, no skin under the collar?
- **The background.** Look at it for two seconds as a video: does anything hop, or is there a thing that nobody can name?
- **The same person everywhere.** Put the map picture and the next near picture side by side: same face, same clothes?
- Head on the neck, hair there, face and body to the same side?
- Take a picture in the middle of a pose change too, not only at its end.
- A caption never has one word alone; the words are the words of the script.
- After a change of drawing code `preview` draws the shots again by itself, on the map too (since 31 December 2026).
- Is somebody cut in half at the edge? Is the clue behind the words?
- In the dark: can you still see what happens?
