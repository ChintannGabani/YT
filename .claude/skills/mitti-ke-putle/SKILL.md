---
name: mitti-ke-putle
description: Makes videos for the user's Hindi horror channel, working name "Mitti Ke Putle" (मिट्टी के पुतले), from idea to finished MP4 - one made-up ghost story per video, told by the old potter Madho Kaka, who made the people of Mittipur, a small handmade town of clay that we see at eye level by the light of a lantern. The living are painted clay, the dead are bare grey clay. Use it whenever the user talks about this channel, the horror channel, a ghost, a scary story, the clay look, the potter, Madho Kaka, Mittipur, "भूत", "चुड़ैल", "डरावनी", "हॉरर", wants a new episode or Short, a new place, person or thing for it, or says one of its videos looks or sounds wrong, even if they do not name the skill. For mystery cases on the map use raaz-ka-naksha, for the older story films (soft and ink drawing) use hindi-story-video.
---

# Mitti Ke Putle

मिट्टीपुर is a small town made of clay, by hand. The hand belongs to माधो काका, the old potter. At night he sits at his wheel, takes a figure from the shelf and tells us who that was. Then we stand in the lanes of the town, at the height of our own eyes, and see only what one lamp reaches.

The promise to the viewer: **जो ज़िंदा है, उस पर रंग है। जो नहीं है… वो कोरी मिट्टी है।** Who looks carefully knows it before the people in the story.

The engine (`engine/`) is common for all channels. Everything that makes this channel look and sound like itself is in `box/` next to this file. The drawing style is `clay`: real 3D light and shadow, calculated by our own code in `engine/library/clay/`. No AI picture, no Blender, no graphics card.

## Read first

1. `engine/CLAUDE.md`: approvals, originality, saving the chat. It is stronger than this file.
2. `engine/lessons.md`: what the user likes and hates. Flat simple shapes, stiff people and the same picture again and again were rejected. Rich, lit, moving.
3. Then only what the job needs:

| Job | Read |
|---|---|
| New story, rule, ghost, hook, titles | [references/case-writing.md](references/case-writing.md) |
| `film.json`: camera, people, light, times, cards | [references/shots-and-light.md](references/shots-and-light.md) |
| Every action once, spelled right | [references/every-move.json](references/every-move.json) |
| New place, person, thing; "looks bad" | [references/look-and-drawing.md](references/look-and-drawing.md) |
| Voices, whisper, sounds, the wheel, music, silence | [references/voice-and-sound.md](references/voice-and-sound.md) |
| What other Hindi horror channels look like, and why we look different | [references/research.md](references/research.md) |

**Look at the sample pictures before you write a shot**: `box/samples/people.png`, `things.png`, `acts.png`, `moods.png`, `cards.png`, and `place-<id>.png` (a plan in metres with every spot, door and lamp, and two views). They save guessing. After a change in the box draw them again: `node src/cli.ts samples mitti-ke-putle`, or only `samples mitti-ke-putle gali`.

## The law of the town

It holds in every video. Never break it for an effect, and nobody explains it: the viewer learns to read it.

1. The living are painted clay. The dead are bare grey clay, with the marks of fingers and two thumb holes for eyes.
2. What belongs to the dead has lost its paint too: a cup, a doll, a whole house.
3. Where the dead stood, there is wet grey mud.
4. The dead do not run and do not scream. Each time we look, they are nearer.
5. When a living person starts to lose the paint, it begins with something small: one finger, one hand.
6. The hands of the potter are grey. From the work, he says. Nobody ever answers this question, no video and no comment of the channel.

## Make a video

Run commands in `engine/` with `node src/cli.ts <command>`.

1. **Story.** Follow `engine/docs/STORY-ENGINE.md` with `node src/cli.ts write …`. The box says `"story": "horror"`, so `write help-me <video>` prints the horror guide. case-writing.md is for what only this channel needs. Then wait for the user's yes to the script (chat or website). `write status <video>` shows where it stands.
2. **Sheet.** From the finished script a table: place, hour, who, **who has paint and who has not**, where the light comes from, what we know and they do not. The words of the film are the words of `story/script.md`.
3. **Film.** `new <name> --channel mitti-ke-putle` makes `videos/mitti-ke-putle/<name>/film.json`. Write scenes and shots.
4. **Check.** `check <name>` finds wrong names, ways that are blocked, a speaker whose face is outside of the picture, walks and cards that need more time than the shot has, the same camera twice, too few near or wide shots, too many loud hits. Fix every line, warnings too, or know why not.
5. **Stills.** `stills <name>`, open the picture, look at it with the list below. Fix. Again.
6. **First seconds.** `preview <name> --shot a1,a2,a3`. For a new look, place or voice show the user 10 to 20 seconds and wait for a yes before you make more.
7. **Preview.** `preview <name>` (`--draft` when there is no voice yet). Look at one picture per second, listen with `listen <name>`. The user watches.
8. **Final.** `final <name>`, look again, then the user approves. `export <name>` makes the upload folder. Never run `approve` without their yes.

## Is the picture good?

Look at real frames and ask, shot by shot:

- Which **one** lamp lights this picture, and do I see it or know where it stands? Two equal lights are the boring version.
- Does the eye go to one place first? In a wide picture: is most of it empty, and is that emptiness the point?
- Do I see the eyes of the person who is afraid? Size `half` or `face`, camera in front, `height` eye.
- Is the black still a picture? In the dark parts I want to guess a door, a wall, a shape. If there is nothing at all, open a window or put a lamp further back.
- Is somebody grey in the picture by mistake, or painted by mistake?
- Does something move for a reason: a flame, a door, a step, a shadow? A person who only stands may breathe and look, and that is enough when we wait for something.
- Three shots with the same size in a row? Change one.
- Does a card or a caption lie on the thing that matters?
- Would a stranger stop scrolling at the first picture?

And for the sound: is there a real silence before the thing that matters? Do we hear a step before we see somebody?

## Pace

- Hook in 3 seconds, the wrong thing by second 8, title by second 20. A new sign, turn or question every 20 to 30 seconds.
- A shot lasts 3 to 6 seconds. Horror may wait: one shot of 7 to 9 seconds, nearly without movement, two or three times in a video.
- Long video 8 to 12 minutes, 16:9. Short 30 to 55 seconds, 9:16 (`--format short`): one rule and the moment when somebody breaks it.
- Time to draw, measured on the office PC on 29 December 2026: a preview needs about 5 to 8 minutes for one minute of film, the final about 15 to 20 (calculated from single pictures). Shots that did not change are kept.

## When something is missing

- A place, thing or person: make it in `box/` (look-and-drawing.md). A new thing takes minutes. Keep it for the next stories: the town grows and stays the same town.
- Something all channels could use (a sound, a card): put it in `engine/`, not here, and run `npm run typecheck` and `npm test`.
- The friend's kits in `friend-examples/` are for learning only. There is also a horror kit with a paper ghost in it: our look, our people and our words must stay far away from it.

## Decided, and still open

Decided: the user wants a second channel for horror, made like the first one, with its own skill (29 December 2026). No AI pictures.

Open, ask before you treat it as fixed: **the clay look and its pace** (sample `kori-mitti`, waits for the user's yes; no long film before that), the public name (`Mitti Ke Putle` is a working name; the handle `@mittikeputle` was free on 29 December 2026, a tiny channel with the same name exists), Madho Kaka the potter as the story-teller of every video, which tool and voice each person gets.
