// The words of "Explain this page": one entry for every page and every tab of a video.
// Names of real buttons stand in “these marks”. tests/help.test.ts looks if they are still on the page, so change both together.
import type { Video } from '../../../shared/types.ts';

export type IconName = 'AlignLeft' | 'AppWindow' | 'Archive' | 'ArchiveRestore' | 'ArrowRight' | 'AudioLines' | 'BookMarked' | 'BookOpen' | 'Bot' | 'Boxes' | 'CalendarDays' | 'Camera' | 'Captions' | 'ChartColumn' | 'ChartLine' | 'Check' | 'ChevronsLeftRight' | 'ChevronsUpDown' | 'CircleCheck' | 'CircleHelp' | 'CircleStop' | 'Clapperboard' | 'ClipboardCheck' | 'Columns3' | 'Copy' | 'Download' | 'Drama' | 'Ellipsis' | 'ExternalLink' | 'Eye' | 'FilePlus' | 'FileText' | 'FileUp' | 'Folder' | 'FolderOpen' | 'FolderPlus' | 'FolderTree' | 'Gauge' | 'GraduationCap' | 'Hand' | 'HardDrive' | 'Headphones' | 'HeartPulse' | 'History' | 'House' | 'Image' | 'ImageUp' | 'Images' | 'Keyboard' | 'Layers' | 'LayoutGrid' | 'Lightbulb' | 'Link2' | 'ListChecks' | 'ListFilter' | 'ListVideo' | 'MessageCircle' | 'MessageCircleQuestion' | 'MessageSquarePlus' | 'Mic' | 'Milestone' | 'Monitor' | 'MonitorPlay' | 'Moon' | 'MousePointerClick' | 'Music' | 'Palette' | 'PenLine' | 'Pencil' | 'PencilLine' | 'Play' | 'Plus' | 'Power' | 'RefreshCw' | 'Repeat2' | 'RotateCcw' | 'Route' | 'Ruler' | 'Save' | 'Search' | 'Server' | 'Settings' | 'Smartphone' | 'Sparkles' | 'SpellCheck' | 'SquareCheck' | 'Star' | 'StickyNote' | 'Sun' | 'Table' | 'ThumbsDown' | 'ThumbsUp' | 'Timer' | 'Trash2' | 'TrendingDown' | 'TriangleAlert' | 'Trophy' | 'Tv' | 'Type' | 'Undo2' | 'Upload' | 'Users' | 'Wrench' | 'Zap' | 'ZoomIn';
type Tone = '' | 'sun' | 'good' | 'bad';
/** A small picture beside a step. It is made of the real parts of the page (pictures.tsx). */
export type Pic = { b: [text: string, icon?: IconName, kind?: Tone][] } | { field: string; icon?: IconName; b?: string } | { seg: string[]; on?: number } | { chips: [text: string, tone?: Tone | 'on'][]; to?: boolean } | { keys: [key: string, does: string][] } | { stars: number } | { beads: number }
  | { row: string; sub?: string; icon?: IconName; tag?: [string, Tone]; b?: string; time?: string } | { rows: [icon: IconName, text: string, tag?: string, tone?: Tone][] } | { ring: number; text: string } | { bar: number; text: string } | { ticks: [text: string, done: boolean][] } | { pick: string[] } | { say: string; then: string }
  | { line: string; who?: string; time?: string; off?: string } | { wave: string } | { draw: 'play' | 'shots' | 'week' | 'day' | 'board' | 'leave' | 'grow' | 'phone' | 'channels' | 'colours' | 'theme' | 'people' | 'logo' | 'drop' };
/** "at" is the real place on the page: a CSS selector, or "=Words" for a button or a box that begins with these words (places.ts). "pc" does not show on the phone. */
export interface Step { icon: IconName; do: string; how: string; pic: Pic; at?: string; pc?: true }
/** The colour of a card says what it is for: look, make, change, keep safe. */
export type Sort = 'see' | 'make' | 'change' | 'safe';
export interface Can { sort: Sort; icon: IconName; name: string; text: string; pc?: true }
export interface PageHelp { name: string; icon: IconName; tone: 'blue' | 'teal' | 'violet' | 'orange' | 'green' | 'navy'; line: string; steps: Step[]; can: Can[]; tips: string[]; keys?: [key: string, does: string][]; next?: HelpId }
export type HelpId = 'home' | 'ideas' | 'stories' | 'rules' | 'videos' | 'calendar' | 'files' | 'engine' | 'notes' | 'channels' | 'channel' | 'bin' | 'settings' | 'guide' | 'v-overview' | 'v-start' | 'v-story' | 'v-text' | 'v-voices' | 'v-pictures' | 'v-upload' | 'v-files' | 'v-numbers' | 'v-history';

