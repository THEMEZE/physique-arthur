import { appShell, fitCanvas, el, fr, PAL } from '../lib/ui.js';
import { Rng } from '../phys/rng.js';
import * as Q from '../phys/qubits.js';
import { drawBloch } from '../lib/bloch.js';

const { stage, panel, controls: C } = appShell({ titre: 'Téléportation quantique, pas à pas', eyebrow: 'Laboratoire', badge: 'sim', badgeText: 'simulation exacte de 3 qubits' });
const cv = el('canvas'), cvStats = el('canvas'), log = el('div', { class: 'note', style: 'font-size:.85rem;min-height:3.2rem' });
stage.append(cv, log, cvStats);
const h = fitCanvas(cv, 0.52, () => draw()), hs = fitCanvas(cvStats, 0.2, () => drawStats());
let rng = new Rng(), step = 0, S = null, info = {}, stats = { n: 0, bits: [0, 0, 0, 0], fid: 0, fidNo: 0 }, anim = 0;
const STEPS = ['Préparer l’état à téléporter', 'Distribuer la paire intriquée', 'Mesure de Bell par Alice', 'Envoi des 2 bits classiques', 'Correction par Bob'];

C.section('État inconnu à téléporter (qubit d’Alice)')
  .slider({ id: 'th', label: 'Angle θ (haut ↔ bas)', min: 0, max: 180, step: 1, value: 70, unit: '°', fmt: (v) => fr(v, 0) })
  .slider({ id: 'ph', label: 'Angle φ (phase)', min: 0, max: 360, step: 1, value: 40, unit: '°', fmt: (v) => fr(v, 0) })
  .section('Protocole')
  .buttons([{ label: 'Étape suivante ▶', primary: true, id: 'next', onclick: () => next() }, { label: 'Recommencer', onclick: () => start() }])
  .buttons([{ label: 'Tout exécuter', onclick: () => { start(); while (step < 5) next(); } }])
  .section('Distance et vitesse du message')
  .slider({ id: 'km', label: 'Distance Alice–Bob', min: 1, max: 40000, value: 1200, unit: 'km', log: true, fmt: (v) => fr(v, 0) })
  .section('Statistiques sur de nombreux états')
  .buttons([{ label: '+500 téléportations', onclick: () => many(500) }])
  .readout('r', [['Délai minimal du message', 'dt'], ['Fidélité de Bob avec les 2 bits', 'f1'], ['Fidélité sans les 2 bits', 'f0'], ['Bits reçus (00/01/10/11)', 'b']])
  .note('On téléporte un <b>état</b>, pas de la matière, et l’état d’Alice est <b>détruit</b> par sa mesure : pas de clonage (théorème de non-clonage). Tant que Bob n’a pas reçu les 2 bits, son qubit est un état complètement mélangé : <b>aucune information</b> sur ψ.')
  .note('Les 2 bits voyagent par un canal classique, au mieux à la vitesse de la lumière : la téléportation ne transmet rien plus vite que la lumière.', 'warn');

