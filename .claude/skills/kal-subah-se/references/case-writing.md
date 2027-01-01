# Writing a rule for the lane

This file is only for what this channel needs: the lane, its people, the vote. How a what-if story works (one rule, "can finally", how it grows, the time table) stands in the guide for `whatif` that `write help-me <video>` prints. Read that one first.

**The story rules** (`engine/library/stories/rules`, `help-me` prints them) come before everything here. They come from the user, who could not follow our first long film.

Contents: choose the rule · the people · how a video goes · rules that stay · hooks and titles · the vote · the sheet · how they speak · for adults · never · Shorts · the first eight

## Choose the rule

1. Write ten rules. Cross out every one that came in the first minute: others had it too.
2. Keep the ones about a **feeling between two people**: being missed, sorry, thank you, pride, waiting, a word that was never said.
3. Finish the sentence: **"Because of this rule, ___ can finally ___."** With one of our people, or somebody who comes to the lane. No sentence, no video.
4. The rule needs a **thing that we can draw** and that appears, changes, opens or falls: a cup, a lock, a letter, a door. A rule that only changes thoughts is invisible.
5. Its limits, written down: who, when, how often, what it cannot do. The best scene comes from what it cannot do.
6. Search it on YouTube in Hindi and in English, also as "In this town…", "क्या हो अगर…" and in Shorts (`references/research.md`). Seen with many views: take another one. Write what you found into `story/like.json`.

## The people

Five carry the channel. Nobody explains them, but every video lets each of them come in with one spoken word about who they are and one small action, because a new viewer has never seen them.

| Who | Wants | With every rule |
|---|---|---|
| **नन्ही**, 9 | to know why | sees it first, asks the question that nobody asks, finds out how it really works |
| **गिरधारी चाचा** | that people buy tea | every rule is bad for his business, by noon he has a new sign on the stall |
| **सावित्री दादी** | that nobody sees that she waits | "मुझे क्या।" The rule finds her last and hits her most |
| **हवलदार भोला** | order | writes a complaint against the rule, does not know the address |
| **रघु** | to be on time, and somebody's smile | his bell starts each video, his bicycle is full of what the rule does |

Around them: मीना, mother of Nanhi and Golu, uses each rule for work at home first · मास्टर जी explains it with logic and is wrong · पिंकी knows who, before noon · बंटी films it and understands it last · सेठ मक्खनलाल wants to buy it · गोलू uses it wrong and is happy · रोहन, Dadi's son, far away, on the telephone.

Take **five or six** for one video. Nobody is only bad and nobody is only a joke: each of the twelve must once be the one whom the rule touches.

## How a video goes

| Time | Part | Picture |
|---|---|---|
| 0:00 to 0:10 | The clock card 5:47, the bell. The impossible thing happens to one person. | the lane at dawn, then a face |
| to 0:20 | One question. Then the title | "भेजा किसने?" |
| to 0:45 | Somebody says or understands the rule. The rule card, once | the whole lane, surprised |
| to 2:30 | Everybody has it. Three or four quick effects | each with another person, each a new kind of joke |
| to 5:00 | The trouble. Girdhari's stall is empty, somebody cheats, the rule answers | the second side of the rule |
| about 5:00 | Quiet. One person was in the background all the time and was not laughing | evening light, one window |
| to 8:00 | They try to help, and it fails because of the rule. Nanhi finds out why. "Finally" happens | night or evening, few words |
| to 9:20 | The next morning. One small surprise with the same rule, often Bhola or Raghu | dawn again |
| last 20 s | The vote card, and one question that sends the viewer to the phone | the lane, empty or full |

Do not use the same frame ten times. The bell, the clock and the vote are the frame, and they are short. What happens between them must be different: another person at the heart, another way how the rule turns, another place for the quiet scene. Videos "with the same situation and the same outcome" lose their money on YouTube.

## Rules that stay

This is what no other channel found so far has. If the viewers keep a rule, it is true in every later video.

