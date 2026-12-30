// Générateur pseudo-aléatoire reproductible (mulberry32) + tirages usuels.
export function newSeed() {
  if (globalThis.crypto?.getRandomValues) return globalThis.crypto.getRandomValues(new Uint32Array(1))[0];
  return (Math.random() * 4294967296) >>> 0;
}
export class Rng {
  constructor(seed = newSeed()) { this.seed = seed >>> 0; this.a = this.seed; this._spare = null; }
  next() {                         // uniforme dans [0,1)
    this.a = (this.a + 0x6D2B79F5) >>> 0;
    let t = this.a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  normal() {                       // loi normale centrée réduite (Box–Muller)
    if (this._spare !== null) { const s = this._spare; this._spare = null; return s; }
    let u = 0, v = 0;
    while (u === 0) u = this.next();
    v = this.next();
    const r = Math.sqrt(-2 * Math.log(u));
    this._spare = r * Math.sin(2 * Math.PI * v);
    return r * Math.cos(2 * Math.PI * v);
  }
  bernoulli(p) { return this.next() < p; }
  binomial(n, p) {                 // exact pour n modéré, approximation normale sinon
    if (n < 60) { let k = 0; for (let i = 0; i < n; i++) if (this.next() < p) k++; return k; }
    const m = n * p, s = Math.sqrt(n * p * (1 - p));
    return Math.min(n, Math.max(0, Math.round(m + s * this.normal())));
  }
  poisson(l) {
    if (l > 40) return Math.max(0, Math.round(l + Math.sqrt(l) * this.normal()));
    const L = Math.exp(-l); let k = 0, p = 1;
    do { k++; p *= this.next(); } while (p > L);
    return k - 1;
  }
  range(a, b) { return a + (b - a) * this.next(); }
  pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }
  unitVector() {                   // direction uniforme sur la sphère
    const z = 2 * this.next() - 1, p = 2 * Math.PI * this.next(), s = Math.sqrt(1 - z * z);
    return [s * Math.cos(p), s * Math.sin(p), z];
  }
}
// Échantillonnage par inversion d'une densité tabulée sur une grille uniforme
export function makeSampler(xs, pdf) {
  const n = xs.length, cdf = new Float64Array(n);
  let s = 0;
  for (let i = 0; i < n; i++) { s += Math.max(0, pdf[i]); cdf[i] = s; }
  for (let i = 0; i < n; i++) cdf[i] /= s;
  return (u) => {
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (cdf[mid] < u) lo = mid; else hi = mid; }
    const c0 = lo === 0 && u < cdf[0] ? 0 : cdf[lo], c1 = cdf[hi];
    const t = c1 > c0 ? (u - c0) / (c1 - c0) : 0;
    return xs[lo] + t * (xs[hi] - xs[lo]);
  };
}
