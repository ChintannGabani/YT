// Every video that was made stays as a version. Open an older one at the same moment, see what changed, and go back to it.
import { History, Undo2 } from 'lucide-react';
import { useState } from 'react';
import type { FilmVersion, Render, VideoPage } from '../../../shared/types.ts';
import { useGoBackMutation } from '../app/api.ts';
import { ago, clock, cx } from '../app/lib.ts';
import { run, sure } from '../ui/ask.ts';
import { Btn } from '../ui/parts.tsx';

/** The newest version is the video that stands in "renders" today. */
export const isNow = (x: FilmVersion, all: FilmVersion[]) => x.n === all.at(-1)?.n;
/** An older version as a video for the player. */
export const asRender = (x: FilmVersion): Render => ({ path: x.path, name: `Version ${x.n}`, what: 'other', tag: x.tag, size: x.size, mtime: x.mtime, media: x.media ?? { duration: x.seconds, width: 0, height: 0, fps: 24, audio: true, video: true, codec: '' }, quality: null });
const KIND: Record<FilmVersion['what'], string> = { preview: 'Preview', final: 'Final video' };

export function Versions({ v, all, shown, onShow, onJump }: { v: VideoPage; all: FilmVersion[]; shown: number | null; onShow: (x: FilmVersion) => void; onJump: (t: number) => void }) {
  const [back, { isLoading }] = useGoBackMutation(), [more, setMore] = useState(0), x = all.find(y => y.n === shown), next = all.at(-1)!.n + 1, list = x && more !== x.n ? x.changed.slice(0, 10) : x?.changed ?? [];
  const goBack = async (y: FilmVersion) => { if (await sure({ title: `Go back to version ${y.n}?`, text: `The film, its script and its video become those of version ${y.n} again. This gets the number ${next}, and the newer versions stay too. People and places that were drawn better in the meantime stay as they are today.`, button: `Go back to version ${y.n}` })) await run(back({ id: v._id, version: y.n }), r => `Version ${y.n} is back. It is version ${r.version} now.`); };
  return <section className="card pad film-versions" id="versions"><h2 className="row"><History size={18} />Versions</h2><p className="small soft">{all.length > 1 ? 'Open another version: it starts at the same moment, so you see the difference.' : 'The next video gets the next number, and this one stays. Then you can compare them here.'}</p>
    <ul>{[...all].reverse().map(y => <li key={y.n} className={cx(y.n === shown && 'on')}><button type="button" aria-pressed={y.n === shown} onClick={() => onShow(y)}><b className="num">Version {y.n}</b>{isNow(y, all) ? <span className="chip good">Now</span> : null}<span className="grow small">{y.why || y.words}{y.why && y.words ? <em className="tiny faint">{y.words}</em> : null}</span><span className="tiny faint">{KIND[y.what]}{y.silent ? ', silent' : ''}, {clock(y.seconds)}<br />{ago(y.at)}</span></button></li>)}</ul>
    {x ? <div className="fv-more">{list.length ? <><h3>New in version {x.n}</h3><div className="row wrap">{list.map(c => <button key={c.id} type="button" className="chip" title={c.id} onClick={() => onJump(c.start)}><b className="num">{clock(c.start)}</b>{c.kind}</button>)}{x.changed.length > list.length ? <button type="button" className="chip" onClick={() => setMore(x.n)}>and {x.changed.length - list.length} more</button> : null}</div></> : null}{!isNow(x, all) ? <Btn className="pc" kind="s" icon={<Undo2 size={15} />} busy={isLoading} onClick={() => void goBack(x)}>Go back to version {x.n}</Btn> : null}</div> : null}
  </section>;
}
