# Story engine and studio website: the options

The same option numbers as in [STORY-ENGINE-OPTIONS.pdf](../../STORY-ENGINE-OPTIONS.pdf). This file has the build notes for the next chat.

**Status on 28 December 2026: the user chose Pack C and story a. Numbers 1 to 24 and the website parts are built.** How to use it: [STORY-ENGINE.md](STORY-ENGINE.md). Numbers 18 and 23 only have their place, they need real numbers of uploaded videos. The script of story a waits for the user's yes. This file stays as the list of sources and reasons.

## How the user answers

Two things: **a pack or numbers, and story a or b.** Example: "Pack B, story a".

| Pack | Numbers |
|---|---|
| A, small | 2, 3, 4, 6, 7, 12, 13 |
| **B, my pick** | 1 to 17, 20, 22. After the first script the website with W1, W3, W4, W5, W6, W9 |
| C, everything | 1 to 24, W1 to W12 (18 and 23 need uploaded videos) |

- **Story a:** the missing bride (`videos/raaz-ka-naksha/case-01-dulhan/case.md`), first repaired. My pick, because place and people are already drawn.
- **Story b:** a new idea race.

Order after the choice: story engine, then the first script (11 to 12 minutes, 15 at most) through all checks, then the yes of the user, then the website, then the film.

## My advice: stars and accuracy (27 December 2026, asked by the user)

Stars = how much it helps the user now (one channel, first long video). Accuracy = how far its answer can be trusted: high = it counts, or it was tested with people; medium = right often, look yourself; low = taste, or no proof yet. These are Claude's own judgements from the sources below, not measurements.

Best (5 stars and high): **3, 4, 9, 11**. Pack A 3 stars, **pack B 5 stars (advice)**, pack C 3 stars. Story a 5 stars, story b 3 stars. The PDF shows this on page 3 and on every card.

| No | Option | Stars | Accuracy | Advice | Why |
|---|---|---|---|---|---|
| 3 | Question map | 5 | high | take it | Finds the boring minutes before we write. The turns behind it were tested on about 30,000 works. |
| 4 | Suspense box | 5 | high | take it | The best tested part. The same story got 4.85 of 7 with the danger shown first, 2.15 without danger. |
| 9 | Story breaker | 5 | high | take it | One hole can kill a mystery. In a test people liked plans with AI critics more: 85 against 58. |
| 11 | Real people test | 5 | high | take it | Free, and the best judges of all. Trust it when two people say the same. |
| 8 | Fresh viewers | 5 | medium | take it | Shows where people get lost. Very useful, but AI readers are not real people. |
| 15 | Title and thumbnail race | 5 | medium | take it | Without a click nobody sees the story. Tested with news titles, not with YouTube titles. |
| 2 | Story card | 4 | high | take it | An empty box is a fact, not an opinion. It costs only minutes. |
| 7 | Code check | 4 | high | take it | Free, and it counts the same every time. It cannot feel if a line is boring. |
| 16 | Promise check | 4 | high | take it | A clear yes or no. And in India YouTube removes videos with false titles. |
| 22 | Your notes | 4 | high | take it | Half is ready. It is exactly your taste, but not the taste of every viewer. |
| 1 | Idea race | 4 | medium | take it | A weak idea cannot be saved later. But nobody knows the winner before. |
| 6 | Line polish | 4 | medium | take it | You hear the difference at once. But what sounds good is also taste. |
| 10 | Is it new? | 4 | medium | take it | YouTube does not want to pay for very similar stories. A search cannot see every video. |
| 12 | One-page report | 4 | medium | take it | You decide from one page. It is only as good as the checks behind it. |
| 13 | Repair list | 4 | medium | take it | Saves time and keeps the good parts. The repairs are known lessons, not measured. |
| 18 | Test on YouTube | 3 | high | later | The most honest test, by real viewers. 5 stars when a long video is uploaded. |
| 23 | YouTube numbers | 3 | high | later | Real viewers show the exact line. 5 stars when a video has views. |
| 5 | Genre packs | 3 | medium | take it | You need only the suspense recipe now. The others come with the next channel. |
| 20 | Rule book | 3 | medium | take it | Keeps every lesson. It becomes strong after about 10 videos. |
| 14 | New against old | 3 | low | take it | Take it, but trust your own eye more. AI likes text that sounds like AI. |
| 17 | Like and subscribe moment | 3 | low | take it | It costs nothing. How much it brings, nobody can say before. |
| 19 | Shorts from the story | 3 | low | later | Can bring new people. If they go on to the long video is not sure. |
| 24 | Exam for the engine | 2 | medium | later | Useful when we have many rules. Too early now. |
| 21 | Teacher videos | 2 | low | later | Good tips, but most were never tested. You can send me a link here too. |

