# Raaz Ka Naksha | Claude Code implementation brief

**Project** · Hindi faceless mystery series for YouTube  
**Pilot** · ग़ायब दुल्हन — 500 गवाह, 0 जवाब  
**Inputs included** · 17 issues with fixes and review checks, worked examples, reusable writing rules, tests, complete V2 Hindi screenplay and three Shorts

## 1. Start here, Claude Code

Work inside the existing project. Read this entire file before making changes. Implement the fixes in the actual script generator and its review process, then apply them to Case 01. Continue through implementation and testing when the project is available. A written critique alone does not finish the task.

The existing preview route is /videos/raaz-ka-naksha/case-01-dulhan on the local server at port 4400. Confirm the project’s actual commands and paths. The prior review covered the written script. Video playback, voice delivery, cuts and runtime still need verification.

Use English for engineering notes and natural spoken Hindi in Devanagari for the episode. Preserve the character work from Issue 01 while applying Issues 02–17. Keep the family mystery, wedding setting, map, hidden substitution, hospital ending and emotional tone. Aim for about 15 minutes for the main episode excluding Shorts. Check the actual voice track before trimming.

**How to use this file**

- Sections 2–3A explain the observed failures and demonstrate repairs.
- Sections 4–6 specify code changes, tests and completion criteria.
- Appendix A contains the cumulative reusable rules. Extract the general rules into the project’s active generation and review instructions. Keep case-specific examples in tests or editorial references.
- Appendix B contains the complete V2 working screenplay. Use it as the pilot baseline. Apply the continuity review below before recording. Earlier examples in the brief are excerpts, never additional scenes.
- Treat the screenplay, role names, example lines and story props as creative data. Never route the brief, tests or editing notes into voiceover. Do not include the entire pilot in every new generation.

## 2. Issue 01 · Characters arrive only to deliver information

A viewer should be able to answer “Who is speaking, why are they here, and why do I care?” before an important claim depends on that person. In the original, essential context often existed only in character lists and stage directions. A listener could miss it completely.

### Bhola · Establish credibility before challenging it

**Original**  
मास्टर जी: आगे का गेट। वहाँ भोला है, और एक कैमरा।

**Revised**  
पीहू: आगे वाले गेट से! वहाँ किसने देखा होगा?  
कथावाचक: आगे के फाटक पर हवेली के चौकीदार भोला की ड्यूटी थी।  
(एक मेहमान भोला को चाय देता है। भोला प्याला खिड़की पर रख देता है।)  
भोला: भैया, ज़रा साइड में। आपकी पीठ के पीछे पूरा फाटक छुप जाता है।

Now viewers know what he is responsible for. In scene 5 they can notice him dancing before he admits leaving his post. Give him a human reason to lie. His fear of losing his job explains the denial. Review the recording to establish what crossed the gate.

### Samdhi ji · Give the deadline a personal cost

**Original**  
समधी जी: पुलिस आई, तो बारात अभी लौटेगी। साढ़े दस तक ढूँढ लीजिए।

**Revised sequence**  
आरव: पापा, मैं कितनी बार कहूँ? मेरी और काव्या की कोई लड़ाई नहीं हुई थी।  
माँ: समधी जी, कोई कह रहा है पुलिस को बुलाओ, कोई कह रहा है रुक जाओ। मैं क्या करूँ?  
समधी जी: अभी तो मेरे बेटे से पूछ रहे हैं। पुलिस आई तो कल पूरा शहर पूछेगा।  
माँ: और मेरी बेटी?  
समधी जी: साढ़े दस तक हम सब ढूँढेंगे। उसके बाद… मैं अपने बेटे को घर ले जाऊँगा।

Let the audience hear his relationship to Aarav and see his fear of public blame. At the hospital he puts his watch away before he speaks.

समधी जी: साढ़े दस वाली बात मैंने कही थी। अब मैं ही सबसे कह दूँगा। नानी के जागने तक हम यहीं हैं।

### Kavya · Let viewers miss a person they have met

In the original, Kavya’s first direct dialogue came in scene 17. Give her an early memory that shows her humour, affection and interest in Nani’s seat.

माँ: हाँ बाबा। लेकिन तू मंच से मुझे भी देख लेना ज़रा।  
काव्या: आपको देखने की ज़रूरत ही नहीं पड़ेगी। सबसे पहले सुबकने की आवाज़ जहाँ से आएगी…  
माँ: चुप, बदमाश!

At the garland exchange, let her hear her mother before turning.

काव्या: देखा माँ? बिना देखे पहचान लिया।

The joke also creates a clue. When Dadi later mentions that the veiled bride stayed silent at a similar joke, the mother has a personal reason to find that strange.

### Remaining cast

| Character | First useful action | Later significance |
| --- | --- | --- |
| Pihu and Master Ji | She notices a room searched twice. Her retired teacher uncle draws a map on a wedding card. | She drives the investigation. He helps test her assumptions without supplying every answer. |
| Kavya's mother | She recognizes the custom-made shoe. | Her memory of her daughter and her misplaced phone both affect the search. |
| Gopal Mama | He protects the empty chair reserved for Nani. | His affection, secrecy, key ring and choice at the switch eventually connect. |
| Riya | Kavya’s close friend offers to help with bangles. | Her access, ill-fitting shoe, hand and remaining bangles make the substitution understandable. |
| Aarav | He defends his relationship before his father. | His waiting car has a different purpose from what viewers might suspect. |
| Dadi and Nani | Dadi remembers the ceremony. Absent Nani is present through her reserved seat. | Keep their identities distinct. One witnessed the ritual and the other is the reason Kavya left. |
| Photographer, driver, nurse | Each appears because someone needs a picture, an exit checked or news about Kavya. | Establish what each personally saw or heard. Avoid unnecessary biographies. |

## 3. Issue 02 · Clues arrive as a narrated checklist

The original opening named the blackout, streetlight, front camera, back lock and map before anyone investigated. The narrator then interpreted evidence almost as soon as it appeared. Viewers had little time to make a prediction.

### Opening repair

Open on the empty stage, a mother looking for her daughter and an oddly padded shoe. End the opening on “फिर इसमें रुई किसने भरी?” Save the camera for the search, the lock for the driver and the electrical details for the child’s video. A shot of a streetlight alone cannot establish who operated a switch.

### Make a wrong conclusion useful

Let Pihu trust a photograph stamped 9:20. That belief determines which CCTV interval she checks. Bhola’s absence makes the front gate plausible. The footage challenges that theory. A horn leads to the waiting driver. His account makes the lock relevant. The key introduces a recognizable sound. Finding the outfit changes the question to what someone could do during the blackout.

When Pihu sees the purse discrepancy, she has a reason to question the starting time of her entire search. This makes the investigation consequential even when an early guess proves wrong.

### Three ways to reward attention

| Thread | First encounter | Later discovery | What the evidence supports |
| --- | --- | --- | --- |
| Yellow purse | Mother needs both hands for the aarti tray at 9 PM. She hangs her purse on Nani’s chair. | The portrait and video both read 9:20, but only the video shows the purse. Pihu photographs the wall clock. | The discrepancy prompts a test. The camera reads an hour fast. The purse alone cannot establish the exact offset. |
| Two chimes | Mama jokes that Kavya tied bells to his keys so he could never steal sweets quietly. | The child’s clip contains the chimes before the switch clicks. They recur at the hospital. | Recognizing a sound gives Pihu a reason to ask. Mama confirms what he did. |
| Cotton and mehendi | The shoe was made to fit. Dadi offers an ordinary explanation for cotton. | A small flower appears where Kavya had elaborate mehendi. Riya opens her hand. | Riya’s admission and the dressing-room memory resolve both clues. |

Make the last audience challenge answerable. Ask “आपके हाथ में ये कैमरा होता तो आप क्या करते?” Give viewers the visual comparison and a pause. They can propose testing the camera. They cannot yet know the exact 8:50 departure or the destination.

### Case 01 continuity review before recording

The following are additional editorial checks on V2. Preserve the story’s solution. Make the smallest coherent changes and document them separately.

