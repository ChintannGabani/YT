# Puppet Lamp: style manual

A lamp-lit leather shadow-puppet play. The look comes from the Tholu Bommalata / Togalu Gombeyata folk tradition
(translucent dyed leather puppets, punched holes that shine, jointed arms on pins, a cloth screen lit by an oil lamp):
that tradition is centuries old and shared. **Our own design on top of it:** the mango-leaf and marigold festoon
(toran) on every shot with its hanging lamps, bells and flower strings, the palm-leaf caption strip with its glowing
word, the leather cards, the mood-lit screen, the lamp reveal (the picture closes to one flame and opens again) and the
diya end card.
Never copy another channel's puppet designs, captions, curtains or end card.

`style-sheet.png` shows the whole kit in one image, `sets-sheet.jpg` the ready scenes. `example/` is a complete 112 s
film (*Markandeya*, 36 lines in 30 travelling shots, 42 picture changes):
`script.json` + `src/shots.js` are the best reference for how a story is staged.

## 1. The look, in rules
- **Everything is leather on a lit screen.** Draw with `leather(pts, {...})`: a dark cut edge, the dye glowing from
  behind, grain, ink patterns, a row of shining punched holes. No flat vector fills, no gradients of your own, no
  photos.
- **The light tells the mood.** One mood per shot (`St.screen(mood, t, { lamp: [x, y] })`), changed with the story:
  night blue (fear, waiting, devotion at night) · danger red (Yama, demons, threats) · divine gold (a god appears, a
  boon) · day / dawn / dusk (home, ashram, time passing) · forest · water. A shot can turn from one mood to another
  with `St.moodMix(a, b, k)` (the flame from the lingam: danger → divine).
- **Puppets act in profile** (head in profile with one big frontal eye, the old puppet convention). Gods are bigger
  (scale 0.7-0.8) than people (0.55-0.65) and children (0.5-0.6 with `child: true`). Gods get a halo and rays.
- **The floor line is GY = 1270.** Puppets stand on it (`standY(s)`, `kneelY(s)`, `seatY(s)`), the caption strip sits
  under it (y 1378). **The whole 9:16 frame is picture:** below the line the floor runs on to the bottom edge, darker
  toward the viewer but always with its pattern (flagstones, earth, grass, water, cloud tops), plus foreground pieces.
  Never a flat black band.
- **Depth in every set:** far layers that move less (sky, sun, mountains, far temples, in haze), the stage (puppets,
  ground, near set), and soft foreground pieces near the lens that move more (pillars, bells, plants, lamps, clouds).
  The ready scenes in `src/core/sets.js` do all of this (section 5b).
