# The look, and how to build new things

Contents: the look · why it looks drawn by hand · a new place · a new thing for the hand · a new person · a new movement · speed · questions for your eye

The user approved this look on 30 December 2026. Compare every new thing with `videos/mitti-ke-putle/kori-mitti-paint` and `test-samples/code-look/watchman.mp4`. The code lies in `engine/library/paint/` and is written so that a person can read it: one function draws one thing, with a sentence above it that says what it is. Keep it that way.

## The look in one breath

A picture book for grown-ups, at night. Old walls with stains, white finger drawings, a lamp that swings. One warm light and the blue of the moon. Dark ink lines round people with big quiet eyes. The shadow on the wall is larger than the man.

| | Colour | Use |
|---|---|---|
| Night | `#0b1420` to `#3c6470` | sky, fog, far land, everything without a lamp |
| Lamp | `#ffb266` | lantern, fire, windows, the small words on cards |
| Text | `#f6ead2` | captions, title |
| Raw clay | grey, no colour at all | **only** the dead and what belongs to them. The engine takes the colour out by itself (`"ghost": true`) |
| Red | muffler, saree, one door | small. One red thing in a picture pulls the eye, so give it to the right person |

No pure black, no pure white, no neon. Fonts: title and clock Rozha One, end card Tiro Devanagari Hindi, chalk and letters Kalam, captions Noto Sans Devanagari.

## Why it looks drawn by hand

- **People move like people**, because their joints come from recordings of real people (`engine/assets/moves/`). Never invent a walk with sine waves: it looks like a machine.
- People move 12 times in a second, the camera 24 times. Do not change it.
- Hair, scarf, lamp and swing come to rest later than the body. The lamp swings, and all shadows go with it.
- Every surface has many strokes of a brush in several tones, never one flat colour. Every edge is a little uneven.
- Light is laid over the painting afterwards. Paint everything in the colours of the day; the hour and the lamp make it dark.
- Five to eight layers: sky, far land, fog, trees, wall, ground, people, something dark and soft very near. The camera slides, near things slide faster.

## A new place: `box/paint/<id>.ts`

One file, one place. Metres: x to the right, y up, z towards the viewer; people walk on the line z = 0, the wall stands 80 centimetres behind it (depth 0.86). Take the idea of `chaak.ts` (a room) or `gali.ts` (outside), never the layout.

```ts
const kuan: PaintPlace = {
  name: 'पुराना कुआँ', note: 'the old well outside of the town: neem tree, rope, no lamp',
  camera: { x: 0.4 }, reach: [-5, 6], breath: true, floor: 'grass',
  sounds: ['wind-soft', 'crickets-far'], life: ['owl'], noises: [{ name: 'creak', every: 4.1, gain: -22, at: 0.6 }],
  spots: { 'kuan-par': { x: 0.9, face: 'left', note: 'at the edge of the well' } },
  tones: { night: { ground: ['#4a6a82', '#364e64'], people: ['#587a9a', '#33485f'], rim: ['#a9d6e6', '#a9d6e6'], moon: ['#8fb4cf', '#8fb4cf'] } },
  lamps: [], things: { rassi: 'the rope: 0 = hangs still, 1 = somebody pulls' },
  paint() { return { sky: { c: paintSky(…), S: 1, x: 0, top: 0 }, well: { c: well(), S, x: 0.2, top: 1.1 }, ground: … }; },   // once
  draw(s) { s.sky(); s.land('far', …); s.fog(…); s.lit('well', 0.9, g => s.painting(g, 'well', 0.9)); s.ground('ground'); s.people(); s.glow(); s.dust(); s.curtain('front', 1.7, 0.2); },   // for every picture
  details: {},   // drawings from very near: a window, a shelf
};
export const places = { kuan };
```

In this order:

1. Walk through it in your head: where does one come from, what is behind the wall, **which place can one look into** (a window, an open door)? That view is worth more than ten things.
2. Paint the sheets **in the colours of the day** (`paint`). `S` = points for one metre: 400 for walls, less for far things. Tools in `kit.ts` (`part` = ink line, colour, dark side, lit edge; `strokes`, `dab`, `curve`, `poly`, `tube`, `oval`, `join`) and `walls.ts` (`plaster`, `crack`, `bareBricks`, `boards`, `windowFrame`, `tiles`, `grass`, `paintGround`, `paintSky`, `paintBanyan`, `farTree`, `pot`).
3. `draw` puts them together from far to near. What burns, swings, opens or drips is drawn here, for every picture.
4. `tones`: the light of the hour, one colour above, one below. `people` a little lighter than the wall. `moon` is soft light on people who stand far from every lamp, so that we still see their eyes.
5. Lamps: one for each room. `spots` with good names, also behind the window and in the dark corner. `things`: what a film can move, with a sentence that says how.
6. One near picture (`details`) for the moment of the fright: it is drawn large and with more care than everything else (`khidki.ts`, `taak.ts`).
7. `node src/cli.ts samples mitti-ke-putle <id>`, look, repair, look again. Then a still with somebody in it, and one with all lamps out.

Sheets are kept in `engine/tmp/paint` and painted again by themselves when the code changes.

## A new thing for the hand: `engine/library/paint/things.ts`

`draw(p, held, at)`: `p.P([x, y, z])` gives the point on the paper, `p.k` = points for one metre, `ink(p, shape, colour, at)` draws a part with its line and light. `hand`: fist, pinch, flat. `front: false` = the fingers lie over it. `light` = it is a real lamp. `swings` = it hangs and swings. Look at it from the front **and** from the side: `samples mitti-ke-putle things`, then a still of somebody who holds it.

## A new person: `box/people/log.json`

`sex`, `age` (child, young, adult, old), `build` (thin, normal, big), `skin`, `hair`, `hairColor`, `beard`, `outfit`, `colors` (main, trousers or blouse, border or veil, collar or cap, muffler or shawl, shoes), `wears`, `print`, `nose` and `jaw` (0.85 to 1.4: this makes the face own), `voice`, `note` with one habit. `"ghost": true` = without colour. `"paint": { "look": { … } }` changes something only for the painted look. All names: `show outfits`.

In a dark picture we know people only by **outline and one colour**. Two people of one story never share both. Look at them in `people.png` side by side.

## A new movement

`engine/assets/moves/SOURCE.md` says where the recordings come from, what thanks they ask for and how to add one. Then an act in `acts.ts`: which recording, what each hand does, where head and eyes go. An act may be a recording with other arms (like `lift`): cheap, and it still breathes.

## Speed

Office PC, 3 drawing processes, measured on 30 December 2026: small preview 767 pictures in 54 seconds, full size 853 pictures in about 6 minutes. The first picture of a new place needs 5 to 15 seconds, because it is painted; after that it comes from the disk.

## Questions for your eye

Open the still in full size and look at the corners too. Does somebody float over the floor? Is there a hand without a thing, or a thing without a hand? Is a face cut? Is there one place where the eye goes first? Can I read each word in one second on a phone? If I cover the lamp with a finger: is the picture then nearly black? Good. Does the place look painted, or like shapes from a computer? Would I know this channel from this one picture, without a name?
