// Appareil de Mermin : 3 réglages, 2 couleurs. Même réglage ⇒ même couleur ; réglages différents ⇒ ≥ 1/3 (instructions cachées) ou 1/4 (quantique).
import { pairQuantum } from './bell.js';
export const ANGLES = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3];
export const INSTRUCTIONS = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => [(n >> 2) & 1, (n >> 1) & 1, n & 1]);
export const sameFractionDifferent = (ins) => { let s = 0, n = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (i !== j) { n++; if (ins[i] === ins[j]) s++; } return s / n; };
const blank = () => ({ same: 0, diff: 0, sameSet: [0, 0], n: 0 });
export function runClassical(rng, nPairs) {
  const st = blank();
  for (let k = 0; k < nPairs; k++) { const ins = rng.pick(INSTRUCTIONS), i = Math.floor(rng.next() * 3), j = Math.floor(rng.next() * 3); st.n++;
    if (i === j) { st.sameSet[1]++; if (ins[i] === ins[j]) st.sameSet[0]++; } else { st.diff++; if (ins[i] === ins[j]) st.same++; } }
  return st;
}
export function runQuantum(rng, nPairs) {
  const st = blank();
  for (let k = 0; k < nPairs; k++) { const i = Math.floor(rng.next() * 3), j = Math.floor(rng.next() * 3), [A, B] = pairQuantum(ANGLES[i], ANGLES[j], rng), colB = -B; st.n++;
    if (i === j) { st.sameSet[1]++; if (A === colB) st.sameSet[0]++; } else { st.diff++; if (A === colB) st.same++; } }
  return st;
}
export const CHSH_CLASSICAL = 0.75, CHSH_QUANTUM = Math.cos(Math.PI / 8) ** 2;
