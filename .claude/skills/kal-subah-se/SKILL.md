---
name: kal-subah-se
description: Makes videos for the user's Hindi "what if" channel, working name "Kal Subah Se" (कल सुबह से), from idea to finished MP4 - in every video one impossible new rule starts at 5:47 in the morning in one bright Indian lane, first it is funny, then it costs something, then it touches the heart, and the viewers vote if the rule stays. Drawn as a cartoon with dark outlines in real 3D rooms with daylight (drawing style "toon"). Use it whenever the user talks about this channel, the what-if channel, "what if", "क्या हो अगर", "कल सुबह से", a new rule of the world, the lane Neem Wali Gali, Nanhi, Girdhari chacha, Savitri Dadi, Constable Bhola, Raghu the milkman, the bright cartoon look or a look like the French channel TOI, wants a new episode or Short, a new rule, place, person or thing for it, or says one of its videos looks or sounds wrong, even if they do not name the skill. For mystery cases on the map use raaz-ka-naksha, for horror in the town of clay use mitti-ke-putle.
---

# Kal Subah Se

नीम वाली गली is a small bright lane somewhere in India: a tea stall under a neem tree, a sweet shop, a police post, five or six painted houses. Every morning at 5:47 Raghu the milkman rings his bell. And in every video one small rule of the world is different from that moment on.

The promise to the viewer: **कल सुबह से… दुनिया थोड़ी सी बदल जाएगी।** The people stay the same. We laugh about what they do with the rule, and in the end it was about somebody we miss.

The engine (`engine/`) is common for all channels. Everything that makes this channel look and sound like itself is in `box/` next to this file. The drawing style is `toon`: cartoon people with big faces and dark outlines, in real 3D rooms with real light, calculated by our own code in `engine/library/clay/`. No AI picture, no Blender, no graphics card.

## Read first

1. `engine/CLAUDE.md`: approvals, originality, saving the chat. It is stronger than this file.
2. `engine/lessons.md`: what the user likes and hates. Flat simple shapes, stiff people and the same picture again and again were rejected. Rich, lit, moving.
3. Then only what the job needs:

| Job | Read |
|---|---|
| New rule, story, hook, titles, the vote | [references/case-writing.md](references/case-writing.md) |
| `film.json`: camera, people, light, times, cards | [references/shots-and-light.md](references/shots-and-light.md) |
| Every action once, spelled right | [references/every-move.json](references/every-move.json) |
| New place, person, thing; "looks bad" | [references/look-and-drawing.md](references/look-and-drawing.md) |
| Voices, the bell, sounds, music, silence | [references/voice-and-sound.md](references/voice-and-sound.md) |
| What other what-if channels do, which rules are used up | [references/research.md](references/research.md) |

**Look at the sample pictures before you write a shot**: `box/samples/people.png`, `things.png`, `acts.png`, `moods.png`, `cards.png`, and `place-<id>.png` (a plan in metres with every spot, door and lamp, and two views). They save guessing. After a change in the box draw them again: `node src/cli.ts samples kal-subah-se`, or only `samples kal-subah-se gali`.

## The law of the lane

It holds in every video.

1. **One new rule in each video.** It starts at 5:47, for everybody, and never bends until the end. Rules that the viewers kept go on in later videos.
2. **Nobody explains it.** No scientist, no god, no dream. It is there, like the weather, and by lunch the lane has got used to it.
3. **Nanhi sees it first.** Raghu's bell comes before it, every time.
4. **The people do not change, the rule does.** Girdhari counts what it costs him. Bhola writes a complaint. Master ji explains it, wrongly. Dadi needs nobody.
5. **The rule is about a feeling**, never about a machine or the end of the world.
6. **The viewers decide.** The last question is always: does it stay, or does it go? Both answers must be right.

## Make a video

Run commands in `engine/` with `node src/cli.ts <command>`.

