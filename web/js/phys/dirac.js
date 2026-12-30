// Dirac (1928) : l'équation relativiste de l'électron. H = c α·p + β m c², avec H² = (p²c² + m²c⁴) I : deux branches d'énergie ±E.
import { c, e, me, alpha } from './consts.js';
// --- « vitesse à travers l'espace-temps » : avec β = v/c, γ = 1/√(1−β²), dτ/dt = 1/γ ;  v² + (c dτ/dt)² = c²  (cercle de rayon c dans le plan (v, c dτ/dt))
export const gamma = (beta) => 1 / Math.sqrt(1 - beta * beta);
export const properTimeRate = (beta) => Math.sqrt(1 - beta * beta);                    // dτ/dt
export const circlePoint = (beta) => ({ v: beta, w: properTimeRate(beta) });             // en unités de c
export const fourVelocity = (beta) => ({ ct: gamma(beta), x: gamma(beta) * beta });      // (γc, γv)/c : sur l'hyperbole ct² − x² = 1
// --- matrices de Dirac (représentation de Dirac), complexes 4×4 : éléments [re, im]
const Z = [0, 0], O = [1, 0], I_ = [0, 1], M = [-1, 0];
const sig = [[[Z, O], [O, Z]], [[Z, [0, -1]], [I_, Z]], [[O, Z], [Z, M]]];           // σx, σy, σz
const blk = (a, b, cc, d) => [[...a[0], ...b[0]], [...a[1], ...b[1]], [...cc[0], ...d[0]], [...cc[1], ...d[1]]];
const z2 = [[Z, Z], [Z, Z]], id2 = [[O, Z], [Z, O]], nid2 = [[M, Z], [Z, M]];
export const ALPHA = sig.map((s) => blk(z2, s, s, z2));
export const BETA = blk(id2, z2, z2, nid2);
export const IDENT4 = [0, 1, 2, 3].map((i) => [0, 1, 2, 3].map((j) => (i === j ? O : Z)));
const cadd = (a, b) => [a[0] + b[0], a[1] + b[1]], cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
export const matMul = (A, B) => A.map((_, i) => B[0].map((__, j) => A[i].reduce((s, _a, k) => cadd(s, cmul(A[i][k], B[k][j])), Z)));
export const matAdd = (A, B) => A.map((r, i) => r.map((x, j) => cadd(x, B[i][j])));
export const matScale = (A, k) => A.map((r) => r.map((x) => [x[0] * k, x[1] * k]));
export const hamiltonian = (px, py, pz, m = 1, cc = 1) => matAdd(matAdd(matAdd(matScale(ALPHA[0], cc * px), matScale(ALPHA[1], cc * py)), matScale(ALPHA[2], cc * pz)), matScale(BETA, m * cc * cc));
export const maxDeviation = (A, B) => Math.max(...A.flatMap((r, i) => r.map((x, j) => Math.hypot(x[0] - B[i][j][0], x[1] - B[i][j][1]))));
// --- énergies : E = ± √(p²c² + m²c⁴)
export const energyBranches = (p, m = 1, cc = 1) => { const E = Math.sqrt(p * p * cc * cc + m * m * cc ** 4); return { plus: E, minus: -E }; };
export const gap = (m = 1, cc = 1) => 2 * m * cc * cc;                                  // écart entre les branches au repos
// --- création et annihilation de paires
const MEV = e * 1e6;
export const restEnergyMeV = (m) => (m * c * c) / MEV;
export const pairThresholdMeV = restEnergyMeV(me) * 2;                                  // 1,022 MeV
export const annihilationPhotonMeV = restEnergyMeV(me);                                  // deux photons de 0,511 MeV, dos à dos
// --- moment magnétique : Dirac donne g = 2 ; la QED ajoute α/2π (Schwinger, 1948)
export const gDirac = 2;
export const gSchwinger = 2 * (1 + alpha / (2 * Math.PI));
