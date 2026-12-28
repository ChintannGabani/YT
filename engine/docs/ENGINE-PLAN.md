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
| Engine type | 2D characters + layered 2.5D scenes now. Later: a slot to import finished 3D or AI clips for rare special shots. No 3D renderer and no AI video in the first version. |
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
| 9 | Dashboard, YouTube numbers, imported 3D or AI clips | Later, when there is a real need |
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

The user said the engine makes very bad videos, then asked for research on everything. Results and the 7-step plan are in `RND.md`. Our way of working is now a skill in `../../.claude/skills/hindi-story-video/`.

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

## 14. Still open

0. **Is the look of the map right?** The user got one picture and a sample of about 32 seconds. No full case before a yes. Also open: the public name of the channel ("Raaz Ka Naksha" is taken as a handle), the detective pair.

1. What kind of stories does the user want first, and how long?
2. Acted film or illustrated narration for the first real film?
3. **Voice, chosen on 28 December 2026** after the same six lines in three voices (`../test-samples/voice-test.html`): Libra for most lines, Maya 2 for some, Kokoro no more. Both run on our own PC, are free and have no limit (Apache 2.0). Maya 2 asks for a line in the video description that the voice is made by AI. Later that day four more were tested (Chatterbox, Indic-Mio, VoxCPM2, Higgs), numbers in `RND.md` 4b. Still open: which characters get which voice. Not connected to the engine yet, so films still speak with Kokoro.
4. Does the user already have a YouTube channel? The file `YT channels` in the repo root lists Chhayavatar (Hindu mythology in Hindi), Day One film (the reference channel, do not copy) and Maya Effect.
