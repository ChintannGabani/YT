# Research and development: how to make our videos good

25 December 2026, home laptop. The user asked to research everything that can improve the engine and our way of working. This file has the results. The rules for daily work that came out of it were in the skill `hindi-story-video` (deleted on 30 December 2026, still in the Git history).

**Words used here:** *tested* = done on this laptop. *Read* = from the page that is linked. *Opinion* = Claude's view.

## 1. Short answer

1. **The engine's base is fine. The picture is the problem.** Script, voice timing, sound, checks and fast redraw stay. People, movement, shots and captions must be made new.
2. **A better look works on this laptop, and it is fast.** *Tested:* 7 seconds of moving ink comic, 3 shots, 1080 x 1920, needed 31 seconds to draw.
3. **No free project solves this for us.** The best one moves people well, but then our people would look like everybody's.
4. **We do not need Blender, a graphics card or AI video** for this. (Older than section 6e: on 30 December the user found the result very bad.)
5. **Biggest wins, in this order:** drawing style, one new picture for every line, strong poses and movement, voice.

## 2. The moving test

`test-samples/new-styles/moving-test-ink.mp4` (only on the home laptop, with its code in `code/moving/`). An old station master lifts his lantern, shouts "रुको!", and the train brakes.

| What we wanted to know | Result |
|---|---|
| Can the ink style move without flicker? | Yes, when every shadow line keeps its place and only changes its length a little |
| Is this laptop fast enough? | Yes. About 0.17 s for each frame in each of 3 drawing programs. 1 minute of such video would need about 4 to 5 minutes. This is a calculation from the 7 seconds, and pictures with more people will need more |
| Does a close-up work with the same drawing? | Yes. The face was made 3 times larger and stayed sharp |
| Can we bend a finished arm drawing? | Only a little. At 90 degrees it looked broken. **Arms and legs must be built from bones** |
| What makes it feel alive? | Light that follows the lantern, a small dip before the arm goes up, the hand coming later than the arm, a lantern that swings by itself |

Not tested: two people together, talking for a long time, walking in this style, women and children, day scenes.
Seen as weak: the burst with "रुको!" goes over the top edge of the safe box, and shots 1 and 3 use the same pose.

## 3. What to improve, in order

