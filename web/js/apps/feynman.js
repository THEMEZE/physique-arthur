import { appShell, el, fitCanvas, fr, sci, PAL, Plot } from '../lib/ui.js';
import * as P from '../phys/particles.js';
const { stage, panel, controls: C } = appShell({ titre: 'Particules, interactions et diagrammes de Feynman', eyebrow: 'Laboratoire', badge: 'concept', badgeText: 'représentation conceptuelle + lois de conservation exactes' });
let tab = 'carte', sel = 'e';
const tabs = el('div', { class: 'tabs' }, [['carte', 'Carte d’identité des particules'], ['diag', 'Diagrammes de Feynman'], ['regles', 'Ce processus est-il permis ?'], ['masse', 'D’où vient la masse ?']].map(([k, l]) => el('button', { 'data-k': k, onclick: () => setTab(k) }, l)));
const cv = el('canvas'), note = el('div', { class: 'note', style: 'font-size:.88rem' }), cvP = el('canvas');
stage.append(tabs, cv, note, cvP);
const hv = fitCanvas(cv, 0.5, () => draw()), plot = new Plot(cvP, { aspect: 0.22 });
const PRESETS = {
  qed: { nom: 'Diffusion électron–électron (électromagnétique)', interaction: 'électromagnétique', portee: 'infinie (photon sans masse)', alpha: '1/137 ≈ 0,0073', proc: [['e', 'e'], ['e', 'e']] },
  annih: { nom: 'Annihilation électron + positron → 2 photons', interaction: 'électromagnétique', portee: 'infinie', alpha: '1/137', proc: [['e', 'ep'], ['gamma', 'gamma']] },
  beta: { nom: 'Désintégration bêta du neutron : n → p + e⁻ + ν̄ₑ', interaction: 'faible', portee: '≈ 10⁻¹⁸ m (W massif, 80 GeV)', alpha: 'G_F ≈ 1,17×10⁻⁵ GeV⁻²', proc: [['n'], ['p', 'e', 'anue']] },
  muon: { nom: 'Désintégration du muon : μ⁻ → e⁻ + ν̄ₑ + ν_μ', interaction: 'faible', portee: '≈ 10⁻¹⁸ m', alpha: 'G_F', proc: [['mu'], ['e', 'anue', 'numu']] },
  qcd: { nom: 'Échange de gluon entre deux quarks (forte)', interaction: 'forte', portee: '≈ 10⁻¹⁵ m (confinement)', alpha: 'α_s ≈ 0,1 à 1', proc: [['p', 'p'], ['p', 'p']] },
  pion: { nom: 'Désintégration du pion neutre : π⁰ → γ + γ', interaction: 'électromagnétique', portee: 'infinie', alpha: '1/137', proc: [['pi0'], ['gamma', 'gamma']] },
  higgs: { nom: 'Couplage au champ de Higgs (donne sa masse)', interaction: 'Higgs (Yukawa)', portee: 'courte (H massif, 125 GeV)', alpha: 'y_e ≈ 2,9×10⁻⁶ pour l’électron', proc: [['e'], ['e']] },
};
const optP = (blank) => [...(blank ? [{ value: '', label: '—' }] : []), ...Object.entries(P.PARTICLES).map(([k, v]) => ({ value: k, label: v.sym + ' ' + v.nom }))];
C.section('Diagramme').select({ id: 'pre', label: 'Processus', options: Object.entries(PRESETS).map(([k, v]) => ({ value: k, label: v.nom })), value: 'beta' })
  .section('Test de conservation').select({ id: 'in1', label: 'Entrée 1', options: optP(false), value: 'n' }).select({ id: 'in2', label: 'Entrée 2 (facultatif)', options: optP(true), value: '' })
  .select({ id: 'o1', label: 'Sortie 1', options: optP(false), value: 'p' }).select({ id: 'o2', label: 'Sortie 2', options: optP(true), value: 'e' }).select({ id: 'o3', label: 'Sortie 3', options: optP(true), value: 'anue' })
  .section('Masse').slider({ id: 'yuk', label: 'Particule : masse (MeV)', min: 0.511, max: 172760, value: 0.511, log: true, fmt: (v) => sci(v, 3) })
  .readout('r', [['Information', 'a'], ['Valeur', 'b'], ['Complément', 'c']]);
