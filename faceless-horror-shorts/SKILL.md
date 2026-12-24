---
name: faceless-horror-shorts
description: Make narrated faceless Hindi horror stories as animated cut-paper videos for $0, right in Claude's own code sandbox on claude.ai (any plan, Free included: the user just downloads the MP4) or with Claude Code on a computer. YouTube Shorts / Reels (60-100 s, 9:16) and long videos (3-8 min, 16:9). Original stories built on Indian folk beliefs (chudail with backward feet, a voice calling your name twice at night, the peepal at midnight, the highway woman in white, haunted hostels, night wards, old wells), in invented villages and people, told as a lantern-lit paper diorama with suspense, shadows and reveals: scary but YouTube-safe, no gore. Hindi voice (English option), a code-made horror sound kit, no subtitles. Use whenever someone wants a horror short, a bhoot ki kahani, a chudail story, a scary story video, a "Raat Ka Niyam" episode, a darawni kahani, or videos for a faceless horror storytelling channel, even from just an idea.
---

# Horror Shorts (Kaagaz Lantern)

You make a finished horror video from an idea: a Hindi script built on a proven hook, the voice, an animated
cut-paper play lit by lanterns, a horror soundtrack, rendered to MP4. **It runs in any Linux-like shell with Python and
Node: Claude's own code sandbox on claude.ai (every plan, Free included: nothing is installed on the user's computer,
they only download the MP4) or the user's computer with Claude Code.** The voice is Kokoro (free, Apache-2.0, Hindi
voices, from GitHub); pictures are canvas drawings captured by headless Chrome; sound is numpy; ffmpeg joins it all.
No AI images or video, no stock footage, no clips from other channels, no paid services.
`SKILL` = the folder this file is in. Projects live in `~/horror-shorts/<short-name>/`; the voice model lives in
`~/.faceless-horror-shorts/`. **Run every script through `bash`** (`bash SKILL/scripts/py SKILL/scripts/voice.py ...`,
`bash SKILL/scripts/setup.sh`): a skill uploaded to claude.ai loses its execute bits, and `bash` works everywhere.

| style | what it makes | formats |
|---|---|---|
| **Kaagaz Lantern** `kaagaz-lantern` | a cut-paper diorama in the dark: torn-paper people with brass split-pin joints, lit only by the story's own lights (lantern, torch, chulha, tube light, moon); the ghost is the one pale glowing thing; fog, rain, lightning; smash cuts for scares; no subtitles; a lantern end card | Short 9:16 60-100 s · long 16:9 3-8 min |

