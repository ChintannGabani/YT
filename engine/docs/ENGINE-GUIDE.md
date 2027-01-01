# Engine guide

This engine turns a **script file** into a **finished Hindi animated video**: voice, moving characters, lip movement, captions, music, sound effects, thumbnail and subtitles. Everything runs on your own computer and is free to use.

**One engine, many channels.** Each channel has its own skill with a box of its own people, places, things, voices and colours (section 14). Sections 4 to 8 are about the old styles soft and ink; their films were deleted on 30 December 2026, the code stays. For the map mysteries read section 14 and the skill `raaz-ka-naksha`, for the clay horror stories section 14 and the skill `mitti-ke-putle`, for the what-if stories in the cartoon look section 14 and the skill `kal-subah-se`.

You give the idea. Claude writes the script. The engine makes the film. You watch it and say what to change.

---

## 1. Start here

Open a terminal in the `engine` folder and type:

```
.\studio doctor                      is everything installed?
.\studio list                        your films
.\studio preview 500-gawah --draft   make a quick, small version without a voice
.\studio review 500-gawah            watch it in the browser and write notes
```

The samples show the look of each channel: `500-gawah` (map), `kori-mitti-paint` (painted, the look of the horror channel since 30 December 2026) and `pehla-cup` (cartoon). `kori-mitti` is the same horror sample in the old clay look. They have no chosen voice yet, so use `--draft`.

**The easy way:** just tell Claude what you want in normal words. For example: *"Make a 2 minute sad story about a rickshaw driver and his daughter, night, rain, Short format."* Claude writes the script and runs the commands.

## 2. How a film is made

**First the story, then the film.** A new story is written and tested with `studio write …`, see [STORY-ENGINE.md](STORY-ENGINE.md). It begins with ten ideas or with your own idea, and there are seven kinds with an own guide: mystery, horror, gods, family, comedy, what if, facts. The film starts after the user's yes to the script.

```
 your idea
    ↓
 film.json  (story, who speaks, camera, actions)   ← Claude writes, you approve the story
    ↓
 check      mistakes, copyright names, too close to an old film?
    ↓
 voice      Python makes each line, then finds the time of every word
    ↓
 timeline   every shot gets exactly the length its voice needs
    ↓
 ┌─ picture   each frame drawn in code: place, light, people, rain, captions
 └─ sound     voice + footsteps + effects + background + music written for the scene
    ↓
 video      joined, loudness set for YouTube, then inspected
    ↓
 you watch, write notes, approve
    ↓
 export     video, subtitles, thumbnail, title text, rights list
```

**Why the sound always matches:** the voice is made first and it decides all the timing. Lips follow the real loudness of the voice. Footsteps use the same walk as the picture. If you change a line, everything after it moves by itself.

**Why changes are fast:** every finished shot is kept. Change one shot and only that shot is drawn again. Change only the music and no picture is drawn at all.

## 3. Commands

| Command | What it does |
|---|---|
| `studio doctor` | checks the computer |
| `studio new my-film --title "नाम" --format wide` | new film folder with a small working script |
| `studio new my-film --title "नाम" --shape kindness` | the same, but with a full story skeleton: 12 shots with hints in `[ ]` to replace |
| `studio story my-film` | does the story grab, keep moving and pay off? Gives points out of 100 and says what to fix |
| `studio new my-case --channel raaz-ka-naksha` | a new video of a channel, with a working map script |
| `studio samples raaz-ka-naksha` | draws pictures of everything in the box of a channel. Add a name (`people`, `things`, `clues`, `acts`, `outfits`, for a painted, clay or toon channel also `moods` and `cards`, or a place) for only that one |
| `studio list` | the channels, your films and what you approved |
| `studio show characters` | what scripts can use. Also: moods, gestures, poses, props, worn, places, sounds, music, camera, voices, looks (clothes and hair), style (picture looks), shapes, beats, cards. With `--channel <name>`: people, places, spots, things, clues, walls, acts, outfits, actions, camera, voices |
| `studio character maa` | picture of a character in every mood |
| `studio check my-film` | script mistakes, copyright names, likeness to older films, and mistakes in the pictures (see "The picture check") |
| `studio stills my-film` | one picture per shot in seconds. Best way to look at a new script |
| `studio voice my-film` | the voices of a film: list, feelings, hard words, add, use (section 5) |
| `studio preview my-film` | small quick video with real voice and sound |
| `studio final my-film` | full 1080p video, then inspected |
| `studio versions my-film` | every full preview and every final that was made, as version 1, 2, 3, with what changed. `studio versions my-film 1 3` shows the difference of two, shot by shot |
| `studio back my-film 1` | film, script and video become those of version 1 again. It gets the next number, so nothing is lost. Only the user decides this |
| `studio review my-film` | opens a page where you watch and write notes at the exact moment |
| `studio note my-film "text" --shot s3` | save a note. Add `--always` to remember it for every film |
| `studio listen my-film` | speech recognition finds lines that are hard to understand |
| `studio approve my-film story` | also `preview` and `final` |
| `studio export my-film` | makes the upload folder. Works only after you approve the final |
| `studio clean my-film` | deletes old cached shots to free space |

