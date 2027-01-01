# Sutradhar (सूत्रधार)

One place on this computer for all YouTube channels: ideas, stories, videos, sounds, upload texts, calendar, files and the engine.

## Open it

Double-click `OPEN-WEBSITE.cmd` in the folder `YouT`. The browser opens http://localhost:4400. Keep the small black window open; closing it stops the website.

From a terminal, in `YouT/website`:

| Command | What it starts |
|---|---|
| `npm install` | once on a new computer |
| `npm run dev` | server (4400, restarts after a change) and page (http://localhost:4401, live reload) together. The browser opens the page by itself, and 4400 leads there too. For changing the code |
| `npm run build`, then `npm start` | the finished page and the server in one process on http://localhost:4400 |

The first start on a computer installs the parts and builds the page (about half a minute here). It needs **Node.js 22.22 or newer**, **MongoDB Community Server** (running as a service) and **FFmpeg**. On Linux start it with `node website/open.mjs`, see [OFFICE-SETUP.md](../engine/docs/OFFICE-SETUP.md).

## Learn it

**"Explain this page"** on top of every page (key H) opens a big window about exactly this page: step by step with pictures of the real buttons, everything you can do, tips and keys. The small map on the left is measured from the real page, and "Show me on the page" puts a light on the real places, one after the other. "Next page" goes on to the next explanation.

"Guide" at the bottom left (http://localhost:4400/guide) explains all features, the way of a story and of a video, where things are saved, the keys and common questions. A tour with 9 stops starts by itself on the first visit of Home. Start it again in Settings or in the guide.

## Stories with Claude

The page **Stories** and the tab "Story" of a video. The server starts the program `claude` of this computer with your own login. There is no API key, and it uses the limit of your Claude plan.

1. "New story": Claude finds ten ideas and you choose one, or you type **your own idea**. You can also type your own when the ten are already there, or take one from the page "Ideas". Choose the kind of story, or let Claude decide: mystery, horror, gods, family, comedy, what if, facts.
2. From the idea Claude makes everything: story card, ten titles, three thumbnail ideas, question map, script, all checks, repairs, feelings for the voices, report. **Shorts only when you ask:** every video has its own switch, the box "Shorts of this video" under Overview and Story, button "Make Shorts". Without it no Short is written, and "Voices" and the film have only the long video. "No Shorts for this video" switches them off again, and nothing is deleted. The steps are live on the page. For your own idea nobody searches if it is new.
3. It stops and waits for you: idea, script, video. "Yes" goes on. "Change" sends your words to Claude, and it shows the story again.

- **The report** shows the weakest places first. Below that: what a stranger understood from the spoken lines alone, the strict questions for this kind of story, the sentences that are not right by the sources (gods and facts), and the lines that do not sound spoken.
- **"Followed from the beginning to the end"** in the report: a second reader, who gets only the spoken lines, follows every phone, promise, fear, conclusion, walk and lead through the whole story. The report also says which version of the story rules the writer read, and if the rules changed after that.
- **What you say becomes a lesson.** When you find a mistake that can happen in any story, Claude writes it down with a small bad scene, a good one and a test. It waits on the page "Rule book" under "Learned from your words, waits for your yes". After your yes every new story, every change and every check uses it. You can switch it off again there.
- **The points are stricter since 29 December 2026.** An older report says so and has a button "Check again".
- **One session for each video**, its Shorts included. "Open in VS Code" shows the same chat, with everything you clicked here. Write at one place at a time: when Claude works here, wait before you write there.
- **See the chat in a terminal:** every work of Claude has a copy icon, also a finished one: in the list of the header, on the page "Stories", in the talk of a video, and on the page "Voices" (feelings, looking for voices, ElevenLabs lines). It copies `claude --resume <session> --fork-session`, on Linux and Mac with the `cd` in front of it, because a chat is found only from the folder in which it began. Paste it into a terminal and you see the chat up to that moment. It is a copy, so nothing gets mixed up. A chat that began with another Claude login shows a question under the chat first: "Copy to … and continue" opens your copy, and the line that is marked at the start, "Exit Claude Code", closes it. "Open in VS Code" shows only an empty chat when the website started the conversation, because the extension hides chats that a program started (seen on 30 December 2026, version 2.1.358).
- **The time that is left** stands on the card "Claude is working". It comes only from measured works: the server writes down when every part begins (planning, card, script, checks, repairs, Shorts if you asked for them, report), and the last five works of the same kind on this computer give the times. A new computer begins with two works that were measured on the home laptop: a whole story (81 minutes) and a big change (43 minutes, 15 weak places). A kind that was never measured shows no time. How often Claude repairs is different every time, so the shortest and the longest time stand there too. In "What Claude did" you can compare the first estimate with the real time.
- **The button "Claude" in the header** is on every page. Its list shows every work: working now, waits, did not work, stopped in the middle (with "Go on"), finished, also the short works for the voices (the last 20 are kept).
- **Two videos at the same time** (`places()` in `server/claude.ts`): the default is two on a computer with more than 12 GB of memory, else one; the choice stands in the same list. One video never gets two works, only one work at a time writes into the rule book, and only one film is made at a time. A film that waits does not hold up the other works. Two use the Claude plan about twice as fast.
- **What broke is tried once more by itself** after 20 seconds, in the same session, with the chip "second try". Not when you did something else in this video meanwhile, not when the login or the program is missing, and never a third time. Then the reason and "Go on" stand there.
- **A work that was stopped and went on is one work in parts** (`client/src/video/earlier.ts`): the card says "Claude goes on", and shows every part with its times, why it ended, the time together and the steps of all parts. In the database it stays one entry for each part, with the same chat.
- "Stop" ends a work, "Go on" continues in the same session. If the limit is used up, the page says until when.
- Claude never sends anything to GitHub from here.

## Voices

The tab "Voices" of a video. Three tools, side by side: **Libra** and **Maya 2** (free, on this computer) and **ElevenLabs** (credits). The rule: one person, one tool, one voice.

1. "Let Claude set the feelings": Claude Code reads the whole script and gives every line its feeling. It costs no credits. You can change each one under the name, and your own choice always stays. New stories have their feelings already.
2. "The whole script" in a free tool: everybody gets a voice that fits, and all lines are made in the background. Do it with both free tools, and every line has both to compare. If feelings are missing, the page asks first.
3. "Listen in order": Space, ← →, G for good, B for not good. The computer listens too: a wave stands under a word that it did not hear, and "Listen closely" shows all these lines.
4. Choose. ✓ on another tool asks: only this line, or the whole person? "Who speaks" changes the voice of a person, with a test line before you take it.
5. Better lines with ElevenLabs: the price is on the button. A list of lines asks first. A person without a voice is left out, or press "Use for everybody": Claude looks for voices that fit.
6. "Use in the film" copies the chosen sounds to `voice/recorded/`. The preview uses them.

- **A wrong word:** Libra and Maya 2 make the line again by themselves, at most two more times, and the best try counts. The others stay under the three dots. ElevenLabs never does this by itself, because it costs credits.
- **Hard words:** a word that a tool does not say clearly comes into the box "Hard words". Listen first. "Sounds fine": nobody asks again. "Repair": write it the way it should sound, for one tool or all three, for every video or only this one. The film still shows the right word. The page then offers to make the lines with this word again.
- **After new feelings or a repaired word** the sounds that are there stay. A yellow bar says how many lines are older, with one button to make them again. Lines that you marked as good are left out.

- **Free tools** must be on this computer once: tell Claude "install Libra and Maya 2" ([OFFICE-SETUP.md](../engine/docs/OFFICE-SETUP.md)). Only one of them is in the memory at a time, and it waits while the engine makes pictures.
- **ElevenLabs works through Claude Code, without an API key.** Press "Connect ElevenLabs" and sign in once in the browser tab that opens. Every computer needs this once. After that a click starts the local `claude` program, only for voices, and Claude makes exactly the lines that you ordered: one order for each line, the first line alone, then eight at a time. The sounds appear next to Libra and Maya 2. Sometimes ElevenLabs sends two sounds for one line: both are kept, the price counts once.
- **The website watches every step of Claude.** Before a line is started, `server/eleven-claude.ts` checks the words, the voice, the model, the number of tries, and that the line was not started before. Everything else is refused. For a new voice Claude asks ElevenLabs for the price first, which is free. If a line costs more than the page showed, nothing is made and the page shows the new price. Beside the price the page says if the 50% discount is already in it, and what the same lines cost without it. If the price cannot be read, only one line is made and the list stops, so you can look on elevenlabs.io what it cost.
- **Voices:** write a wish ("warm grandmother") and Claude finds Hindi voices in ElevenLabs. Finding and hearing the examples is free. Claude then compares the descriptions with the person and the story and puts its best three on top, with the reason (`server/best-voices.ts`; "Which one fits best?" does it for voices that are there already). It cannot hear them, so your ear decides. A voice ID from elevenlabs.io can be pasted too.
- **Stop** ends the list. Only the lines that are paid already are finished. If the whole list stops for one reason (no credits, limit of the Claude plan, new sign-in), the reason stands in the bar at the bottom.
- **An API key is only an extra,** for example when the Claude limit is used up: "Use an API key instead" on the page (rights: Text to Speech, Voices, User; full price). It is saved in `website/.env`, which Git ignores, and is never shown again. Give the key a credit limit on elevenlabs.io.
- Nothing that costs credits starts by itself: not after a restart, not twice after a double click, and not when the price changed.
- A voice belongs to the words of its line. New words need a new voice, a comma does not. A Short uses the same sound for the same line.
- Lines that Claude makes in the chat come in with `studio voice <video> add <line> <file> --tool elevenlabs --id <voice> --name "Viraj"`.

## On the phone

Settings, "On your phone": choose a password, switch it on, open the shown address in the same Wi-Fi. The phone can look, play, say yes, judge voices and ask for changes. It cannot make voices, delete, open settings or start engine work. Windows may ask once if Node.js is allowed in the private network: allow it. Use it only in your own Wi-Fi, because the address has no https.

## Where things are saved

The folders are the truth. MongoDB is a fast list of them, so everything can also be changed in the file manager or by Claude, and the page shows it.

| What | Where |
|---|---|
| A channel: name, colour, plan | `videos/<channel>/channel.json` |
| Ideas | `videos/<channel>/ideas.json` |
| A video: title, step, dates, memo, YouTube link, numbers | `videos/<channel>/<video>/video.json` |
| Notes on a video | `videos/<channel>/<video>/notes.jsonl` |
| Upload texts and thumbnails | `videos/<channel>/<video>/upload/` |
| The story: script, Shorts, titles, card, old versions | `videos/<channel>/<video>/story/` |
| What the checks said | `videos/<channel>/<video>/check/` |
| Who speaks with which voice, your choices | `voice/voices.json` in the video |
| Every try of a voice, the chosen ones (both not on GitHub) | `voice/takes/`, `voice/recorded/` |
| The voice tools, their voices and feelings | `engine/settings/voice-tools.json` |
| Hard words for every video | `engine/settings/pronunciation.json` |
| Session number and chat of the website with Claude (not on GitHub) | `story/claude.json`, `story/talk.jsonl` |
| Rules for good stories | `engine/settings/story-rules.json` |
| The 27 story rules, and what was learned from you | `engine/library/stories/rules/`, `engine/library/stories/lessons/` |
| Rules for all videos | `engine/lessons.md` |
| Deleted things, until the bin is emptied | `videos/_bin/` |
| Old versions of texts, engine work, history, settings | MongoDB, database `sutradhar` (open it in Compass with `mongodb://127.0.0.1:27017`) |

If the database is deleted, the page reads the folders again. Only the last row is lost then.

**Another database** (MongoDB with a password, or Atlas): write one line into the file `website/.env`: `SUTRADHAR_DB=` and the full address, with `/sutradhar` as the name of the database. Git ignores this file, and the page never shows the password. Use a different database on every computer.

## Good to know

- It answers only on this computer. Other computers and other websites cannot use it, except your phone when you switch it on.
- YouTube numbers are not connected yet. Write views, clicks and the loss curve by hand in the tab "Numbers"; the story engine uses them for the next story.
- Nothing is uploaded to YouTube by itself. You copy the texts and add the link after the upload.
- The engine does one work at a time. "Stop" ends only what the website started. While Claude makes or repairs a film, previews, final videos and free voices wait for it (and Claude waits for them). Checks and your yes do not wait.
- "Fix this" beside a weak place of the report lets Claude repair one place or all of them. In "Talk with Claude" stand up to four ready texts, made from the report without AI (`client/src/video/suggest.ts`): "Fix everything", the main places, a stronger start, easier to understand, shorter. A click only fills the box, "Send" starts the work. "Let Claude repair it" under the notes of a preview sends the open notes; after the new preview they get a tick.
- A preview without voices is silent, so it gets no yes. The page asks before it makes one. A work of Claude that draws may take up to 14 hours, every other one up to 3.
- A copy of a video starts new: no yes, no notes, no numbers and its own conversation with Claude.
- Delete always means "to the bin".

## For the one who changes the code

| Folder | What |
|---|---|
| `client/` | the page: React 19, React Router, Redux Toolkit with RTK Query, Vite |
| `server/` | Node, Express 5, Mongoose 9, in TypeScript that Node runs directly |
| `shared/` | types and the rule "what is the next step of a video" |
| `tests/` | `help.test.ts` compares the explanations with the pages; the others start the real server with a made-up folder, its own database and stand-ins for Claude and the voice tools |

Claude: `server/claude.ts` (sessions, queue, limit), `server/pace.ts` and `shared/pace.ts` (the time that is left, tested with the steps of a real story in `tests/pace.test.ts`), `server/tale.ts` (reads the story files), `server/routes/stories.ts`. Phone: `server/phone.ts` (own port 4410, short list of allowed addresses). Voices: `server/voices.ts` (lists, one helper program, choices), `server/eleven-claude.ts` (ElevenLabs through Claude Code: sign-in, guard, prices, sounds), `server/eleven.ts` (ElevenLabs with a key), `engine/src/takes.ts` (all rules about lines, tries, choices and hard words, also used by the engine), `engine/src/feelings.ts` (Claude reads the script), `engine/voice/speak.py` (the free tools and the check).

When a feature changes, change its words too: `client/src/help/words.ts` ("Explain this page", one block for each page and each tab) and `client/src/pages/Guide.tsx`. The stops of the tour are in `client/src/shell/Tour.tsx`. A button that the explanations name stands in “these quotes”, and `tests/help.test.ts` fails when no button has this name any more, when a new page has no explanation, or when a text is too long. The window: `client/src/help/Help.tsx`, its pictures `pictures.tsx` (made of the real buttons and fields), the finder for the places `places.ts`, the look `client/src/styles/help.css`.

`npm run dev` while you edit, then `npm run typecheck` and `npm test`. While Claude works on a story, change nothing in `server/` or `shared/`: `npm run dev` restarts the server then, and that ends the work ("Go on" continues it). Files in `client/` are safe. After a change, `OPEN-WEBSITE.cmd` builds the page again by itself.

For tests with other folders: `SUTRADHAR_HOME`, `SUTRADHAR_ENGINE`, `SUTRADHAR_CACHE`, `SUTRADHAR_PORT`, `SUTRADHAR_DB`, `SUTRADHAR_CLAUDE` (a stand-in), `SUTRADHAR_CLAUDE_HOME`, `SUTRADHAR_PHONE_PORT`, `SUTRADHAR_ENV` (another `.env`), `SUTRADHAR_SPEAKER`, `SUTRADHAR_ELEVENLABS` and `SUTRADHAR_ELEVEN_MCP` (stand-ins for the voice tools), `SUTRADHAR_PAUSE` (time between two looks for a sound).

When a line of ElevenLabs goes wrong, look into `website/.cache/claude/run-….jsonl`: every question of Claude and every answer of ElevenLabs of the last lists. The address, the models and the half price are in `engine/settings/voice-tools.json`.

A browser allows six connections to one website. The live connection (`client/src/app/store.ts`) is therefore open only while a page is visible. Keep it like this, or pages stay empty when many tabs are open.
