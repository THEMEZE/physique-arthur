import { appShell, Plot, fitCanvas, el, legend, fr, sci, PAL, readHash, loop } from '../lib/ui.js';
import { Rng } from '../phys/rng.js';
import * as F from '../phys/photo.js';
import { wavelengthRGB } from '../phys/planck.js';
import { e as QE } from '../phys/consts.js';

const { stage, panel, controls: C } = appShell({ titre: 'L’effet photoélectrique', eyebrow: 'Laboratoire', badge: 'sim', badgeText: 'simulation statistique + modèles' });
const cvTube = el('canvas', { class: 'dark' }), cvPlot = el('canvas');
const tabs = el('div', { class: 'tabs' }, [['iv', 'Courant et tension'], ['mil', 'Énergie max et fréquence'], ['int', 'Courant et intensité']].map(([k, l]) => el('button', { 'data-k': k, onclick: () => { tab = k; [...tabs.children].forEach((b) => b.classList.toggle('on', b.dataset.k === k)); draw(); } }, l)));
tabs.children[0].classList.add('on');
const leg = legend([['quantique (photons, Einstein 1905)', PAL.burg], ['onde classique (prédiction)', PAL.navy, true], ['mesures simulées', PAL.teal]]);
stage.append(cvTube, tabs, leg, cvPlot);
const plot = new Plot(cvPlot, { aspect: 0.5 });
const hT = fitCanvas(cvTube, 0.28, () => {});
let rng = new Rng(), tab = 'iv', photons = [], elecs = [], meas = [], counts = { ph: 0, em: 0, col: 0 };

C.section('Surface éclairée')
  .select({ id: 'mat', label: 'Métal', options: F.MATERIALS.map((m) => ({ value: m.id, label: `${m.nom} (φ ≈ ${String(m.phi).replace('.', ',')} eV)` })), value: 'Zn' })
  .section('Lumière')
  .slider({ id: 'nm', label: 'Longueur d’onde (↔ fréquence)', min: 150, max: 800, value: 400, unit: 'nm', fmt: (v) => fr(v, 0) })
  .slider({ id: 'I', label: 'Intensité (unités relatives)', min: 0.2, max: 10, value: 1, log: true, fmt: (v) => fr(v, 1) })
  .section('Collecteur')
  .slider({ id: 'V', label: 'Tension retardatrice', min: 0, max: 6, step: 0.05, value: 0, unit: 'V', fmt: (v) => fr(v, 2) })
  .toggle({ id: 'cl', label: 'Montrer la prédiction classique', value: true })
  .buttons([{ label: 'Balayage de mesures', title: 'Mesures simulées avec bruit', onclick: () => { measure(); } }, { label: 'Effacer', onclick: () => { meas = []; draw(); } }])
  .section('Lecture')
  .readout('r', [['Énergie d’un photon hf', 'E'], ['Travail d’extraction φ', 'phi'], ['Seuil f₀ = φ/h', 'f0'], ['Énergie cinétique max', 'K'], ['Potentiel d’arrêt V₀', 'V0'], ['Délai prévu (onde) / observé', 'delay']])
  .note('<b>Observations (Lenard, Millikan)</b> : pas d’émission sous la fréquence seuil, <b>quelle que soit l’intensité</b> ; au-dessus, l’énergie max ne dépend que de la fréquence ; le courant est proportionnel à l’intensité ; émission quasi instantanée.')
  .note('Animation illustrative : on n’affiche qu’une fraction des photons et on exagère le rendement (≈ 1 %) pour que les électrons soient visibles. Les courbes, elles, suivent le modèle d’Einstein.', 'warn');

