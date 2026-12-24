# YouTube animation project: summary and full chat

Saved on 23 December 2026 from a Claude Code chat. This file has two parts:

- **Part 1:** short summary of where the project stands.
- **Part 2:** the chat itself, with every project question and its answer.

**Update 24 December 2026:** the user chose the engine options and Hindi. The current plan is in `ENGINE-PLAN.md`. Where it differs from this file, `ENGINE-PLAN.md` wins.

**For Claude on the new computer:** read this whole file first. Part 1 is the current state. If Part 2 says something different, follow Part 1. Then continue from "Where we are now". Do not start building until the user says yes.

---

# Part 1: Summary

## 1. Where we are now

**Goal:** the user wants a system (the "engine") that makes animated story videos for YouTube. It should:

- be easy to customize
- get better day by day, and learn from feedback and results
- make every video different: story, characters, place and voice
- follow YouTube's rules, so the channel can earn money

**Done:** a 10-second vertical test Short called "Never Locked". It is finished and plays without errors.

**Not started:** the engine. No engine code exists yet.

**Waiting for the user:**

1. A yes to build the first version: the engine, 2 new characters, 2 new places, a voice test and one new video. This was the last question asked. The user has not answered it yet.
2. Their opinion of the test Short. They have not said if the quality is good enough.

**Not known yet:**

- Does the user already have a YouTube channel?
- Which language should the voice speak?
- Will the user edit code, or only settings and stories?

## 2. Advice so far

| Topic | Advice | User's view |
|---|---|---|
| Languages | JS (TypeScript) for drawing and the main command. Python for voice, word timing and YouTube numbers. They share only files. | Wants both, each where it is better |
| Video types | Wide films of about 3 minutes or longer to earn money. Vertical Shorts to bring new viewers. | Not confirmed |
| Variety | New story, characters, place, colors, voice and music each time. Keep the drawing style the same. | Wants every video different |
| Learning | Save lessons and numbers, and use them in the next video. No training of an AI model. | Wants the script to learn by itself |
| Safety | Story check before render. User approves each video before upload. | Not confirmed |

## 3. Engine plan

```
engine/      camera, light, rendering (changes rarely)
library/     characters, rooms, actions (grows over time)
settings/    colors, fonts, speed, voice (user changes freely)
stories/     one file per video
lessons.md   rules it learned
results/     YouTube numbers
tests/       checks that old videos still render correctly
```

**How one video is made**

1. The user gives an idea. Claude reads `lessons.md` and writes a story file (example in Part 2, question 5).
2. The story check compares it with old stories and looks for risky topics.
3. JS sends the text to Python. Python saves `voice.wav` and `timing.json` (example in Part 2, question 8).
4. JS draws every frame, using the word times.
5. FFmpeg joins picture and sound into an mp4.
6. Automatic checks look for cut-off text, late sound and wrong loudness.
7. The user approves and uploads.

**How it learns**

