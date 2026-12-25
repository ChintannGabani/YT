// What the picture asks of the soundtrack (added 2026-12-22). Scenes and pieces call bed() for the steady sound of
// the place (birds in the forest, the river at the ghat, fire at a yagna) and hit() for a single sound that comes with
// a moment (thunder with lightning, paper with a verse card). main.js samples the film (OP.sound) and capture.mjs
// cues writes it to data/cues.json; tools/mix.py then lays the real recordings (sounds/*.ogg, CC0) under the voice,
// quietly, fading from place to place. script.json "ambience": "off" switches it off.
//   bed names:  birds_forest · birds_morning · crickets_night · river · waves · fire · rain · wind · wind_high ·
//               crowd_murmur · village · cave_drip · waterfall · rumble (made by mix.py) · temple (made by mix.py)
//   hit names:  any single sound mix.py knows (mix.py --list), e.g. thunder · paper · page_turn · conch · gong
export const SND = { beds: new Set(), hits: new Set(), tag: 0 };   // tag: the shot drawing now (a hit is keyed to its shot)
/** the steady sound(s) of this place, for this frame */
export function bed(...names) { for (const n of names) if (n) SND.beds.add(n); }
/** a single sound that belongs to this moment (heard once, when it first appears) */
export function hit(name) { if (name) SND.hits.add(name + '|' + SND.tag); }
SND.bed = bed; SND.hit = hit;
export function sndReset() { SND.beds.clear(); SND.hits.clear(); }
/** night moods hear crickets where day moods hear birds */
export const isNight = (mood) => /night|twilight|void/.test(String(mood || ''));
