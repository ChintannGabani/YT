# The shots and the light

Contents: one scene · where · people · camera · light · times · cards · recipes · mistakes that happened

`references/every-move.json` has every action once, in all five places. `box/samples/place-<id>.png` has the plan with metres, spots, doors and lamps. Names: `node src/cli.ts show spots|things|people|acts|moods|outfits|actions|camera|hours --channel kal-subah-se`.

## One scene

A scene goes on from shot to shot. People stay where they walked to, doors stay open, a cup stays in the hand. Write only what changes.

```json
{
  "schema": 1, "title": "कल सुबह से… हर ताला सिर्फ़ सच्ची माफ़ी से खुलेगा", "channel": "kal-subah-se", "language": "hi", "format": "wide",
  "cast": {
    "nanhi": { "person": "nanhi" }, "raghu": { "person": "raghu" }, "dadi": { "person": "dadi" },
    "babu": { "name": "बड़े बाबू", "look": { "sex": "m", "age": "adult", "tall": 1.68, "hair": "short", "outfit": "shirt" }, "voice": "man" }
  },
  "titleCard": { "shot": "title", "seconds": 3.4 },
  "scenes": [{
    "id": "subah", "place": { "type": "gali", "time": "dawn", "without": ["cycle"], "things": [{ "do": "taala", "id": "taala", "at": [-3.1, 1.5], "y": 1.1, "face": "e", "scale": 2 }] },
    "mood": "happy",
    "actors": [{ "who": "raghu", "at": [1, -8.4], "face": "s", "hold": "cycle", "style": "ride", "mood": "happy" }],
    "shots": [{
      "id": "ghanti", "beat": "hook", "lead": 0.5, "seconds": 5,
      "camera": { "look": [0, 1.5, -4.5], "size": 6.2, "from": "s", "height": 1.5, "move": "creep" },
      "lines": [{ "id": "n1", "who": "narrator", "text": "सुबह के पाँच बजकर सैंतालीस मिनट।" }],
      "actions": [
        { "at": 0, "who": "raghu", "do": "walk", "to": [0.55, 4.6], "speed": 2.4, "style": "ride" },
        { "at": 0.9, "do": "sfx", "name": "cycle-bell" },
        { "at": 0.2, "do": "time", "text": "सुबह 5:47", "sub": "नीम वाली गली", "side": "left", "dur": 4 }]
    }]
  }],
  "endCard": { "text": "आप होते तो यह नियम *रखते?*", "sub": "कमेंट में लिखिए", "seconds": 4 }
}
```

- `cast`: `person` = somebody from `box/people`, or a `look` for one film (`tall` in metres). Who comes back belongs in the box.
- `time`: **dawn (5:47)**, morning, day, evening, night, dark. `weather`: clear, rain, storm, fog. Every video begins at dawn.
- `things` adds something to a place for this scene, `without` takes something away. A thing that will move or vanish needs an `id`. A second bicycle stands in the lane: take it out with `"without": ["cycle"]` when Raghu rides.
- `lead` = seconds before the first word, `hold` = seconds after the last one, `seconds` = length at least.
- `endCard` comes after the last shot and is as long as its `seconds`.

## Where: `at`, `to`, `look`

A **spot** ("dadi-darwaza"), a **thing** ("bench"), a **point of a thing** ("dadi-ka-ghar.window", "tapri.kettle"), a **door** or window ("darwaza"), a **person**, **[x, z]** in metres (x to the right, z towards us on the plan), or [x, y, z] with the height, for the camera. `face`: n e s w, degrees, a spot, a person or `"viewer"`. North is away from us.

## People

- `hold` = right hand, `left` = left hand. `chai` steams by itself, `khaali-cup` is the empty one, `chhata`, `mobile`, `chitthi`, `taala`, `patang` … all in `things.png`.
- **The rule happens in two steps:** `{"at": 3, "who": "nanhi", "do": "magic", "side": "left"}` and 0.12 s later `{"at": 3.12, "who": "nanhi", "do": "hold", "left": "chai"}`, then 0.1 to 0.4 s later the face: `mood` `shock` and `act` `wonder` or `freeze`. Without the last step nobody believes it.
- `act` runs until the next one, `mood` too. Moods: calm, happy, laugh, sad, worried, angry, shock, scared, sly, cry, sleep, stare, grin, dream. Good pairs: `belly` + laugh, `shrug` + sad, `hips` + angry, `warm` + dream, `palm` + sad.
- Walking: `style` normal, creep, limp, tired, march, **ride** (with `"hold": "cycle"`). They go around things by themselves, doors open and close with sound.
- `"sit": true` takes the nearest seat within 1.5 m, `act` `sleep`, `wake`, `bed` the nearest bed.
- Let a face change **inside** the shot: worried → happy, proud → caught. That is the acting of this channel.

