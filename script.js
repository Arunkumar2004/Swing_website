// SWING website interactions: kept quiet on purpose. With reduced motion
// the page is static and fully readable.
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

// ---------- nav: solid on scroll, mobile menu, active link ----------
const nav = $('#nav');
const navLinks = $('#navLinks');
const navToggle = $('#navToggle');
function setMenu(open) {
  navLinks.classList.toggle('open', open);
  nav.classList.toggle('menu-open', open);
  navToggle.setAttribute('aria-expanded', open);
}
navToggle.addEventListener('click', () => setMenu(!navLinks.classList.contains('open')));
$$('a', navLinks).forEach(a => a.addEventListener('click', () => setMenu(false)));

const navIO = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    $$('.nav-links a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === `#${e.target.id}`));
  });
}, { rootMargin: '-45% 0px -50% 0px' });
$$('main section[id]').forEach(s => navIO.observe(s));

// ---------- reveal ----------
const revealIO = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); revealIO.unobserve(e.target); } });
}, { threshold: 0.12 });
$$('.reveal').forEach(el => revealIO.observe(el));

// ---------- solid nav + slow parallax on the program image ----------
const progImg = $('.program-media img');
let ticking = false;
function onScroll() {
  const y = window.scrollY, vh = window.innerHeight;
  nav.classList.toggle('solid', y > 40);
  if (!reduce) {
    const r = progImg.parentElement.getBoundingClientRect();
    if (r.top < vh && r.bottom > 0) progImg.style.transform = `translateY(${(r.top / vh) * -6}%)`;
  }
  ticking = false;
}
window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
onScroll();

