/* Math 111A visualizations: shared engine (SVG helpers, controls, animation loop). Same engine as the 6B and 118A sites. */
(function () {
'use strict';
const NS = 'http://www.w3.org/2000/svg';
const RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
let uid = 0;

function S(tag, a, p) {
  const e = document.createElementNS(NS, tag);
  if (a) for (const k in a) if (a[k] !== undefined && a[k] !== null) e.setAttribute(k, a[k]);
  if (p) p.appendChild(e);
  return e;
}
function G(p, cls) { return S('g', cls ? { class: cls } : {}, p); }
function clear(e) { while (e.firstChild) e.removeChild(e.firstChild); return e; }
function txt(p, x, y, s, cls, anchor) {
  const t = S('text', { x: +(+x).toFixed(1), y: +(+y).toFixed(1), class: cls || 'lb', 'text-anchor': anchor || 'middle' }, p);
  t.textContent = s; return t;
}
function lin(d0, d1, r0, r1) {
  const f = v => r0 + (v - d0) * (r1 - r0) / (d1 - d0);
  f.inv = u => d0 + (u - r0) * (d1 - d0) / (r1 - r0);
  f.d0 = d0; f.d1 = d1; f.r0 = r0; f.r1 = r1;
  return f;
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function fmt(v, d) {
  if (!isFinite(v)) return v > 0 ? '∞' : (v < 0 ? '−∞' : '—');
  const r = +(+v).toFixed(d === undefined ? 3 : d);
  return (Object.is(r, -0) ? 0 : r).toString().replace('-', '−');
}
function svg(fig, w, h, label) {
  const s = S('svg', { viewBox: `0 0 ${w || 400} ${h || 220}`, role: 'img', 'aria-label': label || 'diagram' }, fig);
  return s;
}
function clip(s, x, y, w, h) {
  const id = 'vclip' + (++uid);
  const d = S('defs', {}, s); const c = S('clipPath', { id }, d);
  S('rect', { x, y, width: w, height: h }, c);
  return `url(#${id})`;
}
function seg(p, x1, y1, x2, y2, cls) { return S('line', { x1: +x1.toFixed(2), y1: +y1.toFixed(2), x2: +x2.toFixed(2), y2: +y2.toFixed(2), class: cls || 'ax' }, p); }
function dot(p, x, y, r, cls) { return S('circle', { cx: +x.toFixed(2), cy: +y.toFixed(2), r: r || 3.5, class: cls || 'fi' }, p); }
function rect(p, x, y, w, h, cls) {
  if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; }
  return S('rect', { x: +x.toFixed(2), y: +y.toFixed(2), width: +w.toFixed(2), height: +h.toFixed(2), class: cls }, p);
}
function path(p, d, cls) { return S('path', { d, class: cls || 'sa w2 f0' }, p); }

/* number line from a to b at height y */
function nline(p, X, y, a, b, ticks, f) {
  seg(p, X(a), y, X(b), y, 'ax');
  (ticks || []).forEach(t => { seg(p, X(t), y - 3, X(t), y + 3, 'ax'); txt(p, X(t), y + 14, f ? f(t) : fmt(t), 'tk'); });
}
/* interval on a number line: ends 'o' open, 'c' closed, '' none */
function ival(p, X, y, a, b, cls, lo, hi, w) {
  const g = G(p);
  S('line', { x1: X(a), x2: X(b), y1: y, y2: y, class: (cls || 'sa') + ' ' + (w || 'w4'), 'stroke-linecap': 'butt' }, g);
  const end = (x, k) => { if (k === 'o') dot(g, X(x), y, 3.6, 'hollow ' + (cls || 'sa') + ' w2'); else if (k === 'c') dot(g, X(x), y, 3.6, (cls || 'sa').replace(/\bs(\w)/, 'f$1')); };
  end(a, lo); end(b, hi);
  return g;
}
/* axes frame for plots */
function axes(p, o) {
  const X = lin(o.x0, o.x1, o.L, o.R), Y = lin(o.y0, o.y1, o.B, o.T);
  const g = G(p, 'axes');
  const ya = o.xAt !== undefined ? Y(o.xAt) : ((o.y0 <= 0 && o.y1 >= 0) ? Y(0) : o.B);
  const xa = o.yAt !== undefined ? X(o.yAt) : ((o.x0 <= 0 && o.x1 >= 0) ? X(0) : o.L);
  seg(g, o.L, ya, o.R, ya, 'ax'); seg(g, xa, o.T, xa, o.B, 'ax');
  (o.xt || []).forEach(t => { seg(g, X(t), ya, X(t), ya + 3, 'ax'); txt(g, X(t), ya + 13, o.xf ? o.xf(t) : fmt(t), 'tk'); });
  (o.yt || []).forEach(t => { seg(g, xa - 3, Y(t), xa, Y(t), 'ax'); txt(g, xa - 5, Y(t) + 3, o.yf ? o.yf(t) : fmt(t), 'tk', 'end'); });
  if (o.xl) txt(g, o.R, ya - 5, o.xl, 'lbs', 'end');
  if (o.yl) txt(g, xa + 5, o.T + 9, o.yl, 'lbs', 'start');
  return { X, Y, g, ya, xa };
}
/* polyline of a function, broken where undefined or off-range */
function fpath(f, X, Y, a, b, n, lo, hi) {
  n = n || 400; lo = lo === undefined ? -Infinity : lo; hi = hi === undefined ? Infinity : hi;
  let d = '', pen = false, prev = null;
  for (let i = 0; i <= n; i++) {
    const x = a + (b - a) * i / n, y = f(x);
    if (!isFinite(y) || y < lo || y > hi) { pen = false; prev = null; continue; }
    const px = X(x), py = Y(y);
    if (pen && prev !== null && Math.abs(py - prev) > 60) pen = false;
    d += (pen ? 'L' : 'M') + px.toFixed(1) + ' ' + py.toFixed(1); pen = true; prev = py;
  }
  return d;
}

/* ---------- controls ---------- */
function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
function slider(ctl, label, min, max, step, val, on, f) {
  const w = el('label', 'sl'); w.appendChild(el('span', '', label));
  const i = el('input'); i.type = 'range'; i.min = min; i.max = max; i.step = step; i.value = val;
  const o = el('output'); const show = () => { o.textContent = f ? f(+i.value) : fmt(+i.value); };
  i.addEventListener('input', () => { show(); on(+i.value); });
  w.append(i, o); ctl.appendChild(w); show();
  return { el: i, get v() { return +i.value; }, set(v, fire) { i.value = v; show(); if (fire !== false) on(+i.value); } };
}
function choice(ctl, label, opts, val, on) {
  const w = el('div', 'seg'); w.setAttribute('role', 'group');
  if (label) w.appendChild(el('span', 'segl', label));
  let cur = val; const bs = [];
  opts.forEach(([v, t]) => {
    const b = el('button', '', t); b.type = 'button';
    b.addEventListener('click', () => { cur = v; sync(); on(v); });
    bs.push([v, b]); w.appendChild(b);
  });
  const sync = () => bs.forEach(([v, b]) => { b.classList.toggle('on', v === cur); b.setAttribute('aria-pressed', v === cur ? 'true' : 'false'); });
  sync(); ctl.appendChild(w);
  return { get v() { return cur; }, set(v, fire) { cur = v; sync(); if (fire !== false) on(v); } };
}
function check(ctl, label, val, on) {
  const w = el('label', 'ck'); const i = el('input'); i.type = 'checkbox'; i.checked = !!val;
  i.addEventListener('change', () => on(i.checked)); w.append(i, el('span', '', label)); ctl.appendChild(w);
  return { get v() { return i.checked; } };
}
function button(ctl, label, on) { const b = el('button', 'btn', label); b.type = 'button'; b.addEventListener('click', on); ctl.appendChild(b); return b; }

/* ---------- dragging (pointer + keyboard) ---------- */
function drag(s, handle, getPos, on, kstep) {
  const root = s.ownerSVGElement || s;
  handle.classList.add('hdl'); handle.setAttribute('tabindex', '0'); handle.setAttribute('role', 'slider');
  const toSvg = ev => { const pt = root.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY; return pt.matrixTransform(root.getScreenCTM().inverse()); };
  handle.addEventListener('pointerdown', e => {
    e.preventDefault(); try { handle.setPointerCapture(e.pointerId); } catch (err) { /* capture is optional */ }
    const mv = ev => { const p = toSvg(ev); on(p.x, p.y); };
    const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  });
  handle.addEventListener('keydown', e => {
    const k = kstep || 4, d = { ArrowLeft: [-k, 0], ArrowRight: [k, 0], ArrowUp: [0, -k], ArrowDown: [0, k] }[e.key];
    if (!d) return; e.preventDefault(); const p = getPos(); on(p[0] + d[0], p[1] + d[1]);
  });
}

/* ---------- animation loop: one rAF, runs only visible + playing players ---------- */
const players = new Set(); let raf = null, last = null;
function frame(t) {
  raf = null; const dt = last === null ? 0.016 : Math.min(0.05, (t - last) / 1000); last = t;
  let any = false;
  players.forEach(p => { if (p.on && p.card.__vis) { any = true; if (p.tick(dt) === false) p.end(); } });
  if (any) raf = requestAnimationFrame(frame); else last = null;
}
function kick() { if (!raf) { last = null; raf = requestAnimationFrame(frame); } }
function player(ctl, tick, opt) {
  opt = opt || {};
  const p = { on: false, done: false, tick, card: ctl.closest('.viz') };
  const b = button(ctl, '▶ Play', () => p.toggle());
  p.play = () => { if (p.done && opt.reset) opt.reset(); p.done = false; p.on = true; b.textContent = '❚❚ Pause'; b.setAttribute('aria-pressed', 'true'); kick(); };
  p.pause = () => { p.on = false; b.textContent = p.done ? '↺ Replay' : '▶ Play'; b.setAttribute('aria-pressed', 'false'); };
  p.end = () => { p.done = true; p.pause(); };
  p.toggle = () => (p.on ? p.pause() : p.play());
  players.add(p);
  if (opt.auto !== false && !RM) setTimeout(() => p.play(), 0);
  return p;
}
const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => { es.forEach(e => { e.target.__vis = e.isIntersecting; }); kick(); }, { rootMargin: '80px' }) : null;

/* ---------- registry and page builder ---------- */
const VIZ = [];
function def(o) { VIZ.push(o); }
const mathfix = h => (h || '').replace(/\\\((.+?)\\\)/g, (m, t) => '\\(' + t.replace(/</g, '\\lt ').replace(/>/g, '\\gt ') + '\\)');
function build() {
  const toc = {};
  VIZ.forEach(v => {
    const grid = document.querySelector(`.vgrid[data-ch="${v.ch}"]`); if (!grid) return;
    const a = el('article', 'viz'); a.id = 'v-' + v.id;
    a.innerHTML = `<header class="vh"><span class="vn">${v.n}</span><h3>${v.t}</h3></header>` +
      `<p class="vs">${mathfix(v.s)}</p><div class="fig"></div><div class="ctl"></div><p class="vout" aria-live="polite"></p>` +
      (v.note ? `<p class="vnote"><b>Notice.</b> ${mathfix(v.note)}</p>` : '');
    grid.appendChild(a);
    if (io) io.observe(a); else a.__vis = true;
    (toc[v.ch] = toc[v.ch] || []).push(`<a href="#v-${v.id}">${v.t}</a>`);
    try { v.f({ card: a, fig: a.querySelector('.fig'), ctl: a.querySelector('.ctl'), out: a.querySelector('.vout') }); }
    catch (e) { console.error('viz ' + v.id, e); a.querySelector('.fig').textContent = '(This visualization failed to load.)'; }
  });
  Object.keys(toc).forEach(ch => { const t = document.querySelector(`.vtoc[data-ch="${ch}"]`); if (t) t.innerHTML = toc[ch].join(''); });
  const n = document.getElementById('vcount'); if (n) n.textContent = VIZ.length;
}

window.V = { S, G, clear, txt, lin, clamp, fmt, svg, clip, seg, dot, rect, path, nline, ival, axes, fpath, slider, choice, check, button, drag, player, def, build, RM, el };
})();

