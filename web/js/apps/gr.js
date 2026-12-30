import { appShell, fitCanvas, el, fr, sci, PAL, loop, readHash } from '../lib/ui.js';
import * as G from '../phys/gr.js';

const { stage, panel, controls: C } = appShell({ titre: 'Relativité générale : équivalence, Mercure, temps et lumière', eyebrow: 'Laboratoire', badge: 'illu', badgeText: 'ascenseur : conceptuel · Mercure : 1PN amplifié' });
let tab = 'asc';
const tabs = el('div', { class: 'tabs' }, [['asc', 'Ascenseur d’Einstein'], ['gal', 'Billes liées par un fil'], ['mar', 'Marée : gravité ≠ accélération'], ['geo', 'Géodésiques'], ['mer', 'Mercure'], ['temps', 'Temps et GPS'], ['lum', 'Lumière']].map(([k, l]) => el('button', { 'data-k': k, onclick: () => setTab(k) }, l)));
const cv = el('canvas'), note = el('div', { class: 'note', style: 'font-size:.88rem' });
stage.append(tabs, cv, note);
const h = fitCanvas(cv, 0.6, () => draw());
let tt = 0, orbit = null;
C.section('Ascenseur')
  .select({ id: 'sit', label: 'Situation', options: [{ value: 'sol', label: 'Cabine posée sur le sol de la Terre' }, { value: 'fusee', label: 'Fusée accélérée (g) loin de tout' }, { value: 'chute', label: 'Cabine en chute libre' }, { value: 'mru', label: 'Fusée à vitesse constante, loin de tout' }], value: 'fusee' })
  .select({ id: 'view', label: 'Point de vue', options: [{ value: 'cab', label: 'Depuis la cabine' }, { value: 'inert', label: 'Depuis un observateur en chute libre / inertiel' }], value: 'cab' })
  .section('Billes liées par un fil')
  .select({ id: 'loi', label: 'Qui a raison ?', options: [{ value: 'gal', label: 'Galilée / Newton / Einstein : même accélération' }, { value: 'ari', label: 'Aristote : la vitesse est proportionnelle à la masse' }], value: 'gal' })
  .slider({ id: 'm1', label: 'Masse de la bille lourde', min: 1, max: 100, value: 10, log: true, unit: 'kg', fmt: (v) => fr(v, 1) })
  .slider({ id: 'm2', label: 'Masse de la bille légère', min: 0.01, max: 10, value: 0.5, log: true, unit: 'kg', fmt: (v) => fr(v, 2) })
  .toggle({ id: 'fil', label: 'Les relier par un fil', value: true }).toggle({ id: 'air', label: 'Avec la résistance de l’air', value: false })
  .section('Marée')
  .slider({ id: 'Rp', label: 'Rayon de la planète', min: 500, max: 6371, value: 6371, unit: 'km', fmt: (v) => fr(v, 0) })
  .slider({ id: 'ell', label: 'Taille de la cabine (rayon de l’anneau)', min: 1, max: 100, value: 20, unit: 'km', log: true, fmt: (v) => fr(v, 1) })
  .section('Géodésiques')
  .slider({ id: 'dlon', label: 'Écart initial entre les deux avions', min: 1, max: 30, value: 8, unit: '°', fmt: (v) => fr(v, 0) })
  .section('Mercure')
  .slider({ id: 'K', label: 'Amplification de l’effet relativiste', min: 1, max: 30000, value: 3000, log: true, fmt: (v) => fr(v, 0) + '×' })
  .slider({ id: 'e', label: 'Excentricité', min: 0.05, max: 0.7, step: 0.01, value: 0.4, fmt: (v) => fr(v, 2) })
  .buttons([{ label: 'Recommencer', onclick: () => resetOrbit() }])
  .section('Temps et GPS')
  .slider({ id: 'alt', label: 'Altitude du satellite', min: 300, max: 36000, value: 20200, unit: 'km', fmt: (v) => fr(v, 0) })
  .readout('r', [['Information', 'a'], ['Valeur', 'b'], ['Complément', 'c']]);
