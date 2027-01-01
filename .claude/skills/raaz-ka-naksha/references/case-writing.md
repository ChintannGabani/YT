# Writing a case

This file is only for what this channel needs: the map, the detective, true times. How a mystery holds the viewer stands in the guide for `suspense` that `write help-me <video>` prints. If a story of this channel is another kind, read the guide of that kind.

**First the story rules** (`engine/library/stories/rules`, `help-me` prints them). They come from the user, who could not follow our first long film. Where this file says something else, the rule wins. Rule 13 is only for this channel: the map must solve something.

Contents: the shape · the case sheet · fair clues · hooks · dialogue · what we never do · the `case` block · Shorts

## The shape of a long video (11 to 15 minutes)

| Time | Part | Job |
|---|---|---|
| 0:00 to 0:30 | **Hook** | Near scene. Two people, one small moment. It breaks, and an impossible picture stays. |
| to 0:40 | **Title** | Stamp केस NN. Short. |
| to 2:30 | **The search begins** | Somebody calls, asks, looks. The plan rises from the paper when the first way is walked, and shows only the place where somebody goes. Every witness comes in with a role and a wish. Who loses what, until when. |
| to 5:30 | **The first explanation** | It fits, and somebody acts on it. The map grows with every step. One small thing does not fit. |
| about 5:30 | **Turn** | What we believed is wrong. The best place is the middle, when viewers leave. |
| to 8:00 | **The long way round** | Pihu is wrong one time and says it. Master ji tries it out with the same thing that made the evidence. |
| about 8:00 | **"अब आपकी बारी"** | Everything needed was seen. The map shows two layers, before and after. One question that can be answered. No list of clues. |
| to 12:00 | **The answer** | In several finds, and each one makes somebody decide something. One of them only the map can prove. |
| last 2 min | **After** | The meeting. What the lie did. The last picture was there at the beginning. Silence. Then two sentences about the next case. |

A good answer makes people say "of course" and not "how should I know that". So it uses things they saw.

## The case sheet (write this before any scene)

1. **Strange fact** in one sentence. It must sound impossible.
2. **Honest answer** in two sentences.
3. **Why nobody saw it.** One trick of attention: people remember a dress and not a face; they look at the loud thing; they believe a time because something showed it; they think a locked door means nobody left. Never the trick of an earlier case again: `help-me` lists our other stories.
4. **Times.** A table: time, person, spot. True times and told times. The difference is the case.
5. **Clues**, at least four, each with its way through the story (`steps` on the card) and the shot where the viewer can see it.
6. **False tracks**, two, each with an honest, harmless reason that we also explain at the end.
7. **Feeling.** What does it cost somebody? What gets healed?

Test it. If one answer is no, change the case, not the words:

- Can the person really walk that way in that time? `write ways <video> <place> <from> <to>` measures it in the model, before a line is written. `check` counts it again for the film.
- Could a careful viewer find it before the answer?
- Is there a simpler explanation that we did not close?
- Does the answer need a coincidence? One is allowed at the start, none at the end.
- Is the place needed? If the case works without the map, it is the wrong case for this channel.

## Fair clues

- Show a clue at least once **in the picture** before a card names it. The gate camera stands on the pole long before anybody speaks about it.
- Hide it by giving the eye something else, never by leaving it out.
- Say it clearly, because people watch while they eat. It comes back when it does not fit, in other words. Never "remember this".
- Mix kinds: a thing (a wet umbrella on a dry evening), a time (the last bus had gone), a place (the shed has a second door), a behaviour (somebody says "I slept" but the lamp is still warm), a missing thing (the dog did not bark is an old one: find your own).
- Few names, and the role before the name. At most five voices in the first two minutes. Each person has one colour, one habit, one place on the map.

## Hooks

First a person: two people, a touch, a sentence, a habit (story rule 05). Then the break, and one of these. Never "नमस्ते दोस्तों", never "आज की कहानी".

- Fact and break: "नाव किनारे पर थी। सूखी। और नाव वाला… नदी के उस पार।"
- Wrong for sure: "इस कमरे से निकलने का एक ही दरवाज़ा है। और उस पर ताला था… अंदर से।"
- One detail: "सबने उसे ग्यारह बजे देखा। डॉक्टर कहते हैं… वो दस बजे जा चुकी थी।" (gentle cases only)

## Dialogue and narration

- Spoken Hindi of a small town. Short. One thought in one line, 4 to 12 words. English only where people really say it (फोटो, गेट, कैमरा), in Devanagari.
- Narration adds something to the picture. But who only listens must be able to follow: place, time and who comes in are always spoken. If we see the last bus drive away, say "अगली सुबह छह बजे थी।", not "बस चली गई और सड़क ख़ाली हो गई।"
- The storyteller leads, and the case happens between the people. Everybody has an own way to talk.
- "…" before the word that matters. The engine makes a real silence there.
- Pihu guesses first, and often wrong. Master ji answers with a question or a small example from daily life. Both need a reason to be there, and somebody who lets them search.

## What we never do

- No real crime, real person, real case, film, series, song or brand. No story from a book, a show or another channel. Every case is our own.
- No blood, no weapon in detail, no suicide, no child in danger, no sexual crime. Missing people, stolen things, swapped letters, false alibis, old family secrets carry a mystery without that, and YouTube shows ads on them.
- Nobody is guilty because of religion, caste, region, job or looks.
- No promise "true story". Say in the description: "यह कहानी काल्पनिक है।"
- The taxi story "मीटर चालू है" is not the user's. Do not use it.

## The `case` block in film.json

`check` uses it to prove that the story is possible, and that every clue comes before the answer.

```json
"case": {
  "question": "नाव उस पार किसने पहुँचाई?",
  "answer": "नाव रात भर इसी किनारे पर थी। उस पार उसकी जुड़वाँ नाव थी।",
  "solution": "sach-1",
  "people": {
    "mallah": [["20:35", "jetty"], ["20:50", "bridge", "walks, because the boat is not his"]],
    "beti":   [["20:40", "tea-stall"], ["21:05", "jetty"]]
  },
  "clues": [{ "id": "rope", "text": "रस्सी की गाँठ उल्टी है", "shot": "s2-rope" }]
}
```

`solution` is the id of the first shot of the answer. Times are the **true** times.

## Shorts

Only for a video for which the user asked for Shorts.

30 to 55 seconds, one riddle, three pictures. First second: the strange thing. Its own lines say who the people are and what one must know to think along ("नाव वाले की बेटी", never only a name): most people who see it have not seen the long video. Then it stops before the answer of the long video and asks. No row of suspicious people. Last second: a line that leads to the long video, or that starts the first one again, so that the loop is clean. Never say that two pictures were made at the same time when only the clock on them says so.
