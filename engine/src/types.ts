// The film script format (videos/<channel>/<name>/film.json) and the resolved timeline the engine builds from it.
// ENGINE-GUIDE.md explains every field in plain words.

export type Format = 'wide' | 'short';
export type Quality = 'preview' | 'final';
export type Drawing = 'soft' | 'ink' | 'map' | 'clay' | 'toon' | 'paint';
/** The two drawings that are filmed at eye level in 3D (library/clay): the handmade world of clay, and cartoon people with ink lines in lit rooms. */
export const in3D = (d?: Drawing): boolean => d === 'clay' || d === 'toon';
/** Drawings that bring their own title, end and sounds, and that need much time for a picture: both 3D ones and the painted look (library/paint). */
export const ownWorld = (d?: Drawing): boolean => in3D(d) || d === 'paint';
export type TimeOfDay = 'dawn' | 'morning' | 'day' | 'evening' | 'dusk' | 'night';
export type Weather = 'clear' | 'cloudy' | 'rain' | 'storm' | 'fog';

export interface VoiceProfile {
  tool?: string;              // a voice tool in voice/tts.py, if there is one. Without it every line needs a file in voice/recorded/ (a file always wins)
  voice?: string;             // the name of the voice in that tool
  speed?: number;             // 1 = normal
  pitch?: number;             // semitones (+3 sounds younger, -2 older)
  gain?: number;              // dB
}

export interface CharacterDNA {
  name?: string;
  age: 'child' | 'adult' | 'elder';
  figure?: 'f' | 'm';         // body shape; guessed from the outfit when missing
  build?: 'slim' | 'average' | 'heavy';
  height?: number;            // 1 = normal for the age
  skin: string;
  face?: 'round' | 'oval' | 'long' | 'square' | 'heart';
  hair: { style: string; color: string };
  facialHair?: 'none' | 'mustache' | 'handlebar' | 'beard' | 'long-beard' | 'stubble';
  outfit: { style: string; main: string; second?: string; pants?: string; lower?: 'pants' | 'shorts' | 'pajama' | 'salwar' | 'dhoti'; pattern?: 'plain' | 'stripes' | 'checks' | 'dots' | 'flowers' | 'border'; sleeves?: 'long' | 'elbow' | 'short' | 'none' };
  feet?: 'chappal' | 'shoes' | 'bare';
  extras?: string[];          // things worn: see WORN in library/props/index.ts
  accent?: string;            // colour of a turban, cap, muffler, towel or crown
  eyes?: string;              // iris colour
  voice?: string;             // default voice profile name from settings/voices.json
}

export interface CastEntry {
  character?: string; dna?: Partial<CharacterDNA>; voice?: string | VoiceProfile;
  person?: string;            // map and clay drawing: a person from the box of the channel (box/people)
  look?: Record<string, unknown>;   // map and clay drawing: a new person, or changes to "person" (see Look in library/map/dolls.ts or library/clay/people.ts)
  name?: string;              // name on tags and cards
}

export interface LineSpec {
  id?: string;
  who: string;                // a cast id, or "narrator"
  text: string;               // what is shown in captions
  say?: string;               // what the voice reads, if different (fix pronunciation here)
  pause?: number;             // seconds of silence after the line (default from settings)
  mood?: string;              // face mood while speaking (cast only)
  gesture?: string;           // a gesture started when the line starts
  voice?: string | VoiceProfile; // override the speaker's voice for this line
  whisper?: boolean;          // smaller lip movement for a softly spoken recording
  portrait?: boolean;         // map drawing: show the speaker in a round window when they are not on the map (false = never)
}

export interface ActionSpec {
  at: number | string;        // seconds, or an anchor like "L2", "L2.end", "kaka1.w3", "end-1", with +/- offsets
  who?: string;               // actor id (not needed for camera and sound actions)
  do: string;                 // walk, run, enter, exit, turn, sit, stand, look, mood, gesture names, hold, drop, give, show, hide, pose, sfx, shake, lightning, lights
  to?: number | string;       // walk: x (0..1 of stage width); turn: left/right/camera; look: actor/up/down/camera; give: actor
  z?: number;                 // walk: new depth (0 near .. 1 far)
  dur?: number;               // seconds
  prop?: string;              // hold/give
  hand?: 'near' | 'far';
  name?: string;              // sfx name / pose name / mood name
  gain?: number;              // sfx loudness in dB
  from?: 'left' | 'right';    // enter
  value?: number | string | boolean;
  text?: string;              // card: the words on the picture ("card" action)
  sub?: string;               // card: small line under it
  style?: 'word' | 'number' | 'place' | 'question' | 'letter';
  y?: number;                 // card: height on the screen, 0 top .. 1 bottom
}

