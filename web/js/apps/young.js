import { appShell, Plot, fitCanvas, el, legend, fr, sci, PAL, readHash, loop } from '../lib/ui.js';
import { Rng } from '../phys/rng.js';
import * as Y from '../phys/young.js';
import { wavelengthRGB } from '../phys/planck.js';

const { stage, panel, controls: C } = appShell({ titre: 'Fentes de Young : onde, particule, information de chemin', eyebrow: 'Laboratoire', badge: 'sim' });
const cvSetup = el('canvas'), cvScreen = el('canvas', { class: 'dark' }), cvPlot = el('canvas');
stage.append(cvSetup, cvScreen, legend([['somme des amplitudes (quantique)', PAL.burg], ['somme des probabilités (une fente par particule)', PAL.navy, true]]), cvPlot);
const plot = new Plot(cvPlot, { aspect: 0.4 });
const hSetup = fitCanvas(cvSetup, 0.2, () => drawSetup()), hScreen = fitCanvas(cvScreen, 0.17, () => redrawScreen());

let rng = new Rng(), ys = [], hy = [], running = false, N = 0, bins = new Float64Array(140), mode = 'photons';
const PRESETS = {
  photons_deux_fentes: { mode: 'photons', slit1: true, slit2: true, D: 0 },
  une_fente: { mode: 'photons', slit1: true, slit2: false, D: 0 },
  electrons_deux_fentes: { mode: 'electrons', slit1: true, slit2: true, D: 0 },
  electrons_detecteur: { mode: 'electrons', slit1: true, slit2: true, D: 1 },
  detecteur_partiel: { mode: 'photons', slit1: true, slit2: true, D: 0.6 },
};

C.section('Objet envoyé')
  .select({ id: 'mode', label: 'Source', options: [{ value: 'photons', label: 'Lumière (photons, 380–780 nm)' }, { value: 'electrons', label: 'Électrons (accélérés par une tension)' }, { value: 'onde', label: 'Onde classique (intensité continue)' }], value: 'photons' })
  .slider({ id: 'lam', label: 'Longueur d’onde λ', min: 380, max: 780, value: 550, unit: 'nm', fmt: (v) => fr(v, 0) })
  .slider({ id: 'volt', label: 'Tension d’accélération', min: 50, max: 20000, value: 1000, unit: 'V', log: true, fmt: (v) => fr(v, 0) })
  .section('Dispositif')
  .slider({ id: 'd', label: 'Distance entre fentes d', min: 20, max: 400, value: 100, unit: 'µm', fmt: (v) => fr(v, 0) })
  .slider({ id: 'a', label: 'Largeur d’une fente a', min: 5, max: 60, value: 20, unit: 'µm', fmt: (v) => fr(v, 0) })
  .slider({ id: 'L', label: 'Distance à l’écran L', min: 0.5, max: 5, value: 1, unit: 'm', fmt: (v) => fr(v, 2) })
  .toggle({ id: 'slit1', label: 'Fente 1 ouverte', value: true })
  .toggle({ id: 'slit2', label: 'Fente 2 ouverte', value: true })
  .slider({ id: 'D', label: 'Détecteur de chemin (0 : aucun, 1 : parfait)', min: 0, max: 1, step: 0.01, value: 0, fmt: (v) => fr(v, 2) })
  .section('Envoi des particules')
  .slider({ id: 'rate', label: 'Cadence', min: 1, max: 3000, value: 60, unit: 'par s', log: true, fmt: (v) => fr(v, 0) })
  .buttons([{ id: 'play', label: '▶ Lancer', primary: true, onclick: () => setRun(!running) }, { label: '+1', onclick: () => emit(1) }, { label: '+100', onclick: () => emit(100) }])
  .buttons([{ label: 'Effacer l’écran', onclick: () => reset() }, { label: 'Nouveau tirage', title: 'Nouvelle graine aléatoire', onclick: () => { rng = new Rng(); reset(); } }])
  .section('Affichage')
  .toggle({ id: 'theory', label: 'Montrer les courbes théoriques', value: true })
  .select({ id: 'preset', label: 'Scénarios', options: [{ value: '', label: '— choisir —' }, { value: 'photons_deux_fentes', label: 'Photons, deux fentes' }, { value: 'une_fente', label: 'Une seule fente' }, { value: 'electrons_deux_fentes', label: 'Électrons, deux fentes' }, { value: 'electrons_detecteur', label: 'Électrons + détecteur parfait' }, { value: 'detecteur_partiel', label: 'Détecteur partiel' }], value: '' })
  .section('Lecture')
  .readout('r', [['Particules détectées', 'N'], ['Interfrange λL/d', 'fr'], ['1er zéro de diffraction λL/a', 'env'], ['Visibilité des franges V', 'V'], ['Graine', 'seed']])
  .note('Approximation de Fraunhofer (écran lointain). Chaque point est <b>une détection</b> : on ne voit jamais « une moitié de particule ». Le détecteur ne montre pas le chemin ; il en <b>donne une information partielle</b>, et les franges s’estompent selon V² + D² ≤ 1 (limite d’Englert).')
  .note('Simulation statistique : les positions sont tirées indépendamment selon la loi de probabilité du dispositif ; elles diffèrent à chaque lancement.', '');

