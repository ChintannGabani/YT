# The shots and the light

Contents: one scene · where · people · camera · light · times · words in the picture · recipes · mistakes that happened

`references/every-move.json` has every action once, `box/samples/cards.png` shows how each of its shots looks. `box/samples/place-<id>.png` has the place with metres, spots and lamps. Names: `node src/cli.ts show spots|things|people|acts|moods|outfits|actions|camera|hours --channel mitti-ke-putle`. (The old clay look has its own example: `every-move-clay.json`.)

We look at the place like at a stage: always from the front. People walk to the left and to the right, a little nearer or farther (`z` from about -0.35 to 0.45).

## One scene

A scene goes on from shot to shot. People stay where they walked to, doors stay open, lamps stay off, what fell lies there. Write only what changes.

```json
{
  "schema": 1, "title": "कोरी मिट्टी", "subtitle": "मिट्टी के पुतले", "channel": "mitti-ke-putle", "language": "hi", "format": "wide",
  "cast": {
    "kumhar": { "person": "kumhar" }, "chowkidar": { "person": "chowkidar" }, "koi": { "person": "koi" },
    "beta": { "name": "अशोक", "look": { "sex": "m", "age": "adult", "hair": "short", "outfit": "shirt" }, "voice": "man" }
  },
  "titleCard": { "shot": "title", "seconds": 3 },
  "scenes": [{
    "id": "b", "title": "गली, रात दो बजे", "mood": "scary", "place": { "type": "gali", "time": "night", "weather": "fog" },
    "actors": [{ "who": "chowkidar", "at": [-1.45, 0], "face": "right", "hold": "lathi", "left": "lalten" }],
    "shots": [{
      "id": "lamp", "seconds": 3.4, "lead": 0.6,
      "camera": { "look": "chowkidar", "size": 1.8, "side": "left", "move": "push-in", "amount": 0.5 },
      "lines": [{ "who": "narrator", "text": "इस घर में… बीस साल से…" }],
      "actions": [{ "at": 0.35, "who": "chowkidar", "do": "act", "value": "lift" }, { "at": 1.3, "who": "chowkidar", "do": "mood", "value": "worried" }]
    }]
  }],
  "endCard": { "text": "आपके घर में रात को कौन जागता है?", "sub": "नीचे लिखिए", "seconds": 4 }
}
```

- `cast`: `person` = somebody from `box/people`, or a `look` for one film. Who comes back belongs in the box.
- `time`: only `night` is painted until now. `weather`: clear, cloudy, fog, rain, storm. **Fog is the best friend of this look**: far things go away, lamps get a halo.
- `lead` = seconds before the first word, `hold` = seconds after the last one, `seconds` = length (at least).
- `actors` in a shot changes somebody for this shot and the next ones: another spot, act, thing, `"hidden": true`.
- `endCard` comes after the last shot and is as long as its `seconds`.

## Where: `at`, `to`, `look`

A **spot** ("khidki-ke-paas"), a **person**, or **[x, z]** in metres. `face`: left, right, viewer, away, degrees, a spot or a person. Spots with "bahar" lie outside of the picture: from there people come in, there they run away.

## People

- `hold` = right hand, `left` = left hand. A lantern, torch or candle in a hand is a real lamp: it swings, it goes along, its shadows move. A doll shows a person: `"putla:meera"`.
- `act` runs until the next one, `mood` too. Afraid is `shock` or `scared`; the second before it is `worried`. All are drawn in `box/samples/acts.png` and `moods.png`.
- **Every line needs a deed.** What does somebody do while we hear it? `check` asks for it. The best deeds belong to the story: he paints the doll of the man we meet next, he lifts the lamp, he reads the letter.
- Walking: `walk` with `style`: normal, old, tired, careful, creep, limp, drag (only the dead). Every way of walking has its own speed (normal 1.15 metres in a second, old 0.93, careful 0.75, creep 0.55); write `speed` only if you need another one. Old people take the old walk by themselves.
- `drop` lets everything fall: the lamp breaks, its flame dies after `dur` seconds. That is a strong moment, once in a film.
- The dead: `hidden` first, then `show` while the lamp is out for a blink, or behind a cut: they are nearer, nobody sees them walk. Acts `still`, `hang`, `tilt`, `stretch`.
- **Not built yet in this look:** `bare` and `become` (paint that comes off). Until then a person who dies is another person of the cast with `"ghost": true`, changed behind a cut.

