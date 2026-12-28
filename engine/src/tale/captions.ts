// Reads the text of a teacher video on YouTube, the same way you would: opens the page in a clean Edge or Chrome window without a face and copies "Show transcript".
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT, StudioError, ensureDir } from '../util.ts';

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
export function videoId(url: string): string { const m = /(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([\w-]{11})/.exec(url) ?? /^([\w-]{11})$/.exec(url.trim()); if (!m) throw new StudioError('This is no YouTube link. It must look like https://youtu.be/abcdefghijk'); return m[1]; }
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/usr/bin/microsoft-edge', '/usr/bin/chromium'];
export interface Captions { id: string; title: string; channel: string; file: string; rows: number }
export async function readCaptions(url: string): Promise<Captions> {
  const id = videoId(url), exe = EDGE.find(f => fs.existsSync(f)), out = path.join(ensureDir(path.join(ROOT, 'tmp', 'captions')), `${id}.txt`); if (fs.existsSync(out)) { const l = fs.readFileSync(out, 'utf8').split('\n'); return { id, title: l[0]?.replace(/^# /, '') ?? '', channel: l[1] ?? '', file: out, rows: l.length - 3 }; }
  if (!exe) throw new StudioError('Microsoft Edge or Google Chrome was not found. It is needed to read the text of the video.'); const home = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-edge-')), port = 9400 + Math.floor(Math.random() * 400), p = spawn(exe, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${home}`, '--no-first-run', '--no-default-browser-check', '--mute-audio', '--window-size=1400,1000', '--lang=en-US', 'about:blank'], { stdio: 'ignore' });
  try {
    let page: string | undefined; for (let i = 0; i < 40 && !page; i++) { await sleep(400); try { page = ((await (await fetch(`http://127.0.0.1:${port}/json`)).json()) as { type: string; webSocketDebuggerUrl: string }[]).find(x => x.type === 'page')?.webSocketDebuggerUrl; } catch { /* not open yet */ } } if (!page) throw new StudioError('The browser did not open.');
    const ws = new WebSocket(page); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; }); let n = 0; const wait = new Map<number, (x: { result?: { result?: { value?: unknown } } }) => void>(); ws.onmessage = e => { const m = JSON.parse(String(e.data)); wait.get(m.id)?.(m); wait.delete(m.id); };
    const send = (method: string, params: object = {}) => new Promise<{ result?: { result?: { value?: unknown } } }>(r => { wait.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); }), run = async (expression: string) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.result?.value;
    await send('Page.enable'); await send('Page.navigate', { url: `https://www.youtube.com/watch?v=${id}&hl=en` }); await sleep(4500); for (let i = 0; i < 25; i++) { if (await run(`!!document.querySelector('ytd-watch-metadata #expand, ytd-text-inline-expander #expand')`)) break; await sleep(1000); } await sleep(2500);
    const said = await run(`(async()=>{const z=ms=>new Promise(r=>setTimeout(r,ms));window.scrollTo(0,400);await z(1200);[...document.querySelectorAll('ytd-watch-metadata #expand, ytd-text-inline-expander #expand')].forEach(x=>x.click());await z(1500);[...document.querySelectorAll('button')].filter(x=>/transcript/i.test((x.innerText||'')+(x.ariaLabel||'')))[0]?.click();await z(6000);return JSON.stringify({title:document.title.replace(/ - YouTube$/,''),channel:document.querySelector('ytd-channel-name a')?.innerText?.trim()||'',rows:[...document.querySelectorAll('ytd-transcript-segment-renderer, transcript-segment-view-model')].map(e=>(e.innerText||'').replace(/\\n+/g,' ').trim())})})()`), j = JSON.parse(String(said ?? '{}')) as { title?: string; channel?: string; rows?: string[] };
    await send('Browser.close').catch(() => {}); if (!j.rows?.length) throw new StudioError('This video shows no text (no captions), or YouTube did not open it.'); fs.writeFileSync(out, `# ${j.title}\n${j.channel}\n\n${j.rows.join('\n')}`); return { id, title: j.title ?? '', channel: j.channel ?? '', file: out, rows: j.rows.length };
  } finally { try { p.kill(); } catch { /* already closed */ } await sleep(600); try { fs.rmSync(home, { recursive: true, force: true }); } catch { /* Edge still holds a file */ } }
}