function setTab(k) { tab = k; [...tabs.children].forEach((b) => b.classList.toggle('on', b.dataset.k === k)); cvP.style.display = k === 'masse' ? '' : 'none'; draw(); }
const sym = (k) => P.PARTICLES[k].sym;
function line(ctx, x0, y0, x1, y1, kind, label, arrow = 1) {
  ctx.save(); ctx.lineWidth = 2.4; ctx.strokeStyle = kind === 'gluon' ? '#6e2434' : kind === 'W' ? '#1f5f6b' : kind === 'H' ? '#8f6f2f' : PAL.ink; ctx.fillStyle = ctx.strokeStyle;
  const L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0); ctx.beginPath();
  if (kind === 'fermion' || kind === 'quark') { ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); if (arrow) { const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, s = arrow; ctx.beginPath(); ctx.moveTo(mx + s * 7 * Math.cos(a), my + s * 7 * Math.sin(a)); ctx.lineTo(mx - s * 5 * Math.cos(a) + 6 * Math.sin(a), my - s * 5 * Math.sin(a) - 6 * Math.cos(a)); ctx.lineTo(mx - s * 5 * Math.cos(a) - 6 * Math.sin(a), my - s * 5 * Math.sin(a) + 6 * Math.cos(a)); ctx.fill(); } }
  else if (kind === 'H') { ctx.setLineDash([7, 5]); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
  else { for (let s = 0; s <= L; s += 1) { const g = kind === 'gluon', ph = g ? s / 4 : s / 5, off = (g ? 7 : 6) * Math.sin(ph), px = x0 + s * Math.cos(a) - (g ? 0 : off * Math.sin(a)) + (g ? 6 * Math.cos(ph) * Math.sin(a) : 0), py = y0 + s * Math.sin(a) + (g ? 0 : off * Math.cos(a)) - (g ? 6 * Math.cos(ph) * Math.cos(a) : 0); s ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); }
  ctx.restore(); if (label) { ctx.fillStyle = PAL.ink; ctx.font = '14px system-ui'; ctx.textAlign = 'center'; ctx.fillText(label, (x0 + x1) / 2, (y0 + y1) / 2 - 12); }
}
const dot = (ctx, x, y) => { ctx.fillStyle = PAL.burg; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); };
function drawCarte(ctx, w) {
  const keys = Object.keys(P.PARTICLES), cols = Math.max(2, Math.floor(w / 190)), cw = (w - 20) / cols, ch = 92;
  keys.forEach((k, i) => { const p = P.PARTICLES[k], x = 10 + (i % cols) * cw, y = 10 + Math.floor(i / cols) * (ch + 8); ctx.fillStyle = PAL.card; ctx.strokeStyle = sel === k ? PAL.burg : PAL.rule; ctx.lineWidth = sel === k ? 2.4 : 1; ctx.fillRect(x, y, cw - 8, ch); ctx.strokeRect(x, y, cw - 8, ch);
    ctx.fillStyle = PAL.ink; ctx.font = '22px Georgia, serif'; ctx.textAlign = 'left'; ctx.fillText(p.sym, x + 8, y + 30); ctx.font = '11px system-ui'; ctx.fillStyle = PAL.ink2; ctx.fillText(p.nom, x + 8, y + 46);
    ctx.fillStyle = PAL.ink; ctx.fillText(`masse : ${p.m === 0 ? '0 (ou ≈ 0)' : p.m + ' MeV'}`, x + 8, y + 62); ctx.fillText(`charge : ${p.Q > 0 ? '+' + p.Q : p.Q} e   spin : ${p.spin}`, x + 8, y + 76); ctx.fillStyle = p.spin % 1 ? PAL.burg : PAL.teal; ctx.fillText(p.spin % 1 ? 'fermion' : 'boson', x + cw - 62, y + 30); });
  const p = P.PARTICLES[sel]; C.setReadout('r', { a: `${p.nom} : toutes les particules de cette espèce sont identiques`, b: `m = ${p.m} MeV, Q = ${p.Q}, spin ${p.spin}`, c: 'ces nombres ne changent jamais : la carte d’identité' });
  note.innerHTML = '<b>Deux sortes de grandeurs.</b> Les <b>propriétés intrinsèques</b> (masse, charge, <b>valeur</b> du spin) sont <b>fixes</b> pour une espèce : tous les électrons ont les mêmes. Les <b>variables d’état</b> (position, vitesse, <b>orientation</b> du spin) changent selon la situation. Le spin ½ est comme la charge −e : une valeur imposée, pas une rotation qu’on pourrait accélérer. <b>Fermions</b> (spin demi-entier) : exclusion de Pauli, d’où la chimie ; <b>bosons</b> (spin entier) : porteurs des interactions.';
}
function drawDiagram(ctx, w, h) {
  const k = C.values.pre, d = PRESETS[k], cx = w / 2, cy = h * 0.52, X = (u) => cx + u * w * 0.12, Y = (u) => cy + u * h * 0.2, T = 3.4;
  ctx.fillStyle = PAL.ink2; ctx.font = '12px system-ui'; ctx.textAlign = 'left'; ctx.fillText('temps →', 14, h - 10);
  if (k === 'qed') { line(ctx, X(-T), Y(-1.5), X(-.6), Y(-1), 'fermion', 'e⁻'); line(ctx, X(-.6), Y(-1), X(T), Y(-1.5), 'fermion', 'e⁻'); line(ctx, X(-T), Y(1.5), X(-.6), Y(1), 'fermion', 'e⁻'); line(ctx, X(-.6), Y(1), X(T), Y(1.5), 'fermion', 'e⁻'); line(ctx, X(-.6), Y(-1), X(-.6), Y(1), 'photon', ''); dot(ctx, X(-.6), Y(-1)); dot(ctx, X(-.6), Y(1)); ctx.fillStyle = PAL.ink; ctx.fillText('γ (photon virtuel)', X(-.6) + 12, Y(0)); }
  if (k === 'annih') { line(ctx, X(-T), Y(-1.5), X(-.8), Y(0), 'fermion', 'e⁻'); line(ctx, X(-T), Y(1.5), X(-.8), Y(0), 'fermion', 'e⁺', -1); line(ctx, X(-.8), Y(0), X(T * .8), Y(-1.5), 'photon', 'γ'); line(ctx, X(-.8), Y(0), X(T * .8), Y(1.5), 'photon', 'γ'); dot(ctx, X(-.8), Y(0)); }
  if (k === 'beta') { line(ctx, X(-T), Y(-1.6), X(-.6), Y(-1), 'quark', 'd'); line(ctx, X(-.6), Y(-1), X(T), Y(-1.6), 'quark', 'u'); line(ctx, X(-T), Y(-1.1), X(T), Y(-2.1), 'quark', ''); line(ctx, X(-.6), Y(-1), X(.7), Y(.2), 'W', ''); ctx.fillStyle = '#1f5f6b'; ctx.fillText('W⁻', X(.1) - 24, Y(-.4)); line(ctx, X(.7), Y(.2), X(T), Y(1.2), 'fermion', 'e⁻'); line(ctx, X(.7), Y(.2), X(T), Y(-.5), 'fermion', 'ν̄ₑ', -1); dot(ctx, X(-.6), Y(-1)); dot(ctx, X(.7), Y(.2)); ctx.fillStyle = PAL.ink2; ctx.fillText('neutron (udd) → proton (uud) : un quark d devient u', 14, 24); }
  if (k === 'muon') { line(ctx, X(-T), Y(0), X(-.6), Y(0), 'fermion', 'μ⁻'); line(ctx, X(-.6), Y(0), X(T), Y(-1.5), 'fermion', 'ν_μ'); line(ctx, X(-.6), Y(0), X(.7), Y(.9), 'W', ''); ctx.fillStyle = '#1f5f6b'; ctx.fillText('W⁻', X(.1) - 22, Y(.3)); line(ctx, X(.7), Y(.9), X(T), Y(.3), 'fermion', 'e⁻'); line(ctx, X(.7), Y(.9), X(T), Y(1.8), 'fermion', 'ν̄ₑ', -1); dot(ctx, X(-.6), Y(0)); dot(ctx, X(.7), Y(.9)); }
  if (k === 'qcd') { line(ctx, X(-T), Y(-1.5), X(-.6), Y(-1), 'quark', 'q'); line(ctx, X(-.6), Y(-1), X(T), Y(-1.5), 'quark', 'q'); line(ctx, X(-T), Y(1.5), X(-.6), Y(1), 'quark', 'q'); line(ctx, X(-.6), Y(1), X(T), Y(1.5), 'quark', 'q'); line(ctx, X(-.6), Y(-1), X(-.6), Y(1), 'gluon', ''); dot(ctx, X(-.6), Y(-1)); dot(ctx, X(-.6), Y(1)); ctx.fillStyle = '#6e2434'; ctx.fillText('g (gluon, porte une « couleur »)', X(-.6) + 12, Y(0)); }
  if (k === 'pion') { line(ctx, X(-T), Y(0), X(-.6), Y(0), 'H', 'π⁰'); line(ctx, X(-.6), Y(0), X(T), Y(-1.4), 'photon', 'γ'); line(ctx, X(-.6), Y(0), X(T), Y(1.4), 'photon', 'γ'); dot(ctx, X(-.6), Y(0)); }
  if (k === 'higgs') { line(ctx, X(-T), Y(1), X(-.3), Y(1), 'fermion', 'e⁻'); line(ctx, X(-.3), Y(1), X(T), Y(1), 'fermion', 'e⁻'); line(ctx, X(-.3), Y(1), X(-.3), Y(-1.4), 'H', ''); dot(ctx, X(-.3), Y(1)); ctx.fillStyle = '#8f6f2f'; ctx.fillText('champ de Higgs (valeur moyenne v = 246 GeV)', X(-.3) + 10, Y(-.2)); }
  const chk = P.checkProcess(d.proc[0], d.proc[1]);
  C.setReadout('r', { a: d.interaction, b: 'portée : ' + d.portee, c: 'intensité : ' + d.alpha });
  note.innerHTML = `<b>${d.nom}.</b> Le temps va de gauche à droite. Ligne = particule, point = <b>vertex</b>. Ondulée : photon ou W ; spirale : gluon ; trait plein : fermion ; pointillé : Higgs. Un diagramme est un <b>dessin de calcul</b> (un terme de la probabilité), pas un film. Lois vérifiées : ${chk.allowed ? '<b>charge, nombres baryonique et leptoniques conservés ✓</b>' : '—'}.`;
}
function drawRules(ctx, w, h) {
  const v = C.values, ins = [v.in1, v.in2].filter(Boolean), outs = [v.o1, v.o2, v.o3].filter(Boolean), r = P.checkProcess(ins, outs);
  ctx.font = '16px system-ui'; ctx.fillStyle = PAL.ink; ctx.textAlign = 'center'; ctx.fillText(ins.map(sym).join(' + ') + '   →   ' + outs.map(sym).join(' + '), w / 2, 40);
  ctx.font = '13px system-ui'; ctx.textAlign = 'left';
  [['Charge électrique', r.quantities.Q], ['Nombre baryonique', r.quantities.B], ['Nombre leptonique électronique', r.quantities.Le], ['Nombre leptonique muonique', r.quantities.Lmu]].forEach(([n, q], i) => { const y = 80 + i * 34, ok = q[0] === q[1]; ctx.fillStyle = PAL.ink; ctx.fillText(n, 40, y); ctx.fillText(`${q[0]}  →  ${q[1]}`, w * 0.55, y); ctx.fillStyle = ok ? PAL.teal : PAL.burg; ctx.fillText(ok ? '✓ conservé' : '✗ violé', w * 0.78, y); });
  ctx.fillStyle = PAL.ink; ctx.fillText('Masse (MeV)', 40, 216); ctx.fillText(`${fr(r.mass[0], 1)}  →  ${fr(r.mass[1], 1)}`, w * 0.55, 216);
  ctx.font = '18px system-ui'; ctx.fillStyle = r.allowed ? PAL.teal : PAL.burg; ctx.textAlign = 'center'; ctx.fillText(r.allowed ? `Processus permis — interaction : ${r.interaction}` : 'Processus interdit', w / 2, h - 50);
  ctx.font = '12px system-ui'; ctx.fillStyle = PAL.burg; r.reasons.slice(0, 3).forEach((t, i) => ctx.fillText(t, w / 2, h - 28 + i * 14));
  C.setReadout('r', { a: r.allowed ? 'permis' : 'interdit', b: r.allowed ? r.interaction : r.reasons[0] || '', c: 'lois testées : Q, B, Lₑ, L_μ, énergie' });
  note.innerHTML = 'Les <b>lois de conservation</b> sont les seules règles : ce qu’elles (et l’énergie) n’interdisent pas finit par se produire. Essaie : <b>n → p + e⁻ + ν̄ₑ</b> (permis, faible) ; <b>p → e⁺ + γ</b> (interdit : nombre baryonique) ; <b>μ⁻ → e⁻ + γ</b> (interdit : nombres leptoniques) ; <b>e⁻ + e⁺ → γ + γ</b> (permis).';
}
function drawMass(ctx, w) {
  const prot = P.PROTON, q = prot.quarksUUD, rest = prot.total - q, x0 = 40, bw = w - 80;
  ctx.font = '14px system-ui'; ctx.textAlign = 'left'; ctx.fillStyle = PAL.ink; ctx.fillText('Masse du proton : 938 MeV/c²', x0, 30);
  ctx.fillStyle = PAL.burg; ctx.fillRect(x0, 44, bw * (q / prot.total), 34); ctx.fillStyle = PAL.navy; ctx.fillRect(x0 + bw * (q / prot.total), 44, bw * (rest / prot.total), 34);
  ctx.fillStyle = '#fff'; ctx.font = '12px system-ui'; ctx.fillText('≈ 99 % : énergie du mouvement des quarks et du champ de gluons (interaction forte, E = mc²)', x0 + 8 + bw * (q / prot.total), 66);
  ctx.fillStyle = PAL.burg; ctx.fillText('≈ 1 %', x0, 98); ctx.fillStyle = PAL.ink2; ctx.fillText('masses des 3 quarks de valence (u, u, d) : ≈ 9 MeV — d’origine « Higgs »', x0 + 40, 98);
  ctx.fillStyle = PAL.ink; ctx.font = '14px system-ui'; ctx.fillText('Masse de l’électron : élémentaire, aucun constituant connu', x0, 140);
  const m = C.values.yuk, y = P.yukawa(m); ctx.font = '13px system-ui'; ctx.fillStyle = PAL.ink2; ctx.fillText('m = y · v / √2 : la masse d’une particule élémentaire est proportionnelle à son couplage y au champ de Higgs (v = 246 GeV).', x0, 166);
  const names = [['électron', 0.511], ['muon', 105.66], ['quark b', 4180], ['boson W', 80379], ['quark top', 172760]], lg = Math.log10, L0 = -0.5, L1 = 5.5;
  ctx.strokeStyle = PAL.ink; ctx.beginPath(); ctx.moveTo(x0, 220); ctx.lineTo(x0 + bw, 220); ctx.stroke();
  names.forEach(([n, mm], i) => { const x = x0 + bw * (lg(mm) - L0) / (L1 - L0); ctx.fillStyle = PAL.gold; ctx.beginPath(); ctx.arc(x, 220, 5, 0, 7); ctx.fill(); ctx.fillStyle = PAL.ink2; ctx.font = '11px system-ui'; ctx.textAlign = 'center'; ctx.fillText(n, x, 210 - (i % 2) * 16); });
  const xs = x0 + bw * (lg(m) - L0) / (L1 - L0); ctx.fillStyle = PAL.burg; ctx.beginPath(); ctx.moveTo(xs, 228); ctx.lineTo(xs - 7, 242); ctx.lineTo(xs + 7, 242); ctx.fill();
  C.setReadout('r', { a: 'Couplage de Yukawa y = m√2 / v', b: sci(y, 3), c: `rapport à l’électron : ×${sci(m / 0.511, 2)}` });
  plot.setup({ xlim: [-0.5, 5.5], ylim: [-7, 0.5], xlabel: 'log₁₀ de la masse (MeV)', ylabel: 'log₁₀ du couplage y', xticks: [0, 1, 2, 3, 4, 5], yticks: [-6, -4, -2, 0] }); plot.redraw = draw; plot.frame(); plot.line([-0.5, 5.5], [Math.log10(P.yukawa(10 ** -0.5)), Math.log10(P.yukawa(10 ** 5.5))], { color: PAL.navy, width: 1.6, dash: [5, 4] });
  names.forEach(([n, mm]) => plot.points([lg(mm)], [Math.log10(P.yukawa(mm))], { color: PAL.gold, r: 5 })); plot.points([lg(m)], [Math.log10(y)], { color: PAL.burg, r: 7 }); plot.endClip();
  note.innerHTML = '<b>Deux origines de la masse.</b> (1) <b>Proton</b> : presque toute la masse est de l’<b>énergie de liaison</b> (E = mc²) ; les quarks ne pèsent que ≈ 1 % (le Higgs n’explique donc pas la masse de la matière ordinaire). (2) Particules <b>élémentaires</b> (électron, quarks, W, Z) : la masse vient de l’<b>interaction avec le champ de Higgs</b>. L’électron n’a pas de « constituants » : on explique sa masse par un <b>couplage</b> minuscule (≈ 3×10⁻⁶). Le photon ne s’y couple pas : masse nulle.';
}
function draw() { const { ctx, w, h } = hv; ctx.clearRect(0, 0, w, h); if (tab === 'carte') drawCarte(ctx, w); else if (tab === 'diag') drawDiagram(ctx, w, h); else if (tab === 'regles') drawRules(ctx, w, h); else drawMass(ctx, w); }
cv.addEventListener('click', (e) => { if (tab !== 'carte') return; const r = cv.getBoundingClientRect(), keys = Object.keys(P.PARTICLES), cols = Math.max(2, Math.floor(hv.w / 190)), cw = (hv.w - 20) / cols, i = Math.floor((e.clientX - r.left - 10) / cw) + cols * Math.floor((e.clientY - r.top - 10) / 100); if (keys[i]) { sel = keys[i]; draw(); } });
C.onChange(draw); setTab(new URLSearchParams(location.hash.slice(1)).get('tab') || 'carte');
