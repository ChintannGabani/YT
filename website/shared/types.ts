// What the server and the page tell each other. Both sides use this one file.
import type { Mark, Plan } from './pace.ts';

// ------------------------------------------------------------------ steps of a video
export const STAGES = ['idea', 'story', 'film', 'ready', 'uploaded'] as const;
export type Stage = (typeof STAGES)[number];
export const STAGE_NAME: Record<Stage, string> = { idea: 'Idea', story: 'Story', film: 'Film', ready: 'Ready', uploaded: 'Uploaded' };
export const STAGE_ABOUT: Record<Stage, string> = {
  idea: 'Only a thought. Nothing is made yet.', story: 'The story or the script is being written.', film: 'Pictures, voice and the preview are being made.',
  ready: 'The final video is there. Title, text and thumbnail come now.', uploaded: 'It is on YouTube.',
};
/** The steps that a folder can have. "idea" lives in the list of ideas. */
export const FOLDER_STAGES = STAGES.slice(1) as Exclude<Stage, 'idea'>[];

export const COLORS = ['red', 'blue', 'aqua', 'yellow', 'violet', 'green', 'magenta', 'orange'] as const;
export type Color = (typeof COLORS)[number];
export const COLOR_NAME: Record<Color, string> = { red: 'Sindoor', blue: 'Neel', aqua: 'Mor', yellow: 'Haldi', violet: 'Jamun', green: 'Patta', magenta: 'Rani', orange: 'Kesar' };

export type Format = 'wide' | 'short';
export const LANGUAGES = { hi: 'Hindi', en: 'English', 'hi-en': 'Hindi and English', gu: 'Gujarati', other: 'Other' } as const;
export type Language = keyof typeof LANGUAGES;

// ------------------------------------------------------------------ channels
export interface Channel {
  _id: string; name: string; about: string; color: Color; language: Language; format: Format;
  handle: string; url: string; perWeek: number; resting: boolean; order: number;
  box: boolean;                    // the engine knows this channel (a skill with a box exists)
  logo: string | null;             // path in the place "videos"
  counts: { videos: number; ideas: number; ready: number; uploaded: number; notes: number }; size: number;
}
export interface BoxInfo { about: string; drawing: string; narrator: string; captions: { color?: string; highlight?: string }; skin: Record<string, string>; people: { id: string; name: string; note: string; voice: string; colors: string[] }[]; places: { id: string; name: string }[]; voices: { id: string; voice: string; speed: number; pitch: number }[]; samples: string[] }

// ------------------------------------------------------------------ videos
export type Yes = 'yes' | 'changed' | 'no';
export type YesStage = 'story' | 'preview' | 'final';
export interface Render { path: string; name: string; what: 'final' | 'preview' | 'other'; tag: string; size: number; mtime: number; media: Media | null; quality: Quality | null }
export interface Quality { passed: boolean; time: string; checks: { name: string; ok: boolean; level: string; text: string }[] }
export interface Run { time: string; quality: string; format: string; seconds: number; took: number; passed: boolean; loudness: number; clarity: number }
export interface Numbers { id: string; date: string; views: number | null; likes: number | null; comments: number | null; subs: number | null; hours: number | null; ctr: number | null; watched: number | null }
export interface Kit { titles: string[]; title: string; description: string; hashtags: string[]; tags: string[]; thumbnail: string | null; pinned: string; checks: Record<string, boolean>; saved: string | null }
export interface Video {
  _id: string; channel: string; slug: string; title: string; subtitle: string; logline: string; language: string; format: Format;
  stage: Exclude<Stage, 'idea'>; byHand: boolean; aside: boolean; planned: string | null; published: string | null; youtube: string; memo: string;
  cover: { path: string; t: number | null } | null; main: Render | null; renders: Render[]; duration: number | null;
  has: { story: boolean; script: boolean; stills: boolean; preview: boolean; final: boolean; upload: boolean; voice: boolean };
  voices: { lines: number; ready: number } | null;   // spoken lines, and how many of them have a sound for the film
  oldFilm: boolean;                // the story was told new after this film was made: film.json and the preview still tell the old one
  version: { n: number; script: boolean; film: boolean; voices: boolean } | null;      // the newest version, and what got newer after it was made
  scenes: number; shots: number; lines: number; words: number; scriptError: string | null;
  yes: Record<YesStage, { state: Yes; at: string | null }>; kit: Kit; kitDone: number; kitAll: number; numbers: Numbers[]; runs: Run[];
  notes: number; notesOpen: number; files: number; size: number; work: number; changed: number; made: number;
  tale: TaleInfo | null;           // the story engine worked on this video
  parent: string | null;           // a Short belongs to this long video
}
export interface VideoPage extends Video { stories: string[]; pictures: FileInfo[]; sounds: FileInfo[]; heard: { id: string; error: number; heard: string }[]; idea: Idea | null }

