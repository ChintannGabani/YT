// Tells every open page what changed, so nobody has to press "reload".
import type { Request, Response } from 'express';

export type Tag = 'Home' | 'Channels' | 'Videos' | 'Ideas' | 'Notes' | 'Files' | 'Jobs' | 'Bin' | 'Activity' | 'Settings' | 'Rules' | 'Versions' | 'Tales' | 'Desk' | 'Voices' | 'VoiceTools';
const open = new Set<Response>();

export function connect(req: Request, res: Response) {
  res.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store', connection: 'keep-alive' });
  res.write('retry: 1500\nevent: hello\ndata: {}\n\n'); open.add(res); req.on('close', () => open.delete(res));
}
const send = (event: string, data: unknown) => { const s = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`; for (const r of open) r.write(s); };
setInterval(() => { for (const r of open) r.write(': still here\n\n'); }, 25_000).unref();

// many changes in one moment become one message
let tags = new Set<Tag>(), timer: NodeJS.Timeout | null = null;
export function changed(...t: Tag[]) {
  for (const x of t) tags.add(x); if (timer) return;
  timer = setTimeout(() => { send('change', { tags: [...tags] }); tags = new Set(); timer = null; }, 120);
}
export const jobNews = (job: unknown) => send('job', job);
export const taskNews = (task: unknown) => send('task', task);
export const closeAll = () => { for (const r of open) r.end(); open.clear(); };
