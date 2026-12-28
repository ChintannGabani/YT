# Office PC: setup

Do part 1 to 4 one time. After that only part 5.

## 1. Install these programs

| Program | Version | Command (PowerShell) |
|---|---|---|
| Git | any new one | `winget install --id Git.Git -e` |
| Node.js | **22** (22.22 or newer) | `winget install --id OpenJS.NodeJS.22 -e` |
| Python | **3.12**, not newer | `winget install --id Python.Python.3.12 -e` |
| FFmpeg | full build | `winget install --id Gyan.FFmpeg -e` |
| MongoDB | **7.0** | `winget install --id MongoDB.Server -e --version 7.0.28` |
| VS Code | any new one | `winget install --id Microsoft.VisualStudioCode -e` |
| Claude Code | any new one | `winget install --id Anthropic.ClaudeCode -e` |

- Skip a program that is already there in the right version.
- In VS Code also install the extension **Claude Code**.
- Then close all terminals and open a new one.
- Type `claude` one time in a terminal and log in with your Claude account. No API key.

## 2. Get the code

Make a new, empty outer folder. Do not put other projects into it.

```powershell
mkdir C:\YouTube\Lto1
cd C:\YouTube\Lto1
git clone https://github.com/ChintannGabani/YT.git YouT
cd YouT
git config user.name "ChintannGabani"
git config user.email "140685717+ChintannGabani@users.noreply.github.com"
```

- In VS Code open the **outer** folder `C:\YouTube\Lto1`, not `YouT`. Then the chats of the website can be opened in VS Code.
- An old copy from before 28 December can stay until the new one works. Many folders have moved since then, so do not mix them.

## 3. Install the parts

```powershell
cd C:\YouTube\Lto1\YouT\engine
npm.cmd ci
py -3.12 -m venv voice\.venv
voice\.venv\Scripts\python.exe -m pip install -r voice\requirements-exact.txt
.\studio doctor
```

- Use `npm.cmd ci`, not `npm install`. `ci` installs exactly the same versions as at home.
- `requirements-exact.txt` does the same for the voice tools. It is a big download and takes some minutes.
- `doctor` must show no red line.
- For the website double-click `OPEN-WEBSITE.cmd`. The first time it installs its own parts. Then http://localhost:4400 opens.
- The first voice downloads the voice models (about 800 MB, one time).

## 4. First message to Claude in the office

Copy this into a new Claude chat in VS Code:

```
This is my office PC. Read YouT/engine/docs/OFFICE-SETUP.md and check part 1 to 3:
which program is missing or has a wrong version? Show me a short list and wait for
my yes before you install or delete anything.

Then read YouT/engine/CLAUDE.md, YouT/START-HERE.md, YouT/engine/lessons.md and
Part 1 of YouT/engine/docs/PROJECT-CONTEXT.md. The engine and the website are
already built: do not rebuild them.

At the end run "studio doctor", the tests in engine and website, open the website,
and tell me in simple English what works and what does not.
```

## 5. Every day

| When | Do |
|---|---|
| Before you start | `git pull` in the folder `YouT` |
| After a pull, if `package-lock.json` in `engine` changed | `npm.cmd ci` in `engine` (the website does this by itself) |
| When you stop | tell Claude: "save the chat, commit and push" |

- Work on one PC at a time. Push there, then pull here.
- If `git pull` shows an error or "conflict": stop and ask Claude. Never use "force" or "reset".

## What is not on GitHub

| Not there (`.gitignore`) | What to do in the office |
|---|---|
| `engine/node_modules`, `website/node_modules`, `website/dist` | made in part 3 |
| `engine/voice/.venv` and the voice models | made in part 3 |
| `videos/*/*/renders`, `cache`, `build`, `export` (finished videos) | make again with `studio final <name>`, or copy the MP4 by hand |
| `story/claude.json`, `story/talk.jsonl` | nothing. The website starts a new chat for each video and reads the story files |
| `check/usage.json`, `website/.cache`, `videos/_bin` | nothing |
| the family voices of `my-film-30s` | stay at home. The repo is public |
| `test-samples` | stay at home |

The MongoDB database is also not on GitHub. The website makes its list again from the folders. Only its history, old text versions, settings and the phone password start new.

## If something goes wrong

| Problem | Repair |
|---|---|
| `Unknown file extension ".ts"` or "Node.js is too old" | install Node.js 22 (part 1) |
| "running scripts is disabled" | use `npm.cmd` instead of `npm` |
| pip finds no fitting version | the `.venv` was made with another Python. Delete `voice\.venv` and make it again with `py -3.12` |
| the website says the database is not connected | start the Windows service **MongoDB** |
| Claude does not start from the website | type `claude` in a terminal and log in |
| "Port 4400 is busy" | the website is open already |
| "Another program keeps the new video open" | the virus scanner reads it. Wait a minute and run the same command again, nothing is drawn twice |
