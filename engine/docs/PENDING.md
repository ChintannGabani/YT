# Pending work

Things we decided to build later. Nothing in this file is built yet.

**27 December 2026:** the user asked for a common story engine and a website. The numbered options are in [STORY-ENGINE-OPTIONS.md](STORY-ENGINE-OPTIONS.md) and wait for the choice of the user. They use parts of both points below: options 15 to 18 and W6 belong to point 1, options 20 to 24 to point 2.

---

## 1. Check page before upload

**Status:** pending. Decided on 24 December 2026.
**Start when:** the engine is fully fixed and the user says to start.

### What it is

One simple page that runs on this computer and checks a finished video before it goes to YouTube. It must work for **every type of video** (horror, divine, family and others), and also for videos that were not made by this engine.

**You give it:** video, thumbnail, title, description.

**You get:**

- a score out of 100 for how ready the video is (this is **not** a view number)
- red (do not upload), yellow (can be better) or green (ready)
- 3 things to improve in the next video

### The 6 steps

| Step | What it checks | Already in the engine? |
|---|---|---|
| 1. Video quality | size, frame rate, black or frozen picture, silence, loudness, clear voice | Yes, for our own films: `engine/qc.ts` |
| 2. YouTube rules | copyright names, licence of music and files, AI label, too similar to old videos (script, picture, voice) | Partly: `engine/checks.ts`, `engine/originality.ts`. They compare scripts, not pictures or voice |
| 3. Story and hook | fast start, a question, slow parts, the ending | Yes, for our script files: `engine/story.ts` |
| 4. Thumbnail | size, text readable on a phone, clear face, different from old thumbnails | No |
| 5. Title and description | length, missing parts, matches the video, no false promise | No |
| 6. Final look by the user | watch the full video and tick a short list | Partly: `engine/review.ts` and `studio approve` |

### Where AI is used

The page must give its full result **without Claude**.

| Tool | Used for | Cost |
|---|---|---|
| Normal code | everything that can be measured | free, offline |
| Whisper | turns speech into text, for videos without a script file | free, offline |
| A small face and text finder | thumbnail. Tool not chosen yet | free, offline |
| Claude, only with an "Ask Claude" button | opinions in steps 2 to 5: is the story interesting, may people want to click, does something look like a famous character, are the facts of a god story right | needs internet and uses the Claude plan |

Code measures, Claude gives an opinion, the user decides. Claude can be wrong about facts, so god stories also need a real book or a trusted source.

### YouTube rules to put in

Checked on 24 December 2026. **Check the official pages again before building**, because rules change.

