// Looks: the final colour and light treatment of the picture. One name changes the feeling of a whole film or of one scene.
// Use it in film.json as "look": "divine" (whole film) or inside a scene (for example a memory). The channel default is in settings/style.json.
export interface Look {
  note: string;
  pool: number; poolColor: string;     // how dark the picture gets away from the people, and in which colour
  bloom: number;                       // glow around bright things
  contrast: number;                    // deeper darks and richer colours
  rays: number;                        // sun, moon and window beams
  shadow: number;                      // shadows people throw on the ground
  form: number;                        // soft shading on people, away from the light
  paper: number;                       // painted paper texture
  lift: [string, number];              // colour inside the dark parts
  wash: [string, number];              // colour over everything
  grey: number;                        // 0 = full colour, 1 = black and white
  mood: number;                        // how strongly the scene mood tints the picture
  vignette: number; edge: string;      // dark (or light) corners
}
const base: Look = { note: '', pool: 0.34, poolColor: '#3a2f5c', bloom: 0.3, contrast: 0.55, rays: 1, shadow: 1, form: 1, paper: 0.5, lift: ['#2a2350', 0.03], wash: ['#ffb870', 0.08], grey: 0, mood: 1, vignette: 1, edge: '#060510' };
export const LOOKS: Record<string, Look> = {
  cinema: { ...base, note: 'the channel look: light falls on the people, soft glow, long shadows, painted paper' },
  storybook: { ...base, note: 'bright picture book for children and happy stories', pool: 0.14, bloom: 0.2, paper: 0.95, contrast: 0.4, lift: ['#5a4a6a', 0.03], wash: ['#ffd89a', 0.14], vignette: 0.45, form: 0.8 },
  divine: { ...base, note: 'golden, glowing light for faith and wonder', pool: 0.4, poolColor: '#4a2f52', bloom: 0.5, rays: 1.9, contrast: 0.5, lift: ['#5a2a1a', 0.04], wash: ['#ffb95c', 0.12], vignette: 1.1 },
  horror: { ...base, note: 'cold, dark and empty, for scary stories', pool: 0.66, poolColor: '#10182c', bloom: 0.24, rays: 0.7, contrast: 0.8, lift: ['#0c2a30', 0.05], wash: ['#4f7f94', 0.24], grey: 0.36, vignette: 1.55, paper: 0.65, shadow: 1.2, form: 1.35 },
  memory: { ...base, note: 'faded and warm, for looking back at the past', pool: 0.12, bloom: 0.5, rays: 1.2, contrast: 0.3, lift: ['#7a5a3c', 0.14], wash: ['#e6b070', 0.3], grey: 0.5, mood: 0.3, vignette: 0.9, edge: '#e8d3ae', paper: 1 },
  monsoon: { ...base, note: 'wet blue-green evenings', pool: 0.4, poolColor: '#1f3550', bloom: 0.42, contrast: 0.6, lift: ['#123a4a', 0.06], wash: ['#5fa3b0', 0.18], grey: 0.1, vignette: 1.15 },
  plain: { ...base, note: 'flat and simple, as in the first version of the engine', pool: 0, bloom: 0, contrast: 0, rays: 0, shadow: 0, form: 0, paper: 0, lift: ['#000000', 0], wash: ['#000000', 0] },
};
