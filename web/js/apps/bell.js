import { appShell, Plot, fitCanvas, el, legend, fr, PAL } from '../lib/ui.js';
import { Rng } from '../phys/rng.js';
import * as B from '../phys/bell.js';

const { stage, panel, controls: C } = appShell({ titre: 'Intrication et inégalités de Bell (CHSH)', eyebrow: 'Laboratoire', badge: 'sim' });
const cvPlot = el('canvas'), cvS = el('canvas');
stage.append(cvS, legend([['quantique : E = −cos(a−b)', PAL.burg], ['meilleure « variable cachée » locale simple', PAL.navy, true], ['corrélations mesurées', PAL.teal]]), cvPlot);
const hS = fitCanvas(cvS, 0.19, () => drawS()), plot = new Plot(cvPlot, { aspect: 0.46 });
let rng = new Rng(), st, marg;
const KEYS = ['ab', 'ab2', 'a2b', 'a2b2'], rad = (d) => (d * Math.PI) / 180;

C.section('Orientations des analyseurs')
  .slider({ id: 'a', label: 'Alice, réglage a', min: 0, max: 180, step: 1, value: 0, unit: '°', fmt: (v) => fr(v, 0) })
  .slider({ id: 'a2', label: 'Alice, réglage a′', min: 0, max: 180, step: 1, value: 90, unit: '°', fmt: (v) => fr(v, 0) })
  .slider({ id: 'b', label: 'Bob, réglage b', min: 0, max: 180, step: 1, value: 45, unit: '°', fmt: (v) => fr(v, 0) })
  .slider({ id: 'b2', label: 'Bob, réglage b′', min: 0, max: 180, step: 1, value: 135, unit: '°', fmt: (v) => fr(v, 0) })
  .buttons([{ label: 'Angles optimaux CHSH', onclick: () => { C.set('a', 0, true); C.set('a2', 90, true); C.set('b', 45, true); C.set('b2', 135, true); reset(); } }])
  .section('Modèle')
  .select({ id: 'model', label: 'Source de paires', options: [{ value: 'q', label: 'Paires intriquées (état singulet)' }, { value: 'l', label: 'Modèle local à variable cachée' }], value: 'q' })
  .section('Mesures')
  .buttons([{ label: '+100 paires', onclick: () => fire(100) }, { label: '+10 000', primary: true, onclick: () => fire(10000) }])
  .buttons([{ label: 'Effacer', onclick: () => reset() }, { label: 'Nouveau tirage', onclick: () => { rng = new Rng(); reset(); } }])
  .section('Lecture')
  .readout('r', [['Paires mesurées', 'N'], ['S mesuré (±1σ)', 'S'], ['Borne locale', 'b2'], ['Maximum quantique', 'bq'], ['Alice : fraction de +1', 'mA'], ['… quand Bob utilise b / b′', 'mB']])
  .note('À chaque paire, Alice choisit au hasard <b>a</b> ou <b>a′</b>, Bob choisit <b>b</b> ou <b>b′</b>, chacun obtient +1 ou −1. On n’estime les corrélations qu’<b>en comparant les deux listes</b> après coup.')
  .note('<b>Pas de signalisation</b> : les résultats d’Alice seule restent 50 % / 50 % quel que soit le réglage de Bob. Seules les corrélations changent, et elles n’apparaissent qu’après comparaison par un canal ordinaire.', 'warn');

