// Sphère de Bloch en projection orthographique (z vers le haut). Un vecteur de longueur < 1 est dans la boule.
import { PAL } from './ui.js';
export function drawBloch(ctx, cx, cy, R, vec, { color = PAL.burg, label = '', yaw = -0.6, pitch = 0.35, mixedNote = true } = {}) {
  const P = (x, y, z) => { const x1 = Math.cos(yaw) * x + Math.sin(yaw) * y, y1 = -Math.sin(yaw) * x + Math.cos(yaw) * y; return [cx + R * x1, cy - R * (Math.cos(pitch) * z + Math.sin(pitch) * y1)]; };
  ctx.save(); ctx.lineWidth = 1; ctx.strokeStyle = PAL.ink3; ctx.fillStyle = 'rgba(201,168,100,.08)';
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(80,86,107,.45)'; ctx.beginPath();
  for (let i = 0; i <= 80; i++) { const t = (i / 80) * 2 * Math.PI, [x, y] = P(Math.cos(t), Math.sin(t), 0); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
  ctx.setLineDash([3, 4]); for (const ax of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) { ctx.beginPath(); const a = P(-ax[0], -ax[1], -ax[2]), b = P(ax[0], ax[1], ax[2]); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); } ctx.setLineDash([]);
  ctx.fillStyle = PAL.ink2; ctx.font = '11px system-ui'; ctx.textAlign = 'center';
  const t = P(0, 0, 1.18), b = P(0, 0, -1.18), xx = P(1.2, 0, 0), yy = P(0, 1.2, 0); ctx.fillText('|0⟩', t[0], t[1]); ctx.fillText('|1⟩', b[0], b[1] + 6); ctx.fillText('x', xx[0], xx[1]); ctx.fillText('y', yy[0], yy[1]);
  const len = Math.hypot(...vec), end = P(vec[0], vec[1], vec[2]);
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(end[0], end[1]); ctx.stroke();
  ctx.beginPath(); ctx.arc(end[0], end[1], len < 0.05 ? 4 : 4.5, 0, 7); ctx.fill();
  if (label) { ctx.fillStyle = PAL.ink; ctx.font = '12px system-ui'; ctx.fillText(label, cx, cy + R + 18); }
  if (mixedNote) { ctx.fillStyle = len < 0.05 ? PAL.burg : PAL.ink2; ctx.font = '11px system-ui'; ctx.fillText(len < 0.05 ? 'état complètement mélangé (centre)' : `longueur ${len.toFixed(2).replace('.', ',')}`, cx, cy + R + 32); }
  ctx.restore();
}
