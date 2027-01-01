// What the "studio" command tells about the painted look: the lists of "studio show <what> --channel <c>" and the small film of "studio new".
import type { Channel } from '../../src/channel.ts';
import type { Format } from '../../src/types.ts';
import { ACTS, WALKS } from './acts.ts';
import { HAND_ACTIONS, PERSON_ACTIONS, PLACE_ACTIONS } from './check.ts';
import { BEARDS, HAIR, OUTFITS, PRINTS, WEARS } from './people.ts';
import { MOODS } from './pen.ts';
import { timesOf } from './place.ts';
import type { PaintBox } from './scene.ts';
import { THINGS } from './things.ts';
import { CAMERA_MOVES, SIZES } from './view.ts';

type Rows = (o: Record<string, string>) => string;
type Notes = (o: Record<string, { note?: string }>) => string;

export const PAINT_LISTS = (ch: Channel, rows: Rows, note: Notes): Record<string, () => string> => {
  const box = ch.box as unknown as PaintBox,
    named = (o: Record<string, { name: string; note?: string }>) =>
      rows(Object.fromEntries(Object.entries(o).map(([k, p]) => [k, `${p.name}. ${p.note ?? ''}`])));
  /** Everything that a film can name in a place: where people stand, what changes, what one can see from near. */
  const inside = ([id, p]: [string, PaintBox['paint'][string]]) =>
    [
      `  ${id}   from ${p.reach[0]} to ${p.reach[1]} metres`,
      ...Object.entries(p.spots).map(([k, s]) => `    spot    ${k.padEnd(20)}x ${s.x}${s.z ? `, z ${s.z}` : ''}. ${s.note ?? ''}`),
      ...Object.entries(p.things ?? {}).map(([k, s]) => `    thing   ${k.padEnd(20)}${s}`),
      ...Object.entries(p.touch ?? {}).map(([k, t]) => `    touch   ${k.padEnd(20)}${t.note}`),
      ...Object.entries(p.details ?? {}).map(([k, d]) => `    near    ${k.padEnd(20)}camera "look": ${d.note}`),
    ].join('\n');
  return {
    people: () => named(box.people),
    places: () => named(box.paint),
    spots: () => Object.entries(box.paint).map(inside).join('\n\n'),
    things: () => `  in a hand ("hold" = right, "left" = left)\n${note(THINGS)}`,
    acts: () => `${note(ACTS)}\n\n  ways of walking ("style")\n${note(WALKS)}`,
    moods: () => `  ${MOODS.join(', ')}`,
    outfits: () =>
      `  outfit: ${OUTFITS.join(', ')}\n  hair:   ${HAIR.join(', ')}\n  beard:  ${BEARDS.join(', ')}\n  wears:  ${WEARS.join(', ')}\n  print:  ${PRINTS.join(', ')}`,
    actions: () => `  people (with "who")\n${rows(PERSON_ACTIONS)}${ch.people === 'comic' ? `\n\n  hands and things ("who" and "to")\n${rows(HAND_ACTIONS)}` : ''}\n\n  the place, the camera, words and sounds\n${rows(PLACE_ACTIONS)}`,
    camera: () =>
      `  look:    a person, a spot, a list of persons, [x] or [x, height] in metres, or a near picture of the place (see "spots")\n  size:\n${rows(Object.fromEntries(Object.entries(SIZES).map(([k, s]) => [k, `${s.metres} m high. ${s.note}`])))}\n                    or metres: 1.4\n  move:\n${rows(CAMERA_MOVES)}\n  amount:  how much of the move, 1 = usual\n  side:    left or right: where the person stands in the picture\n  profile: true = a face from near stays seen from the side`,
    hours: () => rows(Object.fromEntries(Object.entries(box.paint).map(([k, p]) => [k, timesOf(p).join(', ')]))),
  };
};

/** A small working film: the place with somebody in it, then the face. Every line has something that a person does. */
export const paintTemplate = (title: string, format: Format, ch: Channel) => {
  const box = ch.box as unknown as PaintBox,
    host = ch.host && box.people[ch.host] ? ch.host : Object.keys(box.people)[0],
    place = Object.keys(box.paint)[0],
    spot = Object.keys(box.paint[place].spots)[0];
  return {
    schema: 1,
    title,
    channel: ch.id,
    language: 'hi',
    format,
    logline: '',
    cast: { [host]: { person: host } },
    titleCard: { shot: 'a3' },
    scenes: [
      {
        id: 'a',
        place: { type: place, time: timesOf(box.paint[place])[0] },
        mood: 'mystery',
        actors: [{ who: host, at: spot }],
        shots: [
          {
            id: 'a1',
            beat: 'hook',
            camera: { look: host, size: 'wide', move: 'creep' },
            lines: [{ who: 'narrator', text: 'उस रात यहाँ… मेरे सिवा कोई नहीं था।' }],
            actions: [{ at: 0.3, who: host, do: 'act', value: 'look' }],
          },
          {
            id: 'a2',
            beat: 'problem',
            camera: { look: host, size: 'face', move: 'push-in' },
            lines: [{ who: 'narrator', text: 'फिर भी… किसी ने मेरा नाम लिया।' }],
            actions: [
              { at: 'L1', who: host, do: 'look', to: 'left' },
              { at: 'L1.end-0.3', who: host, do: 'mood', value: 'scared' },
            ],
            hold: 0.8,
          },
          { id: 'a3', beat: 'title', seconds: 3 },
        ],
      },
    ],
  };
};