## Camera

`look` (person, thing, spot, list of them, "all") · `size`: far, wide, full, half, face, eyes, hand, feet, thing, or metres (height of the picture) · `from`: front, back, left, right, front-left … of the subject, n e s w of the place, degrees, `"over:<person>"`, `"pov:<person>"`, `"window:<id>"`, `"door:<id>"` · `height`: eye, low, floor, high, top, or metres · `side`: left or right puts the subject to the edge · `move`: static, creep, push-in, pull-out, left, right, up, down, drift, handheld, follow.

- **Heads are large here,** so every size is a little wider than in the clay town, and the face is what we cut to. About one shot in three is `face`, a hand or one thing; one in seven shows the whole lane.
- Rhythm: wide (what a morning) → hand (it happens) → face (what?) → full (everybody) → face (the one who loses).
- Children are 1.1 to 1.3 m: go down to them (`height` eye does it), do not look down.
- Degrees count from the front of the person or thing you look at. For a point [x, y, z] they count from s.
- A quick `push-in` to a face is the joke. Once in a minute, not more.

## Light

The hours do most of it. Bright means clear, not flat: there is always one side with sun and one with shade.

1. `dawn`: long orange light through the lane. Only for the beginning and the last morning.
2. `morning` and `day`: the funny part. Sun from one side, bright walls.
3. `evening`: gold and pink. Here it becomes quiet. The heart scene likes evening or night.
4. `night`: blue, with warm windows and lamps. Calm, never frightening. Faces stay readable by themselves.
5. Rooms get light through door and window. A lamp (`bulb`, the small flame in the `mandir`) is warm, one is enough.
6. `"light": 0.8` for a sad shot, not lower. This channel is never dark.

## Times: `"at"`

`1.5` seconds · `"end-0.4"` · `"n1"` start of this line · `"n1.end"` · `"L1"` first line of the shot · **`"n1:कप"` when this word is spoken** · all with `+0.3` or `-0.2`. Tie the magic to its word or to the short silence after it.

## Cards

| Card | For | Time |
|---|---|---|
| `time` | "सुबह 5:47" with the sun clock at the start, "तीसरा दिन" or "रात 9:10" later. Three or four in a video | 2.6 s |
| title | begins with "कल सुबह से…", comes by itself with `titleCard` | 3 to 3.6 s |
| `rule` | the new rule, up to 90 letters, one or two words between \*stars\*. Once, a second time only when we learn its other side | 4 s |
| `word` | a big sound or cry: "ट्रिंग!", "गायब!" At most twice | 2 s |
| `letter` | something written on paper | 4 s or more |
| `vote` | the question with two buttons, near the end. The people behind it become dark: put it on a quiet picture | 5 s |

Captions come word by word with the voice. No other text. Signs in the lane (`board`, `tapri` with `"text"`) are part of the joke: Girdhari's new sign.

## Recipes

- **It happens** (sample `pehla-cup`, shots t2 and t3): half, somebody does something boring. Magic. Then the hand and the face in one near picture, a look to the viewer, a question.
- **One after the other** (t6): the whole group, still camera. Every 0.7 seconds the rule happens to the next one. The last one is the one who does not want it.
- **The loser** (t7): the same second, near, only the face of Girdhari. First angry, then sad. One dry sentence.
- **The empty one** (t8, t8b): a near picture of the thing that did *not* change. Then the face it belongs to, with the thing soft behind it.
- **Three days:** the same camera three times with other light (`morning`, `evening`, `rain`), one thing is different each time.
- **Nobody says it:** two people on one cot, night, from behind (`"from": "n"`), only the roofs in front. The line is about sugar.
- **The last morning:** the first picture of the video again. Raghu, the bell. One small thing is different.

## Mistakes that happened here

- Raghu was missing in the still: he had already ridden out of the picture. Look at the time you test, and give him a slower `speed`.
- An open hand seen from the front looks like a hanging arm. An empty **thing** (a cup on the sill) tells "nothing came" at once.
- The camera stood between two children who looked at a kite: only sky was left. When people look at something far away, stand behind them and show both.
- The vote card lay on the faces of the last shot. Give it its own quiet picture.
- A cupboard stood in the corner where the camera wanted to go. Look at the plan of the room first.
- A film without voices stops at `preview`: add `--draft`.
