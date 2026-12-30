import { appShell, Plot, fitCanvas, el, legend, fr, PAL } from '../lib/ui.js';
import { Rng } from '../phys/rng.js';
import * as A from '../phys/atomic.js';
const { stage, panel, controls: C } = appShell({ titre: 'Effet Compton : le photon a une quantité de mouvement', eyebrow: 'Laboratoire', badge: 'sim' });
const cv = el('canvas'), cvP = el('canvas'), note = el('div', { class: 'note', style: 'font-size:.88rem' });
stage.append(cv, legend([['quantique : Δλ = (h/mₑc)(1 − cos θ)', PAL.burg], ['onde classique (Thomson) : Δλ = 0', PAL.navy, true], ['mesures simulées', PAL.teal]]), cvP, note);
const hv = fitCanvas(cv, 0.42, () => draw()), plot = new Plot(cvP, { aspect: 0.38 });
let rng = new Rng(), pts = [];
C.section('Collision').slider({ id: 'th', label: 'Angle de diffusion θ', min: 0, max: 180, step: 1, value: 90, unit: '°', fmt: (v) => fr(v, 0) })
  .slider({ id: 'lam', label: 'Longueur d’onde incidente (rayons X)', min: 2, max: 40, value: 7.1, unit: 'pm', fmt: (v) => fr(v, 1) })
  .buttons([{ label: 'Mesures simulées (7 angles)', onclick: () => { pts = [0, 30, 60, 90, 120, 150, 180].map((d) => [d, A.comptonShift(d * Math.PI / 180) * 1e12 + 0.12 * rng.normal()]); draw(); } }, { label: 'Effacer', onclick: () => { pts = []; draw(); } }])
  .section('Lecture').readout('r', [['Décalage Δλ', 'd'], ['λ′ diffusée', 'l'], ['Énergie du photon avant → après', 'e'], ['Longueur de Compton h/(mₑc)', 'c']])
  .note('Une onde classique qui fait osciller un électron le fait rayonner <b>à la même longueur d’onde</b> (Thomson). Compton (1923) observe une longueur d’onde diffusée <b>plus grande</b> qui <b>dépend de l’angle</b> : conservation de l’énergie <b>et de la quantité de mouvement</b> dans un choc photon–électron, avec p = h/λ.');
function draw() {
  const { ctx, w, h } = hv, th = C.values.th * Math.PI / 180, lam = C.values.lam, d = A.comptonShift(th) * 1e12; ctx.clearRect(0, 0, w, h);
  const cx = w * 0.45, cy = h * 0.55; ctx.fillStyle = PAL.navy; ctx.beginPath(); ctx.arc(cx, cy, 9, 0, 7); ctx.fill(); ctx.fillStyle = PAL.ink2; ctx.font = '12px system-ui'; ctx.fillText('électron au repos', cx - 40, cy + 26);
  const wave = (x0, y0, ang, len, lm, col) => { ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); for (let s = 0; s <= len; s += 2) { const px = x0 + s * Math.cos(ang) - 7 * Math.sin(2 * Math.PI * s / lm) * Math.sin(ang), py = y0 + s * Math.sin(ang) + 7 * Math.sin(2 * Math.PI * s / lm) * Math.cos(ang); s ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); };
  const sc = 5; wave(40, cy, 0, cx - 55, lam * sc / 2 + 4, PAL.navy); ctx.fillStyle = PAL.navy; ctx.fillText(`photon X : λ = ${fr(lam, 1)} pm`, 40, cy - 40);
  const lp = lam + d; wave(cx + 12 * Math.cos(-th), cy - 12 * Math.sin(th), -th, 170, lp * sc / 2 + 4, PAL.burg); ctx.fillStyle = PAL.burg; ctx.fillText(`diffusé : λ′ = ${fr(lp, 2)} pm`, cx + 150 * Math.cos(-th) - 30, cy - 160 * Math.sin(th) - 14);
  const E0 = 1239.84 / (lam / 1000) / 1000, E1 = E0 * lam / lp, phi = Math.atan2(Math.sin(th) * lam / lp, 1 - Math.cos(th) * lam / lp);
  ctx.strokeStyle = PAL.goldl; ctx.fillStyle = PAL.goldl; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy + 12); ctx.lineTo(cx + 70 * Math.cos(phi), cy + 12 + 70 * Math.sin(phi)); ctx.stroke(); ctx.fillStyle = PAL.gold; ctx.fillText('électron de recul', cx + 70 * Math.cos(phi) - 20, cy + 12 + 70 * Math.sin(phi) + 14);
  C.setReadout('r', { d: fr(d, 3) + ' pm', l: fr(lp, 2) + ' pm', e: `${fr(E0, 2)} keV → ${fr(E1, 2)} keV`, c: fr(A.comptonWavelength * 1e12, 3) + ' pm' });
  plot.setup({ xlim: [0, 180], ylim: [0, 5.2], xlabel: 'angle de diffusion θ (°)', ylabel: 'décalage Δλ (pm)', xticks: [0, 30, 60, 90, 120, 150, 180] }); plot.redraw = draw; plot.frame();
  plot.fn((x) => A.comptonShift(x * Math.PI / 180) * 1e12, { color: PAL.burg, width: 2.4 }); plot.hline(0, { color: PAL.navy, dash: [6, 4] }); plot.points(pts.map((p) => p[0]), pts.map((p) => p[1]), { color: PAL.teal, r: 4 }); plot.points([C.values.th], [d], { color: PAL.ink, r: 5 }); plot.endClip();
}
C.onChange(draw); draw();