1. **Story.** Follow `engine/docs/STORY-ENGINE.md` with `node src/cli.ts write …`. The box says `"story": "whatif"`, so `write help-me <video>` prints the guide for this kind and all story rules. **The rules come first** (also for a sample of one or two scenes), for a new story, a change and a Short. case-writing.md is for what only this channel needs. **Shorts only when the user asks for them for this video** (rule of 1 January 2027). Without that word: no `shorts.md`, no voices and no film for a Short, and do not ask about it. With it: `write shorts-on <video>` first. Search the rule on YouTube before you fall in love with it. Then wait for the user's yes to the script (chat or website). `write status <video>` shows where it stands.
2. **Sheet.** From the finished script a table: place, hour, who, **what the rule does here that it did not do before**, whose face we see, what is funny without words. The words of the film are the words of `story/script.md`.
3. **Film.** `new <name> --channel kal-subah-se` makes `videos/kal-subah-se/<name>/film.json`. Write scenes and shots.
4. **Check.** `check <name>` finds wrong names, ways that are blocked, a speaker whose face is outside of the picture, walks and cards that need more time than the shot has, the same camera twice, a rule that comes too late, too few near shots, a missing vote. Fix every line, warnings too, or know why not.
5. **Stills.** `stills <name>`, open the picture, look at it with the list below. Fix. Again.
6. **First seconds.** `preview <name> --shot a1,a2,a3`. For a new look, place or voice show the user 10 to 20 seconds and wait for a yes before you make more.
7. **Preview.** `preview <name> --why "what is new, one simple sentence"` (`--draft` when there is no voice yet). Look at one picture per second, listen with `listen <name>`. The user watches.
8. **Final.** `final <name>`, look again, then the user approves. `export <name>` makes the upload folder. Never run `approve` without their yes.

## Is the picture good?

Look at real frames and ask, shot by shot:

- Do I see **the face**? The fun and the feeling are in the eyes. When something happens to somebody, their face is big in the next picture.
- Can I tell what the rule does **without sound**?
- Is it bright and full of colour, and still one thing is the brightest?
- Is somebody in the background doing something small of their own: a dog, Golu, Bunty with his phone? Not more than one.
- Do people act, or do they only stand? Give the hands something. Nobody stands with hanging arms for a whole shot.
- Three shots with the same size in a row? Change one.
- Does a card or a caption lie on a face or on the thing that matters?
- Does it look like a film for small children? Then it is wrong: see case-writing.md, "For adults".
- Would a stranger stop scrolling at the first picture?

And for the sound: do we hear the bell? Is there one real silence before the heart moment?

## Pace

- The impossible thing in the first 10 seconds, the title by second 15 to 20, the rule on its card before second 45 (in a Short before second 8). A new effect, turn or question every 20 seconds.
- A shot lasts 2 to 5 seconds. A joke needs one more second after it. The heart moment may have one shot of 6 to 8 seconds, nearly without movement.
- Long video 8 to 12 minutes, 16:9. The vote goes into the comments. A Short, when the user asks for one: about 40 seconds, 9:16 (`--format short`).
- Drawing costs time: numbers in look-and-drawing.md, "Speed". Shots that did not change are kept.

## When something is missing

- A place, thing or person: make it in `box/` (look-and-drawing.md). A new thing takes minutes. Keep it for the next stories: the lane grows and stays the same lane.
- Something all channels could use (a sound, a card): put it in `engine/`, not here, and run `npm run typecheck` and `npm test`.
- The look learns from the French channel TOI, which the user likes: outlines, big heads, bright rooms, quick cuts. **Style yes, copy no**: never its people, names, places, jokes or stories. The friend's kits in `friend-examples/` are for learning only.

## Decided, and still open

Decided: the user wants a third channel of the kind "what if", with its own skill like the two others, and any name for now (29 December 2026). The idea is their own (`CHANNEL-IDEAS.md`, "Kal Subah Se"). No AI pictures. The other what-if idea, Bheed Lab, stays a separate idea.

Open, ask before you treat it as fixed: **the cartoon look and its pace** (sample `pehla-cup`, waits for the user's yes; no long film before that), the public name (`Kal Subah Se` is a working name), who tells the stories (now a narrator who is not in the picture), which tool and voice each person gets, whether the first eight rules stay in this order.