| Check | Required action |
| --- | --- |
| Camera angle | Show the same side of Nani’s chair in the portrait and video. Establish that the label was already there at 8:20. Keep the yellow purse visible after 9 until the call. Avoid a crop that creates a false discrepancy. |
| Clock reliability | Establish that the same camera was used and its clock was unchanged since the portrait. After the test the photographer can say “दोपहर में घड़ी मिलाई थी। उसके बाद सेटिंग छुई तक नहीं।” |
| Gate coverage | Pihu first reviews 9:20–9:42:40. Before anyone rules out the earlier interval, review the remaining footage from 9:00 or limit the claim to the actual interval. The camera cannot testify about 8:50. |
| Flashback and proof | Treat the 8:50 exit as a reconstruction. If Riya did not see Kavya board the auto, have Kavya confirm it later. Keep Gopal’s discovery near the ritual, separate from Dadi’s 9:20 coin video. |
| Silence and urgency | Show why Riya and Gopal believe a return is imminent, what they try when she is late, and why they finally speak. Avoid using a promise as the only reason adults ignore a missing person. Let someone seek help while the family argues. |
| Unanswered calls | Show failed calls as separate attempts. A single landline can be busy during calls. Avoid claiming uninterrupted occupancy for the entire search. Keep Kavya’s silent handset separate from her mother’s vibrating phone. |
| Timing and costume | The 40 seconds cover reaching the store. Changing clothes can finish inside it. Make the shoe loss visible in the reconstruction. Give the speaker in scene 18 a clear location if Riya joins the conversation. |
| Ending and Shorts | Connect the hospital window, courtyard and final memory clearly. Short 2 should say “दोनों पर नौ बीस लिखा है” instead of claiming simultaneous capture. Give each Short a standalone setup. |

## 3A. Viewer review · Issues 03–17

**Status** · V2 incorporates work on 01–02. The following findings are instructions for the next rewrite and code changes. Appendix B preserves V2 for comparison. Where these instructions change V2, update the affected scenes, callbacks, timings, Shorts and tests together. Examples below are options to adapt, not extra lines to paste blindly.

**Implementation order** · First resolve motivations and logic (03, 04, 09). Then revise suspense (05–08), relationships (10–12), geography (13) and the ending (14–17). Recheck 01–02 after each pass. Keep these principles active for new stories. Apply map-specific tests to this series and genre-specific tests only where relevant.

### Issue 03 · Decisions need credible motives

**Problem** · In scene 14, love for Nani explains the visit. It does little to explain why Kavya secretly replaces herself or why Riya agrees.

**Repair** · Show Kavya trying the obvious option first. Give Nani a specific reason to fear the ceremony being cancelled. Let Riya challenge the plan and insist on a fallback. For example, “पहले आरव को बता। और साढ़े नौ तक तू नहीं आई तो मैं खुद आंटी को बता दूँगी।” If you use that line, show what Riya does at 9:30. Rewrite the subsequent silence accordingly. Give Gopal a credible reason to intervene and a point at which he asks for help.

**Check** · For each major decision record the goal, personal cost, simpler alternative, reason it fails and consequence. If a normal conversation would immediately end the plot, repair the choice before drafting clues.

### Issue 04 · Close the logical gaps

**Problem** · The photographer should remember the shoot. The family waits too long to ask about Riya or call Kavya. Repeated phone failures and the lack of a response to a missing person weaken credibility.

**Repair** · In scene 2 let Mother say “आरव, काव्या को फ़ोन लगाओ। और रिया कहाँ है? उसी के पास तो छोड़कर गई थी।” Show the results promptly. Let someone seek outside help while the family searches. Give the photographer a plausible knowledge limit, such as reviewing another photographer’s images. Establish which camera took the portrait and test that same device. Simplify communications under 09. Apply the continuity table above.

**Check** · Trace who knows what, which obvious action each person takes, who owns each device and what interval each recording actually covers. Flag unexplained delays and claims that exceed the evidence.

### Issue 05 · Put a human moment in the hook

**Problem** · Cotton is a good puzzle, but viewers have barely met the person who disappears.

**Repair** · Before the blackout, Mother straightens the veil. “काव्या, बेटा… घबरा मत। मैं यहीं हूँ।” A hand grips hers. “अरे, तेरा हाथ इतना ठंडा क्यों है?” Darkness interrupts. Return to the shoe after the empty chair. Trim the duplicate flashback or change its angle. Never announce the substitution in the opening.

**Check** · A first-time viewer should feel the loss, understand the disturbance and still have several possible explanations.

### Issue 06 · Make pressure change behaviour

**Problem** · The 10:30 deadline has little effect during the search.

**Repair** · Escalate through existing events. After the unanswered call, split the search. When the outfit appears, a rumour spreads and Aarav must defend Kavya. Near 10:25, his father calls for the car. Let a character make a costly choice under pressure.

**Check** · Remove each clock reminder temporarily. If nobody changes an action or faces a new consequence, cut the reminder or strengthen the scene.

### Issue 07 · Vary how discoveries happen

**Problem** · Question, answer, explanation and another question become predictable.

**Repair** · Alternate an interview with a reconstruction, a failed route, a memory and an observation. In scene 8 Pihu can say “चाचाजी, घड़ी चालू कीजिए। मैं मंच से स्टोर तक चलकर देखती हूँ।” Test with a safe simulation of the bulky outfit. Distinguish her result from the actual bride’s speed.

**Check** · Label each discovery method. Review adjacent repetitions and make sure the previous discovery causes the next action.

### Issue 08 · Keep competing explanations alive

**Problem** · Riya’s access, absence, bangles, mehendi and the silent bride can all point in one direction too early.

**Repair** · Track three possibilities privately. Kavya slipped away voluntarily, someone helped a person escape during the blackout, or the person onstage was someone else. Give each a credible observation and a later test. Let the car initially support the first theory and the sound the second. Avoid spotlighting every Riya clue. Reward viewers who guess early with the deeper question of why.

**Check** · At the midpoint, ask a reviewer without the solution for two plausible accounts and evidence for each. Reject arbitrary suspects or deceptive narration.

### Issue 09 · Reduce convenient coincidences

**Problem** · Dead phones, a silent purse, a busy hospital line, synchronized gate restrictions and a conveniently placed child compound one another.

**Repair** · Keep the misplaced purse. Choose one reason Kavya cannot use her phone. Allow a call to connect and yield incomplete but truthful news. Establish the child recording a family wedding video before the clips matter. Tie the camera and gate routine to the baraat’s arrival. Update scenes 15, 16 and 19 if the phone explanation changes.

**Check** · List accidents essential to the solution. Replace avoidable ones with established routines or decisions. Verify that one working phone does not destroy the entire mystery.

### Issue 10 · Let viewers experience Kavya and Nani’s bond

**Problem** · An empty chair has more emotional weight once the viewer understands the promise behind it.

**Repair** · Use a brief memory, perhaps triggered by the paper label. A young Kavya wears Nani’s sari and asks “मेरी शादी में आप कहाँ बैठोगी?” Nani replies “सबसे आगे।” Preserve the mother’s joke as a separate relationship. Avoid previewing the hospital.

**Check** · Before the hospital reveal, a viewer should be able to recall a shared moment and explain why the reserved place matters.

### Issue 11 · Make dialogue sound spoken

**Problem** · People sometimes describe information solely for the viewer.

**Repair** · Replace the lecture about rooms with a task. “उधर तो हम दो बार देख चुके हैं।” “अच्छा, पेन दे ज़रा।” “अभी क्या लिखोगे?” “लिखूँगा नहीं… बनाऊँगा।” Let the map appear. Preserve enough audible context for listeners.

**Check** · Read aloud with speaker names removed. Cut repeated explanations. Ask whether each person would say this to this listener under this pressure.

### Issue 12 · Let characters disagree

**Problem** · Adults answer Pihu too readily. She risks sounding like an investigator with unlimited authority.

**Repair** · Gopal resists the envelope question. Pihu cites an observation and Mother takes over. “भैया… कौन सा लिफ़ाफ़ा?” Let Pihu admit her mistake about the photograph. If she mentions repeated behaviour, show it earlier.

**Check** · Major disclosures need a credible trigger. Let one wrong inference alter the search and require correction.

### Issue 13 · Make the map essential

**Problem** · The photo and confession could solve most of the story without the channel’s signature map.

**Repair** · Establish the bridal room, stage, corridor switch, store, gates and sightlines before the test. Animate the routes from the switch to the stage and from the stage to the store. Compare the switch click and first footsteps against the fastest plausible journey. Use two time layers for the routes before and after 9 PM. The full 40 seconds alone cannot prove two people were involved.

**Check** · Remove the map. If the same deduction still works unchanged, rewrite the investigation. Validate distances, timing uncertainty and camera coverage before excluding a route.

### Issue 14 · Keep a consequential question alive through the climax

**Problem** · Scenes 13–15 resolve identity, destination and safety, leaving six more scenes.

**Repair** · Separate the clock test, identity, exit window, blackout explanation and destination. Move the key-ring confrontation earlier if it helps the family decide where to search. Let the hospital call trigger a decision and reach the reunion promptly. Preserve Nani’s personal reason for the final emotional answer. Never delay emergency help to protect suspense.

**Check** · After each reveal, identify the next decision viewers care about. Combine scenes that only repeat established facts.

### Issue 15 · Shorten the explanation after the reunion

**Problem** · The questions in scenes 18–19 interrupt the emotional ending.

**Repair** · Resolve the car, envelope and switch as the family acts on evidence. For example, Gopal can produce the hospital payment envelope when the family prepares to leave. Remove the landline explanation if that subplot changes. Keep the reunion focused on the people affected.

