// What the server and the page tell each other. Both sides use this one file.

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
export interface Timeline { tag: string; duration: number; shots: { id: string; start: number; dur: number }[]; lines: { id: string; who: string; name: string; text: string; start: number; end: number; shot: string }[] }

// ------------------------------------------------------------------ ideas, notes, files
export const IDEA_STATES = ['new', 'good', 'later', 'used'] as const;
export type IdeaState = (typeof IDEA_STATES)[number];
export interface Idea { _id: string; channel: string; title: string; hook: string; note: string; stars: number; state: IdeaState; checked: boolean; video: string | null; made: string; changed: string }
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
export interface Job { _id: string; action: Action; video: string; channel: string; title: string; options: { format?: Format; shots?: string[]; stage?: YesStage }; state: JobState; percent: number | null; step: string; left: string; log: string[]; made: string; started: string | null; ended: string | null; usual: number | null; seen: boolean }

// ------------------------------------------------------------------ the story engine and Claude
/** The short story of a story, for lists and the next step. */
export interface TaleInfo { stage: 'ideas' | 'choose' | 'writing' | 'ready' | 'yes' | 'changed'; points: number | null; goal: number; stops: number; round: number; minutes: number | null; shorts: number }
export const TALE_STEPS = { card: 'Story card', titles: 'Titles and thumbnail ideas', map: 'Question map', script: 'Script', polish: 'Every line again', code: 'Counting check', viewers: 'Fresh viewers', breaker: 'Story breaker', new: 'Is it new?', repair: 'Repairs', shorts: 'Shorts', report: 'Report' } as const;
export type TaleStep = keyof typeof TALE_STEPS;
export interface StepState { state: 'working' | 'done' | 'failed' | 'skipped'; at: string; text: string }
export interface TaleIdea { id: string; title: string; first: string; last: string; strange?: string; why?: string; like?: string }
export interface Weak { id: string; group: string; part: string; level: 'stop' | 'weak' | 'tip'; text: string; repair: string }
/** check/report.json, written by the engine (engine/src/tale/report.ts). */
export interface TaleReport {
  time: string; mark: string; title: string; minutes: number; words: number; ready: boolean; goal: number; points: number; before: number | null;
  groups: { id: string; name: string; got: number; of: number; counted: number; seen: number | null }[]; stops: Weak[]; weakest: Weak[]; all: Weak[];
  curve: { at: number; open: number; part: string; kind: string }[]; stay: { at: number; to: number; part: string; yes: number; maybe: number; no: number; answer: boolean }[]; parts: { id: string; name: string; at: number; dur: number }[];
  viewers: { id: string; name: string; right: boolean; guess: string; happy: string; share: string; fair: string; best: string; worst: string; left: number | null }[]; guessed: number | null;
  compare: { against: string; votes: { pick: 'new' | 'old'; why: string }[]; better: 'new' | 'old' } | null; shorts: { shorts: { id: string; name: string; seconds: number; ok: boolean; problems: string[] }[] } | null;
  known: { known: { work: string; same: string; risk: string }[]; note: string } | null; breaker: { simpler: { answer: string; closed: string }[] } | null;
  titles: { text: string; votes: number; chosen: boolean }[]; tools: string[]; missing: string[]; old: string[]; changes: string; used: { helpers: number; seconds: number; limit: Limit | null };
}
export interface PersonTest { id: string; name: string; date: string; want: string; guess: string; dull: string; unclear: string; goOn: 'yes' | 'maybe' | 'no' }
export interface Drop { at: number; to: number; lost: number; line: string; who: string; part: string }
export interface Retention { time: string; seconds: number; points: { at: number; kept: number }[]; drops: Drop[]; rises: Drop[]; half: number | null; start30: number | null; real: boolean }
export interface TitleTest { time: string; kind: 'title' | 'thumbnail'; tried: { text: string; share: number }[]; won: number; note: string }
export interface TalePage {
  info: TaleInfo | null; steps: Partial<Record<TaleStep, StepState>>; ideas: { best: string[]; chosen: string | null; ideas: TaleIdea[] } | null; report: TaleReport | null; fresh: boolean;
  texts: { id: string; name: string; path: string; there: boolean }[]; thumbs: { picture: string; words: string }[]; shorts: { id: string; name: string; seconds: number; ok: boolean; problems: string[]; film: string | null }[];
  people: PersonTest[]; retention: Retention | null; titleTests: TitleTest[]; talk: TalkLine[]; session: { id: string; link: string; busy: string | null } | null; task: Task | null; old: { file: string; time: string; why: string; points: number | null }[];
}
/** One line of the conversation about a video. "vscode" lines come from the same session, opened in VS Code. */
export interface TalkLine { id: string; at: string; who: 'you' | 'claude' | 'click'; where: 'website' | 'vscode'; text: string }

export const TASKS = {
  ideas: { name: 'Find ten ideas', about: 'Claude looks for ten ideas and shows the best three.' },
  story: { name: 'Write the story', about: 'Story card, titles, question map, script, all checks, Shorts and the report.' },
  change: { name: 'Change the story', about: 'Claude changes only what you say and checks it again.' },
  ask: { name: 'Answer a question', about: '' },
  go: { name: 'Go on', about: 'Claude goes on where it stopped.' },
  film: { name: 'Make the film', about: 'Pictures, voice and a preview, after your yes to the script.' },
  lesson: { name: 'Learn from a video', about: 'Claude reads the text of a teacher video and finds three lessons.' },
} as const;
export type TaskKind = keyof typeof TASKS;
export type TaskState = 'waiting' | 'working' | 'paused' | 'done' | 'failed' | 'stopped';
/** How much of the plan of Claude is used, in percent. The times are seconds since 1970. */
export interface Limit { five: number | null; fiveEnds: number | null; week: number | null; weekEnds: number | null; status: string }
export interface Task { _id: string; kind: TaskKind; video: string; channel: string; title: string; ask: string; state: TaskState; step: string; log: string[]; answer: string; made: string; started: string | null; ended: string | null; until: string | null; words: number; weekFrom: number | null; weekTo: number | null; seen: boolean }
export interface Desk { program: boolean; model: 'opus' | 'sonnet'; limit: (Limit & { at: string }) | null; tasks: Task[] }
export interface StoryRule { id: string; text: string; genre: string; source: string; link?: string; since: string; state: 'new' | 'on' | 'off'; helped: number; hurt: number; note?: string }
export interface RuleBook { version: number; rules: StoryRule[]; older: number; last: string }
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
export interface Status { phone: boolean; db: boolean; dbText: string; engine: { found: boolean; ffmpeg: boolean; busy: boolean; waiting: number }; settings: Settings; home: string; dbUrl: string; port: number; version: string; started: string; node: string }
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
