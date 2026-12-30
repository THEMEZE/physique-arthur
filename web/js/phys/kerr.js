// Schwarzschild et Kerr (G = c = 1, masse m), coordonnées de Boyer–Lindquist.
export const horizons = (m, a) => (a * a > m * m ? null : { plus: m + Math.sqrt(m * m - a * a), minus: m - Math.sqrt(m * m - a * a) });
export const ergoR = (m, a, theta, sign = +1) => m + sign * Math.sqrt(Math.max(0, m * m - a * a * Math.cos(theta) ** 2));
export const gtt = (m, a, r, th) => -(1 - (2 * m * r) / (r * r + a * a * Math.cos(th) ** 2));
export const gpp = (m, a, r, th) => { const s2 = Math.sin(th) ** 2, rho2 = r * r + a * a * Math.cos(th) ** 2, D = r * r - 2 * m * r + a * a, S2 = (r * r + a * a) ** 2 - a * a * D * s2; return (S2 * s2) / rho2; };
export const inCTC = (m, a, r, th) => (r * r + a * a) * (r * r + a * a * Math.cos(th) ** 2) + 2 * a * a * m * r * Math.sin(th) ** 2 < 0;   // g_φφ < 0 : courbes fermées de genre temps
export const toXZ = (a, r, th) => ({ x: Math.sqrt(r * r + a * a) * Math.sin(th), z: r * Math.cos(th) });
export const Omega_H = (m, a) => a / (2 * m * (m + Math.sqrt(m * m - a * a)));
export const properTimeToSingularity = (m, r0) => (Math.PI / 2) * Math.sqrt((r0 ** 3) / (2 * m));
export const properTimeToHorizon = (m, r0) => { const s = 2 * m, x = s / r0; return Math.sqrt(r0 ** 3 / s) * (Math.acos(Math.sqrt(x)) + Math.sqrt(x * (1 - x))); };
export function kruskal(m, r, t) {
  const rs = 2 * m, fac = Math.exp(r / (2 * rs)) * Math.sqrt(Math.abs(r / rs - 1));
  return r > rs ? { T: fac * Math.sinh(t / (4 * m)), X: fac * Math.cosh(t / (4 * m)) } : { T: fac * Math.cosh(t / (4 * m)), X: fac * Math.sinh(t / (4 * m)) };
}
export function penrose(T, X) { const Uh = Math.atan(T - X), Vh = Math.atan(T + X); return { That: Uh + Vh, Xhat: Vh - Uh }; }
