import { appShell, Plot, el, legend, fr, PAL } from '../lib/ui.js';
import { Rng } from '../phys/rng.js';
import * as A from '../phys/atomic.js';
const { stage, panel, controls: C } = appShell({ titre: 'Franck–Hertz : les atomes n’absorbent que des paquets d’énergie', eyebrow: 'Laboratoire', badge: 'sim' });
const cvP = el('canvas'), note = el('div', { class: 'note', style: 'font-size:.88rem' });
stage.append(legend([['courant simulé (Monte-Carlo)', PAL.burg], ['prévision « atome sans niveaux » : le courant croît sans creux', PAL.navy, true]]), cvP, note);
const plot = new Plot(cvP, { aspect: 0.5 }); let rng = new Rng(), pts = [];
C.section('Tube à vapeur de mercure').slider({ id: 'lam', label: 'Libre parcours moyen (↔ pression de vapeur)', min: 0.03, max: 0.3, value: 0.1, step: 0.005, fmt: (v) => fr(v, 3) })
  .slider({ id: 'Umax', label: 'Tension maximale balayée', min: 10, max: 40, value: 26, unit: 'V', fmt: (v) => fr(v, 0) })
  .slider({ id: 'n', label: 'Électrons par point (précision)', min: 100, max: 1500, value: 500, fmt: (v) => fr(v, 0) })
  .buttons([{ label: 'Balayer la tension', primary: true, onclick: () => scan() }, { label: 'Nouveau tirage', onclick: () => { rng = new Rng(); scan(); } }])
  .section('Lecture').readout('r', [['Creux détectés (V)', 'd'], ['Écart moyen entre creux', 'g'], ['Énergie d’excitation du mercure', 'e']])
  .note('Des électrons sont accélérés par une tension <b>U</b>. Tant que U < 4,9 V, ils traversent la vapeur <b>sans perte</b> (chocs élastiques) : le courant monte. À 4,9 V, ils peuvent <b>exciter</b> un atome et perdent <b>d’un coup 4,9 eV</b> : ils ne passent plus la contre-tension, le courant <b>chute</b>. Puis 9,8 V, 14,7 V… Un atome « classique » pourrait absorber n’importe quelle fraction : pas de creux (Franck et Hertz, 1914).');
function scan() { pts = []; for (let U = 1; U <= C.values.Umax; U += 0.25) pts.push([U, A.franckHertzCurrent(U, rng, { n: C.values.n, lam: C.values.lam })]); draw(); }
function draw() {
  plot.setup({ xlim: [0, C.values.Umax], ylim: [0, 1.1], xlabel: 'tension d’accélération U (V)', ylabel: 'courant collecté (relatif)', yfmt: (v) => fr(v, 1) }); plot.redraw = draw; plot.frame();
  plot.line([0, C.values.Umax], [0, 1], { color: PAL.navy, width: 1.6, dash: [6, 4], alpha: 0.7 }); if (pts.length) { plot.line(pts.map((p) => p[0]), pts.map((p) => p[1]), { color: PAL.burg, width: 2.4 }); plot.points(pts.map((p) => p[0]), pts.map((p) => p[1]), { color: PAL.burg, r: 2 }); }
  for (let k = 1; k <= 6; k++) if (k * 4.9 < C.values.Umax) plot.vline(k * 4.9, { color: PAL.goldl, dash: [2, 3], label: k === 1 ? '4,9 V' : '' }); plot.endClip();
  const mx = Math.max(...pts.map((p) => p[1]), 0.001), dips = [];
  for (let i = 4; i < pts.length - 4; i++) { const v = pts[i][1]; if (v < 0.6 * mx && v <= Math.min(...pts.slice(i - 4, i + 5).map((p) => p[1])) && (!dips.length || pts[i][0] - dips[dips.length - 1] > 2)) dips.push(pts[i][0]); }
  C.setReadout('r', { d: dips.length ? dips.map((d) => fr(d, 1)).join(' ; ') : '—', g: dips.length > 1 ? fr((dips[dips.length - 1] - dips[0]) / (dips.length - 1), 2) + ' V' : '—', e: '4,9 eV (valeur réelle)' });
}
C.onChange((id) => { if (id === 'Umax') draw(); }); scan();