- **Close-ups come from the camera:** the puppet stays on the floor at its normal size and the shot's `move` goes in
  close (`on(x, face(waist, s), 1.6-1.8, 760)`: face just above the frame's middle). Many shots start or end close on
  a face. (The old way still works for a still close-up: a puppet at scale ~1.25 with its waist at y ~1420, then
  `St.ground()` drawn AFTER it so the floor hides the legs. Never let legs hang under the floor.)
- **Something moves on every key word:** a card pops (`eob(seg(lt, a, b))` as its scale), rays open, a flame rises, a
  puppet raises an arm, the noose flies.
- **The camera never stops, and every shot has its own move** (section 3): pans along the set (most shots), tilts
  (down a temple tower, up from Yama's hooves), push-ins to a face, and pull-backs that reveal the scene (about a
  quarter of the shots). Start close on a face for a hook; follow whoever walks, flies, falls or throws. About 30-50 px
  of travel and 2-5% zoom a second; a big move for a big beat.
- **Puppets travel:** they walk in and out of frame, gods come down from the sky or rise up, things fly. A threat casts
  its big soft shadow on the screen (`Sets.shadowOf`); spirits and visions are see-through (`Sets.ghost`).
- **The toran is on top of every shot** (`St.toran(t)` last in each draw), and the tag pill shows the story's name.
- **The lamp light is automatic** (src/core/light.js, run by main.js on every frame): every puppet, animal, serpent
  and chariot gets a warm rim of light and a soft cast shadow on the cloth behind it (up and to the right), warm dust
  rises through the light, and the stage is lit as
  one pool: lamp-lit, a little bright (L* about 40; `LIT.lift` in light.js sets it), the corners softly dark (corner ÷ centre light 0.25-0.45), the pool low behind the puppets (y
  ~900-1250). A shot can move the pool (`light: [x, y]`) or soften it (`dark: 0.5`); pale cloud stages (`heaven`) dim
  themselves. Don't add a vignette of your own.
- **Pacing (measured on strong channels of this kind):** a picture change about every 2.6 s (2.3-3.2), never more than
  ~7 s without one, about 63% of the joins hard cuts. A change = a new shot, or a beat inside one: an entrance, a pose
  snap, a card pop, rays opening. List the beats in the shot (`beats: [s, ...]`) and `check` measures it (PACING).
- **Transitions:** left out, joins follow the measured rhythm (cuts, a soft dissolve on every third join). `cut` for a
  hook beat, an action or a shock; `flash` for divine power; `dip` (to black) for time passing; `lamp` for a turning
  point (the picture closes to a lamp flame at `lampAt: [x, y]` and opens on the new shot: once or twice a film).

## 2. script.json
```json
{
 "title": "16 साल में मौत तय थी… फिर यमराज खाली हाथ क्यों लौटे?",
 "format": "short", "captions": "off",
 "voice": "hm_omega", "speed": 0.95, "lead": 0.25, "outro": 0.5, "gap": 0.32,
 "tag": "कथा · मार्कण्डेय और कालान्तक शिव",
 "title_card": { "line": 4, "until": 4, "text": "मार्कण्डेय", "sub": "Jisse maut bhi haar gayi", "y": 470 },
 "brand": { "name": "Divine Tales", "native": "दिव्य कथाएँ", "handle": "@divinetales", "follow": "Follow karein" },
 "music": "auto",
 "description": "...", "hashtags": ["#shorts", "..."], "sources": ["Name: URL (what it supports)"],
 "lines": [
  { "text": "सोलह साल की उम्र में, उसकी मौत तय थी।", "cap": "Solah saal mein | uski *maut* tay thi",
    "cap_hi": "सोलह साल की उम्र में | उसकी *मौत* तय थी", "cap_en": "At sixteen | his *death* was fixed" },
  { "text": "कैसे?", "cap": "*Kaise?*", "gap": 0.5 },
  { "text": "और ऐसी ही कथाओं के लिए, फॉलो करें।", "end": true }
 ]
}
```
- **lines[].text:** the Hindi the voice speaks (numbers as words, commas for breath, a question as its own sentence).
  A sentence may run over several lines: each line is one CUT. `gap` (on a sentence's last line) = the pause after it.
- **format:** `"short"` (default: 1080x1920, 9:16) or `"long"` (1920x1080, 16:9, a long YouTube video). The same
  project, shots and sets make both: section 8.
- **captions:** **`"off"` (the default: no caption strip)** · `"hindi"` (Devanagari: each line's `cap_hi`, or the
  spoken text split at its commas) · `"english"` (each line's `cap_en`) · `"hinglish"` (each line's `cap`). The user
  decides; write the field for the chosen language only. `check` fails if a line has no caption text in that language.
- **lines[].cap / cap_hi / cap_en:** what the caption shows. `|` splits it into chunks that appear one after another
  (timed by length); `*word*` is the red key word (one per line). `"nocap": true` hides a line's caption.
- **The last line has `"end": true`:** from there the end card plays (the lamp lights, the brand name, the Follow chip,
  the handle). Its words are spoken over the card.
- **title_card:** the leather title plate, from `line` to the end of `until`, at height `y`.
- **music:** `"auto"` (default): each part of the story gets the mode that fits it, from the lines' `"feel"` (written on a
  part's first line, it holds until the next): `danger` → `tension` (dark drone) · `sad` → `emotional` (warm pad) ·
  `prayer` → `devotional` (tanpura drone + sitar plucks) · `story` → `spiritual` (plucked tanpura, bansuri phrases that
  start in the pauses of the voice, soft strings) · `joy` → `spiritual_tabla` (the same with a soft keherwa tabla) ·
  `wonder` → `bed` (light pad). Lines before any `feel` follow the light of the picture (danger red → tension, divine
  gold → devotional, twilight → emotional, the void → bed, else spiritual, the last third after a danger →
  spiritual_tabla). Parts under 8 s join a calmer neighbour. `python tools/mix.py . --plan` prints the choice.
  By hand: one mode, `[[line, mode], ...]`, `"none"`, or `"audio/<file>.mp3"` (a royalty-free track the user adds; its
  credit goes in `audio/CREDITS.txt`). All modes share one key and one loudness, are stereo, cross-fade at their lines
  and dip under the voice (fast when a word starts, back up slowly in a pause; the flute dips more than the drone).
- **lines[].src / lines[].read:** the corner tags, automatic: `"src": "गरुड़ पुराण · 3.16"` puts a small leather source tag
  in the top corner from that line on; `"read": "text"` ("ग्रंथ में लिखा है") or `"ours"` ("हमारी समझ") marks what the
  text says vs our own reading. Both hold until changed or `""`. Use them whenever the voice tells what a book says.
- **images:** `["scans/vp-3-16.jpg"]`: public-domain page scans in the project folder for `St.scan()` (section 5d).
- **curtain:** `true` = the film opens on a maroon puppet-stage curtain that parts, and closes on it at the end.
- **ambience:** `"auto"` (default: every scene brings its own background sound, section 5f) or `"off"`.
  **sound_volume:** dB for the background sounds (`-3` quieter, `3` louder).
- **voice:** Hindi: `hm_omega` (deep male, default) · `hm_psi` (warm male) · `hf_alpha` (clear female) · `hf_beta`
  (soft female). English (an English channel; write the lines in English): `bm_fable` (UK male storyteller) ·
  `am_michael` (steady US male) · `af_heart` (warm US female). `speed` 0.9-1.0.

## 3. shots.js
```js
shot(i, (lt, d, t) => {
  const front = Sets.ashram(t, { mood: 'dusk' });          // the whole set, far → near (section 5b)
  puppet(500, standY(0.6), 0.6, K.SAGE, { ... }, t);         // the puppets
  front();                                                   // the set's foreground, in front of the puppets
  St.card(...);  St.toran(t);                                // cards, then the toran last
}, { move: [[300, 860, 1.14], [600, 900, 1.12]], tr: 'cut'|'dissolve'|'flash'|'dip'|'lamp'|'page', trDur, shake, roll,
     beats: [1.2, 2.6], light: [x, y], dark, capY, lampAt })
cue(L(i) + 0.2, 'bell', { gain: 0.8, dur: 2 })
```
- `shot(i, ...)` starts 0.12 s before line i (`L(i)`), so the picture changes just before the words. `lt` = time in
  the shot, `d` = its length, `t` = film time (for idle motion). **Lines that belong together can share one shot**
  (draw nothing for the later lines): the camera then travels through the beat instead of cutting. `off(j, i)` = when
  line j starts inside shot i. The example joins 8-10, 17-18, 21-22, 26-27 and 29-30.
- **The camera: `move: [[fx, fy, z], ...]`**, the world point at the frame's centre and the zoom, from the shot's start
  to its end (3+ keys = a smooth path; a 4th number = that key's time in seconds, to hit a beat). The rest framing is
  `[540, 960, 1]`. `on(x, y, z, sy, sx)` makes the key that shows world point (x, y) at screen height sy (and x sx), e.g.
  `on(450, face(kneelY(0.6), 0.6), 1.75, 760)` = close on a kneeling puppet's face. `face(waist, s)` ≈ a puppet's face.
  Pan: `[[300, 880, 1.16], [540, 930, 1.1]]` · tilt down: `[[540, 560, 1.26], [600, 960, 1.04]]` · pull back:
  `[on(...face, 1.7), [540, 860, 1.04]]` · push in: `[[540, 960, 1.0], [560, 850, 1.2]]`. `ease`: `'glide'` (default:
  never stops) · `'lin'` · `'io'` (eases to a stop: rare). `roll: [deg0, deg1]` tilts the frame a little (a shock, a
  god's anger). Leave `move` out and an automatic gentle move is used (push, pan, pull back … in turn, around
  `focus: [x, y]`). The camera keeps moving past the shot's end, so dissolves never freeze. Keep zoom 1.0-1.8.
- **Beats:** `beats: [s, ...]` = the seconds into the shot where the picture changes without a new shot (an
  entrance, a pose snap, a card). A shot longer than ~3.5 s needs one; one longer than ~6 s needs two. The pose snap is
  the simplest: `const grief = lt > 2.2;` and a second pose for after it.
- `light: [x, y]` moves the lamp pool (screen coordinates, default [540, 1000]); `dark: 0..1` softens the stage light
  (the end card uses 0.4). `capY: 470` lifts the caption strip for a shot whose action is low on the floor.
- **Cards in a big move:** a card in the set can leave the frame when the camera travels. Draw it on the screen itself
  with `hud(() => St.card(...))` (it stays put while the set moves behind it).
- Timing helpers: `L(i)` line start, `Le(i)` line end, `At(i, f)` a fraction through line i, `seg(lt, a, b)` 0→1
  between a and b, eases `eo`, `eio`, `eob` (with a bounce, for pops), `lerp`, `clamp`, `noise(t, seed)`.
- Draw order in a shot: the scene (`Sets.*`, or screen → far layers in `depth()` → ground → near set) → puppets →
  `front()` (foreground) → cards → `St.toran(t)`.
- Sound cues (tools/mix.py): `whoosh` (a move) · `pop` (a card) · `thud` (a fall) · `slam` (a shock beat) ·
  `sparkle` (divine, `dur`) · `tock` (counting) · `alarm` · `bell` (temple bell, `dur`) · `chant` (a soft "Om", `dur`)
  · `slide` · `conch` (the shankh: a god appears, a battle starts) · `damru` (Shiva) · `shimmer` (a vision) ·
  `rumble`, and **every real recording by its name** (`horse_gallop`, `sword_clash`, `war_drums`, `gong`, `owl`,
  `splash`, `crowd_cheer`, `anklets`... `python3 tools/mix.py --list` prints them all). One or two a shot at most;
  soft. Background sounds are NOT cues: the scenes bring them by themselves (section 5f).
- `tr: 'page'`: the old scene turns away like a book page (0.75 s). Use it into and out of a scripture card.
- Reuse the ready scenes (`Sets.templeNight`, `Sets.ashram`, `Sets.heaven`, `Sets.palaceHall`, `Sets.forest`,
  `Sets.riverbank`, `Sets.kailash`) and the example's `dawnRoad`, `omGlyphs`, `noose` and `yamaRide`; build a new place
  the same way (section 5b).

## 4. Puppets (src/core/puppet.js, src/core/cast.js)
`puppet(x, y, s, look, pose, t, { flip, dark, alpha, seed, rods, rise, drop, light })`: x, y = the waist on screen; s =
scale (0.7 ≈ 780 px tall); `flip: true` faces left; `dark` 0..1 pushes it back.
- **Entrances:** `rise: seg(lt, a, b)` comes up from below the floor (eased); `drop: seg(lt, a, b)` drops in from above
  with a small bounce (a god, a demon, a falling thing). Both fade in; both are a beat.
- **No control rods.** The house look has no lines from the hands: the puppets stand free. (`rods: true` exists
  but is not used; don't turn it on unless the user asks.) `light: false` skips a puppet's rim and cast shadow
  (crowds, tiny far figures).
- **pose:** `arm: [shoulder°, elbow°]`, `armB` (the far arm), `head` (tilt°), `lean`, `walk` 0..1, `seat: 'cross' |
  'kneel'`, `hand / handB: 'open' | 'fist' | 'bless' | 'pray'`, `hold / holdB:` an item, `eyes: 'open' | 'closed' |
  'wide'`, `talk` 0..1 (nods), `still: true`. Angles: 0 = arm down, 90 = forward, 160 = raised high.
- **items** (held, drawn upright in the hand): weapons `trishul` · `gada` · `chakra` (spins) · `noose` · `sword` ·
  `khadga` (curved) · `bow` · `arrow` · `arrows3` · `axe` (parashu) · `spear` (vel) · `vajra` · `plough` · `canebow`
  (Kamadeva) · `damaru`; holy things `lotus` · `pot` (kamandalu) · `kalash` · `amrit` · `conch` · `book` (palm-leaf
  Vedas) · `scroll` · `mala` · `veena` · `flute` · `diya` · `fire` (a flame on the palm) · `flag` (Vayu) · `umbrella`
  (Vamana) · `earth` (Varaha) · `hill` (Sanjeevani, Govardhan); food and gifts `modak` · `ladle` · `foodbowl` ·
  `moneypot` (Kubera) · `bundle` (Sudama) · `berries` (Shabari) · `paduka` (Bharata) · `dice` (Shakuni) · `flower`.
- **cast** (`K.*`, 124 looks, all in `src/core/cast.js`; see them in `../cast-0.jpg` … `../cast-3.jpg`):
  - first cast: SHIVA · VISHNU · KRISHNA · RAMA · YAMA · INDRA · SAGE · BOY · MOTHER · PARVATI · LAKSHMI · KING ·
    ASURA · VILLAGER (+ MESSENGER in the example's shots.js)
  - gods: GANESHA · BAL_GANESHA · HANUMAN · BRAHMA (3 faces) · DURGA (8 arms) · KALI · SARASWATI · NARADA · SHANI ·
    KARTIKEYA (3 faces) · GARUDA (wings) · SURYA · CHANDRA · AGNI (2 faces, flame hair) · VAYU · VARUNA · KUBERA ·
    KAMADEVA · GANGA · RADHA · BALARAMA · SATI · VIRABHADRA · BHAIRAVA · ANNAPURNA · DHANVANTARI · MOHINI · BAL_KRISHNA
  - avatars: NARASIMHA · VARAHA · VAMANA · PARASHURAMA · MATSYA (fish tail) · KURMA (tortoise shell) · KALKI
  - Ramayana: SITA · LAKSHMANA · RAVANA (10 heads) · KUMBHAKARNA · MEGHNAD · SHURPANAKHA · TATAKA · MARICHA ·
    VIBHISHANA · DASHARATHA · KAIKEYI · BHARATA · SUGRIVA · VALI · JAMBAVAN (bear) · VALMIKI
  - Mahabharata: ARJUNA · BHIMA · YUDHISHTHIRA · NAKULA · SAHADEVA · DRAUPADI · KARNA (golden armour) · BHISHMA ·
    DRONA · DURYODHANA · SHAKUNI · GANDHARI (blindfold) · DHRITARASHTRA · ASHWATTHAMA (gem) · BARBARIK · KUNTI
  - asuras and rakshasas: MAHISHASURA (buffalo head) · HIRANYAKASHIPU · HIRANYAKSHA · KANSA · RAKTABEEJA · SHUMBHA ·
    NISHUMBHA · MADHU · KAITABHA · BHASMASURA · TARAKASURA · TRIPURASURA · ANDHAKA (blind) · JALANDHAR · PUTANA /
    PUTANA_TRUE · NARAKASURA · MAHABALI · SHUKRACHARYA (one eye) · RAHU (a head) · KETU (serpent body) · HOLIKA
  - devotees and sages: PRAHLAD · DHRUVA · NACHIKETA · SUDAMA · SHABARI · SAVITRI · SATYAVAN · HARISHCHANDRA · MEERA ·
    YASHODA · VISHWAMITRA · VASHISHTHA · DURVASA · AGASTYA · BHRIGU · DADHICHI · VYASA · DAKSHA / DAKSHA_GOAT ·
    BHAGIRATHA · MANU
- **A new look:** copy the closest one and change keys. Body: `skin` (or `SKIN.blue|ash|brown|fair|dark|demon|red|
  gold|white|black|green|grey|deepbrown|violet`), `build: 'belly' | 'broad' | 'thin'`, `lower` (a colour, `'tiger'`,
  `'bark'`, `'fish'`, `'serpent'`, `'tortoise'`), `trim`, `shortDhoti`, `child`, `female` + `sari`, `top`,
  `plainSari`, `veil`, `armor` (true = gold, or a colour) + `armorGlow`, `garland` (colour), `necklace: false`,
  `beads`, `thread: false`, `snake`, `quiver`, `tail`, `wings` + `wingCol`, `claws`, `fur`. Head: `face: 'elephant' |
  'monkey' | 'lion' | 'boar' | 'eagle' | 'buffalo' | 'bear' | 'goat'` (+ `mask`, `maneCol`, `beak`), `heads` (n) +
  `headGap` + `headsFlip`, `headOnly`, `crown: 'kirita' | 'jata' | 'bun' | 'female' | 'horns' | 'flame' | 'turban' |
  'shikha' | 'wild'`, `crownCol`, `plain` (a jata without Shiva's moon and Ganga), `moon`, `feather`, `tiara`,
  `flowers: false`, `plume`, `hood` (n cobra heads behind), `hairCol`, `hair: 'long'`, `old` (white hair),
  `beard: true | 'dark'`, `moustache`, `fangs`, `demon`, `fierce`, `tongue`, `thirdEye`, `tilak`, `gem`, `oneEye`,
  `blind`, `blindfold`, `earring: false`, `halo` + `haloCol` + `haloSize`. Extra arms behind: `arms: [[sh, el, item,
  hand], ...]` (Durga has six); the old `arms4` + `arms4h` still work. `seed` makes each one move differently.
- **Animals** (`src/core/creatures.js`): `creature(kind, x, y, s, t, o)`, x, y = the feet on the ground: lion · tiger ·
  horse · cow (Kamadhenu, `divine: true` adds halo and wings) · deer (the golden deer) · dog · mouse (`modak`) ·
  elephant (Airavata) · makara · tortoise (`mountain: true` = Mandara on its back) · buffalo · bull · peacock (`fan`) ·
  swan · crow · vulture (Jatayu, `crown`) · crane (Bakasura, `open`) · parrot. Birds: `fly: true` spreads and flaps the
  wings. All take `flip`, `dark`, `walk`, `col`. A rider: `const [wx, wy] = seatOn(kind, x, y, s, rs, flip)` then
  `puppet(wx, wy, rs, look, { seat: 'cross', ... })` (or `seat: 'kneel'` on a horse).
- `serpent(x, y, s, t, { kind: 'coil' | 'bed' | 'rope', heads, col, fierce, path })`: Kaliya (returns the top of the
  hood, for Krishna's feet), Sheshnaag (`bed`: returns the seat; the hood arches over the god), Vasuki (`rope` along
  `path`, the head at the last point). `chariot(x, y, s, t, { horses, horseCol, flag: 'sun' | 'monkey' | colour, move
  })` returns `{ stand, drive }` (Surya's 7 horses; Arjuna's with Krishna driving).
- The cast sheets: `node tools/capture.mjs stylesheet ../cast-1.png cast.html phase=1` (0, 1, 2, 3); `lab.html?who=
  <look name>` or `?who=c:<creature>` shows one big, for close checks.

## 5. The stage (src/core/stage.js) and cards
- `screen(mood, t, { lamp: [x, y], flicker })` (the farthest layer: it drifts a little with the camera) · `moodMix(a,
  b, k)` · `toran(t)` · `ground(y, 'earth' | 'grass' | 'stone' | 'water' | 'rock' | 'cloud', t, { rug: x })` (the floor
  from y to below the frame's bottom; `rug` lays a mandala rug on it).
- Set pieces (x, y on the ground, s = scale): `temple(x, y, s, { lit, t })` · `palace(x, y, s, { lit, t })` ·
  `lingam(x, y, s, { glow })` · `tree(x, y, s, t)` · `hut(x, y, s, { lit })` · `hills(y, t, { col, seed })` ·
  `kailash(x, y, s)` · `river(y, t, { flow, h })` · `sunDisc(x, y, r, t)` · `moonDisc(x, y, r)` · `clouds(y, t, { n,
  seed, col })` · `diyas(y, t, n, x0, x1, s)` · `buffalo(x, y, s, t, { flip, walk, bull })` (`bull: true` = Nandi) +
  `saddle(x, y, s, flip)` (where a rider's waist goes) · `rays(x, y, r, t, a, col)` · `stars(t, n, y1)` · `smoke(t, a)`.
- `card(x, y, w, h, text, { size, size2, lh, col, scale, rot, glow })`: a leather card for a number ("16"), a choice
  ("100 साल\nमूर्ख पुत्र"), a word ("भक्ति"), a "?". Pop it in with `scale: eob(seg(lt, a, a + 0.4)) || 0.001`.
  Keep it at y ≥ 330 and away from faces.
- `flame(x, y, s, t, seed)` (puppet.js): an oil-lamp flame anywhere.
- fx.js (use sparingly, they are not leather): `burst`, `dust`, `godRays`, `rain`, `lightning`, `flash`, `birds`.
- `lab.html?who=props|scene|pair|row|<name>` (open through `node tools/capture.mjs preview`) shows pieces alone, for
  building new ones.

## 5b. Sets and depth (src/core/sets.js) — the sets sheet: `../sets-sheet.jpg`
- **Scenes** fill the whole frame, far to near, and return `front()` (call it after the puppets): `templeNight(t, o)`
  (stars, moon, far hills and tower in haze, the temple, a lamp pillar, lingam, diyas; front: pillars + bells; options
  `mood, lamp, moon, sun, stars, templeX, lx, ls, glow, lit, post, farX, front: 'pillars,bells,lamps' | 'none',
  pillars: { x }, behind, mid`) · `ashram(t, o)` (sun or moon, three mountain ranges, a huge banyan, the hut; front:
  plants; `mood, sun, sunY, moon, stars, treeX, treeS, hutX, lit, river, plants: 'left' | 'right'`) · `heaven(t, o)`
  (rays, cloud banks at three depths, a floor of cloud tops; front: clouds; `ry, rx, r, a, mood, rayCol`) ·
  `palaceHall(t, o)` (arches open to a far city, lit lattice screens, hanging lamps, a mandala rug; front: curtains) ·
  `forest(t, o)` · `riverbank(t, o)` (ghat steps, the river, a far temple; front: reeds) · `kailash(t, o)` (snowy
  ranges and the great peak; front: rocks). Every scene takes `mood`, `lamp`, `front: 'none'`, and `behind()` (drawn
  right after the screen: a `shadowOf`, a sun's path).
- **Depth tools:** `depth(d, fn)` (lib.js) draws fn as a layer at depth d: 1 = the stage, 0.15-0.7 = far (moves less),
  1.3-1.5 = near the lens (moves more), 0 = fixed to the screen. `fore(fn, { d: 1.4, blur: 3 })` draws fn as a soft
  foreground. `haze(y, { a, h, d })` pales what is behind it. `motes(t, { n, col })` floats dust in the light.
- **Presence:** `shadowOf(fn, { at: [x, GY], scale: 1.6-1.9, a: 0.35-0.5, dx, dy, blur: 5 })` casts a puppet's big
  soft shadow on the screen (call it in the scene's `behind`). The shadow grows out from the point `at` + (dx, dy):
  put that point on the side away from the open sky (dx +150 for a puppet on the right makes the shadow spread left
  over the scene; a negative dx pushes it off the right edge). `ghost(fn, { a: 0.55-0.85, glow })` draws a see-through,
  glowing figure (spirits, Yama's messengers, a vision, a disguise fading out).
- `sea(t, o)` (sun or moon over rows of rolling waves, an optional shore with palms; front: near waves; `mood ('sea'),
  lamp, sun, sunY, moon, stars, shore: 'left' | 'right' | false, palms: [x, ...]`).
- **Everyday places** (places.js, exported through `Sets`; 2026-12-18): `village(t, o)` (far hills, a row of far
  houses in haze, houses and huts, a peepal; `mood, sun, moon, stars, houses: [[x, s, flip], ...], peepal: x | false,
  lit`) · `courtyard(t, o)` (a home's back wall with lamp niches, a lit doorway, the Tulsi altar, a rangoli; front:
  lamps; `mood ('dusk'), tulsi: x | false, door: x, lamps: [x, ...], rangoli: x, moon, wall`) · `wedding(t, o)` (a
  night of light strings, far houses, the mandap with the sacred fire; `x, s, fire 0..1.2, moon`) · `cityFire(t, o)`
  (two burning skylines with lit windows, smoke and sparks; `gold: true` for Lanka). Pieces: `house(x, y, s, { lit,
  col, roof, flip, rangoli: false })` · `tulsiChaura(x, y, s, t, { lit })` · `peepal(x, y, s, t, { lamp })` (threads
  tied round the trunk) · `mandap(x, y, s, t, { fire })` · `rangoli(x, y, s, { cols })`.
- **Red silhouettes:** `silhouette(fn, { rim: '#FF3A1A', glow: 26, col, a })` draws the figures in fn as black
  cut-outs with a red rim of light: a killing, a curse, a danger told without gore (use the `danger` or `ember` mood).
- **Moods for the new scenes:** `twilight` (pink-violet dusk: the hour of lamps, a vrat evening, a parting) · `void` (a black stage with one pool of light: the hook's question, a vision, the void
  before creation) · `ember` (fire, a burning sky: yagna, war, Holika) · `sea` (deep teal: the churning, Sheshnaag).
- **New pieces** (pieces.js, exported through `Sets`): `palm(x, y, s, t, { lean, dark })` · `waves(y, t, { col, dark,
  step, amp, speed })` · `lotusThrone(x, y, s, t, { col, glow })` (returns the top's y: stand the god's feet there) ·
  `cosmicEgg(x, y, s, t, { crack: 0..1 })` · `yagna(x, y, s, t, { size })` (the fire altar) · `bonfire(x, y, s, t,
  { size })` · `hangers(t, { at: [[x, len, 'lamp' | 'bell' | 'flowers'], ...] })` (hanging from the toran, swaying;
  call before `St.toran`) · `crowd(fn, { k, col })` (a crowd or army as black cut-out silhouettes; `k` 0→1 turns them
  to colour; draw the figures with `{ light: false }`).
- **Pieces:** `mountains(y, t, { col, snow, peak })` · `massif(x, y, s, col)` (Kailash) · `banyan(x, y, s, t)` ·
  `farTemple(x, y, s)` · `lampPost(x, y, s, t)` · `cloudBank(y, t, { scale, col, speed })`; foreground pieces for
  `fore()`: `fgPillars({ x })` · `fgBells(t)` · `fgLamps(t, { n })` · `fgPlants(t, { side })` · `fgClouds(t)` ·
  `fgCurtains(t)` · `fgReeds(t)` · `fgRocks(t)`.
- **A new place:** copy the closest scene. Far things in `depth(0.15-0.7, ...)` with a `haze()` after each layer; the
  floor with `St.ground`; set pieces that stand on the floor at depth 1; the foreground in the returned `front()`.
  Make far layers and the floor wide (x from about -900 to W + 900) so pans never show an edge.
- **Speed:** big still pieces are drawn once a shot and reused (`cached()` in `src/core/cache.js`: the banyan,
  mountain ranges, hills, temples, still floors, rays, cloud banks). Wrap a new big still piece the same way; keep
  anything that moves (flags, flames, puppets) outside it, and never call `depth()` inside it.
- `sets.html` (`node tools/capture.mjs stylesheet review/sets.png sets.html`; `sets.html?big=ashram&cam=600,900,1.2`
  shows one scene full size through a camera).

## 5c. Signs: make an idea visible (src/core/signs.js, exported through `St`)
Little leather devices that show what the voice says, the way the best devotional Shorts do it (studied 2026-12,
drawn our own way). Each takes `k` 0..1 for its entrance: pass `seg(lt, a, a + 0.5)` to pop it in on a key word.
- `nameTag(x, y, text, { k, t, size, col })`: a palm-leaf tag on a cord over a character the first time they appear
  (just above the head: about `standY(s) - 350` for a grown-up, `standY(s, true) - 340` for a
  child; look at the frame: it must never touch the face).
- `plate(text, { x, y, sub, num, k, t, col })`: a wooden plate hanging from the toran on two cords, swaying: a date
  ("16 दिसंबर"), a rule, a "don't" (`num` 1, 2, 3 puts a red medallion on it for a numbered list). Draw it in
  `hud(() => ...)` so it stays put while the camera moves.
- `pothi(x, y, s, { title, open: 0..1, t })`: a palm-leaf manuscript between wooden covers, its title on the cover:
  name the source ("शिव पुराण") the moment the voice says it.
- `icon(kind, x, y, s, { k, t, bare })` and `icons(list, x, y, { s, gap, k, t })`: leather tokens with a symbol (flame,
  lotus, kalash, eye, moon, sun, om, conch, hand, swastik, grain, thread, tulsi, drop, star, coin, cross = don't,
  tick = do), popping in one after another: three things to offer, what to do and not do.
- `lampRing(x, y, r, n, k, t, { moon, label, size })`: a ring of diyas lighting one by one: days, months, a year passing.
- `eye(x, y, s, t, { a, look: -1..1, open })`: a huge see-through eye over the scene: the god who sees everything.
- `seeds(x, y, n, t, { k, r, col })`: glowing seeds that multiply from 1 to n: "a hundred times the fruit".
- `aura(x, y, r, t, { a, col, n })`: a ring of light round a devotee: a vow, a protection, a blessing received.
- `spotlight(x, y, { w, a, col, top })` + `object(kind, x, y, s, t, o)`: an object close-up in a beam (the `void`
  mood): `thali`, `rice` (`red`: 0..1 kumkum-red rice), `kalash` (with coconut and leaves), `goldpot`, `coin`, `thread`
  (kalava), `nimbuMirchi`, or any held item's name.
- `streaks(t, { n, y0, y1, dir, a })`: pale streaks flying across: wind, spirits, time rushing.
- Keep a sign clear of faces and the caption strip; one sign at a time; never as the only thing in a long hold.
- `sets.html` shows them all (the last rows), in both frames (`sets.html` with `format=long`).

## 5d. Scripture and text cards: "as the Purana says" (src/core/scripture.js, through `St`) — `cards.html`
When the voice says what a text says, SHOW it: the verse, the page, the source. About one shot in four or five in a
teaching video (a Garuda Purana video, a Gita lesson, "what the Puranas say about Kali Yuga"); fewer in a pure story.
Every card is fixed to the screen (the camera never moves it), lays itself out for both frames (a Short: `o.x, o.y,
o.s`; a long video: `o.lx, o.ly, o.ls`), and is drawn AFTER the stage light, so it always reads; a dissolve fades it
with its shot. `o.k` = the entrance (`seg(lt, a, a + 0.5)`), `o.show` = rows or parts one by one. Draw a card AFTER
`front()`. A scene behind it keeps moving (the lamp, the camera): never a dead frame.
- **The verse:** `St.shloka(text, { src, mean, u, mu })`: the Sanskrit on old paper writing itself in ink (`u` 0..1),
  its meaning under it (`mu` fades it in). `St.shlokaWords([[word, meaning], ...], { u, src, mean })`: word by word.
- **The book:** `St.page({ title, ref, lines, hl, hk, fill, num })`: a page in our own type, a line highlighted.
  `St.scan(file, { hl: [x, y, w, h], hk, cap, zoom })`: a REAL page scan, ONLY a public-domain one: a book printed
  before 1929 (Wilson's Vishnu Purana, Ganguli's Mahabharata, Wood & Subrahmanyam's Garuda Purana, Griffith's Vedas:
  archive.org), listed in script.json `"images"`, its credit in `cap` and in "sources". **Never** a Gita Press page or
  any modern edition or translation (they are under copyright). `St.pagesFan({ label })`: many books (18 Puranas).
- **Where it says so:** lines' `"src"` / `"read"` (section 2) put the source tag and "the text says" / "our reading"
  tags in the corner by themselves. By hand: `St.sourceTag(text)`, `St.readTag('text' | 'ours')`.
- **Explaining:** `St.steps(items, { cur, title })` (the soul's journey, step by step) · `St.bigNumber('84,00,000', {
  label, u })` (counts up) · `St.question(text)` (the question of the video) · `St.nameBar(name, { sub })` (a name
  strip, top left) · `St.wordWheel(items, { centre, lit })` (the witnesses round the soul) · `St.contrast(left, right,
  { titles, foot })` (fool / wise) · `St.rankList(items, { title, hl, num, show })` · `St.sourceTree(top, items)` ·
  `St.lineage(nodes)` (a family tree) · `St.mythText(myth, text, { u })` ("people say" struck out vs "the text says") ·
  `St.quote(text, { who })` · `St.chapter(num, title)` (a part title in a long video) · `St.subChip()` (once).
- **Time and the sky:** `St.yugaLine({ at, legs, label })` (the four ages; "we are here") · `St.ageClock({ frac,
  label })` (minutes to midnight) · `St.skyLine({ signs, bodies, label })` (a star-sign line) · `St.compass({ lit,
  label })` (a city's four gates).
- **The map:** `St.mapCard({ places, route, u, hl, label })`: old Bharatavarsha (land, Himalaya, rivers; NO modern
  borders), places by Hindi or English name (`PLACES` in scripture.js: Kurukshetra, Dwaraka, Ayodhya, Lanka, Kailash...),
  a dotted route drawing itself.
- Labels follow the voice: Hindi, or English for an English voice. Check: `cards.html` (both frames).
- Verses: quote the original Sanskrit (it is not anyone's copyright) and write the meaning in our own words. Give the
  exact place (book, chapter, verse) in `src` and in "sources"; if unsure of the number, name only the book.

## 5e. Purana and epic places, visions, crowds (src/core/puranic.js, through `Sets`) — `sets.html?set=2`
- **Scenes** (each returns `front()`, like the others): `dwaraka(t, { sink })` (the golden city; `sink` 0..1 drowns
  it) · `battlefield(t, { crows })` (after the war: pyres, broken chariots, arrows, smoke; never a body) ·
  `shoreCamp(t)` (tents and a fire by the sea) · `throneRoom(t, { throne, yama })` (`front.seat` = the seat's y) ·
  `court(t, { rows, yama })` (courtiers on both sides; `yama: true` = Yama's court) · `yamaPuri(t)` (the city of Yama)
  · `longRoad(t, { kind: 'fire' | 'flowers' | 'plain' })` (the southern road of pain, the eastern road of flowers) ·
  `vaitarani(t, { boat })` · `reading(t)` (a pandit reading the Purana to a family: the 13 days) · `snowVillage(t)` ·
  `hilltop(t)` (`front.top`: a rider on the hill) · `courtroom(t)` (today: a bridge from the story to now). Also
  `ashram(t, { yagna: true })`: a fire altar in the middle.
- **Visions:** `vishwaroop(x, y, s, t, { k })` (the cosmic form: many heads and arms, rings of beings, sun and moon) ·
  `spiritSerpent(from, to, k, t)` (a white serpent of light leaving a body for the sea).
- **People:** `peopleRow(t, { n, x0, x1, y, s, seat, pose, flip: 'alt' | 'in', looks, dark })`: a crowd IN COLOUR
  (a wedding, an army, an audience), not black silhouettes. New cast: `K.CHITRAGUPTA` (pen and book), `K.YAMADUTA`,
  `K.SOUL` (draw it inside `Sets.ghost()`), `K.TODAY_MAN` (shirt, short hair; `hold: 'phone'`), `K.TODAY_WOMAN`.
  `St.buffalo(x, y, s, t, { bull: true, legs: 1..4 })`: the bull of dharma on 4, 3, 2 or 1 legs (the yugas).
- **Pieces:** `pyre`, `brokenChariot`, `wheel`, `banner`, `arrowsStuck`, `tent`, `throne`, `boat`, `pine`,
  `parijata`, `thorns`, `sprout`, `pyau` (a water stall: the gift of water), `woodpile`, `skyline`.
- **Effects:** `fog(t)`, `embers(t)`, `snow(t)` · `hud(() => Sets.focusDim(x, y, r, a))`: all dark but one circle ·
  `Sets.split(drawA, drawB, { k })`: two scenes at once (then and now; heaven and earth): top/bottom in a Short,
  left/right in a long video; each half's draw is a full scene with its puppets.

## 5f. Background sounds: the sound follows the picture (src/core/sound.js, tools/mix.py, sounds/)
Every scene asks for its own ambience; nothing to write: riverbank → a flowing river (+ birds by day, crickets at
night) · forest, ashram → forest birds / crickets · temple → morning birds / crickets · sea, dwaraka → waves ·
kailash, hilltop → high wind · heaven → a soft temple hum with a far bell · village → village life · wedding, court, courtroom → a soft crowd · yagna, bonfire,
burning city, pyre → fire · rain, hail → rain · lightning → thunder · Yama's places → a deep rumble · a text card → a
paper sound · a vision → a shimmer. `capture.mjs cues` records it (data/cues.json `sound`); `mix.py` lays it about
22 dB under the voice, at most two at once, fading at every change, and prints the plan (`--plan`). The recordings
are CC0 (public domain) field recordings from Freesound (via the FSD50K set), listed in `sounds/SOURCES.txt`; the
conch, damru and rumble are synthesized. A one-off sound on a beat is a cue (`cue(L(3), 'horse_gallop')`, section 3).
A new scene: call `bed('river')` / `bed(isNight(St.SCREEN.name) ? 'crickets_night' : 'birds_forest')` right after
its `St.screen(...)`; a one-shot: `hit('thunder')`.

## 6. Captions, title plate, tag, end card (src/core/captions.js, automatic from script.json)
- **Captions are optional and OFF by default** (`"captions": "off"`): the user picks `hindi`, `english` or `hinglish`.
- The caption strip: palm-leaf leather at `CAP.y` 1378, centred at x 520 (left of the Shorts buttons), Yatra One font,
  62 px (shrinks for long chunks), the key word red `#B3261E`. The word being spoken glows (a lamp-gold glow behind
  it), the words still to come are faint (`CAP.karaoke = false` turns that off). A shot's `capY` moves the strip.
- The title plate: red leather with gold bands, the story's name big and a Hinglish sub-line.
- The tag pill: under the toran (y 214-268), on from 0.6 s until the end card.
- The end card: the divine screen, rays, a diya that lights, `brand.native` (big) and `brand.name`, a red Follow chip,
  the handle. It starts at the line with `"end": true`.

## 7. Pitfalls (found while building the example)
- Legs below the floor in close-ups → draw `St.ground()` after the puppet (section 1).
- A waist-up close-up of a puppet with a tall crown (kirita) at scale 1.2: put its waist near y 1300 (not 1420) and
  the camera near fy 870, or the face sinks under the caption strip (found making the Barbarik test, 2026-12-18).
- A foreground pillar sweeping over the main puppet in a big pan → use `front: 'bells,lamps'` for that shot, or move
  the pillars (`pillars: { x: [...] }`). Check the middle and end frames of every travelling shot.
- A card leaving the frame in a big zoom or pull-back → `hud(() => St.card(...))`.
- Two puppets facing each other with arms out look like they touch faces: keep 230+ px apart, arms low.
- A card over a face or the tag pill → move it (y 380-560 is usually free) or shrink the puppet.
- Extra arms (`arms` / `arms4`): angles are relative to the body; check the extra arms aren't hidden behind the head.
- A held item can vanish behind the body: hold it in the near arm (`hold`), or raise `armB`.
- Riders: use `seatOn()` (creatures.js) or, on the stage buffalo, the waist at `saddle()` minus ~50 px, with `seat: 'cross'`, else they float.
- Many-armed and many-headed looks are wide: give them room (Ravana is ~0.75 of his scale wider than a man).
- Kokoro reads "क्यों?" flat inside a long sentence: make the question its own sentence.
- A caption chunk can fade at a chunk change on a still frame: that is normal (0.1 s), not a bug.
- After the render, `bash SKILL/scripts/py SKILL/scripts/score.py <proj> renders/<name>.mp4` measures the light, colour and
  pacing against the aims (SCORE OK / WARN); fix a WARN before delivery.
- Render speed: drawing is cheap (~30 ms a frame); turning a frame into pixels is the cost (~0.4-0.6 s, one core). A
  glow on a very big piece is slow (it blurs the whole shape): glow only its edge (`glowFill` on a thin strip, as
  `mountains` does) and cache it. `node tools/capture.mjs bench` shows the slowest shots.

## 8. The long video (16:9: `"format": "long"`)
The same project renders as a 1920x1080 film: set `"format": "long"` in script.json, nothing else has to change.
- **How it works:** the world keeps its Short coordinates (the stage centre is x 540, y 960; the floor GY 1270). The
  camera sees it 0.85x as large, so the frame shows x from `VIEW.x0` (about -590) to `VIEW.x1` (about 1670) at rest:
  much more of each scene on the sides, a little less above and below. Scenes are already wide enough. `VIEW.long`
  tells code which frame it is in.
- **Things fixed to the screen** go through `hud(() => ...)`: it maps the Short's screen (1080x1920) onto the middle of
  the 16:9 frame at 0.6x (cards, plates, the title plate). `cardX(x, side)` puts a card at `side` in 16:9 only (e.g.
  `cardX(540, 930)`: centred in a Short, beside the god in 16:9, so it never covers a face). `sx(x)`, `sy(y)` map a
  screen point the same way.
- **Framing helpers:** a camera key made with `on(x, y, z, sy, sx)` (shots.js: show world point (x, y) at Short-screen
  point (sx, sy)) maps to the same place in 16:9 by itself; a hand-written `[fx, fy, z]` far from the stage centre
  (fy < 760) may push the top of the picture under the toran in 16:9: check it, or use `on()`.
- **Placement:** in 16:9 the rows y < 560 sit under the toran: put plates, eyes and icon rows at y 560-800 there, or
  use `hud()`. Spread puppets wider (the frame is wide): two characters 500-700 px apart read better than 300.
- **The toran** is drawn smaller (0.78) and repeats across the width; the hangers spread to the edges by themselves.
- **Captions (when on)** sit low and centred (y = H - 118, 54 px, up to 1400 px wide); a shot's `capY` is ignored.
- **The title plate and the tag** are centred, the plate at 0.8 size.
- **Rhythm:** a long video breathes a little: a change every 2.5-4.5 s, none longer than ~9 s, 40 %+ hard cuts (check
  and score use these aims by themselves). Still give every shot a move; use the signs (5c) to carry explanations.
- **Parts:** a long video opens each part with `St.chapter(n, title)` and may show `St.subChip()` once (after the
  first part). Scripture cards (5d) carry the teaching; aim for one card every 4-6 shots.
- **QA:** check frames from every scene in 16:9: no set edge showing at the sides in a pan, nothing important at the
  far left or right (x < 120 or x > 1800 on the screen) in the first and last seconds.
