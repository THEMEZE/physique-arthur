// Mini-simulateur de qubits (vecteur d'état complexe) pour la téléportation quantique.
// Convention : qubit 0 = bit de poids FAIBLE de l'indice. Amplitudes stockées en (re, im).
export class State {
  constructor(n) { this.n = n; this.re = new Float64Array(1 << n); this.im = new Float64Array(1 << n); this.re[0] = 1; }
  clone() { const s = new State(this.n); s.re.set(this.re); s.im.set(this.im); return s; }
  // Porte à un qubit : U = [[a,b],[c,d]] avec chaque entrée [re, im]
  apply1(q, U) {
    const [[ar, ai], [br, bi], [cr, ci], [dr, di]] = [U[0], U[1], U[2], U[3]];
    const m = 1 << q;
    for (let i = 0; i < 1 << this.n; i++) {
      if (i & m) continue;
      const j = i | m, xr = this.re[i], xi = this.im[i], yr = this.re[j], yi = this.im[j];
      this.re[i] = ar * xr - ai * xi + br * yr - bi * yi; this.im[i] = ar * xi + ai * xr + br * yi + bi * yr;
      this.re[j] = cr * xr - ci * xi + dr * yr - di * yi; this.im[j] = cr * xi + ci * xr + dr * yi + di * yr;
    }
  }
  cnot(ctrl, tgt) {
    const mc = 1 << ctrl, mt = 1 << tgt;
    for (let i = 0; i < 1 << this.n; i++) {
      if ((i & mc) && !(i & mt)) { const j = i | mt; [this.re[i], this.re[j]] = [this.re[j], this.re[i]]; [this.im[i], this.im[j]] = [this.im[j], this.im[i]]; }
    }
  }
  // Mesure en base de calcul : renvoie 0/1 et effondre l'état
  measure(q, rng) {
    const m = 1 << q; let p1 = 0;
    for (let i = 0; i < 1 << this.n; i++) if (i & m) p1 += this.re[i] ** 2 + this.im[i] ** 2;
    const out = rng.next() < p1 ? 1 : 0, norm = Math.sqrt(out ? p1 : 1 - p1);
    for (let i = 0; i < 1 << this.n; i++) {
      if (!!(i & m) !== !!out) { this.re[i] = 0; this.im[i] = 0; } else { this.re[i] /= norm; this.im[i] /= norm; }
    }
    return out;
  }
  // Vecteur de Bloch réduit du qubit q (trace partielle) : longueur 1 = état pur, 0 = complètement mélangé
  bloch(q) {
    const m = 1 << q; let r00 = 0, r11 = 0, r01r = 0, r01i = 0;
    for (let i = 0; i < 1 << this.n; i++) {
      if (i & m) continue;
      const j = i | m, a = [this.re[i], this.im[i]], b = [this.re[j], this.im[j]];
      r00 += a[0] ** 2 + a[1] ** 2; r11 += b[0] ** 2 + b[1] ** 2;
      r01r += a[0] * b[0] + a[1] * b[1]; r01i += a[1] * b[0] - a[0] * b[1];     // ρ01 = Σ a·conj(b)
    }
    return [2 * r01r, -2 * r01i, r00 - r11];
  }
}
const s = Math.SQRT1_2;
export const GATE = {
  H: [[s, 0], [s, 0], [s, 0], [-s, 0]], X: [[0, 0], [1, 0], [1, 0], [0, 0]],
  Z: [[1, 0], [0, 0], [0, 0], [-1, 0]],
};
// État à téléporter : direction de Bloch (θ, φ)
export const stateGate = (theta, phi) => [[Math.cos(theta / 2), 0], [-Math.sin(theta / 2), 0], [Math.sin(theta / 2) * Math.cos(phi), Math.sin(theta / 2) * Math.sin(phi)], [Math.cos(theta / 2) * Math.cos(phi), Math.cos(theta / 2) * Math.sin(phi)]];
export const blochVec = (theta, phi) => [Math.sin(theta) * Math.cos(phi), Math.sin(theta) * Math.sin(phi), Math.cos(theta)];
// Protocole : qubit 0 = ψ (Alice), qubit 1 = Alice (paire EPR), qubit 2 = Bob (paire EPR).
// Retourne les états intermédiaires pour l'animation pas à pas.
export function teleport(theta, phi, rng, { applyCorrections = true } = {}) {
  const s = new State(3);
  s.apply1(0, stateGate(theta, phi));                       // prépare |ψ⟩ sur le qubit 0
  const psi = s.bloch(0);
  s.apply1(1, GATE.H); s.cnot(1, 2);                        // paire de Bell (1,2)
  const blochBobAfterEPR = s.bloch(2);                      // Bob : état complètement mélangé
  s.cnot(0, 1); s.apply1(0, GATE.H);                        // mesure de Bell côté Alice (porte)
  const m1 = s.measure(1, rng), m0 = s.measure(0, rng);     // 2 bits classiques
  const blochBobBefore = s.bloch(2);                        // l'état de Bob dépend des bits (inconnus de lui)
  const blochAliceQ0 = s.bloch(0);                          // le qubit original est détruit (état de base)
  if (applyCorrections) { if (m1) s.apply1(2, GATE.X); if (m0) s.apply1(2, GATE.Z); }
  const blochBobAfter = s.bloch(2);
  const target = blochVec(theta, phi);
  const fidelity = (1 + target[0] * blochBobAfter[0] + target[1] * blochBobAfter[1] + target[2] * blochBobAfter[2]) / 2;
  return { bits: [m0, m1], psi, blochBobAfterEPR, blochBobBefore, blochAliceQ0, blochBobAfter, fidelity };
}