export interface ActorSpec {
  who: string;
  x?: number;                 // 0..1 across the stage (can go outside for off-screen)
  z?: number;                 // depth: 0 near the camera, 1 far
  facing?: 'left' | 'right';
  turn?: number;              // 0 = looks at camera, 0.5 = three-quarter view (default), 0.9 = nearly side-on
  pose?: string;              // stand, sit, or a named held pose
  seat?: number;              // seat height for sit (0 = floor)
  mood?: string;
  hold?: string;              // prop in the far hand at the start
  holdNear?: string;          // prop in the near hand at the start
  hidden?: boolean;
}

export interface CameraSpec {
  framing?: 'wide' | 'full' | 'medium' | 'close' | 'extreme';
  focus?: string | string[] | { x: number; y: number };
  move?: 'static' | 'push-in' | 'pull-out' | 'pan-left' | 'pan-right' | 'tilt-up' | 'tilt-down' | 'drift' | 'follow';
  amount?: number;            // size of the move (1 = default)
  handheld?: number;          // 0 = locked off, 1 = default gentle hand-held breathing
  dof?: boolean;              // blur the background (default on for close shots)
}

// ---- the "map" drawing: a model of the place on the table of the detective (library/map)
export interface MapActor {
  who: string;
  at?: string | [number, number];   // a spot, room or door of the place, or [x, y] in metres
  face?: string | number;     // n, e, s, w, degrees, a spot, a person, or "viewer"
  sit?: boolean;              // sits on the nearest seat, or on the floor
  z?: number;                 // height of the ground there (a stage)
  act?: string; mood?: string; hold?: string; hidden?: boolean;
  ghost?: boolean;            // pale blue: only a thought, "maybe it was like this"
}
export interface MapCrowd { in: string | [number, number, number, number]; n: number; act?: string; mood?: string; look?: string | [number, number]; kind?: 'wedding' | 'street'; sit?: boolean; gap?: number; seed?: number }

export interface ShotSpec {
  id: string;
  seconds?: number;           // length for silent shots; with lines the length comes from the voice
  lead?: number;              // seconds before the first line starts
  hold?: number;              // seconds after the last line ends
  camera?: CameraSpec;
  actors?: ActorSpec[];
  lines?: LineSpec[];
  actions?: ActionSpec[];
  transition?: 'cut' | 'fade' | 'dissolve';
  captions?: boolean;
  note?: string;              // director's note: why this shot exists
  beat?: string;              // its job in the story: hook, question, title, setup, rehook, twist, payoff, moral
}

export interface PlaceSpec {
  type: string;               // room, village, field
  time?: TimeOfDay;
  weather?: Weather;
  seed?: number;
  [option: string]: unknown;  // place-specific options (see ENGINE-GUIDE.md)
}

export interface SceneSpec {
  id: string;
  title?: string;             // chapter title for long films
  place: PlaceSpec;
  mood?: string;              // drives music and colour: tender, sad, tense, scary, hopeful, happy, mystery, calm
  look?: string;              // another look only for this scene, for example "memory"
  ambience?: string[] | false;// override the automatic background sounds
  music?: boolean | string;   // false = no music in this scene; a string = a different mood for the music
  actors?: MapActor[];        // map drawing: the people of the scene; they stay from shot to shot
  crowd?: MapCrowd[];         // map drawing: many small people who only stand, sit or dance
  lights?: Record<string, string | number>;   // map drawing: lamp groups at the start, for example { "lawn": "off" }
  doors?: Record<string, string | number>;    // map drawing: doors at the start: open, closed
  locked?: string[];          // map drawing: doors that nobody can walk through
  shots: ShotSpec[];
}

