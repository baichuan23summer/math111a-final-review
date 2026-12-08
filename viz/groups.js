/* Math 111A visualizations: isometries, actions, Burnside, classes of S_n, Sylow, cosets. */
(function () {
'use strict';
const { S, G, clear, txt, svg, seg, dot, rect, path, axes, slider, choice, check, button, drag, def, arrow, fmt, clip } = V;
const PI = Math.PI;
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a; };
const phi = n => { let c = 0; for (let i = 1; i <= n; i++) if (gcd(i, n) === 1) c++; return c; };
const divisors = n => { const d = []; for (let i = 1; i <= n; i++) if (n % i === 0) d.push(i); return d; };
const factor = n => { const f = []; let p = 2; while (n > 1) { if (n % p === 0) { let k = 0; while (n % p === 0) { n /= p; k++; } f.push([p, k]); } p++; } return f; };
const fact = n => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };
const sup = k => String(k).split('').map(ch => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+ch]).join('');
const piFrac = (k, den) => { if (k === 0) return '0'; const g = gcd(k, den), a = k / g, d = den / g; return (a === 1 ? '' : a) + 'π' + (d === 1 ? '' : '/' + d); };
const pt = (x, y) => '(' + fmt(x, 2) + ', ' + fmt(y, 2) + ')';
const poly = pts => pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('') + 'Z';