export interface ScriptLine { id: string; who: string; name: string; text: string; at: (string | number)[]; start: number | null; end: number | null }
export interface ScriptShot { id: string; beat: string; start: number | null; dur: number | null; lines: ScriptLine[] }
export interface Script { path: string; hash: string; title: string; subtitle: string; logline: string; scenes: { id: string; title: string; shots: ScriptShot[] }[]; people: { id: string; name: string }[]; error: string | null }
/** A video that was made earlier or now, with the film and the script of then (engine/src/versions.ts). The last one is the film of today. */
export interface FilmVersion { n: number; at: string; what: 'preview' | 'final'; tag: string; silent: boolean; seconds: number; size: number; passed: boolean; why: string; words: string; like: number | null; path: string; mtime: number; media: Media | null; shots: { id: string; start: number; dur: number }[]; lines: Timeline['lines']; changed: { id: string; start: number; kind: string }[] }
export interface Timeline { tag: string; duration: number; shots: { id: string; start: number; dur: number }[]; lines: { id: string; who: string; name: string; text: string; start: number; end: number; shot: string }[] }

// ------------------------------------------------------------------ voices (the page "Voices"; the files are explained in engine/src/takes.ts)
export const VOICE_TOOLS = ['libra', 'maya', 'elevenlabs'] as const;
export type VoiceTool = (typeof VOICE_TOOLS)[number];
export type Sex = 'f' | 'm' | '';
export type Age = 'child' | 'young' | 'adult' | 'old' | '';
/** One voice that a person has in one tool. "rate" more than 1: this voice of ElevenLabs costs more credits. */
export interface VoicePick { id: string; name: string; rate?: number }
export interface VoiceInfo { id: string; name: string; sex: Sex; age: Age; about: string; rate?: number }
export interface ElevenVoice extends VoiceInfo { rate: number; mine: boolean; owner: string; sample: boolean; hindi: boolean }
/** Was this voice made to tell a whole story? That is right for the narrator. Everybody else should sound like a person who talks. */
export const tellsStories = (v: Pick<VoiceInfo, 'name' | 'about'>) => /narrat|stor(y|ies)|documentar|audio ?book|mytholog|voice ?over|कथा|कहानी/i.test(`${v.name} ${v.about}`);
/** The place of a voice in the list of one person: 0 fits best. A storyteller for the narrator, a talking voice for the others, then the age. For old people and children the age counts most, because such voices are rare. */
export const voiceFit = (p: { who: string; age: Age }, v: VoiceInfo): number => { const ages: Age[] = ['child', 'young', 'adult', 'old'], rare = p.age === 'old' || p.age === 'child'; return (tellsStories(v) === (p.who === 'कथावाचक') ? 0 : 3) + (p.age && v.age ? Math.abs(ages.indexOf(p.age) - ages.indexOf(v.age)) * (rare ? 4 : 2) : rare ? 4 : 1); };
/** How the website reaches ElevenLabs. "claude": Claude Code makes the lines with your sign-in, without a key. "key": the website makes them itself with an API key. */
export const ELEVEN_WAYS = ['claude', 'key'] as const;
export type ElevenWay = (typeof ELEVEN_WAYS)[number];
/** The connection between Claude Code and ElevenLabs. none: no claude program here. look: it is being checked. off: not connected. sign: the sign-in is missing. bad: it does not answer. "url" and "command" are for the sign-in. */
export interface ElevenLink { state: 'none' | 'look' | 'off' | 'sign' | 'on' | 'bad'; busy: boolean; url: string; command: string; note: string }
/** The account of ElevenLabs. The key itself never leaves the server. "way" is empty as long as nothing works. "part" is what counts of the price (0.5: half price) up to the day "until"; "units" are the credits for one letter of a voice, as ElevenLabs told them. */
export interface ElevenAccount { key: boolean; ok: boolean; tier: string; left: number | null; limit: number | null; resets: string | null; note: string; way: ElevenWay | null; link: ElevenLink; part: number; until: string | null; units: Record<string, number> }
/** Credits for one letter of a voice. */
export const unitFor = (voice: { id: string; rate?: number } | undefined, a: Pick<ElevenAccount, 'part' | 'units'>): number => (voice && a.units[voice.id]) || (voice?.rate && voice.rate > 0 ? voice.rate : 1) * a.part;
/** What a line costs. Page and server count the same way, so the price on a button is the price that you agree to. */
export const creditsFor = (letters: number, voice: { id: string; rate?: number } | undefined, a: Pick<ElevenAccount, 'part' | 'units'>): number => Math.ceil(Math.round(letters * unitFor(voice, a) * 1000) / 1000);
export interface VoiceToolState { id: VoiceTool; name: string; about: string; paid: boolean; ready: boolean; why: string; memory: number; voices: VoiceInfo[] }
export interface VoiceTools { tools: Record<VoiceTool, VoiceToolState>; feelings: { id: string; name: string; weak: VoiceTool[] }[]; account: ElevenAccount; checks: string }
/** What the computer heard. "off" are single words of the line that it did not hear at their place. */
export interface VoiceCheck { wrong: number | null; heard: string; gap: number; hints: ('words' | 'silence' | 'fast' | 'slow')[]; off: string[] }
/** One try of a line. "path" is its place inside videos/. */
export interface VoiceTry { id: string; path: string; tool: VoiceTool | 'own'; voice: string; name: string; feeling: string; said: string; otherText: boolean; seconds: number; credits: number; at: string; kept: boolean; check: VoiceCheck | null; bad: boolean; /** Made again by itself, because the computer heard a wrong word in the try before. */ auto: boolean }
export interface VoiceLineRow {
  key: string; who: string; text: string; id: string; feeling: string; ownFeeling: boolean; /** Nobody thought about its feeling yet. */ flat: boolean; say: string;
  /** What is different now from the sound that counts: a new feeling, or a word with another spelling. */ old: ('feeling' | 'words')[];
  tries: VoiceTry[]; chosen: string | null; only: boolean; mark: '' | 'ok' | 'bad'; inFilm: boolean;
  busy: Partial<Record<VoiceTool, 'waiting' | 'working'>>; failed: Partial<Record<VoiceTool, string>>;
  /** Voices that are being made for this line now. */ asked: string[]; /** What ElevenLabs counts, and what it costs with the voice of this person. */ letters: number; price: number;
}
/** One of up to three voices of ElevenLabs that Claude named for a person, from the descriptions. "why" is its reason. */
export interface BestVoice { id: string; why: string }
export interface VoicePerson { who: string; lines: number; letters: number; sex: Sex; age: Age; feeling: string; use: VoiceTool | null; voices: Partial<Record<VoiceTool, VoicePick>>; made: Record<VoiceTool, number>; ready: number; /** The best voice first. Empty as long as Claude was not asked. */ best: BestVoice[] }
/** A word that a tool could not say so that the computer understands it, in at least two tries. */
export interface HardWord { word: string; tool: VoiceTool; lines: string[]; tries: number }
/** A word that you repaired, or found right. "where": it counts in every video, in this channel, or only in this video. "lines": so many lines of this video have it. */
export interface SavedWord { word: string; say: Partial<Record<VoiceTool, string>>; where: 'all' | 'channel' | 'video'; right: boolean; lines: number }
export interface VoicePage {
  video: string; home: string | null; part: string; from: 'film' | 'script' | ''; yes: boolean; groups: { part: string; id: string; name: string; keys: string[] }[]; lines: Record<string, VoiceLineRow>; people: VoicePerson[];
  /** "claude": so many of the paid lines are made by Claude Code, and "step" is what it does now. "stopped": why the last list ended before its last line. */ work: { free: number; paid: number; claude: number; step: string; stopped: string; tools: VoiceTool[]; seconds: number | null; holds: string; /** Lines that are made again by themselves, and new sounds that the computer still listens to. */ again: number; hears: number }; film: { ready: number; news: number; missing: number }; spent: number;
  /** "missing": so many lines have no feeling yet. "reading": Claude reads the script right now. */ feelings: { missing: number; reading: boolean }; words: { hard: HardWord[]; saved: SavedWord[] };
}
/** The parts of the script where these two people both speak. There one voice for both is a real mistake: nobody hears who speaks. */
export const meet = (p: Pick<VoicePage, 'groups' | 'lines'>, a: string, b: string): string[] => p.groups.filter(g => { const who = new Set(g.keys.map(k => p.lines[k]?.who)); return who.has(a) && who.has(b); }).map(g => g.name);
/** Who has this voice already? In a free tool only people who really speak with it count, because everybody gets a first voice there by itself. */
export const ownersOf = (people: VoicePerson[], tool: VoiceTool, voice: string, not: string): VoicePerson[] => people.filter(p => p.who !== not && p.voices[tool]?.id === voice && (tool === 'elevenlabs' || p.use === tool));
/** Two people who speak with the same voice now and meet in the script. "b" is the one with fewer lines. */
export const twins = (p: Pick<VoicePage, 'groups' | 'lines' | 'people'>): { a: VoicePerson; b: VoicePerson; voice: string; parts: string[] }[] => p.people.flatMap((x, i) => p.people.slice(i + 1).flatMap(y => { const v = x.use && x.use === y.use ? x.voices[x.use] : undefined; if (!v || y.voices[y.use!]?.id !== v.id) return []; const parts = meet(p, x.who, y.who), [a, b] = x.lines >= y.lines ? [x, y] : [y, x]; return parts.length ? [{ a, b, voice: v.name, parts }] : []; }));
/** What a click would make, before anything is made. */
export interface VoicePlan { lines: number; price: number; left: number | null; noVoice: string[]; seconds: number | null }

