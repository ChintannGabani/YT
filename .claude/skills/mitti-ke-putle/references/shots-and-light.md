# The shots and the light

Contents: one scene · where · people · camera · light · times · actions · words in the picture · recipes · mistakes that happened

`references/every-move.json` has every action once, in all eight places. `box/samples/place-<id>.png` has the plan with metres, spots, doors and lamps. Names: `node src/cli.ts show spots|things|people|acts|moods|outfits|actions|camera|hours --channel mitti-ke-putle`.

## One scene

A scene goes on from shot to shot. People stay where they walked to, doors stay open, lamps stay off, prints stay on the floor. Write only what changes.

```json
{
  "schema": 1, "title": "गीले निशान", "subtitle": "मिट्टी के पुतले", "channel": "mitti-ke-putle", "language": "hi", "format": "wide",
  "cast": {
    "kumhar": { "person": "kumhar" }, "dadi": { "person": "dadi" }, "koi": { "person": "koi" },
    "beta": { "name": "अशोक", "look": { "sex": "m", "age": "adult", "hair": "short", "outfit": "shirt" }, "voice": "man" }
  },
  "titleCard": { "shot": "title", "seconds": 3 },
  "scenes": [{
    "id": "raat", "place": { "type": "ghar", "time": "night", "weather": "rain", "things": [{ "do": "pair-nishan", "id": "nishan", "at": [0.2, 1.6], "face": "n", "n": 6 }] },
    "mood": "scary", "lights": { "bulb": "off" }, "locked": ["darwaza"],
    "actors": [{ "who": "dadi", "at": "andar", "face": "s", "left": "lalten" }],
    "shots": [{
      "id": "nishan", "lead": 1.2, "hold": 1.4,
      "camera": { "look": [0.2, 0.05, 0.9], "size": 1.5, "from": "s", "height": 1.5, "move": "creep" },
      "lines": [{ "id": "n4", "who": "narrator", "text": "दरवाज़ा… अंदर से बंद था।" }]
    }]
  }],
  "endCard": { "text": "आपके घर में रात को कौन जागता है?", "sub": "नीचे लिखिए", "seconds": 4 }
}
```

- `cast`: `person` = somebody from `box/people`, or a `look` for one film. Who comes back belongs in the box.
- `time`: night, dark, evening, dusk, dawn, morning, day. `weather`: clear, cloudy, fog, rain, storm. **Fog is the best friend of this look**: far houses go away, lamps get a halo. Rain only when the story needs it.
- `things` adds something to a place for this scene, `without` takes something away. A thing that will move or vanish needs an `id`.
- `lead` = seconds before the first word, `hold` = seconds after the last one, `seconds` = length without words.
- `endCard` comes after the last shot and is as long as its `seconds`.

## Where: `at`, `to`, `look`

A **spot** ("khidki-ke-andar"), a **thing** ("jhoola"), a **point of a thing** ("band-ghar.chain", "ghadi.dial"), a **door** or window ("phatak"), a **person**, **[x, z]** in metres (x to the right, z towards us on the plan), or [x, y, z] with the height, for the camera. `face`: n e s w, degrees, a spot, a person or `"viewer"`. North is away from us.

## People

- `hold` = right hand, `left` = left hand. A lantern, torch or candle in a hand is a real lamp: it goes along and its shadows move. `{"do": "lights", "to": "lalten", "value": "off"}` blows it out.
- `act` runs until the next one, `mood` too. Afraid is `shock` or `scared`; the second before it is `worried`. Acts and moods are drawn in `box/samples/acts.png` and `moods.png`.
- Walking: `style` normal, creep, limp, tired, march. They go around things by themselves, doors open and close with sound (`"value": "open"` leaves them open, `locked` keeps them shut).
- Paint: `{"do": "bare", "items": ["handR"]}` takes it off a part (handL, handR, arms, feet, chest, face, neck), `{"do": "become", "value": "dead"}` off everybody, `"alive"` gives it back. Do it in a flicker or behind a cut, never as a slow blend.
- `"hidden": true`, then `show`. A dead person comes with `jump` behind a cut or in `black`: they are nearer, nobody sees them walk. If one walks, then slowly, `"style": "creep"`, and we see only the feet or the shadow.

## Camera

`look` (person, thing, spot, list of them, "all") · `size`: far 9 m, wide 4.4, full (whole person), half, face, eyes, hand, feet, thing, or metres (height of the picture) · `from`: front, back, left, right, front-left … of the subject, or n e s w of the place, `"over:<person>"`, `"pov:<person>"`, `"window:<id>"`, `"door:<id>"` · `height`: eye, low, floor, high, top, or metres · `side`: left or right puts the subject to the edge · `move`: static, creep, push-in, pull-out, left, right, up, down, drift, handheld, follow.

