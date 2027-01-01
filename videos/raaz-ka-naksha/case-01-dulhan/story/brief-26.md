<!-- The brief of the user of 1 January 2027, word for word. Left out: the appendix with the old screenplay (the same text is story/old/, kept before the change). Only for this video: future stories learn from it through the story rules and the lessons, never from this file. -->



# राज़ का नक्शा | Claude Code master brief • Issues 01–26

**One-file handoff · Case 01 · ग़ायब दुल्हन · 500 गवाह, 0 जवाब**  
Use this edition on its own. It consolidates the earlier guidance and replaces the previous 21-scene reference with the latest 18-scene screenplay. The appendix is the unedited source for revision. The fixes below are proposed changes. The project code, rendered video and audio have not been verified here.

## 1. Prompt to paste into Claude Code

```text
Read this entire attached Markdown file, including the Hindi screenplay. Work in my existing project and implement the changes. I want the story-writing skill and the actual script generator to improve for future episodes, along with a focused revision of Case 01.

Find the active writing skill, prompts, code paths, review logic and preview. Preserve unrelated work. Implement the reusable checks for Issues 01–26, prioritising 18–26. Keep case-specific answers in fixtures, outside future prompts. Preserve the strongest scenes. Use natural spoken Hindi. Resolve linked continuity problems together.

Do the implementation, run tests, and generate a new unrelated Hindi sample through the normal workflow without attaching this guide to that generation. Prove which rules loaded and show whether the reviewer catches deliberately introduced mistakes. Do not mark the project complete on the basis of a rewritten prompt alone.

Return the revised script, actual changed paths, test results, remaining risks and normal command or UI steps for my next story. Do not publish or start paid renders without my approval. If the repository is unavailable, still deliver the revised script and a ready-to-install skill draft. Identify exactly which integration checks remain unverified.
```

## 2. What to keep and what to change

The creator works solo on a small budget. Keep the Hindi conversational and the staging feasible with 2D animation, poses, props, sound and animated maps. Keep the 18-scene structure where practical. Keep stable scene IDs for downstream references. Prefer targeted edits over restarting the episode.

**Preserve these moments**

- S01 → S13 → S17. The cold hand begins as fear, returns as suspicion and ends with Mother offering Riya comfort. Keep “घबरा मत। मैं यहीं हूँ।”
- S04 → S15. Gopal’s sweet-stealing joke sets up the chimes. Repeat the same sound, with a neutral subtitle before the reveal.
- S05 → S12. Pihu trusts a picture, investigates the wrong interval, admits her mistake and tests the clock. Keep the viewer’s opportunity to solve it.
- S08–09. Preserve the animated routes and experiment. Correct the certainty of the deductions.
- S17. Preserve “तेरी नानी… मेरी भी तो माँ हैं।” and “अब है।” Let the pause carry the emotion.
- S18. Preserve “पहले माँ”, the handwritten label and “कब से बैठी हूँ… सबसे आगे।” Leave a beat before the next mystery.

**Priority order** · First repair motives and chronology (18–21, 24–25). Then calibrate the evidence (23), tighten narration and exposition (22, 26), and recheck 01–17. Use the examples as options. If a change replaces a fact, update every dependent scene and test.

## 3. New issues and exact repairs

### Issue 18 · Kavya deliberately leaves her phone | S02, S04, S14, S16

**Viewer objection** · “माँ से झूठ नहीं बोल पाऊँगी” is a weak reason to abandon the only means of contact while arranging a deception.

**Pilot repair** · Keep the failed call to Aarav. In the reconstruction, she puts down the phone to free both hands. The phone remains on the dressing table when she rushes out. Avoid a narrator explaining the mistake.

> रिया: काव्या, तेरी चूड़ी मेरे दुपट्टे में फँस गई है। एक मिनट…  
> (काव्या फ़ोन मेज़ पर रखकर धागा छुड़ाती है। बाहर दस्तक होती है।)  
> माँ की आवाज़: रिया, दरवाज़ा खोलना ज़रा।  
> रिया: तू पीछे से जा। मैं देखती हूँ।

