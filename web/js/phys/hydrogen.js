// Atome d'hydrogène : niveaux, séries spectrales, fonctions d'onde ψ_nlm = R_nl(r)·Y_lm(θ,φ) (unités de a0).
import { Ry_eV, hc_eVnm } from './consts.js';
import { makeSampler } from './rng.js';

export const levelEV = (n) => -Ry_eV / (n * n);
export const transitionEV = (nHigh, nLow) => levelEV(nHigh) - levelEV(nLow);       // énergie du photon émis (eV)
export const transitionNm = (nHigh, nLow) => hc_eVnm / transitionEV(nHigh, nLow);
export const SERIES = [
  { nom: 'Lyman', nLow: 1, domaine: 'ultraviolet' },
  { nom: 'Balmer', nLow: 2, domaine: 'visible' },
  { nom: 'Paschen', nLow: 3, domaine: 'infrarouge' },
];
// Laguerre généralisée L_k^α(x) par récurrence
export function laguerre(k, alpha, x) {
  if (k === 0) return 1;
  let l0 = 1, l1 = 1 + alpha - x;
  for (let j = 1; j < k; j++) { const l2 = ((2 * j + 1 + alpha - x) * l1 - (j + alpha) * l0) / (j + 1); l0 = l1; l1 = l2; }
  return l1;
}
const radialCache = new Map();
// Fonction radiale normalisée tabulée : ∫R² r² dr = 1. Retourne {rs, R, rmax, P (=r²R²)}
export function radial(n, l, N = 4000) {
  const key = n + ',' + l;
  if (radialCache.has(key)) return radialCache.get(key);
  const rmax = 2.2 * n * n + 12 * n;                    // assez loin pour que |ψ|² soit négligeable
  const rs = new Float64Array(N + 1), R = new Float64Array(N + 1), P = new Float64Array(N + 1);
  const dr = rmax / N;
  let norm = 0;
  for (let i = 0; i <= N; i++) {
    const r = i * dr, rho = (2 * r) / n;
    rs[i] = r;
    R[i] = Math.pow(rho, l) * Math.exp(-rho / 2) * laguerre(n - l - 1, 2 * l + 1, rho);
    norm += R[i] * R[i] * r * r * dr;
  }
  const s = 1 / Math.sqrt(norm);
  for (let i = 0; i <= N; i++) { R[i] *= s; P[i] = R[i] * R[i] * rs[i] * rs[i]; }
  const out = { n, l, rs, R, P, rmax, dr };
  radialCache.set(key, out);
  return out;
}
export const meanR = (n, l) => { const o = radial(n, l); let s = 0; for (let i = 0; i < o.rs.length; i++) s += o.rs[i] * o.P[i] * o.dr; return s; };

// Harmoniques sphériques réelles (x,y,z : cosinus directeurs). Orbitales usuelles jusqu'à l = 3.
const K = Math.PI;
export const REAL_Y = {
  0: [{ id: 's', f: () => 1 / (2 * Math.sqrt(K)) }],
  1: [{ id: 'pz', f: (x, y, z) => Math.sqrt(3 / (4 * K)) * z }, { id: 'px', f: (x) => Math.sqrt(3 / (4 * K)) * x }, { id: 'py', f: (x, y) => Math.sqrt(3 / (4 * K)) * y }],
  2: [{ id: 'dz²', f: (x, y, z) => Math.sqrt(5 / (16 * K)) * (3 * z * z - 1) }, { id: 'dxz', f: (x, y, z) => Math.sqrt(15 / (4 * K)) * x * z },
      { id: 'dyz', f: (x, y, z) => Math.sqrt(15 / (4 * K)) * y * z }, { id: 'dxy', f: (x, y) => Math.sqrt(15 / (4 * K)) * x * y },
      { id: 'dx²−y²', f: (x, y) => Math.sqrt(15 / (16 * K)) * (x * x - y * y) }],
  3: [{ id: 'fz³', f: (x, y, z) => Math.sqrt(7 / (16 * K)) * (5 * z * z * z - 3 * z) }, { id: 'fxz²', f: (x, y, z) => Math.sqrt(21 / (32 * K)) * x * (5 * z * z - 1) },
      { id: 'fyz²', f: (x, y, z) => Math.sqrt(21 / (32 * K)) * y * (5 * z * z - 1) }, { id: 'fxyz', f: (x, y, z) => Math.sqrt(105 / (4 * K)) * x * y * z },
      { id: 'fz(x²−y²)', f: (x, y, z) => Math.sqrt(105 / (16 * K)) * z * (x * x - y * y) }, { id: 'fx(x²−3y²)', f: (x, y) => Math.sqrt(35 / (32 * K)) * x * (x * x - 3 * y * y) },
      { id: 'fy(3x²−y²)', f: (x, y) => Math.sqrt(35 / (32 * K)) * y * (3 * x * x - y * y) }],
};
export const orbitalsFor = (n) => { const out = []; for (let l = 0; l < n && l <= 3; l++) for (const y of REAL_Y[l]) out.push({ n, l, id: n + y.id, y }); return out; };
export const maxAngular = (Yf) => { let m = 0; const N = 40; for (let i = 0; i <= N; i++) for (let j = 0; j < 2 * N; j++) { const t = (Math.PI * i) / N, p = (Math.PI * j) / N; const v = Math.abs(Yf(Math.sin(t) * Math.cos(p), Math.sin(t) * Math.sin(p), Math.cos(t))); if (v > m) m = v; } return m * 1.02; };
// Densité de probabilité |ψ|² au point (x,y,z) (en a0⁻³)
export function density(orb, x, y, z) {
  const r = Math.hypot(x, y, z); if (r === 0) return orb.l === 0 ? Math.pow(radial(orb.n, 0).R[0], 2) * Math.pow(orb.y.f(0, 0, 1), 2) : 0;
  const o = radial(orb.n, orb.l), i = Math.min(o.rs.length - 2, Math.floor(r / o.dr)), t = r / o.dr - i;
  const R = o.R[i] * (1 - t) + o.R[i + 1] * t;
  const Y = orb.y.f(x / r, y / r, z / r);
  return R * R * Y * Y;
}
// Échantillonne N positions selon |ψ|² : r par inversion de P(r), direction par rejet sur |Y|²
export function sampleOrbital(orb, N, rng) {
  const o = radial(orb.n, orb.l), sr = makeSampler(o.rs, o.P), Ym = maxAngular(orb.y.f);
  const pts = new Float32Array(3 * N);
  for (let k = 0; k < N; k++) {
    const r = sr(rng.next());
    let u;
    for (let t = 0; t < 1000; t++) { u = rng.unitVector(); const v = orb.y.f(u[0], u[1], u[2]); if (rng.next() * Ym * Ym <= v * v) break; }
    pts[3 * k] = r * u[0]; pts[3 * k + 1] = r * u[1]; pts[3 * k + 2] = r * u[2];
  }
  return pts;
}
// ---- Intuition « ondes stationnaires » (ANALOGIE, pas une démonstration) ----
// Anneau de de Broglie : une onde ne se referme sur elle-même que si 2πr = nλ.
export const ringFits = (circ, lambda) => { const m = circ / lambda; return { m, ok: Math.abs(m - Math.round(m)) < 1e-6 }; };
// Puits infini 1D : E_n = n² π² ħ² / (2 m L²) ∝ n² ; ψ_n = √(2/L) sin(nπx/L)
export const wellLevel = (n) => n * n;
export const wellPsi = (n, x) => Math.sqrt(2) * Math.sin(n * Math.PI * x);   // x ∈ [0,1], L = 1
