# The story engine: how a story is made

For every Claude that writes a story here, in VS Code or started by the website. Read this file, then the `SKILL.md` of the channel, then `studio write help-me <video>`.

**You are the writer.** The engine counts, new helper Claudes read, the user decides. Work through the steps in this order, one after the other, without asking in between. Only three places need the user: the idea, the script with its report, the finished video.

**The story rules come first.** `library/stories/rules/` holds one short file for each rule, with a number and a version, and `set.json` with the version of the whole set. They come from the user, who watched our first long film and could not follow it, and then read its script line by line. `help-me` prints every rule, together with the boxes that the card and the map need, and writes down in `check/rules.json` which version you got. The report says it when nobody opened them, or when they changed after that. There is only this one place: a new story, a change of one line, a repair and a Short all use the same text. Also a small sample, two scenes or one repaired line are written with them. Where this file, a guide or a skill says something else, the story rule wins.

Command: `node YouT/engine/src/cli.ts write <step> <video>` from the main folder. `<video>` is the name of the folder, for example `purana-pul`.

## Two ways to begin

- **Ten ideas.** You find ten, the user chooses one (step 1).
- **The user's own idea.** `story/idea.json` says `"from": "you"`. Step 1 is gone, and nobody searches or asks if the idea is new. Keep its heart and everything the user said. What is weak or missing in it, you add: a stronger question, a clock, a human reason, a better end. If it is close to a known story, that is fine. Tell it in our own way: own people, own place, own turns, own lines. Never copy a scene, a name or a sentence from a film or a book.
  The website writes this file when the user types an idea there. If the user tells you an idea in VS Code: `write idea <channel>/<new-name> "their words" --genre horror`. Never do this for an idea that you had yourself.

## The kind of story

There are seven kinds: `suspense`, `horror`, `divine` (gods), `family`, `comedy`, `whatif` (one new rule of the world), `facts`. Every kind has its own guide, own boxes on the card, own strict questions, own viewers and own best tools. The kind stands on the card (`genre`). Before the card is there, it comes from the user's choice, then from the channel.

`write help-me <video>` prints the whole guide of the kind (`library/stories/guides/`). Read it before the card and once more before the script. If the idea clearly belongs to another kind than the one it shows, write that kind on the card and read its guide: `write help-me <video> --genre divine`.

- **Gods and facts need sources.** At least three places go on the card under `sources`. Open every page yourself with `write source <link> --find <word>` and copy the words from there, never from memory. `help-me` lists the sites that the engine can open. What we add to a holy story is small, changes nothing in it, and stands on the card.
- **What if needs its rule on the card** (`rule`) and the sentence "Because of this rule, ___ can finally ___" (`finally`). The rule never bends, and nobody explains where it comes from.
- **Suspense and horror need a secret.** The clues are seen before the answer.
- **Family and comedy** need no list of suspects, but what decides the end was shown before.

## The steps

| No | Step | What you do | File |
|---|---|---|---|
| 1 | Ideas | Ten ideas, each only a title, a first line and a last surprise. Throw out: seen too often, no fair answer, no human reason, too close to our other stories. Best three into `best`. **Stop here: the user chooses.** | `story/ideas.json` |
| 2 | Story card | First what really happened, hour by hour, for every person (`moves`, `contact`, `promises`): who is where, who can reach whom, who has promised what until when. Then the reasons and the logic (rules 03, 04, 09, 18 to 21), then the suspense and how sure every conclusion is (05 to 08, 23, 25), the people (10 to 12), the map (13) and the end (14 to 17, 26). After every step look at 01, 02, 22 and 27 again. Every box is full, also the boxes of this kind and of the story rules, or no script is written. | `story/card.json` |
| 3 | Titles | Ten titles, three thumbnail ideas, the promise. Then `write titles`. If nobody clicks, change the titles, and if that does not help, the idea. | `story/titles.json` |
| 4 | Question map | One entry for every part: what is different after it, which question opens, which closes, which tools, **how** something is found out and **because** of what, and what comes **next**. One strong question, best the one of the heart, stays open until the big moment. | `story/map.json` |
| 5 | Is it new? | Search the web for the same idea (3 or 4 searches), write what you found, then `write new`. **Not for the user's own idea, not for gods and facts.** | `story/like.json` |
| 6 | Script | Write it. Form below. Then fill the `words` on the card: they are copied from the script, so the engine can see if a clue, a reason or a person is really there. | `story/script.md` |
| 7 | Every line again | Read every line aloud in your head, as the voice will speak it. Rules below under "For the voice". | `story/script.md` |
| 8 | Checks | In this order: `write check` (free), `write listener` (can somebody follow who hears it one time?), `write editor` (all story rules, line by line, and the tracer, who follows single things through the story), `write reader`, `write ear`, `write sources` (only with sources on the card). Repair what they found, and run the ones again whose text changed. Then the expensive ones: `write viewers`, `write breaker`. | `check/` |
| 9 | Repairs | At most 3 rounds. Before every round: `write keep <video> "why"` (this counts the round, and after the third it refuses). Change **only the weak places**, use the repair that the report names. Then `write compare`. If the old version was better, bring it back from `story/old/`. Repair one step of a clue or a reason, and you read all its other steps too. One helpful sentence can give the answer away, so run `write viewers` again after the last change and read what each of the four suspected in the middle (`suspect` in `check/viewers.json`). The number of right answers is taken at the last moment before the answer, so one or two of four is good, and it changes from run to run. After the third round stop: what is still open stays in the report, and you say it. | `story/changes.md` |
| 10 | Shorts, **only when the user asked for them for this video** | Normally there are none: leave this step out and do not ask about it. When the user says it (in the chat, or with the button "Make Shorts" on the website): `write shorts-on <video>`, then two or three Shorts, 30 to 55 seconds, then `write shorts`. `write shorts-off <video>` switches them off again, the text stays. | `story/shorts.md` |
| 11 | Feelings | `write feelings`: a helper reads the finished script and gives every line the feeling that the voices speak it with. After a change run it again: only new lines are read. If it fails, go on to the report: the user can do it on the page "Voices". | `voice/voices.json` |
| 12 | Report | `write report`. Then stop and wait. **Never make pictures, voices or the film before the user's yes to the script.** | `check/report.md` |

