// Looks at every shot like a careful viewer and reports what is wrong in the picture: a cut face, words on a face, a speaker who
// cannot be seen, feet that do not stand on the floor, arms that jump, two shots that look the same. It uses the same camera,
// people and words as the real video, but it paints nothing, so a two-minute film takes seconds.
import type { Film } from './film.ts';
import type { Timeline } from './types.ts';
import { usesBox } from './channel.ts';

import { newCanvas } from './draw.ts';
import { Renderer } from './frame.ts';
import { solve } from '../library/characters/model.ts';
import { clamp } from './util.ts';

export type FlawKind = 'cut-face' | 'hidden-speaker' | 'small-speaker' | 'words-on-face' | 'faces-overlap' | 'floating' | 'jump' | 'hand-outside' | 'same-picture';
export interface Flaw { kind: FlawKind; shot: string; at: number; text: string }
type Box = [number, number, number, number];   // x0, y0, x1, y1, 0 to 1 of the picture

const area = (b: Box) => Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]), both = (a: Box, b: Box): Box => [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])];
const FULL: Box = [0, 0, 1, 1], STEP = 1 / 15;   // people are drawn 15 times a second
const NOTE: Record<FlawKind, (who: string) => string> = {
  'cut-face': w => `the face of ${w} is cut by the edge of the picture. Use a wider framing, another "focus", or move the actor.`,
  'hidden-speaker': w => `${w} speaks but cannot be seen. Set the camera "focus" to ${w}, or use a wider framing.`,
  'small-speaker': w => `${w} speaks but is very small. Use "medium" or "full".`,
  'words-on-face': w => `words cover the face of ${w}. Change the framing, give the card (or "titleCard") another "y", or move the actor.`,
  'faces-overlap': w => `the faces of ${w} cover each other. Put them further apart.`,
  floating: w => `the feet of ${w} are not on the floor.`,
  jump: w => `${w} jumps in one moment. Give the action more time, or do not start two actions together.`,
  'hand-outside': w => `the hand of ${w} leaves the picture in the middle of the gesture. Use a wider framing.`,
  'same-picture': w => `looks nearly the same as shot "${w}" before it, so the cut feels like a mistake. Change the framing or the focus.`,
};