// ------------------------------------------------------------------ ideas, notes, files
export const IDEA_STATES = ['new', 'good', 'later', 'used'] as const;
export type IdeaState = (typeof IDEA_STATES)[number];
/** by: "claude" means that Claude found it. An idea without it is the user's own: nobody asks if it is new. */
export interface Idea { _id: string; channel: string; title: string; hook: string; note: string; stars: number; state: IdeaState; checked: boolean; video: string | null; made: string; changed: string; by?: 'claude' }
export interface Note { _id: string; video: string; channel: string; title: string; time: string; at: number | null; shot: string; text: string; done: boolean }
export interface Rule { id: number; date: string; about: string; text: string }

export type Kind = 'video' | 'audio' | 'image' | 'text' | 'pdf' | 'other';
export interface Media { duration: number; width: number; height: number; fps: number; audio: boolean; video: boolean; codec: string }
export interface FileInfo { _id: string; place: string; path: string; dir: string; name: string; ext: string; kind: Kind; role: string; channel: string; video: string; size: number; mtime: number; work: boolean; media: Media | null }
export interface FolderInfo { name: string; path: string; files: number; size: number; title: string; kind: 'channel' | 'video' | 'folder' }
export interface FilePage { place: string; dir: string; write: boolean; folders: FolderInfo[]; files: FileInfo[]; total: number }
export interface Version { _id: string; place: string; path: string; at: string; size: number; words: number; why: string }
export interface TextFile { place: string; path: string; name: string; text: string; hash: string; write: boolean; versions: number }

