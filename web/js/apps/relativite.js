import { appShell, fitCanvas, el, fr, sci, PAL, loop } from '../lib/ui.js';
import * as R from '../phys/relativity.js';

const { stage, panel, controls: C } = appShell({ titre: 'Relativité restreinte : horloges, simultanéité, jumeaux', eyebrow: 'Laboratoire', badge: 'illu', badgeText: 'cinématique relativiste exacte (c = 1)' });
let tab = 'horloge';
const tabs = el('div', { class: 'tabs' }, [['horloge', 'Horloge à lumière'], ['train', 'Train d’Einstein'], ['jumeaux', 'Les jumeaux']].map(([k, l]) => el('button', { 'data-k': k, onclick: () => setTab(k) }, l)));
const cv = el('canvas'), note = el('div', { class: 'note', style: 'font-size:.88rem' });
stage.append(tabs, cv, note);
const h = fitCanvas(cv, 0.58, () => draw());
let tau = 0;
C.section('Vitesse')
  .slider({ id: 'beta', label: 'Vitesse v / c', min: 0, max: 0.995, step: 0.001, value: 0.8, fmt: (v) => fr(v, 3) })
  .section('Paramètres')
  .slider({ id: 'D', label: 'Distance (années-lumière) / longueur du train (s-lumière)', min: 1, max: 12, step: 0.5, value: 4, fmt: (v) => fr(v, 1) })
  .section('Lecture')
  .readout('r', [['Facteur γ', 'g'], ['Dilatation : 1 s à bord = ', 'dil'], ['Contraction d’une règle de 10 m', 'contr'], ['Résultat', 'res']])
  .note('Postulats : les lois de la physique sont les mêmes dans tous les référentiels d’inertie ; la vitesse de la lumière dans le vide est <b>la même pour tous</b>. Tout le reste (temps dilaté, longueurs contractées, simultanéité relative) en découle.')
  .note('Relativité <b>restreinte</b> : référentiels en mouvement uniforme, sans gravité. La gravitation relève de la relativité générale (séance 12).', 'warn');
