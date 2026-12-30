import { appShell, Plot, fitCanvas, el, fr, sci, PAL, loop } from '../lib/ui.js';
import * as F from '../phys/fdtd.js';
import { mu0 } from '../phys/consts.js';
const { stage, panel, controls: C } = appShell({ titre: 'Équations de Maxwell : de Faraday à la lumière', eyebrow: 'Laboratoire', badge: 'sim', badgeText: 'FDTD 1D : intégration directe des équations' });
let tab = 'onde';
const tabs = el('div', { class: 'tabs' }, [['faraday', '1 · Faraday : induction'], ['condo', '2 · Ampère–Maxwell : condensateur'], ['onde', '3 · L’onde électromagnétique']].map(([k, l]) => el('button', { 'data-k': k, onclick: () => setTab(k) }, l)));
const cv = el('canvas'), cvP = el('canvas'), note = el('div', { class: 'note', style: 'font-size:.88rem' }); stage.append(tabs, cv, cvP, note);
const hv = fitCanvas(cv, 0.4, () => draw()), plot = new Plot(cvP, { aspect: 0.3 });
let yee = null, tMag = 0, tcap = 0, emax = 1e-9;
C.section('Faraday').slider({ id: 'v', label: 'Vitesse de l’aimant', min: 0.2, max: 3, value: 1, step: 0.05, unit: 'm/s', fmt: (v) => fr(v, 2) }).slider({ id: 'N', label: 'Spires de la bobine', min: 1, max: 200, value: 50, step: 1, fmt: (v) => fr(v, 0) })
  .section('Condensateur').slider({ id: 'I', label: 'Courant de charge I', min: 0.1, max: 5, value: 1, step: 0.1, unit: 'mA', fmt: (v) => fr(v, 1) }).slider({ id: 'A', label: 'Surface des plaques', min: 5, max: 100, value: 40, unit: 'cm²', fmt: (v) => fr(v, 0) })
  .section('Onde').slider({ id: 'er', label: 'Permittivité relative du milieu (zone grise)', min: 1, max: 9, step: 0.1, value: 4, fmt: (v) => fr(v, 1) }).buttons([{ label: 'Envoyer une impulsion', primary: true, onclick: () => start() }])
  .section('Lecture').readout('r', [['Information', 'a'], ['Valeur', 'b'], ['Complément', 'c']]);
