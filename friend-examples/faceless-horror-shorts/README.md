# Horror Shorts: a free Claude skill

Narrated faceless Hindi horror stories, animated in code: YouTube Shorts / Reels (60-100 s, 9:16) and long videos
(3-8 min, 16:9). Original stories built on Indian folk beliefs, in invented villages, roads and people. Scary but
YouTube-safe: suspense, shadows and reveals, no gore. No AI images or video, no paid services, no subtitles.

**Where it works**
- **claude.ai in any browser, any plan (Free included).** Claude makes the video in its own code sandbox, and you
  download the MP4. Nothing is installed on your computer.
- **Claude Code** on Mac, Linux or Windows (with Git Bash).

**Style: Kaagaz Lantern.** A cut-paper diorama in the dark. Torn-paper people with brass split-pin joints, lit only by
the story's own lights: a swinging lantern, a torch beam, a chulha fire, a tube light, the moon. The ghost is the one
pale, glowing thing in the frame. Fog, rain and lightning; the camera always moves; scares land on smash cuts after a
silence. A torn paper title strip and a lantern end card with your channel's name. (More styles later.)
Examples: *Raat Ka Niyam #1 · Do Aawaazein* (a 91 s Short) and *Raat Ka Niyam #2 · Khaali Sadak* (a 142 s 16:9 video).

**How it works**
1. You give an idea (or ask for three). Claude writes a Hindi script on a tested pattern: the night rule and the ghost
   on screen in the first 3 seconds, a question, the story, a re-hook every 15-20 s, a twist that bends the rule, "next
   rule, next night".
2. A free Kokoro Hindi voice reads it (one narrator, deep male by default; a whisper effect for the ghost's calls).
   Or record your own voice (ElevenLabs or a mic): Claude times your recording to the script.
3. The paper play is drawn in code, one shot per line: 17 ready people, 12 ghosts and creatures (chudail, ulte pair,
   pret, pishach, shadow man, sir kata, a doll, hands in a well...), 13 ready places (village road, peepal, hut,
   haveli, highway, dhaba, truck cab, hostel, hospital ward, railway platform, old well, forest).
4. A horror sound kit made in code (drone, tension, silence before each scare, stingers, wind, crickets, heartbeat,
   footsteps, creaks, crows, thunder), mixed to YouTube's loudness (-14 LUFS). Or add your own / AI music file, or a
   finished soundtrack.
5. Headless Chrome captures every frame and ffmpeg renders the MP4 (in parts, so a long render can pause and go on).

Claude checks a contact sheet of the whole video before you see it. You get the MP4 (under 24 MB on claude.ai), a
cover image, and an upload text with the title, a description with a "this is fiction" line, hashtags and tags.
Claude never uploads or posts anything unless you ask.

**Install on claude.ai**
1. Settings → Capabilities: turn on code execution and file creation.
2. Settings → Capabilities → Skills: upload `faceless-horror-shorts.zip`.
3. In a new chat: `/faceless-horror-shorts make a 80 s Short: a hostel mirror that shows you one second late`
   (or "a well that answers back", "the night watchman's last round", "make a long video about a highway ghost").
4. The first steps in each chat set up the voice (3-5 min). A 90-second Short then takes about 30-40 minutes to render;
   a long video renders at 720p. If the chat runs out of messages, Claude has saved a small `<name>-save.zip`: drop it
   into a chat later and say "continue".

**Install for Claude Code**
1. Unzip `faceless-horror-shorts.zip` into `~/.claude/skills/`.
2. Run `bash scripts/setup.sh`. It prints "All set" (Node.js 22+, ffmpeg, Chrome and Python 3.10+ are needed; Claude
   installs what's missing). The voice model takes about 340 MB (shared with the other faceless skills).
3. Run `bash scripts/selftest.sh --estimate`. It prints "SELFTEST PASSED".
4. Ask: "Make a horror Short: Raat Ka Niyam, a voice calls your name twice, 80 seconds."
A 90 s Short renders in about 15 minutes on a normal PC (no graphics card needed). **Windows:** run the scripts in Git Bash.

**Layout**
- `SKILL.md`: what Claude follows
- `scripts/`: setup, selftest, new_video, voice, align (your own recording), estimate, save, deliver
- `styles/kaagaz-lantern/`: `STYLE.md` (the kit manual), `cast-sheet.jpg`, `ghosts-sheet.jpg`, `sets-sheet.jpg`,
  `sets-long-sheet.jpg`, `example/` (the Short, renders as-is) and `long-example/` (the 16:9 story)

**Licenses**
- The code, paper puppets, drawings, music and sound are original and free to use in your videos.
- Fonts: Yatra One and Poppins, SIL Open Font License 1.1 (in `example/fonts/`).
- Installed on first use: Kokoro-82M (Apache-2.0) via kokoro-onnx (MIT), numpy, scipy; only when the computer has no
  browser: @sparticuz/chromium (MIT; Chromium's own licences); only when it has no ffmpeg: ffmpeg-static +
  ffprobe-static (static ffmpeg builds, GPL).
