---
name: hindi-story-video
description: Makes and improves Hindi animated story videos (YouTube Shorts and long films) with the engine in this repo, from idea and script to voice, drawing, movement, sound and the finished MP4. Use it whenever the user talks about a story, script, hook, shot, scene, character, place, drawing style, animation, movement, camera, caption, voice, sound, thumbnail or upload for their channel, says a video looks bad, boring, fake or not like the videos on YouTube, asks for a new film, a Short, a preview or a final, or asks to improve the engine, even if they do not name the engine or this skill. Not for the mystery channel Raaz Ka Naksha (cases, clues, suspects, the map), that has its own skill, raaz-ka-naksha. Not for the horror channel Mitti Ke Putle (ghosts, the town of clay, the potter), that has its own skill, mitti-ke-putle.
---

# Hindi story video

The user makes original Hindi story videos for YouTube. The engine in `engine/` turns a script (`videos/stories/<name>/film.json`) into a finished video. This skill is about making the result **good**. How the engine works is in `engine/docs/ENGINE-GUIDE.md`.

A video that renders without errors can still be a bad video. That happened here: tests were green, the quality check was 13 of 13, and the user said "it generate very bad video at all". They were right. So judge pictures and movement with your eyes, against the list below, before you call anything done.

## First, read

1. `engine/CLAUDE.md` for the rules (approvals, originality, saving the chat).
2. Part 1 of `engine/docs/PROJECT-CONTEXT.md` for the current state: which drawing style and voice are chosen, what is waiting.
3. `engine/lessons.md` for what the user likes and dislikes.

Then open only what the job needs:

| The job | Read |
|---|---|
| New story, script, hook, title, "will YouTube pay" | [references/story.md](references/story.md), and the guide of its kind in `engine/library/stories/guides/` (horror, divine, family, comedy, facts, suspense) |
| Shots, camera, poses, movement, captions, "looks boring" | [references/shots-and-movement.md](references/shots-and-movement.md) |
| New person, place or drawing style, "looks bad" | [references/drawing.md](references/drawing.md) |
| Voice, music, effects | [references/voice-and-sound.md](references/voice-and-sound.md) |
| Script format and commands | `engine/docs/ENGINE-GUIDE.md`, sections 3 and 4 |
| Why we chose something, what to improve next | `engine/docs/RND.md`, `engine/docs/ENGINE-PLAN.md` |

## Make a film

Copy this list and tick it off. Each step is cheap compared with the next one, so a fault found early costs almost nothing.

```
- [ ] 1 Story     one page in simple Hindi. The user says yes or changes it
- [ ] 2 Shot plan one row per spoken line: what we SEE, size, movement, sound
- [ ] 3 Script    film.json from the shot plan, then: studio check, studio story
- [ ] 4 Stills    studio stills. Look at every picture. Fix and repeat
- [ ] 5 Preview   studio preview. Look at frame strips of the movement
- [ ] 6 User      the user watches the preview and leaves notes
- [ ] 7 Final     studio final, only after a yes
```

**Step 2 is where most bad videos start.** The usual mistake is one background and one standing person while the voice talks. Write for each line what the viewer sees, and make it a different picture from the line before. If the voice says "the train was coming", show the train.

For steps 4 and 5, make strips and look at them:

```bash
node .claude/skills/hindi-story-video/scripts/strip.mjs <video> --every 12          # the whole video, two pictures a second
node .claude/skills/hindi-story-video/scripts/strip.mjs <video> --from 1.0 --every 2 --count 16   # one movement, step by step
node .claude/skills/hindi-story-video/scripts/strip.mjs <video> --every 24 --safe   # with YouTube's safe box
```

## Is it good? Look and answer

Answer from the pictures, not from the script. One "no" means fix it before the user sees it.

**Every picture**
1. Cover the caption. Is it still clear what is happening?
2. Is the pose readable as a black shape? Arms away from the body, weight on one leg, a clear line of action.
3. Is there one clear light, and do people and place share it?
4. Is there something near, in the middle and far away?
5. Are captions inside the safe box, and off faces and hands?

**The film**
6. Does the first second already show something strange or tense, with a person in it?
7. Does the picture change with every line? No more than two shots in a row with the same size.
8. Does every big movement prepare, go fast and settle? Do cloth, hair and hanging things move later than the body?
9. Is it clearly different from our last film: place, people, problem, ending, colours?

If something still fails and you cannot fix it, say so in the first lines of your answer. The user trusts an honest "the hands are still weak" much more than "ready".

## Talk to the user

- Short, simple English. Answer first, then the reason. Say what is not sure. No promise of views or money.
- Show a picture or a clip. The user judges with their eyes, and words about style do not help them.
- Give one choice at a time, with your own pick.
- You cannot hear. Say which sounds you only measured, and ask the user to listen.

## Keep this skill useful

When the user points out a fault that could happen in any film, fix the film, then write the general rule where it belongs: a wish of the user in `engine/lessons.md`, a craft rule in the matching reference file here. Keep rules short, with the reason. Remove a rule when it is no longer true.