- From its own checks, on every render.
- From the user's feedback, saved as rules for every next video.
- From YouTube numbers. YouTube gives [100 points per video](https://developers.google.com/youtube/analytics/dimensions) that show where people stop watching. Wait for about 20 to 30 videos before trusting patterns (a rough guess).

**Rules for changes:** the script may change lessons and settings by itself. Code changes must pass tests and get the user's OK. Keep every old version in git. There is no git repository yet, so create one when building starts.

**Build order**

1. Engine, library, settings and basic tests, with one new video as proof. Support both wide and vertical sizes from the start.
2. Voice. Kokoro (free) is the first tool to test. It has not been tested yet. The first version should already include a small voice test.
3. Automatic checks and the lessons file.
4. YouTube numbers, once the channel has videos.

## 4. YouTube earning rules

Checked on official YouTube pages on 23 December 2026. Check them again before relying on them.

| To join and earn from ads | Until 31 January 2027 | From 1 February 2027 |
|---|---|---|
| Subscribers | 1,000 | 1,000 |
| **Plus one of these:** | | |
| Long-video watch hours in 1 year | 4,000 | 8,000 |
| Shorts views in 90 days | 10 million | 20 million |

- Two different Shorts limits apply from 1 February 2027. **To join** through Shorts, a channel needs 20 million views in 90 days. **To keep earning from Shorts after joining**, it needs 10 million views in the last 90 days, checked every month. Money from long videos does not depend on the second limit.
- Lower step: 500 subscribers, plus 3,000 watch hours in a year or 3 million Shorts views in 90 days. This allows earning from fans, but not from ads.
- Square or vertical videos up to 3 minutes count as Shorts. Wide videos count as long videos.
- Allowed: original stories and characters, also when made with code or AI tools.
- Not allowed: the same story template again and again, mass-made look-alike videos, copied content, and AI "experts" on health, money, law or politics.
- Cartoon videos do not need an AI label.
- Nobody can promise monetization. YouTube reviews the whole channel and decides.

Official pages: [how to join](https://support.google.com/youtube/answer/72851?hl=en), [2027 changes](https://support.google.com/youtube/answer/12843009?hl=en), [monetization policies](https://support.google.com/youtube/answer/1311392?hl=en), [what counts as a Short](https://support.google.com/youtube/answer/15424877?hl=en), [ad-friendly rules](https://support.google.com/youtube/answer/6162278?hl=en), [AI label rules](https://support.google.com/youtube/answer/14328491?hl=en)

## 5. Reference channel

Numbers are from 23 December 2026.

- **Film:** ["She's Not Coming Back."](https://youtu.be/4UVfDJT3hRk) by Day One Films, 3:01 long, published 17 December 2026, about 17,600 views.
- **Channel:** [@dayonefilmsofficial](https://www.youtube.com/@dayonefilmsofficial), about 128,000 subscribers, 32 videos, started 27 September 2026, based in Sweden.
- **Biggest films:** DISCIPLINE (7.6 million views), Lust Is Killing You (3.6 million), DOPAMINE (703,000). Recent films mostly get 17,000 to 66,000 views.
- **Made with:** Motionbase (motionbase.dev), a tool that plugs into AI coding agents. It is free with a watermark, or $19 a month. Its terms name Remotion and FFmpeg.
- **Creator:** says they use AI tools, and sells a course on Skool for $29 a month.
- **Careful:** "made with Motionbase" may also be an ad. Channel and company are both in Sweden, and the two biggest films are older than Motionbase's web address (18 November 2026).
- **Not confirmed:** voiceover, music source, AI model and thumbnail tool.

Do not copy their stories or characters. Keep everything original.

## 6. The test Short: `never-locked/`

| File | What it does |
|---|---|
| `never-locked.mp4` | Finished video: 1080x1920, 30 fps, 10 seconds |
| `timeline.js` | Timing of every event |
| `scene.js` | All drawing: room, door, man, cat, light, text |
| `audio.js` | Makes all music and sound effects |
| `render.js` | Runs everything and joins it with FFmpeg |
| `assets/` | Fraunces font and its free licence |
| `package.json`, `package-lock.json` | List the one library it needs, for `npm install` |

- **Story:** a man waits 2,190 days at a door, then a cat pushes it open. "It was never locked." The doormat says WELCOME the whole time, and the ending flows into the first frame.
- **Render:** `npm run render` takes about 30 seconds on a 4-core computer.
- **Checked:** 300 frames, no errors, loudness -14.1 LUFS. Door slam, knocks and the cat's tap are within 10 ms of the picture. The chord when the door opens is about 35 ms late.
- **Not checked:** Claude could only measure the sound, not hear it.
- **Not reusable yet:** about 198 colors and all story text are inside the drawing code. Split these out first when building the engine.
- **Speed test, one sample frame:** JS 69 ms, Python 82 ms, nearly the same picture.

## 7. Setup on a new computer

1. Copy the `YouT` folder from the old computer, for example with a USB drive. Skip `never-locked/node_modules`, because it holds the Linux version of the drawing library. Step 3 downloads the right version for the new computer.
2. Install Node.js 22 or newer, and FFmpeg. Python 3.10 or newer is needed later for voice.
3. Open a terminal in `never-locked` and run `npm install`, then `npm run render`.

These steps were tested in a fresh folder on Ubuntu 22.04 with Node.js 22.14 and FFmpeg 4.4.2, and gave the same video. The drawing library also has Windows and Mac versions, but the project has not been tested there. The old computer has 4 cores and no NVIDIA graphics card, so big AI video models cannot run on it.

## 8. How to answer the user

- Use short, simple English.
- Give the answer first, then the reason.
- Say clearly what is not sure. Do not promise views or money.

---

# Part 2: Full chat

These are the user's exact questions and Claude's exact answers from 23 December 2026. Left out: the first greeting and the technical steps between answers. Two small changes: the video's folder path is shortened, and a tracking code is removed from the YouTube link.

All prices, views and rules are from that day. The project note mentioned in question 3 exists only on the old computer, but everything important from it is in Part 1.

## Question 1

**User:**

> now look i want to analysis from you something big on that i will start working on that i want RND for that searchinf google and other tool
> https://youtu.be/4UVfDJT3hRk
>
> can you able to check this video first tell me that

**Claude:**

Yes, I can check it. Picture: yes. Sound: no.

**Video:** "She's Not Coming Back." by Day One Films. 3:01 animated short, published 17 Dec 2026, 17,633 views, 285 likes.

**What I saw** (one small frame every 2 seconds, start to end, plus thumbnail and description):
- **Story:** Girl leaves, guy keeps holding red rope for 94 days. Ignores food, school, gym, little brother. Pulls rope in, finds she let go on day one. He lets go, relapses once, then goes back to little brother. Last line: "Hold on to who stayed."
- **Style:** Simple 2D characters, dark backgrounds, red as main color. Short on-screen text and day counter ("DAYS HOLDING ON", then "DAYS FREE") carry story.
- **Tool:** Creator says film made with Motionbase (motionbase.dev). End screen promotes it too.

**What I can't get:**
- **Voice, music, sound effects:** YouTube lists auto captions, but file came back empty. If spoken words matter, open video, click "Show transcript", paste here.
- **Motion quality:** Still frames don't show how smooth animation is.

For R&D, I also have web search and can read public pages.

What should I research: starting a channel with films like this, building a tool like Motionbase, or something else?

---

## Question 2

**User:**

> now check it make with ai visual or voiceover or anything or use animation or use any script what is this videos use for generation ?

**Claude:**

**Yes, it's made with AI, but almost certainly not with AI video clips like Veo or Sora.** It looks like 2D animation drawn by code, with AI writing that code.

**Proof**
- **Film's description:** "I made this film with Motionbase." Motionbase plugs into AI agent (Claude Code, Codex, Cursor), which writes script and animation. Video then renders on your own computer.
- **Creator's reply on another film:** "Yeah, I use AI tools for these."
- **Creator's course page:** "My exact AI workflow" and "No drawing. No animation skills. No team."
- **Motionbase templates:** One is stick figure with big day counter, "fully animated in code, no footage."

| Part | What it uses | How sure |
|---|---|---|
| Animation | AI-written code, through Motionbase | Very likely. Same characters and rooms repeat without changing shape |
| Story script | Probably AI-assisted; Motionbase covers idea, script, storyboard | Not stated for this film |
| Voiceover | Unknown | YouTube made auto captions, so speech or singing likely exists. I can't hear it |
| Music, sound effects | Maybe Motionbase's sound library (paid plan) | Not confirmed |
| Thumbnail | Probably AI image generator | My guess: far more detailed than film itself |

Exact AI model isn't public.

**Careful: "made with Motionbase" is also an ad.** Motionbase says every film on channel uses it. But two biggest hits (7.6M and 3.6M views) went up 27 Sep and 18 Oct 2026, and its web address was only registered 18 Nov. Channel and company are both in Sweden, so may be same people. Buying tool won't guarantee those views.

**Cost:** Motionbase is free with watermark, or $19/month, plus your own AI agent. You already have Claude Code, and this computer has Node and FFmpeg, so you can test this style without paying.

Sources: [film](https://www.youtube.com/watch?v=4UVfDJT3hRk), [channel](https://www.youtube.com/@dayonefilmsofficial), [creator's reply](https://www.youtube.com/watch?v=80Xk-RqnDJA), [course page](https://www.skool.com/dayonefilms), [Motionbase](https://www.motionbase.dev/), [templates](https://www.motionbase.dev/templates), [pricing](https://www.motionbase.dev/pricing), [terms](https://www.motionbase.dev/terms)

Want me to make a 10-second test scene in this style in your YouT folder, using only free tools?

---

## Question 3

**User:**

> yes make the 10-second test scene perfect unique short type

**Claude:**

**10-second Short is done: "Never Locked."** I checked frames across whole film, but I can't hear audio, so watch it with sound on.

`YouT/never-locked/never-locked.mp4`

**Story**
1. Door slams. "DAY 1. He waited for it to open." He knocks three times, nothing happens.
2. Days race to 2,190. Beard grows, tally marks fill wall, cobweb forms.
3. Orange cat walks past him and pushes door with its paws. It opens.
4. "It was never locked."

**Made for Shorts**
- Doormat says WELCOME whole time. Small detail for people to spot and comment on.
- Ending light flows into first frame, so it loops.
- Text sits high, away from Shorts buttons.

**How it's made**
- Every frame is drawn by code I wrote, with free tools only. No AI video clips, no Motionbase.
- Music and sound effects are also made by code, with no samples or licensed music.
- Story and characters are original, not copied from Day One Films.

**Checked**
- Vertical 1080x1920, 30 fps, 10 seconds, plays without errors.
- Knocks, door slam and cat's tap match picture within about 10 milliseconds.
- Volume is close to YouTube's normal level.

No voiceover: story works through text and sound. I can add one later, but it needs a voice tool or your own recording.

To change anything (text, colors, timing, ending), tell me. Full re-render takes about 30 seconds. I also saved a short note about this project, so next session remembers it.

After you watch it with sound: is this quality good enough to build your big project on, or what feels off?

---

## Question 4

**User:**

> why you wrote the js code for generate ?

**Claude:**

I have no tool here that makes video directly. But I can write code, and code can draw. The JS draws 300 pictures, then FFmpeg joins them with sound into a 10-second mp4.

**Why code fits this job**
- **Free:** no paid AI video tool, no watermark.
- **Close to your reference video's method:** its description says it was made with Motionbase. Motionbase plugs into AI coding agents, and its terms name Remotion, a tool that makes video from JavaScript code.
- **Character stays same:** AI video clips often change face or clothes between shots.
- **Easy to change:** edit text, color or timing, then re-render in about 30 seconds.

**Why JavaScript:** Node.js was already on your computer, and it has a fast, free drawing library. Python could do it too.

**Limits:** this method suits flat cartoon style, not realistic video. Each new scene also needs new code, which I write. For a realistic look, you need a separate AI video tool, usually paid.

To upload, you only need `never-locked.mp4`. Keep the code files only if you want changes later.

---

## Question 5

**User:**

> does we do better video generation with this js or we can do with paything script what type we can follow  for script automatic video generation ?

**Claude:**

**Use JS for drawing, plus a small Python part for voice.** I read "paything" as Python.

I drew the same frame both ways on your computer. JS took 69 ms, Python 82 ms, and the pictures look nearly the same. So language doesn't make video better. Story, drawing, movement and sound do.

**Types of automatic video script**

| Type | Language | Cost | Fit for you |
|---|---|---|---|
| Code-drawn story film (what we made) | JS | Free | **Best:** closest to your reference video |
| Stock clips + voice + captions (MoneyPrinterTurbo) | Python | Free tool, may need API keys | Fast, but easily looks generic |
| AI video model (Google Veo 3.1) | Either | 60 seconds at 1080p: about $4.80 to $24 per try | Only for special realistic shots |
| Math and diagrams (Manim) | Python | Free | Only for teaching videos |

**What I recommend: one engine, plus one story file per video**
1. You give the idea, I write the story file.
2. Python makes the voice with Kokoro. It's free and should run without a graphics card, but I haven't tested it here.
3. JS draws scenes from ready-made characters, rooms and actions.
4. FFmpeg joins picture and sound into an mp4.

A story file could look like this:

```json
{
  "title": "Never Locked",
  "scenes": [
    { "seconds": 3, "place": "dark room", "who": "man", "does": "knock", "text": "He waited for it to open." },
    { "seconds": 3, "place": "dark room", "who": "cat", "does": "push door", "text": "It was never locked." }
  ]
}
```

We don't have this engine yet. Current code works only for "Never Locked". With an engine, most new videos need only a new story file, plus new drawings when a story needs them.

**YouTube money rule:** automation tools are allowed, and so is using AI to show a unique character and story you invented. But channels that repeat the same story template can't earn. So automate drawing, voice and rendering, but keep every story new.

**Speed:** our 10-second video rendered in 30 seconds, so a 60-second Short should take about 3 minutes.

Sources:
- [YouTube channel monetization policies](https://support.google.com/youtube/answer/1311392?hl=en)
- [Google Cloud AI pricing (Veo)](https://cloud.google.com/vertex-ai/generative-ai/pricing)
- [MoneyPrinterTurbo](https://github.com/harry0703/MoneyPrinterTurbo)
- [Kokoro voice model](https://huggingface.co/hexgrad/Kokoro-82M)
- [Manim](https://github.com/ManimCommunity/manim)

Want me to build this engine in your YouT folder, then make a second Short with it to prove it works?

---

## Question 6

**User:**

> but in future i want to enhance my screept day by day more accurate and high level i want to do and customizable so for that which is preferr and also i want to like script learn itself also

**Claude:**

**Keep JS as main language. And yes, script can learn: it saves lessons and numbers, then uses them in the next video.** It won't train its own AI model. Your computer has no strong graphics card for that, and you don't need it.

**Why JS for long term**
- The same drawing commands work in a browser, so later you can have live preview with color pickers and sliders.
- I'd write the engine in TypeScript. It's JS with error checking, so many mistakes show up before render.
- Python stays small: voice and studying numbers.

**How it learns**

| Learns from | When | Example |
|---|---|---|
| Its own checks | Every render | Text cut off or sound late: it fixes and renders again |
| You | From day one | You say "ending too slow", it saves that rule for every next video |
| Viewers | After upload | YouTube gives [100 points per video](https://developers.google.com/youtube/analytics/dimensions) showing where people stop watching |

Claude Code reads these lessons before writing each new story. Only that part uses your Claude usage; the other tools are free.

Viewer learning is slow. With few videos, numbers are mostly luck. My rough guess: trust patterns only after 20 to 30 videos.

**How it becomes customizable**

Current code isn't customizable yet: about 198 colors, plus the story text, sit inside the drawing code. New layout:

```
engine/      camera, light, rendering (changes rarely)
library/     characters, rooms, actions (grows over time)
settings/    colors, fonts, speed, voice (you change freely)
stories/     one file per video
lessons.md   rules it learned
results/     YouTube numbers
tests/       checks that old videos still render correctly
```

**Two safety rules**
- Script can change lessons and settings by itself. Code changes must pass tests and get your OK, with every old version saved.
- It should learn craft, like a faster opening or clearer text. It must not repeat the same story, because YouTube doesn't pay for that.

**Build order**
1. Engine, library, settings and basic tests, with a second Short as proof
2. Voice
3. Automatic checks and lessons file
4. YouTube numbers, once your channel has videos

Want me to start step 1: build the engine in your YouT folder and make a second Short with it?

---

## Question 7

**User:**

> first i want to know which is better python script or js?

**Claude:**

**JS is better for your project.** Python is better only as a helper, for voice and studying numbers.

| What matters | JS | Python | Better |
|---|---|---|---|
| Drawing speed (tested on your computer) | 69 ms per frame | 82 ms per frame | JS, by a little |
| Picture quality (same test) | Nearly same | Nearly same | Tie |
| Live preview and easy customizing in browser | Easy | Needs extra work | **JS** |
| Tools for animated story films | More | Fewer, mostly math or clip editing | **JS** |
| Learning from saved lessons | Works | Works | Tie |
| Voice, AI and number tools | Fewer | Many more | **Python** |
| Work already done | "Never Locked" is JS | Needs full rewrite | **JS** |

**Python would win** if you wanted stock clips with voice and captions, or math lessons. Your reference video is an animated story, so JS fits better.

**One thing could change my answer:** if you plan to edit code yourself and know only Python, tell me.

If you agree with JS, want me to start building the engine in your YouT folder?

---

## Question 8

**User:**

> can we use both wherever we use better like in voice pythin better then that in some area js better then that and connectboth also flexible like that we can also use both right ?

**Claude:**

**Yes, right. Using both is best plan.** Each language does the job it's good at, and they connect through simple files.

| Job | Who does it |
|---|---|
| Drawing, movement, camera, light, text | JS |
| Live preview and settings screen | JS |
| Main command that runs everything | JS |
| Voice | Python |
| Exact time of each spoken word | Python |
| Studying YouTube numbers | Python |
| Joining picture and sound | FFmpeg |
| Writing stories and lessons | Claude Code |

**How they connect**
1. You run one command with a story file.
2. JS sends the story text to Python.
3. Python saves two files: `voice.wav` and `timing.json`.
4. JS reads both, so text and movement match the spoken words.
5. FFmpeg makes the final mp4.

`timing.json` could look like this:

```json
{
  "voice": "voice.wav",
  "words": [
    { "word": "He", "start": 0.00, "end": 0.18 },
    { "word": "waited", "start": 0.18, "end": 0.55 }
  ]
}
```

**Why this is flexible:** the parts share only files, not code. Want a better voice tool later? Change only the Python part, and the drawing code stays the same.

**Small cost:** two languages means two setups to maintain. So use JS by default, and Python only where it's clearly better.

Want me to start building the JS engine in your YouT folder, with the Python voice connection included from the start?

---

## Question 9

**User:**

> okay look i want to know like youtube can monetize if i generate video from this system engine then it can monetize by youtube right ? it not blocked by youtube assure me

**Claude:**

**Yes, videos from our engine can earn money on YouTube. But I can't promise 100%, because YouTube reviews each channel and decides.**

YouTube doesn't ban videos for being made with code or AI. Its official rules list this as allowed: "using AI to visualize a unique character and narrative you invented." That's close to what we do. Cartoon videos also don't need an AI label.

**What can stop you earning**
- Same story template again and again
- Many quick videos that look alike
- Sad or shocking videos with no real story
- AI character giving health, money or law advice
- Copied clips, songs or characters

So keep every story new, and check each video yourself before upload. Some risk stays: in January 2026 YouTube removed 16 big channels for mass-made content. Some honest creators who don't show their face say they got hurt too.

**Bigger problem: joining gets harder on February 1, 2027**

| To join and earn from ads | Now | From February 1, 2027 |
|---|---|---|
| Subscribers | 1,000 | 1,000 |
| **Plus one of these:** | | |
| Long-video watch hours in 1 year | 4,000 | 8,000 |
| Shorts views in 90 days | 10 million | 20 million |

If your channel isn't in the program by then, the new limits apply to you. From that date, earning from Shorts also needs 10 million Shorts views in the last 90 days, checked every month.

**This changes my advice.** I planned Shorts first, but Shorts alone is a hard way to earn. 8,000 hours is about 240,000 views, if people watch 2 minutes each. Still hard, but more reachable than 20 million Shorts views in 90 days.

- **Wide films, about 3 minutes or longer:** main way to earn
- **Vertical Shorts:** bring new people to your channel

Sources:
- [YouTube monetization policies](https://support.google.com/youtube/answer/1311392?hl=en)
- [YouTube Partner Program changes for 2027](https://support.google.com/youtube/answer/12843009?hl=en)
- [YouTube Partner Program: how to join](https://support.google.com/youtube/answer/72851?hl=en)
- [YouTube AI label rules](https://support.google.com/youtube/answer/14328491?hl=en)
- [The Next Web: faceless creators and the AI crackdown](https://thenextweb.com/news/youtube-ai-slop-crackdown-faceless-creators-collateral-damage)

Want me to build the engine in your YouT folder so it makes both wide films and vertical Shorts?

---

## Question 10

**User:**

> okay so from we generate from script that will be unique and follow the rule youtube so it can monqtize right what is criteria for monetization /

**Claude:**

**Yes, it can monetize, if every story is truly new.** But the engine alone doesn't guarantee that: the same engine can also make 50 look-alike videos. YouTube makes the final decision.

**Criteria checklist**

**1. Numbers (from February 1, 2027)**
- 1,000 subscribers
- Plus one of these: 8,000 watch hours on long videos in the last year, or 20 million Shorts views in the last 90 days

The view limits are half of this until January 31, 2027. Private, unlisted and deleted videos don't count, and neither do views from paid ads.

**2. Your account**
- You live in a country where the Partner Program works
- No active Community Guidelines strikes
- 2-Step Verification turned on
- Advanced features turned on (through ID, video check or good channel history)
- AdSense account, age 18 or older (if younger, a parent or guardian can sign up)

**3. Your videos**
- Original story, different each time
- No copied clips, songs or characters
- No AI "expert" giving health, money, law or politics advice

**4. Safe for ads**
- No heavy swearing, blood, sexual content, drugs, hate or dangerous acts
- Otherwise the video can get limited ads or no ads

**5. YouTube review**
- You apply in YouTube Studio, in the "Earn" section
- YouTube checks your whole channel, usually in about 1 month
- If rejected, you can appeal within 21 days or apply again after 30 days

**Easier first goal:** 500 subscribers, plus 3,000 watch hours in a year or 3 million Shorts views in 90 days. This lets you earn from fans, like memberships, but not from ads.

**How our engine can help:** I can add a story check before every render. It compares the new story with all old ones, looks for risky topics, and stops if something is wrong. You still approve each video before upload.

Official pages:
- [How to join the Partner Program](https://support.google.com/youtube/answer/72851?hl=en)
- [Changes for 2027](https://support.google.com/youtube/answer/12843009?hl=en)
- [Monetization policies](https://support.google.com/youtube/answer/1311392?hl=en)
- [Ad-friendly rules](https://support.google.com/youtube/answer/6162278?hl=en)
- [Advanced features](https://support.google.com/youtube/answer/9890437?hl=en)
- [AdSense age rule](https://support.google.com/adsense/answer/9724?hl=en)

Want me to build the engine in your YouT folder, with this story check inside?

---

## Question 11

**User:**

> so we can generate engine like that the video look different all the time story different character different and voice enhancement each video like that we can design engine right ?

**Claude:**

**Yes, we can design it like that.** Story, character, place, colors, voice and music are separate parts, so every video can use a different mix.

Example of three videos from the same engine (videos 2 and 3 are new ideas):

| Part | Video 1 (done) | Video 2 | Video 3 |
|---|---|---|---|
| Story | Man waits years at an unlocked door | Girl carries everyone's bags, forgets her own | Lighthouse keeper meets a sailor her light once saved |
| Characters | Bearded man, orange cat | Small girl, street dog | Old woman, seagull |
| Place | Dark room | Rainy train station | Stormy sea cliff |
| Colors | Blue and gold | Grey and red | Green and white |
| Voice | None, only text | Soft, young | Slow, warm, old |
| Music | Dark, then a warm chord | Piano | Low strings |

**How voice changes**
- Each character gets their own voice, speed and pauses. The free tool Kokoro has [54 voices in 8 languages](https://huggingface.co/hexgrad/Kokoro-82M).
- Then FFmpeg improves the sound: less harsh, warmer, same loudness in every video.
- Free voices can sound weak in strong emotion, like crying or shouting. I haven't tested them on your computer yet. Later we can swap in a better voice tool or your own recording.

**Two honest limits**
- **Variety grows step by step.** The engine starts with a few characters and places, and I draw new ones when a story needs them. Movement, light and camera get reused.
- **Changing only hair, name or colors isn't enough.** YouTube doesn't pay channels whose videos feel ["interchangeable"](https://support.google.com/youtube/answer/1311392?hl=en). The story and its message must be different too.

**One thing should stay the same:** your drawing style, so people recognize your channel.

The story check can also cover this: it warns you if a character, place or ending repeats too often.

Want me to build the first version in your YouT folder: the engine, 2 new characters, 2 new places, a voice test and one new video?
