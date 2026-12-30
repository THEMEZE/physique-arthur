import { appShell, Plot, fitCanvas, el, fr, sci, PAL, readHash, loop } from '../lib/ui.js';
import { Rng } from '../phys/rng.js';
import * as H from '../phys/hydrogen.js';
import { wavelengthRGB } from '../phys/planck.js';

const { stage, panel, controls: C } = appShell({ titre: 'L’atome d’hydrogène : niveaux, ondes stationnaires, orbitales', eyebrow: 'Laboratoire', badge: 'sim', badgeText: 'orbitales : tirages exacts selon |ψ|²' });
let tab = 'niveaux';
const tabs = el('div', { class: 'tabs' }, [['niveaux', 'Niveaux et raies'], ['ondes', 'Pourquoi discrets ?'], ['orb', 'Orbitales 3D']].map(([k, l]) => el('button', { 'data-k': k, onclick: () => setTab(k) }, l)));
const cv = el('canvas'), cvR = el('canvas');
const note = el('div', { class: 'note', style: 'margin:.2rem 0' });
stage.append(tabs, cv, note, cvR);
const hv = fitCanvas(cv, 0.6, () => draw());
const plotR = new Plot(cvR, { aspect: 0.3 });
let rng = new Rng(), orbital = null, pts = null, dens = null, yaw = 0.6, pitch = 0.35, auto = true, drag = null, thr = 0;

C.section('Niveaux et raies')
  .select({ id: 'nh', label: 'Niveau de départ n', options: [2, 3, 4, 5, 6].map((n) => ({ value: n, label: 'n = ' + n })), value: 3 })
  .select({ id: 'nl', label: 'Niveau d’arrivée m', options: [1, 2, 3].map((n) => ({ value: n, label: 'm = ' + n })), value: 2 })
  .section('Ondes stationnaires')
  .slider({ id: 'ring', label: 'Circonférence / longueur d’onde', min: 1, max: 5, step: 0.01, value: 2.5, fmt: (v) => fr(v, 2) })
  .slider({ id: 'box', label: 'Énergie dans la boîte (unités de E₁)', min: 0.6, max: 26, step: 0.05, value: 2.2, fmt: (v) => fr(v, 2) })
  .section('Orbitales')
  .select({ id: 'n', label: 'Nombre quantique n', options: [1, 2, 3, 4].map((n) => ({ value: n, label: 'n = ' + n })), value: 2 })
  .select({ id: 'orb', label: 'Orbitale', options: [], value: '' })
  .slider({ id: 'N', label: 'Nombre de mesures de position', min: 200, max: 60000, value: 8000, log: true, fmt: (v) => fr(v, 0) })
  .slider({ id: 'X', label: 'Région contenant X % de la probabilité', min: 10, max: 100, step: 1, value: 100, unit: '%', fmt: (v) => fr(v, 0) })
  .select({ id: 'view', label: 'Vue', options: [{ value: 'cloud', label: 'Nuage de points 3D (glisser pour tourner)' }, { value: 'slice', label: 'Coupe dans le plan xz' }], value: 'cloud' })
  .toggle({ id: 'sign', label: 'Colorer le signe de la fonction d’onde', value: true })
  .toggle({ id: 'auto', label: 'Rotation automatique', value: true })
  .buttons([{ label: 'Nouveau tirage', onclick: () => { rng = new Rng(); build(); } }])
  .readout('r', [['Orbitale', 'o'], ['⟨r⟩ (en a₀)', 'mr'], ['Rayon de Bohr n²a₀', 'bohr']])
  .note('Une orbitale n’est <b>pas</b> une trajectoire : c’est la carte de probabilité de trouver l’électron <b>si on le mesure</b>. Chaque point est le résultat d’une mesure de position ; l’électron n’est pas « ici à l’instant t » avant la mesure.');