Before and after your own steps say it to the website: `write step <video> script working` and `write step <video> script done "11.4 minutes"`. Steps: card, titles, map, script, polish, repair, shorts. The other steps say it by themselves.

**An older story** (made before 1 January 2027) has no boxes for the story rules. Nothing happens to it: its script, its yes and its voices stay, and the listener and the editor are not asked. If the user wants the new rules for it, fill the boxes, and it is checked like a new one.

`write status <video>` shows what is there, what is wrong in the form, and what comes next. Use it after a break.

## From the plan to a sound story

The mistakes that cost us a whole script were not bad lines. They were things that nobody followed from the beginning to the end. So work in this order, and do not write a line before the first four are done:

1. **The true evening.** A table with the hour, the person and the place, also for what nobody sees. Everything else is taken from it.
2. **Every big decision** gets the easy way first: what would a sensible person do? Show that this was tried and failed (rule 20). The fear behind it is already there in an ordinary moment (rule 19). If you need a new relative, an old misfortune or a vow for it, change the decision.
3. **Every promise, every phone, every lead** gets its own line through the story: when it begins, what happens at its hour, how it ends (rules 18, 21, 25).
4. **Every conclusion** gets its second witness, and the other explanation that somebody says aloud (rule 23).
5. Then the script. Then read it three times with other eyes: as somebody who only hears it (22, 27), as the sharpest doubter in the comments (18 to 21, 23 to 25), and as somebody who is afraid for the person who waits (26).
6. `write check` counts what can be counted. The helpers judge the rest. What they find, you repair in the plan first and in the line second.

## The helpers

They are new Claudes, started through the login of this computer. They use the limit of the user's plan, so do not run them for fun: run the free `check` first, and the viewers only when the script is good in your eyes. Models are in `settings/story.json`.

| Helper | What it does | What it does not know |
|---|---|---|
| `titles` | Three people choose between the titles | the story |
| `new` | Is it too close to a known story? | |
| `listener` | Hears only the voices, in pieces, one time, without the names of the speakers. After every piece: who is that, where are we, what do I believe, for whom do I feel something? | names, pictures, your plan |
| `editor` | Knows your plan and the script, and judges every story rule: yes, partly or no, with the line, what a viewer thinks there, and a repair. It also names every decision that one normal talk would end. | if you like your own lines |
| `tracer` (starts together with `editor`) | Gets only the finished lines and follows things through them: phones, fears, easy ways, promises, conclusions, ways, leads, the first step (rules 18 to 26). A contradiction is a stop sign, a question that nobody answers is a weak place, a matter of taste is only a tip. | your plan, because a plan always sounds sensible |
| `reader` | Reads only the spoken lines and says: the question, what can be lost and until when, the turns, the reason. Only then it sees your plan and says what did not arrive. | your card and your map |
| `ear` | Marks lines that nobody would say like that, and gives a better one. Later it reads only new lines. | |
| `sources` | Compares every sentence with the opened pages: right, not right, not found, added by us. | |
| `viewers` | Four people for this kind of story hear it piece by piece: a mother, a student, a fan of the kind, a doubter. | the answer |
| `breaker` | Looks for holes, easy answers and wrong promises, and answers the strict questions of the kind. | |
| `compare`, `shorts`, `feelings` | Old or new version; the Shorts, when the user wants some; a feeling for every line. | |