**Versions** (`src/versions.ts`): `videos/<channel>/<film>/versions/v<n>/` holds `video.mp4`, `film.json`, `script.md` and `version.json`. `preview my-film --why "the door is easier to see"` keeps your sentence with it. Five previews stay (two when less than 4 GB are free), finals always. The same video again makes no new version. Several previews of one work of Claude on the website are one version (`STUDIO_WORK`). The voices are not copied: every sound stays in `voice/takes/`. People and places that were drawn better later stay better when you go back; only the old video shows them as they were. Git ignores the folder.

Options for `stills`, `preview` and `final`: `--format short` makes a vertical version of the same film, `--shot s3,s4` makes only those shots, `--draft` (preview only) skips the voice, `--large` (preview only) draws the preview in the full size of the final film, and `--drawing ink` draws the film as an ink comic (see "Drawing style").

## 4. The script file

`videos/<channel or stories>/<name>/film.json`. A film has **scenes** (one place and time), and a scene has **shots** (one camera view).

```json
{
  "schema": 1,
  "title": "आधी छतरी",
  "language": "hi",
  "format": "wide",
  "logline": "one sentence about the story",
  "cast": { "raju": { "character": "raju" }, "kaka": { "character": "kaka" } },
  "music": { "mood": "tender", "key": "D", "tempo": 66 },
  "scenes": [
    {
      "id": "baarish",
      "place": { "type": "village", "time": "evening", "weather": "rain" },
      "mood": "sad",
      "shots": [
        {
          "id": "s1",
          "note": "why this shot exists",
          "camera": { "framing": "full", "focus": ["raju", "kaka"], "move": "push-in" },
          "actors": [
            { "who": "raju", "x": 0.6, "facing": "left", "mood": "worried" },
            { "who": "kaka", "x": 0.2, "facing": "right", "hold": "umbrella" }
          ],
          "lines": [{ "who": "kaka", "text": "अरे बेटा! इतनी बारिश में अकेले?", "mood": "worried" }],
          "actions": [
            { "at": 0, "who": "kaka", "do": "walk", "to": 0.42 },
            { "at": "L1.end", "who": "raju", "do": "look", "to": "kaka" }
          ]
        }
      ]
    }
  ],
  "thumbnail": { "shot": "s1", "at": 1.2, "text": "आधी छतरी" },
  "youtube": { "title": "...", "description": "...", "tags": ["hindi kahani"] }
}
```

**Title:** `"titleCard": { "shot": "t1" }` shows the title in that shot, after the hook. This is the best way: the first words then start at once. Without `shot` the title comes at the very start. `"seconds"` and `"y"` (0 top, 1 bottom) set how long it stays and how high it sits. `false` removes it. `"subtitle"` adds a small line under it.

**End card:** `"endCard": { "text": "आप होते तो क्या करते?", "sub": "कमेंट में लिखिए", "seconds": 3.6 }` darkens the last picture and asks the viewer one question. Its time is added after the last shot.

**Look:** `"look": "divine"` for the whole film, or inside one scene. See "Looks" below.

### Shot

| Setting | Meaning |
|---|---|
| `lines` | what is said. `who` is a cast name or `narrator` |
| `lead`, `hold` | seconds of quiet before the first line and after the last one. **A long `hold` after a strong line is what makes people feel it** |
| `seconds` | length of a shot with no words |
| `transition` | `cut` or `fade` (`dissolve` works as a fade today). New scenes fade by themselves |
| `captions` | `false` hides captions in this shot |
| `beat` | the job of this shot in the story: hook, question, title, setup, rehook, twist, payoff, moral. Used by `studio story` |

Actors keep their place, mood and props from the shot before in the same scene. Write only what changes.

### Line

| Setting | Meaning |
|---|---|
| `text` | what the caption shows |
| `say` | what the voice reads, if a word sounds wrong |
| `mood`, `gesture` | face and hand movement that start with the line |
| `pause` | quiet after this line |
| `voice` | another voice for this line |

### Actor

`x` is 0 (left) to 1 (right). Outside that is off screen. `z` is 0 (near) to 1 (far). `facing` is left or right. `turn` is 0 (faces us) to 0.9 (from the side). Also `mood`, `pose`, `seat`, `hold` (far hand), `holdNear`, `hidden`. For the charpai use `"pose": "sit", "seat": 112, "z": 0.62`.

### Action

`at` says when. Use seconds (`1.5`), or better, tie it to the voice, so it stays right when the voice changes:

| Write | Means |
|---|---|
| `"L1"` | when line 1 starts |
| `"L1.end"` | when line 1 ends |
| `"L1.w3"` | when the third word of line 1 is spoken |
| `"L1:बत्ती"` | when this word of line 1 is spoken. The start of the word is enough. The best way for cards, marks and lamps |
| `"n4"`, `"n4.end"`, `"n4:बत्ती"` | the same for a line that has the id `n4`, also from another shot of the scene |
| `"end-1"` | one second before the shot ends |
| `"L2.end+0.5"` | half a second after line 2 |

