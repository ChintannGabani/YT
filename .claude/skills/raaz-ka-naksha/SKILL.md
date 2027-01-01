---
name: raaz-ka-naksha
description: Makes videos for the user's Hindi mystery channel "Raaz Ka Naksha" (राज़ का नक्शा) from idea to finished MP4 - one made-up case per video, told on a lit miniature model of the crime place on a detective's desk, with walking people, clue cards, a trail on the map and a fair answer. Use it whenever the user talks about this channel, a case, a mystery, a map video, Master ji, Pihu, suspects, clues, "केस", "नक्शा", "राज़", wants a new episode or Short, a new place, person, thing or clue picture for it, or says one of its videos looks or sounds wrong, even if they do not name the skill. For ghosts and horror in the town of clay use mitti-ke-putle, for "what if" stories with a new rule every morning use kal-subah-se instead.
---

# Raaz Ka Naksha

Every video is one case. The place stands as a small lit model on the desk of a detective. We see who was where, the lamps go out, somebody is gone. The viewer gets every clue, then Master ji shows on the map what really happened.

Since 30 December 2026 a film has two kinds of pictures: the **map** (where was everybody?) and **near scenes** (faces, hands, lies, in painted places). The camera dives from one to the other. Every new film uses both.

The promise to the viewer: **हर नक्शे में छुपा है एक राज़।** The answer is always on the map, and it was always possible to find it.

The engine (`engine/`) is common for all channels. Everything that makes this channel look and sound like itself is in `box/` next to this file. Nothing is an AI picture: people, things and light are drawn by code.

## Read first

1. `engine/CLAUDE.md`: approvals, originality, saving the chat. It is stronger than this file.
2. `engine/lessons.md`: what the user likes and hates. They rejected flat code shapes ("so simple no one can watch it") and still pictures that only slide. Rich, lit, moving.
3. Then only what the job needs:

| Job | Read |
|---|---|
| New case, hook, clues, the answer, titles | [references/case-writing.md](references/case-writing.md) |
| **Near scenes: people at eye level in painted places, and when to use them** | [references/near-scenes.md](references/near-scenes.md) |
| `film.json`, camera, walking, cards, marks on the map | [references/map-and-shots.md](references/map-and-shots.md) |
| Every action once, spelled right | [references/every-move.json](references/every-move.json) |
| New place, person, thing, clue picture; light; "looks bad" | [references/look-and-drawing.md](references/look-and-drawing.md) |
| Narration, voices, a new voice tool, sounds, music | [references/voice-and-sound.md](references/voice-and-sound.md) |