**Check** · Give each remaining thread one clear resolution. Cut any second explanation that adds no new meaning.

### Issue 16 · Let the deception have consequences

**Problem** · Immediate forgiveness overlooks the family’s fear and Mother’s own relationship to Nani.

**Repair** · Give Mother a moment before the embrace. “एक बार बता देती, काव्या… तेरी नानी मेरी भी तो माँ हैं, बेटा।” Kavya can answer “मुझसे ग़लती हो गई, माँ।” Let Riya and Gopal acknowledge their parts through actions or short apologies.

**Check** · Show whom the decision hurt, a response and a change in behaviour. Avoid a moral lecture.

### Issue 17 · End on a specific image

**Problem** · Several explanations followed by a teaser compete with the final emotional beat.

**Repair** · Return to the first-row promise. If the hospital scene permits, show someone bringing the paper label from the haveli. Nani smiles from the window. “अरे, शुरू भी करो… कब से बैठी हूँ सबसे आगे!” Another option is the line “उस रात पाँच सौ लोग एक दुल्हन को ढूँढ रहे थे। और वो दुल्हन… बस एक इंसान को ढूँढ रही थी।” Choose the strongest ending in playback. Keep the mother’s callback if it fits. Allow silence before the next case teaser.

**Check** · The final image should recall an earlier moment and change its meaning. Avoid stacking every optional line.

### Required evidence for all 17 issues

For each ID 01–17, return the affected scene or code path, change made, verification method, result and unresolved concern. Treat the checks in 03–17 as regression scenarios alongside section 5. Use deterministic tests where possible and editorial review for subjective judgments. Run the unrelated-story transfer exercise. Mark genuinely irrelevant checks with a reason. Distinguish written fixes from verified playback and code changes.


## 4. Implement in the existing codebase

### Step 1 · Trace the real workflow

Read project instructions. Inspect the current working tree and preserve unrelated edits. Find the pilot by route slug, Hindi title and a distinctive dialogue line. Trace the actual UI or CLI trigger through prompt assembly, model calls, parsing, saving, scene generation, TTS, subtitles and preview. Identify alternate paths such as regeneration, individual scene edits, Shorts and cached drafts. Record the real file paths and baseline test commands. If only this document is available, state which project inputs are missing and provide an integration plan without claiming code was changed.

### Step 2 · Store the rules where they run

Use the project’s existing convention for prompt templates, Claude skills, configuration or application code. Give all 17 rules a version and a shared source. Include the relevant instructions in active generation and revision paths. Verify the final assembled prompt in a test. A Markdown file that no execution path loads cannot enforce these changes. Keep the case-specific plot separate. If prompts or drafts are cached, include the rule version in the relevant cache identity. Preserve previous episodes and user edits.

### Step 3 · Plan evidence and character knowledge

Extend existing structures when possible. Keep editorial data separate from public scene text. Adapt the following illustrative fields to the project’s language and schema. Use optional fields or defaults for old episodes.

```json
{
  "character": {
    "id": "bhola",
    "publicRole": "front gate watchman",
    "firstAudibleCue": "s02",
    "firstConsequentialClaim": "s05",
    "goal": "keep his job",
    "action": "asks a guest to clear his sightline",
    "knowledgeLimit": "away from post during part of the search interval"
  },
  "clue": {
    "id": "camera_time",
    "plant": "s03",
    "observation": "s04",
    "initialBelief": "the portrait was taken at 9:20",
    "decision": "start CCTV review at 9:20",
    "contradiction": "s11",
    "audienceOpportunity": "s12",
    "test": "s13",
    "result": "camera reads 60 minutes fast",
    "remainingUnknown": "which exit Kavya used"
  }
}
```

Track actual story time, displayed device time and presentation order independently. Flashbacks change presentation order. A narrator should not assert a secret before its intended reveal. Characters may be wrong, lie or disagree if their viewpoint is clear.

### Step 4 · Generate, review and repair

Use the existing model and budget settings. The following is language-neutral pseudocode. Map it onto the project instead of adding a parallel application.

```text
rules = loadActiveStoryRules(mode, version)
plan = buildOrUpdatePlan(brief, existingDraft, rules)
draft = writeOrRevise(plan, rules, preservedUserEdits)
for attempt in 0..2:
    issues = checkStructureAndTimeline(draft, plan)
    issues += reviewAsFirstTimeViewer(publicScenesInOrder(draft), rules)
    issues += compareRevealsWithPlan(draft, plan)
    if noBlockingIssues(issues):
        return saveReviewedDraftAndSeparateReport(draft, issues)
    if attempt < 2:
        draft = reviseAffectedScenesAndCallbacks(draft, issues, plan, rules)
return saveDraftForReviewWithUnresolvedIssues(draft, issues)
```

Use at most two automatic repairs by default, adjustable to existing project limits. Preserve IDs and unaffected manual edits. Recheck the whole timeline after local changes. If review fails, preserve the draft, list unresolved issues and avoid silently sending it to automatic final rendering. Keep normal manual editing available.

### Step 5 · Separate mechanical checks from editorial judgment

Use code for missing references, scene order, invalid time arithmetic, impossible intervals, removed callbacks, missing required fields and leaking private content into TTS. Use contextual editorial review for motivation, believable silence, emotional connection, overly obvious clues, repetitive exposition and natural Hindi. A keyword such as “चौकीदार” is insufficient to judge a scene. A delayed identity can be deliberate.

For a first-viewer check, give the reviewer only public content up to each decision point. Keep the solution and future scenes out of that pass. Ask for the current question, evidence already available and the next plausible action. Then compare against the full plan. Each finding should include a scene ID, exact evidence, viewer impact, suggested edit and status. Return concise findings only.

### Step 6 · Integrate the pilot and verify playback

Import Appendix B through the existing source-of-truth format. Preserve speaker IDs, voice assignments, animation mappings, route, Hindi Unicode and Shorts separation. Map each stage direction to an actual shot, sound or pause. Reuse the same chime asset at consistent pitch. Ensure speaker labels and editorial instructions are silent. Keep clue captions neutral. Never show Riya’s face under the veil before the reveal.

Run existing local preview and tests when available. Check the episode at normal speed, then audio-only and at mobile width. Measure the main track including pauses separately from Shorts. Reduce redundant narration before cutting human reactions. Confirm changed scenes invalidate only dependent audio, captions or shots. Avoid unapproved paid renders or publishing. Report unavailable checks honestly.

## 5. Regression tests to add

Use the existing test framework. Use fixed fixtures and mocked model responses for deterministic automated runs. Keep creative assessments in a separate review report. Do not claim viewer retention is guaranteed.

| Test | Failure fixture | Expected outcome |
| --- | --- | --- |
| Unintroduced witness | “वहाँ भोला है” is the only context before his statement. | Flag missing audible role. A natural introduction and a clear duty pass. |
| Sudden ultimatum | An unknown speaker threatens to take the baraat home. | Flag missing relationship and motivation. Check the revised father–son exchange and hospital callback. |
| Emotional absence | Kavya’s first direct moment is scene 17 with no earlier personal detail. | Request an early connection. Confirm the mother’s joke returns at the wedding. |
| Clue dump | Opening names the lock, camera, switch, empty chair and every suspect. | Request one central question and defer secondary evidence to investigation. |
| Premature proof | Narrator identifies Mama from chimes alone or announces Riya before the hand comparison. | Flag overclaim or spoiler. Accept an inference followed by confirmation. |
| Unfair puzzle | Viewer must guess an exact hour offset before the camera test. | Ask for a test the viewer can propose. Verify 11:18 minus 10:18 is 60 minutes and 9:20 minus 60 minutes is 8:20. |
| Time boundary | CCTV starting at 9 is used to exclude an 8:50 exit. | Reject the unsupported inference. Verify 9:42:00 plus 40 seconds is 9:42:40. |
| Partial edit | Regenerate the purse setup but keep the later comparison unchanged. | Detect the broken dependency and check all affected scenes. |
| Output hygiene | A scene label, planning note, answer key or Short enters main voiceover. | Reject the mixed output. Check Hindi text, speaker routing and pause timing. |
| Retry limit | Reviewer returns the same blocker repeatedly. | Stop within the configured limit, retain the draft and report unresolved work. |
| Active integration | Start a fresh story, a rewrite and a Short via their actual entry points. | Verify the current rules reach each relevant path and older saved drafts still load. |

### Transfer test for a completely different story

Generate a short Hindi outline and two sample scenes about a parcel that reaches the wrong platform at a small railway station. Use a new relationship, a distinct clue and a different emotional choice. A plausible opening might follow a porter who recognizes a repaired suitcase handle. Show how his action changes the search. Check that the review catches an unexplained witness or a prematurely announced solution. Fail the transfer test if the generator simply inserts Kavya, a wedding, a yellow purse, a camera clock error or the same key-ring trick by default.