| `do` | Extra settings |
|---|---|
| `walk`, `run` | `to` (0 to 1), `z`, `dur` |
| `enter`, `exit` | `from` or `to`: left, right |
| `turn`, `look` | `to`: left, right; or an actor, up, down, camera, away |
| `sit`, `stand`, `kneel` | `kneel` goes down on both knees. `walk` or `stand` gets up again |
| `hug` | `to`: the other person, `dur`. The one who hugs walks close, a much taller person kneels by itself, both hold each other with closed eyes. Without `to` it is only an arm gesture, so always write `to` |
| `mood`, `pose` | `name` |
| `hold`, `drop`, `give` | `prop`, `hand` (near, far), and `to` for give |
| any gesture | `dur` |
| `sfx` | `name`, `gain` (dB) |
| `lights` | `value`: on, off, flicker |
| `lightning`, `shake` | thunder follows lightning by itself |
| `music` | `value`: off, on. Silence at the right moment is powerful |
| `card` | big words on the picture: `text` (up to 34 letters), `sub`, `style`, `dur`. Styles: `word`, `number` (counts up), `place` (where and when, in the corner), `question`. The card finds a spot away from faces by itself. `y` sets the height by hand |

### Camera

`framing`: wide, full, medium, close, extreme. `move`: static, push-in, pull-out, pan-left, pan-right, tilt-up, tilt-down, drift, follow. `focus`: one actor, a list, or `{ "x": 0.5, "y": 0.4 }`. `amount` makes the move bigger or smaller.

### Drawing style

There are two ways to draw the same film. Script, voice, sound, movement and camera stay the same.

| Style | What it looks like |
|---|---|
| `soft` | the first style: rounded cartoon people, soft colours |
| `ink` | a printed comic: black brush lines, hatching, strong light, few colours |

Choose it for one run with `--drawing ink`, for one film with `"drawing": "ink"` in `film.json`, or for every film in `settings/style.json`. The files get their own names (`my-film-short-ink-preview.mp4`), so both versions can stay next to each other. A yes for one version is not a yes for the other.

The ink style has 5 places today: village, room, market, ghat, courtyard. `check` says so when a film needs another one. All characters work in ink. Places, props and moods you add to the soft style must also be drawn in `library/ink/`.

### Looks

One word changes the light and colour of a film or a scene. The normal look for all films is `look` in `settings/style.json`.

| Look | For |
|---|---|
| `cinema` | the normal channel look: light on the people, soft glow, long shadows, painted paper |
| `storybook` | bright, for children and happy stories |
| `divine` | golden and glowing, for faith and wonder |
| `horror` | cold, dark and empty |
| `memory` | faded and warm, for the past |
| `monsoon` | wet, blue-green evenings |
| `plain` | flat, as the engine was at first |

### What exists today

Run `studio show ...` for the full, current list.

- **Moods:** neutral, calm, happy, tender, shy, proud, sad, crying, worried, scared, surprised, shocked, angry, sly, laughing, thinking, tired, determined
- **Gestures:** wave, point, reach, ask, hand-chest, namaste, think, shrug, nod, shake-head, cover-face, wipe-tear, scratch-head, sigh, bow, raise-hand, clap, look-around, hug
- **Poses:** stand, sit, hands-on-hips, arms-crossed, hands-folded, hands-behind
- **Props:** umbrella, umbrella-closed, cup, steel-glass, letter, phone, book, newspaper, jhola, suitcase, tiffin, gift, matka, stick, diya, lantern, torch, flower. The diya, lantern, torch and phone really light up faces
- **Places (16):** village, field, forest, highway, dhaba, market, city, roof, temple, ghat, station, school, hospital, haveli, courtyard, room. Many have extras, for example `"train": true` at the station or `"ruined": true` in the haveli. Time: dawn, morning, day, evening, dusk, night. Weather: clear, cloudy, rain, storm, fog
- **Scene moods** (colour and music): tender, sad, hopeful, happy, calm, mystery, tense, scary
- **Characters (27):** children raju, meena, gudiya; young riya, rohan, bahu, nisha, arjun; parents maa, papa; old kaka, dadi, nana; work teacher, doctor, havaldar, dakiya, driver, chaiwala, kisan, lala, stationmaster; faith and old times pujari, sadhu, raja, rani; and chhaya for scary stories
- **Worn things** (`extras` in a character file): turban, cap, crown, muffler, gamchha, stethoscope, garland, satchel, apron, bangles and more. See `studio show worn`

## 5. Voice

Every spoken line is a sound file. Three tools can make it, and you choose for every person which tool and which voice speaks: **Libra** and **Maya 2** (free, on this computer) and **ElevenLabs** (paid with credits, the best feelings). One person has one tool in the whole video, so the voice never changes in the middle.

**The easy way** is the page **Voices** of a video on the website: choose the voices, make the lines, listen, press "Use in the film". It is explained in [website/README.md](../../website/README.md).

| File in the folder of the video | What it is | Goes to GitHub |
|---|---|---|
| `voice/voices.json` | who speaks with which tool and voice, the feeling of a line, what you chose | yes |
| `voice/takes/` | every sound that was made, so nothing that cost credits is lost | no, it stays on the computer that made it |
| `voice/recorded/` | the chosen sounds, the film uses these. `chosen.json` says which tool and voice made each one | no, since 1 January 2027 (only the old bride film is there) |

