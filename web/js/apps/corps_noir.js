import { appShell, Plot, el, legend, fr, sci, PAL, readHash, fitCanvas } from '../lib/ui.js';
import { Rng } from '../phys/rng.js';
import * as P from '../phys/planck.js';

const { stage, panel, controls: C } = appShell({ titre: 'Le corps noir et la catastrophe ultraviolette', eyebrow: 'Laboratoire', badge: 'sim', badgeText: 'courbes calculées + mesures simulées' });
const cvSwatch = el('canvas'), cvPlot = el('canvas');
stage.append(cvSwatch, legend([['Planck (quantique) — d’accord avec l’expérience', PAL.burg], ['Rayleigh–Jeans (classique)', PAL.navy, true], ['mesures simulées (avec bruit)', PAL.teal]]), cvPlot);
const plot = new Plot(cvPlot, { aspect: 0.52 });
const hS = fitCanvas(cvSwatch, 0.12, () => drawSwatch());
let rng = new Rng(), meas = [];
const LMIN = 1e-8, LMAX = 1e-4;

C.section('Le corps chauffé')
  .slider({ id: 'T', label: 'Température T', min: 300, max: 12000, value: 5000, unit: 'K', log: true, fmt: (v) => fr(v, 0) })
  .section('Affichage')
  .toggle({ id: 'rj', label: 'Prédiction classique (Rayleigh–Jeans)', value: true })
  .toggle({ id: 'planck', label: 'Courbe de Planck', value: true })
  .toggle({ id: 'logy', label: 'Échelle verticale logarithmique', value: false })
  .toggle({ id: 'norm', label: 'Normaliser à la valeur max (comparer les formes)', value: false })
  .buttons([{ label: 'Mesures simulées', onclick: () => { measure(); } }, { label: 'Effacer', onclick: () => { meas = []; draw(); } }])
  .section('Lecture')
  .readout('r', [['λ du maximum (Wien)', 'lm'], ['Puissance rayonnée σT⁴', 'pw'], ['Couleur du corps noir', 'col'], ['Classique / Planck à 100 nm', 'ratio']])
  .note('Intégrer la loi de <b>Rayleigh–Jeans</b> sur toutes les longueurs d’onde donnerait une énergie <b>infinie</b> : c’est la catastrophe ultraviolette. La loi de Planck, elle, redonne exactement σT⁴ (Stefan–Boltzmann).')
  .note('Les « mesures » sont tirées avec un bruit de 4 % autour de la loi de Planck, différent à chaque clic : c’est le rôle de l’expérience.');

function measure() {
  const T = C.values.T, n = 22; meas = [];
  for (let i = 0; i < n; i++) { const l = Math.exp(Math.log(LMIN * 3) + (Math.log(LMAX / 30 / (LMIN * 3)) * i) / (n - 1)); meas.push([l, P.planck(l, T) * (1 + 0.04 * rng.normal())]); }
  draw();
}
function drawSwatch() {
  const { ctx, w, h } = hS, T = C.values.T; ctx.clearRect(0, 0, w, h);
  const c = P.blackbodyRGB(T), g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, `rgb(${c.join(',')})`); g.addColorStop(1, `rgb(${c.map((v) => Math.round(v * 0.55)).join(',')})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = (c[0] + c[1] + c[2]) / 3 > 140 ? PAL.ink : '#fff'; ctx.font = '13px system-ui'; ctx.fillText(`Un corps noir à ${fr(T, 0)} K (${T < 800 ? 'quasi invisible : surtout de l’infrarouge' : 'couleur indicative'})`, 14, h / 2 + 4);
}
function draw() {
  const T = C.values.T, lp = P.wienPeak(T), norm = C.values.norm;
  const scale = norm ? 1 / P.planck(lp, T) : 1e-9;                      // W·sr⁻¹·m⁻²·nm⁻¹ (×1e-9 pour passer du m au nm)
  const ymaxLin = norm ? 1.4 : Math.max(P.planck(lp, T) * 1e-9 * 1.35, 1e-30);
  const logy = C.values.logy, pk = P.planck(lp, T) * scale;
  plot.setup({ xlim: [LMIN * 1e9, LMAX * 1e9], ylim: logy ? [pk * 1e-9, pk * 1e4] : [0, ymaxLin], xlog: true, ylog: logy,
    xlabel: 'longueur d’onde (nm)', ylabel: norm ? 'luminance (unité du max)' : 'luminance spectrale (W·sr⁻¹·m⁻²·nm⁻¹)', yfmt: (v) => (norm ? fr(v, 1) : sci(v, 1)) });
  plot.redraw = draw; plot.frame();
  plot.band(380, 750, PAL.goldl, 0.2);
  plot.text(plot.X(400), plot.m.t + 14, 'visible', { color: PAL.gold, size: 11 });
  if (C.values.rj) plot.fn((x) => P.rayleighJeans(x * 1e-9, T) * scale, { color: PAL.navy, width: 1.8, dash: [6, 4] });
  if (C.values.planck) plot.fn((x) => P.planck(x * 1e-9, T) * scale, { color: PAL.burg, width: 2.4 });
  plot.points(meas.map((m) => m[0] * 1e9), meas.map((m) => m[1] * scale), { color: PAL.teal, r: 3.2 });
  plot.vline(lp * 1e9, { color: PAL.gold, label: `Wien : ${fr(lp * 1e9, 0)} nm` });
  plot.endClip();
  const rjp = P.rayleighJeans(1e-7, T) / P.planck(1e-7, T);
  C.setReadout('r', { lm: fr(lp * 1e9, 0) + ' nm', pw: sci(P.stefan(T), 2) + ' W/m²', col: `rgb(${P.blackbodyRGB(T).join(',')})`, ratio: rjp < 1e6 ? '× ' + fr(rjp, 1) : '× ' + sci(rjp, 1) });
  drawSwatch();
}
C.onChange(() => { meas = []; draw(); });
const h0 = readHash(); if (h0.T) C.set('T', +h0.T, true);
draw();
