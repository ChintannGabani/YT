# Notes for Claude

This folder is the common video engine for all of the user's Hindi YouTube channels. Claude sessions do not move between computers, so everything important lives in files.

**The engine is built. Do not rebuild it.** Normal work is: write a script in `../videos/<channel>/<name>/film.json`, run commands, fix what the user points out.

**One engine, one skill for each channel** (the user's decision of 26 December 2026). A channel has its own box in `../.claude/skills/<channel>/box/`: style, voices, people, places, things. The engine opens the box that the script names with `"channel"`. What every channel can use goes into the engine, what belongs to one channel goes into its box, what one video needs goes into the folder of that video.

**First choose the skill.** Mystery cases on the map: `raaz-ka-naksha` (`../.claude/skills/raaz-ka-naksha/SKILL.md`), the first and at the moment only channel. The older story films in soft or ink: `hindi-story-video`. The skill has the steps, the question list for good pictures, and the rules for shots, movement, drawing and voice.

1. Read `lessons.md` (what the user wants) and `docs/ENGINE-GUIDE.md` (script format and commands) before writing or changing a film. Read `docs/ENGINE-PLAN.md` for decisions and what comes next. `docs/RND.md` has the research and the plan for a better look. `docs/PENDING.md` is work that waits for the user's yes. Read Part 1 of `docs/PROJECT-CONTEXT.md` at the start of a new session: it is the current state from all the user's computers. The later parts are the old chats.
   - **A new story goes through the story engine first:** `docs/STORY-ENGINE.md` (`studio write …`). Card, titles, map, script, fresh viewers, story breaker, repairs, two or three Shorts, one-page report. Then stop. No picture, voice or film before the user's yes to the script, here in the chat or on the website (`studio write status <video>` shows it).
2. Work cheaply, in this order: `studio check` → `studio stills` (look at the picture) → `studio preview` → the user watches → `studio final`. Use `--shot` for single shots.
3. Read `notes.jsonl` in the folder of the film when the user says they left notes. If a note is a general wish, ask if it should be remembered, then add it with `studio note <film> "text" --always`.
4. The user approves the story, the preview and the final. Never run `studio approve` for them unless they said yes to that exact thing.
5. Write original stories only. Never use the taxi story "मीटर चालू है": it is not the user's. No film songs, known characters or brands.
6. Talk to the user in short, simple English. Answer first, then the reason. Say what is not sure. Never promise views or money.
   - There are three drawing styles: `map` (a lit model on a desk, comes with the channel Raaz Ka Naksha), and for story films `soft` and `ink` (`--drawing ink`, or `"drawing": "ink"` in the film). Files of the ink version have `-ink` in the name. Do not replace one with the other: the user wanted both.
   - No AI pictures. The user decided on 26 December 2026 that everything is drawn by code, rich and with real light. They rejected flat code shapes and also AI stills moved by code.
   - Show a still or 10 to 20 seconds of a new look and wait for a yes before making more.
7. After code changes run `npm run typecheck` and `npm test`, and look at real frames, not only at tests.
8. When something important is decided, update `docs/ENGINE-PLAN.md`.
9. Keep the folders clear for the user. The map is `../START-HERE.md`. `../friend-examples/` belongs to a friend: look only, never copy from it or change it. Put test clips in `../test-samples/`, not next to the engine.
10. **Save the chat every time.** The user works on two computers and wants every new chat kept in `docs/PROJECT-CONTEXT.md`, by date and time, so the other Claude has the full context. Do this when a piece of work is finished, and always before a push. You do not need to ask again.
    - Add every new question with the user's exact words and your final answer, at the **end** of the file. Never change or shorten the old chats.
    - Use a new part for a new day or a new computer: `# Part 7: 26 December 2026, 10:15 to 12:40 (office PC)`. Go on with the question numbers: `## Question 75 (26 December 2026, 10:15)`. Use Indian time (IST).
    - The exact words and times are in the saved session, `~/.claude/projects/<project folder>/*.jsonl`. Times there are UTC, so add 5:30. Copy from there with a small script, not from memory.
    - The last answer before a push can only be a short note. Replace it with the real answer at the next update.
    - Correct **Part 1** at the same time: date and time at the top, the table of parts, current state, decisions, and what is waiting.
    - The repo is public. Leave out passwords, keys, emails, private data and long pasted texts, and say in the part what was left out.
    - Push only when the user asks.
    - **On another computer** (no `node_modules`, `studio doctor` shows red): follow `docs/OFFICE-SETUP.md`. Install with `npm ci` and `voice/requirements-exact.txt`, never with newer versions. Pull before work, one computer at a time.
11. **The user works with the website** `../website/` (Sutradhar, http://localhost:4400, started with `../OPEN-WEBSITE.cmd` or `npm run dev` in `../website`; the user is a MERN developer, so developer terms are fine here; guide `../website/README.md`). It writes into the same folders, so read these before you work on a video: `notes.jsonl` (notes at a second), `video.json` (title, dates, memo, and `yes` for a video that has no `film.json` yet), `upload/kit.json` (upload texts, newer than the ones in the script), `../videos/<channel>/ideas.json`. The story lies in `story/` and `check/` of the video; `story/talk.jsonl` is what the user clicked and wrote there. A yes that was given on the website is a yes of the user. The website starts `claude` itself, one session for each video: do not work on a video while its session on the website is working. Do not write into the MongoDB database `sutradhar`: change the files, the website sees it by itself. After changes in `website/` run `npm run typecheck` and `npm test` there and look at the pages.
