---
name: faceless-divine-tale-shorts
description: Make narrated faceless Indian mythology YouTube Shorts / Reels (60 s to 3 min, 9:16) or long YouTube videos (3-12 min, 16:9), Hindi or English voice, for $0, in Claude's own sandbox on claude.ai (any plan, Free included: the user downloads the MP4, or a small kit that renders on their PC with one line) or with Claude Code. Stories of the Hindu gods, saints and devotees from the Puranas, Ramayana, Mahabharata and temple legends, told as a lamp-lit leather shadow-puppet play (jointed puppets, glowing leather, mood light, festoon), with a scroll-stopping hook, a free AI voice, optional captions (off by default), effects and Indian music. Use whenever someone wants a divine tale, a mythology short, a Shiva / Vishnu / Krishna / Rama / Hanuman / Devi story, a "why does this god..." video, a bhakti story, a Purana katha, a temple legend, or videos for a faceless devotional storytelling channel, even from just a story name. Can also upload the finished short to YouTube through Zapier when asked.
---

# Divine Tale Shorts

You make a finished mythology Short (9:16) or long video (16:9), whichever the user wants, from a story name: research, a Hindi (or English) script built on a proven hook,
the voice, captions, an animated leather-puppet play, sound and music, rendered to MP4. **It runs in any Linux-like shell
with Python and Node: Claude's own code sandbox on claude.ai (every plan, Free included: nothing is installed on the
user's computer, they only download the MP4) or the user's computer with Claude Code.** The voice is Kokoro (free,
Apache-2.0, Hindi and English voices, from GitHub); pictures are canvas drawings captured by headless Chrome; sound is numpy; ffmpeg
joins it all. No AI images or video, no stock footage, no paid services.
`SKILL` = the folder this file is in. Projects live in `~/divine-tale-shorts/<short-name>/`; the voice model lives in
`~/.faceless-divine-shorts/`. **Run every script through `bash`** (`bash SKILL/scripts/py SKILL/scripts/voice.py ...`,
`bash SKILL/scripts/setup.sh`): a skill uploaded to claude.ai loses its execute bits, and `bash` works everywhere.

| style | what it makes | length · aspect |
|---|---|---|
| **Puppet Lamp** `puppet-lamp` | a lamp-lit leather shadow-puppet play (the Tholu Bommalata folk tradition, drawn in code in our own design): jointed gods and people in glowing dyed leather on a cloth screen whose light shifts with the mood, set pieces, homes, courtyards, weddings, signs that make an idea visible (name tags, hanging plates, symbol tokens, a ring of lamps), the leaf festoon on top, optional captions on a palm-leaf strip, a diya end card | Short: 60 s-3 min · 9:16 · Long: 3-12 min · 16:9 |

Each style = `styles/<style>/style-sheet.png` (the look in one image) + `STYLE.md` (the kit manual: puppets, cast,
camera, scenes, cards, captions, sound, pitfalls) + `example/` (a complete 112 s film, *Markandeya*, that renders as-is).
**Read the style's STYLE.md in full before planning, and read `example/src/shots.js` before writing shots.**

## Where am I? (check once: does `/mnt/user-data` exist?)
**Claude web (claude.ai): `/mnt/user-data` exists.** Your sandbox reaches only package registries (npm, PyPI, Ubuntu)
and GitHub, and it starts fresh in every new chat. That is enough for the whole video, so **never tell the user it needs
their computer, Claude Code, a paid plan or a linked device: just make it.** What changes on the web:
- **Setup runs in every new chat** (3-5 min, section 0). The voice downloads from GitHub; a browser comes from npm if
  the sandbox has none.
