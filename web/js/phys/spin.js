// Spin 1/2 : vecteur de Bloch s (unitaire pour un état pur). Mesure selon l'axe n (unitaire) : P(+) = (1 + s·n)/2.
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const axis = (theta, phi = 0) => [Math.sin(theta) * Math.cos(phi), Math.sin(theta) * Math.sin(phi), Math.cos(theta)];
// Mesure quantique : renvoie +1/−1 et projette l'état sur ±n
export function measureQuantum(s, n, rng) {
  const pPlus = (1 + dot(s, n)) / 2;
  const up = rng.next() < pPlus;
  return { result: up ? 1 : -1, state: up ? n.slice() : n.map((v) => -v), pPlus };
}
// Modèle classique : le moment magnétique est un vecteur qui garde son orientation ; la déviation vaut μ·n (continue)
export const deflectionClassical = (mu, n) => dot(mu, n);
// Représentation de Dirac : |ψ⟩ = cos(θ/2)|↑⟩ + e^{iφ} sin(θ/2)|↓⟩ pour un vecteur de Bloch d'angles (θ, φ)
export function blochToKet(s) {
  const th = Math.acos(Math.max(-1, Math.min(1, s[2]))), ph = Math.atan2(s[1], s[0]);
  return { a: [Math.cos(th / 2), 0], b: [Math.sin(th / 2) * Math.cos(ph), Math.sin(th / 2) * Math.sin(ph)] };
}
// Probabilité attendue après un 2e analyseur tourné de δ par rapport au 1er : cos²(δ/2)
export const malus = (delta) => Math.cos(delta / 2) ** 2;
// Matrices de Pauli (partie réelle et imaginaire) pour l'affichage pédagogique
export const PAULI = {
  X: { re: [[0, 1], [1, 0]], im: [[0, 0], [0, 0]] },
  Y: { re: [[0, 0], [0, 0]], im: [[0, -1], [1, 0]] },
  Z: { re: [[1, 0], [0, -1]], im: [[0, 0], [0, 0]] },
};
