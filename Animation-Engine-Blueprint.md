# An animation engine for original short films

Decision guide • Proposed architecture • 23 December 2026

**Recommendation** — Build a local 2D character engine first, add layered 2.5D scenery to selected shots, and reserve full 3D for scenes where the camera must move around objects. A director should be able to change one glance, pause or sound without rebuilding the film.

This is a design for choosing a direction. Commands and file formats below are proposed interfaces. The supplied conversation describes the prototype and its machine. The source code, rendered film and present hardware were unavailable for independent testing.

## 1. Select the visual approach

| Option | Best use | What the team must create | Main risk |
|---|---|---|---|
| A. Code-drawn 2D | Graphic shorts, visual comedy, fast experiments | Vector shapes, poses, expressions, motion curves | Repeated poses feel mechanical |
| B. Illustrated 2.5D | Emotional shorts and recurring characters | Original layered artwork, character rigs, custom key poses, foreground and background depth | Moving the camera over static art can feel like a slideshow |
| C. Stylized 3D | Action, moving vehicles, multiple camera angles | Models, materials, lighting, rigs and Blender scenes controlled by Python | More asset work and longer local previews |
| D. Generated clips with editorial control | Surreal or hard-to-stage inserts | Reference art, clip selection, continuity fixes and cost controls | Retakes, visual drift and external service costs |

Build A as the base of B. Keep C and D as optional sources of finished shots. Do not build all four renderers in the first version. Choose C first only if orbiting cameras, complex perspective or 3D interactions define most scenes.

## 2. Start from the existing work

The attached discussion reports a 10-second vertical film called Never Locked, a 552-line scene.js, Node 22, Python 3.10, FFmpeg 4.4, four logical CPUs available, about 23 GiB of memory and Intel HD 530 graphics. Verify these before implementation.

1. Preserve the existing render command and output. Record its font files, random choices, reference frames, duration and audio.
2. Extract one character, one prop and the camera into reusable modules. Move film-specific text, colours, beats and timing into project files. Keep the original working until the replacement passes comparison.
3. Render the original film through the new engine. Compare opening, contact, reveal and ending frames. Review intended differences separately.
4. Create a second film with a different conflict and ending. New art and new actions are allowed. Story-specific conditions in the core renderer fail the test.

The recorded synthetic benchmark was roughly 69 ms/frame in JS and 82 ms/frame in Python. At 30 fps, 180 seconds contains 5,400 frames. At 69 ms per frame, drawing alone would take about 6.2 minutes serially for that test workload. This is arithmetic, not a forecast for finished films. Measure actual shots including audio, encoding, memory and retries.

## 3. Decide who does what

| Component | Owner | Contract |
|---|---|---|
| Story and direction | Creator with optional Claude assistance | Editable brief, screenplay, shot list and approval history |
| Project runner | Node.js with TypeScript | Validate, schedule, cache, resume and report |
| Character performance | JS with the existing Canvas/Skia approach | Given a shot, frame and seed, return poses and a drawing command list |
| Review UI | React with TypeScript | Scrub frames, adjust timing and compare takes. Show rendered previews for final approval |
| Speech and analysis | Python worker | Recording or optional TTS to WAV, measured word/phoneme timings, confidence and QC report |
| Media assembly | FFmpeg and ffprobe | Mix tracks, encode, inspect durations and export |
| Memory | Local SQLite plus versioned project files | Search earlier stories, decisions, assets and measurements |

Use a versioned JSON Schema at the JS/Python boundary. Exchange small JSON messages and file paths, never a Python call for every frame. Use a single local queue first. Introduce separate machines and a broker only after measuring demand. Make all AI providers optional so an approved film can render offline from its saved assets.

## 4. From one idea to a film

