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

**Status:** started. Asked for on 28 December 2026. The research and all numbers are in [RND.md](RND.md), section 4b.
**Chosen by the user on 28 December:** Libra for most lines, Maya 2 for some, no more Kokoro ("very bad"). The engine still speaks with Kokoro.
**29 December:** the user has the ElevenLabs Starter plan, with half price through the MCP until 31 December. The first scripts get ElevenLabs voices, saved as files in `voice/recorded/` of the film. Libra and Maya 2 stay the free way for later. Details: Part 1 of [PROJECT-CONTEXT.md](PROJECT-CONTEXT.md).

### The steps

1. Done: Libra, Maya 2, Chatterbox, Indic-Mio, VoxCPM2 and Higgs spoke the same six lines on the office PC. Listen: `test-samples/voice-test.html` in a browser, or `test-samples/voice-test-files/`.
2. The user says which voice the narrator and each person gets (which lines were better with Maya 2, and if one of the four newer voices is good).
3. If the user makes a free Google key: the same lines with Gemini 3.8 Flash TTS. The key goes into `website/.env`, never into Git.
4. With a yes: move the voice files from the temporary folder of the office PC to a permanent place. A restart can delete them, then they are downloaded again (Libra 1.8 GB, Maya 2 3.8 GB).
5. Connect them: `mood` and `whisper` of a line go to the voice, one fixed voice for each person, a check of every take for silence and length.
6. Make 10 to 20 seconds of a real scene. Only after a yes: the whole video.

### Still to decide

- One voice tool for everything, or Gemini for the big scenes and an offline voice for the rest.
- Whether a line in the video description that names the voice tool is fine (Higgs needs it).
