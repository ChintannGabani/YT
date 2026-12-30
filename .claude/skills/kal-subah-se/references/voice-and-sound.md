# Voice and sound

Contents: who speaks how · writing for the voice · where the voice comes from · the sound of the channel · sounds that come by themselves · silence · music

## Who speaks how

The voices stand in `box/channel.json` (`voices`: speed and pitch of each person). A person gets one in `box/people/log.json`, a film can change it in the cast or in one line.

- **The narrator** (`"who": "narrator"`): friendly, dry, near. He tells the impossible like the weather. He smiles, he never laughs at his own joke and never cries with the heart scene. If the user wants, one of the people can tell the stories instead: this is still open.
- **Nanhi:** quick, curious, a real child, never "cute". Short questions.
- **Girdhari chacha:** loud and warm, counts aloud, complains with pleasure.
- **Savitri Dadi:** slow, dry, sharp. The softer she feels, the shorter she speaks.
- **Constable Bhola:** very correct, reads his own complaint aloud like a judge.
- **Raghu:** out of breath, starts three sentences, finishes one.
- **Meena** says it while she does something else. **Master ji** has time. **Pinky** whispers so that everybody hears it. **Seth** says every price slowly. **Golu** says one word.

Six voices in a video are the limit for the ear and for the work. Who has only one line can be shown without words.

## Writing for the voice

- 4 to 12 words in a line, one thought. The funny word comes last, and after it a short silence (`hold` 0.6 to 1).
- "…" is a pause in the voice: before the word that matters. Not in every line.
- Numbers and times as words: "सुबह के पाँच बजकर सैंतालीस मिनट". The caption can show digits: `"text": "5:47"`, `"say": "पाँच सैंतालीस"`.
- The rule is said once, slowly, in the same words as on the card.
- A word that comes out wrong: `voice <video> word "<word>" "<how it should sound>"`. It counts in every video from then on.
- The feeling of a line does not stand in the script. A helper sets it from the finished script (`write feelings`), the user can change it on the page "Voices". The mood in the picture must fit to it.
- `listen <film>` lets speech recognition hear the film. Lines under 85 % need other words. It cannot tell you if a joke works: say that honestly to the user.

## Where the voice comes from

Three equal tools for all channels: **Libra** and **Maya 2** (free, on this computer) and **ElevenLabs** (credits). **One person = one tool = one voice**, in all videos. The user listens and chooses on the website, page "Voices".

- Never make a line that costs credits, never install a voice tool and never change the voice of a person without the user's yes to exactly that. Say the price in credits first.
- Lines in the chat only when the user asks for it there: `voice <video> list --tool elevenlabs --missing --json`, then `voice <video> add …`, then `voice <video> use` (`engine/docs/ENGINE-GUIDE.md`, section 5).
- A recording of the user in `voice/recorded/<line id>.wav` always wins.
- If Maya 2 speaks in the film, write in the description that this voice is made by AI. Never copy the voice of a real person.

## The sound of the channel

Three things that belong only to us:

1. **The bicycle bell** (`cycle-bell`) before every new rule and in the title. It means: from now on something is different.
2. **The small chime** when the rule happens (`magic`). Always the same one. Later in a video we hear it from outside of the picture and know what has happened: use that for the best joke, and once for the heart.
3. **The birds of the morning.** When they stop, it becomes serious.

## Sounds that come by themselves

Do not add them again: steps on the right floor, doors, the pop of a word and of the vote, the chime of the rule card and of the magic, the tick of the clock card, paper, rain and thunder, the bicycle bell in the title. **Not by itself:** the bell when Raghu comes (`sfx` `cycle-bell`), a cup that is put down (`cup-clink`), a knock (`door-knock`). They are louder when the camera is near, and left or right as in the picture.

A place has its own air: `"sounds"` run all the time (birds, wind-soft, room), `"life"` comes now and then where nobody speaks (crow, a bell far away, a telephone).

Add yourself with `{"at": "L1.end+0.4", "do": "sfx", "name": "pop", "to": "tapri", "gain": -6}`. `to` = where it comes from. All names: `node src/cli.ts show sounds` (without `--channel`). Good ones here: cycle-bell, pop, chime, whoosh, cup-clink, crowd-gasp, school-bell, train-horn, temple-bell once.

## Silence

Funny things need a beat after them, and the heart needs a place where we hear that something has stopped.

- `{"do": "music", "value": "off"}` two seconds before the heart moment. `"on"` when it is over.
- `"ambience": false` in one scene takes the birds away. Once in a video.
- Then one small sound alone: a cup that is put down (`cup-clink`), the old telephone (`phone`), the chime.
- No drum roll, no "boing", no laughter from a can, no sad piano under a sad sentence.

## Music

Made by the engine, free of rights. `"mood"` of a scene: `happy` for the lane, `calm` for the morning, `mystery` when they try to understand the rule, `tense` for the trouble, `tender` and `sad` for the quiet part, `hopeful` for the end. It goes down under every voice by itself. The volume of the box is low (0.42). Goal: voice at least 9 dB over the rest (the command prints it), loudness −14 LUFS.