- The camera is a person in the lane: 1.2 to 1.6 m high, near. `top` and `high` only when somebody looks down.
- `creep` is the normal move. `handheld` only while somebody runs away. A fast push-in once in a film.
- Rhythm: empty and wide (where) → face (who) → hand or thing (what) → wide again, and something is different.
- About one shot in five is wide, one in three is near. `check` counts it.
- A wall that stands between the camera and the subject is taken away by itself. To look **through** a window use `window:<id>`.

## Light

Lamps throw real light and real shadows. **Place lamps, do not paint light.**

1. Decide the lamp of the scene first: moon, street lamp, lantern, bulb, fire, torch, candle, window. One is strong, one more may be far away and small.
2. Warm (lantern, fire, window) is where people live. Cold (moon, tube) is where they do not. A grey one looks worst in cold light and at the edge of warm light: we see the shape before the face.
3. A lamp in the picture tells the eye why it is bright there. A lantern on the floor throws the shadow of a man on the whole wall: use it.
4. Take light away step by step: bulb → `flicker` → `off` → only the lantern → only the window. Each place of the story is a little darker than the one before.
5. The camera opens and closes by itself so that a face is never lost. `"light": 0.6` is darker, `1.3` brighter, `"silhouette"` only the outline. Not under 0.5 for more than one shot: half of the viewers sit in a bright room with a phone.
6. Torch: a white beam in the dark. What it does not touch is black. Let it pass over something and come back.

## Times: `"at"`

`1.5` seconds · `"end-0.4"` · `"n4"` start of this line · `"n4.end"` · `"L1"` first line of the shot · **`"n4:बंद"` when this word is spoken** · all with `+0.3` or `-0.2`. Tie every sign to its word, or better to the silence after it.

## Words in the picture

`time` ("रात 2:13") at the start of a scene, three or four times in a long film · `word` in chalk, at most twice · `letter` for something written on paper, 4 seconds or more · captions come word by word with the voice; the words of the dead are grey and tremble. No other text. The title is pressed into clay and lit by a match: that is the mark of the channel, do not change it.

## Recipes

- **He was not alone:** wide, static, 7 s, `"light": 0.8`. The person small at the side with a job. At second 3 a grey one is there behind, far, `hidden` before. Nobody reacts. Cut to the face, calm.
- **Through the window:** `"from": "window:khidki"`, `creep`, the person with the back to us. Next shot from inside: the window is empty, a print on the sill.
- **It turns, and it is a face** (sample `kori-mitti`, shot k1): the wheel with `"pot": "chehra"`, seen from behind first, `move` with `"turn": 900`. The pot between his hands looks at us. The sign of the channel: once in a video at most, not in each one.
- **The lamp goes by** (same sample, shot k5): somebody walks through the picture with a lantern, near to the camera. When he is gone, somebody stands where he covered the view.
- **The shelf:** camera on the shelf of the place `chaak`, `"height": 1.4`, `move` right, very slow. Rows of grey figures, one with paint, or the other way round. Last picture of a video: the same shelf, one thing is different (`without`, `things`, or `move` with `turn`).
- **Nearer:** the same picture three times with other things between. Each time the grey one has made two metres. Not a third of a second of walking.
- **The voice behind the door:** near shot of the chain or the handle, 4 s, nothing moves. A whisper. Then the face.
- **The hand:** `"size": "hand"`, tea, a calm voice. `bare` on one hand in the middle of the sentence. The sentence goes on.
- **The one loud moment:** music off two seconds before, three seconds of nothing, then the smallest sound of all. The loud one only if the story earns it.

## Mistakes that happened here

- The grey woman stood in the window, but the open shutter covered her from that side. Look at the still, from exactly that camera.
- A person came nearer in a `full` shot with a standing camera and lost the head. Use `follow`, or a size in metres that fits the end of the way.
- The lifted lantern stood between the camera and the face. The lantern is in the left hand: take the camera from `front-right`.
- Hands were out of focus because the camera looked at the body. `"size": "hand"` looks at the hand.
- The house of the dead was painted brown by mistake, and nobody could read the law. Grey means grey: look at it in the light of the lantern too.
- Everything was lit the same and the picture was dead. Take a lamp away before you add one.
- An actor stood at a spot with nothing to do in five shots. Give the hands something: tea, a letter, a plate, the stick.
