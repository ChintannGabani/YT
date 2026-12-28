// All pictures and sounds of a video, to look at and listen to.
import { Images, Mic, Music } from 'lucide-react';
import { plural, videoUrl } from '../app/lib.ts';
import { open, show, useSend } from '../app/store.ts';
import { SoundRow } from '../media/Wave.tsx';
import { FileTile } from '../pages/Home.tsx';
import { Btn, Empty, useChannel } from '../ui/parts.tsx';
import { startWork } from './actions.tsx';
import { useThis } from './VideoPage.tsx';

export function Pictures() {
  const v = useThis(), send = useSend(), c = useChannel(v.channel), sheets = v.pictures.filter(p => /^stills/.test(p.name)), others = v.pictures.filter(p => !/^stills/.test(p.name)), voice = v.sounds.filter(s => /voice/.test(s.role)).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })), rest = v.sounds.filter(s => !/voice/.test(s.role));
  return <div className="stack gap16"><section className="card pad"><div className="row wrap"><h2 className="grow">Pictures</h2>{v.has.script ? <Btn kind="s" icon={<Images size={16} />} onClick={() => void startWork('stills', v)}>{sheets.length ? 'Make them again' : 'Make one picture of every shot'}</Btn> : null}<Btn kind="s" onClick={() => send(open({ name: 'upload', video: v._id }))}>Add pictures</Btn></div>
    {sheets.map((s, i) => <figure key={s._id} className="sheet"><button type="button" title="Look at it big" onClick={() => send(show({ list: v.pictures, at: v.pictures.indexOf(s) }))}><img src={`/api/files/picture/videos/${s.path}?w=${i ? 1280 : 1920}&v=${s.mtime}`} alt="All shots of the film on one sheet" loading="lazy" /></button><figcaption className="tiny faint">{s.name}</figcaption></figure>)}{others.length ? <div className="reel wrap">{others.map(f => <FileTile key={f._id} f={f} list={v.pictures} onOpen={() => { send(show({ list: v.pictures, at: v.pictures.indexOf(f) })); }} />)}</div> : null}{!v.pictures.length ? <Empty title="No pictures yet">{v.has.script ? 'The engine can draw one picture of every shot in about a minute.' : 'They come with the script.'}</Empty> : null}</section>
    <section className="card pad"><h2>Sounds</h2>{v.sounds.length ? <>{voice.length ? <><h3 className="sub"><Mic size={16} />Voices <span className="faint small">{plural(voice.length, 'recording')}</span></h3>{voice.map(s => <SoundRow key={s._id} file={s} info={s.role} to={videoUrl(v._id)} color={c?.color} />)}</> : null}{rest.length ? <><h3 className="sub"><Music size={16} />Music and effects</h3>{rest.map(s => <SoundRow key={s._id} file={s} info={s.role} to={videoUrl(v._id)} color={c?.color} />)}</> : null}</> : <p className="small soft" style={{ marginTop: 6 }}>No own recordings. The voice of the engine is inside the video. You can drop recordings on this page.</p>}</section></div>;
}
