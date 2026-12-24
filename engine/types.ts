// The film script format (films/<name>/film.json) and the resolved timeline the engine builds from it.
// ENGINE-GUIDE.md explains every field in plain words.

export type Format = 'wide' | 'short';
export type Quality = 'preview' | 'final';
export type TimeOfDay = 'dawn' | 'morning' | 'day' | 'evening' | 'dusk' | 'night';
export type Weather = 'clear' | 'cloudy' | 'rain' | 'storm' | 'fog';

export interface VoiceProfile {
  engine?: 'kokoro';          // text to speech engine (a recorded file always wins when it exists)
  voice: string;              // kokoro voice id: hf_alpha, hf_beta, hm_omega, hm_psi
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

export interface CastEntry { character?: string; dna?: Partial<CharacterDNA>; voice?: string | VoiceProfile }

export interface LineSpec {
  id?: string;
  who: string;                // a cast id, or "narrator"
  text: string;               // what is shown in captions
  say?: string;               // what the voice reads, if different (fix pronunciation here)
  pause?: number;             // seconds of silence after the line (default from settings)
  mood?: string;              // face mood while speaking (cast only)
  gesture?: string;           // a gesture started when the line starts
  voice?: string | VoiceProfile; // override the speaker's voice for this line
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
  style?: 'word' | 'number' | 'place' | 'question';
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

export interface EndCard { text: string; sub?: string; seconds?: number }   // question or thought for the viewer over the last picture

export interface FilmSpec {
  schema: 1;
  title: string;
  subtitle?: string;
  language: 'hi' | 'en';
  format?: Format;
  fps?: number;
  logline?: string;           // one sentence: what the story is about (used by the originality check)
  voices?: Record<string, string | VoiceProfile>;
  cast?: Record<string, CastEntry>;
  music?: MusicSpec | false;
  captions?: { burn?: boolean; style?: 'line' | 'word' };
  look?: string;              // cinema (default), storybook, divine, horror, memory, monsoon, plain
  titleCard?: boolean | { seconds?: number; y?: number; shot?: string }; // y: 0 top .. 1 bottom; shot: show the title there, after the hook, instead of at the start
  endCard?: EndCard;
  scenes: SceneSpec[];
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
  recorded: boolean;          // true when the user's own recording is used
  spec: LineSpec;
}

export interface TimedAction extends ActionSpec { t: number }   // t = seconds from shot start

export interface TimedShot {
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
