// Électromagnétisme 1D (schéma de Yee) : ∂B/∂t = −∂E/∂x (Faraday) ; ∂E/∂t = −(1/μ0ε0ε_r) ∂B/∂x (Ampère–Maxwell), unités SI.
import { mu0 } from './consts.js';
export const EPS0 = 8.8541878128e-12;
export const cFromMaxwell = (epsr = 1) => 1 / Math.sqrt(mu0 * EPS0 * epsr);
export class Yee {
  constructor({ N = 800, dx = 0.01, epsr = null, source = 100 } = {}) {
    this.N = N; this.dx = dx; this.c0 = cFromMaxwell(1); this.dt = 0.5 * dx / this.c0; this.t = 0; this.source = source;
    this.epsr = epsr || new Float64Array(N).fill(1); this.E = new Float64Array(N); this.B = new Float64Array(N);
  }
  step(pulse) {
    const { N, dx, dt, E, B, epsr } = this;
    for (let i = 0; i < N - 1; i++) B[i] -= (dt / dx) * (E[i + 1] - E[i]);
    for (let i = 1; i < N; i++) E[i] -= (dt / dx) * (B[i] - B[i - 1]) / (mu0 * EPS0 * epsr[i]);
    if (pulse) E[this.source] += pulse(this.t); this.t += dt;
  }
}
export const gaussianPulse = (t0, w) => (t) => Math.exp(-(((t - t0) / w) ** 2));