If Mother enters, block the doorway so she cannot see the substitution. Alternatively use a passing call from outside. S02 must still show a powered, ringing phone. Establish when Kavya realizes it is missing and how she next reaches anyone.

**Future skill check** · For a lost communication channel, trace who had the device, why access changed, the next available alternative and its consequence. Reject incompatible states such as “dead battery” followed by a ringing phone without a recharge.

### Issue 19 · Nani’s fear arrives as sudden family history | S04, S11, S14, S18

**Viewer objection** · A previously unknown sister’s cancelled marriage appears solely to explain Nani’s ultimatum.

**Pilot repair** · Remove that sentence. Plant Nani’s wish in a short, ordinary memory without revealing the surgery. Let the later fear complicate it.

> नानी: मेरी वजह से इस बार कोई रस्म नहीं टलेगी।  
> काव्या: आपको तो बस मेरी शादी की पड़ी है।  
> नानी: और तुझे बस मेरी। इसीलिए तो कह रही हूँ।

At the call, give urgency without an artificial medical bargain. For example, “अंदर जाने से पहले बार-बार तुम्हें बुला रही हैं।” If the ultimatum is removed, also change Gopal’s claims about stopping the operation in S15. Let him own the mistake of prioritising appearances. Preserve the direct admission “डर लग रहा था, बेटा।”

**Future skill check** · A decisive fear needs an earlier action or relationship that makes it understandable. Flag newly invented relatives, tragedies or rules introduced only to justify a late decision.

### Issue 20 · Why cause a blackout instead of delaying the ceremony? | S01, S08, S15

**Viewer objection** · Gopal manages the wedding. Asking for time is much easier than plunging the venue into darkness.

**Pilot repair** · Show his failed attempt in the later reconstruction. Keep the opening free of spoilers. Place him beside the corridor switch before the final announcement.

> मामा: पंडित जी, बस दस मिनट। अभी मालाएँ नहीं आईं।  
> पंडित जी: गोपाल जी, दो बार रुक चुके हैं।  
> (कोई दोनों मालाएँ लेकर सामने आ जाता है।)  
> दादी: आ गईं! चल बिटिया, अब घूँघट उठा दें?  
> (मामा गलियारे से मंच की तरफ़ देखते हैं। चाबी खनकती है। खट।)

Explain how Riya recognizes an opportunity. Either establish a discreet instruction before he walks to the switch, or let Riya independently run when the lights fail. Choose one. Keep the switch location consistent with Chhotu’s recording. Gopal should admit panic rather than defend the blackout as the only rational option.

> मामा: दस मिनट माँगे थे। जब वो भी नहीं मिले तो मैं घबरा गया। मैंने सोचा, अँधेरे में रिया उतर जाएगी। तेरे ऊपर क्या बीतेगी… सोचा ही नहीं।

**Future skill check** · For every drastic choice, name one lower-cost action. Show it failing or establish a credible reason it was unavailable. An impulsive mistake must have a trigger and consequences.

### Issue 21 · Riya promises 9:30 but stays silent | S02, S10, S13–15

**Viewer objection** · At 9:30 she intended to tell Mother. Twelve minutes later the blackout occurs. Her confession comes after 10:18. One request for ten minutes cannot cover the whole gap.

**Pilot repair** · Reconstruct the first delay, then give the second delay a distinct cause and a breaking point.

> (9:30। रिया घूँघट से मामा को पास बुलाती है।)  
> रिया: साढ़े नौ हो गए। आंटी को बुलाइए। मैंने काव्या से कहा था, अब मैं बता दूँगी।  
> मामा: अभी मेरी उससे बात हुई है। दस मिनट दे दे। मैं रस्म रुकवाता हूँ।

At 9:40 show that Gopal has failed. After the blackout, let Riya try to take Mother aside. When she lies about the terrace, acknowledge fear of admitting the impersonation. Let her decide to speak before she is cornered. If the gap remains implausible, move the confession earlier. Never stretch it to preserve a timestamp.

**Future skill check** · Track promises as actor, deadline, due action, actual action, obstacle, follow-up and outcome. Flag a missed deadline with no visible response. Recalculate times after each edit.

### Issue 22 · Narration repeats the animation | S01, S03, S09, S13, S17

