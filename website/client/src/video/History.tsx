// What happened with this video, day by day.
import { useDiaryQuery } from '../app/api.ts';
import { dateWords, timeWords } from '../app/lib.ts';
import { Bones, Empty } from '../ui/parts.tsx';
import { useThis } from './VideoPage.tsx';

export function History() {
  const v = useThis(), { data } = useDiaryQuery(v._id), days = [...new Set(data?.map(a => new Date(a.at).toDateString()))], made = v.runs.map(r => ({ _id: r.time, at: r.time, text: `${r.quality === 'final' ? 'Final video' : 'Preview'} made by the engine` })), rows = [...(data ?? []), ...made.filter(m => !data?.some(a => Math.abs(Date.parse(a.at) - Date.parse(m.at)) < 60_000))].sort((a, b) => b.at.localeCompare(a.at)), all = [...new Set([...days, ...rows.map(r => new Date(r.at).toDateString())])].sort((a, b) => Date.parse(b) - Date.parse(a));
  return <section className="card pad diary">{!data ? <Bones n={3} h={50} /> : rows.length ? all.map(d => <section key={d}><h3>{dateWords(new Date(d), true)}</h3><ul>{rows.filter(r => new Date(r.at).toDateString() === d).map(r => <li key={r._id}><time className="tiny faint num">{timeWords(r.at)}</time><span>{r.text}</span></li>)}</ul></section>) : <Empty title="Nothing written yet">Every change that you make here is noted from now on.</Empty>}</section>;
}