// ---------- hero: live 3D rocket engine (x-ray wireframe) ----------
// A detailed generic liquid rocket engine modelled as meshes: bell nozzle,
// chamber, injector dome, gimbal block and mounting plate, two actuators,
// a stacked turbopump, a lattice frame and pipework. Every mesh line is drawn,
// front and back, fading with depth like a CAD wireframe view. Turns slowly;
// drag to spin. Colours follow the light/dark theme.
(function engine() {
  const c = $('#engine');
  if (!c) return;
  const ctx = c.getContext('2d');
  const TAU = Math.PI * 2;
  const meshes = [];                                  // { rows: [[x,y,z]...][], closedU, closedV, du, dv, k }

  // --- geometry helpers -------------------------------------------------------
  const mesh = (rows, o = {}) => meshes.push({ rows, closedU: o.closedU !== false, closedV: !!o.closedV, du: o.du || 1, dv: o.dv || 1, k: o.k || 'line' });
  const place = (p, M, T) => [M[0] * p[0] + M[1] * p[1] + M[2] * p[2] + T[0], M[3] * p[0] + M[4] * p[1] + M[5] * p[2] + T[1], M[6] * p[0] + M[7] * p[1] + M[8] * p[2] + T[2]];
  const UP = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  // surface of revolution: profile [[r, y], ...] around a local vertical axis
  function revolve(profile, nu, o = {}) {
    const M = o.M || UP, T = o.T || [0, 0, 0];
    mesh(profile.map(([r, y]) => Array.from({ length: nu }, (_, i) => { const a = i / nu * TAU + (o.phase || 0); return place([Math.cos(a) * r, y, Math.sin(a) * r], M, T); })), o);
  }
  // tube of radius r along a path
  function tube(path, r, nu, o = {}) {
    mesh(path.map((p, k) => {
      const q = path[Math.min(k + 1, path.length - 1)], b = path[Math.max(k - 1, 0)];
      let t = [q[0] - b[0], q[1] - b[1], q[2] - b[2]]; const tl = Math.hypot(...t) || 1; t = t.map(v => v / tl);
      const ref = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      let n = [t[1] * ref[2] - t[2] * ref[1], t[2] * ref[0] - t[0] * ref[2], t[0] * ref[1] - t[1] * ref[0]]; const nl = Math.hypot(...n) || 1; n = n.map(v => v / nl);
      const bb = [t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]];
      return Array.from({ length: nu }, (_, i) => { const a = i / nu * TAU, ca = Math.cos(a) * r, sa = Math.sin(a) * r;
        return [p[0] + n[0] * ca + bb[0] * sa, p[1] + n[1] * ca + bb[1] * sa, p[2] + n[2] * ca + bb[2] * sa]; });
    }), o);
  }
  // box: rectangular loops stacked in y
  function box(cx, cy, cz, sx, sy, sz, o = {}) {
    const loop = y => [[cx - sx, y, cz - sz], [cx + sx, y, cz - sz], [cx + sx, y, cz + sz], [cx - sx, y, cz + sz]];
    mesh(Array.from({ length: (o.layers || 1) + 1 }, (_, i) => loop(cy + sy - 2 * sy * i / (o.layers || 1))), o);
  }
  const bez = (p0, p1, p2, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1, 2].map(j => u * u * p0[j] + 2 * u * t * p1[j] + t * t * p2[j]); });
  const bez3 = (p0, p1, p2, p3, n = 22) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1, 2].map(j => u * u * u * p0[j] + 3 * u * u * t * p1[j] + 3 * u * t * t * p2[j] + t * t * t * p3[j]); });
  const arc = (R, y, a0, a1, n = 30, cx = 0, cz = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * R, y, cz + Math.sin(a) * R]; });
  const ring = (R, y, cx = 0, cz = 0, n = 32) => arc(R, y, 0, TAU * (n - 1) / n, n - 1, cx, cz);
  const rng = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));

  // --- the engine ---------------------------------------------------------------
  // bell nozzle, gridded, amber exit
  const bellR = t => 0.165 + 0.3 * (1 - Math.pow(1 - t, 2.1)), bellY = t => -0.15 - t * 0.82;
  revolve(rng(0, 1, 26).map(t => [bellR(t), bellY(t)]), 72);
  revolve([[bellR(1), bellY(1)], [bellR(1) + 0.02, bellY(1)]], 72, { k: 'amber' });
  tube(ring(0.215, -0.2, 0, 0, 40), 0.03, 8, { closedV: true, k: 'amber' });                 // nozzle coolant manifold
  // chamber, throat and injector dome
  revolve([[0.05, 0.64], [0.12, 0.62], [0.18, 0.57], [0.21, 0.5], [0.2, 0.45], [0.2, 0.32], [0.2, 0.18], [0.19, 0.06], [0.15, -0.03], [0.13, -0.08], [0.15, -0.13], [0.17, -0.15]], 32);
  [0.45, 0.24].forEach(y => tube(ring(0.215, y, 0, 0, 36), 0.014, 6, { closedV: true }));    // stiffener rings
  revolve([[0.2, 0.5], [0.28, 0.5], [0.28, 0.46], [0.2, 0.46]], 48, { du: 2 });              // flange
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; revolve([[0.012, 0.52], [0.012, 0.46]], 6, { T: [Math.cos(a) * 0.25, 0, Math.sin(a) * 0.25] }); }
  // gimbal block, mounting plate and its pads
  box(0, 0.74, 0, 0.07, 0.1, 0.07, { layers: 3 });
  revolve([[0.06, 0.64], [0.06, 0.62]], 16);
  box(-0.05, 0.97, 0, 0.36, 0.025, 0.16, { layers: 1 });
  box(-0.05, 1.0, 0, 0.3, 0.008, 0.13, { layers: 1 });
  [-0.26, 0.18].forEach(x => { box(x, 0.88, 0, 0.05, 0.06, 0.06, { layers: 2 }); revolve(rng(0.94, 0.82, 4).map(y => [0.03, y]), 12, { T: [x, 0, 0.1] }); });
  for (let i = 0; i < 4; i++) { const a = (i / 4 + 1 / 8) * TAU; tube([[Math.cos(a) * 0.06, 0.84, Math.sin(a) * 0.06], [Math.cos(a) * 0.2, 0.95, Math.sin(a) * 0.12]], 0.012, 6); }
  // two tall actuators, top left, with amber end eyes
  [[-0.4, 0.08], [-0.3, -0.06]].forEach(([x, z]) => {
    const top = [x - 0.02, 1.42, z], mid = [x, 0.9, z], bot = [x + 0.03, 0.5, z];
    tube([top, mid], 0.035, 12, { dv: 1 });
    tube(rng(0, 1, 6).map(t => [mid[0] + (bot[0] - mid[0]) * t, mid[1] + (bot[1] - mid[1]) * t, z]), 0.016, 8);
    [[1.42, 0.04], [1.32, 0.04], [1.0, 0.045]].forEach(([y, r]) => revolve([[r, y + 0.012], [r, y - 0.012]], 14, { T: [x - 0.02 + (1.42 - y) * 0.04, 0, z] }));
    tube(Array.from({ length: 16 }, (_, i) => { const a = i / 16 * TAU; return [top[0] + Math.cos(a) * 0.035, top[1] + 0.05 + Math.sin(a) * 0.035, z]; }), 0.01, 6, { closedV: true, k: 'amber' });
    tube(Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU; return [bot[0] + Math.cos(a) * 0.025, bot[1] - 0.03 + Math.sin(a) * 0.025, z]; }), 0.008, 6, { closedV: true, k: 'amber' });
  });
  // lattice frame down the left side
  { const rails = [[-0.36, 0.1], [-0.27, 0.12], [-0.36, -0.02], [-0.27, -0.04]];
    rails.forEach(([x, z]) => tube([[x, 0.48, z], [x + 0.05, -0.05, z]], 0.008, 6));
    for (let k = 0; k < 9; k++) { const y0 = 0.48 - k * 0.06, y1 = y0 - 0.06, f = k / 9, g = (k + 1) / 9;
      tube([[-0.36 + f * 0.05, y0, 0.1], [-0.27 + g * 0.05, y1, 0.12]], 0.006, 5);
      tube([[-0.36 + f * 0.05, y0, -0.02], [-0.27 + g * 0.05, y1, -0.04]], 0.006, 5);
      tube([[-0.36 + f * 0.05, y0, 0.1], [-0.36 + f * 0.05, y0, -0.02]], 0.006, 5); } }
  // turbopump: a stack of housings on the right, with bolt rings and an outlet tower
  const PX = 0.43, PZ = 0.04;
  revolve([[0.05, 0.86], [0.05, 0.62], [0.065, 0.6], [0.065, 0.55], [0.1, 0.55], [0.1, 0.45], [0.125, 0.43], [0.125, 0.32], [0.09, 0.3], [0.09, 0.2],
           [0.13, 0.18], [0.13, 0.08], [0.075, 0.06], [0.075, -0.06]], 24, { T: [PX, 0, PZ] });
  [0.55, 0.43, 0.32, 0.18, 0.08].forEach(y => tube(ring(0.135, y, PX, PZ, 28), 0.009, 5, { closedV: true }));
  for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; revolve([[0.008, 0.45], [0.008, 0.41]], 5, { T: [PX + Math.cos(a) * 0.14, 0, PZ + Math.sin(a) * 0.14] }); }
  revolve([[0.03, 0.86], [0.065, 0.86], [0.065, 0.82], [0.03, 0.82]], 16, { T: [PX, 0, PZ] });
  // pipework
  tube(bez3([PX, -0.06, PZ], [PX + 0.05, -0.3, PZ + 0.04], [0.36, -0.32, 0.12], [0.22, -0.2, 0.06]), 0.045, 14);   // big S pipe to the manifold
  tube(bez([PX - 0.06, 0.5, PZ], [0.33, 0.64, 0.02], [0.12, 0.62, 0.02]), 0.03, 10);                               // pump to dome
  tube(bez([PX - 0.08, 0.36, PZ - 0.06], [0.3, 0.3, -0.18], [0.12, 0.3, -0.16]), 0.026, 10);                       // pump to chamber
  tube([[-0.2, 0.56, -0.12], [PX - 0.05, 0.56, -0.12]], 0.018, 8);                                                  // cross-over line at the top
  tube(arc(0.27, 0.32, -0.9, 3.6, 36), 0.02, 8);                                                                    // feed loop around the chamber
  tube(arc(0.3, 0.12, 0.6, 4.2, 36), 0.016, 6);
  tube(bez3([-0.12, 0.26, 0.16], [-0.32, 0.1, 0.22], [-0.3, -0.18, 0.12], [-0.2, -0.22, 0.04]), 0.028, 10);         // gas generator exhaust
  tube(bez3([0.1, 0.42, 0.2], [0.24, 0.2, 0.3], [0.3, 0.0, 0.2], [PX - 0.06, 0.12, PZ + 0.08]), 0.02, 8);
  tube(bez3([-0.08, 0.6, 0.15], [-0.2, 0.5, 0.25], [-0.24, 0.3, 0.2], [-0.2, 0.2, 0.18]), 0.016, 8);
  // valves on the lines
  [[0.3, 0.61, 0.02], [0.24, 0.31, -0.17], [-0.29, 0.02, 0.2], [0.44, -0.26, 0.06]].forEach(T => revolve([[0.03, 0.025], [0.04, 0.012], [0.04, -0.012], [0.03, -0.025]], 12, { T }));

  // gas generator, instrument boxes and cable bundles
  revolve([[0.02, 0.4], [0.05, 0.38], [0.065, 0.34], [0.065, 0.2], [0.05, 0.16], [0.03, 0.14]], 16, { T: [-0.1, 0, 0.27] });
  tube([[-0.1, 0.14, 0.27], [-0.12, 0.04, 0.25]], 0.022, 8);
  box(0.2, 0.36, 0.2, 0.04, 0.05, 0.03, { layers: 2 }); box(-0.18, 0.1, -0.2, 0.035, 0.06, 0.03, { layers: 2 });
  for (let i = 0; i < 6; i++) { const a = 0.4 + i * 0.09;
    tube(bez([Math.cos(a) * 0.22, 0.44, Math.sin(a) * 0.22], [Math.cos(a) * 0.3, 0.2, Math.sin(a) * 0.3], [Math.cos(a) * 0.21, -0.02, Math.sin(a) * 0.21], 10), 0.005, 4); }
  for (let i = 0; i < 4; i++) tube(bez([-0.05 + i * 0.03, 0.62, -0.2], [0.1 + i * 0.03, 0.66, -0.25], [0.3, 0.6 - i * 0.03, -0.1], 10), 0.006, 4);

  // thrust frame truss from the mounting plate down to the flange, with a mid ring
  const plate = [[-0.38, 0.945, -0.14], [0.28, 0.945, -0.14], [0.28, 0.945, 0.14], [-0.38, 0.945, 0.14]];
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * TAU + 0.2, f = [Math.cos(a) * 0.27, 0.52, Math.sin(a) * 0.27];
    const near = plate.map(p => [Math.hypot(p[0] - f[0], p[2] - f[2]), p]).sort((A, B) => A[0] - B[0]);
    tube([f, near[0][1]], 0.009, 5); tube([f, near[1][1]], 0.007, 5);
  }
  tube(ring(0.33, 0.76, 0, 0, 40), 0.011, 6, { closedV: true });
  // nozzle: hoop bands, hat-band brackets and manifold feed lines
  [0.3, 0.55, 0.8].forEach(t => tube(ring(bellR(t) + 0.012, bellY(t), 0, 0, 56), 0.011, 5, { closedV: true }));
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + 0.4;
    tube(bez([Math.cos(a) * 0.235, -0.2, Math.sin(a) * 0.235], [Math.cos(a) * 0.31, -0.06, Math.sin(a) * 0.31], [Math.cos(a) * 0.205, 0.04, Math.sin(a) * 0.205], 10), 0.011, 6); }
  for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; revolve([[0.007, -0.17], [0.007, -0.23]], 5, { T: [Math.cos(a) * 0.255, 0, Math.sin(a) * 0.255] }); }
  // more bolt rings on the turbopump
  [0.55, 0.18].forEach(y => { for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; revolve([[0.007, y + 0.02], [0.007, y - 0.02]], 5, { T: [PX + Math.cos(a) * 0.13, 0, PZ + Math.sin(a) * 0.13] }); } });
  // heat-exchanger coil around the pump outlet tower
  tube(Array.from({ length: 120 }, (_, i) => { const t = i / 119, a = t * TAU * 5; return [PX + Math.cos(a) * 0.075, 0.64 + t * 0.18, PZ + Math.sin(a) * 0.075]; }), 0.006, 5);
  // booster pump at the back left, with its lines
  revolve([[0.03, 0.42], [0.06, 0.4], [0.075, 0.36], [0.075, 0.28], [0.095, 0.26], [0.095, 0.16], [0.06, 0.14], [0.06, 0.02], [0.04, 0]], 20, { T: [-0.08, 0, -0.33] });
  [0.26, 0.16].forEach(y => tube(ring(0.1, y, -0.08, -0.33, 24), 0.007, 5, { closedV: true }));
  tube(bez3([-0.08, 0.42, -0.33], [-0.1, 0.6, -0.36], [0.05, 0.66, -0.3], [0.1, 0.6, -0.15]), 0.022, 8);
  tube(bez3([-0.08, 0.0, -0.33], [-0.1, -0.12, -0.3], [0.0, -0.12, -0.22], [0.05, -0.17, -0.2]), 0.02, 8);
  // extra pipework with valves
  tube(bez3([PX, 0.72, PZ - 0.06], [0.2, 0.92, -0.22], [-0.12, 0.9, -0.2], [-0.22, 0.62, -0.12]), 0.02, 8);
  tube(bez3([-0.12, 0.04, 0.25], [-0.3, -0.12, 0.3], [-0.33, -0.38, 0.22], [-0.27, -0.5, 0.12]), 0.022, 8);
  tube(bez3([PX - 0.1, 0.24, PZ + 0.1], [0.3, 0.12, 0.28], [0.18, -0.02, 0.26], [0.12, -0.1, 0.2]), 0.018, 8);
  tube(bez3([0.05, 0.6, 0.22], [0.0, 0.75, 0.3], [-0.2, 0.75, 0.25], [-0.3, 0.6, 0.12]), 0.014, 6);
  [[-0.33, -0.3, 0.22], [0.27, 0.1, 0.27], [0.04, 0.86, -0.22]].forEach(T => revolve([[0.026, 0.022], [0.034, 0.01], [0.034, -0.01], [0.026, -0.022]], 12, { T }));

  // --- rendering ----------------------------------------------------------------
  let lod = 1, w, h, S, cx, cy, rot = -0.5, spin = 0, tx = 0, ty = 0, px = 0, py = 0, drag = null, visible = true;
  let FG = '243,244,245', AM = '255,176,32', light = false;
  function colours() {
    FG = getComputedStyle(document.documentElement).getPropertyValue('--fg-rgb').trim() || FG;
    light = document.documentElement.dataset.theme === 'light';
    AM = light ? '176,116,0' : '255,176,32';
  }
  colours();
  new MutationObserver(colours).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  function size() {
    w = c.clientWidth; h = c.clientHeight;
    lod = w < 520 ? 2 : 1;                           // lighter mesh on phones
    const dpr = Math.min(window.devicePixelRatio || 1, lod > 1 ? 1.5 : 2);
    c.width = w * dpr; c.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    S = Math.min(h / 3.35, w / 1.55); cx = w / 2; cy = h * 0.41;
  }
  const D = 3.6, BUCKETS = 7;

  function frame(now) {
    if (drag === null) rot += 0.0028;
    rot += spin; spin *= 0.92;
    px += (tx - px) * 0.05; py += (ty - py) * 0.05;
    const a = rot + px * 0.4, ca = Math.cos(a), sa = Math.sin(a), t = 0.2 + py * 0.25, ct = Math.cos(t), st = Math.sin(t);
    const paths = { line: [], amber: [] };
    for (const k in paths) for (let b = 0; b < BUCKETS; b++) paths[k].push(new Path2D());
    const proj = ([x, y, z]) => { const x1 = x * ca + z * sa, z1 = -x * sa + z * ca, y2 = y * ct - z1 * st, z2 = y * st + z1 * ct, f = D / (D + z2); return [cx + x1 * S * f, cy - (y2 - 0.26) * S * f, z2]; };
    const seg = (k, A, B) => {
      const z = (A[2] + B[2]) / 2, near = Math.min(1, Math.max(0, 0.5 - z / 1.1));
      const p = paths[k][Math.min(BUCKETS - 1, Math.floor(near * BUCKETS))];
      p.moveTo(A[0], A[1]); p.lineTo(B[0], B[1]);
    };
    for (const m of meshes) {
      const P = m.rows.map(r => r.map(proj)), nv = P.length, nu = P[0].length, L = nu >= 24 ? lod : 1;
      for (let j = 0; j < nv; j++) {
        if (j % (m.dv * L) === 0 || j === nv - 1) for (let i = 0; i < (m.closedU ? nu : nu - 1); i++) seg(m.k, P[j][i], P[j][(i + 1) % nu]);
        if (j < nv - 1 || m.closedV) for (let i = 0; i < nu; i += m.du * L) seg(m.k, P[j][i], P[(j + 1) % nv][i]);
      }
    }
    ctx.clearRect(0, 0, w, h);
    const g = ctx.createRadialGradient(cx, cy + S * 0.55, 0, cx, cy + S * 0.55, S * 1.2);
    g.addColorStop(0, `rgba(${AM},${light ? 0.1 : 0.12})`); g.addColorStop(1, `rgba(${AM},0)`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // exhaust plume: a flickering flame with shock diamonds under the nozzle
    const e0 = proj([0, bellY(1), 0]), e1 = proj([0, bellY(1) - 0.85, 0]), rx = (bellR(1) - 0.02) * S, len = e1[1] - e0[1];
    const fl = 0.85 + 0.15 * Math.sin(now / 47) * Math.sin(now / 131);
    ctx.save(); ctx.globalCompositeOperation = light ? 'source-over' : 'lighter';
    const glow = (x, y, rX, rY, rgb, al) => {          // soft elliptical glow
      ctx.save(); ctx.translate(x, y); ctx.scale(1, rY / rX);
      const gg = ctx.createRadialGradient(0, 0, 0, 0, 0, rX);
      gg.addColorStop(0, `rgba(${rgb},${al})`); gg.addColorStop(0.55, `rgba(${rgb},${al * 0.35})`); gg.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(0, 0, rX, 0, TAU); ctx.fill(); ctx.restore();
    };
    const k0 = light ? 0.7 : 1;
    for (let i = 0; i <= 16; i++) {                      // the plume body: stacked soft glows, narrowing and fading
      const u = i / 16, wob = 1 + 0.06 * Math.sin(now / 55 + i * 0.9);
      glow(e0[0], e0[1] + len * u, rx * (1.0 - 0.55 * u) * wob, len * 0.1, AM, 0.34 * Math.pow(1 - u, 1.3) * fl * k0);
    }
    glow(e0[0], e0[1] + len * 0.05, rx * 0.9, len * 0.1, '255,240,210', 0.85 * fl * k0);
    glow(e0[0], e0[1] + len * 0.3, rx * 0.5, len * 0.3, '255,214,140', 0.35 * fl * k0);   // hot core at the exit
    for (let k = 0; k < 4; k++) {                      // shock diamonds: bright soft knots down the plume
      const y = e0[1] + len * (0.16 + k * 0.17), al = (0.95 - k * 0.2) * (0.75 + 0.25 * Math.sin(now / 70 + k * 1.7)) * k0;
      glow(e0[0], y, rx * (0.48 - k * 0.07), len * 0.06, '255,236,190', al);
    }
    ctx.restore();

    ctx.lineCap = 'round';
    if (!light) {                                      // soft glow under the nearest lines and the amber parts
      ctx.strokeStyle = `rgba(${AM},0.14)`; ctx.lineWidth = 4;
      for (let b = BUCKETS - 3; b < BUCKETS; b++) ctx.stroke(paths.amber[b]);
      ctx.strokeStyle = `rgba(${FG},0.05)`; ctx.lineWidth = 3.2; ctx.stroke(paths.line[BUCKETS - 1]); ctx.stroke(paths.line[BUCKETS - 2]);
    }
    for (let b = 0; b < BUCKETS; b++) {
      const near = (b + 0.5) / BUCKETS, alpha = (light ? 0.12 : 0.1) + near * (light ? 0.6 : 0.62);
      ctx.lineWidth = 0.55 + near * 0.55;
      ctx.strokeStyle = `rgba(${FG},${alpha})`; ctx.stroke(paths.line[b]);
      ctx.strokeStyle = `rgba(${AM},${0.25 + near * 0.75})`; ctx.stroke(paths.amber[b]);
    }
    if (visible && !reduce) requestAnimationFrame(frame);
  }

  size();
  window.addEventListener('resize', size);
  c.addEventListener('pointermove', e => {
    const r = c.getBoundingClientRect();
    tx = (e.clientX - r.left) / r.width - 0.5; ty = (e.clientY - r.top) / r.height - 0.5;
    if (drag !== null) { spin = (e.clientX - drag) * 0.01; drag = e.clientX; }
  });
  c.addEventListener('pointerleave', () => { tx = 0; ty = 0; drag = null; });
  c.addEventListener('pointerdown', e => { drag = e.clientX; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointerup', () => { drag = null; });
  new IntersectionObserver(([e]) => {
    const was = visible; visible = e.isIntersecting;
    if (visible && !was && !reduce) requestAnimationFrame(frame);
  }).observe(c);
  requestAnimationFrame(frame);
})();

// ---------- projects rail: buttons, drag, arrow keys ----------
(function rail() {
  const r = $('#rail');
  const step = () => $('.card', r).getBoundingClientRect().width + 16;
  $$('.rail-btn').forEach(b => b.addEventListener('click', () => r.scrollBy({ left: step() * +b.dataset.dir, behavior: 'smooth' })));
  let down = false, sx = 0, sl = 0;
  r.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; sx = e.clientX; sl = r.scrollLeft; r.classList.add('drag'); });
  window.addEventListener('pointermove', e => { if (down) r.scrollLeft = sl - (e.clientX - sx); });
  window.addEventListener('pointerup', () => { if (down) { down = false; r.classList.remove('drag'); } });
  r.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); r.scrollBy({ left: step() * (e.key === 'ArrowRight' ? 1 : -1), behavior: 'smooth' }); }
  });
})();

// ---------- light / dark switch (remembered on this device) ----------
const themeBtn = $('#themeBtn');
function applyTheme(t) {
  document.documentElement.dataset.theme = t;
  themeBtn.setAttribute('aria-label', t === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
  $('meta[name="theme-color"]').setAttribute('content', t === 'light' ? '#F6F5F1' : '#0A0B0D');
}
applyTheme(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
themeBtn.addEventListener('click', () => {
  const t = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  applyTheme(t);
  try { localStorage.setItem('swing-theme', t); } catch (e) { /* private mode: theme just isn't remembered */ }
});

// ---------- footer year ----------
$('#year').textContent = new Date().getFullYear();