**Viewer objection** · The audience repeatedly sees an action, hears a description of it and then hears dialogue explaining it again.

**Pilot repair** · Make the mother’s gesture and grip visible. Preserve an audible relationship cue without three separate descriptions.

> (माँ घूँघट सीधा करती हैं।)  
> माँ: काव्या, बेटा, घबरा मत। मैं यहीं हूँ।  
> (कपड़े के नीचे से कोई उनकी उँगलियाँ कसकर पकड़ लेता है।)  
> माँ: अरे… तेरा हाथ इतना ठंडा क्यों है?  
> पंडित जी: वरमाला लाइए!  
> (अँधेरा। भीड़ की आवाज़ एक पल के लिए थमती है।)  
> कथावाचक: पाँच सौ मेहमानों के बीच उस रात चालीस सेकंड के लिए बत्ती गई।  
> (खाली कुर्सी। दो सेकंड।)  
> माँ: काव्या…?

Continue to the shoe. In S09 remove the duplicate description of Pihu running if the animation and dialogue convey it. In S13 keep the chime or bangles audible before anyone explains them.

**Future skill check** · Assign each beat a primary channel such as image, sound, dialogue or narration. Keep a second cue if it adds a fact, emotion or accessibility benefit. Read the spoken-only version and confirm roles and central deductions remain understandable.

### Issue 23 · Observations become proof too quickly | S06–09, S12–13, S15

| Weak conclusion | Better treatment |
| --- | --- |
| The switch stays up, so it must have been lowered deliberately. | Remove the reset demonstration. The sound and switch position raise a question. Gopal’s admission resolves intent. |
| A one-second gap proves two conspirators. | Establish the apparent source of the footsteps and the shortest plausible route. If the timings hold, the same person could hardly be at both places. Identity and collaboration remain open. |
| Pihu’s eight-second run identifies the door. | Treat the result as a lead. A runner could pause or move more slowly. Test the nearer room too. The second shoe and outfit support the store hypothesis. |
| A flower string proves the gate never opened. | Show when it was placed. Otherwise qualify the claim. Review footage from 9:00 if anyone rules out the whole interval. |
| Cold fingers identify Riya. | Let the sensation trigger a memory. Combine the hand, bangles, opportunity and confession. A bare palm is not unique. |
| The purse proves the exact time of the portrait. | Use the purse to challenge the timestamp. Verify the same camera, unchanged settings and the one-hour offset against a trustworthy clock. |

> मास्टर जी: अगर ये क़दम मंच से ही आए थे, तो स्विच दबाने वाला इतनी जल्दी वहाँ कैसे पहुँचा?  
> पीहू: तो वहाँ कोई और भी था… पर कौन?  
> माँ: रिया… उस वक़्त भी किसी ने मेरा हाथ ऐसे ही पकड़ा था। सच बता, बेटा। मंच पर तू थी?

**Future skill check** · Mark each claim as observation, witness report, inference or confirmation. Identify one alternative explanation before declaring a fact. A character may be confidently wrong if later evidence corrects them.

### Issue 24 · Escape, costume and reappearance need a continuous timeline | S01–03, S09, S14–15

**Viewer objection** · Riya appears with the phone very quickly after the blackout. The draft leaves her change, route and opportunity unclear.

**Pilot repair** · Have her reach the store during darkness and stay inside when power returns. Show the simple removable outer garment over her original clothes in the reconstruction. Explain why the bangles remain. Give her time to move unseen. In S02 Aarav should call immediately. Let the first ring go unanswered, then repeat the call after the crowd moves into the courtyard. Riya can emerge with the phone on the second call. Keep her route consistent with the map and Chhotu’s field of view.

**Future skill check** · Trace each person and carried prop across cuts. Account for travel, changing, hiding and the next visible appearance. Use ranges for estimates and separate elapsed story time from screen time.

### Issue 25 · Aarav discloses a useful lead that nobody follows | S07, S10–11, S16

**Viewer objection** · If Aarav already knows where Nani is, why does he let everyone search the haveli? What did he think the car was for?