export function checkPictures(film: Film, tl: Timeline, only?: string[]): Flaw[] {
  if (usesBox(film.drawing)) return [];   // the drawings with a box have their own look at every shot: check.ts in library/map, library/clay and library/paint, part of "studio check"
  const R = new Renderer(film, tl, 'preview', () => ({ open: 0, wide: 0, round: 0 })), out: Flaw[] = [], short = tl.format === 'short', asp = short ? 9 / 16 : 16 / 9, PW = short ? 180 : 320, PH = Math.round(PW / asp), cv = newCanvas(PW, PH), c = cv.getContext('2d', { willReadFrequently: true } as never) as ReturnType<typeof cv.getContext>;
  const name = (id: string) => film.cast[id]?.name ?? id; let before: { id: string; scene: number; cx: number; cy: number; vh: number; who: string } | null = null;
  tl.shots.forEach((shot, i) => {
    const held = new Map<string, { t0: number; n: number }>(), told = new Set<string>(), last = new Map<string, { x: number; y: number }[]>(), look = !only || only.includes(shot.id);
    /** Reports a fault once per person, and only when it stays for some time. */
    const see = (kind: FlawKind, who: string, t: number, bad: boolean, stay: number, step: number) => { const k = `${kind}|${who}`; if (!bad) { held.delete(k); return; } const h = held.get(k) ?? { t0: t, n: 0 }; h.n++; held.set(k, h); if (h.n * step >= stay && !told.has(k)) { told.add(k); if (look) out.push({ kind, shot: shot.id, at: h.t0, text: NOTE[kind](who) }); } };
    const framing = shot.spec.camera?.framing ?? 'wide', n = Math.max(1, Math.floor(shot.dur / STEP)), slow = 4;
    for (let k = 0; k < n; k++) {
      const t = k * STEP, now = R.peek(i, t), v = now.view, sx = (x: number) => 0.5 + (x - v.cx) / v.vw, sy = (y: number) => 0.5 + (y - v.cy) / v.vh, full = k % slow === 0, gap = STEP * slow;
      const people = now.actors.map(a => { const sk = solve(a.puppet.b, a.rig), X = (p: { x: number }) => a.x + p.x * a.scale * a.facing, Y = (p: { y: number }) => a.y + p.y * a.scale, r = a.puppet.b.headRy * a.scale, hx = X(sk.head), hy = Y(sk.head); return { a, sk, X, Y, r, plan: now.plans.find(p => p.id === a.id)!, face: [sx(hx - r * 0.62), sy(hy - r * 0.35), sx(hx + r * 0.62), sy(hy + r * 0.88)] as Box, hx, hy }; });
      const moving = (p: typeof people[number], pad = 0) => p.plan.moves.some(m => t > m.t0 - pad && t < m.t1 + pad), hug = now.plans.some(p => p.hugs.some(h => t > h.t - 0.5 && t < h.t + h.dur + 0.9));
      // ---- every drawing: arms, head and feet may not jump, feet stand on the floor
      for (const p of people) {
        const { a, sk } = p, H = p.r, pts = [sk.hand.near, sk.hand.far, sk.elbow.near, sk.elbow.far, sk.head, sk.ankle.near, sk.ankle.far].map(q => ({ x: p.X(q), y: p.Y(q) })), old = last.get(a.id), run = moving(p); last.set(a.id, pts);
        const turned = p.plan.facings.some(f => t >= f.t - 0.05 && t < f.t + 0.5) || p.plan.gaze.some(f => f.own && t >= f.t - 0.05 && t < f.t + 0.5);
        if (old && !turned && !(a.rig.kneel ?? 0)) { const d = pts.map((q, j) => Math.hypot(q.x - old[j].x, q.y - old[j].y) / H), lim = [2.6, 2.6, 1.6, 1.6, 0.75, 1.5, 1.5]; see('jump', name(a.id), t, d.some((x, j) => x > lim[j] + (run ? 0.8 : 0)), 0, STEP); }
        if (a.rig.sit < 0.05 && !(a.rig.kneel ?? 0) && a.rig.ground) { const low = Math.max(sk.ankle.near.y, sk.ankle.far.y) + a.puppet.b.footH; see('floating', name(a.id), t, Math.abs(low) > H * 0.16, 0.2, STEP); }
      }
      if (!full) continue;
      // ---- faces: inside the picture, not under words, not under each other
      let ink: Uint8ClampedArray | null = null; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, PW, PH); now.words(c, PW, PH);
      if (shot.lines.length || shot.title || shot.endCard || shot.actions.some(q => q.do === 'card')) { c.setTransform(1, 0, 0, 1, 0, 0); ink = c.getImageData(0, 0, PW, PH).data; }
      const covered = (b: Box) => { if (!ink) return 0; const x0 = Math.floor(clamp(b[0]) * PW), x1 = Math.ceil(clamp(b[2]) * PW), y0 = Math.floor(clamp(b[1]) * PH), y1 = Math.ceil(clamp(b[3]) * PH); const veil = Math.min(ink[3], ink[(PW - 1) * 4 + 3], ink[ink.length - 1]); let hit = 0, all = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { all++; if (ink[(y * PW + x) * 4 + 3] > veil + (255 - veil) * 0.45) hit++; } return all ? hit / all : 0; };
      const T = shot.start + t, talk = shot.lines.find(l => T >= l.start && T < l.end && l.who !== 'narrator');
      for (const p of people) {
        const w = name(p.a.id), part = area(both(p.face, FULL)) / area(p.face), away = moving(p, 0.25), speaks = talk?.who === p.a.id;
        see('cut-face', w, t, part > 0.1 && part < 0.86 && !away, 0.5, gap);
        see('words-on-face', w, t, part > 0.5 && covered(p.face) > 0.13, 0.3, gap);
        see('hidden-speaker', w, t, speaks && part <= 0.1 && !away, 0.8, gap);
        see('small-speaker', w, t, speaks && part > 0.5 && p.r * 2 / v.vh < (short ? 0.05 : 0.062), 1, gap);
        for (const side of ['near', 'far'] as const) { const g = p.plan.gestures.find(q => t > q.t + 0.3 && t < q.t + q.dur && q.def[side]?.angles), h = p.sk.hand[side], s = p.sk.shoulder[side], x = sx(p.X(h)), y = sy(p.Y(h)); see('hand-outside', w, t, !!g && framing !== 'close' && framing !== 'extreme' && (x < -0.01 || x > 1.01 || y < -0.01) && sx(p.X(s)) > 0.05 && sx(p.X(s)) < 0.95, 0.4, gap); }
        for (const q of people) if (q.a.id > p.a.id) see('faces-overlap', `${w} and ${name(q.a.id)}`, t, !hug && !moving(p) && !moving(q) && part > 0.5 && area(both(p.face, q.face)) / Math.min(area(p.face), area(q.face)) > 0.3, 0.5, gap);
      }
      if (k === 0) {
        const who = people.map(p => `${p.a.id}${Math.round(p.a.x / 90)}`).sort().join(), same = before && before.scene === shot.scene && before.who === who && who && Math.abs(before.vh / v.vh - 1) < 0.1 && Math.hypot(before.cx - v.cx, before.cy - v.cy) < v.vh * 0.06 && !shot.fadeIn;
        if (same) see('same-picture', before!.id, 0, true, 0, 1);
      }
      if (k + slow >= n) before = { id: shot.id, scene: shot.scene, cx: v.cx, cy: v.cy, vh: v.vh, who: people.map(p => `${p.a.id}${Math.round(p.a.x / 90)}`).sort().join() };
    }
  });
  return out;
}

