# Voice and sound

## Voice

The voice carries the story, so a flat voice makes good pictures feel fake. In order of how human it sounds:

1. **The user's own recording.** Files in `videos/stories/<film>/voice/recorded/<line id>.wav` or `.mp3` always win. On the website: "…" at a line, "My own recording".
2. **ElevenLabs.** The best feelings, costs credits for every try. The page makes the lines through Claude Code, without an API key.
3. **Libra or Maya 2.** Free, on this computer. Good to hear the whole script first.

The user chooses on the page "Voices" of the website: one tool and one voice for each person (`engine/docs/ENGINE-GUIDE.md`, section 5). A line without a sound stops `preview`; `--draft` works without a voice.

Compared in `engine/docs/RND.md`. Prices and rights change, so open the provider's own page again before you recommend one, and check that earning on YouTube is allowed **on the plan the user will really use**.

The feelings come from the script: `studio write feelings` (in a new story) or `studio voice <film> feelings` (in an older film) lets a helper read it and set one for every line. `studio voice <film> --json` shows them. Give the face in the film the same `mood` (a sad line is `sad`, `scared` is `worried` or `scared`, `warm` is `tender`), so that voice and face say the same thing. A word that a voice says wrongly: `studio voice <film> word "<word>" "<how it should sound>"`, it counts in every video from then on.

For any computer voice: short sentences, one feeling per line, a real pause (`pause`) before the important word, numbers and English words written as they sound (`say`). One narrator with a clear character is better than five similar voices. `studio listen <film>` finds lines that are hard to understand.

## Sound

- Effects play a real public domain recording from `engine/assets/sounds/` when there is one, otherwise our own code makes them (`engine/src/audio/sfx.ts`). `studio show sounds` lists all names. Useful for feelings: `gasp`, `door-slam`, `envelope`, `glass-break`, `dark-swell`, `drum-roll`, `gong`, `aarti`.
- A new real sound: add it to `engine/assets/sounds/sources.json`, run `make.py` there, and check with earshot's listening model that it sounds like its name (`earshot match FILE "words"`). Do not add it if it scores lower than the sound we have.
- Three layers are enough: the place (rain, crickets), the action (steps, cloth, door), the feeling (low hit, riser, silence).
- Silence is an effect. Take everything away for a second before or after the strongest moment.
- Downloaded sounds: Freesound with the CC0 licence, or the YouTube Audio Library. YouTube says only its own library is known to be copyright safe. Write source and licence of every file in `CREDITS.md`.
- Loudness about -15 LUFS, peak below -1 dB. `studio final` checks this.

You cannot hear the result. Measure it, say that you only measured it, and ask the user to listen with headphones once.
