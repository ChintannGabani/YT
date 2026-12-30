// People of the "toon" drawing: the bones, clothes and acts of the clay people, but drawn like a cartoon.
// A big round head, large eyes, flat colours in two tones and a dark ink line. The room around them stays a real room with real light.
// The face is not modelled: eyes, brows and mouth are painted new for every picture and lie on the head like stickers, so every feeling is clear.
import { clamp, lerp, smooth } from '../../src/util.ts';
import { add, all, ball, col, cross, join, lathe, len, mix3, move, mul, place, size, sub, tube, turnX, turnY, turnZ, unit, at, type M34, type Mat, type Mesh, type V3 } from './shape.ts';
import { Sculpt, pose, type Skin } from './sculpt.ts';
import { BONE, WEARS, dress, joints, sizeOf, type Look, type Mood, type Pose } from './people.ts';
import { line, thing, type Thing } from './film.ts';

const B = BONE, SIDES = [1, -1] as const;
/** What people of this drawing can wear: everything of the clay people, and more. */
export const TOON_WEARS = [...WEARS, 'cap', 'topi', 'gamchha', 'apron', 'jhumka', 'tikka'];

// ------------------------------------------------------------------ stuff
const flat = (id: string, o: Partial<Mat> = {}): Mat => ({ id: `toon-${id}`, toon: true, rough: 0.9, spec: 0, wrap: 0, ...o });
const SKIN = flat('skin'), HAIR = flat('hair'), PLAIN = flat('plain'), GOLD = flat('gold', { spec: 0.5, rough: 0.3 }), PAINT = flat('paint', { noShadow: true, two: true });
const known = new Map<Mat, Mat>();
/** The flat version of any stuff. Printed cloth keeps its print, metal keeps a clean bright spot. */
export function asToon(m: Mat): Mat {
  let t = known.get(m); if (t || m.toon || m.glow || m.kind) return t ?? m; const print = m.tex && ['checks', 'flowers', 'stripes'].includes(m.tex) ? m.tex : undefined;
  t = flat(`${m.id}`, { tex: print, round: m.round, two: m.two, spec: (m.spec ?? 0) > 0.12 ? 0.5 : 0, noShadow: m.noShadow }); known.set(m, t); return t;
}