function setTab(k) { tab = k; [...tabs.children].forEach((b) => b.classList.toggle('on', b.dataset.k === k)); cvR.style.display = k === 'orb' ? '' : 'none'; draw(); }
function fillOrbitals() {
  const n = +C.values.n, list = H.orbitalsFor(n), s = C.selects.orb; s.innerHTML = '';
  list.forEach((o) => s.append(el('option', { value: o.id }, o.id.replace(/^\d/, (d) => d + ' '))));
  s.value = list.find((o) => o.id === C.values.orb)?.id || list[list.length > 2 ? 1 : 0].id; C.values.orb = s.value;
}
function build() {
  const n = +C.values.n, o = H.orbitalsFor(n).find((q) => q.id === C.values.orb) || H.orbitalsFor(n)[0]; orbital = o;
  const Nmax = 60000; pts = H.sampleOrbital(o, Nmax, rng); dens = new Float32Array(Nmax);
  for (let i = 0; i < Nmax; i++) dens[i] = H.density(o, pts[3 * i], pts[3 * i + 1], pts[3 * i + 2]);
  const sorted = Float32Array.from(dens).sort(); thr = sorted;
  C.setReadout('r', { o: o.id, mr: fr(H.meanR(o.n, o.l), 2), bohr: String(o.n * o.n) });
  plotRad(); draw();
}
function rot(x, y, z) { const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch); const x1 = cy * x + sy * y, y1 = -sy * x + cy * y; return [x1, cp * z + sp * y1, -sp * z + cp * y1]; }   // z vers le haut
function plotRad() {
  const o = orbital, r = H.radial(o.n, o.l); plotR.redraw = plotRad;
  const rm = Math.min(r.rmax, 2.2 * o.n * o.n + 8);
  plotR.setup({ xlim: [0, rm], ylim: [0, Math.max(...r.P) * 1.12], xlabel: 'distance au noyau r (en a₀)', ylabel: 'densité radiale P(r)', yfmt: () => '' }); plotR.frame();
  plotR.area(Array.from(r.rs), Array.from(r.P), { color: PAL.goldl, alpha: 0.35 }); plotR.line(Array.from(r.rs), Array.from(r.P), { color: PAL.burg, width: 2.2 });
  plotR.vline(o.n * o.n, { color: PAL.navy, label: 'orbite de Bohr r = n²a₀' }); plotR.endClip();
}
function drawLevels(ctx, w, h) {
  const nh = +C.values.nh, nl = Math.min(+C.values.nl, nh - 1), eMin = -13.6, x0 = 70, x1 = w * 0.55;
  const Y = (E) => 24 + (h - 60) * (0 - E) / 13.9 * 0 + (24 + (h - 60) * (1 - (E - eMin) / (0 - eMin)) - 24);
  ctx.font = '12px system-ui'; ctx.textBaseline = 'middle';
  for (let n = 1; n <= 7; n++) { const E = H.levelEV(n), y = Y(E); ctx.strokeStyle = n === nh || n === nl ? PAL.burg : PAL.ink; ctx.lineWidth = n === nh || n === nl ? 2.4 : 1.2; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.fillStyle = PAL.ink; ctx.textAlign = 'right'; ctx.fillText(`n = ${n}`, x0 - 8, y); ctx.textAlign = 'left'; if (n <= 5) ctx.fillText(`${fr(E, 2)} eV`, x1 + 8, y); }
  ctx.setLineDash([4, 4]); ctx.strokeStyle = PAL.ink3; ctx.beginPath(); ctx.moveTo(x0, Y(0)); ctx.lineTo(x1, Y(0)); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = PAL.ink2; ctx.fillText('0 eV : électron libre', x1 + 8, Y(0));
  const dE = H.transitionEV(nh, nl), nm = H.transitionNm(nh, nl), col = nm >= 380 && nm <= 780 ? `rgb(${wavelengthRGB(nm).join(',')})` : PAL.navy, xa = x0 + (x1 - x0) * 0.55;
  ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(xa, Y(H.levelEV(nh))); ctx.lineTo(xa, Y(H.levelEV(nl)) - 6); ctx.stroke(); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(xa, Y(H.levelEV(nl))); ctx.lineTo(xa - 6, Y(H.levelEV(nl)) - 10); ctx.lineTo(xa + 6, Y(H.levelEV(nl)) - 10); ctx.fill();
  const yy = (Y(H.levelEV(nh)) + Y(H.levelEV(nl))) / 2; ctx.fillStyle = PAL.ink; ctx.textAlign = 'left'; ctx.font = '13px system-ui';
  ctx.fillText(`photon : ${fr(dE, 2)} eV`, xa + 12, yy - 8); ctx.fillText(`λ = ${fr(nm, 0)} nm (${nm < 380 ? 'ultraviolet' : nm > 780 ? 'infrarouge' : 'visible'})`, xa + 12, yy + 10);
  // spectre
  const sx = w * 0.7, sw = w - sx - 14, sy = 40; ctx.font = '12px system-ui'; ctx.fillStyle = PAL.ink2; ctx.textAlign = 'left'; ctx.fillText('Séries spectrales (λ de 90 à 2000 nm)', sx, 22);
  H.SERIES.forEach((s, i) => { const y0 = sy + i * 70; ctx.fillStyle = '#0f1628'; ctx.fillRect(sx, y0, sw, 30);
    for (let n = s.nLow + 1; n <= 14; n++) { const l = H.transitionNm(n, s.nLow), x = sx + (Math.log(l / 90) / Math.log(2000 / 90)) * sw; ctx.fillStyle = l >= 380 && l <= 780 ? `rgb(${wavelengthRGB(l).join(',')})` : '#c9c3b0'; ctx.fillRect(x - 1, y0, 2, 30); }
    ctx.fillStyle = PAL.ink; ctx.fillText(`${s.nom} (vers n=${s.nLow}) — ${s.domaine}`, sx, y0 + 46); });
  const lx = sx + (Math.log(nm / 90) / Math.log(2000 / 90)) * sw; ctx.strokeStyle = PAL.burg; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(lx, sy - 8); ctx.lineTo(lx, sy + 200); ctx.stroke();
  note.innerHTML = '<b>Fait expérimental</b> : l’hydrogène n’émet que des longueurs d’onde bien précises. <b>Bohr (1913)</b> les retrouve avec des « orbites » de moment cinétique quantifié, mais son modèle échoue pour les atomes à plusieurs électrons, ne dit rien de l’intensité des raies ni des moments cinétiques réels (il prédit L = nħ au lieu de 0 à (n−1)ħ), et traite l’électron comme une bille.';
}
function drawWaves(ctx, w, h) {
  const m = C.values.ring, cx = w * 0.27, cy = h * 0.5, R = Math.min(w * 0.2, h * 0.34), A = R * 0.09;
  ctx.lineWidth = 1; ctx.strokeStyle = PAL.rule; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
  ctx.strokeStyle = PAL.burg; ctx.lineWidth = 2.4; ctx.beginPath();
  for (let i = 0; i <= 720; i++) { const t = (i / 720) * 2 * Math.PI, r = R + A * Math.sin(m * t); const x = cx + r * Math.cos(t), y = cy - r * Math.sin(t); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
  const gap = Math.abs(Math.sin(m * 2 * Math.PI)) * A, ok = Math.abs(m - Math.round(m)) < 0.03;
  ctx.fillStyle = ok ? PAL.teal : PAL.burg; ctx.beginPath(); ctx.arc(cx + R, cy, 4, 0, 7); ctx.fill();
  ctx.fillStyle = PAL.ink; ctx.font = '13px system-ui'; ctx.textAlign = 'center'; ctx.fillText(ok ? `2πr = ${Math.round(m)} λ : l’onde se referme sur elle-même` : 'l’onde ne se raccorde pas : elle se détruirait en tournant', cx, cy + R + 36);
  ctx.fillText('Analogie : anneau de de Broglie', cx, 22);
  const bx = w * 0.56, bw = w * 0.38, by = h * 0.5, E = C.values.box, k = Math.PI * Math.sqrt(E), amp = h * 0.2;
  ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx, by - amp * 1.4); ctx.lineTo(bx, by + amp * 1.4); ctx.moveTo(bx + bw, by - amp * 1.4); ctx.lineTo(bx + bw, by + amp * 1.4); ctx.stroke();
  ctx.strokeStyle = PAL.rule; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + bw, by); ctx.stroke();
  const endv = Math.sin(k), good = Math.abs(endv) < 0.06;
  ctx.strokeStyle = good ? PAL.teal : PAL.burg; ctx.lineWidth = 2.4; ctx.beginPath();
  for (let i = 0; i <= 300; i++) { const x = i / 300, y = by - amp * Math.sin(k * x); i ? ctx.lineTo(bx + bw * x, y) : ctx.moveTo(bx + bw * x, y); } ctx.stroke();
  ctx.fillStyle = good ? PAL.teal : PAL.burg; ctx.beginPath(); ctx.arc(bx + bw, by - amp * endv, 5, 0, 7); ctx.fill();
  ctx.fillStyle = PAL.ink; ctx.textAlign = 'center'; ctx.fillText('Boîte à parois impénétrables : ψ doit s’annuler aux parois', bx + bw / 2, 22);
  ctx.fillText(good ? `E = ${fr(E, 2)} E₁ ≈ n²E₁ avec n = ${Math.round(Math.sqrt(E))} : condition satisfaite` : `ψ(paroi) = ${fr(endv, 2)} ≠ 0 : énergie interdite`, bx + bw / 2, by + amp * 1.9);
  ctx.strokeStyle = PAL.ink3; ctx.setLineDash([3, 3]); for (let n = 1; n <= 5; n++) { const x = bx + bw * 0 + 0; } ctx.setLineDash([]);
  ctx.font = '12px system-ui'; ctx.fillStyle = PAL.ink2; ctx.textAlign = 'left'; ctx.fillText('Niveaux permis : E = 1, 4, 9, 16, 25 (×E₁)', bx, h - 12);
  note.innerHTML = '<b>Idée</b> : la fonction d’onde de l’électron doit être définie, sans saut ni divergence, et compatible avec les conditions du problème (confinement par le noyau, raccordement à elle-même). Seules des énergies particulières le permettent : ce sont les <b>valeurs propres</b>. <b>Limite de l’analogie</b> : ces deux images illustrent la quantification mais ne démontrent pas les niveaux −13,6/n² eV de l’hydrogène, qui viennent de l’équation de Schrödinger avec le potentiel de Coulomb.';
}
function drawOrb(ctx, w, h) {
  if (!pts) return; const N = Math.min(Math.round(C.values.N), pts.length / 3), v = C.values.view, sign = C.values.sign;
  const o = orbital, Rv = 1.15 * (o.n * o.n * 1.8 + 3 * o.n) * 0.62 + 2, cx = w / 2, cy = h / 2, sc = (Math.min(w, h) / 2 - 14) / Rv;
  ctx.fillStyle = '#0f1628'; ctx.fillRect(0, 0, w, h);
  const frac = C.values.X / 100, tval = thr[Math.min(thr.length - 1, Math.floor((1 - frac) * thr.length))];
  if (v === 'slice') {
    const G = 160, cs = Math.min(w, h) - 24, img = ctx.createImageData(G, G), L = Rv; let mx = 0; const vals = new Float32Array(G * G);
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const x = ((i + .5) / G * 2 - 1) * L, z = (1 - (j + .5) / G * 2) * L, d = H.density(o, x, 0, z); vals[j * G + i] = d; if (d > mx) mx = d; }
    for (let k = 0; k < G * G; k++) { const t = Math.pow(vals[k] / mx, 0.45), keep = vals[k] >= tval ? 1 : 0.18; img.data[4 * k] = 15 + 235 * t * keep; img.data[4 * k + 1] = 22 + 190 * t * keep; img.data[4 * k + 2] = 40 + 120 * t * keep; img.data[4 * k + 3] = 255; }
    const off = new OffscreenCanvas(G, G); off.getContext('2d').putImageData(img, 0, 0); ctx.imageSmoothingEnabled = true; ctx.drawImage(off, (w - cs) / 2, (h - cs) / 2, cs, cs);
    ctx.fillStyle = '#ff7a7a'; ctx.beginPath(); ctx.arc(cx, cy, 3, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.font = '12px system-ui'; ctx.fillText(`coupe du plan xz — densité |ψ|² (les zones sombres hors du contour à ${C.values.X} % sont atténuées)`, 12, 18); return;
  }
  const arr = []; for (let i = 0; i < N; i++) if (dens[i] >= tval) arr.push(i);
  const proj = arr.map((i) => { const r = rot(pts[3 * i], pts[3 * i + 1], pts[3 * i + 2]); return [r[0], r[1], r[2], i]; }).sort((a, b) => a[2] - b[2]);
  const q = Math.max(0.7, Math.min(2.2, 4000 / Math.max(arr.length, 1) ** 0.5 / 18));
  for (const [x, y, z, i] of proj) {
    const depth = 0.45 + 0.55 * ((z / Rv + 1) / 2); let col;
    if (sign) { const s = Math.sign(o.y.f(pts[3 * i] / (Math.hypot(pts[3 * i], pts[3 * i + 1], pts[3 * i + 2]) || 1), pts[3 * i + 1] / (Math.hypot(pts[3 * i], pts[3 * i + 1], pts[3 * i + 2]) || 1), pts[3 * i + 2] / (Math.hypot(pts[3 * i], pts[3 * i + 1], pts[3 * i + 2]) || 1))); col = s >= 0 ? `rgba(244,162,97,${depth})` : `rgba(125,170,235,${depth})`; } else col = `rgba(235,225,200,${depth})`;
    ctx.fillStyle = col; ctx.fillRect(cx + x * sc, cy - y * sc, q, q);
  }
  ctx.fillStyle = '#ff7a7a'; ctx.beginPath(); ctx.arc(cx, cy, 3.2, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 1; for (const [ax, lab] of [[[1, 0, 0], 'x'], [[0, 1, 0], 'y'], [[0, 0, 1], 'z']]) { const r = rot(ax[0] * 4, ax[1] * 4, ax[2] * 4); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + r[0] * sc, cy - r[1] * sc); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillText(lab, cx + r[0] * sc + 4, cy - r[1] * sc); }
  ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.font = '12px system-ui'; ctx.fillText(`${arr.length} points affichés sur ${N} mesures — ${sign ? 'orange : ψ > 0, bleu : ψ < 0' : 'densité'} — le point rouge est le noyau`, 12, 18);
}
function draw() {
  const { ctx, w, h } = hv; ctx.clearRect(0, 0, w, h);
  if (tab === 'niveaux') { cv.classList.remove('dark'); drawLevels(ctx, w, h); }
  else if (tab === 'ondes') { cv.classList.remove('dark'); drawWaves(ctx, w, h); }
  else { cv.classList.add('dark'); drawOrb(ctx, w, h); note.innerHTML = '<b>Pourquoi des orbites circulaires sur les dessins ?</b> Parce que le modèle de Bohr (1913) fut le premier qui expliqua les raies ; il est resté dans les images. Mais l’électron n’a pas de trajectoire : la mesure de position donne un point <b>au hasard</b>, et ces points dessinent l’orbitale. Le rayon de Bohr n’est que la valeur la plus probable pour la 1s (et pour les orbitales à l = n−1 le maximum de P(r), voir la courbe).'; }
}
cv.addEventListener('pointerdown', (e) => { drag = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); auto = false; C.set('auto', false, true); });
cv.addEventListener('pointermove', (e) => { if (!drag) return; yaw += (e.clientX - drag[0]) * 0.01; pitch = Math.max(-1.5, Math.min(1.5, pitch + (e.clientY - drag[1]) * 0.01)); drag = [e.clientX, e.clientY]; draw(); });
cv.addEventListener('pointerup', () => { drag = null; });
C.onChange((id) => {
  if (id === 'n') { fillOrbitals(); build(); return; }
  if (id === 'orb') { build(); return; }
  if (id === 'auto') { auto = C.values.auto; return; }
  draw();
});
const h0 = readHash(); if (h0.n) C.set('n', +h0.n, true); fillOrbitals(); if (h0.orb) { C.selects.orb.value = h0.orb; C.values.orb = h0.orb; }
if (h0.view) C.set('view', h0.view, true); if (h0.X) C.set('X', +h0.X, true); if (h0.pitch) pitch = +h0.pitch; if (h0.yaw) yaw = +h0.yaw; if (h0.auto === '0') { auto = false; C.set('auto', false, true); }
build(); setTab(h0.tab || 'niveaux');
loop((dt) => { if (tab === 'orb' && auto && C.values.view === 'cloud') { yaw += dt * 0.5; draw(); } });