Website: W1 5, W2 4, W3 4, W4 3, W5 5, W6 4, W7 5, W8 3 (not built), W9 4, W10 3, W11 3, W12 2 (not built).

## What the user asked for

- A common algorithm for **all** channels, not only suspense: make the story, check it like a human, repair it, make it better day by day.
- A very suspenseful, unique first script, 11 to 12 minutes, 15 at most.
- More reasons to click, watch, like and subscribe. The honest limit is in the PDF: nobody can force a click.
- One website for everything: scripts, thumbnails, descriptions, hashtags, videos, several channels, see, edit, delete, add, generate. React, Node, Express, MongoDB, our own folders as storage with clear names.

## The algorithm

The same heart for every channel: **Question × Care × Turn + Truth.**

| Part | Meaning |
|---|---|
| Question | One strong question is always open. Before it closes, a new one opens |
| Care | We like somebody who can lose something, and we know until when |
| Turn | About every minute something changes, about three times everything flips |
| Truth | Possible, fair, and the title is not a lie |

Points out of 100, only to find weak places: start 20, questions 20, care 15, turns 15, clear and possible 15, end 15. Goal 80.

Five stop signs, points do not matter: the answer is not fair or not possible; the title is not true; too much like another story; a real person or case is blamed; not safe for ads.

**No fixed pattern.** YouTube does not want to pay for videos with the same template or the same storyline again and again. The rules stay, the shape of the story changes every time.

## Who does what

| Role | Who | Knows the answer? |
|---|---|---|
| Writer | Claude with the skill of the channel | Yes |
| Code check | Our engine, free | Yes |
| 4 fresh viewers | New Claudes | **No** |
| Story breaker | One new Claude | Yes |
| Editor | Claude, only the weak places | Yes |
| Last yes | The user | Yes |

## Story engine, options 1 to 24

### Make the story

| No | Option | What it does | Packs | Build notes |
|---|---|---|---|---|
| 1 | **Idea race** | Ten ideas at once. Each one is only a title, a first line and a last surprise. Weak and old ones go out. You see the best 3 and choose 1. | B C | New command `studio story ideas <channel>`. Ten ideas as title + first line + last surprise in `story/ideas.md`. Throw out: seen too often, no fair answer, no human reason. The user picks. |
| 2 | **Story card** | What is strange, what is the question, who can lose what, until when, what is the truth, what do we feel at the end. If one box is empty, no script is written. | A B C | `story/card.md` or `card.json`: strange, question, can be lost, until when, truth, feeling at the end. The code refuses a script when a field is empty. |
| 3 | **Question map** | Which question opens, which one closes, what changes. One strong question stays open until the last minutes. | A B C | `story/map.json`: questions with open and close minute, turns, feelings. The code draws the bars and finds a minute with no open question. |
| 4 | **Suspense box** | Twelve tools for tension. The engine takes the 4 or 5 that fit this story, and never the same mix two times in a row. | A B C | The 12 tools below as data in the engine (`library/stories/`), with "used in" for every film, so that the mix is never the same two times in a row. |
| 5 | **Genre packs** | Six recipes for six kinds of video. I start with suspense. Another pack is made when you start another channel. | B C | One small file per genre in the engine: question, strongest tools, special check. A channel names its genre in its own box. Build suspense first. |
| 6 | **Line polish** | Every line is read again: shorter, clearer, an own way to talk for each person, a pause before the word that matters. | A B C | Last pass over the script: shorter lines, one voice per person, a pause before the word that matters, words that the voice says well (`settings/pronunciation.json`). |

