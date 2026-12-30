// Rayonnement du corps noir : loi de Planck, loi de Rayleigh–Jeans, loi de Wien.
import { h, c, kB, bWien, sigmaSB } from './consts.js';

// Luminance spectrale (W·sr⁻¹·m⁻²·m⁻¹) en fonction de la longueur d'onde (m) et de T (K)
export function planck(lambda, T) {
  const x = (h * c) / (lambda * kB * T);
  if (x > 700) return 0;
  return (2 * h * c * c) / Math.pow(lambda, 5) / Math.expm1(x);
}
// Prédiction classique (Rayleigh–Jeans) : proportionnelle à T et à 1/λ⁴
export function rayleighJeans(lambda, T) { return (2 * c * kB * T) / Math.pow(lambda, 4); }
export function wienPeak(T) { return bWien / T; }               // longueur d'onde du maximum (m)
export function stefan(T) { return sigmaSB * Math.pow(T, 4); }  // puissance rayonnée par m² (W/m²)

// Intégrale numérique de la luminance entre deux longueurs d'onde (échelle log, trapèzes), × π → émittance
export function integrate(f, lmin, lmax, n = 4000) {
  const a = Math.log(lmin), b = Math.log(lmax), dx = (b - a) / n;
  let s = 0;
  for (let i = 0; i <= n; i++) {
    const l = Math.exp(a + i * dx), w = (i === 0 || i === n) ? 0.5 : 1;
    s += w * f(l) * l * dx;                                    // dλ = λ d(lnλ)
  }
  return s;
}
// Couleur indicative d'un corps noir (approximation de Tanner Helland, 1000–40000 K) → [r,g,b] 0–255
export function blackbodyRGB(T) {
  const t = Math.min(40000, Math.max(1000, T)) / 100;
  let r, g, b;
  r = t <= 66 ? 255 : 329.698727446 * Math.pow(t - 60, -0.1332047592);
  g = t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * Math.pow(t - 60, -0.0755148492);
  b = t >= 66 ? 255 : (t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307);
  const cl = (v) => Math.round(Math.min(255, Math.max(0, v)));
  return [cl(r), cl(g), cl(b)];
}
// Couleur d'une longueur d'onde visible (nm) → [r,g,b] 0–255 (Dan Bruton)
export function wavelengthRGB(nm) {
  let r = 0, g = 0, b = 0;
  if (nm >= 380 && nm < 440) { r = -(nm - 440) / 60; b = 1; }
  else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
  else if (nm < 510) { g = 1; b = -(nm - 510) / 20; }
  else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
  else if (nm < 645) { r = 1; g = -(nm - 645) / 65; }
  else if (nm <= 780) { r = 1; }
  else return [90, 90, 90];
  if (nm < 380) return [120, 60, 160];
  const f = nm < 420 ? 0.3 + 0.7 * (nm - 380) / 40 : nm > 700 ? 0.3 + 0.7 * (780 - nm) / 80 : 1;
  return [r, g, b].map((v) => Math.round(255 * Math.pow(v * f, 0.8)));
}