- **Length:** suggest 60-100 s (the reference channels' biggest hits are 80-105 s). Longer works, but it renders longer
  and uses more of the user's messages (Free plan).
- **Rendering runs in the background:** `node tools/capture.mjs render renders/<name>.mp4 --bg 240` starts it and waits
  up to 4 minutes; the same line again keeps waiting, until it prints **RENDER DONE**. Each call stays under the tool
  time limit, and the film is made in 3-second parts that are kept: if the sandbox stopped it, the same line restarts
  it from the finished parts. In between, tell the user the progress in a few words.
- **File size:** the MP4 stays under 24 MB (claude.ai can't hand over files above 30 MB); `render` does that by default.
- **Checkpoints:** right after the user approves the plan, and again before the render,
  `bash SKILL/scripts/py SKILL/scripts/save.py <proj>` puts `<name>-save.zip` (a few hundred KB) in
  `/mnt/user-data/outputs/`. If the chat runs out of messages or the sandbox resets, the user drops that zip into the
  chat (this one or a new one) and says "continue". Run setup, then
  `bash SKILL/scripts/new_video.sh puppet-lamp <name> --restore /mnt/user-data/uploads/<name>-save.zip`, then `voice.py`
  again, and carry on from where the plan stood.
- **Hand-over:** `deliver.py` (section 5) copies the MP4, the cover and the upload text into `/mnt/user-data/outputs/`;
  give them to the user from there.
- **Or the render kit** (section 3b): Claude web plans, writes and checks the film, then hands over one small zip that
  the user renders on their own computer with one line (`bash render_local.sh`): the voice, the music, the 1080p film,
  the cover and the YouTube text. No voice or render here, so it costs far fewer messages. **Offer it for any long
  video (over ~3 min) on Claude web**, and whenever the user asks to render on their PC.

**A computer with Claude Code** (Mac, Linux, Windows with Git Bash): everything stays installed between videos. Render
once with `render renders/<name>.mp4 --mb 0 --jobs 3` (best quality, no size cap; `--jobs` = browsers drawing side
by side: about the CPU cores minus one, at most 6), in the background.

## 0. First use (on Claude web: in every new chat)
`bash SKILL/scripts/setup.sh` until it prints **All set** (if a call is cut off, run it again: it keeps what is done and
goes on). It checks Node 22+, ffmpeg and Chrome (installing ffmpeg or a Chromium from npm where missing), builds
`~/.faceless-divine-shorts/venv` (numpy, scipy, kokoro-onnx) and downloads the Kokoro voice (~340 MB from GitHub, or
copies it from another faceless skill on the same computer). On a computer, install anything missing the free, official
way, and ask before anything that needs a password. Then run `bash SKILL/scripts/selftest.sh` once: it must print
**SELFTEST PASSED**; open the contact sheet and the clip it names, and look. On Claude web, skip the selftest (it costs
~5 minutes) unless a step fails.

## 1. Intake (ONE message, defaults filled in)
Ask only what's unknown, all at once:
- **the story** (a name like "Markandeya", a question like "why does Shani limp?", or "you pick 3 ideas")
- **format**: **Short** (default: 9:16, 1080x1920) · **long video** (16:9, 1920x1080, for the main channel feed)
- **length**: Short: default ~90 s, 60 s-3 min (Claude web: suggest 60-100 s) · long: default ~5 min, 3-12 min
  (Claude web: up to ~5 min; longer is best rendered on a computer, see Render time)
- **language + voice**: **Hindi** (default) · **English** (an English channel). `bash SKILL/scripts/py
  SKILL/scripts/voice.py --list`. Hindi: `hm_omega` (default, deep male storyteller), `hm_psi` warm male, `hf_alpha`
  clear female, `hf_beta` soft female. English: `bm_fable` (default, UK male storyteller), `am_michael` steady US male,
  `af_heart` warm US female
- **captions**: **off** (default) · **Hindi** (Devanagari) · **English** · Hinglish (Roman Hindi): the user decides
- **channel name + handle** for the end card (default: "Divine Tales" / "दिव्य कथाएँ")
- **series?** (an episode number for the title and the end line, e.g. "शिव लीला, भाग 3")
- **voiceover mode**: **AI voice** (default) · **their own recording** (they record after seeing the script) ·
  **captions-only** (`estimate.py`)
- **music**: **auto** (default: the skill picks the music for each part of the story, below) · one mode for the whole
  film · none · their own royalty-free file
- **where to render**: **here** (default; Claude web: the MP4 to download) · **on my PC** (the render kit, section 3b:
  suggest it for a long video on Claude web)

Hindi narration by default (that is what the audience and the reference channels use); English when the user asks for
it. "Just go" = the defaults. A story
name with a length ("make a 90 s video on Markandeya") is a "just go": plan it straight away.

## 2. Research, then the plan (ONE screen, then wait)
1. **Research first, never from memory.** Search the web and read the pages: the Purana or epic the story comes from
   (book and section, e.g. "Shiva Purana, Rudra Samhita"), and at least two good retellings that agree (Wikipedia with
   its cited sources, Wisdom Library / sacred-texts translations, temple and scholarly pages). Where versions differ,
   pick the best-known one and say so in the voice ("एक कथा के अनुसार..."). Keep each source's name and URL for
   `script.json` "sources". Write everything in your own words.
2. **Pick the cast and sets from the kit** (STYLE.md section 4: 124 ready looks (gods, avatars, rakshasas, Ramayana
   and Mahabharata people, devotees, sages; see `styles/puppet-lamp/cast-*.jpg`), 18 animals and birds, serpents, a
   chariot; 12 ready scenes (STYLE.md section 5b, `styles/puppet-lamp/sets-sheet.jpg`): night temple, ashram, heaven,
   palace hall, forest, riverbank, Kailash, sea, village, home courtyard (Tulsi altar), wedding mandap, burning city;
   plus lingam, sun, moon, clouds, diyas, cards, and the signs of STYLE.md section 5c). Someone the kit
   lacks is a new look made from the closest one by changing keys, in the same leather style (STYLE.md section 4).
   Say which ones you'll add.
3. **Show the plan:**
   - the title (and a YouTube title, ≤ 100 characters, Hinglish or English, the hook in it)
   - the full narration, one line per cut (with its caption chunks only when captions are on: `cap_hi` for Hindi,
     `cap_en` for English, `cap` for Hinglish: `Solah saal ki *umar* mein | maut tay thi`)
   - the shot list, one line each: set, who is on stage, what moves, cards, the sound cue
   - new cast looks or set pieces for the kit, if any
   - the sources, and which version of the story you follow
   - the estimated length and render time

   Ask **"Build it?"** and wait.

**Script rules (from a study of five successful Hindi mythology Shorts channels, 2026-12).**
- **The hook (0-13 s), every time:**
  1. **0-3 s: one "impossible" fact**, no greeting, no channel name: a contradiction ("धन के देवता कभी चोर थे"), a
     huge number ("नौ सौ सात साल"), a death sentence, a shocking act. The main character is on screen from frame one.
  2. **3-8 s: a short question** that opens a gap: "कैसे?" / "क्यों?" / "कौन था वो?" Give it its own sentence (Kokoro
     reads a question inside a longer sentence flat).
  3. **8-13 s: name the story** ("ये है, मार्कण्डेय की कथा।"); the title plate shows here (`title_card`).
- **The body:** backstory → the problem → escalation, with 1-3 short spoken lines from the characters ("मुझे सौ साल
  का मूर्ख पुत्र नहीं चाहिए") → the divine turn → **the payoff that answers the hook question** → a one-line moral →
  the call to action.
- **Re-hook every 15-25 s:** a small question or twist ("पर एक मुश्किल थी...", "और फिर जो हुआ...").
- **Honest sourcing in the voice** where it matters: "शिव पुराण कहता है...", "मान्यता है कि...".
- **The ending:** the payoff, a moral, then a comment prompt ("कमेंट में लिखिए, हर हर महादेव") and, for a series,
  the next episode. A real-world tie-in helps ("आज भी तिरुक्कडवूर में...").
- **The call to action, last:** "सेव कीजिए, परिवार को भेजिए, और कमेंट में लिखिए, जय ___" (save, send to family,
  comment); then, when there is one, a one-line tease of the next story ("अगली कथा: ...").
- **Name the source early** (in the first 20 s), with the pothi on screen: "शिव पुराण कहता है...".
- **Show what the text says** (STYLE.md 5d): when the voice quotes or explains a scripture, put it on screen: the
  shloka on old paper writing itself (Sanskrit + our meaning), a book page with the line highlighted, the source tag in
  the corner (lines' `"src"`), "the text says" / "our reading" tags (`"read"`), steps, a big number, a map, a yuga
  line. About one shot in four or five in a teaching video (the Garuda Purana, the Gita, Kali Yuga); fewer in a story.
  Real page scans only from public-domain books (printed before 1929: archive.org); never Gita Press or any modern
  edition. Give book, chapter and verse; if unsure of the number, only the book.
- **Three kinds of video work** (any can be a Short or long): **the story** (the default above) · **the date warning**,
  tied to a coming day ("कल से खरमास, ये तीन काम मत करना"): a hanging date plate in the hook, then numbered rule plates
  (`plate(..., { num: 1 })`) and do/don't tokens, each rule with its reason from the texts, never fear or threats ·
  **the why** ("घर के दरवाज़े पर नींबू-मिर्च क्यों?"): an object close-up in a spotlight, its story, what the texts say
  and what is only belief.
- **A long video (16:9):** the same hook (0-15 s), then 3-6 chapters of 40-90 s, each opening with its own small
  question and a hanging plate with the chapter's name; a re-hook every 45-60 s; the payoff, the moral, the call to
  action. Words: ~137 a minute, so 5 min ≈ 685 words.
- **Sentences:** short, 3-8 words, spoken Hindi (not heavy Sanskrit, except names and a mantra). A line is a CUT: split
  a sentence into 1-3 lines at natural pauses (a comma), so the picture changes every 2-4 s.
- **Write numbers as words** ("सोलह", not 16). Put commas where the voice should breathe.
- **Length:** Kokoro `hm_omega` at speed 0.95 speaks about **137 words a minute all included** (measured on the
  example: 255 words → 112 s). 60 s ≈ 135 words · 90 s ≈ 205 · 2 min ≈ 275 · 3 min ≈ 410.
- **English narration:** the same hook, body and ending, in plain spoken English (short sentences, the names kept:
  Mahadev, Yama, Markandeya; a word like "lingam" or "tapasya" said once with its meaning). `bm_fable` at 0.95 speaks
  about **127 words a minute all included** (measured: 249 words → 117 s): 60 s ≈ 125 words · 90 s ≈ 190 · 5 min ≈ 635.
  Every card, plate, name tag, `title_card`, `tag` and the end card's `brand.follow` in English too ("Follow"). English
  captions need no `cap_en`: they use the spoken words, 5 at most a chunk (write `cap_en` only to place the `*key*` word).
- **Respectful:** gods are shown with dignity, never mocked; anger and fear yes, gore never. No caste or communal
  claims, no "only true version" claims, no miracle cures or astrology promises.
- **Original:** take a format you like, never another creator's script, shots, designs or channel look.

## 3. Build
1. `bash SKILL/scripts/new_video.sh puppet-lamp <short-name>` copies the example into
   `~/divine-tale-shorts/<short-name>/` (it renders as-is).
2. Write `script.json` (STYLE.md section 2): title, `"format"` (`"short"` or `"long"`), `"captions"` (`"off"` unless
   the user chose a language), voice, speed, tag, title_card, brand, `"music": "auto"`, lines (with `feel`, `cap_hi` / `cap_en` /
   `cap` only for the chosen caption language), gaps, the last line `"end": true`, plus `"description"` (2-4 sentences, Hinglish or Hindi, only what the video
   says, ending with the comment question), `"hashtags"` (5-8; `#shorts` first for a Short, never on a long video),
   `"tags"` (15-20 search words for YouTube's Tags box: the names, the story, its question, in Hindi-in-Roman and
   English, 500 characters at most) and, for a long video, `"chapters"` (`[[line, "name"], ...]`: the first at line 0,
   3 or more, each 10 s or longer; `deliver.py` turns them into "0:00 ..." lines with the real times). **Claude web:
   save a checkpoint now** (`save.py <proj>`).
3. Voice: `bash SKILL/scripts/py SKILL/scripts/voice.py <proj>` → `data/narration.wav` + `data/lines.json` (exact line
   times). Look at the printed length; trim or add lines if it misses the target by more than 10%. For their own
   recording: put it at `data/narration.wav` and write `data/lines.json` from `estimate.py`, then fix each line's start
   and end by listening. Captions-only: `estimate.py <proj>`.
   **Choose the music from the story (never ask the user):** keep `"music": "auto"` and write `"feel"` on the first line
   of each part; it holds until the next one. `danger` (a curse, a battle, death, the hook's shock) → tension · `sad`
   (parting, grief, a sacrifice) → emotional · `prayer` (penance, chanting, a temple, a boon) → devotional · `story`
   (the telling itself) → spiritual · `joy` (victory, a wedding, a festival, a journey, the ending) → spiritual_tabla ·
   `wonder` (facts, the cosmos, an explanation) → bed. A Short has 3-5 parts of 8 s or more, a long video a new one every
   30-90 s. After the voice (or the estimate) and `cues`, `tools/mix.py . --plan` prints what plays when: read it
   against the story and move a `feel` if a part got the wrong music. Name the choice in one line of the plan.
4. Rewrite `src/shots.js`: one shot per line (or one travelling shot for 2-3 lines that belong together), placed with
   `shot(i, draw, { move, ... })`, sound with `cue(t, type)`. Build each place from the ready scenes (`Sets.templeNight`,
   `Sets.ashram`, `Sets.heaven`, `Sets.palaceHall`, `Sets.forest`, `Sets.riverbank`, `Sets.kailash`, `Sets.sea`,
   `Sets.village`, `Sets.courtyard`, `Sets.wedding`, `Sets.cityFire`, and the Purana places (STYLE.md 5e):
   `Sets.dwaraka`, `battlefield`, `shoreCamp`, `throneRoom`, `court`, `yamaPuri`, `longRoad`, `vaitarani`, `reading`,
   `snowVillage`, `hilltop`, `courtroom`, the visions `vishwaroop`, `spiritSerpent`, crowds in colour `peopleRow`, and
   `split` for two scenes at once: full frame, far layers in haze, a soft foreground) and give every shot its own camera move (`move`: a pan, a tilt, a push-in to a
   face or a pull-back that reveals; STYLE.md section 3). Let puppets travel: walk in, come down from the sky, fly; a
   threat casts its big shadow (`Sets.shadowOf`), a spirit is see-through (`Sets.ghost`), a killing or a curse
   is told in red silhouettes (`Sets.silhouette`). **Make ideas visible with the signs** (STYLE.md 5c): a name tag the
   first time someone appears, the pothi when the voice names the scripture, a hanging plate for a date, a place or a
   rule, symbol tokens for "offer these three things", a ring of lamps for time passing, the watching eye, seeds that
   multiply, an aura round a devotee, a spotlit object close-up. One sign at a time, on its key word. The background
   sound (river, birds, fire, waves, wind, crowd...) comes with each scene by itself (STYLE.md 5f): never add it by
   hand; a cue is only for a one-off beat (a conch, a gallop, a gong: `python3 tools/mix.py --list`). Add new looks to
   `src/core/cast.js` and new places to `src/core/sets.js` (STYLE.md section 5b).
5. In the project, in this order:
   - `node tools/capture.mjs check` (must say CHECK OK; it lists every shot and caption chunk with its time, and a
     PACING line: a Short changes picture every 2.3-3.2 s, none longer than ~7.5 s, 50-75% hard cuts (a long video
     2.5-4.5 s, ≤ 9 s, 40-75%); on PACING WARN add shots or
     beats: entrances, pose snaps, cards; STYLE.md section 1)
   - `node tools/capture.mjs cues`
   - `bash SKILL/scripts/py tools/mix.py .` (-14 LUFS)
   - QA (section 4); on Claude web, then a checkpoint (`save.py <proj>`)
   - Render:
     - Claude web: `node tools/capture.mjs render renders/<name>.mp4 --bg 240`, repeated until **RENDER DONE**.
     - A computer: `node tools/capture.mjs render renders/<name>.mp4 --mb 0 --jobs 3` in the background (`--jobs`:
       browsers side by side, the CPU cores minus one, at most 6; each needs ~0.5 GB of memory).

   To iterate on one shot: `node tools/capture.mjs frames review/f "4.2,4.6"` and look.

**Render time.** About 0.55-0.6 s a frame on one CPU core (canvas in headless Chrome, no graphics card needed): 60 s ≈
17-18 min, 90 s ≈ 25-27 min, 2 min ≈ 33-36 min. On Claude web that is one `render ... --bg 240` call per 4 minutes:
about 5 calls for 60 s, 7 for 90 s. `node tools/capture.mjs bench` lists the slowest shots. Tell the user the time up
front. Any change to the project after a render means rendering it all again. **A long 16:9 video renders at the same
speed a second** (same pixels a frame): 5 min ≈ 85-90 min (about 22 `--bg 240` calls on Claude web), 10 min ≈ 3 hours:
offer the render kit (section 3b) for anything over ~3 min. **On a computer `--jobs` divides the time:** 3 browsers
on 4 cores ≈ 3x faster (measured: each part takes the same time as alone), so 10 min ≈ 1 hour there.

## 3b. The render kit ("render on my PC")
For a long video on Claude web, or whenever the user wants to render on their own computer. Here you plan, write and
check the film; the user's computer makes the voice, the music and the 1080p MP4.
1. Build as in section 3 (steps 1, 2 and 4), with the timing from `bash SKILL/scripts/py SKILL/scripts/estimate.py
   <proj>` instead of the voice (skip the voice, the mix and the render). Time everything from the line starts
   (`L(i)`, `lt`), as the example does: the real voice moves each line a little, and the shots follow it.
2. `node tools/capture.mjs check` (CHECK OK) and the contact sheet (section 4: look at it, fix, look again).
3. `bash SKILL/scripts/py SKILL/scripts/kit.py <proj>` must print **KIT OK**. It writes `YOUTUBE_SEO.txt` and
   `<name>-render-kit.zip` (the project + `render_local.sh` + `RENDER-ON-MY-PC.txt` + the tools; a few MB) and, on
   Claude web, copies it to `/mnt/user-data/outputs/`. Their own recording: put it at `data/narration.wav` with its
   `data/lines.json` and add `--keep-voice`.
4. Hand over the zip with these steps: unzip it; open a terminal in the folder (Windows: right-click → "Open Git Bash
   here"); run `bash render_local.sh`; wait (it prints each step; Ctrl+C and the same line again goes on from where it
   stopped). They get `renders/<name>.mp4` (1080p), the cover and `YOUTUBE_SEO.txt` with the real chapter times. Give
   the time from KIT OK's line. Needs Node.js 22+, Python 3.10+, Chrome and ffmpeg (free; the first run installs the
   voice, ~340 MB once). Changed words later: `bash render_local.sh --new-voice`.

## 4. QA: never show a frame you haven't looked at
`node tools/capture.mjs sheet review/all.jpg 1 10` makes a frame every second, time-stamped (`0.5` for a short film on
a computer). Read the whole sheet, then look at key frames full size: the first frame, the hook question, the title
plate, every new god's entrance, the payoff, the end card. For every frame ask:
- **Right story, right moment?** Who is on stage matches the line being said; nothing appears before its cause; the
  light (mood) fits: night blue for fear, red for danger, gold for the divine.
- **Puppets whole and grounded?** Feet on the floor (or the floor drawn in front for a waist-up close-up); no limb
  hanging under the stage into the caption strip; held items visible; no puppet cut by the frame edge unless it is
  walking in.
- **Is it alive?** The camera travels in every shot (pans, tilts, push-ins, pull-backs; never a still frame, never
  the same move twice in a row), puppets bob, arms move on their beats, the lamp flickers, dust floats; a card, rays,
  a flame or a new puppet lands on a key word. Nothing sits still for more than a beat.
- **Is it full and deep?** Picture to every edge (no black band at the bottom, no set edge showing at the end of a
  pan); far layers hazy, a soft foreground piece in most shots. In a travelling shot look at its start, middle and end
  frames: the foreground must never cover the main puppet's face, and a card must not drift out of the frame.
- **Anything colliding?** Cards and the title plate stay clear of faces and the tag pill (y 214-268); nothing important
  in the caption strip (y 1330-1430, when captions are on), the bottom quarter (YouTube's title area) or the right-side
  buttons (x > 960). In 16:9: name tags, plates and rings clear of heads; nothing under the toran (screen y < 140).
  STYLE.md section 8.
- **Captions (when on):** 1-5 words a chunk, exactly one red key word per line, the words said in that order, spelled the same
  every time (Markandeya, Mahadev, Yamraj). `check` prints every chunk with its time: a chunk under 0.4 s is too short.
- **Facts:** every claim is in the sources; a disputed detail is told as "one version".
- **Sound:** the voice is clear over the music; the effects are soft; the mix is levelled to -14 LUFS by `mix.py` (check: `ffmpeg -i data/mix.wav -af ebur128 -f null -`).

- **No control rods** on any puppet: no lines from the hands (the user's rule; `rods` stays off).
- **Score (after the render):** `bash SKILL/scripts/py SKILL/scripts/score.py <proj> renders/<name>.mp4` measures, a frame a
  second (the end card left out): brightness L* 35-46 (about 40), colour 0.33-0.50, corner ÷ centre light 0.25-0.45, the glow low
  behind the puppets, and the pacing. It must say **SCORE OK**; on WARN it names what to fix.

Fix, re-render the sheet, re-check. Tell the user what you caught and fixed.

## 5. Deliver
`bash SKILL/scripts/py SKILL/scripts/deliver.py <proj> renders/<name>.mp4 --cover <seconds>` must print **DELIVER OK**.
It checks the MP4 (1080x1920, or 1920x1080 for a long video; sound, length; under 24 MB on Claude web, where a long
video may come out at 720p to fit), saves `<name>-cover.jpg` (pick the title plate or a god's entrance; 1280x720 for a
long video, YouTube's thumbnail size) and writes `<name>-upload.txt`, ready to paste: TITLE, DESCRIPTION (your summary,
the chapters with their real times for a long video, "Sources:", hashtags last), TAGS (for the Tags box). It fails on
a title over 100 characters, tags over 500, or chapters YouTube would refuse. On Claude web it copies all three into
`/mnt/user-data/outputs/`.
Then hand it over: on Claude web, share the three files; on a computer, open the MP4. In your message give the title,
the description and the hashtags, a short list of what QA caught and fixed, and one offer of precise changes. Suggest
the category **Film & Animation** (what the biggest channel in this niche uses).

## 5b. Publish to YouTube via Zapier (only when the user asks to upload)
All calls are Code Mode tools: run them inside `execute` as `tools.zapier.*`. On Claude web the sandbox can't reach the
temp hosts in step 2: there the user uploads the MP4 themselves (YouTube app or studio.youtube.com) with the upload text.
1. **Connect.** `discover_zapier_actions({ app: "YouTube" })` → `enable_zapier_action({ selected_api:
   "YouTubeV4CLIAPI", app_display_name: "YouTube", action: "upload_video" })`; no connection yet →
   `manage_zapier_connections({ selected_api: "YouTubeV4CLIAPI" })` gives the user a connect URL.
2. **Host the file** on a temp host Zapier can fetch: litterbox (`curl -F "reqtype=fileupload" -F "time=1h" -F
   "fileToUpload=@renders/<name>.mp4" https://litterbox.catbox.moe/resources/internals/api.php`), else uguu.se
   (`curl -F "files[]=@renders/<name>.mp4" https://uguu.se/upload`, use `files[0].url`). Check the URL with `curl -sSI`
   (200 and a video content-type). Tell the user it sits on a public temp host that expires by itself.
3. **Confirm first** (it writes to their real channel): title, visibility (private / unlisted / public), category (Film &
   Animation = 1, Entertainment = 24, Education = 27).
4. **Upload:** `execute_zapier_write_action({ selected_api: "YouTubeV4CLIAPI", action: "upload_video", tool_name:
   "youtube_upload_video", params: { video, title, description (end it with #shorts), tags: [5-8 without #],
   category_id, privacy_status, made_for_kids: false, embeddable: true, notify_subscribers: true, default_language:
   "hi" (or "en"), license: "youtube" } })`, the tags from script.json "tags". The result's `id` → `https://www.youtube.com/watch?v=<id>`. A vertical video up to
   3 minutes becomes a Short by itself.

## Adding a new style (when the user asks)
Make `styles/<new-style>/` with `style-sheet.png`, `STYLE.md` (same sections as Puppet Lamp) and a complete `example/`.
Copy Puppet Lamp's `tools/`, `index.html`, `fonts/`, `src/main.js` and `src/core/` (lib, timing, captions, fx), then build
the new look's kit and shots. The shared scripts work unchanged. Add a row to the table above and run `selftest.sh`.

## Never
- Tell a claude.ai user this needs their own computer, Claude Code, a paid plan or a linked device.
- Generate images or video with AI, or use clips or frames from other channels or films.
- Copy another creator's script, shots, character designs, captions, end card or channel name. The puppet tradition is
  shared folk art; each channel's own designs are not.
- Use music or sounds outside the free licences (CC0, public domain, CC BY; BY-SA only with the user's OK; NC and ND
  never), or show a page of a copyrighted edition or translation (Gita Press and other modern books).
- Mock a god or a faith, show gore, or present one version of a story as the only true one.
- State a story detail that isn't in the sources.
- Spend the user's money or credits.
- Upload to YouTube or any host without the user asking and confirming.
- Overwrite a user's project without asking.
- Ship a frame you haven't looked at.
