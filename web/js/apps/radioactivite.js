import { appShell, Plot, fitCanvas, el, legend, fr, sci, PAL } from '../lib/ui.js';
import { Rng } from '../phys/rng.js';
import * as N from '../phys/nuclear.js';

const { stage, panel, controls: C } = appShell({ titre: 'Radioactivité : le hasard d’un noyau, la loi d’un ensemble', eyebrow: 'Laboratoire', badge: 'sim' });
const cvG = el('canvas'), cvP = el('canvas'), cvH = el('canvas');
stage.append(cvG, legend([['prévision N₀·2^(−t/T)', PAL.navy, true], ['simulation (un tirage)', PAL.burg], ['bande ± √N (fluctuation naturelle)', PAL.goldl]]), cvP, cvH);
const hG = fitCanvas(cvG, 0.22, () => drawGrid()), plot = new Plot(cvP, { aspect: 0.34 }), plotH = new Plot(cvH, { aspect: 0.22 });
let rng = new Rng(), alive, N0, t, hist, dtN, running = false, lifeTimes = [];
C.section('Échantillon')
  .slider({ id: 'N0', label: 'Nombre de noyaux N₀', min: 10, max: 20000, value: 400, log: true, fmt: (v) => fr(v, 0) })
  .slider({ id: 'T', label: 'Demi-vie T', min: 1, max: 20, value: 5, unit: 's (simulées)', fmt: (v) => fr(v, 1) })
  .section('Simulation')
  .slider({ id: 'speed', label: 'Vitesse', min: 0.2, max: 8, value: 1.5, log: true, fmt: (v) => fr(v, 1) + '×' })
  .buttons([{ id: 'go', label: '▶ Lancer', primary: true, onclick: () => { running = !running; document.getElementById('go').textContent = running ? '❚❚ Pause' : '▶ Lancer'; } }, { label: 'Recommencer', onclick: () => reset() }, { label: 'Nouveau tirage', onclick: () => { rng = new Rng(); reset(); } }])
  .toggle({ id: 'logy', label: 'Échelle logarithmique', value: false })
  .section('Lecture')
  .readout('r', [['Temps', 't'], ['Noyaux restants', 'n'], ['Prévision', 'p'], ['Écart relatif', 'e'], ['Désintégrations dans le dernier pas', 'd']])
  .note('Aucun noyau ne « vieillit » : à chaque instant il a la <b>même chance</b> de se désintégrer. On ne peut jamais prédire <b>lequel</b> partira, mais pour N grand la courbe est très régulière : l’écart relatif diminue comme 1/√N.');
function reset() { N0 = Math.round(C.values.N0); alive = new Uint8Array(N0).fill(1); t = 0; hist = [[0, N0]]; dtN = []; drawAll(); }
function step(dt) { const k = N.stepDecay(alive, N.decayProb(dt, C.values.T), rng); t += dt; let n = 0; for (let i = 0; i < alive.length; i++) n += alive[i]; hist.push([t, n]); dtN.push(k); return k; }
function drawGrid() {
  const { ctx, w, h } = hG; ctx.clearRect(0, 0, w, h); if (!alive) return; const n = alive.length, cols = Math.ceil(Math.sqrt((n * w) / h)), rows = Math.ceil(n / cols), s = Math.min(w / cols, h / rows), r = Math.max(0.6, s * 0.38);
  for (let i = 0; i < n; i++) { const x = (i % cols) * s + s / 2 + (w - cols * s) / 2, y = Math.floor(i / cols) * s + s / 2; ctx.fillStyle = alive[i] ? PAL.burg : '#d9d0bb'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
}
function drawAll() {
  const T = C.values.T, tmax = 6 * T, logy = C.values.logy;
  plot.setup({ xlim: [0, tmax], ylim: logy ? [Math.max(1, N0 / 3000), N0 * 1.3] : [0, N0 * 1.05], ylog: logy, xlabel: 'temps (s simulées)', ylabel: 'noyaux restants', xticks: [0, T, 2 * T, 3 * T, 4 * T, 5 * T, 6 * T], xfmt: (v) => fr(v / T, 0) + 'T' }); plot.redraw = drawAll; plot.frame();
  const xs = Array.from({ length: 200 }, (_, i) => (i / 199) * tmax), mu = xs.map((x) => N.remaining(N0, x, T)), sd = mu.map((m) => Math.sqrt(m * (1 - m / N0)));
  if (!logy) { const { ctx } = plot.holder; ctx.save(); ctx.fillStyle = 'rgba(201,168,100,.3)'; ctx.beginPath(); xs.forEach((x, i) => { const X = plot.X(x), Y = plot.Y(mu[i] + sd[i]); i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); for (let i = xs.length - 1; i >= 0; i--) ctx.lineTo(plot.X(xs[i]), plot.Y(Math.max(0, mu[i] - sd[i]))); ctx.fill(); ctx.restore(); }
  plot.line(xs, mu, { color: PAL.navy, dash: [6, 4], width: 1.8 }); plot.line(hist.map((p) => p[0]), hist.map((p) => Math.max(p[1], logy ? 0.5 : 0)), { color: PAL.burg, width: 2.4 }); plot.endClip();
  // histogramme du nombre de désintégrations par pas vs Poisson
  const bins = {}; dtN.forEach((k) => { bins[k] = (bins[k] || 0) + 1; }); const ks = Object.keys(bins).map(Number), kmax = Math.max(8, ...(ks.length ? ks : [8]), 0) + 2;
  plotH.setup({ xlim: [-0.5, kmax + 0.5], ylim: [0, Math.max(5, ...Object.values(bins), 5) * 1.15], xlabel: 'nombre de désintégrations pendant un même intervalle', ylabel: 'occurrences', yfmt: (v) => fr(v, 0) }); plotH.redraw = drawAll; plotH.frame();
  plotH.bars(ks, ks.map((k) => bins[k]), 0.8, { color: PAL.teal, alpha: 0.75 }); plotH.endClip();
  drawGrid(); const last = hist[hist.length - 1], p = N.remaining(N0, t, T);
  C.setReadout('r', { t: fr(t, 1) + ' s = ' + fr(t / T, 2) + ' T', n: String(last[1]), p: fr(p, 1), e: p > 0 ? fr((100 * (last[1] - p)) / p, 1) + ' %' : '—', d: String(dtN[dtN.length - 1] ?? '—') });
}
let acc = 0; const DT = 0.1;
(function loopF() { requestAnimationFrame(loopF); if (!running) return; acc += C.values.speed * 0.05; while (acc >= DT && t < 6 * C.values.T) { acc -= DT; step(DT); } drawAll(); })();
C.onChange((id) => { if (id === 'logy') drawAll(); else reset(); });
reset();
