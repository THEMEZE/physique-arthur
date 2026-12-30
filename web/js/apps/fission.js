import { appShell, fitCanvas, el, legend, fr, PAL, loop, Plot } from '../lib/ui.js';
import { Rng } from '../phys/rng.js';
import * as N from '../phys/nuclear.js';

const { stage, panel, controls: C } = appShell({ titre: 'Réaction en chaîne et contrôle d’un réacteur', eyebrow: 'Laboratoire', badge: 'illu' });
const cv = el('canvas', { class: 'dark' }), cvP = el('canvas');
stage.append(cv, legend([['neutrons présents dans le cœur', PAL.burg]]), cvP);
const hc = fitCanvas(cv, 0.62, () => {}), plot = new Plot(cvP, { aspect: 0.28 });
let rng = new Rng(), chain, nuclei = [], flashes = [], series = [], win = { fi: 0, loss: 0, t: 0 }, kEff = NaN, running = true, t = 0;
C.section('Cœur du réacteur')
  .slider({ id: 'mfp', label: 'Libre parcours moyen d’un neutron', min: 0.02, max: 0.15, step: 0.005, value: 0.055, fmt: (v) => fr(v, 3) })
  .slider({ id: 'pf', label: 'Part des collisions qui font fissionner (enrichissement)', min: 0.2, max: 0.9, step: 0.01, value: 0.5, fmt: (v) => fr(v * 100, 0) + ' %' })
  .slider({ id: 'rod', label: 'Insertion des barres de contrôle', min: 0, max: 1, step: 0.01, value: 0.0, fmt: (v) => fr(v * 100, 0) + ' %' })
  .section('Simulation')
  .buttons([{ label: 'Injecter 5 neutrons', primary: true, onclick: () => inject(5) }, { label: 'Réinitialiser', onclick: () => reset() }, { id: 'pause', label: '❚❚ Pause', onclick: () => { running = !running; document.getElementById('pause').textContent = running ? '❚❚ Pause' : '▶ Reprendre'; } }])
  .section('Lecture')
  .readout('r', [['Neutrons présents', 'n'], ['Fissions cumulées', 'f'], ['Absorbés par les barres', 'b'], ['k (bilan sur la fenêtre)', 'k'], ['Régime', 'reg']])
  .note('Le facteur <b>k</b> est le nombre moyen de neutrons produits par un neutron « perdu » : k &lt; 1 sous-critique (la chaîne s’éteint), k ≈ 1 critique (réacteur en régime stable), k &gt; 1 sur-critique (croissance exponentielle). Les barres absorbent des neutrons pour tenir k ≈ 1.')
  .note('Modèle illustratif stochastique en 2D (pas un code de neutronique) : chaque neutron a une chance donnée d’induire une fission (2 ou 3 neutrons, moyenne ≈ 2,4) ; les neutrons qui sortent du cœur sont perdus. En réalité, des neutrons « retardés » (≈ 0,65 %) rendent le pilotage possible.', 'warn');
function reset() { chain = new N.Chain({ rodDepth: C.values.rod, mfp: C.values.mfp, pFiss: C.values.pf, rng }); nuclei = Array.from({ length: 700 }, () => [rng.next(), rng.next()]); flashes = []; series = []; win = { fi: 0, loss: 0, t: 0 }; kEff = NaN; t = 0; }
function inject(n) { for (let i = 0; i < n; i++) chain.add(0.05, 0.3 + 0.4 * rng.next()); }
function frameStep(dt) {
  chain.rodDepth = C.values.rod; chain.mfp = C.values.mfp; chain.pFiss = C.values.pf;
  const before = { f: chain.fissions, c: chain.captures, l: chain.leaks, r: chain.absorbedRods };
  const sub = 6; for (let s = 0; s < sub; s++) { const ev = chain.step(0.004); for (const e of ev) flashes.push({ ...e, life: 1 }); }
  const dF = chain.fissions - before.f, dLoss = chain.fissions - before.f + chain.captures - before.c + chain.leaks - before.l + chain.absorbedRods - before.r;
  win.fi += dF; win.loss += dLoss; win.t += 0.024; t += 0.024;
  if (win.t >= 0.5) { kEff = win.loss > 12 ? (2.43 * win.fi) / win.loss : NaN; series.push([t, chain.neutrons.length, win.fi / win.t]); if (series.length > 160) series.shift(); win = { fi: 0, loss: 0, t: 0 }; }
}
function draw() {
  const { ctx, w, h } = hc; ctx.fillStyle = '#0f1628'; ctx.fillRect(0, 0, w, h); const S = Math.min(w, h), ox = (w - S) / 2, X = (x) => ox + x * S, Y = (y) => y * S;
  ctx.fillStyle = 'rgba(201,168,100,.55)'; for (const [x, y] of nuclei) ctx.fillRect(X(x) - 1, Y(y) - 1, 2.2, 2.2);
  const rods = chain.rods; for (let i = 0; i < rods; i++) { const x = X(chain.rodX(i)), d = chain.rodDepth * S; ctx.fillStyle = '#6f7a99'; ctx.fillRect(x - 4, 0, 8, d); ctx.fillStyle = '#c6cde3'; ctx.fillRect(x - 4, d - 4, 8, 4); }
  for (const f of flashes) { ctx.globalAlpha = f.life; ctx.fillStyle = f.t === 'fission' ? '#ffb347' : f.t === 'rod' ? '#7fa3ff' : '#cfcfcf'; ctx.beginPath(); ctx.arc(X(f.x), Y(f.y), f.t === 'fission' ? 7 * f.life + 2 : 3, 0, 7); ctx.fill(); f.life -= 0.06; } flashes = flashes.filter((f) => f.life > 0); ctx.globalAlpha = 1;
  ctx.fillStyle = '#f2d9d9'; for (const n of chain.neutrons) { ctx.fillRect(X(n.x) - 1.2, Y(n.y) - 1.2, 2.6, 2.6); }
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.strokeRect(ox, 0, S, S);
  const n = chain.neutrons.length, reg = Number.isNaN(kEff) ? '—' : kEff < 0.97 ? 'sous-critique' : kEff > 1.03 ? 'sur-critique' : 'critique';
  C.setReadout('r', { n: String(n) + (chain.saturated ? ' (plafond de la simulation)' : ''), f: String(chain.fissions), b: String(chain.absorbedRods), k: Number.isNaN(kEff) ? '—' : fr(kEff, 2), reg });
  const xs = series.map((p) => p[0]), tmax = Math.max(10, t); plot.setup({ xlim: [Math.max(0, tmax - 80), tmax], ylim: [0, Math.max(40, ...series.map((p) => p[1])) * 1.1], xlabel: 'temps (unités du modèle)', ylabel: 'neutrons' }); plot.redraw = draw; plot.frame(); plot.line(xs, series.map((p) => p[1]), { color: PAL.burg, width: 2.2 }); plot.endClip();
}
reset(); inject(8);
C.onChange((id) => { if (id === 'rod') return; reset(); inject(8); });
loop((dt) => { if (running) frameStep(dt); draw(); });
