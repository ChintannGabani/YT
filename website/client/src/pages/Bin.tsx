// The bin: everything that was deleted. It can come back, until you empty the bin.
import { ArchiveRestore, Clapperboard, File, Folder, Lightbulb, StickyNote, Trash2, Tv, type LucideIcon } from 'lucide-react';
import type { BinItem } from '../../../shared/types.ts';
import { useBinQuery, useBringBackMutation, useDestroyMutation, useEmptyBinMutation } from '../app/api.ts';
import { ago, bytes, plural } from '../app/lib.ts';
import { run, sure } from '../ui/ask.ts';
import { Bones, Btn, Empty, IconBtn } from '../ui/parts.tsx';

const ICON: Record<BinItem['what'], LucideIcon> = { video: Clapperboard, file: File, folder: Folder, channel: Tv, idea: Lightbulb, note: StickyNote };
export function BinPage() {
  const { data } = useBinQuery(), [back] = useBringBackMutation(), [destroy] = useDestroyMutation(), [empty, { isLoading }] = useEmptyBinMutation(), size = data?.reduce((n, i) => n + i.size, 0) ?? 0;
  return <div className="page narrow"><div className="page-head"><div className="grow"><h1>Bin</h1><p>{data?.length ? `${plural(data.length, 'thing')}, ${bytes(size)}. ` : ''}What you delete waits here and can come back.</p></div>{data?.length ? <Btn kind="bad" icon={<Trash2 size={17} />} busy={isLoading} onClick={async () => { if (await sure({ title: 'Empty the bin?', text: `${plural(data.length, 'thing')} (${bytes(size)}) are deleted from this computer. They cannot come back.`, button: 'Delete for ever', bad: true })) await run(empty(), 'The bin is empty'); }}>Empty the bin</Btn> : null}</div>
    {!data ? <Bones n={3} h={64} /> : data.length ? <ul className="card bin-list">{data.map(i => { const I = ICON[i.what]; return <li key={i._id} className="row"><span className="past-icon"><I size={18} /></span><div className="grow"><b className="cut" lang="hi">{i.name}</b><span className="tiny faint cut">{i.what}, {bytes(i.size)}, deleted {ago(i.at)}{i.from ? `, from ${i.from}` : ''}</span></div><Btn kind="s" icon={<ArchiveRestore size={16} />} onClick={() => void run(back(i._id), 'It is back')}>Bring back</Btn><IconBtn label="Delete for ever" onClick={async () => { if (await sure({ title: 'Delete it for ever?', text: `"${i.name}" is deleted from this computer. It cannot come back.`, button: 'Delete for ever', bad: true })) await run(destroy(i._id), 'Deleted'); }}><Trash2 size={17} /></IconBtn></li>; })}</ul> : <Empty title="The bin is empty">Nothing was deleted.</Empty>}</div>;
}
