import { appShell, Plot, fitCanvas, el, fr, sci, PAL, readHash } from '../lib/ui.js';
import * as U from '../phys/unification.js';
const { stage, panel, controls: C } = appShell({ titre: 'Au-delà du modèle standard : unification, Planck, cordes', eyebrow: 'Laboratoire', badge: 'concept', badgeText: 'hypothèses non confirmées — calcul à une boucle' });
let tab = 'couplages';
const tabs = el('div', { class: 'tabs' }, [['couplages', '1 · Les trois couplages'], ['echelles', '2 · Jusqu’à l’échelle de Planck']].map(([k, l]) => el('button', { 'data-k': k, onclick: () => setTab(k) }, l)));
const cv = el('canvas'), note = el('div', { class: 'note', style: 'font-size:.88rem' }); stage.append(tabs, cv, note);
const plot = new Plot(cv, { aspect: 0.55 });
C.section('1 · Couplages').toggle({ id: 'sm', label: 'Modèle standard seul', value: true }).toggle({ id: 'susy', label: 'Avec supersymétrie (hypothèse)', value: true }).slider({ id: 'lmu', label: 'Échelle d’énergie μ (log₁₀ en GeV)', min: 2, max: 19, step: 0.05, value: 16, fmt: (v) => '10^' + fr(v, 2) })
  .section('2 · Échelles').slider({ id: 'lE', label: 'Énergie des collisions (log₁₀ en GeV)', min: -1, max: 19.2, step: 0.05, value: 4.15, fmt: (v) => '10^' + fr(v, 2) })
  .section('Lecture').readout('r', [['Information', 'a'], ['Valeur', 'b'], ['Complément', 'c']]);
