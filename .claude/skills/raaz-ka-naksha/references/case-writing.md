# Writing a case

This file is only for what this channel needs: the map, the detective, true times. How a mystery holds the viewer stands in the guide for `suspense` that `write help-me <video>` prints. If a story of this channel is another kind, read the guide of that kind.

Contents: the shape · the case sheet · fair clues · hooks · dialogue · what we never do · the `case` block · Shorts

## The shape of a long video (8 to 12 minutes)

| Time | Part | Job |
|---|---|---|
| 0:00 to 0:08 | **Hook** | The impossible fact, shown and not told. "पाँच सौ मेहमान… और एक दुल्हन। बत्ती गई… कुर्सी खाली।" |
| 0:08 to 0:15 | **Title** | Stamp केस NN. Short. |
| 0:15 to 1:10 | **The place** | The plan rises from the paper. Three or four rooms, two ways out, the clock. Only what the case needs. |
| 1:10 to 2:30 | **The evening** | What happened, minute by minute, as everyone tells it. One small wrong thing is visible here already. |
| 2:30 to 6:30 | **Three suspects** | Each one: who, reason, story, one crack in the story. Each crack opens a new question. |
| about 5:00 | **Turn** | What we believed is wrong. The best place is the middle, when viewers leave. |
| 6:30 to 7:15 | **"अब आपकी बारी"** | All clues once more in 30 seconds. "वीडियो रोकिए… और सोचिए।" |
| 7:15 to 9:30 | **The answer** | Rewind. The same evening, now with the truth: the ghost figure walks, the trail draws itself. |
| last 30 s | **After** | Why they did it. A human feeling, not only a trick. One question for the comments. |

A good answer makes people say "of course" and not "how should I know that". So it uses things they saw.

## The case sheet (write this before any scene)

1. **Strange fact** in one sentence. It must sound impossible.
2. **Honest answer** in two sentences.
3. **Why nobody saw it.** One trick of attention: people remember a dress and not a face; they look at the loud thing; they believe a time because a clock said it; they think a locked door means nobody left.
4. **Times.** A table: time, person, spot. True times and told times. The difference is the case.
5. **Clues**, at least four, each with the shot where the viewer can see it.
6. **False tracks**, two, each with an honest, harmless reason that we also explain at the end.
7. **Feeling.** What does it cost somebody? What gets healed?

Test it. If one answer is no, change the case, not the words:

- Can the person really walk that way in that time? (`check` counts it from the model.)
- Could a careful viewer find it before the answer?
- Is there a simpler explanation that we did not close?
- Does the answer need a coincidence? One is allowed at the start, none at the end.
- Is the place needed? If the case works without the map, it is the wrong case for this channel.

## Fair clues

- Show a clue at least once **in the picture** before a card names it. The gate camera stands on the pole long before anybody speaks about it.
- Hide it by giving the eye something else, never by leaving it out.
- Say each important clue two times in different words. People watch while they eat.
- Mix kinds: a thing (sandal), a time (9:42), a place (the passage has a second door), a behaviour (the guard says "I stood here" but the chair is warm), a missing thing (the dog did not bark is an old one: find your own).
- At most five names. Each person has one colour, one habit, one place on the map.

## Hooks

The first sentence has a number, a person or an impossible thing. Never "नमस्ते दोस्तों", never "आज की कहानी".

- Fact and break: "चालीस सेकंड का अँधेरा। और दुल्हन गायब।"
- Wrong for sure: "इस कमरे से निकलने का एक ही दरवाज़ा है। और उस पर ताला था… अंदर से।"
- One detail: "सबने उसे ग्यारह बजे देखा। डॉक्टर कहते हैं… वो दस बजे जा चुकी थी।" (gentle cases only)

## Dialogue and narration

- Spoken Hindi of a small town. Short. One thought in one line, 4 to 12 words. English only where people really say it (फोटो, गेट, कैमरा), in Devanagari.
- Narration says what the picture does not show. If we see the lamp go out, say "सिर्फ़ चालीस सेकंड।", not "बत्ती चली गई और अँधेरा हो गया।"
- Let people speak. At least every fourth line belongs to a person of the case, with an own way to talk.
- "…" before the word that matters. The engine makes a real silence there.
- Pihu guesses first, and often wrong. Master ji answers with a question or a small example from daily life.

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
  "question": "दुल्हन चालीस सेकंड में कहाँ गई?",
  "answer": "वो एक घंटा पहले जा चुकी थी। स्टेज पर कोई और थी।",
  "solution": "sach-1",
  "people": {
    "dulhan": [["20:35", "bride-in"], ["20:38", "lane", "goes out by the back door"]],
    "riya":   [["20:40", "bride-in"], ["21:42", "bride-seat"], ["21:43", "passage"]]
  },
  "clues": [{ "id": "sandal", "text": "सैंडल का नाप अलग है", "shot": "s2-sandal" }]
}
```

`solution` is the id of the first shot of the answer. Times are the **true** times.

## Shorts

30 to 55 seconds, one question, one answer, three pictures. First second: the strange thing. Last second: a line that starts the first one again, so that the loop is clean. Or stop before the answer and ask for it in the comments, but only if the long video has it.