function setTab(k) { tab = k; [...tabs.children].forEach((b) => b.classList.toggle('on', b.dataset.k === k)); tt = 0; if (k === 'mer') resetOrbit(); draw(); }
function resetOrbit() {
  const a = G.MERCURY.a, e = C.values.e; orbit = { s: G.initialPerihelion(a, e), trail: [], peri: [], hist: [], n: 0, T: 2 * Math.PI * Math.sqrt(a ** 3 / G.GM), count: 0 };
  orbit.dt = orbit.T / 3000; orbit.peri.push({ ang: 0, x: orbit.s[0], y: orbit.s[1] }); orbit.hist = [orbit.s, orbit.s, orbit.s];
}
function stepOrbit(n) {
  const K = C.values.K, a = G.MERCURY.a;
  for (let i = 0; i < n; i++) {
    const nxt = G.stepRK4(orbit.hist[2], orbit.dt, K); orbit.hist = [orbit.hist[1], nxt === null ? orbit.hist[2] : orbit.hist[2], nxt]; orbit.s = nxt; orbit.count++;
    const r = orbit.hist.map((u) => Math.hypot(u[0], u[1]));
    if (orbit.count % 6 === 0) { orbit.trail.push([nxt[0], nxt[1]]); if (orbit.trail.length > 900) orbit.trail.shift(); }
    if (orbit.count > 500 && r[1] < r[0] && r[1] <= r[2]) { const m = orbit.hist[1], ang = Math.atan2(m[1], m[0]); let d = ang - orbit.peri[0].ang; while (d < -Math.PI) d += 2 * Math.PI; while (d > Math.PI) d -= 2 * Math.PI; orbit.peri.push({ ang: orbit.peri[0].ang + d, x: m[0], y: m[1] }); orbit.count = 0; if (orbit.peri.length > 40) { orbit.peri.splice(1, 1); } }
  }
}
function drawAsc(ctx, w, hh) {
  const sit = C.values.sit, view = C.values.view, acc = sit === 'sol' || sit === 'fusee', cabW = w * 0.34, cabH = hh * 0.8, cx = w * 0.5 - cabW / 2, base = hh * 0.9, g = 260, T = 1.6, t = tt % (T * 2.0), tr = Math.min(t, T * 1.3);
  const floorUp = acc ? 0.5 * g * tr * tr * 0.45 : 0, objFall = acc ? 0.5 * g * tr * tr * 0.45 : 0;                 // px (échelle exagérée)
  const fl = view === 'inert' ? base - floorUp : base, yObj0 = base - cabH * 0.7, yObj = view === 'inert' ? yObj0 : Math.min(fl, yObj0 + objFall);
  const floorY = view === 'inert' ? fl : base, hit = acc && yObj0 + objFall >= base - 0.0;
  ctx.strokeStyle = PAL.ink; ctx.lineWidth = 3; ctx.strokeRect(cx, base - cabH - (view === 'inert' ? -floorUp * 0 : 0), cabW, cabH);
  ctx.fillStyle = PAL.paper; ctx.fillRect(cx + 2, base - cabH + 2, cabW - 4, cabH - 4);
  const fy = view === 'inert' ? base - floorUp : base; ctx.fillStyle = PAL.ink; ctx.fillRect(cx - 6, fy - 4, cabW + 12, 8);
  const sitLab = { sol: 'cabine sur le sol : le sol pousse la cabine vers le haut', fusee: 'fusée qui accélère : le plancher pousse vers le haut', chute: 'en chute libre : on flotte', mru: 'vitesse constante : on flotte' }[sit];
  const yAnv = Math.min(fy - 14, yObj0 + (view === 'inert' ? 0 : objFall)), xAnv = cx + cabW * 0.3, xPl = cx + cabW * 0.7;
  ctx.fillStyle = '#44485c'; ctx.fillRect(xAnv - 16, yAnv - 12, 32, 14); ctx.fillStyle = PAL.ink2; ctx.beginPath(); ctx.moveTo(xAnv - 22, yAnv + 2); ctx.lineTo(xAnv + 22, yAnv + 2); ctx.lineTo(xAnv + 14, yAnv - 4); ctx.lineTo(xAnv - 14, yAnv - 4); ctx.fill();
  ctx.strokeStyle = PAL.teal; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(xPl, yAnv - 6, 5, 12, 0.5, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.moveTo(xPl - 8, yAnv + 2); ctx.lineTo(xPl + 8, yAnv - 14); ctx.stroke();
  ctx.fillStyle = PAL.ink; ctx.font = '12px system-ui'; ctx.textAlign = 'center'; ctx.fillText('enclume', xAnv, yAnv + 22); ctx.fillText('plume', xPl, yAnv + 22);
  // faisceau laser
  const yL = base - cabH * 0.35, bend = acc && view === 'cab' ? 22 : 0; ctx.strokeStyle = '#d33'; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40; const x = cx + u * cabW, y = yL + bend * u * u; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); ctx.fillStyle = '#d33'; ctx.fillText('laser', cx + 20, yL - 8);
  ctx.fillStyle = PAL.ink2; ctx.textAlign = 'left'; ctx.font = '13px system-ui'; ctx.fillText(sitLab, 12, 20);
  const same = acc ? 'Les deux objets touchent le sol en même temps.' : 'Les deux objets flottent à côté l’un de l’autre.';
  ctx.fillStyle = PAL.burg; ctx.fillText((view === 'cab' ? 'Dans la cabine : ' : 'Observateur inertiel : ') + (acc ? (view === 'cab' ? 'enclume et plume « tombent » ensemble' : 'ils ne bougent pas, c’est le sol qui monte') : 'rien ne tombe') + '. ' + same, 12, 40);
  note.innerHTML = '<b>Principe d’équivalence</b> : dans une petite cabine fermée, on ne peut pas distinguer le champ de gravitation d’une accélération (sol ≈ fusée accélérée), ni la chute libre d’une absence de gravité. Tous les corps y subissent la même accélération, quelle que soit leur masse : <b>la chute libre est le mouvement « naturel »</b> et c’est le sol qui nous dévie. La courbure du faisceau est <b>énormément exagérée</b> (réellement ≈ 10⁻¹⁵ m sur une cabine).';
  C.setReadout('r', { a: 'Équivalence', b: acc ? 'sol ↔ fusée' : 'chute ↔ MRU', c: 'masse inerte = masse grave' });
}
function drawMer(ctx, w, hh) {
  if (!orbit) resetOrbit(); stepOrbit(120); const a = G.MERCURY.a, e = C.values.e, sc = (Math.min(w, hh) * 0.45) / (a * (1 + e)), cx = w * 0.5 - a * e * sc * 0.0, cy = hh / 2, X = (x) => cx + x * sc * 1, Y = (y) => cy - y * sc;
  ctx.fillStyle = '#e9b52c'; ctx.beginPath(); ctx.arc(X(0), Y(0), 8, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(110,36,52,.6)'; ctx.lineWidth = 1.2; ctx.beginPath(); orbit.trail.forEach((p, i) => i ? ctx.lineTo(X(p[0]), Y(p[1])) : ctx.moveTo(X(p[0]), Y(p[1]))); ctx.stroke();
  ctx.fillStyle = PAL.burg; ctx.beginPath(); ctx.arc(X(orbit.s[0]), Y(orbit.s[1]), 5, 0, 7); ctx.fill();
  ctx.strokeStyle = PAL.teal; ctx.lineWidth = 1; orbit.peri.forEach((p, i) => { if (i === 0 || i === orbit.peri.length - 1) { ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(p.x * 1.9), Y(p.y * 1.9)); ctx.stroke(); } ctx.fillStyle = PAL.teal; ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), 3, 0, 7); ctx.fill(); });
  const n = orbit.peri.length - 1, meas = n > 0 ? (orbit.peri[n].ang - orbit.peri[0].ang) / n : NaN, th = G.precessionPerOrbit(a, e, C.values.K);
  ctx.fillStyle = PAL.ink2; ctx.font = '13px system-ui'; ctx.fillText('Soleil (centre) · points verts : périhélies successifs · l’ellipse tourne lentement', 12, 20);
  C.setReadout('r', { a: 'Précession mesurée', b: Number.isFinite(meas) ? fr((meas * 180) / Math.PI, 3) + ' °/orbite (' + n + ' orbites)' : '—', c: 'formule 6πGM/(c²a(1−e²)) : ' + fr((th * 180) / Math.PI, 3) + ' °/orbite' });
  note.innerHTML = `Selon Newton, une planète seule autour du Soleil suit une ellipse <b>fixe</b>. Les autres planètes la font précesser (≈ 532″ par siècle pour Mercure) ; il restait pourtant <b>≈ 43″ par siècle</b> inexpliqués, jusqu’à ce que la relativité générale les redonne (Einstein, 1915) : ${fr(G.mercuryArcsecPerCentury(), 1)}″/siècle. Ici l’effet est <b>amplifié ${fr(C.values.K, 0)} fois</b> pour être visible ; l’intégration numérique utilise la correction relativiste du premier ordre (1PN), pas toute la relativité générale.`;
}
function drawTemps(ctx, w, hh) {
  const alt = C.values.alt * 1e3, Rt = 6.371e6, GMe = 3.986004e14, r = Rt + alt, c = 299792458, grav = (GMe * (1 / Rt - 1 / r)) / (c * c), v = Math.sqrt(GMe / r), vel = (v * v) / (2 * c * c), net = grav - vel, day = 86400;
  const bars = [['Gravité (horloge plus haute : avance)', grav * day * 1e6, PAL.teal], ['Vitesse (horloge en mouvement : retard)', -vel * day * 1e6, PAL.burg], ['Net', net * day * 1e6, PAL.navy]], scale = (w * 0.38) / 60, x0 = w * 0.5, y0 = hh * 0.2;
  ctx.font = '13px system-ui'; ctx.textAlign = 'left'; ctx.fillStyle = PAL.ink; ctx.fillText('Écart d’une horloge de satellite par rapport au sol (µs par jour)', 14, 22);
  bars.forEach(([lab, val, col], i) => { const y = y0 + i * hh * 0.22; ctx.fillStyle = col; ctx.fillRect(val >= 0 ? x0 : x0 + val * scale, y, Math.abs(val) * scale, 30); ctx.fillStyle = PAL.ink; ctx.textAlign = val >= 0 ? 'left' : 'right'; ctx.fillText(`${val >= 0 ? '+' : ''}${fr(val, 1)} µs`, val >= 0 ? x0 + val * scale + 8 : x0 + val * scale - 8, y + 20); ctx.textAlign = 'left'; ctx.fillStyle = PAL.ink2; ctx.fillText(lab, 14, y + 20); });
  ctx.strokeStyle = PAL.ink; ctx.beginPath(); ctx.moveTo(x0, y0 - 6); ctx.lineTo(x0, y0 + hh * 0.6); ctx.stroke();
  const err = net * day * c / 1000;
  C.setReadout('r', { a: 'Dérive nette', b: fr(net * day * 1e6, 1) + ' µs/jour', c: `soit ≈ ${fr(Math.abs(err), 1)} km d’erreur de position par jour sans correction` });
  note.innerHTML = 'Les horloges GPS (altitude ≈ 20 200 km) avancent d’environ 45 µs/jour par la gravité (relativité générale) et retardent d’environ 7 µs/jour par leur vitesse (relativité restreinte) : bilan ≈ +38 µs/jour. Sans correction, l’erreur de positionnement s’accumulerait de plusieurs kilomètres par jour. Calcul simplifié : orbite circulaire, Terre sphérique.';
}
function drawLum(ctx, w, hh) {
  const cx = w * 0.5, cy = hh * 0.55, Rs = 26, ex = 40; ctx.fillStyle = '#e9b52c'; ctx.beginPath(); ctx.arc(cx, cy, Rs, 0, 7); ctx.fill();
  const star = [w * 0.1, hh * 0.1 + 20], obs = [w * 0.9, hh * 0.9 - 20]; ctx.fillStyle = PAL.ink; ctx.font = '12px system-ui'; ctx.fillText('étoile', star[0] - 12, star[1] - 10); ctx.fillText('Terre', obs[0] - 10, obs[1] + 18);
  ctx.strokeStyle = PAL.ink3; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(...star); ctx.lineTo(...obs); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = PAL.burg; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(star[0], star[1]); ctx.lineTo(cx - Rs * 0.2, cy - Rs - 30); ctx.lineTo(obs[0], obs[1]); ctx.stroke();
  ctx.fillStyle = PAL.burg; ctx.fillText('trajet réel de la lumière (courbure exagérée)', cx - 70, cy - Rs - 40);
  ctx.fillStyle = PAL.ink2; ctx.fillText('direction apparente de l’étoile : décalée de ≈ 1,75″ (≈ 0,5 millième de degré)', 12, hh - 12);
  C.setReadout('r', { a: 'Rasant le Soleil', b: `RG : ${fr(G.lightDeflectionArcsec(2), 2)}″`, c: `calcul « newtonien » naïf : ${fr(G.lightDeflectionArcsec(1), 2)}″` });
  note.innerHTML = 'La lumière suit les géodésiques de l’espace-temps courbé par le Soleil. La relativité générale prédit une déviation de 1,75″ pour un rayon rasant, <b>le double</b> du calcul newtonien naïf. L’expédition d’Eddington (éclipse du 29 mai 1919) a observé des décalages compatibles avec la prédiction d’Einstein ; des mesures bien plus précises (radioastronomie) l’ont confirmée depuis. Le schéma est conceptuel : l’angle réel est invisible à cette échelle.';
}
// ---------- Billes liées par un fil ----------
function fallY(m, t, air) { const g = 9.81, kd = 0.02; let y = 0, v = 0; const dt = 0.002; for (let q = 0; q < t; q += dt) { v += (g - (air ? (kd / m) * v * Math.abs(v) * (m < 1 ? 20 : 1) : 0)) * dt; y += v * dt; } return y; }
function drawGal(ctx, w, hh) {
  const H = 20, T = 2.4, t = tt % (T + 1.2), tc = Math.min(t, T), m1 = C.values.m1, m2 = C.values.m2, air = C.values.air, ari = C.values.loi === 'ari', fil = C.values.fil, sc = (hh - 70) / H, x1 = w * 0.38, x2 = w * 0.62, y0 = 40; let d1, d2;
  if (ari) { const v1 = 10, v2 = 10 * m2 / m1; d1 = Math.min(H, v1 * tc * (H / (v1 * T))); d2 = Math.min(H, v2 * tc * (H / (v1 * T))); } else { d1 = Math.min(H, fallY(m1, tc, air)); d2 = Math.min(H, fallY(m2, tc, air)); }
  ctx.strokeStyle = PAL.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(w * 0.15, y0 + H * sc + 20); ctx.lineTo(w * 0.85, y0 + H * sc + 20); ctx.stroke();
  const yy1 = y0 + d1 * sc, yy2 = y0 + d2 * sc, r1 = 10 + 5 * Math.log10(m1 + 1), r2 = 8 + 5 * Math.log10(m2 + 1);
  if (fil) { ctx.strokeStyle = PAL.ink2; ctx.lineWidth = 1.6; const taut = Math.abs(yy1 - yy2) > 3; ctx.beginPath(); ctx.moveTo(x1, yy1); if (taut) ctx.lineTo(x2, yy2); else ctx.quadraticCurveTo((x1 + x2) / 2, Math.max(yy1, yy2) + 26, x2, yy2); ctx.stroke(); ctx.fillStyle = taut ? PAL.burg : PAL.teal; ctx.font = '13px system-ui'; ctx.textAlign = 'center'; ctx.fillText(taut ? 'fil TENDU' : 'fil MOU (aucune tension)', (x1 + x2) / 2, Math.min(yy1, yy2) - 22); }
  ctx.fillStyle = PAL.navy; ctx.beginPath(); ctx.arc(x1, yy1, r1, 0, 7); ctx.fill(); ctx.fillStyle = PAL.goldl; ctx.beginPath(); ctx.arc(x2, yy2, r2, 0, 7); ctx.fill();
  ctx.fillStyle = PAL.ink; ctx.font = '12px system-ui'; ctx.textAlign = 'center'; ctx.fillText(`${fr(m1, 1)} kg`, x1, yy1 - r1 - 6); ctx.fillText(`${fr(m2, 2)} kg`, x2, yy2 - r2 - 6);
  if (ari && fil) { ctx.fillStyle = PAL.burg; ctx.textAlign = 'left'; ctx.font = '13px system-ui'; ctx.fillText('Selon Aristote : (1) la légère freine la lourde → le couple tombe plus lentement que la lourde seule ;', 14, 22); ctx.fillText('(2) le couple est plus lourd que la lourde seule → il tombe plus vite. Contradiction !', 14, 40); }
  C.setReadout('r', { a: ari ? 'Loi d’Aristote' : 'Accélération de chute libre', b: ari ? 'vitesses proportionnelles aux masses' : 'g = 9,81 m/s² pour tout le monde', c: air ? 'avec air : la plume « tombe » moins vite à cause de la force de l’air, pas de la gravité' : `temps de chute de ${H} m : ${fr(Math.sqrt((2 * H) / 9.81), 2)} s pour les deux` });
  note.innerHTML = 'Galilée raisonne ainsi : si <b>Aristote</b> avait raison, <b>attacher</b> une bille légère à une lourde donnerait deux prévisions opposées. Newton le vérifie, Einstein l’explique : <b>deux corps de masses différentes, en chute libre, suivent la même trajectoire de l’espace-temps</b> (la même géodésique) : ils tombent ensemble et le fil reste mou. Avec de l’air, ce sont les <b>frottements</b> (non gravitationnels) qui différencient plume et pierre.';
}
// ---------- Marée ----------
let tide = null;
function buildTide() {
  const Rp = C.values.Rp * 1e3, GM = 6.6743e-11 * (4 / 3) * Math.PI * Rp ** 3 * 5510, ell = C.values.ell * 1e3, r0 = Rp + 2000e3, N = 16, P = [{ x: 0, y: r0, vx: 0, vy: 0 }];
  for (let i = 0; i < N; i++) P.push({ x: ell * Math.cos((2 * Math.PI * i) / N), y: r0 + ell * Math.sin((2 * Math.PI * i) / N), vx: 0, vy: 0 });
  const frames = [], dt = 1; for (let step = 0; step < 6000 && P[0].y > Rp + 5e3; step++) { for (const p of P) { const k = -GM / Math.hypot(p.x, p.y) ** 3; p.vx += k * p.x * dt; p.vy += k * p.y * dt; p.x += p.vx * dt; p.y += p.vy * dt; } if (step % 10 === 0) frames.push({ c: { x: P[0].x, y: P[0].y }, rel: P.slice(1).map((p) => [p.x - P[0].x, p.y - P[0].y]) }); }
  tide = { frames, ell, Rp, GM };
}
function drawMar(ctx, w, hh) {
  if (!tide) buildTide(); const T = tide, n = T.frames.length, f = T.frames[Math.min(n - 1, Math.floor(((tt % 7) / 6) * n))], cx = w * 0.3, cy = hh * 0.5, Rpx = hh * 0.22;
  ctx.fillStyle = '#3a6ea5'; ctx.beginPath(); ctx.arc(cx, cy + hh * 0.45, Rpx * 2.1, 0, 7); ctx.fill(); ctx.fillStyle = PAL.ink2; ctx.font = '12px system-ui'; ctx.textAlign = 'center'; ctx.fillText('planète', cx, hh - 8);
  const by = cy + hh * 0.45 - Rpx * 2.1 - 30 - ((f.c.y - T.Rp) / 2000e3) * (hh * 0.35); ctx.fillStyle = PAL.burg; ctx.fillRect(cx - 9, by - 9, 18, 18); ctx.fillText('cabine en chute libre', cx, by - 18);
  const rx = w * 0.7, ry = hh * 0.5, mxr = f.rel.reduce((m, q) => Math.max(m, Math.hypot(...q)), T.ell), S = Math.min(w * 0.22, hh * 0.38) / mxr;
  ctx.strokeStyle = PAL.rule; ctx.beginPath(); ctx.arc(rx, ry, T.ell * S, 0, 7); ctx.stroke(); ctx.fillStyle = PAL.burg; f.rel.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(rx + x * S, ry - y * S, 4, 0, 7); ctx.fill(); });
  ctx.strokeStyle = PAL.burg; ctx.lineWidth = 2; ctx.beginPath(); f.rel.forEach(([x, y], i) => { i ? ctx.lineTo(rx + x * S, ry - y * S) : ctx.moveTo(rx + x * S, ry - y * S); }); ctx.closePath(); ctx.stroke();
  const wd = Math.max(...f.rel.map((q) => q[0])) - Math.min(...f.rel.map((q) => q[0])), ht = Math.max(...f.rel.map((q) => q[1])) - Math.min(...f.rel.map((q) => q[1]));
  ctx.fillStyle = PAL.ink; ctx.fillText('anneau de 16 objets, vu depuis la cabine (la cabine tombe vers le bas de l’écran)', rx, ry - hh * 0.4); ctx.fillText(`largeur ${fr(wd / 1000, 2)} km · hauteur ${fr(ht / 1000, 2)} km (au départ : ${fr(2 * T.ell / 1000, 0)} km)`, rx, ry + hh * 0.42);
  C.setReadout('r', { a: 'Accélération de chute à cette altitude', b: fr(T.GM / f.c.y ** 2, 2) + ' m/s²', c: `anneau : ${wd < 2 * T.ell ? 'comprimé horizontalement' : '='} et ${ht > 2 * T.ell ? 'étiré verticalement' : '='}` });
  note.innerHTML = 'Dans une cabine <b>très petite</b>, on ne distingue pas la chute libre de l’apesanteur (équivalence). Dans une cabine <b>étendue</b>, si : les objets les plus bas sont plus attirés, et tous convergent vers le centre de la planète. L’anneau est <b>étiré</b> dans la direction du centre et <b>comprimé</b> perpendiculairement : c’est la <b>marée</b>, vraie signature de la courbure de l’espace-temps (deux objets voisins en chute libre, initialement « parallèles », <b>se rapprochent ou s’écartent</b> sans qu’aucune force n’agisse sur eux). Calcul newtonien (valable ici) ; interprétation relativiste : <b>déviation des géodésiques</b>.';
}
// ---------- Géodésiques sur la sphère ----------
function drawGeo(ctx, w, hh) {
  const dl = (C.values.dlon * Math.PI) / 180, R = Math.min(w * 0.3, hh * 0.44), cx = w * 0.5, cy = hh * 0.52, tilt = 0.5, P = (lat, lon) => { const x = Math.cos(lat) * Math.sin(lon), y = Math.sin(lat), z = Math.cos(lat) * Math.cos(lon); return [cx + R * x, cy - R * (y * Math.cos(tilt) - z * Math.sin(tilt)), y * Math.sin(tilt) + z * Math.cos(tilt)]; };
  ctx.fillStyle = '#eaf1f8'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill(); ctx.strokeStyle = PAL.ink3; ctx.stroke();
  const curve = (pts) => { ctx.beginPath(); let pen = false; for (const [la, lo] of pts) { const q = P((la * Math.PI) / 180, (lo * Math.PI) / 180); if (q[2] >= 0) { pen ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); pen = true; } else pen = false; } ctx.stroke(); };
  ctx.strokeStyle = 'rgba(80,86,107,.35)'; ctx.lineWidth = 1; for (let lon = -90; lon <= 90; lon += 15) curve(Array.from({ length: 61 }, (_, i) => [-90 + 3 * i, lon])); for (let lat = -60; lat <= 60; lat += 30) curve(Array.from({ length: 61 }, (_, i) => [lat, -90 + 3 * i]));
  const lat = (Math.PI / 2) * Math.min(1, (tt % 6) / 5) * 0.98;
  for (const [lon, col] of [[-dl / 2, PAL.burg], [dl / 2, PAL.navy]]) { ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); for (let l = 0; l <= lat; l += 0.03) { const q = P(l, lon); l ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); } ctx.stroke(); const q = P(lat, lon); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(q[0], q[1], 6, 0, 7); ctx.fill(); }
  const Re = 6371; ctx.fillStyle = PAL.ink; ctx.font = '13px system-ui'; ctx.textAlign = 'center'; ctx.fillText(`distance entre les deux avions : ${fr(Re * dl * Math.cos(lat), 0)} km (au départ : ${fr(Re * dl, 0)} km)`, cx, hh - 14);
  C.setReadout('r', { a: 'Géodésiques de la sphère', b: 'les « lignes droites » se croisent aux pôles', c: 'aucune force n’agit : la surface est courbe' });
  note.innerHTML = 'Deux avions partent <b>parallèles</b> vers le nord en volant « tout droit » (le plus court chemin sur la sphère : un <b>grand cercle</b>). Ils <b>se rapprochent</b> et se croisent au pôle, <b>sans que personne ne les pousse</b> : c’est la courbure de la surface. Pour la gravitation, c’est l’idée d’Einstein : deux pierres lâchées côte à côte au-dessus de la Terre se rapprochent de la même façon ; ce n’est pas une force, c’est la <b>courbure de l’espace-temps</b>. <b>Limite</b> : sur une sphère, c’est la courbure de l’<i>espace</i> ; pour la gravité ordinaire, c’est surtout celle du <i>temps</i> qui compte (le sol « monte » dans l’espace-temps).';
}
function draw() { const { ctx, w, h: hh } = h; ctx.clearRect(0, 0, w, hh); if (tab === 'asc') drawAsc(ctx, w, hh); else if (tab === 'gal') drawGal(ctx, w, hh); else if (tab === 'mar') drawMar(ctx, w, hh); else if (tab === 'geo') drawGeo(ctx, w, hh); else if (tab === 'mer') drawMer(ctx, w, hh); else if (tab === 'temps') drawTemps(ctx, w, hh); else drawLum(ctx, w, hh); }
C.onChange((id) => { if (id === 'K' || id === 'e') resetOrbit(); if (id === 'Rp' || id === 'ell') tide = null; draw(); });
const h0 = readHash(); setTab(h0.tab || 'asc'); loop((dt) => { tt += dt; if (['asc', 'mer', 'gal', 'mar', 'geo'].includes(tab)) draw(); });
