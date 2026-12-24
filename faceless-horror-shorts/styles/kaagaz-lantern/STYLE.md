# Kaagaz Lantern: the kit manual

A cut-paper diorama in the dark. Every person, ghost, tree and wall is a torn-paper cut-out with a soft drop shadow,
brass split-pin joints and a paper grain. **Nothing is lit unless a light in the story lights it**: a lantern, a
torch beam, a chulha fire, a tube light, the moon. The ghost is the one pale, glowing thing in the frame.
No subtitles or captions in this style: the pictures and the voice carry it.

Look at `style-sheet.jpg` (the look), `cast-sheet.jpg` (17 people, front and profile, faces), `ghosts-sheet.jpg`
(the creatures), `sets-sheet.jpg` (the scenes, 9:16) and `sets-long-sheet.jpg` (the same, 16:9).
`example/` is a complete Short (*Raat Ka Niyam #1 · Do Aawaazein*, 91 s, 35 shots).
`long-example/` is a complete long video (*Raat Ka Niyam #2 · Khaali Sadak*, 16:9, 142 s, 44 shots):
`new_video.sh kaagaz-lantern <name> --long` uses it. **Read the example's `src/shots.js` (or `shots-long.js`)
before writing shots.**

## 1. Project layout
```
script.json              the story, voice, title card, brand, music, upload text
src/shots.js             YOUR film: one shot per line (shots-long.js in the long example; script.json "shots" names it)
src/main.js              the engine (camera, transitions, light, end card): don't edit
src/core/lib.js          format, maths, colour, paths, camera (depth, soft), grain
src/core/paper.js        piece / P / S / box / brad / dot / oval / stroke / strip: the paper look
src/core/light.js        the light map: night, lamp, moon, beam, flash, unlit
src/core/rig.js          person (front), side (profile, walking), face (close-up)
src/core/cast.js         17 ready people
src/core/creatures.js    chudail, feet, ghostHand, pret, pishach, shadowMan, sirKata, doll, treeFace, wellHands, crows
src/core/props.js        lantern, torch, phone, diya, chulha, door, win, nimbu, truck, tube, lampPost, mirror...
src/core/sets.js         13 ready scenes + shared pieces (peepal, hut, hills, ground, foreGrass, moonDisc...)
src/core/fx.js           fog, groundMist, rain, motes, fireflies, lightning, leavesFall, smoke, vignette, scareTint
src/core/cards.js        the title strip and the end card (from script.json)
src/core/cache.js        cached(): keeps a still drawing as a picture (speed)
tools/capture.mjs        check, cues, sheet, frames, render, bench, stylesheet
tools/mix.py             the horror sound kit + mix to -14 LUFS
```

## 2. script.json
```json
{
 "format": "short",                          // "short" 1080x1920 30 fps · "long" 1920x1080 24 fps (720p on claude.ai)
 "shots": "shots.js",                         // optional: the shots file in src/
 "title": "रात में कोई दो बार नाम पुकारे… तो जवाब मत देना 😨 | Raat Ka Niyam #1",
 "voice": "hm_omega", "speed": 0.95, "lead": 0.25, "outro": 0.6, "gap": 0.32,
 "title_card": { "line": 3, "until": 3, "series": "RAAT KA NIYAM · #1", "text": "दो आवाज़ें", "sub": "Do Aawaazein" },
 "brand": { "name": "Chaukhat Ke Paar", "native": "चौखट के पार", "handle": "@ChaukhatKePaar", "follow": "Follow for more" },
 "music": [[0, "drone"], [7, "tension"], [17, "silence"], [18, "tension"], [34, "outro"]],
 "cover": 8,                                  // optional: the cover frame's second (deliver.py)
 "description": "...2-4 sentences... + the fiction line + a comment question",
 "hashtags": ["#shorts", "#horrorstory", "#bhootkikahani", ...],
 "tags": ["horror story hindi", "bhoot ki kahani", ...],
 "sources": ["Folk belief: ... The story, the village and the people are invented."],
 "lines": [ { "text": "रात में कोई आपका नाम, सिर्फ़ दो बार पुकारे,", "note": "hook" },
            { "text": "रामू!", "whisper": true, "gap": 0.5 }, ..., { "text": "...फॉलो करें।", "end": true } ]
}
```
- `title_card`: the torn paper strip shows from line `line` to the end of line `until`.
- `gap`: seconds of silence after a line (default `gap`). **Put 0.6-0.9 s before a reveal line**: silence is half
  the scare.
- `"whisper": true`: the same voice, breathy and quiet (a ghost calling, a secret). 1-3 lines per Short.
- `brand.follow`: the chip on the end card ("Follow for more" for a Short, "Subscribe for more" for a long video).
- The description always carries the fiction line: "ये एक काल्पनिक कहानी है (लोक-कथाओं से प्रेरित)। इसके सभी पात्र और
  जगहें काल्पनिक हैं।" + the English line. `deliver.py` refuses a description without it.

## 3. Shots and the camera
```js
shot(i, (lt, d, t) => { ...draw...; return () => { ...drawn after the light... }; }, { move, ease, tr, ... });
cue(t, 'stinger', { gain, dur });
```
- `shot(i, draw, o)` starts at line i (`L(i)` minus 0.12 s). `shotAt(id, seconds, draw, o)` starts anywhere (a scare
  inside a line: `At(i, 0.6)` = 60% into line i). `L(i)` line start, `Le(i)` line end.
- `draw(lt, d, t)`: lt = seconds into the shot, d = its length, t = film time. Draw in WORLD coordinates (the frame
  is W x H at zoom 1). Return a function to draw on top of the light (eye glints, rain, motes).
- **`move: [[x, y, zoom], [x, y, zoom], ...]`**: the world point at the frame's centre, start → end (3+ keys = a curve;
  a 4th number = that key's time). `on(x, y, z, sy, sx)` (in the examples) = the key that puts world point (x, y)
  at screen (sx, sy). `ease`: 'glide' (default, never stops) · 'lin' (tracking a walker) · 'io' · 'o'.
- **Every shot moves** (KM measured 95-100% moving camera, 0-2% still). Never the same move twice in a row: push-in
  to a face, pull-back reveal, pan with a walker, tilt down to the feet, a slow creep toward a door.
- `hand: 6-20` handheld wobble (POV, nervous). `roll: [0, -6]` Dutch tilt (something is wrong).
  `shake: (lt, d) => px` (a slam). `punch: true` zoom punch at the start.
- `tr`: 'dissolve' (default, calm) · 'cut' (pace) · **'smash'** (the scare: hard cut + white tick + zoom punch +
  shake) · 'flash' (lightning) · 'dip' (a dip to black: time passes) · 'black' (from black).
- `depth(d, fn)`: draw a layer at another depth (d < 1 far, moves less; d > 1 near the lens, moves more). Every scene
  does it already; add a foreground layer (`Sets.foreGrass`, `leavesNear`, a door frame at 1.25) in most shots.

## 4. The light (light.js): how a scene gets dark
Every shot starts dark. `night(col, k)` sets the darkness colour (default deep blue; `'#200808'` = danger red).
Then add lights; anything far from a light sinks into the dark.
- `lamp(x, y, r, { k, col, flick, glow })`: a warm point light (k 0.3-1.4; col 'warm' (default), 'cool', 'fire' or [r,g,b]; flick =
  flicker strength; glow false = no bloom orb). A lantern, diya, chulha, bulb, tube or lampPost from props.js already
  adds its own light, and returns its light point.
- `moon(x, y, r, k)`: a cold wide wash (the sets call it). `beam(x, y, angle, len, spread)`: a torch / headlight cone.
- `flash(k)`: lightning / a camera flash on this frame. `unlit()`: draw what follows at full brightness (a glowing
  ghost, a phone screen).
- `G.ghostLight(x, y, r, k)`: the pale cold glow around a ghost. **The ghost is the only pale glowing thing.**
- Two tube lights at full strength blow out a room: use one, k 0.5-0.6.

## 5. The paper (paper.js)
`piece(path, col, { shadow, sx, sy, shadowA, tex, edge, alpha })` draws one cut-out: `P(points, seed, amp)` = a torn
edge, `S(points)` = smooth curves, `box(x, y, w, h)`. `brad(x, y)` a brass split pin, `dot`, `oval`, `stroke(points,
col, width)`, `strip(cx, cy, w, h, col)` a torn paper strip. Colours: deep blues and greens for night, warm ochre in the
lamp light, paper white `#E8E2D2`, one red only for danger (bindi, eyes, a sign).

## 6. People (rig.js, cast.js)
- `person(x, y, s, LOOK, pose, t)` front view. pose: `armL/armR: [shoulder°, elbow°]`, `legL/legR`, `head`, `lean`,
  `sway`, `hand`, `eyes`, `brows`, `blink`, `mouth`, `talk`. Returns joints `j` (`j.hL`, `j.hR` hands, `j.head`).
- `side(x, y, s, LOOK, pose, t)` profile: `dir` ±1, `gait` stand · walk · run · creep · tiptoe, `speed`, `armN / armF`,
  `look`, `eyes`, `brows`, `mouth`, `talk`. **side() walks in place: move x at `walkV(s, gait, speed)` px/s** or the
  feet slide.
- `face(cx, cy, s, LOOK, { eyes, brows, mouth, look, lookY, talk, sweat, turn, blink }, t)` the close-up.
  eyes: open · wide · closed · squint · blank; brows: calm · fear · angry · sad; mouth: closed · open · scream · smile ·
  grin; `talk: true` moves the mouth; `sweat: 0-1` a drop.
- `standY(groundY, s, LOOK)`: the hip height that puts the feet on the ground. `Sets.floorY()` is the floor line.
- Cast (`K.*`): FARMER, MOTHER, WIFE, GIRL, BOY, DADI, DADA, DRIVER, CLEANER, STUDENT, STUDENT_G, WATCHMAN, NURSE,
  DOCTOR, TEACHER, SHOPKEEPER, STRANGER. A new person = `{ ...K.FARMER, skin, outfit, hair, top, ... }` (outfits
  kurta · shirt · sari · salwar · coat · uniform · frock · vest · shawl; hair short · side · curly · bald · bun · braid
  · long · pallu · cap · turban; extras beard · glasses · bindi · scarf).

## 7. Ghosts (creatures.js): show less than you have
- `chudail(x, y, s, { hair: 0-1 (the veil parts), arms: [[shoulder°, elbow°], [shoulder°, elbow°]], float, sway })` the
  woman in white, hair over the face (a waving arm: see `woman()` in `long-example/shots-long.js`). `chudailSide(...)` profile (`walk`, `reach`). `feet(x, y, s, { back: true, hem, anklet, twitch })`
  the backward-feet close-up (THE reveal). `ghostHand(x, y, s, angle, { len, curl, sleeve })`.
- `pret` (thin, starved spirit), `pishach({ crawl })`, `shadowMan({ eyes })`, `sirKata({ walk })` headless walker,
  `doll({ turn, smile })`, `treeFace(x, y, s, k)` a face in the bark, `wellHands(x, y, s, k)` hands at a well's rim,
  `crows(t, ...)`, `perched(...)`, `glint(x, y, s, k)` red eye glints (draw in the returned function).
- **The reveal ladder:** sound → a shadow (`shadowOf` in the examples) → a part (hair, a hand, the feet) → the whole
  figure, far → the face, close, on a smash cut. Hold back the full face until the climax.

## 8. Sets (sets.js)
Each scene draws back to front and returns a function that draws its foreground: call it after your people.
`const front = Sets.villageRoad(t, o); ...people...; front();`
| scene | key options |
|---|---|
| `villageRoad` | road 'side' / 'front', tree, treeS, hutX, litHut, moon, mist |
| `peepalNight` | x (tree), diya, mist |
| `hutInside` | chulha, chulhaX, doorX, doorOpen, window, winLit, winFace, cot, clock, fireK |
| `hutOutside` | x, doorOpen, winLit, winFace, winLight |
| `haveli` | vx (vanishing point), lamp |
| `highway` | speed (px/s the world slides: a moving truck), moon |
| `dhaba` | name (the sign), road, x |
| `cab` | road (fn: draw on the road ahead), speed, wheel, charm |
| `hostel` | tubes, openDoor, flick |
| `ward` | beds, bodies, curtain, tube |
| `platform` | name, bench, signal, post |
| `well` | x, tree, treeX |
| `forest` | (none) |
All take `gy` (floor), `night` (colour), `nk` (darkness), `fore` (false = no foreground).
Shared pieces: `peepal`, `deadTree`, `hut`, `hills`, `ground`, `stars`, `moonDisc`, `grassTufts`, `foreGrass`.
A set is about 1700 px wider than the frame on each side: a long pan or a far tracking shot shows its edge. For
those, draw your own long floor (see the shadow shots in `example/src/shots.js`).

## 9. Props (props.js)
`lantern(x, y, s, { light, swing, rot, lit })`, `torch(x, y, s, angle, { on, len })`, `phone`, `diya`, `chulha`,
`matka`, `charpai`, `door(x, y, w, h, { open, nimbu })`, `win(x, y, w, h, { lit, face, bars, shutters })`, `nimbu`
(nimbu-mirchi), `clock(x, y, s, { h, m })`, `truck(x, y, s, { lights, tail, cabin, moving, len, dir })`, `bulb`,
`tube`, `lampPost`, `bench`, `bed`, `drip`, `signal`, `mirror(x, y, w, h, fn)` (fn draws the reflection).

## 10. Effects (fx.js)
World: `fog(t, { y, a, h })`, `groundMist(t, gy)`, `leavesFall`, `smoke`. After the light (in the returned function):
`rain(t)`, `motes(t)`, `fireflies`, `lightning(t, at)`, `scareTint(k)` (a red pulse), `vignette(a)`.

## 11. Title strip and end card (cards.js)
Automatic from script.json: the torn strip with the series band (top third, clear of faces) and the end card (a
lantern swings in and lights the channel's name, handle and the follow chip). No captions anywhere.

## 12. Sound (tools/mix.py)
Beds (script.json "music"): `drone` · `tension` · `silence` · `outro` · `none` · or `"audio/<file>"` (the user's own
music or AI music). Cues (`cue(t, type)`): wind, crickets, heartbeat, step, run, creak, slam, thud, breath, riser,
whoosh, sting, **stinger** (the big scare: the music drops to silence 0.9 s before it), crows, fire, drip, hum,
rumble, thunder. 1-2 stingers per Short, 3-5 in a long video. A complete soundtrack made elsewhere (voice included):
put it at `data/mix.wav` and skip mix.py.

## 13. Speed (keep a frame under ~0.4 s)
- **Never use `ctx.filter` blur** (0.5 s per draw in software rendering). Use `soft(fn, down, { black, alpha })`: it
  draws small and scales up (shadows, soft foreground leaves).
- Wrap still, detailed drawings (a tree, a wall) in `cached(key, box, fn)`.
- `node tools/capture.mjs bench` lists the slowest shots.
Measured: about 0.2 s a frame for a Short on a PC (91 s ≈ 15 min); long 720p a little less.

## 14. Pitfalls
- A face must get light: an inside shot needs a lamp on each face (the long example's cab: a dash glow per face).
- Shadows on the ground read as sticks if the figure is small: frame them big, legs visible.
- The feet close-up needs its floor raised into the light, or a black band shows under it.
- Short (9:16): keep faces between y 500 and 1400 (YouTube's buttons on the right, title text at the bottom).
  Long (16:9): faces in the middle band, nothing important in the bottom 12%.
- Whisper lines are quieter by design: give them a gap after.
