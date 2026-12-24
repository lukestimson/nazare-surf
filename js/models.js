/* Procedural models: rider, boards, jet ski, headland, fort, lighthouse, crowd, gulls. */
const Models = (() => {
  const T = THREE, V3 = T.Vector3;
  const col = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };   // hex in, linear out
  const paint = (g, h) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), c = Array.isArray(h) ? h : col(h); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; };
  function merge(list) {
    const P = [], N = [], C = [];
    for (let g of list) { if (g.index) g = g.toNonIndexed(); P.push(g.attributes.position.array); N.push(g.attributes.normal.array); C.push(g.attributes.color.array); }
    const j = a => { let n = 0; for (const x of a) n += x.length; const o = new Float32Array(n); n = 0; for (const x of a) { o.set(x, n); n += x.length; } return new T.BufferAttribute(o, 3); };
    const g = new T.BufferGeometry(); g.setAttribute('position', j(P)); g.setAttribute('normal', j(N)); g.setAttribute('color', j(C)); return g;
  }
  const at = (g, x, y, z, rx = 0, ry = 0, rz = 0, s) => { const m = new T.Matrix4().compose(new V3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), s ? new V3(...s) : new V3(1, 1, 1)); return g.applyMatrix4(m); };
  const box = (w, h, d, c, x = 0, y = 0, z = 0, ry = 0) => at(paint(new T.BoxGeometry(w, h, d), c), x, y, z, 0, ry, 0);

  /* seeded value noise for terrain */
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return Wave.lerp(Wave.lerp(hash(i, j), hash(i + 1, j), a), Wave.lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b); };
  const fbm = (x, y, o = 5) => { let a = .5, s = 0, t = 0; for (let i = 0; i < o; i++) { s += a * vn(x, y); t += a; a *= .5; x = x * 2.03 + 7; y = y * 2.03 + 3; } return s / t; };

  let mk;            // solid material factory, provided by the game
  const setMaterial = f => { mk = f; };

  /* ---- rider ----
     The body is sculpted as a distance field in a rest pose, meshed once with surface nets, and skinned to 15 bones.
     Rest space: y up, +z chest, +x the side of the leading foot. */
  const L = { thigh: .45, calf: .44, up: .30, fore: .27 };
  const AD = [.77, -.638, 0], SH = [.195, 1.435, -.004], EL = [SH[0] + AD[0] * .30, SH[1] + AD[1] * .30, -.004], WR = [EL[0] + AD[0] * .27, EL[1] + AD[1] * .27, .006];
  const HP = [.095, .975, 0], KN = [.103, .525, .004], AN = [.106, .085, -.008];
  const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; }, smax = (a, b, k) => -smin(-a, -b, k);
  const rc = (x, y, z, a, b, r1, r2) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2]; let t = (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz); t = t < 0 ? 0 : t > 1 ? 1 : t; return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (r1 + (r2 - r1) * t); };
  const el = (x, y, z, cx, cy, cz, rx, ry, rz) => { x -= cx; y -= cy; z -= cz; const k0 = Math.hypot(x / rx, y / ry, z / rz), k1 = Math.hypot(x / rx / rx, y / ry / ry, z / rz / rz); return k1 < 1e-6 ? -Math.min(rx, ry, rz) : k0 * (k0 - 1) / k1; };
  const mix3 = (a, b, t, o = [0, 0, 0]) => [a[0] + (b[0] - a[0]) * t + o[0], a[1] + (b[1] - a[1]) * t + o[1], a[2] + (b[2] - a[2]) * t + o[2]];
  const Q1 = mix3(HP, KN, .16, [.004, 0, .022]), Q2 = mix3(HP, KN, .80, [0, 0, .014]), HM1 = mix3(HP, KN, .2, [0, 0, -.022]), HM2 = mix3(HP, KN, .82, [0, 0, -.012]), C1 = mix3(KN, AN, .14, [.004, 0, -.026]), C2 = mix3(KN, AN, .52, [.002, 0, -.016]), B1 = mix3(SH, EL, .35, [0, 0, .013]), B2 = mix3(SH, EL, .78, [0, 0, .008]), T1 = mix3(SH, EL, .3, [0, 0, -.015]), T2 = mix3(SH, EL, .75, [0, 0, -.010]), F1 = mix3(EL, WR, .10), F2 = mix3(EL, WR, .42);
  function trunk(x, y, z) {
    let d = el(x, y, z, 0, .985, -.004, .158, .115, .108);
    d = smin(d, el(x, y, z, 0, 1.13, .0, .136, .15, .096), .07); d = smin(d, el(x, y, z, 0, 1.305, -.002, .158, .175, .116), .07);
    d = smin(d, el(x, y, z, .078, 1.365, .078, .088, .062, .040), .04); d = smin(d, el(x, y, z, .102, 1.29, -.042, .066, .145, .060), .05);
    d = smin(d, rc(x, y, z, [0, 1.505, -.022], [.175, 1.448, -.012], .055, .060), .05); d = smin(d, el(x, y, z, .076, .945, -.066, .086, .092, .070), .045);
    return smin(d, rc(x, y, z, [0, 1.47, -.012], [0, 1.61, .008], .060, .054), .05);
  }
  const suitS = (x, y, z) => {
    x = Math.abs(x); let d = trunk(x, y, z);
    let a = Math.hypot(x - SH[0] - .006, y - SH[1] + .004, z - SH[2]) - .064; a = smin(a, rc(x, y, z, SH, EL, .050, .040), .03); a = smin(a, rc(x, y, z, B1, B2, .043, .034), .025); a = smin(a, rc(x, y, z, T1, T2, .042, .033), .025); a = smin(a, rc(x, y, z, EL, WR, .039, .027), .02); a = smin(a, rc(x, y, z, F1, F2, .043, .036), .02);
    let l = rc(x, y, z, HP, KN, .082, .053); l = smin(l, rc(x, y, z, Q1, Q2, .072, .046), .03); l = smin(l, rc(x, y, z, HM1, HM2, .068, .042), .03); l = smin(l, Math.hypot(x - KN[0], y - KN[1], z - .022) - .046, .03); l = smin(l, rc(x, y, z, KN, AN, .047, .036), .03); l = smin(l, rc(x, y, z, C1, C2, .050, .034), .03);
    d = smin(d, a, .045); d = smin(d, l, .05); return Math.max(d, .075 - y);
  };
  const bootS = (x, y, z) => { x = Math.abs(x); let d = rc(x, y, z, [.106, .19, -.010], [.106, .07, -.012], .044, .043); d = smin(d, rc(x, y, z, [.106, .040, -.052], [.112, .034, .115], .041, .036), .03); d = smin(d, el(x, y, z, .110, .030, .100, .050, .030, .080), .03); d = smax(d, y - .185, .012); return smax(d, .006 - y, .015); };
  const AX = [0, 0, 1], ND = [.638, .77, 0];
  const hp3 = (a, z, n) => [WR[0] + AD[0] * a + ND[0] * n, WR[1] + AD[1] * a + ND[1] * n, WR[2] + z];
  const FNG = [[-.0355, .064], [-.012, .080], [.0125, .077], [.0365, .066]].map(([z, l], i) => [hp3(.082, z * .92, 0), hp3(.088 + l * .52, z * 1.18, -.009 - .003 * i), hp3(.088 + l * .92, z * 1.30, -.030 - .004 * i)]), TH = [hp3(.030, .030, -.004), hp3(.066, .058, -.012), hp3(.098, .066, -.020)];
  const handS = (x, y, z) => { x = Math.abs(x); const p = [x - WR[0], y - WR[1], z - WR[2]], a = p[0] * AD[0] + p[1] * AD[1], n = p[0] * ND[0] + p[1] * ND[1]; let d = el(a, n, p[2], .052, 0, 0, .056, .017, .043); d = smin(d, rc(x, y, z, hp3(-.03, 0, 0), hp3(.03, 0, 0), .026, .024), .02); let fd = 1; for (const f of FNG) fd = Math.min(fd, rc(x, y, z, f[0], f[1], .0104, .0090), rc(x, y, z, f[1], f[2], .0090, .0074)); d = smin(d, fd, .010); return smin(d, Math.min(rc(x, y, z, TH[0], TH[1], .014, .011), rc(x, y, z, TH[1], TH[2], .011, .009)), .012); };
  const headS = (x, y, z) => { x = Math.abs(x); let d = el(x, y, z, 0, 1.705, -.008, .074, .100, .094); d = smin(d, el(x, y, z, 0, 1.640, .030, .052, .054, .058), .04); d = smin(d, rc(x, y, z, [0, 1.56, -.004], [0, 1.64, .004], .052, .050), .03); d = smin(d, el(x, y, z, .034, 1.668, .058, .026, .022, .024), .03); d = smin(d, el(x, y, z, 0, 1.712, .076, .052, .010, .016), .02); d = smax(d, -(Math.hypot(x - .031, y - 1.692, z - .100) - .017), .015); d = smin(d, Math.hypot(x - .031, y - 1.692, z - .076) - .0125, .004); d = smin(d, rc(x, y, z, [0, 1.700, .084], [0, 1.668, .104], .008, .0115), .012); d = smin(d, el(x, y, z, .010, 1.668, .094, .011, .008, .010), .006); d = smin(d, el(x, y, z, 0, 1.637, .084, .023, .0065, .010), .006); d = smin(d, el(x, y, z, 0, 1.626, .083, .019, .0065, .010), .006); return smin(d, Math.hypot(x, y - 1.603, z - .072) - .015, .02); };
  const helmS = (x, y, z) => { x = Math.abs(x); let d = el(x, y, z, 0, 1.722, -.010, .099, .117, .119); d = smax(d, -Math.max(x - .068, y - 1.722, .035 - z), .02); d = smax(d, (y - 1.655) * -1 - Math.max(0, (z + .02) * -.3), .02); d = smin(d, el(x, y, z, .086, 1.668, .000, .016, .042, .036), .02); return smin(d, rc(x, y, z, [.082, 1.640, .010], [.028, 1.580, .050], .0085, .0085), .006); };
  const vestS = (x, y, z) => { x = Math.abs(x); let d = trunk(x, y, z) - .019 - .004 * Math.cos(y * 76.6); d = smax(d, 1.065 - y, .03); d = smax(d, .088 - Math.hypot(x - .226, (y - 1.432) * .80, z), .02); return smax(d, .096 - Math.hypot(x, (y - 1.545) * .92, z - .040), .02); };
  /* what goes on a head instead of a helmet, and on a body instead of a wetsuit */
  const longHair = (x, y, z) => { const X = Math.abs(x), an = Math.atan2(x, z + .02), ck = Math.sin(an * 7 + 1.3) + .7 * Math.sin(an * 13 - y * 22) + .5 * Math.sin(an * 19 + y * 34 + 2); let d = el(X, y, z, 0, 1.724, -.020, .0815, .094, .101); d = smin(d, el(X, y, z, .030, 1.660, -.070, .046, .060, .034), .035); d = smin(d, el(x, y, z, .014, 1.806, .036, .052, .022, .050), .03); d = smin(d, el(x, y, z, -.040, 1.788, .058, .030, .018, .026), .02); d = smax(d, -el(X, y, z, 0, 1.672, .112, .066, .098, .078), .008); d -= .0024 * ck; const lo = z > -.02 ? 1.676 : 1.676 - .064 * Wave.sst(-.02, -.075, z); return smax(d, lo + .009 * Math.sin(an * 15) + .006 * Math.sin(an * 31 + 1) - y, .008); };
  const shortHair = (x, y, z) => { x = Math.abs(x); let d = el(x, y, z, 0, 1.712, -.016, .080, .098, .100); d = smax(d, -el(x, y, z, 0, 1.684, .104, .070, .094, .078), .010); return smax(d, 1.640 - y - Math.max(0, z + .02) * .7, .02); };
  const capS = (x, y, z) => { x = Math.abs(x); let d = el(x, y, z, 0, 1.724, -.010, .0860, .109, .107); d = smax(d, 1.740 - .04 * Math.max(0, -z) - y, .006); return smin(d, smax(el(x, y, z, 0, 1.747 - 1.1 * x * x, -.118, .068, .0095, .080), z + .090, .008), .010); };
  /* a loose tee: hangs from the chest, over the shorts, with sleeves to the middle of the upper arm */
  const teeS = (x, y, z) => { x = Math.abs(x); const p = (x - SH[0]) * AD[0] + (y - SH[1]) * AD[1], fo = .0032 * Math.sin(y * 29 + x * 26) * Math.sin(z * 25 + 1); let d = Math.min(trunk(x, y, z) - .016, el(x, y, z, 0, 1.15, .002, .176, .40, .126)); d = smin(d, rc(x, y, z, HP, KN, .100, .098), .08); d = smax(d, .892 - y, .006); let a = Math.hypot(x - SH[0] - .004, y - SH[1] + .002, z - SH[2]) - .080; a = smin(a, rc(x, y, z, SH, EL, .070, .066), .03); a = smax(a, p - .165, .006); d = smin(d, a, .035) - .004 * Wave.sst(1.2, .92, y) - fo; return smax(d, .073 - Math.hypot(x, (y - 1.548) * 1.02, z - .010), .012); };
  const shortsS = (x, y, z) => { x = Math.abs(x); let d = smin(el(x, y, z, 0, .985, -.004, .164, .112, .116), rc(x, y, z, HP, KN, .100, .090), .05); d = smin(d, el(x, y, z, .076, .945, -.066, .090, .094, .076), .04) - .003 * Math.sin(y * 44 + x * 30); d = smax(d, .585 - y, .010); return smax(d, y - 1.015, .014); };
  function polygonize(f, lo, hi, h) {
    const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1, D = new Float32Array(nx * ny * nz), B = 6, half = B * h * .5, rad = half * 1.7321 + .035;
    for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) { const c = f(lo[0] + i * h + half, lo[1] + j * h + half, lo[2] + k * h + half), far = Math.abs(c) > rad; for (let c2 = k; c2 < Math.min(nz, k + B); c2++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) D[a + nx * (b + ny * c2)] = far ? c : f(lo[0] + a * h, lo[1] + b * h, lo[2] + c2 * h); }
    const id = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [], O = [1, nx, nx * ny];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const o = i + nx * (j + ny * k); let m = 0, n = 0, x = 0, y = 0, z = 0; const v = [];
      for (let c = 0; c < 8; c++) { v[c] = D[o + (c & 1) + (c >> 1 & 1) * nx + (c >> 2) * nx * ny]; if (v[c] < 0) m++; } if (m === 0 || m === 8) continue;
      for (let c = 0; c < 8; c++) for (let e = 1; e < 8; e <<= 1) if (!(c & e) && (v[c] < 0) !== (v[c | e] < 0)) { const t = v[c] / (v[c] - v[c | e]); x += (c & 1) + (e === 1 ? t : 0); y += (c >> 1 & 1) + (e === 2 ? t : 0); z += (c >> 2) + (e === 4 ? t : 0); n++; }
      id[o] = P.length / 3; P.push(lo[0] + (i + x / n) * h, lo[1] + (j + y / n) * h, lo[2] + (k + z / n) * h);
    }
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const o = i + nx * (j + ny * k), s = D[o] < 0; for (let a = 0; a < 3; a++) { if (s === (D[o + O[a]] < 0)) continue; const u = O[(a + 1) % 3], w = O[(a + 2) % 3], q = [id[o], id[o - u], id[o - u - w], id[o - w]]; if (q.some(t => t < 0)) continue; if (s) I.push(q[0], q[1], q[2], q[0], q[2], q[3]); else I.push(q[0], q[2], q[1], q[0], q[3], q[2]); } }
    const n = P.length / 3, N = new Float32Array(n * 3), A = new Float32Array(n), e = h * .45; for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e); const m = Math.hypot(a, b, c) || 1; a /= m; b /= m; c /= m; N[i * 3] = a; N[i * 3 + 1] = b; N[i * 3 + 2] = c; A[i] = Math.max(.15, Math.min(1, (.35 * f(x + a * .03, y + b * .03, z + c * .03) / .03 + .65 * f(x + a * .09, y + b * .09, z + c * .09) / .09))); }
    return { P, I, N, A };
  }
  const BN = { pel: 0, ch: 1, hd: 2, uaF: 3, faF: 4, haF: 5, uaB: 6, faB: 7, haB: 8, thF: 9, caF: 10, ftF: 11, thB: 12, caB: 13, ftB: 14 };
  function weights(x, y, z) {
    const s = Wave.sst, F = x >= 0, X = Math.abs(x), px = X - SH[0], py = y - SH[1], p = px * AD[0] + py * AD[1], pr = Math.hypot(px - p * AD[0], py - p * AD[1], z), w = new Float32Array(15);
    const arm = y > .95 ? s(-.055, .075, p) * s(.135, .080, pr) : (X > .3 ? 1 : 0), o = F ? 3 : 6, q = F ? 9 : 12, q2 = F ? 12 : 9;
    if (arm > 0) { const e = p - L.up, r = e - L.fore, fa = s(-.045, .045, e), ha = s(-.02, .02, r); w[o] += arm * (1 - fa); w[o + 1] += arm * fa * (1 - ha); w[o + 2] += arm * fa * ha; }
    const t = 1 - arm; if (t > 0) { const leg = s(1.03, .88, y + .25 * Math.max(0, z)), ch = s(1.02, 1.28, y), hd = s(1.49, 1.60, y), side = .5 + .5 * s(0, .035, X); w[0] += t * (1 - leg) * (1 - ch); w[1] += t * (1 - leg) * ch * (1 - hd); w[2] += t * (1 - leg) * ch * hd; const ca = s(.585, .465, y + z * .5), ft = s(.135, .075, y); w[q] += t * leg * side * (1 - ca); w[q2] += t * leg * (1 - side) * (1 - ca); w[q + 1] += t * leg * ca * (1 - ft); w[q + 2] += t * leg * ca * ft; }
    return w;
  }
  const bodyG = {}, partG = new Map();      // characters share every part that is the same, so a new one is quick to build
  function bodyGeo(kind = 0) {
    if (bodyG[kind]) return bodyG[kind]; const HL = [longHair, [-.13, 1.565, -.16], [.13, 1.86, .13], .0074, 3], parts = [[suitS, [-.68, .06, -.16], [.68, 1.60, .17], .0150, 0], [vestS, [-.24, 1.03, -.20], [.24, 1.60, .19], .0125, 1], [handS, [.42, .98, -.08], [.76, 1.18, .11], .0056, 2, 1], [headS, [-.10, 1.52, -.12], [.10, 1.83, .13], .0070, 2], [helmS, [-.13, 1.55, -.15], [.13, 1.86, .13], .0088, 3], [bootS, [.03, -.01, -.12], [.19, .21, .21], .0105, 4, 1]]; if (kind === 2) parts[4] = HL; if (kind === 3) { parts[1] = [teeS, [-.40, .86, -.20], [.40, 1.56, .20], .0110, 7]; parts[4] = [capS, [-.12, 1.72, -.22], [.12, 1.86, .12], .0062, 3]; parts.push([shortsS, [-.26, .56, -.18], [.26, 1.04, .17], .0130, 5], [shortHair, [-.11, 1.60, -.14], [.11, 1.84, .11], .0076, 6]); }
    const cols = ['#15191e', '#ffffff', '#b07a58', '#f2f4f2', '#0c0e11', '#2b3f63', '#4a3020', '#f2efe6'].map(col), P = [], N = [], C = [], A = [], BI = [], BW = [], I = [];
    const under = kind !== 3 ? {} : { 0: (x, y, z) => Math.min(teeS(x, y, z), shortsS(x, y, z)) < -.007, 6: (x, y, z) => capS(x, y, z) < -.004 };      // skin under clothes and hair under a cap: never seen, so never drawn
    const add = (g, part, mir) => { const cut = under[part], hid = cut && Array.from({ length: g.P.length / 3 }, (_, i) => cut(g.P[i * 3], g.P[i * 3 + 1], g.P[i * 3 + 2])); const b = P.length / 3, n = g.P.length / 3; for (let i = 0; i < n; i++) { const x = g.P[i * 3] * mir, y = g.P[i * 3 + 1], z = g.P[i * 3 + 2]; P.push(x, y, z); N.push(g.N[i * 3] * mir, g.N[i * 3 + 1], g.N[i * 3 + 2]); C.push(...cols[part]); A.push(g.A[i], part); let w = weights(x, y, z); if (part === 3 || part === 6 || part === 2 && y > 1.5) { w.fill(0); w[2] = 1; if (part === 2 && y < 1.6) { const k = Wave.sst(1.53, 1.60, y); w[2] = k; w[1] = 1 - k; } } if (part === 4) { w.fill(0); const k = Wave.sst(.16, .09, y), q = x > 0 ? 9 : 12; w[q + 1] = 1 - k; w[q + 2] = k; } if (part === 1) { w[3] = w[4] = w[5] = w[6] = w[7] = w[8] = 0; }
      const r = [...w].map((v, k) => [v, k]).sort((a, b) => b[0] - a[0]).slice(0, 4), t = r.reduce((s, a) => s + a[0], 0) || 1; for (const a of r) { BI.push(a[1]); BW.push(a[0] / t); } } for (let i = 0; i < g.I.length; i += 3) if (hid && hid[g.I[i]] && hid[g.I[i + 1]] && hid[g.I[i + 2]]) continue; else mir > 0 ? I.push(g.I[i] + b, g.I[i + 1] + b, g.I[i + 2] + b) : I.push(g.I[i] + b, g.I[i + 2] + b, g.I[i + 1] + b); };
    for (const [f, a, b, h, part, two] of parts) { let g = partG.get(f); if (!g) partG.set(f, g = polygonize(f, a, b, h)); add(g, part, 1); if (two) add(g, part, -1); }
    const g = bodyG[kind] = new T.BufferGeometry(), at2 = (k, a, n) => g.setAttribute(k, new T.Float32BufferAttribute(a, n)); at2('position', P, 3); at2('normal', N, 3); at2('color', C, 3); at2('aux', A, 2); at2('bi', BI, 4); at2('bw', BW, 4); g.setIndex(I); return g;
  }
  /* bone frames: y along the bone, z toward the front of the joint */
  const _x = new V3(), _y = new V3(), _z = new V3(), frameM = (m, o, y, z) => { _y.copy(y).normalize(); _z.copy(z).addScaledVector(_y, -z.dot(_y)).normalize(); _x.crossVectors(_y, _z); m.makeBasis(_x, _y, _z); m.setPosition(o); return m; };
  const v3 = a => new V3(...a), REST = (() => { const r = [], z = new V3(0, 0, 1), y = new V3(0, 1, 0), set = (i, o, d, f) => { r[i] = frameM(new T.Matrix4(), v3(o), d, f).invert(); }; set(0, [0, .975, 0], y, z); set(1, [0, 1.20, 0], y, z); set(2, [0, 1.57, 0], y, z);
    for (const [s, o, q] of [[1, 3, 9], [-1, 6, 12]]) { const f = a => [a[0] * s, a[1], a[2]], d = (a, b) => v3(f(b)).sub(v3(f(a))); set(o, f(SH), d(SH, EL), z); set(o + 1, f(EL), d(EL, WR), z); set(o + 2, f(WR), v3(f(AD)), z); set(q, f(HP), d(HP, KN), z); set(q + 1, f(KN), d(KN, AN), z); set(q + 2, f(AN), y, z); } return r; })();
  function rider(o) {
    const g = new T.Group(), bones = Array.from({ length: 15 }, () => new T.Matrix4()), extra = { uBones: { value: bones }, uAcc: { value: new V3(...col(o.accent || '#d8322a')) }, uVar: { value: 0 }, uEcho: { value: o.echo ?? -1 }, uBrk: { value: 0 } }, k = o.kit || { id: 0 }, geo = bodyGeo(k.id > 1 ? k.id : 0); extra.uKit = { value: k.id }; for (const [n, c] of [['uKa', k.a], ['uKb', k.b], ['uKs', k.s], ['uKh', k.h], ['uKc', k.c], ['uKi', k.h2]]) extra[n] = { value: new V3(...col(c || '#808080')) };
    const me = new T.Mesh(geo, mk({ gloss: .3, defines: { SKIN: 1 }, extra })); me.frustumCulled = false; g.add(me);
    if (o.ghost) { const gh = new T.Mesh(geo, mk({ gloss: .3, defines: { SKIN: 1, GHOST: 1 }, extra, ghost: 1 })); gh.frustumCulled = false; gh.renderOrder = 6; g.add(gh); g.userData.ghost = gh; }
    g.userData.extra = extra; const hand = new T.Object3D(), head = new T.Object3D(); g.add(hand, head); g.userData.m = { hdF: hand, head }; g.userData.bones = bones; g.userData.uVar = extra.uVar; g.userData.uBrk = extra.uBrk; return g;
  }
  /* change of character: same bones, another body */
  function dress(g, o) { const k = o.kit || { id: 0 }, e = g.userData.extra, geo = bodyGeo(k.id > 1 ? k.id : 0); g.traverse(m => { if (m.isMesh) m.geometry = geo; }); e.uKit.value = k.id; e.uAcc.value.set(...col(o.accent || '#d8322a')); for (const [n, c] of [['uKa', k.a], ['uKb', k.b], ['uKs', k.s], ['uKh', k.h], ['uKc', k.c], ['uKi', k.h2]]) e[n].value.set(...col(c || '#808080')); }
  const warm = k => bodyGeo(k.id > 1 ? k.id : 0);
  const _d = new V3(), _b = new V3(), _c = new V3(), _m = new T.Matrix4(), n = () => new V3();
  function ik(root, target, l1, l2, pole, mid, end, out) {
    _d.subVectors(target, root); let d = _d.length(); const mx = (l1 + l2) * .995; if (d > mx) d = mx; if (d < .16) d = .16; _d.normalize();
    end.copy(root).addScaledVector(_d, d); const c = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), s = Math.sqrt(Math.max(0, 1 - c * c));
    out.copy(pole).addScaledVector(_d, -pole.dot(_d)).normalize(); mid.copy(root).addScaledVector(_d, l1 * c).addScaledVector(out, l1 * s);
  }
  const J = { hip: n(), S1: n(), S2: n(), Fz: n(), Fx: n(), sp: n(), s2: n(), t: n(), k: n(), e: n(), h: n(), ch: n(), nk: n(), z: n(), pz: n(), cz: n(), r: n(), o: n(), f: n(), px: n(), cx: n() };
  /* p: up (local V3), crouch 0..1, turn -1..1 (+ onto the toes), lead -1..1 where the eyes and shoulders go first,
     stall, grab, tuck 0..1, wob -1..1, t seconds, air 0..1, sit */
  function poseRider(g, p) {
    const m = g.userData.m, BM = g.userData.bones, U = p.up, c = p.crouch, tn = p.turn, ld = p.lead || 0, t = p.t || 0, air = p.air || 0, set = (i, o, y, z) => { frameM(BM[i], o, y, z).multiply(REST[i]); };
    const n1 = Math.sin(t * 1.7) * .6 + Math.sin(t * 2.9 + 1) * .4, n2 = Math.sin(t * 1.3 + 2) * .6 + Math.sin(t * 3.7) * .4;     // never quite still
    J.Fx.set(1, 0, 0).addScaledVector(U, -U.x).normalize(); J.Fz.crossVectors(J.Fx, U).normalize(); const { Fx, Fz } = J;
    const B = p.body; if (B) { J.hip.fromArray(B.hip); J.sp.fromArray(B.sp).normalize(); J.s2.fromArray(B.s2).normalize(); J.S1.set(0, 0, -1); J.S2.fromArray(B.sh || [0, 0, -1]).normalize(); }
    else if (p.sit) { J.hip.set(-.12, .92, 0); J.sp.copy(U).addScaledVector(Fx, .22).normalize(); J.s2.copy(U).addScaledVector(Fx, .55).normalize(); J.S1.copy(Fz).multiplyScalar(-1); J.S2.copy(J.S1); }
    else {
      J.hip.set(-.03, .12, 0).addScaledVector(U, .86 - .43 * c).addScaledVector(Fz, -.06 - .20 * c + tn * .11).addScaledVector(Fx, -.07 + p.tuck * .06 - p.stall * .10 + n1 * .008);
      J.sp.copy(U).addScaledVector(Fz, .30 + .40 * c + tn * (tn > 0 ? -.12 : .16)).addScaledVector(Fx, .10 + .24 * p.tuck - .14 * p.stall).normalize();
      J.s2.copy(U).addScaledVector(Fz, .30 + .62 * c + tn * (tn > 0 ? -.42 : .20)).addScaledVector(Fx, .26 + .44 * p.tuck - .10 * p.stall + n2 * .02).normalize();
      J.S1.copy(Fx).multiplyScalar(.94).addScaledVector(Fz, -.28 - tn * .10 - ld * .12); J.S2.copy(Fx).multiplyScalar(.80).addScaledVector(Fz, -.62 - tn * .12 - ld * .42 + n2 * .03);
    }
    const third = (o, s, y) => { o.crossVectors(s, y).normalize(); }; third(J.pz, J.S1, J.sp); third(J.cz, J.S2, J.s2); set(0, J.hip, J.sp, J.pz);
    J.ch.copy(J.hip).addScaledVector(J.sp, .225); set(1, J.ch, J.s2, J.cz); J.nk.copy(J.ch).addScaledVector(J.s2, .37);
    J.px.crossVectors(J.sp, J.pz).normalize(); J.cx.crossVectors(J.s2, J.cz).normalize();
    { const z = J.z.copy(Fx).addScaledVector(Fz, .16 + ld * .55).addScaledVector(U, -.10 + .05 * n1).normalize(), y = J.k.copy(U).multiplyScalar(.75).addScaledVector(J.s2, .35); if (B) { z.fromArray(B.look).normalize(); y.set(0, 1, 0).addScaledVector(J.s2, .3); } set(2, J.nk, y, z); m.head.position.copy(J.nk).addScaledVector(U, .14); }
    for (const f of [1, -1]) {
      const q = f > 0 ? 9 : 12, root = J.r.copy(J.hip).addScaledVector(J.px, f * HP[0]);
      const bi = f > 0 ? 0 : 1, foot = J.t, toe = J.f; if (B) { foot.fromArray(B.ft[bi]); toe.fromArray(B.toe[bi]).normalize(); } else if (p.sit) { foot.set(.12, .46, f * -.30); toe.set(1, 0, 0); } else { foot.set(f * .37 - .03, .160, -.055); const a = f > 0 ? .72 : -.02; toe.set(Math.sin(a), 0, Math.cos(a)); }
      const pole = B ? J.e.fromArray(B.kp) : p.sit ? J.e.set(1, .5, f * -.35) : f > 0 ? J.e.copy(Fz).addScaledVector(Fx, .80 + .1 * tn) : J.e.copy(Fz).addScaledVector(Fx, .42 + .45 * c - .1 * tn);    // back knee tucks in behind the front one
      ik(root, foot, L.thigh, L.calf, pole, _kn, _en, J.o); set(q, root, J.h.subVectors(_kn, root), J.o); set(q + 1, _kn, J.h.subVectors(_en, _kn), J.o); set(q + 2, _en, B ? J.h.fromArray(B.fu) : J.h.set(0, 1, 0), toe);
    }
    for (const f of [1, -1]) {
      const o = f > 0 ? 3 : 6, sh = J.r.copy(J.ch).addScaledVector(J.s2, .235).addScaledVector(J.cx, f * SH[0]).addScaledVector(J.cz, .012), h = J.t;
      if (B) h.fromArray(B.hd[f > 0 ? 0 : 1]); else if (p.sit) h.set(.50, 1.08, f * -.30);
      else if (f > 0) h.copy(sh).addScaledVector(Fx, .40 - .06 * p.tuck - .06 * Math.abs(tn)).addScaledVector(Fz, .10 - .16 * tn + .18 * ld).addScaledVector(U, -.17 - .10 * c - .16 * Math.max(0, tn) + .20 * Math.max(0, -tn) + .06 * n1 + p.wob * .28 + air * .16);
      else h.copy(sh).addScaledVector(Fx, -.36 + .24 * p.tuck).addScaledVector(Fz, -.20 + .30 * tn - .12 * ld + .40 * p.stall).addScaledVector(U, -.02 + .16 * Math.max(0, tn) - .20 * Math.max(0, -tn) - .40 * p.stall + .07 * n2 - p.wob * .30 + air * .22 - .16 * p.tuck);
      if (p.grab > 0 && f < 0) h.lerp(J.k.set(.05, .10, .21), p.grab);
      ik(sh, h, L.up, L.fore, B ? J.e.fromArray(B.ep[f > 0 ? 0 : 1]) : J.e.copy(U).multiplyScalar(-1).addScaledVector(J.cz, -.55).addScaledVector(Fx, -.25 * f), _kn, _en, J.o); J.o.multiplyScalar(-1);
      set(o, sh, J.h.subVectors(_kn, sh), J.o); set(o + 1, _kn, J.h.subVectors(_en, _kn), J.o); J.h.subVectors(_en, _kn).normalize().addScaledVector(J.o, .22 + .12 * n2); set(o + 2, _en, J.h, J.o); if (f > 0) m.hdF.position.copy(_en).addScaledVector(J.h, .07);
    }
  }
  const _kn = n(), _en = n();

  /* ---- manta ray, about six metres across. Swims toward +x ---- */
  function manta() {
    const NS = 44, NC = 18, P = [], C = [], I = [], lerp = Wave.lerp, prof = s => { const a = Math.abs(s); return [lerp(1.02, -.78, Math.pow(a, 1.55)) + .07 * Math.sin(a * 9) * (1 - a), lerp(-1.10, -.90, Math.pow(a, .5)) + .34 * Math.sin(Math.PI * Math.pow(a, .8)) * (1 - .3 * a)]; };
    for (const sd of [1, -1]) for (let i = 0; i <= NS; i++) { const s = -1 + 2 * i / NS, a = Math.abs(s), [f, b] = prof(s), th = .30 * Math.pow(1 - a, 1.7) + .012; for (let k = 0; k <= NC; k++) { const u = k / NC, x = lerp(f, b, u); P.push(x, sd * th * Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(u, .72))), .8), s * 3.1); C.push(1, 1, 1); } }
    const W1 = NC + 1, off = (NS + 1) * W1; for (const o of [0, off]) for (let i = 0; i < NS; i++) for (let k = 0; k < NC; k++) { const p = o + i * W1 + k, q = p + W1; o ? I.push(p, q, p + 1, p + 1, q, q + 1) : I.push(p, p + 1, q, p + 1, q + 1, q); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); if (g.attributes.normal.getY(((NS >> 1) * W1) + 6) < 0) { const x = g.index.array; for (let i = 0; i < x.length; i += 3) { const t = x[i]; x[i] = x[i + 1]; x[i + 1] = t; } g.computeVertexNormals(); }
    const fin = s => at(paint(new T.SphereGeometry(1, 10, 8), [1, 1, 1]), 1.22, -.05, s * .40, 0, s * .22, -.18, [.34, .12, .045]), tail = at(paint(new T.CylinderGeometry(.004, .035, 2.3, 6), [1, 1, 1]), -2.25, .03, 0, 0, 0, Math.PI / 2);
    return merge([g, fin(1), fin(-1), tail]);
  }

  /* ---- surfboard: 6'0" tow gun ---- */
  function board(c1, c2, c3) {
    const NL = 46, NW = 14, P = [], C = [], I = [], a = col(c1), b = col(c2), d = col(c3), len = 1.86;
    const wid = t => .222 * Math.pow(Math.sin(Math.PI * Math.pow(t, .86) * .985 + .012), .62) * (1 - .12 * t), rock = t => .16 * Math.pow(Math.max(0, t - .55) / .45, 2.2) + .035 * Math.pow(Math.max(0, .3 - t) / .3, 2);
    for (let i = 0; i <= NL; i++) { const t = i / NL, x = (t - .47) * len, w = Math.max(.002, wid(t)), th = .034 * Math.pow(Math.sin(Math.PI * (t * .96 + .02)), .5);
      for (let k = 0; k < NW; k++) { const an = k / NW * 2 * Math.PI, cz = Math.cos(an), sy = Math.sin(an); P.push(x, .045 + rock(t) + Math.sign(sy) * Math.pow(Math.abs(sy), .8) * th * (1 - .0 * cz), Math.sign(cz) * Math.pow(Math.abs(cz), .75) * w);
        let c = sy > .2 ? a : b; if (sy > .2 && Math.abs(cz) < .16) c = d; if (t > .74 && t < .79) c = d; if (sy > .2 && t < .22 && Math.abs(cz) < .75) c = [.02, .02, .022]; C.push(...c); } }
    for (let i = 0; i < NL; i++) for (let k = 0; k < NW; k++) { const p = i * NW + k, q = i * NW + (k + 1) % NW; I.push(p, p + NW, q, q, p + NW, q + NW); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    const fin = (x, z, s) => at(paint(new T.ConeGeometry(.06 * s, .13 * s, 4), '#101418'), x, -.03, z, Math.PI, 0, .35, [1, 1, .14]);
    const strap = x => at(paint(new T.TorusGeometry(.085, .016, 6, 16, Math.PI), '#17191c'), x, .075, 0, 0, Math.PI / 2 - .2, 0);
    const me = new T.Mesh(merge([g, fin(-.72, 0, 1), fin(-.60, .13, .9), fin(-.60, -.13, .9), strap(.36), strap(-.42)]), mk({ gloss: .8 })); me.frustumCulled = false; return me;
  }

  /* ---- foil board: a short deck on a mast, with a wing, a tail and a propeller pod ---- */
  function foil(c1, c2, c3) {
    const NL = 36, NW = 16, P = [], C = [], I = [], a = col(c1), b = col(c2), d = col(c3), len = 1.44, cb = '#15181c', sg = v => Math.sign(v) || 1;
    for (let i = 0; i <= NL; i++) { const t = i / NL, x = (t - .47) * len, w = .275 * Math.pow(Math.sin(Math.PI * Math.min(.985, Math.max(.10, t * .90 + .085))), .42) * (t > .97 ? .55 : 1), th = .052 * (1 - .55 * Math.pow(t, 4)), rk = .10 * Math.pow(Math.max(0, t - .62) / .38, 2);
      for (let k = 0; k < NW; k++) { const an = k / NW * 2 * Math.PI, cz = Math.cos(an), sy = Math.sin(an); P.push(x, .012 + rk + sg(sy) * Math.pow(Math.abs(sy), .55) * th, sg(cz) * Math.pow(Math.abs(cz), .55) * w * (sy < -.3 ? .84 : 1)); let c = sy > .2 ? a : b; if (sy > .2 && t < .72 && Math.abs(cz) < .8) c = [.022, .024, .028]; if (t > .76 && t < .82) c = d; C.push(...c); } }
    for (let i = 0; i < NL; i++) for (let k = 0; k < NW; k++) { const p = i * NW + k, q = i * NW + (k + 1) % NW; I.push(p, p + NW, q, q, p + NW, q + NW); } for (const [o, f] of [[0, 1], [NL * NW, 0]]) for (let k = 1; k < NW - 1; k++) f ? I.push(o, o + k, o + k + 1) : I.push(o, o + k + 1, o + k);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    // a wing: swept, tapered, its tips drooping, with a real section
    const wing = (span, root, tip, sweep, droop, x0, y0, tk, c) => { const NS = 30, NC = 12, P = [], C = [], I = [], cc = col(c), ac = col(c2); for (let i = 0; i <= NS; i++) { const s = i / NS * 2 - 1, u = Math.abs(s), ch = Wave.lerp(root, tip, Math.pow(u, 1.5)) * (u > .96 ? .7 : 1), le = x0 + root * .5 - sweep * u * u; for (let k = 0; k < NC; k++) { const h = k / NC * 2, top = h < 1, f = top ? h : 2 - h, y = tk * ch * (top ? 1.25 : -.55) * 2.6 * Math.sqrt(Math.max(0, f)) * (1 - f); P.push(le - f * ch, y0 - droop * u * u + y, s * span / 2); C.push(...(u > .80 ? ac : cc)); } } for (let i = 0; i < NS; i++) for (let k = 0; k < NC; k++) { const p = i * NC + k, q = i * NC + (k + 1) % NC; I.push(p, q, p + NC, q, q + NC, p + NC); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
    const cyl = (r1, r2, h, c, x, y, z, rz = 0, s = 12) => at(paint(new T.CylinderGeometry(r1, r2, h, s), c), x, y, z, 0, 0, rz), mast = at(paint(new T.CylinderGeometry(.062, .056, 1.10, 14), cb), -.13, -.58, 0, 0, 0, 0, [1, 1, .14]);
    const strap = x => at(paint(new T.TorusGeometry(.085, .015, 6, 16, Math.PI), '#17191c'), x, .068, 0, 0, Math.PI / 2 - .2, 0), blade = r => at(paint(new T.BoxGeometry(.012, .20, .034), c3), -.335, -.88, 0, r, .5, 0);
    const me = new T.Mesh(merge([g, mast, at(paint(new T.BoxGeometry(.20, .02, .10), cb), -.13, -.055, 0), cyl(.017, .013, .78, cb, -.10, -1.13, 0, Math.PI / 2), at(paint(new T.SphereGeometry(1, 14, 10), cb), .30, -1.13, 0, 0, 0, 0, [.07, .021, .021]), wing(1.06, .165, .050, .085, .055, .16, -1.13, .085, cb), wing(.44, .072, .040, .030, -.012, -.46, -1.125, .075, cb), at(paint(new T.SphereGeometry(1, 16, 12), cb), -.20, -.88, 0, 0, 0, 0, [.15, .044, .044]), blade(0), blade(2.094), blade(4.189), strap(.34), strap(-.40)]), mk({ gloss: .8 })); me.frustumCulled = false; return me;
  }

  /* ---- rescue ski ---- */
  function jetski() {
    const g = new T.Group(), sst = Wave.sst, NL = 40, bits = [];
    // hull and deck, lofted from the stern to a blunt nose. each band of the section is its own colour
    const sec = t => { const s = Math.max(0, (t - .42) / .58), w = .58 * Math.sqrt(Math.max(.02, 1 - Math.pow(s, 2.7))) * (.90 + .10 * sst(0, .15, t)), x = -1.52 + 3.22 * t + .10 * s * s, kl = -.26 + .40 * Math.pow(s, 2.6), ch = .06 + .16 * s * s, gw = .20 + .15 * s * s, hood = sst(.50, .66, t), top = Wave.lerp(.30, .66 - .32 * Math.pow(Math.max(0, (t - .60) / .40), 1.5), hood), sw = Wave.lerp(.36, .62 - .10 * s, hood); return [[x, kl, 0], [x, kl + .05, w * .30], [x, ch, w * .93], [x, gw, w * 1.03], [x, gw + .07, w * .97], [x, Wave.lerp(gw + .05, top * .90, hood), w * sw * (.9 + .1 * hood)], [x, top, w * sw * .55 * hood + .001], [x, top + .012 * hood, 0]]; };
    const bc = ['#16191c', '#16191c', '#c9231b', '#eef0ee', '#eef0ee', '#c9231b', '#c9231b']; for (let k = 0; k < 7; k++) for (const sd of [1, -1]) { const P = [], I = []; for (let i = 0; i <= NL; i++) { const q = sec(i / NL); for (const j of [k, k + 1]) P.push(q[j][0], q[j][1], q[j][2] * sd); } for (let i = 0; i < NL; i++) { const p = i * 2; sd > 0 ? I.push(p, p + 2, p + 1, p + 1, p + 2, p + 3) : I.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); } const e = new T.BufferGeometry(); e.setAttribute('position', new T.Float32BufferAttribute(P, 3)); e.setIndex(I); e.computeVertexNormals(); bits.push(paint(e, bc[k])); }
    const el = (x, y, z, a, b, c, cl, rz = 0) => at(paint(new T.SphereGeometry(1, 20, 14), cl), x, y, z, 0, 0, rz, [a, b, c]), rd = (a, b, r, cl) => { const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), e = new T.CylinderGeometry(r, r, d.length(), 10, 1); e.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize())); return paint(e.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2), cl); };
    bits.push(el(-1.50, .06, 0, .10, .22, .50, '#101214'), (() => { const q = new T.Shape(); q.moveTo(-1.30, .26); q.lineTo(-1.32, .40); q.quadraticCurveTo(-1.30, .50, -1.10, .50); q.quadraticCurveTo(-.80, .51, -.62, .45); q.quadraticCurveTo(-.40, .42, -.18, .47); q.quadraticCurveTo(.02, .52, .22, .60); q.lineTo(.26, .30); q.closePath(); const e = new T.ExtrudeGeometry(q, { depth: .20, bevelEnabled: true, bevelSize: .035, bevelThickness: .06, bevelSegments: 4, curveSegments: 6 }); return paint(e.translate(0, 0, -.10), '#1a1d20'); })(), el(.42, .70, 0, .24, .15, .20, '#15181b', -.35), el(.60, .74, 0, .20, .12, .23, '#0c1013', -.75), rd([.36, .88, -.38], [.36, .88, .38], .020, '#0f1113'), rd([.36, .88, -.40], [.35, .88, -.27], .030, '#26292c'), rd([.36, .88, .40], [.35, .88, .27], .030, '#26292c'), rd([.42, .66, 0], [.36, .88, 0], .045, '#0f1113'));
    for (const sd of [1, -1]) bits.push(el(.56, .84, sd * .32, .035, .055, .085, '#17191b'), rd([.50, .74, sd * .20], [.56, .83, sd * .30], .014, '#17191b'), el(1.36, .40, sd * .24, .12, .035, .07, '#f4f1e2', -.25), el(-1.1, .14, sd * .56, .34, .06, .05, '#101214'));
    const sh = new T.Shape(), w = .50, a0 = -3.25, a1 = -1.45, r = .26; sh.moveTo(a0 + r, -w); sh.lineTo(a1, -w * .9); sh.lineTo(a1, w * .9); sh.lineTo(a0 + r, w); sh.quadraticCurveTo(a0, w, a0, w - r); sh.lineTo(a0, r - w); sh.quadraticCurveTo(a0, -w, a0 + r, -w);
    const pad = (d, k, y, c) => { const e = new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2, curveSegments: 6 }); e.rotateX(-Math.PI / 2); e.scale(1, 1, k); return at(paint(e, c), 0, y, 0); }, grip = (x, z, ry) => at(paint(new T.TorusGeometry(.10, .018, 6, 12, Math.PI), '#15171a'), x, .185, z, 0, ry, 0);
    const me = new T.Mesh(merge([...bits, pad(.10, 1, .02, '#f4d23a'), pad(.02, .72, .13, '#23262a'), ...[-1.72, -2.35, -2.95].flatMap(x => [grip(x, .40, 0), grip(x, -.40, 0)])]), mk({ gloss: .7 })); me.frustumCulled = false; g.add(me);
    const d = rider({ accent: '#f4d23a', helmet: '#d3261f' }); d.position.set(-.05, -.32, 0); g.add(d); poseRider(d, { up: new V3(0, 1, 0), crouch: .5, turn: 0, stall: 0, grab: 0, tuck: 0, wob: 0, sit: 1 }); d.position.y = -.22; g.userData.driver = d;
    return g;
  }

  /* ---- the headland. Local origin: tip of the promontory at sea level; land runs toward -z ---- */
  const FORT = { x: 0, z: -58, y: 31 };
  /* rocks standing off the point: x, z, radius, height */
  const STACKS = [[-16, 37, 10, 12.5], [2, 47, 7.5, 8.5], [-29, 27, 6.5, 6], [17, 34, 6, 5.5], [-6, 60, 5, 4.2], [-52, -14, 7, 6.5]];
  function landH(x, z) { let h = landBase(x, z); if (z > -30) for (const s of STACKS) { const d = Math.hypot((x - s[0]) * (1 + .25 * Math.sin(s[0])), z - s[1]) / s[2]; if (d < 1.5) { const n = (fbm(x * .19 + s[0], z * .19, 4) - .5), q = d + n * .75; let y = s[3] * (1 - Wave.sst(.45, 1.12, q)) + n * 5 * (d < 1 ? 1 : 0) - 3 * Wave.sst(.9, 1.3, q); y = ledge(y, 1.5, .6); h = Math.max(h, y); } } { const u = (x + 45.3) * -.9 + (z - 6.9) * .436, v = (x + 45.3) * .436 + (z - 6.9) * .9, d = Math.max(Math.abs(u) / (u > 0 ? 5.4 : 11), Math.abs(v) / (4.0 - Math.min(0, u) * .35)); if (d < 1.4) h = Math.max(h, 1.95 - 5 * Wave.sst(.86, 1.22, d + (fbm(x * .5, z * .5, 3) - .5) * .25)); } return h; }
  /* limestone lies in flat beds: heights gather on ledges with steep steps between */
  const ledge = (h, st, k) => { const t = h / st, f = t - Math.floor(t); return h + ((Math.floor(t) + Wave.sst(.42, .92, f)) * st - h) * k; };
  function landBase(x, z) {
    const r = -z, sst = Wave.sst, bend = 26 * Math.sin(r * .006) + r * .10, big = fbm(x * .011 + 9, z * .011, 4) - .5, south = Wave.sst(-10, 60, x - bend), w = 30 + Math.min(230, .33 * Math.max(0, r)) + big * 62 + south * (900 * sst(150, 520, r) + 2200 * sst(420, 1500, r));
    const dx = Math.abs(x - bend), gul = (fbm(x * .034 + 3, z * .034, 4) - .5) * 62, e0 = Math.min(w + 26 - dx + gul, (r + 26) * 1.25 + gul * .55), sk = 1.5 + .9 * (fbm(x * .021 + 40, z * .021, 3) - .5), e1 = e0 * sk, side = .22 * sst(0, 7, e1) + .24 * sst(6, 17, e1) + .30 * sst(15, 27, e1) + .24 * sst(30, 96, e1);
    if (e0 <= 0 && r < 580 && Math.hypot(x - FORT.x, (z - FORT.z) * .8) > 46 && Math.hypot((x - 3) / 25, (z + 98) / 11) > 1.4) return -3;      // open sea: nothing to sculpt
    const ridge = Math.abs(fbm(x * .05, z * .05, 4) - .5) * 2;
    let top = Wave.lerp(30, 118, sst(80, 330, r)) + (fbm(x * .02, z * .02) - .5) * 14 * sst(100, 260, r) + (fbm(x * .0042 + 5, z * .0042, 3) - .5) * 60 * sst(200, 520, r) - 46 * sst(150, 1900, x);
    const fd = Math.hypot(x - FORT.x, (z - FORT.z) * .8); top = Wave.lerp(FORT.y, top, sst(38, 74, fd));
    let h = Wave.lerp(side, 1, sst(42, 27, fd) * .96) * top; h -= (1 - side) * 6 + 0; h += ((ridge - .4) * 15 + (fbm(x * .11, z * .11, 3) - .5) * 9) * sst(.04, .4, side) * sst(1.02, .8, side) * sst(28, 60, fd) * .8; { const bed = 4.6 + 2.2 * fbm(x * .006 + 3, z * .006, 2), wob = (fbm(x * .03, z * .03 + 9, 3) - .5) * 5; h = ledge(h + wob, bed, .74 * sst(.01, .10, side) * sst(.985, .86, side) * sst(27, 34, fd)) - wob; }
    { const pk = Math.hypot((x - 3) / 25, (z + 98) / 11); if (pk < 1.4) h = Wave.lerp(FORT.y, h, sst(.8, 1.4, pk)); }      // a level patch behind the fort, for the car park
    const shore = Wave.lerp(700, 330, sst(-120, -330, x)) + 40 * Math.sin(x * .004) + 26 * Math.sin(x * .013 + 1); const dune = sst(shore - 60, shore + 160, r) * (9 + 34 * sst(shore + 80, shore + 700, r) + 12 * fbm(x * .008, z * .008)) - 3;
    return Math.max(h, dune, -8);
  }
  function terrain(x0, x1, z0, z1, nx, nz, cut) {
    const g = new T.PlaneGeometry(1, 1, nx, nz), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = Wave.lerp(x0, x1, p.getX(i) + .5), z = Wave.lerp(z1, z0, p.getY(i) + .5); p.setXYZ(i, x, landH(x, z), z); }
    g.computeVertexNormals(); { const nn = g.attributes.normal; let s = 0; for (let i = 0; i < 50; i++) s += nn.getY(i * 7); if (s < 0) { for (let i = 0; i < nn.array.length; i++) nn.array[i] *= -1; const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } } }
    { const ix = g.index.array, k = []; for (let i = 0; i < ix.length; i += 3) if (Math.max(p.getY(ix[i]), p.getY(ix[i + 1]), p.getY(ix[i + 2])) > -2.7 && !(cut && [0, 1, 2].every(q => { const X = p.getX(ix[i + q]), Z = p.getZ(ix[i + q]); return X > cut[0] - .01 && X < cut[1] + .01 && Z > cut[2] - .01; }))) k.push(ix[i], ix[i + 1], ix[i + 2]); g.setIndex(k); }      // what never shows above the water is not drawn
    paint(g, [1, 1, 1]); const m = new T.Mesh(g, mk({ rock: 1, gloss: 0 })); m.frustumCulled = false; return m;
  }
  function headland() {
    const g = new T.Group(); { const dx = 750 / 270, dz = 805 / 300, x0 = -330 + 84 * dx, x1 = -330 + 158 * dx, z0 = 45 - 66 * dz; g.add(terrain(-330, 420, -760, 45, 270, 300, [x0, x1, z0])); g.add(terrain(x0, x1, z0, 72, 74 * 2, 136)); } g.add(terrain(-5200, -330, -2600, -560, 150, 50)); g.add(terrain(-330, 2600, -2600, -760, 110, 60)); g.add(terrain(420, 2600, -760, -230, 150, 60));
    const parts = [];
    // Sitio on the plateau
    let k = 0; for (let i = 0; i < 190 && k < 92; i++) { const x = -160 + hash(i, 2) * 430, z = -430 - hash(i, 5) * 300, h = landH(x, z); if (h < 88) continue; k++; const w = 9 + hash(i, 7) * 9, d = 8 + hash(i, 9) * 8, t = 6 + hash(i, 11) * 7, ry = hash(i, 3) * .5; parts.push(box(w, t + 4, d, ['#f3eee2', '#e9dfcb', '#f6f3ec', '#e3cfa8'][i % 4], x, h + t / 2 - 2, z, ry)); parts.push(at(paint(new T.ConeGeometry(.74, 1, 4, 1), '#b4553a'), x, h + t + 1.2, z, 0, ry + Math.PI / 4, 0, [w, 2.6, d])); for (let f = 0; f < 3; f++) parts.push(box(1.1, 1.5, .3, '#3a4650', x - w * .3 + f * w * .3, h + t * .55, z + d / 2 + .02, 0)); }
    const m = new T.Mesh(merge(parts), mk({ gloss: .06, rock: .3 })); m.frustumCulled = false; g.add(m);
    // the fort and everyone on it
    const fort = Fort.build(mk, FORT, landH, { col, hash }); g.add(fort.group);
    // the leaning power poles along the track
    const pr = [], rod = (a, b, r, c, s = 5) => { const d = new V3().subVectors(b, a), e = paint(new T.CylinderGeometry(r, r, d.length(), s, 1), c); e.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize())); e.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return e; };
    { const tops = [84, 112, 140, 168, 196, 226, 258].map((r, i) => { const x = 26 * Math.sin(r * .006) + r * .10 - 17 - (i % 2) * 1.5, z = -r, y = landH(x, z), le = (hash(i, 31) - .5) * .9, a = new V3(x, y - .5, z), b = new V3(x + le, y + 9.2, z + le * .5); pr.push(rod(a, b, .15, '#6b5a47', 7), rod(new V3(b.x - .8, b.y - .5, b.z), new V3(b.x + .8, b.y - .5, b.z), .055, '#5c4d3d', 4)); return b; });
      for (let i = 0; i + 1 < tops.length; i++) for (const o of [-.7, .7]) { const a = tops[i], b = tops[i + 1]; let q = null; for (let k = 0; k <= 9; k++) { const t = k / 9, n = new V3(Wave.lerp(a.x, b.x, t) + o, Wave.lerp(a.y, b.y, t) - .45 - 4 * t * (1 - t) * 1.1, Wave.lerp(a.z, b.z, t)); if (q) pr.push(rod(q, n, .028, '#23211f', 3)); q = n; } } }
    { const m2 = new T.Mesh(merge(pr), mk({ gloss: .18 })); m2.frustumCulled = false; g.add(m2); }
