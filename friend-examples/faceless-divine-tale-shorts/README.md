# Divine Tale Shorts: a free Claude skill

Narrated faceless Indian mythology videos, Hindi (or English) voice: **Shorts / Reels** (9:16, 60 s to 3 min) or **long YouTube
videos** (16:9, 3-12 min), whichever you ask for. Stories of the gods,
saints and devotees from the Puranas, the epics and temple legends, told as a lamp-lit leather shadow-puppet play,
rendered to MP4. No AI images or video, no paid services.

**Where it works**
- **claude.ai in any browser, any plan (Free included).** Claude makes the video in its own code sandbox, and you
  download the MP4. Nothing is installed on your computer.
- **Claude Code** on Mac, Linux or Windows (with Git Bash).
- **Render on your own PC:** for long videos, Claude on claude.ai can hand you a small kit instead of the MP4. Unzip it,
  run `bash render_local.sh`, and your computer makes the voice, the music and the 1080p video (and the YouTube text
  with chapters and tags). It saves many messages on claude.ai.

**Style: Puppet Lamp.** Jointed leather puppets (gods, sages, kings, demons, a child devotee) glow on a cloth screen
lit by an oil lamp: each puppet glows at its edge and casts a soft shadow on the cloth, the stage is dark with one warm
pool of light, and dust drifts through it. The light changes with the story: night blue, danger red, divine gold,
fire, the sea, a black stage, a violet twilight. Villages, a home courtyard with its Tulsi altar, a wedding mandap, a
burning city. Leather cards pop up for numbers and names; name tags, hanging plates, symbol tokens, a ring of lamps,
a watching eye and a spotlit object make each idea visible. When the story quotes a scripture, the verse writes
itself in ink on old paper with its meaning, a book page lights its line, the source sits in the corner, and steps,
big numbers, a map of old Bharatavarsha, the four yugas and family trees explain the teaching. Purana places too:
Dwaraka sinking, the battlefield after the war, Yama's court and city, the roads and river of the afterlife, the
cosmic form, crowds in colour, two scenes side by side. The story's name appears on a title plate. **Captions are
optional and off by default**: turn them on in Hindi or English (or Hinglish), on a palm-leaf strip with one red key
word and the spoken word glowing, and a mango-leaf festoon runs across the top of every shot (the channel's mark). The end card lights a diya
with your channel's name. The look is our own design on the shared Tholu Bommalata folk tradition.
The picture changes about every 2.6 s, mostly hard cuts, and a lamp-flame reveal marks the turning point.
Example: *Markandeya: jisse maut bhi haar gayi* (112 s, 30 travelling shots, 42 picture changes).

**How it works**
1. Claude researches the story (the Purana or epic, plus retellings that agree).
2. It writes a Hindi script on a proven pattern: 0-3 s an "impossible" fact, 3-8 s a question, 8-13 s the story's
   name; then the story, a payoff that answers the hook, a moral and a comment prompt. The pattern comes from a study
   of five successful Hindi mythology channels.
3. A free Kokoro voice reads it: Hindi (deep male by default; two female voices and a warm male one too) or English.
4. The puppet play is drawn in code, one shot per line, with the camera always moving.
5. Indian music is generated (a plucked tanpura, bansuri phrases in raag Bhupali, soft strings, a gentle tabla, or
   drones and pads), chosen automatically for each part of the story, stereo, dipping under the voice, with soft effects (bells, chant, whooshes, a conch, a damru), mixed to YouTube's
   loudness (-14 LUFS). Each scene brings its own real background sound by itself (a river, birds at dawn, crickets
   at night, a yagna's fire, waves, wind, rain), quiet under the voice.
6. Headless Chrome captures every frame and ffmpeg renders the MP4 (in parts, so a long render can pause and go on).

Claude checks a contact sheet of the whole video before you see it, and `score.py` measures its light and pacing. You get the MP4 (under 24 MB on claude.ai), a
cover image, and an upload text with the title, a description (with chapters for a long video), the sources,
hashtags and 15-20 tags.

Optional: when you ask, Claude uploads the finished short to your YouTube channel through Zapier (Claude Code). It
confirms the title, visibility and category first.

**Install on claude.ai**
1. Settings → Capabilities: turn on code execution and file creation.
2. Settings → Capabilities → Skills: upload `faceless-divine-tale-shorts.zip`.
3. In a new chat: `/faceless-divine-tale-shorts make a 90 s video on the story of Markandeya`
   (or "Why does Shani Dev limp?", "Gajendra Moksha", "How Ganga came to earth"...)
4. The first steps in each chat set up the voice (3-5 min). A 90-second video then takes about 25 minutes to render.
   If the chat runs out of messages, Claude has saved a small `<name>-save.zip`: drop it into a chat later and say
   "continue".

**Install for Claude Code**
1. Unzip `faceless-divine-tale-shorts.zip` into `~/.claude/skills/`.
2. Run `bash scripts/setup.sh`. It prints "All set" (Node.js 22+, ffmpeg, Chrome and Python 3.10+ are needed; Claude
   installs what's missing). The voice model takes about 340 MB.
3. Run `bash scripts/selftest.sh`. It prints "SELFTEST PASSED".
4. Ask: "Make a divine tale short: the story of Markandeya, 90 seconds."
Rendering takes about 17-18 minutes per minute of video on one core (no graphics card needed); with several cores it
draws parts side by side (`--jobs`), about 3x faster on a 4-core computer. **Windows:** run the scripts in Git Bash.

**Layout**
- `SKILL.md`: what Claude follows
- `scripts/`: setup, selftest, new_video, voice, estimate, save, deliver, score, kit (the render-on-my-PC zip)
- `styles/puppet-lamp/`: `style-sheet.png` (the look in one picture), `sets-sheet.jpg` + `sets-sheet-2.jpg` (the ready
  scenes), `cards-sheet.jpg` (the scripture and text cards),
  `cast-0..3.jpg` (the cast), `STYLE.md` (the kit manual) and `example/` (the complete Markandeya film, which renders
  as-is)

**Licenses**
- The code, puppets, drawings, music and synthesized sounds are original and free to use in your videos.
- `example/sounds/`: CC0 (public domain) field recordings from Freesound, via the FSD50K dataset; each file's source
  is in `sounds/SOURCES.txt`. No credit is needed; the list is kept anyway.
- Fonts: Yatra One and Poppins, SIL Open Font License 1.1 (in `example/fonts/`).
- Installed on first use: Kokoro-82M (Apache-2.0) via kokoro-onnx (MIT), numpy, scipy; only when the computer has no
  browser: @sparticuz/chromium (MIT; Chromium's own licences); only when it has no ffmpeg: ffmpeg-static +
  ffprobe-static (static ffmpeg builds, GPL).
