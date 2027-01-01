// The guide: what this website can do, how a video goes through it, how it works inside. The words are here, the look is in styles/guide.css.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, AudioLines, Bot, CalendarDays, Check, CircleHelp, Clapperboard, Database, Folder, Gauge, Hammer, History, House, Image, Keyboard, LayoutGrid, Lightbulb, ListChecks, MessageCircle, PenLine, Play, Route, Search, Server, BookMarked, TrendingDown, Settings, Smartphone, StickyNote, Trash2, Tv, Upload, User, X, Zap } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { STAGES, STAGE_NAME } from '../../../shared/types.ts';
import { useVideosQuery } from '../app/api.ts';
import { cx, videoUrl } from '../app/lib.ts';
import { tour, useSend } from '../app/store.ts';
import { KEYS } from '../ui/dialogs.tsx';
import { Btn } from '../ui/parts.tsx';

type Icon = typeof House;
interface Feature { name: string; icon: Icon; line: string; can: string[]; to: string; example: ReactNode }
interface Area { id: string; name: string; line: string; tone: string; icon: Icon; list: Feature[] }

// ------------------------------------------------------------------ small drawn examples
const Star = ({ on }: { on: boolean }) => <svg width="15" height="15" viewBox="0 0 24 24" className={cx('g-star', on && 'on')} aria-hidden="true"><path d="M12 2.6l2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.1 1.1-6.5L2.6 9.5l6.5-.9z" /></svg>;
const Line = ({ left, children, right, on }: { left?: ReactNode; children: ReactNode; right?: ReactNode; on?: boolean }) => <div className={cx('g-line', on && 'on')}>{left}<span className="grow cut">{children}</span>{right}</div>;
const Tag = ({ children, tone }: { children: ReactNode; tone?: string }) => <span className={cx('g-tag', tone)}>{children}</span>;
const EX = {
  home: <><Line left={<Play size={15} />} right={<Tag tone="sun">Watch</Tag>} on>The preview waits for your yes</Line><Line left={<Upload size={15} />} right={<Tag>Open</Tag>}>Two upload texts are missing</Line></>,
  ideas: <><Line right={<span className="row gap4">{[1, 2, 3, 4, 5].map(i => <Star key={i} on={i < 5} />)}</span>}><span lang="hi">लिफ़्ट में चार चढ़े, तीन उतरे</span></Line><Line right={<Tag tone="sun">Make it a video</Tag>}>First sentence, note, state</Line></>,
  videos: <div className="g-cols">{(['story', 'film', 'ready'] as const).map((s, i) => <div key={s}><b>{STAGE_NAME[s]}</b>{Array.from({ length: 3 - i }, (_, k) => <i key={k} className={cx('g-block', i === 2 && 'sun')} />)}</div>)}</div>,
  calendar: <div className="g-week">{['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d, i) => <div key={d}><b>{d}</b>{i === 2 || i === 5 ? <i className="g-block sun" /> : <i className="g-block none" />}</div>)}</div>,
  watch: <><div className="g-time"><i style={{ width: '46%' }} /><b style={{ left: '22%' }} /><b style={{ left: '46%' }} className="now" /><b style={{ left: '78%' }} /></div><Line left={<Tag tone="sun">0:16</Tag>}>The chair is too dark here</Line></>,
  story: <><Line left={<Tag>0:04</Tag>}><span lang="hi">पाँच सौ लोग। चालीस सेकंड।</span></Line><Line left={<Tag tone="sun">0:09</Tag>} right={<Play size={14} />} on><span lang="hi">और कुर्सी… ख़ाली।</span></Line></>,
  voices: <><Line left={<Play size={14} />} right={<Tag tone="good">counts</Tag>} on>Libra</Line><Line left={<Play size={14} />}>Maya 2</Line><Line left={<Tag tone="sun">29 credits</Tag>}>ElevenLabs</Line></>,
  pictures: <><div className="g-pics">{['p1', 'p2', 'p3', 'p4'].map(k => <i key={k} className={k} />)}</div><svg className="g-wave" viewBox="0 0 200 26" preserveAspectRatio="none" aria-hidden="true">{Array.from({ length: 50 }, (_, i) => { const h = 4 + Math.abs(Math.sin(i * 0.9) * Math.cos(i * 0.23)) * 20; return <rect key={i} x={i * 4} y={(26 - h) / 2} width="2.300" height={h} rx="1.100" />; })}</svg></>,
  upload: <><Line left={<Check size={15} />} right={<Tag>Copy</Tag>}>Title: 48 of 100 letters</Line><Line left={<Check size={15} />} right={<Tag>Copy</Tag>}>Description, tags, hashtags</Line></>,
  numbers: <svg className="g-chart" viewBox="0 0 200 58" preserveAspectRatio="none" aria-hidden="true"><path d="M4 54H196" className="base" /><path d="M8 48C40 46 52 40 74 36S112 30 132 18S170 12 190 8" className="up" /></svg>,
  engine: <><Line left={<Zap size={15} />} right={<Tag tone="sun">73%</Tag>} on>Make a preview</Line><div className="g-bar"><i style={{ width: '73%' }} /></div></>,
  files: <><Line left={<Folder size={15} />}>renders, upload, voice</Line><Line left={<Clapperboard size={15} />} right={<Tag>9 MB</Tag>}>500-gawah-wide-final.mp4</Line></>,
  channels: <div className="row gap16 g-channels">{['c-red', 'c-aqua', 'c-violet'].map((c, i) => <span key={c} className={c}><i /><b>{['Mystery', 'Facts', 'Kids'][i]}</b></span>)}</div>,
  notes: <><Line left={<Tag tone="sun">Note</Tag>}>The chair is too dark here</Line><Line left={<Tag tone="good">Rule</Tag>}>Important things always stand in light</Line></>,
  explain: <><Line left={<Tag tone="sun">1</Tag>} on>Choose a video</Line><Line left={<Tag tone="sun">2</Tag>}>Check the script</Line></>,
  search: <Line left={<Search size={15} />} right={<kbd>Ctrl K</kbd>} on><span lang="hi">कुर्सी</span></Line>,
  bin: <Line left={<Trash2 size={15} />} right={<Tag tone="sun">Bring back</Tag>}>old-thumbnail.jpg</Line>,
  tale: <><Line left={<Check size={15} />} right={<Tag tone="good">done</Tag>}>Fresh viewers</Line><Line left={<PenLine size={15} />} right={<Tag tone="sun">works</Tag>} on>Story breaker</Line></>,
  report: <><Line left={<Tag tone="sun">84</Tag>} right={<Tag tone="good">Yes</Tag>} on>Read the script. Is it good?</Line><Line left={<TrendingDown size={15} />}>Weakest place: 4:10 to 5:00</Line></>,
  talk: <><Line right={<Tag>You</Tag>}><span lang="hi">मामा को थोड़ा और अजीब बनाओ</span></Line><Line left={<Bot size={15} />} on>Changed two lines and checked again</Line></>,
  book: <><Line left={<Tag tone="good">on</Tag>}>Something strange in the first line</Line><Line left={<Tag tone="sun">new</Tag>} right={<Tag>Yes, use it</Tag>}>Never kill the dog</Line></>,
  phone: <Line left={<Smartphone size={15} />} right={<Tag tone="sun">Yes</Tag>} on>The script waits for you</Line>,
  settings: <Line left={<Settings size={15} />} right={<Tag>Dark</Tag>}>Colours, name, safety copy</Line>,
};

// ------------------------------------------------------------------ the words
const AREAS: Area[] = [
  { id: 'see', name: 'See and plan', line: 'What is there, what comes next', tone: 't-blue', icon: LayoutGrid, list: [
    { name: 'Home', icon: House, line: 'What waits for you today', can: ['Every video that needs you, with the button for the next step', 'The newest video, ready to play', 'The next seven days, the newest files and the free space', 'Pull a bead on the thread to move a video on'], to: '/', example: EX.home },
    { name: 'Ideas', icon: Lightbulb, line: 'No good idea gets lost', can: ['Save a title, the first sentence and a note', 'Give 1 to 5 stars, best ones first', 'One click makes the folder and the page of the video'], to: '/ideas', example: EX.ideas },
    { name: 'Videos', icon: Clapperboard, line: 'All videos, shown in three ways', can: ['Board by step, list, or big pictures', 'Filter by step and by shape, wide or Short', 'Change the title, copy, move to another channel, delete'], to: '/videos', example: EX.videos },
    { name: 'Calendar', icon: CalendarDays, line: 'What comes on which day', can: ['Drag a video to a day, or back to "No date yet"', 'Click a day to plan a new video', 'All channels together, or only one'], to: '/calendar', example: EX.calendar },
  ] },
  { id: 'stories', name: 'Stories with Claude', line: 'From an idea to a tested script', tone: 't-teal', icon: PenLine, list: [
    { name: 'New story', icon: PenLine, line: 'Claude finds the idea, or takes yours', can: ['Ten ideas, and you choose one of the best three', 'Or type your own idea. Claude makes the whole story from it and does not search if it is new', 'Seven kinds, each with its own guide: mystery, horror, gods, family, comedy, what if, facts', 'You get titles, thumbnail ideas and the script. Shorts only when you press “Make Shorts”', 'It works with your own Claude login, without an API key'], to: '/stories', example: EX.tale },
    { name: 'Report and your yes', icon: ListChecks, line: 'Tested before you read it', can: ['Four new Claudes read it without knowing the end, and a curve shows where they lose interest', 'A stranger says what they understood, the ear marks stiff lines, and gods and facts are compared with their sources', 'Points, stop signs and the three weakest places', 'Nothing goes on until you say yes'], to: '/stories', example: EX.report },
    { name: 'Talk with Claude', icon: MessageCircle, line: 'One conversation for every video', can: ['Say what is wrong, and only that is changed', 'Ready texts from the report, like “Fix everything” or “Make the start stronger”', 'Or only ask, without a change', 'Open the same conversation in VS Code and go on there', 'Your clicks and your VS Code messages show up here'], to: '/stories', example: EX.talk },
    { name: 'Rule book', icon: BookMarked, line: 'The story engine learns', can: ['Paste a teacher video, and Claude finds up to three lessons', 'A new rule works only after your yes', 'An exam with twelve test stories and all your lessons checks it every time'], to: '/stories?tab=rules', example: EX.book },
  ] },
  { id: 'video', name: 'One video', line: 'Everything about a video on one page', tone: 't-violet', icon: Clapperboard, list: [
    { name: 'Watch and note', icon: Play, line: 'Stop where something is wrong', can: ['Press N and write a note at this second', 'Go one picture back or on, slow or fast', 'Save the picture you see as thumbnail', 'Say yes to the story, the preview and the final video'], to: '', example: EX.watch },
    { name: 'Story and lines', icon: ListChecks, line: 'Read, hear and change every line', can: ['Write the story here, old versions stay', 'Click the time of a line to hear it', 'Change one line without touching the rest'], to: 'story', example: EX.story },
    { name: 'Voices', icon: AudioLines, line: 'Three tools, and you choose by ear', can: ['Libra and Maya 2 speak the whole script for free on this computer', 'ElevenLabs works through Claude Code: you click, Claude makes exactly these lines. The price is on the button', 'Claude gives every line its feeling, and you can change each one', 'The computer listens to every sound. A free line with a wrong word is made again by itself', 'A hard word is repaired once and is right in every video', 'Listen in order: G is good, B is not good'], to: 'voices', example: EX.voices },
    { name: 'Pictures and sounds', icon: Image, line: 'See and hear all parts', can: ['Every shot as a picture, big with one click', 'Voices, music and effects with their sound curve', 'Drop your own pictures and recordings on the page'], to: 'pictures', example: EX.pictures },
    { name: 'Upload texts', icon: Upload, line: 'All for YouTube, ready to copy', can: ['Several titles, choose the best one', 'Description, hashtags, tags and first comment', 'See it as on YouTube: home, search and phone', 'A checklist before you publish'], to: 'upload', example: EX.upload },
    { name: 'Numbers and history', icon: Gauge, line: 'What happened after the upload', can: ['Write down views, clicks, likes and hours', 'See them as a line over time', 'Paste the curve from YouTube and see at which line people leave'], to: 'numbers', example: EX.numbers },
  ] },
  { id: 'make', name: 'Make', line: 'The engine and the files', tone: 't-orange', icon: Hammer, list: [
    { name: 'Engine', icon: Zap, line: 'Make a video without the terminal', can: ['Check the script, make pictures, test the voice', 'Make the preview, the final video and the upload folder', 'See how far it is, and stop it at any time', 'If it fails, copy the reason for Claude with one click'], to: '/engine', example: EX.engine },
    { name: 'Files', icon: Folder, line: 'All files, without opening the folders yourself', can: ['Play videos and sounds, look at pictures and texts', 'Add, rename, move, copy and delete', 'Drop files from your computer on any page', 'See what needs the most space'], to: '/files', example: EX.files },
  ] },
  { id: 'order', name: 'Keep order', line: 'Help, channels, rules, search and safety', tone: 't-green', icon: Tv, list: [
    { name: 'Explain this page', icon: CircleHelp, line: 'Every page tells you what you can do there', can: ['The button is on top of every page, or press H', 'Step by step, with pictures of the real buttons', 'A small map of the page shows where every step is', '"Show me on the page" puts a light on the real place'], to: '', example: EX.explain },
    { name: 'Channels', icon: Tv, line: 'Each one has its own colour', can: ['Choose a channel on the left, and every page shows only that one', 'Name, picture, language, link and videos in a week', 'See the people, places and voices that the engine draws'], to: '/channels', example: EX.channels },
    { name: 'Notes and rules', icon: StickyNote, line: 'So a mistake happens only once', can: ['All open notes of all videos in one list', 'Make a rule from a note', 'Claude reads the rules before every film'], to: '/notes', example: EX.notes },
    { name: 'Search', icon: Search, line: 'Find anything in a second', can: ['Press Ctrl K on any page', 'Finds videos, ideas, notes, files, and also words inside a story'], to: '', example: EX.search },
    { name: 'Bin and old versions', icon: Trash2, line: 'Nothing is lost by a wrong click', can: ['Deleted things wait in the bin and can come back', 'Every text that you save here keeps its old versions'], to: '/bin', example: EX.bin },
    { name: 'On your phone', icon: Smartphone, line: 'Read and say yes from the sofa', can: ['Only in your home Wi-Fi, only with your password', 'Read, watch, say yes or no, write to Claude', 'Off until you switch it on in Settings'], to: '/settings', example: EX.phone },
    { name: 'Settings', icon: Settings, line: 'Name, colours and a safety copy', can: ['Light or dark, your own website name', 'Save a copy of the database', 'Start the short tour again'], to: '/settings', example: EX.settings },
  ] },
];
const ALL = AREAS.flatMap(a => a.list.map(f => ({ ...f, area: a }))).map((f, i) => ({ ...f, n: i + 1 }));

const ANSWER: [boolean, string, string][] = [
  [true, 'Manage all channels in one place', 'Ideas, stories, videos, sounds, upload texts, calendar and files.'],
  [true, 'Make a video with buttons', 'The engine draws, speaks and renders. You see how far it is.'],
  [true, 'Change, delete and bring back', 'Everything is a normal file on this computer. The bin and old versions keep you safe.'],
  [true, 'Write a story with Claude', 'Claude finds ideas, writes and tests the script. You choose, read and say yes or no here.'],
  [false, 'Upload to YouTube by itself', 'You upload in YouTube Studio with the copy buttons. Your account stays with you.'],
];
const WHO = { you: ['You', User], claude: ['Claude', Bot], engine: ['Engine', Zap] } as const;
const WAY: { name: string; who: (keyof typeof WHO)[]; text: string; to: string; open: string }[] = [
  { name: 'Idea', who: ['you'], text: 'Type your own idea under "Stories", or let Claude find ten and choose one.', to: '/stories', open: 'Stories' },
  { name: 'Story', who: ['claude', 'you'], text: 'Claude writes the script and tests it. You read it here, tell Claude what to change, and say yes.', to: 'story', open: 'Story' },
  { name: 'Voices', who: ['you'], text: 'Let a free tool speak the whole script. Listen, choose a voice for everybody, and make better lines with ElevenLabs where you want. Then press "Use in the film".', to: 'voices', open: 'Voices' },
  { name: 'Film', who: ['claude', 'you', 'engine'], text: 'Press "Make the film" on the page "Story". Claude draws the pictures to your voices and makes a preview. You watch it, write notes, and Claude repairs them. After your yes the engine makes the final video.', to: '', open: 'Watch' },
  { name: 'Upload texts', who: ['claude', 'you'], text: 'Choose the title and the thumbnail. Copy the texts. The checklist shows what is missing.', to: 'upload', open: 'Upload texts' },
  { name: 'YouTube', who: ['you'], text: 'Upload in YouTube Studio, paste the link here, and write down the numbers sometimes.', to: 'numbers', open: 'Numbers' },
];
const PLACES: [string, string][] = [
  ['Channel', 'videos/channel/channel.json'], ['Ideas', 'videos/channel/ideas.json'], ['One video', 'videos/channel/video/'], ['Script, Shorts, story card', 'videos/channel/video/story/'], ['Report of the checks', 'videos/channel/video/check/'], ['Who speaks, chosen voices', 'videos/channel/video/voice/'], ['Notes', 'videos/channel/video/notes.jsonl'], ['Upload texts', 'videos/channel/video/upload/'], ['Rules for films', 'engine/lessons.md'], ['Rule book for stories', 'engine/settings/story-rules.json'], ['Old versions, engine list, history', 'MongoDB, database sutradhar'],
];
const ASK: [string, ReactNode][] = [
  ['Is something lost when the database is empty?', <>No video and no text of today. The folders are the truth, and the website reads them again. Only old versions, the engine list and the history are in MongoDB. You can save a copy in <Link className="link" to="/settings">Settings</Link>.</>],
  ['Can I change files outside of this website, or with Claude?', 'Yes. The website sees the change and shows it. If you and Claude change the same text, it warns you and does not overwrite.'],
  ['Can other people see this website?', 'No. It answers only on this computer. If you switch on "On your phone" in Settings, a phone in your own Wi-Fi can open it with your password. On the phone nothing can be deleted.'],
  ['Does it cost money?', 'The website, the engine, Libra and Maya 2 cost nothing. Claude uses the limit of your Claude plan, the same limit as your chats. "Stories" shows how much is used. ElevenLabs takes credits from your account there, only after a click and with the price on the button.'],
  ['How do I connect ElevenLabs?', 'Open the page "Voices" of a video and press "Connect ElevenLabs". A tab opens, and you sign in to ElevenLabs once on this computer. After that Claude Code makes the lines that you order, one try for each line. No API key is needed. Libra and Maya 2 need no connection at all.'],
  ['The page says that the program is not running. What now?', <>Double-click <b>OPEN-WEBSITE</b> in the YouT folder, or run <code>npm run dev</code> in YouT/website. The page comes back by itself.</>],
  ['The website or the computer was closed while Claude worked. What now?', 'Open the website again and press "Go on". You find it on top of the page "Story" of that video, and in the list of the button "Claude" in the header. Claude opens the same chat again, and finished shots are kept.'],
  ['The limit of Claude is used up. What now?', 'Nothing is lost. The work waits and goes on by itself when the limit starts new. The website must be open then. You can also click "Go on" later.'],
  ['Can Claude write from my own idea?', <>Yes. Open <Link className="link" to="/stories">Stories</Link>, click "My own idea", write two or three sentences and choose the kind. When ten ideas are already there, you find the same box below them. Claude keeps your idea and tells it in its own way.</>],
  ['How long does a story take, and is the time on the card exact?', 'The first measured story took about 80 minutes, the first big change of a story about 43. The card shows how much is left, and it learns from the last five works on this computer. It cannot be exact: nobody knows before if Claude has to repair a story once or three times. So the shortest and the longest time stand there too, and they come closer together with every part that is done.'],
  ['Is a story about gods right by the holy books?', 'The engine opens the pages that Claude names on the story card, and another Claude compares every sentence with them. What is wrong is a stop sign, and you see it in the report. It is a good check, but no priest and no scholar. Read a holy story yourself before you say yes.'],
  ['Why are the points lower than before?', 'Since 29 December 2026 they are stricter. What only stands in the notes of Claude counts half. It counts full when a new Claude finds it in the spoken lines. Old reports keep their old points until you press "Check again".'],
  ['What happens if I click neither yes nor no?', 'It waits, as long as you want. No film is made without your yes.'],
  ['Can I talk to Claude in VS Code and here at the same time?', 'Use one place at a time. When you wrote in VS Code, the website waits two minutes before it starts something in the same conversation.'],
  ['The voices sound flat. What can I do?', 'On the page "Voices" press "Let Claude set the feelings". Claude reads the whole script and chooses a feeling for every line. It costs no credits. You can change every one: click on the feeling under the name. New stories get their feelings by themselves, before the report.'],
  ['A voice says a word wrongly. What can I do?', 'On the page "Voices" press the three dots of the line, then "A hard word". Write the word the way it should sound. It counts in every video from now on, and the film still shows the right word. Words that the computer did not understand stand in the box "Hard words" by themselves.'],
  ['Can I mix the three voice tools?', 'Yes, but give one person only one tool and one voice. If the same person suddenly speaks with another tool, it sounds like somebody else. For one short line, for example a scream, it is fine.'],
  ['Why is a line on the page "Voices" silent again?', 'Its words changed. A voice belongs to the words of a line. A changed comma does not matter. If you put the old words back, the old sounds are there again.'],
  ['The engine failed. What now?', <>Open <Link className="link" to="/engine">Engine</Link>, click the red line, then "Copy for Claude". Paste it in the chat.</>],
  ['Can Claude work on two videos at the same time?', 'Yes. The button “Claude” on top of every page shows both, and there you choose one or two. One video never gets two works, because both would write into the same story. Two works use your Claude plan about twice as fast.'],
  ['Why can I not make two films at the same time?', 'One film needs nearly the whole memory of a normal computer. Two would be slower than one after the other. The second one waits and starts alone, also when Claude makes a film.'],
];
const NAV: { id: string; name: string; tone: string; icon: Icon }[] = [
  { id: 'answer', name: 'Short answer', tone: 't-navy', icon: Check }, { id: 'way', name: 'The way of a video', tone: 't-navy', icon: Route }, { id: 'all', name: 'All features', tone: 't-navy', icon: LayoutGrid },
  ...AREAS.map(a => ({ id: a.id, name: a.name, tone: a.tone, icon: a.icon })),
  { id: 'how', name: 'How it works inside', tone: 't-teal', icon: Server }, { id: 'keys', name: 'Keys', tone: 't-navy', icon: Keyboard }, { id: 'ask', name: 'Questions', tone: 't-navy', icon: CircleHelp },
];

// ------------------------------------------------------------------ the page
const Part = ({ id, name, line, tone = 't-navy', icon: I, children }: { id: string; name: string; line?: string; tone?: string; icon: Icon; children: ReactNode }) => <section id={id} className={cx('g-part', tone)} aria-labelledby={`${id}-h`}><header><span className="g-tile"><I size={20} /></span><div><h2 id={`${id}-h`}>{name}</h2>{line ? <p>{line}</p> : null}</div></header>{children}</section>;

/** The list on the side: marks the part that you are reading. */
function useReading() {
  const [at, setAt] = useState(NAV[0].id);
  useEffect(() => {
    const box = document.getElementById('main')!, look = () => { const top = box.getBoundingClientRect().top + 130, end = box.scrollTop + box.clientHeight >= box.scrollHeight - 4; setAt(end ? NAV.at(-1)!.id : NAV.findLast(n => (document.getElementById(n.id)?.getBoundingClientRect().top ?? 1e9) <= top)?.id ?? NAV[0].id); };
    look(); box.addEventListener('scroll', look, { passive: true }); return () => box.removeEventListener('scroll', look);
  }, []);
  return at;
}
export function Guide() {
  const send = useSend(), { hash, key } = useLocation(), at = useReading(), nav = useRef<HTMLElement>(null), { data: videos } = useVideosQuery();
  const newest = useMemo(() => [...(videos ?? [])].sort((a, b) => Number(a.aside) - Number(b.aside) || Number(!!b.main) - Number(!!a.main) || b.changed - a.changed)[0], [videos]), toVideo = (tab: string) => (newest ? videoUrl(newest._id, tab) : '/videos');
  useEffect(() => { if (!hash) return; const t = requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })); return () => cancelAnimationFrame(t); }, [hash, key]);
  useEffect(() => { const n = nav.current, a = n?.querySelector<HTMLElement>('.on'); if (n && a && n.scrollWidth > n.clientWidth) n.scrollTo({ left: a.offsetLeft - n.offsetLeft - 40 }); }, [at]);      // on small screens the list is one row
  return <div className="page guide">
    <header className="g-head"><div className="g-title"><h1>What this website can do</h1><p>All your channels in one place on this computer. Here is every feature, what it is for and how it works.</p><div className="row wrap"><Btn kind="sun" icon={<Play size={17} />} onClick={() => send(tour(0))}>Show me around</Btn><span>9 short stops, about one minute</span></div></div>
      <div className="g-road" aria-hidden="true"><svg viewBox="0 0 560 170" preserveAspectRatio="none"><path d="M0 148C40 150 44 122 84 122S128 138 168 112S216 84 252 92S300 100 336 66S384 44 420 54S470 58 504 28S548 14 560 14" /></svg>{([['15%', '71.500%', Lightbulb], ['31%', '64%', ListChecks], ['46%', '54%', Play], ['65%', '33%', Upload], ['90%', '17%', Tv]] as const).map(([x, y, I], i) => <span key={x} style={{ left: x, top: y }}><i><I size={18} /></i><b>{STAGE_NAME[STAGES[i]]}</b></span>)}</div></header>
    <div className="g-body"><nav ref={nav} className="g-nav" aria-label="Parts of the guide">{NAV.map(n => <Link key={n.id} to={`#${n.id}`} className={cx(n.tone, at === n.id && 'on')} aria-current={at === n.id ? 'location' : undefined}><n.icon size={17} /><span>{n.name}</span></Link>)}</nav>
      <div className="g-main">
        <Part id="answer" name="The short answer" line="What it does, and what it does not do" icon={Check}><ul className="card g-answer">{ANSWER.map(([yes, t, x]) => <li key={t}><b className={yes ? 'yes' : 'no'}>{yes ? <Check size={18} /> : <X size={18} />}{yes ? 'Yes' : 'No'}</b><div><h3>{t}</h3><p>{x}</p></div></li>)}</ul></Part>
        <Part id="way" name="The way of a video" line="Six steps. The beads on every video show where it is." icon={Route}><ol className="g-way">{WAY.map((w, i) => <li key={w.open} className="card"><b className="g-no">{i + 1}</b><h3>{w.name}</h3><p>{w.text}</p><div className="row wrap gap6">{w.who.map(k => { const [n, I] = WHO[k]; return <span key={k} className={cx('g-who', k)}><I size={13} />{n}</span>; })}</div><Link className="g-open" to={w.to.startsWith('/') ? w.to : toVideo(w.to)}>{w.open}<ArrowRight size={14} /></Link></li>)}</ol></Part>
        <Part id="all" name={`All ${ALL.length} features on one page`} line="Click a line to read more" icon={LayoutGrid}><div className="g-index">{AREAS.map(a => <div key={a.id} className={a.tone}><h3><a.icon size={16} />{a.name}</h3>{ALL.filter(f => f.area === a).map(f => <Link key={f.n} to={`#f${f.n}`}><b>{f.n}</b><span><strong>{f.name}</strong><small>{f.line}</small></span></Link>)}</div>)}</div></Part>
        {AREAS.map(a => <Part key={a.id} id={a.id} name={a.name} line={a.line} tone={a.tone} icon={a.icon}><div className="g-cards">{ALL.filter(f => f.area === a).map(f => <article key={f.n} id={`f${f.n}`} className="g-card"><header><b className="g-no">{f.n}</b><h3>{f.name}</h3>{['Search', 'Explain this page'].includes(f.name) ? null : <Link className="g-open" to={f.to.startsWith('/') ? f.to : toVideo(f.to)} aria-label={`Open ${f.name}`}>Open<ArrowRight size={14} /></Link>}</header><p>{f.line}</p><ul>{f.can.map(c => <li key={c}><Check size={15} />{c}</li>)}</ul><div className="g-ex" aria-hidden="true">{f.example}</div></article>)}</div></Part>)}
        <Part id="how" name="How it works inside" line="Your stack: React, Node, Express and MongoDB" tone="t-teal" icon={Server}><div className="card pad g-how"><div className="g-flow"><div className="g-box"><LayoutGrid size={19} /><b>This page</b><small>React, Redux Toolkit, React Router</small></div><i className="g-arrow" /><div className="g-box main"><Server size={19} /><b>Small server</b><small>Node and Express, only on this computer</small></div><i className="g-arrow" /><div className="g-ends"><div className="g-box"><Folder size={19} /><b>Your folders</b><small>the truth: videos, stories, texts</small></div><div className="g-box"><Database size={19} /><b>MongoDB</b><small>a fast list of the folders, old versions</small></div><div className="g-box"><Zap size={19} /><b>Engine</b><small>draws, speaks and renders</small></div></div></div>
          <p className="g-note"><Bot size={18} /><span><b>Where is Claude?</b> The server starts the Claude program of this computer, with your own login. Every video has one conversation, and you can open the same one in VS Code. Claude may write only in the folder of its video. It can never say yes, delete or push to GitHub.</span></p>
          <h3>Where things are saved</h3><dl>{PLACES.map(([n, p]) => <div key={n}><dt>{n}</dt><dd className="mono">{p}</dd></div>)}</dl></div></Part>
        <Part id="keys" name="Keys" line="For fast work" icon={Keyboard}><dl className="card pad g-keys">{KEYS.map(([k, t]) => <div key={k}><dt>{k.split(' ').map(x => <kbd key={x}>{x}</kbd>)}</dt><dd>{t}</dd></div>)}</dl></Part>
        <Part id="ask" name="Questions" icon={CircleHelp}><div className="card g-ask">{ASK.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></Part>
      </div></div></div>;
}