In the terminal:

| Command | What it does |
|---|---|
| `studio voice my-film` | every line: its name, who speaks, the feeling, and if a sound is chosen. `--missing` shows only lines without a sound, `--tool libra` looks at one tool, `--json` is for programs |
| `studio voice my-film add <line> <file> --tool elevenlabs --id <voice> --name "Viraj" --credits 29` | keeps a sound that was made somewhere else, for example by Claude in the chat |
| `studio voice my-film feelings` | Claude reads the script and gives every line its feeling. Only lines without one; `--all` does all again, but never your own choices |
| `studio voice my-film word "काव्या" "काव-या"` | a hard word: the voices say it like this, in every video. `--here` only in this one, `--tool libra` only with this tool, `--away` forgets it, `--right` means that it sounds fine |
| `studio voice my-film words` | the saved hard words, and the ones that the computer did not understand |
| `studio voice my-film use` | puts the chosen sounds into the film |

**The same care for every script of every channel** (since 29 December 2026):

- **Feelings.** Claude reads the whole script and gives every line one of the 17 feelings of `settings/voice-tools.json` ("when" says when each one fits). New stories get them by themselves before the report (`studio write feelings`), older videos with a button on the page. It costs no credits, only a little of the Claude plan. The order: your own choice, then Claude, then the `mood` in the film, then the usual feeling of the person.
- **Word check.** The computer listens to every new sound and compares it word by word. Libra and Maya 2 make a line with an unclear word again by themselves, at most two more times, and the best try counts. A line of ElevenLabs is only marked, because a new try costs credits. A film gets the same check with `studio listen`.
- **Hard words.** A word that a tool does not say clearly in two tries comes into the box "Hard words" on the page. Repair it once, and it is right in every video. The list for all videos is `settings/pronunciation.json`, for one channel `pronunciation` in its `channel.json`, for one video `pronunciation.json` in its folder. Only whole words change, and captions still show the right word. A finished film does not change.

- **Without a sound** `preview` and `final` stop and name the missing lines. `preview --draft` shows the pictures without a voice.
- **A Short** has its voices in the long video it belongs to. The same person with the same words is made only one time.
- **A changed word** in the script makes the line new: it needs a new sound. A changed comma does not.
- **A word sounds wrong?** Three dots at the line, then "A hard word". For one line only: "Say it differently".
- **Your own voice.** On the page: "…" at a line, then "My own recording". Or save it as `voice/recorded/<line id>.wav`, this file always wins. The line id is the shot id plus a number, for example `s3-1` is the first line of shot s3. Lips, captions and timing follow it.
- **Voices, feelings and prices of the tools** are in `settings/voice-tools.json`. One feeling (sad, whisper, angry and others) has a different sign in every tool, the file translates it.
- **Installing Libra and Maya 2:** part 3 of [OFFICE-SETUP.md](OFFICE-SETUP.md). ElevenLabs needs no key: the page works through Claude Code. Press "Connect ElevenLabs" on the page "Voices" and sign in once on each computer.

## 6. Music and sound

The engine composes its own music for each scene and plays it with its own instruments: piano, flute, santoor, tanpura, strings, bells. One theme runs through the whole film. The melody rests while people speak.

- `"music": false` in a scene means no music. A word such as `"music": "sad"` uses another mood.
- Louder or softer music in all films: `musicVolume` in `settings/style.json`.
- **Real sounds.** Since 26 December 2026 most effects and backgrounds are real recordings or are made from real recordings (`assets/sounds/`, all public domain). Footsteps, cloth and other repeated sounds have several takes, so they never sound copied. See all names with `studio show sounds`.
- **Far sounds of the place** come by themselves in quiet gaps outdoors: evening temple bells, a rooster in the morning, a dog or an owl at night. There are none in rain, and no farm animals in sad or tense scenes. Turn them off for all films with `"life": false` in `settings/style.json`, or for one scene with `"ambience": false` (this also removes its background).
- **The older sounds made from maths** are still there: `"sounds": "made"` in `film.json` or in `settings/style.json`.
- Your own licensed song: put the file in the folder `assets/` of the film, add `"file": "assets/song.mp3"` to `music`, and fill in `rights`.

## 7. Copyright safety

- Pictures, characters and music are made by this engine's code. The sound effects are either made by the code too or come from public domain (CC0) recordings. `assets/sounds/sounds.json` names the source of every one.
- Fonts have an open licence. It allows business use. For a voice from a website, its plan must allow videos that earn. The list is `settings/rights.json`.
- A file you add yourself is **blocked at export** until `rights` says where it came from and that commercial use is allowed.
- Names of known cartoon characters, films and brands are stopped (`settings/blocked-names.json`). Add more names when you think of them.
- `studio check` compares every new film with your old films, because YouTube does not pay for videos that repeat each other.

**What it cannot do:** the name list is not complete, and no tool can promise that YouTube will never complain. Do not retell stories from films, TV or books that someone owns.

## 8. What makes it look human

The engine already does this by itself: people move on every second frame like hand-drawn animation, blink irregularly, breathe, shift weight, look at whoever is speaking, prepare before a gesture, and plant their feet when they walk. The camera moves slightly, like a hand is holding it, and there is a little film grain.

