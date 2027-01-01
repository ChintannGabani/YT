# Test samples

Texts, pages and pictures in this folder go to GitHub, and the repo is public. **New videos and sounds stay on the PC that made them** (since 1 January 2027, the repo would get too big). The older ones are still on GitHub.

## Voice tests of 28 December 2026

**All voices in these tests are made by AI. The Higgs sounds were created with Boson AI's Higgs Audio: https://www.boson.ai/higgs-audio.** They are only for comparing. The voices that copy used made-up Libra voices, not a real person.

| What | How to use it |
|---|---|
| `voice-test.html` | The same six lines in seven voices, all in one file (ElevenLabs has no sad line yet). Open it in a browser (GitHub only shows the code) |
| `voice-test-files/` | The same 41 sounds as normal files, one folder for each voice |
| `voices-28-dec/` | The first samples: Maya 2 from its online demo, and four official samples of the makers |

| Voice | Made by | Licence |
|---|---|---|
| Libra | [Ekam](https://huggingface.co/Ekam/Libra-TTS) | Apache 2.0 |
| Maya 2 | [Maya Research](https://huggingface.co/maya-research/maya2-native), with Mimi by [Kyutai](https://huggingface.co/kyutai/mimi) (CC BY 4.0) | Apache 2.0 |
| VoxCPM2 | [OpenBMB](https://huggingface.co/openbmb/VoxCPM2) | Apache 2.0 |
| Chatterbox | [Resemble AI](https://huggingface.co/ResembleAI/chatterbox) | MIT |
| Indic-Mio | [SPRING Lab, IIT Madras](https://huggingface.co/SPRINGLab/Indic-Mio) | Apache 2.0 |
| Higgs TTS 3 | [Boson AI](https://huggingface.co/bosonai/higgs-tts-3-4b) | its own licence: free for tests, and for creators who credit it |
| ElevenLabs Eleven v4 (added 29 December) | [ElevenLabs](https://elevenlabs.io) | made with elevenlabs.io on the Free plan: only for testing, not for videos that earn |
| Svara, one official sample | [Kenpath](https://huggingface.co/kenpath/svara-tts-v1) | Apache 2.0 |

The results are in [engine/docs/RND.md](../engine/docs/RND.md), section 4b.

## Voice test of VoiceStudio, 31 December 2026

| What | How to use it |
|---|---|
| `voicestudio-test.html` | The app [VoiceStudio](https://github.com/debpalash/VoiceStudio): its main voice OmniVoice and its small voice Supertonic 3, beside our ElevenLabs and Libra clips. One woman in five feelings, then six lines. Everything is in one file, open it in a browser |

**Only for listening, not for our videos:** OmniVoice ([k2-fsa](https://huggingface.co/k2-fsa/OmniVoice)) is CC BY-NC 4.0, so it is not allowed in videos that earn. Supertonic 3 ([Supertone](https://huggingface.co/Supertone/supertonic-3)) is OpenRAIL-M: allowed when the video says that the voice is made by AI. The lines of OmniVoice copy made-up Libra voices, not a real person. Results: [engine/docs/RND.md](../engine/docs/RND.md), section 4c.

## Look of Raaz Ka Naksha with near scenes, 30 December 2026

**It waits for the user's yes.** Pictures, light and music are made by our own code, some sounds are public domain recordings (`engine/assets/sounds/`). No voice yet: the words stand below.

| What | How to use it |
|---|---|
| `raaz-look/bhola-ka-jhooth.mp4` | 1 minute 20 seconds, a full small mystery: stage, power cut, map, gate, camera picture, sandal. No voice yet, only words. To make it again: `studio preview raaz-ka-naksha/bhola-ka-jhooth --draft --large` |
| `raaz-look/walk-before-and-now.mp4` | 25 seconds, above the old look, below the new one: walk and run on the map and near, then faces and hands. Only on the office PC (new clips do not go to GitHub) |
| `raaz-look/hospital.mp4` | 14 seconds, the new hospital: waiting, the face of the mother, the red lamp goes out, a nurse comes. Only on the office PC |
| `raaz-look/people-before-and-now.mp4` | above the old people, below the new ones, with the same voices of the bride story: standing, listening, speaking. Then the hands: door, telephone, switch, giving the phone. Only on the office PC |
| `raaz-look/three-repairs.mp4` | 27 seconds, the repairs of 1 January 2027, 13:40. Above the people of `people-before-and-now.mp4`, below the repaired ones: turning at the door, telephone, phone at the ear. Then only new: the waistcoat with moving arms, two people turn round fully. Only on the office PC |
| `raaz-look/kamra.mp4` | 24 seconds, the new room of the bride: the phone rings and is taken, she looks into the mirror and we see her face in it, a knock at the door, the power fails. New: an own face for everybody, henna on the hands and a shawl. No voices. Only on the office PC |
| `raaz-look/faces-before-and-now.png` | Mother and bride, old and new: before, both had the same face, and the mirror showed a face where the back of the head belongs |
| `raaz-look/hospital-before-and-now.png` | the "hospital" of the first long film (a sofa in the wedding house) above, the new one below |
| `raaz-look/map-and-near.mp4` | 24 seconds: the wedding map, the camera dives to the gate, Pihu and Bhola talk at eye level, back to the map. To make it again: `studio preview raaz-ka-naksha/look-test --draft --large` |

## Look of the horror channel, 30 December 2026

**The user said yes to the painted look on 30 December 2026.** Pictures, light and music are made by our own code, some sounds are public domain recordings (`engine/assets/sounds/`). No voice yet: the words stand below.

| What | How to use it |
|---|---|
| `horror-look/kori-mitti-painted.mp4` | **Watch this one.** 35 seconds of the painted look for the channel `mitti-ke-putle`, made by the engine itself in full size. To make it again: `studio preview mitti-ke-putle/kori-mitti-paint --draft --large` |
| `horror-look/kori-mitti.mp4` | The first look of 29 December (clay, small size), the same story. Only for comparing. To make it again: `studio preview mitti-ke-putle/kori-mitti --draft` |

## Look of the what-if channel, 29 December 2026

| What | How to use it |
|---|---|
| `what-if-look/pehla-cup.mp4` | 47 seconds of the cartoon look for the third channel (`kal-subah-se`), in small preview size and **without voice**. Pictures, light and music are made by our own code, some sounds are public domain recordings (`engine/assets/sounds/`). It waits for the user's yes. To make it again: `studio preview pehla-cup --draft` |

## Code look, 30 December 2026

**Every picture is drawn by our own code: no AI video, no AI pictures, ₹0.** The people move like real people, because the code follows recordings of a real person.

| What | How to use it |
|---|---|
| `code-look/before-and-now.mp4` | 23 seconds with sound: first the old horror scene, then the same moment in the new way. **The user said yes to this look for the horror channel** (30 December 2026). The engine draws it now: see `horror-look/` |
| `code-look/watchman.mp4` | The new scene alone, 16 seconds |
| `code-look/source/` | The code of the test and the three recordings, with its own README |

Why the old pictures look bad, numbers and next steps: [engine/docs/RND.md](../engine/docs/RND.md), section 6g.

## Free AI look, 30 December 2026: rejected

**The user said no on 30 December: no AI video, free or paid.** The clips stay only because the chat of that day links to them.

**The new pictures and movements are made by AI models** (Z-Image-Turbo and Wan 2.2, both Apache 2.0), free on Hugging Face. No sound.

| What | How to use it |
|---|---|
| `free-ai-look/before-and-now.mp4` | 13 seconds: left our old drawing, right the free AI test, for all three channels. Rejected |
| `free-ai-look/mitti-potter.mp4`, `raaz-guard.mp4`, `subah-girl.mp4` | The three new clips alone |

How it was made, and what it costs in time: [engine/docs/RND.md](../engine/docs/RND.md), section 6f.

## Older clips

The older tests (sounds, drawing styles, stories, first voices) are still only on the home laptop. They come with the next push from there.
