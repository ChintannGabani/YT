# The map and the shots

Contents: how a film.json looks · places and positions · people · camera · times · actions · cards · recipes · mistakes that happened

`references/every-move.json` has every action once. `box/samples/place-<id>.png` has the plan with metres, spots, doors, crowds and lamp groups.

## One scene

A scene goes on from shot to shot. People stay where they walked to, doors stay open, lamps stay off, marks stay on the map. Write only what changes.

```json
{
  "schema": 1, "title": "500 गवाह, 0 जवाब", "subtitle": "…", "episode": "केस 01",
  "channel": "raaz-ka-naksha", "language": "hi", "format": "wide",
  "cast": {
    "dulhan": { "person": "dulhan" },
    "bachcha": { "name": "चिंटू", "look": { "sex": "m", "age": "child", "hair": "short", "outfit": "kurta" }, "voice": "pihu" }
  },
  "titleCard": { "shot": "title", "seconds": 2.8 },
  "scenes": [{
    "id": "raat", "place": { "type": "shaadi", "time": "night" }, "mood": "mystery",
    "actors": [{ "who": "dulhan", "at": "bride-seat", "sit": true, "face": "s", "mood": "worried" }],
    "crowd": [{ "in": "chairs", "n": 26 }, { "in": "dance", "n": 8, "act": "dance" }],
    "lights": { "yard": "off" }, "doors": { "back-gate": "closed" }, "locked": ["store-door"],
    "shots": [{
      "id": "khaali", "beat": "twist", "lead": 0.35, "hold": 0.6,
      "camera": { "at": "bride", "size": "room", "move": "push-in" },
      "lines": [{ "id": "n4", "who": "narrator", "text": "रोशनी लौटी… तो कुर्सी खाली थी।" }],
      "actions": [{ "at": "n4:कुर्सी", "do": "circle", "to": "bride-seat" }]
    }]
  }]
}
```

`cast`: `person` = somebody from `box/people`, or give a `look` for one film. A lasting person belongs into the box.
`time`: night, evening, dusk, dawn, morning, day. Night is the home of this channel. Day for flashbacks and for the morning after.
`lead` = seconds before the first word, `hold` = seconds after the last one, `seconds` = length of a shot without words.

## Where: `at`, `to`, `from`

A **spot** ("fuse"), a **room** ("bride" = its middle), a **door** ("back-door"), a **person** ("guard"), or **[x, y]** in metres (x to the right, y down on the plan; the viewer stands at the lower right corner).
A person at a spot inside or behind a pillar is hidden. The plan shows free floor in light colour.

## People

`face`: n e s w, degrees, a spot, a person, or `"viewer"`. **A person who speaks to us in a close shot faces the viewer.** Otherwise they look at whom they talk to.
`"ghost": true`: made of blue light. Use it for "maybe it was like this" and for the answer, so that the viewer always knows what is proved and what is only thought.
`"hidden": true` and later `show`.
`crowd`: many small people, cheap. In every wide shot of a full place use 30 to 60. In a close room none.

## Camera

`at`: "all", a room, a spot, a person, [x, y], or a list (`["riya", "mama"]` holds both).
`size` (width of the picture): `desk` · `all` whole model · `area` 17 m · `room` 10 m · `group` 6.6 m · `person` 4 m · `face` 2.5 m, or a number of metres.
`move`: push-in, pull-out, left, right, up, down, drift, static. `amount` 0.5 calm, 1 normal, 1.5 strong.
Inside a shot: `{ "at": 1.2, "do": "camera", "to": "fuse", "size": "group", "dur": 1.2 }`. One such ride in a shot, for "from here… to there".

Rhythm: wide (where) → close (who) → thing (what) → wide (what it means). Do not repeat a size more than twice.

## Times: `"at"`

`1.5` seconds · `"end-0.4"` · `"n4"` start of this line · `"n4.end"` · `"L1"` first line of the shot · **`"n4:कुर्सी"` when this word is spoken** (the start of the word is enough) · all with `+0.3` or `-0.2`.
Tie every card and every mark to its word. A clue that appears one word late feels like a mistake.

## Actions

People: `walk` (`to`, `via`, `speed`, `face`; without `speed` 1.18 metres in a second when the shot has time, at most 1.45), `run` (3), `turn`, `look`, `act` (`value`, `dur`, `name` = thing in the hand), `mood`, `hold`, `sit`, `stand`, `show`, `hide`, `jump`.
Doors on the way open and close by themselves, with sound. `"keep": true` in a walk keeps the act (a tray stays high).
House: `door` (`to`, `value`), `lights` (`to`: group or "all", `value`: on, off, low, flicker), `crowd` (`value`, `mood`, `in`).
Map: `rise`, `trail`, `thread`, `arrow`, `pin`, `marker`, `circle`, `cross`, `flag`, `spot`, `steps`, `ripple`, `question`, `tag`, `bubble`, `clear`.
Cards: `clue`, `suspect`, `clock`, `word`, `timeline`, `list`, `lineup`, `photo`, `file`.
Picture: `camera`, `rewind`, `freeze`, `flash`, `shake`, `dim`, `grade` (memory, cold, red), `lightning`, `sfx`, `music`.
Full list with help: `show actions --channel raaz-ka-naksha`. Names of acts, outfits, things: `show acts|outfits|things|people|clues|spots --channel raaz-ka-naksha`.

A mark stays until `clear` or the end of the scene; `"dur"` gives it an end. Write `clear` when a new thought starts: five old marks on the map confuse.

A person of the cast who speaks but is not on the map appears in a round window (Pihu and Master ji do). `"portrait": false` in the line stops it.

## Cards

- `clue`: `icon` (a clue picture or any thing), `text` up to three words, `sub` one hand-written thought. Give it 3 seconds or more.
- The map moves a little to the side so that the card has room. `side`: "right" (normal), "left", "center".
- One card at a time. The clock may stand next to another card.
- `word` for one or two big words, at most four in a long video. `"style": "stamp"` for a judgement: बेगुनाह, झूठ.

## Recipes

- **Opening of a case:** crowd wide (hook line) → the person close, clock → power cut on the word → wide in the dark, only the fire → room, flicker, empty chair, ring → title.
- **The place:** `rise`, then two flags for the ways out, then one ride of the camera along the wall with the back door.
- **A statement:** person size, face viewer, `tag` with name and job → the same person as a ghost doing what they say → `cross` or `stamp` when it is false.
- **Time test:** `trail` with the walk, `clock` from and to. "चालीस सेकंड में… वो सिर्फ़ यहाँ तक पहुँचती।" and a `cross` at the place.
- **Suspects:** `lineup`, then a `suspect` card per person, `side` left and right in turn.
- **The answer:** `rewind` → the evening again from another side of the room → ghost becomes the real person (a new scene without `ghost`) → `trail` in yellow → silence → one sentence.

## Mistakes that happened here

- The guard stood behind the gate pillar: always look at a still.
- A marker on the empty chair covered the empty chair. Put it next to it.
- The last mark of one shot sat in the next picture and said something wrong. Use `clear`.
- The bride walked for 4 seconds in a shot of 3. The check says so: read its lines.
- Groom cut at the head in the first picture, because the camera pointed at the middle of the crowd. Point at what matters, choose a bigger size.
