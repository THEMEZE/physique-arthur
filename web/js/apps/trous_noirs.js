import { appShell, fitCanvas, el, fr, sci, PAL, loop, readHash } from '../lib/ui.js';
import * as K from '../phys/kerr.js';
const { stage, panel, controls: C } = appShell({ titre: 'Trous noirs : horizon, diagrammes de Penrose, rotation de Kerr', eyebrow: 'Laboratoire', badge: 'concept', badgeText: 'géométrie exacte (G = c = 1) · idéalisations signalées' });
let tab = 'schw', path = null, prog = 0;
const tabs = el('div', { class: 'tabs' }, [['schw', 'Schwarzschild : Kruskal et Penrose'], ['kerr', 'Kerr : horizons et ergorégion'], ['kerrp', 'Kerr : diagramme de Penrose']].map(([k, l]) => el('button', { 'data-k': k, onclick: () => setTab(k) }, l)));
const cv = el('canvas'), note = el('div', { class: 'note', style: 'font-size:.88rem' }); stage.append(tabs, cv, note);
const hv = fitCanvas(cv, 0.52, () => draw());
C.section('Chute libre (Schwarzschild)').slider({ id: 'r0', label: 'Départ au repos à r₀ (en m)', min: 2.5, max: 20, value: 8, step: 0.1, fmt: (v) => fr(v, 1) })
  .toggle({ id: 'rays', label: 'Rayons lumineux et cônes de lumière', value: true }).toggle({ id: 'still', label: 'Observateur resté dehors (r constant)', value: true })
  .buttons([{ label: '↺ Relancer la chute', primary: true, onclick: () => { buildPath(); prog = 0; } }])
  .section('Kerr').slider({ id: 'a', label: 'Rotation a / m', min: 0, max: 0.999, step: 0.001, value: 0.9, fmt: (v) => fr(v, 3) }).toggle({ id: 'ctc', label: 'Colorer la région à courbes fermées de genre temps', value: true })
  .section('Lecture').readout('r', [['Information', 'a'], ['Valeur', 'b'], ['Complément', 'c']]);