1. **Brief.** Enter the audience, length, aspect ratio, language, mood, budget and one specific observation from life. Choose silent, narrated or dialogue mode.
2. **Story room.** Suggest three premises with different conflicts, decisions and endings. Compare them with earlier films. A creator chooses, edits or writes their own. Record a short reason for the choice.
3. **Screenplay.** For each beat, describe what the character wants, what obstructs them, what they do and what changes. Cut lines that explain visible action. Allow a quiet ending.
4. **Art direction.** Approve a character sheet, relative heights, expressions, locations, lighting and props. Give every asset a stable ID and revision. Keep the channel's line work consistent while changing silhouette, occupation, posture and movement between films.
5. **Storyboard.** Draw rough panels. Each shot names the emotion, camera, entrance and exit state, screen direction, prop ownership and sound cue. Flag missing art or poses before expensive work.
6. **Animatic.** Cut the panels into a rough movie with scratch sound. Test the story muted. Approve pacing and ending here. For dialogue, lock the selected voice takes before final mouth animation. For silent stories, let actions determine the time.
7. **Performance.** Animate poses, eye focus, blinks, breathing, shifts of weight and follow-through. Anchor planted feet and attach held objects to named hand locations. Allow a custom drawing to replace any pose. Add motion only when it supports the performance.
8. **Cinematography.** Stage clear silhouettes. Keep the viewer oriented across cuts. Use foreground objects for depth, consistent light direction, contact shadows and controlled camera moves. Draw separate framing guides for horizontal and vertical versions.
9. **Sound.** Keep dialogue, room tone, effects and music separate. Audition two readings of demanding lines. Store pronunciation, pace and pauses per character. Allow human recordings to replace individual lines. Align footsteps and impacts to action frames. Check the mix on headphones and a phone.
10. **Review and export.** Review the final cut, sound, captions, rights and disclosure needs. Export MP4, captions where applicable, a poster frame, audio tracks and a reproducible project manifest. Keep publishing manual in the first release.

## 5. Pilot film • The Last Stitch

A tailor has one piece of fabric left from his daughter's childhood school uniform. She needs a patch on her first work jacket. He hesitates over the scissors.

| Time | Picture | Performance and sound |
|---|---|---|
| 0–5 s | Close view of a torn jacket sleeve on a sewing table | Sewing machine stops. The room becomes audible |
| 5–11 s | A drawer opens onto a tiny folded uniform | His thumb traces the embroidered name |
| 11–18 s | Scissors hover above the cloth | His grip loosens. Cut to his daughter's waiting hand |
| 18–24 s | She gently turns the uniform to the spare hem | Hold the eye contact. One clean snip |
| 24–30 s | The repaired sleeve reaches over to close the drawer | The name remains intact. Finish on the click |

The director can test two versions of the hesitation, one brief and one extended. If test viewers cannot tell what he is afraid to lose, improve the close-up before adding narration. This pilot tests hand contact, props, emotional timing and the impact of silence.

### Example shot data

At 24 fps, frames 264 through 431 cover the seven-second hesitation. Shot cues below use local frame numbers starting at zero.

```json
{
  "schemaVersion": 1,
  "shotId": "scissors-hold",
  "fps": 24,
  "durationFrames": 168,
  "seed": 42,
  "camera": "table-close",
  "intent": "He fears cutting through the embroidered name",
  "assets": ["tailor@1", "scissors@1", "uniform@2"],
  "actions": [
    {"frame": 0, "actor": "tailor", "action": "holdScissors"},
    {"frame": 36, "actor": "tailor", "action": "lookAtName"},
    {"frame": 92, "actor": "tailor", "action": "releaseGripSlightly"}
  ],
  "audio": [{"frame": 0, "cue": "roomTone"}]
}
```

Each action resolves to authored poses, timing curves and contact rules. A text label cannot produce an unseen movement on its own. When an action is missing, show what needs drawing or rigging and offer an explicitly marked draft placeholder. Block unresolved placeholders in final exports.

## 6. Proposed operating commands

These commands define what Claude should implement after the design is selected. They are not installed by this document.