function setTab(k) { tab = k; [...tabs.children].forEach((b) => b.classList.toggle('on', b.dataset.k === k)); cvP.style.display = k === 'condo' ? 'none' : ''; cv.style.display = k === 'onde' ? 'none' : ''; if (k === 'onde') start(); draw(); }
function start() { const N = 900, e = new Float64Array(N).fill(1); for (let i = 520; i < 760; i++) e[i] = C.values.er; yee = new F.Yee({ N, dx: 0.01, epsr: e, source: 120 }); yee.pulse = F.gaussianPulse(40 * yee.dt, 10 * yee.dt); emax = 1e-9; }
const R = 0.03, mdip = 0.8, flux = (z) => (mu0 * mdip * R * R) / (2 * Math.pow(R * R + z * z, 1.5));
const emfAt = (z, N, v) => { const d = 1e-4; return N * (flux(z + d) - flux(z - d)) / (d / v); };
function drawFaraday(ctx, w, h) {
  const v = C.values.v, N = C.values.N, T = 1.2 / v, t = tMag % T, zz = 0.3 - 0.6 * (t / T), emf = emfAt(zz, N, v), cx = w * 0.5, cy = h * 0.5, sx = (m) => cx + m * (w * 0.35) / 0.3;
  ctx.strokeStyle = PAL.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(cx, cy, 16, 55, 0, 0, 7); ctx.stroke(); ctx.fillStyle = PAL.ink2; ctx.font = '12px system-ui'; ctx.textAlign = 'center'; ctx.fillText(`bobine (${N} spires)`, cx, cy + 78);
  const mx = sx(-zz); ctx.fillStyle = '#c33'; ctx.fillRect(mx - 40, cy - 14, 40, 28); ctx.fillStyle = '#336'; ctx.fillRect(mx, cy - 14, 40, 28); ctx.fillStyle = '#fff'; ctx.fillText('N', mx - 20, cy + 4); ctx.fillText('S', mx + 20, cy + 4);
  ctx.fillStyle = Math.abs(emf) > 0.2 ? '#f5c542' : '#ddd'; ctx.beginPath(); ctx.arc(w * 0.88, cy - 60, 16, 0, 7); ctx.fill(); ctx.strokeStyle = PAL.ink; ctx.stroke(); ctx.fillStyle = PAL.ink; ctx.fillText('lampe/voltmètre', w * 0.88, cy - 30);
  C.setReadout('r', { a: 'f.é.m. induite e = −N dΦ/dt', b: fr(emf * 1000, 2) + ' mV', c: `flux Φ = ${sci(flux(zz), 2)} Wb par spire` });
  const zs = Array.from({ length: 200 }, (_, i) => -0.3 + (i / 199) * 0.6), em = zs.map((q) => emfAt(q, N, v) * 1000), mm = Math.max(...em.map(Math.abs));
  plot.setup({ xlim: [-0.3, 0.3], ylim: [-mm * 1.1, mm * 1.1], xlabel: 'position de l’aimant par rapport à la bobine (m)', ylabel: 'f.é.m. (mV)' }); plot.redraw = draw; plot.frame(); plot.hline(0, { color: PAL.ink, dash: [] }); plot.line(zs.map((q) => -q), em, { color: PAL.burg, width: 2.4 }); plot.points([-zz], [emf * 1000], { color: PAL.ink, r: 6 }); plot.endClip();
  note.innerHTML = '<b>Faraday (1831)</b> : un champ magnétique qui <b>varie</b> engendre un champ électrique ; c’est la <b>variation</b> du flux qui crée la tension. L’aimant qui entre et celui qui sort donnent des tensions <b>opposées</b> ; plus il est rapide, plus la tension est grande. Équation de Maxwell : ∮E·dl = −dΦ_B/dt.';
}
function drawCondo(ctx, w, h) {
  const I = C.values.I * 1e-3, A = C.values.A * 1e-4, eps0 = F.EPS0, cx = w / 2, cy = h / 2, gap = 70, Id = eps0 * A * (I / (eps0 * A));
  ctx.fillStyle = PAL.ink; ctx.fillRect(cx - gap / 2 - 5, cy - 60, 5, 120); ctx.fillRect(cx + gap / 2, cy - 60, 5, 120); ctx.strokeStyle = PAL.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx - gap / 2, cy); ctx.lineTo(60, cy); ctx.lineTo(60, cy + 100); ctx.lineTo(w - 60, cy + 100); ctx.lineTo(w - 60, cy); ctx.lineTo(cx + gap / 2 + 5, cy); ctx.stroke();
  ctx.strokeStyle = '#d99a2b'; ctx.lineWidth = 2; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(cx - gap / 2 + 3, cy + k * 20); ctx.lineTo(cx + gap / 2 - 3, cy + k * 20); ctx.stroke(); }
  ctx.fillStyle = PAL.ink; ctx.font = '13px system-ui'; ctx.textAlign = 'center'; ctx.fillText('champ E croissant', cx, cy - 72); ctx.fillText(`courant de conduction I = ${fr(I * 1000, 2)} mA`, w * 0.2, cy - 10); ctx.fillText(`« courant de déplacement » ε₀ dΦ_E/dt = ${fr(Id * 1000, 2)} mA`, cx, cy + 82);
  ctx.strokeStyle = PAL.burg; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.ellipse(cx, cy, 90, 75, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = PAL.burg; ctx.fillText('B tourne autour du courant, aussi entre les plaques', cx, cy - 92);
  C.setReadout('r', { a: 'Courant de déplacement', b: fr(Id * 1000, 2) + ' mA', c: 'égal au courant de conduction I (même B)' });
  note.innerHTML = '<b>Le problème d’Ampère</b> : ∮B·dl = μ₀I donne un résultat <b>différent</b> selon la surface choisie (traversée par le fil, ou passant entre les plaques où aucun courant ne circule). <b>Maxwell ajoute</b> ε₀ dΦ_E/dt : ∮B·dl = μ₀(I + ε₀ dΦ_E/dt). Les deux surfaces donnent alors le même B et la charge est conservée.';
}
function drawWave(ctx, w, h) {
  if (!yee) start(); const N = yee.N; for (let i = 0; i < N; i++) emax = Math.max(emax, Math.abs(yee.E[i]));
  plot.setup({ xlim: [0, N * yee.dx], ylim: [-1.2, 1.2], xlabel: 'position (m)', ylabel: 'E (normalisé)', yfmt: () => '' }); plot.redraw = draw; plot.frame(); plot.band(5.2, 7.6, PAL.ink3, 0.25);
  plot.line(Array.from({ length: N }, (_, i) => i * yee.dx), Array.from(yee.E, (v) => v / emax), { color: PAL.burg, width: 2.2 }); plot.text(plot.X(5.3), plot.Y(1.05), `milieu ε_r = ${fr(C.values.er, 1)}`, { color: PAL.ink2, size: 11 }); plot.endClip();
  C.setReadout('r', { a: 'Vitesse dans le vide', b: sci(F.cFromMaxwell(1), 6) + ' m/s', c: `dans le milieu : ${sci(F.cFromMaxwell(C.values.er), 4)} m/s (indice n = ${fr(Math.sqrt(C.values.er), 2)})` });
  note.innerHTML = 'On <b>intègre directement</b> ∂B/∂t = −∂E/∂x et ∂E/∂t = −(1/μ₀ε₀)∂B/∂x. Le calcul donne une onde qui se propage à <b>c = 1/√(μ₀ε₀) ≈ 299 792 458 m/s</b> : la vitesse de la lumière sort de deux constantes électriques et magnétiques. Maxwell (1865) en conclut que la <b>lumière est une onde électromagnétique</b>. Dans la zone grise, ε plus grand ⇒ onde plus lente : <b>indice n = √ε_r</b>.';
}
function draw() { const { ctx, w, h } = hv; ctx.clearRect(0, 0, w, h); if (tab === 'faraday') drawFaraday(ctx, w, h); else if (tab === 'condo') drawCondo(ctx, w, h); else drawWave(ctx, w, h); }
C.onChange((id) => { if (id === 'er') start(); draw(); });
setTab(new URLSearchParams(location.hash.slice(1)).get('tab') || 'onde');
loop((dt) => { tMag += dt; if (tab === 'onde' && yee) for (let k = 0; k < 6; k++) yee.step(yee.pulse); draw(); });