g.userData = { flashes: fort.flashes, lamp: fort.lamp, fort }; return g;
  }
  function gulls(count) {
    const w = new T.BufferGeometry(); w.setAttribute('position', new T.Float32BufferAttribute([0, 0, .12, 0, 0, -.14, .55, 0, .02, .55, 0, .02, 0, 0, -.14, 1.1, 0, -.18], 3)); w.computeVertexNormals(); paint(w, '#e9ecec');
    const L2 = w.clone().scale(-1, 1, 1), b = at(paint(new T.SphereGeometry(1, 8, 6), '#f4f5f4'), 0, 0, 0, 0, 0, 0, [.09, .08, .32]);
    const g = new T.Group(); for (let i = 0; i < count; i++) { const q = new T.Group(), mt = mk({ gloss: 0 }); mt.side = T.DoubleSide; const l = new T.Mesh(w, mt), r = new T.Mesh(L2, mt); q.add(l, r, new T.Mesh(b, mt)); q.userData = { l, r, p: hash(i, 21) * 6.28, r0: 14 + hash(i, 22) * 26, h: 16 + hash(i, 23) * 24, s: .35 + hash(i, 24) * .3 }; g.add(q); } return g;
  }
  return { setMaterial, hash, manta, rider, dress, warm, poseRider, board, foil, jetski, headland, gulls, landH, FORT, col, paint, merge, at };
})();
