import { appShell, Plot, fitCanvas, el, fr, sci, PAL, loop } from '../lib/ui.js';
import { Rng } from '../phys/rng.js';
import * as E from '../phys/entropy.js';
const { stage, panel, controls: C } = appShell({ titre: 'Entropie : compter les façons de réaliser un état', eyebrow: 'Laboratoire', badge: 'sim' });
let tab = 'gaz';
const tabs = el('div', { class: 'tabs' }, [['gaz', '1 · Détente d’un gaz'], ['solides', '2 · Deux solides en contact'], ['bh', '3 · Trou noir']].map(([k, l]) => el('button', { 'data-k': k, onclick: () => setTab(k) }, l)));
const cv = el('canvas'), cvP = el('canvas'), note = el('div', { class: 'note', style: 'font-size:.88rem' }); stage.append(tabs, cv, cvP, note);
const hv = fitCanvas(cv, 0.42, () => draw()), plot = new Plot(cvP, { aspect: 0.32 });
const frac = (x) => x - Math.floor(x);
let rng = new Rng(), parts = [], hist = [], solid = null, t = 0;
C.section('Gaz').slider({ id: 'N', label: 'Nombre de particules', min: 2, max: 400, value: 40, step: 1, fmt: (v) => fr(v, 0) }).slider({ id: 'speed', label: 'Vitesse', min: 1, max: 40, value: 8, fmt: (v) => fr(v, 0) }).buttons([{ label: 'Tout à gauche, retirer la cloison', primary: true, onclick: () => resetGas() }])
  .section('Solides d’Einstein').slider({ id: 'NA', label: 'Oscillateurs du solide A', min: 5, max: 200, value: 30, step: 1, fmt: (v) => fr(v, 0) }).slider({ id: 'NB', label: 'Oscillateurs du solide B', min: 5, max: 200, value: 60, step: 1, fmt: (v) => fr(v, 0) }).slider({ id: 'q', label: 'Quanta d’énergie au total', min: 10, max: 300, value: 90, step: 1, fmt: (v) => fr(v, 0) }).buttons([{ label: 'A reçoit toute l’énergie, puis contact', onclick: () => resetSolid() }])
  .section('Trou noir').slider({ id: 'M', label: 'Masse (en masses solaires)', min: 0.1, max: 1e7, value: 1, log: true, fmt: (v) => sci(v, 2) })
  .section('Lecture').readout('r', [['Information', 'a'], ['Valeur', 'b'], ['Complément', 'c']]);
