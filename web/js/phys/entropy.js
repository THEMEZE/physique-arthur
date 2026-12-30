// Entropie statistique : solide d'Einstein, urne d'Ehrenfest ; thermodynamique des trous noirs.
import { hbar, c, kB } from './consts.js';
const lf = [0]; for (let i = 1; i < 6000; i++) lf[i] = lf[i - 1] + Math.log(i);
export const lnFact = (n) => (n < lf.length ? lf[n] : n * Math.log(n) - n + 0.5 * Math.log(2 * Math.PI * n));
export const lnBinom = (n, k) => (k < 0 || k > n ? -Infinity : lnFact(n) - lnFact(k) - lnFact(n - k));
export const lnOmega = (N, q) => lnBinom(q + N - 1, q);                      // solide d'Einstein : Ω = C(q + N − 1, q)
export function twoSolids(NA, NB, qTot) {
  const lnW = []; let m = -Infinity;
  for (let qa = 0; qa <= qTot; qa++) { const v = lnOmega(NA, qa) + lnOmega(NB, qTot - qa); lnW.push(v); if (v > m) m = v; }
  const w = lnW.map((v) => Math.exp(v - m)), s = w.reduce((a, b) => a + b, 0);
  return { lnW, p: w.map((x) => x / s), qMostProbable: lnW.indexOf(m) };
}
export const einsteinT = (N, q) => 1 / (lnOmega(N, q + 1) - lnOmega(N, q));      // 1/T = ∂S/∂U (ε = k = 1)
export function ehrenfestStep(n, N, rng) { return rng.next() < n / N ? n - 1 : n + 1; }
export const macroEntropy = (N, n) => lnBinom(N, n);
export const probAllOneSide = (N) => Math.pow(0.5, N - 1);
const G = 6.6743e-11;
export const hawkingT = (M) => (hbar * c ** 3) / (8 * Math.PI * G * M * kB);
export const bekensteinS = (M) => { const A = 16 * Math.PI * (G * M / c ** 2) ** 2; return (A * c ** 3) / (4 * G * hbar); };
export const schwarzschildRadius = (M) => (2 * G * M) / c ** 2;