- Each video must be really different. YouTube's own bad example is narrated stories with only small changes between them. [Monetization rules](https://support.google.com/youtube/answer/1311392?hl=en)
- AI tools are allowed. Realistic AI or changed content needs a label. Clearly animated content usually does not. [AI label](https://support.google.com/youtube/answer/14328491?hl=en-au)
- No fake views, likes or subscribers.
- Thumbnail: wide videos 16:9, Shorts 9:16. The help pages do not agree on the file size limit, so look it up again. [Thumbnail rules](https://support.google.com/youtube/answer/72431?hl=en)
- Not checked yet: official limits for title and description, and the rule about misleading titles.

The page lowers the risk. It cannot promise that YouTube will approve a video. Only YouTube can compare a video with its own copyright system, so upload as **Private** first and wait for its checks.

### View prediction

A real view number cannot be known before upload. It depends on how people react: do they click, how long do they watch, do they like it. [How recommendations work](https://support.google.com/youtube/answer/16533387?hl=en)

1. **First version:** only the score out of 100.
2. **After about 20 uploads:** the user adds the real YouTube numbers, and the page shows a rough range from **their own channel**, for example "usually 500 to 2,000". This is simple maths, no AI.

Never show a promised number of views or money.

### Build order

1. Steps 1 to 6 with the score, all offline.
2. The "Ask Claude" button.
3. The view range, when there are real numbers.

### Still to decide

- How many points each step gives.
- Which problems are red (must stop) and which are only yellow.
- Which tool finds the face and reads the text on the thumbnail.

---

## 2. An engine that learns from its mistakes

**Status:** pending. Asked for on 24 December 2026.
**Start when:** the user says to start.

### What it is

After every video, the engine keeps what it learned and uses it in the next one. It must work for every type of video.

### What it can learn from

| Source | Example | Works alone? |
|---|---|---|
| Its own checks | a word is hard to understand, so it tries the line slower, keeps the best try and remembers the word | Yes |
| The user's feedback | "voice too fast" becomes a rule for every new video | The user says it once and agrees that it is a rule |
| YouTube numbers | many people leave at 8 seconds, so test a stronger start | Only after about 20 uploads |

It cannot know by itself if a story is boring or a face looks strange. That needs the user, and later the YouTube numbers.

### The 4 parts to build

| Part | What it does | Already in the engine? |
|---|---|---|
| 1. Fix and retry | when a check fails, try a small fix and check again; stop after a few tries and tell the user | No. Today the checks only report (`engine/qc.ts`, `voice/listen.py`) |
| 2. Memory | save what worked and use it in the next video | Partly: `lessons.md`, `studio note --always` and `reports/history.jsonl`. `lessons.md` is still empty |
| 3. Learning report | after each video: what went wrong, what was fixed, what to do next time | No |
| 4. No repeated bugs | every engine bug we fix gets a test | Partly: 20 tests. The walking fix of 24 December (hair, clothes and far hand) has no test yet |

### Safety rules

- The engine may change lessons and small settings by itself, inside fixed limits. Every change is written down and can be undone.
- Code changes only after all tests pass and the user says yes.
- Never change a film that the user has already approved.
- Better quality is the goal. Never promise views or money.

### Still to decide

- Which settings it may change alone, and the limits for each.
- How many tries before it stops and asks.

---

## 3. A human voice with feeling

**Status:** the system is built (29 December 2026): page "Voices" on the website, `studio voice` in the terminal. Decisions: [ENGINE-PLAN.md](ENGINE-PLAN.md), section 13h. Research and numbers: [RND.md](RND.md), section 4b.

**No more building for voice now** (the user, 29 December 2026, 15:48: ElevenLabs is good, the user tests the page). Fix only what the test shows.

### Still to do

1. **Install Libra and Maya 2** when the user says so (5.6 GB, part 3 of [OFFICE-SETUP.md](OFFICE-SETUP.md)). Then make one real line with each tool and check it before the whole script: until now only stand-in sounds were used.
2. **Connect ElevenLabs and make the first real line. Done on the home laptop on 30 December 2026, 23:07:** all 221 lines of the bride story. The office PC is not connected, by the user's wish. The old text, for another PC: "Connect ElevenLabs" on the page "Voices" (not on the office PC for now), one short line, then compare: did the sound come, was the price right (half until 31 December 2026), did ElevenLabs send two sounds? If something is missing, the answers are in `website/.cache/claude/run-….jsonl`. On Windows also look if the sign-in window opens.
3. The user listens and gives every person a tool and a voice.
4. 10 to 20 seconds of a real scene. Only after a yes: the whole video.

### More accuracy: built on 29 December 2026, a real voice is still missing

The three changes are built for every channel and every script (yes of the user at 14:50): feelings from Claude, a word check with new free tries, a list of hard words. How it works: [ENGINE-GUIDE.md](ENGINE-GUIDE.md), section 5. Why: [ENGINE-PLAN.md](ENGINE-PLAN.md), 13h.

Still to prove with real voices, when Libra and Maya 2 are installed or ElevenLabs is connected:

1. One line with a wrong word on purpose: does the tool make it again, and is the best try really the best?
2. How many good lines are marked by mistake in a whole script? In 84 lines of finished films it was 5 of 371 words, all of them in one noisy home recording.
3. Do the feelings of Claude sound right? The user listens to the bride story.

No check hears a small slip inside a word (one other letter: 6 % noticed) or if a feeling sounds real. That needs the user.

### Ideas for later

- Gemini 3.8 Flash TTS as a fourth tool. It needs a free Google key from the user. The key goes into `website/.env`, never into Git.
- The four other free voices from the test (Chatterbox, Indic-Mio, VoxCPM2, Higgs), if one of them is better for a person. Higgs needs a visible line in every video.

---

## 4. Better scripts for the voice, then better pictures

**Status:** part A is built (29 December 2026, order of the user at 16:31: own idea, and points 1 to 4 of the story engine). Decisions: [ENGINE-PLAN.md](ENGINE-PLAN.md), section 13i. Part B waits for the user's yes.

**Why the script first:** voice and pictures are made from it, so a line that changes later costs credits and drawing again.

### A. Script, what is left

1. **Training:** the user sends 3 to 5 links of Hindi story videos they like, for each kind of story if possible. `write captions <link>`, find how they hold the viewer, new rules with source, yes of the user, then `write exam`. Never copy a story.
2. **A first complete story of another kind** (horror, gods, family) from an own idea of the user. The engine was tested with small stories and with the finished bride story only.
3. **The bride story again:** 77 points and one stop sign in the stricter check (a copy was tested, the real files are not changed). To repair: somebody calls the phone of the bride, why no relative is in the hospital, ten lines with wrong or stiff Hindi, 14 speaking people. Plus the two older points (Aarav's reason, the joke about the like). Waits for the user's yes.
4. **A real person** hears the first two minutes. Until now only Claude tested the stories.

### B. Visual and animation

Looked at `500-gawah` frame by frame on 29 December: the place, the light and the cards are rich. The people are the weak part: they look like simple dolls, the guard hardly moves and his face stays the same while he talks. Only 1 of 10 shots shows a face from near, but in the bride script people speak 6 of 10 lines. The camera looks from above in every shot.

1. Faces with real feelings, taken from the feeling of the line in `voice/voices.json`.
2. The whole body moves while a person talks or listens.
3. Nearer shots and a second camera height for talks.
4. The places of the bride film that are missing: hospital, its yard, the city from above.
5. First 10 to 20 seconds of one real scene, then wait for the yes.

**30 December 2026:** the painted look (`paint`, `ENGINE-PLAN.md` 13l) answers points 1 to 3: people move like recordings of real people, faces show what they feel, the camera goes near. It is built and approved for the horror channel. For Raaz Ka Naksha it is only an idea until the user says yes: the map stays for clues and routes, scenes with people get the painted look.

## 5. Make stories, camera and voice more accurate

The user, 30 December 2026, 18:17, after the rating 7.5 of 10 for the story system: "okay keep it in mind we can accurate more it" (Questions 339 to 345). Kept for later. Start only when the user says so.

1. **Real people watch.** Three friends see `bhola-ka-jhooth` and answer: "Where did you get bored?" and "When do you think the bride left?" Then the script is repaired. Later the same with the numbers of YouTube: where do people stop watching?
2. **A real voice on `bhola-ka-jhooth`.** First the user's yes to its script. Libra is ready on the home laptop. Then listen: are the pauses and feelings right? Order for every film: script, voice, pictures.
3. **The full story check for `bhola-ka-jhooth`.** It was written directly, only its timing and shape were checked.
4. **An automatic camera in the engine.** It picks the angle for normal shots by rules (new place: wide, talk: half, shock: face, never the same size twice). Claude still writes the important angles. About 20 to 30 minutes, then the same scene with both kinds of angles to compare.
