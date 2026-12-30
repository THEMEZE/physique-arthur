import { appShell, Plot, fitCanvas, el, fr, PAL, readHash } from '../lib/ui.js';
import { Rng } from '../phys/rng.js';
import * as M from '../phys/mermin.js';
import { pairQuantum } from '../phys/bell.js';

const { stage, panel, controls: C } = appShell({ titre: 'L’appareil de Mermin : pourquoi aucune « instruction cachée » ne marche', eyebrow: 'Laboratoire', badge: 'sim' });
let tab = 'appareil';
const tabs = el('div', { class: 'tabs' }, [['appareil', 'L’appareil'], ['instr', 'Instructions cachées'], ['jeu', 'Le jeu CHSH']].map(([k, l]) => el('button', { 'data-k': k, onclick: () => setTab(k) }, l)));
const cv = el('canvas'), note = el('div', { class: 'note', style: 'font-size:.88rem' });
stage.append(tabs, cv, note);
const hv = fitCanvas(cv, 0.5, () => draw());
let rng = new Rng(), st, last = null, weights = new Array(8).fill(1), gameStats = { n: 0, wq: 0 };
function reset() { st = { same: 0, diff: 0, sameSet: [0, 0], n: 0 }; last = null; gameStats = { n: 0, wq: 0 }; draw(); }
C.section('Source de paires')
  .select({ id: 'model', label: 'Ce qui produit les couleurs', options: [{ value: 'q', label: 'Paires intriquées (physique quantique)' }, { value: 'c', label: 'Instructions cachées (jeux d’instructions)' }], value: 'q' })
  .section('Lancers')
  .buttons([{ label: '+1 paire', onclick: () => fire(1) }, { label: '+100', onclick: () => fire(100) }, { label: '+5000', primary: true, onclick: () => fire(5000) }])
  .buttons([{ label: 'Jouer 2000 parties (jeu CHSH)', onclick: () => { for (let i = 0; i < 2000; i++) { gameStats.n++; if (rng.next() < M.CHSH_QUANTUM) gameStats.wq++; } setTab('jeu'); } }])
  .buttons([{ label: 'Effacer', onclick: () => reset() }, { label: 'Nouveau tirage', onclick: () => { rng = new Rng(); reset(); } }])
  .section('Lecture').readout('r', [['Paires', 'n'], ['Même réglage → même couleur', 'same'], ['Réglages différents → même couleur', 'diff'], ['Borne « instructions cachées »', 'b'], ['Prévision quantique', 'q']])
  .note('Règle : <b>même réglage → toujours la même couleur</b>. On regarde les cas où les réglages sont <b>différents</b>. Avec une instruction écrite à l’avance, au moins <b>1/3</b> des cas donnent la même couleur. La nature en donne <b>1/4</b>.');