// ------------------------------------------------------------------ engine
export const ACTIONS = {
  check: { name: 'Check the script', about: 'Looks for mistakes in the script. Changes nothing.', film: true },
  stills: { name: 'Make pictures', about: 'One picture of every shot, on one sheet.', film: true },
  listen: { name: 'Test the voice', about: 'Makes the voice and listens to every line, like a person.', film: true },
  preview: { name: 'Make a preview', about: 'A smaller video to watch before the final one.', film: true },
  final: { name: 'Make the final video', about: 'Full size, with the quality check.', film: true },
  export: { name: 'Make the upload folder', about: 'Video, subtitles, thumbnail and text in one folder. Needs your yes to the final video.', film: true },
  clean: { name: 'Delete work files', about: 'Frees space. The engine can make these files again.', film: true },
  approve: { name: 'Save your yes', about: '', film: true },
  doctor: { name: 'Health check', about: 'Looks if all parts of the engine are there.', film: false },
  samples: { name: 'Draw the channel pictures', about: 'Sheets with all people, things and places of a channel.', film: false },
} as const;
export type Action = keyof typeof ACTIONS;
export type JobState = 'waiting' | 'working' | 'done' | 'failed' | 'stopped';
export interface Job { _id: string; action: Action; video: string; channel: string; title: string; options: { format?: Format; shots?: string[]; stage?: YesStage; /** A silent preview, before the voices. */ draft?: boolean }; state: JobState; percent: number | null; step: string; left: string; log: string[]; made: string; started: string | null; ended: string | null; usual: number | null; seen: boolean }

