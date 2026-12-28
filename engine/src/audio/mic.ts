// The microphone and the mixing desk for a voice: how near and how warm a speaker sounds. settings "mic": "plain" (light clean-up) or "close" (a story-teller near the microphone).
import { SR, eq, filter } from './synth.ts';

export type Mic = 'plain' | 'close';
export const MICS: Record<Mic, string> = { plain: 'light clean-up, as the voice was made', close: 'warm and near: more chest, soft s sounds, even loudness, a little air on top' };

/** Gives a function that treats one voice clip, sample after sample. */
export function microphone(kind: Mic = 'plain'): (x: number) => number {
  const hp = filter('hp', kind === 'close' ? 68 : 80); let env = 0;
  if (kind === 'plain') { const body = eq('peak', 260, -1.5), air = eq('peak', 3200, 2.2), hi = eq('high', 8500, 1.5); return x => { let v = hi(air(body(hp(x, 0)))); const a = Math.abs(v); env += (a > env ? 0.004 : 0.0002) * (a - env); v *= env > 0.1 ? Math.pow(0.1 / env, 0.35) : 1; return v * 1.12; }; }
  const chest = eq('peak', 145, 3.2, 0.75), mud = eq('peak', 340, -3, 0.9), nose = eq('peak', 1050, -1.2, 1.1), clear = eq('peak', 2900, 2.4, 0.8), hiss = filter('bp', 6800, 1.1), split = filter('hp', 4600, 0.7), top = filter('hp', 7600, 0.7), sheen = eq('high', 9000, 2); let s = 0, slow = 0;
  const up = 1 - Math.exp(-1 / (SR * 0.004)), down = 1 - Math.exp(-1 / (SR * 0.11)), fast = 1 - Math.exp(-1 / (SR * 0.0008)), rel = 1 - Math.exp(-1 / (SR * 0.045)), avg = 1 - Math.exp(-1 / (SR * 0.35));
  return x => {
    let v = clear(nose(mud(chest(hp(x, 0)))));
    // s and sh sounds: only this band goes down, only while it is loud
    const h = hiss(v, 0), ah = Math.abs(h); s += (ah > s ? fast : rel) * (ah - s); if (s > 0.02) v -= h * (1 - Math.pow(0.02 / s, 0.6));
    // even loudness: a quick hand for peaks and a slow hand for the whole phrase
    const a = Math.abs(v); env += (a > env ? up : down) * (a - env); slow += avg * (a - slow); const g = (env > 0.07 ? Math.pow(0.07 / env, 0.45) : 1) * (slow > 0.03 ? Math.pow(0.03 / slow, 0.12) : 1);
    v = Math.tanh(v * g * 1.5) / 1.32;
    // computer voices end at 12 kHz: soft new overtones give back the air on top
    const e = split(v, 0); return sheen(v + top(Math.tanh(e * 5) * 0.2, 0) * 0.34) * 1.1;
  };
}