function onePair() {
  if (C.values.model === 'q') { const i = Math.floor(rng.next() * 3), j = Math.floor(rng.next() * 3), [A, B] = pairQuantum(M.ANGLES[i], M.ANGLES[j], rng); return { i, j, A: A > 0 ? 1 : 0, B: -B > 0 ? 1 : 0 }; }
  const ins = rng.pick(M.INSTRUCTIONS), i = Math.floor(rng.next() * 3), j = Math.floor(rng.next() * 3); return { i, j, A: ins[i], B: ins[j] };
}
function fire(n) { for (let k = 0; k < n; k++) { const p = onePair(); st.n++; last = p; if (p.i === p.j) { st.sameSet[1]++; if (p.A === p.B) st.sameSet[0]++; } else { st.diff++; if (p.A === p.B) st.same++; } } draw(); }
function setTab(k) { tab = k; [...tabs.children].forEach((b) => b.classList.toggle('on', b.dataset.k === k)); draw(); }
function box(ctx, x, y, label, lamp, sw) {
  ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2; ctx.fillStyle = PAL.card; ctx.fillRect(x, y, 130, 120); ctx.strokeRect(x, y, 130, 120);
  ctx.fillStyle = PAL.ink; ctx.font = '13px system-ui'; ctx.textAlign = 'center'; ctx.fillText(label, x + 65, y - 8);
  for (let i = 0; i < 3; i++) { const cx = x + 30 + i * 35; ctx.beginPath(); ctx.arc(cx, y + 30, 11, 0, 7); ctx.fillStyle = sw === i ? PAL.navy : '#fff'; ctx.fill(); ctx.stroke(); ctx.fillStyle = sw === i ? '#fff' : PAL.ink; ctx.fillText(i + 1, cx, y + 34); }
  ctx.beginPath(); ctx.arc(x + 65, y + 82, 20, 0, 7); ctx.fillStyle = lamp === 1 ? '#d33' : lamp === 0 ? '#2a9d3f' : '#ddd'; ctx.fill(); ctx.stroke();
}
function drawDevice(ctx, w, h) {
  const cx = w / 2, y = h * 0.2; box(ctx, cx - 250, y, 'Alice', last?.A, last?.i); box(ctx, cx + 120, y, 'Bob', last?.B, last?.j);
  ctx.fillStyle = PAL.burg; ctx.beginPath(); ctx.arc(cx, y + 60, 16, 0, 7); ctx.fill(); ctx.fillStyle = PAL.ink; ctx.textAlign = 'center'; ctx.fillText('source', cx, y + 100);
  ctx.strokeStyle = PAL.ink3; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(cx - 16, y + 60); ctx.lineTo(cx - 120, y + 60); ctx.moveTo(cx + 16, y + 60); ctx.lineTo(cx + 120, y + 60); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = PAL.ink2; ctx.font = '12px system-ui'; ctx.fillText('Les deux boîtes ne communiquent pas : un sélecteur à 3 positions et une lampe rouge ou verte chacune.', cx, h - 14);
  const rows = ['mêmes réglages (1-1, 2-2, 3-3)', 'réglages différents (1-2, 1-3, 2-3…)'], vals = [st.sameSet[1] ? st.sameSet[0] / st.sameSet[1] : null, st.diff ? st.same / st.diff : null];
  rows.forEach((lab, k) => { const y0 = h * 0.62 + k * 34; ctx.textAlign = 'left'; ctx.fillStyle = PAL.ink; ctx.fillText(lab, 20, y0 + 14); ctx.fillStyle = '#e8e4d6'; ctx.fillRect(280, y0, w - 320, 20); if (vals[k] !== null) { ctx.fillStyle = k ? PAL.burg : PAL.teal; ctx.fillRect(280, y0, (w - 320) * vals[k], 20); ctx.fillStyle = '#fff'; ctx.fillText(fr(100 * vals[k], 1) + ' % de même couleur', 286, y0 + 14); } });
  ctx.strokeStyle = PAL.navy; ctx.lineWidth = 2; for (const [v, lab] of [[1 / 3, '1/3 (borne)'], [0.25, '1/4 (quantique)']]) { const x = 280 + (w - 320) * v; ctx.beginPath(); ctx.moveTo(x, h * 0.62 + 30); ctx.lineTo(x, h * 0.62 + 58); ctx.stroke(); ctx.fillStyle = PAL.navy; ctx.font = '11px system-ui'; ctx.fillText(lab, x - 20, h * 0.62 + (v > 0.3 ? 84 : 72)); }
  note.innerHTML = 'Lance quelques milliers de paires. Quand les réglages sont <b>les mêmes</b>, les couleurs sont <b>toujours</b> identiques. Quand ils sont <b>différents</b>, elles sont identiques dans <b>1/4</b> des cas avec des paires intriquées, mais jamais en dessous de <b>1/3</b> avec des instructions cachées.';
}
function drawInstr(ctx, w, h) {
  ctx.font = '13px system-ui'; ctx.fillStyle = PAL.ink; ctx.textAlign = 'left'; ctx.fillText('Un jeu d’instructions = la couleur montrée pour chaque réglage (1, 2, 3).', 14, 22);
  const sw = (w - 40) / 8, tot = weights.reduce((a, b) => a + b, 0);
  M.INSTRUCTIONS.forEach((ins, k) => { const x = 20 + k * sw, f = M.sameFractionDifferent(ins);
    ins.forEach((c, i) => { ctx.fillStyle = c ? '#d33' : '#2a9d3f'; ctx.beginPath(); ctx.arc(x + 14, 55 + i * 26, 9, 0, 7); ctx.fill(); ctx.fillStyle = PAL.ink2; ctx.font = '10px system-ui'; ctx.fillText(i + 1, x + 28, 59 + i * 26); });
    ctx.fillStyle = PAL.ink; ctx.font = '11px system-ui'; ctx.fillText('même : ' + fr(100 * f, 0) + ' %', x - 2, 150); ctx.fillStyle = '#e8e4d6'; ctx.fillRect(x, 160, sw - 8, 12); ctx.fillStyle = PAL.navy; ctx.fillRect(x, 160, (sw - 8) * (weights[k] / tot), 12); });
  const mean = weights.reduce((s, wt, k) => s + (wt / tot) * M.sameFractionDifferent(M.INSTRUCTIONS[k]), 0);
  ctx.fillStyle = PAL.ink; ctx.font = '14px system-ui'; ctx.fillText(`Avec ces probabilités : même couleur dans ${fr(100 * mean, 1)} % des cas à réglages différents.`, 20, h * 0.65);
  ctx.fillStyle = PAL.teal; ctx.fillText('≥ 33,3 % : impossible de descendre sous 1/3.', 20, h * 0.65 + 24);
  ctx.fillStyle = PAL.ink2; ctx.font = '12px system-ui'; ctx.fillText('Clique sur une colonne pour augmenter la probabilité de ce jeu ; double-clique pour la diminuer.', 20, h - 14);
  note.innerHTML = 'Un jeu « rouge-rouge-vert » donne la même couleur pour 1 couple de réglages différents sur 3 ; « tout rouge » pour 3 sur 3. <b>Quelle que soit la façon de mélanger les 8 jeux, la moyenne ne descend jamais sous 1/3.</b> La nature fait 1/4.';
}
function drawGame(ctx, w, h) {
  ctx.font = '13px system-ui'; ctx.fillStyle = PAL.ink; ctx.textAlign = 'left';
  ['Jeu : Alice et Bob reçoivent chacun un bit (x, y) au hasard et répondent par un bit (a, b), sans communiquer.', 'Ils gagnent si  a ⊕ b = x · y.', 'Meilleure stratégie à instructions cachées : 75 %.  Avec des paires intriquées : cos²(π/8) ≈ 85,4 %.'].forEach((l, i) => ctx.fillText(l, 20, 30 + i * 24));
  [['instructions cachées (max)', 0.75, PAL.navy], ['intrication quantique', M.CHSH_QUANTUM, PAL.burg], ['parties simulées (quantique)', gameStats.n ? gameStats.wq / gameStats.n : 0, PAL.teal]].forEach(([lab, v, col], i) => { const y0 = 140 + i * 40; ctx.fillStyle = PAL.ink; ctx.fillText(lab, 20, y0 + 14); ctx.fillStyle = '#e8e4d6'; ctx.fillRect(250, y0 - 2, w - 290, 22); ctx.fillStyle = col; ctx.fillRect(250, y0 - 2, (w - 290) * v, 22); ctx.fillStyle = '#fff'; ctx.fillText(fr(100 * v, 1) + ' %', 256, y0 + 14); });
  note.innerHTML = 'Clique « Jouer 2000 parties » : les paires intriquées gagnent environ 85 % du temps, ce qu’aucune stratégie préparée à l’avance ne peut faire. <i>(Ce n’est pas une communication : chaque joueur ignore la carte de l’autre.)</i>';
}
function draw() {
  const { ctx, w, h } = hv; ctx.clearRect(0, 0, w, h);
  C.setReadout('r', { n: String(st.n), same: st.sameSet[1] ? fr((100 * st.sameSet[0]) / st.sameSet[1], 1) + ' %' : '—', diff: st.diff ? fr((100 * st.same) / st.diff, 1) + ' %' : '—', b: '≥ 33,3 %', q: '25 %' });
  if (tab === 'appareil') drawDevice(ctx, w, h); else if (tab === 'instr') drawInstr(ctx, w, h); else drawGame(ctx, w, h);
}
const hit = (e) => { const r = cv.getBoundingClientRect(); return Math.floor((e.clientX - r.left - 20) / ((hv.w - 40) / 8)); };
cv.addEventListener('click', (e) => { if (tab !== 'instr') return; const k = hit(e); if (k >= 0 && k < 8) { weights[k] += 1; draw(); } });
cv.addEventListener('dblclick', (e) => { if (tab !== 'instr') return; const k = hit(e); if (k >= 0 && k < 8) { weights[k] = Math.max(0.05, weights[k] - 1.5); draw(); } });
C.onChange(() => reset());
reset(); setTab(readHash().tab || 'appareil');