// ------------------------------------------------------------------ the story engine and Claude
/** The short story of a story, for lists and the next step. */
export interface TaleInfo { stage: 'ideas' | 'choose' | 'writing' | 'ready' | 'yes' | 'changed'; points: number | null; goal: number; stops: number; round: number; minutes: number | null; /** Shorts that are written and asked for. */ shorts: number; /** You asked for Shorts of this video. */ shortsOn: boolean; /** Written Shorts that wait, because nobody asks for them. */ sleeping: number; /** After your yes only the Shorts are new, the script is the same. */ onlyShorts: boolean; script: boolean }
/** The kinds of stories. Each one has a writing guide in engine/library/stories/guides. */
export const KINDS = { suspense: 'Mystery', horror: 'Horror', divine: 'Gods', family: 'Family', comedy: 'Comedy', whatif: 'What if', facts: 'Facts' } as const;
export type StoryKind = keyof typeof KINDS;
/** In the order in which Claude does them (engine/src/tale/format.ts). */
export const TALE_STEPS = { card: 'Story card', titles: 'Titles and thumbnail ideas', map: 'Question map', new: 'Is it new?', script: 'Script', polish: 'Every line again', code: 'Counting check', listener: 'First-time listener', editor: 'Editor with the story rules', reader: 'Reader without notes', ear: 'Does it sound spoken?', sources: 'Right by the sources', viewers: 'Fresh viewers', breaker: 'Story breaker', repair: 'Repairs', shorts: 'Shorts', feelings: 'Feelings for the voices', report: 'Report' } as const;
export type TaleStep = keyof typeof TALE_STEPS;
export interface StepState { /** "open": not done yet, and the text says why. */ state: 'working' | 'done' | 'failed' | 'skipped' | 'open'; at: string; text: string }
export interface TaleIdea { id: string; title: string; first: string; last: string; strange?: string; why?: string; like?: string; genre?: string }
export interface Weak { id: string; group: string; part: string; level: 'stop' | 'weak' | 'tip'; text: string; repair: string }
/** One story rule in the report (engine/library/stories/rules). none: not needed in this story. open: nobody looked yet. */
export interface RuleRow { id: string; name: string; version: number; state: 'stop' | 'weak' | 'ok' | 'none' | 'open'; by: string[]; part: string; line: string; why: string; repair: string; also: string[] }
/** One thing that a second reader followed through the lines, without knowing the plan (engine/src/tale/tracer.ts). then: the line that answers it. how: what is wrong, empty when it is in order. */
export interface TraceRow { rule: string; who: string; what: string; ok: boolean; how: '' | 'contradiction' | 'gap' | 'taste'; part: string; at: number; line: string; then: string; why: string; repair: string }
/** The open threads first, the worst at the top. A matter of taste is no mistake. Older reports have none. */
export const followed = (r?: Pick<TaleReport, 'editor'> | null) => { const all = r?.editor?.trace ?? [], worst = ['contradiction', 'gap', 'taste']; return { all, open: all.filter(x => !x.ok).sort((a, b) => worst.indexOf(a.how) - worst.indexOf(b.how)), fine: all.filter(x => x.ok) }; };
/** check/report.json, written by the engine (engine/src/tale/report.ts). */
export interface TaleReport {
  /** Since 1 January 2027. Empty for older stories. */ table?: RuleRow[]; rules?: string; /** The version of all story rules together, and the one that the writer has read. null: nobody opened them. */ set?: string; read?: { time: string; set: string; fits: boolean } | null; rounds?: { used: number; of: number }; editor?: { trace?: TraceRow[] } | null;
  time: string; mark: string; /** 2 since 29 December 2026. Missing: older, friendlier points. */ scale?: number; genre?: string; own?: boolean; title: string; minutes: number; words: number; ready: boolean; goal: number; points: number; before: number | null;
  groups: { id: string; name: string; got: number; of: number; counted: number; seen: number | null }[]; stops: Weak[]; weakest: Weak[]; all: Weak[];
  curve: { at: number; open: number; part: string; kind: string }[]; stay: { at: number; to: number; part: string; yes: number; maybe: number; no: number; answer: boolean }[]; parts: { id: string; name: string; at: number; dur: number }[];
  viewers: { id: string; name: string; right: boolean; guess: string; happy: string; share: string; fair: string; best: string; worst: string; left: number | null; feels?: string; felt?: boolean; cut?: string }[]; guessed: number | null;
  reader?: { question: string; loses: string; until: string; reason: string; turns: { at: number; was: string; is: string }[]; names: string[] } | null; kind?: { ask: string; ok: boolean; part: string; why: string }[];
  ear?: { lines: { who: string; text: string; kind: string; why: string; better: string }[]; note: string } | null; sources?: { opened: { work: string; link: string }[]; claims: { n: number; part: string; line: string; state: 'wrong' | 'other' | 'unknown' | 'ours' | 'right'; why: string; repair: string }[]; note: string } | null;
  compare: { against: string; votes: { pick: 'new' | 'old'; why: string }[]; better: 'new' | 'old' } | null; shorts: { shorts: { id: string; name: string; seconds: number; ok: boolean; problems: string[] }[] } | null;
  known: { known: { work: string; same: string; risk: string }[]; note: string } | null; breaker: { simpler: { answer: string; closed: string }[] } | null;
  titles: { text: string; votes: number; chosen: boolean }[]; tools: string[]; missing: string[]; old: string[]; notAsked?: { name: string; why: string }[]; changes: string; used: { helpers: number; seconds: number; limit: Limit | null };
}
export interface PersonTest { id: string; name: string; date: string; want: string; guess: string; dull: string; unclear: string; goOn: 'yes' | 'maybe' | 'no' }
export interface Drop { at: number; to: number; lost: number; line: string; who: string; part: string }
export interface Retention { time: string; seconds: number; points: { at: number; kept: number }[]; drops: Drop[]; rises: Drop[]; half: number | null; start30: number | null; real: boolean }
export interface TitleTest { time: string; kind: 'title' | 'thumbnail'; tried: { text: string; share: number }[]; won: number; note: string }
export interface TalePage {
  info: TaleInfo | null; steps: Partial<Record<TaleStep, StepState>>; ideas: { best: string[]; chosen: string | null; ideas: TaleIdea[] } | null; /** The user's own idea, word for word. */ own: string | null; report: TaleReport | null; fresh: boolean;
  texts: { id: string; name: string; path: string; there: boolean }[]; thumbs: { picture: string; words: string }[]; shorts: { id: string; name: string; seconds: number; ok: boolean; problems: string[]; film: string | null }[];
  people: PersonTest[]; retention: Retention | null; titleTests: TitleTest[]; talk: TalkLine[]; session: { id: string; link: string; busy: string | null } | null; task: Task | null; old: { file: string; time: string; why: string; points: number | null }[];
}
/** One line of the conversation about a video. "vscode" lines come from the same session, opened in VS Code. */
export interface TalkLine { id: string; at: string; who: 'you' | 'claude' | 'click'; where: 'website' | 'vscode'; text: string }