const params = () => {
  const v = C.values, ele = v.mode === 'electrons';
  const lambda = ele ? Y.deBroglieElectron(v.volt) : v.lam * 1e-9;
  const k = ele ? 1e-6 : 1e-6;                       // µm → m
  return { lambda, d: v.d * k, a: v.a * k, L: v.L, slit1: v.slit1, slit2: v.slit2, V: Y.visibilityMax(v.D) };
};
const range = (p) => 2.2 * Y.envelopeZero(p);
let screen = null, P = null, yMax = 1;
function rebuild() {
  P = params(); yMax = range(P);
  screen = Y.buildScreen(P, yMax, 2400, Y.intensity);
  const rows = { N: String(N), fr: sci(Y.fringeSpacing(P) * 1e3, 3) + ' mm', env: sci(Y.envelopeZero(P) * 1e3, 3) + ' mm', V: fr(P.V, 2), seed: String(rng.seed) };
  if (C.values.mode === 'electrons') { rows.fr = sci(Y.fringeSpacing(P) * 1e6, 3) + ' µm'; rows.env = sci(Y.envelopeZero(P) * 1e6, 3) + ' µm'; }
  C.setReadout('r', rows);
}
function reset() { ys = []; hy = []; N = 0; bins.fill(0); rebuild(); redrawScreen(); drawPlot(); drawSetup(); }
function emit(n) {
  if (!screen?.sampler || C.values.mode === 'onde') return;
  for (let i = 0; i < n; i++) {
    const y = screen.sampler(rng.next());
    ys.push(y); hy.push(rng.next()); N++;
    const b = Math.floor(((y + yMax) / (2 * yMax)) * bins.length); if (b >= 0 && b < bins.length) bins[b]++;
    drawDot(y, hy[hy.length - 1]);
  }
  C.setReadout('r', { ...readRows(), N: String(N) });
  drawPlot();
}
const readRows = () => ({ N: String(N), fr: document.querySelector('#ro_r span:nth-child(4)').textContent, env: document.querySelector('#ro_r span:nth-child(6)').textContent, V: fr(P.V, 2), seed: String(rng.seed) });
function dotColor() { const e = C.values.mode === 'electrons'; return e ? '#bfe6ff' : `rgb(${wavelengthRGB(C.values.lam).join(',')})`; }
function drawDot(y, h) {
  const { ctx, w, h: H } = hScreen, x = ((y + yMax) / (2 * yMax)) * w, yy = 6 + h * (H - 12);
  ctx.fillStyle = dotColor(); ctx.globalAlpha = 0.9; ctx.fillRect(x - 0.8, yy - 0.8, 1.7, 1.7); ctx.globalAlpha = 1;
}
function redrawScreen() {
  const { ctx, w, h } = hScreen; ctx.clearRect(0, 0, w, h);
  if (!screen) return;
  if (C.values.mode === 'onde') {                                       // onde classique : intensité continue
    const col = wavelengthRGB(C.values.lam), imax = Math.max(...screen.I);
    for (let i = 0; i < w; i++) { const y = -yMax + (2 * yMax * i) / (w - 1), t = Y.intensity(y, P) / imax; ctx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${Math.min(1, t)})`; ctx.fillRect(i, 0, 1.5, h); }
  } else for (let i = 0; i < ys.length; i++) drawDot(ys[i], hy[i]);
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.font = '11px system-ui'; ctx.fillText('écran de détection', 8, 14);
}
function drawSetup() {
  const { ctx, w, h } = hSetup; ctx.clearRect(0, 0, w, h);
  const v = C.values, xs = 40, xb = w * 0.42, xe = w - 30, cy = h / 2;
  ctx.strokeStyle = PAL.ink3; ctx.fillStyle = PAL.ink; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(xs, cy, 7, 0, 7); ctx.fillStyle = v.mode === 'electrons' ? PAL.navy : `rgb(${wavelengthRGB(v.lam).join(',')})`; ctx.fill();
  ctx.font = '11px system-ui'; ctx.fillStyle = PAL.ink2; ctx.textAlign = 'left'; ctx.fillText(v.mode === 'electrons' ? 'canon à électrons' : v.mode === 'onde' ? 'source d’onde' : 'source de photons', 6, h - 6);
  const gap = Math.min(30, h * 0.2), sw = 8;
  ctx.fillStyle = PAL.ink;                                                 // mur
  ctx.fillRect(xb, 6, 8, cy - gap - sw / 2 - 6); ctx.fillRect(xb, cy - gap + sw / 2, 8, 2 * gap - sw); ctx.fillRect(xb, cy + gap + sw / 2, 8, h - 6 - cy - gap - sw / 2);
  if (!v.slit1) ctx.fillRect(xb, cy - gap - sw / 2, 8, sw);               // fente 1 bouchée
  if (!v.slit2) ctx.fillRect(xb, cy + gap - sw / 2, 8, sw);
  ctx.strokeStyle = 'rgba(80,86,107,.35)'; ctx.setLineDash([3, 4]);
  for (const [ok, y0] of [[v.slit1, cy - gap], [v.slit2, cy + gap]]) if (ok) for (const dy of [-70, -30, 0, 30, 70]) { ctx.beginPath(); ctx.moveTo(xs, cy); ctx.lineTo(xb, y0); ctx.lineTo(xe, y0 + dy * 1.4); ctx.stroke(); }
  ctx.setLineDash([]); ctx.fillStyle = PAL.ink; ctx.fillRect(xe, 6, 4, h - 12);
  if (v.D > 0) { ctx.fillStyle = PAL.burg; ctx.globalAlpha = 0.25 + 0.75 * v.D; for (const y0 of [cy - gap, cy + gap]) ctx.fillRect(xb + 14, y0 - 6, 14, 12); ctx.globalAlpha = 1; ctx.fillStyle = PAL.burg; ctx.textAlign = 'left'; ctx.fillText('détecteur de chemin', xb + 34, cy + 4); }
  ctx.fillStyle = PAL.ink2; ctx.textAlign = 'center'; ctx.fillText('deux fentes', xb + 4, h - 6); ctx.textAlign = 'right'; ctx.fillText('écran', xe + 4, h - 6);
}
function drawPlot() {
  if (!screen) return;
  plot.holder.ctx; const unit = C.values.mode === 'electrons' ? 1e6 : 1e3, ul = C.values.mode === 'electrons' ? 'µm' : 'mm';
  plot.setup({ xlim: [-yMax * unit, yMax * unit], ylim: [0, 1.15], xlabel: `position sur l’écran (${ul})`, ylabel: 'probabilité relative', yfmt: (v) => fr(v, 1) });
  plot.redraw = drawPlot; plot.frame();
  const th = C.values.theory, imax = Math.max(...screen.I, 1e-12), nb = bins.length, bw = (2 * yMax) / nb;
  const xsB = [], hB = []; let bmax = 0; for (let i = 0; i < nb; i++) bmax = Math.max(bmax, bins[i]);
  const tmax = imax / (screen.tot * screen.dy);   // densité théorique maximale (aire = 1)
  for (let i = 0; i < nb; i++) { xsB.push((-yMax + (i + 0.5) * bw) * unit); hB.push(N ? bins[i] / (N * bw) / tmax : 0); }
  if (C.values.mode !== 'onde' && N > 0) plot.bars(xsB, hB, bw * unit, { color: PAL.teal, alpha: 0.55 });
  if (th || C.values.mode === 'onde') {
    const yv = Array.from(screen.ys, (y) => y * unit), norm = Math.max(...screen.I, 1e-12);
    plot.line(yv, Array.from(screen.I, (v) => v / norm), { color: PAL.burg, width: 2 });
    const add = Array.from(screen.ys, (y) => Y.intensityAdditive(y, P) / norm);
    plot.line(yv, add, { color: PAL.navy, width: 1.6, dash: [6, 4] });
  }
  plot.endClip();
}
function setRun(on) { running = on; document.getElementById('play').textContent = on ? '❚❚ Pause' : '▶ Lancer'; }
function applyMode() {
  const ele = C.values.mode === 'electrons';
  C.outs.lam.input.closest('.ctl').style.display = ele ? 'none' : ''; C.outs.volt.input.closest('.ctl').style.display = ele ? '' : 'none';
  if (ele) { C.setRange('d', 0.1, 2, 0.5); C.setRange('a', 0.02, 0.3, 0.1); C.setRange('L', 0.1, 2, 0.5); C.outs.d.unit = 'µm'; }
  else { C.setRange('d', 20, 400, 100); C.setRange('a', 5, 60, 20); C.setRange('L', 0.5, 5, 1); }
  C.outs.d.f = C.outs.a.f = ele ? (v) => fr(v, 2) : (v) => fr(v, 0);
  ['d', 'a', 'L'].forEach((k) => C.set(k, C.values[k], true));
}
C.onChange((id) => {
  if (id === 'preset') { const p = PRESETS[C.values.preset]; if (!p) return; for (const [k, v] of Object.entries(p)) { C.set(k, v, true); } applyMode(); reset(); return; }
  if (id === 'rate' || id === 'theory') { drawPlot(); return; }
  if (id === 'mode') applyMode();
  reset();
});
applyMode();
const h0 = readHash(); if (h0.s && PRESETS[h0.s]) { C.set('preset', h0.s, true); const p = PRESETS[h0.s]; for (const [k, v] of Object.entries(p)) C.set(k, v, true); applyMode(); }
if (h0.theory === '0') C.set('theory', false, true);
reset();
let acc = 0;
loop((dt) => { if (running) { acc += dt * C.values.rate; const n = Math.floor(acc); acc -= n; if (n) emit(Math.min(n, 400)); } });