// ------------------------------------------------------------------ the head. Middle of the head = 0, z = to the front, metres on a grown person
const kind = (l: Look) => ({ f: l.sex === 'f', old: l.age === 'old', kid: l.age === 'child', big: l.build === 'big', thin: l.build === 'thin' });
function skull(s: Sculpt, l: Look, c: string | V3) {
  const { f, kid, big, thin } = kind(l), j = (l.jaw ?? 1) * (f ? 0.93 : 1), fat = big ? 1.13 : thin ? 0.9 : 1; s.set({ c, bone: B.head, k: 0.07 }).egg([0, 0.056, -0.014], [0.15, 0.142, 0.147]).egg([0, kid ? -0.026 : -0.038, 0.01], [(kid ? 0.126 : 0.113) * j * fat, kid ? 0.092 : 0.1, 0.114], { k: 0.085 });
  if (!kid) s.ball([0, -0.108, 0.046], (f ? 0.031 : 0.04) * j, { k: 0.075 }); if (big) s.egg([0, -0.115, 0.02], [0.082, 0.04, 0.075], { k: 0.05 });
}
/** Height of the face as a small table: everything that is painted lies on it. */
const GRID = { x0: -0.168, y0: -0.172, nx: 85, ny: 100, d: 0.004 };
function table(s: Sculpt): Float32Array { const g = new Float32Array(GRID.nx * GRID.ny); for (let j = 0; j < GRID.ny; j++) for (let i = 0; i < GRID.nx; i++) { const x = GRID.x0 + i * GRID.d, y = GRID.y0 + j * GRID.d; let a = 0, b = 0.22; for (let q = 0; q < 13; q++) { const m = (a + b) / 2; if (s.at(s.lumps, x, y, m) < 0) a = m; else b = m; } g[j * GRID.nx + i] = a; } return g; }
const high = (g: Float32Array, x: number, y: number) => { const u = clamp((x - GRID.x0) / GRID.d, 0, GRID.nx - 1.001), v = clamp((y - GRID.y0) / GRID.d, 0, GRID.ny - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * GRID.nx + i; return (g[k] * (1 - a) + g[k + 1] * a) * (1 - b) + (g[k + GRID.nx] * (1 - a) + g[k + GRID.nx + 1] * a) * b; };
/** Where hair starts, going round the head: 0 = forehead, 1.57 = ear, 3.14 = neck. */
const LINE: Record<string, [number, number][]> = {
  m: [[0, 0.132], [0.42, 0.134], [0.72, 0.112], [0.95, 0.064], [1.18, 0.018], [1.36, -0.022], [1.56, 0.048], [1.9, 0.02], [2.35, -0.045], [3.15, -0.066]], old: [[0, 0.168], [0.35, 0.166], [0.62, 0.158], [0.9, 0.092], [1.15, 0.03], [1.38, -0.014], [1.58, 0.05], [1.95, 0.016], [2.4, -0.05], [3.15, -0.068]],
  boy: [[0, 0.112], [0.5, 0.112], [0.8, 0.088], [1.1, 0.034], [1.36, 0.0], [1.56, 0.046], [1.95, 0.012], [2.4, -0.05], [3.15, -0.07]], f: [[0, 0.142], [0.3, 0.137], [0.65, 0.11], [0.95, 0.062], [1.22, 0.016], [1.48, -0.004], [1.75, -0.016], [2.1, -0.034], [2.5, -0.056], [3.15, -0.076]],
};
const along = (l: [number, number][], a: number) => { let i = 0; while (i < l.length - 2 && l[i + 1][0] < a) i++; return lerp(l[i][1], l[i + 1][1], smooth((a - l[i][0]) / (l[i + 1][0] - l[i][0]))); };
const rigid = (s: Sculpt, m: Mat, cell: number): Mesh => { const k = s.mesh(cell, m); return { p: k.p, n: k.n, c: k.c, uv: null, r: null, i: k.i, mat: m }; };
function hairOf(l: Look, cell: number): Mesh[] {
  const style = l.hair ?? (l.sex === 'f' ? 'bun' : 'short'), has = new Set(l.wears ?? []), c = col(l.hairColor ?? (l.age === 'old' ? '#e4e0d8' : '#1f1512')), hi: V3 = [c[0] * 1.9 + 0.012, c[1] * 1.9 + 0.01, c[2] * 1.9 + 0.012]; if (style === 'none' || has.has('monkeycap')) return [];
  const s = new Sculpt(), out: Mesh[] = [], long = ['bun', 'braid', 'braids', 'loose'].includes(style), row = LINE[long ? 'f' : style === 'boy' ? 'boy' : l.age === 'old' ? 'old' : 'm'], low = has.has('cap') || has.has('topi') || has.has('turban'); s.grow = 0.045;
  // one light band runs round the hair, as painters do it
  const shine = (x: number, y: number, z: number, q: V3): V3 => { const a = Math.atan2(x, z + 0.02), wave = 0.012 * Math.abs(Math.sin(a * 7 + 0.6)) + 0.006 * Math.sin(a * 17), t = smooth(1 - Math.abs(y - 0.128 - wave) / 0.011) * smooth((z + 0.09) / 0.08); return mix3(q, hi, t * 0.75); };
  skull(s, l, c); s.tint = shine;
  if (style === 'bald') s.extra = (x, y, z, d) => { if (d > 0.06) return d - 0.02; const an = Math.atan2(Math.abs(x), z + 0.004), bot = lerp(0.028, -0.055, smooth((an - 1.7) / 0.45)), edge = 0.046 - Math.hypot(Math.max(0, 1.95 - an) * 0.085, y - (0.076 + bot) / 2 + 0.012 * smooth((an - 1.4) / 1.2)) * lerp(1, 0.62, smooth((an - 1.7) / 0.6)); return Math.max(d - 0.02 * (0.3 + 0.7 * smooth(edge / 0.02)), -edge * 0.8); };
  else { const thick = low ? 0.012 : style === 'boy' ? 0.022 : long ? 0.016 : 0.019; s.extra = (x, y, z, d) => { if (d > 0.07) return d - thick; const an = Math.atan2(Math.abs(x), z + 0.004), edge = y - along(row, an), up = smooth(edge / 0.028), top = smooth((y - 0.09) / 0.09), part = long ? 0.011 * Math.exp(-((x / 0.0055) ** 2)) * smooth((z + 0.03) / 0.05) * top : 0; return Math.max(d - thick * (0.4 + 0.6 * up) * (long || low ? 1 : 1 + 0.45 * top) + part, -edge * 0.8); }; }
  out.push(rigid(s, HAIR, cell)); const more = new Sculpt(); more.set({ c, bone: B.head, k: 0.012 }); more.tint = shine;
  if (!low) {
    if (style === 'short') more.line([[-0.085, 0.148, 0.098], [-0.03, 0.196, 0.104], [0.045, 0.202, 0.092], [0.11, 0.156, 0.062]], t => 0.03 - 0.012 * Math.abs(t - 0.45) * 2);
    if (style === 'messy') for (const [x, y, z, a, b, d] of [[-0.09, 0.15, 0.085, -0.03, 0.035, 0.03], [-0.045, 0.185, 0.095, -0.012, 0.045, 0.035], [0.01, 0.198, 0.095, 0.012, 0.05, 0.032], [0.062, 0.18, 0.085, 0.032, 0.042, 0.026], [0.108, 0.14, 0.06, 0.042, 0.028, 0.012], [-0.12, 0.12, 0.03, -0.045, 0.025, 0.0], [-0.06, 0.2, 0.01, -0.02, 0.045, -0.012], [0.04, 0.205, 0.0, 0.02, 0.045, -0.016], [0.12, 0.13, -0.02, 0.04, 0.024, -0.02], [0, 0.18, -0.09, 0, 0.032, -0.045], [-0.08, 0.14, -0.09, -0.03, 0.02, -0.035], [0.08, 0.14, -0.09, 0.03, 0.02, -0.035]] as const) more.sausage([x, y, z], [x + a, y + b, z + d], 0.03, 0.0045);
    if (style === 'boy') for (const [x, y, w] of [[-0.082, 0.09, 0.022], [-0.043, 0.076, 0.025], [0.0, 0.082, 0.026], [0.043, 0.074, 0.025], [0.084, 0.092, 0.022]] as const) more.sausage([x * 0.72, 0.172, 0.084], [x * 1.08 + 0.01, y + 0.014, Math.sqrt(Math.max(0.002, 0.0216 - x * x)) + 0.004], w * 1.15, 0.0045);
  }
  if (style === 'bun') { const y = l.age === 'old' ? 0.012 : 0.056; more.egg([0, y, -0.186], [0.062, 0.058, 0.044]); more.tint = undefined; }
  if (style === 'braids') for (const q of SIDES) { for (let i = 0; i < 6; i++) more.ball([q * (0.147 + 0.012 * Math.sin(i * 0.6)), -0.034 - i * 0.034, -0.014 + i * 0.006], 0.0265 - i * 0.0015, { k: 0.006 }); more.sausage([q * 0.15, -0.25, 0.018], [q * 0.146, -0.285, 0.024], 0.016, 0.006); }
  if (style === 'braid') { for (let i = 0; i < 11; i++) more.ball([0.004 * (i % 2 ? 1 : -1), -0.03 - i * 0.036, -0.166 - 0.006 * Math.sin(i * 0.3)], 0.031 - i * 0.0012, { k: 0.007 }); more.sausage([0, -0.43, -0.166], [0, -0.47, -0.16], 0.017, 0.006); }
  if (style === 'loose') { for (const q of SIDES) for (let i = 0; i < 6; i++) { const u = i / 5, z = 0.05 - u * 0.19, x = q * (0.142 - 0.075 * u * u); more.line([[x * 0.95, 0.05, z], [x * 1.05, -0.08, z], [x * 1.07, -0.2, z + 0.006], [x * 0.98, -0.29 - 0.02 * Math.sin(i * 3.1), z + 0.012]], t => 0.034 * (1 - t * t * 0.72), { k: 0.012 }); } more.line([[0, 0.02, -0.16], [0, -0.14, -0.168], [0, -0.3, -0.158]], t => 0.055 - 0.022 * t, { k: 0.03 }); }
  if (more.lumps.length) out.push(rigid(more, HAIR, cell * 0.92)); return out;
}
function beardOf(l: Look, cell: number): Mesh[] {
  const b = l.beard ?? 'none', c = l.hairColor ?? (l.age === 'old' ? '#e4e0d8' : '#1f1512'); if (b === 'none' || b === 'stubble') return []; const s = new Sculpt(), y0 = -0.047, full = b !== 'mustache', w = l.build === 'big' ? 1.22 : 1; s.set({ c, bone: B.head, k: 0.008 });
  for (const q of SIDES) s.line([[q * 0.002, y0 + 0.004, 0.139], [q * 0.024 * w, y0 + 0.003, 0.136], [q * 0.047 * w, y0 - 0.005, 0.122], [q * 0.066 * w, y0 + (full ? -0.02 : 0.006), 0.102]], t => 0.0135 * w * (1 - 0.72 * t * t));
  if (full) { const L = b === 'white-beard' ? 0.07 : 0.03; for (const q of SIDES) s.line([[q * 0.141, 0.0, 0.03], [q * 0.128, -0.055, 0.046], [q * 0.096, -0.104, 0.062], [q * 0.045, -0.13 - L * 0.5, 0.074], [0, -0.138 - L, 0.076]], t => 0.014 + 0.016 * t); s.egg([0, -0.13 - L * 0.4, 0.066], [0.06, 0.03 + L * 0.5, 0.03], { k: 0.02 }); }
  return [rigid(s, HAIR, cell)];
}
/** Things on the head. */
function headWear(l: Look, cell: number, g: Float32Array): Mesh[] {
  const out: Mesh[] = [], has = new Set(l.wears ?? []), C = l.colors ?? [], T = (path: V3[], r: number, c: string, m = PLAIN, closed = false) => tube(path, r, m, c, 8, closed), z = (x: number, y: number) => high(g, x, y);
  if (has.has('cap')) { // the cap of a policeman: stiff crown, red band, black peak, a small badge
    const c = C[3] ?? '#b08a4e'; out.push(place(lathe([[0.143, 0.092], [0.151, 0.096], [0.156, 0.146], [0.15, 0.15]], PLAIN, C[4] ?? '#a8262a', 40, 0), move(0, 0, -0.012)), place(lathe([[0.15, 0.144], [0.166, 0.158], [0.188, 0.196], [0.184, 0.212], [0.12, 0.226], [0, 0.228]], PLAIN, c, 40, 0), all(move(0, 0, -0.012), turnX(-0.05))));
    const s = new Sculpt(); s.set({ c: '#17130f', bone: B.head, k: 0.004 }).egg([0, 0.092, 0.142], [0.116, 0.0095, 0.066], { inv: turnX(-0.34) }); out.push(rigid(s, flat('peak', { spec: 0.5, rough: 0.3 }), cell)); out.push(place(ball(0.017, GOLD, '#e8b53c', 14, 1.25), all(move(0, 0.166, 0.158), size(1, 1, 0.5)))); }
  if (has.has('topi')) { const s = new Sculpt(), c = C[3] ?? '#f4f0e6'; s.set({ c, bone: B.head, k: 0.02 }).egg([0, 0.15, -0.014], [0.128, 0.078, 0.16]).box([0, 0.06, -0.01], [0.3, 0.052, 0.3], 0.01, { cut: true, k: 0.008 }); s.box([0, 0.228, -0.01], [0.004, 0.014, 0.12], 0.002, { cut: true, k: 0.02 }); out.push(rigid(s, PLAIN, cell)); }
  if (has.has('monkeycap')) { const s = new Sculpt(), c = C[3] ?? '#5a3a2c'; s.set({ c, bone: B.head, k: 0.03 }).egg([0, 0.058, -0.016], [0.172, 0.166, 0.17]).egg([0, -0.045, 0.004], [0.142, 0.115, 0.134], { k: 0.06 }); s.egg([0, -0.005, 0.2], [0.112, 0.118, 0.14], { cut: true, k: 0.008 }); s.ball([0, 0.244, -0.014], 0.034, { k: 0.006, c: C[4] ?? c }); out.push(rigid(s, PLAIN, cell * 1.2)); }
  if (has.has('turban')) { const s = new Sculpt(), c = C[3] ?? '#d9692e'; s.set({ c, bone: B.head, k: 0.012 }).egg([0, 0.128, -0.016], [0.158, 0.098, 0.162]).box([0, -0.015, 0], [0.4, 0.1, 0.4], 0.01, { cut: true, k: 0.02 }); for (let i = 0; i < 5; i++) { const h = 0.104 + i * 0.03, a0 = i * 1.1; s.line(Array.from({ length: 17 }, (_, j) => { const a = a0 + j / 16 * Math.PI * 2, r = 0.152 - i * i * 0.0042; return [Math.sin(a) * r * 1.02, h + Math.sin(a + i * 1.3) * 0.024, Math.cos(a) * r * 1.06 - 0.016] as V3; }), 0.026); } s.box([0.03, -0.03, -0.19], [0.036, 0.11, 0.01], 0.008, { k: 0.01 }); out.push(rigid(s, PLAIN, cell * 1.2)); }
  if (has.has('veil')) { const s = new Sculpt(), c = C[2] ?? C[0] ?? '#8f2f2a'; s.set({ c: C[0] ?? c, bone: B.head, k: 0.04 }).egg([0, 0.06, -0.034], [0.171, 0.162, 0.176]).skirt([0, -0.25, -0.05], [0, 0.06, -0.034], [0.2, 0.14, 0.17, 0.172], { k: 0.05, fold: [7, 0.008, 1, 0.9] }); s.egg([0, -0.055, 0.17], [0.124, 0.222, 0.158], { cut: true, k: 0.015, c }).egg([0, -0.26, 0.13], [0.15, 0.13, 0.14], { cut: true, k: 0.03, c }); out.push(rigid(s, asToon({ id: 'cloth-veil', tex: l.print && ['checks', 'flowers', 'stripes'].includes(l.print) ? l.print : undefined }), cell * 1.35)); }
  if (has.has('glasses')) { const y = 0.03, r = 0.045; for (const q of SIDES) { out.push(T(Array.from({ length: 33 }, (_, i) => { const a = i / 32 * 6.2832, x = q * 0.056 + Math.cos(a) * r, v = y + Math.sin(a) * r * 0.98; return [x, v, z(x * 0.96, v) * 0.35 + z(q * 0.05, y) * 0.65 + 0.014] as V3; }), 0.0036, C[5] ?? '#241a16', PLAIN, true), T([[q * 0.1, y + 0.01, z(q * 0.095, y) + 0.012], [q * 0.146, y + 0.012, 0.05], [q * 0.156, y + 0.004, 0]], 0.0034, C[5] ?? '#241a16')); } out.push(T([[-0.012, y + 0.008, z(0, y) + 0.012], [0, y + 0.013, z(0, y) + 0.015], [0.012, y + 0.008, z(0, y) + 0.012]], 0.0034, C[5] ?? '#241a16')); }
  if (has.has('earrings')) for (const q of SIDES) out.push(place(ball(0.0085, GOLD, '#e8b53c', 12), move(q * 0.158, -0.028, -0.004)));
  if (has.has('jhumka')) for (const q of SIDES) out.push(place(lathe([[0.002, 0.02], [0.006, 0.012], [0.016, 0], [0.0175, -0.004], [0, -0.004]], GOLD, '#e8b53c', 16, 0), move(q * 0.16, -0.05, -0.004)), place(ball(0.007, GOLD, '#e8b53c', 10), move(q * 0.158, -0.026, -0.004)));
  if (has.has('ribbons')) for (const q of SIDES) { const c = C[4] ?? '#e23b3b', s = new Sculpt(), y = (l.hair ?? '') === 'braids' ? -0.238 : 0.12; s.set({ c, bone: B.head, k: 0.006 }).egg([q * 0.15 - 0.024, y, 0.024], [0.025, 0.018, 0.011], { inv: turnZ(0.4) }).egg([q * 0.15 + 0.024, y, 0.024], [0.025, 0.018, 0.011], { inv: turnZ(-0.4) }).ball([q * 0.15, y, 0.03], 0.0105); out.push(rigid(s, PLAIN, cell * 0.7)); }
  return out;
}

// ------------------------------------------------------------------ the whole figure
export interface ToonBody { skins: Skin[]; look: Look; scale: number; tall: number; headScale: number; head: { solid: Mesh[]; grid: Float32Array; skin: V3 } }
/** A towel on the shoulder and an apron: extra cloth on the body. */
function extraCloth(l: Look, cell: number): Skin[] {
  const has = new Set(l.wears ?? []), out: Skin[] = [], C = l.colors ?? [], fat = l.build === 'big' ? (l.age === 'child' ? 1.2 : 1.46) : 1, strip = (s: Sculpt, pts: V3[], bones: number[], wide: number, n: V3[]) => { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], y = unit(sub(b, a)), x = unit(cross(y, unit(n[i]))), q = cross(x, y); s.set({ bone: bones[i], k: 0.022 }).box(mix3(a, b, 0.5), [wide, len(sub(b, a)) / 2 + 0.02, 0.0105], 0.01, { inv: Float64Array.of(x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, q[0], q[1], q[2], 0) }); } };
  if (has.has('gamchha')) { const s = new Sculpt(); s.set({ c: C[4] ?? '#d8483a' }); strip(s, [[0.108, 0.9, 0.118 * fat], [0.106, 1.05, 0.12 * fat], [0.104, 1.18, 0.09], [0.106, 1.262, 0.0], [0.1, 1.17, -0.092], [0.098, 1.0, -0.114]], [B.spine, B.chest, B.chest, B.chest, B.chest], 0.05, [[0, 0, 1], [0, 0, 1], [0, 0.6, 1], [0, 0.7, -1], [0, 0, -1]]); out.push(s.mesh(cell, asToon({ id: 'cloth-gamchha', tex: 'checks', round: false }))); }
  if (has.has('apron')) { const s = new Sculpt(); s.set({ c: C[4] ?? '#f0e6d0', bone: B.chest, k: 0.02 }); strip(s, [[0, 0.56, 0.152 * fat], [0, 0.74, 0.14 * fat], [0, 0.95, 0.118 * fat], [0, 1.14, 0.105 * fat]], [B.hips, B.hips, B.spine], 0.1, [[0, 0, 1], [0, 0, 1], [0, 0, 1]]); out.push(s.mesh(cell, PLAIN)); }
  return out;
}
export function buildToon(l: Look, cell = 0.0085, fine = 0.0062): ToonBody {
  const z = sizeOf(l), s = new Sculpt(), { f, old, kid } = kind(l), skin = col(l.skin ?? '#b5774c'), n = (l.nose ?? 1) * (f ? 0.86 : 1) * (kid ? 0.76 : 1) * (old ? 1.12 : 1); skull(s, l, skin); const front = table(s);
  for (const q of SIDES) s.egg([q * 0.151, 0.008, -0.008], [0.021, 0.037 * (old ? 1.15 : 1), 0.027], { k: 0.012 }).dye([q * 0.163, 0.006, -0.004], [0.012, 0.024, 0.016], mix3(skin, col('#7a2f22'), 0.45), 0.7, 0.01);
  s.egg([0, -0.012, high(front, 0, -0.012) + 0.004 * n], [0.0205 * n, 0.0175 * n, 0.021 * n], { k: 0.012 }).dye([0, -0.014, high(front, 0, -0.012) + 0.02 * n], [0.012, 0.01, 0.01], mix3(skin, col('#b8402e'), 0.4), 0.5, 0.018);
  for (const q of SIDES) s.dye([q * 0.088, -0.03, high(front, q * 0.088, -0.03)], [0.02, 0.013, 0.02], '#d2513c', kid ? 0.5 : f ? 0.36 : 0.18, 0.016); if ((l.beard ?? 'none') === 'stubble') s.dye([0, -0.085, 0.08], [0.08, 0.05, 0.06], '#3a2a24', 0.3, 0.03);
  const base = rigid(s, SKIN, fine), grid = table(s), wear = headWear(l, fine, grid), skins = [...dress(l, cell, true), ...extraCloth(l, cell)].map(q => ({ ...q, mat: asToon(q.mat) }));
  return { skins, look: l, scale: z.scale, tall: z.tall, headScale: z.head, head: { solid: [base, ...hairOf(l, fine * 0.8), ...beardOf(l, fine * 0.7), ...wear], grid, skin } };
}