/* ---------- I: isometry explorer ---------- */
def({ ch: 'I', id: 'iso', n: 'I1 · I2', t: 'Isometry explorer',
  s: 'Build \\(t_a\\rho_\\theta\\) or \\(t_a\\rho_\\theta r\\) and see what it does to the letter F. The purple mark is the fixed-point set: one point for a rotation, a line for a reflection, nothing for a translation or a glide.',
  note: 'Turn "include r" on and drag \\(a\\) around: when \\(a\\) is perpendicular to the mirror you get a reflection, and the moment \\(a\\) picks up a component along the mirror the fixed line disappears (a glide). Without \\(r\\), any \\(\\theta\\ne0\\) gives exactly one fixed point however large \\(a\\) is.',
  f(c) {
    const s = svg(c.fig, 400, 300, 'plane with a letter F and its image under the isometry');
    const A = axes(s, { x0: -6, x1: 6, y0: -4.5, y1: 4.5, L: 10, R: 390, T: 8, B: 292, xt: [-4, -2, 2, 4], yt: [-4, -2, 2, 4] });
    const g = G(s); g.setAttribute('clip-path', clip(s, 10, 8, 380, 284));
    const F = [[0.5, 0.4], [1.1, 0.4], [1.1, 1.5], [2.0, 1.5], [2.0, 2.1], [1.1, 2.1], [1.1, 2.5], [2.4, 2.5], [2.4, 3.1], [0.5, 3.1]];
    const st = { k: 6, a1: 2, a2: 2, refl: true };
    const scr = p => [A.X(p[0]), A.Y(p[1])];
    function draw() {
      const th = st.k * PI / 12, co = Math.cos(th), si = Math.sin(th);
      const ap = v => { const x = v[0], y = st.refl ? -v[1] : v[1]; return [x * co - y * si + st.a1, x * si + y * co + st.a2]; };
      clear(g);
      path(g, poly(F.map(scr)), 'ss w15 fs o15');
      path(g, poly(F.map(ap).map(scr)), 'sa w2 fa o2');
      let kind, fixed;
      const zeroA = Math.abs(st.a1) < 1e-9 && Math.abs(st.a2) < 1e-9;
      if (!st.refl) {
        if (st.k === 0) {
          if (zeroA) { kind = 'the identity'; fixed = 'every point'; }
          else { kind = 'a translation by ' + pt(st.a1, st.a2); fixed = 'none'; arrow(g, A.X(0), A.Y(0), A.X(st.a1), A.Y(st.a2), 'sb', 8, 'w2'); }
        } else {
          const det = 2 - 2 * co, cx = ((1 - co) * st.a1 - si * st.a2) / det, cy = (si * st.a1 + (1 - co) * st.a2) / det;
          dot(g, A.X(cx), A.Y(cy), 5, 'fc');
          seg(g, A.X(cx), A.Y(cy), A.X(F[0][0]), A.Y(F[0][1]), 'sc w1 dash');
          const q = ap(F[0]); seg(g, A.X(cx), A.Y(cy), A.X(q[0]), A.Y(q[1]), 'sc w1 dash');
          kind = 'a rotation by ' + piFrac(st.k, 12) + ' about ' + pt(cx, cy); fixed = 'the single point ' + pt(cx, cy);
        }
      } else {
        const ux = Math.cos(th / 2), uy = Math.sin(th / 2), al = st.a1 * ux + st.a2 * uy;
        const px = st.a1 - al * ux, py = st.a2 - al * uy, qx = px / 2, qy = py / 2;
        seg(g, A.X(qx - 12 * ux), A.Y(qy - 12 * uy), A.X(qx + 12 * ux), A.Y(qy + 12 * uy), 'sc w2');
        const sl = uy / ux, ic = qy - sl * qx;
        const line = Math.abs(ux) < 1e-9 ? 'x = ' + fmt(qx, 2) : 'y = ' + (Math.abs(sl) < 5e-4 ? fmt(ic, 2) : (Math.abs(sl - 1) < 5e-4 ? 'x' : Math.abs(sl + 1) < 5e-4 ? '−x' : fmt(sl, 3) + '·x') + (Math.abs(ic) < 5e-4 ? '' : (ic < 0 ? ' − ' : ' + ') + fmt(Math.abs(ic), 2)));
        if (Math.abs(al) < 1e-9) { kind = 'the reflection in the line ' + line; fixed = 'that whole line'; }
        else { arrow(g, A.X(qx), A.Y(qy), A.X(qx + al * ux), A.Y(qy + al * uy), 'sb', 8, 'w2'); kind = 'a glide reflection: mirror ' + line + ', then slide by ' + pt(al * ux, al * uy); fixed = 'none'; }
      }
      const m = st.refl ? [co, si, si, -co] : [co, -si, si, co];
      const term = (v, name) => Math.abs(v) < 5e-4 ? '' : (v < 0 ? ' − ' : ' + ') + (Math.abs(Math.abs(v) - 1) < 5e-4 ? '' : fmt(Math.abs(v), 3) + '·') + name;
      const row = (p, q, a) => { let e = (term(p, 'x') + term(q, 'y') + (Math.abs(a) < 5e-4 ? '' : (a < 0 ? ' − ' : ' + ') + fmt(Math.abs(a), 2))).trim(); if (!e) return '0'; return e.replace(/^\+ /, '').replace(/^− /, '−'); };
      c.out.innerHTML = 's = t<sub>' + pt(st.a1, st.a2) + '</sub> ρ<sub>' + piFrac(st.k, 12) + '</sub>' + (st.refl ? ' r' : '') +
        ', so s(x, y) = (' + row(m[0], m[1], st.a1) + ', ' + row(m[2], m[3], st.a2) + ').<br>It is <b>' + kind + '</b>. Fixed points: <b>' + fixed + '</b>.';
    }
    const sk = slider(c.ctl, 'θ', 0, 23, 1, st.k, v => { st.k = v; draw(); }, v => piFrac(v, 12));
    const s1 = slider(c.ctl, 'a₁', -4, 4, 0.5, st.a1, v => { st.a1 = v; draw(); });
    const s2 = slider(c.ctl, 'a₂', -4, 4, 0.5, st.a2, v => { st.a2 = v; draw(); });
    const cb = document.createElement('label'); cb.className = 'ck'; const ci = document.createElement('input'); ci.type = 'checkbox'; ci.checked = st.refl;
    ci.addEventListener('change', () => { st.refl = ci.checked; draw(); }); const cs = document.createElement('span'); cs.textContent = 'include r'; cb.append(ci, cs); c.ctl.appendChild(cb);
    const preset = (k, a1, a2, r) => () => { st.k = k; st.a1 = a1; st.a2 = a2; st.refl = r; sk.set(k, false); s1.set(a1, false); s2.set(a2, false); ci.checked = r; draw(); };
    button(c.ctl, 'FP 2', preset(6, 2, 2, true));
    button(c.ctl, 'FP 1(b)', preset(6, 0, 0, true));
    button(c.ctl, 'HW5 1(a)', preset(6, 2, 0, false));
    button(c.ctl, 'HW5 1(b)', preset(12, 2, 0, true));
    draw();
  } });

