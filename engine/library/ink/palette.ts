// Colours of the ink style: every scene gets a small set of flat colours, like a printed comic.
// tone() turns any colour of a person or thing into a colour of that scene, so all of it belongs together.
import type { PlaceSpec } from '../../src/types.ts';
import { clamp, css, hex, lerp, mixc, mult, type RGB } from '../../src/util.ts';

export interface InkPalette {
  name: string;
  K: string;                 // the ink
  paper: string; hot: string; rim: string;                                  // paper white, hottest light, colour of lit edges
  sky: [string, string, string, string];                                    // from the top down to the horizon
  glow: [string, string, string, string];                                   // rings of light, from outside to inside
  far: string; mid: string; wall: string; ground: string; groundLt: string; // distance, middle distance, walls, floor
  leaf: string; accent: string; cool: string;                               // plants, one strong colour, one cold colour
  panel: [string, number];                                                  // flat colour behind a close face, and how strong
  dir: 1 | -1; low: boolean; night: number;                                 // side of the light, sun near the ground, how dark
  tone: (c: string) => string;
}

const BASE: Record<string, Omit<InkPalette, 'tone' | 'name'> & { amb: string; pull: string; k: number }> = {
  evening: { K: '#160b16', paper: '#fff0d2', hot: '#ffe09a', rim: '#ffb052', sky: ['#33214e', '#7a2f58', '#d1502f', '#f79a3e'], glow: ['#b8432f', '#e8702f', '#fba445', '#ffdf94'], far: '#6a2b4a', mid: '#4a2140', wall: '#c5633a', ground: '#8c402e', groundLt: '#e07a3a', leaf: '#3a2338', accent: '#d8402a', cool: '#4f3a78', panel: ['#d9542f', 0.4], dir: 1, low: true, night: 0.1, amb: '#ffdcb4', pull: '#c8502f', k: 0.08 },
  night: { K: '#090c1a', paper: '#fff3d9', hot: '#ffe3a0', rim: '#ffae4e', sky: ['#0d1433', '#16264f', '#25407a', '#3f629c'], glow: ['#4a3350', '#a04f30', '#f0842a', '#ffd27c'], far: '#1c2c58', mid: '#121c3c', wall: '#22355f', ground: '#1c2a4e', groundLt: '#b0622f', leaf: '#101a36', accent: '#c9452c', cool: '#7f9fc4', panel: ['#16264f', 0.42], dir: 1, low: false, night: 1, amb: '#e8d0c8', pull: '#24407a', k: 0.17 },
  day: { K: '#17141f', paper: '#fff6de', hot: '#fffbe8', rim: '#ffe7a6', sky: ['#4fa3a5', '#7dbdb2', '#b9d7b8', '#f2e3b4'], glow: ['#cfdcb4', '#eadfa9', '#fbe6a2', '#fff6d2'], far: '#8fbbaa', mid: '#d9a560', wall: '#e9c17c', ground: '#d99a5c', groundLt: '#f3cd8a', leaf: '#3f7a5c', accent: '#d2422c', cool: '#2c7480', panel: ['#3b9b9d', 0.76], dir: 1, low: false, night: 0, amb: '#fff6e6', pull: '#f0b45c', k: 0.05 },
  dusk: { K: '#120d22', paper: '#fff0dc', hot: '#ffe2a6', rim: '#ffab66', sky: ['#2b2458', '#6b3a78', '#d2606a', '#fba864'], glow: ['#a9486a', '#e0696a', '#f9a164', '#ffe0a0'], far: '#5a3a74', mid: '#3a2a5e', wall: '#8a5274', ground: '#6b4470', groundLt: '#e58a68', leaf: '#241c46', accent: '#dd4a3a', cool: '#8f86c8', panel: ['#7b3b78', 0.42], dir: 1, low: true, night: 0.35, amb: '#f2cfd2', pull: '#8a4a80', k: 0.14 },
  fog: { K: '#0f1022', paper: '#f1ecea', hot: '#ffdfa0', rim: '#dcd0e6', sky: ['#262a54', '#4a4a80', '#7d78a8', '#aea4c6'], glow: ['#6a5a88', '#a8708a', '#eb9a6a', '#ffd694'], far: '#8d86b4', mid: '#5c5a8e', wall: '#5a568a', ground: '#4c4a7c', groundLt: '#9a92be', leaf: '#23244a', accent: '#d2503c', cool: '#a7a4d2', panel: ['#4a4a80', 0.42], dir: 1, low: false, night: 0.45, amb: '#cfc4dc', pull: '#5a5894', k: 0.24 },
  memory: { K: '#24140e', paper: '#fbedcf', hot: '#fff4da', rim: '#f8e4b8', sky: ['#c79a66', '#d8b07a', '#e6c795', '#f3deb2'], glow: ['#dcb984', '#e8cc9a', '#f3ddb0', '#fdf0cf'], far: '#c69c6c', mid: '#a87848', wall: '#d2a874', ground: '#b98a58', groundLt: '#e8cb98', leaf: '#8a6238', accent: '#c4452e', cool: '#8a6a50', panel: ['#e9cd9b', 0.6], dir: 1, low: false, night: 0, amb: '#ffffff', pull: '#c89a66', k: 0 },
};

export function inkPalette(place: PlaceSpec, look?: string, indoor = false): InkPalette {
  const time = place.time ?? 'day', w = place.weather ?? 'clear', name = look === 'memory' ? 'memory' : w === 'fog' ? 'fog' : time === 'night' ? 'night' : time === 'evening' || time === 'dawn' ? 'evening' : time === 'dusk' ? 'dusk' : w === 'rain' || w === 'storm' ? 'night' : 'day', B = BASE[name], lampRoom = indoor && time === 'night';
  const amb = hex(B.amb), tone = (c: string): string => {
    if (name === 'memory') {   // old brown photograph; only red stays red
      const [r, g, b] = hex(c), l = clamp((r * 0.32 + g * 0.55 + b * 0.13) / 255), brown = l < 0.5 ? mixc('#4a2a1a', '#b07c4c', l * 2) : mixc('#b07c4c', '#fbedcf', (l - 0.5) * 2), red = clamp((r - Math.max(g, b)) / 105 - 0.55) * (r > 140 ? 1 : 0); return css(mixc(brown as RGB, '#c4452e', red * 0.75));
    }
    const m = mult(c, amb) as RGB, g = m[0] * 0.32 + m[1] * 0.55 + m[2] * 0.13, sat = 1.16, v = m.map(x => clamp(lerp(g, x, sat), 0, 255)) as RGB; return css(mixc(v, B.pull, B.k * (lampRoom ? 0.7 : 1)));
  };
  return { ...B, name: lampRoom && name === 'memory' ? 'memory-night' : name, tone };
}