## 6. What to return after implementation

1. Actual files changed and the generation path that now loads all 17 rules.
2. Revised pilot in the project’s native format, plus a brief scene-by-scene change summary.
3. A separate character and clue review with evidence, fixes and any open questions.
4. Commands run, pass/fail results, new-story sample and any checks that could not run.
5. Preview location, measured duration if rendered, and the precise steps for generating the next episode under the updated rules.

**Definition of done** · A new story generated through the normal workflow receives all applicable checks from the 17 rules without attaching this guide again. The pilot still opens, the proof chain works, and future drafts can be reviewed and repaired without copying the wedding plot. Never describe prompt or code updates as retraining the model.

---

# Appendix A · Cumulative story engine instructions

## Story engine rule 01 · Character introductions

Use this instruction for every Hindi mystery, including revisions and standalone Shorts. Apply it during outlining, dialogue writing, storyboarding and the final voiceover check. Preserve the existing script format. Keep planning notes out of recorded audio.

### Before writing

For each important character, privately record their connection to the central person, immediate goal, what they know at this moment, what they are hiding, and what later moment will change our understanding of them. Separate facts known to the writer from facts the viewer knows. Never read this list to the audience.

### Write the entrance

- Start with a problem someone needs to solve. Let that need bring in the next person. Avoid introducing the cast in a row.
- By the first consequential statement, make the speaker's public role or relationship clear in audible Hindi. A speaker label, costume, caption or cast list alone does not count. A natural form of address, a brief exchange or a short narrator line can do this. An unnamed witness needs only the context that makes their evidence meaningful.
- Let the character do something specific while pursuing a goal. Give the audience a reason to remember them. Avoid a biography or a line that explains something both speakers already know.
- If identity is the puzzle, give the viewer an observable description and withhold the secret. Never let neutral narration certify an inference as fact. Show what witnesses actually saw.
- Give the person at the centre of the mystery an early choice, joke, habit or relationship. If absent, use a brief memory, recording or object with a story. Return to that detail when the stakes change.
- Before an ultimatum, show what the speaker fears losing. Before relying on a witness, establish where they were and what they could see. A later contradiction should have a human reason.
- Use a recognizable action, sound or phrase on a meaningful return. Allow a pause before explaining a contradiction. Keep staging simple enough to animate with a few poses and props.

### Final check before export

1. Strip names, directions and captions. Listen to the dialogue in order. At each important line, can a new listener tell who is speaking, why they are here and why the line matters? Repair the earliest confusing line.
2. Check the storyboard separately. Does the shot show the action at the right moment? Does it accidentally reveal a hidden identity or clue too early?
3. Check each promise, accusation, deadline and emotional reversal for an earlier setup. Verify names, family relationships, timestamps and knowledge against the outline.
4. Read every Short independently. Restore any missing relationship in a few words. Remove dispensable voices.
5. Revise failed scenes before returning the script. Supply a separate short audit listing the scene, audible cue, action and payoff for major characters. Flag unresolved assumptions. Never include this audit in TTS.

### Case 01 regression examples

- “वहाँ भोला है” leaves a listener guessing. “आगे के फाटक पर हवेली के चौकीदार भोला की ड्यूटी थी।” Then let him ask someone to move out of his sightline. Save the empty chair for the recording.
- Let the groom call his father “पापा” and reveal what the guests are asking before the father sets a deadline. At the hospital, let the same father choose to wait.
- A veiled figure is “लाल जोड़े में एक लड़की” until the evidence establishes who wore the outfit.

Invent fresh actions for each story. Reuse the principles, never the specific props or dialogue by default.

## Story engine rule 02 · Suspense and discovery

Apply both rules to the outline, dialogue, edit plan and Shorts. Priority goes to a coherent story a first-time viewer can follow. Keep the solution and review notes out of narration, thumbnails, scene labels shown on screen, captions and filenames visible to viewers.

### Plan the truth before writing

Write a private timeline of what happened. Separately list what the audience and each participant believe at each turning point. For every important clue, record the observable fact, a plausible early interpretation, the later contradiction, the test or action it prompts, and the eventual explanation. Record who has access to the evidence and why it becomes available then.

### Turn clues into decisions

1. Open on one disruption with a human consequence. Give the viewer one concrete question to carry forward. Save the tour of exits, suspects and timelines until someone needs it.
2. Plant evidence in ordinary behaviour. A prop should have a reason to be there even if the viewer misses its later significance. Let the first sight or sound register. Keep the meaning for later. Avoid announcing importance through a sting, arrow, repeated close-up or narrator commentary.
3. Give the lead a reasonable theory that changes what they do. Follow the consequences of that choice. When evidence challenges it, let them test a different idea. If two discovery scenes can trade places without affecting the investigation, connect them through a choice or cut one.
4. Delay an interpretation only while there is a believable reason. Never force a character to ignore visible evidence or refuse to speak just to extend the mystery. Withholding should cost the character something and have a credible breaking point.
5. Give the audience a chance to notice the mismatch before anyone explains it. At a major deduction, let them predict a concrete action or answer using information already supplied. Allow time to inspect it. Keep exact answers secret until the test proves them. Avoid a narrated inventory of clues.
6. Vary the rhythm. Let some questions resolve quickly. Give an emotional moment room to breathe. End scenes on a choice, discovery, consequence or honest reaction when appropriate. Avoid repetitive cliffhanger questions.
7. Separate the solution into meaningful discoveries when the story supports it. Each answer should change the next goal. Let a final emotional answer deepen a scene the viewer remembers. Resolve misleading leads and avoid a concluding speech that explains everything at once.
8. For each Short, choose one puzzle. Give enough context to reason about it, then stop before the main episode's answer. Never assemble a montage of unrelated suspicions.

### Check before generating animation or TTS

- Mark every piece of evidence as observed, reported, inferred or confirmed. Rewrite any line where the narrator states a false assumption as fact. Identify alternatives the test does not rule out.
- Read only spoken lines. Can listeners follow the central puzzle? Watch without narration. Is the relevant detail legible on a phone, in the correct position, for long enough? Check the same prop across flashbacks. Give a sound clue an accessible caption such as “दो हल्की झनकारें” without naming its source prematurely.
- Read up to the invitation to solve, then stop. Write what a viewer could reasonably infer and what remains unknowable. If the requested answer needs a later fact, plant the fact earlier or narrow the question.
- Remove duplicate explanations, check every clock and route, and measure the rendered duration before promising a runtime. Preserve quiet reaction shots and productive pauses when trimming.
- Return a separate editor-only table of the question, early evidence, viewer's likely theory, test and payoff for each major thread. Repair failures before export. If only a script is available, label timing and visual checks as pending.

### Case 01 · Editor-only continuity checks

| Thread | Setup | Test and payoff |
| --- | --- | --- |
| Shoe | 1, 3 · Cotton in a fitted sandal could prevent rubbing | 13–14 · Once Riya is identified, show her heel slipping and Kavya filling the shoe |
| Camera | 3–4 · Yellow purse hung at 9, absent from the apparent 9:20 portrait | 11–13 · Include the same chair back in both angles. Photograph the clock. The one-hour offset moves the portrait to 8:20. Only Riya's account establishes the 8:50 exit |
| Gate | 4–6 · Pihu starts at 9:20. Bhola's absence makes his lie plausible | 13–14 · Front recording and rear lock start at 9. The footage alone cannot establish where Kavya went |
| Blackout | 7, 9 · Match the key-ring sound to the sound before the switch. Keep it audible under the crowd | 18 · Sound suggests a lead. Gopal confirms it. The eight-second route only needs to get Riya into the store before power returns |
| Family | 2–3, 8, 10 · Reserved seat, teasing, missing outfit | 14–21 · Hospital, unanswered calls, Nani's fear and the mother's familiar sob give separate answers |

Reuse the checks across genres. Invent different clues and actions for the next story.

---

# Appendix B · Complete Hindi pilot and three Shorts

The following is the V2 source for adaptation. The main episode ends before the standalone Shorts heading.