// ------------------------------------------------------------------ feelings: how far the lids are open, how the brows stand, the shape of the mouth
interface Mien { up: number; low: number; slant?: number; in: number; out: number; w: number; curve: number; open?: number; skew?: number; teeth?: boolean; pupil?: number; arc?: boolean; tears?: boolean; sweat?: boolean; wave?: boolean }
const MIEN: Record<Mood, Mien> = {
  calm: { up: 0.83, low: 0.97, in: 0, out: 0, w: 0.025, curve: 0.005 }, happy: { up: 0.9, low: 0.76, in: 0.007, out: 0.005, w: 0.038, curve: 0.017 }, laugh: { up: 0.9, low: 0.4, arc: true, in: 0.014, out: 0.01, w: 0.047, curve: 0.016, open: 0.036, teeth: true }, sad: { up: 0.68, low: 1, slant: 0.34, in: 0.013, out: -0.01, w: 0.024, curve: -0.011 }, worried: { up: 0.96, low: 1, slant: 0.12, in: 0.017, out: -0.005, w: 0.023, curve: -0.006, wave: true, sweat: true },
  angry: { up: 0.72, low: 0.86, slant: -0.42, in: -0.017, out: 0.01, w: 0.029, curve: -0.01 }, shock: { up: 1.2, low: 1.12, in: 0.028, out: 0.024, w: 0.021, curve: -0.002, open: 0.034, pupil: 0.62 }, sly: { up: 0.52, low: 0.72, slant: -0.06, in: -0.006, out: 0.018, w: 0.031, curve: 0.009, skew: 0.012 }, cry: { up: 0.42, low: 0.8, slant: 0.36, in: 0.021, out: -0.012, w: 0.034, curve: -0.017, open: 0.02, tears: true },
  sleep: { up: -0.2, low: 1, in: 0, out: 0, w: 0.02, curve: 0.003 }, scared: { up: 1.1, low: 1.05, slant: 0.16, in: 0.027, out: 0.003, w: 0.032, curve: -0.008, open: 0.015, pupil: 0.55, teeth: true, sweat: true }, stare: { up: 1.05, low: 1.02, in: 0.006, out: 0.006, w: 0.018, curve: 0, pupil: 0.62 }, grin: { up: 0.86, low: 0.72, slant: -0.05, in: 0.002, out: 0.013, w: 0.05, curve: 0.021, open: 0.013, teeth: true }, dream: { up: -0.2, low: 1, in: 0.009, out: 0.004, w: 0.034, curve: 0.014 },
};
const WHITE = col('#fdf9f0'), DARK: V3 = [0.016, 0.0085, 0.0075], RED = col('#6a1620'), TONGUE = col('#df6a6c'), DROP = col('#8fd0f0');
type P2 = [number, number];
/** A person who can be drawn: gives the meshes of this moment, with the ink lines round them. */
export class ToonFigure {
  readonly body: ToonBody; private cache: Mesh[] = []; headAt: M34 = Float64Array.of(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0); private brow: V3; private t = 0;
  constructor(body: ToonBody) { this.body = body; this.brow = col(body.look.hairColor ?? (body.look.age === 'old' ? '#cfcac0' : '#1f1512')); }
  // ---- painting on the head
  private on(x: number, y: number, off: number): { p: V3; n: V3 } { const g = this.body.head.grid, e = 0.003, z = high(g, x, y), n = unit([-(high(g, x + e, y) - high(g, x - e, y)) / (2 * e), -(high(g, x, y + e) - high(g, x, y - e)) / (2 * e), 1]); return { p: [x + n[0] * off, y + n[1] * off, z + n[2] * off], n }; }
  private patch(nu: number, nv: number, f: (u: number, v: number) => P2, off: number, c: V3): Mesh {
    const n = (nu + 1) * (nv + 1), p = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), I = new Uint32Array(nu * nv * 6); let k = 0, o = 0; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, k += 3) { const [x, y] = f(i / nu, j / nv), q = this.on(x, y, off); p.set(q.p, k); N.set(q.n, k); C.set(c, k); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, d = a + nu + 1, e = d + 1; I[o++] = a; I[o++] = b; I[o++] = e; I[o++] = a; I[o++] = e; I[o++] = d; } return { p, n: N, c: C, uv: null, r: null, i: I, mat: PAINT };
  }
  /** A brush line over the face: w = half width at every place of the way. */
  private stroke(pts: P2[], w: (t: number) => number, off: number, c: V3): Mesh { const n = pts.length - 1, dirs = pts.map((_, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] as P2; }); return this.patch(n, 1, (u, v) => { const i = Math.round(u * n), k = (v * 2 - 1) * w(u); return [pts[i][0] + dirs[i][0] * k, pts[i][1] + dirs[i][1] * k]; }, off, c); }
  private face(q: Pose): Mesh[] {
    const { look: l } = this.body, { f, old, kid } = kind(l), m = MIEN[q.mood ?? 'calm'], out: Mesh[] = [], k = (kid ? 1.16 : old ? 0.9 : f ? 1.06 : 1) * (l.eye ?? 1), rx = 0.033 * k, ry = 0.0425 * k, EX = kid ? 0.058 : 0.055, EY = kid ? 0.022 : 0.032, ink = 0.0029, [lx, ly] = q.look ?? [0, 0], bl = clamp(q.blink ?? 0), curve = (n: number, g: (t: number) => P2): P2[] => Array.from({ length: n + 1 }, (_, i) => g(i / n));
    for (const s of SIDES) {
      const cx = s * EX, cy = EY, X = (a: number) => cx + rx * a, sl = (m.slant ?? 0) * -s;
      if (m.arc) { out.push(this.stroke(curve(14, t => { const a = t * 2 - 1; return [X(a * 1.02), cy - 0.012 + ry * 0.62 * (1 - a * a)]; }), t => 0.0056 * (0.45 + 0.55 * Math.sin(t * Math.PI)), 0.0024, DARK)); }
      else {
        const lid = lerp(clamp(m.up + (q.lids ?? 0) * 0.01 + ly * 0.08, -0.2, 1.3), -0.16, bl), low = lerp(m.low, 0.55, bl * 0.8), wide = m.up > 1.02 ? 1 + (m.up - 1) * 0.55 : 1, h = (a: number) => ry * wide * Math.sqrt(Math.max(0, 1 - a * a)), top = (a: number) => Math.min(cy + h(a), cy + ry * (lid * 2 - 1) * wide + sl * a * rx + 0.004 * (1 - a * a)), bot = (a: number) => Math.max(cy - h(a), cy - ry * wide * low - 0.003 * (a * a)), T = (a: number) => { const x = top(a), y = bot(a); return x < y ? (x + y) / 2 : x; }, Bo = (a: number) => { const x = top(a), y = bot(a); return x < y ? (x + y) / 2 : y; }, openAt = top(0) - bot(0), shut = openAt <= 0.003, lash0 = (a: number) => (shut ? cy - ry * (0.34 + 0.2 * (1 - a * a)) : T(clamp(a, -1, 1)));
        if (!shut) {
          out.push(this.patch(18, 8, (u, v) => { const a = u * 2 - 1; return [X(a), lerp(Bo(a), T(a), v)]; }, 0.0012, WHITE));
          const r = 0.0226 * k * (m.pupil ?? 1), px = cx + clamp(lx, -1, 1) * rx * 0.4 - s * 0.0035, py = cy - 0.002 + clamp(ly, -1, 1) * ry * 0.34, disc = (R: number, off: number, c: V3, ox = 0, oy = 0) => out.push(this.patch(12, 4, (u, v) => { const x = clamp(px + ox + R * (u * 2 - 1), cx - rx * 0.97, cx + rx * 0.97), d = x - px - ox, e = Math.sqrt(Math.max(0, R * R * 1.12 - d * d * 1.12)), a = clamp((x - cx) / rx, -1, 1), t = clamp(py + oy + e, Bo(a), T(a)), b = clamp(py + oy - e, Bo(a), T(a)); return [x, lerp(b, t, v)]; }, off, c));
          disc(r, 0.0018, l.eyes ? col(l.eyes) : [0.055, 0.02, 0.009]); disc(r * 0.6, 0.0023, [0.006, 0.004, 0.004]); disc(r * 0.33, 0.0029, WHITE, r * 0.36, r * 0.42);
          out.push(this.stroke(curve(16, t => { const a = t * 2 - 1; return [X(a), Bo(a)]; }), t => ink * 0.62 * (0.4 + 0.6 * Math.sin(t * Math.PI)), 0.0026, DARK));
        }
        const lash = f || kid ? 0.0098 : 0; out.push(this.stroke(curve(18, t => { const a = t * 2.06 - 1.03, out2 = a * s > 0.93; return [X(a) + (out2 ? s * lash * 0.6 : 0), lash0(a) + (out2 ? lash * (shut ? -0.2 : 0.55) : 0)]; }), t => ink * (f || kid ? 1.5 : 1.15) * (0.55 + 0.45 * Math.sin(t * Math.PI)), 0.0032, DARK));
        if (old) out.push(this.stroke(curve(8, t => [cx + (t * 2 - 1) * rx * 0.74, cy - ry * 1.2 - 0.005 * Math.sin(t * Math.PI)]), t => 0.0013 * Math.sin(t * Math.PI), 0.0016, mix3(this.body.head.skin, DARK, 0.62)));
      }
      // brows
      { const w = f ? 0.0044 : old ? 0.0092 : kid ? 0.0046 : 0.0082, y0 = cy + ry + 0.0165, lift = -bl * 0.003 + (m.up > 1 ? 0.004 : 0); out.push(this.stroke(curve(12, t => [s * (0.021 + t * 0.074), y0 + lift + lerp(m.in, m.out, smooth(t)) + Math.sin(Math.min(1, t * 1.15) * Math.PI) * 0.0095]), t => w * (0.62 + 0.5 * Math.sin(Math.min(1, t * 1.3 + 0.12) * Math.PI * 0.8)) * (1 - 0.62 * t * t), 0.0026, this.brow)); }
      if (m.tears) { const d = (this.t * 0.75 + (s > 0 ? 0 : 0.45)) % 1, y = cy - ry * 0.8 - 0.075 * d, r = 0.0088 * smooth(d * 5) * smooth((1 - d) * 5) + 0.0004; out.push(this.patch(8, 8, (u, v) => { const a = u * 6.2832; return [cx + s * 0.006 + Math.cos(a) * r * v * 0.8, y + Math.sin(a) * r * v + (Math.sin(a) > 0 ? Math.pow(Math.sin(a), 6) * r * v * 0.9 : 0)]; }, 0.003, DROP)); }
    }
    if (m.sweat) { const d = (this.t * 0.4) % 1, r = 0.0092 * smooth(d * 6) * smooth((1 - d) * 6) + 0.0004; out.push(this.patch(8, 8, (u, v) => { const a = u * 6.2832; return [0.108 + Math.cos(a) * r * v * 0.75, 0.085 - 0.03 * d + Math.sin(a) * r * v + (Math.sin(a) > 0 ? Math.pow(Math.sin(a), 6) * r * v : 0)]; }, 0.003, DROP)); }
    // nose: one small curve under it
    { const n = (l.nose ?? 1) * (f ? 0.8 : 1) * (kid ? 0.7 : 1); out.push(this.stroke(curve(8, t => [(t * 2 - 1) * 0.0125 * n, -0.0265 - 0.0045 * n * Math.sin(t * Math.PI)]), t => 0.0019 * (0.35 + 0.65 * Math.sin(t * Math.PI)), 0.0016, mix3(this.body.head.skin, DARK, 0.72))); }
    if ((l.wears ?? []).includes('bindi') || (l.wears ?? []).includes('tikka')) { const tik = (l.wears ?? []).includes('tikka'); out.push(this.patch(12, 3, (u, v) => { const a = u * 6.2832, r = v * 0.0075; return [Math.cos(a) * r * (tik ? 0.55 : 1), EY + ry + 0.022 + Math.sin(a) * r * (tik ? 2.2 : 1)]; }, 0.0024, col('#c4161f'))); }
    if ((l.wears ?? []).includes('nosepin')) out.push(this.patch(8, 2, (u, v) => { const a = u * 6.2832, r = v * 0.0036; return [-0.017 + Math.cos(a) * r, -0.016 + Math.sin(a) * r]; }, 0.004, col('#f0c14a')));
    // the mouth: a line when it is shut, a dark shape with teeth and tongue when it is open
    const talk = clamp(q.mouth ?? 0, 0, 1), rd = clamp(q.round ?? 0), my = (kid ? -0.062 : -0.07) + (l.beard && l.beard !== 'none' && l.beard !== 'stubble' ? -0.013 : 0), open = q.mouth !== undefined && q.mouth < 0 ? 0 : Math.max(talk > 0.05 ? (m.open ?? 0) * 0.45 + talk * 0.031 : m.open ?? 0, 0), W = m.w * (talk > 0.05 ? lerp(1, 0.62, rd) * (m.w < 0.028 ? 1.14 : 1) : 1), up = m.curve * (open > 0.012 ? 0.8 : 1), mid = (a: number) => my + up * (a * a - 0.45) + (m.skew ?? 0) * a + (m.wave ? 0.0026 * Math.sin(a * 9) : 0);
    if (open < 0.0028) { out.push(this.stroke(curve(18, t => { const a = t * 2 - 1; return [a * W, mid(a)]; }), t => 0.0031 * (0.4 + 0.6 * Math.sin(t * Math.PI)), 0.0024, DARK)); if (m.curve > 0.011) for (const s of SIDES) out.push(this.stroke(curve(5, t => [s * (W + 0.0005 + 0.004 * Math.sin(t * Math.PI)), mid(1) + 0.006 - t * 0.012]), t => 0.0019 * Math.sin(t * Math.PI), 0.0022, DARK)); }
    else {
      const e = (a: number) => Math.pow(Math.max(0, 1 - a * a), 0.5), top = (a: number) => mid(a) + open * (up > 0.006 ? 0.16 : 0.52) * e(a), bot = (a: number) => mid(a) - open * (up > 0.006 ? 1.12 : 0.76) * e(a), edge = curve(28, t => { const a = Math.cos(t * 6.2832), up2 = t < 0.5; return [a * W, up2 ? top(a) : bot(a)]; });
      out.push(this.patch(18, 6, (u, v) => { const a = u * 2 - 1; return [a * W, lerp(bot(a), top(a), v)]; }, 0.0014, RED)); const h = top(0) - bot(0);
      if (h > 0.013) out.push(this.patch(12, 3, (u, v) => { const a = (u * 2 - 1) * 0.62, y1 = bot(0) + h * 0.42 * Math.sqrt(Math.max(0, 1 - (a / 0.64) ** 2)), b = bot(a); return [a * W, lerp(b, Math.max(b, Math.min(y1, top(a))), v)]; }, 0.0019, TONGUE));
      if (m.teeth || h > 0.018) out.push(this.patch(14, 2, (u, v) => { const a = (u * 2 - 1) * 0.86, t = top(a), b = Math.max(bot(a), t - Math.min(0.0115, h * (m.teeth && h < 0.024 ? 0.62 : 0.3))); return [a * W, lerp(b, t, v)]; }, 0.0022, WHITE));
      out.push(this.stroke(edge, () => 0.0023, 0.0027, DARK));
    }
    return out;
  }
  /** root = where the feet are and where the person looks to. w = half width of the ink line in metres, t = time for tears and drops. */
  things(root: M34, q: Pose, w: number, t = 0, eye?: V3): Thing[] {
    const { body } = this, j = joints(body.look, root, q), M = j.bones.slice(), H = j.head, out: Thing[] = [], put = (m: Mesh, ink = w, back?: number) => { const g = thing(m); out.push(g); if (ink > 0) out.push(line(g, ink, eye, back)); }; this.headAt = H; this.t = t;
    for (const [hand, wr] of [[B.handL, 1], [B.handR, -1]] as const) { const p = at(M[hand], 0.418 * wr, 0.862, 0.008), S = all(move(...p), size(1.16), move(-p[0], -p[1], -p[2])); for (let i = 0; i < 4; i++) M[hand + i] = mul(S, M[hand + i]); }      // drawn hands are a little larger
    // the line of the clothes stands further back, or their folds get dotted lines
    body.skins.forEach((s, i) => { this.cache[i] = pose(s, M, this.cache[i]); const small = s.p.length < 9000; put(this.cache[i], small ? w * 0.75 : w, small ? 0.011 : 0.021); }); body.head.solid.forEach((m, i) => put(place(m, H), i ? w * 0.8 : w, i ? 0.02 : 0.011)); for (const m of this.face(q)) out.push(thing(place(m, H))); return out;
  }
  meshes(root: M34, q: Pose, t = 0): Mesh[] { return this.things(root, q, 0.0034 * this.body.scale, t).map(g => g.mesh); }
}
export { add, join, turnY, cross };
