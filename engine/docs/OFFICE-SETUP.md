# Office PC: setup

For the office PC with **Ubuntu Linux**. For a Windows PC use the [commands at the end](#the-same-on-a-windows-pc). Do part 1 to 4 one time. After that only part 5.

**The easy way:** do part 1 "Claude Code" and part 2, then give Claude the message from part 4. It checks the rest and does it with you.

## 1. Install these programs

First look what is there: `lsb_release -rs; node -v; ffmpeg -version | head -1; mongod --version | head -1; claude --version; uv --version`

| Program | Version | Command |
|---|---|---|
| Git, FFmpeg, curl | the ones of Ubuntu | `sudo apt update && sudo apt install -y git ffmpeg curl` |
| Node.js | **22** (22.22 or newer) | `nvm install 22 && nvm alias default 22` |
| uv (brings the right Python) | any new one | `curl -LsSf https://astral.sh/uv/install.sh \| sh` |
| Claude Code | any new one | `curl -fsSL https://claude.ai/install.sh \| bash` |
| MongoDB | **7.0** (Ubuntu 22.04) or **8.0** (Ubuntu 24.04) | see below |
| VS Code with the extension **Claude Code** | any new one | |

- Skip a program that is already there in the right version. Then open a new terminal.
- Python **3.12** comes in part 3. The Python of Ubuntu stays as it is.
- Type `claude` one time in a terminal and log in with your Claude account. No API key.

**MongoDB on Ubuntu 22.04** ([official page](https://www.mongodb.com/docs/v7.0/tutorial/install-mongodb-on-ubuntu/)):

```bash
curl -fsSL https://www.mongodb.org/static/pgp/server-7.0.asc | sudo gpg -o /usr/share/keyrings/mongodb-server-7.0.gpg --dearmor
echo "deb [ arch=amd64,arm64 signed-by=/usr/share/keyrings/mongodb-server-7.0.gpg ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/7.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-7.0.list
sudo apt-get update && sudo apt-get install -y mongodb-org
sudo systemctl enable --now mongod
```

**Ubuntu 24.04:** version 7.0 is not made for it. Use 8.0 from [this page](https://www.mongodb.com/docs/v8.0/tutorial/install-mongodb-on-ubuntu/). Every PC has its own database, so another version there does no harm.

## 2. Get the code

Make a new, empty outer folder. Do not put other projects into it.

```bash
mkdir -p ~/YouTube/Lto1 && cd ~/YouTube/Lto1
git clone https://github.com/ChintannGabani/YT.git YouT
cd YouT
git config user.name "ChintannGabani"
git config user.email "140685717+ChintannGabani@users.noreply.github.com"
```

- In VS Code open the **outer** folder `~/YouTube/Lto1`, not `YouT`. Then the chats of the website can be opened in VS Code.
- **The old copy from 24 December:** leave it until the new one works, and do not mix them, because many folders have moved. First run `git status` in it: is there unsaved work? Then ask Claude before you delete anything.

## 3. Install the parts

```bash
cd ~/YouTube/Lto1/YouT/engine
npm ci
uv venv --python 3.12 voice/.venv
uv pip install --python voice/.venv/bin/python -r voice/requirements-exact.txt
node src/cli.ts doctor
```

- Use `npm ci`, not `npm install`. `ci` installs exactly the same versions as at home. `requirements-exact.txt` does the same for the voice tools.
- `doctor` must show no red line.
- The first voice downloads the model that finds the time of every word (about 460 MB, one time).

Open the website:

```bash
cd ~/YouTube/Lto1/YouT
node website/open.mjs
```

The first time it installs its own parts. Then http://localhost:4400 opens. For changing the code: `npm run dev` in `website`.

On Linux write `node src/cli.ts <command>` where a text says `.\studio <command>`.

### The two free voice tools (only when you want to use them)

Everything works without them, also ElevenLabs. Or just tell Claude: "install Libra and Maya 2".

| Tool | Download | Free memory it needs while it speaks |
|---|---|---|
| Libra | 1.8 GB | 2.5 GB |
| Maya 2 | 3.8 GB | 4.7 GB, so only on a PC with 16 GB or more |

These are the exact versions that were tested on 28 December 2026:

```bash
cd ~/YouTube/Lto1/YouT/engine/voice
mkdir -p models/libra models/maya
# Libra: its program, then its voices
curl -L -o models/libra.tar.gz https://github.com/ekambrar100/Libra-TTS/archive/b5db690a9158d5e83e5f61b359682842f382c0d5.tar.gz
tar -xzf models/libra.tar.gz -C models/libra --strip-components=1
.venv/bin/hf download Ekam/Libra-TTS --revision a29b9e64155bffd08966f180502ca412cb358c92 --include "config.json" --include "tokenizer.json" --include "onnx/*" --include "frontend/*" --local-dir models/libra/model
# Maya 2: program and voices together
.venv/bin/hf download mrwine/maya2-native-fast --revision 9e5a07a27c6e92b604fe5b06a610f208df57e881 --include "src/*" --include "assets/v1/*" --local-dir models/maya
```

- On Windows: `mkdir models\libra, models\maya`, write `curl.exe` instead of `curl`, and `.venv\Scripts\python.exe -m huggingface_hub.cli.hf` instead of `.venv/bin/hf`. (`hf.exe` stops without a message when the folder was renamed after the installation, as on the home laptop.)
- No restart is needed. Open the page "Voices" of a video again: the tool is ready there. `node src/cli.ts doctor` shows it too.
- **Office PC: done on 31 December 2026** with these commands, about 10 minutes. Both tools spoke two test lines with the right words. Nothing to do there again.

### ElevenLabs (only when you want to use it)

No key and no extra program: the website works through Claude Code. On a PC where you do not want it, do nothing. Everything else works without it.

1. Keep Claude Code new: `claude update`. `claude --version` must show 2.1.295 or higher.
2. Open the page "Voices" of a video and press **Connect ElevenLabs**. A browser tab opens. Sign in with your ElevenLabs account and allow it.
3. The page says "Connected through Claude Code". Make one short line first and listen, then the rest.

- Every PC needs this once. "Disconnect" on the page takes it away again.
- If it fails, the page shows the reason and a button with the command for the terminal.
- The connection counts for the folder `YouT`. A Claude chat in VS Code that is opened in `YouT` sees the ElevenLabs tools too, a chat that is opened in the folder above does not.
- **Office PC: not connected, by the user's wish (29 December 2026).** Claude must not add it there without a new yes.
- Not tested yet: the real ElevenLabs, and the sign-in window on Windows. Both were built with a practice server on Ubuntu.

## 4. First message to Claude in the office

Copy this into a new Claude chat in VS Code:

```
This is my office PC (Ubuntu). Read YouT/engine/docs/OFFICE-SETUP.md and check part 1
to 3: which program is missing or has a wrong version? Show me a short list and wait
for my yes before you install or delete anything.

Then read YouT/engine/CLAUDE.md, YouT/START-HERE.md, YouT/engine/lessons.md and
Part 1 of YouT/engine/docs/PROJECT-CONTEXT.md. The engine and the website are
already built: do not rebuild them.

They were made and tested on Windows. So at the end run "node src/cli.ts doctor" and
"npm test" in engine, "npm test" in website, open the website, and make the preview of
500-gawah. Repair what fails only on Linux, but keep it working on Windows. Then tell
me in simple English what works and what does not.
```

## 5. Every day

| When | Do |
|---|---|
| Before you start | `git pull` in the folder `YouT` |
| After a pull, if `engine/package-lock.json` changed | `npm ci` in `engine` (the website does this by itself) |
| When you stop | tell Claude: "save the chat, commit and push" |

- Work on one PC at a time. Push there, then pull here.
- If `git pull` shows an error or "conflict": stop and ask Claude. Never use "force" or "reset".
- `git push` asks for your GitHub login the first time.

## What is not on GitHub

| Not there (`.gitignore`) | What to do in the office |
|---|---|
| `engine/node_modules`, `website/node_modules`, `website/dist` | made in part 3 |
| `engine/voice/.venv`, the model for the word times, `engine/voice/models` (Libra and Maya 2) | made in part 3 |
| `videos/*/*/voice/takes` (every try of a voice) | stays on the PC that made it, and since 1 January 2027 the chosen sounds in `voice/recorded` too. Your choices in `voice/voices.json` come with GitHub |
| `website/.env` (database address, and an ElevenLabs key if you use one) | write it again on each PC. Never into another file |
| the ElevenLabs sign-in of Claude Code | press "Connect ElevenLabs" on each PC where you want it |
| `videos/*/*/renders`, `cache`, `build`, `export` (finished videos) | make again with `final <name>`, or copy the MP4 by hand |
| `story/claude.json`, `story/talk.jsonl` | nothing. The website starts a new chat for each video and reads the story files |
| `check/usage.json`, `website/.cache`, `videos/_bin` | nothing |
| the family voices of the old film `my-film-30s` | stay at home in `E:\YouTube\family-voices`. The film was deleted on 30 December 2026 |
| the older clips in `test-samples` | still only on the home laptop. Git no longer ignores the folder, so they come with the next push from there. Delete this line then |

The MongoDB database is also not on GitHub. The website makes its list again from the folders. Only its history, old text versions, settings and the phone password start new.

## If something goes wrong

| Problem | Repair |
|---|---|
| `Unknown file extension ".ts"` or "Node.js is too old" | `nvm use 22` |
| a voice package finds no fitting version | the `.venv` has another Python. Delete `voice/.venv` and do part 3 again with `--python 3.12` |
| the website says the database is not running | `sudo systemctl start mongod` |
| `npm test` in `website` fails with "Command createIndexes requires authentication" | the tests want a MongoDB without a login on port 27017, and the one of the office PC asks for a login. Nothing is broken. Copy `website/`, `engine/src` and `engine/settings` to a temporary folder, write port 27099 instead of 27017 in the copied `tests/*.ts` and `server/config.ts`, start `mongod --dbpath <empty folder> --port 27099 --bind_ip 127.0.0.1`, and run the tests there |
| the website says the cloud database (Atlas) does not let this computer in | the internet address of the PC has changed. In [Atlas](https://cloud.mongodb.com): "Database & Network Access", "IP Access List", "Add IP Address", "Add Current IP Address", "Confirm". Wait a minute. **This office uses two internet lines, so two addresses must be on the list:** ask Claude to find both |
| MongoDB asks for a user name and password, or you want Atlas | write `SUTRADHAR_DB=<full address>/sutradhar` into `website/.env`. Never into another file: the repo is public |
| Claude does not start from the website | type `claude` in a terminal and log in |
| "Port 4400 is busy" | the website is open already |

## The same on a Windows PC

```powershell
winget install --id Git.Git -e
winget install --id OpenJS.NodeJS.22 -e
winget install --id Python.Python.3.12 -e
winget install --id Gyan.FFmpeg -e
winget install --id MongoDB.Server -e --version 7.0.28
winget install --id Anthropic.ClaudeCode -e
```

Open a new terminal, get the code like in part 2 into `C:\YouTube\Lto1`, then:

```powershell
cd C:\YouTube\Lto1\YouT\engine
npm.cmd ci
py -3.12 -m venv voice\.venv
voice\.venv\Scripts\python.exe -m pip install -r voice\requirements-exact.txt
.\studio doctor
```

For the website double-click `OPEN-WEBSITE.cmd`. "Another program keeps the new video open" means that the virus scanner reads it: wait a minute and run the same command again, nothing is drawn twice.