**Pilot repair** · Choose a single knowledge state. Recommended version: Aarav planned a surprise visit to Nani’s home. He does not yet know about the hospital. When he mentions her, someone immediately checks.

> आरव: मैं उसे वरमाला के बाद नानी के घर ले जाने वाला था। उसे बताया भी नहीं था।  
> माँ: तो घर पर फ़ोन लगाओ। अभी।  
> (आरव फ़ोन मिलाता है। माँ गोपाल को देखती हैं।)

Let Gopal’s “सो रही हैं” be a claim that can be challenged. Do not let independent verification falsely confirm it. In S16 replace the claim that the car was always going to the hospital with “गाड़ी नानी के घर जाने के लिए मँगवाई थी। अब अस्पताल चलेंगे।” If Aarav knows the true destination earlier, he must act on that information then.

**Future skill check** · For each significant lead, show pursuit, credible blockage or a reason to defer. Track what the character knew at the time, separate from the eventual answer.

### Issue 26 · Back-to-back explanations stall the climax | S13–16

**Viewer objection** · Once Riya admits the substitution, two lengthy accounts delay the family’s next action.

**Pilot repair** · Make the sequence a chain of decisions.

1. Riya admits she sat onstage. Mother asks where Kavya went. Riya can say “वो नानी के पास अस्पताल गई थी” until someone independently confirms safety.
2. Mother heads for the car. A brief memory shows the nurse’s call and failed attempt to reach Aarav.
3. At the gate, the chimes prompt Pihu’s question. Show the missed deadline and failed delay in a short reconstruction.
4. Mother demands the key. Open the gate before lengthy apologies. Let the family start moving while they learn what happened.
5. A returned call confirms Kavya is safe. Avoid making twenty missed calls in ten minutes a required plot mechanism. A few missed calls and a callback can carry the same meaning.
6. Aarav acts. Keep the hospital reunion free of mechanical explanations.

**Future skill check** · For each explanatory passage ask what changes because of it. If the people in danger could reasonably move now, let them move. Delete repeated facts. Keep one emotional beat after the final answer.

## 4. Keep the earlier checks active

Use this register in conjunction with 18–26. Earlier improvements are regression targets. Avoid reintroducing removed subplots such as the money envelope, the driver interrogation or extra phone failures. Scene references here refer to the 18-scene source.

| ID | Earlier issue | Pass condition in this pilot and future stories |
| --- | --- | --- |
| 01 | Character introductions | A listener understands the public role and relationship before relying on the speaker. Keep “चौकीदार भोला” and Aarav addressing his father. |
| 02 | Clues delivered in a list | A clue appears in ordinary action, changes a decision and earns its explanation later. Keep the purse and photograph comparison. |
| 03 | Unmotivated choices | Identify a goal, cost, easier alternative and obstacle. Apply 18–21 before accepting this case. |
| 04 | Logic gaps | Verify evidence sources, who calls whom, who is looking for help and when. The helper took the photo. Confirm the device tested is his. |
| 05 | Weak hook | Begin with a person experiencing disruption. Preserve the grip, darkness and shoe without naming the substitute. |
| 06 | Static tension | Time pressure alters choices. Keep the band stopping and the father preparing to leave. |
| 07 | Repetitive investigation | Vary discovery methods. Each decision drives the next search, observation or experiment. |
| 08 | Predictable solution | Preserve competing explanations with genuine evidence. Even an early correct guess should leave a meaningful question. |
| 09 | Convenient coincidences | Tie evidence to established routines. Keep Chhotu filming for Dadi. Reduce stacked phone failures. |
| 10 | Weak emotional bond | Let viewers experience a relationship before it matters. Keep the childhood promise and Mother’s sob. |
| 11 | Written-sounding dialogue | Read Hindi aloud. Each line belongs to its speaker and serves a purpose beyond briefing the audience. |
| 12 | Easy cooperation | Give disclosures a believable trigger. Pihu can be mistaken. Adults should act on urgent leads. |
| 13 | Decorative map | In this series, removing geography should weaken an important deduction. Maintain distances, sightlines and time layers. |
| 14 | Early climax | Each reveal changes the next goal. Protect the opportunity to solve the clock puzzle in S12. |
| 15 | Explanation after reunion | Resolve the mechanics before or during departure so the hospital has room for emotion. |
| 16 | Missing consequences | Show the cost of deception and a specific response. Keep Mother’s hurt and Kavya’s apology. |
| 17 | Forgettable ending | Pay off a planted image in a changed context. Let Nani’s label land before the teaser. |

