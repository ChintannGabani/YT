---
name: mitti-ke-putle
description: Makes videos for the user's Hindi horror channel, working name "Mitti Ke Putle" (मिट्टी के पुतले), from idea to finished MP4 - one made-up ghost story per video, told by the old potter Madho Kaka, who made the people of Mittipur, a small town where every person is one of his clay dolls. Hand-painted cartoon pictures with ink lines, one lamp and big shadows; people move like real people. The living have colour, the dead are bare grey clay. Use it whenever the user talks about this channel, the horror channel, a ghost, a scary story, the painted look or the old clay look, the potter, Madho Kaka, Mittipur, "भूत", "चुड़ैल", "डरावनी", "हॉरर", wants a new episode or Short, a new place, person or thing for it, or says one of its videos looks or sounds wrong, even if they do not name the skill. For mystery cases on the map use raaz-ka-naksha, for "what if" stories in the bright lane use kal-subah-se.
---

# Mitti Ke Putle

मिट्टीपुर is a small town, and every person in it stands as a clay doll on the shelf of माधो काका, the old potter. At night he sits on the floor of his room, paints a doll and tells us who that was. Then we are in the lanes of the town and see only what one lamp reaches.

The promise to the viewer: **जो ज़िंदा है, उस पर रंग है। जो नहीं है… वो कोरी मिट्टी है।** Who looks carefully knows it before the people in the story.

The engine (`engine/`) is common for all channels. Everything that makes this channel look and sound like itself is in `box/` next to this file. The drawing style is `paint` (`engine/library/paint/`): places painted in layers, people drawn in ink and colour round **recordings of real people**, one lamp that throws their shadow on the wall. All of it is our own code: no AI picture, no Blender, no graphics card. The user approved this look on 30 December 2026 ("wow its look good now i like this new look for horror video").

The first look `clay` (small 3D town) still opens for the old sample film `kori-mitti`: `"drawing": "clay"` in its `film.json`. Do not use it for new films.

## Read first

1. `engine/CLAUDE.md`: approvals, originality, saving the chat. It is stronger than this file.
2. `engine/lessons.md`: what the user likes and hates. Flat simple shapes, stiff people and the same picture again and again were rejected. Rich, lit, moving, like drawn by hand.
3. Then only what the job needs:

| Job | Read |
|---|---|
| New story, rule, ghost, hook, titles | [references/case-writing.md](references/case-writing.md) |
| `film.json`: camera, people, light, times, cards | [references/shots-and-light.md](references/shots-and-light.md) |
| Every action once, spelled right | [references/every-move.json](references/every-move.json) |
| New place, person, thing; "looks bad" | [references/look-and-drawing.md](references/look-and-drawing.md) |
| Voices, whisper, sounds, the wheel, music, silence | [references/voice-and-sound.md](references/voice-and-sound.md) |
| What other Hindi horror channels look like, and why we look different | [references/research.md](references/research.md) |

**Look at the sample pictures before you write a shot**: `box/samples/people.png`, `things.png`, `acts.png`, `moods.png`, `cards.png` (every shot of every-move.json), and `place-<id>.png` (the place with metres, spots and lamps). They save guessing. After a change in the box draw them again: `node src/cli.ts samples mitti-ke-putle`, or only `samples mitti-ke-putle gali`. The pictures of the old clay look lie in `box/samples/clay/`.

**The film to compare with** is `videos/mitti-ke-putle/kori-mitti-paint` (36 seconds, all nine shots written with the normal actions). A new film must look at least as good.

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