function setTab(k) { tab = k; [...tabs.children].forEach((b) => b.classList.toggle('on', b.dataset.k === k)); if (k === 'gaz') resetGas(); if (k === 'solides') resetSolid(); draw(); }
function resetGas() { const N = Math.round(C.values.N); parts = Array.from({ length: N }, () => ({ x: rng.next() * 0.5, y: rng.next(), vx: rng.normal() * 0.5, vy: rng.normal() * 0.5 })); hist = []; t = 0; }
function resetSolid() { const NA = Math.round(C.values.NA), NB = Math.round(C.values.NB), q = Math.round(C.values.q); solid = { NA, NB, q, qa: q }; }
function stepGas(dt) { for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; if (p.x < 0 || p.x > 1) { p.vx *= -1; p.x = Math.max(0, Math.min(1, p.x)); } if (p.y < 0 || p.y > 1) { p.vy *= -1; p.y = Math.max(0, Math.min(1, p.y)); } } t += dt; if (!hist.length || t - hist[hist.length - 1][0] > 0.05) { hist.push([t, parts.filter((p) => p.x < 0.5).length]); if (hist.length > 600) hist.shift(); } }
function stepSolid(n) { for (let k = 0; k < n; k++) { const donor = rng.next() * solid.q < solid.qa ? 'A' : 'B', recv = rng.next() < solid.NA / (solid.NA + solid.NB) ? 'A' : 'B'; if (donor === 'A' && recv === 'B') solid.qa--; if (donor === 'B' && recv === 'A') solid.qa++; solid.qa = Math.max(0, Math.min(solid.q, solid.qa)); } }
function drawGas(ctx, w, h) {
  const N = parts.length, nl = parts.filter((p) => p.x < 0.5).length, W = Math.min(w - 40, 520), H = h - 30, x0 = 20;
  ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2; ctx.strokeRect(x0, 10, W, H); ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(x0 + W / 2, 10); ctx.lineTo(x0 + W / 2, 10 + H); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = PAL.burg; for (const p of parts) { ctx.beginPath(); ctx.arc(x0 + p.x * W, 10 + p.y * H, 3.2, 0, 7); ctx.fill(); }
  const S = E.macroEntropy(N, nl), Smax = E.macroEntropy(N, Math.floor(N / 2)), pAll = E.probAllOneSide(N);
  ctx.fillStyle = PAL.ink; ctx.font = '13px system-ui'; ctx.textAlign = 'left'; ctx.fillText(`À gauche : ${nl} / ${N}`, x0 + W + 18, 40); ctx.fillText(`S = k·ln Ω = ${fr(S, 1)} k`, x0 + W + 18, 66); ctx.fillText(`S max (moitié-moitié) = ${fr(Smax, 1)} k`, x0 + W + 18, 92); ctx.fillStyle = PAL.ink2; ctx.fillText('Ω = nombre de façons de placer', x0 + W + 18, 124); ctx.fillText('les particules avec ce nombre à gauche', x0 + W + 18, 142);
  plot.setup({ xlim: [0, Math.max(10, t)], ylim: [0, N], xlabel: 'temps', ylabel: 'particules dans la moitié gauche', yfmt: (v) => fr(v, 0) }); plot.redraw = draw; plot.frame(); plot.hline(N / 2, { color: PAL.navy, label: 'N/2' }); plot.line(hist.map((p) => p[0]), hist.map((p) => p[1]), { color: PAL.burg, width: 2 }); plot.endClip();
  C.setReadout('r', { a: 'Probabilité que tout revienne à gauche', b: sci(pAll, 2), c: N <= 12 ? 'visible en quelques essais' : N < 60 ? 'quasi jamais en pratique' : 'jamais dans l’âge de l’Univers' });
  note.innerHTML = 'Rien n’<b>interdit</b> aux particules de revenir toutes à gauche : les lois du mouvement sont réversibles. Mais pour N grand, il y a des milliards de fois <b>plus de façons</b> d’avoir environ moitié-moitié : le système « évolue » vers l’état le plus probable. <b>L’entropie S = k ln Ω</b> mesure ce nombre de façons. Avec N = 10 on voit des retours ; avec N = 400, la probabilité est 2<sup>−399</sup>.';
}
function drawSolid(ctx, w, h) {
  const { NA, NB, q, qa } = solid, r = E.twoSolids(NA, NB, q), TA = qa > 0 ? E.einsteinT(NA, qa) : 0, TB = q - qa > 0 ? E.einsteinT(NB, q - qa) : 0, bw = w * 0.3, y0 = h * 0.25;
  for (const [x, lab, n, qq, col] of [[w * 0.1, 'A', NA, qa, PAL.burg], [w * 0.6, 'B', NB, q - qa, PAL.navy]]) { ctx.fillStyle = col; ctx.globalAlpha = 0.15; ctx.fillRect(x, y0, bw, h * 0.5); ctx.globalAlpha = 1; ctx.strokeStyle = col; ctx.strokeRect(x, y0, bw, h * 0.5); ctx.fillStyle = col;
    for (let k = 0; k < Math.min(qq, 160); k++) { ctx.beginPath(); ctx.arc(x + 8 + frac(Math.sin(k * 12.9898 + (lab === 'A' ? 1 : 7)) * 43758.5453) * (bw - 16), y0 + 8 + frac(Math.sin(k * 78.233 + 3) * 12345.678) * (h * 0.5 - 16), 3, 0, 7); ctx.fill(); }
    ctx.fillStyle = PAL.ink; ctx.font = '13px system-ui'; ctx.textAlign = 'center'; ctx.fillText(`Solide ${lab} : ${n} oscillateurs, ${qq} quanta`, x + bw / 2, y0 - 8); ctx.fillText(`T ≈ ${fr(lab === 'A' ? TA : TB, 2)} ε/k`, x + bw / 2, y0 + h * 0.5 + 20); }
  ctx.fillStyle = PAL.gold; ctx.fillRect(w * 0.1 + bw + 10, h * 0.45, w * 0.5 - bw - 20, 6); ctx.fillStyle = PAL.ink2; ctx.fillText('contact thermique : les quanta passent de A à B', w * 0.5, h * 0.42);
  plot.setup({ xlim: [0, q], ylim: [0, Math.max(...r.p) * 1.2], xlabel: 'quanta dans A', ylabel: 'probabilité de la répartition', yfmt: () => '' }); plot.redraw = draw; plot.frame(); const xs = Array.from({ length: q + 1 }, (_, i) => i); plot.area(xs, r.p, { color: PAL.goldl, alpha: 0.5 }); plot.line(xs, r.p, { color: PAL.burg, width: 2 }); plot.vline(qa, { color: PAL.ink, label: 'état actuel' }); plot.endClip();
  C.setReadout('r', { a: 'Répartition la plus probable', b: `${r.qMostProbable} quanta dans A`, c: `S_total = ${fr(E.lnOmega(NA, qa) + E.lnOmega(NB, q - qa), 1)} k (max ${fr(Math.max(...r.lnW), 1)} k)` });
  note.innerHTML = 'Au début, <b>toute</b> l’énergie est dans A. Les quanta se déplacent au <b>hasard</b>, sans direction privilégiée. Pourtant l’énergie <b>s’écoule</b> de A vers B jusqu’à la répartition qui compte le plus d’arrangements (<b>maximum d’entropie</b>) : les températures sont alors égales. La <b>chaleur va du chaud vers le froid</b> parce que c’est de loin le plus probable.';
}
function drawBH(ctx, w, h) {
  const M = C.values.M * 1.989e30, Rs = E.schwarzschildRadius(M), T = E.hawkingT(M), S = E.bekensteinS(M);
  ctx.fillStyle = '#0f1628'; ctx.fillRect(0, 0, w, h); const rr = 40 + 14 * Math.log10(C.values.M + 1); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(w / 2, h / 2, rr, 0, 7); ctx.fill(); ctx.strokeStyle = '#f5c542'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = '13px system-ui'; ctx.textAlign = 'center'; ctx.fillText(`horizon : R = ${sci(Rs, 3)} m`, w / 2, h / 2 + rr + 24);
  C.setReadout('r', { a: 'Entropie de Bekenstein–Hawking S = A/4', b: sci(S, 3) + ' k', c: `T de Hawking = ${sci(T, 3)} K ; Soleil ordinaire : S ≈ 10⁵⁸ k` });
  plot.setup({ xlim: [-1, 7], ylim: [0, 100], xlabel: 'log₁₀(masse / masse solaire)', ylabel: 'log₁₀(S / k_B)', xticks: [-1, 1, 3, 5, 7] }); plot.redraw = draw; plot.frame(); plot.fn((x) => Math.log10(E.bekensteinS(1.989e30 * 10 ** x)), { color: PAL.burg, width: 2.4, n: 100 }); plot.points([Math.log10(C.values.M)], [Math.log10(S)], { color: PAL.ink, r: 6 }); plot.endClip();
  note.innerHTML = 'Un trou noir de masse M a une entropie <b>proportionnelle à l’aire de son horizon</b> : S = k c³ A / (4 G ħ). Pour une masse solaire, S ≈ 10<sup>77</sup> k, bien plus que celle du Soleil (≈ 10<sup>58</sup> k). Il a aussi une température (<b>Hawking, 1974</b>) : T = ħc³/(8πGMk) ≈ 6×10⁻⁸ K pour un trou noir stellaire. Résultat théorique, jamais observé directement.';
}
function draw() { const { ctx, w, h } = hv; ctx.clearRect(0, 0, w, h); if (tab === 'gaz') drawGas(ctx, w, h); else if (tab === 'solides') { if (!solid) resetSolid(); drawSolid(ctx, w, h); } else drawBH(ctx, w, h); }
C.onChange((id) => { if (id === 'N') resetGas(); if (['NA', 'NB', 'q'].includes(id)) resetSolid(); draw(); });
setTab('gaz');
loop((dt) => { if (tab === 'gaz') stepGas(dt * C.values.speed * 0.05); if (tab === 'solides' && solid) stepSolid(Math.round(C.values.speed / 3) + 1); draw(); });