### Check the story

| No | Option | What it does | Packs | Build notes |
|---|---|---|---|---|
| 7 | **Code check** | Our engine counts: first words, longest time with nothing new, names, how much people speak, clue before answer. | A B C | `src/story.ts` (`storyReport`), `src/originality.ts`, `library/map/check.ts` (`caseLogic`) exist. New: longest time with nothing new, number of names, title seen in the first 30 s, open questions from the map. |
| 8 | **Fresh viewers** | They read piece by piece and say what they want to know, whom they suspect, what is not clear, and where they would leave. | B C | Four NEW Claudes. The yes to this number is the user's yes to start helpers. Give the script in pieces and never the answer. Ask: what do you want to know now, whom do you suspect (in %), what is not clear, where would you leave. No marks out of ten. People: mother who only listens while cooking, student on the phone, detective fan, doubter. |
| 9 | **Story breaker** | It has one job: break the story. A simpler answer, a wrong time, a hole, an unfair clue. | B C | One new Claude with the full script and the truth table. Only job: a simpler answer, a wrong time, a hole, an unfair clue. |
| 10 | **Is it new?** | Compares with all our stories and searches the web for the same idea. No story shape two times in a row. | B C | `src/originality.ts` compares words, idea, people, places, camera, ending (50 % limit). New: story shape of the last film, and a web search for the same idea. |
| 11 | **Real people test** | Read the first two minutes to 2 or 3 friends and ask 5 questions. It costs nothing, and real people are better judges than AI. | B C | A one-page sheet with the 5 questions. The user writes the answers, they go into the report. |
| 12 | **One-page report** | All checks on one page: the tension curve, points, stop signs, the 3 weakest places and what I want to change. You say yes or no. | A B C | `check/report.html` (or on the website page W3): curve, points, stop signs, 3 weakest places, changes. Example on page 9 of the PDF. |

### Repair the story

| No | Option | What it does | Packs | Build notes |
|---|---|---|---|---|
| 13 | **Repair list** | Every weakness has a ready repair. Only the weak place is written again, so the good parts stay. | A B C | The repair table below as data. Only the weak lines are rewritten. |
| 14 | **New against old** | A new version stays only if fresh viewers like it more than the old one. After 3 rounds we stop, and the best one stays. | B C | Two versions without names to new fresh viewers: which one do you want to go on with? At most 3 rounds, the best version stays, all versions in `story/versions/`. |

### Click, like, subscribe

| No | Option | What it does | Packs | Build notes |
|---|---|---|---|---|
| 15 | **Title and thumbnail race** | Ten titles and three thumbnail ideas come before the script. If no title makes you want to click, we do not write that story. | B C | Before the script. 10 titles and 3 thumbnail ideas. The title must be clear and strange, and the answer must be missing. |
| 16 | **Promise check** | What the title says must be seen in the first 30 seconds and be answered in the video. | B C | Compare title and thumbnail with the first 30 s and with the answer. If it is not in the video, change the title or the story. |
| 17 | **Like and subscribe moment** | We ask one time, after a strong moment, in the words of the story. At the end one question for the comments and a bridge to the next case. | B C | One place in the film, after a strong moment, in story words. End: one question for the comments and a bridge to the next case. Never a reward for a like. |
| 18 | **Test on YouTube** | YouTube can show up to 3 titles or thumbnails to different people. The one with the most watch time stays. Only for long videos, after the upload. | C | Only in YouTube Studio, long videos, by the user. Write the result into `numbers/`. |
| 19 | **Shorts from the story** | The engine finds 2 or 3 moments that work alone in under 55 seconds and make people want the long video. | C | Find 2 or 3 moments under 55 s that work alone. The engine can already make the tall format. |

### Learn day by day