/* ---------- A: D4 on the square ---------- */
def({ ch: 'A', id: 'orb', n: 'A1', t: 'D₄ acting on a square: orbit and stabilizer',
  s: 'Pick what \\(D_4\\) acts on, then click group elements. Blue is the orbit of the purple object; the orange dashed mark is where the chosen element sends it. Vertices are labelled as in Lecture 12.',
  note: 'For the diagonals the stabilizer has order 4 and is also the kernel of the action (Final Practice 11). For vertices and edges the stabilizer has order 2 and the kernel is trivial.',
  f(c) {
    const s = svg(c.fig, 400, 250, 'a square with vertices labelled 1 to 4');
    const cx = 200, cy = 125, R = 82;
    const P = { 1: [cx + R, cy + R], 2: [cx + R, cy - R], 3: [cx - R, cy - R], 4: [cx - R, cy + R] };
    const EL = [
      { id: 'e', nm: 'e', long: 'the identity', p: { 1: 1, 2: 2, 3: 3, 4: 4 } },
      { id: 'r', nm: 'r', long: 'rotation by 90°', p: { 1: 2, 2: 3, 3: 4, 4: 1 } },
      { id: 'r2', nm: 'r²', long: 'rotation by 180°', p: { 1: 3, 2: 4, 3: 1, 4: 2 } },
      { id: 'r3', nm: 'r³', long: 'rotation by 270°', p: { 1: 4, 2: 1, 3: 2, 4: 3 } },
      { id: 'mh', nm: 'm─', long: 'reflection in the horizontal line through edge midpoints', p: { 1: 2, 2: 1, 3: 4, 4: 3 }, m: [[cx - R - 22, cy], [cx + R + 22, cy]] },
      { id: 'mv', nm: 'm│', long: 'reflection in the vertical line through edge midpoints', p: { 1: 4, 4: 1, 2: 3, 3: 2 }, m: [[cx, cy - R - 22], [cx, cy + R + 22]] },
      { id: 'd13', nm: 'm╲', long: 'reflection in the diagonal through 1 and 3', p: { 1: 1, 3: 3, 2: 4, 4: 2 }, m: [[cx - R - 16, cy - R - 16], [cx + R + 16, cy + R + 16]] },
      { id: 'd24', nm: 'm╱', long: 'reflection in the diagonal through 2 and 4', p: { 2: 2, 4: 4, 1: 3, 3: 1 }, m: [[cx - R - 16, cy + R + 16], [cx + R + 16, cy - R - 16]] }
    ];
    const SETS = { v: { name: 'vertices', all: [[1], [2], [3], [4]], sel: [1] }, e: { name: 'edges', all: [[1, 2], [2, 3], [3, 4], [1, 4]], sel: [1, 2] }, d: { name: 'diagonals', all: [[1, 3], [2, 4]], sel: [1, 3] } };
    const key = o => o.slice().sort().join(''), img = (g, o) => o.map(i => g.p[i]), show = o => '{' + o.slice().sort().join(',') + '}';
    const st = { kind: 'e', g: EL[1] };
    const g = G(s);
    function mark(o, cls, r) { if (o.length === 1) dot(g, P[o[0]][0], P[o[0]][1], r || 7, cls.replace(/\bs([abci])\b/, 'f$1').replace(/w\d+/, '')); else seg(g, P[o[0]][0], P[o[0]][1], P[o[1]][0], P[o[1]][1], cls); }
    function draw() {
      const T = SETS[st.kind]; clear(g);
      path(g, poly([P[1], P[2], P[3], P[4]]), 'ss w1 f0');
      if (st.g.m) seg(g, st.g.m[0][0], st.g.m[0][1], st.g.m[1][0], st.g.m[1][1], 'ss w1 dot2');
      const orbit = []; EL.forEach(e => { const k = key(img(e, T.sel)); if (orbit.indexOf(k) < 0) orbit.push(k); });
      T.all.forEach(o => { if (orbit.indexOf(key(o)) >= 0) mark(o, 'sa w3', 6); });
      mark(T.sel, 'sc w6', 8);
      const im = img(st.g, T.sel);
      if (im.length === 1) S('circle', { cx: P[im[0]][0], cy: P[im[0]][1], r: 12, class: 'sb w2 f0 dash' }, g); else seg(g, P[im[0]][0], P[im[0]][1], P[im[1]][0], P[im[1]][1], 'sb w3 dash');
      [1, 2, 3, 4].forEach(i => txt(g, P[i][0] + (P[i][0] > cx ? 16 : -16), P[i][1] + (P[i][1] > cy ? 16 : -8), String(i), 'lbb'));
      const stab = EL.filter(e => key(img(e, T.sel)) === key(T.sel));
      const ker = EL.filter(e => T.all.every(o => key(img(e, o)) === key(o)));
      const names = a => a.map(e => e.nm).join(', ');
      c.out.innerHTML = 'Orbit of ' + show(T.sel) + ': ' + T.all.filter(o => orbit.indexOf(key(o)) >= 0).map(show).join(', ') + ' (size ' + orbit.length + '). ' +
        'Stabilizer: ' + names(stab) + ' (order ' + stab.length + '). <b>' + orbit.length + ' × ' + stab.length + ' = 8 = |D₄|</b>.<br>' +
        'Kernel of the action on the ' + T.name + ': ' + names(ker) + '.<br>' +
        'Chosen: ' + st.g.nm + ' = ' + st.g.long + '; it sends ' + show(T.sel) + ' to ' + show(im) + (key(im) === key(T.sel) ? ' (so it is in the stabilizer).' : '.');
    }
    choice(c.ctl, 'acts on', [['v', 'vertex 1'], ['e', 'edge {1,2}'], ['d', 'diagonal {1,3}']], st.kind, v => { st.kind = v; draw(); });
    choice(c.ctl, 'g =', EL.map(e => [e.id, e.nm]), st.g.id, v => { st.g = EL.filter(e => e.id === v)[0]; draw(); });
    draw();
  } });

