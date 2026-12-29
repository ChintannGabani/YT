# Voice and sound

## The voices of this channel

They are in `box/channel.json`, `voices`. A person gets a voice in `box/people/*.json`; a film can change it with `"voice"` in the cast or in one line. The story-teller is `narrator`.

The box says how fast a kind of person speaks. The sound itself comes from one of three tools, see "Where the voice comes from". People who come back in many videos (the story-teller, the detective pair) keep the same tool and voice in all of them.

## Writing for the voice

- "…" is a pause in the voice. The engine does not make it longer: listen if the file has it. Write "…" only where a person would really stop: between two parts of the sentence, never inside "एक दुल्हन".
- "।" and "," are normal short pauses. "?" lifts the end.
- Write numbers and times as words: "नौ बजकर बयालीस मिनट". Captions can still show digits when you give both: `"text": "9:42"`, `"say": "नौ बयालीस"`.
- A word that comes out wrong: `voice <video> word "<word>" "<how it should sound>"`, or "A hard word" on the page "Voices". It counts in every video from then on. Only for this channel: `pronunciation` in `box/channel.json`. Only for one line: `"say"`.
- The feeling of a line does not stand in the script. A helper reads the finished script and sets it (`write feelings`), the user can change it on the page. `voice <video> --json` shows it for every line: the acting in the picture must fit to it.
- Lines longer than 12 words become flat. Cut them.
- `listen <film>` lets speech recognition hear the film. Lines under 85 % need other words, not more volume. It cannot tell you if the voice has feeling: say that honestly to the user.

## Where the voice comes from

Three equal tools: **Libra** and **Maya 2** (free, on this computer) and **ElevenLabs** (credits, the best feelings). **One person = one tool = one voice.** The user chooses on the website, tab "Voices" of the video; the choice is in `voice/voices.json`.

1. **On the page.** The user makes the lines, listens, and presses "Use in the film". This works from the finished script, before `film.json` exists. For ElevenLabs the page starts Claude Code by itself (no API key, half price until 31 December 2026). Nothing for you to do.
2. **In the chat,** only when the user asks you to make the lines there and the ElevenLabs connection (MCP) is on this PC:
   - `node src/cli.ts voice <video> list --tool elevenlabs --missing --json` gives for every line its name (`key`), the exact words with the feeling marks (`say`), the voice, and the price in credits (`letters`). Say the total price first and wait for the yes.
   - Send `say` as it is. Keep every sound at once: `voice <video> add <key> <file> --tool elevenlabs --id <voice> --name "<name>" --credits <n>`.
   - At the end `voice <video> use`. The user hears everything on the page.
3. **A recording of the user** in `voice/recorded/<line id>.wav` always wins.

- Do not change the text of a line that has a voice: new words need a new sound, and a new sound can cost credits.
- `export` writes the tool and voice of every line into `rights.json`. If Maya 2 speaks in the film, write in the description that this voice is made by AI: its makers ask for it.
- Never copy the voice of a real person.

## The microphone

`"mic": "close"` in the box: warm, near, soft s sounds, even loudness (`engine/src/audio/mic.ts`). Recordings of real people get only the light clean-up.

## Sounds that come by themselves

Steps (on the right floor), doors, gates, lamps, the clock, pencil, pin, stamp, paper, photo, the rising model. Louder when the camera is near, left or right as in the picture. Do not add them again.

A place has its own background in `places/<id>.json`:

```json
"ambience": ["crowd", "crickets", { "name": "dhol", "group": "lawn", "at": [6.4, 18], "gain": -1 }]
```

`group`: it needs the power of these lamps. When the power goes, the drums stop. That silence is the strongest sound of the channel. `at`: where it stands. Inside a room the party outside sounds dull.

Add yourself with `{"at": "L1:खाली", "do": "sfx", "name": "boom", "gain": -4}`: `boom` for a shock (three in a film, not more), `riser` two seconds before a turn, `heartbeat`, `clue`, `gong`, `dog`, `owl`, `phone`. All names: `show sounds`.

## Music

Made by the engine, so it is free of rights. Mood per scene (`"mood": "mystery"`, `tense`, `sad`, `calm`, `hopeful`). `{"do": "music", "value": "off"}` before the answer, `"on"` after it. It goes down under every voice by itself. Goal: voice at least 9 dB over the rest (the command prints it), loudness −14 LUFS.
