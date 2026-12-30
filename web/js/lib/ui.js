// Bibliothèque d'interface : canvas haute résolution, contrôles, graphiques, état partageable par URL.
export const PAL = { ink: '#1a2038', ink2: '#50566b', ink3: '#8a8fa0', rule: '#d9d0bb', gold: '#8f6f2f', goldl: '#c9a864', burg: '#6e2434', teal: '#1f5f6b', navy: '#14213d', paper: '#f6f2e9', card: '#fbf9f3' };
export const SERIF = '"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif', SANS = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
const $ = (s, r = document) => r.querySelector(s);
export const el = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) { if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v !== false && v != null) e.setAttribute(k, v); }
  for (const kd of kids.flat()) if (kd != null) e.append(kd.nodeType ? kd : document.createTextNode(kd));
  return e;
};
// Formatage à la française
export const fr = (x, d = 2) => (Number.isFinite(x) ? x.toFixed(d).replace('.', ',') : '—');
export function sci(x, d = 2) {
  if (!Number.isFinite(x)) return '—';
  if (x === 0) return '0';
  const e = Math.floor(Math.log10(Math.abs(x)));
  if (e >= -2 && e <= 3) return String(parseFloat(x.toPrecision(Math.max(1, d)))).replace('.', ',');
  const m = x / Math.pow(10, e), ms = parseFloat(m.toPrecision(Math.max(1, d)));
  const sup = String(e).split('').map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹⁻'['0123456789-'.indexOf(c)]).join('');
  return (ms === 1 ? '' : String(ms).replace('.', ',') + '×') + '10' + sup;
}
// Canvas net sur écrans HiDPI, redimensionné automatiquement ; draw(ctx, w, h) est rappelé
export function fitCanvas(canvas, aspect = 0.62, onResize) {
  const ctxHolder = { ctx: canvas.getContext('2d'), w: 0, h: 0, dpr: 1 };
  const resize = () => {
    const dpr = Math.min(2.5, window.devicePixelRatio || 1), w = canvas.clientWidth || canvas.parentElement.clientWidth;
    const h = Math.round(w * aspect);
    canvas.style.height = h + 'px';
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctxHolder.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    Object.assign(ctxHolder, { w, h, dpr });
    if (onResize) { if (ctxHolder.ready) onResize(ctxHolder); else queueMicrotask(() => onResize(ctxHolder)); }
    ctxHolder.ready = true;
  };
  new ResizeObserver(resize).observe(canvas.parentElement);
  resize();
  return ctxHolder;
}
// ---- Panneau de contrôles ----
export class Controls {
  constructor(root) { this.root = root; this.values = {}; this.listeners = []; this.outs = {}; }
  onChange(fn) { this.listeners.push(fn); }
  emit(id) { this.listeners.forEach((f) => f(id, this.values)); }
  section(title) { this.root.append(el('h3', {}, title)); return this; }
  slider({ id, label, min, max, step = 'any', value, unit = '', fmt, log = false, hint }) {
    const f = fmt || ((v) => sci(v, 3));
    const toPos = (v) => (log ? Math.log(v) : v), fromPos = (p) => (log ? Math.exp(p) : p);
    const input = el('input', { type: 'range', id: 'c_' + id, min: toPos(min), max: toPos(max), step: log || step === 'any' ? (toPos(max) - toPos(min)) / 1000 : step, value: toPos(value) });
    const out = el('output', {}, f(value) + (unit ? ' ' + unit : ''));
    this.values[id] = value; this.outs[id] = { input, out, f, unit, fromPos, toPos };
    input.addEventListener('input', () => { const v = fromPos(parseFloat(input.value)); this.values[id] = v; out.textContent = f(v) + (unit ? ' ' + unit : ''); this.emit(id); });
    this.root.append(el('div', { class: 'ctl', title: hint || '' }, el('label', { for: 'c_' + id }, label), out, input));
    return this;
  }
  setRange(id, min, max, value) {                      // change l'intervalle d'un curseur (ex. photons ↔ électrons)
    const o = this.outs[id]; o.input.min = o.toPos(min); o.input.max = o.toPos(max);
    o.input.step = o.log ? (o.toPos(max) - o.toPos(min)) / 1000 : o.input.step; this.set(id, value, true);
  }
  set(id, v, silent = false) {
    const o = this.outs[id]; if (o) { o.input.value = o.toPos(v); o.out.textContent = o.f(v) + (o.unit ? ' ' + o.unit : ''); }
    if (this.checks?.[id]) this.checks[id].checked = !!v; if (this.selects?.[id]) this.selects[id].value = v;
    this.values[id] = v; if (!silent) this.emit(id);
  }
  toggle({ id, label, value = false }) {
    this.checks = this.checks || {};
    const cb = el('input', { type: 'checkbox', id: 'c_' + id }); cb.checked = value; this.values[id] = value; this.checks[id] = cb;
    cb.addEventListener('change', () => { this.values[id] = cb.checked; this.emit(id); });
    this.root.append(el('label', { class: 'opt' }, cb, label)); return this;
  }
  select({ id, label, options, value }) {
    this.selects = this.selects || {};
    const s = el('select', { id: 'c_' + id }, options.map((o) => el('option', { value: o.value ?? o }, o.label ?? o)));
    s.value = value ?? (options[0].value ?? options[0]); this.values[id] = s.value; this.selects[id] = s;
    s.addEventListener('change', () => { this.values[id] = s.value; this.emit(id); });
    this.root.append(el('div', { class: 'ctl' }, el('label', { for: 'c_' + id }, label), el('span'), s)); s.style.gridColumn = '1/-1'; s.style.padding = '.3rem'; return this;
  }
  buttons(list) { this.root.append(el('div', { class: 'row' }, list.map((b) => el('button', { class: 'btn' + (b.primary ? ' primary' : ''), onclick: b.onclick, id: b.id, title: b.title || '' }, b.label)))); return this; }
  note(text, cls = '') { this.root.append(el('div', { class: 'note ' + cls, html: text })); return this; }
  readout(id, rows) {                                  // rows : [[label, key]], valeurs mises à jour par setReadout
    const box = el('div', { class: 'readout', id: 'ro_' + id }); this.root.append(box); this['ro_' + id] = { box, rows };
    this.setReadout(id, {}); return this;
  }
  setReadout(id, vals) {
    const r = this['ro_' + id]; r.box.innerHTML = '';
    for (const [lab, key] of r.rows) r.box.append(el('span', {}, lab), el('span', {}, vals[key] ?? '—'));
  }
  html(h) { this.root.append(el('div', { html: h })); return this; }
}
// ---- Graphique 2D (axes, grille, séries, bandes, annotations) ----
export class Plot {
  constructor(canvas, { aspect = 0.5, margin = { l: 62, r: 16, t: 14, b: 44 }, dark = false } = {}) {
    this.canvas = canvas; this.m = margin; this.dark = dark;
    this.holder = fitCanvas(canvas, aspect, () => this.redraw && this.redraw());
  }
  setup({ xlim, ylim, xlog = false, ylog = false, xlabel = '', ylabel = '', xticks, yticks, xfmt, yfmt }) {
    Object.assign(this, { xlim, ylim, xlog, ylog, xlabel, ylabel, xticks, yticks, xfmt, yfmt });
    return this;
  }
  X(v) { const { w } = this.holder, a = this.xlog ? Math.log10(v) : v, lo = this.xlog ? Math.log10(this.xlim[0]) : this.xlim[0], hi = this.xlog ? Math.log10(this.xlim[1]) : this.xlim[1]; return this.m.l + ((a - lo) / (hi - lo)) * (w - this.m.l - this.m.r); }
  Y(v) { const { h } = this.holder, a = this.ylog ? Math.log10(Math.max(v, 1e-300)) : v, lo = this.ylog ? Math.log10(this.ylim[0]) : this.ylim[0], hi = this.ylog ? Math.log10(this.ylim[1]) : this.ylim[1]; return h - this.m.b - ((a - lo) / (hi - lo)) * (h - this.m.t - this.m.b); }
  ticks(lim, log, custom) {
    if (custom) return custom;
    const out = [];
    if (log) { for (let e = Math.ceil(Math.log10(lim[0])); e <= Math.floor(Math.log10(lim[1])); e++) out.push(Math.pow(10, e)); return out; }
    const span = lim[1] - lim[0], raw = span / 6, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p, st = (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p;
    for (let v = Math.ceil(lim[0] / st) * st; v <= lim[1] + st * 1e-9; v += st) out.push(Math.abs(v) < st * 1e-9 ? 0 : v);
    return out;
  }
  frame() {
    const { ctx, w, h } = this.holder, c = this.dark ? { fg: '#d9d3c0', grid: 'rgba(255,255,255,.08)' } : { fg: PAL.ink, grid: 'rgba(26,32,56,.08)' };
    ctx.clearRect(0, 0, w, h);
    ctx.font = `11px ${SANS}`; ctx.fillStyle = c.fg; ctx.strokeStyle = c.grid; ctx.lineWidth = 1;
    const xt = this.ticks(this.xlim, this.xlog, this.xticks), yt = this.ticks(this.ylim, this.ylog, this.yticks);
    const xf = this.xfmt || ((v) => (this.xlog ? sci(v, 1) : sci(v, 2))), yf = this.yfmt || ((v) => (this.ylog ? sci(v, 1) : sci(v, 2)));
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (const v of xt) { const x = this.X(v); ctx.beginPath(); ctx.moveTo(x, this.m.t); ctx.lineTo(x, h - this.m.b); ctx.stroke(); ctx.fillText(xf(v), x, h - this.m.b + 6); }
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (const v of yt) { const y = this.Y(v); ctx.beginPath(); ctx.moveTo(this.m.l, y); ctx.lineTo(w - this.m.r, y); ctx.stroke(); ctx.fillText(yf(v), this.m.l - 6, y); }
    ctx.strokeStyle = c.fg; ctx.beginPath(); ctx.moveTo(this.m.l, this.m.t); ctx.lineTo(this.m.l, h - this.m.b); ctx.lineTo(w - this.m.r, h - this.m.b); ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(this.xlabel, (this.m.l + w - this.m.r) / 2, h - 8);
    ctx.save(); ctx.translate(14, (this.m.t + h - this.m.b) / 2); ctx.rotate(-Math.PI / 2); ctx.fillText(this.ylabel, 0, 0); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.rect(this.m.l, this.m.t, w - this.m.l - this.m.r, h - this.m.t - this.m.b); ctx.clip();   // le tracé est rogné au cadre
    this.clipped = true;
  }
  endClip() { if (this.clipped) { this.holder.ctx.restore(); this.clipped = false; } }
  line(xs, ys, { color = PAL.ink, width = 2, dash = null, alpha = 1 } = {}) {
    const { ctx } = this.holder; ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash || []); ctx.beginPath();
    let pen = false;
    for (let i = 0; i < xs.length; i++) { if (!Number.isFinite(ys[i])) { pen = false; continue; } const x = this.X(xs[i]), y = this.Y(ys[i]); if (!pen) { ctx.moveTo(x, y); pen = true; } else ctx.lineTo(x, y); }
    ctx.stroke(); ctx.restore();
  }
  fn(f, { n = 500, ...o } = {}) {
    const xs = [], ys = [], lo = this.xlog ? Math.log(this.xlim[0]) : this.xlim[0], hi = this.xlog ? Math.log(this.xlim[1]) : this.xlim[1];
    for (let i = 0; i <= n; i++) { const t = lo + ((hi - lo) * i) / n, x = this.xlog ? Math.exp(t) : t; xs.push(x); ys.push(f(x)); }
    this.line(xs, ys, o);
  }
  area(xs, ys, { color = PAL.goldl, alpha = 0.25 } = {}) {
    const { ctx } = this.holder; ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.beginPath();
    ctx.moveTo(this.X(xs[0]), this.Y(this.ylim[0]));
    for (let i = 0; i < xs.length; i++) ctx.lineTo(this.X(xs[i]), this.Y(Math.max(this.ylim[0], ys[i])));
    ctx.lineTo(this.X(xs[xs.length - 1]), this.Y(this.ylim[0])); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  band(x0, x1, color, alpha = 0.18) { const { ctx, h } = this.holder; ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.fillRect(this.X(x0), this.m.t, this.X(x1) - this.X(x0), h - this.m.t - this.m.b); ctx.restore(); }
  vline(x, { color = PAL.ink3, dash = [4, 4], label = '', width = 1 } = {}) {
    const { ctx, h } = this.holder; ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash); ctx.beginPath(); ctx.moveTo(this.X(x), this.m.t); ctx.lineTo(this.X(x), h - this.m.b); ctx.stroke();
    if (label) { ctx.setLineDash([]); ctx.fillStyle = color; ctx.font = `11px ${SANS}`; ctx.textAlign = 'left'; ctx.fillText(label, this.X(x) + 4, this.m.t + 12); } ctx.restore();
  }
  hline(y, { color = PAL.ink3, dash = [4, 4], label = '' } = {}) {
    const { ctx, w } = this.holder; ctx.save(); ctx.strokeStyle = color; ctx.setLineDash(dash); ctx.beginPath(); ctx.moveTo(this.m.l, this.Y(y)); ctx.lineTo(w - this.m.r, this.Y(y)); ctx.stroke();
    if (label) { ctx.setLineDash([]); ctx.fillStyle = color; ctx.font = `11px ${SANS}`; ctx.textAlign = 'right'; ctx.fillText(label, w - this.m.r - 4, this.Y(y) - 4); } ctx.restore();
  }
  points(xs, ys, { color = PAL.burg, r = 2.5, alpha = 1 } = {}) {
    const { ctx } = this.holder; ctx.save(); ctx.fillStyle = color; ctx.globalAlpha = alpha;
    for (let i = 0; i < xs.length; i++) { ctx.beginPath(); ctx.arc(this.X(xs[i]), this.Y(ys[i]), r, 0, 7); ctx.fill(); } ctx.restore();
  }
  bars(xs, hs, wBar, { color = PAL.navy, alpha = 0.8 } = {}) {
    const { ctx } = this.holder; ctx.save(); ctx.fillStyle = color; ctx.globalAlpha = alpha;
    for (let i = 0; i < xs.length; i++) { const x0 = this.X(xs[i] - wBar / 2), x1 = this.X(xs[i] + wBar / 2), y = this.Y(hs[i]), y0 = this.Y(this.ylim[0]); ctx.fillRect(x0, y, Math.max(1, x1 - x0 - 0.5), y0 - y); } ctx.restore();
  }
  text(x, y, str, { color = PAL.ink, size = 12, align = 'left', font = SANS } = {}) { const { ctx } = this.holder; ctx.save(); ctx.fillStyle = color; ctx.font = `${size}px ${font}`; ctx.textAlign = align; ctx.fillText(str, x, y); ctx.restore(); }
}
export const legend = (items) => el('div', { class: 'legend' }, items.map(([label, color, dash]) => el('span', {}, el('i', { class: dash ? 'dash' : '', style: `border-color:${color}` }), label)));
// ---- État partageable dans l'URL (#cle=valeur&...) ----
export function readHash() { const o = {}; new URLSearchParams(location.hash.slice(1)).forEach((v, k) => { o[k] = v; }); return o; }
export function writeHash(o) { try { history.replaceState(null, '', '#' + new URLSearchParams(o).toString()); } catch (e) { /* file:// */ } }
// ---- Boucle d'animation ----
export function loop(fn) { let last = performance.now(), id = 0, on = true; const tick = (t) => { if (!on) return; fn(Math.min(0.1, (t - last) / 1000), t); last = t; id = requestAnimationFrame(tick); }; id = requestAnimationFrame(tick); return { stop() { on = false; cancelAnimationFrame(id); }, start() { if (!on) { on = true; last = performance.now(); id = requestAnimationFrame(tick); } } }; }
// ---- Favicon commun aux applications ----
function setFavicon() {
  let favicon = document.querySelector('link[rel="icon"]');

  if (!favicon) {
    favicon = document.createElement('link');
    favicon.rel = 'icon';
    document.head.appendChild(favicon);
  }

  favicon.type = 'image/svg+xml';
  favicon.href = '../assets/favicon.svg';
}


