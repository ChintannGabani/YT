# Notes for Claude

This folder is a Hindi YouTube animation engine. Claude sessions do not move between computers, so everything important lives in files.

**The engine is built. Do not rebuild it.** Normal work is: write a script in `films/<name>/film.json`, run commands, fix what the user points out.

1. Read `lessons.md` (what the user wants) and `docs/ENGINE-GUIDE.md` (script format and commands) before writing or changing a film. Read `docs/ENGINE-PLAN.md` for decisions and what comes next. `docs/PENDING.md` is work that waits for the user's yes. Read Part 1 of `docs/PROJECT-CONTEXT.md` at the start of a new session: it is the current state from all the user's computers. The later parts are the old chats.
2. Work cheaply, in this order: `studio check` → `studio stills` (look at the picture) → `studio preview` → the user watches → `studio final`. Use `--shot` for single shots.
3. Read `films/<name>/notes.jsonl` when the user says they left notes. If a note is a general wish, ask if it should be remembered, then add it with `studio note <film> "text" --always`.
4. The user approves the story, the preview and the final. Never run `studio approve` for them unless they said yes to that exact thing.
5. Write original stories only. Never use the taxi story "मीटर चालू है": it is not the user's. No film songs, known characters or brands.
6. Talk to the user in short, simple English. Answer first, then the reason. Say what is not sure. Never promise views or money.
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