const mat = () => F.MATERIALS.find((m) => m.id === C.values.mat);
const fHz = () => F.freqFromNm(C.values.nm);
function lightColor(nm) { return nm < 380 ? 'rgb(150,110,230)' : `rgb(${wavelengthRGB(nm).join(',')})`; }
function measure() {
  const m = mat(); meas = [];
  if (tab === 'iv') for (let v = 0; v <= 6.001; v += 0.25) { const V0 = F.stoppingPotential(fHz(), m.phi), exp = C.values.I * F.retardFraction(v, V0) * (V0 > 0 ? 1 : 0); meas.push([v, Math.max(0, exp + Math.sqrt(exp * 0.8 + 0.01) * rng.normal() * 0.3)]); }
  if (tab === 'mil') for (let f = 3e14; f <= 2.1e15; f += 1.2e14) meas.push([f / 1e14, Math.max(0, F.Kmax(f, m.phi) + 0.06 * rng.normal())]);
  if (tab === 'int') for (const i of [0.2, 0.4, 0.7, 1, 1.5, 2.2, 3.3, 5, 7, 10]) { const y = F.Kmax(fHz(), m.phi) > 0 ? i : 0; meas.push([i, Math.max(0, y * (1 + 0.04 * rng.normal()))]); }
  draw();
}
function draw() {
  const m = mat(), f = fHz(), V0 = F.stoppingPotential(f, m.phi), I = C.values.I, cl = C.values.cl;
  plot.redraw = draw;
  if (tab === 'iv') {
    plot.setup({ xlim: [0, 6], ylim: [0, 11], xlabel: 'tension retardatrice (V)', ylabel: 'courant (unités relatives)', xticks: [0, 1, 2, 3, 4, 5, 6] }); plot.frame();
    for (const i of [1, 2, 4]) { if (V0 > 0) plot.fn((v) => i * F.retardFraction(v, V0), { color: PAL.burg, width: 1.2, alpha: i === I ? 1 : 0.35, n: 300 }); }
    if (V0 > 0) plot.fn((v) => I * F.retardFraction(v, V0), { color: PAL.burg, width: 2.6 });
    if (cl) { const Vc = (i) => 1.5 * i * (V0 > 0 ? Math.max(V0, 0.5) : 1.2); for (const i of [1, 2, 4]) plot.fn((v) => (v < Vc(i) ? i * Math.pow(1 - v / Vc(i), 2) : 0), { color: PAL.navy, width: 1.2, dash: [6, 4], alpha: 0.7, n: 300 }); plot.text(plot.X(0.15), plot.Y(10.4), 'classique : V₀ croît avec l’intensité, même sous le seuil', { color: PAL.navy, size: 11 }); }
    plot.points(meas.map((p) => p[0]), meas.map((p) => p[1]), { color: PAL.teal, r: 3.4 });
    if (V0 > 0) plot.vline(V0, { color: PAL.gold, label: `V₀ = ${fr(V0, 2)} V` }); else plot.text(plot.X(2), plot.Y(5), 'sous le seuil : aucun électron', { color: PAL.burg, size: 14 });
  } else if (tab === 'mil') {
    plot.setup({ xlim: [3, 21], ylim: [0, 5.2], xlabel: 'fréquence (10¹⁴ Hz)', ylabel: 'énergie cinétique max (eV)', xticks: [3, 6, 9, 12, 15, 18, 21] }); plot.frame();
    plot.fn((x) => F.Kmax(x * 1e14, m.phi), { color: PAL.burg, width: 2.6 });
    plot.vline(F.thresholdFreq(m.phi) / 1e14, { color: PAL.gold, label: `f₀ = ${fr(F.thresholdFreq(m.phi) / 1e14, 1)}×10¹⁴ Hz` });
    if (cl) { plot.hline(1.2 * I, { color: PAL.navy, label: 'classique : ne dépend pas de f, croît avec l’intensité' }); }
    plot.points(meas.map((p) => p[0]), meas.map((p) => p[1]), { color: PAL.teal, r: 3.4 });
    plot.vline(f / 1e14, { color: PAL.ink3, dash: [2, 3], label: 'lumière actuelle' });
  } else {
    plot.setup({ xlim: [0, 10], ylim: [0, 11], xlabel: 'intensité (unités relatives)', ylabel: 'électrons émis (unités relatives)', xticks: [0, 2, 4, 6, 8, 10] }); plot.frame();
    if (V0 > 0) plot.fn((x) => x, { color: PAL.burg, width: 2.6 }); else plot.text(plot.X(2.6), plot.Y(5), 'Sous le seuil : rien, même avec une forte intensité', { color: PAL.burg, size: 13 });
    if (cl) plot.fn((x) => x, { color: PAL.navy, width: 1.6, dash: [6, 4] });
    plot.points(meas.map((p) => p[0]), meas.map((p) => p[1]), { color: PAL.teal, r: 3.4 });
    plot.vline(I, { color: PAL.ink3, dash: [2, 3], label: 'intensité actuelle' });
  }
  plot.endClip();
  const Ep = F.photonEnergyEV(f);
  C.setReadout('r', { E: fr(Ep, 2) + ' eV', phi: fr(m.phi, 2) + ' eV', f0: `${fr(F.thresholdFreq(m.phi) / 1e14, 2)}×10¹⁴ Hz (${fr(F.nmFromFreq(F.thresholdFreq(m.phi)), 0)} nm)`, K: fr(F.Kmax(f, m.phi), 2) + ' eV', V0: fr(V0, 2) + ' V', delay: Ep >= m.phi ? '≈ s à h / < 1 ns' : 'jamais émis (classique : ' + sci(F.classicalDelay(m.phi, 1e-3 * I), 1) + ' s à 1 mW/m²)' });
}
// ----- Animation du tube -----
function frame(dt) {
  const { ctx, w, h } = hT, m = mat(), f = fHz(), I = C.values.I, V = C.values.V, col = lightColor(C.values.nm), x0 = w * 0.22, x1 = w * 0.8;
  ctx.clearRect(0, 0, w, h); ctx.fillStyle = '#0f1628'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#2a334f'; ctx.fillRect(x0 - 26, h * 0.12, 18, h * 0.76); ctx.fillStyle = '#b8a77a'; ctx.fillRect(x0 - 10, h * 0.12, 8, h * 0.76);   // métal (plaque)
  ctx.fillStyle = '#2a334f'; ctx.fillRect(x1, h * 0.12, 18, h * 0.76);
  ctx.fillStyle = V > 0 ? '#8c9ccc' : '#6a7699'; ctx.font = '11px system-ui'; ctx.fillText(V > 0 ? `collecteur − ${fr(V, 1)} V` : 'collecteur', x1 - 20, h - 8); ctx.fillText(m.nom, x0 - 40, 32);
  const spawn = I * 9 * dt; let nSp = Math.floor(spawn) + (rng.next() < spawn % 1 ? 1 : 0);
  for (let i = 0; i < nSp; i++) photons.push({ x: -10, y: h * (0.15 + 0.7 * rng.next()), vx: w * 0.55 });
  const Ep = F.photonEnergyEV(f), emits = Ep > m.phi;
  for (const p of photons) { p.x += p.vx * dt; }
  photons = photons.filter((p) => { if (p.x >= x0 - 4) { counts.ph++; if (emits && rng.next() < 0.28) { const K = F.sampleK(f, m.phi, rng), ang = (rng.next() - 0.5) * 1.6; elecs.push({ x: x0 - 2, y: p.y, vx: Math.cos(ang) * (60 + 40 * Math.sqrt(K)) * 3.2, vy: Math.sin(ang) * (60 + 40 * Math.sqrt(K)) * 2, K, back: false }); counts.em++; } return false; } return true; });
  for (const el_ of elecs) {
    el_.x += el_.vx * dt; el_.y += el_.vy * dt;
    const Vq = V;                                                   // le champ retardateur freine selon la tension : décélération ∝ V
    if (!el_.back) { el_.vx -= (Vq * 520 / Math.max(0.3, 1)) * dt * 0.9; if (el_.K < Vq * 0.999 && el_.vx < 0) el_.back = true; }
    if (el_.y < h * 0.12 || el_.y > h * 0.88) el_.vy *= -1;
  }
  elecs = elecs.filter((q) => { if (q.x >= x1) { counts.col++; return false; } return q.x > x0 - 12 && q.x < w; });
  ctx.fillStyle = col; for (const p of photons) { ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 14, p.y); ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.stroke(); ctx.beginPath(); ctx.arc(p.x, p.y, 2.6, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1; ctx.fillStyle = '#9fd3ff'; for (const q of elecs) { ctx.beginPath(); ctx.arc(q.x, q.y, 3, 0, 7); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillText(`photons : ${counts.ph}   électrons émis : ${counts.em}   atteignant le collecteur : ${counts.col}`, 10, 16);
  ctx.fillText(emits ? `hf = ${fr(Ep, 2)} eV > φ : émission possible` : `hf = ${fr(Ep, 2)} eV < φ = ${fr(m.phi, 2)} eV : AUCUNE émission`, 10, h - 8 - 0);
}
C.onChange((id) => { if (id !== 'V' && id !== 'cl') meas = []; counts = { ph: 0, em: 0, col: 0 }; if (id === 'nm' || id === 'mat' || id === 'I') { photons = []; elecs = []; } draw(); });
const h0 = readHash(); if (h0.mat) C.set('mat', h0.mat, true); if (h0.nm) C.set('nm', +h0.nm, true); if (h0.I) C.set('I', +h0.I, true);
draw(); loop((dt) => { frame(dt); });
