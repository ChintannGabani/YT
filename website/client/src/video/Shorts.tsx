// A long video and its Shorts belong together: each one shows the way to the other.
import { ArrowRight, Smartphone } from 'lucide-react';
import { Link } from 'react-router';
import { STAGE_NAME, type VideoPage } from '../../../shared/types.ts';
import { useVideosQuery } from '../app/api.ts';
import { videoUrl } from '../app/lib.ts';
import { Cover } from '../ui/parts.tsx';

export function ShortsBox({ v }: { v: VideoPage }) {
  const { data } = useVideosQuery(), mother = v.parent ? data?.find(x => x._id === v.parent) : undefined, kids = (data ?? []).filter(x => x.parent === v._id), n = v.tale?.shorts ?? 0; if (v.parent ? !mother : !kids.length && !n) return null;
  return <section className="card pad stack shorts-box"><h2><Smartphone size={18} style={{ display: 'inline', verticalAlign: '-3px' }} /> {mother ? 'A Short of this video' : 'Shorts of this video'}</h2>{(mother ? [mother] : kids).map(x => <Link key={x._id} to={videoUrl(x._id)} className="row short-row"><Cover video={x} w={160} /><span className="grow"><b className="cut2" lang="hi">{x.title}</b><span className="tiny faint">{STAGE_NAME[x.stage]}{x.main ? '' : ', no film yet'}</span></span><ArrowRight size={16} /></Link>)}{!mother && n > kids.length ? <p className="small soft">{kids.length ? `${n - kids.length} more ${n - kids.length === 1 ? 'is' : 'are'} written` : `${n} ${n === 1 ? 'is' : 'are'} written`}. Read {n === 1 ? 'it' : 'them'} under <Link className="as-link" to={`${videoUrl(v._id, 'story')}?text=shorts`}>Story</Link>. The films come after the long video.</p> : null}{mother ? <p className="tiny faint">In YouTube Studio choose the long video under "Related video", so viewers can go there.</p> : null}</section>;
}
