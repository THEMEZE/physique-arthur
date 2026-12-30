import { appShell, Plot, fitCanvas, el, legend, fr, PAL, readHash } from '../lib/ui.js';
import { Rng } from '../phys/rng.js';
import * as S from '../phys/spin.js';

const { stage, panel, controls: C } = appShell({ titre: 'Stern–Gerlach : le spin et les mesures successives', eyebrow: 'Laboratoire', badge: 'sim' });
const cvA = el('canvas'), cvH = el('canvas'), cvW = el('canvas'), legTab = legend([['quantique (spin 1/2 : deux résultats)', PAL.burg], ['classique (moment magnétique orientable : continu)', PAL.navy, true]]);
let tabSG = 'exp';
const noteW = el('div', { class: 'note', style: 'font-size:.88rem;display:none' });
const tabsSG = el('div', { class: 'tabs' }, [['exp', 'L’expérience'], ['why', 'Pourquoi un atome neutre est-il dévié ?']].map(([k, l]) => el('button', { 'data-k': k, class: k === 'exp' ? 'on' : '', onclick: () => { tabSG = k; [...tabsSG.children].forEach((b) => b.classList.toggle('on', b.dataset.k === k)); [cvA, legTab, cvH].forEach((e) => { e.style.display = k === 'exp' ? '' : 'none'; }); cvW.style.display = noteW.style.display = k === 'why' ? '' : 'none'; if (k === 'why') drawWhy(); else { drawApp(); drawHist(); } } }, l)));
cvW.style.display = 'none';
stage.append(tabsSG, cvA, legTab, cvH, cvW, noteW);
const hA = fitCanvas(cvA, 0.36, () => drawApp()), plot = new Plot(cvH, { aspect: 0.32 }), hW = fitCanvas(cvW, 0.9, () => drawWhy());
let rng = new Rng(), run = null;
const nStages = () => +C.values.ns;

C.section('Appareils')
  .select({ id: 'ns', label: 'Nombre d’analyseurs', options: [{ value: 1, label: '1 (mesure simple)' }, { value: 2, label: '2' }, { value: 3, label: '3' }], value: 3 })
  .slider({ id: 't1', label: 'Axe de l’analyseur 1 (0° = z, 90° = x)', min: 0, max: 180, step: 1, value: 0, unit: '°', fmt: (v) => fr(v, 0) })
  .slider({ id: 't2', label: 'Axe de l’analyseur 2', min: 0, max: 180, step: 1, value: 90, unit: '°', fmt: (v) => fr(v, 0) })
  .slider({ id: 't3', label: 'Axe de l’analyseur 3', min: 0, max: 180, step: 1, value: 0, unit: '°', fmt: (v) => fr(v, 0) })
  .toggle({ id: 'block', label: 'Ne garder que le faisceau « haut » (+) aux étages 1 et 2', value: true })
  .select({ id: 'preset', label: 'Scénarios', options: [{ value: '', label: '— choisir —' }, { value: 'zxz', label: 'z → x → z (le fameux trio)' }, { value: 'zz', label: 'z → z (mesure répétée)' }, { value: 'z45', label: 'z → 45° → z' }, { value: 'simple', label: 'Un seul analyseur' }], value: '' })
  .section('Envoi des atomes')
  .buttons([{ label: '+1', onclick: () => fire(1) }, { label: '+100', onclick: () => fire(100) }, { label: '+2000', primary: true, onclick: () => fire(2000) }])
  .buttons([{ label: 'Effacer', onclick: () => reset() }, { label: 'Nouveau tirage', onclick: () => { rng = new Rng(); reset(); } }])
  .section('Lecture')
  .readout('r', [['Atomes émis', 'N'], ['Atteignent le dernier étage', 'M'], ['Dernier étage : haut / bas', 'ud'], ['Probabilité quantique attendue (haut)', 'p'], ['Prévision classique du dernier étage', 'cl']])
  .note('Le four émet des atomes d’orientation de spin <b>non préparée</b>. Un analyseur ne fournit que deux résultats (± ħ/2 selon son axe). Le « spin » n’est pas une petite boule qui tourne : on le décrit par un état quantique à deux composantes.')
  .note('Dans le modèle classique, le moment magnétique garde son orientation et la déviation μ·n est <b>continue</b> ; filtrer sur z ne détruit pas l’information sur z. Dans le modèle quantique, la mesure selon x la <b>détruit</b>.', 'warn');