| Proposed command | Expected result |
|---|---|
| pnpm studio doctor | Check CPU, storage, fonts, Node, Python, FFmpeg, codecs and local models |
| pnpm studio new last-stitch | Create the brief and editable project files |
| pnpm studio plan last-stitch | Validate the script, shots, assets, rights and estimated external cost |
| pnpm studio preview last-stitch | Open a local review screen with a lightweight 540p animatic |
| pnpm studio render last-stitch --shot scissors-hold | Render only the selected shot and affected dependencies |
| pnpm studio check last-stitch | Produce timecoded findings with preview frames |
| pnpm studio export last-stitch --preset youtube | Export an approved horizontal 1080p version |
| pnpm studio export last-stitch --preset short | Export the separately reviewed 9:16 composition |
| pnpm studio resume last-stitch | Resume interrupted work from validated cached results |

Keep a project directory with brief.md, script.md, storyboard.json, assets/, takes/, approvals/, renders/ and reports/. Store secrets outside it. Pin dependency versions and record the font, renderer, asset and model versions used.

## 7. Engineering requirements worth paying for

- **Precise timing.** One frame clock owns the timeline. Map frame boundaries to absolute audio sample positions. At 24 fps and 48 kHz, one frame equals 2,000 samples. Use measured speech timing and editable mouth shapes. Flag low-confidence alignment.
- **Continuity.** Compare exit and entry states for prop location, wardrobe, hand occupancy, light and gaze. Explicitly mark flashbacks, intentional changes and time jumps.
- **Revisions.** Save alternate takes and lock approved work. Hash dependencies per shot. A music change should reuse picture frames. A new voice take may change mouth shapes and downstream edit timing. Recheck affected cuts.
- **Recovery.** Start with one render worker. Benchmark two before enabling more. Use temporary files and atomic completion, disk checks, bounded retries and cancellation. Keep enough neighbouring frames for transitions. Never publish on retry.
- **Cost control.** Default external spending to zero. Require a project budget before paid generation. Cache selected takes. Log cost per accepted shot including rejected attempts.
- **Rights.** Record source, licence, commercial permission and voice consent for each external asset. Flag unknown provenance for review. Keep accurate AI disclosures. No automated test can guarantee monetization.
- **Quality checks.** Detect missing assets, invalid frames, unexpected freezes, clipping, out-of-bounds text and audio drift. Allow approved holds and intentional black frames. Use human review for emotion, hand anatomy, pronunciation and storytelling.

## 8. How the engine improves over time

Store feedback with a shot ID, scope, reason and old/new values. A note to shorten one pause applies to that cut. Promote it to a channel default only after review. Allow rollback. Keep approved examples of acting, lighting and sound available as references.

After publication, optionally import authorized YouTube retention reports. Map the 100 relative time points onto the final cut. A three-minute film has roughly 1.8 seconds between points. Compare similar lengths and formats. A drop near a line is a reason to test a different cut, not proof that the line caused it.

## 9. Delivery milestones

| Stage | Proof needed to proceed |
|---|---|
| Baseline | Existing Never Locked render still works. Reference frames and measurements saved |
| Acting test | One close-up with eye movement, a prop and two alternative timings. Director can change the pause without editing source |
| Second film | The Last Stitch or another original story runs through the same core. At least four of five fresh viewers can explain the central choice without narration |
| Reliability | Interrupt a render and resume. Change only the music and verify zero picture shots rerender. Confirm the final audio and video end within one frame after decoding |
| Production | Complete an original 2–3 minute film, check framing in both formats and record labour, render time, memory and cost per finished minute |

If acting feels stiff, invest in key poses and better assets before adding infrastructure. If the film works but rendering is slow, profile the most expensive shot before changing languages. If several projects wait on the same machine, evaluate a remote worker.

## References

- [FFmpeg filters for audio and picture processing](https://ffmpeg.org/ffmpeg-filters.html)
- [YouTube audience retention dimensions](https://developers.google.com/youtube/analytics/dimensions)
- [YouTube monetization policy](https://support.google.com/youtube/answer/1311392)
- [YouTube disclosure guidance](https://support.google.com/youtube/answer/14328491)