| No | Option | What it does | Packs | Build notes |
|---|---|---|---|---|
| 20 | **Rule book** | Every rule has a source, a date and a result. Every change is a new version, and we can always go back. | B C | `engine/rules/` or `lessons.md` as a real rule list: rule, source, genre, date, result, version. Change only after the user's yes. Undo is possible. |
| 21 | **Teacher videos** | You send a link, like today. The engine reads the video and gives 3 lessons. After your yes they go into the rule book. | C | Read the text of the video (captions came through headless Edge), give 3 lessons, ask, then write the rule. |
| 22 | **Your notes** | You say “boring here”. The engine asks if this is a rule for every video. After your yes it stays. | B C | Exists: `studio note <film> "text" --always` and the "Remember this" box. New: the engine asks if it is a rule for all films or only for this genre. |
| 23 | **YouTube numbers** | After the upload we put the YouTube curve next to the script and see at which line people left. Rules that were right get stronger. | C | The official Analytics API gives `audienceWatchRatio` for each part of the video, or the user copies the numbers. Put them next to the lines of the script. Needs uploaded videos. |
| 24 | **Exam for the engine** | Five test stories, two of them bad on purpose. After every new rule the engine must still find the bad places. | C | Five short test stories in `tests/`, two bad on purpose. Run after every new rule. |

## Website, options W1 to W12

**Built on 27 December 2026, before the user chose a pack** (they asked for the website first): W1 to W7, W9, W10 and W11, in `../../website/`. Two parts wait for the story engine: the tension curve and the report on the story page (W3). Not built: W8 (Ask Claude) and W12 (phone). When the user names a pack, only the numbers 1 to 24 are still open work.

| No | Option | What it does | My pick | Build notes |
|---|---|---|---|---|
| W1 | **Home** | All channels and videos as cards. Each card shows its step: idea, story, film, ready, uploaded. | first version | Reads `videos/<channel>/<video>/`. Status from the files that exist. |
| W2 | **Idea box** | Collect ideas, give stars, and turn one into a story card. | later | MongoDB list, can become a story card. |
| W3 | **Story page** | Card, script, curve and report side by side. Change a line and save. Old versions stay. | first version | Files in `story/` and `check/`. Every save is a new version. |
| W4 | **Picture page** | Every shot as a picture, in order. Click one and write what is wrong. | first version | The stills that `studio stills` makes. |
| W5 | **Video page** | A player for all versions. Stop and write a note at this second. Our engine can do this already. | first version | `src/review.ts` can do this now on port 4310. Move the same idea into the website. |
| W6 | **Upload kit** | Titles, thumbnails, description, hashtags, subtitles. With copy buttons the upload takes minutes. | first version | `src/publish.ts` writes title, description, tags, subtitles and thumbnail. Show them with copy buttons. |
| W7 | **Engine buttons** | Check, pictures, voice, preview, final video. One job at a time, with a progress bar. | later | Starts `studio check`, `stills`, `preview`, `final`. One job at a time: 8 GB memory. Never `studio approve` without the user's own click. |
| W8 | **Ask Claude** | New ideas, checks, repairs and titles directly from the page. It uses the limit of your Claude plan. | later | `claude -p` as a program on this PC (JSON output). Uses the plan limit. Own use only, never for other people. |
| W9 | **Files** | Add, rename and delete. Deleted things go into a bin and can come back. Shows how much space each video needs. | first version | Delete = move into `videos/_bin/`. Show space, clean `cache` and `build`. |
| W10 | **Calendar and numbers** | What comes when. Later also views and watch time of every video. | later | Plan and numbers. |
| W11 | **Channel page** | People, colours, voice, places and rules of each channel in one place. | later | Shows the box of the channel skill. |
| W12 | **On your phone** | The same pages on your phone at home, to watch a video and say yes. | later | Same pages in the home Wi-Fi. Only with a simple password. |

- Runs only on this PC (`127.0.0.1`), no login, no hosting. MongoDB is installed here as a Windows service and was running on 27 December 2026. The office PC must be checked.
- **Folders are the truth.** MongoDB holds only lists, steps, notes, ideas and jobs, and can be built again from the folders.
- No automatic upload. The user uploads in YouTube Studio with the copy buttons.

### Folder plan

```
videos/
├── raaz-ka-naksha/
│   ├── 01-dulhan/
│   │   ├── story/      card, script, old versions
│   │   ├── check/      reports
│   │   ├── work/       film.json, build, cache
│   │   ├── renders/    the videos
│   │   ├── upload/     title, text, hashtags, thumbnail, subtitles
│   │   └── numbers/    views, where people left
│   └── 02-…/
└── _bin/               deleted things, can come back
```