/* ---------- extra shapes used by the 6B pages ---------- */
(function () {
'use strict';
const { S, G, seg } = V;
V.arrow = function (p, x1, y1, x2, y2, cls, head, w) {
  const g = G(p); head = head || 7;
  const a = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1);
  if (L < 0.8) return g;
  const h = Math.min(head, L * 0.6);
  const hx = x2 - Math.cos(a) * h, hy = y2 - Math.sin(a) * h;
  seg(g, x1, y1, hx, hy, (cls || 'sa') + ' ' + (w || 'w2'));
  const s = h * 0.55, px = -Math.sin(a) * s, py = Math.cos(a) * s;
  S('path', { d: `M${x2.toFixed(1)} ${y2.toFixed(1)}L${(hx + px).toFixed(1)} ${(hy + py).toFixed(1)}L${(hx - px).toFixed(1)} ${(hy - py).toFixed(1)}Z`, class: (cls || 'sa').replace(/\bs(\w)/, 'f$1') }, g);
  return g;
};
V.diamond = function (p, x, y, r, cls) { return S('path', { d: `M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z`, class: cls }, p); };
V.poly = function (p, pts, cls) { return S('path', { d: 'M' + pts.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L') + 'Z', class: cls }, p); };
V.pl = function (pts) { return 'M' + pts.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L'); };
/* Simpson's rule on [a,b] with n (even) panels */
V.simpson = function (f, a, b, n) { n = n || 400; if (n % 2) n++; const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h); return s * h / 3; };
})();

/* ---------- contour (marching squares) and erf ---------- */
(function () {
'use strict';
/* path for the level set f(x,y)=lev on [x0,x1]x[y0,y1], nx by ny cells */
V.contour = function (f, X, Y, x0, x1, y0, y1, nx, ny, lev) {
  lev = lev || 0; const hx = (x1 - x0) / nx, hy = (y1 - y0) / ny, v = [];
  for (let i = 0; i <= nx; i++) { v[i] = []; for (let j = 0; j <= ny; j++) v[i][j] = f(x0 + i * hx, y0 + j * hy) - lev; }
  let d = '';
  const P = (x, y) => X(x).toFixed(1) + ' ' + Y(y).toFixed(1);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const a = v[i][j], b = v[i + 1][j], c = v[i + 1][j + 1], e = v[i][j + 1];
    if (![a, b, c, e].every(isFinite)) continue;
    const xa = x0 + i * hx, ya = y0 + j * hy, pts = [];
    const cut = (p, q, x1_, y1_, x2_, y2_) => { if ((p < 0) !== (q < 0)) { const s = p / (p - q); pts.push([x1_ + s * (x2_ - x1_), y1_ + s * (y2_ - y1_)]); } };
    cut(a, b, xa, ya, xa + hx, ya); cut(b, c, xa + hx, ya, xa + hx, ya + hy);
    cut(c, e, xa + hx, ya + hy, xa, ya + hy); cut(e, a, xa, ya + hy, xa, ya);
    for (let k = 0; k + 1 < pts.length; k += 2) d += 'M' + P(pts[k][0], pts[k][1]) + 'L' + P(pts[k + 1][0], pts[k + 1][1]);
  }
  return d;
};
/* error function, Abramowitz-Stegun 7.1.26 (|error| < 1.5e-7) */
V.erf = function (x) {
  const s = x < 0 ? -1 : 1; x = Math.abs(x); const t = 1 / (1 + 0.3275911 * x);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return s * y;
};
})();
