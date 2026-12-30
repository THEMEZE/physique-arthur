import { appShell, Plot, el, fr, sci, PAL, loop, readHash } from '../lib/ui.js';
import { Rng } from '../phys/rng.js';
import * as S from '../phys/schrodinger.js';

const { stage, panel, controls: C } = appShell({ titre: 'Pourquoi les énergies sont discrètes — et l’effet tunnel', eyebrow: 'Laboratoire', badge: 'sim', badgeText: 'équation de Schrödinger résolue numériquement' });
let tab = 'tir';
const tabs = el('div', { class: 'tabs' }, [['corde', '1 · La corde de guitare'], ['tir', '2 · Chercher les énergies permises'], ['tunnel', '3 · Effet tunnel']].map(([k, l]) => el('button', { 'data-k': k, onclick: () => setTab(k) }, l)));
const cv = el('canvas'), cv2 = el('canvas'), note = el('div', { class: 'note', style: 'font-size:.88rem' });
stage.append(tabs, cv, note, cv2);
const p1 = new Plot(cv, { aspect: 0.42 }), p2 = new Plot(cv2, { aspect: 0.3 });
let rng = new Rng(), pk = null, running = false, detect = { left: 0, right: 0 }, eig = [];
const POT = () => S.POTENTIALS[C.values.pot];
const range = () => { const k = C.values.pot; return k === 'puits' ? [0.5, 60] : k === 'oscillateur' ? [0.1, 5] : [-0.56, -0.03]; };
C.section('1 · Corde').slider({ id: 'f', label: 'Fréquence imposée (en fréquences fondamentales f₁)', min: 0.3, max: 4.6, step: 0.01, value: 1.4, fmt: (v) => fr(v, 2) })
  .section('2 · Énergies permises')
  .select({ id: 'pot', label: 'Potentiel', options: Object.entries(S.POTENTIALS).map(([k, v]) => ({ value: k, label: v.nom })), value: 'puits' })
  .slider({ id: 'E', label: 'Énergie E essayée', min: 0.2, max: 60, value: 8, step: 0.01, fmt: (v) => fr(v, 2) })
  .buttons([{ label: 'Trouver les énergies permises', primary: true, onclick: () => { const P = POT(), [a, b] = range(); eig = S.eigenvalues(C.values.pot, a, C.values.pot === 'puits' ? P.exact(5) * 1.05 : b, 500, 3000); draw(); } }])
  .section('3 · Barrière')
  .slider({ id: 'k0', label: 'Vitesse du paquet (énergie E = k²/2)', min: 0.8, max: 5, step: 0.05, value: 2, fmt: (v) => fr(v * v / 2, 2) })
  .slider({ id: 'V0', label: 'Hauteur de la barrière V₀', min: 0.5, max: 8, step: 0.1, value: 3, fmt: (v) => fr(v, 1) })
  .slider({ id: 'w', label: 'Épaisseur de la barrière', min: 0.2, max: 4, step: 0.1, value: 1.5, fmt: (v) => fr(v, 1) })
  .buttons([{ id: 'go', label: '▶ Lancer le paquet', primary: true, onclick: () => { if (!pk) newPacket(); running = !running; document.getElementById('go').textContent = running ? '❚❚ Pause' : '▶ Lancer le paquet'; } }, { label: 'Recommencer', onclick: () => newPacket() }, { label: 'Mesurer 1 particule', onclick: () => measure() }])
  .section('Lecture').readout('r', [['Résultat', 'a'], ['Valeur', 'b'], ['Complément', 'c']])
  .note('Unités réduites ħ = m = 1 : seuls les <b>rapports</b> d’énergie importent. Le paquet d’onde est calculé par un schéma numérique, pas dessiné.');