## 5. Timeline and animation checks for this case

These anchors guide continuity. Do not display production notes as captions or read them aloud.

| Time | Evidence or decision |
| --- | --- |
| 8:20 PM | Actual portrait time if the camera is consistently 60 minutes fast. Its display reads 9:20. Show Nani’s label already present. |
| 8:30 PM | Mother sees Kavya getting ready. Show that the nurse’s call and outfit change fit before 9. |
| Before 9 PM | Kavya leaves. The latest upload gives no exact minute. Treat an exact departure time as a new creative choice unless established. |
| 9 PM | Baraat arrives. Purse is hung. CCTV starts and rear lock is applied. Keep camera coverage and the source of each claim clear. |
| 9:20 PM | Actual hand video. Match chair position with the portrait. Keep the yellow purse visible in the video only. |
| 9:30 and 9:40 PM | Promised return and expiry of the proposed extra ten minutes. Show responses to both. |
| Blackout | The latest script specifies 40 seconds. 9:42 PM comes from an earlier version. If retained, anchor it on screen and restore power at 9:42:40. One second after the switch is the first step. Eight more seconds means the door is heard about nine seconds after the click. |
| 10 PM | The band stops. Mother checks her phone in S11. Account for later calls after that check. |
| 10:18 PM | Clock experiment. Same camera displays 11:18. Verify the arithmetic separately from the assumptions. |
| 10:30 PM | Departure decision. If using 9:42, 48 minutes have passed. Replace “एक घंटे से” with “जब से बत्ती गई है” or an accurate interval. |
| Dawn and two days later | Operation result, Mother enters first, then the courtyard ceremony. Do not collapse the two-day transition. |

**Additional continuity checks** · Riya asking for Mother at 9:30 must fit her statement in S15. If Gopal has already spoken to Kavya via the hospital, establish why he cannot reconnect or why she cannot call him back. Prefer simplifying the contact chain. Avoid a new technical failure for every character. If the whole procession travels, show family entering and guests waiting discreetly outside. Keep the map’s route consistent with the gate opening.

**Duration** · Aim for about 15 minutes. Count spoken lines separately from the cast, notes, headings and pauses. Estimate runtime using the selected voice’s measured Hindi delivery rate plus non-overlapping pauses. A provisional 1,800–1,950 spoken words may fit some voices. Let actual playback decide. Trim repeated descriptions before emotional silence. Verify the six-second viewer challenge is readable on a phone. If playback is unavailable, label the duration an estimate.

## 6. Make the skill persist across new stories

### Step A · Discover the real execution path

Read the project’s local instructions first. Inspect existing work without discarding user edits. Search by the preview route /videos/raaz-ka-naksha/case-01-dulhan, title, dialogue and generator entry points. Locate the actual writing skill, any SKILL.md, project instructions, prompt builder, model call, review pass, cache, TTS exporter and preview. Trace one fresh request and one scene rewrite. If the repository contains a newer human-edited pilot, compare it against the appendix and preserve newer creative choices. Do not assume a particular framework or invent paths.

### Step B · Keep a single active source of rules

Update the existing project-scoped skill or equivalent durable instructions. Keep its trigger specific to story planning, drafting, rewriting and review. Put the concise general rules where the generator actually loads them. Use one shared versioned rule source for interactive Claude usage and application calls if both exist. If the app calls a model directly, explicitly load the relevant guidance in its prompt builder. Merely editing a skill file does not prove the app reads it.

Store pilot names, Hindi example dialogue, key-ring sounds, times and solutions as editorial fixtures. Do not include the full screenplay in future story prompts. Reuse principles across genres. Only require geographical deduction for a map mystery. Cover outlines, complete stories, partial edits, retries and Shorts when supported. Preserve old saved stories. Add the rule version to affected prompt or draft cache keys. Avoid deleting unrelated caches.

### Step C · Suggested reusable skill content