But the human feeling comes mostly from the **story and direction**:

1. One small, real detail per scene (an old umbrella, a cracked cup) is better than big words.
2. Show it, then stop talking. Use `hold`.
3. Let characters speak. Use the narrator only for what the picture cannot show.
4. Change the camera size: wide, then close. Do not use four of the same in a row.
5. Give each important moment one gesture, not five.
6. End with a picture, not a lesson.
7. Record at least the main character with a real voice when you can.

### Feelings and movement

Every `mood` moves the whole body, not only the face. You write only the mood, the engine does the rest:

- **How they stand:** shoulders, back, arms, hands, feet. Fear: fists at the chest. Anger: wide feet, fists, leaning in. Sadness: hanging arms, low head.
- **Small movements that never stop:** trembling, sobbing, laughing, breathing hard, shifting weight. The feet stay in place.
- **A new feeling is acted:** a small sink, then the reaction, then it settles. Use `{ "at": "L1.w5", "who": "hari", "do": "mood", "name": "shocked" }` on the word that changes everything.
- **How they walk:** sad is slow and bent, angry is fast and strong, scared is short steps, old people are careful, children lift their feet.
- **Talking:** the hands move on some of the words, the listener nods now and then. An action or `gesture` in the script always wins.
- **Looking:** eyes go first, the head follows.
- **Giving:** `give` makes both people stretch out a hand.
- Hair, clothes, bag and loose arms come to rest later than the body.

The numbers are in `library/characters/feeling.ts`. This works in both drawing styles.

### The picture check

`studio check` and `studio stills` look at every shot and warn about: a face cut by the edge, a speaker who cannot be seen or is very small, words or a title on a face, two faces that cover each other, feet that are not on the floor, an arm that jumps, a gesture outside the picture, and two shots in a row that look the same. It says the shot and the second. It is advice and stops nothing. It cannot say if a picture is beautiful or if the acting fits the story.

### Story and hook

A viewer decides in the first seconds. This order works for a Short, and `studio story` checks it:

1. **Hook (0 to 4 s).** One strange, true fact of the story, in 8 to 12 words, with the main person already in the picture.
2. **Question (before 10 s).** One short question. The ending must answer exactly this.
3. **Title.** After the question, 2 to 3 seconds.
4. **Setup.** Who wants what, and who laughs at them. Let them speak.
5. **Rehook.** Every 20 seconds something new: a threat, a sound, a new place, a storm.
6. **Twist and payoff.** Answer the question in the last third. Then be quiet for a second (`hold`).
7. **End card.** One question that people want to answer in the comments.

The points measure **shape and timing only**. They do not know if a story is good, and a high number does not promise views. A slow, quiet film can have a low number and still be right.

A shape (`--shape`) is only a skeleton. Change the people, the place, the conflict and the ending every time. YouTube does not pay for videos that repeat each other.

## 9. Learning from you

- Notes are saved in `notes.jsonl` in the folder of the film with the shot and the second.
- "Remember for every film" also writes the note to `lessons.md`. Claude reads that file before writing any script.
- `reports/history.jsonl` in the folder of the film keeps every render: time, loudness, checks.
- YouTube numbers are not connected yet (see `ENGINE-PLAN.md`).

## 10. Where to change things

| I want to change | File |
|---|---|
| Captions, loudness, music level, grain, pauses | `settings/style.json` |
| Voices of a video | the page "Voices" on the website, or `voice/voices.json` of the video |
| Voices and feelings that the three tools have | `settings/voice-tools.json` |
| Speaking speed of a kind of person (it also sets the guessed length of a line without a sound) | `settings/voices.json` |
| How a word is spoken | `settings/pronunciation.json` |
| A character's face, clothes, hair | `library/characters/<name>.json`, then `studio character <name>` |
| New gesture or mood | `library/characters/acting.ts` |
| New prop | `library/props/index.ts` |
| New place | `library/places/outdoor.ts` or `indoor.ts` (parts to build with are in `kit.ts`), then add its name in `index.ts` |
| Light and colour of the picture | `library/looks.ts` |
| Ink style: pen and hatching, people, places, colours, words | `library/ink/`: `pen.ts`, `people.ts`, `places.ts`, `palette.ts`, `words.ts`. `stage.ts` puts them together |
| Story skeletons | `library/stories/shapes.ts` |
| New sound | a real one: `assets/sounds/sources.json`, then run `make.py` there (public domain only). From maths: `src/audio/sfx.ts` |
| Music style | `src/audio/music.ts` |
| The sound of the microphone | `src/audio/mic.ts` |
| Another free voice tool | one function in `voice/speak.py`, its voices and feelings in `settings/voice-tools.json`, its name in `VOICE_TOOLS` (`src/takes.ts`) |
| The map drawing: camera, light, walls, people, marks, cards | `library/map/` |
| Look, people, places, things, voices of one channel | the `box/` in the skill of the channel |

After code changes run `npm run typecheck` and `npm test`.