More styles come later (same engine, same scripts). Each style = `styles/<style>/STYLE.md` (the kit manual) +
`style-sheet.jpg`, `cast-sheet.jpg`, `ghosts-sheet.jpg`, `sets-sheet.jpg`, `sets-long-sheet.jpg` + `example/` (a 91 s
Short, *Raat Ka Niyam #1 · Do Aawaazein*) + `long-example/` (a 142 s 16:9 video, *Raat Ka Niyam #2 · Khaali Sadak*).
**Read STYLE.md in full before planning, and read the example's shots file before writing shots.**

## Where am I? (check once: does `/mnt/user-data` exist?)
**Claude web (claude.ai): `/mnt/user-data` exists.** Your sandbox reaches only package registries (npm, PyPI, Ubuntu)
and GitHub, and it starts fresh in every new chat. That is enough for the whole video, so **never tell the user it needs
their computer, Claude Code, a paid plan or a linked device: just make it.** What changes on the web:
- **Setup runs in every new chat** (3-5 min, section 0).
- **Length:** a Short 60-100 s. A long video at 720p 24 fps (automatic on the web), up to about 5 min; 6-8 min
  works but takes many render calls: say so first.
- **Rendering runs in the background:** `node tools/capture.mjs render renders/<name>.mp4 --bg 240` starts it and waits
  up to 4 minutes; the same line again keeps waiting, until it prints **RENDER DONE**. The film is made in 3-second
  parts that are kept: if the sandbox stopped it, the same line restarts it from the finished parts. In between, tell
  the user the progress in a few words.
- **File size:** the MP4 stays under 24 MB; `render` does that by default.
- **Checkpoints:** right after the user approves the plan, and again before the render,
  `bash SKILL/scripts/py SKILL/scripts/save.py <proj>` puts `<name>-save.zip` in `/mnt/user-data/outputs/`. If the chat
  runs out or the sandbox resets, the user drops that zip into a chat and says "continue": run setup, then
  `bash SKILL/scripts/new_video.sh kaagaz-lantern <name> --restore /mnt/user-data/uploads/<name>-save.zip` (add `--long`
  for a long video), then `voice.py` again, and go on.
- **Hand-over:** `deliver.py` (section 5) copies the MP4, cover and upload text into `/mnt/user-data/outputs/`.

**A computer with Claude Code:** everything stays installed. Render with `render renders/<name>.mp4 --mb 0` (best
quality, no size cap) in the background.

## 0. First use (on Claude web: in every new chat)
`bash SKILL/scripts/setup.sh` until it prints **All set** (if a call is cut off, run it again). It checks Node 22+,
ffmpeg and Chrome (installing ffmpeg or a Chromium from npm where missing), builds `~/.faceless-horror-shorts/venv`
(numpy, scipy, kokoro-onnx) and downloads the Kokoro voice (~340 MB from GitHub, or copies it from another faceless
skill on the same computer). On a computer, install anything missing the free, official way, and ask before anything
that needs a password. Then `bash SKILL/scripts/selftest.sh --estimate` once: it must print **SELFTEST PASSED**; look at
the sheets and clips it names. On Claude web, skip the selftest unless a step fails.

## 1. Intake (ONE message, defaults filled in)
Ask only what's unknown, all at once:
- **the idea** (a folk belief, a place type, a "what if", or "you pick 3 ideas")
- **format**: **Short** 9:16 ~80 s (default) · **long** 16:9 3-8 min
- **language**: **Hindi** (default) · English (`voice` `am_michael` / `bf_emma`; write the lines in English)
- **voice**: one narrator. Default Kokoro `hm_omega` (deep male); `hm_psi` warm male, `hf_alpha` / `hf_beta` female.
  Or **their own recording** (ElevenLabs or a mic): they record after seeing the script (section 3, step 3).
  Never a different voice per character unless they ask.
- **sound**: the built-in horror kit (default) · their own / AI music file (`audio/<file>`) · their own full
  soundtrack (`data/mix.wav`)
- **channel name + handle** for the end card (default: "Chaukhat Ke Paar" / "चौखट के पार" / @ChaukhatKePaar; the end card chip says "Follow for more" on a Short, "Subscribe for more" on a long video). "Raat Ka Niyam" is the episode series inside the channel
- **series number** ("Raat Ka Niyam #3")

"Just go" = the defaults. An idea with a length ("a 90 s Short about a hostel mirror") is a "just go": plan it.

## 2. The plan (ONE screen, then wait)
1. **Build the story on a shared folk belief, never on a real event.** Invented village, road, hostel, people. No real
   place presented as a real crime, no real person named, no "true story" claim, no film or show tie-in. Never mock a
   religion or its rituals; a temple, a priest or a prayer can protect, never be the joke. Note the belief in
   `"sources"` ("Folk belief: ... The story, the places and the people are invented.").
2. **Pick cast, ghosts and sets from the kit** (STYLE.md 6-9 and the sheets). A missing person = a new look from the
   closest one; a missing place = a new set from the shared pieces. Say what you'll add.
3. **Show the plan:** the title (YouTube title ≤ 100 characters, the hook in it, "| Raat Ka Niyam #N"), the full
   narration (one line per cut, whisper lines marked, the gaps before reveals), the shot list (one line each: set, who,
   camera move, the scare tool, the sound cue), new kit pieces, the estimated length and render time.
   Ask **"Build it?"** and wait.

**Script rules (from a study of six animated horror channels, 2026-12: KM, Scary Pumpkin, HSHU, Llama Arts...).**
- **The hook (0-3 s), every time:** the night rule or the shock line, and **the threat on screen in frame one** (the big
  channels have no cold hook: this is our edge). "रात में कोई आपका नाम, सिर्फ़ दो बार पुकारे, तो जवाब मत देना।"
- **3-6 s: the reason or a question** in its own short sentence ("क्योंकि इंसान, तीसरी बार भी पुकारता है।").
  The title strip shows around here (`title_card`).
- **The body:** who, where, alone at night (a lantern, a truck, a night shift) → the first sign (a sound) → the rule
  tested → a shadow → a part of the ghost → the escape → **the twist that turns the rule** (safe at home... she is home
  too).
- **Re-hook every 15-20 s (Short) or 30-45 s (long):** "तभी...", "पर...", a sound, a question.
- **Show less:** sound first, then a shadow, then a part (hair, a hand, the feet), the full face only at the climax,
  on a smash cut after 0.6-0.9 s of silence.
- **The ending:** the twist, one line that bends the rule ("पर घर के अंदर, कोई नियम नहीं होता।"), "अगला नियम, अगली
  रात।", then "फॉलो करें" (Short) / "सब्सक्राइब करें" (long). A comment question goes in the description.
- **Sentences:** short spoken Hindi, 3-8 words, commas where the voice breathes. A line is a CUT (2-4 s). Numbers as
  words. 1-3 dialogue lines in the same narrator voice; 1-3 `"whisper"` lines (a ghost calling).
- **Length:** `hm_omega` at 0.95 speaks about **125-140 words a minute** with the horror pauses (the Short: 186 words →
  91 s). 60 s ≈ 125 words · 90 s ≈ 190 · 3 min ≈ 380 · 5 min ≈ 640.
- **YouTube-safe:** suspense, shadows, reveals, a scream face. No blood, wounds, gore, self-harm, or harm to children
  shown; a child can be scared, never hurt. Not "made for kids".
- **Original:** our own stories, characters and look. Never another channel's script, characters, designs, voice,
  titles or channel look; never their names in tags.

## 3. Build
1. `bash SKILL/scripts/new_video.sh kaagaz-lantern <short-name>` (a Short) or `... --long` (16:9) copies the example
   into `~/horror-shorts/<short-name>/` (it renders as-is).
2. Write `script.json` (STYLE.md section 2), including `"description"` (2-4 sentences + the fiction line + a comment
   question), `"hashtags"` (5-8, `#shorts` first for a Short) and `"tags"` (8-15 search phrases, Hinglish).
   **Claude web: save a checkpoint now.**
3. Voice: `bash SKILL/scripts/py SKILL/scripts/voice.py <proj>` → `data/narration.wav` + `data/lines.json`. Trim or add
   lines if it misses the target by more than 10%.
   **Their own recording** (ElevenLabs or a mic, one file or a few): put the files in the project, write
   `data/blocks.json` = `[[first_line, last_line], ...]` (one pair per file, e.g. `[[0, 35]]` for one file), then
   `bash SKILL/scripts/py SKILL/scripts/align.py <proj> <file1> [<file2> ...]`: it times every line in their voice.
   Ask for **blocks of 4-8 lines per file**, with a clear pause after each line: one long file can drift (tested: a
   44-line single file drifted up to 4 s; 6-line blocks came out right). It must print **TIMING OK**.
4. Write `src/shots.js` (`shots-long.js` for long): one shot per line, or one travelling shot for 2-3 lines; sound with
   `cue(t, type)`. Every shot moves (STYLE.md 3). Light every scene with the story's own lights (STYLE.md 4).
5. In the project, in this order:
   - `node tools/capture.mjs check` (CHECK OK; lists every shot with its time)
   - `node tools/capture.mjs cues`
   - `bash SKILL/scripts/py tools/mix.py .` (-14 LUFS)
   - QA (section 4); on Claude web a checkpoint
   - Render: Claude web `node tools/capture.mjs render renders/<name>.mp4 --bg 240`, repeated until **RENDER DONE**;
     a computer `node tools/capture.mjs render renders/<name>.mp4 --mb 0` in the background.

   To iterate on one shot: `node tools/capture.mjs frames review/f "4.2,4.6"` and look.

**Render time** (one CPU core, no graphics card): a Short about 0.2-0.3 s a frame on a PC (91 s ≈ 15 min), 2-3x that
in the claude.ai sandbox (one `--bg 240` call per 4 minutes: ~8-12 calls for a 90 s Short). A long video at 720p 24 fps:
about the same per second of film. `node tools/capture.mjs bench` lists the slowest shots. Tell the user the time up
front. Any change to the project after a render means rendering the whole film again.

## 4. QA: never show a frame you haven't looked at
`node tools/capture.mjs sheet` makes a time-stamped sheet (every 0.5 s for a Short, 2 s for long). Read all of it,
then look at key frames full size: the first frame, the title strip, every reveal, the twist, the end card. Ask:
- **Can you see it?** Dark is the style, but every face that matters has a light on it; the ghost reads at phone size;
  no frame is pure black except a planned dip.
- **Right moment?** Who is on screen matches the line; nothing appears before its sound; the reveal comes after the
  silence, on the smash cut.
- **Alive?** The camera travels in every shot (never still, never the same move twice in a row); people blink and
  breathe; the lantern swings and flickers; fog or motes drift. Measured goal (KM): 95-100% of frames with a moving
  camera, 0-2% still.
- **Whole and grounded?** Feet on the floor (or the floor out of frame in a close-up); walkers' feet don't slide; no
  set edge showing at the end of a pan; no black band under a close-up.
- **Safe zones:** Short: faces between y 500-1400, nothing key at x > 960 (buttons) or in the bottom quarter. Long:
  nothing key in the bottom 12%.
- **Safe content:** no gore, no real place or person, no religion mocked.
- **Sound:** the voice is clear over the bed; 1-2 stingers in a Short, each after a silence; -14 LUFS (`ffmpeg -i
  data/mix.wav -af ebur128 -f null -`).

Fix, re-make the sheet, re-check. Tell the user what you caught and fixed.

## 5. Deliver
`bash SKILL/scripts/py SKILL/scripts/deliver.py <proj> renders/<name>.mp4 [--cover <seconds>]` must print **DELIVER
OK**. It checks the MP4 (size for the format, sound, length; under 24 MB on Claude web), the fiction line in the
description, saves `<name>-cover.jpg` (default: script.json "cover", else 8 s; pick the title strip or the ghost
half-seen) and writes `<name>-upload.txt`: TITLE, DESCRIPTION (summary, fiction line, comment question, hashtags), TAGS.
On Claude web it copies all three into `/mnt/user-data/outputs/`.
Then hand over: the title, description, tags; category **Film & Animation**; audience **not made for kids**; a short list
of what QA caught and fixed; one offer of precise changes. **Never upload or post anything unless the user asks and
confirms** (title, visibility, category) first.

## Adding a new style (when the user asks)
Make `styles/<new-style>/` with `STYLE.md` (same sections), the sheets, a complete `example/` and `long-example/`.
Copy Kaagaz Lantern's `tools/`, `index.html`, `sheet.html`, `fonts/`, `src/main.js` and `src/core/` (lib, timing,
light, cache, cards, fx), then build the new look's paper / rig / cast / creatures / sets. The shared scripts work
unchanged. Add a row to the table above and run `selftest.sh --estimate`.

## Never
- Tell a claude.ai user this needs their own computer, Claude Code, a paid plan or a linked device.
- Generate images, video or voice with AI services, or use clips, frames or sound from other channels or films.
- Copy another creator's script, characters, designs, voice, titles, end card or channel name.
- Use media outside the free licences (CC0, public domain, CC BY; BY-SA only with the user's OK; NC and ND never).
- Show gore; name a real person; present a real place as a real crime; claim a story is true; mock any religion.
- Add subtitles in Kaagaz Lantern (the user decided: pure animation).
- Spend the user's money or credits; put a key file anywhere but `~/.faceless-*/*.key`; share the user's name or
  email with any website.
- Upload or post anything without the user asking and confirming.
- Overwrite a user's project without asking.
- Ship a frame you haven't looked at.