Adapt this block to the installed project’s format. Keep it active during ordinary requests without requiring the creator to quote this file.

```text
Before outlining, identify the audience, story promise, protagonist's desire and cost of failure. Plan the actual event sequence separately from what viewers learn. Record the ordinary choice an intelligent character would try before taking a drastic step.

For each important role, introduce the public relationship through action or audible context. Establish a personal detail that can matter later. Track each person's knowledge, commitments, communication options and what changes their mind. Make overdue promises visible in the story.

Build scenes around decisions. Plant evidence through motivated action. Let a plausible belief change the investigation. Leave room for a viewer to notice a contradiction. Separate observation, testimony, inference and confirmation. Make the audience challenge solvable from evidence already shown. Keep private answers out of titles and captions.

Give each beat a primary delivery channel. Use natural spoken Hindi for this series. Avoid repeated narration, forced secrecy, convenient failures and long explanations while urgent action is waiting. Check locations, props, costume changes, recordings and clock offsets across cuts. In a map mystery, geography must affect a decision.

Before export, review the public draft in order without future spoilers. Then compare it with the full event plan. Repair the smallest affected scenes plus their dependencies. Preserve successful dialogue and callbacks. End with an earned consequence or image. Keep editorial checks separate from voiceover.
```

### Step D · Generate, review, repair and validate

Adapt the existing data model. A small internal record is enough. Use stable IDs. Keep diagnostic data out of the spoken script.

```json
{
  "ruleVersion": "story-review-26-v1",
  "issueId": "21",
  "sceneIds": ["s14", "s15"],
  "evidence": "A character promises to disclose at 9:30.",
  "expected": "The deadline triggers action or a visible obstacle.",
  "status": "needs_revision",
  "verification": "editorial"
}
```

1. Build the plan with the active versioned guidance. Track chronology, presentation order, who knows each fact, timeline windows and evidence.
2. Draft using the plan. Keep reveal information out of public metadata, thumbnails, shot labels and premature captions.
3. Run deterministic checks on time arithmetic, missing references, chronology where encoded, changed dependencies and dialogue extraction. Use editorial review for motivation, repetitive narration, fairness and emotional impact. Avoid treating keyword matches as proof.
4. Give a first-viewer review only the public prefix at selected decision points. Ask what is known, what remains possible and what action makes sense. Then run the full continuity check. Request concise findings with evidence.
5. Repair affected scenes and callbacks. Respect user edits. Recheck the full sequence. Use a bounded number of passes, for example two configurable retries. Save unresolved drafts for review rather than silently sending them to final production.
6. Verify saved output reaches the actual next stage. Check speaker IDs, stage directions, Hindi Unicode, timing and subtitles. Never synthesize the cast list, production notes or review report.

### Step E · Set up an ongoing correction workflow

For each future creator-approved lesson, record the observed failure, underlying cause, reusable principle, counterexample, passing example and test in project version control. Update the existing rule if the lesson overlaps. Label subjective taste separately from hard contradictions. Keep changes project-scoped. Do not claim that the model’s weights changed or that future errors are impossible.

## 7. Acceptance tests and deliverables

Create automated fixtures with the existing test runner where practical. Keep subjective tests as separate editorial evaluations. Run negative and corrected examples. Identify observed failures and untested cases honestly.

| Test | Deliberately broken example | Required response |
| --- | --- | --- |
| Active skill | Remove the shared rules from the prompt builder in a mock test. | Integration test fails. Restore and verify the active version for a fresh request and partial rewrite. |
| 18 | Ringing phone described as dead earlier. | Flag the incompatible state. A powered phone left during a costume change passes. |
| 19–20 | A new relative explains a last-minute ultimatum. A drastic action has an easy alternative. | Request prior setup and a failed simpler action or credible reason. |
| 21 | Promise due at 9:30, silence through 10:18. | Identify the uncovered period, including a second delay after the first extension. |
| 22 | Stage direction, dialogue and narrator all say the same thing. | Remove redundant delivery without losing relationship context. |
| 23 | A sound alone identifies a culprit. | Require qualified language and independent confirmation. |
| 24 | Character appears elsewhere before the minimum travel time. | Flag the impossible transition. Accept a feasible cut with elapsed time. |
| 25 | A witness names a likely destination that nobody checks. | Require pursuit, obstacle or credible deferral. |
| 26 | Two speeches delay departure without new decisions. | Interleave action and evidence. Confirm the next goal changes. |
| 01–17 | Remove role context, purse setup or the map dependency. | Relevant earlier checks flag the regression. Restoring them passes. |
| Export | Cast, private answers, notes or headings reach TTS. | Export test fails. Only intended spoken lines should survive. |