**Settings in `style.json`:** `fps` frames per second. `loudness` is -14 for YouTube. `animateOnTwos` true gives the hand-drawn feel, false is smoother. `grain` 0 to 8. `captions.style` is `word` (lights up each word) or `line`. `linePause`, `shotLead`, `shotHold` are the normal pauses in seconds. `duckDb` is how much the music drops under speech. `handheld` 0 means a locked camera.

## 11. How the code is built

TypeScript does everything that must be fast or exact for every frame. Python does the voice and listening. They only exchange files.

```
src/
  cli.ts        the studio command
  film.ts       loads a script, its characters and settings
  channel.ts    opens the box of a channel
  drawing.ts    chooses the drawing style: soft, ink, map, paint, clay or toon
  timeline.ts   voice lengths → exact frames; decides which shots changed
  motion.ts     acting: walking, looking, blinking, gestures, lips
  pictures.ts   the picture check: cut faces, words on faces, jumping arms
  camera.ts     framing and camera moves for wide and vertical
  frame.ts      draws one frame: place, light, people, weather, colour, words
  text.ts       fonts, captions, title, cards, end card
  render.ts     draws shots in parallel, keeps them, joins the film
  worker.ts     one drawing process
  takes.ts      the voices of a video: lines, tries, choices. The website uses the same file
  feelings.ts   Claude reads a script and gives every line its feeling
  voice-command.ts  the command "studio voice"
  voice.ts      gives every line its sound, asks Python for the word times, reads mouth movement
  audio/        synth.ts, sfx.ts (sounds by name), samples.ts (plays the real recordings), music.ts, mic.ts (warm near voice), staging.ts (which sound when), mix.ts
  checks.ts     script mistakes and copyright guard
  originality.ts  compares films
  story.ts      points for the shape of the story
  qc.ts         inspects the finished video
  moving.ts     measures if the picture lives: how long nearly nothing moves
  publish.ts    approvals, notes, subtitles, thumbnail, export
  review.ts     the review page (only on this computer)
library/        characters, props, places, looks, story shapes, ink (the comic style), map (the lit model on the desk), paint (painted layers, people with the movement of real people), clay (the handmade town at eye level, and the cartoon style toon)
voice/          speak.py speaks with Libra and Maya 2 and checks the lines, tts.py finds the word times, listen.py checks a film
settings/       things you can edit
../videos/<channel>/<name>/   film.json, notes, recordings, renders, reports, export
../.claude/skills/<channel>/box/   everything that belongs to one channel
tests/          automatic checks
docs/           this guide, the plan, work for later, history
```

## 12. If something goes wrong

| Problem | Do this |
|---|---|
| Anything strange | `studio doctor` |
| Red line from `check` | It says the shot and the mistake. Fix `film.json` |
| The computer stopped in the middle | Run the same command again. Finished shots are kept |
| The first voice line takes minutes | Normal. The model that finds the word times is loading |
| "No voice file for … lines" | Page "Voices" of the video, or `studio voice <film>`. Only pictures: `preview --draft` |
| Out of memory | Close the browser and other programs, then run it again |
| New computer | Follow [OFFICE-SETUP.md](OFFICE-SETUP.md): the programs, then `npm ci`, the voice tools from `voice/requirements-exact.txt`, then `studio doctor` |

## 13. Limits today

- Characters are shown from the front and three-quarter view. There is no back view, and no lying down.
- 16 places and 27 characters. More can be added when a story needs them.
- The free voices (Libra, Maya 2) are clear, but they show a feeling only sometimes. ElevenLabs is better there and costs credits. Nobody can hear a wrong feeling for you: the automatic check finds wrong words, lost words and long silence. One wrong letter inside a word is mostly not noticed.
- Cows, dogs, people walking by, a train and an auto rickshaw are part of the background only. They cannot act. Fights are not built.
- One film has not been tested above about one minute. Longer films should work, because sound is mixed scene by scene and shots are drawn one by one, but watch the first long one carefully.

## 14. Channels, and the drawings map, paint, clay and toon

### The box of a channel

`../.claude/skills/<channel>/box/`

| Part | What is in it |
|---|---|
| `channel.json` | name, drawing style, usual kind of story (`story`, for example `suspense`), picture settings, story-teller, voices, how words are spoken, blocked words, music, background |
| `people/*.json` | people of the channel: clothes, colours, hair, height, voice, job |
| `places/*.json` | one file for a place: rooms, doors, things, lamps, spots with names, crowds, background sounds (map, clay, toon) |
| `paint/*.ts` | the same for a painted channel: one file paints one place |
| `pieces/*.ts` | things and clue pictures, drawn by code |
| `samples/*.png` | pictures of all this. Made again with `studio samples <channel>` |

A script opens it with `"channel": "raaz-ka-naksha"`. Two channels never share a box, so they do not look the same. A new channel gets a new skill folder with a new box, and the engine finds it by itself (`studio list`).

### The map drawing

The place of the case is a small model on a wooden desk, seen from above at an angle. It has real light: lamps throw shadows, walls stop light, a power cut makes it dark. People walk by themselves around furniture and through doors, sit, talk with moving lips, and act.