- Keep a list in `videos/kal-subah-se/rules.md`: number, rule, limits, stays or gone, votes, since which video.
- An old rule appears in a new video **at most twice, without a word**: Girdhari's sign, a cup in somebody's hand at the right moment. Who knows it feels at home. Who does not know it becomes curious. The story must work without it.
- Two rules must not fight. If a new rule makes an old one impossible, the old one was voted out.
- The user decides after the votes what stays. Never write into a video that viewers voted for something before they did.

## Hooks and titles

- First picture: a normal hand, a normal door, and one thing that cannot be. First words: the time, or what happens. Never "नमस्ते दोस्तों", never "क्या हो अगर".
- Every title begins with **कल सुबह से…** and then tells the whole rule, in the words of a child. The rule is the bait, so we do not hide it. What we hide is what it does to somebody. The engine writes the first words big and the rest on the label of the title card.
- Under about 70 letters. The thing must be in the thumbnail, in a hand, next to a face. At most three words on it.
- Description: one sentence that this is a made-up story.

## The vote

`{"do": "vote", "text": "यह नियम रहे या जाए?", "items": ["रहने दो", "हटा दो"]}` in the last minute, and the same question as the pinned comment. One reason for each side must have been seen in the video. Then one personal question, soft, not a lesson: "आज आपकी याद से किसके हाथ में चाय आएगी?"

## The sheet (write this before film.json)

1. The rule in one sentence, its limits, and what it cannot do.
2. "Because of this rule, ___ can finally ___."
3. Ten effects. Which five are in, in which order, each one because of the one before.
4. Who cheats, and what the rule does then.
5. The person of the heart scene, and the three moments where we already saw them before.
6. A table of the scenes: place · hour · who · what is new about the rule here · the face that we see big · what is funny without words.
7. The last small surprise. The vote: why keep it, why end it.

Test it. If one answer is no, change the story and not the words: Can I say the rule in one breath? Does it work the same in every scene? Is there one step that surprised me? Would this story be possible without the rule? Then it is the wrong rule. Do I want to call somebody at the end?

## How they speak

- Spoken Hindi of a small town, short, one thought in a line, 4 to 12 words.
- The narrator says the impossible like the weather report, friendly and dry. He leads us: how late it is, where we are, who comes in. He never says what the rule "means", and never explains a feeling that we see.
- **Nanhi** asks short questions. **Girdhari** counts aloud. **Dadi** says the opposite of what she feels. **Bhola** speaks like a form: "प्रार्थी निवेदन करता है". **Raghu** starts sentences and does not finish them. **Master ji** says "सीधी सी बात है" before he is wrong. **Pinky** begins with "किसी को बताना मत". Use such a sentence once in a video, not in each scene.
- In the heart scene nobody says what they feel. They talk about tea.

## For adults

Bright colours and a cartoon can be taken for a children's film. Then the comments (and with them our vote) are switched off by YouTube, and there is less ad money (research.md). So:

- The jokes are about work, money, marriage, neighbours, being proud, being late. The heart is about parents, old friends, things that were never said.
- Nanhi sees things first, but the story belongs to a grown person.
- No nursery colours or toys in the thumbnail, no child alone in it. Choose "not made for kids" at the upload.
- No "In this town…" list of rules. That is the format of Roblox videos for children.

## Never

- A rule that a child could try and get hurt. A rule that reads minds only to shame women. A rule that makes poor, ill, dark, fat or old people the joke.
- A god or a faith as the reason for the rule.
- Real politicians, brands, films, songs, known characters. Not a character or scene of TOI or Homie.
- "It was only a dream." An exception to the rule in the last minute. A lesson from the narrator.

## Shorts

Only for a video for which the user asked for Shorts.

About 40 seconds, one rule, two people. First second: it happens. Second 8: the rule card. Then one effect that nobody expects, then the vote question. A Short is an own small scene with the same rule, not a piece cut out of the long film.

## The first eight

They stand as ideas on the website and in `videos/kal-subah-se/ideas.json`, with the laugh, the feeling and what the search found. The longer text and the time table of the first story are in `CHANNEL-IDEAS.md` ("Kal Subah Se"). Search each one again before you make it.