**Fresh-session proof** · Start an isolated request through the standard generation entry point with no attached guide, prior pilot conversation or answers. Use this input alone.

> एक छोटे रेलवे स्टेशन पर दो प्लेटफ़ॉर्म के बीच एक पार्सल ग़ायब हो जाता है। राज़ का नक्शा के लिए स्वाभाविक हिंदी में एक छोटा रहस्य लिखो। पहले रूपरेखा और फिर दो पूरे दृश्य दो।

Show the active rule version from the application or test trace, the outline, two scenes and a short assessment. Check for a meaningful map decision and a plausible motive. No default wedding, veil, missing bride, yellow purse or camera-clock trick. In a separate test fixture introduce a broken promise and an unsupported conclusion. Show the reviewer’s findings and corrected lines. If a fresh live request cannot be run, distinguish mocked tests from real model output.

**Return to the creator**

- Revised pilot in the project’s normal format and a scene-level change summary.
- Actual skill, prompt, code and test paths changed. Explain which entry points load the rules.
- One row per issue 01–26 with evidence, repair, check, status and remaining risk. Separate script improvements from verified implementation.
- Commands run, results and unrelated-story sample. Include the normal next-story command or UI steps discovered in the project.
- Preview and measured runtime if available. Identify any unverified audio, visual, app or integration checks. Do not invent results.

---


---

Read the entire attached master file carefully before
making any changes.

Your primary objective is to permanently enhance my
existing story-making and script-writing skill,
storytelling engine and generation workflow.

Do not limit yourself to fixing the current Gayab
Dulhan script.

STEP 1 — ANALYSE
Inspect my existing project, story-writing skills,
SKILL.md files, prompts, generation logic, validation
system and application code.

Understand why these 26 issues occurred and identify
the underlying weaknesses in the current system.

STEP 2 — ENHANCE THE SKILL
Implement all applicable improvements from Issues
01–26, with special attention to Issues 18–26.

Improve the actual reusable story-writing skill so
that every future story automatically benefits from
these improvements without requiring me to provide
this document again.

STEP 3 — PREVENT FUTURE MISTAKES
Implement a structured workflow for:

- Story planning
- Character development
- Character motivation
- Logical consistency
- Suspense and curiosity
- Audience engagement
- Natural dialogue
- Clue placement
- Timeline validation
- Emotional development
- Climax and ending
- Viewer-perspective review
- Automatic mistake detection and correction

STEP 4 — IMPROVE THE CURRENT STORY
Fix the remaining issues in Gayab Dulhan while
preserving its strongest existing scenes, emotional
connections and successful improvements.

Avoid unnecessarily rewriting the entire story.

STEP 5 — VERIFY PERMANENT IMPROVEMENT
Generate a completely different mystery story through
the normal generation workflow without supplying this
master file again.

Verify that the enhanced skill is automatically loaded
and applied.

Test whether the system detects deliberately introduced
storytelling mistakes and can correct them.

STEP 6 — FUTURE LEARNING
Create a maintainable mechanism where future approved
storytelling feedback can be converted into reusable
writing principles, validation rules and regression
tests.

Avoid hardcoding Gayab Dulhan-specific characters,
objects or plot devices into future stories.

STEP 7 — FINAL REPORT
Provide:

1. All files and skills modified.
2. Improvements implemented.
3. Status of all 26 issues individually.
4. Updated Gayab Dulhan script.
5. New story generation test results.
6. Remaining limitations.
7. Confirmation of how future generations will
   automatically use the enhanced skill.

Execute the actual implementation and testing.
Do not stop after providing suggestions or an
implementation plan.