export const TASKS = {
  ideas: { name: 'Find ten ideas', about: 'Claude looks for ten ideas and shows the best three.' },
  story: { name: 'Write the story', about: 'Story card, titles, thumbnail ideas, question map, script, all checks, repairs and the report. Shorts only when you ask for them.' },
  change: { name: 'Change the story', about: 'Claude changes only what you say and checks it again.' },
  shorts: { name: 'Write the Shorts', about: 'Two or three small stories out of the long one. Only for a video for which you ask.' },
  ask: { name: 'Answer a question', about: '' },
  go: { name: 'Go on', about: 'Claude goes on where it stopped.' },
  film: { name: 'Make the film', about: 'Pictures and a preview, after your yes to the script. You choose the voices.' },
  notes: { name: 'Repair by your notes', about: 'Claude repairs the film at the places of your notes and makes a new preview.' },
  lesson: { name: 'Learn from a video', about: 'Claude reads the text of a teacher video and finds three lessons.' },
} as const;
export type TaskKind = keyof typeof TASKS;
/** Works of Claude that draw with the engine. They take hours and much memory, so the engine and the voices wait for them, and they wait for the engine. */
export const draws = (k?: TaskKind) => k === 'film' || k === 'notes';
/** A preview that was made before the voices. The engine takes no yes for it, because the voices change the length of every picture. */
export const isMute = (r?: Pick<Render, 'what' | 'quality'> | null) => r?.what === 'preview' && !!r.quality?.checks.some(c => c.name === 'real voice' && !c.ok);
export type TaskState = 'waiting' | 'working' | 'paused' | 'done' | 'failed' | 'stopped';
/** How much of the plan of Claude is used, in percent. The times are seconds since 1970. */
export interface Limit { five: number | null; fiveEnds: number | null; week: number | null; weekEnds: number | null; status: string }
export interface Task { _id: string; kind: TaskKind; video: string; channel: string; title: string; ask: string; state: TaskState; step: string; log: string[]; answer: string; made: string; started: string | null; ended: string | null; until: string | null; words: number; weekFrom: number | null; weekTo: number | null; seen: boolean; /** Its chat: "claude --resume" with this shows it in a terminal. */ session?: string; /** The website or you started it again after an error. Then it does not start again by itself. */ second?: boolean; /** For the time that is left (shared/pace.ts). */ model?: string; marks?: Mark[]; plan?: Plan | null }
export interface Desk { program: boolean; model: 'opus' | 'sonnet'; limit: (Limit & { at: string }) | null; tasks: Task[]; /** How many videos Claude works on at the same time. */ atOnce: number; helpers: Helper[] }
/** Short works of Claude outside of the list, all of them for the voices (server/chats.ts). */
export const HELPERS = { feelings: 'Set the feelings', lines: 'Voice lines with ElevenLabs', voices: 'Look for voices', best: 'Choose the best voices' } as const;
export interface Helper { /** Also the number of its chat. */ id: string; kind: keyof typeof HELPERS; video: string; title: string; room: string; state: 'working' | 'done' | 'failed'; step: string; started: string; ended: string | null }
export interface StoryRule { id: string; text: string; genre: string; source: string; link?: string; since: string; state: 'new' | 'on' | 'off'; helped: number; hurt: number; note?: string }
export interface RuleBook { version: number; rules: StoryRule[]; older: number; last: string; /** The story rules of the user with their version ("story-rules v2"), and the mistakes that the engine learned from. */ set: string; learned: Learned[] }
/** A mistake that was found in a story, made into one sentence for every story (engine/library/stories/lessons). A draft waits for the user's yes. */
export interface Learned { id: string; date: string; rule: string; said: string; failure: string; principle: string; kind: 'mistake' | 'taste'; state: 'draft' | 'on' | 'off'; /** Two new helpers told the bad example from the good one. null: nobody has read them. */ tried: boolean | null; bad: string[]; good: string[] }
export interface Exam { ok: boolean; at: string; lines: string[] }
export interface Phone { on: boolean; ready: boolean; password: boolean; addresses: string[]; problem: string }

