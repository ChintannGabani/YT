# Start here: what is in each folder

**The easy way: double-click [OPEN-WEBSITE.cmd](OPEN-WEBSITE.cmd).** The website "Sutradhar" opens in your browser (http://localhost:4400). There you see, play, add, rename and delete everything of all channels, and Claude writes new stories there (page **Stories**): you only click yes, or say what to change. **"Explain this page"** on top of every page shows step by step what you can do there. "Guide" at the bottom left explains every feature. From a terminal: `npm run dev` in `website/`. It works on the same folders that are listed here. More in [website/README.md](website/README.md).

**One engine, one skill for each channel.** The engine makes the videos. The skill of a channel knows how this channel must look, sound and tell its stories.

```
YouT/
├── OPEN-WEBSITE.cmd                 double-click: opens the website
├── website/                         the website (admin panel) for all channels
├── engine/                          the video maker, the same for all channels
├── .claude/skills/
│   ├── raaz-ka-naksha/              CHANNEL: mysteries on a map and in near painted places (राज़ का नक्शा)
│   │   ├── SKILL.md                 how to make one of its videos, step by step
│   │   ├── references/              cases, shots, drawing, voice
│   │   └── box/                     its own look: people, places, things, clues, voices, colours
│   ├── mitti-ke-putle/              CHANNEL: horror in a small painted town (मिट्टी के पुतले, working name)
│   │   ├── SKILL.md                 the same parts as above, for this channel
│   │   ├── references/              stories, shots and light, drawing, voice, research of other channels
│   │   └── box/                     its own people, places, things, voices, colours
│   └── kal-subah-se/                CHANNEL: "what if", one new rule every morning (कल सुबह से, working name)
│       ├── SKILL.md                 the same parts as above, for this channel
│       ├── references/              rules and stories, shots and light, drawing, voice, research of other channels
│       └── box/                     its own lane, people, places, things, voices, colours
└── videos/
    ├── raaz-ka-naksha/<case>/       one folder for each video of the channel
    ├── mitti-ke-putle/<story>/      the horror channel
    └── kal-subah-se/<rule>/         the what-if channel
```

| Folder or file | What it is | Do I use it? |
|---|---|---|
| `OPEN-WEBSITE.cmd` | **Opens the website** for everything below | **Yes, start here** |
| `videos/` | **Your videos**, one folder for each channel | **Yes** |
| [raaz-ka-naksha/box/samples/](.claude/skills/raaz-ka-naksha/box/samples/) | Pictures of everything the channel can draw: people, things, clues, places | **Yes, good to look at** |
| [mitti-ke-putle/box/samples/](.claude/skills/mitti-ke-putle/box/samples/) | The same for the horror channel, in the new painted look: people, feelings, actions, things, two places. The old clay pictures are in `clay/` | **Yes, good to look at** |
| [kal-subah-se/box/samples/](.claude/skills/kal-subah-se/box/samples/) | The same for the what-if channel: people, feelings, things, cards, five places | **Yes, good to look at** |
| [CHANNEL-IDEAS.pdf](CHANNEL-IDEAS.pdf), [CHANNEL-IDEAS.md](CHANNEL-IDEAS.md) | 15 channel ideas, best to last, and your own ideas. "Raaz Ka Naksha" and "Kal Subah Se" come from here | To read |
| [STORY-ENGINE-OPTIONS.pdf](STORY-ENGINE-OPTIONS.pdf) | The numbered options of the story engine and the website. You chose Pack C, it is built. How it works now: [engine/docs/STORY-ENGINE.md](engine/docs/STORY-ENGINE.md) | To read |
| `Hindi-YouTube-15-Ideas.pdf`, `channel-ideas-full-answers/` | The same ideas ranked by ChatGPT, and the three AI answers word for word | Only to compare |
| `engine/` | **Our engine** | No, Claude changes it |
| `website/` | The code of the website | No, Claude changes it |
| [engine/docs/OFFICE-SETUP.md](engine/docs/OFFICE-SETUP.md) | **Another computer (office):** what to install, how to get the code, the first message for Claude there | Yes, one time on each new computer |
| `friend-examples/` | A friend's two kits (divine and horror) | Only to look at. Not ours, do not copy |
| `test-samples/` | Tests of voices, sounds and pictures ([what is what](test-samples/README.md)). Everything in it goes to GitHub | Only to look and listen |

`YT channels` is a list of YouTube channels to look at. `CREDITS.md` says who made what.

## Where is my finished video?

`videos/<channel>/<video name>/renders/`

| File or folder in a video | What it is |
|---|---|
| `film.json` | the script |
| `renders/` | the finished videos |
| `versions/` | older versions of the video, to compare and to go back (only on this PC) |
| `voice/` | the voices: `voices.json` (who speaks with which voice), `takes/` (every try, only on this computer), `recorded/` (the chosen sounds that the film uses, also only on this computer). Easy to use on the website, tab **Voices** |
| `assets/` | things that only this video needs |
| `story/` | the story from the story engine: `idea.json` (your own idea), `script.md` (the words), `shorts.md` (only when you ask for Shorts of this video), `titles.json`, `card.json` (the answer), `changes.md`, `old/` (versions before). The bride story also has `brief.md` (your 17 points) and `review.md` |
| `check/` | what the checks said: `report.md` is the one page for you |
| `reports/` | results of the quality checks of the film |
| `upload/` | title, description, tags and thumbnails, written on the website |
| `video.json`, `notes.jsonl` | step, dates, link and your notes from the website |
| `cache/` and `build/` | temporary files, made again when needed |

Deleted things are in `videos/_bin/`. Bring them back on the website under "Bin".

| Video | What to open |
|---|---|
| [500-gawah](videos/raaz-ka-naksha/500-gawah/film.json) | the 35-second look sample of Raaz Ka Naksha: `500-gawah-wide-final.mp4` |
| [bhola-ka-jhooth](videos/raaz-ka-naksha/bhola-ka-jhooth/film.json) | **new:** a full small mystery of 80 seconds, map and near scenes, without voice. Watch it on any PC: [test-samples/raaz-look/bhola-ka-jhooth.mp4](test-samples/raaz-look/bhola-ka-jhooth.mp4). Waits for your yes |
| [look-test](videos/raaz-ka-naksha/look-test/film.json) | the first test of map and near scenes, 24 seconds: [test-samples/raaz-look/map-and-near.mp4](test-samples/raaz-look/map-and-near.mp4) |
| [case-01-dulhan](videos/raaz-ka-naksha/case-01-dulhan/story/script.md) | the script of the first long video, **told new on 1 January 2027 after your 17 points, then repaired after your 26 points**. Waits for your new yes. Three texts for Shorts wait too, in [shorts.md](videos/raaz-ka-naksha/case-01-dulhan/story/shorts.md): nothing uses them until you ask for Shorts of this video. What changed: [changes.md](videos/raaz-ka-naksha/case-01-dulhan/story/changes.md), all 26 points one by one: [review-26.md](videos/raaz-ka-naksha/case-01-dulhan/story/review-26.md) (the first 17 in the text before: [review.md](videos/raaz-ka-naksha/case-01-dulhan/story/review.md)). The film that is there belongs to the old text |
| [kori-mitti-paint](videos/mitti-ke-putle/kori-mitti-paint/film.json) | the 35-second look sample of the horror channel in the painted look, without voice: `kori-mitti-paint-wide-preview.mp4`, or on any PC [test-samples/horror-look/kori-mitti-painted.mp4](test-samples/horror-look/kori-mitti-painted.mp4). You said yes to this look on 30 December 2026 |
| [kori-mitti](videos/mitti-ke-putle/kori-mitti/film.json) | the same story in the old clay look, only for comparing |
| [pehla-cup](videos/kal-subah-se/pehla-cup/film.json) | the 47-second look sample of the what-if channel, without voice: `pehla-cup-wide-preview.mp4`, or on any PC [test-samples/what-if-look/pehla-cup.mp4](test-samples/what-if-look/pehla-cup.mp4). Waits for your yes |

## Where does a new thing go?

| New thing | Goes to |
|---|---|
| Useful for every channel (a sound, a camera move, a new voice tool) | `engine/` |
| Only for one channel (a person, a place, a thing, a clue picture, a colour) | `box/` in the skill of this channel |
| Only for one video (a photo, a recorded voice) | the folder of this video |

## Inside `engine`

| Folder | What it is |
|---|---|
| `src/` | the main code |
| `library/` | `stories/rules/`: the story rules that every new story must keep. `stories/lessons/`: every mistake that you found, with a small bad and good example, so that it cannot come back. Drawing: `map/` (the lit model on the desk), `paint/` (the painted look of the horror channel and of the near scenes of Raaz Ka Naksha), `clay/` (the bright cartoon lane, and the old clay town), `ink/`, characters, places, props |
| `voice/` | speaks with the two free voice tools, finds the time of every word and moves the lips. About 3,700 files of tools, which is normal. `voice/models/` is for Libra and Maya 2 (not on GitHub) |
| `settings/` | normal settings, how names are spoken, rights |
| `assets/` | fonts, sound recordings, recorded movements of real people (`moves/`), and their source lists |
| `docs/` | [the guide](engine/docs/ENGINE-GUIDE.md), [the story engine](engine/docs/STORY-ENGINE.md), the plan, the research, work for later, [all chats](engine/docs/PROJECT-CONTEXT.md#part-1-summary) |
| `tests/` | automatic checks of the code |
| `node_modules/` | drawing tools that were installed |
