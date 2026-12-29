# The look, and how to build new things

Contents: the look · why it looks like clay · a new place · a new thing · a new person · speed · questions for your eye

## The look in one breath

A town that somebody built by hand on a table, seen from inside. Uneven walls, thick doors, finger marks, brush strokes. Night air with a little fog. One warm lamp and the blue of the moon. Real shadows. Big quiet eyes, short legs, heavy hands.

| | Colour | Use |
|---|---|---|
| Night | `#0b1420` to `#24384a` | sky, far houses, everything without a lamp |
| Lamp | `#ffae4d` | lantern, fire, windows, the small words on cards |
| Text | `#f6ead2` | captions, title |
| Raw clay | `#8d8578` skin, `#84878a` walls | **only** the dead, what belongs to them, and the hands of the potter |
| Red | muffler, sindoor, one door | small. One red thing in a picture pulls the eye, so give it to the right person |

No pure black, no pure white, no neon. No blue "horror" light on a person without a source. Fonts: title and clock Rozha One, end card Tiro Devanagari Hindi, chalk and letters Kalam, captions Noto Sans Devanagari.

## Why it looks like clay

- Everything has uneven edges and dents (`block` does it by itself). A perfect straight line looks like a computer.
- People move 12 times in a second, the camera moves smoothly. That is the feeling of stop motion. Do not change it.
- Surfaces have a real grain that the lamp catches from the side. Light from the front kills it.
- The camera has a real lens: near and far are soft. `blur` 0 to 2 if a picture needs it.

## A new place: `box/places/<id>.json`

Metres. x to the right, z towards the viewer, `n` is the back. Copy the idea of `dukaan.json` (one room, one street) or `ghar.json` (rooms with a yard), never the layout. A place is 12 to 20 m wide; what we see behind it may be only fronts (`ghar`), trees, fog.

```json
{ "name": "चक्की", "note": "flour mill at the end of the lane", "size": [-6, -4, 6, 7], "indoor": true,
  "ground": { "surface": "mud", "color": "#a8a8a6", "bumps": 0.04, "far": 14 },
  "rooms": [{ "id": "chakki-ghar", "name": "चक्की", "rect": [-2.4, -2.2, 2.4, 1.6], "h": 2.8,
    "floor": { "surface": "brick-floor", "color": "#a08c78" }, "wall": { "surface": "plaster-blue", "color": "#c8c4b4", "low": { "color": "#7d8a86", "h": 1.05 } }, "out": { "surface": "plaster-mud" } }],
  "openings": [
    { "id": "darwaza", "at": [0.6, 1.6], "kind": "double", "stuff": "boards-green" },
    { "id": "khidki", "at": [-2.4, -0.4], "kind": "window", "w": 0.9, "h": 1.0, "sill": 1.0, "bars": true, "open": 1 }],
  "things": [
    { "do": "bulb", "id": "bulb", "at": [0, -0.3], "y": 2.05, "wire": 0.7 },
    { "do": "bori", "at": [-1.9, -1.7], "repeat": { "n": 3, "step": [0.6, 0.05], "turn": 25 } },
    { "do": "ghar", "at": [-4.6, 3.0], "face": "e", "wall": "plaster-pink" }, { "do": "khamba", "id": "khamba", "at": [3.4, 4.2], "face": "w" }],
  "spots": { "andar": { "at": [0, -0.4], "face": "s" }, "bahar": { "at": [0.6, 3.0], "face": "n" } },
  "sounds": ["crickets-far", "wind-soft"], "life": ["dog"] }
```

In this order:

1. Walk through it in your head: where does one come from, where can nobody get out, **which place can one look into from another place** (a window, an open door, a mirror)? That view is worth more than ten things.
2. Rooms (`rect` = x0, z0, x1, z1), then openings on the walls. Kinds: door, double, arch, window, gate.
3. Lamps: one for each room, one outside. Many places that stay dark. Things like `bulb`, `lalten`, `khamba`, `diya` bring their lamp with them; their `id` is the name for `lights`.
4. Things: 8 to 15 for a room. Something on each wall, something on the floor, something that somebody forgot. Then one thing that will be wrong later.
5. `spots` with good names: also behind the window, at the far end, in the dark corner.
6. `sounds` run all the time, `life` comes now and then (dog, owl, howl …). `check` tells you when a name does not exist.
7. `node src/cli.ts samples mitti-ke-putle <id>` and look at the plan and both views. Then a still at night, in fog, and with all lamps off.

