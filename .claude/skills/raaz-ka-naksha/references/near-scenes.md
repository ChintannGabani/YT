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
| `call` | speaks on the telephone: the hand with the phone at the ear, the other one rests |

## Arm and body are one piece

The user rejected the shoulders of the first comic people (31 December 2026: "hand position joint with the body is weird"). An arm looked like a tube glued on the chest. How a drawn person must be built, learned from "Kala Kavach":

1. **One line round body and sleeve.** From the neck over the shoulder down the arm in one stroke. No line, no dark edge and no shadow between shoulder and chest. Only a short fold at the armpit says where the arm begins.
2. **The shoulder is round and slopes down from the neck.** Not a ball on top, not a corner.
3. **Who stands and speaks turns the chest only a little (26 degrees at most), the head turns more.** A body that stays from the side hides one shoulder, and then the arm seems to come out of the chest. Only who turns round passes the side (next section).
4. **Cloth lies on the shoulder, the arm comes out from under it.** Sari end, scarf and waistcoat go over the shoulder. The lower arm is before all of them. A waistcoat reaches on both sides nearly to the end of the shoulder, and its end there is round. Before an arm that hangs behind the body it has no deep arm hole and no line lies in the white sleeve.
5. **The elbow is seen, and it is under the shoulder.** It hangs down or goes to the side. An elbow as high as the shoulder makes a stump (the user on the first phone pose: "hand with mobile looks bad very bad"): bring the wrist lower and further to the front, then the upper arm goes down and the lower arm comes up. An arm that points straight at us becomes a short stub: move the hand to the side or across the chest.
6. **Not two fists at the chest.** One hand at the chest, the other at the belly or down.
7. **A thing in the hand is held to the side (`show`), against the empty background.** `read` is for a paper before the chest.

New pose or new clothes? Draw all people with it, large, looking left and right (`samples raaz-ka-naksha near-poses`), and look at the shoulders before anything else. The test "an arm grows out of the body" in `engine/tests/comic.test.ts` finds an edge at the shoulder by itself.

## Turning round, and the side on which things are

The user rejected a person who got narrow while turning (1 January 2027: "character like change postion 360 then like collapsed character"). Since then a turn is a real turn.

- **From us to the back in 0.9 seconds:** first the head, then the body, two small steps. For some pictures we see the person really from the side (`comic/side.ts`: side of the face, then half from behind). Nobody is squeezed, ever. You write only `{ "do": "turn", "who": "maa", "to": "away" }`. A walk away from us turns first by itself.
- **They turn over the side to which they look.** Before a turn to the left, let the person look left.
- **What is worn on one side stays on that side of the body**, whichever way the person looks: sari end on the left shoulder, pocket on the left chest, name plate on the right chest, bag at the right hip. A new piece of clothing asks `leftOf` in `comic/clothes.ts`, never the direction of the look.
- **Hands that change their work pass the side of the body first.** The engine does it when somebody turns to the other side.
- **New person, hair, hat or clothes? Run `samples raaz-ka-naksha near-turns`** and look at `box/samples/near-turns.png`: everybody from the front, the side, half behind, behind, with a phone and talking. Does something disappear, stick out or change its side? (1 January 2027: the veil of the bride was gone from behind, and nobody had looked.) The tests in `engine/tests/turning.test.ts` and `faces.test.ts` find equal faces, squeezed bodies, jumps and clothes that change the side.

## Faces