function setTab(k) { tab = k; [...tabs.children].forEach((b) => b.classList.toggle('on', b.dataset.k === k)); draw(); }
const arrow = (ctx, x0, y0, x1, y1, col = PAL.ink, w = 1.6) => { ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); const a = Math.atan2(y1 - y0, x1 - x0); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - 8 * Math.cos(a - 0.4), y1 - 8 * Math.sin(a - 0.4)); ctx.lineTo(x1 - 8 * Math.cos(a + 0.4), y1 - 8 * Math.sin(a + 0.4)); ctx.fill(); };
function drawClock(ctx, w, hh) {
  const b = C.values.beta, g = R.gamma(b), L = hh * 0.55, y0 = hh * 0.12, y1 = y0 + L, xr = w * 0.2;
  ctx.font = '13px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = PAL.ink; ctx.fillText('Horloge de référence, au repos (vue par Tom)', xr, 20);
  const ph = (tau % 1), yy = ph < 0.5 ? y0 + ph * 2 * L : y1 - (ph - 0.5) * 2 * L;
  ctx.strokeStyle = PAL.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(xr - 30, y0); ctx.lineTo(xr + 30, y0); ctx.moveTo(xr - 30, y1); ctx.lineTo(xr + 30, y1); ctx.stroke(); ctx.fillStyle = PAL.burg; ctx.beginPath(); ctx.arc(xr, yy, 6, 0, 7); ctx.fill();
  ctx.fillStyle = PAL.ink; ctx.fillText(`tics : ${Math.floor(tau)}`, xr, y1 + 36);
  const x0 = w * 0.42, span = w * 0.5, per = g, ph2 = (tau % per) / per, xm = x0 + ((tau * b * 0.35) % 1) * span * 0.55, yy2 = ph2 < 0.5 ? y0 + ph2 * 2 * L : y1 - (ph2 - 0.5) * 2 * L;
  ctx.fillStyle = PAL.ink; ctx.fillText('La même horloge, en mouvement à v (vue par Tom)', (x0 + w * 0.9) / 2, 20);
  ctx.strokeStyle = PAL.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(xm - 30, y0); ctx.lineTo(xm + 30, y0); ctx.moveTo(xm - 30, y1); ctx.lineTo(xm + 30, y1); ctx.stroke();
  ctx.strokeStyle = 'rgba(110,36,52,.35)'; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(xm, y1); ctx.lineTo(xm + (b * 0.35 * span * 0.55) * (per) * (ph2 < 0.5 ? 0.5 : 0.5) * 0, y0); ctx.stroke(); ctx.setLineDash([]);
  const dx = b * per * 0.5 * 0; ctx.fillStyle = PAL.burg; ctx.beginPath(); ctx.arc(xm, yy2, 6, 0, 7); ctx.fill();
  ctx.fillStyle = PAL.ink; ctx.fillText(`tics : ${Math.floor(tau / per)}  (1 tic dure γ = ${fr(g, 2)} fois plus longtemps)`, (x0 + w * 0.9) / 2, y1 + 36);
  note.innerHTML = `Dans le vaisseau, l’éclat lumineux monte et descend entre deux miroirs. Pour Tom, il parcourt un chemin <b>plus long</b> (en biais) à la <b>même</b> vitesse c : un tic dure donc plus longtemps. À ${fr(b * 100, 1)} % de c, un tic de l’horloge en mouvement dure γ = ${fr(g, 3)} tics de l’horloge au repos.`;
}
function drawTrain(ctx, w, hh) {
  const b = C.values.beta, D = C.values.D, g = R.gamma(b), ox = w * 0.5, oy = hh * 0.9, sc = Math.min(w / (2.4 * D + 2), hh / (D * 1.6 + 2)) * 1.0;
  const X = (x) => ox + x * sc, Y = (t) => oy - t * sc;
  ctx.strokeStyle = PAL.rule; ctx.lineWidth = 1; for (let k = -6; k <= 6; k++) { ctx.beginPath(); ctx.moveTo(X(k * 2), 0); ctx.lineTo(X(k * 2), hh); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, Y(Math.max(0, k * 2))); ctx.lineTo(w, Y(Math.max(0, k * 2))); ctx.stroke(); }
  arrow(ctx, 20, oy, w - 20, oy, PAL.ink); arrow(ctx, ox, oy + 6, ox, 14, PAL.ink); ctx.fillStyle = PAL.ink; ctx.font = '12px system-ui'; ctx.fillText('x', w - 12, oy - 6); ctx.fillText('c·t', ox + 14, 20);
  const tmax = hh / sc;
  ctx.strokeStyle = PAL.teal; ctx.lineWidth = 1.4; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(b * tmax), Y(tmax)); ctx.stroke(); ctx.beginPath(); ctx.moveTo(X(-D / 2), Y(0)); ctx.lineTo(X(-D / 2 + b * tmax), Y(tmax)); ctx.moveTo(X(D / 2), Y(0)); ctx.lineTo(X(D / 2 + b * tmax), Y(tmax)); ctx.stroke(); ctx.setLineDash([]);
  const tf = D / (2 * (1 + b)), tb = D / (2 * (1 - b)), ray = (x0, dir, t1) => { ctx.strokeStyle = '#d99a2b'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(X(x0), Y(0)); ctx.lineTo(X(x0 + dir * t1), Y(t1)); ctx.stroke(); };
  ray(D / 2, -1, tf); ray(D / 2, -1, Math.min(D / 2, tmax)); ray(-D / 2, 1, Math.min(tb, tmax));
  ctx.strokeStyle = PAL.ink; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(0), Y(tmax)); ctx.stroke();
  for (const [x, lab] of [[-D / 2, 'A (arrière)'], [D / 2, 'B (avant)']]) { ctx.fillStyle = '#d99a2b'; ctx.beginPath(); ctx.arc(X(x), Y(0), 6, 0, 7); ctx.fill(); ctx.fillStyle = PAL.ink; ctx.textAlign = 'center'; ctx.fillText(`éclair ${lab}`, X(x), Y(0) + 18); }
  ctx.fillStyle = PAL.ink; ctx.fillText('observateur au sol (milieu du quai)', X(0) + 80, 40);
  const tg = D / 2; ctx.fillStyle = PAL.burg; ctx.beginPath(); ctx.arc(X(0), Y(tg), 5, 0, 7); ctx.fill(); ctx.fillText('reçus ensemble', X(0) - 56, Y(tg) - 8);
  ctx.fillStyle = PAL.teal; ctx.beginPath(); ctx.arc(X(b * tf), Y(tf), 5, 0, 7); ctx.arc(X(b * tb), Y(tb), 5, 0, 7); ctx.fill(); ctx.fillText('milieu du train : B reçu d’abord', X(b * tf) + 120, Y(tf));
  const dtp = R.simultaneityShift(D, b);
  note.innerHTML = `<b>Pour le sol</b>, les deux éclairs (A et B) sont simultanés et leurs lumières arrivent ensemble au milieu du quai. <b>Pour le train</b>, qui avance, le milieu va à la rencontre de la lumière de B et fuit celle de A : il voit B <b>d’abord</b>. Il conclut donc que B a frappé avant A : écart Δt′ = γβD/c ≈ ${fr(Math.abs(dtp), 2)} s-lumière. La simultanéité n’est pas absolue.`;
  return { dtp };
}
function drawTwins(ctx, w, hh) {
  const b = C.values.beta, D = C.values.D, tw = R.twins(D, Math.max(b, 0.01)), ox = w * 0.18, oy = hh * 0.92, sc = Math.min((w * 0.7) / D, (hh * 0.84) / tw.tEarth);
  const X = (x) => ox + x * sc, Y = (t) => oy - t * sc;
  arrow(ctx, 20, oy, w - 20, oy, PAL.ink); arrow(ctx, ox, oy + 6, ox, 12, PAL.ink); ctx.fillStyle = PAL.ink; ctx.font = '12px system-ui'; ctx.fillText('distance (a.l.)', w - 80, oy - 6); ctx.fillText('temps de la Terre (ans)', ox + 8, 18);
  ctx.strokeStyle = PAL.navy; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(0), Y(tw.tEarth)); ctx.stroke();
  ctx.strokeStyle = PAL.burg; ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(D), Y(tw.tEarth / 2)); ctx.lineTo(X(0), Y(tw.tEarth)); ctx.stroke();
  const nT = Math.floor(tw.tTraveller), dt = tw.tEarth / tw.tTraveller;
  for (let k = 0; k <= nT; k++) { const te = (k * tw.tTraveller / 1) * 1, tE = k * dt; const x = tE < tw.tEarth / 2 ? b * tE : b * (tw.tEarth - tE); ctx.fillStyle = PAL.burg; ctx.beginPath(); ctx.arc(X(x), Y(tE), 3, 0, 7); ctx.fill(); }
  for (let k = 0; k <= Math.floor(tw.tEarth); k++) { ctx.fillStyle = PAL.navy; ctx.beginPath(); ctx.arc(X(0), Y(k), 2.2, 0, 7); ctx.fill(); }
  ctx.fillStyle = PAL.ink; ctx.textAlign = 'left'; ctx.fillText(`Restée sur Terre : ${fr(tw.tEarth, 1)} ans`, ox + 14, Y(tw.tEarth) + 4); ctx.fillStyle = PAL.burg; ctx.fillText(`Voyageuse : ${fr(tw.tTraveller, 1)} ans (un point = 1 an de son temps)`, X(D) - 130, Y(tw.tEarth / 2) - 10);
  note.innerHTML = `Chaque point rouge marque <b>un an</b> vécu par la voyageuse ; ils sont plus espacés (vus depuis la Terre) car son temps propre s’écoule moins vite. Au retour : ${fr(tw.tEarth, 1)} ans sur Terre, ${fr(tw.tTraveller, 1)} ans pour elle. Ce n’est pas symétrique : <b>seule la voyageuse change de référentiel</b> (demi-tour avec accélération), d’où l’absence de paradoxe.`;
}
function draw() {
  const { ctx, w, h: hh } = h; ctx.clearRect(0, 0, w, hh); const b = C.values.beta, g = R.gamma(b); let res = '';
  if (tab === 'horloge') drawClock(ctx, w, hh); else if (tab === 'train') { const o = drawTrain(ctx, w, hh); res = 'Δt′ = ' + fr(Math.abs(o.dtp), 2); } else { drawTwins(ctx, w, hh); const t = R.twins(C.values.D, Math.max(b, 0.01)); res = `${fr(t.tEarth, 1)} ans / ${fr(t.tTraveller, 1)} ans`; }
  C.setReadout('r', { g: fr(g, 4), dil: fr(g, 3) + ' s vu de Tom', contr: fr(R.contracted(10, b), 2) + ' m', res });
}
C.onChange(() => draw());
setTab('horloge'); loop((dt) => { tau += dt * 0.6; if (tab === 'horloge') draw(); });
