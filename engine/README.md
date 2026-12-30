# YT: Hindi Story Studio

An engine that turns a **script file** into a **finished Hindi animated video** for YouTube: voice, moving characters, lip movement, captions, music, sound effects, thumbnail and subtitles.

- Everything runs on your own computer. No paid service and no API key.
- Every picture and tune is made by the code in this repo. No AI pictures.
- Makes wide videos (1920x1080, 24 fps) and Shorts (1080x1920, 30 fps).
- One engine for several channels: every channel is a [Claude skill](../.claude/skills/) with its own box of people, places, things, voices and colours.
- Five drawing styles: `map` (a small lit model on a detective's desk), `clay` (a handmade town at eye level, real 3D light), `toon` (cartoon people with outlines in bright 3D rooms), `ink` (printed comic) and `soft`.

```
idea -> film.json (script) -> voice -> timeline -> pictures + sound -> video -> you approve -> upload folder
```

---

## Tech stack

| Part | Made with |
|---|---|
| Main program, timing, camera, characters | Node.js 22 + TypeScript (Node runs the `.ts` files directly, there is no build step) |
| Drawing | [`@napi-rs/canvas`](https://www.npmjs.com/package/@napi-rs/canvas) (Skia) |
| Music and sound effects | Music is made in TypeScript code. Effects are made in code or come from public domain recordings (`assets/sounds/`) |
| Hindi voice | Three tools, one for each person: Libra and Maya 2 (free, on this computer) and ElevenLabs (paid). Chosen on the website, page "Voices" |
| Time of every word, clarity check | Python + [faster-whisper](https://github.com/SYSTRAN/faster-whisper) (small model) |
| Joining picture and sound | FFmpeg |
| Preview page | Plain HTML, served on your own computer |

## What you need

| Need | Version |
|---|---|
| Windows | 10 or 11 (made and tested on Windows 11) |
| [Git](https://git-scm.com) | any recent version |
| [Node.js](https://nodejs.org) | 22.18 or newer |
| [Python](https://www.python.org) | 3.12 |
| [FFmpeg](https://ffmpeg.org) | a full build with libx264 |
| Memory | 8 GB is enough |
| Free disk space | about 5 GB |
| Graphics card | not needed |

---

## Setup, step by step

Do this once. Use **PowerShell**. For a second own computer (engine **and** website, with a first message for Claude) follow [docs/OFFICE-SETUP.md](docs/OFFICE-SETUP.md) instead.

### 1. Install the programs

```powershell
winget install --id Git.Git -e
winget install --id OpenJS.NodeJS.22 -e
winget install --id Python.Python.3.12 -e
winget install --id Gyan.FFmpeg -e
```

Skip the ones you already have. Then **close the terminal and open a new one**, so it can find them.

### 2. Clone this repo

```powershell
git clone https://github.com/ChintannGabani/YT.git
cd YT/engine
```

### 3. Install the Node.js packages

```powershell
npm.cmd ci
```

`ci` installs exactly the versions of `package-lock.json`.

### 4. Install the voice tools

```powershell
py -3.12 -m venv voice\.venv
voice\.venv\Scripts\python.exe -m pip install -r voice\requirements-exact.txt
```

This is a big download and can take several minutes.

### 5. Check that everything is ready

```powershell
.\studio doctor
```

Every line should have a ✓. A line with `!` is only a warning, for example when little memory is free. A line with ✗ must be fixed, and the message says how.

### 6. Make your first video

```powershell
.\studio preview 500-gawah --draft
.\studio review 500-gawah
```

The first run is slow, because it downloads the model that finds the time of every word (about 460 MB, only once). `preview` makes a small, quick video. `review` opens it in your browser, where you can write notes. Press `Ctrl+C` in the terminal to close the review page.

`--draft` means without a voice. For the full 1080p video every line needs a chosen voice first (page "Voices" of the website):

```powershell
.\studio final 500-gawah
```

The video is saved in `..\videos\raaz-ka-naksha\500-gawah\renders\`.

---

## Make your own film

```powershell
.\studio new my-film --title "मेरी कहानी" --format wide
```

Use `--format short` for a Short, and `--shape kindness` to start from a full story skeleton (`.\studio show shapes` lists them). This makes `..\videos\stories\my-film\film.json` with a small working script. For a video of a channel add its name: `.\studio new my-case --channel raaz-ka-naksha`. Edit that file, then:

| Step | Command | What it does |
|---|---|---|
| 1 | `.\studio check my-film` | finds mistakes in the script |
| 2 | `.\studio story my-film` | does the story grab and pay off? Says what to fix |
| 3 | `.\studio stills my-film` | one picture per shot, in seconds |
| 4 | `.\studio preview my-film` | small, quick video with real voice and sound |
| 5 | `.\studio review my-film` | watch it and write notes |
| 6 | `.\studio final my-film` | full quality video |
| 7 | `.\studio approve my-film final` | say yes after you have watched it |
| 8 | `.\studio export my-film` | makes the upload folder `export\` in the folder of the film |

The upload folder has the video, Hindi subtitles (`.srt`), a thumbnail, the title and description text, and a list of rights. Uploading to YouTube is done by hand.

**With Claude Code:** open this folder in Claude Code and say what you want in normal words, for example *"Make a 2 minute sad story about a rickshaw driver and his daughter, at night, in the rain."* Claude reads `CLAUDE.md`, writes the script and runs the commands.

## All commands

| Command | What it does |
|---|---|
| `.\studio help` | shows all commands |
| `.\studio doctor` | checks the computer |
| `.\studio list` | your films |
| `.\studio show characters` | what a script can use. Also: moods, gestures, poses, props, worn, places, sounds, music, camera, voices, looks, style, shapes, beats, cards |
| `.\studio character maa` | a picture of one character in every mood |
| `.\studio new <film>` | starts a new film. `--channel <name>` for a channel |
| `.\studio samples <channel>` | draws pictures of everything a channel has |
| `.\studio check <film>` | checks the script |
| `.\studio story <film>` | points for the shape of the story |
| `.\studio stills <film>` | one picture per shot |
| `.\studio voice <film>` | the lines and their voices. `add` keeps a sound from outside, `use` puts the chosen sounds into the film |
| `.\studio preview <film>` | quick video. Add `--draft` to skip the voice |
| `.\studio final <film>` | full quality video |
| `.\studio review <film>` | opens the review page |
| `.\studio note <film> "text" --shot s3` | saves a note. Add `--always` to use it for every film |
| `.\studio listen <film>` | finds lines that are hard to understand |
| `.\studio approve <film> final` | approves a step: `story`, `preview` or `final` |
| `.\studio export <film>` | makes the upload folder |
| `.\studio clean <film>` | deletes old cached shots to free space |

`stills`, `preview` and `final` also take `--format wide`, `--format short`, and `--shot s3,s4` to make only some shots.

For developers:

```powershell
npm test
npm run typecheck
```

## Folders

| Folder or file | What is inside |
|---|---|
| `src/` | the engine code |
| `library/` | drawing: characters, props, places, looks, story shapes, the ink style, the map style, the clay style with the cartoon style |
| `../videos/` | one folder per film, sorted by channel. Three sample story films are included |
| `../.claude/skills/` | one skill per channel, with its box |
| `settings/` | style, the three voice tools and their feelings, how names are spoken, rights |
| `voice/` | Python: speaks with Libra and Maya 2, finds the time of every word |
| `assets/fonts/` | Hindi fonts |
| `tests/` | automatic tests |
| `docs/ENGINE-GUIDE.md` | **the full guide**: script format, voices, music, how to change things |
| `docs/ENGINE-PLAN.md` | decisions and what comes next |
| `lessons.md` | rules learned from feedback |
| `CLAUDE.md` | instructions for Claude Code |
| `docs/PENDING.md` | work for later |
| `docs/PROJECT-CONTEXT.md` | short summary and all chats by date and time, to give a new Claude the context |
| `docs/Animation-Engine-Blueprint.md` | older plan |

Finished videos, voice files, `node_modules` and `.venv` are not in the repo. The commands above make them again.

## Problems

| Problem | Fix |
|---|---|
| `ffmpeg was not found` | Install FFmpeg (step 1), then open a new terminal |
| `The voice tools are not installed` | Do step 4 again |
| `py` is not recognised | Install Python 3.12 (step 1), then open a new terminal |
| `Unknown file extension ".ts"` | Node.js is too old. Install version 22.18 or newer |
| `No voice file for … lines` | Make the voices on the website, page "Voices", or use `--draft` |
| The first voice line takes minutes | Normal. The model that finds the word times is loading |
| Making the video is slow | Use `preview` while you work. A final wide video takes about 4 minutes per minute of video on a 4-core laptop |

**Linux:** the office PC runs Ubuntu, see [docs/OFFICE-SETUP.md](docs/OFFICE-SETUP.md). The first engine worked there on 24 December, the version of 28 December is not tested there yet. **Mac:** not tested. Use `node src/cli.ts` in place of `.\studio`, and `voice/.venv/bin/python` in place of `voice\.venv\Scripts\python.exe`.

## Licences of the parts used

| Part | Licence |
|---|---|
| Noto Sans Devanagari, Tiro Devanagari Hindi, Fraunces, Rozha One, Khand, Kalam (fonts) | SIL Open Font License 1.1 |

`settings/rights.json` keeps this list, and every export includes a copy.