function reset() { run = { N: 0, stat: [], quantum: [0, 0], classical: new Float64Array(24), qpos: new Float64Array(24), M: 0, up: 0, mC: 0 }; drawApp(); drawHist(); update(); }
const axisOf = (k) => S.axis((C.values['t' + k] * Math.PI) / 180, 0);
function fire(n) {
  const ns = nStages(), blk = C.values.block;
  for (let i = 0; i < n; i++) {
    run.N++;
    const mu = rng.unitVector(); let st = mu.slice(), alive = true, res = 0;                       // quantique : on part d'une direction aléatoire (pas d'information sur z, mélange statistique)
    for (let k = 1; k <= ns && alive; k++) {
      const m = S.measureQuantum(st, axisOf(k), rng); st = m.state; res = m.result; (run.stat[k] = run.stat[k] || [0, 0])[res > 0 ? 0 : 1]++;
      if (k < ns && blk && res < 0) alive = false;
    }
    if (alive) { run.M++; if (res > 0) run.up++; const y = res + 0.05 * rng.normal(); run.qpos[Math.max(0, Math.min(23, Math.floor(((y + 1.2) / 2.4) * 24)))]++; }
    let ok = true, d = 0;                                                                           // classique : μ garde son orientation
    for (let k = 1; k <= ns && ok; k++) { d = S.deflectionClassical(mu, axisOf(k)); if (k < ns && blk && d < 0) ok = false; }
    if (ok) { run.mC++; run.classical[Math.max(0, Math.min(23, Math.floor(((d + 1.2) / 2.4) * 24)))]++; }
  }
  update(); drawApp(); drawHist();
}
function update() {
  const ns = nStages(), blk = C.values.block; let pAttendue = '—', cl = '—';
  if (ns >= 2) { const dth = ((C.values['t' + ns] - C.values['t' + (ns - 1)]) * Math.PI) / 180; pAttendue = blk || ns === 2 ? fr(S.malus(dth) * 100, 1) + ' %' : '—'; }
  else pAttendue = '50,0 % (source non polarisée)';
  cl = 'déviation continue entre −1 et +1';
  if (ns === 3 && blk && C.values.t3 === C.values.t1) cl = '100 % en haut (μ garde sa composante)';
  else if (ns === 2 && blk && C.values.t2 === C.values.t1) cl = '100 % en haut';
  C.setReadout('r', { N: String(run.N), M: String(run.M), ud: `${run.up} / ${run.M - run.up}`, p: pAttendue, cl });
}
function drawApp() {
  const { ctx, w, h } = hA; ctx.clearRect(0, 0, w, h); const ns = nStages(), blk = C.values.block, xs = 54, xe = w - 50, cy = h / 2, step = (xe - xs - 40) / ns;
  ctx.font = '12px system-ui'; ctx.fillStyle = PAL.ink; ctx.textAlign = 'center'; ctx.fillStyle = PAL.ink2; ctx.fillRect(xs - 24, cy - 14, 28, 28); ctx.fillStyle = '#fff'; ctx.fillText('four', xs - 10, cy + 4);
  let x = xs + 10; ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2;
  for (let k = 1; k <= ns; k++) {
    const x0 = x + 14, x1 = x0 + step * 0.45, st = run?.stat[k] || [0, 0];
    ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, cy); ctx.lineTo(x0, cy); ctx.stroke();
    ctx.fillStyle = PAL.paper; ctx.strokeStyle = PAL.ink; ctx.strokeRect(x0, cy - 36, step * 0.45, 72); ctx.fillStyle = PAL.navy; ctx.fillRect(x0, cy - 36, step * 0.45, 12); ctx.fillStyle = PAL.burg; ctx.fillRect(x0, cy + 24, step * 0.45, 12);
    ctx.fillStyle = PAL.ink; ctx.fillText(`analyseur ${k}`, (x0 + x1) / 2, cy - 44); ctx.fillText(`axe ${fr(C.values['t' + k], 0)}°`, (x0 + x1) / 2, cy + 52);
    const last = k === ns, xo = x1 + step * 0.35;
    for (const [dy, lab, cnt, kept] of [[-26, '+', st[0], true], [26, '−', st[1], !(blk && !last)]]) { ctx.strokeStyle = kept ? PAL.burg : PAL.ink3; ctx.lineWidth = kept ? 2 : 1.2; ctx.setLineDash(kept ? [] : [3, 3]); ctx.beginPath(); ctx.moveTo(x1, cy); ctx.lineTo(xo, cy + dy); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = PAL.ink; ctx.textAlign = 'left'; ctx.fillText(`${lab} ${cnt}`, xo + 4, cy + dy + 4); if (!kept) { ctx.fillStyle = PAL.ink3; ctx.fillText('bloqué', xo + 4, cy + dy + 18); } ctx.textAlign = 'center'; }
    ctx.strokeStyle = PAL.burg; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(xo, cy - 26); ctx.lineTo(Math.min(xo + step * 0.1, xo + 20), cy - 26); ctx.stroke();
    x = x + step; ctx.beginPath(); ctx.strokeStyle = PAL.burg; if (k < ns) { ctx.moveTo(xo, cy - 26); ctx.lineTo(x + 6, cy); ctx.stroke(); }
  }
}
function drawHist() {
  const nb = 24, xs = Array.from({ length: nb }, (_, i) => -1.2 + (i + 0.5) * (2.4 / nb));
  plot.setup({ xlim: [-1.2, 1.2], ylim: [0, 1.05], xlabel: 'déviation sur l’écran du dernier étage (↓ bas … haut ↑)', ylabel: 'fraction des atomes', yfmt: (v) => fr(v, 1) }); plot.redraw = drawHist; plot.frame();
  const mC = Math.max(1, run.mC), mQ = Math.max(1, run.M), cl = Array.from(run.classical, (v) => v / mC), q = Array.from(run.qpos, (v) => v / mQ);
  plot.bars(xs, q, 2.4 / nb * 0.9, { color: PAL.burg, alpha: 0.85 });
  plot.line(xs, cl.map((v) => v * 1), { color: PAL.navy, width: 2, dash: [6, 4] }); plot.points(xs, cl, { color: PAL.navy, r: 2.5 });
  plot.endClip();
}
function drawWhy() {
  const { ctx, w, h } = hW; ctx.clearRect(0, 0, w, h); if (tabSG !== 'why') return;
  const mu = 9.274e-24, grad = 1000, mAg = 107.87 * 1.6605e-27, F = mu * grad, a = F / mAg, v = 500, L = 0.035, d = 0.5 * a * (L / v) ** 2;
  ctx.fillStyle = PAL.ink; ctx.font = '14px system-ui'; ctx.textAlign = 'left'; ctx.fillText('1 · Un petit aimant (dipôle) dans un champ magnétique', 20, 26);
  const arrow = (x0, y0, x1, y1, col) => { ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); const an = Math.atan2(y1 - y0, x1 - x0); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - 7 * Math.cos(an - .4), y1 - 7 * Math.sin(an - .4)); ctx.lineTo(x1 - 7 * Math.cos(an + .4), y1 - 7 * Math.sin(an + .4)); ctx.fill(); };
  const box = (x, y, bw, bh, title, up, low, txt) => { ctx.strokeStyle = PAL.rule; ctx.strokeRect(x, y, bw, bh); ctx.fillStyle = PAL.ink2; ctx.font = '12px system-ui'; ctx.textAlign = 'center'; ctx.fillText(title, x + bw / 2, y + 16); const cx = x + bw / 2, cy = y + bh / 2 + 6;
    ctx.strokeStyle = 'rgba(80,86,107,.35)'; ctx.lineWidth = 1; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(x + 20, y + 40 + k * 34); ctx.lineTo(x + bw - 20, y + 40 + k * 34); ctx.stroke(); }
    ctx.fillStyle = '#c33'; ctx.fillRect(cx - 6, cy - 34, 12, 32); ctx.fillStyle = '#336'; ctx.fillRect(cx - 6, cy + 2, 12, 32); ctx.fillStyle = '#fff'; ctx.font = '10px system-ui'; ctx.fillText('N', cx, cy - 14); ctx.fillText('S', cx, cy + 22);
    arrow(cx + 24, cy - 30, cx + 24, cy - 30 - up, '#c33'); arrow(cx + 24, cy + 30, cx + 24, cy + 30 + low, '#336'); ctx.fillStyle = PAL.ink; ctx.font = '12px system-ui'; ctx.fillText(txt, cx, y + bh - 10); };
  box(20, 40, w / 2 - 30, 200, 'Champ UNIFORME : forces égales et opposées', 38, 38, 'force totale = 0 (il ne fait que s’orienter)'); box(w / 2 + 10, 40, w / 2 - 30, 200, 'Champ NON UNIFORME : forces inégales', 22, 56, 'force totale ≠ 0 : F = μ · dB/dz');
  ctx.fillStyle = PAL.ink; ctx.font = '14px system-ui'; ctx.textAlign = 'left'; ctx.fillText('2 · Combien dévie un atome d’argent ? (valeurs de l’expérience de 1922)', 20, 280);
  ctx.font = '13px system-ui'; ctx.fillStyle = PAL.ink2; [`μ ≈ 1 magnéton de Bohr = 9,27×10⁻²⁴ J/T ; gradient dB/dz ≈ ${grad} T/m`, `F = μ dB/dz ≈ ${F.toExponential(2)} N ; masse ≈ 1,8×10⁻²⁵ kg → a ≈ ${fr(a / 1000, 0)}×10³ m/s²`, `Vitesse ≈ ${v} m/s sur L = 3,5 cm → déviation ≈ ${fr(d * 1000, 2)} mm : visible, comme observé.`].forEach((l, i) => ctx.fillText(l, 30, 304 + i * 20));
  ctx.fillStyle = PAL.ink; ctx.font = '14px system-ui'; ctx.fillText('3 · Qui porte le moment magnétique de l’atome neutre d’argent ?', 20, 392);
  const bars = [['spin du 47ᵉ électron (5s, non apparié)', 1, PAL.burg], ['46 autres électrons (appariés : s’annulent)', 0, PAL.ink3], ['spin du noyau (¹⁰⁷Ag, spin ½)', 6.1e-5, PAL.navy]], bx = 330, bw2 = w - bx - 30;
  bars.forEach(([lab, val, col], i) => { const y = 410 + i * 30; ctx.fillStyle = PAL.ink; ctx.font = '12px system-ui'; ctx.textAlign = 'left'; ctx.fillText(lab, 30, y + 14); ctx.fillStyle = '#e8e4d6'; ctx.fillRect(bx, y, bw2, 18); ctx.fillStyle = col; ctx.fillRect(bx, y, val > 0 ? bw2 * Math.max(0.004, (Math.log10(val) + 5) / 5) : 0, 18); ctx.fillStyle = PAL.ink; ctx.fillText(val > 0 ? (val === 1 ? '1 μB' : val.toExponential(1) + ' μB') : '≈ 0', bx + 6, y + 13); });
  ctx.fillStyle = PAL.ink2; ctx.font = '11px system-ui'; ctx.fillText('(échelle logarithmique de 10⁻⁵ à 1 μB)', bx, 506);
  noteW.innerHTML = '<b>Neutre ne veut pas dire sans aimantation.</b> La force de Lorentz qv×B est nulle pour un atome neutre, mais un <b>dipôle magnétique</b> n’a pas besoin de charge nette. Dans un champ non uniforme, il subit F = μ dB/dz. <b>Pour l’argent</b> : 46 électrons sont appariés (spins opposés, moments qui s’annulent) ; le 47ᵉ, dans l’orbitale 5s (moment orbital nul), a un <b>spin ½</b> donc un moment ≈ 1 μB. Le <b>spin du noyau</b> compte ≈ 10 000 fois moins. <b>Le spin n’est pas une charge</b> : comme la masse et la charge, c’est une propriété intrinsèque de la particule (sa « carte d’identité »), qui se manifeste ici par un moment magnétique.';
}
C.onChange((id) => { if (id === 'preset') { const P = { zxz: [3, 0, 90, 0, true], zz: [2, 0, 0, 0, true], z45: [3, 0, 45, 0, true], simple: [1, 0, 0, 0, false] }[C.values.preset]; if (!P) return; C.set('ns', P[0], true); C.set('t1', P[1], true); C.set('t2', P[2], true); C.set('t3', P[3], true); C.set('block', P[4], true); } reset(); });
const h0 = readHash(); if (h0.s) { C.set('preset', h0.s, true); C.values.preset = h0.s; C.onChange; }
reset();
if (new URLSearchParams(location.hash.slice(1)).get('tab') === 'why') setTimeout(() => tabsSG.querySelector('[data-k=why]').click(), 50);