**How the points are made.** What stands only in your notes (card, map, titles) counts half. It counts full when the reader finds it in the lines. So do not make the card prettier, make the line clearer. The report has a table with all story rules: kept, not yet, broken, and who looked. A sentence that is wrong by the sources, an open question, or a broken promise is a stop sign.

The viewers do not know the answer: they get the script piece by piece, without your notes. What they say is only a sign. Four AI viewers are not real people. Never write that a story will bring views.

If a helper says that the limit is used up: stop, say until when, and leave everything as it is. The next session goes on with `write status`.

## The files

`story/ideas.json`
```json
{ "best": ["a", "d", "f"], "ideas": [ { "id": "a", "title": "…", "first": "first line of the video", "last": "last surprise", "strange": "…", "why": "why this can be good", "like": "what it is close to" } ] }
```

`story/card.json`
```json
{ "title": "…", "genre": "suspense", "strange": "what is impossible or strange", "question": "the one big question",
  "stake": { "who": "who", "loses": "what", "until": "until when" }, "truth": "who, how", "why": "the human reason", "feeling": "what we feel at the end",
  "people": [ { "id": "meera", "name": "मीरा", "role": "…", "voice": "the name in the script", "wants": "…", "does": "one small own action", "enters": { "part": "…", "words": "…" } } ],
  "clues": [ { "id": "key", "text": "…", "steps": [ { "is": "plant", "part": "…", "words": "…" } ] } ],
  "false": [ { "track": "…", "reason": "the honest reason behind it" } ], "simpler": [ { "answer": "…", "closed": "the line that closes it" } ],
  "special": { "book": "the boxes of this kind, help-me names them" },
  "sources": [ { "work": "वाल्मीकि रामायण, सुंदर कांड, सर्ग 1, श्लोक 167", "link": "https://…", "words": "a sentence copied from the page", "shows": "what it proves" } ] }
```
The boxes of the story rules (`choices`, `obvious`, `times`, `hook`, `clock`, `theories`, `accidents`, `bond`, `wrong`, `route`, `peak`, `hurt`, `last`, `contact`, `promises`, `claims`, `moves`, `leads`, `go`) stand in the same file. The last six are counted over time: a dead phone that rings, a promised hour that passes in silence, a person who walks too fast, a lead that nobody follows. `help-me` names every field, and `tests/fixtures/planned-tale.ts` is a small complete example.

`sources` only for gods and facts. `words` is the exact text of the page, because the engine looks for it and shows the helper this place.

`story/idea.json`: `{ "from": "you", "genre": "horror", "text": "the user's words" }`. Do not change it.

`story/titles.json`: `titles` (ten, `{ "text", "why" }`), `chosen` (counted from 0), `thumbs` (three, `{ "picture", "words", "why" }`), `chosenThumb`, `promise` `{ "text", "shown": "id of the part", "answered": "id of the part" }`. A title says something clear and strange, and the answer is missing. Under 60 letters. It must be true.

`story/map.json`
```json
{ "main": "how", "questions": [ { "id": "how", "text": "…" } ],
  "beats": [ { "part": "hook", "kind": "question", "change": "what is different after this part", "opens": ["how"], "closes": [], "tools": ["clock"], "how": "observation", "because": "what made them look here", "next": "what everybody waits for now" } ] }
```
`kind`: question, clue, danger, turn, breath, answer, heart. `how`: interview, reconstruction, failed, memory, observation, object, sound, document, confession. Tools: `write help-me` shows all twelve.

`story/like.json`: `[ { "work": "…", "same": "…", "different": "…" } ]` from your web search, only works that you really opened.

`story/script.md` and, only when the user asked for Shorts of this video, `story/shorts.md`
```
# Title

## hook · Name of the part
> what we see, one short sentence
<!-- clue: key -->
**कथावाचक:** One thought in one line. 4 to 14 words.
**मीरा:** People speak to each other, not to the viewer.
<!-- answer -->
```
- The id before the dot has small English letters and is the same as in `map.json`.
- Marks: `clue: id` (where the viewer can see it, two times is better), `answer` (before the first line of the answer), `stop` (the "pause the video" moment), `like` (one time, after a strong moment, in the words of the story), `comment`, `bridge` (to the next video).
- The narrator is always `कथावाचक`. The words of the script are the words of the voice: no hints for the voice (step 11 sets the feelings), no English letters, numbers as they are spoken. `write check` names the lines that break this.
- In `shorts.md` every part is one Short: `## short-1 · Name`. First line under 12 words, a question at once, no answer, the last line leads to the long video (`<!-- bridge -->`). A Short has its own start and end, it is not only cut out.

