// One sound player for the whole website: it keeps playing while you go from page to page.
import { useEffect, useState, useSyncExternalStore } from 'react';
import { mediaUrl, soundUrl } from '../app/lib.ts';
import { play, store, stop, tune } from '../app/store.ts';
import { complain } from '../ui/ask.ts';
import type { Color, FileInfo } from '../../../shared/types.ts';

export const sound = new Audio(); sound.preload = 'metadata';
let time = 0, length = 0; const ears = new Set<() => void>(), tell = () => { time = sound.currentTime; length = Number.isFinite(sound.duration) ? sound.duration : 0; ears.forEach(f => f()); };
for (const e of ['timeupdate', 'seeked', 'loadedmetadata', 'durationchange', 'emptied']) sound.addEventListener(e, tell);
sound.addEventListener('ended', () => store.dispatch(tune({ playing: false }))); sound.addEventListener('pause', () => { if (!sound.ended) store.dispatch(tune({ playing: false })); }); sound.addEventListener('play', () => { claim(sound); store.dispatch(tune({ playing: true })); });
sound.addEventListener('error', () => { if (store.getState().player.track) { complain(new Error('This sound cannot be played.')); store.dispatch(stop()); } });
const listen = (f: () => void) => { ears.add(f); return () => { ears.delete(f); }; };
export const useSoundTime = () => { const t = useSyncExternalStore(listen, () => time), d = useSyncExternalStore(listen, () => length); return { t, d }; };

/** Only one thing plays at a time: whoever starts, stops the one before. */
let now: HTMLMediaElement | null = null;
export const claim = (el: HTMLMediaElement) => { if (now && now !== el && !now.paused) now.pause(); now = el; };

let loaded = '';
store.subscribe(() => {
  const { track, playing, volume, speed, muted, loop } = store.getState().player, src = !track ? '' : track.place === 'voice' ? track.path : mediaUrl(track.place, track.path, track.v);
  sound.volume = volume; sound.muted = muted; sound.loop = loop; if (sound.playbackRate !== speed) sound.playbackRate = speed;
  if (src !== loaded) { loaded = src; if (src) { sound.src = src; sound.playbackRate = speed; } else { sound.pause(); sound.removeAttribute('src'); sound.load(); } }
  if (src && playing && sound.paused) void sound.play().catch(() => store.dispatch(tune({ playing: false }))); else if (!playing && !sound.paused) sound.pause();
});
export const playFile = (f: FileInfo, info = '', to = '', color: Color | 'none' = 'none') => store.dispatch(play({ place: f.place, path: f.path, name: f.name, info, v: f.mtime, to, color }));

// the sound curves are kept, so a list does not ask twice
const curves = new Map<string, Promise<number[]>>();
export function useCurve(place: string, path: string, v: number, wanted = true): number[] | null {
  const key = soundUrl(place, path, v), [got, setGot] = useState<{ key: string; p: number[] } | null>(null);
  useEffect(() => { if (!wanted) return; if (place === 'voice') { setGot({ key, p: [] }); return; } let on = true, c = curves.get(key); if (!c) { c = fetch(key).then(r => (r.ok ? r.json() as Promise<number[]> : [])).catch(() => []); curves.set(key, c); } void c.then(p => { if (on) setGot({ key, p }); }); return () => { on = false; }; }, [key, place, wanted]);
  return got?.key === key ? got.p : null;
}
