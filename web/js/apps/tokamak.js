import { appShell, Plot, fitCanvas, el, legend, fr, sci, PAL, loop } from '../lib/ui.js';
import { Rng } from '../phys/rng.js';
import * as T from '../phys/tokamak.js';

const { stage, panel, controls: C } = appShell({ titre: 'Tokamak : confiner un plasma avec des champs magnétiques', eyebrow: 'Laboratoire', badge: 'sim', badgeText: 'particule test dans des champs imposés' });
const cvP = el('canvas'), cvT = el('canvas'), cvL = el('canvas'), row = el('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:.6rem' }, cvP, cvT);
stage.append(row, el('div', { class: 'note', id: 'status', style: 'font-size:.88rem' }), legend([['trajectoire', PAL.burg], ['lignes de champ magnétique', PAL.teal], ['paroi / limite du plasma', PAL.navy]]), cvL);
const hP = fitCanvas(cvP, 1, () => draw()), hT = fitCanvas(cvT, 1, () => draw()), plotL = new Plot(cvL, { aspect: 0.34 });
let rng = new Rng(), s, trail, tSim = 0, lost = null, running = true, steps = 0;
const PARAMS = () => ({ R0: 6.2, a: 2.0, B0: C.values.B0, Ip: C.values.mode === 'tokamak' ? C.values.Ip * 1e6 : 0 });
C.section('Champs magnétiques')
  .select({ id: 'mode', label: 'Configuration', options: [{ value: 'tokamak', label: 'Tokamak : champ toroïdal + courant plasma' }, { value: 'torus', label: 'Torus seul : champ toroïdal uniquement' }, { value: 'none', label: 'Sans champ magnétique' }], value: 'tokamak' })
  .slider({ id: 'B0', label: 'Champ toroïdal B₀ (axe)', min: 0.5, max: 8, step: 0.1, value: 5.3, unit: 'T', fmt: (v) => fr(v, 1) })
  .slider({ id: 'Ip', label: 'Courant plasma I_p', min: 1, max: 20, step: 0.5, value: 15, unit: 'MA', fmt: (v) => fr(v, 1) })
  .section('Particule (ion deutérium D⁺)')
  .slider({ id: 'E', label: 'Énergie ↔ température T', min: 0.5, max: 50, value: 10, unit: 'keV', log: true, fmt: (v) => fr(v, 1) })
  .slider({ id: 'pitch', label: 'Part de la vitesse le long du champ (v∥/v)', min: 0, max: 0.99, step: 0.01, value: 0.7, fmt: (v) => fr(v, 2) })
  .slider({ id: 'speed', label: 'Accélération du temps', min: 300, max: 40000, value: 6000, log: true, fmt: (v) => fr(v, 0) + '×' })
  .buttons([{ label: 'Nouvelle particule', primary: true, onclick: () => launch() }, { id: 'pz', label: '❚❚ Pause', onclick: () => { running = !running; document.getElementById('pz').textContent = running ? '❚❚ Pause' : '▶ Reprendre'; } }])
  .section('Lecture')
  .readout('r', [['Rayon de Larmor', 'rl'], ['Fréquence cyclotron', 'wc'], ['Vitesse thermique', 'v'], ['Temps simulé', 't'], ['Facteur de sécurité q(a)', 'q']])
  .section('Critère de Lawson (D–T)')
  .slider({ id: 'n', label: 'Densité n', min: 1e19, max: 1e21, value: 1e20, unit: 'm⁻³', log: true, fmt: (v) => sci(v, 2) })
  .slider({ id: 'tau', label: 'Temps de confinement τE', min: 0.05, max: 20, value: 3.4, unit: 's', log: true, fmt: (v) => fr(v, 2) })
  .readout('l', [['n·T·τE', 'tp'], ['Seuil d’ignition ≈', 'th'], ['Puissance de fusion volumique', 'pf']])
  .note('<b>Ne pas confondre</b> : température du plasma (≈ 10–20 keV nécessaires), confinement (n·τE), puissance de fusion et bilan <b>net</b> d’énergie (Q = P_fusion / P_chauffage, puis rendement de la centrale).', 'warn');