- **Two people never have the same face.** The user saw mother and bride side by side and asked: "same same face is there?" (1 January 2027). There were different clothes and hair, but one face for all women.
- Nine faces (`library/paint/comic/faces.ts`, pictures in `box/samples/near-faces.png`): oval, round, long, square, heart, soft, sharp, broad, narrow. They change width, jaw, chin, eyes, brows, nose, lips and the parting of the hair.
- **New people get a free face by themselves**, from their name. The same name keeps its face in other clothes (bride in red, bride in the old dress). Only when the story needs a certain face, write `"face": "sharp"` into the look. Regular people of the box always have `face` written down.
- **Age is seen too:** somebody with `"age": "adult"` and grey in `hairColor` (mother `#4a403a`, father `#8a817a`) gets the lines of about fifty years and grey strands. A bride has dark hair and no lines.
- In a small face on the map nobody has narrow or tired eyes: they would look shut. The engine opens them by itself.
- Two people who stand side by side need three differences: face, hair or age, main colour.

## Mirrors

A mirror shows the other side: who looks at us is seen **from behind** in it, who looks into it shows the **face**. Never copy the person as we see them. In the code of a place: `s.reflected(depth of the glass, …)`, cut to the glass (`inMirror` in `kamra.ts`). In the room of the bride: spot `in-mirror`, camera `"look": [2.3, 0]`, size full, then her face is in the mirror.

## Neck, collar, folded hands

The user marked these in red on 31 December 2026 ("coller of the shirt look weird, fix in skill for all next character and video"). The engine draws them right for everybody now; these rules are for new clothes and new people.

1. **The neck is a round pillar, not a flat piece of skin.** Shadow of the jaw under the chin, one muscle from behind the ear to the pit of the throat, the throat of a man, collar bones in an open dress. Skin runs from the neck into the neckline without an edge across it.
2. **A collar goes round the neck.** Its inner side is seen behind the neck, the neck comes out of it, no skin beside it or below it. From behind too.
3. **Shirt and uniform**: a band stands at the neck, a leaf with a point falls over it to each side, the top button is open. **Kurta, sherwani**: one even band that meets at the front, below it the strip with the buttons. **Waistcoat**: a V with a seam along its edge, the kurta with its buttons is seen in it.
4. **Folded hands are drawn as one thing**: the back of the near hand, the edge of the far one, the thumb at the chest. Each wrist stays on its own side; sleeves never cross.
5. **Cloth that lies on cloth throws a small shadow**: collar on shirt, waistcoat on kurta.
6. No gap between ear, hair and neck. Drops of sweat run at the temple when somebody wears a cap.

New clothes with a collar (`engine/library/paint/comic/clothes.ts`): give them `behind: nape(colour)`, `hole: opening(…)` and `front: collar(…)` or `band(…)`. Never draw skin over a collar.

## Walking and running

The code is `engine/library/paint/comic/gait.ts`, for the map and the near scenes alike. Nothing is recorded, every moment of a step is worked out.

- **A foot on the ground stays where it is.** Heel down, foot rolls flat, body goes over it, heel up, toes push off, leg swings through. A test measures it (under 2 cm).
- **The legs go where the walk goes**, to the side too. The chest turns up to 46 degrees with them, the face stays visible.
- **Long quiet steps**, about two in a second. On the map a walk without `"speed"` takes its time when the shot has time; else it is as fast as before.
- **A run is not a fast walk:** moment in the air, heel up behind, high knee, body leans, elbows bent, fists. Above about 2.3 metres in a second a walk becomes a run by itself.
- **Arms swing against the legs**, softly (about 17 degrees). Not wider: it looks like a sleepwalker.
- **Cloth goes with the legs:** the thigh pushes the long shirt, the knee pushes the sari, the feet show under the hem, scarf, plait and sari end stay behind.
- Old people make shorter steps and lean forward. In a near scene `"style": "careful"` or `"tired"` works too.
- Give a walk at least 2 seconds and 2 metres in the picture. A run needs 3 metres.

## Standing, listening, speaking

Since 1 January 2027 nobody stands like a statue. The engine does all of this by itself, on the map too; you write nothing (`engine/library/paint/comic/life.ts`).

