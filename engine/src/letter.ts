import type { Ctx } from './draw.ts';
import { blob, curve, line } from './draw.ts';
import { clamp, rng, smooth } from './util.ts';

/** A close insert. The postmark and the address stay fixed to the same sheet. */
export function letterInsert(c: Ctx, w: number, h: number, address: string, date: string, t: number, duration: number) {
  const push = smooth(clamp(t / duration));
  const scale = Math.min(w / 1080, h / 840) * (0.93 + 0.15 * push);
  c.save();
  c.fillStyle = 'rgba(29, 11, 33, .49)';
  c.fillRect(0, 0, w, h);
  c.translate(w / 2, h * 0.425 + scale * 16 * Math.sin(t * 2));
  c.scale(scale, scale);
  c.rotate(-0.13 + 0.055 * push);
  const paper = c.createLinearGradient(-440, -245, 330, 290);
  paper.addColorStop(0, '#ffd38a');
  paper.addColorStop(0.42, '#fff2cb');
  paper.addColorStop(0.77, '#f9dda2');
  paper.addColorStop(1, '#c77b47');
  c.shadowColor = '#15091dcc';
  c.shadowOffsetY = scale * 35;
  c.shadowBlur = scale * 44;
  c.fillStyle = paper;
  c.fillRect(-450, -244, 900, 488);
  c.shadowBlur = c.shadowOffsetY = 0;
  c.strokeStyle = '#321824';
  c.lineWidth = 6;
  c.strokeRect(-450, -244, 900, 488);
  c.save();
  c.beginPath();
  c.rect(-442, -236, 884, 472);
  c.clip();
  for (const y of [-225, 225]) {
    for (let i = -10; i <= 10; i++) {
      line(c, i % 2 ? '#a83331' : '#29445d', 23, [i * 53 - 10, y + 18, i * 53 + 10, y - 18]);
    }
  }
  const rand = rng(303);
  for (let i = 0; i < 680; i++) blob(c, '#71311219', rand() * 900 - 450, rand() * 480 - 240, 1 + rand() * 4, 1.2);
  c.restore();
  // Perforated stamp with a miniature sunrise over the river.
  c.fillStyle = '#fff8df';
  c.fillRect(257, -187, 151, 147);
  c.setLineDash([3, 7]);
  c.strokeStyle = '#fff8df';
  c.strokeRect(257, -187, 151, 147);
  c.setLineDash([]);
  c.fillStyle = '#a33229';
  c.fillRect(267, -177, 131, 127);
  blob(c, '#ffdf89', 332, -120, 35);
  for (let i = 0; i < 4; i++) line(c, '#ffefb9', 5, [275, -100 + i * 11, 390, -100 + i * 11]);
  c.save();
  c.translate(186, -104);
  c.rotate(-0.09);
  c.globalAlpha = 0.84;
  c.strokeStyle = '#392439';
  c.lineWidth = 4;
  for (const radius of [89, 81]) {
    c.beginPath();
    c.arc(0, 0, radius, 0, Math.PI * 2);
    c.stroke();
  }
  for (const y of [-22, 22]) line(c, '#392439', 3, [-78, y, 78, y]);
  for (let i = 0; i < 4; i++) {
    const y = -18 + i * 12;
    curve(c, '#392439', 3, 90, y, 121, y + 16, 195, y - 1);
  }
  c.font = '700 23px StudioSans';
  c.fillStyle = '#392439';
  c.textAlign = 'center';
  c.fillText(date, 0, 9, 145);
  c.restore();
  c.fillStyle = '#282440';
  c.font = '96px StudioTitle';
  c.textAlign = 'center';
  c.fillText(address, -21, 102, 690);
  curve(c, '#282440', 4, -291, 141, -144, 137, 274, 142);
  c.restore();
}
