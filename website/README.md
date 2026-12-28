# Sutradhar (सूत्रधार)

One place on this computer for all YouTube channels: ideas, stories, videos, sounds, upload texts, calendar, files and the engine.

## Open it

Double-click `OPEN-WEBSITE.cmd` in the folder `YouT`. The browser opens http://localhost:4400. Keep the small black window open; closing it stops the website.

From a terminal, in `YouT/website`:

| Command | What it starts |
|---|---|
| `npm install` | once on a new computer |
| `npm run dev` | server (4400, restarts after a change) and page (http://localhost:4401, live reload) together. For changing the code |
| `npm run build`, then `npm start` | the finished page and the server in one process on http://localhost:4400 |

The first start on a computer installs the parts and builds the page (about half a minute here). It needs **Node.js 22.22 or newer**, **MongoDB Community Server** (running as a service) and **FFmpeg**. On Linux start it with `node website/open.mjs`, see [OFFICE-SETUP.md](../engine/docs/OFFICE-SETUP.md).

## Learn it

"Guide" at the bottom left (http://localhost:4400/guide) explains all features, the way of a story and of a video, where things are saved, the keys and common questions. A tour with 8 stops starts by itself on the first visit of Home. Start it again in Settings or in the guide.

## Stories with Claude

The page **Stories** and the tab "Story" of a video. The server starts the program `claude` of this computer with your own login. There is no API key, and it uses the limit of your Claude plan.

1. "New story": your own idea, a saved idea, or Claude looks for ideas.
2. The steps are live on the page: card, titles, map, script, viewers, breaker, repairs, Shorts, report.
3. It stops and waits for you: idea, script, video. "Yes" goes on. "Change" sends your words to Claude, and it shows the story again.

- **One session for each video**, its Shorts included. "Open in VS Code" shows the same chat, with everything you clicked here. Write at one place at a time: when Claude works here, wait before you write there.
- One work at a time. "Stop" ends it, "Go on" continues in the same session. If the limit is used up, the page says until when.
- Claude never sends anything to GitHub from here.

## On the phone

Settings, "On your phone": choose a password, switch it on, open the shown address in the same Wi-Fi. The phone can look, play, say yes and ask for changes. It cannot delete, open settings or start engine work. Windows may ask once if Node.js is allowed in the private network: allow it. Use it only in your own Wi-Fi, because the address has no https.

## Where things are saved

The folders are the truth. MongoDB is a fast list of them, so everything can also be changed in Windows or by Claude, and the page shows it.

| What | Where |
|---|---|
| A channel: name, colour, plan | `videos/<channel>/channel.json` |
| Ideas | `videos/<channel>/ideas.json` |
| A video: title, step, dates, memo, YouTube link, numbers | `videos/<channel>/<video>/video.json` |
| Notes on a video | `videos/<channel>/<video>/notes.jsonl` |
| Upload texts and thumbnails | `videos/<channel>/<video>/upload/` |
| The story: script, Shorts, titles, card, old versions | `videos/<channel>/<video>/story/` |
| What the checks said | `videos/<channel>/<video>/check/` |
| Session number and chat of the website with Claude (not on GitHub) | `story/claude.json`, `story/talk.jsonl` |
| Rules for good stories | `engine/settings/story-rules.json` |
| Rules for all videos | `engine/lessons.md` |
| Deleted things, until the bin is emptied | `videos/_bin/` |
| Old versions of texts, engine work, history, settings | MongoDB, database `sutradhar` (open it in Compass with `mongodb://127.0.0.1:27017`) |

If the database is deleted, the page reads the folders again. Only the last row is lost then.

**Another database** (MongoDB with a password, or Atlas): write one line into the file `website/.env`: `SUTRADHAR_DB=` and the full address, with `/sutradhar` as the name of the database. Git ignores this file, and the page never shows the password. Use a different database on every computer.

## Good to know

- It answers only on this computer. Other computers and other websites cannot use it, except your phone when you switch it on.
- YouTube numbers are not connected yet. Write views, clicks and the loss curve by hand in the tab "Numbers"; the story engine uses them for the next story.
- Nothing is uploaded to YouTube by itself. You copy the texts and add the link after the upload.
- The engine does one work at a time. "Stop" ends only what the website started.
- Delete always means "to the bin".

## For the one who changes the code

| Folder | What |
|---|---|
| `client/` | the page: React 19, React Router, Redux Toolkit with RTK Query, Vite |
| `server/` | Node, Express 5, Mongoose 9, in TypeScript that Node runs directly |
| `shared/` | types and the rule "what is the next step of a video" |
| `tests/` | starts the real server with a made-up folder, its own database and a stand-in for Claude |

Claude: `server/claude.ts` (sessions, queue, limit), `server/tale.ts` (reads the story files), `server/routes/stories.ts`. Phone: `server/phone.ts` (own port 4410, short list of allowed addresses).

When a feature changes, change its words in `client/src/pages/Guide.tsx` too. The stops of the tour are in `client/src/shell/Tour.tsx`.

`npm run dev` while you edit, then `npm run typecheck` and `npm test`. After a change, `OPEN-WEBSITE.cmd` builds the page again by itself.

For tests with other folders: `SUTRADHAR_HOME`, `SUTRADHAR_ENGINE`, `SUTRADHAR_CACHE`, `SUTRADHAR_PORT`, `SUTRADHAR_DB`, `SUTRADHAR_CLAUDE` (a stand-in), `SUTRADHAR_CLAUDE_HOME`, `SUTRADHAR_PHONE_PORT`.

A browser allows six connections to one website. The live connection (`client/src/app/store.ts`) is therefore open only while a page is visible. Keep it like this, or pages stay empty when many tabs are open.