```text
ग़ायब दुल्हन  |  500 गवाह, 0 जवाब
राज़ का नक्शा  •  केस 01  •  संशोधन 02 • पात्र और रहस्य

रिकॉर्डिंग निर्देश — केवल पात्र के नाम के बाद का संवाद पढ़ें। शीर्षक और कोष्ठक की बातें आवाज़ में न जाएँ। रहस्य खुलने तक घूँघट के भीतर चेहरा न दिखाएँ।

1. चालीस सेकंड

(दृश्य: रात, रोशनी से भरी हवेली। मंच पर लाल जोड़े और लंबे घूँघट में दुल्हन। फिर सब काला।)
कथावाचक: पाँच सौ मेहमान। और एक दुल्हन।
कथावाचक: नौ बजकर बयालीस मिनट पर… बत्ती गई।
कथावाचक: सिर्फ़ चालीस सेकंड।
(दृश्य: बत्ती लौटती है। लाल कुर्सी ख़ाली है। सामने एक सुनहरी सैंडल पड़ी है।)
कथावाचक: दुल्हन की माँ ने मंच का परदा हटाया।
माँ: काव्या? बेटा, सुन तो… काव्या!
(दृश्य: माँ घुटनों के बल बैठकर मंच के नीचे झाँकती हैं। सैंडल उठाते ही उसमें से थोड़ी सफ़ेद रुई उनकी गोद में गिरती है।)
माँ: ये तो मैंने उसके पैर का नाप देकर बनवाई थी।
(दृश्य: माँ रुई को उँगलियों के बीच मसलती हैं। आसपास की आवाज़ें धीमी पड़ती हैं।)
माँ: फिर इसमें रुई किसने भरी?
(दृश्य: शीर्षक। रुई और सैंडल एक साथ दिखें।)

2. शादी के कार्ड पर नक्शा

(दृश्य: दूल्हा सेहरा ऊपर करता है। एक बाराती उसके पास आकर कान में कुछ कहता है।)
कथावाचक: दूल्हे आरव से अब तक तीन लोग एक ही सवाल पूछ चुके थे।
आरव: पापा, मैं कितनी बार कहूँ? मेरी और काव्या की कोई लड़ाई नहीं हुई थी।
(दृश्य: आरव के पिता बारातियों को पीछे हटाते हैं। माँ उनका हाथ पकड़ लेती हैं।)
माँ: समधी जी, कोई कह रहा है पुलिस को बुलाओ, कोई कह रहा है रुक जाओ। मैं क्या करूँ?
कथावाचक: आरव के पिता ने पहले अपने बेटे को देखा। फिर पीछे खड़े बारातियों को।
समधी जी: अभी तो मेरे बेटे से पूछ रहे हैं। पुलिस आई तो कल पूरा शहर पूछेगा।
माँ: और मेरी बेटी?
समधी जी: साढ़े दस तक हम सब ढूँढेंगे। उसके बाद… मैं अपने बेटे को घर ले जाऊँगा।

(दृश्य: दो मेहमान एक ही कमरे में दोबारा झाँकते हैं। पीहू कार्ड पर दो निशान लगाती है।)
पीहू: चाचाजी, उस कमरे में ये लोग दो बार गए। पीछे वाले में कोई गया भी है?
कथावाचक: पीहू के चाचा रिटायर्ड मास्टर जी थे। उन्होंने भतीजी के हाथ से शादी का कार्ड लिया और पीछे हवेली का नक्शा खींच दिया।
मास्टर जी: लो, अब तुम निशान लगाना। ये मंच, ये पाँच कमरे। अगर काव्या बाहर गई है तो…
पीहू: आगे वाले गेट से! वहाँ किसने देखा होगा?
कथावाचक: आगे के फाटक पर हवेली के चौकीदार भोला की ड्यूटी थी।
(दृश्य: एक मेहमान भोला को चाय देता है। भोला प्याला खिड़की पर रख देता है।)
भोला: भैया, ज़रा साइड में। आपकी पीठ के पीछे पूरा फाटक छुप जाता है।
पीहू: चाचाजी, ऊपर कैमरा भी तो है!
मास्टर जी: तुम पहले इधर के कमरे देख लो। मैं भोला से रिकॉर्डिंग निकलवाता हूँ।

(दृश्य: पीहू लिखने बैठती है। कोई कुर्सी की पीठ थाम लेता है।)
मामा: अरे बिटिया, ये वाली छोड़ दे। बगल वाली ले ले।
कथावाचक: ये काव्या के मामा गोपाल थे। उन्होंने कुर्सी पर लगी मुड़ी हुई पर्ची फिर से सीधी कर दी।
पीहू: “नानी” …तो वो आ रही हैं?
मामा: नहीं, थक गई थीं। घर पर आराम कर रही हैं।
पीहू: तो फिर इसे खाली क्यों रखें?
(दृश्य: गोपाल पर्ची के कोने पर अंगूठा फेरते हैं।)
मामा: हमारी काव्या ने लगाई है। रहने दे ना।

3. वो शाम

(दृश्य: दुल्हन का कमरा। माँ काव्या का माथा चूमती हैं। काव्या की मेहंदी कोहनी तक है।)
कथावाचक: माँ को याद आया। साढ़े आठ बजे, काव्या ने उनसे इसी कुर्सी के बारे में पूछा था।
काव्या: माँ, नानी की कुर्सी बीच में रखी है ना?
माँ: हाँ बाबा। लेकिन तू मंच से मुझे भी देख लेना ज़रा।
काव्या: आपको देखने की ज़रूरत ही नहीं पड़ेगी। सबसे पहले सुबकने की आवाज़ जहाँ से आएगी…
माँ: चुप, बदमाश!
(दृश्य: माँ उसे चूमती हैं। काव्या दोनों हाथ ऊपर उठाती है।)
काव्या: अरे, आपका पल्लू! मेहंदी सँभाल के।
माँ: कहाँ से पकड़ूँ तुझे? कोहनी तक तो लगवा रखी है।
कथावाचक: तभी काव्या की सबसे पक्की सहेली रिया अंदर आई।
रिया: आंटी, आप बारात सँभालो। इसकी चूड़ियाँ मैं पहना दूँगी।
(दृश्य: माँ बाहर निकलती हैं। दरवाज़ा बंद होता है।)

कथावाचक: नौ बजे बारात पहुँची। ढोल, रोशनी, पाँच सौ लोग।
(दृश्य: बारात का शोर। माँ फ़ोन साइलेंट करके पीले पर्स में रखती हैं।)
माँ: अम्मा जी, आरती की थाली ज़रा पकड़िए। ये पर्स कहाँ रखूँ?
कथावाचक: काव्या की दादी ने सामने की तरफ़ इशारा किया।
दादी: नानी वाली कुर्सी पर टाँग दे। वो आएँगी तो मैं उतार लूँगी।
(दृश्य: पीला पर्स कुर्सी की पीठ पर। माँ थाली लेती हैं। बिना ज़ूम या संगीत के दृश्य बदलें।)
कथावाचक: नौ बजकर पाँच मिनट पर सबने लाल जोड़े में एक लड़की को मंच पर बैठते देखा। चेहरा घूँघट में था।
(दृश्य: माँ घूँघट का किनारा सीधा करती हैं और मंच से उतरती हैं।)
दादी: मैं तो उसके पास बैठी थी। बोली, बिटिया, तेरी माँ अभी से रोने लगी।
माँ: फिर क्या बोली वो?
दादी: कुछ भी नहीं। मैंने सोचा शरमा रही होगी।
माँ: मेरी काव्या ये सुनकर चुप रही?
(दृश्य: वापस मंच पर। माँ की हथेली में रुई।)
दादी: अरे, नई सैंडल काटती है, हम भी रुई लगाते थे।
पीहू: दादी, आपने उनका चेहरा देखा था?
दादी: हमारे यहाँ घूँघट वरमाला पर उठता है, बेटा।

4. तस्वीर

पीहू: आंटी, आपको आख़िरी बार काव्या दीदी का चेहरा साढ़े आठ बजे दिखा था?
माँ: हाँ। उसके बाद… अरे, शादी की तस्वीरें देखो ना!
कथावाचक: शादी का फ़ोटोग्राफ़र मंच की तस्वीरें ढूँढने लगा।
फ़ोटोग्राफ़र: ये लीजिए। दुल्हन अकेली, एकदम साफ़।
(दृश्य: मंच के एक छोर से तिरछी खींची गई तस्वीर। काव्या का हाथ गाल पर। पीछे पहली कतार साफ़ दिखती है। नानी की पर्ची है, पर्स नहीं। तस्वीर तीन सेकंड रहने दें।)
माँ: हाँ, ये मेरी काव्या है।
पीहू: ये कब की है?
फ़ोटोग्राफ़र: ज़रा कोना बड़ा करो… नौ बीस।
पीहू: इतनी खाली कुर्सियाँ?
फ़ोटोग्राफ़र: सब खाने गए होंगे। वक़्त तो कैमरे में लिखा है।
(दृश्य: पीहू कार्ड पर 9:20 के पास काव्या का नाम लिखती है।)
पीहू: नौ बीस पर यहाँ थीं। तो गेट का वीडियो यहीं से देखना शुरू करते हैं।

5. दस मिनट

(दृश्य: चौकी पर भोला वही ठंडी चाय लिए खड़ा है।)
पीहू: भोला भैया, नौ बीस के बाद किसी को बाहर जाते देखा?
भोला: बिटिया, मैं तो एक क़दम नहीं हिला।
(दृश्य: रिकॉर्डिंग में 9:32 पर भोला चौकी छोड़कर आँगन की ओर जाता है। घड़ी तेज़ चलती है। 9:42 पर भी कुर्सी खाली।)
पीहू: चाचाजी, ज़रा रोकना। ये जो बैंड वालों के बीच ताली बजा रहे हैं…
(दृश्य: भोला चाय नीचे रख देता है।)
भोला: नौकरी चली जाएगी, बिटिया। ढोल मेरा छोटा भाई बजा रहा था। दो गाने सुनने चला गया था।
पीहू: पूरे दस मिनट! हो सकता है, तभी निकली हों।
मास्टर जी: चलो, नौ बीस से लेकर बत्ती लौटने तक फिर से देखते हैं। तुम फाटक देखना, मैं घड़ी देखता हूँ।
(दृश्य: 9:20 से 9:42:40 तक तेज़ गति में। कुछ मेहमान अंदर आते हैं। अँधेरा होते ही सड़क की रोशनी में फाटक साफ़ दिखाई देता है।)
पीहू: बत्ती गई, फिर भी वीडियो चल रहा है?
भोला: बैटरी है इसमें।
मास्टर जी: कोई निकला?
पीहू: नहीं। पीछे वाला रास्ता कहाँ खुलता है?
भोला: गली में। लेकिन उधर से तो अभी कोई अंदर भी नहीं आ पा रहा।
(ध्वनि: दूर से गाड़ी का हॉर्न। दो छोटी आवाज़ें, फिर एक लंबी।)

6. गली में कौन है?

(दृश्य: पीछे के बंद फाटक की जाली से फूलों से सजी गाड़ी दिखती है।)
कथावाचक: गली में दूल्हे आरव का ड्राइवर इंतज़ार कर रहा था।
ड्राइवर: आरव भैया को बुला दीजिए। दस मिनट बोले थे। अब गाड़ी यहीं रखूँ कि सामने ले जाऊँ?
पीहू: आप कब से यहाँ हो?
ड्राइवर: नौ बजे से। मेरे सामने गोपाल जी ने ताला लगाया। तब से खुला ही नहीं।
(दृश्य: आरव आता है।)
आरव: मैंने हॉर्न बजाने से मना किया था ना?
ड्राइवर: भैया, आपका फ़ोन लग ही नहीं रहा।
(दृश्य: आरव के फ़ोन से व्यस्त लाइन की आवाज़।)
पीहू: आप दोनों कहीं जाने वाले थे?
आरव: हाँ। वरमाला के बाद। मैंने लिख भी दिया था कि बस दस मिनट में निकलेंगे।
मास्टर जी: किसे?
(दृश्य: भेजे गए संदेश का समय 9:41। आरव फ़ोन नीचे करता है।)
आरव: पहले मुझे एक बार उनसे बात कर लेने दीजिए।
कथावाचक: पीहू ने नक्शे में पीछे वाले फाटक से गाड़ी तक एक लकीर खींची। फिर उसे मिटा दिया।
पीहू: गाड़ी बाहर है। ताला अंदर है। और चाबी?

7. चाबी

कथावाचक: काव्या के मामा गोपाल गली का शोर सुनकर वहाँ आ गए।
मामा: मेरे पास है। खोलना है क्या?
(ध्वनि: चाबी के छल्ले में बँधे दो घुँघरू बजते हैं।)
पीहू: अरे, ये चाबी तो छमछम करती है!
मामा: हाँ, तेरी काव्या दीदी ने घुँघरू बाँध दिए। कहती है, मामा, अब चुपके से मिठाई उठाकर दिखाओ।
(दृश्य: मामा जेब से चाबी निकालते हैं। साथ में लिफ़ाफ़ा गिरता है। माँ उसे उठाकर खुले सिरे से निकले नोट अंदर करती हैं।)
माँ: भैया, ये शादी के पैसे तो कल ही दे दिए थे आपने।
मामा: ये अलग हैं। सुबह छह बजे देने हैं।
(दृश्य: मामा लिफ़ाफ़ा सँभालते हैं। माँ उन्हें देखती रह जाती हैं।)
पीहू: चाचाजी, हम बाहर का रास्ता ढूँढ रहे हैं। हो सकता है वो अभी भी अंदर हों।
मास्टर जी: तुम्हारे कार्ड पर कौन सा कमरा बचा है?
पीहू: सारे देख लिए। बस स्टोर में सामान इतना है कि…
(ध्वनि: लकड़ी घिसटने की आवाज़।)
दादी: पीहू! ज़रा इधर आना। अकेले नहीं खुल रहा।

8. संदूक

(दृश्य: स्टोर में दादी और पीहू संदूक का ढक्कन उठाती हैं। लाल कपड़े में सुनहरी सैंडल अटकी है।)
पीहू: आंटी! दूसरी सैंडल मिल गई!
माँ: ये तो काव्या का पूरा जोड़ा है।
(दृश्य: माँ उसे उठाती हैं। नीचे खाली तला। माँ दोबारा हाथ डालकर टटोलती हैं।)
पीहू: कपड़े बदलकर बाहर आई होंगी। इतने मेहमानों में कौन पहचानता?
माँ: मैं पहचानती। मेरी बेटी है।
कथावाचक: माँ आँगन की तरफ़ दौड़ीं। पीहू ने स्टोर से मंच तक के क़दम गिने।
पीहू: चाचाजी, मुझे आठ सेकंड लगे। बत्ती कितनी देर गई थी?
मास्टर जी: चालीस सेकंड।
पीहू: मगर अँधेरे में उन्हें कैसे पता चला कि किधर जाना है?
दादी: अरे, उस छोटे का वीडियो देख। फ़ोन लेकर मंच के पीछे ही घूम रहा था।

9. अँधेरे की आवाज़

(दृश्य: शादी में आए एक बच्चे के फ़ोन का वीडियो। 9:41:56। कैमरा मंच से गलियारे की ओर घूमता है। दीवार पर मेन स्विच। दो बार घुँघरुओं की झनकार सुनाई देती है। खट। अँधेरा। बाहर सड़क की बत्ती जलती रहती है। फिर दौड़ते क़दम।)
पीहू: वापस चलाइए। आवाज़ तेज़ कीजिए।
(ध्वनि: टिन-टिन। खट। फिर क़दम।)
पीहू: बत्ती जाते ही कोई भागा। एक पल भी नहीं रुका।
मास्टर जी: भोला, गलियारे में वो स्विच देखना ज़रा।
भोला: अरे साहब, मेन स्विच तो नीचे है!
पीहू: फिर बत्ती वापस कैसे आई?
भोला: जेनरेटर अपने आप चलता है। शाम को जाँचते वक़्त भी पूरे चालीस सेकंड लगे थे।
(दृश्य: पीहू नक्शे पर मंच से स्टोर और मंच से स्विच तक दो अलग रेखाएँ खींचती है।)
पीहू: स्विच यहाँ है। स्टोर दूसरी तरफ़। तो जो मंच से भागा… क्या किसी ने उसके लिए बत्ती बुझाई?

10. एक खाली जगह

कथावाचक: दस बजकर पाँच मिनट। माँ आँगन का पूरा चक्कर लगाकर नानी की कुर्सी के पास लौट आईं।
(दृश्य: पर्स कुर्सी के पीछे है। रिया पानी देती है। उसकी खुली हथेली पर मेहंदी का छोटा फूल एक पल दिखे।)
माँ: रिया, तू कहाँ थी? बारात आने के बाद से दिखी नहीं।
रिया: छत पर थी, आंटी। सिर दुख रहा था।
(दृश्य: गिलास से लाल चूड़ियाँ टकराती हैं। माँ पर्ची सहलाती हैं।)
माँ: मेरी माँ कहती थीं, इसकी शादी में सबसे आगे बैठूँगी।
दादी: और नाचूँगी भी! पिछली बार तो ढोल वाले को थका दिया था।
(दृश्य: माँ एक पल हँसती हैं।)
माँ: सुबह से मेरा फ़ोन तक नहीं उठाया उन्होंने।
(दृश्य: माँ की नज़र स्टोर से लाए लाल जोड़े पर पड़ती है।)
माँ: दादी, उस संदूक में नीचे कुछ और था?
दादी: नहीं। क्यों?
माँ: उसमें तो मेरी माँ का शादी का जोड़ा रखा था।
(दृश्य: पीहू तस्वीर में नानी की कुर्सी देखती है। उँगली से तस्वीर बड़ी करती है।)
पीहू: दादी, नौ बीस पर आप कहाँ थीं?
दादी: मंच पर। उसी वक़्त तो मैंने शगुन दिया था। वो छोटू मेरे हाथ से सिक्का लेने आया था। उसका वीडियो देख, उसमें मैं भी आऊँगी।

11. शगुन

कथावाचक: सवा दस। पीहू ने उसी बच्चे के फ़ोन में पहले का वीडियो खोला।
(दृश्य: 9:20। दादी सिक्का घूँघट वाली लड़की की हथेली पर रखती हैं। पीछे नानी की कुर्सी पर पीला पर्स है।)
दादी: देख, कह रही थी ना मैं?
पीहू: ज़रा रुकिए।
(दृश्य: पीहू वीडियो पीछे करती है। इस बार सिक्का हटते ही हथेली साफ़ दिखती है। दो सेकंड मौन।)
माँ: बस एक छोटा सा फूल? मैंने तो अपने हाथों से इसकी कोहनी तक मेहंदी लगाई थी।
(दृश्य: साथ में फ़ोटो खुलती है। दोनों में 9:20।)
पीहू: एक में काव्या दीदी हैं। दूसरी में… दादी, वो पर्स आपने कब हटाया था?
दादी: मैंने? अरे, वो तो नौ बजे से वहीं टँगा है। हाथ तक नहीं लगाया।
(दृश्य: वर्तमान में पीला पर्स। वीडियो में पीला पर्स। फ़ोटो में कुर्सी खाली।)

12. आपकी बारी

मास्टर जी: पीहू, एक बार मान लो कि कैमरे में चेहरा बिल्कुल सही आया था।
पीहू: फिर मैंने ग़लत क्या पढ़ लिया?
(दृश्य: कार्ड पर पीहू की लिखावट “9:20 — काव्या”। बगल में दोनों तस्वीरें पूरी दिखें।)
कथावाचक: नौ बजे माँ ने पीला पर्स टाँगा था। नौ बीस के वीडियो में वो दिखता है। नौ बीस की फ़ोटो में नहीं। आपके हाथ में ये कैमरा होता तो आप क्या करते?
(आठ सेकंड रुकें। तस्वीरें स्थिर रहें। जवाब की तरफ़ तीर या रंग का इशारा न दें।)
पीहू: भैया, मेरे लिए एक और फ़ोटो खींचोगे? इस बार दुल्हन की नहीं। दीवार की घड़ी की।

13. एक फ़ोटो और

फ़ोटोग्राफ़र: घड़ी की? अच्छा, लो।
(दृश्य: फ़्लैश। दीवार की घड़ी 10:18। कैमरे की स्क्रीन पर 11:18।)
कथावाचक: दीवार की घड़ी में दस अठारह। और कैमरे में… ग्यारह अठारह।
फ़ोटोग्राफ़र: अरे! दोपहर में बैटरी बदली, तो घड़ी हाथ से मिलाई थी।
फ़ोटोग्राफ़र: एक घंटा आगे कर बैठा!
पीहू: तो वो फ़ोटो आठ बीस की है! बारात आने से पहले की!
पीहू: तभी कुर्सियाँ ख़ाली थीं!
(दृश्य: पीहू कार्ड पर नौ बीस काटकर आठ बीस लिखती है।)
(दृश्य: पीहू चौकी की ओर दौड़ती है।)
पीहू: भोला भैया, गेट का वीडियो साढ़े आठ से चलाइए।
भोला: बिटिया, रिकॉर्डिंग तो नौ बजे बारात आई तब चालू की थी।
पीहू: और पीछे ताला भी नौ बजे लगा था…
मास्टर जी: तो साढ़े आठ से नौ के बीच वो बाहर जा सकती थी। पर गई थी या नहीं, ये कौन बताएगा?
(दृश्य: नक्शे की घड़ी 8:30 से 9:00 तक चलती है। दोनों रास्ते खुले हैं।)
माँ: साढ़े आठ बजे मैं कमरे से निकली थी। मेरे बाद तो वहाँ…
(दृश्य: माँ रिया की तरफ़ देखती हैं। रिया गिलास मेज़ पर रख देती है।)
माँ: रिया, बेटा। मुझे अपना हाथ दे।
(दृश्य: हथेली खुलती है। वही फूल।)
रिया: आंटी… मैं छत पर नहीं थी।
माँ: फिर कहाँ थी तू?
रिया: मंच पर, आंटी। आपने मेरा घूँघट ठीक किया था। और मैं… मैं आपको बता भी नहीं पाई।

14. आधे घंटे की बात

(दृश्य: साढ़े आठ के बाद का कमरा। रिया के हाथ में चूड़ियाँ। फ़ोन बजता है।)
कथावाचक: आठ बजकर पैंतीस मिनट। उस कमरे में एक फ़ोन आया था।
काव्या: हाँ, मैं काव्या बोल रही हूँ… अभी? पर मामा ने तो कहा था…
(दृश्य: काव्या दरवाज़े तक जाती है। बाहर माँ आरती की थाली सजा रही हैं।)
रिया: आंटी को बुलाऊँ?
काव्या: वो सब छोड़कर मेरे साथ चल पड़ेंगी। तू बस थोड़ी देर के लिए मेरी जगह बैठ जा। साढ़े नौ तक लौट आऊँगी। पक्का।
रिया: और अगर घूँघट उठा दिया तो?
काव्या: वरमाला से पहले दादी किसी को हाथ भी नहीं लगाने देंगी।
(दृश्य: रिया सैंडल पहनती है। एड़ी बाहर निकल आती है। काव्या मेज़ से रुई लेकर आगे भरती है।)
रिया: तू क्या पहनकर जाएगी?
(दृश्य: काव्या स्टोर में पुराना जोड़ा निकालती है। सुनहरी किनारी उँगलियों से छूती है।)
काव्या: ये वाला पहनूँगी तो देखते ही पहचान लेंगी।
(दृश्य: 8:50। पीछे का खुला फाटक। काव्या गली के मोड़ से ऑटो लेती है। नक्शा वहीं रुके।)
माँ: पहचान लेंगी… मेरी माँ?
रिया: हाँ, आंटी। फ़ोन अस्पताल से था। आज रात ही नानी के दिल का ऑपरेशन होना था।
माँ: भैया… आप तो कह रहे थे वो घर पर हैं।
मामा: माँ ने क़सम दी थी। बहन, मुझसे ग़लती हो गई।
माँ: अस्पताल का नंबर दो। अभी।

15. बीस बार

(ध्वनि: गोपाल के फ़ोन पर व्यस्त लाइन।)
मामा: जितनी बार मिलाया, यही सुनाई दिया। माँ का मोबाइल भी बंद है।
माँ: रिया, उसका अपना फ़ोन कहाँ है?
(दृश्य: रिया बैग से काव्या का फ़ोन निकालती है। स्क्रीन काली है।)
रिया: जाते वक़्त मेज़ पर छूट गया। बैटरी भी ख़त्म हो गई। मैं हर बार सोचती रही, बस अब आ जाएगी।
कथावाचक: दस बजकर पच्चीस मिनट। लौटने का वक़्त गुज़रे पचपन मिनट बीत चुके थे।
समधी जी: आरव, गाड़ी आगे बुलवा लो। मैंने कहा था ना, साढ़े दस बजे हम…
(ध्वनि: कुर्सी की लकड़ी पर हल्की थरथराहट।)
पीहू: आंटी! आपका पर्स!
(दृश्य: फ़ोन पर एक ही अनजान नंबर से बीस छूटी हुई कॉल। फिर उसी नंबर से फ़ोन आता है।)
माँ: काव्या?
नर्स: मैं अस्पताल से नाइट ड्यूटी नर्स बोल रही हूँ। आप काव्या की माँ हैं?
माँ: मेरी बेटी ठीक है?
नर्स: जी। अभी तक यहीं मेरे पास बैठकर आपको फ़ोन कर रही थी। अब ऑपरेशन थिएटर के बाहर बैठी है। आप आ जाइए।

16. दूल्हे का वादा

(दृश्य: आरव अपने पिता के सामने खड़ा है। हाथ में फ़ोन, आँखें नीचे।)
आरव: पापा, पीछे गाड़ी मैंने ही मँगवाई थी।
समधी जी: मुझे क्यों नहीं बताया?
आरव: नानी ने मुझसे भी वादा लिया था। मैंने उन्हें लिखा था, दस मिनट में वरमाला हो जाएगी। फिर काव्या को लेकर आपके पास आऊँगा।
माँ: तुझे पता था कि वो वहाँ गई है?
आरव: मुझे लगा उसे ऑपरेशन की ख़बर ही नहीं है। जब वो नहीं मिली तो एक पल के लिए लगा… शायद वो मुझसे शादी ही नहीं करना चाहती।
(दृश्य: आरव पिता की ओर देखता है।)
आरव: बारात चलेगी, पापा। पर घर नहीं… अस्पताल।

17. बिना बैंड की बारात

(दृश्य: ऊपर से शहर का नक्शा। हवेली से अस्पताल तक सैकड़ों छोटी रोशनियाँ चुपचाप चल रही हैं।)
(दृश्य: अस्पताल का लंबा गलियारा। आख़िरी बेंच पर पुराने जोड़े में एक लड़की।)
कथावाचक: आख़िरी बेंच पर कोई बैठा था। पुराने जोड़े में… एक दुल्हन।
माँ: काव्या!
काव्या: बीस बार मिलाया, माँ। मुझे बस आपका नंबर याद था।
काव्या: नानी ने ऑपरेशन के दरवाज़े तक मेरा हाथ नहीं छोड़ा।
काव्या: नानी अंदर थीं, और बाहर उनका कोई नहीं था।
काव्या: मैं कैसे चली आती?
(दृश्य: माँ उसके पास बैठती हैं और अपनी चुन्नी के कोने से उसका बहता काजल पोंछती हैं।)
कथावाचक: पाँच सौ सवाल थे। माँ ने एक भी नहीं पूछा।
(दृश्य: आरव के पिता घड़ी देखते हैं। काव्या उठने लगती है।)
काव्या: अंकल, मेरी वजह से सबको इतनी देर…
समधी जी: अरे, बैठो बेटा।
(दृश्य: वो घड़ी उतारकर जेब में रख लेते हैं और बेंच पर बैठ जाते हैं।)
समधी जी: साढ़े दस वाली बात मैंने कही थी। अब मैं ही सबसे कह दूँगा। नानी के जागने तक हम यहीं हैं।

18. बत्ती किसने बुझाई?

(दृश्य: अस्पताल की बेंच। रात के एक बजे। मास्टर जी मामा के पास बैठते हैं।)
(दृश्य: मामा बैठते हैं। उनकी जेब से दो घुँघरुओं की आवाज़ आती है। पीहू का सिर उठता है।)
पीहू: चाचाजी, वही आवाज़।
(ध्वनि: बच्चे के वीडियो से टिन-टिन। खट।)
पीहू: मामा जी, आपकी चाबी गलियारे में थी?
मामा: चाबी भी। मैं भी।
मास्टर जी: आपको कैसे पता चला कि घूँघट में कौन था?
मामा: मैं दुल्हन को शगुन देने गया था। हथेली देखी… और समझ गया।
मामा: रिया ने कान में बताया, काव्या नानी के पास गई है।
मामा: पाँच मिनट में वरमाला थी। सबके सामने घूँघट उठता।
मामा: रिया से कहा, अँधेरा होते ही भाग जाना।
मामा: फिर गलियारे में जाकर… मेन स्विच मैंने ही गिराया।
(दृश्य: नक्शे पर अँधेरे में एक लकीर: मंच से स्टोर तक, आठ सेकंड। लाल जोड़ा संदूक में।)
कथावाचक: चालीस सेकंड बाद जेनरेटर चला। तब तक रिया स्टोर में थी।
रिया: नीचे अपना सूट पहना था। जोड़ा उतारकर संदूक में रख दिया। चूड़ियाँ फँस गईं।
मामा: कुर्सी ख़ाली मिले… तो लोग ढूँढते हैं, बेटा।
मामा: घूँघट के नीचे कोई और मिले… तो लोग हँसते हैं। ज़िंदगी भर।

19. एक ही फ़ोन

पीहू: पर आपको तो पता था, दीदी कहाँ है! आंटी को क्यों नहीं बताया?
मामा: माँ की क़सम थी। और लगा, वो बस अभी लौट आएगी।
मामा: फिर सब कहते, दुल्हन मिल गई। बात वहीं ख़त्म।
मामा: इसीलिए अस्पताल मिलाता रहा। पर लाइन… व्यस्त थी।
पीहू: वो लिफ़ाफ़ा भी नानी के लिए था?
मामा: हाँ। दो लाख रुपये सुबह छह बजे अस्पताल में जमा करने थे।
पीहू: पर अस्पताल की लाइन… इतनी देर व्यस्त क्यों?
(दृश्य: कस्बे का छोटा अस्पताल। नर्स की मेज़ पर एक पुराना लैंडलाइन फ़ोन। पास में पुराने जोड़े में काव्या, बार-बार नंबर घुमाती हुई।)
कथावाचक: कस्बे के उस छोटे अस्पताल में रात को बस एक लैंडलाइन चलती थी।
कथावाचक: और उस पर काव्या बैठी थी। माँ को बार-बार मिलाती हुई।
पीहू: नानी ने सबको क़सम दी थी। तो नर्स को काव्या दीदी का नंबर किसने दिया?
मामा: मैंने नहीं दिया। माँ तो मुझसे उसका नाम तक लेने को मना कर रही थीं।

20. सुबह का रंग

(दृश्य: ऑपरेशन थिएटर के ऊपर लाल बत्ती, जो रात भर जली। खिड़की में पहला उजाला। फिर लाल बत्ती बुझती है।)
कथावाचक: उस रात एक और बत्ती बुझी। सुबह से ठीक पहले।
पीहू: मास्टर जी… ऑपरेशन की बत्ती बुझ गई। ये अच्छा है न?
नर्स: ऑपरेशन ठीक रहा।
नर्स: दो लोग अंदर आ सकते हैं। बस दो।
(दृश्य: माँ काव्या और आरव को आगे कर देती हैं। नानी बिस्तर पर, आँखें आधी खुली।)
कथावाचक: नानी की उँगलियाँ जोड़े की किनारी पर गईं… और रुक गईं।
नानी: ये तो… मेरा जोड़ा है।
काव्या: आपने कहा था न, मुझे दुल्हन बनी देखना है।
(दृश्य: अस्पताल का आँगन। नीम के नीचे वरमाला। ऊपर खिड़की में नानी।)
कथावाचक: वरमाला अस्पताल के आँगन में हुई। नानी की खिड़की के ठीक नीचे।

21. वो फ़ोन

(दृश्य: नानी के हाथ में काव्या का हाथ। नर्स दरवाज़े पर मुस्कुरा रही है।)
कथावाचक: वरमाला से पहले, जब नानी से मिलने की पीहू की बारी आई, उसने एक आख़िरी सवाल पूछा था।
पीहू: नानी, नर्स को काव्या दीदी का नंबर किसने दिया?
नानी: ऑपरेशन से पहले नर्स ने पूछा… डर लग रहा है? किसे बुलाऊँ?
नानी: मुँह से… उसी का नाम निकल गया। फिर मैंने अपना फ़ोन नर्स को दे दिया। उसी में उसका नंबर था।
कथावाचक: उस रात सबने सच छुपाया। ताकि किसी को दुख न हो।
कथावाचक: और सच बस इतना था… कि नानी को डर लग रहा था।
(दृश्य: वरमाला के वक्त माँ की हल्की सी सिसकी। काव्या बिना मुड़े मुस्कुराती है।)
काव्या: देखा माँ? बिना देखे पहचान लिया।
पीहू: उस रात आप होते, तो कहाँ जाते? मंच पर… या नानी के पास?
मास्टर जी: अगला नक्शा एक घर का है। बाहर से पाँच खिड़कियाँ… अंदर से चार।
कथावाचक: हर नक्शे में छुपा है… एक राज़।

Shorts

Short 1. नाप की सैंडल

कथावाचक: शादी में चालीस सेकंड के लिए बत्ती गई। लौटी तो मंच से दुल्हन ग़ायब थी।
माँ: काव्या! बेटा!
(दृश्य: माँ सैंडल उठाती हैं। रुई गिरती है।)
दादी: अरे, नई सैंडल काटती है तो रुई लगा लेते हैं।
माँ: लेकिन माँ जी, कल तो मैंने अपने हाथ से इसे पहनाई थी। एकदम सही थी।
(दृश्य: सैंडल के अगले हिस्से से रुई का दूसरा टुकड़ा निकलता है।)
कथावाचक: एक रात में क्या बदल गया था?

Short 2. पीछे देखिए

कथावाचक: नौ बजे दुल्हन की माँ ने अपना पीला पर्स इस कुर्सी पर टाँगा। दस बजे तक किसी ने उसे हटाया नहीं।
(दृश्य: नौ बीस का वीडियो और फ़ोटो। दोनों को एक साथ तीन सेकंड दिखाएँ।)
कथावाचक: ये नौ बीस का वीडियो है। और ये उसी वक़्त की तस्वीर। दुल्हन को छोड़िए। उसके पीछे देखिए।
(तीन सेकंड मौन।)
कथावाचक: एक में पर्स है। दूसरी में नहीं। अब बताइए, किस पर भरोसा करेंगे? और कैसे जाँचेंगे?

Short 3. खट से पहले

कथावाचक: शादी में एक बच्चा वीडियो बना रहा था। तभी बत्ती गई और मंच से दुल्हन ग़ायब हो गई।
(ध्वनि: टिन-टिन। खट। दौड़ते क़दम।)
कथावाचक: दोबारा सुनिए। इस बार क़दमों से पहले।
(ध्वनि: टिन-टिन। खट।)
कथावाचक: अब ये सुनिए। दुल्हन के मामा अपनी जेब से चाबी निकाल रहे हैं।
(ध्वनि: टिन-टिन।)
कथावाचक: अगर मामा स्विच के पास थे… तो मंच से कौन भागा?
```
