// Keeps the memory of a drawing process small.
// The map keeps a cut-out of every wall and thing that stands in front of somebody, one for each size of the camera (Stage.mask in library/map/stage.ts).
// While the camera goes nearer the size is new in every picture, so in a long shot these cut-outs filled 3 to 7 GB for each process (31 December 2026: the PC ran out of memory).
// This file is not part of PICTURE_CODE on purpose: it changes no picture, so finished shots stay valid.
import type { Painter } from './drawing.ts';

/** A store that forgets what was not used for some pictures. */
export class ShortMemory<V> extends Map<string, V> {
  private used = new Map<string, number>();
  private picture = 0;
  get(key: string): V | undefined { const v = super.get(key); if (v !== undefined) this.used.set(key, this.picture); return v; }
  set(key: string, v: V): this { this.used?.set(key, this.picture); return super.set(key, v); }
  clear(): void { this.used?.clear(); super.clear(); }
  /** Call it after every picture. keep = for how many pictures an unused thing stays. */
  next(keep = 2): void { for (const [key, at] of this.used) if (this.picture - at >= keep) { this.used.delete(key); this.delete(key); } this.picture++; }
}

interface WithStage { stage?: { masks?: Map<string, unknown> }; map?: WithStage }
/** Gives the map of this painter a short memory. Returns what must be called after every picture; the other drawings have nothing to forget. */
export function forgetful(r: Painter): () => void {
  const q = r as unknown as WithStage, stage = (q.map ?? q).stage;
  if (!(stage?.masks instanceof Map)) return () => {};
  const short = new ShortMemory<unknown>(); stage.masks = short; return () => short.next();
}