function reset() { st = new B.BellStats(); marg = { b: [0, 0], b2: [0, 0] }; drawS(); drawPlot(); upd(); }
function fire(n) {
  const v = C.values, angs = { a: rad(v.a), a2: rad(v.a2), b: rad(v.b), b2: rad(v.b2) }, gen = v.model === 'q' ? B.pairQuantum : B.pairLocal;
  for (let i = 0; i < n; i++) {
    const ka = rng.next() < 0.5 ? 'a' : 'a2', kb = rng.next() < 0.5 ? 'b' : 'b2', [A, Bv] = gen(angs[ka], angs[kb], rng);
    st.add(ka + kb, A, Bv); const m = marg[kb]; m[1]++; if (A > 0) m[0]++;
  }
  drawS(); drawPlot(); upd();
}
function Sval() {
  const E = KEYS.map((k) => st.E(k)); if (E.some((x) => !Number.isFinite(x))) return null;
  const S = E[0] - E[1] + E[2] + E[3], err = Math.sqrt(KEYS.reduce((s, k, i) => s + (1 - E[i] ** 2) / st.n[k], 0));
  return { S, err, E };
}
function upd() {
  const N = Object.values(st.n).reduce((a, b) => a + b, 0), s = Sval();
  const tot = marg.b[1] + marg.b2[1], plus = marg.b[0] + marg.b2[0];
  C.setReadout('r', { N: String(N), S: s ? `${fr(s.S, 3)} ± ${fr(s.err, 3)}` : '—', b2: '2', bq: fr(2 * Math.SQRT2, 3), mA: tot ? fr((100 * plus) / tot, 1) + ' %' : '—', mB: marg.b[1] && marg.b2[1] ? `${fr((100 * marg.b[0]) / marg.b[1], 1)} % / ${fr((100 * marg.b2[0]) / marg.b2[1], 1)} %` : '—' });
}
function drawS() {
  const { ctx, w, h } = hS; ctx.clearRect(0, 0, w, h); const s = Sval(), x0 = 70, x1 = w - 40, X = (v) => x0 + ((v + 3) / 6) * (x1 - x0), y = h * 0.5;
  ctx.fillStyle = 'rgba(31,95,107,.12)'; ctx.fillRect(X(-2), y - 18, X(2) - X(-2), 36); ctx.fillStyle = 'rgba(110,36,52,.10)'; ctx.fillRect(X(-2 * Math.SQRT2), y - 18, X(-2) - X(-2 * Math.SQRT2), 36); ctx.fillRect(X(2), y - 18, X(2 * Math.SQRT2) - X(2), 36);
  ctx.strokeStyle = PAL.ink; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.font = '11px system-ui'; ctx.fillStyle = PAL.ink2; ctx.textAlign = 'center';
  for (const v of [-2 * Math.SQRT2, -2, 0, 2, 2 * Math.SQRT2]) { ctx.beginPath(); ctx.moveTo(X(v), y - 5); ctx.lineTo(X(v), y + 5); ctx.stroke(); ctx.fillText(v === 0 ? '0' : fr(v, 2), X(v), y + 20); }
  const narrow = w < 640; ctx.fillStyle = PAL.teal; ctx.fillText(narrow ? 'théories locales' : 'S ∈ [−2 ; 2] : toute théorie locale à variables cachées', X(0), y - 24); ctx.fillStyle = PAL.burg; ctx.fillText(narrow ? 'viol.' : 'violation (quantique)', X(2.5), y - 24); ctx.fillText(narrow ? 'viol.' : 'violation', X(-2.5), y - 24);
  if (s) { ctx.fillStyle = PAL.ink; ctx.beginPath(); ctx.arc(X(Math.max(-3, Math.min(3, s.S))), y, 6, 0, 7); ctx.fill(); ctx.strokeStyle = PAL.ink; ctx.beginPath(); ctx.moveTo(X(s.S - s.err), y); ctx.lineTo(X(s.S + s.err), y); ctx.stroke(); }
  ctx.textAlign = 'left'; ctx.fillStyle = PAL.ink; if (w >= 640) ctx.fillText('S = E(a,b) − E(a,b′) + E(a′,b) + E(a′,b′)', 12, 16);
}
function drawPlot() {
  plot.setup({ xlim: [0, 180], ylim: [-1.1, 1.1], xlabel: 'angle entre les analyseurs (°)', ylabel: 'corrélation E', xticks: [0, 45, 90, 135, 180], yfmt: (v) => fr(v, 1) }); plot.redraw = drawPlot; plot.frame();
  plot.fn((x) => B.EQuantum(0, rad(x)), { color: PAL.burg, width: 2.4 }); plot.fn((x) => B.ELocal(0, rad(x)), { color: PAL.navy, width: 2, dash: [6, 4] });
  const v = C.values, ang = { a: v.a, a2: v.a2, b: v.b, b2: v.b2 };
  KEYS.forEach((k) => { if (!st.n[k]) return; const [p, q] = k === 'ab' ? ['a', 'b'] : k === 'ab2' ? ['a', 'b2'] : k === 'a2b' ? ['a2', 'b'] : ['a2', 'b2']; let d = Math.abs(ang[p] - ang[q]); const E = st.E(k), err = Math.sqrt((1 - E * E) / st.n[k]);
    plot.points([d], [E], { color: PAL.teal, r: 5 }); const { ctx } = plot.holder; ctx.strokeStyle = PAL.teal; ctx.beginPath(); ctx.moveTo(plot.X(d), plot.Y(E - err)); ctx.lineTo(plot.X(d), plot.Y(E + err)); ctx.stroke(); });
  plot.endClip();
}
C.onChange((id) => reset());
reset();