- **A scene goes on.** People stay where they walked to, lamps stay off, marks stay on the map until `clear`.
- **`studio check`** also walks through the story: names that do not exist, people or marks outside of the picture, a way that does not exist, a walk that is longer than its shot, empty shots, three equal cameras. With a `case` block it checks if every person can be at the places in time and if every clue comes before the answer.
- **How to write it:** `../.claude/skills/raaz-ka-naksha/references/map-and-shots.md`. All actions with help: `studio show actions --channel raaz-ka-naksha`. All of them in one script: `references/every-move.json` there.

```
library/map/
  iso.ts        from metres to the picture
  textures.ts   wood, marble, grass, cloth ...      walls.ts   wall paint, windows, doors
  kit.ts        building blocks for things          world.ts   loads a place, sorts it, finds ways
  light.ts      lamps, shadows, moods of the day    plan.ts    the paper plan
  dolls.ts      people: clothes, faces, acts        scene.ts   who does what and when
  stage.ts      paints a frame                      marks.ts   ring, trail, flag, thread ...
  hud.ts        cards, title, captions              sound.ts   sounds that come from the scene
  check.ts      looks for mistakes                  samples.ts the sample pictures
```

**Speed on the home laptop** (4 cores, 8 GB): light and crowds are calculated once for each shot and kept in `cache/light`, then a frame takes about 0.05 to 0.2 seconds. Memory is about 0.5 GB for each of the 3 drawing processes.

### Near scenes: map and painted places in one film

A film of the map channel can have both kinds of pictures. A scene whose `place.type` is a painted place of the box (`box/paint/<place>.ts`) is drawn near, at eye level, by the painted drawing. Every other scene is the map. The script says nothing else.

- `src/near.ts` cuts the film into two smaller films, one for each drawing, and puts the pictures together again. The camera dives for half a second when the drawing changes. Write `"transition": "cut"` in a shot if you do not want the dive.
- Captions and the end card always look like those of the map.
- A person needs a second look for near scenes: `"paint": { "look": { … } }` in `box/people/*.json`. In a channel with `"people": "comic"` it is made from the map look by itself (`library/map/near-look.ts`); then `paint.look` only changes single things.
- Guests in the background: `paintGuests` and `showGuests` in `library/paint/comic/crowd.ts` (pattern: `gate.ts` of Raaz Ka Naksha).
- Hands: `touch`, `take`, `put`, `give` with `"who"` and `"to"`. The place says in `touch` what hands can use (`Touch` in `library/paint/place.ts`, pattern: `aspatal.ts`). `studio show near --channel <channel>` prints places, spots, things and actions.
- A painted place can say how dark its edges are (`gloom`, 1 = horror, 0.45 = a feast) and that it has its own seats (`seats: true`).
- How to write them: `../.claude/skills/raaz-ka-naksha/references/near-scenes.md`. Example: `videos/raaz-ka-naksha/bhola-ka-jhooth`.

### The painted drawing

Pictures as from a picture book: every place is painted in five to eight layers, people are drawn with ink lines and colour, and one lamp gives the light. The horror channel `mitti-ke-putle` uses it since the user's yes of 30 December 2026. No AI, no graphics card, no outside pictures.

- **People move like people.** Their joints come from recordings of real people (`engine/assets/moves/`, with `SOURCE.md` for origin and thanks). The code draws head, clothes, hands and faces round these joints, so one recording fits every person. Hands reach for what they hold, feet stand still on the ground while the body goes on, hair, scarf and lamp come to rest later.
- **Light.** Everything is painted in the colours of the day. A small picture of light (the hour, the lamps, the moon on people without a lamp) is laid over it. The lamp throws the shadow of a person on the wall.
- **Depth.** Far layers slide slowly, near ones fast. Fog, dust, rain and leaves lie between them.
- **A scene goes on** from shot to shot: people stay where they walked to, doors stay open, what fell lies there.
- **Two special rules in `studio check`:** somebody does something while we hear a line, and no picture stands still for more than 2 seconds. After `preview` and `final` the check "living picture" measures the finished film.
- **How to write it:** `../.claude/skills/mitti-ke-putle/references/shots-and-light.md`. **How to paint a new place, thing, person or movement:** `look-and-drawing.md` next to it. All actions with help: `studio show actions --channel mitti-ke-putle`. All of them in one script: `references/every-move.json` there.

```
library/paint/
  kit.ts        shapes, ink lines, brush strokes     walls.ts   plaster, boards, tiles, sky, trees, ground
  moves.ts      reads the recordings, steps          import-move.ts  brings a new recording into the engine
  acts.ts       what people do: recording and hands  swing.ts   what hangs and swings
  people.ts     bodies, clothes, hands, shoes        head.ts    heads, hair, beards, faces
  pen.ts        the pen, moods, colours of skin      doll.ts    a person as a small clay doll
  things.ts     lamp, stick, cup, letter, brush ...  place.ts   what a painted place is; keeps its sheets
  scene.ts      who does what and when, the camera   view.ts    from metres to the picture
  stage.ts      layers, light, shadows, fog, dust    title.ts   the title that a brush paints
  sound.ts      sounds that come from the scene      check.ts   looks for mistakes
  samples.ts    the sample pictures                  help.ts    the lists of "studio show"
  comic/        a second kind of people, calm and drawn as in a printed comic: poses set by hand, no recordings.
                A channel asks for them with "people": "comic" in its channel.json (now only raaz-ka-naksha).
                clothes.ts: body and sleeve have one line round them (shoulderOf, armUnder), the lower arm lies before scarf, sari and waistcoat.
                The same people stand on the map: library/map/comic.ts draws everybody of the cast (look: library/map/near-look.ts)
                face.ts: neck with the shadow of the jaw. clothes.ts: collar, band, opening, nape. hands.ts: drawJoined = folded hands. crowd.ts: guests in the background.
```

