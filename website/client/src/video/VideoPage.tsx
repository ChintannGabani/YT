// The page of one video: name, steps, and eight tabs.
import { ChevronRight, Ellipsis, FileUp } from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate, useOutletContext, useParams } from 'react-router';
import { FOLDER_STAGES, STAGES, STAGE_ABOUT, STAGE_NAME, type VideoPage } from '../../../shared/types.ts';
import { useVideoQuery } from '../app/api.ts';
import { clock, cx, videoUrl, when } from '../app/lib.ts';
import { open, useSend } from '../app/store.ts';
import { useMenu } from '../ui/menu.tsx';
import { Bone, Btn, ChannelMark, Empty, IconBtn, colorOf, useChannel } from '../ui/parts.tsx';
import { StepBtn, renameVideo, setStage, videoItems } from './actions.tsx';

export const useThis = () => useOutletContext<VideoPage>();
function Steps({ v }: { v: VideoPage }) { const at = STAGES.indexOf(v.stage); return <ol className="steps" aria-label="Steps">{STAGES.map((s, i) => <li key={s} className={cx(i < at && 'done', i === at && 'at')}><button type="button" disabled={i === 0 || i === at} aria-current={i === at ? 'step' : undefined} title={i === 0 || i === at ? STAGE_ABOUT[s] : `Move to "${STAGE_NAME[s]}". ${STAGE_ABOUT[s]}`} onClick={() => void setStage(v._id, FOLDER_STAGES[i - 1])}><i /><span>{STAGE_NAME[s]}</span></button></li>)}</ol>; }
export function VideoPageView() {
  const p = useParams(), id = `${p.channel}/${p.slug}`, { data, error, isLoading } = useVideoQuery(id), v = data?._id === id ? data : undefined, c = useChannel(p.channel), go = useNavigate(), send = useSend(), m = useMenu(() => (v ? videoItems(v, go) : []), 'What to do with this video');
  if (error && !v) return <div className="page"><Empty title="This video is not here" action={<Btn kind="sun" to="/videos">All videos</Btn>}>{(error as { text: string }).text}</Empty></div>; if (isLoading || !v) return <div className="page"><Bone h={90} /><div style={{ height: 16 }} /><Bone h={460} /></div>;
  const tabs: [string, string, (number | string)?][] = [['', 'Overview'], ['story', 'Story'], ['voices', 'Voices', v.voices?.lines ? `${v.voices.ready}/${v.voices.lines}` : undefined], ['pictures', 'Pictures and sound', v.pictures.length + v.sounds.length || undefined], ['upload', 'Upload texts', `${v.kitDone}/${v.kitAll}`], ['files', 'Files', v.files], ['numbers', 'Numbers', v.numbers.length || undefined], ['history', 'History']];
  return <div className={cx('page video-page', colorOf(c))}><header className="video-head"><div className="row wrap"><nav className="crumbs small grow" aria-label="Where you are"><Link to="/videos">Videos</Link><ChevronRight size={14} /><Link to={`/channels/${v.channel}`} className="row gap6"><ChannelMark channel={c} size={20} />{c?.name ?? v.channel}</Link><ChevronRight size={14} /><span className="faint mono cut">{v.slug}</span></nav><div className="row"><Btn className="pc" icon={<FileUp size={17} />} onClick={() => send(open({ name: 'upload', video: id }))}>Add files</Btn><StepBtn video={v} /><IconBtn className="pc" label="What to do with this video" {...m.button}><Ellipsis size={20} /></IconBtn>{m.menu}</div></div>
    <div className="title-row"><div className="title-box"><button type="button" className="title" title="Change the title" onClick={() => void renameVideo(v)}><h1 lang="hi">{v.title}</h1></button><p className="small soft">{[v.subtitle, v.duration ? clock(v.duration) : '', v.format === 'short' ? 'Short' : '', v.planned && v.stage !== 'uploaded' ? `planned ${when(v.planned)}` : '', v.aside ? 'put aside' : ''].filter(Boolean).join('  ·  ')}</p></div><Steps v={v} /></div>
    <nav className="tabs" aria-label="Parts of this video">{tabs.map(([to, name, n]) => <NavLink key={to} to={videoUrl(id, to)} end={to === ''}>{name}{n !== undefined ? <span className="count num">{n}</span> : null}</NavLink>)}</nav></header><Outlet key={id} context={v} /></div>;
}