## Camera

`look`: a person, a spot, a list of persons, `[x]` or `[x, height]`, or a **near picture** of the place (`khidki`, `taak`) · `size`: far 4.6 m, wide 3.6, full 2.3, half 1.7, face 0.7, eyes 0.48, hand 0.75, feet 0.95, or metres (how much of the world fits into the height) · `move`: static, creep, push-in, pull-out, left, right, up, down, drift, handheld, follow · `amount`: 1 = usual · `side`: left or right puts the person to the edge.

- Rhythm: empty and wide (where) → half (who does what) → face or hand (what it means) → wide again, and something is different.
- A second camera inside a shot (`do: "camera"`) is the cheapest way to life: first the whole room, 1.7 seconds later the hands. The movement goes on over the cut.
- `follow` for somebody who walks. `creep` or `push-in` while we wait for something. `handheld` only while somebody runs away.
- A `face` picture looks at us (three quarters) by itself; `"profile": true` keeps it from the side.
- About one shot in five is wide, one in three is near. `check` counts it.

## Light

**Place lamps, do not paint light.**

1. Decide the lamp of the scene first. One is strong, one more may be far away and small.
2. Warm (lantern, fire, window) is where people live. Cold (moon) is where they do not.
3. A lamp in front of a person throws the shadow of the person on the wall behind, larger than life. Walk near to a wall and use it.
4. Take light away step by step: `lights` with low → flicker → off → only the window. Each place of the story is a little darker than the one before.
5. Somebody without a lamp gets a little moonlight in the lane, so that we see the eyes. More is not needed.
6. `dim` 0.3 to 0.6 for a thought, `black` 0.1 to 0.3 for a blink in which something changes. Not longer: half of the viewers sit in a bright room with a phone.

## Times: `"at"`

`1.5` seconds · `"end-0.4"` · `"n4"` start of this line · `"n4.end"` · `"L1"` first line of the shot · **`"n4:बंद"` when this word is spoken** · all with `+0.3` or `-0.2`. Tie every sign to its word, or better to the silence after it.

## Words in the picture

`time` ("रात 2:13") at the start of a scene, three or four times in a long film · `word` in chalk, at most twice, with `side` so that it does not cover a face · `letter` for something written on paper, 4 seconds or more · captions come word by word with the voice; the words of the dead are grey and tremble. No other text. The title: the brush of the potter paints it red on a mud wall. That is the mark of the channel, do not change it.

## Recipes

- **The hook of the channel** (sample, k1 to k3): the potter paints a doll and says the law, the shelf with one grey doll that turns her head, his eyes look at us. The doll in his hand is the person of the next scene.
- **The window** (k5, k6): he lifts the lamp and looks. Near picture `khidki`, empty, long enough that we search it. The voice says "कोई नहीं रहता।" A blink, and she stands there. Then only his eyes (k7).
- **The row in the fog** (k8): `show` `saaye` far behind, one second later `turn`: all look at us. `move` `andhera` to 1: only their eyes stay.
- **He was not alone:** wide, static, a person small at the side with a job. A grey one is there behind, far, and nobody reacts. Cut to the face, calm.
- **The door** (`chaak`): `door` `darwaza` opens slowly, the yard is empty. Cut to the potter. Next time we look, somebody stands in it (`darwaze-ke-bahar`).
- **Nearer:** the same picture three times with other things between. Each time the grey one has made two metres.
- **The voice behind the door:** a hand that knocks, `size: "hand"`. A whisper. Then the face.
- **The one loud moment:** music off two seconds before, silence, then the smallest sound of all. The loud one only if the story earns it.

## Mistakes that happened here

- Two people talked with hanging arms for half a minute: "third class animation" (the user, 30 December 2026). Hands, head and light must do something all the time.
- A picture stood still for three seconds with only a camera that slides. That is not movement: the engine measures it now ("living picture").
- A person sat on nothing. `sit` brings a stool by itself; look if the stool fits to the place.
- The hand was empty although the text said that he reads: `hold` first, then `act: read`.
- Everything was lit the same and the picture was dead. Take a lamp away before you add one.
- A chalk word lay over a head. Give it the free side.