/* ---------- A: Burnside counter ---------- */
def({ ch: 'A', id: 'burn', n: 'B1', t: 'Burnside counter',
  s: 'Each bar is one type of symmetry: (how many of that type) × \\(k^{\\text{cycles}}\\). Burnside\'s Lemma adds the bars and divides by \\(|G|\\).',
  note: 'Check your tables against it: square with 5 colors gives 120 (Lecture 12); hexagon with 3 colors gives 92 (HW7 #3); cube faces with 2 colors gives 10 (Final Practice 18). The identity bar dominates as \\(k\\) grows, so the answer is roughly \\(k^n/|G|\\).',
  f(c) {
    const st = { shape: 'D', n: 4, k: 5 };
    function types() {
      const n = st.n, out = [];
      if (st.shape === 'cube') return { name: 'the 6 faces of a cube under its 24 rotations', G: 24, t: [
        { nm: 'identity', c: 1, cy: 6 }, { nm: '±90° about a face axis', c: 6, cy: 3 }, { nm: '180° about a face axis', c: 3, cy: 4 },
        { nm: '±120° about a vertex axis', c: 8, cy: 2 }, { nm: '180° about an edge axis', c: 6, cy: 3 }] };
      if (st.shape === 'tet') return { name: 'the 4 faces of a tetrahedron under its 12 rotations', G: 12, t: [
        { nm: 'identity', c: 1, cy: 4 }, { nm: '±120° about a vertex axis', c: 8, cy: 2 }, { nm: '180° about an edge axis', c: 3, cy: 2 }] };
      divisors(n).reverse().forEach(d => out.push({ nm: d === n ? 'identity' : 'rotations with ' + d + (d === 1 ? ' cycle' : ' cycles'), c: phi(n / d), cy: d }));
      if (st.shape === 'D') {
        if (n % 2) out.push({ nm: 'reflections (through a vertex)', c: n, cy: (n + 1) / 2 });
        else { out.push({ nm: 'reflections through 2 vertices', c: n / 2, cy: n / 2 + 1 }); out.push({ nm: 'reflections through edge midpoints', c: n / 2, cy: n / 2 }); }
      }
      return { name: 'the ' + n + ' vertices of a regular ' + n + '-gon under ' + (st.shape === 'D' ? 'D' : 'C') + '<sub>' + n + '</sub>', G: st.shape === 'D' ? 2 * n : n, t: out };
    }
    function draw() {
      const T = types(), rows = T.t.map(r => ({ r, v: r.c * Math.pow(st.k, r.cy) })), mx = Math.max.apply(null, rows.map(x => x.v)), tot = rows.reduce((a, x) => a + x.v, 0);
      clear(c.fig); const h = rows.length * 34 + 8, s = svg(c.fig, 400, h, 'contribution of each type of symmetry');
      rows.forEach((x, i) => {
        const y = 6 + i * 34;
        txt(s, 4, y + 10, x.r.c + ' × ' + x.r.nm + ' → ' + st.k + sup(x.r.cy), 'lb', 'start');
        rect(s, 4, y + 15, Math.max(2, 300 * x.v / mx), 11, i === 0 ? 'fc' : 'fa');
        txt(s, 10 + Math.max(2, 300 * x.v / mx), y + 25, String(x.v), 'lbb', 'start');
      });
      const ans = tot / T.G;
      c.out.innerHTML = 'Coloring ' + T.name + ' with ' + st.k + (st.k === 1 ? ' color' : ' colors') + ': (' + rows.map(x => x.v).join(' + ') + ') / ' + T.G + ' = ' + tot + ' / ' + T.G + ' = <b>' + ans + '</b> colorings up to symmetry.';
    }
    choice(c.ctl, '', [['D', 'n-gon, Dₙ'], ['C', 'n-gon, rotations only'], ['cube', 'cube faces'], ['tet', 'tetrahedron faces']], st.shape, v => { st.shape = v; draw(); });
    slider(c.ctl, 'n', 3, 8, 1, st.n, v => { st.n = v; draw(); });
    slider(c.ctl, 'colors k', 1, 6, 1, st.k, v => { st.k = v; draw(); });
    draw();
  } });

