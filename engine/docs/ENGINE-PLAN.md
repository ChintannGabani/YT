# Video engine plan

Decided on 24 December 2026. This file replaces the plan in `PROJECT-CONTEXT.md` wherever the two differ. `PROJECT-CONTEXT.md` keeps the history and the reasons.

**For Claude in a new session:** read this file first, then `ENGINE-GUIDE.md` (how to use the engine) and `../lessons.md` (what the user wants). `PROJECT-CONTEXT.md` has a short summary and all chats by date and time. Add every new chat there (rule 10 in `../CLAUDE.md`). Use short, simple English with the user. Give the answer first. Say clearly what is not sure. Never promise views or money.

---

## 1. Goal

An engine that makes original animated story videos in **Hindi** for YouTube. Every video has a new story, characters, place and voice, but the drawing style stays the same, so people recognise the channel. It gets better from the user's feedback and, later, from YouTube numbers. The user approves every important step, so a human is really directing each film.

It must not look "AI-made". That comes from real human work, not from tricks:

- a story with specific, real-life details
- poses and pauses set by hand, not automatic motion everywhere
- a good voice (the user's own voice is the strongest option)
- careful sound: room tone, footsteps, silence
- the user approves the story, the rough cut and the final video

## 2. Decisions

| Topic | Decision |
|---|---|
| Engine type | 2D characters + layered 2.5D scenes now. Later: a slot to import finished 3D clips for rare special shots. No 3D renderer in the first version. **No AI video and no AI pictures, free or paid** (the user, 30 December 2026: it costs money and time). Films come only from script, skill, code and engine. |
| Budget | Free by default. Paid tools only when a free one clearly fails a test, and only with a spending limit set first. |
| Automation | Automatic generation, with the user approving the story, the animatic (rough cut) and the final video. Upload stays manual. |
| Interface | Terminal commands plus a simple browser preview page first. A full dashboard only after 2 or 3 finished films. |
| Learning | From day one: the user's feedback and render history. YouTube numbers later, after about 20 videos. |
| Length | Any length is possible. Start with 3 to 5 minute wide films, and cut Shorts from them. |
| Approach | Reusable parts. The first test Short, `never-locked`, was removed on 24 December 2026 because nothing used it. Its code is still in the git history. |
| Language | Hindi (Devanagari text, Hindi voice, Hindi captions). Keep English possible later. |

## 3. Two video modes

| Mode | What it looks like | Work per minute | Best for |
|---|---|---|---|
| **Acted film** | Full character acting, like "Never Locked": faces, hands, props, camera moves | High | 3 to 5 minute films, Shorts |
| **Illustrated narration** | A narrator tells the story. Layered scenes with slow camera, rain, flickering light, characters with small movements, Hindi captions, sound design | Low to medium | 10 to 30 minute stories |

Both modes use the same engine, characters, places and sound. A film can mix them: narration most of the time, acted scenes at the key moments.

**Do not use the taxi story** ("मीटर चालू है: आधी रात की सवारी"). The user said on 24 December 2026 that it is not theirs. It was only an example.

## 4. Who does what

| Job | Tool |
|---|---|
| Main command, scheduling, cache, resume | Node.js + TypeScript |
| Drawing, characters, camera, light, effects, text | TypeScript + `@napi-rs/canvas` (Skia) |
| Preview page | Browser (same drawing code) |
| Voice, word timing, audio checks | Python |
| Story similarity check | TypeScript (built, `engine/originality.ts`) |
| YouTube numbers | Python (later) |
| Mixing and final video | FFmpeg |
| Writing stories, lessons, new drawings | Claude Code, with the user |
| Memory | Plain files in git, SQLite later if needed |

JS and Python share only files (JSON and WAV), never one call per frame. Each part can be replaced without touching the others.

## 5. Folder layout

See section 11 of `ENGINE-GUIDE.md` for every file. In short: `engine/` (code), `library/` (characters, props, places), `settings/`, `voice/` (Python), `../videos/<channel>/<name>/` (one folder per film), `tests/`, `docs/` (this file, the guide, pending work, history), `lessons.md`. `src/` is the code. Rain, fog and lamps of the story films live in `src/frame.ts`, and sound effects in `src/audio/sfx.ts`. Since 27 December 2026 the layout is the one in 13f.

On 24 December 2026 the user asked for clearer folders. The engine folder was renamed from `YT/` to `engine/` (for a few hours it was called `our-engine/`), so the main code is now in `engine/engine/`, the friend's two kits moved into `friend-examples/`, and the notes moved into `engine/docs/`. The map of everything is `START-HERE.md` in the repo root. On the other PC, move `YT/voice/.venv`, `YT/node_modules` and any `YT/films/<name>/renders` into `engine/` after pulling, or install again with the README steps.

## 6. How one film is made

1. **Brief.** The user gives an idea, language, length, mode (acted or narrated) and mood.
2. **Story.** Claude reads `lessons.md` and earlier films, then suggests 3 different stories. The user picks or edits one. **Approval 1.**
3. **Script and shots.** Each scene says what the character wants, what stops them, what they do, what changes. Each shot has a camera, characters, props, sound and emotion.
4. **Checks before work.** Story similarity with old films, risky topics, missing art.
5. **Voice.** Python makes the voice (or the user records it) and saves `voice.wav` + `timing.json` with the time of every word.
6. **Animatic.** A quick low-quality preview with rough sound. The user watches it, also with the sound off. **Approval 2.**
7. **Render.** The engine draws every frame and only redraws shots that changed.
8. **Automatic checks.** Cut-off text, frozen frames, late sound, loudness, missing art.
9. **Final review.** **Approval 3.** Then export the wide film, the Shorts version, captions (.srt), a thumbnail frame, and a title and description draft.
10. **Upload** is done by the user.

## 7. Characters as puppets

Built. A character is one small JSON file: body size, skin, hair, face, clothes, colours. All characters share the same skeleton, moods, gestures, walking, blinking and lip movement. A new character is a new JSON file. A new kind of clothing or hair needs a small addition in `library/characters/draw.ts`.

Not built: loading hand-drawn parts from SVG files. It is a good next step if the user wants to draw their own characters.

## 8. Hindi

- **Text:** the drawing library handles Devanagari correctly (tested 24 Dec 2026 with joined letters like क्ष, श्र, द्ध, ह्र). Use a free font with an open licence (for example Noto Sans Devanagari or Tiro Devanagari Hindi) and ship it in the project. Check that each font actually loads: a wrong font path fails silently.
- **Voice:** test these side by side on the same Hindi lines, then the user chooses:
  - Kokoro (free). It has 4 Hindi voices, but rates its main Hindi voice only grade C.
  - Another free Hindi voice model
  - One paid voice, only if the free ones fail
  - The user's own recording
- **Kokoro test, 24 Dec 2026** (the test scripts are removed; `studio listen` checks clarity now): all 4 voices work on this PC, faster than real time (about 15 s for 20 s of speech). Speech recognition (Whisper small) heard the script with these character error rates: hm_omega 8%, hm_psi 9%, hf_beta 10%, hf_alpha 13%. Repeated weakness: breathy (aspirated) sounds come out plain, for example आधी heard as "आदही" and गाँठ बाँध heard as "गांत बांद". Part of the error may be the recogniser, so the user must listen. Not tested yet: emotion, long narration, other free voices, paid voices, the user's own voice.
- **Word timing:** faster-whisper gives a time for every word (about 40 timed words per sample). This becomes `timing.json` for mouth shapes and captions.
- **Captions:** Hindi .srt from the script and the word timing.

## 9. Sound and music

- Keep dialogue, room sound, effects and music on separate tracks. Music gets quieter under speech.
- Final loudness about -14 LUFS (YouTube's normal level).
- Music made in code is fine for Shorts, but probably too thin for long films. Every piece of music or sound must have a known source and licence, saved in the film's folder. No unknown music, ever.

## 10. Learning

- **From the user:** every note is saved with the shot, the reason and the old and new values. A note becomes a rule for all films only after the user agrees.
- **From renders:** errors, slow shots and failed checks are logged.
- **From YouTube (later):** YouTube gives 100 retention points per video. Map them onto the shots. A drop near a line is a reason to test a change, not proof.
- The engine may change lessons and settings by itself. Code changes must pass tests and need the user's OK. Everything is kept in git.

## 11. YouTube rules (short)

- Allowed: original stories and characters, also when made with code or AI tools.
- Not paid: template-made, near-identical, mass-produced videos, whatever tools made them (rule clarified July 2026). So every story, conflict and ending must really be new.
- Cartoon videos usually need no AI label. Check again before upload.
- Earning needs 1,000 subscribers plus 4,000 long-video watch hours in a year (8,000 from 1 February 2027), or the Shorts views limit. Details in `PROJECT-CONTEXT.md` section 4. Nobody can promise monetization.

## 12. Build phases

Built on 24 December 2026 unless it says otherwise.

| Phase | Build | State |
|---|---|---|
| 0 | Tools, git, `never-locked` on Windows | Done |
| 1 | Engine core: timeline, camera, layers, light, text, sound mix, cache | Done. Changed: `never-locked` was **not** ported to the new engine. |
| 2 | Puppet characters, places, props, effects | Done. Now 27 characters, 16 places, 18 props, rain, fog, storm, fireflies, lamps |
| 3 | Hindi voice, word timing, captions | Done. The user still has to choose a voice |
| 4 | First real film, 3 to 5 minutes | **Next. Needs the user's story** |
| 5 | Checks, similarity check, `lessons.md` | Done |
| 6 | Review page, resume after a crash, redraw only changed shots | Done |
| 7 | Second, very different film | Done as a test: `aadhi-chhatri` (wide) and `aakhri-diya` (Short) use the same engine |
| 8 | Better look, story and library | Done. See 12b |
| 9 | Dashboard, YouTube numbers, imported 3D clips | Later, when there is a real need |
| 10 | Check page before upload: quality, YouTube rules, thumbnail, title | Pending. Starts after the engine is fully fixed. Full plan in `PENDING.md` |
| 11 | Engine that learns from its mistakes: fix and retry, memory, learning report, a test for every fixed bug | Pending. Starts when the user says so. Full plan in `PENDING.md` |

## 12b. Look, story and library (24 December 2026)

The user compared this engine with a friend's two channels and asked to improve three things: look, story and hook, characters and places. Everything was drawn and written new. **No drawing, story or text was copied from the friend.**

- **One engine for all kinds of stories.** Horror, divine and family films differ by `look`, places, cast, music and story shape, not by engine. The user asked about separate engines, and the advice was no.
- **Our own mark:** the title and the cards hang from a golden line, like Hindi letters hang from their top line, with a small flame at its end. Keep it in every film, so people recognise the channel.
- **The title comes after the hook.** New films should use `"titleCard": { "shot": ... }`. Old films keep their title at the start.
- **Story points** (`studio story`) are advice, never a block. They measure shape and timing, not quality.
- **Cost:** the `cinema` look needs about 2 times the drawing time of the old picture (measured on Linux: 464 to 487 ms per full-size vertical frame, before 237 to 248 ms). The render times in section 13 are from the old look.
- Loud effects (thunder, horn, heartbeat) get quieter by themselves while someone speaks. Quiet ones such as footsteps do not change.
- The default look is now `cinema`. `"look": "plain"` brings the old flat picture back.

Not done: separate style packs or channels per kind of story, animals and vehicles that act, back view of characters, a more emotional voice.

## 13. This computer (tested 24 December 2026)

- Windows 11, Intel i5-1035G1 (4 cores, 8 threads), 7.8 GB RAM, Intel UHD graphics, no NVIDIA card.
- Installed 24 Dec 2026: Node.js 22.24.0, FFmpeg 9.1 (full build, with libx264), Python 3.12.10, eSpeak NG 1.52, git 2.45. Voice tools live in `voice/.venv` (see `voice/requirements.txt`).
- "Never Locked" (10 s, 1080x1920, 30 fps) renders in 37 s, the same picture as the old PC. So a 3-minute film with that much detail takes roughly 11 minutes. This is a rough guess.
- The new engine (measured 24 Dec 2026): the 53 s wide film took 3 min 42 s to draw and join, with its voice already made. So expect about 4 minutes per minute of wide film. A 3-minute film is then roughly 13 minutes and a 10-minute film roughly 45 minutes. Only the 53 s number is measured. The voice needs about 3 more minutes to load the first time.
- 3D rendering and big AI models will be slow or impossible here. 2D and 2.5D are fine.
- Use 24 fps for wide films (about 20% less to render) and 30 fps for Shorts.

## 13b. Research (25 December 2026)

The user said the engine makes very bad videos, then asked for research on everything. Results and the 7-step plan are in `RND.md`. Our way of working became the skill `hindi-story-video` (deleted on 30 December 2026 with the old story films, by the user's decision; each channel has its own skill).

- The base stays. A new drawing kit is added next to the old one and chosen with `drawing` (see 13c).
- Arms and legs are built from bones, not bent from a finished drawing (tested).
- Captions move into Google's safe box together with the new look.
- No Blender, no AI video, no new framework, and no characters from free packs.

## 13c. The ink style is built (26 December 2026)

The user said "do this version also" for the ink comic, with "कल की चिट्ठी" (`videos/stories/my-film`) as the first film. So:

- Both styles stay. `"drawing": "soft"` or `"ink"`, or `--drawing ink`. Same script, voice, sound, movement and camera.
- The code is in `library/ink/`. People use the same bones, poses and moods as before, with their own body shape: smaller head, longer arms and legs, real hands.
- Line widths are measured in picture pixels, so a face and a far view look drawn with the same pen. Lines change a little 7 times a second. Shadow lines keep their place, so nothing flickers.
- Places are painted once for each shot, at the size of that shot. This keeps close shots sharp and the render fast.
- In vertical videos captions, cards and the end card stay inside Google's safe box, and in wide shots people stand above the captions.
- Drawn in ink so far: village, room, market, ghat, courtyard. The other 11 places are drawn when a story needs them. `check` stops a film that needs a missing one.

## 13d. Better movement and a picture check (26 December 2026)

The user said yes to better movement and allowed clones for learning. Three open projects (all MIT) are in `E:\YouTube\learn-from` on this computer, outside this repo: ClaudeAnimationBase, stick-figure-film-skill, cinecode. We read their guides. No code, character or drawing was copied, and nothing of them was installed or run.

- **Body language** is in `library/characters/feeling.ts`: one entry for each mood with arms, feet, small endless movement, reaction, hands while talking, and walk. A new mood needs an entry there and in `acting.ts` (a test checks this).
- **Both styles use it.** The movement code is shared.
- **Feet stay:** when the hips move, both legs are solved again (`plant`), so a standing person never slides.
- **Nothing jumps:** looks, held things, gestures and sitting down are all blended. Limits are in the tests.
- **Every frame is still computed from its time only,** also hair and clothes that swing (`drag` looks at the last 0.8 seconds), so drawing in parallel stays safe.
- **`src/pictures.ts`** checks the pictures without painting them, about 2 seconds for a 2 minute film. It asks the real renderer (`peek`), so it cannot disagree with the video. It gives warnings only.

## 13e. Real sounds (26 December 2026)

The user sent a reel with three sound repos and said to use what is good and safe, with more focus on sound.

- **earshot** (MIT) is used as a workshop, not as a part of the engine. It is installed only in `E:\YouTube\learn-from\earshot-venv` on the home laptop, with its listening models in `earshot-models` (about 2 GB). The engine plays finished files, so the office PC needs only the files in `assets/sounds/`.
- **Openverse** is a search site for free sounds. Four CC0 recordings came from it. It has a daily limit without an account.
- **Clipwing Real SFX** is not used. The repo has no licence, and our mixer already places sounds on the exact frame.
- **Safety check:** earshot's code was read for hidden programs, downloads and code run from text. The basic part has none and never goes online. Its Gemini part is not installed. Its source recordings are listed as CC0.
- **Test:** earshot's listening model compared 39 old sounds with the new ones, and the new one matched its name better in 35. Wind, breeze, birds, road and sigh were not better, so they stay in maths. A model is not an ear: the user still has to listen.
- **Loudness:** each real sound is set close to the level of the old one, so the voice stays clear.
- None of the three can make or improve a voice.

## 13f. One engine, one skill for each channel, and the map drawing (26 and 27 December 2026)

The user chose: one common engine, and a separate Claude skill for every channel. First and only for now: **Raaz Ka Naksha**, one made-up mystery case per video on a map. They saw that a friend's kits use no AI pictures and want the same: everything drawn by code, but detailed and with good light. More code is fine.

- **Folders.** `engine/films/` became `videos/stories/`. `engine/engine/` became `engine/src/`. Videos of a channel are in `videos/<channel>/`. The user approved the clean-up list; the family recordings stayed.
- **The box.** `src/channel.ts` opens `.claude/skills/<channel>/box/`. Style, voices, people, places and drawing code of a channel live there, not in the engine. So a change for one channel cannot break another one.
- **Three drawings behind one door.** `src/drawing.ts` gives the renderer: soft, ink, map. Voice, timing, mix, checks and export are common.
- **Why a model on a desk.** The user rejected flat code shapes and also AI stills moved by code. A model with real lamps, shadows and small true things looks rich, and code is good at exactly that: it stays the same in every shot, the camera can go everywhere, and a mystery needs a map anyway.
- **Light is calculated, not painted.** Lamps, walls and things give the shadows, so a power cut is one word in the script.
- **The model proves the case.** Ways and times come from the same plan as the picture. `check` says if somebody cannot walk so far in that time.
- **Sound from the scene.** `library/map/sound.ts`: left, right, near and far from the camera, and things that need power go silent when the lamps go out.
- **Voice.** Kokoro stays for now. Voices can be mixed, "…" is a real silence, and a near microphone sound is in the mix. A voice tool that the user chooses later is one function in `voice/tts.py`, or simply files in `voice/recorded/`.
- **The friend's kits** gave ideas only: one fixed style, a picture change about every 2 to 3 seconds, hook, question and title in the first 13 seconds, name tags, sample sheets. No code and no drawing was copied.
- **Voice, 27 December.** Nine settings were compared on eight lines with speech recognition. One breath with a longer gap at "…" was understood better (92 %) than separate parts (88 %), so `speak_kokoro` works like this now and says separate parts only when it finds no clear gap. The voice mix and the pitch made almost no difference, so `raaz-narrator` stays `hm_omega*0.65+hm_psi*0.35`, speed 0.95, pitch -1.2. Word times no longer start inside a pause, so a picture "on the word" is exact. These numbers say how clear the voice is, not how beautiful: a more human voice needs another tool.

## 13g. The website Sutradhar (27 December 2026)

The user asked for it before the story engine: one local admin panel for all channels, React in front, Node behind, MongoDB with Compass. Built in `../../website/`, guide in its `README.md`.

- **Folders are the truth, MongoDB is the index.** Claude, the engine and Windows can change files at any time; the website watches the folders. Only old text versions, engine work, history and settings live only in the database.
- **Small files next to the videos** (`channel.json`, `ideas.json`, `video.json`, `upload/kit.json`) instead of database rows, so they go to the other computer with GitHub.
- **Delete is always a move** to `videos/_bin/`.
- **Only fixed engine commands** can be started from the page, one at a time.
- **Only this computer.** No login, therefore no access from other devices. A phone (W12) would need a password first.
- **Not built:** upload to YouTube (needs the user's Google account), "Ask Claude" (W8), phone (W12).
- **Six connections:** a browser allows six to one website. The live connection is open only while a page is visible, or pages stay empty with many tabs.
- **Windows locks open files.** `server/util.ts` lets go of a playing video before a folder is moved or deleted.
- **Every page explains itself** (the user, 29 December 2026: a button on top, a big window for exactly this page, step by step, short, with icons, not boring). "Explain this page" or the key H. 24 explanations: 14 pages, 8 tabs of a video, two of them in two versions. The words are plain data (`client/src/help/words.ts`), the pictures are the real buttons, the small map is measured from the page that is open, and "Show me on the page" uses the light of the tour. `tests/help.test.ts` fails when a named button is gone, a page has no explanation or a text is too long.

## 13h. Voices: three tools, one tool for each person (29 December 2026)

The user's decision: ElevenLabs, Libra and Maya 2 are three equal choices. First listen to the whole script free, then decide. It is built: the page "Voices" on the website and `studio voice`. Kokoro is removed completely.

- **One person = one tool = one voice** in the whole video and its Shorts. Another tool is another voice, so a person who changes in the middle sounds like somebody else. The page asks "only this line, or the whole person?" when a choice would break this. The user can still allow one line.
- **No voice and no video goes to GitHub** (the user, 1 January 2027: with many videos the repo gets too big). Voices and film of a video are made on the same PC, normally the office PC. Only who speaks with which voice (`voices.json`) is in Git.
- **Every try is kept** (`voice/takes/`). Compare, go back, nothing that cost credits is lost.
- **The words are the name of a sound** (person + words, without commas and signs). So the voices can be made from the script before the film exists, a Short uses the same sound as the long video, and a changed word never gets an old voice by mistake.
- **Credits are safe:** a click for every order, a question with the total for a list, never twice after a double click, never by itself after a restart, only voices that the user chose. The key lies in `website/.env`.
- **The free tools run one at a time** in their own program (`voice/speak.py`) and leave the memory after four minutes. Maya 2 needs 4.7 GB of memory, so use it on the office PC.
- **The computer warns and tries again, the user decides.** It finds wrong words, long silence and strange speed. If the feeling is right, only the user can hear. A choice of the user is never changed by the computer.
- **Before:** on 28 December seven free voices spoke the same six lines ([RND.md](RND.md) 4b, `../test-samples/voice-test.html`). The user liked Libra most, Maya 2 for some lines, and Kokoro not at all.
- **The website works through Claude Code first** (the user, 29 December, 12:56: "remember this"). A click on the page starts the local `claude` program with the user's own login. A feature that needs AI or a connected tool is planned this way first, and an API key is only an extra. Only for the user on their own PC: a Claude plan login may not serve other people.
- **ElevenLabs works like this since 29 December** (the user's yes, 13:10; `website/server/eleven-claude.ts`). The page starts a small Claude session only for voices, and Claude makes the lines through the ElevenLabs connection (MCP): one sign-in on each PC, no key, half the credits until 31 December. Haiku makes the lines, Sonnet looks for voices, so it uses very little of the Claude plan.
- **Claude is not trusted with money.** It gets only the ElevenLabs tools, and the website checks every call before it runs (hooks of Claude Code): the ordered words, the chosen voice, Eleven v4, one try, each line once. The price of a new voice is asked first. More than 10% above the price on the page: the list stops and the page shows the new price. No price that the website can read: one line, then it stops and the user decides. A second look for a lost sound costs nothing, a second order is never made by itself. After a restart nothing goes on alone.
- **The first line goes alone,** until an answer shows clearly which sound belongs to which line. Then eight at a time. The form of the real answers is not written down by ElevenLabs, so the website finds the sounds by what they are, not by where they stand.
- **A stopped list says why once,** in the bar at the bottom, for all three tools. Only the line that met the problem is marked.
- **Three checks for every script of every channel** (the user, 29 December, 14:50: "for all general change not for only bride story"). They are in the engine, not in one channel or one video:
  - *Feelings:* a script has none, so all voices would sound the same. Claude (Sonnet) reads the whole script and gives every line one of the 17 feelings. The user's own choice always wins. A new story gets them before the report (`write feelings`), an older video with a button on the page.
  - *Word check:* the old check compared only the whole line and noticed 1 of 100 wrong words. The new one compares word by word (`voice/listen.py`): 96 of 100 wrong words and 95 of 100 lost words in real clips. Libra and Maya 2 then make the line again by themselves, at most two more times. ElevenLabs is only marked, because every try costs credits.
  - *Hard words:* repaired once, right in every video (`settings/pronunciation.json`, or only for a channel or a video). The spelling for the voice never comes into the captions. A finished film does not change.
- **Feelings cost credits:** the marks make the ElevenLabs lines longer. Bride script: 9,598 credits with feelings, 7,922 without (half of both until 31 December).
- **Limits:** Hindi only (the language is fixed in `voice/speak.py`, `voice/tts.py`, `website/server/eleven.ts` and in the search for voices). Libra and Maya 2 have no children's voices. No singing.
- **Tested only with stand-in sounds,** ElevenLabs also with the real Claude Code and a practice server. The user wanted the system first, without downloads and without voices, and no ElevenLabs connection on the office PC. The first real line of each tool still needs a careful look.

## 13i. The story engine is stricter, knows six kinds and takes your own idea (29 December 2026)

The user's order at 16:31: an own idea beside the ten ideas ("dont need to like search story new or not"), and "fix alll the point an all 1to 4". Built for every channel. How to use it: [STORY-ENGINE.md](STORY-ENGINE.md).

- **Own idea.** `story/idea.json` says whose idea it is. The user's own idea gets everything (card, titles, thumbnail ideas, script, checks, repairs, Shorts), but no list of ideas and no search if it is new. A similar story is fine, told in our own way. Claude may never call its own idea the user's: the command `write idea` is closed for the Claude that the website starts.
- **Point 1, guides and sources.** Six full guides in `library/stories/guides/` instead of one. Gods and facts name their sources on the card, the engine opens the pages (13 tested sites in `sources.json`), and a new Claude compares every sentence. Not right = stop sign.
- **Point 2, honest points.** What stands only in the writer's notes counts half. A reader who sees only the spoken lines says what the question is, what can be lost, where it turns. Only what arrives counts full. The breaker, the ear and the source check take points away too.
- **Point 3, viewers.** The third viewer is a fan of the kind: horror, somebody who prays every day, a family viewer, a comedy fan, a facts fan. They also say what they felt, not only who did it. The breaker answers the strict questions of the kind.
- **Point 4, the voice.** Ten of 100 points: short lines, one thought in one line, the narrator never more than six lines alone, no digits, and a helper (the ear) that marks lines nobody would say. Three rules in the rule book (r13 to r15).
- **Why these methods:** critics with one job each find more than one judge for everything ([CritiCS](https://arxiv.org/abs/2410.02428)), a script is better when somebody without the plan reads it, and checks must not trust the writer's own notes. Ready-made story tools do not know Hindi, gods stories or YouTube, and most writing programs only format the page.
- **The exam has ten stories now** (six good, one for each kind; four bad: slow, unfair, against the holy book, bad for the voice). The answers of the real helpers are kept in the files, so the exam costs nothing.
- **What the real helpers found:** in my own "good" test stories they found real mistakes (a wrong number from a verse, a sentence about the moon that is not true, an answer that proves nothing in Hindi). In the bride story: 99 points became 77 with one stop sign, because nobody calls the phone of the missing bride, and ten lines have wrong or stiff Hindi.
- **Limits.** The sources helper reads only the pages on the card. A gods story still needs the eyes of the user or somebody who knows the book. All readers are Claude, so they can miss the same thing. Real people and the YouTube curve stay the better test. No complete new story was written with it yet.

## 13j. The second channel: horror, and the clay drawing (29 December 2026)

The user: "i want to make accurate there are common engine and channel wise skill also so i have one channel hear for now so i want to add another one for the horror channel". Asked for: research of the visuals channel by channel, a complete new skill, and the channel in the website like the first one.

- **Research first.** 25 Hindi horror videos and their channels, looked at by preview pictures: [research.md](../../.claude/skills/mitti-ke-putle/references/research.md). Most are flat 2D, a wave of new ones is 3D or drawn by code, many share the same white head and the same "7 rules".
- **The look: a handmade town of clay.** Eye level, one lamp, real shadows, fog. Chosen because hardly anybody in Hindi horror has it, because clay is a thing that code draws well (light, dents, finger marks), and because it is far away from the map of the first channel.
- **The law of the town** is the sign of the channel: the living are painted clay, the dead are bare grey clay with two thumb holes for eyes. No blood is needed, which also fits to the rules for ads.
- **The story-teller is a potter.** The first plan was a night watchman with a lantern. On the same day we found two much watched new videos with exactly that, so he became a normal person of the town. A potter as host was not found anywhere.
- **Own 3D code instead of Blender.** `library/clay/` calculates everything on the processor, in TypeScript, with no new package. This is more than the "no 3D renderer" of section 2: it was needed for light and shadow at eye level. The user decides with the look sample if it stays.
- **Common for all channels** are only: the fourth drawing style, new sounds (wheel, clay, howl, stick, blow, flame, scratch), and lower priority of the drawing processes, so that the computer stays usable.
- **State:** skill, box (15 people, more than 85 things, 8 places), check, sample pictures, tests and website entry are ready. The look sample `kori-mitti` (about 30 seconds, without voice) waits for the user's yes. No long film before that.

## 13k. The third channel: "what if", and the toon drawing (29 December 2026)

The user: "i want to add the channal what if … we have bheed lab and kal subah se like that idea and in youtube we have what if channel and channel name with TOI like taht i want to make one more channel skill … name take anything right now after we can change it", built like the other two in the skill folder, the engine and the website.

- **Which idea.** Their own idea "Kal Subah Se" from `CHANNEL-IDEAS.md`: one impossible new rule in every video, from 5:47 in the morning, in one lane, and the viewers vote if it stays. Bheed Lab (a computer test with crowds) stays a separate idea.
- **The look: `toon`.** The user liked the French channel TOI: cartoon people with outlines in 3D rooms. Style yes, copy no: own people, own lane, own colours (houses in turquoise, yellow, lilac, pink), Indian morning light. No other channel of ours looks like it.
- **One 3D engine for two drawings.** `toon` uses the stage, camera, ways and light of `clay`. New are only the people, the faces, the ink lines, the hours and the cards (`toon.ts`, `toonwords.ts`). What is better now for both: nine new acts (brush, wonder, palm, warm, write, salute, belly, shrug, cheer), riding a bicycle.
- **A seventh kind of story, `whatif`.** Its guide, boxes (`rule`, `finally`), strict questions, viewer and test story are in the story engine, for every channel. The exam has eleven stories. "Facts, what if" is now "Facts and science".
- **For adults.** A cartoon can be taken for a children's film. Then YouTube switches comments off, and the vote with them. The rules against that stand in the skill (`case-writing.md`, "For adults", and `research.md`).
- **An old small fault is gone:** a film that was called with its channel (`channel/name`) was compared with itself in the check for originality.
- **State:** skill with six pages, box (12 people, 75 things, 5 places), check, sample pictures, tests, website entry with eight ideas. The look sample `pehla-cup` (47 seconds, without voice) waits for the user's yes. No long film before that.

## 13l. The painted drawing, first for the horror channel (30 December 2026)

The user on the pictures of all channels: "third class animation … no one can see that type of the animation". On the test film that was drawn by code: "wow its look good now i like this new look for horror video  and we can do more accurate day by day right after this ?" That is the yes for Mitti Ke Putle.

- **An own drawing style, `paint`** (`library/paint/`), beside `map`, `clay` and `toon`. Places are painted once in layers, people are drawn round recordings of real people, one lamp gives light and shadow.
- **The new code is written to be read:** one function draws one thing, a sentence in simple English above it, one step on each line. The user asked for code that they can understand.
- **23 recordings of movement** (`assets/moves/`), kept as small own files, 0.8 MB together. One recording serves many acts: arms, hands, head and eyes are led by the act.
- **The script must say what people do.** `check` complains when nobody does anything while we hear a line, and when a picture stands still for more than 2 seconds. That was the real reason for the bad pictures: scripts that only said who speaks.
- **The film is measured.** After every preview and final the check "living picture" says for which part of the time nearly nothing moves. Old horror sample 47%, new sample 17%, map sample 4%, what-if sample 35%.
- **`studio preview --large`** draws a preview in the full size of the final film.
- **The old look stays** for its sample film (`"older": ["clay"]` in the box). Nothing was deleted: the old sample pictures lie in `box/samples/clay/`.
- **State:** skill, 2 painted places (`chaak`, `gali`, at night), 15 people, 11 things for the hand, 60 acts, 8 ways of walking, check, sounds, sample pictures, 15 tests. Sample film `videos/mitti-ke-putle/kori-mitti-paint`.
- **Not built yet:** the other six places, paint that comes off a living person, other hours than night, Shorts were not looked at closely.

## 13m. Near scenes for Raaz Ka Naksha (30 December 2026)

The user: "i wnt perfetcv beautoiful look like someone make animation story not by script". The map alone cannot show a face that lies. So the map channel got a second kind of picture.

- **Two kinds of pictures in one film:** the map for places, ways and clues, painted places at eye level when people talk. The camera dives between them (`src/near.ts`). The map itself stays as it was approved.
- **First a test of 24 seconds** (`look-test`, 15:57), then the user ordered a full small story: "okay make 60 to 90 second video for raaz ka naksa and with full fix script enhance". That is `bhola-ka-jhooth`: 80 seconds, 20 shots, true to the facts of the bride case, the answer of the long case is not told.
- **Two painted places:** `gate` (with the picture of the gate camera) and `manch`, the stage (with power cut and the sandal from very near). Flowers for all places are in `phool.ts`.
- **Five people have a near look:** Bhola, Pihu, Master ji, Maa, the bride. The others get theirs when a story needs them.
- **Rules for the script** are in the skill: every line has an act, a mood and a look (`references/near-scenes.md`).
- **Test:** `tests/near.test.ts`.

## 13n. Claude in the website: two videos at once, one list, the chat of every work (31 December 2026)

The user wanted a copy button "every place where claude work", one place in the header for all works of Claude, and several works at the same time, "channel wise multiple or video wise multiple". Yes to exactly this plan: 31 December 2026, 11:17.

- **By video, not by channel.** Two works at the same time, each in another video. The channels do not matter. One video never gets two works, because both would write into the same story.
- **Two, not more:** the week limit of the Claude plan is used twice as fast, and every work is a program of its own. On a computer with 12 GB of memory or less the default is one. The user changes it in the list.
- **Never two films,** and only one work at a time writes into the rule book: it is the only file that all works share.
- **What broke is tried once more by itself,** never twice, and never when the login or the program is missing.
- **Every work knows its chat.** The short works for the voices keep their chat too, since this day (before, they left none).
- How it works: `website/README.md`. Tested with a stand-in for Claude; two real works at the same time have not run yet.

## 13o. The memory of the drawing (31 December 2026)

The first long film (14 min 50 s, map and near scenes) filled the 24 GB of the office PC. Linux closed the browser, VS Code and the website in it, at 14:33. Reason: the map keeps a cut-out of every wall and thing that stands in front of somebody (`Stage.mask` in `library/map/stage.ts`), one for each size of the camera, until the shot ends. While the camera goes nearer, the size is new in every picture. One process grew to 7 GB, and a Short was drawn at the same time.

- **Cut-outs that the last two pictures did not use are forgotten** (`src/forget.ts`, called by `src/worker.ts`). Measured in one shot: about 560 MB from the first to the last picture, before 1,800 MB after 78 pictures. The pictures are the same, bit for bit.
- **It is not in `stage.ts` on purpose.** A change in `library/` makes every finished shot old. When `stage.ts` is changed for another reason, move it there. A test watches that the name `masks` still fits.
- **Only one film is drawn at a time on a computer** (`myTurn` in `src/render.ts`, file `engine/tmp/drawing.json`). The second one waits and goes on by itself. This is also true for two commands of the same Claude.
- **A process that still holds too much (1.3 to 2 GB) ends after its shot,** and a fresh one goes on. The number of processes counts 1.5 GB for each, before 0.8.
- Tests: `tests/memory.test.ts`.

## 13p. The 18 story rules (1 January 2027)

The user watched the first long film and could not follow it, then sent a brief with 17 points and the order that these faults must not come back in any other story (Questions 411 and 414). The old points of the engine had called this script good (89), so points alone are no proof.

- **One place:** `library/stories/rules/01-people.md` to `18-place.md`, short, each with a version. 01 to 17 are the points of the user, 18 is "always clear where, when and who". `src/tale/active.ts` loads them for the kind of story and the channel. Rule 13 (the map) counts only for channels with a map. A result that was made with older rules counts as old.
- **Plan before script:** thirteen new boxes on the card (`choices`, `obvious`, `times`, `hook`, `clock`, `theories`, `accidents`, `bond`, `wrong`, `route`, `peak`, `hurt`, `last`) and `how`, `because`, `next` in the map. Every box quotes words of the script, so a repair that forgets the other half is found (`plan.ts`, `follow.ts`, `ways.ts`).
- **Two new helpers.** The **listener** gets only the voices, in pieces, without names and pictures, and says after every piece who speaks, where we are and what it believes. The **editor** knows the plan and judges every rule with a line, what a viewer thinks there, and a repair; it also names every decision that one normal talk would end (stop sign).
- **What a helper says is not a fact.** Every run is a new Claude, so the numbers go up and down. Faults of the tool found on the way got a test each: words about the next video, the planned question to the viewer, "two days later" that is said aloud, a "spoiler" after the answer, a quotation mark that broke a whole answer, and the measure for "knew who this is": the listener now compares its own note from that moment with the truth, and does not guess afterwards.
- **A helpful sentence can give the answer away.** So `write viewers` runs again after the last change, and the writer reads what each viewer suspected in the middle. The number of right answers is taken at the last moment before the answer comes (the old label "knew the answer early" was wrong). It went from 0 to 3 of 4 with nearly the same text, so it is a hint and no measure.
- **A round of repair counts at `write keep`,** not at `write compare` any more. The limit of three did not stop the writer who never compared. "before the change" still sets it back to zero.
- **Switched off:** the old rules r1 (long lines of the storyteller) and r15 of the rule book, because they wanted the opposite. Back with `write rules back`. The longest length went from 15 to 16 minutes.
- **The transfer test:** a new Claude wrote about a parcel on the wrong platform, only from `help-me`. Nothing of the wedding came back. The wrong version of it (no introduction of the porter, solution too early) is an exam story: `tests/tales/bad-parcel.json`.
- Tests: `tests/story-rules.test.ts` (29).

## 13q. Shorts only when the user asks (1 January 2027)

`"shorts": true` in the `video.json` of one video switches its Shorts on, nothing there means none. `wantsShorts` in `src/takes.ts` is the only place that reads it, and the voices, the story engine and the website all ask there. `write shorts-on <video>` and `write shorts-off <video>` set it, and so does the button "Make Shorts" on the website. Off: no step, no line, no film, no points, and the text in `story/shorts.md` only waits. Reason: the user does not want a Short with every video (Question 420 of [PROJECT-CONTEXT.md](PROJECT-CONTEXT.md)).

## 13r. Story rules, second set: what nobody followed through the story (1 January 2027)

The user read the finished bride script line by line and sent a brief with nine new points (issues 18 to 26) and the order: improve the engine for every story, not only this one. The brief lies in `videos/raaz-ka-naksha/case-01-dulhan/story/brief-26.md`. It is never given to a writer of another story.

**Why the first set did not see these faults.** All of them were things that run through the whole story: a phone, a promise with an hour, a lead, a walk. Our plan boxes only asked if certain words exist in the script. Nobody counted the time between them. The editor always read the plan of the writer next to the script, and a plan always sounds sensible. And a user's wish had no way to become a rule with a test.

- **The number of a rule is the number of the user's issue.** 01 to 17 as before, 18 to 26 are new (`18-contact`, `19-roots`, `20-easy-way`, `21-promises`, `22-one-voice`, `23-evidence`, `24-steps`, `25-leads`, `26-go`). Place and time is rule 27 now (it was 18). `rules/set.json` holds the version of the whole set ("story-rules v2"). A rule that is changed by hand without `write rules-set "why"` gives a star and a red test.
- **Six new boxes that are counted over time** (`src/tale/chain.ts`): `contact`, `promises`, `claims`, `moves`, `leads`, `go`, and `root` and `tried` in every big decision. A dead phone that rings, an hour that passes in silence (also the second one after a delay), a person who is faster than the way allows, a guess with only one sign, a lead without an answer, talk while somebody waits. Rule 22 has no box: the engine compares picture, storyteller and speech.
- **The tracer** (`src/tale/tracer.ts`) starts together with the editor and gets only the lines, never the plan. It writes down what becomes of every phone, promise, fear, conclusion, walk and lead. It must say what kind of problem it is: a contradiction (stop sign), a gap (weak place) or taste (only a tip). The verdict is made by the engine from what was found, so a helper cannot find a hole and still say "good".
- **Nobody writes without the rules.** `write help-me` notes in `check/rules.json` which version was read, and the report says it when nobody opened them or when they changed. No rules folder: the engine stops with an error (before: an empty list, in silence). On the website every work on a story begins with `write help-me`, also in a chat that goes on for days.
- **Lessons** (`library/stories/lessons/`, `src/tale/lessons.ts`): a mistake that the user finds becomes a record with failure, cause, one sentence for every story, a bad and a good small scene from another world, and a test. Two real helpers must tell the scenes apart (`write lesson try`). A sentence with a name out of any of our stories is refused. It works only after the user's yes (`write lesson yes`, or the button on the page "Rule book"). Taste has its own kind and never becomes a stop sign. This is not training of the model.
- **Found on the way:** the writing guide of Raaz Ka Naksha used the bride story as its example, so every new case would have read our old solution. The examples are neutral now.
- **What the helpers taught us about our own examples:** three of nine "good" scenes had a real hole (somebody cleared on one sign, a key from nowhere). They were repaired, not the helper.
- **What was followed stands on the website too** (story page, under the rules: "Followed from the beginning to the end"), the open threads first. Before, it was only in `check/report.md`, and no test noticed that.
- **The bride story after three rounds and a last reading:** 17 of the user's 26 points kept, 8 half, 1 open (Mama's silence), 85 points, 2 stop signs, 2,054 words, 18.6 minutes counted. Point by point: `videos/raaz-ka-naksha/case-01-dulhan/story/review-26.md`. We stopped there on purpose.
- Tests: `tests/story-rules.test.ts` (46), website `tests/stories.test.ts` (25).

## 13s. Real steps and stronger faces for the comic people (1 January 2027)

The user: "how people is walking its weird in our walking or runnin need to fix that", and faces, hands, cloth and places shall become more real.

- **What was wrong (seen in single pictures):** the chest faced us while the person went to the side, so the legs moved towards us and the feet slid; both steps were different; feet never rolled; women moved like chess pieces; a run was the same walk, only faster; on the map almost three short steps in a second.
- **Now:** `library/paint/comic/gait.ts` works out every moment of a step for walk and run: foot, knee, hip, arm. Map and near scene use the same code, also for the sound of each step. No recordings: the user rejected them for this channel ("like rubber").
- **The stride fits the way:** everybody makes whole steps, so a walk begins and ends with both feet next to each other.
- **The floor of the map is seen from above, the people almost from the side.** Legs take 0.5 of the slope instead of 0.73, else people look as if they climb. So on a way towards us or away a foot still moves a little on the paper; to the side it stands still.
- **Faces:** brows, lids, cheeks and mouth move about one and a half times as much; small faces get bigger eyes and thinner lines.
- Tests: four new ones in `tests/comic.test.ts`. Clip for the user: `test-samples/raaz-look/walk-before-and-now.mp4` (only on the office PC). **Approved** by the user on 1 January 2027: "okay it look good now". Next: more real places.
- All shots of all films are drawn again at the next preview, because shared drawing code changed.

## 13t. A place must feel like itself: the hospital (1 January 2027)

The user: "if hospital then it should feel like hosptal current it not". True: no hospital existed. The hospital scenes of the first long film stood on the map of the wedding house, on its blue sofa.

- **New near place `aspatal`** (`box/paint/aspatal.ts` of Raaz Ka Naksha): chairs before the operation theatre, door with the red lamp, long corridor with a nurse, window with rain, counter with the telephone. Switches: `lal-batti`, `andhera`, `ghadi` (the clock shows the true time of the case). Eleven spots. **Approved** by the user on 1 January 2027: "ohh it look good now".
- **New rules** in `near-scenes.md`, "A place must feel like itself": never borrow a room, cover the people and still know the place, six things that make a place real.
- **Two new sounds:** `tubes` (old lamps hum) and `monitor` (a machine beeps behind a door).
- **Repaired on the way, for every film:** the check refused sherwani, lehenga and turban in near scenes, although the comic people can wear them; the shadow of somebody who sits lay away from the body; lamps at the ceiling made shadows as long as a lantern on the ground.
- **Near scenes are drawn about one third faster:** all foot shadows are blurred once together, not each one alone. Gate 698 to 412 ms for a large picture. The shadows look the same. The floor is put together from 120 stripes instead of 34, so the edge of a carpet has no steps any more.
- Tests: two new ones in `tests/near.test.ts`. Clip: `test-samples/raaz-look/hospital.mp4` (only on the office PC).
- **Still missing for the bride story:** the passage with the fuse box, the lane with the van, the yard of the hospital with the neem tree.

## 13u. People who live: standing, speaking, changing a pose, using their hands (1 January 2027)

The user, after the list of four points: "okay do all 1 to 4 all all fix we can do that do". For the comic people of Raaz Ka Naksha, near and on the map.

- **Standing and listening** (`library/paint/comic/life.ts`): weight on one leg, feet planted, uneven blinking, small jumps of the eyes. Who listens looks at the speaker and nods a little at the end of a sentence; an explicit `look` of the script is stronger.
- **Speaking:** every part of a sentence gets one strong word (`speechOf`: negation, question, number, name, long word; never a small word). Hand, brows and head go with it. Small on purpose: the head 3.5 degrees.
- **Changing a pose** (`passing` in `comic/poses.ts`): body, working hand, other hand, small overshoot. Sitting down jumped 23 cm in one picture before, now it takes 0.85 seconds.
- **Hands and things:** new actions `touch`, `take`, `put`, `give` (`HAND_ACTIONS` in `library/paint/check.ts`, `reach()` in `scene.ts`). A place lists in `touch` what hands can use. The hand arrives after 0.62 seconds, only then the door opens and the sound comes. The check measures how many centimetres are missing to the thing. New pose `call`, new things `receiver` and `phone`.
- **Hospital:** the door of the operation theatre opens into a lit room, the switch makes it dark, the telephone has a receiver with a cord.
- **Repaired on the way:** black patch at folded arms; the background of a near picture did not change when the light went out.
- `studio show near --channel raaz-ka-naksha` prints places, spots, things to touch and actions of the near scenes.
- Tests: nine in `tests/living.test.ts`. Clip: `test-samples/raaz-look/people-before-and-now.mp4` (only on the office PC). **Waits for the user's yes.**
- All shots of all films are drawn again at the next preview, because shared drawing code changed.

### After the first look of the user (1 January 2027, 13:40)

The user marked three faults in this clip: "cloth look with hand", "character like change postion 360 then like collapsed character", "hand with mobile looks bad very bad". Repaired for all people, near and on the map:

- **Waistcoat and arm** (`trunk` in `comic/clothes.ts`): no deep arm hole before a hanging arm, round end on the shoulder, no stray line in the sleeve.
- **A real turn** (`shownAt` in `paint/scene.ts`, `Moment.round` in `comic/poses.ts`, new file `comic/side.ts`): the body goes through its true angle in 0.9 seconds, the head leads. Side of the face and half from behind are own drawings. The old trick (squeeze the picture to 56 %) is gone.
- **Phone** (pose `call`): elbow before the ribs, lower arm up, phone seen from its edge. `phoning()` turns the person so that the phone is at the visible ear.
- **Found on the way:** sari end, pocket, name plate, bag, scarf and ponytail went over to the other side when somebody looked the other way; the darker trouser leg too. Now everything has its fixed side (`leftOf`).
- Tests: six in `tests/turning.test.ts`; five of them fail on the code before. Clip: `test-samples/raaz-look/three-repairs.mp4` (only on the office PC). **Approved** the same day: "okay its good now".

**For all new people too** (the user: "this issue now will for next all video and all new character"). 24 invented people were drawn from all sides. The three faults stayed away. Found and repaired: the veil was gone from behind (`veilBehind` in `comic/face.ts`), hair looked out of a veil, long hair looked short, a bob had no drawing, bag only with a kameez, the garland of the groom was not drawn at all (`wornUnder`, `wornOver` in `comic/clothes.ts`). New sheet `near-turns.png` (everybody from all sides, `samples raaz-ka-naksha near-turns`), a warning of `check` for worn things that nobody would see, two more tests. Still without a drawing: apron, gajra, muffler, own dresses for children, a suit.

## 13v. The bride's room (1 January 2027)

The user said yes to the repaired people, and with it to the next place. New near place `kamra` in `box/paint/kamra.ts` of Raaz Ka Naksha.

- **What makes it her room:** mirror table with bulbs, henna hands and mango leaves, green cupboard with the old red dress of Nani, family photos, bed with gifts, window to the party, clock. The mirror shows who sits before it.
- **For the story:** the door opens to the garden, the phone rings and can be taken, dress, sweets and bangles can be gone, the power can fail (then the moon shines in). Thirteen spots, listed in the file.
- **Shared tools for the next rooms** in `box/paint/kaam.ts`: wall sheet, clock, a door that swings, chains of bulbs, points on the floor.
- **New to wear, for every person:** `mehndi` (henna to the elbow, `comic/hands.ts`, `comic/clothes.ts`) and `shawl` (one cloth over shoulders and arms, from all sides).
- **Repaired on the way:** somebody behind a shut door was drawn in front of it, here and in the hospital.
- Clip: `test-samples/raaz-look/kamra.mp4` (only on the office PC). **Accepted** together with the faces on 1 January 2027: "okay now i can start visual make right ?".
- **After the first look of the user** (screenshot of mother and bride: "what us this ss1 same smae face is there ?"): all women had one face, all men too. Now nine faces (`comic/faces.ts`), given by name when a film is loaded (`giveFaces` in `film.ts`), so nobody in a film has the face of somebody else; `face` in `box/people` for the regular people; lines and grey strands for about fifty years. The mirror showed her face although she sat with her back to it: now a real reflection (`comic/mirror.ts`, `Stage.reflected`). Hands in the lap are hidden from behind. Guests have different faces too. Sheet `near-faces.png`, tests in `tests/faces.test.ts`.
- **Next:** passage with the fuse box, lane with the van, yard of the hospital with the neem tree.

## 13w. Versions of a video (1 January 2027)

The user asked: "we can do version vise video version if any issue come in video then version wise we can check ?" and said yes: "okay do that so if an chage after film ful make then we can do and make new version".

- **Every full preview and every final is kept** as version 1, 2, 3, with its `film.json` and its script (`src/versions.ts`, command `versions`). What changed is counted from the shots: new, taken out, new words, another voice, other picture, drawn better.
- **Website, tab "Overview", card "Versions":** an older version opens at the same moment (same shot, as far in). Chips jump to the changed places. "Go back to version 1" makes a new version out of the old one, so nothing is lost.
- **A change after the film is finished** leads to the next version by itself: new words in the script: yes, voices for the new lines, "Make version 3" by Claude. Changed film or voices: "Make the preview". This counts after the final too.
- **Limits:** five previews stay, finals always, only on the PC where they were made. Going back does not undo better drawings of people and places.
- **A video whose story was told new** is marked as old (`filmIsOld` in `src/takes.ts`), so nobody watches or makes the old story by mistake.

## 14. Still open

0. **Is the look of the map right?** The user got one picture and a sample of about 32 seconds. No full case before a yes. Also open: the public name of the channel ("Raaz Ka Naksha" is taken as a handle), the detective pair.

0b. **Mitti Ke Putle.** The look is decided (section 13l). Open: the public name (`Mitti Ke Putle` is a working name), the potter as story-teller of every video, the voices.

0c. **Is the cartoon look right, and its pace?** Sample `videos/kal-subah-se/pehla-cup`. Also open: the public name (`Kal Subah Se` is a working name), who tells the stories (now a narrator who is not in the picture), the voices.

0d. **The new look for the other two channels?** The user called the pictures of all three channels very bad on 30 December 2026 and said yes to the painted look for horror on the same day. Not asked yet: scenes with people in Raaz Ka Naksha (the map stays for clues), a bright version for Kal Subah Se. Reasons and numbers: [RND.md](RND.md), section 6g.

1. What kind of stories does the user want first, and how long?
2. Acted film or illustrated narration for the first real film?
3. **Which voice does each person get?** The three tools are decided (section 13h). The user listens and chooses on the page "Voices".
4. Does the user already have a YouTube channel? The file `YT channels` in the repo root lists Chhayavatar (Hindu mythology in Hindi), Day One film (the reference channel, do not copy) and Maya Effect.