| # | Today | Do this | We know it from |
|---|---|---|---|
| 1 | block heads, tube arms, no real hands | new drawing kit: flowing outlines, bones, black brush shadows, light from the story's own light | tested |
| 2 | same person, same place in almost every shot | a shot plan before the script: one row per line with "what we see" | our last film: the station master is in 15 of 16 shots |
| 3 | stiff poses, everything moves at once | prepare, go, settle. Body first, then arm, then hand. Cloth and hair last | tested, and [limited animation craft](https://motionographer.com/2023/03/21/7-ways-to-mix-frame-by-frame-and-rigged-animation) |
| 4 | empty backgrounds | near, middle, far, with 2 or 3 real details | opinion, from looking at strong films |
| 5 | captions at about y 1330, on the body | captions inside the safe box, y 1090 to 1240, centre x 468 | measured from [Google's template](https://support.google.com/google-ads/answer/13547298). It is made for ads, and there is no official one for normal Shorts |
| 6 | voice clear but flat | see section 4 | user's opinion |
| 7 | loudness and errors are checked, beauty is not | look at frame strips with a fixed question list | the new skill |

**How to build it without breaking things:** add the new kit next to the old one and choose it with `look`. The old films stay as they are. Draw only the people and places that the first story needs, not all 27 characters.

## 4. Voice

| Way | Cost | May earn on YouTube? | Notes |
|---|---|---|---|
| Your own recording | free | yes | The most human. The engine already takes it, not tried with a real file yet |
| **Sarvam Bulbul** (Indian company) | ₹2 for 1,000 letters (v4 Flash), ₹3 (v3). **₹100 free at the start** | **Yes, also with the free credit** ([their page](https://docs.sarvam.ai/api/getting-started/commercial-licensing), it names v3) | 37 voices in v3 and more than 200 in v4. They call `varun` (v3) "deep, dramatic", for suspense |
| ElevenLabs | from about $5 to $6 a month | only on a paid plan | Known for feeling. Its Hindi was not compared here |
| Google Cloud Chirp 3 HD | 1 million letters a month free, card needed | yes | Not heard yet |
| Kokoro (removed on 29 December 2026) | free | yes | Clear, not much feeling |

*Calculation:* `aakhri-laltain` (1 min 6 s) has about 530 spoken letters. That is less than ₹2 a film before tax, so ₹100 is enough for about 60 films of that length if no line is made twice.

**Opinion:** try your own voice for one line, and hear Sarvam with the same line in its [free playground](https://indus.sarvam.ai/api-playground/text-to-speech). Claude cannot hear, so only the user can decide this.

### 4b. Human-like free voices with feeling (28 December 2026)

**Asked by the user:** free voices that sound like real people, with whisper and feelings, for the narrator and every character, inside our engine. No paid tool first.

**Short answer:** possible. The best free Hindi voice that may be used in videos that earn is **Maya 2 Native**. In a blind listening test it is level with ElevenLabs v3. Its weak point is acting: whisper and crying are only "best effort". Google's Gemini voice has a higher score and direct control for whisper, gasp and laugh, and a free level with a small daily limit. We have not tried it yet.

**Blind test for Hindi** ([VoiceArena](https://voicearena.com/tts-leaderboard/hindi), people choose between two voices without names, read on 28 December 2026). Only a selection: Gemini is number 4 and Maya 2 number 10 of the whole list.

| Voice | Score | Cost |
|---|---|---|
| Eleven v4 | 1113 | paid |
| Gemini 3.8 Flash TTS | 1090 | paid, with a free level |
| **Maya 2 Native** | **1041** | **free, open** |
| ElevenLabs v3 | 1040 | paid |
| Sarvam Bulbul v3 | 953 | paid, ₹100 free at the start |
| OpenAI | 833 | paid |

Kokoro, Libra, Higgs, VoxCPM2, ZONOS3 and Drama-3 are not in this list.

**Free, and allowed in videos that earn**

| Voice | Licence | Feeling and whisper | On our PCs |
|---|---|---|---|
| **[Maya 2 Native](https://huggingface.co/maya-research/maya2-native)** | Apache 2.0 | 20 ready voices (narrators Anirban, Vasant, Malini). `[whispers]`, `[sad]`, `[laughs]`, `[sighs]`, `[excited]`, only best effort | [Small version for a normal processor](https://huggingface.co/mrwine/maya2-native-fast): 3.7 GB, 4.5 GB of memory, 2.2 seconds of work for 1 second of speech on an Apple M5. It needs only packages that `voice/.venv` already has. Its makers have not checked its Hindi |
| **[Libra-TTS](https://huggingface.co/Ekam/Libra-TTS)** | Apache 2.0 | 8 voices, 12 styles (whispering, frightened, sad, dramatic, documentary, no angry), and `<laugh>`, `<sob>`, `<gasp>`, `<sigh>`, `<shout>` inside a line | 1.8 GB, faster than real time on a Mac processor. Also only packages that we have |
| **[Gemini 3.8 Flash TTS](https://ai.google.dev/gemini-api/docs/speech-generation)** (online) | [Terms](https://ai.google.dev/gemini-api/terms): business use, Google does not claim the audio, no ban for the free level | from its guide, not tried by us: a style for each part ("whispered urgently"), `<gasp>`, `<laugh>`, 30 voices, a library with hundreds, or a voice from a description | Needs a Google key of the user. Free: [10 requests a day, says a creator on Google's forum](https://discuss.ai.google.dev/t/ai-studio-generate-speech-gemini-tts-11-3/198051), it was cut on 3 November. People at Google may read the free texts. [Paid](https://ai.google.dev/gemini-api/docs/pricing): about $0.27 for 10 minutes of speech from January 2027 |
| [Higgs TTS 3](https://huggingface.co/bosonai/higgs-tts-3-4b) | Free for creators, but every video needs a visible credit line | the most tags: 21 feelings, whispering, shouting, pauses | 5.1 GB, probably slow |
| [VoxCPM2](https://huggingface.co/openbmb/VoxCPM2) | Apache 2.0 | makes a voice from a description | 3 GB and more, probably slow |
| [ZONOS3-Mini](https://huggingface.co/Zyphra/ZONOS3-Mini) | Apache 2.0 | weak: its makers measured that "scared" is heard as fear in 8 % of tries, "angry" in 17 % | 1.2 GB |
| [Indic-Mio](https://huggingface.co/SPRINGLab/Indic-Mio) (IIT Madras) | Apache 2.0 | `<happy> <sad> <angry> <fear> <surprise>` for Hindi, whisper only in English | small |
| [Chatterbox Hindi](https://huggingface.co/ResembleAI/Chatterbox-Multilingual-hi) | MIT | copies a voice from a short sample, with a dial for strong or weak feeling. Puts a mark into every sound that nobody hears | 2 to 3.6 GB |
| [Mithi v2 Flash](https://huggingface.co/Oomni/mithi-v2-flash) | Apache 2.0 | nothing to set. 10 voices, built with Maya 2 | 0.2 GB, fast on a normal processor |

**Not allowed in videos that earn:** OmniVoice, Voxtral 4B TTS, Rumik-OSS-1, DhVaani, Breeze-TTS-2, Fish S2 Pro, Gradium Phonon, XTTS v2, voxtream3. **Too big for us:** Drama-3, ZONOS3-Small.

**Free graphics cards online:** [Google Colab](https://research.google.com/colaboratory/faq.html) works for made-up voices (no copies of real people), but a card is not promised. [Kaggle](https://www.kaggle.com/terms) is only for "personal, non-commercial use", so not for our channels.

**Measured on the office PC** (i5-6500, no graphics card), 28 December 2026. Six new lines (not from any story of ours), all in one page: `../../test-samples/voice-test.html`, also on GitHub (Kokoro is no longer in it).

| Voice | Work for 1 second of speech | Memory | Letters that Whisper small heard wrong, average | Whisper line: how much is still normal voice (a real whisper is near 0) | Broken tries |
|---|---|---|---|---|---|
| Kokoro | about 1 s | not measured | 14 % | 94 % | none |
| **Libra** | about 4 s | 2.3 GB | 21 % | 63 % | none |
| **Maya 2**, small version | 5 to 9 s | 4.2 GB | 17 % | 44 % | 3 of 9 |
| [Chatterbox v3](https://huggingface.co/Masterx/chatterbox-multilingual-v3-ONNX), small version | about 5 s | 2.1 GB | 18 % | 84 % | none |
| Indic-Mio | 7 to 11 s | 4.1 GB | 20 % | 75 % | none |
| [VoxCPM2](https://huggingface.co/danyalmalik/VoxCPM2-ONNX-WebGPU), small version | 9 to 12 s | 2.4 GB | 21 % | 81 % | none |
| [Higgs 3](https://huggingface.co/onnx-community/higgs-audio-v3-tts-4b), small version | 11 to 15 s | 4.6 GB | 18 % | 88 % | 9 of 15 |

None of the four newer ones whispers better than Maya 2. Chatterbox, Indic-Mio and Higgs copied made-up Libra voices from a short sample. The small VoxCPM2 cannot copy a voice, and its page says that the voice can change from one line to the next, so it does not fit a character with many lines. The small Chatterbox has no hidden mark in the sound, its makers ask to add it.

**The user listened and chose:** Libra for most lines, Maya 2 for some, Kokoro is "very bad". Claude cannot hear.

**To remember for the engine:** the sad line of Maya 2 needed four tries (one went silent in the middle, two were too long), so every take needs a check for silence and length. The sad line of Libra was the least clear (38 % wrong letters). Libra has no angry style.

**More options, looked up on 28 December 2026:** of the 26 voices in the blind test for Hindi, Maya 2 is the only one that we could confirm as a free download that may be used in videos that earn. The credit for Higgs may stand in the video description, but not hidden at the bottom.

**Not tested:** Gemini (needs a Google key of the user), the full versions of Maya 2, VoxCPM2, Chatterbox and Higgs, Mithi.

**How it would go into the engine:** a line already has `mood` and `whisper` in `src/types.ts`, but `src/voice.ts` does not send them to the voice. So: send them, add them to the cache key, write one function for the new voice in `voice/tts.py`, and give every person in the box one fixed voice. Make two or three takes of each line and keep the clearest one.

### 4c. VoiceStudio, tested on 31 December 2026

**Asked by the user:** is [VoiceStudio](https://github.com/debpalash/VoiceStudio) like ElevenLabs, and can we use it?

**Short answer:** no need to install it. It is an app (AGPL-3.0, about 10 GB with its parts) that runs voice models of others. Its main voice is not allowed in videos that earn. Listen: `../../test-samples/voicestudio-test.html`.

| Voice inside with Hindi | Licence | On the office PC |
|---|---|---|
| OmniVoice, the main voice | weights [CC BY-NC](https://huggingface.co/k2-fsa/OmniVoice): **not for videos that earn** | small version Q4 on the processor, 16 steps, 3 threads: lines of 4 to 10 seconds took 130 to 286 seconds, 1 GB of memory |
| [Supertonic 3](https://huggingface.co/Supertone/supertonic-3) | OpenRAIL-M: allowed, but it must be said that the voice is made by a machine (Attachment A, e) | 0.4 GB, lines of 5 to 10 seconds took 2 to 8 seconds. Ready voices (7 in the app), no copy of a voice, no setting for feelings, only `<laugh>`, `<breath>`, `<sigh>` |
| VoxCPM2 | Apache 2.0 | tested on 28 December (4b), weak |

The other voices inside have no Hindi, are not allowed in videos that earn, or need a graphics card.

**Feelings in OmniVoice:** no word like "sad" or "angry". Its own words are only sex, age, pitch, accent and whisper, plus marks like `[laughter]` and `[sigh]`. It copies the feeling of a short example clip (3 to 10 seconds). Our test used made-up Libra voices as examples.

**Letters that Whisper small heard wrong, average of the same six lines:** Supertonic 7.5 %, ElevenLabs 12 % (five lines), OmniVoice 13 %, Libra 14 %. One try for each line.

**Tone of the same sentence in OmniVoice (measured, not heard):** happy is much higher (324 Hz, normal 153 Hz), sad is slower and flatter, angry moves more, whisper has as much normal voice as the normal line (66 % and 67 %), so it is no real whisper.

**Also good to know:** the app puts a hidden mark into every sound, and its statistics are off until the user allows them. Its page says that ONNX Runtime on Linux and Mac reports usage to Microsoft unless `ORT_DISABLE_TELEMETRY=1` is set. Libra uses ONNX Runtime too; not checked in our engine.

**Its Claude skill** (`skills/voicestudio/SKILL.md`) only tells Claude how to control the running app. It has no voices, so it was not added. Tested version of the repo: `421507c`.

## 5. YouTube

*Read* on YouTube's own [monetization page](https://support.google.com/youtube/answer/1311392). These do not earn:

- videos that look made with a template or feel the same after a few of them
- "characters are put in the same situation over and over again with the same outcome"
- slideshows and templated storylines
- AI content from generic templates without the creator's own ideas

So one look for the channel is good. One story again and again is dangerous. Animated, unrealistic video needs [no AI label](https://support.google.com/youtube/answer/14328491).

For the first seconds of a Short there are many numbers on blogs, but we found none from YouTube, so we do not use them. What they agree on: start inside the action, no greeting, show the payoff early.

## 6. Other projects we looked at

| Project | Good at | For us |
|---|---|---|
| [CharAI](https://github.com/riponcm/CharAI) (Apache-2.0) | walking, hugging, talking, 132 free people, written as a Claude skill | Learn the method: a person is described once, feet stay planted, hair follows. Do not use its people: everybody can have them |
| [code-cartoon](https://github.com/famfamfam/code-cartoon) (MIT) | pencil, chalk, print styles, strict self-check before showing the user | We took the idea of looking at strips and crops |
| [ClaudeAnimationBase](https://github.com/JohnHeibel/ClaudeAnimationBase) (MIT) | one character with 31 acted emotions | Idea: a sheet of acted feelings for every main person |
| [functional-emotions-video](https://github.com/ledbetterljoshua/functional-emotions-video) (MIT) | real brush-stroke painting, short shots, always moving | Needs a strong graphics chip. Its author first got a "too still" result and fixed it with shorter shots |
| [animation-styles](https://github.com/deenukhan/animation-styles) (MIT) | 39 looks for one small film | Ideas for title pictures |

Nothing was copied or installed. Only pages, guides and sample pictures were read.

## 6b. A Short with 16.7 million views, made with AI video

Checked on 25 December 2026 from its page, preview pictures and public comments. Not played, no sound heard.

[Hanuman, a bridge and a pebble](https://youtube.com/shorts/G9QbTleckSY) by Jimmy the Saul: 30 seconds, published 22 December (Indian time), 16.7 million views, 281,000 likes. The channel has 35 Shorts and 19,700 subscribers.

- **Picture:** 2D anime look, made by an AI video model. The [creator's Short of 15 December](https://youtube.com/shorts/RRpiYxj4cbg) says "Animated with Seedance 2.5. Voices, music, and sound effects created with @ElevenCreative MCP". This Short does not name its tools, but it has the same look.
- **A typical AI mistake:** the squirrel already has its stripes at about 6 s and 18 s, before Rama gives them at about 20 s.
- **Form:** a wide picture in a square 1080 x 1080 video with black bars, one title line on top all the time, small captions. No narrator. The characters speak a few short English lines.
- **Story:** one small, old legend. Problem in the first second ("wait, that stone is loose"), 7 shots, one act of kindness, a magic moment, then a joke at the end (Hanuman wants stripes too).
- **Cost:** the creator's own [template](https://elevenlabs.io/app/templates/0qkAotV3Y7ouUoP9L7Qb) makes such a film from one sentence for about 85,000 ElevenLabs credits. At [their prices](https://elevenlabs.io/pricing) that is about $14 to $15.50 for each try.

**What the channel's numbers show**

| What they made | Views |
|---|---|
| Badger and dragon cartoons, more than 15 Shorts | about 1,000 to 8,000 each |
| Science facts | about 9,000 to 26,000 |
| "What if Hanuman ate the Sun", coded in three.js, voice from ElevenLabs | 36,000 |
| Hanuman legends as AI anime, first four | 67,000 to 2.2 million |
| The same kind, a few days later | up to 16.7 million |

Opinion: a loved character, a small true legend and a strong feeling did more than the tool, because the early cartoons with other stories stayed small. But the anime picture is also much better than code can do today. One channel is not proof.

**Risk of this way:** everybody can use the same template, and YouTube does not pay for videos that look made from one.

**For us:** code stays free and fully ours. AI video for the 1 or 2 most emotional shots is possible later, if the user agrees to the cost.

## 6c. The "Claude Video Editor Vault" list (26 December 2026)

A public Notion page from an Instagram reel with 15 GitHub links. Read on GitHub, nothing was installed.

| Repo | What it is for | For us |
|---|---|---|
| yt-dlp | downloads videos | No. Other people's videos are not ours |
| openai/whisper | speech to text | We already have faster-whisper |
| kajisho5/ffmpeg-skill (MIT), ychoi-kr/claude-ffmpeg-skill (MIT) | cutting and captions of filmed video | No, the engine does its own cutting and captions |
| kurbaitaev/ghost-editor (MIT) | talking-head reels, Mac first | No |
| AgriciDaniel/claude-shorts (MIT) | cuts long videos into Shorts, needs WSL on Windows | Maybe later, when we have long films |
| CloudAI-X/threejs-skills (MIT), Three.js-Claude-Skill-Package (MIT) | 3D web pages | Only if we ever do 3D |
| iart-ai/motion-skills (MIT), Barty-Bart/motion-graphics (MIT) | charts, product films | No. Barty-Bart has free CC0 sound effects, useful later |
| mattypark/Motion-graphics-skill | motion graphics | No licence, and its install line points to another account that is gone. Do not install |
| LPengYang/MotionClone = Bujiazi/MotionClone | research code for AI video, old (2024) | No. Needs a strong graphics card, no licence. One project listed twice |
| heygen-com/hyperframes (Apache-2.0) | turns web pages into video | No, we have our own drawing code |
| zhuyansen/awesome-claude-video-skills | list of 750 repos (its short description still says 180) with a "Stories & animation" part | **Yes, to find ideas** |

From that last list, the ones near our ink style:

| Repo | Why |
|---|---|
| [celshorts](https://github.com/BaselAshraf81/celshorts) (MIT, small and new, marked CAUTION in the list) | ink cartoon Shorts drawn by code: few locked colours, two-tone light, big caricature faces, detail shots between faces |
| [claude-animation-skill](https://github.com/buildwithhanif/claude-animation-skill) (MIT) | hand-drawn detail: base, then texture, then edge on every surface. Node and FFmpeg only, no graphics card |
| [toon-pov](https://github.com/haiderfarooq3/toon-pov) (MIT) | hands that really hold things, many insert shots of objects |
| [cartoon-shorts-kit](https://github.com/WinkLore/cartoon-shorts-kit) (MIT) | flat people in a 3D world, a check that hands and feet really touch. Heavy for the home laptop |

A test by the list's author: 16 of these skills and Claude with no skill made the same short promo, and all passed the same checks. So a skill alone does not make a video good. Style, drawing and story do.

## 6d. Inside awesome-claude-video-skills (26 December 2026)

Read on GitHub, nothing was installed. It is a list of links, updated all the time: 750 projects in 10 groups, 55 of them under "Stories & animation". The safety grade comes from an automatic check of each project, so read the code before using any of it. A search for "Hindi" and "India" found one project, and that one edits filmed video.

| Project | Licence | What we can learn |
|---|---|---|
| [ClaudeAnimationBase](https://github.com/JohnHeibel/ClaudeAnimationBase) | MIT | acting: 31 emotions shown with the whole body, and a written guide with rules for movement. Do not use its character. Its watercolour is slow without a graphics card |
| [stick-figure-film-skill](https://github.com/lauroguedes/stick-figure-film-skill) | MIT | movement: parts that follow later, stretched frames in fast moves, real jumps, hands that stay on what they hold, and a check for joints that jump or go through the floor |
| [cinecode](https://github.com/zakariaf/cinecode) | MIT | works like our engine (script file, check, voice, stills, video). Its automatic check finds heads cut by the edge, captions over faces, floating feet and jump cuts. It writes down each spoken line and tries again if a word is wrong. Voice is Gemini, needs a key |
| [screenwriting-skills](https://github.com/jtydhr88/screenwriting-skills) | MIT | 27 skills for writing stories and dialogue. The text is Chinese |

Two results from others that agree with our plan: in the list's own test, Claude without any skill made a film that passed the same checks as 16 skills. And the author of [make-the-film](https://github.com/JamesDimachkie/make-the-film) saw starter code copy itself into all 10 films that used it. So we learn methods and write our own code.

**Done on 26 December 2026:** we read the guides of the first three and built our own version of the ideas: acting with the whole body, prepare and settle, parts that follow later, and an automatic picture check. Details: [ENGINE-PLAN.md](ENGINE-PLAN.md), part 13d. Not taken: stretched frames in fast moves, real jumps, writing down each spoken line and trying again.

## 6e. AI video for the pictures of all channels (30 December 2026)

**Closed: the user wants no AI video, free or paid** (30 December, 11:57). The way with only our own code is in 6g.

The user calls the drawing of all three channels "very very bad" and wants pictures that look animated by hand. *Read* today, nothing was tested, bought or connected. Prices change often: look again before paying.

**The way we suggest:** shot list → one picture for each shot, made with a fixed picture sheet of every person → an AI model makes it move (3 to 8 seconds) → check, make bad ones again → our engine adds timing, voice, Hindi text, sound, music, map and cards. The engine can also show the clips with 12 pictures per second, so that they look drawn by hand ([tip from a seller](https://www.screenweaver.ai/blog/best-ai-video-model-anime), not tested by us). Hindi text never comes from the AI model.

| Model on fal.ai, 720p or 768p | Price for one second | Good to know |
|---|---|---|
| [MiniMax H3](https://fal.ai/models/minimax/h3/image-to-video) | $0.06 | start and end picture; an own [lip sync form](https://fal.ai/models/minimax/h3-max/lip-sync/image-to-video) takes our voice file, $0.08 |
| [Wan 3.0](https://fal.ai/models/alibaba/wan-3.0/image-to-video) | $0.10 | start and end picture |
| [Kling 4.0](https://fal.ai/models/kling/v4/image-to-video) | $0.157 | 3 to 30 seconds |
| [Seedance 2.5](https://fal.ai/models/bytedance/seedance-2.5/us/reference-to-video) | $0.473 | up to 30 pictures of the people as reference; often named best for anime, but by sellers |

- **Connection:** fal.ai has an [official connection for Claude Code](https://github.com/fal-ai/fal-mcp): sign in once in the browser, no key, pay from credits that are bought before. It fits rule 11. It has a tool that tells the price first. The smallest amount and free credits are not on their pages.
- **Calculated costs** (at ₹93.5 for a dollar, without tax): a 10-minute film with 6 minutes of AI clips $24 (H3, every clip good at once) to $82 (Wan, every clip made twice). With Kling twice $123, with Seedance 2.5 twice $350. A Short of 40 seconds $3 to $9. First test, 3 scenes of 10 seconds: $15.
- **Why not the ElevenLabs credits:** they can make video too, but a template Short there takes about 85,000 credits, and ours are for the voices.
- **Quality:** a [ranking by blind votes](https://artificialanalysis.ai/video/leaderboard/image-to-video) puts Kling 4.5, Seedance 2.6 and PixVerse V7 on top. It is not about cartoons. We found no neutral test for hand-drawn or clay looks, so our own test decides.
- **Weak points that others name:** people change from clip to clip, the style slides from 2D to 3D, hands, small text. Nobody says how many clips must be thrown away.
- **One real number:** a 21-minute anime episode cost its makers [about $1,850](https://www.screenweaver.ai/blog/best-ai-video-model-anime), about $88 for a minute, with expensive models.
- **Rights:** fal.ai marks these models "Commercial use". Its terms do not say clearly who owns the clips. Read the terms of the chosen model before the first upload.
- **YouTube:** AI video is not forbidden. [No money for videos that feel made from a pattern](https://support.google.com/youtube/answer/1311392).
- **Not chosen:** Blender (free, but no graphics card in either PC, and Claude would have to animate every movement), Google Flow (Google AI Pro ₹1,950 a month, clips by hand on a page; the free Jio offer closed on 29 October 2026).

## 6f. The free way: open AI models (30 December 2026)

**Tested and rejected by the user the same day:** AI video costs money or time. See 6g.

**Tested, ₹0, without an account:** three pictures and three clips for the three channels, `test-samples/free-ai-look/`. The texts of the scenes were our own, no private data was sent.

| Step | Model | Licence | Tool we called | Result |
|---|---|---|---|---|
| Picture 1280 x 720 | [Z-Image-Turbo](https://huggingface.co/Tongyi-MAI/Z-Image-Turbo) | Apache 2.0 | [mrfakename/Z-Image-Turbo](https://huggingface.co/spaces/mrfakename/Z-Image-Turbo) | 6 to 8 seconds, once 60 with waiting. Very good look, small mistakes ("torch" became a burning torch: write "flashlight") |
| Movement 832 x 480, 16 pictures a second | [Wan 2.2 I2V 14B](https://huggingface.co/Wan-AI/Wan2.2-I2V-A14B), 6 steps | Apache 2.0 | [zerogpu-aoti/wan2-2-fp8da-aoti-faster](https://huggingface.co/spaces/zerogpu-aoti/wan2-2-fp8da-aoti-faster) | 4 to 5 seconds of film in 46 to 57 seconds of waiting. Faces, hands and clothes stay stable in the clip. The flame goes through the guard's head when he turns |
| Same person in a new scene | [Qwen-Image-Edit-2511](https://huggingface.co/Qwen/Qwen-Image-Edit-2511) | Apache 2.0 | three public tools | **not tested:** all three calls were refused, probably because the free minutes were used up |

- **How to call them:** a normal web request to `https://<tool>.hf.space/gradio_api/call/<name>`, [described by Hugging Face](https://huggingface.co/docs/hub/spaces-api-endpoints). No program was installed.
- **Free minutes each day** ([ZeroGPU](https://huggingface.co/docs/hub/spaces-zerogpu)): 2 without an account, 5 with a free account, 40 with PRO ($9 a month, about ₹840). Three clips fitted into the 2 minutes, so a free account makes about 7 clips a day, PRO about 60. A free account that is older than 30 days may run two own tools there.
- **Calculated:** a 10-minute film with 6 minutes of AI clips needs about 100 clips (every third one again): 2 weeks free, 2 days with PRO. A Short: 2 days free.
- **Second free place, not tested:** [Modal](https://modal.com/pricing) gives $30 of computer time every month, by estimate some hundred clips. It needs a payment card, and it charges the card above $30 when no limit is set. Only with the user's yes.
- **Not allowed for us:** Kaggle. Its terms are quoted as "personal, non-commercial use" ([forum](https://www.kaggle.com/discussions/general/272074)), and our channels shall earn. The page of the terms itself could not be read.
- **By hand, not tested:** Google Flow gives 50 credits a day, about 5 short clips.
- **Proof that the way works for Hindi horror:** [Arbaz Siddiqui](https://www.arbazsiddiqui.me/horror/) makes fully animated films with the same models: one picture sheet for each person, 25 shots, enlarged at the end, by the maker's own words under $1 for a film of a few minutes on rented computers.
- **Other open models for later:** MiniMax H3 (own licence, India is allowed, "MiniMax H3" must be named, up to 9 pictures of the people, takes a sound file), HunyuanVideo 1.5, LTX 2.3.
- **To solve, in this order:** the same person in every scene, enlarging 480p to 1080p, lips that follow our voice, a shot list that needs few clips and uses good ones again.
- **The rights:** the licences of the two models allow commercial use. The terms of Hugging Face say nothing about videos made with its tools.

## 6g. Only our own code, with recorded movement (30 December 2026)

**The user, 11:57: "we dont want ai generated video … we can only video by script code and engine".** Test film: [before-and-now.mp4](../../test-samples/code-look/before-and-now.mp4), 23 seconds with sound, first the old horror scene, then the same moment in the new way. The code is beside it in `source/`. **The user said yes for the horror channel on the same day. It is built into the engine now: [ENGINE-PLAN.md](ENGINE-PLAN.md), section 13l.**

**Why the old pictures look bad** (checked in the code and in the frames):

1. Most actions in `library/clay/acts.ts` are one still pose with a little breathing. The person slides into it and stays there. The guard in Raaz Ka Naksha does the same.
2. People are put together from simple shapes, with thin bodies and arms.
3. `film.json` mostly says who speaks, and rarely what people do.

**Measured with an own script** (8 pictures a second, movement of the camera taken out). Quiet = less than 3% of the picture changes:

| Film | Quiet moments | Middle value of the change |
|---|---|---|
| Old horror sample `kori-mitti` | 77% | 1.3% |
| Old what-if sample `pehla-cup` | 74% | 1.4% |
| Map sample of Raaz Ka Naksha | 31% | 5.0% |
| Free AI clips (6f) | 16 to 60% | 2.0 to 10.1% |
| **New code test** | **16%** | **7.4%** |

**How the new way works:**

- **Movement:** the joints come from recordings of a real person. Our code draws body, clothes and face around these joints: ink line, flat colour, a dark side, a lit edge. People change 12 times a second and the camera 24 times, so it looks drawn by hand.
- **Places:** painted once with thousands of brush strokes, in layers that move against each other.
- **Light:** a small map of the light is multiplied over the picture. The lamp throws the shadow of the person on the wall. Cloth, lamp, leaves and fog have their own simple movement.
- **Size:** six files, about 380 long lines. From the first line of code to the finished film: 25 minutes.

**Speed on the office PC:** 394 pictures in full HD in 168 seconds, three processes, other programs were running. A 10-minute film (14,400 pictures) needs about 1 hour 45 minutes (calculated). The home laptop is not measured.

**The recordings:** 2,435 of them in the motion database of Carnegie Mellon University, [BVH version on GitHub](https://github.com/una-dinosauria/cmu-mocap). The terms file there quotes the university: "This data is free for use in research and commercial projects worldwide", with a text of thanks (it is in `test-samples/code-look/source/README.md`). Others describe the terms with other words ([1](https://www.roboticscenter.ai/datasets/cmu-mocap/), [2](https://data.4tu.nl/datasets/0448aab2-3332-449f-a8e2-d208cb58c7df)). The page of the university did not open from the office. **Read https://mocap.cs.cmu.edu before the first upload.**

**Useful numbers in the list:** old man 137_30 to 137_33, normal walk 137_29, careful walk 77_28, look around with flashlight 77_05, careful run 77_10, scared 79_73 and 142_16, crying 79_72, laughing 79_70, sad 79_71, very happy 79_69, phone 79_36, drinking 79_38 and 79_41, sweeping 79_55, buying 79_16, brushing teeth 79_81, holding a baby 79_89, driving 79_76, zombie 104_41 and 120_22.

**Not tested in that film:** talking mouths, day light, two people together, a voice, a long film, Windows.

**The new measure in the engine** (`src/moving.ts`, 8 small grey pictures a second, the step of the camera taken out). Still = nearly nothing moves:

| Film | Still | Usual movement | Pauses of 2 seconds and more |
|---|---|---|---|
| Old horror sample `kori-mitti` | 47% | 1.1% | 2 |
| What-if sample `pehla-cup` | 35% | 1.3% | 1 |
| Map sample `500-gawah` | 4% | 5.1% | none |
| Test film of the new look (`watchman.mp4`) | 8% | 6.7% | none |
| **New horror sample from the engine (`kori-mitti-paint`)** | **17%** | **4.8%** | **none** |

**After the user's yes, in this order** (1, 2, 4 and 5 are done for Mitti Ke Putle, 3 in a simple form, 6 only for Mitti Ke Putle, 7 is open):

1. The look becomes an own drawing style in `src/drawing.ts`, beside `map`, `clay` and `toon`.
2. A library of actions made from recordings: walk, sit, run, look around, talk, be scared, cry, laugh, phone, drink.
3. Mouths that follow the voice.
4. Script: every line says what each person does. `check` complains when it is missing.
5. A check that measures the movement of every shot and names the quiet ones.
6. Guide and sample pictures in the skill of each channel. Mitti Ke Putle first. Raaz Ka Naksha keeps its map for clues and routes and gets this look for scenes with people. Kal Subah Se gets bright morning colours.
7. One minute with voice, then the next yes of the user.

## 7. The plan

| Step | Work | Finished when |
|---|---|---|
| 1 | The user picks the style: 1 painted, 2 ink comic, 3 miniature | **done 26 December:** ink comic, next to the old style |
| 2 | One page story, then a shot plan | **done:** "कल की चिट्ठी" (`videos/stories/my-film`), 2 minutes instead of 1 |
| 3 | New drawing kit, with only the people and places of this story | **built** in `library/ink/`, all characters, 5 places. The user has not judged it yet |
| 4 | Movement, close-ups, captions in the safe box | **captions and close-ups done.** **Movement done:** whole body acting, own walks, talking hands, soft looks. The user has not judged it yet |
| 5 | Voice test, one line in 3 ways | the user picks a voice |
| 6 | The first real Short, about 45 to 60 seconds | the user watches it and approves |
| 7 | More people, places and stories, only when a story needs them | goes on |

Not needed now: Blender or 3D, AI video, a new framework (Remotion and others), a new computer.

## 8. Still not known

- If the ink style becomes the normal style of the channel.
- How the voices sound to the user, and how much feeling Sarvam has in a story.
- How viewers react. No research can answer this, only real uploads.
- If the new skill works well in a fresh chat. It was checked for correct form and its tool was tested, but no other chat has used it yet.
