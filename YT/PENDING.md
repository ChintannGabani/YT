# Pending work

Things we decided to build later. Nothing in this file is built yet.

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
