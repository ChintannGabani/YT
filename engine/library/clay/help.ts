// What the "studio" command tells about the clay drawing: the lists of "studio show <what> --channel <c>" and the small film of "studio new".
import type { Channel } from '../../src/channel.ts';
import type { Format } from '../../src/types.ts';
import { ACTS, STYLES } from './acts.ts';
import { actionsOf } from './check.ts';
import { hoursOf } from './light.ts';
import { HAIR, MOODS, OUTFITS, WEARS } from './people.ts';
import { TOON_WEARS } from './toon.ts';
import { HEIGHTS, MOVES, SIZES, type ClayBox } from './scene.ts';
import { Place } from './place.ts';

type Rows = (o: Record<string, string>) => string;
export const CLAY_LISTS = (ch: Channel, rows: Rows, note: (o: Record<string, { note?: string }>) => string): Record<string, () => string> => {
  const box = ch.box as unknown as ClayBox, toon = box.drawing === 'toon', [own, common] = actionsOf(box.drawing), hours = hoursOf(box.drawing), acts = Object.fromEntries(Object.entries(ACTS).filter(([, a]) => !toon || !a.note.startsWith('for the dead'))), hands = Object.fromEntries(Object.entries(box.pieces).filter(([, p]) => p.grip)), rest = Object.fromEntries(Object.entries(box.pieces).filter(([, p]) => !p.grip));
  return {
    things: () => `  in a hand ("hold", "left")\n${note(hands)}\n\n  in a place\n${note(rest)}`, people: () => rows(Object.fromEntries(Object.entries(box.people).map(([k, p]) => [k, `${p.name}. ${p.note ?? ''}`]))), places: () => rows(Object.fromEntries(Object.entries(box.places).map(([k, p]) => [k, `${p.name}. ${p.note ?? ''}`]))),
    spots: () => Object.entries(box.places).map(([k, d]) => { const p = new Place(k, d, box.pieces), row = (name: string, l: (string | undefined)[]) => { const u = [...new Set(l.filter(Boolean))]; return u.length ? `\n    ${name.padEnd(8)} ${u.join(', ')}` : ''; }; return `  ${k}${row('rooms', (d.rooms ?? []).map(r => r.id)) || '\n    rooms    (outside)'}${row('doors', p.doors.filter(q => q.kind !== 'window').map(q => q.id))}${row('windows', p.doors.filter(q => q.kind === 'window').map(q => q.id))}${row('spots', Object.keys(d.spots ?? {}))}${row('lamps', p.lamps.map(l => l.group ?? l.id))}${row('things', (d.things ?? []).map(t => t.id ?? t.do))}${row('points', Object.keys(p.marks))}`; }).join('\n'),
    acts: () => `${note(acts)}\n\n  ways of walking ("style"): ${STYLES.join(', ')}`, moods: () => `  ${MOODS.join(', ')}`, outfits: () => `  outfit: ${OUTFITS.join(', ')}\n  hair:   ${HAIR.join(', ')}\n  wears:  ${(toon ? TOON_WEARS : WEARS).join(', ')}`,
    actions: () => `  people (with "who")\n${rows(own)}\n\n  the place, the camera and the words\n${rows(common)}`,
    camera: () => `  look:   a person, "all" (everybody who is there), a thing, a door, a spot, [x, z] or [x, y, z], a list of them\n  size:   ${Object.entries(SIZES).map(([k, v]) => (v[0] ? `${k} (${v[0]} m)` : k)).join(', ')}, or metres\n  from:   front, back, left, right, front-left, front-right, back-left, back-right, n, e, s, w, degrees, "over:<person>", "pov:<person>", "door:<id>", "window:<id>"\n  height: ${HEIGHTS.join(', ')}, or metres\n  move:   ${MOVES.join(', ')}   ("amount": how much)\n  side:   left, right, center: where the person stands in the picture\n  light:  0 to 2, or "silhouette"`,
    hours: () => (toon ? rows(Object.fromEntries(Object.entries(hours).map(([k, h]) => [k, h.note]))) : `  ${Object.keys(hours).join(', ')}`),
  };
};

/** A small working film: a wide shot, a near shot, one sound, one answer that opens a question. */
export const clayTemplate = (title: string, fmt: Format, ch: Channel) => {
  const box = ch.box as unknown as ClayBox, host = ch.host && box.people[ch.host] ? ch.host : Object.keys(box.people)[0], place = Object.keys(box.places)[0], spot = Object.keys(box.places[place].spots ?? {})[0] ?? 'center';
  if (box.drawing === 'toon') return {
    schema: 1, title, channel: ch.id, language: 'hi', format: fmt, logline: '', cast: { [host]: { person: host } }, titleCard: { shot: 'a3' },
    scenes: [{ id: 'a', place: { type: place, time: 'dawn' }, mood: 'happy', actors: [{ who: host, at: spot }], shots: [
      { id: 'a1', beat: 'hook', seconds: 5, camera: { look: host, size: 'wide', from: 'front-left', move: 'creep' }, lines: [{ who: 'narrator', text: 'सुबह के पाँच बजकर सैंतालीस मिनट।' }] },
      { id: 'a2', beat: 'rule', camera: { look: host, size: 'half', from: 'front-right' }, lines: [{ who: 'narrator', text: 'और आज से… दुनिया में एक छोटी सी चीज़ बदल गई है।' }], actions: [{ at: 'L1.end', do: 'mood', who: host, value: 'shock' }], hold: 0.8 },
      { id: 'a3', beat: 'title', camera: { look: host, size: 'face', from: 'front' } }] }],
  };
  return {
    schema: 1, title, channel: ch.id, language: 'hi', format: fmt, logline: '', cast: { [host]: { person: host } }, titleCard: { shot: 'a2' },
    scenes: [{ id: 'a', place: { type: place, time: 'night' }, mood: 'mystery', actors: [{ who: host, at: spot }], shots: [
      { id: 'a1', beat: 'hook', seconds: 5, camera: { look: host, size: 'wide', from: 'front-left', move: 'creep' }, lines: [{ who: 'narrator', text: 'उस रात यहाँ… मेरे सिवा कोई नहीं था।' }] },
      { id: 'a2', beat: 'title', camera: { look: host, size: 'face', from: 'front-right', move: 'creep' }, lines: [{ who: 'narrator', text: 'फिर भी… किसी ने मेरा नाम लिया।' }], actions: [{ at: 'L1.end', do: 'mood', who: host, value: 'scared' }], hold: 1 }] }],
  };
};
