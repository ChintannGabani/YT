// The one next step of a video. The page and the server use the same answer, so "what now?" is never different in two places.
import { isMute, type Action, type Video } from './types.ts';

export interface Step { tone: 'bad' | 'now' | 'next' | 'soft'; title: string; text: string; button: string; tab: '' | 'story' | 'voices' | 'upload' | 'numbers'; run?: Action; /** The button starts Claude, not the engine. */ claude?: 'film' }
export const days = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
/** Lines that have no voice in the film yet. */
const silent = (v: Video) => (v.voices ? v.voices.lines - v.voices.ready : 0), voiceStep = (v: Video): Step => ({ tone: 'next', title: 'Now the voices', text: v.voices!.ready ? `${silent(v)} of ${v.voices!.lines} lines have no voice in the film yet.` : 'Choose a voice for everybody, listen to the lines, and put them into the film.', button: 'Open the voices', tab: 'voices' });
/** A video without the story engine: its own text has the yes, and Claude makes the film from it. */
const filmStep: Step = { tone: 'next', title: 'Now the film', text: 'The story has your yes. Claude makes the script for the engine and the pictures from it. Then you choose the voices.', button: 'Let Claude make it', tab: 'story', claude: 'film' };
/** The story was told new, and the film that is there still tells the old one. Never "watch it" or "make the preview": both would show the old story. */
const newFilmStep: Step = { tone: 'next', title: 'Now the new film', text: 'The new script has your yes and the voices are there. The film that is there still tells the old story, so Claude makes it new.', button: 'Let Claude make it', tab: 'story', claude: 'film' };
const readTime = (words: number) => (words < 200 ? 'a minute' : `about ${Math.max(2, Math.round(words / 180))} minutes`);