// ---- Gabarit commun des pages d'application ----
export function appShell({ titre, eyebrow, badge = 'sim', badgeText, aspect = 0.62 }) {
  setFavicon();

  const embed = new URLSearchParams(location.search).get('embed') === '1';
  document.body.classList.add('app'); if (embed) document.body.classList.add('embed');
  const labels = { sim: 'simulation statistique', illu: 'animation illustrative', concept: 'représentation conceptuelle' };
  const root = document.getElementById('app');
  root.className = 'appbody';
  const stage = el('div', { class: 'stage' }), panel = el('div', { class: 'panel' });
  root.append(stage, panel);
  document.body.prepend(el('header', { class: 'apphead' }, el('span', { class: 'eyebrow' }, eyebrow || 'Laboratoire'), el('h1', {}, titre), el('div', { class: 'right' }, el('span', { class: 'badge ' + badge }, badgeText || labels[badge]), el('a', { href: '../index.html', class: 'small' }, '← Parcours'))));
  document.title = titre + ' — Voyage au cœur de la physique moderne';
  return { stage, panel, controls: new Controls(panel), embed };
}
// Tampon de statistiques : affichage « N tirages »
export const counterBadge = (text) => el('div', { class: 'small muted', style: 'font-family:var(--sans);margin:.1rem 0 0 .2rem' }, text);
