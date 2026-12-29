// Questions to you ("Are you sure?", "New name?") that a button can wait for, and one place for messages and errors.
import type { Fault } from '../app/api.ts';
import { api } from '../app/api.ts';
import { open, store, toast } from '../app/store.ts';

const waiting = new Map<string, (v: string | null) => void>(); let n = 0;
export const answer = (id: string, v: string | null) => { waiting.get(id)?.(v); waiting.delete(id); };
export const sure = (q: { title: string; text: string; button: string; bad?: boolean }) => new Promise<boolean>(ok => { const id = `q${++n}`; waiting.set(id, v => ok(v !== null)); store.dispatch(open({ name: 'confirm', id, ...q })); });
/** A question with two good answers: 'yes' is the yellow button, 'other' the one before it. */
export const either = (q: { title: string; text: string; button: string; other: string }) => new Promise<'yes' | 'other' | null>(ok => { const id = `q${++n}`; waiting.set(id, v => ok(v as 'yes' | 'other' | null)); store.dispatch(open({ name: 'confirm', id, ...q })); });
export const askText = (q: { title: string; text?: string; label: string; value?: string; button: string; area?: boolean }) => new Promise<string | null>(ok => { const id = `q${++n}`; waiting.set(id, ok); store.dispatch(open({ name: 'ask', id, ...q, value: q.value ?? '' })); });

export const say = (text: string, more: { undo?: string; to?: string; toText?: string } = {}) => { store.dispatch(toast({ text, ...more })); };
export const complain = (e: unknown) => { const f = e as Partial<Fault> & Error; store.dispatch(toast({ text: f.text ?? f.message ?? 'Something went wrong.', bad: true })); };
/** Runs a change and shows a message, or the reason why it did not work. Gives back the result, or null. */
export async function run<T>(p: { unwrap: () => Promise<T> }, good?: string | ((r: T) => string)): Promise<T | null> { try { const r = await p.unwrap(); if (good) say(typeof good === 'function' ? good(r) : good); return r; } catch (e) { complain(e); return null; } }
/** Files that wait for the upload window. They cannot live in the store, because they are not plain data. */
export const dropped = new Map<string, File[]>();

/** Sends one file. "onPart" tells how much has arrived. */
export function sendFile(dir: string, file: File, name: string, onPart: (p: number) => void): { done: Promise<string>; stop: () => void } {
  const x = new XMLHttpRequest(); const done = new Promise<string>((ok, no) => {
    x.open('PUT', `/api/files/upload?${new URLSearchParams({ dir, name })}`); x.setRequestHeader('x-sutradhar', '1'); x.setRequestHeader('content-type', 'application/octet-stream'); x.upload.onprogress = e => onPart(e.lengthComputable ? e.loaded / e.total : 0);
    x.onload = () => { let r: { path?: string; error?: string } = {}; try { r = JSON.parse(x.responseText); } catch { /* below */ } if (x.status < 300 && r.path) ok(r.path); else no(new Error(r.error ?? 'The file could not be saved.')); }; x.onerror = () => no(new Error('The connection to the website program was lost.')); x.onabort = () => no(new Error('Stopped.')); x.send(file);
  }); return { done, stop: () => x.abort() };
}
export const refresh = (...t: Parameters<typeof api.util.invalidateTags>[0]) => { store.dispatch(api.util.invalidateTags(t)); };
