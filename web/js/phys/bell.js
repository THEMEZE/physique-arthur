// Paires de spins 1/2 dans l'état singulet, analyseurs dans un même plan (angles en radians).
export const sgn = (x) => (x >= 0 ? 1 : -1);
// Corrélation quantique : E(a,b) = −cos(a−b)
export const EQuantum = (a, b) => -Math.cos(a - b);
// Meilleur modèle local simple (variable cachée λ uniforme sur le cercle) : sawtooth
export const ELocal = (a, b) => { let d = Math.abs(((a - b + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI); return -(1 - (2 * d) / Math.PI); };
export function chsh(E, a, a2, b, b2) { return E(a, b) - E(a, b2) + E(a2, b) + E(a2, b2); }
export const CHSH_ANGLES = { a: 0, a2: Math.PI / 2, b: Math.PI / 4, b2: (3 * Math.PI) / 4 };   // S = −2√2
// Tirage d'une paire quantique : A=±1 équiprobable ; B corrélé avec P(A=B) = sin²((a−b)/2)
export function pairQuantum(a, b, rng) {
  const A = rng.next() < 0.5 ? 1 : -1;
  const same = rng.next() < Math.sin((a - b) / 2) ** 2;
  return [A, same ? A : -A];
}
// Tirage d'une paire dans le modèle local à variable cachée λ (déterministe une fois λ fixé)
export function pairLocal(a, b, rng) {
  const lam = 2 * Math.PI * rng.next();
  return [sgn(Math.cos(lam - a)), -sgn(Math.cos(lam - b))];
}
// Compteurs de statistiques pour 4 paires d'angles (a,b), (a,b'), (a',b), (a',b')
export class BellStats {
  constructor() { this.n = {}; this.sum = {}; this.alice = { plus: 0, tot: 0 }; this.bob = { plus: 0, tot: 0 }; }
  add(key, A, B) { this.n[key] = (this.n[key] || 0) + 1; this.sum[key] = (this.sum[key] || 0) + A * B; }
  E(key) { return this.n[key] ? this.sum[key] / this.n[key] : NaN; }
}