/* ---------- C: class equation of S_n ---------- */
def({ ch: 'C', id: 'cls', n: 'C3', t: 'Class equation of Sₙ',
  s: 'One row for each cycle type (partition of \\(n\\)). The bar is the size of the conjugacy class, \\(n!/\\prod k^{m_k}m_k!\\); the centralizer order is the denominator.',
  note: 'The row sizes add up to \\(n!\\): that is the class equation of \\(S_n\\) (HW7 #1 is the case \\(n=6\\)). The only class of size 1 is the identity for \\(n\\ge3\\), so the center of \\(S_n\\) is trivial.',
  f(c) {
    const st = { n: 4 };
    function parts(n, mx) { if (n === 0) return [[]]; const out = []; for (let k = Math.min(n, mx); k >= 1; k--) parts(n - k, k).forEach(p => out.push([k].concat(p))); return out; }
    function draw() {
      const n = st.n, N = fact(n), rows = parts(n, n).reverse().map(p => { const m = {}; p.forEach(k => { m[k] = (m[k] || 0) + 1; }); let cen = 1; Object.keys(m).forEach(k => { cen *= Math.pow(+k, m[k]) * fact(m[k]); }); return { p, cen, size: N / cen }; });
      const mx = Math.max.apply(null, rows.map(r => r.size));
      clear(c.fig); const s = svg(c.fig, 400, rows.length * 19 + 8, 'conjugacy class sizes of the symmetric group');
      rows.forEach((r, i) => {
        const y = 5 + i * 19;
        txt(s, 4, y + 11, r.p.join('+'), 'lb', 'start');
        rect(s, 96, y + 2, Math.max(1.5, 190 * r.size / mx), 11, r.size === 1 ? 'fc' : 'fa');
        txt(s, 102 + Math.max(1.5, 190 * r.size / mx), y + 11, r.size + '  (centralizer ' + r.cen + ')', 'lbs', 'start');
      });
      c.out.innerHTML = '|S<sub>' + n + '</sub>| = ' + rows.map(r => r.size).join(' + ') + ' = <b>' + N + '</b>. Number of conjugacy classes: <b>' + rows.length + '</b> (the number of partitions of ' + n + ').';
    }
    slider(c.ctl, 'n', 2, 7, 1, st.n, v => { st.n = v; draw(); });
    draw();
  } });