Names: `rkn-01-dulhan_long_v1.mp4`, `rkn-01-dulhan_short-2_v1.mp4`, `rkn-01-dulhan_thumb-a_v2.png`. A new version never writes over an old one.

Today the engine has `film.json, build, cache, renders, export, reports, approvals, voice/recorded, notes.jsonl`. All paths are made in one place (`paths` in `src/film.ts`), and the name of the final video in `src/cli.ts`. Change them only together with the tests, and move the old films in the same step.

## The suspense box (option 4)

| Tool | What it does | Example from the wedding case | From |
|---|---|---|---|
| **Show the danger early** | The viewer knows it, the people do not. A short shock becomes long fear. | We see the key in mama’s pocket. Nobody else does. | Hitchcock |
| **A clock** | Until when? Time runs, and everybody can see it. | “10:30 तक नहीं मिली, तो बारात लौट जाएगी।” | thriller lesson |
| **Close the ways out** | One way after the other fails, until nothing seems possible. | Main gate: camera. Back gate: locked. Rooms: empty. | a study with people |
| **New question first** | Open the next question before the old one is closed. | The guard lied. But why does the street have light? | your video 1 |
| **Yes, but…** | Every answer makes it worse, never easier. | The key is found. But it is in mama’s hand. | Shorts |
| **The wrong person** | A strong false track that has an honest reason. | The groom wrote: “बस दस मिनट… फिर सब बदल जाएगा।” | Agatha Christie |
| **A clue in plain sight** | The viewer sees it and does not understand it. | Riya wears the red bangles of the bride. | Agatha Christie |
| **Promise and remind** | Say early what will be answered. Remind two times. | “जवाब इसी नक्शे में है।” | your video 2 |
| **Silence** | A short line. A pause. Then the word. | “चेहरा… किसने देखा?” | TED-Ed |
| **Let them breathe** | After a high point a calm moment or a small laugh. Then higher. | Pihu guesses, and she is wrong again. | HimanshuG |
| **Turn the story** | What we believed is wrong. About three big turns are enough. | “ये मत पूछो कहाँ। पूछो… कब।” | economist J. Ely |
| **A human reason** | The answer must touch us, not only be clever. | She did it for नानी. | your video 2 |

## The recipes (option 5)

| Kind | Question | Strongest tools | Special check |
|---|---|---|---|
| **Suspense, crime puzzle** | What really happened? | clock, wrong person, clue in plain sight | Is it possible and fair? |
| **Horror** | What will happen to them? | danger early, silence, ways out close | No cheap shock, safe for ads |
| **Divine** | Will faith win, and how? | a hard test, wonder, calm moments | Right by the holy books, full respect |
| **Family, emotional** | Will they find each other again? | a secret, a small act, a late truth | Real feeling, no forced tears |
| **Comedy** | How much worse can it get? | yes but, a wrong belief | Do fresh viewers laugh? |
| **Facts, what if** | Why is it like this? | guess first, then the test, then surprise | Every fact has a source |

## The repair list (option 13)

| Weak | Repair |
|---|---|
| Nobody asks anything at the start | The strange fact comes first, the introduction goes out |
| Too long with nothing new | A new question, a turn, or a cut |
| The viewer does not care | Show who loses what, and until when. Add one small human act |
| The same step again and again | Each step must make it worse or turn it |
| Almost everybody guesses the end | A stronger false track, or one more turn after the answer |
| Nobody could ever guess it | One more fair clue, said two times in different words |
| Tension is high for too long | A calm moment or a small laugh, then higher |
| The end is flat | Keep one question for the last minute |
| Too many people, too many names | At most five names, two small roles become one |

## First look at case 01, the missing bride

My own reading of the draft, no fresh viewers yet: start 17/20, questions 12/20, care 11/15, turns 9/15, clear 14/15, end 7/15. Together 70.