- **Who stands rests on one leg**, and changes the leg every few seconds. The feet stay on their place. Everybody has an own time.
- **People blink unevenly**, sometimes twice, and the eyes make small jumps.
- **Who listens looks at the person who speaks**, and nods a little at the end of a sentence. Who speaks looks at the partner.
- **Every part of a sentence has one strong word.** On this word the open hand goes out a little, the brows go up, the head nods 3 degrees. Not more: the user rejected heads that shake.
- **A new pose comes in order:** eyes, head, the hand that works, the other hand, then it settles softly.

What you still decide:

- `look` in the script is stronger than the look of the engine. Somebody who hides something looks away: `{ "do": "look", "who": "mama", "to": "right" }`. `"to": "ahead"` takes it back: then the person looks nowhere by itself.
- The strong word comes from the sentence. Write one important word in each part (नहीं, किसने, a name, a number), then the hand knows where to go.
- Give a new pose 0.9 seconds before the cut. Sitting down and standing up need the same.

## Hands and things

Four actions, only in near scenes. All of them need `"who"` and `"to"`.

| `do` | What happens | `to` |
|---|---|---|
| `touch` | the hand goes to something of the place and comes back (door, switch); the next `touch` turns it back | a name of the list `touch` of the place |
| `take` | the same, and the thing stays in the hand | a name of `touch` that gives something, or `pocket` with `"value": "phone"` |
| `put` | back to its place | the same name, or `pocket` |
| `give` | both hands meet, the thing changes its owner | a person 0.7 to 1.3 m away |

```json
"actors": [{ "who": "aarav", "at": "counter" }],
"actions": [
  { "at": 0.6, "do": "take", "who": "aarav", "to": "telephone" },
  { "at": 1.4, "do": "act", "who": "aarav", "value": "call" }
]
```

- **The eyes go first, the hand arrives after 0.6 seconds.** Only then the door opens, the light goes out, the sound comes. Write no `show` or `move` for it, the touch does it.
- **Stand right.** Every thing has a spot in front of it (`node src/cli.ts show near --channel raaz-ka-naksha` prints all spots and things, and the list below). `check` says how many centimetres are missing.
- **One thing at a time.** First take, then speak. A walk begins when the hand is back (about 1.2 seconds after the touch).
- **Show the hand.** Size `half` or `full`. Who phones (`act` `call`) turns a little aside by itself, so that the phone is at the ear that we see, and turns back after it. Your own `turn` within half a second of the `act` is stronger.
- Small things that lie on the floor: still no picking up. Show them near, cut, and the person holds them.

## Faces

- Every mood must be readable without a word, also small on the map. `happy`: eyes narrow, cheeks up. `angry`: brows down in the middle. `sly`: one brow up. `shock`: big eyes, open mouth.
- A small face shows more than a large one (bigger eyes and brows, thinner lines). Without that, women on the map looked as if they wore sunglasses.
- Change the mood at the word that hurts, not at the beginning of the line.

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
| `aspatal` | hospital at night: chairs before the operation theatre, long corridor, counter with the telephone | none | `lal-batti` (red lamp, burns from the start), `andhera` 0 to 1, `ghadi` (time on the clock in hours: 22.75) |
| `kamra` | room of the bride: mirror table with bulbs (the mirror shows who sits before it), green cupboard with an old red dress, door to the garden, bed with gifts, window to the party | none | `darwaza`, `ghanti` (phone rings), `andhera` 0 to 1 (power cut: the moon shines in, faces stay visible), `ghadi`; gone with value 1: `phone`, `joda` (old red dress), `mithai` (sweets), `chudi` (box of bangles) |

Spots are in the file of the place, under `spots`.

What hands can use (`touch`):