/* ---------- S: Sylow calculator ---------- */
def({ ch: 'S', id: 'syl', n: 'S1 · S2', t: 'Sylow calculator',
  s: 'For \\(|G|=n=p^km\\): each row lists the divisors of \\(m\\). Filled blue circles are the divisors \\(\\equiv1\\pmod p\\), the only possible values of \\(n_p\\) by the Third Sylow Theorem.',
  note: 'Try 20, 40, 84, 50 and 231: at least one row has a single blue circle, so that Sylow subgroup is normal. Try 12, 30 and 56: no row is forced, and you need the element-counting argument. These are candidates only: which values really occur depends on the group.',
  f(c) {
    const st = { n: 90 };
    function draw() {
      const n = st.n, f = factor(n);
      clear(c.fig); const s = svg(c.fig, 400, f.length * 58 + 6, 'divisors of m for each prime');
      const forced = [], combos = [];
      f.forEach((pk, i) => {
        const p = pk[0], k = pk[1], q = Math.pow(p, k), m = n / q, ds = divisors(m), ok = ds.filter(d => d % p === 1 % p), y = 6 + i * 58;
        txt(s, 4, y + 12, 'p = ' + p + ':  Sylow order ' + p + (k > 1 ? sup(k) : '') + (k > 1 ? ' = ' + q : '') + ',  m = ' + m, 'lbb', 'start');
        const step = Math.min(34, 380 / ds.length);
        ds.forEach((d, j) => {
          const x = 18 + j * step, good = ok.indexOf(d) >= 0;
          S('circle', { cx: x, cy: y + 34, r: Math.min(13, step / 2 - 1), class: good ? 'fa' : 'hollow ss w1' }, s);
          const t = txt(s, x, y + 38, String(d), 'tk'); if (good) t.setAttribute('style', 'fill:var(--bg);font-weight:600');
        });
        combos.push(ok.length); if (ok.length === 1 && m > 1) forced.push(p);
      });
      let verdict;
      if (f.length === 1 && f[0][1] === 1) verdict = n + ' is prime: every group of order ' + n + ' is cyclic (and simple). One isomorphism class.';
      else if (f.length === 1) verdict = n + ' = ' + f[0][0] + sup(f[0][1]) + ' is a prime power: G is its own Sylow subgroup, a p-group. Its center is not trivial' + (f[0][1] === 2 ? ', and since the order is p² it is abelian.' : '.');
      else if (forced.length) verdict = 'n<sub>p</sub> = 1 is forced for p = ' + forced.join(', ') + (forced.length > 1 ? ': those Sylow subgroups are normal' : ': that Sylow subgroup is normal') + ', so <b>no group of order ' + n + ' is simple</b>.';
      else verdict = 'Sylow III alone does not force any n<sub>p</sub> = 1. Try counting elements of prime order (question type S2).';
      const list = f.map(pk => { const p = pk[0], q = Math.pow(p, pk[1]), ok = divisors(n / q).filter(d => d % p === 1 % p); return 'n<sub>' + p + '</sub> ∈ {' + ok.join(', ') + '}'; }).join(';  ');
      c.out.innerHTML = n + ' = ' + f.map(pk => pk[0] + (pk[1] > 1 ? sup(pk[1]) : '')).join(' · ') + '.  ' + list + '.  ' +
        (f.length > 1 ? 'Combinations allowed by Sylow III: ' + combos.join(' × ') + ' = ' + combos.reduce((a, b) => a * b, 1) + '.<br>' : '<br>') + verdict;
    }
    const sl = slider(c.ctl, '|G|', 2, 240, 1, st.n, v => { st.n = v; draw(); });
    button(c.ctl, '−', () => sl.set(Math.max(2, st.n - 1)));
    button(c.ctl, '+', () => sl.set(Math.min(240, st.n + 1)));
    [10, 20, 32, 40, 50, 84, 90, 231].forEach(v => button(c.ctl, String(v), () => sl.set(v)));
    draw();
  } });