Surfaces. Walls: plaster-blue, plaster-green, plaster-white, plaster-pink, plaster-mud, brick, boards. Floors: mud-floor, brick-floor, floor-tiles, floor-chess, boards, stone, mud, cobble, grass. `tiles` are for roofs, not for floors. `light.inside` 1 is normal, 1.7 lets more night into big halls.

## A new thing: `box/pieces/*.ts`

```ts
export const pieces: Record<string, Thing3> = {
  tipai: { note: 'small round table on three legs. "kapda": colour of a cloth on it', size: 0.8, build: (k, o) => {
    k.lathe([[0, 0.5], [0.25, 0.5], [0.26, 0.53], [0, 0.535]], 'wood', '#b08a64');                      // [radius, height] from below
    for (let i = 0; i < 3; i++) { const a = i * 2.1; k.tube([[Math.sin(a) * 0.21, 0, Math.cos(a) * 0.21], [Math.sin(a) * 0.14, 0.5, Math.cos(a) * 0.14]], 0.018, 'wood', '#9a7450'); }
    if (typeof o.kapda === 'string') k.lathe([[0.27, 0.36], [0.265, 0.53], [0, 0.545]], 'cloth', o.kapda, { wobble: 0.08 });
    k.solid(0.52, 0.52, 0.55).mark('upar', 0, 0.55, 0, 0.3);                                            // nobody walks through it; a point with a name
  } },
};
```

Real sizes in metres, the middle on the floor at 0,0,0, the front looks to +z.

| Call | Makes |
|---|---|
| `k.block(w, h, d, material, colour, { x, y, z, turn, tip, roll, round, dent, fine })` | block with soft uneven edges, stands on y |
| `k.lathe([[r, y], …], …)` | round things: pots, lamps, posts |
| `k.tube([points], r, …)` | ropes, legs, pipes; `r` may be a function |
| `k.ball(x, y, z, r, …)`, `k.sheet(a, b, c, d, …)` (four corners), `k.net(rows, columns, (u, v) => [x, y, z], …)` | balls, paper, cloth, leaves |
| `k.sculpt(s => { s.set({ c, k }); s.egg(…); s.sausage(…); s.box(…); }, material, 0.012)` | shapes that melt together like real clay. The last number is the fineness in metres |
| `k.lamp({ kind, at, dir, power })` with `k.flame(x, y, z)` | a real light: flame, fire, bulb, tube, sodium, tv, torch, window |
| `k.seat(x, h, z, face, bed)`, `k.solid(w, d, h)`, `k.mark(name, x, y, z, r)` | sit or lie here; not a way; a point for the camera |
| `k.at(x, y, z, q => …, turn, tip, roll, scale)` | a part with its own middle and turn |

Materials: clay, wood, boards, boards-blue, boards-green, iron, brass, steel, cloth, wool, checks, flowers, stripes, leaf, paper, black, glass, mud, brick, stone, bark, tiles, and the surfaces above.
A thing for the hand has `grip: [x, y, z]` (where the fingers close). `ground: true` = it stands on the floor while it is held, like the stick.

What makes it look real: the right height next to a person (a grown-up is 1.6 m), two tones of one colour, a sign of use (a rope around the leg, a dent, a cloth), nothing exactly parallel.

## A new person: `box/people/log.json`

`sex`, `age` (child, young, adult, old), `build` (thin, normal, big), `skin`, `hair`, `hairColor`, `beard`, `outfit`, `colors` (main, trousers or blouse, border or veil, collar or cap, muffler or shawl, shoes), `wears`, `print` (checks, flowers, stripes), `nose` and `jaw` (0.85 to 1.4: this makes the face own), `voice`, `note` with one habit. `"ghost": true` = without paint. Names: `show outfits`.

In a dark picture we know people only by **outline and one colour**. Two people of one story never share both. Look at them in `people.png` side by side.

## Speed

One picture in preview size needs 0.7 to 1.2 s, in full quality 2.3 to 2.9 s; three pictures are drawn at the same time, each process needs 0.4 GB (full quality 0.7 GB). First start after a change in the engine: a few minutes, because surfaces are made new (`engine/tmp/clay`). Long shots cost more than many cuts. A place that is ready costs nothing the second time.

## Questions for your eye

Open the still in full size and look at the corners too. Does something float over the floor or sink into it? Is there a gap where two walls meet? Is a face cut? Is there one place where the eye goes first? Can I read each word in one second on a phone? If I cover the lamp with a finger: is the picture then nearly black? Good. Would I know this channel from this one picture, without a name?
