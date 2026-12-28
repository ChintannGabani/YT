# Drawing

## Contents
- Which style
- What made the old look weak
- How to build a person
- Light and colour
- Places
- Speed
- Before you add something

## Which style

The user chooses the style. Look in Part 1 of `engine/docs/PROJECT-CONTEXT.md` for the choice. If there is none, do not redraw the library in a style of your own choosing: show the user the samples and ask. One style for the whole channel, different colours and light for each story.

**Built in the engine:** `soft` (the first style, looks weak) and `ink` (comic, `--drawing ink`). For a new film suggest `ink`. It has 5 places: village, room, market, ghat, courtyard. A story in another place needs that place drawn first, in `engine/library/ink/places.ts`.

Our look must be ours. `friend-examples/` and open source character packs are for learning methods only. A free character that everybody can use makes our videos look like everybody's videos.

## What made the old look weak

Block heads, tube arms, hardly any neck or hands, people mostly from the front, empty backgrounds, the same person in the same size in almost every shot, words on top of the body. If a new drawing has one of these, it is not finished.

## How to build a person

- Draw the outline as a flowing curve through a few points, with sharp corners only where cloth or bone makes one.
- **Build arms and legs from bones** (shoulder, elbow, wrist), then lay the sleeve along the bones with changing width, a bump at the elbow and creases inside the bend. We first bent a finished drawing of an arm: at 90 degrees the shoulder blew up like a balloon and the forearm got thin. Small bends (under about 40 degrees) of a finished drawing are fine.
- Hands are drawn, not circles. Keep a few clear ones: open palm, fist around something, pointing, folded, relaxed.
- Heads have a forehead, nose, lips, chin, and an ear in the right place. Age, job and mood change the shape, not only the hair.
- Clothes say where and who: a station master's coat, a cotton saree with a border, a school bag that is too big.
- Line width changes along the line. Thick on the shadow side, thin in the light.

## Light and colour

- Every scene has one main light that belongs to the story: lantern, window, moon, fire, train.
- Work out light and shadow from where that light **is now**. When the lantern moves, the light on the coat moves with it. This is what made the moving test feel real.
- Three steps are enough: light edge, own colour, shadow. In the ink style the shadow is solid black with brush strokes running into the colour.
- Choose 5 to 7 colours for a story. One warm against one cold. Keep the strongest colour for the thing that matters.

## Places

Near, middle, far. Something in front at the edge of the picture, the action in the middle, a big simple shape behind. Put two or three real details in it (a name board, a tea glass, a wet notice). Use weather and smoke to separate the layers.

## Speed

Measured on the home laptop (4 cores, 7.8 GB), three drawing programs side by side: the moving ink test needed 31 seconds for 7 seconds of 1080 x 1920 video. More people in a picture will cost more. To stay fast: draw places and machines once in three inkings and reuse them, draw people fresh.

A full brush-stroke painting of one picture took about 24 seconds, which is too slow for every frame. Use it for a title picture or a thumbnail only.

## What we learned from the first ink film

- **Line width belongs to the picture, not to the person.** A face at full height and a man far away need the same pen, or one looks like a sticker.
- **Behind a close face, less is more.** One flat colour over the place plus lines that show the feeling (burst for shock, falling lines for sadness, slanted lines for doubt). Pick the colour against the skin and clothes: yellow behind a khaki uniform hid the man, blue-green made him stand out.
- **Hatching must follow the form and stop early.** On a cheek it turns into a beard. Children and women get much less.
- **An arm lifted straight up leaves the picture** in a medium shot. Bend the elbow and keep the hand next to the face.
- **Titles and cards need their own room.** Move the camera so that heads are below the words. Look at the picture with the words on.
- Tears fall straight down, also when the head is tilted.
- Decide backgrounds per shot, not per frame. If something switches on in the middle of a camera move, it looks like a mistake.

## Before you add something

1. Draw it as a still in the pose the story needs, and look at it large.
2. Draw it at the size it will have in the shot. Remove details that become noise.
3. Move it and look at a strip.
4. Only then put it in `engine/library/`, and run `npm run typecheck` and `npm test`.