/* ---------- Q: cosets of a line ---------- */
def({ ch: 'Q', id: 'coset', n: 'P1', t: 'Cosets of a line in ℝ²: the quotient ℝ²/H',
  s: 'The black line is the subgroup \\(H=\\{y=mx\\}\\). Drag \\(P\\) (blue) and \\(Q\\) (orange). The coset \\(P+H\\) is the parallel line through \\(P\\); the purple dashed line is the coset of \\(P+Q\\). This is midterm written 2(c), where \\(m=-\\frac12\\).',
  note: 'Slide \\(P\\) along its own blue line: the coset does not change, and neither does the purple line. That is what "the operation on cosets is well defined" means. Each coset is named by its \\(y\\)-intercept, the intercepts add, and so \\(\\R^2/H\\cong\\R\\).',
  f(c) {
    const s = svg(c.fig, 400, 300, 'a line through the origin and three parallel cosets');
    const A = axes(s, { x0: -6, x1: 6, y0: -4.5, y1: 4.5, L: 10, R: 390, T: 8, B: 292, xt: [-4, -2, 2, 4], yt: [-4, -2, 2, 4] });
    const g = G(s); g.setAttribute('clip-path', clip(s, 10, 8, 380, 284));
    const top = G(s);
    const st = { m: -0.5, P: [2, 1], Q: [-1, 1.5] };
    const hP = dot(top, 0, 0, 7, 'fa ring'), hQ = dot(top, 0, 0, 7, 'fb ring');
    const snap = v => Math.round(v * 2) / 2;
    function line(b, cls) { seg(g, A.X(-7), A.Y(-7 * st.m + b), A.X(7), A.Y(7 * st.m + b), cls); }
    function draw() {
      clear(g);
      const cP = st.P[1] - st.m * st.P[0], cQ = st.Q[1] - st.m * st.Q[0], R = [st.P[0] + st.Q[0], st.P[1] + st.Q[1]];
      line(0, 'si w2'); line(cP, 'sa w2'); line(cQ, 'sb w2'); line(cP + cQ, 'sc w2 dash');
      dot(g, A.X(R[0]), A.Y(R[1]), 4.5, 'fc');
      txt(g, A.X(R[0]) + 8, A.Y(R[1]) - 7, 'P+Q', 'lbs', 'start');
      hP.setAttribute('cx', A.X(st.P[0])); hP.setAttribute('cy', A.Y(st.P[1]));
      hQ.setAttribute('cx', A.X(st.Q[0])); hQ.setAttribute('cy', A.Y(st.Q[1]));
      c.out.innerHTML = 'P = ' + pt(st.P[0], st.P[1]) + ': coset P + H has y-intercept ' + fmt(cP, 2) + '.  Q = ' + pt(st.Q[0], st.Q[1]) + ': intercept ' + fmt(cQ, 2) +
        '.<br>P + Q = ' + pt(R[0], R[1]) + ': intercept ' + fmt(cP + cQ, 2) + ' = ' + fmt(cP, 2) + ' + ' + fmt(cQ, 2) + '. <b>Intercepts add.</b>';
    }
    const mk = (h, key) => drag(s, h, () => [A.X(st[key][0]), A.Y(st[key][1])], (x, y) => { st[key] = [V.clamp(snap(A.X.inv(x)), -5.5, 5.5), V.clamp(snap(A.Y.inv(y)), -4, 4)]; draw(); }, 16);
    mk(hP, 'P'); mk(hQ, 'Q');
    slider(c.ctl, 'slope m', -2, 2, 0.5, st.m, v => { st.m = v; draw(); });
    draw();
  } });
})();
