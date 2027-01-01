// What you can do with a video: the same menu and the same "next step" button on every page.
import { AppWindow, Archive, ArchiveRestore, Clapperboard, Copy, FileUp, FolderPen, Pencil, Play, StickyNote, Trash2 } from 'lucide-react';
import { useNavigate, type NavigateFunction } from 'react-router';
import { ACTIONS, FOLDER_STAGES, STAGE_NAME, draws, type Action, type Job, type Video, type YesStage } from '../../../shared/types.ts';
import { nextStep, type Step } from '../../../shared/next.ts';
import { api, useJobsQuery, useStartJobMutation } from '../app/api.ts';
import { plural, today, videoUrl } from '../app/lib.ts';
import { open, store } from '../app/store.ts';
import { talesApi, useDeskQuery } from '../app/tales.ts';
import { askText, either, run, say, sure } from '../ui/ask.ts';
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
    { name: 'Open', icon: <Clapperboard size={17} />, do: () => { void go(videoUrl(v._id)); } }, { name: 'Change the title', icon: <Pencil size={17} />, do: () => void renameVideo(v) }, { name: 'Add files', icon: <FileUp size={17} />, do: () => { send(open({ name: 'upload', video: v._id })); } }, { name: 'Show it in the file manager', icon: <AppWindow size={17} />, do: () => void showInWindows(v._id) },
    { head: 'Move to step' }, { row: FOLDER_STAGES.map(s => ({ name: STAGE_NAME[s], on: s === v.stage, off: s === v.stage, do: () => void setStage(v._id, s) })) },
    ...(channels.length > 1 ? [{ head: 'Move to channel' }, { row: channels.filter(c => c._id !== v.channel).map(c => ({ name: c.name, icon: <i className={`dot c-${c.color}`} />, do: () => void run(send(e.moveVideo.initiate({ id: v._id, channel: c._id })), `Moved to ${c.name}`).then(r => { if (r && location.pathname.startsWith(videoUrl(v._id))) void go(videoUrl(r._id), { replace: true }); }) })) }] : []),
    { line: true }, { name: 'Make a copy', icon: <Copy size={17} />, do: () => void run(send(e.copyVideo.initiate({ id: v._id, title: '' })), 'The copy is there') }, { name: 'Change the folder name', icon: <FolderPen size={17} />, do: () => void renameFolder(v, go) }, { name: v.aside ? 'Bring it back to work' : 'Put it aside', icon: v.aside ? <ArchiveRestore size={17} /> : <Archive size={17} />, do: () => void run(send(e.editVideo.initiate({ id: v._id, change: { aside: !v.aside } })), v.aside ? 'It is back' : 'Put aside. You find it under Videos, "Put aside".') }, { line: true }, { name: 'Delete', icon: <Trash2 size={17} />, bad: true, do: () => void binVideo(v, go) },
  ];
}
/** Lines without a voice in the film. */
export const silentLines = (v: Pick<Video, 'voices'>) => (v.voices ? v.voices.lines - v.voices.ready : 0);
const noVoice = (v: Pick<Video, 'voices'>) => (silentLines(v) === v.voices?.lines ? 'No line has a voice in the film yet' : `${silentLines(v)} of ${v.voices!.lines} lines have no voice in the film yet`), giveTask = talesApi.endpoints.giveTask;
/** Claude makes the film. Without all voices it can only be silent, so this asks first. */
export async function letClaudeDraw(v: Video, go: NavigateFunction) {
  const plan = 'This can take hours and uses the limit of your plan.'; let ok: boolean;
  if (!v.tale && !v.has.script) ok = await sure({ title: 'Let Claude make the film?', text: `Claude makes the script for the engine from your story, draws the pictures and looks at them. After that you choose the voices. ${plan}`, button: 'Yes, make it' });
  else if (silentLines(v)) { const a = await either({ title: silentLines(v) === v.voices?.lines ? 'Make the film without voices?' : 'Make the film without all voices?', text: `${noVoice(v)}. You choose the voices yourself in the tab “Voices” and then press “Use in the film”. Claude does not do this for you. Without them Claude can only make a silent preview, and later the pictures must be drawn again, because every voice has its own length.`, button: 'Choose the voices first', other: 'Make it silent' }); if (a === 'yes') void go(videoUrl(v._id, 'voices')); ok = a === 'other'; }
  else ok = await sure({ title: 'Let Claude make the film?', text: `All voices are ready. Claude draws the scenes to them and changes no voice. First comes a preview${v.tale?.shorts ? ' of the long video, then the Shorts' : ''}. ${plan} You watch the preview before the final video is made.`, button: 'Yes, make it' });
  if (ok) await run(send(giveTask.initiate({ id: v._id, kind: 'film' })), 'Claude starts with the film');
}
/** Claude repairs the film at the open notes. */
export async function repairNotes(v: Pick<Video, '_id'>, n: number) {
  if (await sure({ title: n === 1 ? 'Let Claude repair this note?' : `Let Claude repair ${n} notes?`, text: 'Claude changes only the places of your notes and makes a new preview. Then the notes get a tick. Not good yet? Take the tick away and send it again. This can take hours and uses the limit of your plan.', button: 'Yes, repair it' })) await run(send(giveTask.initiate({ id: v._id, kind: 'notes' })), 'Claude reads your notes');
}
/** Before the script changes: your yes and the voices belong to the words of today. */
export async function mayChange(v: Video) {
  if (v.tale?.stage !== 'yes') return true; const n = v.voices?.ready ?? 0;
  return sure({ title: 'Change the script after your yes?', text: `When the script changes, your yes is gone, and you read it and say yes again. ${n ? `${plural(n, 'line has', 'lines have')} a voice in the film. Every line with new words needs a new voice, and with ElevenLabs you pay for it again.` : 'No voice is in the film yet, so no voice is lost.'}`, button: 'Yes, change it' });
}
/** Starts work of the engine. Long work asks first, and nobody waits an hour for a video that cannot speak. */
export async function startWork(action: Action, v: Pick<Video, '_id' | 'title' | 'runs' | 'voices' | 'oldFilm'>, options: Job['options'] = {}, go?: NavigateFunction) {
  if (v.oldFilm && ['stills', 'listen', 'preview', 'final', 'export'].includes(action)) { if (await sure({ title: 'This film still tells the old story', text: 'The story was told new after this film was made. The engine would only make the old story again. First Claude makes the new film: the button is under “Story”.', button: 'Open the story' })) void go?.(videoUrl(v._id, 'story')); return null; }
  const spoke = (v.runs.at(-1)?.clarity ?? -99) > -60, voices = () => void go?.(videoUrl(v._id, 'voices'));
  if (silentLines(v) && !spoke && action === 'preview') { const a = await either({ title: 'Make the preview without voices?', text: `${noVoice(v)}. The preview would be silent, and you have to make it again after the voices.`, button: 'Choose the voices first', other: 'Make it silent' }); if (a !== 'other') { if (a) voices(); return null; } options = { ...options, draft: true }; }
  if (silentLines(v) && !spoke && (action === 'final' || action === 'listen')) { if (await sure({ title: 'First the voices', text: `${noVoice(v)}. ${action === 'final' ? 'The final video needs all of them.' : 'The voice test listens to all of them.'}`, button: 'Choose the voices' })) voices(); return null; }
  if (action === 'clean' && !(await sure({ title: 'Delete the work files?', text: 'The engine makes them again when it needs them. The next video of this film takes longer.', button: 'Delete work files', bad: true }))) return null;
  return run(send(e.startJob.initiate({ action, video: v._id, options })), `${ACTIONS[action].name}: on the list`);
}
export async function sayYes(v: Video, stage: YesStage, yes = true) {
  const what = { story: 'the story', preview: 'the preview', final: 'the final video' }[stage]; if (yes && !(await sure({ title: `Say yes to ${what}?`, text: `${stage === 'story' ? (v.tale ? `Your yes is for the script${v.tale.shorts ? ' and its Shorts' : ''}. Next you choose the voices, then Claude can make the film.` : 'Next Claude can make the film from it, then you choose the voices.') : stage === 'preview' ? 'Then the engine can make the final video like this.' : 'Then this video may go to YouTube.'} Nothing starts by itself, and you can take your yes back.`, button: 'Yes, it is good' }))) return;
  const story = stage === 'story' && !!v.tale, r = await run(send(e.sayYes.initiate({ id: v._id, stage, yes })), !yes ? 'The yes is taken back' : story || v.has.script ? undefined : 'Your yes is saved');
  if (r && yes && story) say(silentLines(v) ? 'Your yes is saved. Next come the voices.' : 'Your yes is saved. Next comes the film.', silentLines(v) ? { to: videoUrl(v._id, 'voices'), toText: 'Open the voices' } : {});
}
export const stepOf = (v: Video): Step => nextStep(v, today());
export const StepIcon = ({ step }: { step: Pick<Step, 'run'> }) => (step.run ? <Play size={15} fill="currentColor" /> : null);
/** The work for the next step, when the engine has it on its list already. */
export function useMaking(v?: Video) { const { data: jobs } = useJobsQuery(), run = v && stepOf(v).run; return v && run ? jobs?.find(j => j.video === v._id && j.action === run && (j.state === 'working' || j.state === 'waiting')) : undefined; }
export const makingText = (j: Pick<Job, 'state' | 'action'>) => (j.state === 'waiting' ? 'It is on the list of the engine' : j.action === 'final' ? 'The final video is being made' : 'The preview is being made');
export function StepBtn({ video, kind = 'sun', small }: { video: Video; kind?: string; small?: boolean }) {
  const s = stepOf(video), go = useNavigate(), [, { isLoading }] = useStartJobMutation(), now = useMaking(video), { data: desk } = useDeskQuery(), size = small ? ' s' : '', draw = desk?.tasks.find(t => t.video === video._id && draws(t.kind) && ['working', 'waiting', 'paused'].includes(t.state));
  if (draw) return <Btn kind={size.trim()} icon={<Ring part={null} size={18} />} title="Show what Claude does" onClick={ev => { ev.stopPropagation(); void go(videoUrl(video._id, video.tale ? 'story' : '')); }}>{draw.state === 'working' ? 'Claude draws it' : 'Claude waits'}</Btn>;
  if (now) return <Btn kind={size.trim()} icon={<Ring part={now.percent === null ? null : now.percent / 100} size={18} />} title="Show the engine" onClick={ev => { ev.stopPropagation(); void go('/engine'); }}>{now.state === 'waiting' ? 'On the list' : now.percent === null ? 'Being made' : `Being made, ${now.percent}%`}</Btn>;
  return <Btn className={s.run || s.claude ? 'pc' : undefined} kind={`${kind}${size}`} busy={isLoading} icon={<StepIcon step={s} />} title={s.title} onClick={ev => { ev.stopPropagation(); if (s.run) void startWork(s.run, video, {}, go); else if (s.claude) void letClaudeDraw(video, go); else void go(videoUrl(video._id, s.tab), s.tab ? {} : { state: { play: Date.now() } }); }}>{s.button}</Btn>;
}
export const noteIcon = <StickyNote size={14} />;