| Place | Name | Spot to stand on | What it does |
|---|---|---|---|
| `aspatal` | `darwaza` | `at-door` | the door of the operation theatre opens into the bright room; the next touch shuts it. Walk `"to": "inside"` goes through |
| `aspatal` | `bijli` | `switch` | the switch: dark, and light again |
| `aspatal` | `telephone` | `counter` | gives the receiver with its cord. It rings with `{ "at": 0.1, "do": "move", "name": "ghanti", "value": 1, "dur": 0 }` and `{ "at": 0.1, "do": "sfx", "name": "phone" }`; value 0 when it is taken |
| `kamra` | `darwaza` | `at-door` | the door to the garden opens; the next touch shuts it. Who stands at `outside` is seen only while it is open |
| `kamra` | `phone` | `mirror` | the phone on the table: `take` and `put`. It rings like the telephone of the hospital |

A new place gets such a list too: what does a hand do there every day? A door and a switch are the first two. Shared tools for a new room (wall sheet, clock, a door that swings, chains of bulbs, points on the floor) are in `box/paint/kaam.ts`. Pattern: `touch` in `aspatal.ts` (`at` in metres, `hand`, and `then` for what changes or `gives` for what one can take).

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
- Lines on the floor (tiles, joints, a painted arrow) are sharpest when they are drawn live with `depthOf` (`tiles` in `aspatal.ts`), not in the floor sheet.
- Many soft shadows: draw them all on one small sheet and blur it once. A blur for every shadow took half the time of a picture.

### A place must feel like itself

The user, 1 January 2027: "if hospital then it should feel like hospital, current it not". The hospital of the first long film was a sofa of the wedding house. So:

1. **Never borrow a room.** A scene stands in its own place. When the place is missing, draw it before the film, or write the scene for a place that exists.
2. **Cover the people with your hand.** Do you still know in one second where you are? If not, the place is not ready.
3. **Six things make a place real.** Hospital as the example:
   - its own light (cold tubes, one of them flickers) and its own wall (oil paint, cream above and green below, marks of trolleys);
   - signs that everybody knows, in Hindi (ऑपरेशन थिएटर, वार्ड 1, कृपया शांति बनाए रखें);
   - the things that stand there every day (steel chairs, drip, wheelchair, red fire bottle, files, one telephone);
   - a floor that behaves like the real one (polished stone gives lamps and walls back);
   - somebody who belongs there and works, far behind (a nurse goes through the corridor);
   - its own sound (lamps hum, far away a machine beeps, the clock ticks).
4. **A view into the depth:** a corridor, a window, an open door. A flat wall behind people looks like a stage.
5. **Clocks and calendars tell the truth of the case.** Set `ghadi` in every shot that shows the clock.
6. **Look at a real photo or remember a real one** before you draw: which colour has the wall, what hangs there, what stands on the floor? Ten true small things are better than one big decoration.

## A new person, near

Write the person once in `box/people/*.json`; the near look is made from it. `"paint": { "look": { … } }` only for what should be different near. Then draw the person from all sides (`samples raaz-ka-naksha near-turns`), and look at neck, collar, shoulders, hands and back. Body, turn, phone and walk come from the engine, so a new person has them without any work.

Drawn for everybody, with every dress: bag, bangles, bindi, cap, earrings, garland, ghunghat, glasses, mehndi (henna to the elbow), nosepin, safa, shawl (its colour is the fifth of `colors`), veil. Hair: bald, bob, braid, bun, curly, long, loose, messy, ponytail, short, side. **Not drawn yet: apron, gajra, muffler, and an own dress for a child** (a frock becomes a small salwar kameez, and a suit becomes a sherwani). `check` says "Nobody will see …" when somebody wears something that is missing. Then draw it first, or leave it out of the story.

 One thing that nobody else has: cap, ponytail and bag, bald head with glasses, purple sari, red veil.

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
- Take a picture in the middle of a pose change too, not only at its end. The same for every `touch`, `take`, `put` and `give`: is the hand really on the thing?
- A caption never has one word alone; the words are the words of the script.
- After a change of drawing code `preview` draws the shots again by itself, on the map too (since 31 December 2026).
- Is somebody cut in half at the edge? Is the clue behind the words?
- In the dark: can you still see what happens?