**Look at the sample pictures before you write a shot**: `box/samples/people.png`, `things.png`, `clues.png`, `acts.png`, `outfits.png`, `cards.png`, `near-poses.png`, `near-turns.png` (everybody from all sides), `near-faces.png` (everybody's face, and all faces for new people), and `place-<id>.png` (a plan in metres with every spot, door and crowd area). They save guessing. After a change in the box, draw them again: `node src/cli.ts samples raaz-ka-naksha`.

## Make a video

Run commands in `engine/` with `node src/cli.ts <command>`.

1. **Story.** Follow `engine/docs/STORY-ENGINE.md` with `node src/cli.ts write …`: ideas, card, titles, map, script, listener, editor, viewers, breaker, repairs, report. **Shorts only when the user asks for them for this video** (rule of 1 January 2027). Without that word: no `shorts.md`, no voices and no film for a Short, and do not ask about it. With it: `write shorts-on <video>` first. **The story rules that `write help-me <video>` prints come first**, for a new story, a change, a small sample of one or two scenes, and a Short. Run it before you write one line, also when the user only asks for an outline. case-writing.md is for what only this channel needs: the map, fair clues, true times. Then wait for the user's yes to the script (chat or website). `write status <video>` shows where it stands.
2. **Case sheet for the film.** From the finished script: a table of time, person and spot, for the `case` block. The words of the film are the words of `story/script.md`.
3. **Film.** `new <name> --channel raaz-ka-naksha` makes `videos/raaz-ka-naksha/<name>/film.json`. Write scenes and shots, and the `case` block.
4. **Check.** `check <name>` finds wrong names, people outside of the picture, cut cards, impossible walks and clues that come after the answer. Fix every line it prints, warnings too, or know why not.
5. **Stills.** `stills <name>`, then open the picture and look at it with the list below. Fix. Again.
6. **First seconds.** `preview <name> --shot a,b,c` for the hook. For a new look, place or voice, show the user 10 to 20 seconds and wait for a yes before you make more. A full film before that yes was a real mistake here.
7. **Preview.** `preview <name> --why "what is new, one simple sentence"`. Every full preview stays as a version, and `versions <name>` shows what changed. Look at one picture per second, listen with `listen <name>`. The user watches.
8. **Final.** `final <name>`, look again, then the user approves. `export <name>` makes the upload folder. Never run `approve` without their yes.

## Is the picture good?

Look at real frames and ask, shot by shot:

- Do I know in one second **where** I am and **whom** to look at? If not: nearer, or a tag, a spot, less crowd.
- Cover the people: **do I still know the place**? A hospital must be a hospital. Never put a scene into a borrowed room.
- Is there a **light idea**? Night with warm windows, a power cut with only the fire, one lamp in a dark room. Flat light everywhere is the boring version.
- Does something **move for a reason** in every shot: a person, a door, a trail, a card, the camera?
- Is the speaker near enough that we see the mouth? On the map size `person` or `group`, better a near scene.
- Has every line an act, a mood and a look? **Near scene: one hand works, the other rests, head and chest look the same way, nothing shakes** (rules in near-scenes.md).
- Does every arm grow out of the body, with one line from the neck over the shoulder to the elbow? Is every person the same on the map and near? The user rejected both mistakes on 31 December 2026.
- Does every collar go round the neck, with a shadow under the chin and no edge across the skin? Are folded hands one clear pair? Does anything in the background hop, or is there a thing that nobody can name? (Marked in red by the user on 31 December 2026; rules in near-scenes.md, "Neck, collar, folded hands" and "Guests in the background".)
- **Does everybody walk like a real person?** Look at 6 pictures of each walk and run: feet stay on the ground, legs go where the person goes, arms against the legs, cloth goes with the knees. Is the walk long enough to be seen (2 seconds)? Is every mood readable in a small face? (Rules in near-scenes.md, "Walking and running" and "Faces"; the user said yes to this look on 1 January 2027.)
- **Does a turn look like a turn?** Stop at single pictures in the middle of every turn and every raised arm, large. Is the body as thick as a body, is the elbow under the shoulder, is the sari end, pocket and bag still on the same side of the person? (The user rejected all three on 1 January 2027; near-scenes.md, "Turning round".)
- **Do people do something with their hands that belongs to the story?** Open the door, take the telephone, press the switch, give the phone (`touch`, `take`, `put`, `give`; near-scenes.md, "Hands and things"). Is the hand really on the thing? Does the listener look at the speaker?
- Does a card or the caption lie on the thing that matters? Move the card to the other side.
- Three shots with the same camera size in a row? Change one: wide, then close.
- Would a stranger stop scrolling at the first picture?

And for the sound: does the first word come in the first second, is there a silence before the big word, does the party stop when the lamps go out?

## Pace

- A person in the first 3 seconds, the break by second 20, the question and the title by second 40. No picture waits without a reason, but a feeling gets its time.
- A shot lasts 2.5 to 4.5 seconds, a dialogue shot up to 6. In a 10-minute case that is 130 to 180 shots.
- Long video about 11 to 15 minutes (the check says stop at 16), 16:9. A Short, when the user asks for one: 30 to 55 seconds, 9:16 (`--format short`), one riddle that stands alone, not a cut-down film.

## When something is missing

- A thing, place, person or clue picture: draw it in code in `box/` (look-and-drawing.md). A new thing takes minutes. Keep it for the next cases.
- Something all channels could use (a new camera move, a sound, a card type): put it in `engine/`, not here, and run `npm run typecheck` and `npm test`.
- The friend's kits in `friend-examples/` are for learning only. Never copy from them.

## Decided, and still open

Decided: name of the skill, **map look and pace (the user approved the sample `500-gawah` on 27 December 2026)**, **the comic people of near scenes ("okay new version look good", 31 December 2026, wanted in every next video)**, the first painted people of near scenes are rejected (30 December 2026: hands, heads, rubber bodies, shaking), night light, no AI pictures, one case per video, three voice tools (Libra, Maya 2, ElevenLabs) with one tool and one voice for each person, chosen by the user on the page "Voices".
Open, ask before you treat it as fixed: **the repaired necks, collars, folded hands and guests (31 December 2026, shown as a clip of six shots; make the full film `bhola-ka-jhooth` only when the user says so, and no long film before it)**, the channel's public name (the handle "Raaz Ka Naksha" was already taken when checked on 26 December 2026), Master ji and Pihu as the regular pair, which tool and voice each person gets.