export interface MusicSpec {
  mood?: string;
  key?: string;               // C, C#, D ... B
  tempo?: number;
  instruments?: string[];     // piano, pad, flute, tanpura, bells, strings, pulse
  volume?: number;            // dB offset
  file?: string;              // a licensed music file instead of the generated score (needs a rights entry)
  seed?: number;
}

export interface RightsEntry { file: string; source: string; license: string; commercial: boolean; author?: string; url?: string; note?: string }

/** The truth of a mystery: who was where and when, which clues the viewer gets, and in which shot the answer comes. "studio check" tests it on the map. */
export interface CaseSpec {
  question: string; answer: string;
  place?: string;             // the place of the times; the first scene when missing
  solution: string;           // id of the shot where the answer is told
  speed?: number;             // walking speed for the test, metres per second (1.3)
  scale?: number;             // how much larger the real place is than the model (1)
  people?: Record<string, [string, string | [number, number], string?][]>;   // [time "21:40", spot, note]
  clues: { id: string; text: string; shot: string }[];   // every clue the answer needs, and where the viewer sees it
}
export interface EndCard { text: string; sub?: string; seconds?: number }   // question or thought for the viewer over the last picture

export interface FilmSpec {
  schema: 1;
  title: string;
  subtitle?: string;
  episode?: string;           // map drawing: the stamp on the title, for example "केस 01"
  language: 'hi' | 'en';
  format?: Format;
  fps?: number;
  logline?: string;           // one sentence: what the story is about (used by the originality check)
  voices?: Record<string, string | VoiceProfile>;
  cast?: Record<string, CastEntry>;
  music?: MusicSpec | false;
  captions?: { burn?: boolean; style?: 'line' | 'word' };
  sounds?: 'real' | 'made';   // real recordings (default) or the older sounds made from maths; wins over settings/style.json
  channel?: string;           // the channel skill whose box is used (.claude/skills/<channel>/box): drawing, people, places, voices, look
  drawing?: Drawing;          // how people and places are drawn: soft (default), ink, map. --drawing on the command line wins
  look?: string;              // cinema (default), storybook, divine, horror, memory, monsoon, plain
  titleCard?: boolean | { seconds?: number; y?: number; shot?: string }; // y: 0 top .. 1 bottom; shot: show the title there, after the hook, instead of at the start
  endCard?: EndCard;
  scenes: SceneSpec[];
  case?: CaseSpec;            // map drawing: the logic of a mystery, tested by "studio check"
  thumbnail?: { shot: string; at?: number; text?: string };
  youtube?: { title?: string; description?: string; tags?: string[] };
  rights?: RightsEntry[];
}

// ------------------------------------------------------------------ resolved data

export interface Word { w: string; start: number; end: number }

export interface TimedLine {
  id: string;
  who: string;
  text: string;
  say: string;
  voice: VoiceProfile;
  shot: string;
  start: number;              // seconds from film start
  end: number;
  words: Word[];              // line-local seconds
  wav?: string;               // 48 kHz voice file (absent in draft mode)
  mouth?: string;             // mouth envelope file
  pause: number;
  recorded: boolean;          // true when the sound is a file: chosen on the page "Voices", or recorded by the user
  spec: LineSpec;
}

export interface TimedAction extends ActionSpec { t: number }   // t = seconds from shot start

export interface TimedShot {
  /** The picture changes between the map and a near scene: the camera dives (src/near.ts). */ dive?: boolean;
  id: string;
  index: number;
  scene: number;
  spec: ShotSpec;
  startFrame: number;
  frames: number;
  start: number;              // seconds (= startFrame / fps)
  dur: number;                // seconds (= frames / fps)
  lines: TimedLine[];
  actions: TimedAction[];
  fadeIn: number;             // seconds
  fadeOut: number;
  title?: { seconds: number; y?: number };   // the title plate is shown in this shot
  endCard?: number;           // seconds of end card at the end of this shot
  hash: string;               // everything that affects this shot's picture
}

export interface Timeline {
  film: string;
  fps: number;
  format: Format;
  frames: number;
  duration: number;
  draft: boolean;             // true when voice timings are estimates
  shots: TimedShot[];
  lines: TimedLine[];
  sceneStarts: number[];      // seconds
}
