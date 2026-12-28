# Voice and sound

## The voices of this channel

They are in `box/channel.json`, `voices`. A person gets a voice in `box/people/*.json`; a film can change it with `"voice"` in the cast or in one line. The story-teller is `narrator`.

A voice is a Kokoro voice or **our own mix**: `"hm_omega*0.65+hm_psi*0.35"`. Mixing gives this channel a story-teller that no other channel has. `speed` 0.85 to 1.05, `pitch` in semitones, small steps (more than 2 sounds false).

Only four Hindi voices exist in Kokoro (two men, two women). In a case with five speakers give each one another speed, pitch and mix, and another way to talk in the script. That does more than the setting.

## Writing for the voice

- "…" makes a real silence of 0.42 seconds. The voice says the whole line in one breath and the engine makes the gap longer, so the tune of the sentence stays whole. Write "…" only where a person would really stop: between two parts of the sentence, never inside "एक दुल्हन".
- "।" and "," are normal short pauses. "?" lifts the end.
- Write numbers and times as words: "नौ बजकर बयालीस मिनट". Captions can still show digits when you give both: `"text": "9:42"`, `"say": "नौ बयालीस"`.
- A word that comes out wrong: put the sound into `box/channel.json`, `pronunciation`, or `"say"` in the line.
- Lines longer than 12 words become flat. Cut them.
- `listen <film>` lets speech recognition hear the film. Lines under 85 % need other words, not more volume. It cannot tell you if the voice has feeling: say that honestly to the user.

## Another voice tool

The user wants a better tool later. Two ways, both work with everything else (word times, lips, captions):

1. **Files.** Put `<line id>.wav` (or mp3, flac, ogg) into `videos/raaz-ka-naksha/<film>/voice/recorded/`. A file always wins over Kokoro. Good for every website without an interface, and for the user's own voice. Give the lines short ids first, and hand over a list "id, who, text".
2. **A tool with an interface.** Write one function in `engine/voice/tts.py`, add it to `TOOLS`, and put `"tool": "<name>"` into the voices here. Keep keys out of the repo.

Check the licence for paid YouTube use before you use any tool, and write it into `rights`.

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