1. **Story.** Follow `engine/docs/STORY-ENGINE.md` with `node src/cli.ts write …`. The box says `"story": "horror"`, so `write help-me <video>` prints the horror guide and all story rules. **The rules come first** (also for a sample of one or two scenes), for a new story, a change and a Short. case-writing.md is for what only this channel needs. **Shorts only when the user asks for them for this video** (rule of 1 January 2027). Without that word: no `shorts.md`, no voices and no film for a Short, and do not ask about it. With it: `write shorts-on <video>` first. Then wait for the user's yes to the script (chat or website). `write status <video>` shows where it stands.
2. **Sheet.** From the finished script a table: place, hour, who, **who has paint and who has not**, where the light comes from, what we know and they do not. The words of the film are the words of `story/script.md`.
3. **Film.** `new <name> --channel mitti-ke-putle` makes `videos/mitti-ke-putle/<name>/film.json`. Write scenes and shots.
4. **Check.** `check <name>` finds wrong names, a speaker whose face is outside of the picture, walks and cards that need more time than the shot has, people who stand inside each other, the same camera twice, too few near or wide shots, too many loud hits. Two rules are special for this look: **somebody does something while we hear a line**, and **no picture stands still for more than 2 seconds**. Fix every line, warnings too, or know why not.
5. **Stills.** `stills <name>`, open the picture, look at it with the list below. Fix. Again.
6. **First seconds.** `preview <name> --shot a1,a2,a3`. For a new look, place or voice show the user 10 to 20 seconds and wait for a yes before you make more.
7. **Preview.** `preview <name> --why "what is new, one simple sentence"` (`--draft` when there is no voice yet, `--large` for the full size). After it the engine measures the movement ("living picture"): a good film stands still for less than a quarter of the time. Look at one picture per second, listen with `listen <name>`. The user watches.
8. **Final.** `final <name>`, look again, then the user approves. `export <name>` makes the upload folder. Never run `approve` without their yes.

## Is the picture good?

Look at real frames and ask, shot by shot:

- Which **one** lamp lights this picture, and do I see it or know where it stands? Two equal lights are the boring version.
- Does the eye go to one place first? In a wide picture: is most of it empty, and is that emptiness the point?
- Do I see the eyes of the person who is afraid? Size `half` or `face`, camera in front, `height` eye.
- Is the black still a picture? In the dark parts I want to guess a door, a wall, a shape. If there is nothing at all, open a window or put a lamp further back.
- Is somebody grey in the picture by mistake, or painted by mistake?
- What do the hands do? A person who speaks with hanging arms looks like a paper doll. Give every line an act: `paint`, `tell`, `lift`, `point`, `read`, `drink`.
- Does something move for a reason: a flame, a door, a step, a shadow?
- Three shots with the same size in a row? Change one.
- Does a card or a caption lie on the thing that matters?
- Would a stranger stop scrolling at the first picture?

And for the sound: is there a real silence before the thing that matters? Do we hear a step before we see somebody?

## Pace

- A person in the first 3 seconds, the wrong thing by second 15, title by second 30. A new sign, turn or question every 20 to 30 seconds.
- A shot lasts 3 to 6 seconds. Horror may wait: one quiet shot of 7 to 9 seconds, two or three times in a video. Quiet is not frozen: breath, lamp, cloth and fog go on.
- Long video 8 to 12 minutes, 16:9. A Short, when the user asks for one: 30 to 55 seconds, 9:16 (`--format short`), one rule and the moment when somebody breaks it.
- Time to draw, measured on the office PC on 30 December 2026: a small preview needs about 2 minutes for one minute of film, the full size about 10 to 11 minutes (a 10-minute film: a bit less than 2 hours, calculated). Shots that did not change are kept.

## When something is missing

- **Painted until now:** the potter's room `chaak` (with a door that opens to the yard) and the lane `gali`, both at night. The other six places of the old clay look (`chowki`, `dukaan`, `ghar`, `haveli`, `kuan`, `station`) must be painted when a story needs them. Tell the user before: a new place is work of its own.
- **Not built yet in this look:** paint that comes off a living person (`bare`, `become`), other hours than night, a camera that looks from behind or from above.
- A place, thing or person: make it in `box/` (look-and-drawing.md). Keep it for the next stories: the town grows and stays the same town.
- Something all channels could use (a sound, a card): put it in `engine/`, not here, and run `npm run typecheck` and `npm test`.
- The friend's kits in `friend-examples/` are for learning only. There is also a horror kit with a paper ghost in it: our look, our people and our words must stay far away from it.

## Decided, and still open

Decided: the user wants a second channel for horror, made like the first one, with its own skill (29 December 2026). **The painted look (30 December 2026).** No AI pictures and no AI video, free or paid.

Open, ask before you treat it as fixed: the public name (`Mitti Ke Putle` is a working name; the handle `@mittikeputle` was free on 29 December 2026, a tiny channel with the same name exists), Madho Kaka the potter as the story-teller of every video, which tool and voice each person gets.
