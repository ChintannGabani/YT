# The look, and how to draw new things

Contents: the look · places · things · people · clue pictures · light · speed · questions for your eye

## The look in one breath

A real wooden desk at night. On it, under one lamp, a small model of the place, as if a careful old man built it with love. Warm lamp light against blue night. Many small, true Indian things. Paper, red pencil, brass.

Colours: night #0b1420, lamp #ffb45e, red pencil #d8342f, paper #f0e2c2, ink #1c130d, brass #c79a4b, clue yellow #f4c430. Red and yellow belong to the detective's marks: do not use a pure red or yellow for floors or big furniture, or the marks drown.
Dark thin outline in a darker shade of the thing's own colour, never pure black. Every surface has a texture and a soft shade; nothing is one flat colour.
Fonts: titles Rozha One, labels Khand, handwriting Kalam. Kalam has a strange 8: write numbers there as words.

## A new place: `box/places/<id>.json`

Copy the idea of `shaadi.json`, never its layout. The board is 20 to 34 m wide, 14 to 22 m deep. In this order:

1. `board`, `ground`, `areas` (ways, yard), `rooms` (rect `[x0, y0, x1, y1]`, walls shared, `wall` paint, `floor`), `openings`.
2. **The ways.** A case place needs at least two ways out, one room without a window, one passage that not everybody sees, and one thing that sees (camera, watchman, old neighbour).
3. `things`. A room needs 6 to 10 things to feel lived in: something on the wall, something on the floor, something forgotten. High things to the back walls (small x, small y), low things to the front, so that nobody disappears behind an almirah.
4. `lights` with groups (house, lawn, yard, fire …), `spots`, `crowds`, `ambience`.
5. Desk things around it that belong to this case: tea, plan (`desk-paper` kind `plan` draws the plan of this place by itself), newspaper, photo, a brass plate with the case number.
6. `samples raaz-ka-naksha <id>` for the plan, then a still by night, by day, and with `lights all off`.

Walls: plain, dado, panels, haveli, tiles, flowers, brick, wood, stone.
Floors: wood, marble, checks, tiles, painted, bricks, paving, grass, mud, road, water, carpet.

## A new thing: `box/pieces/*.ts`

```ts
export const pieces: Record<string, Piece> = {
  stool: { note: 'small round stool', build: (k, o) => {
    k.seat(0, 0, 0.48);                                              // people can sit here
    for (let i = 0; i < 3; i++) { const a = i * 2.1; k.rod([Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0], [Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0.42], 0.022, COL.teak); }
    k.cyl(0, 0, 0.42, 0.2, 0.06, { side: COL.teak, top: o.top ?? '#b5793f' });
  } },
};
```

Metres, real sizes. 0,0 is the middle of the thing on the floor, +y is its front, z goes up. The engine turns it, sorts it, throws its shadow and lights it.

| Call | Makes |
|---|---|
| `k.box(x, y, z, w, d, h, paint)` | block; `paint` is a colour, or `{ all, top, front, back, left, right }`, each a colour or a drawing `(c, w, h, D) => …` in metres |
| `k.cyl(x, y, z, r, h, …)`, `k.lathe(x, y, z, [[height, radius], …], …)` | round things: pots, lamps, pillars |
| `k.ball`, `k.rod(from, to, r, col)`, `k.panel` (upright sheet), `k.rug` (flat on the floor) | |
| `k.free([x0,y0,z0,x1,y1,z1], (c, D, P) => …, { solids })` | your own drawing; `P(x, y, z)` gives the point |
| `k.lamp(x, y, z, { r, k, color, group })`, `k.glow(…)` | light that lights the room; shine that is only seen |
| `k.seat(x, y, h)` | a place to sit |

Helpers in `pieces/paints.ts`: `COL`, `wood`, `cloth` (folds, hem, swag), `flower`, `garland`, `drop`, `carpet`, `rangoli`, `petals`, `books`, `dishes`, `glass`, `metal`, `shine`. Surfaces with `D.surface(c, 'wood', colour, w, h)`.

What makes a thing look real here: a second tone on the top, one edge light, one sign of use (a cloth over the arm, a cup, a scratch), and the right height next to a person (1.3 m on the model for a grown-up). `soft: true` gives shapes without a hard line (sacks, cushions). Leaves and nets: `solids: 'thin'`, or they throw a black block.

## A new person: `box/people/*.json`

`face` (see "Faces" in near-scenes.md), `outfit` and `colors`, `hair`, `hairColor`, `beard`, `glasses`, `wear` (safa, veil, garland, jewels, necklace, earrings, gajra, cap, shawl, bag, apron, half), `height`, `build` (0.85 to 1.3), `skin`, `age` child, teen, adult, old. See `outfits.png`.
From far away we know people only by **colour and outline**. Two people of one case never share the main colour, except when that is the trick of the case.

## A new clue picture: `box/pieces/clues.ts`

One function that draws in −100 … 100 with light from the top left: shadow under it (`lie`), three tones, one highlight, one detail that tells its story (one laddoo missing, a watch that stopped). Tiny movement with `t` is welcome (a sparkle, a blinking dot). `icon` can also be any thing from `pieces`.

## Light

Light is calculated: lamps throw real shadows, walls stop it. So **place lamps, do not paint light.**
- One warm lamp per room, k 0.6 to 0.9, and one place that stays dark.
- Different colours for different worlds: warm home, cold tube in store and kitchen, coloured bulbs at the party, orange fire.
- `lights all off` also turns the desk lamp down. Only fire and moon stay.
- If a face is dark in a close shot, give the place a real lamp there (a gate lamp, a lantern), not a brighter picture.

## Speed

First picture of a shot at 1080p 4 to 14 s (light and crowd are calculated, then kept in `cache/light`), after that about 0.05 to 0.2 s per frame. A 30-second film in full quality takes minutes, a 10-minute case one to two hours. Same place, lights and camera size in two shots: calculated once.

## Questions for your eye

Open the still at full size and look at the corners too. Does something float? Is a thing cut by the edge of the picture so that it looks like a mistake? Does a wall hide a person? Can I read each word in one second on a phone? Is there one place where the eye goes first?
