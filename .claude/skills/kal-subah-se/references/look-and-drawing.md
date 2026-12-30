# The look, and how to build new things

Contents: the look · colours · why it works · a new place · a new thing · a new person · speed · questions for your eye

## The look in one breath

A lane where every house has another happy colour, in real morning light. People with big round heads, big eyes, a dark line around them, flat colours in two tones. The rooms are real rooms: worn tiles, steel cups, sun through the bars of a window. The people are drawn, the world is built.

| | Colour | Use |
|---|---|---|
| Sun | `#ffb52e` | clock, title, words on cards |
| Hot | `#ff5f3c` | labels, the important word of the rule, signs |
| Accent | `#ffd23f` | the word that is spoken now |
| Ink | `#3a2140` | dark violet, never black: outlines of letters, text on cards |
| Text | `#fffaf0` | captions |
| Houses | turquoise, yellow, coral, lilac, pink, sky blue, each with a darker band below | Dadi turquoise, Nanhi yellow, Pinky lilac, sweet shop pink |

Font of cards and captions: Baloo 2 (Devanagari, OFL licence in `engine/assets/fonts/`). No pure black, no grey rooms, no brown sauce. Horror belongs to another channel.

## Why it works

- **The face is painted new for every picture:** eyes, brows and mouth lie on the head like stickers, so every feeling is clear on a phone.
- **People move 12 times in a second,** the camera moves smoothly. Do not change it.
- **The line is equally thick near and far,** and thinner on hands and hair.
- **One light side, one dark side.** The shadow on people has a hard edge, the shadow on the ground is real.
- The surfaces are clean but not empty: small stains, uneven stones. Perfect plastic looks like a cheap children's film.

## A new place: `box/places/<id>.json`

Metres. x to the right, z towards the viewer, `n` is the back. Copy the idea of `dadi-ghar.json` (one room with a view into the lane), `nanhi-ghar.json` (two rooms) or `gali.json` (outside), never the layout.

```json
{ "name": "स्टेशन", "note": "small station with one bench", "size": [-7, -8, 7, 4], "indoor": true,
  "ground": { "surface": "pavers", "color": "#f0d6a8", "bumps": 0.012, "far": 12 },
  "rooms": [{ "id": "daftar", "name": "दफ़्तर", "rect": [-2.4, -2.2, 2.4, 1.8], "h": 2.8,
    "floor": { "surface": "check-tiles", "color": "#f6e2c0" }, "wall": { "surface": "lime", "color": "#ffd98a", "low": { "color": "#e88a4a", "h": 0.95 } },
    "out": { "surface": "lime", "color": "#f2a65a" }, "ceiling": { "surface": "lime", "color": "#fff6e4", "beams": 0.95, "wood": "#d99a5e" } }],
  "openings": [
    { "id": "darwaza", "at": [-1.1, -2.2], "kind": "double", "stuff": "paint-wood", "color": "#3f68b0", "swing": -1, "open": 0.95 },
    { "id": "khidki", "at": [1.2, -2.2], "kind": "window", "w": 1.05, "h": 1.1, "sill": 0.95, "stuff": "paint-wood", "color": "#3f68b0", "open": 0.95, "swing": -1, "bars": true }],
  "things": [
    { "do": "bench", "id": "bench", "at": [1.2, 0.2], "face": "w", "color": "#4fa89a" }, { "do": "ghadi", "at": [0, -2.08], "y": 1.9, "time": "5:47" },
    { "do": "makaan", "at": [-1, -7.4], "face": "s", "paint": "#86bcf2", "wood": "#4a8f4a", "crown": "solid" }],
  "spots": { "beech": { "at": [0, 0.2], "face": "s" }, "bahar": { "at": [-1.1, -3.1], "face": "s" } },
  "sounds": ["birds-far"], "life": ["crow"], "light": { "from": "ne" } }
```