function setTab(k) { tab = k; [...tabs.children].forEach((b) => b.classList.toggle('on', b.dataset.k === k)); cv2.style.display = k === 'corde' ? 'none' : ''; draw(); }
function setE() { const [a, b] = range(); C.setRange('E', a, b, a + (b - a) * 0.3); }
function drawCorde() {
  const f = C.values.f, N = 6, g = 0.06, amp = (n) => (n % 2 ? 4 / (n * Math.PI) / Math.hypot(n * n - f * f, g * f) : 0);
  const A = (x) => { let s = 0; for (let n = 1; n <= N; n++) s += amp(n) * Math.sin(n * Math.PI * x); return s; };
  const peak = Math.max(...Array.from({ length: 200 }, (_, i) => Math.abs(A(i / 199)))), sc = Math.min(1.5, 1.2 / Math.max(peak, 1e-9)), xs = Array.from({ length: 300 }, (_, i) => i / 299);
  p1.setup({ xlim: [0, 1], ylim: [-1.6, 1.6], xlabel: 'position le long de la corde', ylabel: 'déplacement', yfmt: () => '' }); p1.redraw = draw; p1.frame();
  p1.line(xs, xs.map((x) => sc * A(x)), { color: PAL.burg, width: 2.6 }); p1.line(xs, xs.map((x) => -sc * A(x)), { color: PAL.burg, width: 1, alpha: 0.35 }); p1.endClip();
  const R = (ff) => { let m = 0; for (let n = 1; n <= N; n += 2) m += (4 / (n * Math.PI)) / Math.hypot(n * n - ff * ff, g * ff); return m; };
  p2.setup({ xlim: [0.3, 4.6], ylim: [0, 1.05], xlabel: 'fréquence imposée (en f₁)', ylabel: 'amplitude relative', yfmt: () => '' }); p2.redraw = draw; p2.frame();
  const ff = Array.from({ length: 500 }, (_, i) => 0.3 + (i / 499) * 4.3), rv = ff.map(R), mx = Math.max(...rv); p2.line(ff, rv.map((v) => v / mx), { color: PAL.navy, width: 2 }); p2.vline(f, { color: PAL.burg, label: `f = ${fr(f, 2)} f₁` }); [1, 2, 3, 4].forEach((n) => p2.vline(n, { color: PAL.goldl, dash: [2, 3] })); p2.endClip();
  const dist = Math.min(...[1, 2, 3, 4].map((n) => Math.abs(f - n)));
  C.setReadout('r', { a: dist < 0.05 ? 'résonance' : 'pas de résonance', b: `${fr(dist, 2)} f₁ du mode le plus proche`, c: 'modes : f₁, 2f₁, 3f₁…' });
  note.innerHTML = 'Quand on <b>impose</b> une fréquence à une corde fixée aux deux bouts, elle n’oscille fortement que si cette fréquence est un <b>mode propre</b> (f₁, 2f₁, 3f₁…). Entre deux, l’onde qui revient du bout est <b>en désaccord de phase</b> avec celle qui part : elles se détruisent. <b>Lien avec l’atome</b> : l’onde de l’électron doit aussi se raccorder à elle-même et rester finie ; seules certaines énergies le permettent (onglet suivant, avec la vraie équation de Schrödinger).';
}
function drawTir() {
  const P = POT(), E = C.values.E, r = S.shoot(P.V, E, P.x0, P.x1, 3000), xs = Array.from(r.xs), us = Array.from(r.us);
  const mid = us.slice(Math.floor(us.length * 0.2), Math.floor(us.length * 0.6)), mm = Math.max(...mid.map(Math.abs)) || 1, sc = 0.9 / mm;
  p1.setup({ xlim: [P.x0, P.x1], ylim: [-1.4, 1.4], xlabel: 'position', ylabel: 'ψ (rognée)', yfmt: () => '' }); p1.redraw = draw; p1.frame();
  p1.hline(0, { color: PAL.rule, dash: [] }); p1.line(xs, us.map((u) => Math.max(-1.4, Math.min(1.4, u * sc))), { color: PAL.burg, width: 2.4 });
  const good = Math.abs(r.end * sc) < 0.04; p1.points([P.x1], [Math.max(-1.4, Math.min(1.4, r.end * sc))], { color: good ? PAL.teal : PAL.burg, r: 6 }); p1.text(p1.X(P.x1) - 170, p1.Y(1.25), good ? 'ψ = 0 au bord : OK' : 'ψ ≠ 0 au bord : interdit', { color: good ? PAL.teal : PAL.burg, size: 12 }); p1.endClip();
  const [a, b] = range(), Es = Array.from({ length: 260 }, (_, i) => a + ((b - a) * i) / 259), gs = Es.map((e) => S.shoot(P.V, e, P.x0, P.x1, 1200).end), gm = Math.max(...gs.map(Math.abs)) || 1;
  p2.setup({ xlim: [a, b], ylim: [-1.1, 1.1], xlabel: 'énergie E essayée', ylabel: 'ψ(bout) / max', yfmt: () => '' }); p2.redraw = draw; p2.frame(); p2.hline(0, { color: PAL.ink, dash: [] });
  p2.line(Es, gs.map((v) => Math.max(-1.1, Math.min(1.1, v / Math.min(gm, 3)))), { color: PAL.navy, width: 2 }); p2.vline(E, { color: PAL.burg, label: 'E essayée' }); eig.forEach((e, i) => p2.vline(e, { color: PAL.teal, dash: [2, 3], label: i < 4 ? 'E' + (i + 1) : '' })); p2.endClip();
  C.setReadout('r', { a: good ? 'ψ(bout) ≈ 0 : ÉNERGIE PERMISE' : 'ψ(bout) ≠ 0 : énergie interdite', b: `ψ(bout) = ${sci(r.end, 2)} ; nœuds : ${r.nodes}`, c: eig.length ? 'trouvées : ' + eig.slice(0, 4).map((e) => fr(e, 3)).join(' ; ') : 'clique « Trouver les énergies »' });
  note.innerHTML = 'On part de la gauche avec ψ = 0 et on <b>intègre l’équation de Schrödinger</b>. Pour une énergie quelconque, ψ finit par <b>exploser</b> (ou ne se raccorde pas au bord). <b>Seules des énergies très précises (les zéros de la courbe du bas)</b> donnent une onde acceptable : ce sont les <b>valeurs propres</b>. Valeurs exactes : ' + [1, 2, 3, 4].map((n) => fr(P.exact(n), 3)).join(' ; ') + '.';
}
function newPacket() { const v = C.values; pk = new S.Packet({ sigma: 10, k0: v.k0, V0: v.V0, w: v.w }); running = false; detect = { left: 0, right: 0 }; draw(); }
function drawTunnel() {
  if (!pk) newPacket(); const N = pk.N, xs = [], ds = [];
  for (let i = 0; i < N; i += 4) { xs.push(pk.x[i]); ds.push(pk.density(i)); }
  p1.setup({ xlim: [-120, 120], ylim: [0, 0.07], xlabel: 'position', ylabel: '|ψ|²  (probabilité de présence)', yfmt: () => '' }); p1.redraw = draw; p1.frame();
  p1.area(xs, ds, { color: PAL.burg, alpha: 0.35 }); p1.line(xs, ds, { color: PAL.burg, width: 1.8 }); p1.band(pk.xb, pk.xb + pk.w, PAL.navy, 0.35); p1.endClip();
  const pr = pk.probs(), E0 = pk.k0 * pk.k0 / 2, T = S.transmission(E0, pk.V0, pk.w);
  p2.setup({ xlim: [0, 10], ylim: [0, 1.05], xlabel: 'énergie du paquet', ylabel: 'transmission', yfmt: (v) => fr(v, 1) }); p2.redraw = draw; p2.frame();
  const Es = Array.from({ length: 400 }, (_, i) => 0.05 + (i / 399) * 9.95); p2.line(Es, Es.map((e) => S.transmission(e, pk.V0, pk.w)), { color: PAL.navy, width: 2 }); p2.vline(pk.V0, { color: PAL.ink3, label: 'E = V₀' }); p2.points([E0], [T], { color: PAL.burg, r: 6 }); p2.endClip();
  C.setReadout('r', { a: `Transmission exacte T = ${fr(100 * T, 1)} %`, b: `à droite : ${fr(100 * pr.right, 1)} % ; à gauche : ${fr(100 * pr.left, 1)} %`, c: `E = ${fr(E0, 2)} ${E0 < pk.V0 ? '< V₀ : classiquement impossible' : '> V₀'}${detect.left + detect.right ? ` · détections à droite : ${detect.right}/${detect.left + detect.right}` : ''}` });
  note.innerHTML = 'Classiquement, une particule d’énergie <b>inférieure</b> à la barrière <b>rebondit toujours</b>. L’onde, elle, <b>pénètre</b> dans la barrière (décroissance exponentielle) et, si celle-ci est mince, une partie <b>ressort</b> de l’autre côté. La particule n’« escalade » pas la barrière : on a une probabilité de la <b>détecter</b> de l’autre côté. « Mesurer 1 particule » : résultat aléatoire, gauche ou droite. T ≈ e<sup>−2κL</sup> pour une barrière épaisse.';
}
function measure() { if (!pk) return; const pr = pk.probs(), tot = pr.left + pr.right; if (tot <= 0) return; if (rng.next() < pr.right / tot) detect.right++; else detect.left++; draw(); }
function draw() { if (tab === 'corde') drawCorde(); else if (tab === 'tir') drawTir(); else drawTunnel(); }
C.onChange((id) => { if (id === 'pot') { eig = []; setE(); } if (['k0', 'V0', 'w'].includes(id)) newPacket(); draw(); });
const h0 = readHash(); if (h0.pot) C.set('pot', h0.pot, true); setE(); setTab(h0.tab || 'tir');
loop(() => { if (running && tab === 'tunnel' && pk && pk.t < 120) { pk.step(60); draw(); } });