function setTab(k) { tab = k; [...tabs.children].forEach((b) => b.classList.toggle('on', b.dataset.k === k)); draw(); }
const COL = [PAL.navy, PAL.teal, PAL.burg], NAMES = ['1/α₁ (électromagnétique, U(1))', '1/α₂ (faible, SU(2))', '1/α₃ (forte, SU(3))'];
function drawCouplages() {
  plot.setup({ xlim: [2, 19], ylim: [0, 65], xlabel: 'log₁₀ de l’énergie μ (GeV)', ylabel: 'inverse du couplage 1/α' }); plot.redraw = draw; plot.frame();
  const xs = Array.from({ length: 120 }, (_, i) => 2 + (17 * i) / 119);
  for (const model of ['sm', 'susy']) if (C.values[model]) for (let i = 0; i < 3; i++) plot.line(xs, xs.map((x) => U.alphaInv(i, 10 ** x, model)), { color: COL[i], width: model === 'susy' ? 2.6 : 1.6, dash: model === 'sm' ? [6, 4] : [] });
  const mu = 10 ** C.values.lmu; plot.vline(C.values.lmu, { color: PAL.gold, label: 'μ' });
  if (C.values.susy) { const g = U.crossing(0, 1, 'susy'); plot.points([Math.log10(g.mu)], [g.alphaInv], { color: PAL.gold, r: 7 }); }
  plot.endClip(); const m = C.values.susy ? 'susy' : 'sm', cr = U.crossing(0, 1, m);
  C.setReadout('r', { a: `À μ = ${sci(mu, 2)} GeV (${m === 'susy' ? 'avec' : 'sans'} supersymétrie)`, b: `1/α₁ = ${fr(U.alphaInv(0, mu, m), 1)} · 1/α₂ = ${fr(U.alphaInv(1, mu, m), 1)} · 1/α₃ = ${fr(U.alphaInv(2, mu, m), 1)}`, c: `dispersion relative : ${fr(100 * U.spread(mu, m), 1)} % ; α₁ = α₂ à ${sci(cr.mu, 2)} GeV` });
  note.innerHTML = 'Les « constantes » de couplage <b>varient avec l’énergie</b> (effet mesuré, par exemple pour la force forte). Mesurées à l’énergie du Z (91 GeV) puis extrapolées, les trois droites <b>se rapprochent</b> vers 10<sup>13</sup>–10<sup>16</sup> GeV. <b>Sans supersymétrie</b> (tirets) elles ne se coupent pas exactement en un point ; <b>avec</b> (traits pleins) elles se coupent presque au même point, vers <b>2×10<sup>16</sup> GeV</b> : un indice en faveur d’une <b>grande unification</b>. <b>Mais</b> : le LHC n’a trouvé aucun partenaire supersymétrique à ce jour, et le calcul à une boucle est approché ; ce n’est ni une preuve ni une prédiction confirmée.';
}
function drawEchelles(ctx, w, h) {
  const E = 10 ** C.values.lE, lam = 1.97327e-16 / E, lo = -36, hi = 8, X = (l) => 30 + ((l - lo) / (hi - lo)) * (w - 60), y = h * 0.5;
  ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(30, y); ctx.lineTo(w - 30, y); ctx.stroke();
  const marks = [[-35.8, 'Planck 1,6×10⁻³⁵ m (cordes ?)', -1], [-19.85, 'LHC ≈ 10⁻²⁰ m', -1], [-17.7, 'W, Z 10⁻¹⁸ m', 2], [-15, 'proton 10⁻¹⁵ m', 1], [-10, 'atome 10⁻¹⁰ m', -1], [0, 'homme 1 m', 1], [7.1, 'Terre 10⁷ m', -1]];
  ctx.font = '11px system-ui'; marks.forEach(([l, t, s]) => { ctx.strokeStyle = PAL.ink3; ctx.beginPath(); ctx.moveTo(X(l), y - 8); ctx.lineTo(X(l), y + 8); ctx.stroke(); ctx.fillStyle = PAL.ink2; ctx.textAlign = l < -30 ? 'left' : 'center'; ctx.fillText(t, X(l) + (l < -30 ? -2 : 0), y + (s === 2 ? 46 : s > 0 ? -22 : 28)); });
  const px = X(Math.log10(lam)); ctx.fillStyle = PAL.burg; ctx.beginPath(); ctx.moveTo(px, y - 4); ctx.lineTo(px - 8, y - 22); ctx.lineTo(px + 8, y - 22); ctx.fill(); ctx.fillStyle = PAL.ink; ctx.font = '13px system-ui'; ctx.textAlign = 'center'; ctx.fillText(`longueur d’onde sondée : ${sci(lam, 2)} m`, Math.min(Math.max(px, 150), w - 150), y - 70);
  ctx.fillStyle = PAL.ink2; ctx.font = '12px system-ui'; ctx.fillText(`Planck : ℓ_P = ${sci(U.planckLength, 3)} m · t_P = ${sci(U.planckTime, 3)} s · E_P = ${sci(U.planckEnergyGeV, 3)} GeV`, w / 2, h - 18);
  C.setReadout('r', { a: 'Énergie des collisions', b: sci(E, 2) + ' GeV → on sonde λ = ħc/E ≈ ' + sci(lam, 2) + ' m', c: `le LHC (≈ 1,4×10⁴ GeV) est à ${fr(Math.log10(1.22e19 / 1.4e4), 0)} ordres de grandeur de l’énergie de Planck` });
  note.innerHTML = 'La <b>gravité quantique</b> importerait à l’<b>échelle de Planck</b> : ℓ<sub>P</sub> = √(ħG/c³) ≈ 1,6×10⁻³⁵ m, E<sub>P</sub> ≈ 1,2×10¹⁹ GeV, soit <b>15 ordres de grandeur</b> au-dessus de ce que le LHC atteint : aucune expérience de collision ne s’en approche. Les théories candidates (<b>cordes</b>, <b>gravité quantique à boucles</b>…) sont donc <b>non testées</b> ; leurs prédictions éventuelles portent sur l’Univers primordial, les trous noirs (entropie de Bekenstein–Hawking) ou de minuscules écarts à la relativité.';
}
function draw() { const ctx = cv.getContext('2d'); if (tab === 'couplages') { cv.style.display = ''; drawCouplages(); } else { plot.setup({ xlim: [0, 1], ylim: [0, 1], xlabel: '', ylabel: '' }); const c = plot.holder.ctx; c.clearRect(0, 0, plot.holder.w, plot.holder.h); drawEchelles(c, plot.holder.w, plot.holder.h); } }
C.onChange(draw); setTab(readHash().tab || 'couplages');
