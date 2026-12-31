// Every file of this video, sorted by what it is for.
import { AppWindow, Ellipsis, FileUp } from 'lucide-react';
import { useNavigate } from 'react-router';
import type { FileInfo } from '../../../shared/types.ts';
import { ago, bytes, clock } from '../app/lib.ts';
import { open, show, useSend } from '../app/store.ts';
import { fileItems, showInWindows } from '../media/files.tsx';
import { Bones, Btn, FilePicture, IconBtn } from '../ui/parts.tsx';
import { useMenu } from '../ui/menu.tsx';
import { useVideoFilesQuery } from '../app/video-files.ts';
import { startWork } from './actions.tsx';
import { useThis } from './VideoPage.tsx';

const GROUPS: [string, RegExp][] = [['Videos', /^(final video|preview)$/], ['Story and script', /^(story|script|notes)$/], ['Pictures', /picture|thumbnail/], ['Voice and sound', /voice/], ['For the upload', /upload|subtitles/], ['Reports of the engine', /^report$/]];
function Row({ f, list }: { f: FileInfo; list: FileInfo[] }) { const send = useSend(), m = useMenu(() => fileItems(f, list), f.name); return <li className="row f-row" onContextMenu={m.onContext}><button type="button" className="row grow" onClick={() => send(show({ list, at: list.indexOf(f) }))}><span className="pic small-pic"><FilePicture file={f} w={160} /></span><span className="grow"><b className="cut">{f.name}</b><span className="tiny faint cut">{f.role || 'file'}{f.kind !== 'image' && f.media?.duration ? `, ${clock(f.media.duration)}` : ''}{f.media?.width ? `, ${f.media.width} × ${f.media.height}` : ''}</span></span><span className="tiny faint num">{bytes(f.size)}</span><span className="tiny faint" style={{ width: 84, textAlign: 'right' }}>{ago(f.mtime)}</span></button><IconBtn label="What to do with this file" className="s" {...m.button}><Ellipsis size={17} /></IconBtn>{m.menu}</li>; }
export function VideoFiles() {
  const v = useThis(), send = useSend(), go = useNavigate(), files = useVideoFilesQuery(v._id); if (!files) return <Bones n={4} h={56} />;
  const rest = files.filter(f => !GROUPS.some(([, re]) => re.test(f.role)) && f.role !== 'website data'), groups = [...GROUPS.map(([n, re]) => [n, files.filter(f => re.test(f.role))] as const), ['Other files', rest] as const].filter(g => g[1].length);
  return <div className="stack gap16"><div className="row wrap"><p className="small soft grow">{bytes(v.size)}{v.work > 1e6 ? <>, and {bytes(v.work)} work files of the engine <button type="button" className="link-btn" onClick={() => void startWork('clean', v)}>Clean up</button></> : null}</p><Btn kind="s" icon={<AppWindow size={16} />} onClick={() => void showInWindows(v._id)}>Show in the file manager</Btn><Btn kind="s" onClick={() => void go(`/files?dir=${encodeURIComponent(v._id)}`)}>Folders</Btn><Btn kind="sun s" icon={<FileUp size={16} />} onClick={() => send(open({ name: 'upload', video: v._id }))}>Add files</Btn></div><div className="group-cols">{groups.map(([n, l]) => <section key={n} className="card pad"><h2>{n}</h2><ul>{l.map(f => <Row key={f._id} f={f} list={l as FileInfo[]} />)}</ul></section>)}</div></div>;
}
