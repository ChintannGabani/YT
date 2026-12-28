# Shots and movement

## Contents
- The shot plan
- Shot sizes
- Poses
- Movement that feels alive (tested numbers)
- Camera
- Captions
- Sound belongs to the picture

## The shot plan

Write this table before the script. One row for every spoken line, sometimes two.

| # | Line | We see | Size | What moves | Sound |
|---|---|---|---|---|---|
| 1 | उस रात ट्रेन को रुकना नहीं था… | old man alone on a wet platform, tiny light far away | wide | he lifts the lantern, scarf flies | rain, far horn |
| 2 | …पर वह चिल्लाया | his face, mouth open, orange light on it | extreme close | head snaps up, eyes open wide | "रुको!", low hit |
| 3 | और पटरी पर चिंगारियाँ उड़ीं | wheels, sparks, then the whole train | close, pulling out | sparks, steam, coat blown back | brake, thunder |

Test: read only the "We see" column. It should still tell the story. If two rows say the same thing, change one.

A shot of 2 to 4 seconds suits a Short. Hold longer only when the viewer should feel something.

Fast habits, taken from a popular Hindi anime reel and tested in `videos/stories/my-film-30s` (26 December 2026):

- Aim for about 2 to 2.5 seconds per shot. 30 seconds is about 13 shots and 10 short lines.
- About half of the shots are close or extreme close faces. Cut to a silent face (1 second) after a strong line.
- Put a low hit on the cut, and stop the music just before the biggest line.
- Keep one slow moment, for example the hug. If all is fast, nothing is strong.
- Give the end card its own short wide shot, or it covers the faces of the last moment.
- Hits, heartbeat and riser under a spoken line make the voice unclear. Keep them quiet there (-12 dB or lower) and loud only in the gaps.

## Shot sizes

- **Wide** says where and how alone. **Medium** says what someone does. **Close** says what they feel. **Detail** (a hand, a lock, an eye) says "remember this".
- Change the size at every cut. A jump of one size looks like a mistake; jump two.
- Vertical video is tall: use height. Big sky over a small person, stairs, a well, someone looking up at someone.

## Poses

- Decide the pose first, as a black shape. If you cannot read the action from the shape, no detail will save it.
- One line of action through the body: a curve, never a straight post.
- Weight on one leg. Hips and shoulders tilt in opposite directions.
- Hands act. Show fingers spread for "stop", a closed fist, a hand on the chest.
- Side and three-quarter view for action. Front view is for talking to the viewer, and looks stiff when used all the time.

## Movement that feels alive (tested numbers)

These come from our moving test (7 seconds, lantern man and train, December 2026). Start here and adjust by eye.

| What | How |
|---|---|
| People and things | a new drawing every second frame (12 a second at 24 fps) |
| Camera and rain | every frame, or they stutter |
| Prepare | 0.2 to 0.25 s in the opposite direction before a big movement |
| Go | 0.3 s for lifting an arm, speeding up toward the end |
| Settle | go 5 to 10 percent too far, come back, 0.25 s each |
| Order | body first, then upper arm, forearm (0.1 s later), wrist and hand (another 0.05 s later) |
| Hanging things | a real pendulum pushed by the hand. The lantern swings by itself after the arm stops |
| Cloth | a wave that travels to the free end and gets bigger there; stronger wind makes it straighter and faster |
| Line boil | three slightly different inkings, changed every second drawing. Keep each hatch line in its place and change only its length, or the picture flickers |
| Holds | nobody is ever fully still: breath, blink, cloth, light |

Fewer, bigger movements beat many small ones. One acted moment per shot.

The engine now does most of this table by itself, from the `mood` alone (`library/characters/feeling.ts`). So direct like this:

- Give every actor a mood that is true for that moment. "neutral" is a body without a story.
- Change the mood inside the shot, on the word that changes everything (`"do": "mood"` at `L1.w5`). The change is what people watch.
- Do not add gestures to every line. People already talk with their hands, and a gesture in the script should be the one that matters.
- A person who holds something has only one free hand. If the acting matters more than the thing, let them put it away.
- Read the warnings of `studio check`. It finds cut faces, words on faces, hidden speakers and jumping arms. It does not see if the acting is wrong for the story, so still look at strips.

Learned from "कल की चिट्ठी" (old drawing style, vertical), look at these in a strip every time:

- `scratch-head` on a person with a letter puts the arm across the face, and `wipe-tear` on a child makes the arm vanish. Use `shrug`, `ask` or a look instead.
- A hug always needs the other person: `{ "do": "hug", "who": "meena", "to": "dakiya", "dur": 3 }`. Then the engine does it right: walk close, the tall one kneels, both arms around the back, eyes closed. The user said "that hug still bad" about the old one, where the arms stuck out and the adult did nothing. For more feeling, let the adult `kneel` a moment before, on the key word.
- When two people touch, check a big picture of that moment. Both must act, not only one.
- To sit on the cot in the room, set `charpaiX` in the place so that the cot is really under the person.
- The first shot needs movement: walk in, stop, then the face changes on the key word.
- Do not show a mystery person early. An empty place and footsteps are stronger.

## Camera

- Slow push in during tension, pull out to reveal. Always slow in and slow out.
- Far things move less than near things.
- Shake only for a real cause (a hit, a train), and let it die within half a second.

## Captions

Google's own [template for vertical video ads](https://support.google.com/google-ads/answer/13547298), measured at 1080 x 1920, keeps this box free of buttons and text: **x 48 to 887, y 288 to 1247**. It is made for ads, and there is no official one for normal Shorts, but it is the safest guide we have.

- Put captions inside that box. A good band is y 1090 to 1240, centred on x 468.
- Plan the picture around the band: nothing important behind it.
- Two rows at most, big letters, dark outline.
- A shouted word can be part of the drawing instead (a comic burst). Then hide the caption for that line.

## Sound belongs to the picture

Tie actions to the voice (`"L1.w3"`, `"L2.end"`), so that picture, voice and sound stay together when a line changes. Big hits land on the cut, not after it.