const th = () => (C.values.th * Math.PI) / 180, ph = () => (C.values.ph * Math.PI) / 180;
function start() { step = 0; S = null; info = {}; anim = 0; next(); }
function next() {
  if (step >= 5) return; step++;
  if (step === 1) { S = new Q.State(3); S.apply1(0, Q.stateGate(th(), ph())); info.psi = S.bloch(0); info.bob = S.bloch(2); info.msg = '1. Alice possède un qubit dans un état ψ qu’elle ne connaît pas (et qu’elle ne peut pas copier).'; }
  if (step === 2) { S.apply1(1, Q.GATE.H); S.cnot(1, 2); info.bob = S.bloch(2); info.msg = '2. Une paire de qubits intriqués est créée : l’un va chez Alice, l’autre chez Bob. Pris seul, le qubit de Bob est parfaitement aléatoire : son vecteur de Bloch est au centre.'; }
  if (step === 3) { S.cnot(0, 1); S.apply1(0, Q.GATE.H); const m1 = S.measure(1, rng), m0 = S.measure(0, rng); info.bits = [m0, m1]; info.bob = S.bloch(2); info.alice = S.bloch(0); info.msg = `3. Alice mesure ses deux qubits ensemble : résultat aléatoire (${m0}${m1}). Son qubit initial est détruit. Le qubit de Bob a changé instantanément… mais en moyenne sur les 4 résultats il reste mélangé : Bob ne peut rien lire.`; }
  if (step === 4) { info.msg = '4. Alice envoie les 2 bits à Bob par un canal classique (téléphone, fibre) : durée ≥ distance / c.'; anim = 0; }
  if (step === 5) { if (info.bits[1]) S.apply1(2, Q.GATE.X); if (info.bits[0]) S.apply1(2, Q.GATE.Z); info.bob = S.bloch(2); info.fid = (1 + Q.blochVec(th(), ph()).reduce((s, v, i) => s + v * info.bob[i], 0)) / 2; info.msg = `5. Bob applique les corrections indiquées par les bits : son qubit est maintenant dans l’état ψ (fidélité ${fr(info.fid, 3)}). L’état est passé d’Alice à Bob ; l’original n’existe plus chez Alice.`; }
  log.innerHTML = info.msg; document.getElementById('next').disabled = step >= 5; draw();
}
function many(n) {
  for (let i = 0; i < n; i++) { const t = Math.acos(2 * rng.next() - 1), p = 2 * Math.PI * rng.next(), a = Q.teleport(t, p, rng), b = Q.teleport(t, p, rng, { applyCorrections: false }); stats.n++; stats.bits[2 * a.bits[0] + a.bits[1]]++; stats.fid += a.fidelity; stats.fidNo += b.fidelity; }
  drawStats(); upd();
}
function upd() { const dt = C.values.km / 299792.458 * 1000; C.setReadout('r', { dt: fr(dt, dt < 10 ? 2 : 1) + ' ms', f1: stats.n ? fr(stats.fid / stats.n, 3) : '—', f0: stats.n ? fr(stats.fidNo / stats.n, 3) + ' (hasard = 0,5)' : '—', b: stats.n ? stats.bits.map((x) => fr((100 * x) / stats.n, 0) + '%').join(' / ') : '—' }); }
function draw() {
  const { ctx, w, h: H } = h; ctx.clearRect(0, 0, w, H); const R = Math.min(w / 6, H * 0.28), y = H * 0.5;
  ctx.font = '13px system-ui'; ctx.textAlign = 'center';
  ctx.fillStyle = PAL.ink2; ctx.fillRect(w * 0.5 - 0.5, 20, 1, H - 40); ctx.fillText('ALICE', w * 0.25, 22); ctx.fillText('BOB', w * 0.75, 22);
  if (step >= 1) drawBloch(ctx, w * 0.25, y, R, step >= 3 ? info.alice : info.psi, { color: PAL.burg, label: step >= 3 ? 'qubit d’Alice après sa mesure (ψ détruit)' : 'état ψ à téléporter' });
  else { ctx.fillStyle = PAL.ink3; ctx.fillText('Appuyez sur « Étape suivante »', w / 2, H / 2); }
  if (step >= 1) drawBloch(ctx, w * 0.75, y, R, info.bob || [0, 0, 0], { color: step >= 5 ? PAL.teal : PAL.navy, label: step >= 5 ? 'Bob : ψ reconstitué' : 'qubit de Bob' });
  if (step >= 2) { ctx.strokeStyle = PAL.gold; ctx.setLineDash([2, 4]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(w * 0.25 + R + 14, y + R + 52); ctx.bezierCurveTo(w * 0.4, y + R + 90, w * 0.6, y + R + 90, w * 0.75 - R - 14, y + R + 52); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = PAL.gold; ctx.fillText('paire intriquée', w / 2, y + R + 76); }
  if (step >= 4) { const t = Math.min(1, anim), x = w * 0.25 + R + 20 + t * (w * 0.5 - 2 * R - 40); ctx.fillStyle = PAL.burg; ctx.fillRect(x, y - R - 34, 40, 20); ctx.fillStyle = '#fff'; ctx.fillText(`${info.bits[0]}${info.bits[1]}`, x + 20, y - R - 19); ctx.fillStyle = PAL.ink2; ctx.fillText('2 bits classiques → (≤ vitesse de la lumière)', w / 2, y - R - 44); if (anim < 1) { anim += 0.02; requestAnimationFrame(draw); } }
}
function drawStats() {
  const { ctx, w, h: H } = hs; ctx.clearRect(0, 0, w, H); ctx.font = '12px system-ui'; ctx.fillStyle = PAL.ink2; ctx.textAlign = 'left'; ctx.fillText('Résultats des mesures de Bell d’Alice sur de nombreux états aléatoires : les 4 couples de bits sont équiprobables (aucune information dans les bits seuls)', 8, 16);
  const bw = Math.min(70, (w - 80) / 4);
  stats.bits.forEach((c, i) => { const f = stats.n ? c / stats.n : 0, x = 40 + i * (bw + 20), bh = f * (H - 56) * 3; ctx.fillStyle = PAL.burg; ctx.fillRect(x, H - 22 - bh, bw, bh); ctx.fillStyle = PAL.ink; ctx.textAlign = 'center'; ctx.fillText(['00', '01', '10', '11'][i], x + bw / 2, H - 6); });
}
C.onChange((id) => { upd(); if (id === 'th' || id === 'ph') start(); });
start(); upd();