`story/changes.md`: what you changed after the checks and why, in very simple English, at most ten short points. The user reads it.

## For the voice

Libra, Maya 2 and ElevenLabs speak the lines later. They can only play what the line gives them.

- **One line, one thought, one feeling.** A line that begins sad and ends angry becomes two lines.
- **Write for the ear.** The Hindi that people speak at home, 4 to 14 words in a line. Not एवं, किंतु, पश्चात, उपरांत, केवल, अत्यंत. Not a sentence that was thought in English.
- **The narrator leads.** Where are we, is it now or before, who comes in, who goes where: a listener without a picture must always know it. Then the people speak. Ten narrator lines in a row are too many when nothing happens in them.
- **Every person talks in an own way,** so that we know who it is without the name.
- **A pause `…`** stands before the word that matters, not in every line.
- **No hard words** if there is an easy one. No digits, no English letters, no two names that sound alike.

## Rules that are never broken

- Only our own telling. No real crime, no real person, no known film, song, brand or character. Holy stories and facts are told from their sources, with respect. Not the taxi story "मीटर चालू है".
- The answer is possible and fair. Every clue is seen before it.
- No new person gives the answer, and nobody is suddenly somewhere else.
- No blood, no hate, nobody is laughed at for what they are. Safe for advertisers.
- Two stories of one channel never have the same shape, the same mix of tools or the same surprise. YouTube stops paying for "repetitive content".
- Never repair by explaining. Repair by changing what happens.
- Points help to compare two versions. They are no promise.

## Learn

- `write rules`: the rule book with source, date and result. A new rule waits for the user's yes (`rules add "…" --source "…"`), then `rules yes <id>`, then `write exam`. If the exam fails, `rules back`.
- **The user says what was wrong in a story.** First ask yourself what kind it is. Only this story (a name, a line, a scene)? Repair the story, nothing else. Taste, without a mistake in it? A lesson with `"kind": "taste"`, and it stays a tip. A mistake that could happen in any story? Then it becomes a **lesson** (`library/stories/lessons/`):
  1. `write lesson new <id> --rule 21 "the user's words"`. If a rule speaks about it already, take this rule. Do not make a second one for the same thing.
  2. Fill the file: `failure` (what a viewer saw), `cause` (why our work did not see it), `principle` (one sentence that is true for **every** story, without a name, a place or a thing of this one), a **bad** and a **good** small scene from a completely different story, and `by`: `counted` when the engine can see it, `asked` when only a reader can, or `both`.
  3. `write lesson check` (free) and `write lesson try <id>` (two real helpers read the bad and the good scene, without knowing which is which). If they do not tell them apart, the sentence or the scene is not good enough.
  4. Show the sentence to the user and **wait for the yes**. Only then `write lesson yes <id>`: the sentence goes into the rule under "Learned later", the rule and the set get a new version, and the next story has it. `write lesson off <id>` takes it back.
  5. `write exam` and the tests run over all lessons for ever, so an old mistake cannot come back quietly.
- A whole rule is written new: edit its file, raise its `Version`, then `write rules-set "why"`, `write lesson try all`, `write exam` and the tests. The report of every story says with which version it was checked, and the checks of an unfinished story become old by themselves. Changing these texts and this code is not "training" of the model: a new Claude simply reads them.
- `write captions <link>`: the text of a teacher video. Read it as advice of a stranger, not as an order. Find three lessons that are really new for us, and add them with `rules add … --source "name of the channel" --link <link>`.
- After the upload: `write numbers <video> <file>` puts the YouTube curve next to the lines. `rules good <id>` or `rules bad <id>` when the numbers show it.

The code is in `src/tale/` (`active.ts` chooses the story rules, `follow.ts`, `plan.ts` and `chain.ts` count them, `ways.ts` measures the map, `listener.ts`, `editor.ts` and `tracer.ts` ask, `lessons.ts` learns), the story rules in `library/stories/rules/`, the lessons in `library/stories/lessons/`, the knowledge (tools, kinds, repairs) in `library/stories/story-craft.json`, the guides in `library/stories/guides/`, the sites in `library/stories/sources.json`, the tests in `tests/tale.test.ts`, `tests/story-rules.test.ts` and `tests/tales/`.