function setTab(k) { tab = k; [...tabs.children].forEach((b) => b.classList.toggle('on', b.dataset.k === k)); if (k === 'schw') { buildPath(); prog = 0; } draw(); }
// chute libre radiale depuis le repos (m = 1) : dv/dτ = 1/(E+s), dr/dτ = −s, s = √(E² − f), f = 1 − 2/r ; Kruskal : V = e^{v/4}, U = −F(r)/V
function buildPath() {
  const r0 = C.values.r0, E = Math.sqrt(1 - 2 / r0); let r = r0, v = 0, tau = 0; const pts = [], dt = 0.005, F = (r_) => { const f = 1 - 2 / r_, s = Math.sqrt(Math.max(0, E * E - f)); return [-s, 1 / (E + s)]; };
  for (let i = 0; i < 20000 && r > 0.02; i++) {
    const [a1, b1] = F(r), [a2, b2] = F(r + 0.5 * dt * a1), [a3, b3] = F(r + 0.5 * dt * a2), [a4, b4] = F(r + dt * a3);
    r += (dt / 6) * (a1 + 2 * a2 + 2 * a3 + a4); v += (dt / 6) * (b1 + 2 * b2 + 2 * b3 + b4); tau += dt;
    if (i % 4 === 0) { const Fm = Math.exp(r / 2) * (r / 2 - 1), Vv = Math.exp(v / 4), U = -Fm / Vv; pts.push({ tau, r, T: (U + Vv) / 2, X: (Vv - U) / 2 }); }
  }
  path = pts;
}
function drawKP(ctx, x0, y0, wid, hei, mode) {
  const lim = mode === 'K' ? 3.2 : Math.PI * 1.03, X = (u) => x0 + wid / 2 + (u / lim) * (wid / 2 - 6), Y = (u) => y0 + hei / 2 - (u / lim) * (hei / 2 - 6);
  const tf = (T, Xk) => (mode === 'K' ? { a: Xk, b: T } : (() => { const p = K.penrose(T, Xk); return { a: p.Xhat, b: p.That }; })());
  const poly = (pts, col, wd, dash) => { ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.setLineDash(dash || []); ctx.beginPath(); pts.forEach((q, i) => { const t = tf(q[0], q[1]); i ? ctx.lineTo(X(t.a), Y(t.b)) : ctx.moveTo(X(t.a), Y(t.b)); }); ctx.stroke(); ctx.setLineDash([]); };
  const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
  if (mode === 'P') { ctx.strokeStyle = PAL.goldl; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(X(-Math.PI), Y(0)); ctx.lineTo(X(0), Y(Math.PI)); ctx.lineTo(X(Math.PI), Y(0)); ctx.lineTo(X(0), Y(-Math.PI)); ctx.closePath(); ctx.stroke(); ctx.fillStyle = PAL.gold; ctx.font = '11px system-ui'; ctx.fillText('ℐ⁺', X(1.9), Y(1.5)); ctx.fillText('ℐ⁻', X(1.9), Y(-1.4)); }
  const sing = range(-30, 30, 200).map((x) => [Math.sqrt(1 + x * x), x]); poly(sing, '#a33', 3, [5, 3]); poly(sing.map(([t, x]) => [-t, x]), '#a33', 3, [5, 3]);
  poly([[-30, -30], [30, 30]], PAL.ink, 2.2); poly([[-30, 30], [30, -30]], PAL.ink, 2.2);
  for (const rr of [2.5, 3.5, 5, 8, 14]) { const fac = Math.exp(rr / 4) * Math.sqrt(rr / 2 - 1), c = range(-4, 4, 80).map((s) => [fac * Math.sinh(s), fac * Math.cosh(s)]); poly(c, 'rgba(31,95,107,.55)', 1, [3, 3]); poly(c.map(([t, x]) => [t, -x]), 'rgba(31,95,107,.35)', 1, [3, 3]); }
  for (const tt of [-3, -1.5, -0.6, 0, 0.6, 1.5, 3]) { const c = range(1.0001, 30, 120).map((rr) => { const fac = Math.exp(rr / 4) * Math.sqrt(rr / 2 - 1); return [fac * Math.sinh(tt / 4), fac * Math.cosh(tt / 4)]; }); poly(c, 'rgba(110,36,52,.5)', 1); poly(c.map(([t, x]) => [t, -x]), 'rgba(110,36,52,.3)', 1); }
  ctx.fillStyle = PAL.ink2; ctx.font = '13px system-ui'; ctx.textAlign = 'center'; const lab = (T, Xk, s) => { const t = tf(T, Xk); ctx.fillText(s, X(t.a), Y(t.b)); }; lab(0, 2.2, 'I'); lab(1.6, 0, 'II'); lab(0, -2.2, 'III'); lab(-1.6, 0, 'IV');
  ctx.font = '11px system-ui'; ctx.fillStyle = '#a33'; lab(1.8, 1.4, 'r = 0'); lab(-1.8, 1.4, 'r = 0'); ctx.fillStyle = PAL.ink; lab(0.9, 0.9, 'horizon');
  if (C.values.still) { const rr = C.values.r0, fac = Math.exp(rr / 4) * Math.sqrt(rr / 2 - 1); poly(range(-1.2, 1.2, 60).map((s) => [fac * Math.sinh(s), fac * Math.cosh(s)]), PAL.navy, 2.2); }
  if (path) { const n = Math.min(path.length, Math.floor(prog)); if (n > 1) { poly(path.slice(0, n).map((p) => [p.T, p.X]), PAL.burg, 3.2); const p = path[n - 1], t = tf(p.T, p.X); ctx.fillStyle = PAL.burg; ctx.beginPath(); ctx.arc(X(t.a), Y(t.b), 5, 0, 7); ctx.fill();
    if (C.values.rays) { poly([[p.T - 2.5, p.X + 2.5], [p.T + 2.5, p.X - 2.5]], '#d99a2b', 1.4, [4, 3]); poly([[p.T - 2.5, p.X - 2.5], [p.T + 2.5, p.X + 2.5]], '#d99a2b', 1.4, [4, 3]); const hh = 0.55, c1 = tf(p.T + hh, p.X - hh), c2 = tf(p.T + hh, p.X + hh); ctx.fillStyle = 'rgba(245,197,66,.35)'; ctx.beginPath(); ctx.moveTo(X(t.a), Y(t.b)); ctx.lineTo(X(c1.a), Y(c1.b)); ctx.lineTo(X(c2.a), Y(c2.b)); ctx.fill(); } } }
  ctx.fillStyle = PAL.ink; ctx.font = '12px system-ui'; ctx.textAlign = 'left'; ctx.fillText(mode === 'K' ? 'Coordonnées de Kruskal–Szekeres (T, X)' : 'Diagramme de Penrose (T̂, X̂)', x0 + 6, y0 + 14);
}
function drawSchw(ctx, w, h) {
  const half = w / 2 - 4; for (const [x0, md] of [[0, 'K'], [w / 2 + 4, 'P']]) { ctx.save(); ctx.beginPath(); ctx.rect(x0, 0, half, h); ctx.clip(); drawKP(ctx, x0, 0, half, h, md); ctx.restore(); ctx.strokeStyle = PAL.rule; ctx.strokeRect(x0, 0, half, h); }
  const r0 = C.values.r0, cur = path ? path[Math.min(path.length - 1, Math.floor(prog))] : null;
  C.setReadout('r', { a: 'Temps propre (en m) jusqu’à l’horizon / à r = 0', b: `${fr(K.properTimeToHorizon(1, r0), 2)} / ${fr(K.properTimeToSingularity(1, r0), 2)}`, c: cur ? `maintenant : τ = ${fr(cur.tau, 2)}, r = ${fr(cur.r, 2)} m ${cur.r < 2 ? '— dans l’horizon' : ''}` : '' });
  note.innerHTML = '<b>Ce qu’on lit.</b> Rayons lumineux = droites à 45°. Un observateur qui tombe (rouge) <b>franchit l’horizon sans rien remarquer de spécial</b> en un temps propre fini ; celui resté dehors (bleu) le voit « s’éterniser ». Dans la région II, les cônes de lumière sont inclinés vers le haut : <b>tout futur finit sur la singularité r = 0</b>, qui est un <b>instant</b> (ligne horizontale), pas un lieu où s’arrêter. <b>Précision</b> : les régions III (autre univers) et IV (trou blanc) n’existent que dans l’<b>extension maximale idéale</b> d’un trou noir éternel ; un trou noir formé par effondrement n’a ni III ni IV.';
}
function sheetRT(a, x, z, neg) { const q = x * x + z * z - a * a, r2 = (q + Math.sqrt(q * q + 4 * a * a * z * z)) / 2, r = Math.sqrt(Math.max(r2, 1e-12)) * (neg ? -1 : 1); return { r, th: Math.acos(Math.max(-1, Math.min(1, z / r))) }; }
function drawKerr(ctx, w, h) {
  const m = 1, a = C.values.a, H = K.horizons(m, a), L = 4.2, half = w / 2;
  for (const [sheet, x0, titre] of [[false, 0, 'Côté r > 0 (notre univers)'], [true, half, 'Côté r < 0 (de l’autre côté de l’anneau)']]) {
    const S = 150, img = ctx.createImageData(S, S);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const x = ((i + 0.5) / S * 2 - 1) * L, z = (1 - (j + 0.5) / S * 2) * L, { r, th } = sheetRT(a, Math.abs(x), z, sheet); let col = [250, 247, 240];
      if (!sheet) { if (H && r < H.minus) col = [220, 235, 250]; else if (H && r < H.plus) col = [200, 200, 205]; else if (K.gtt(m, a, r, th) > 0) col = [225, 225, 228]; } else if (C.values.ctc && K.inCTC(m, a, r, th)) col = [250, 220, 90];
      const k = 4 * (j * S + i); img.data[k] = col[0]; img.data[k + 1] = col[1]; img.data[k + 2] = col[2]; img.data[k + 3] = 255; }
    const off = new OffscreenCanvas(S, S); off.getContext('2d').putImageData(img, 0, 0); ctx.imageSmoothingEnabled = false; const sz = Math.min(half - 10, h - 40); ctx.drawImage(off, x0 + (half - sz) / 2, 26, sz, sz);
    const X = (u) => x0 + half / 2 + (u / L) * (sz / 2), Y = (u) => 26 + sz / 2 - (u / L) * (sz / 2);
    ctx.strokeStyle = PAL.ink; ctx.lineWidth = 1; ctx.strokeRect(x0 + (half - sz) / 2, 26, sz, sz); ctx.fillStyle = PAL.ink; ctx.font = '12px system-ui'; ctx.textAlign = 'center'; ctx.fillText(titre, x0 + half / 2, 16);
    const ell = (r, col, wd) => { ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.beginPath(); for (let t = 0; t <= 6.29; t += 0.05) { const px = X(Math.sqrt(r * r + a * a) * Math.cos(t)), py = Y(Math.abs(r) * Math.sin(t)); t ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.closePath(); ctx.stroke(); };
    if (!sheet && H) { ell(H.plus, PAL.ink, 2.6); ell(H.minus, '#2e8b57', 2.2); for (const sg of [1, -1]) { ctx.beginPath(); ctx.strokeStyle = '#999'; ctx.lineWidth = 1.2; for (let t = 0; t <= Math.PI; t += 0.02) { const rr = K.ergoR(m, a, t, +1), px = X(sg * Math.sqrt(rr * rr + a * a) * Math.sin(t)), py = Y(rr * Math.cos(t)); t ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); } }
    ctx.fillStyle = '#d33'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(X(s * a), Y(0), 4.5, 0, 7); ctx.fill(); } ctx.strokeStyle = '#d33'; ctx.setLineDash([2, 2]); ctx.beginPath(); ctx.moveTo(X(-a), Y(0)); ctx.lineTo(X(a), Y(0)); ctx.stroke(); ctx.setLineDash([]);
  }
  C.setReadout('r', { a: `Horizons r₊ = ${fr(H.plus, 3)} m ; r₋ = ${fr(H.minus, 3)} m`, b: `Ergosphère équatoriale r = 2 m ; Ω_H = ${fr(K.Omega_H(m, a), 4)} /m`, c: 'Anneau de singularité : rayon a (points rouges) ; région de Carter : jaune' });
  note.innerHTML = '<b>Lecture.</b> À gauche, notre côté : horizon externe H (noir), horizon interne H<sub>in</sub> (vert), <b>ergorégion</b> en gris clair (on <b>ne peut pas rester immobile</b>, g<sub>tt</sub> > 0) et l’<b>anneau</b> de singularité (points rouges) : on peut le <b>traverser par son centre</b>. À droite, de l’autre côté du disque, r est négatif : pas d’horizon, mais une région jaune où <b>g<sub>φφ</sub> < 0</b> : les cercles autour de l’axe deviennent de genre temps : des <b>courbes fermées de genre temps</b> (Carter, 1968). <b>Réserves</b> : cette région n’est accessible que par l’anneau, derrière un horizon interne <b>instable</b> (inflation de masse) ; aucune machine à remonter le temps n’a été construite ni jugée réaliste.';
}
function drawKerrP(ctx, w, h) {
  const sz = Math.min(w / 5.2, h / 5.2), cx = w / 2, cy = h / 2 + sz * 0.6, P = (i, j) => [cx + i * sz, cy - (j - 1.5) * sz];
  const diamond = (i, j, fill, lab) => { const [x, y] = P(i, j); ctx.fillStyle = fill; ctx.strokeStyle = PAL.ink; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, y - sz); ctx.lineTo(x + sz, y); ctx.lineTo(x, y + sz); ctx.lineTo(x - sz, y); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = PAL.ink; ctx.font = '12px system-ui'; ctx.textAlign = 'center'; ctx.fillText(lab, x, y + 4); };
  const lbl = { '1,0': 'I (notre univers)', '-1,0': 'I′', '1,4': 'I″', '-1,4': 'I‴' };
  for (let j = -2; j <= 5; j++) for (let i = -1; i <= 1; i++) { if ((Math.abs(i) + Math.abs(j)) % 2 === 0) continue; const m4 = ((j % 4) + 4) % 4;
    if (i === 0) diamond(i, j, '#dcdce0', j === -1 ? 'II (trou blanc)' : j === 1 ? 'II (entre H et H_in)' : 'II′'); else if (m4 === 0) diamond(i, j, '#fbf9f3', lbl[`${i},${j}`] || 'I'); else diamond(i, j, '#fbe8b5', 'III  (r < r₋)'); }
  ctx.strokeStyle = '#a0522d'; ctx.lineWidth = 3.4; for (const j of [2, -2]) for (const i of [-1, 1]) { const [x, y] = P(i, j); ctx.beginPath(); ctx.moveTo(x + i * sz, y); ctx.lineTo(x, y - sz); ctx.moveTo(x + i * sz, y); ctx.lineTo(x, y + sz); ctx.stroke(); }
  const path2 = [[1, 0], [0, 1], [-1, 2], [0, 3], [1, 4]].map(([i, j]) => P(i, j)); ctx.strokeStyle = PAL.burg; ctx.lineWidth = 3.4; ctx.beginPath(); path2.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); ctx.fillStyle = PAL.burg; path2.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill(); });
  ctx.fillStyle = '#a0522d'; ctx.font = '11px system-ui'; ctx.textAlign = 'left'; ctx.fillText('r = 0 : anneau (singularité de genre temps, évitable)', 14, h - 30); ctx.fillStyle = PAL.burg; ctx.fillText('chemin possible : traverser H puis H_in, éviter l’anneau, passer dans un autre univers', 14, 20);
  C.setReadout('r', { a: 'Structure', b: 'tour infinie : I → II → III → II′ → I″…', c: 'chaque horizon ne se traverse que dans un seul sens' });
  note.innerHTML = '<b>Schéma simplifié</b> du diagramme de Carter–Penrose de l’extension analytique maximale de Kerr (cf. la figure 1.6c du document <a href="../pdf/annexe_kerr_biblio.pdf">Kerr_biblio</a>). Chaque losange est une région ; les <b>côtés à 45° sont des rayons lumineux</b>, le temps monte. La singularité de Kerr est un <b>anneau</b> de genre temps que l’on peut éviter : on traverse H, puis H<sub>in</sub>, et l’on peut déboucher dans <b>un autre univers</b>, toujours « vers le haut ». <b>Idéalisation</b> : trou noir éternel, vide parfait, stationnaire ; la moindre perturbation rend l’horizon interne instable, et un trou noir d’effondrement ne contient pas ces régions.';
}
function draw() { const { ctx, w, h } = hv; ctx.clearRect(0, 0, w, h); if (tab === 'schw') drawSchw(ctx, w, h); else if (tab === 'kerr') drawKerr(ctx, w, h); else drawKerrP(ctx, w, h); }
C.onChange((id) => { if (id === 'r0') { buildPath(); prog = 0; } draw(); });
setTab(readHash().tab || 'schw');
loop(() => { if (tab === 'schw' && path && prog < path.length) { prog += 1.5; draw(); } });