// ------------------------------------------------------------------ the rest
export interface BinItem { _id: string; what: 'video' | 'file' | 'folder' | 'channel' | 'idea' | 'note'; name: string; from: string; at: string; size: number }
export interface Activity { _id: string; at: string; what: string; text: string; video: string; channel: string }
export interface Need { id: string; tone: 'now' | 'next' | 'soft' | 'bad'; title: string; text: string; video: string; channel: string; cover: Video['cover']; button: string; to: string; run: Action | null }
export interface Home { needs: Need[]; latest: FileInfo[]; activity: Activity[]; space: { free: number; total: number; videos: number; work: number } }
/** toured: the short tour was seen or closed once. */
export interface Settings { name: string; tagline: string; you: string; toured: boolean }
/** phone: this page is open on a phone, where only looking, yes and no, notes and messages to Claude are allowed. */
export interface Status { phone: boolean; db: boolean; dbText: string; engine: { found: boolean; ffmpeg: boolean; busy: boolean; waiting: number }; /** The folders are being read for the first time after the start, so videos can still be missing. */ reading: boolean; settings: Settings; home: string; /** The folder in which Claude works. Its chats are found only from there. */ desk: string; dbUrl: string; port: number; version: string; started: string; node: string }
export interface Found { kind: 'video' | 'idea' | 'note' | 'file' | 'channel'; id: string; title: string; text: string; channel: string; to: string; place?: string; path?: string; file?: Kind; mtime?: number }

/** What YouTube accepts. */
export const LIMITS = { title: 100, titleGood: 60, description: 5000, tags: 500, hashtags: 15, hashtagsShown: 3 };
export const UPLOAD_CHECKS: { id: string; text: string; help: string }[] = [
  { id: 'watched', text: 'I watched the whole video once, with headphones', help: 'From the first to the last second, without stopping.' },
  { id: 'altered', text: 'I answered "Altered or synthetic content" in YouTube Studio', help: 'YouTube asks this when something looks real but is not. A drawn story normally does not need it. Read the question and answer honestly.' },
  { id: 'kids', text: 'I answered "Made for kids"', help: 'Say yes only if the video is really made for children. It turns off comments and personal ads.' },
  { id: 'subtitles', text: 'I added the subtitles file', help: 'YouTube Studio, Subtitles, then the .srt file from this page.' },
  { id: 'end', text: 'I added an end screen with the next video', help: 'It can stand in the last 5 to 20 seconds.' },
];
export const tagLetters = (tags: string[]) => tags.reduce((n, t) => n + t.length + (/\s/.test(t) ? 2 : 0), 0) + Math.max(0, tags.length - 1);