1. **2:20 to 5:50** has three suspects and three times the same step. Repair: each suspect breaks something that we believed, and mama comes back two times.
2. **Many people will guess "another girl under the veil"**, because they know it from films. Repair: Pihu says it early, a photo seems to prove her wrong, later we see why the photo was wrong.
3. **After 7:20 everything is answered**, but 2 minutes 40 are left. Repair: keep "who switched off the light, and why?" for the last minute.

Two ideas from the example on page 6 of the PDF, not checked for "is it new?" yet:

- **लिफ़्ट में चार चढ़े, तीन उतरे:** the lift never stops on the way. Possible answer: the fourth person leaves inside the big box. Clue in plain sight: one man carries the box in, two men carry it out.
- **पूरे गाँव के ताले खुले, चोरी कुछ नहीं:** possible answer: the old lock maker opened them all in one night, because he learned that one key opens every lock he ever sold, and nobody believed him. A human reason, nobody is bad.

## What was measured, and what we do with it

| Finding | What we do | Option |
|---|---|---|
| [Brewer and Lichtenstein 1981](https://sites.ualberta.ca/~dmiall/694Empirical/Brewer_Lichtenstein_1981.htm): the same drive home, liking from 1 to 7. Danger shown first 4.85, danger first with more warnings 4.30, hidden danger and shock 4.30, no ending 3.85, end told first 3.65, no danger 2.15 | Show the danger early, do not tell the end | 4 |
| [More turns, more liked](https://utoronto.ca/news/narrative-reversal-key-telling-great-story-books-film-and-tv-shows-study): About 30,000 films, shows, books and money appeals: the ones with more and bigger turns did better. Books with the most turns were downloaded more than twice as often. | Something changes about every minute. | 3 |
| [Fewer ways out, more tension](https://arxiv.org/abs/2402.17119): An AI planned stories in which one way out after the other fails. In 85 of 100 comparisons people found them more tense. Normal AI stories won 12. | Plan the failures before the script. | 4 |
| [Not too empty, not too full](https://www.nature.com/articles/s41598-024-81575-9): 8,977 headline tests: too vague gets fewer clicks, too much detail also gets fewer clicks. | The title shows the riddle, never the answer. | 15 |
| [Critics make AI stories better](https://arxiv.org/abs/2410.02428): People judged 300 pairs of story plans. Plans that went through three AI critics got 85 for “interesting”, plans without critics 58. | The writer never checks alone. | 9 |
| [AI cannot measure tension well](https://arxiv.org/abs/2508.15794): Ten AI models were tested. They see that a text wants to be tense, but not how much, and not where it rises or falls. | We ask fresh viewers for questions and guesses, not for marks. | 8 |
| [AI likes its own text](https://arxiv.org/abs/2404.13076): AI judges gave their own texts better marks than people did. | Checkers never see who wrote it. You have the last word. | 14 |
| [J. Ely](https://freakonomics.com/podcast/how-to-create-suspense/): the best number of twists in a mystery is small, probably around three | About three big turns | 4 |
| [Writer and editor rounds](https://arxiv.org/abs/2605.29625): most of the gain comes in the first 2 or 3 rounds. Measured by AI only | At most 3 rounds | 14 |

## Rules of YouTube that we must keep

- [Money rules](https://support.google.com/youtube/answer/1311392?hl=en): no template videos, no very similar storyline in many videos. A series with a different story each time is fine, and AI pictures of characters and stories that we invented are fine.
- [Click rate](https://support.google.com/youtube/answer/7628154?hl=en): half of all channels and videos have 2 to 10 %.
- [Title tests](https://support.google.com/youtube/answer/16391400?hl=en): up to 3 titles or thumbnails, the most watch time wins, long videos only.
- [Where people leave](https://support.google.com/youtube/answer/9314415?hl=en): the report needs a video of 60 seconds or more and 100 views. YouTube has no official average.
- [Fake clicks](https://support.google.com/youtube/answer/2801973?hl=en): asking for a like, comment or subscribe is fine. Rewards for it are not.
- [Clickbait in India](https://blog.google/intl/en-in/products/platforms/strengthening-enforcement-against-egregious-clickbait-on-youtube/): videos whose title or thumbnail promises something that is not in the video are removed.
- [AI label](https://support.google.com/youtube/answer/14328491?hl=en): not needed for help with script, title or thumbnail. Needed for realistic AI content.
- [Recommendations](https://support.google.com/youtube/answer/16089387?hl=en): videos made with AI can be recommended as widely as others.

## Cost and time

- No extra bill: Claude helpers use the limit of the Claude plan ([source](https://support.claude.com/en/articles/15036540-use-the-claude-agent-sdk-with-your-claude-plan)). Measure on the first story how much one check needs, and tell the user.
- My working time, compared with the last big job (channel skill and sample film: 2 hours 20 minutes): story engine about 2 hours, first script about 1 hour, first website version about 2 hours.
- Rendering a 12-minute film: about 1 to 1.7 hours (35 seconds took 2:43 to 4:51 minutes). Space: about 0.8 GB for the video, about 4.5 GB with work files.

## All sources

**Your two videos**

- [DecodingYT, storytelling for addictive videos](https://youtu.be/PvWWKx1KeNE)
- [Abhay PS Rajawat, 5 storytelling tips](https://youtu.be/7F0Qb4RCr6s)

**Other videos (26 read, the most useful)**

- [TED-Ed: how to make a story suspenseful](https://youtu.be/xjKruwAfZWk)
- [TED-Ed: Agatha Christie](https://youtu.be/98pNh3LtV8c)
- [Hitchcock: the bomb under the table](https://youtu.be/DPFsuc_M_3E)
- [7 things of a thriller](https://youtu.be/uvi7zl86Zrg)
- [StudioBinder: time, stakes, not knowing](https://youtu.be/FHXh_uy6gT4)
- [The Closer Look: Knives Out](https://youtu.be/eRhW6RgSm3E)
- [Kallaway: hooks](https://youtu.be/2byPP_9F0-Q)
- [Kallaway: scripts](https://youtu.be/7I50PECz7SU)
- [HimanshuG: storytelling science](https://youtu.be/qSeXh7V3GXI)
- [NSB Pictures: art of storytelling](https://youtu.be/D5RkABUQfkM)
- [Aastha Bhatt: 8 steps](https://youtu.be/qNXh2P1vwg8)
- [DecodingYT: scripts](https://youtu.be/M3fc6wzx9eI)

**Tests with people**

- [Brewer and Lichtenstein 1981, story order](https://sites.ualberta.ca/~dmiall/694Empirical/Brewer_Lichtenstein_1981.htm)
- [Knight and others 2024, turns](https://utoronto.ca/news/narrative-reversal-key-telling-great-story-books-film-and-tv-shows-study)
- [Xie and Riedl 2024, suspense by AI](https://arxiv.org/abs/2402.17119)
- [Le Quéré and Matias 2025, headlines](https://www.nature.com/articles/s41598-024-81575-9)
- [CritiCS 2024, AI critics](https://arxiv.org/abs/2410.02428)
- [AI and suspense 2025](https://arxiv.org/abs/2508.15794)
- [AI judges like their own text, 2024](https://arxiv.org/abs/2404.13076)
- [Writer and editor rounds 2026](https://arxiv.org/abs/2605.29625)
- [J. Ely on the number of twists](https://freakonomics.com/podcast/how-to-create-suspense/)

**YouTube’s own pages**

- [Rules for earning money](https://support.google.com/youtube/answer/1311392?hl=en)
- [Where people leave](https://support.google.com/youtube/answer/9314415?hl=en)
- [Test titles and thumbnails](https://support.google.com/youtube/answer/16391400?hl=en)
- [Click rate](https://support.google.com/youtube/answer/7628154?hl=en)
- [How recommendations work](https://support.google.com/youtube/answer/16089387?hl=en)
- [Fake clicks and false titles](https://support.google.com/youtube/answer/2801973?hl=en)
- [Clickbait in India](https://blog.google/intl/en-in/products/platforms/strengthening-enforcement-against-egregious-clickbait-on-youtube/)
- [AI label](https://support.google.com/youtube/answer/14328491?hl=en)

**Claude**

- [claude -p uses your plan limit](https://support.claude.com/en/articles/15036540-use-the-claude-agent-sdk-with-your-claude-plan)
- [How a program can start Claude](https://code.claude.com/docs/en/headless)
