// The website on your phone: only in your home Wi-Fi, only with a password, and only when you switch it on.
// The phone gets its own door (port 4410). It can look, watch, listen to voices, say yes or no, write notes and talk to Claude. Deleting, files, settings, engine work and closing are not possible there.
import type { Express, NextFunction, Request, Response } from 'express';
import crypto from 'node:crypto';
import http from 'node:http';
import os from 'node:os';
import { PHONE_PORT } from './config.ts';
import { recall, remember } from './db.ts';
import { changed } from './live.ts';
import { Problem } from './util.ts';
import type { Phone } from '../shared/types.ts';

interface Lock { salt: string; hash: string }
let server: http.Server | null = null, problem = '', tries: number[] = []; const inside = new Map<string, number>(), DAYS30 = 30 * 86_400_000;
/** The addresses of this computer in the home network. */
export const addresses = () => Object.values(os.networkInterfaces()).flat().filter(a => a && a.family === 'IPv4' && !a.internal && /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address)).map(a => a!.address);
export const isPhone = (q: Request) => q.socket.localPort === PHONE_PORT;
const hashOf = (p: string, salt: string) => crypto.scryptSync(p, salt, 32).toString('hex'), cookie = (q: Request) => /(?:^|;\s*)sutradhar=([\w-]{43})/.exec(q.headers.cookie ?? '')?.[1] ?? '';
const page = (text = '') => `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sutradhar</title><style>body{font:17px system-ui,sans-serif;background:#14213d;color:#fff;display:grid;place-items:center;min-height:100vh;margin:0}form{display:grid;gap:14px;width:min(320px,86vw)}input,button{font:inherit;padding:13px 15px;border-radius:12px;border:0}button{background:#f5b82e;color:#14213d;font-weight:700}p{margin:0;color:#ffd9d4;min-height:1.4em}</style><form method="post" action="/enter"><h1 style="margin:0">Sutradhar</h1><label for="p">Password</label><input id="p" name="password" type="password" autocomplete="current-password" autofocus required><button>Open</button><p role="alert">${text}</p></form></html>`;
/** What a phone may ask for. Everything else is closed. */
const LOOK = [/^\/$/, /^\/theme\.js$/, /^\/assets\//, /^\/[\w-]+\.(svg|png|ico|woff2|webmanifest)$/, /^\/fonts\//, /^\/media\//, /^\/api\/(live|status|home|search|channels|videos|ideas|notes|jobs|stories|activity|settings|bin)(\/|$)/, /^\/api\/voices\/(tools|[a-z0-9-]+\/[a-z0-9-]+)$/, /^\/api\/files\/(text|versions|library|picture|peek|sound|strip|strip-info)(\/|$)/, /^\/(videos|ideas|stories|calendar|channels|notes|engine|guide)(\/|$)/], VIDEO = '[a-z0-9-]+\\/[a-z0-9-]+';
const DO: [string, RegExp][] = [['POST', new RegExp(`^/api/videos/${VIDEO}/(yes|notes)$`)], ['POST', new RegExp(`^/api/voices/${VIDEO}/mark$`)], ['PATCH', new RegExp(`^/api/videos/${VIDEO}/notes/[^/]+$`)], ['POST', new RegExp(`^/api/stories/${VIDEO}/(task|choose|people)$`)], ['POST', /^\/api\/stories\/tasks\/[\w-]+\/(stop|again)$/]];

export async function guard(q: Request, r: Response, next: NextFunction) {
  if (!isPhone(q)) { next(); return; } const host = (q.headers.host ?? '').replace(/:\d+$/, ''), origin = q.headers.origin; r.setHeader('cache-control', 'no-store');
  if (!addresses().includes(host) && host !== '127.0.0.1') { r.status(403).end('Closed.'); return; } if (origin && origin !== `http://${q.headers.host}`) { r.status(403).end('Closed.'); return; }
  if (q.method === 'POST' && q.path === '/enter') {
    const now = Date.now(); tries = tries.filter(t => now - t < 600_000); if (tries.length >= 8) { r.status(429).type('html').send(page('Too many wrong passwords. Wait 10 minutes.')); return; } let body = ''; q.setEncoding('utf8'); for await (const d of q) { body += d; if (body.length > 2000) { r.status(413).end(); return; } }
    const lock = await recall<Lock>('phone-lock'), p = new URLSearchParams(body).get('password') ?? ''; if (!lock || !crypto.timingSafeEqual(Buffer.from(hashOf(p, lock.salt), 'hex'), Buffer.from(lock.hash, 'hex'))) { tries.push(now); r.status(401).type('html').send(page('This password is wrong.')); return; }
    const key = crypto.randomBytes(32).toString('base64url'); inside.set(key, now + DAYS30); r.setHeader('set-cookie', `sutradhar=${key}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${DAYS30 / 1000}`); r.redirect(303, '/'); return;
  }
  if ((inside.get(cookie(q)) ?? 0) < Date.now()) { if (q.path.startsWith('/api') || q.path.startsWith('/media')) r.status(401).json({ error: 'Enter the password first.' }); else r.status(401).type('html').send(page()); return; }
  if (['GET', 'HEAD'].includes(q.method)) { if (q.path !== '/api/stories/phone' && LOOK.some(l => l.test(q.path))) next(); else r.status(403).json({ error: 'This works only on the computer.' }); return; }
  if (q.headers['x-sutradhar'] !== '1' || !DO.some(([m, l]) => m === q.method && l.test(q.path))) { r.status(403).json({ error: 'This works only on the computer.' }); return; } next();
}
export const phoneState = async (): Promise<Phone> => ({ on: !!(await recall<boolean>('phone-on')), ready: !!server?.listening, password: !!(await recall<Lock>('phone-lock')), addresses: addresses().map(a => `http://${a}:${PHONE_PORT}`), problem });
export async function startPhone(app: Express) { stopPhone(); keep = app; if (!(await recall<boolean>('phone-on')) || !(await recall<Lock>('phone-lock'))) return; const s = http.createServer(app); s.on('error', e => { problem = (e as NodeJS.ErrnoException).code === 'EADDRINUSE' ? `Port ${PHONE_PORT} is busy.` : e.message; changed('Settings'); }); s.listen(PHONE_PORT, '0.0.0.0', () => { problem = ''; changed('Settings'); }); server = s; }
let keep: Express | null = null;
export function stopPhone() { server?.close(); server?.closeAllConnections(); server = null; }
export async function setPhone(on: boolean, password?: string): Promise<Phone> {
  if (password !== undefined) { if (password.length < 8) throw new Problem('The password needs at least 8 letters or numbers.'); const salt = crypto.randomBytes(16).toString('hex'); await remember('phone-lock', { salt, hash: hashOf(password, salt) }); inside.clear(); } if (on && !(await recall<Lock>('phone-lock'))) throw new Problem('Choose a password first.');
  await remember('phone-on', on); if (!on) { inside.clear(); stopPhone(); } else if (keep) { await startPhone(keep); for (let i = 0; i < 20 && !server?.listening && !problem; i++) await new Promise(ok => setTimeout(ok, 50)); } changed('Settings'); return phoneState();
}