function launch() {
  const P = PARAMS(), v = T.thermalSpeed(C.values.E), vp = C.values.pitch * v, vperp = Math.sqrt(Math.max(0, v * v - vp * vp)), ang = 2 * Math.PI * rng.next(), r0 = 0.6 + 0.8 * rng.next(), th = 2 * Math.PI * rng.next();
  const x = P.R0 + r0 * Math.cos(th), z = r0 * Math.sin(th), B = T.field(x, 0, z, P), bm = Math.hypot(...B) || 1, b = B.map((q) => q / bm);
  const e1 = Math.abs(b[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], u = [b[1] * e1[2] - b[2] * e1[1], b[2] * e1[0] - b[0] * e1[2], b[0] * e1[1] - b[1] * e1[0]], un = Math.hypot(...u), uu = u.map((q) => q / un), w3 = [b[1] * uu[2] - b[2] * uu[1], b[2] * uu[0] - b[0] * uu[2], b[0] * uu[1] - b[1] * uu[0]];
  const vv = [0, 1, 2].map((i) => vp * b[i] + vperp * (Math.cos(ang) * uu[i] + Math.sin(ang) * w3[i]));
  s = [x, 0, z, vv[0], vv[1], vv[2]]; trail = []; tSim = 0; lost = null; steps = 0; pushTrail(); info();
}
const pushTrail = () => { trail.push([s[0], s[1], s[2]]); if (trail.length > 3500) trail.shift(); };
function info() {
  const P = PARAMS(), B = C.values.B0, E = C.values.E, q = P.Ip > 0 ? (2 * Math.PI * P.a * P.a * P.B0) / (4e-7 * Math.PI * P.Ip * P.R0) : Infinity;
  C.setReadout('r', { rl: fr(T.larmorRadius(E, B) * 1000, 1) + ' mm', wc: sci(T.cyclotronOmega(B) / (2 * Math.PI), 2) + ' Hz', v: sci(T.thermalSpeed(E), 2) + ' m/s', t: sci(tSim, 2) + ' s', q: Number.isFinite(q) ? fr(q, 1) : '∞ (pas de torsion)' });
  const n = C.values.n, tau = C.values.tau, tp = T.tripleProduct(n, E, tau); C.setReadout('l', { tp: sci(tp, 2) + ' keV·s·m⁻³', th: '3×10²¹ ' + (tp >= T.LAWSON_TRIPLE && E > 8 && E < 30 ? '(atteint)' : '(non atteint)'), pf: sci(T.fusionPowerDensity(n, E) / 1e6, 2) + ' MW/m³' });
}
function advance(dt) {
  if (!s || lost || C.values.mode === 'none') { if (C.values.mode === 'none' && s && !lost) { const k = Math.min(2e-7 * C.values.speed * 0.016 * 1e4, 1e-4); for (let i = 0; i < 3; i++) { s[0] += s[3] * k; s[1] += s[4] * k; s[2] += s[5] * k; tSim += k; } pushTrail(); if (!T.insidePlasma(s, PARAMS())) lost = tSim; } return; }
  const P = PARAMS(), dtp = 0.05 / T.cyclotronOmega(C.values.B0), n = Math.round(C.values.speed * 0.5);
  for (let i = 0; i < n && !lost; i++) { s = T.borisStep(s, dtp, P); tSim += dtp; steps++; if (steps % 25 === 0) pushTrail(); if (!T.insidePlasma(s, P)) { lost = tSim; pushTrail(); } }
}
function draw() {
  const P = PARAMS();
  { const { ctx, w, h } = hP; ctx.clearRect(0, 0, w, h); const sc = (w * 0.44) / (P.R0 + P.a + 0.3), cx = w / 2 - sc * P.R0 + 0, cy = h / 2, X = (R) => w / 2 + (R - P.R0) * sc * 1.5, Y = (z) => cy - z * sc * 1.5;
    ctx.strokeStyle = PAL.navy; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(X(P.R0), cy, P.a * sc * 1.5, 0, 7); ctx.stroke(); ctx.fillStyle = 'rgba(31,95,107,.05)'; ctx.fill();
    ctx.strokeStyle = PAL.teal; ctx.lineWidth = 1; for (let r = 0.4; r < P.a; r += 0.4) { ctx.beginPath(); ctx.arc(X(P.R0), cy, r * sc * 1.5, 0, 7); ctx.stroke(); }
    if (P.Ip > 0) { ctx.fillStyle = PAL.teal; for (let k = 0; k < 3; k++) { const rr = (0.6 + 0.6 * k) * sc * 1.5, a = -0.5 - k; ctx.beginPath(); ctx.moveTo(X(P.R0) + rr * Math.cos(a), cy + rr * Math.sin(a)); ctx.lineTo(X(P.R0) + rr * Math.cos(a - 0.22), cy + rr * Math.sin(a - 0.22)); ctx.lineTo(X(P.R0) + rr * Math.cos(a) + 5, cy + rr * Math.sin(a) + 5); ctx.fill(); } }
    if (trail?.length) { ctx.strokeStyle = PAL.burg; ctx.lineWidth = 1.3; ctx.beginPath(); trail.forEach((p, i) => { const R = Math.hypot(p[0], p[1]); i ? ctx.lineTo(X(R), Y(p[2])) : ctx.moveTo(X(R), Y(p[2])); }); ctx.stroke(); const L = trail[trail.length - 1]; ctx.fillStyle = lost ? PAL.ink3 : PAL.burg; ctx.beginPath(); ctx.arc(X(Math.hypot(L[0], L[1])), Y(L[2]), 4, 0, 7); ctx.fill(); }
    ctx.fillStyle = PAL.ink2; ctx.font = '12px system-ui'; ctx.fillText('Coupe poloïdale (R, z)', 10, 18); ctx.fillText('axe de la machine →', 10, h - 8); }
  { const { ctx, w, h } = hT; ctx.clearRect(0, 0, w, h); const sc = (w * 0.46) / (P.R0 + P.a), cx = w / 2, cy = h / 2, X = (x) => cx + x * sc, Y = (y) => cy - y * sc;
    ctx.strokeStyle = PAL.navy; ctx.lineWidth = 2; for (const R of [P.R0 + P.a, P.R0 - P.a]) { ctx.beginPath(); ctx.arc(cx, cy, R * sc, 0, 7); ctx.stroke(); } ctx.fillStyle = 'rgba(31,95,107,.06)'; ctx.beginPath(); ctx.arc(cx, cy, (P.R0 + P.a) * sc, 0, 7); ctx.arc(cx, cy, (P.R0 - P.a) * sc, 0, 7, true); ctx.fill('evenodd');
    if (C.values.mode !== 'none') { ctx.strokeStyle = PAL.teal; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(cx, cy, P.R0 * sc, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = PAL.teal; for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3, x = cx + P.R0 * sc * Math.cos(a), y = cy - P.R0 * sc * Math.sin(a); ctx.beginPath(); ctx.moveTo(x - 8 * Math.sin(a), y - 8 * Math.cos(a)); ctx.lineTo(x + 8 * Math.sin(a), y + 8 * Math.cos(a)); ctx.lineTo(x + 8 * Math.sin(a) * 0.2 + 0.1, y + 8 * Math.cos(a) * 0.2); ctx.fill(); } }
    if (trail?.length) { ctx.strokeStyle = PAL.burg; ctx.lineWidth = 1.3; ctx.beginPath(); trail.forEach((p, i) => { i ? ctx.lineTo(X(p[0]), Y(p[1])) : ctx.moveTo(X(p[0]), Y(p[1])); }); ctx.stroke(); const L = trail[trail.length - 1]; ctx.fillStyle = PAL.burg; ctx.beginPath(); ctx.arc(X(L[0]), Y(L[1]), 4, 0, 7); ctx.fill(); }
    ctx.fillStyle = PAL.ink2; ctx.font = '12px system-ui'; ctx.fillText('Vue de dessus (x, y) : B toroïdal', 10, 18); }
  const st = document.getElementById('status'); if (st) st.innerHTML = lost ? `<b>Particule perdue</b> après ${sci(lost, 2)} s de temps simulé : elle a atteint la paroi. ${C.values.mode === 'torus' ? 'Sans courant plasma, la dérive verticale (∇B et courbure) pousse ions et électrons dans des directions opposées : confinement impossible.' : C.values.mode === 'none' ? 'Sans champ, la particule file en ligne droite vers la paroi en quelques microsecondes.' : 'Avec cette énergie/ce champ, le rayon de Larmor ou la dérive est trop grand.'}` : `La particule <b>est confinée</b> depuis ${sci(tSim, 2)} s : elle spirale autour d’une ligne de champ (rayon ≈ ${fr(T.larmorRadius(C.values.E, C.values.B0) * 1000, 1)} mm) qui s’enroule autour du tore.`;
  const Ts = Array.from({ length: 80 }, (_, i) => 1 + (i / 79) * 59); plotL.setup({ xlim: [1, 60], ylim: [1e19, 1e23], xlog: true, ylog: true, xlabel: 'température (keV)', ylabel: 'n·T·τE' }); plotL.redraw = draw; plotL.frame(); plotL.hline(T.LAWSON_TRIPLE, { color: PAL.navy, dash: [6, 4], label: 'seuil d’ignition ≈ 3×10²¹' }); plotL.band(10, 20, PAL.goldl, 0.2); plotL.points([C.values.E], [T.tripleProduct(C.values.n, C.values.E, C.values.tau)], { color: PAL.burg, r: 6 }); plotL.points([10], [1e20 * 10 * 3.4], { color: PAL.teal, r: 5 }); plotL.text(plotL.X(10.5), plotL.Y(1e20 * 10 * 3.4) - 8, 'ordre de grandeur ITER (Q = 10 visé)', { color: PAL.teal, size: 11 }); plotL.endClip(); info();
}
C.onChange((id) => { if (['n', 'tau'].includes(id)) { info(); draw(); return; } launch(); });
launch(); loop((dt) => { if (running) advance(dt); draw(); });