**Speed on the office PC** (i5-6500, 4 cores, 24 GB, no graphics card), measured on 30 December 2026 with 3 drawing processes: a small preview needs about 2 minutes for one minute of film, the full size (`--large` or `final`) 10 to 11 minutes. A 10-minute film in full size is about 1 hour 50 minutes (calculated). `engine/tmp/paint` holds the painted sheets and may be deleted at any time.

### The clay drawing

A small town made by hand, seen from inside at the height of our own eyes, by the light of one lamp. It is real 3D, calculated by our own code: no Blender, no graphics card, no AI picture. **The first look of the horror channel. The user chose the painted look instead (30 December 2026).** The old sample `kori-mitti` still opens in it (`"drawing": "clay"`, and `"older": ["clay"]` in the box), and the toon drawing stands on the same code.

- **Light.** Lamps throw real shadows, corners are darker, fog hangs in the air, near and far are soft as through a lens. A lantern in a hand is a real lamp. The camera finds the right brightness by itself, so that a face is never lost.
- **People** are one piece of clay with bones inside. They move twelve times a second, as in a stop-motion film, and the camera moves smoothly. They walk around things, open doors, sit, talk with moving lips and show their feeling in the face.
- **Paint.** A hand or a whole person can lose the paint (`bare`, `become`). The dead are bare grey clay.
- **A scene goes on** from shot to shot, as on the map. `studio check` finds names that do not exist, a way that is blocked, a speaker whose face is outside of the picture, walks and cards that need more time than the shot has.
- **A draft without voice is 6 dB lower** than a film with voice, or the quiet parts would come out much too loud.
- All actions in one script: `../.claude/skills/mitti-ke-putle/references/every-move-clay.json`.

```
library/clay/
  shape.ts      points, blocks, pots, tubes         sculpt.ts  clay that melts together
  surface.ts    plaster, boards, brick, cloth ...   film.ts    the renderer: light, shadow, fog, lens
  light.ts      hours of the day, kinds of lamps    kit.ts     building blocks for things
  place.ts      rooms, doors, windows, ways         people.ts  faces, clothes, bones, moods
  acts.ts       standing, walking, sitting ...      scene.ts   who does what and when, the camera
  stage.ts      paints a frame, the light meter     words.ts   captions, cards, title in clay
  sound.ts      sounds that come from the scene     store.ts   keeps finished people and surfaces
  check.ts      looks for mistakes                  samples.ts the sample pictures
```

**Speed on the office PC** (i5-6500, 4 cores, 24 GB, no graphics card), measured on 29 December 2026: a preview needs about 5 to 8 minutes for one minute of film, with 3 drawing processes of about 0.4 GB each. In full quality one new picture needs about 2.6 seconds and 0.7 GB, so about 15 to 20 minutes for one minute of film (calculated from single pictures, no full film was made yet). Shots that did not change are kept. `engine/tmp/clay` holds finished people and surfaces and may be deleted at any time.

### The toon drawing

The same stage as clay (`library/clay/`), with other people, other light and other cards: cartoon people with big heads and a dark line around them, in bright real rooms and lanes. The what-if channel `kal-subah-se` uses it. `"drawing": "toon"` stands in the box.

- **People.** Round heads, faces painted new for every frame on the head, two tones of colour with a hard edge, a line that is equally thick near and far. Things in the hand and things with `ink` get the line too.
- **Light.** `dawn` is 5:47 in the morning. The hours of this drawing are clear and warm, and faces stay readable at night.
- **Own actions:** `rule` (the new rule on a card), `vote` (a question with two buttons), `magic` (a burst of light where something appears). `time`, `word` and `letter` have their own look. No `bare` and `become`: these belong to clay.
- **The title** takes the words of the show from the box (`words.tag`): "कल सुबह से… गरम चाय" becomes big letters and a label.
- **`studio check`** also looks for the rule card (after 20 seconds in a Short or 45 seconds in a long video at the latest), the vote card, and enough near and wide shots.
- **How to write it:** `../.claude/skills/kal-subah-se/references/shots-and-light.md`. All actions with help: `studio show actions --channel kal-subah-se`. All of them in one script: `references/every-move.json` there.

```
library/clay/
  toon.ts       cartoon people: heads, faces, ink lines, the light of the hours
  toonwords.ts  captions, cards, vote, title and the burst of light
```

**Speed on the home laptop** (8 threads, 7.8 GB, no graphics card), measured on 29 December 2026: 14 minutes for a preview of 47 seconds with one drawing process, because there was no memory for a second one. Full quality needs about 2 seconds for one new picture, so 25 to 50 minutes for one minute of film (calculated).
