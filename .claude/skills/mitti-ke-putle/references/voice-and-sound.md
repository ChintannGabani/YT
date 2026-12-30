# Voice and sound

Contents: who speaks how · writing for the voice · where the voice comes from · the sound of the channel · sounds that come by themselves · silence · music

## Who speaks how

The voices stand in `box/channel.json` (`voices`: speed and pitch of each kind of person). A person gets one in `box/people/log.json`, a film can change it in the cast or in one line. **माधो काका is the narrator** (`"who": "narrator"` or `"kumhar"` is the same voice): when he is in the picture and speaks, write `kumhar`, then his mouth moves.

- **Madho Kaka, the potter:** slow, low, near to the microphone, like somebody who works while he talks. Short sentences, and the wheel goes on between them. A dry joke once. Kind, also when he says the worst thing. Never a "horror voice", never a deep growl.
- **The living:** normal people. Fast when they are sure of themselves, short when they are not.
- **Children:** normal, bright, interested. That is the scary part.
- **The dead:** the words of a normal person, only too slow and too calm. One sentence in the story. `"whisper": true` when it comes from behind a door. No echo effect, no demon voice: the picture and the silence do it.

## Writing for the voice

- "…" is a pause in the voice. Write it only where a person would really stop: before the word that matters. Two in a line at most.
- 4 to 12 words in a line. Longer lines become flat: cut them.
- Numbers and times as words: "रात के दो बजकर तेरह मिनट". The caption can show digits: `"text": "2:13"`, `"say": "दो बजकर तेरह"`.
- A call from far ("मीरा…", "जागते रहो") is called, not spoken: long, with `act: call`. Listen to it before you use it: many voices say it like a sentence. A recording of the user is the best solution for such words.
- Whisper two or three times in a film, not more. Whispered lines are hard to understand on a phone: under six words, and the caption must carry them.
- A word that comes out wrong: `voice <video> word "<word>" "<how it should sound>"`. It counts in every video from then on.
- The feeling of a line does not stand in the script. A helper sets it from the finished script (`write feelings`), the user can change it on the page "Voices". `voice <video> --json` shows it: the mood in the picture must fit to it.
- `listen <film>` lets speech recognition hear the film. Lines under 85 % need other words. It cannot tell you if a voice is frightening: say that honestly to the user.

## Where the voice comes from

Three equal tools for all channels: **Libra** and **Maya 2** (free, on this computer) and **ElevenLabs** (credits). **One person = one tool = one voice**, and Madho Kaka keeps his in all videos. The user listens and chooses on the website, page "Voices".

- Never make a line that costs credits, never install a voice tool and never change the voice of a person without the user's yes to exactly that. Say the price in credits first.
- Lines in the chat only when the user asks for it there: `voice <video> list --tool elevenlabs --missing --json`, then `voice <video> add …`, then `voice <video> use` (`engine/docs/ENGINE-GUIDE.md`, section 5).
- A recording of the user in `voice/recorded/<line id>.wav` always wins.
- If Maya 2 speaks in the film, write in the description that this voice is made by AI. Never copy the voice of a real person.

## The sound of the channel

Two things that belong only to us: the low, slow **wheel** (`wheel`, comes by itself with the act `shape`) and the **thumb in wet clay** (`clay`). Two presses are two eyes. Put them into the silence before the title: `{"at": 0.6, "do": "sfx", "name": "clay"}` and again 0.7 seconds later. In the story itself `clay` may come once, from a place where nobody works.

## Sounds that come by themselves

Do not add them again: steps on the right floor (exactly when the foot comes down), the stick of the watchman and its little bells, doors, knocks, the match and the blow at a flame, a lamp that falls and breaks, the brush of the potter and the bowl where it dips in, his wheel, the fire of the kiln, the rope of the lamp and the swing, rain, thunder after lightning, breath and gasp in the acts, cloth when somebody sits down, chalk, paper, the title. `node src/cli.ts check` does not list them; listen to the preview. They are louder when the camera is near, left or right as in the picture, and dull behind a wall. The dead get more echo.

A place has its own night: `"sounds"` run all the time (wind, wind-soft, crickets, crickets-far, rain comes with the weather), `"life"` comes now and then where nobody speaks (dog, owl, howl = a jackal).

Add yourself with `{"at": "L1.end+0.4", "do": "sfx", "name": "creak", "to": "kuan", "gain": -8}`. `to` = where it comes from. All names: `show sounds`. Good ones here: creak, scratch, door-knock, lock, keys, step-wet, step-leaves, glass-break far away, train-horn, temple-bell once, heartbeat very low.

## Silence

The strongest sound of this channel. Fear needs a place where we hear that something has stopped.

- `{"do": "music", "value": "off"}` two seconds before the thing that matters. `"on"` only when the scene is over.
- `"ambience": false` in a scene takes the night away too: crickets that stop are worse than any boom. Use it once.
- One sound alone in the silence, soft: a drop, one step, a chair. Then a pause that is a little too long.
- `boom`, `door-slam` and `glass-break` are loud. One in a video, or none. `check` warns when there are too many.
- `riser` belongs to other channels.

## Music

Made by the engine, free of rights. `"mood": "scary"` (low, thin, nearly no melody), `mystery`, `tense`, `calm` at the fire, `sad` for the reason of the ghost. It goes down under every voice by itself. The volume of the box is low (0.5) on purpose. Goal: voice at least 9 dB over the rest (the command prints it), loudness −14 LUFS.