export const HELP: Record<HelpId, PageHelp> = {
  // ------------------------------------------------------------------ see and plan
  home: { name: 'Home', icon: 'House', tone: 'blue', line: 'Open it first, every day. It shows what needs you now and where every video is.', next: 'ideas', steps: [
    { icon: 'ListChecks', do: 'Start with “Waits for you”', how: 'The most urgent thing stands on top. Its yellow button brings you to the right place.', pic: { row: 'Watch the preview', sub: '500 गवाह, 0 जवाब', icon: 'Clapperboard', b: 'Watch it' }, at: '.needs' },
    { icon: 'Play', do: 'Watch the newest video', how: 'Press play right here. “Open” brings you to the page of this video.', pic: { draw: 'play' }, at: '.stage' },
    { icon: 'Lightbulb', do: 'Write down an idea', how: 'One line is enough. Press Enter, and it is saved under Ideas.', pic: { field: 'An idea? Write it down', icon: 'Lightbulb' }, at: '.quick' },
    { icon: 'Milestone', do: 'Pull a bead', how: 'Every video is a thread from Idea to Uploaded. Pull its yellow bead to the next step.', pic: { beads: 2 }, at: '.loom' },
    { icon: 'Plus', do: 'Start something new', how: 'The row on top begins a story, a video or an idea, or opens the engine.', pic: { b: [['New story', 'PenLine'], ['New video', 'Clapperboard'], ['New idea', 'Lightbulb']] }, at: '.do-row', pc: true },
  ], can: [
    { sort: 'see', icon: 'CalendarDays', name: '“Next seven days”', text: 'What is planned. Click an empty day to plan a video.' },
    { sort: 'see', icon: 'Images', name: '“Newest files”', text: 'The last pictures, videos and sounds. Click to look or listen.' },
    { sort: 'see', icon: 'Bot', name: '“Claude is free”', text: 'On top of every page. The list shows what Claude does, and what waits, broke or was stopped.', pc: true },
    { sort: 'see', icon: 'HardDrive', name: 'Engine and disk', text: 'Is the engine free, and how much space is left?' },
    { sort: 'see', icon: 'Tv', name: 'Only one channel', text: 'Choose it at the top left. Every page then shows only this one.' },
    { sort: 'change', icon: 'MousePointerClick', name: 'Right click', text: 'On a thread or a file it opens a menu: rename, copy, delete.', pc: true },
    { sort: 'safe', icon: 'Moon', name: 'Resting channels', text: 'Their videos are hidden. The line under the threads shows them.' },
  ], tips: ['You can drop files from your computer on any page.'], keys: [['Ctrl K', 'Find a video, an idea or a word in a story']] },

  ideas: { name: 'Ideas', icon: 'Lightbulb', tone: 'blue', line: 'No good idea gets lost. The best one becomes your next video.', next: 'stories', steps: [
    { icon: 'PencilLine', do: 'Type an idea', how: 'One line is enough. Press Enter, and it is saved.', pic: { field: 'Type an idea and press Enter', icon: 'Lightbulb', b: 'Add' }, at: '.quick' },
    { icon: 'Star', do: 'Give it stars', how: 'One to five. The best ideas stand first.', pic: { stars: 4 }, at: '.idea-card .stars' },
    { icon: 'Search', do: 'Is it new?', how: 'Look on YouTube. If nobody made this video yet, click “Not checked”.', pic: { chips: [['Not checked'], ['Checked', 'good']], to: true }, at: '.idea-card .chip' },
    { icon: 'Clapperboard', do: 'Make it a video', how: 'Press the button on the card. Then choose the channel and the day.', pic: { b: [['Make it a video', 'ArrowRight']] }, at: '=Make it a video' },
    { icon: 'PenLine', do: 'Choose who writes', how: '“Claude writes it” makes the whole script. With “Write it myself” you write the text.', pic: { b: [['Write it myself'], ['Claude writes it', 'PenLine', 'sun']] } },
  ], can: [
    { sort: 'make', icon: 'Plus', name: '“With all details”', text: 'Save the first sentence, a note, the channel and the stars too.' },
    { sort: 'change', icon: 'Pencil', name: 'Change an idea', text: 'Click on its text. You can change everything.' },
    { sort: 'see', icon: 'Layers', name: 'Four lists', text: 'To choose from, good, later, and what became a video.' },
    { sort: 'see', icon: 'Search', name: 'Find and order', text: 'Search for a word. Show the best or the newest first.' },
    { sort: 'change', icon: 'Ellipsis', name: 'The three dots', text: 'Put it under New, Good or Later, or delete it.' },
    { sort: 'see', icon: 'Bot', name: 'Ideas from Claude', text: 'Claude looks for ten ideas for a story. The good ones that you do not take come here.' },
  ], tips: ['Think of the first sentence: it decides if somebody stays.', 'A deleted idea goes to the bin and can come back.'] },

  // ------------------------------------------------------------------ stories with Claude
  stories: { name: 'Stories', icon: 'PenLine', tone: 'teal', line: 'Claude writes a story and tests it. You choose the idea, read the script and say yes or no.', next: 'rules', steps: [
    { icon: 'Tv', do: 'Choose the channel', how: 'The story is made for this channel.', pic: { draw: 'channels' }, at: '.stories .picks', pc: true },
    { icon: 'Lightbulb', do: 'Whose idea?', how: 'Let Claude find ten ideas, or write your own in two or three sentences.', pic: { seg: ['Claude finds 10 ideas', 'My own idea'], on: 1 }, at: '.stories form .segment', pc: true },
    { icon: 'Drama', do: 'Choose the kind', how: 'Each kind has its own writing guide. You can also let Claude decide.', pic: { chips: [['Mystery', 'on'], ['Horror'], ['Gods'], ['Family'], ['Comedy'], ['What if'], ['Facts']] }, at: '.stories .kinds', pc: true },
    { icon: 'Sparkles', do: 'Press the yellow button', how: 'Now Claude works. You can close this page and do other things.', pic: { b: [['Find ideas', 'Sparkles', 'sun'], ['Write this story', 'Sparkles', 'sun']] }, at: '.stories form .btn.sun', pc: true },
    { icon: 'BookOpen', do: 'Read and decide', how: 'Under “Your stories” a yellow mark shows what waits for you. Click on the story.', pic: { row: '500 गवाह, 0 जवाब', sub: '84 points', icon: 'BookOpen', tag: ['Waits for your yes', 'sun'] }, at: '=Your stories' },
  ], can: [
    { sort: 'see', icon: 'ListChecks', name: 'See Claude work', text: 'Every step stands there, and how much time is left. “Stop” keeps what is written.' },
    { sort: 'see', icon: 'Copy', name: 'The copy icon', text: 'Every work of Claude has it. Paste the line into a terminal, and you see the whole chat.', pc: true },
    { sort: 'see', icon: 'Layers', name: 'Two videos at once', text: 'Claude works on two videos at the same time. Choose one or two in its list on top.', pc: true },
    { sort: 'safe', icon: 'History', name: 'A work broke or was stopped?', text: 'Press “Go on”, here or in the list “Claude” on top. What is ready stays.' },
    { sort: 'see', icon: 'Gauge', name: '“Your Claude plan”', text: 'How much is used, of five hours and of the week.' },
    { sort: 'change', icon: 'Bot', name: '“Who writes?”', text: 'Opus is the best one. Sonnet saves your limit.', pc: true },
    { sort: 'see', icon: 'History', name: '“What Claude did”', text: 'Every work, how long it took and what it used.' },
    { sort: 'safe', icon: 'Timer', name: 'The limit is full?', text: 'Nothing is lost. The work waits and goes on by itself when the website is open.' },
    { sort: 'change', icon: 'BookMarked', name: '“Rule book”', text: 'What Claude follows in every story. The switch is at the top right.', pc: true },
  ], tips: ['It works with your own Claude login: no API key, no extra bill.', 'No film is made before your yes to the script.'] },

  rules: { name: 'Rule book', icon: 'BookMarked', tone: 'teal', line: 'What Claude follows in every new story. A new rule works only after your yes.', next: 'videos', steps: [
    { icon: 'ThumbsUp', do: 'Look at new rules', how: 'They stand on top and wait. “Yes, use it” switches a rule on.', pic: { row: 'Never kill the dog', icon: 'BookMarked', b: 'Yes, use it' }, at: '=Yes, use it | .rule-rows' },
    { icon: 'MonitorPlay', do: 'Learn from a video', how: 'Paste a YouTube link about storytelling. Claude finds up to three lessons.', pic: { field: 'https://youtu.be/…', b: 'Learn from it' }, at: '=Teacher video' },
    { icon: 'PencilLine', do: 'Write your own rule', how: 'One short line. Then choose for which stories it counts.', pic: { field: 'For example: never kill the dog', b: 'Add' }, at: '=Your own rule' },
    { icon: 'GraduationCap', do: 'Look at the exam', how: 'Twelve test stories and every mistake that you found. It runs by itself after every new rule and costs nothing.', pic: { chips: [['Passed', 'good'], ['Not passed', 'bad']] }, at: '=Exam' },
    { icon: 'GraduationCap', do: 'Look at what it learned', how: 'Tell Claude what was wrong in a story. If it can happen in every story, it waits here for your yes.', pic: { row: 'A promise has an hour', icon: 'GraduationCap', b: 'Yes, use it' }, at: '=Learned from your words, waits for your yes | =Learned from your words' },
    { icon: 'RotateCcw', do: 'Not better? Go back', how: '“Switch off” stops one rule. “Take back the last change” brings the older book.', pic: { b: [['Switch off'], ['Take back the last change', 'RotateCcw']] }, at: '=Take back the last change' },
  ], can: [
    { sort: 'see', icon: 'ChartColumn', name: 'Did it help?', text: 'Under a rule you see how many times it helped.' },
    { sort: 'see', icon: 'Link2', name: 'Where it comes from', text: 'Every rule shows its source and its date.' },
    { sort: 'change', icon: 'Layers', name: 'For one kind only', text: 'A rule counts for every story, or only for horror, for example.' },
    { sort: 'see', icon: 'GraduationCap', name: '“The mistake, with an example”', text: 'A small bad scene and a good one, for every mistake that you found.' },
    { sort: 'see', icon: 'BookOpen', name: 'The last lessons', text: 'Open “What Claude learned the last time” to read them.' },
    { sort: 'make', icon: 'GraduationCap', name: '“Run the exam”', text: 'Start it by hand at any time.' },
  ], tips: ['A good rule is short: one thing, one line.', 'Rules for films are on another page: “Notes and rules”.'] },

  // ------------------------------------------------------------------ all videos
  videos: { name: 'Videos', icon: 'Clapperboard', tone: 'blue', line: 'All your videos, from the first word to YouTube.', next: 'calendar', steps: [
    { icon: 'Plus', do: 'Make a new video', how: 'Give it a title and a channel. The folder and the page are made for you.', pic: { b: [['New video', 'Plus', 'sun']] }, at: '=New video' },
    { icon: 'Columns3', do: 'Choose how you see them', how: 'The board shows the steps, the list shows the facts, the pictures show the covers.', pic: { seg: ['Board', 'List', 'Pictures'] }, at: '.tools .segment' },
    { icon: 'Hand', do: 'Drag a card', how: 'On the board, pull it to the next step. An idea that you pull becomes a video.', pic: { draw: 'board' }, at: '.board' },
    { icon: 'MousePointerClick', do: 'Open a video', how: 'Click on it. On its page you read, watch, listen and upload.', pic: { row: 'केस 01: ग़ायब दुल्हन', sub: 'Read the script and say yes', icon: 'Clapperboard' }, at: '.board-card:not(.idea) | .video-tile | .table tbody tr' },
  ], can: [
    { sort: 'see', icon: 'Milestone', name: 'Five steps', text: 'Idea, Story, Film, Ready, Uploaded. The small line on a card says what comes next.' },
    { sort: 'see', icon: 'ListFilter', name: 'Find and sort', text: 'By word, by shape, by date, by step or by name.' },
    { sort: 'change', icon: 'Ellipsis', name: 'The three dots', text: 'Change the title, move it to another step or channel, copy it, delete it.', pc: true },
    { sort: 'see', icon: 'StickyNote', name: 'The small number', text: 'How many notes of this video are still open.' },
    { sort: 'safe', icon: 'Archive', name: '“Put aside”', text: 'Hides a video that you do not need now. A switch on top shows it again.' },
    { sort: 'safe', icon: 'Moon', name: '“Resting channels”', text: 'They are hidden. The switch on top shows them.' },
  ], tips: ['A right click on a card opens the same menu as the three dots.', 'A deleted video goes to the bin with all its files and can come back.'] },

  calendar: { name: 'Calendar', icon: 'CalendarDays', tone: 'blue', line: 'Which video comes out on which day. You see the empty days at once.', next: 'files', steps: [
    { icon: 'ListVideo', do: 'Look at “No date yet”', how: 'On the right stand all videos that have no day.', pic: { rows: [['Clapperboard', '500 गवाह, 0 जवाब'], ['Clapperboard', 'केस 01: ग़ायब दुल्हन']] }, at: '.cal-side' },
    { icon: 'Hand', do: 'Drag one to a day', how: 'Let it go on the day when it should come out.', pic: { draw: 'week' }, at: '.cal-grid' },
    { icon: 'Undo2', do: 'Changed your mind?', how: 'Drag it to another day, or back to the right side.', pic: { chips: [['Friday', 'sun'], ['No date yet']], to: true } },
    { icon: 'Plus', do: 'Plan a new video', how: 'Point at a day and press the small plus. The day is filled in already.', pic: { draw: 'day' }, at: '.cal-day.now' },
  ], can: [
    { sort: 'see', icon: 'ChevronsLeftRight', name: 'Other months', text: 'The arrows go back and on. “Today” brings you back.' },
    { sort: 'see', icon: 'Palette', name: 'Colours', text: 'Every channel has its own. Green with a tick means: it is on YouTube.' },
    { sort: 'see', icon: 'TriangleAlert', name: 'Red', text: 'This day is over, but the video is not uploaded.' },
    { sort: 'see', icon: 'MousePointerClick', name: 'Click on a video', text: 'It opens the page of this video.' },
  ], tips: ['You can also write the day on the page of the video, in the box “Plan”.', 'Want to see one channel only? Choose it at the top left.'] },

  // ------------------------------------------------------------------ make
  files: { name: 'Files', icon: 'Folder', tone: 'orange', line: 'All files of all videos, right here. You do not have to look for folders on the computer.', next: 'engine', steps: [
    { icon: 'FolderOpen', do: 'Open a folder', how: 'First the channel, then the video. The line on top brings you back.', pic: { rows: [['Tv', 'Raaz Ka Naksha'], ['Clapperboard', '500 गवाह, 0 जवाब'], ['Folder', 'renders']] }, at: '.folder-grid' },
    { icon: 'Eye', do: 'Look or listen', how: 'Click on a file. Pictures, videos, sounds and texts open right here.', pic: { draw: 'shots' }, at: '.file-grid | .table.files' },
    { icon: 'FileUp', do: 'Add files', how: 'Open the folder of a video and press “Add files”. Or drop them on the page.', pic: { draw: 'drop' }, at: '=Add files' },
    { icon: 'SquareCheck', do: 'Choose several', how: 'Tick the small boxes. Then move, copy or delete all of them together.', pic: { ticks: [['p1.png', true], ['p2.png', true], ['p3.png', false]] }, at: '.pick' },
  ], can: [
    { sort: 'see', icon: 'Layers', name: '“All files”', text: 'The last tab shows every file: newest, biggest or longest first.' },
    { sort: 'change', icon: 'Ellipsis', name: 'The three dots', text: 'Save a copy, rename, move, delete, or use a picture as thumbnail.' },
    { sort: 'make', icon: 'FolderPlus', name: '“New folder”', text: 'Make one inside the folder of a video.' },
    { sort: 'see', icon: 'LayoutGrid', name: 'Pictures or list', text: 'Big pictures, or a table with length, size and date.' },
    { sort: 'safe', icon: 'Wrench', name: '“Work files”', text: 'The engine needs them, so they are hidden. The switch shows them.' },
    { sort: 'see', icon: 'BookOpen', name: 'The other tabs', text: 'Channel look, papers and voice tests. You can only read them here.' },
  ], tips: ['A deleted file goes to the bin first and can come back.'] },

  engine: { name: 'Engine', icon: 'Zap', tone: 'orange', line: 'The machine that draws, speaks and renders your videos on this computer.', next: 'notes', steps: [
    { icon: 'Clapperboard', do: 'Choose a video', how: 'Only videos with a script are in this list.', pic: { field: '500 गवाह, 0 जवाब', icon: 'Clapperboard' }, at: '=Start new work' },
    { icon: 'ClipboardCheck', do: '“Check the script”', how: 'It looks for mistakes before a long work. It changes nothing.', pic: { ticks: [['Names', true], ['Times', true], ['Clues', true]] }, at: '=Check the script' },
    { icon: 'Images', do: '“Make pictures”', how: 'One picture of every shot, on one sheet. You see early what looks wrong.', pic: { draw: 'shots' }, at: '=Make pictures' },
    { icon: 'MonitorPlay', do: '“Make a preview”', how: 'A smaller video. Watch it, then write notes or say yes.', pic: { bar: 73, text: 'Make a preview' }, at: '=Make a preview' },
    { icon: 'Clapperboard', do: '“Make the final video”', how: 'Full size, with a quality check. After your yes comes “Make the upload folder”.', pic: { draw: 'play' }, at: '=Make the final video' },
  ], can: [
    { sort: 'see', icon: 'Gauge', name: 'How far is it?', text: 'Percent, time that is left, and a “Stop” button.' },
    { sort: 'safe', icon: 'ListVideo', name: 'One after the other', text: 'Start several works. They wait in a list and begin by themselves.' },
    { sort: 'see', icon: 'History', name: '“What it did”', text: 'Click a line to read everything. If it failed, press “Copy for Claude”.' },
    { sort: 'make', icon: 'AudioLines', name: '“Test the voice”', text: 'Makes the voice and listens to every line.' },
    { sort: 'safe', icon: 'HeartPulse', name: '“Health check”', text: 'Looks if all parts of the engine are there.' },
    { sort: 'safe', icon: 'Trash2', name: '“Clean up”', text: 'Deletes work files and frees space. The engine can make them again.' },
    { sort: 'make', icon: 'Palette', name: '“Draw its pictures again”', text: 'New sheets with all people, things and places of a channel.' },
  ], tips: ['You can leave this page. A message tells you when the work is done.', 'The small sign in the bar on top shows on every page how far it is.'] },

  // ------------------------------------------------------------------ keep order
  notes: { name: 'Notes and rules', icon: 'StickyNote', tone: 'green', line: 'A note is for one video. A rule is for every video that comes.', next: 'channels', steps: [
    { icon: 'MessageSquarePlus', do: 'Write notes while you watch', how: 'On the page of a video, press N at the second where something is wrong.', pic: { keys: [['N', 'note at this second']] } },
    { icon: 'Play', do: 'Go to the second', how: 'Click on the yellow time. The video opens at this place.', pic: { row: 'The chair is too dark here', time: '0:16' }, at: '.note .chip.sun | .note-group' },
    { icon: 'Check', do: 'Tick what is done', how: 'It leaves the list. A button shows it again when you need it.', pic: { ticks: [['The chair is too dark', true], ['The music is too loud', false]] }, at: '.note .check' },
    { icon: 'BookMarked', do: 'Make a rule from it', how: 'Should it never happen again? “Make it a rule”, and it counts for all videos.', pic: { b: [['Make it a rule']] }, at: '.note-rule' },
    { icon: 'ListChecks', do: 'Look at the rules', how: 'They are in the second tab. Claude reads them before every film.', pic: { seg: ['Notes', 'Rules for all videos'], on: 1 }, at: '=Rules for all videos' },
  ], can: [
    { sort: 'make', icon: 'Plus', name: 'Write a rule', text: 'In the second tab, without any note.' },
    { sort: 'change', icon: 'Pencil', name: 'Change it', text: 'The pencil changes a note or a rule.' },
    { sort: 'see', icon: 'Clapperboard', name: '“Open the video”', text: 'Brings you to the video of these notes.' },
    { sort: 'safe', icon: 'Trash2', name: 'Delete it', text: 'A note goes to the bin. The old list of rules is kept as a version.' },
  ], tips: ['Claude reads your open notes before it makes the next version.', 'Rules for writing stories are in the “Rule book” under Stories.'] },

  channels: { name: 'Channels', icon: 'Tv', tone: 'green', line: 'Every channel has its own colour, folder, ideas and videos. The engine is the same for all.', next: 'bin', steps: [
    { icon: 'Plus', do: 'Make a channel', how: 'A name and a colour are enough to start.', pic: { b: [['New channel', 'Plus', 'sun']] }, at: '=New channel' },
    { icon: 'Boxes', do: 'Work on one channel', how: 'After this click every page shows only this channel.', pic: { b: [['Work on this one']] }, at: '=Work on this one' },
    { icon: 'Settings', do: 'Open its page', how: 'Click on the card. There are its settings, its videos and its look.', pic: { draw: 'channels' }, at: '.channel-card' },
  ], can: [
    { sort: 'see', icon: 'ChartColumn', name: 'Four numbers', text: 'Ideas, videos, ready and uploaded, for every channel.' },
    { sort: 'change', icon: 'ChevronsUpDown', name: 'Change it at any time', text: 'The box at the top left chooses one channel or all.' },
    { sort: 'see', icon: 'Palette', name: 'Its colour', text: 'You see it on every card, every thread and in the calendar.' },
    { sort: 'safe', icon: 'Moon', name: 'A resting channel', text: 'It is hidden on Home. You switch this on its own page.' },
  ], tips: ['A new channel can have ideas and videos at once. Its own look for the engine comes later, together with Claude.'] },

  channel: { name: 'One channel', icon: 'Tv', tone: 'green', line: 'Everything about this channel: its videos, its look and its settings.', next: 'channels', steps: [
    { icon: 'ImageUp', do: 'Give it a picture', how: 'Click on the square at the top and choose a PNG, JPG or WebP file.', pic: { draw: 'logo' }, at: '.logo-btn' },
    { icon: 'PencilLine', do: 'Fill in the settings', how: 'Name, what it is about, colour, language, videos in a week. Then press “Save”.', pic: { draw: 'colours' }, at: '=Settings of this channel' },
    { icon: 'Plus', do: 'Make a video for it', how: 'The channel is filled in already. You only write the title.', pic: { b: [['New video', 'Plus', 'sun']] }, at: '.hero =New video' },
    { icon: 'Users', do: 'Look at its people and places', how: 'The engine can draw them. Tell Claude when one should look different.', pic: { draw: 'people' }, at: '=Its look in the engine' },
  ], can: [
    { sort: 'see', icon: 'Columns3', name: '“Board”', text: 'Opens Videos with only this channel.' },
    { sort: 'see', icon: 'ExternalLink', name: '“YouTube”', text: 'Opens the real channel, when its link is saved.' },
    { sort: 'safe', icon: 'Moon', name: '“Let this channel rest”', text: 'Hides it on Home until you switch it back.' },
    { sort: 'see', icon: 'FolderOpen', name: 'Its real folder', text: '“Show in the file manager” opens it on your computer.' },
    { sort: 'safe', icon: 'Trash2', name: '“Delete the channel”', text: 'It goes to the bin with all its videos and can come back.' },
  ], tips: ['No own look yet? Tell Claude: make a skill for this channel.'] },

  bin: { name: 'Bin', icon: 'Trash2', tone: 'green', line: 'What you delete waits here. Nothing is lost by a wrong click.', next: 'settings', steps: [
    { icon: 'Search', do: 'Find the thing', how: 'You see its name, its size, when it was deleted and where it was.', pic: { row: 'old-thumbnail.jpg', sub: 'file, 1.2 MB, deleted yesterday', icon: 'Image' }, at: '.bin-list | .empty' },
    { icon: 'ArchiveRestore', do: 'Bring it back', how: 'One click, and it is in its old place again.', pic: { b: [['Bring back', 'ArchiveRestore']] }, at: '=Bring back' },
    { icon: 'Trash2', do: 'Or delete it for ever', how: 'The small bin on the right asks you first. After that it is really gone.', pic: { b: [['Delete for ever', 'Trash2', 'bad']] }, at: '.bin-list .icon-btn' },
    { icon: 'HardDrive', do: '“Empty the bin”', how: 'Frees the space on your disk. Everything in this list is gone then.', pic: { b: [['Empty the bin', 'Trash2', 'bad']] }, at: '=Empty the bin' },
  ], can: [
    { sort: 'safe', icon: 'Layers', name: 'What comes here', text: 'Videos, files, folders, channels, ideas and notes.' },
    { sort: 'safe', icon: 'Undo2', name: '“Undo” is faster', text: 'Right after you delete, the message has this button.' },
    { sort: 'see', icon: 'History', name: 'Old texts', text: 'They are not here. Open the text and click “Versions”.' },
  ], tips: ['The number beside Bin on the left shows how many things wait here.'] },

  settings: { name: 'Settings', icon: 'Settings', tone: 'green', line: 'Name, colours, phone and a safety copy. Most of it you set only once.', next: 'guide', steps: [
    { icon: 'PencilLine', do: 'Give it a name', how: 'The name of the website, and your name for the greeting. Then press “Save”.', pic: { field: 'Sutradhar', b: 'Save' }, at: '=Name of this website' },
    { icon: 'Sun', do: 'Light or dark', how: 'Light for the day, dark for the evening.', pic: { draw: 'theme' }, at: '=Colours' },
    { icon: 'Smartphone', do: 'Open it on your phone', how: 'Choose a password and press “Switch on”. Then type the address in the browser of the phone.', pic: { draw: 'phone' }, at: '=On your phone' },
    { icon: 'Download', do: 'Save a safety copy', how: 'One file with old versions of texts, the diary and the work list.', pic: { b: [['Save a copy of the database', 'Download']] }, at: '=Save a copy of the database' },
  ], can: [
    { sort: 'see', icon: 'CircleCheck', name: '“What runs”', text: 'Database, engine and FFmpeg. Green means: it is there.' },
    { sort: 'safe', icon: 'RefreshCw', name: '“Read all folders again”', text: 'Press it when you changed many files outside of this website.' },
    { sort: 'see', icon: 'Play', name: '“Learn this website”', text: 'Start the short tour again, or open the guide.' },
    { sort: 'see', icon: 'FolderOpen', name: '“Open videos”', text: 'Opens the folder with all your videos.' },
    { sort: 'safe', icon: 'Power', name: '“Close the website”', text: 'Stops the small program behind this page.' },
  ], tips: ['The phone works only in your home Wi-Fi and while this computer is on.', 'Your videos are normal files. They are safe, also without the database.'] },

  guide: { name: 'Guide', icon: 'BookOpen', tone: 'navy', line: 'The big book of this website: every feature, the way of a video, all keys and the questions.', next: 'home', steps: [
    { icon: 'ListChecks', do: 'Choose a part', how: 'The list on the left jumps to it.', pic: { rows: [['Route', 'The way of a video'], ['LayoutGrid', 'All features'], ['Keyboard', 'Keys']] }, at: '.g-nav' },
    { icon: 'Route', do: 'See the way of a video', how: 'Five steps, and who does what: you, Claude or the engine.', pic: { beads: 4 }, at: '.g-way' },
    { icon: 'LayoutGrid', do: 'Find a feature', how: 'Click a line. You land at its explanation with a small picture.', pic: { row: 'Voices', sub: 'Three tools, and you choose by ear', icon: 'AudioLines' }, at: '.g-index' },
    { icon: 'CircleHelp', do: 'Read the questions', how: 'Money, limits, voices, errors: the short answers stand at the end.', pic: { chips: [['Does it cost money?'], ['Why are the points lower?']] }, at: '.g-ask' },
  ], can: [
    { sort: 'see', icon: 'Play', name: '“Show me around”', text: 'A short tour with a light on the real buttons.' },
    { sort: 'see', icon: 'ArrowRight', name: '“Open” on a card', text: 'Brings you to the real page.' },
    { sort: 'see', icon: 'Server', name: '“How it works inside”', text: 'Folders, database, server and engine.' },
    { sort: 'see', icon: 'Keyboard', name: '“Keys”', text: 'All keys in one list.' },
  ], tips: ['The guide tells you everything. The button “Explain this page” tells you only about the page where you are.'], keys: [['?', 'All keys, on every page']] },

  // ------------------------------------------------------------------ one video
  'v-overview': { name: 'Overview', icon: 'MonitorPlay', tone: 'violet', line: 'Watch the video, write down what is wrong, and say yes when it is good.', next: 'v-story', steps: [
    { icon: 'Play', do: 'Watch it', how: 'Press play or the space key. The mouse on the thread shows small pictures.', pic: { draw: 'play' }, at: '.watch-main' },
    { icon: 'MessageSquarePlus', do: 'Something wrong? Write a note', how: 'Press N at this second, in any language. Then “Let Claude repair it” sends your open notes.', pic: { row: 'The chair is too dark here', time: '0:16' }, at: '.note-new | .note-form' },
    { icon: 'ThumbsUp', do: 'All good? Say yes', how: 'Then the next work can begin. You can take your yes back.', pic: { b: [['Yes, it is good', 'ThumbsUp', 'sun']] }, at: '.watch-main footer' },
    { icon: 'ArrowRight', do: 'Do the next step', how: 'This card always says what comes next. Its yellow button starts it.', pic: { row: 'Make the final video', sub: 'The preview has your yes.', icon: 'ArrowRight' }, at: '.next' },
  ], can: [
    { sort: 'see', icon: 'AudioLines', name: '“Spoken lines”', text: 'The second tab beside the video. Click on a line to hear it.' },
    { sort: 'change', icon: 'Camera', name: 'Thumbnail', text: 'Stop at a strong picture and press “Use this picture as thumbnail”.' },
    { sort: 'see', icon: 'History', name: '“Versions”', text: 'Every new video gets the next number. Click on an older one: it starts at the same moment.' },
    { sort: 'safe', icon: 'Undo2', name: '“Go back to version”', text: 'The film, the script and the video of then come back. The newer versions stay too.', pc: true },
    { sort: 'see', icon: 'CircleCheck', name: 'The green mark', text: 'The engine tests every video. Click on it to see how.' },
    { sort: 'change', icon: 'BookMarked', name: '“Remember it for every video”', text: 'This tick in a note makes it a rule.' },
    { sort: 'make', icon: 'Zap', name: '“Engine work”', text: 'Check, pictures, preview, final video: one click for each.', pc: true },
    { sort: 'change', icon: 'CalendarDays', name: '“Plan”', text: 'The day when it comes out, and a memo for yourself.', pc: true },
    { sort: 'change', icon: 'Milestone', name: 'The five steps', text: 'The thread at the top right. Click on a step to move the video.' },
    { sort: 'change', icon: 'Pencil', name: 'The title', text: 'Click on it to change it. The three dots have everything else.' },
  ], tips: ['Watch the final video once from start to end, with headphones, before you say yes.', 'The mark “Tells the old story”: the script was told new after this video. After your yes Claude makes the new film.'], keys: [['Space', 'Play or pause'], ['← →', '5 seconds back or on'], [', .', 'One picture back or on'], ['N', 'Note'], ['F', 'Full screen']] },

  'v-start': { name: 'Overview', icon: 'MonitorPlay', tone: 'violet', line: 'This video has no film yet. Here you see what comes next.', next: 'v-story', steps: [
    { icon: 'ArrowRight', do: 'Look at the first card', how: 'It says where the video stands. The yellow button does the next step.', pic: { row: 'Read the script and say yes', sub: '84 points', icon: 'ArrowRight' }, at: '.next' },
    { icon: 'BookOpen', do: 'Read the story', how: '“Read all of it” opens the whole text.', pic: { b: [['Read all of it', 'BookOpen', 'sun']] }, at: '.no-film' },
    { icon: 'CalendarDays', do: 'Choose a day', how: 'Write in the box “Plan” when the video should come out.', pic: { draw: 'week' }, at: '=Plan', pc: true },
    { icon: 'Zap', do: 'Start the engine', how: 'When there is a script, you make the pictures and a preview here.', pic: { b: [['Pictures', 'Images'], ['Preview', 'MonitorPlay']] }, at: '=Engine work', pc: true },
  ], can: [
    { sort: 'make', icon: 'FileUp', name: '“Add a finished video”', text: 'You have the film already? Add it, or drop it on this page.', pc: true },
    { sort: 'change', icon: 'StickyNote', name: '“Memo”', text: 'Anything that you want to remember about this video.', pc: true },
    { sort: 'see', icon: 'Smartphone', name: '“Shorts of this video”', text: 'None, until you press “Make Shorts”. Every video has its own switch.' },
    { sort: 'change', icon: 'Milestone', name: 'The five steps', text: 'The thread at the top right. Click on a step to move the video.' },
    { sort: 'change', icon: 'Pencil', name: 'The title', text: 'Click on it to change it. The three dots have everything else.' },
  ], tips: ['When the first preview is ready, the player and the notes stand here.'] },

  'v-story': { name: 'Story', icon: 'PenLine', tone: 'violet', line: 'From an idea to a script with your yes. Claude writes, new readers test, you decide.', next: 'v-voices', steps: [
    { icon: 'Lightbulb', do: 'Choose an idea', how: 'Claude shows the best three of ten. “Take this one”, or write your own below.', pic: { row: 'और कुर्सी… ख़ाली।', sub: 'Mystery', icon: 'Lightbulb', b: 'Take this one' }, at: '.tale-ideas' },
    { icon: 'ListChecks', do: 'Let Claude work', how: 'The list shows what is done, the card on top how much time is left. You can leave the page.', pic: { ticks: [['Story card', true], ['Script', true], ['Reader without notes', false]] }, at: '.tale-steps' },
    { icon: 'Gauge', do: 'Look at the points', how: '100 is the most. “Fix this” beside a weak place lets Claude repair it. A red stop sign must go.', pic: { ring: 84, text: 'of 100 points' }, at: '.decide' },
    { icon: 'BookOpen', do: 'Read the script', how: '“Read it” brings you to the text. Click on a part in the report to jump there.', pic: { line: 'पाँच सौ मेहमान। और एक दुल्हन।', who: 'कथावाचक' }, at: '#texts' },
    { icon: 'MessageCircle', do: 'Tell Claude what is wrong', how: 'Click on a ready text like “Fix everything”, or write your own words in any language. Then press “Send”.', pic: { say: 'The middle is boring.', then: 'I repaired two places.' }, at: '#talk' },
    { icon: 'ThumbsUp', do: 'Say yes', how: 'Then you choose the voices in the tab “Voices”. After them, “Make the film” is for Claude.', pic: { b: [['No, change it', 'ThumbsDown'], ['Yes, it is good', 'ThumbsUp', 'sun']] }, at: '.decide .btn.sun | .decide.yes' },
  ], can: [
    { sort: 'see', icon: 'TrendingDown', name: '“Who wants to go on?”', text: 'The curve shows where new readers lose interest.' },
    { sort: 'see', icon: 'Users', name: 'What the readers said', text: 'Open the line “Show the whole report” to read it.' },
    { sort: 'change', icon: 'Type', name: '“Titles”', text: 'With the votes of three helpers. “Take it” chooses another one.' },
    { sort: 'see', icon: 'Image', name: '“Thumbnail ideas”', text: 'What the picture for YouTube could show.' },
    { sort: 'change', icon: 'Pencil', name: '“Write it myself”', text: 'Change the text by hand. Then “Go on”, and Claude checks it again.', pc: true },
    { sort: 'see', icon: 'Smartphone', name: '“Make Shorts”', text: 'Small stories from the long one. Claude writes them only when you press this.' },
    { sort: 'see', icon: 'MessageCircleQuestion', name: '“Only ask”', text: 'A question to Claude, without any change.' },
    { sort: 'see', icon: 'ExternalLink', name: '“Open in VS Code”', text: 'The same conversation, in your editor.', pc: true },
    { sort: 'make', icon: 'Users', name: '“Test with real people”', text: 'Read two minutes to a friend and write down the answers.' },
    { sort: 'safe', icon: 'History', name: 'Older versions', text: 'Every version before is kept. They stand under the steps.' },
  ], tips: ['The story rules in the report show what is kept, what is not, and the repair. Every new story is checked with them.', '“Followed from the beginning to the end” shows every phone, promise, way and lead, and the line that answers it.', '“Copy full story” over the script takes title, names, scenes and all lines. Paste it anywhere.', 'AI readers are not real people. The points compare two versions. They do not promise views.'], keys: [['Ctrl Enter', 'Send your message to Claude']] },

  'v-text': { name: 'Story', icon: 'BookOpen', tone: 'violet', line: 'Read and write the text of this video, and change single spoken lines.', next: 'v-voices', steps: [
    { icon: 'Pencil', do: 'Write the text', how: 'Press “Start writing”, or switch from Read to Write.', pic: { seg: ['Read', 'Write'], on: 1 }, at: '.editor-bar .segment | =Start writing' },
    { icon: 'Save', do: 'Save it', how: 'Press Ctrl and S. The text before it is kept under “Versions”.', pic: { keys: [['Ctrl S', 'save']] }, at: '.editor-bar' },
    { icon: 'AudioLines', do: 'Change one spoken line', how: 'Open “Spoken lines”, click on a line, change it and press Enter.', pic: { line: 'और कुर्सी… ख़ाली।', time: '0:09' }, at: '.s-line | =Spoken lines' },
    { icon: 'Play', do: 'Hear a line', how: 'Click on its time. The video on the right plays from there.', pic: { wave: '0:09' }, at: '.s-time' },
    { icon: 'ThumbsUp', do: 'Say yes', how: 'When the text is good. Claude and the engine go on then.', pic: { b: [['Yes, this story is good', 'ThumbsUp', 'sun']] }, at: '=Yes, | =Say yes' },
  ], can: [
    { sort: 'safe', icon: 'History', name: 'Old versions', text: 'Click on one to read it. “Bring this one back” makes it the text again.' },
    { sort: 'make', icon: 'ClipboardCheck', name: '“Check the script”', text: 'The engine looks for mistakes after your change.' },
    { sort: 'see', icon: 'TriangleAlert', name: 'It heard something else', text: '“heard:” under a line: the computer heard other words. Listen to it yourself.' },
    { sort: 'see', icon: 'FileText', name: '“film.json”', text: 'The script as the engine reads it. A small mistake can stop the engine.' },
    { sort: 'make', icon: 'FilePlus', name: 'Add a story text', text: 'The small button beside the names of the texts.' },
  ], tips: ['New words need a new voice: make a preview after you changed a line.', 'If Claude changed the same text at the same time, the page warns you.'], keys: [['Ctrl S', 'Save'], ['Enter', 'Save a line'], ['Esc', 'Leave a line as it was']] },

  'v-voices': { name: 'Voices', icon: 'AudioLines', tone: 'violet', line: 'Give every person a voice, listen to every line, and put the good ones into the film.', next: 'v-pictures', steps: [
    { icon: 'Drama', do: 'Set the feelings', how: 'Claude reads the script and gives every line its feeling: sad, angry, a whisper.', pic: { b: [['Let Claude set the feelings', 'Sparkles', 'sun']] }, at: '=Feelings' },
    { icon: 'Users', do: '“Choose the voices”', how: 'One person, one voice. For ElevenLabs Claude puts its best three on top, you listen and decide.', pic: { draw: 'people' }, at: '=Who speaks' },
    { icon: 'AudioLines', do: 'Make the lines', how: 'Libra and Maya 2 are free. ElevenLabs shows the price first, and if the 50% discount is in it.', pic: { chips: [['Libra', 'good'], ['Maya 2', 'good'], ['ElevenLabs', 'sun']] }, at: '.v-tools' },
    { icon: 'Headphones', do: '“Listen in order”', how: 'It plays line after line. You only press a key for each one.', pic: { keys: [['G', 'good'], ['B', 'not good']] }, at: '=Listen in order' },
    { icon: 'RotateCcw', do: 'Repair the bad ones', how: 'Make a line again. Or repair a hard word once, and it is right in every video.', pic: { line: 'पाँच सौ मेहमान।', off: 'मेहमान' }, at: '=Hard words' },
    { icon: 'Clapperboard', do: '“Use in the film”', how: 'When you like the lines. Better ones can come later.', pic: { b: [['Use in the film', 'Clapperboard', 'sun']] }, at: '=Use in the film' },
  ], can: [
    { sort: 'make', icon: 'Link2', name: '“Connect ElevenLabs”', text: 'Sign in once in the browser. You need no key.' },
    { sort: 'change', icon: 'Drama', name: 'Feeling of one line', text: 'Click on it under the name of the person and choose another one.' },
    { sort: 'see', icon: 'SpellCheck', name: 'A wave under a word', text: 'The computer did not hear this word. Listen closely.' },
    { sort: 'change', icon: 'Ellipsis', name: 'The three dots of a line', text: 'All tries, other words for the voice, or your own recording.' },
    { sort: 'see', icon: 'ListFilter', name: 'Small lists', text: 'Only what you still have to hear, what is not good, or what has no voice.' },
    { sort: 'see', icon: 'Play', name: '“Play the scene”', text: 'Hear one scene alone. “All good” marks the rest of it.' },
    { sort: 'make', icon: 'Users', name: '“Use for everybody”', text: 'All people speak with this tool.' },
    { sort: 'safe', icon: 'Users', name: '“Two people sound the same”', text: 'It warns you when one voice speaks for two people in the same part.' },
    { sort: 'see', icon: 'Copy', name: 'The copy icon', text: 'Paste the line into a terminal, and you see what Claude did for the voices.', pc: true },
    { sort: 'safe', icon: 'CircleStop', name: '“Stop”', text: 'All lines that are finished stay.' },
  ], tips: ['First say yes to the script. A line that changes later needs a new voice.'], keys: [['Space', 'Play or pause'], ['← →', 'Line before or next'], ['G', 'Good'], ['B', 'Not good'], ['Esc', 'Stop listening']] },

  'v-pictures': { name: 'Pictures and sound', icon: 'Images', tone: 'violet', line: 'See every shot and hear every sound of this video.', next: 'v-upload', steps: [
    { icon: 'Images', do: 'Make the pictures', how: 'The engine draws one picture of every shot. It needs a script for this.', pic: { b: [['Make one picture of every shot', 'Images']] }, at: '=Make one picture of every shot | =Make them again' },
    { icon: 'ZoomIn', do: 'Look closely', how: 'Click on the sheet or on a picture to see it big.', pic: { draw: 'shots' }, at: '.sheet | .reel' },
    { icon: 'Headphones', do: 'Listen', how: 'Voices, music and effects, each one with its sound curve.', pic: { wave: '0:35' }, at: '=Sounds' },
    { icon: 'FileUp', do: 'Add your own', how: 'Press “Add pictures”, or drop pictures and recordings on the page.', pic: { draw: 'drop' }, at: '=Add pictures' },
  ], can: [
    { sort: 'change', icon: 'MousePointerClick', name: 'Right click on a picture', text: 'Use it as thumbnail or cover, rename it, move it or delete it.' },
    { sort: 'see', icon: 'Mic', name: 'Voices', text: 'All recordings that are files of this video.' },
    { sort: 'see', icon: 'Music', name: '“Music and effects”', text: 'Your own sounds for this video.' },
  ], tips: ['Something looks wrong? Open “Overview” and write a note at this second.'] },

  'v-upload': { name: 'Upload texts', icon: 'Upload', tone: 'violet', line: 'Everything that YouTube asks for, ready to copy.', next: 'v-files', steps: [
    { icon: 'Type', do: 'Choose the title', how: 'Write some titles and mark the best one. The marked one is used.', pic: { pick: ['500 गवाह, 0 जवाब', 'चालीस सेकंड का राज़'] }, at: '.titles' },
    { icon: 'AlignLeft', do: 'Fill in the texts', how: 'Description, hashtags, tags and the first comment. They save by themselves.', pic: { ticks: [['Description', true], ['Hashtags', true], ['Tags', false]] }, at: '=Description' },
    { icon: 'Image', do: 'Choose the thumbnail', how: 'Click on a picture. “Take one from the video” helps when there is none.', pic: { draw: 'shots' }, at: '=Thumbnail' },
    { icon: 'ListChecks', do: '“Before you publish”', how: 'Five things that are easy to forget. Tick them one after the other.', pic: { ticks: [['Watched with headphones', true], ['Made for kids?', true], ['Subtitles', false]] }, at: '=Before you publish' },
    { icon: 'ExternalLink', do: 'Upload it', how: '“Open YouTube Studio”, drag the video over, and paste every text with “Copy”.', pic: { b: [['Copy', 'Copy'], ['Open YouTube Studio', 'ExternalLink']] }, at: '=Open YouTube Studio' },
    { icon: 'Link2', do: 'Paste the link', how: 'The link of your video on YouTube. The video then moves to Uploaded by itself.', pic: { field: 'https://youtu.be/…', icon: 'Link2' }, at: '=When it is on YouTube' },
  ], can: [
    { sort: 'see', icon: 'Monitor', name: '“How it looks on YouTube”', text: 'On the home page, on a phone and in the search.' },
    { sort: 'see', icon: 'Ruler', name: 'The small bars', text: 'They show when a text gets too long.' },
    { sort: 'make', icon: 'Captions', name: 'Subtitles', text: '“Make the subtitles and the upload folder” puts all files together.' },
    { sort: 'make', icon: 'Plus', name: '“One more title”', text: 'Try as many as you like. You can test two of them on YouTube.' },
  ], tips: ['The first two lines of the description are seen without a click. Put the best words there.', 'The website never uploads by itself. Your YouTube account stays with you.'] },

  'v-files': { name: 'Files', icon: 'Folder', tone: 'violet', line: 'Every file of this video, sorted by what it is for.', next: 'v-numbers', steps: [
    { icon: 'Eye', do: 'Open a file', how: 'Click on it. Videos, pictures, sounds and texts open right here.', pic: { rows: [['Clapperboard', '500-gawah-final.mp4'], ['FileText', 'script.md'], ['Image', 'thumbnail.png']] }, at: '.f-row' },
    { icon: 'FileUp', do: 'Add files', how: 'Press “Add files”, or drop them on the page. You say what each one is for.', pic: { draw: 'drop' }, at: '#main .stack =Add files' },
    { icon: 'Ellipsis', do: 'Use the three dots', how: 'Rename, move, copy or delete a file, or take a picture as thumbnail.', pic: { b: [['Rename', 'Pencil'], ['Delete', 'Trash2', 'bad']] }, at: '.f-row .icon-btn' },
    { icon: 'HardDrive', do: '“Clean up”', how: 'Deletes the work files of the engine and frees space. It can make them again.', pic: { bar: 38, text: 'Work files' }, at: '=Clean up' },
  ], can: [
    { sort: 'see', icon: 'FolderTree', name: '“Folders”', text: 'The same files, as they lie in the folders.' },
    { sort: 'see', icon: 'AppWindow', name: '“Show in the file manager”', text: 'Opens the real folder on your computer.' },
    { sort: 'see', icon: 'Layers', name: 'Groups', text: 'Videos, story, pictures, sound, upload and reports.' },
    { sort: 'see', icon: 'HardDrive', name: 'Space', text: 'The line on top shows how much this video needs.' },
  ], tips: ['A deleted file goes to the bin and can come back.'] },

  'v-numbers': { name: 'Numbers', icon: 'ChartLine', tone: 'violet', line: 'What happened after the upload: who came, who clicked and who stayed.', next: 'v-history', steps: [
    { icon: 'ExternalLink', do: 'Open YouTube Studio', how: 'Go to the video there and click on Analytics. It has all these numbers.', pic: { row: 'YouTube Studio', sub: 'Analytics, Overview', icon: 'ChartColumn' } },
    { icon: 'PencilLine', do: '“Write down numbers”', how: 'Once a week is enough. Only fill in what you know.', pic: { rows: [['Eye', 'Views', '1,240'], ['MousePointerClick', 'Clicks', '6.2 %'], ['Timer', 'Watched', '48 %']] }, at: '=Write down numbers' },
    { icon: 'ChartLine', do: 'Look at the line', how: 'Views, clicks, watched or new subscribers over time.', pic: { draw: 'grow' }, at: '.tiles' },
    { icon: 'TrendingDown', do: '“Where do people leave?”', how: 'Paste the curve from YouTube. You see at which spoken line they go.', pic: { draw: 'leave' }, at: '=Where do people leave?' },
    { icon: 'Trophy', do: '“Which title won?”', how: 'Write down the result of a title test. The next titles get better.', pic: { row: '500 गवाह, 0 जवाब', icon: 'Trophy', tag: ['won', 'good'] }, at: '=Which title won?' },
  ], can: [
    { sort: 'see', icon: 'ChartColumn', name: 'Better or worse', text: 'Green and red show the change since the last time.' },
    { sort: 'see', icon: 'Repeat2', name: '“Watched again”', text: 'Places that people look at twice. Make more of them.' },
    { sort: 'see', icon: 'Bot', name: 'Claude learns from it', text: 'It uses the curve for your next story.' },
    { sort: 'safe', icon: 'Table', name: 'The table', text: 'It keeps every date. The small bin deletes a wrong one.' },
  ], tips: ['After three videos you can see what works.'] },

  'v-history': { name: 'History', icon: 'History', tone: 'violet', line: 'What happened with this video, day by day.', steps: [
    { icon: 'History', do: 'Read from the top', how: 'The newest day stands first, with the time of every change.', pic: { rows: [['ThumbsUp', 'You said yes to the preview', '17:20'], ['Zap', 'Make a preview: done', '16:58']] }, at: '.diary' },
    { icon: 'Search', do: 'Find out when it changed', how: 'Something is different than before? Here you see the day and the time.', pic: { chips: [['29 Dec', 'on'], ['28 Dec'], ['27 Dec']] } },
  ], can: [
    { sort: 'see', icon: 'PenLine', name: 'What you did', text: 'New steps, saved texts, your yes, added files.' },
    { sort: 'see', icon: 'Zap', name: 'What the engine did', text: 'Pictures, previews and final videos.' },
    { sort: 'see', icon: 'Bot', name: 'What Claude did', text: 'When it wrote or repaired the story.' },
  ], tips: ['Here you can only read. An old text comes back under “Story”, with “Versions”.'] },
};

/** Which explanation belongs to this address. A video knows more: has it a film already, was its story made by Claude? */
export function helpId(path: string, search = '', v?: Pick<Video, 'main' | 'tale' | 'parent' | 'has'>): HelpId {
  const [page = 'home', second, third, tab = ''] = path.split('/').filter(Boolean), q = new URLSearchParams(search);
  if (page === 'videos' && third) { if (!tab) return v && !v.main ? 'v-start' : 'v-overview'; if (tab === 'story' && v && (!v.tale || v.parent || (v.has.script && q.has('film')))) return 'v-text'; const id = `v-${tab}` as HelpId; return id in HELP ? id : 'v-overview'; }
  if (page === 'stories' && q.get('tab') === 'rules') return 'rules'; if (page === 'channels' && second) return 'channel'; return page in HELP ? (page as HelpId) : 'guide';
}
/** The address of a page, for "Next page". The tabs of a video stay with this video. */
export const helpUrl = (id: HelpId, video: string) => (id === 'home' ? '/' : id === 'rules' ? '/stories?tab=rules' : id === 'v-overview' ? `/videos/${video}` : id.startsWith('v-') ? `/videos/${video}/${id.slice(2)}` : `/${id}`);