1. **The open door is the best thing in a room:** through it we see the bright lane. Put a house front (`makaan`) 5 to 7 metres behind it.
2. Every wall gets a clear colour with a darker band below (`low`). Two rooms next to each other never have the same.
3. 10 to 20 things for a room. Something on each wall. One thing that tells who lives here: the photo with a garland, the school bag, three clocks. They hang 0.12 m in front of the wall line.
4. `spots` with good names, at every seat, at door and window. Keep the corners empty where the camera stands.
5. `light.from` = the side where the sun stands. A room with windows in the north needs `ne` or `nw`.
6. `samples kal-subah-se <id>`: look at the plan and both views, then a still at dawn, in the evening and at night.

Surfaces. Walls: lime, brick, gloss. Floors: oxide, light-tiles, check-tiles, pavers, stone, grass. Wood that is painted: paint-wood. All take their colour from `color`.

## A new thing: `box/pieces/*.ts`

`tools.ts` has small helpers, `gali.ts` things of the lane, `ghar.ts` things of the house, `haath.ts` things for the hand.

```ts
export const pieces: Record<string, Thing3> = {
  tiffin: { note: 'steel lunch box with three parts. "ribbon": colour', size: 0.3, grip: [0, 0.27, 0], ink: 0.004, build: (k, o) => {
    for (let i = 0; i < 3; i++) k.lathe([[0, i * 0.07], [0.075, i * 0.07 + 0.004], [0.077, i * 0.07 + 0.062], [0, i * 0.07 + 0.066]], 'steel', '#e8eef2');
    k.tube([[-0.082, 0.02, 0], [-0.082, 0.24, 0], [0, 0.27, 0], [0.082, 0.24, 0], [0.082, 0.02, 0]], 0.006, 'steel', '#d5dde2');
    if (typeof o.ribbon === 'string') k.block(0.05, 0.02, 0.04, 'cloth', o.ribbon, { y: 0.262 });
  } },
};
```

Real sizes in metres, the middle on the floor at 0,0,0, the front looks to +z. Calls: `block`, `lathe` (round things, [radius, height] from below), `tube`, `ball`, `sheet`, `net`, `sculpt` (soft shapes that melt together), `lamp` with `flame`, `steam`, `seat`, `solid`, `mark` (a point with a name), `at` (a part with its own middle). The table with all of them stands in `mitti-ke-putle/references/look-and-drawing.md`: same engine.

- `ink` = this thing gets the dark line too. For what people hold and for what is important, not for walls.
- Materials: gloss, matt, paint-wood, cloth, checks, flowers, stripes, leaf, paper, steel, brass, iron, glass, and the surfaces above. Two strong colours for a thing, not five.
- Things for the hand are a little too large (cup × 1.3): we must see them on a phone.

## A new person: `box/people/log.json`

`sex`, `age` (child, young, adult, old), `build` (thin, normal, big), `tall` in metres, `skin`, `hair`, `hairColor`, `beard`, `outfit`, `colors` (main, trousers or blouse, border or veil, collar or cap, scarf, shoes), `wears`, `print`, `nose`, `jaw`, `eye` (0.85 to 1.3: these make the face own), `voice`, `note` with one habit. Names: `show outfits`.

**Outline first.** Black out the whole person: do I still know who it is? Bald with a big belly, two braids, a cap that is too high, a bun and round glasses. Then two colours that nobody else in the scene has. Look at them in `people.png` side by side.

## Speed

Measured on the home laptop (8 threads, 7.8 GB, no graphics card) on 29 December 2026: the sample of 47 seconds needed 14 minutes as a preview, with one drawing process, because there was no memory for a second one. So count about 18 minutes for one minute of film. **Full quality:** about 2 seconds for one new picture, so 25 to 50 minutes for one minute of film, more when the camera moves (calculated from single pictures, no full film was made yet). On a computer with more memory up to four processes work at the same time. Shots that did not change are kept, so change one shot and wait only for this one. A film of 10 minutes is a job for a night: check, stills and single shots first.

A change in `engine/library/clay` or in the box draws everything again. Make such changes before a long film, not during it. `engine/tmp/clay` holds finished people and surfaces and may be deleted at any time.

## Questions for your eye

Open the still in full size. Does something float or sink into the floor? Is a face cut, or does something grow out of a head? Are there dotted lines on clothes? Is one thing the brightest? Can I read each word in one second on a phone? Does it look like a film for small children, or like our lane? Would I know this channel from this one picture, without a name?
