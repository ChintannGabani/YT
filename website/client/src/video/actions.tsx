// What you can do with a video: the same menu and the same "next step" button on every page.
import { AppWindow, Archive, ArchiveRestore, Clapperboard, Copy, FileUp, FolderPen, Pencil, Play, StickyNote, Trash2 } from 'lucide-react';
import { useNavigate, type NavigateFunction } from 'react-router';
import { ACTIONS, FOLDER_STAGES, STAGE_NAME, type Action, type Job, type Video, type YesStage } from '../../../shared/types.ts';
import { nextStep, type Step } from '../../../shared/next.ts';
import { api, useJobsQuery, useStartJobMutation } from '../app/api.ts';
import { today, videoUrl } from '../app/lib.ts';
import { open, store } from '../app/store.ts';
import { askText, run, say, sure } from '../ui/ask.ts';
import type { Item } from '../ui/menu.tsx';
import { Btn, Ring } from '../ui/parts.tsx';
import { showInWindows } from '../media/files.tsx';

const send = store.dispatch, e = api.endpoints;
export const setStage = (id: string, stage: Video['stage']) => run(send(e.editVideo.initiate({ id, change: { stage } })));
export async function binVideo(v: Video, go?: NavigateFunction) { if (!(await sure({ title: 'Move this video to the bin?', text: `"${v.title}" with all its files (${v.files}) goes to the bin. You can bring it back.`, button: 'Move to the bin', bad: true }))) return; const r = await run(send(e.dropVideo.initiate(v._id))); if (r) { if (location.pathname.startsWith(videoUrl(v._id))) void go?.('/videos'); say(`"${v.title}" is in the bin`, { undo: r._id }); } }
export async function renameVideo(v: Video) { const t = await askText({ title: 'New title', text: 'This is the name on this website. The words inside the film do not change.', label: 'Title', value: v.title, button: 'Save' }); if (t && t !== v.title) await run(send(e.editVideo.initiate({ id: v._id, change: { title: t } })), 'Title saved'); }
export async function renameFolder(v: Video, go?: NavigateFunction) { const s = await askText({ title: 'New folder name', text: 'Small English letters, numbers and "-". Claude and the engine use this name.', label: 'Folder', value: v.slug, button: 'Rename' }); if (!s || s === v.slug) return; const r = await run(send(e.moveVideo.initiate({ id: v._id, slug: s.toLowerCase() })), 'The folder has a new name'); if (r && location.pathname.startsWith(videoUrl(v._id))) void go?.(videoUrl(r._id), { replace: true }); }

export function videoItems(v: Video, go: NavigateFunction): Item[] {
  const channels = e.channels.select()(store.getState()).data ?? [];
  return [
    { name: 'Open', icon: <Clapperboard size={17} />, do: () => { void go(videoUrl(v._id)); } }, { name: 'Change the title', icon: <Pencil size={17} />, do: () => void renameVideo(v) }, { name: 'Add files', icon: <FileUp size={17} />, do: () => { send(open({ name: 'upload', video: v._id })); } }, { name: 'Show the folder in Windows', icon: <AppWindow size={17} />, do: () => void showInWindows(v._id) },
    { head: 'Move to step' }, { row: FOLDER_STAGES.map(s => ({ name: STAGE_NAME[s], on: s === v.stage, off: s === v.stage, do: () => void setStage(v._id, s) })) },
    ...(channels.length > 1 ? [{ head: 'Move to channel' }, { row: channels.filter(c => c._id !== v.channel).map(c => ({ name: c.name, icon: <i className={`dot c-${c.color}`} />, do: () => void run(send(e.moveVideo.initiate({ id: v._id, channel: c._id })), `Moved to ${c.name}`).then(r => { if (r && location.pathname.startsWith(videoUrl(v._id))) void go(videoUrl(r._id), { replace: true }); }) })) }] : []),
    { line: true }, { name: 'Make a copy', icon: <Copy size={17} />, do: () => void run(send(e.copyVideo.initiate({ id: v._id, title: '' })), 'The copy is there') }, { name: 'Change the folder name', icon: <FolderPen size={17} />, do: () => void renameFolder(v, go) }, { name: v.aside ? 'Bring it back to work' : 'Put it aside', icon: v.aside ? <ArchiveRestore size={17} /> : <Archive size={17} />, do: () => void run(send(e.editVideo.initiate({ id: v._id, change: { aside: !v.aside } })), v.aside ? 'It is back' : 'Put aside. You find it under Videos, "Put aside".') }, { line: true }, { name: 'Delete', icon: <Trash2 size={17} />, bad: true, do: () => void binVideo(v, go) },
  ];
}
/** Starts work of the engine. Long work asks first. */
export async function startWork(action: Action, v: Pick<Video, '_id' | 'title' | 'runs'>, options: Job['options'] = {}) {
  if (action === 'clean' && !(await sure({ title: 'Delete the work files?', text: 'The engine makes them again when it needs them. The next video of this film takes longer.', button: 'Delete work files', bad: true }))) return null;
  return run(send(e.startJob.initiate({ action, video: v._id, options })), `${ACTIONS[action].name}: on the list`);
}
export async function sayYes(v: Video, stage: YesStage, yes = true) {
  const what = { story: 'the story', preview: 'the preview', final: 'the final video' }[stage]; if (yes && !(await sure({ title: `Say yes to ${what}?`, text: stage === 'story' ? 'This tells Claude and the engine: the story is good, go on with it. You can take it back.' : stage === 'preview' ? 'This tells the engine: the final video can be made like this. You can take it back.' : 'This tells the engine: this video may go to YouTube. You can take it back.', button: 'Yes, it is good' }))) return;
  await run(send(e.sayYes.initiate({ id: v._id, stage, yes })), yes ? (v.has.script ? undefined : 'Your yes is saved') : 'The yes is taken back');
}
export const stepOf = (v: Video): Step => nextStep(v, today());
export const StepIcon = ({ step }: { step: Pick<Step, 'run'> }) => (step.run ? <Play size={15} fill="currentColor" /> : null);
/** The work for the next step, when the engine has it on its list already. */
export function useMaking(v?: Video) { const { data: jobs } = useJobsQuery(), run = v && stepOf(v).run; return v && run ? jobs?.find(j => j.video === v._id && j.action === run && (j.state === 'working' || j.state === 'waiting')) : undefined; }
export const makingText = (j: Pick<Job, 'state' | 'action'>) => (j.state === 'waiting' ? 'It is on the list of the engine' : j.action === 'final' ? 'The final video is being made' : 'The preview is being made');
export function StepBtn({ video, kind = 'sun', small }: { video: Video; kind?: string; small?: boolean }) {
  const s = stepOf(video), go = useNavigate(), [, { isLoading }] = useStartJobMutation(), now = useMaking(video), size = small ? ' s' : '';
  if (now) return <Btn kind={size.trim()} icon={<Ring part={now.percent === null ? null : now.percent / 100} size={18} />} title="Show the engine" onClick={ev => { ev.stopPropagation(); void go('/engine'); }}>{now.state === 'waiting' ? 'On the list' : now.percent === null ? 'Being made' : `Being made, ${now.percent}%`}</Btn>;
  return <Btn className={s.run ? 'pc' : undefined} kind={`${kind}${size}`} busy={isLoading} icon={<StepIcon step={s} />} title={s.title} onClick={ev => { ev.stopPropagation(); if (s.run) void startWork(s.run, video); else void go(videoUrl(video._id, s.tab), s.tab ? {} : { state: { play: Date.now() } }); }}>{s.button}</Btn>;
}
export const noteIcon = <StickyNote size={14} />;
