// Équation de Schrödinger 1D en unités réduites (ħ = m = 1).
//  (1) méthode du TIR : on intègre u'' = 2 (V − E) u depuis la gauche ; seule une énergie « propre » donne une solution finie à droite.
//  (2) paquet d'onde dépendant du temps (schéma de Visscher / Askar–Cakmak) pour l'effet tunnel.
export const POTENTIALS = {
  puits: { nom: 'Puits à parois infinies (largeur 1)', x0: 0, x1: 1, V: () => 0, exact: (n) => (n * n * Math.PI * Math.PI) / 2 },
  oscillateur: { nom: 'Oscillateur harmonique (ressort)', x0: -6, x1: 6, V: (x) => 0.5 * x * x, exact: (n) => n - 0.5 },
  coulomb: { nom: 'Atome d’hydrogène (partie radiale, l = 0)', x0: 1e-6, x1: 60, V: (r) => -1 / r, exact: (n) => -1 / (2 * n * n) },
};
export function shoot(V, E, x0, x1, N = 3000) {
  const h = (x1 - x0) / N, xs = new Float64Array(N + 1), us = new Float64Array(N + 1);
  let u = 0, v = 1, x = x0; xs[0] = x0;
  const f = (x_, u_) => 2 * (V(x_) - E) * u_;
  for (let i = 0; i < N; i++) {
    const k1u = v, k1v = f(x, u), k2u = v + 0.5 * h * k1v, k2v = f(x + h / 2, u + 0.5 * h * k1u);
    const k3u = v + 0.5 * h * k2v, k3v = f(x + h / 2, u + 0.5 * h * k2u), k4u = v + h * k3v, k4v = f(x + h, u + h * k3u);
    u += (h / 6) * (k1u + 2 * k2u + 2 * k3u + k4u); v += (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v); x += h; xs[i + 1] = x; us[i + 1] = u;
  }
  let nodes = 0; for (let i = 1; i < us.length - 1; i++) if (us[i - 1] * us[i] < 0) nodes++;   // le dernier point (≈ 0 aux valeurs propres) n'est pas un nœud
  return { xs, us, end: us[N], nodes };
}
export function eigenvalues(pot, Elo, Ehi, nScan = 400, N = 3000) {
  const P = POTENTIALS[pot], g = (E) => shoot(P.V, E, P.x0, P.x1, N).end, out = []; let Ea = Elo, ga = g(Ea);
  for (let i = 1; i <= nScan; i++) { const Eb = Elo + ((Ehi - Elo) * i) / nScan, gb = g(Eb);
    if (ga * gb < 0) { let lo = Ea, hi = Eb, glo = ga; for (let k = 0; k < 50; k++) { const m = 0.5 * (lo + hi), gm = g(m); if (glo * gm <= 0) hi = m; else { lo = m; glo = gm; } } out.push(0.5 * (lo + hi)); }
    Ea = Eb; ga = gb; }
  return out;
}
export function transmission(E, V0, w) {
  if (Math.abs(E - V0) < 1e-9) return 1 / (1 + (V0 * w * w) / 2);
  if (E < V0) { const kap = Math.sqrt(2 * (V0 - E)); return 1 / (1 + (V0 * V0 * Math.sinh(kap * w) ** 2) / (4 * E * (V0 - E))); }
  const k = Math.sqrt(2 * (E - V0)); return 1 / (1 + (V0 * V0 * Math.sin(k * w) ** 2) / (4 * E * (E - V0)));
}
export class Packet {
  constructor({ N = 4096, L = 400, x0 = -80, sigma = 10, k0 = 2, V0 = 3, w = 1.5, xb = 0 }) {
    this.N = N; this.dx = L / N; this.t = 0; this.k0 = k0; this.V0 = V0; this.w = w; this.xb = xb; this.L = L;
    this.x = Float64Array.from({ length: N }, (_, i) => -L / 2 + i * this.dx);
    this.V = Float64Array.from(this.x, (x) => (x >= xb && x <= xb + w ? V0 : 0));
    this.R = new Float64Array(N); this.I = new Float64Array(N);
    const norm = Math.pow(2 * Math.PI * sigma * sigma, -0.25);
    for (let i = 0; i < N; i++) { const x = this.x[i], env = norm * Math.exp(-((x - x0) ** 2) / (4 * sigma * sigma)); this.R[i] = env * Math.cos(k0 * x); this.I[i] = env * Math.sin(k0 * x); }
    this.dt = 0.2 * this.dx * this.dx; this._step(this.dt / 2);
  }
  _step(dt) {
    const { N, dx, V, R, I } = this, c = dt / (2 * dx * dx), Rn = new Float64Array(N), In = new Float64Array(N);
    for (let i = 1; i < N - 1; i++) Rn[i] = R[i] - c * (I[i + 1] - 2 * I[i] + I[i - 1]) + dt * V[i] * I[i];
    this.R.set(Rn);
    for (let i = 1; i < N - 1; i++) In[i] = I[i] + c * (this.R[i + 1] - 2 * this.R[i] + this.R[i - 1]) - dt * V[i] * this.R[i];
    this.I.set(In); this.t += dt;
  }
  step(n = 1) { for (let k = 0; k < n; k++) this._step(this.dt); }
  density(i) { return this.R[i] * this.R[i] + this.I[i] * this.I[i]; }
  probs() { let l = 0, r = 0, b = 0; for (let i = 0; i < this.N; i++) { const d = this.density(i) * this.dx, x = this.x[i]; if (x < this.xb) l += d; else if (x > this.xb + this.w) r += d; else b += d; } return { left: l, barrier: b, right: r, total: l + r + b }; }
}
