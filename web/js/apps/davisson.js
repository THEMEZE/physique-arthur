import { appShell, Plot, el, legend, fr, PAL } from '../lib/ui.js';
import * as A from '../phys/atomic.js';
const { stage, panel, controls: C } = appShell({ titre: 'Davisson–Germer : des électrons diffractés par un cristal', eyebrow: 'Laboratoire', badge: 'illu', badgeText: 'positions des pics exactes · intensité schématique' });
const cvP = el('canvas'), cvQ = el('canvas'), note = el('div', { class: 'note', style: 'font-size:.88rem' });
stage.append(legend([['intensité électronique (modèle de réseau)', PAL.burg], ['particules classiques (diffusion sans interférence)', PAL.navy, true]]), cvP, cvQ, note);
const p1 = new Plot(cvP, { aspect: 0.38 }), p2 = new Plot(cvQ, { aspect: 0.3 }), D = 0.215e-9;
C.section('Faisceau d’électrons').slider({ id: 'V', label: 'Tension d’accélération', min: 20, max: 200, value: 54, unit: 'V', fmt: (v) => fr(v, 0) })
  .section('Lecture').readout('r', [['Longueur d’onde de de Broglie λ = h/p', 'l'], ['Premier pic (n = 1)', 'a'], ['Pas du réseau (surface Ni (111))', 'd']])
  .note('Davisson et Germer (1927) envoient des électrons de 54 V sur du nickel et observent un <b>pic net vers 50°</b>, comme pour des rayons X : la loi de réseau <b>D sin φ = nλ</b> avec <b>λ = h/p</b> (de Broglie, 1924) redonne exactement l’angle observé. Pour des billes classiques, aucune direction ne serait privilégiée.');
function draw() {
  const V = C.values.V, l = A.deBroglieV(V), a1 = A.gratingAngle(D, l, 1);
  p1.setup({ xlim: [0, 90], ylim: [0, 1.1], xlabel: 'angle de diffusion φ (°)', ylabel: 'courant d’électrons (u. arb.)', yfmt: () => '' }); p1.redraw = draw; p1.frame();
  const orders = [1, 2, 3].map((n) => A.gratingAngle(D, l, n) * 180 / Math.PI).filter((x) => Number.isFinite(x));
  p1.fn((x) => 0.18 * Math.cos(x * Math.PI / 360) ** 2 + orders.reduce((s, o, k) => s + (1 / (k + 1)) * Math.exp(-((x - o) ** 2) / (2 * 2.2 ** 2)), 0), { color: PAL.burg, width: 2.6 }); p1.fn((x) => 0.5 * Math.cos(x * Math.PI / 360) ** 2, { color: PAL.navy, width: 1.8, dash: [6, 4] });
  orders.forEach((o, k) => p1.vline(o, { color: PAL.gold, label: `n=${k + 1} : ${fr(o, 1)}°` })); p1.endClip();
  p2.setup({ xlim: [20, 200], ylim: [0, 90], xlabel: 'tension V (volts)', ylabel: 'angle du 1er pic (°)' }); p2.redraw = draw; p2.frame();
  p2.fn((v) => (A.gratingAngle(D, A.deBroglieV(v), 1) * 180 / Math.PI) || NaN, { color: PAL.burg, width: 2.2, n: 300 }); p2.points([54], [A.gratingAngle(D, A.deBroglieV(54)) * 180 / Math.PI], { color: PAL.gold, r: 6 }); p2.points([V], [a1 * 180 / Math.PI], { color: PAL.ink, r: 5 }); p2.endClip();
  C.setReadout('r', { l: fr(l * 1e9, 4) + ' nm', a: Number.isFinite(a1) ? fr(a1 * 180 / Math.PI, 1) + '°' : 'hors du domaine', d: '0,215 nm' });
}
C.onChange(draw); draw();
