// The button "Copy full story": title, people, every scene, who says what, what we see, and the Shorts.
import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { TalePage, VideoPage } from '../../../shared/types.ts';
import { api } from '../app/api.ts';
import { copyText, plural } from '../app/lib.ts';
import { useSend } from '../app/store.ts';
import { complain, say } from '../ui/ask.ts';
import { Btn } from '../ui/parts.tsx';
import { filmStory, fullStory, type Copied } from './story-text.ts';

/** With "p" the story of the story engine, else the script of the film. The texts are read at the click, so the newest words are copied. */
export function CopyStory({ v, p }: { v: VideoPage; p?: TalePage }) {
  const send = useSend(), [ok, setOk] = useState(false), [busy, setBusy] = useState(false), t = useRef(0); useEffect(() => () => clearTimeout(t.current), []);
  const read = async (id: string) => { const x = p!.texts.find(y => y.id === id); return x?.there ? (await send(api.endpoints.text.initiate({ place: 'videos', path: x.path }, { subscribe: false, forceRefetch: true })).unwrap()).text : ''; };
  const make = async (): Promise<Copied | null> => {
    if (!p) { const s = await send(api.endpoints.script.initiate(v._id, { subscribe: false, forceRefetch: true })).unwrap(); return s && !s.error ? filmStory(s) : null; }
    const [script, shorts, card] = await Promise.all(['script', 'shorts', 'card'].map(read)); let people: { name?: string; role?: string }[] = []; try { const c = JSON.parse(card) as { people?: typeof people }; if (Array.isArray(c.people)) people = c.people; } catch { /* a story without a card */ } return script.trim() ? fullStory({ title: v.title, script, shorts, people }) : null;
  };
  const copy = async () => {
    setBusy(true); try {
      const c = await make(); if (!c) { complain(new Error('There is no story to copy yet.')); return; } if (!(await copyText(c.text))) { complain(new Error('The browser did not allow copying.')); return; }
      say(`Full story copied: ${[c.people ? plural(c.people, 'person', 'people') : '', plural(c.scenes, 'scene'), plural(c.lines, 'line'), c.shorts ? plural(c.shorts, 'Short') : ''].filter(Boolean).join(', ')}`); setOk(true); clearTimeout(t.current); t.current = window.setTimeout(() => setOk(false), 1600);
    } catch (e) { complain(e); } finally { setBusy(false); }
  };
  return <Btn kind="s" busy={busy} icon={ok ? <Check size={16} /> : <Copy size={16} />} title={`Title, people, every scene, who says what, and what we see${p?.info?.shortsOn ? '. The Shorts too' : ''}`} onClick={() => void copy()}>{ok ? 'Copied' : 'Copy full story'}</Btn>;
}