/** The script has new words that the film does not have yet (the newest version was made before). */
export const scriptAhead = (v: Pick<Video, 'version' | 'oldFilm' | 'stage' | 'tale'>) => !!v.version && !!v.tale && v.version.script && !v.version.film && !v.oldFilm && (v.stage === 'film' || v.stage === 'ready');
export function nextStep(v: Video, today: string): Step {
  const w = v.version, ahead = scriptAhead(v), at = v.stage === 'ready' && w && !v.has.final ? 'film' : v.stage;      // a new version after the final: the work is at the film again
  if (v.scriptError) return { tone: 'bad', title: 'The script has a mistake', text: v.scriptError, button: 'Open the script', tab: 'story' };
  if (v.tale && ((v.stage === 'story' && !v.has.script) || (v.oldFilm && (v.stage === 'story' || v.stage === 'film')) || ahead)) {
    const t = v.tale; if (t.stage === 'choose') return { tone: 'now', title: 'Choose one of the ideas', text: 'Claude found the best three. You choose, then it writes.', button: 'See the ideas', tab: 'story' };
    if (t.stage === 'ready' || t.stage === 'changed') return { tone: 'now', title: t.stage === 'changed' ? (t.onlyShorts ? 'The Shorts are new. Read them and say yes' : 'The script changed after your yes') : 'Read the script and say yes', text: `${t.points ?? 0} points${t.minutes ? `, about ${t.minutes} minutes` : ''}${t.shorts ? `, ${t.shorts} ${t.shorts === 1 ? 'Short' : 'Shorts'}` : ''}. Yes, no, or tell Claude what to change.`, button: 'Read the script', tab: 'story' };
    if (t.stage === 'yes' && silent(v) > 0) return voiceStep(v);
    if (t.stage === 'yes' && v.oldFilm) return newFilmStep;
    if (t.stage === 'yes' && ahead) return { tone: 'next', title: `Make version ${w!.n + 1}`, text: `The script has new words since version ${w!.n}. Claude changes these places in the film and makes a new preview. Version ${w!.n} stays.`, button: 'Let Claude make it', tab: 'story', claude: 'film' };
    if (t.stage === 'yes') return { tone: 'next', title: 'Now the film', text: 'The script has your yes and the voices are there. Claude can make the pictures and the preview.', button: 'Open the story', tab: 'story' };
    return { tone: 'soft', title: 'The story is being written', text: 'Watch the steps, or go on when it stopped.', button: 'See the steps', tab: 'story' };
  }
  if (v.stage === 'story') {
    if (!v.has.script && (!v.has.story || v.words < 40)) return { tone: 'next', title: 'Write the story', text: 'Write it here, or let Claude write it.', button: 'Start writing', tab: 'story' };
    if (v.yes.story.state !== 'yes') return { tone: 'now', title: v.yes.story.state === 'changed' ? 'The story changed after your yes' : 'Read the story and say yes', text: `${v.words} words, ${readTime(v.words)} to read.`, button: 'Read the story', tab: 'story' };
    if (!v.has.script) return filmStep;
    if (silent(v) > 0) return voiceStep(v);
    return { tone: 'next', title: 'Make a preview', text: 'The script is there. The engine can make a small video to watch.', button: 'Make the preview', tab: '', run: 'preview' };
  }
  if (w && (w.film || w.voices) && v.has.script && !v.oldFilm && at !== 'story' && v.stage !== 'uploaded') {
    if (silent(v) > 0) return voiceStep(v);
    return { tone: 'next', title: `Make version ${w.n + 1}`, text: `${w.film ? 'The film was changed' : 'The voices were changed'} after version ${w.n}. A new preview shows it. Version ${w.n} stays.`, button: 'Make the preview', tab: '', run: 'preview' };
  }
  if (at === 'film') {
    if (!v.main && v.has.script && silent(v) > 0) return voiceStep(v);
    if (!v.main) return v.has.script ? { tone: 'next', title: 'Make a preview', text: 'The pictures are there. Now a small video with voice.', button: 'Make the preview', tab: '', run: 'preview' } : v.yes.story.state === 'yes' ? filmStep : { tone: 'now', title: 'Read the story and say yes', text: 'After your yes Claude can make the film from it.', button: 'Open the story', tab: 'story' };
    if (!v.has.final && isMute(v.main)) return silent(v) > 0 ? { tone: 'now', title: 'Watch the silent preview', text: 'It was made before the voices. Write notes where a picture is wrong. When all is good, choose the voices.', button: 'Watch it', tab: '' } : { tone: 'next', title: 'Make a preview with voice', text: 'The voices are in the film. Now a preview to watch and to hear.', button: 'Make the preview', tab: '', run: 'preview' };
    if (!v.has.final && v.yes.preview.state !== 'yes') return { tone: 'now', title: v.yes.preview.state === 'changed' ? 'There is a new preview' : 'Watch the preview', text: 'Write notes at any second, or say yes.', button: 'Watch it', tab: '' };
    if (!v.has.final) return v.has.script ? { tone: 'next', title: 'Make the final video', text: 'The preview has your yes.', button: 'Make the final video', tab: '', run: 'final' } : { tone: 'next', title: 'Add the final video', text: 'Put the finished video into the folder "renders".', button: 'Open it', tab: '' };
    return { tone: 'now', title: 'Watch the final video', text: 'Then move it to "Ready".', button: 'Watch it', tab: '' };
  }
  if (v.stage === 'ready') {
    if (v.has.final && v.yes.final.state !== 'yes') return { tone: 'now', title: v.yes.final.state === 'changed' ? 'There is a new final video' : 'Watch the final video and say yes', text: 'Once, from start to end, with headphones.', button: 'Watch it', tab: '' };
    if (v.kitDone < v.kitAll) return { tone: 'next', title: 'Get it ready for YouTube', text: `${v.kitDone} of ${v.kitAll} things are done.`, button: 'Fill in the texts', tab: 'upload' };
    return { tone: 'now', title: 'Upload it to YouTube', text: 'Everything is ready. Copy the texts and paste the link afterwards.', button: 'Open the upload page', tab: 'upload' };
  }
  const last = v.numbers.at(-1)?.date; if (!last || days(last, today) >= 7) return { tone: 'soft', title: 'Write down the numbers', text: last ? `The last ones are ${days(last, today)} days old.` : 'Views, clicks and how much people watch.', button: 'Add numbers', tab: 'numbers' };
  return { tone: 'soft', title: 'All done', text: 'The numbers are up to date.', button: 'See the numbers', tab: 'numbers' };
}
