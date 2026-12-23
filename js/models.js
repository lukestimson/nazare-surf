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
  const helmS = (x, y, z) => { x = Math.abs(x); let d = el(x, y, z, 0, 1.722, -.010, .099, .117, .119); d = smax(d, -Math.max(x - .068, y - 1.722, .035 - z), .02); d = smax(d, (y - 1.655) * -1 - Math.max(0, (z + .02) * -.3), .02); d = smin(d, el(x, y, z, .086, 1.668, .000, .016, .042, .036), .02); return smin(d, rc(x, y, z, [.082, 1.640, .010], [.030, 1.578, .052], .006, .006), .006); };
  const vestS = (x, y, z) => { x = Math.abs(x); let d = trunk(x, y, z) - .019 - .004 * Math.cos(y * 76.6); d = smax(d, y - 1.475, .03); d = smax(d, 1.065 - y, .03); d = smax(d, .082 - Math.hypot(x - .222, (y - 1.425) * .85, z), .025); return smax(d, .098 - Math.hypot(x, y - 1.535, z - .045), .025); };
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
  let bodyG = null;
  function bodyGeo() {
    if (bodyG) return bodyG; const parts = [[suitS, [-.68, .06, -.16], [.68, 1.60, .17], .0150, 0], [vestS, [-.24, 1.03, -.20], [.24, 1.50, .19], .0135, 1], [handS, [.42, .98, -.08], [.76, 1.18, .11], .0056, 2, 1], [headS, [-.10, 1.52, -.12], [.10, 1.83, .13], .0070, 2], [helmS, [-.13, 1.55, -.15], [.13, 1.86, .13], .0088, 3], [bootS, [.03, -.01, -.12], [.19, .21, .21], .0105, 4, 1]];
    const cols = ['#15191e', '#ffffff', '#b07a58', '#f2f4f2', '#0c0e11'].map(col), P = [], N = [], C = [], A = [], BI = [], BW = [], I = [];
    const add = (g, part, mir) => { const b = P.length / 3, n = g.P.length / 3; for (let i = 0; i < n; i++) { const x = g.P[i * 3] * mir, y = g.P[i * 3 + 1], z = g.P[i * 3 + 2]; P.push(x, y, z); N.push(g.N[i * 3] * mir, g.N[i * 3 + 1], g.N[i * 3 + 2]); C.push(...cols[part]); A.push(g.A[i], part); let w = weights(x, y, z); if (part === 3 || part === 2 && y > 1.5) { w.fill(0); w[2] = 1; if (part === 2 && y < 1.6) { const k = Wave.sst(1.53, 1.60, y); w[2] = k; w[1] = 1 - k; } } if (part === 4) { w.fill(0); const k = Wave.sst(.16, .09, y), q = x > 0 ? 9 : 12; w[q + 1] = 1 - k; w[q + 2] = k; } if (part === 1) { w[3] = w[4] = w[5] = w[6] = w[7] = w[8] = 0; }
      const r = [...w].map((v, k) => [v, k]).sort((a, b) => b[0] - a[0]).slice(0, 4), t = r.reduce((s, a) => s + a[0], 0) || 1; for (const a of r) { BI.push(a[1]); BW.push(a[0] / t); } } for (let i = 0; i < g.I.length; i += 3) mir > 0 ? I.push(g.I[i] + b, g.I[i + 1] + b, g.I[i + 2] + b) : I.push(g.I[i] + b, g.I[i + 2] + b, g.I[i + 1] + b); };
    for (const [f, a, b, h, part, two] of parts) { const g = polygonize(f, a, b, h); add(g, part, 1); if (two) add(g, part, -1); }
    const g = bodyG = new T.BufferGeometry(), at2 = (k, a, n) => g.setAttribute(k, new T.Float32BufferAttribute(a, n)); at2('position', P, 3); at2('normal', N, 3); at2('color', C, 3); at2('aux', A, 2); at2('bi', BI, 4); at2('bw', BW, 4); g.setIndex(I); return g;
  }
  /* bone frames: y along the bone, z toward the front of the joint */
  const _x = new V3(), _y = new V3(), _z = new V3(), frameM = (m, o, y, z) => { _y.copy(y).normalize(); _z.copy(z).addScaledVector(_y, -z.dot(_y)).normalize(); _x.crossVectors(_y, _z); m.makeBasis(_x, _y, _z); m.setPosition(o); return m; };
  const v3 = a => new V3(...a), REST = (() => { const r = [], z = new V3(0, 0, 1), y = new V3(0, 1, 0), set = (i, o, d, f) => { r[i] = frameM(new T.Matrix4(), v3(o), d, f).invert(); }; set(0, [0, .975, 0], y, z); set(1, [0, 1.20, 0], y, z); set(2, [0, 1.57, 0], y, z);
    for (const [s, o, q] of [[1, 3, 9], [-1, 6, 12]]) { const f = a => [a[0] * s, a[1], a[2]], d = (a, b) => v3(f(b)).sub(v3(f(a))); set(o, f(SH), d(SH, EL), z); set(o + 1, f(EL), d(EL, WR), z); set(o + 2, f(WR), v3(f(AD)), z); set(q, f(HP), d(HP, KN), z); set(q + 1, f(KN), d(KN, AN), z); set(q + 2, f(AN), y, z); } return r; })();
  function rider(o) {
    const g = new T.Group(), bones = Array.from({ length: 15 }, () => new T.Matrix4()), extra = { uBones: { value: bones }, uAcc: { value: new V3(...col(o.accent || '#d8322a')) }, uVar: { value: 0 }, uEcho: { value: o.echo ?? -1 }, uBrk: { value: 0 } }, geo = bodyGeo();
    const me = new T.Mesh(geo, mk({ gloss: .3, defines: { SKIN: 1 }, extra })); me.frustumCulled = false; g.add(me);
    if (o.ghost) { const gh = new T.Mesh(geo, mk({ gloss: .3, defines: { SKIN: 1, GHOST: 1 }, extra, ghost: 1 })); gh.frustumCulled = false; gh.renderOrder = 6; g.add(gh); g.userData.ghost = gh; }
    const hand = new T.Object3D(), head = new T.Object3D(); g.add(hand, head); g.userData.m = { hdF: hand, head }; g.userData.bones = bones; g.userData.uVar = extra.uVar; g.userData.uBrk = extra.uBrk; return g;
  }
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
    if (p.sit) { J.hip.set(-.12, .92, 0); J.sp.copy(U).addScaledVector(Fx, .22).normalize(); J.s2.copy(U).addScaledVector(Fx, .55).normalize(); J.S1.copy(Fz).multiplyScalar(-1); J.S2.copy(J.S1); }
    else {
      J.hip.set(-.03, .12, 0).addScaledVector(U, .86 - .43 * c).addScaledVector(Fz, -.06 - .20 * c + tn * .11).addScaledVector(Fx, -.07 + p.tuck * .06 - p.stall * .10 + n1 * .008);
      J.sp.copy(U).addScaledVector(Fz, .30 + .40 * c + tn * (tn > 0 ? -.12 : .16)).addScaledVector(Fx, .10 + .24 * p.tuck - .14 * p.stall).normalize();
      J.s2.copy(U).addScaledVector(Fz, .30 + .62 * c + tn * (tn > 0 ? -.42 : .20)).addScaledVector(Fx, .26 + .44 * p.tuck - .10 * p.stall + n2 * .02).normalize();
      J.S1.copy(Fx).multiplyScalar(.94).addScaledVector(Fz, -.28 - tn * .10 - ld * .12); J.S2.copy(Fx).multiplyScalar(.80).addScaledVector(Fz, -.62 - tn * .12 - ld * .42 + n2 * .03);
    }
    const third = (o, s, y) => { o.crossVectors(s, y).normalize(); }; third(J.pz, J.S1, J.sp); third(J.cz, J.S2, J.s2); set(0, J.hip, J.sp, J.pz);
    J.ch.copy(J.hip).addScaledVector(J.sp, .225); set(1, J.ch, J.s2, J.cz); J.nk.copy(J.ch).addScaledVector(J.s2, .37);
    J.px.crossVectors(J.sp, J.pz).normalize(); J.cx.crossVectors(J.s2, J.cz).normalize();
    { const z = J.z.copy(Fx).addScaledVector(Fz, .16 + ld * .55).addScaledVector(U, -.10 + .05 * n1).normalize(), y = J.k.copy(U).multiplyScalar(.75).addScaledVector(J.s2, .35); set(2, J.nk, y, z); m.head.position.copy(J.nk).addScaledVector(U, .14); }
    for (const f of [1, -1]) {
      const q = f > 0 ? 9 : 12, root = J.r.copy(J.hip).addScaledVector(J.px, f * HP[0]);
      const foot = J.t, toe = J.f; if (p.sit) { foot.set(.12, .46, f * -.30); toe.set(1, 0, 0); } else { foot.set(f * .37 - .03, .160, -.055); const a = f > 0 ? .72 : -.02; toe.set(Math.sin(a), 0, Math.cos(a)); }
      const pole = p.sit ? J.e.set(1, .5, f * -.35) : f > 0 ? J.e.copy(Fz).addScaledVector(Fx, .80 + .1 * tn) : J.e.copy(Fz).addScaledVector(Fx, .42 + .45 * c - .1 * tn);    // back knee tucks in behind the front one
      ik(root, foot, L.thigh, L.calf, pole, _kn, _en, J.o); set(q, root, J.h.subVectors(_kn, root), J.o); set(q + 1, _kn, J.h.subVectors(_en, _kn), J.o); set(q + 2, _en, J.h.set(0, 1, 0), toe);
    }
    for (const f of [1, -1]) {
      const o = f > 0 ? 3 : 6, sh = J.r.copy(J.ch).addScaledVector(J.s2, .235).addScaledVector(J.cx, f * SH[0]).addScaledVector(J.cz, .012), h = J.t;
      if (p.sit) h.set(.50, 1.08, f * -.30);
      else if (f > 0) h.copy(sh).addScaledVector(Fx, .40 - .06 * p.tuck - .06 * Math.abs(tn)).addScaledVector(Fz, .10 - .16 * tn + .18 * ld).addScaledVector(U, -.17 - .10 * c - .16 * Math.max(0, tn) + .20 * Math.max(0, -tn) + .06 * n1 + p.wob * .28 + air * .16);
      else h.copy(sh).addScaledVector(Fx, -.36 + .24 * p.tuck).addScaledVector(Fz, -.20 + .30 * tn - .12 * ld + .40 * p.stall).addScaledVector(U, -.02 + .16 * Math.max(0, tn) - .20 * Math.max(0, -tn) - .40 * p.stall + .07 * n2 - p.wob * .30 + air * .22 - .16 * p.tuck);
      if (p.grab > 0 && f < 0) h.lerp(J.k.set(.05, .10, .21), p.grab);
      ik(sh, h, L.up, L.fore, J.e.copy(U).multiplyScalar(-1).addScaledVector(J.cz, -.55).addScaledVector(Fx, -.25 * f), _kn, _en, J.o); J.o.multiplyScalar(-1);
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
    const g = new T.Group(), NL = 30, NW = 18, P = [], C = [], I = [], wh = col('#eef1f0'), rd = col('#d3261f'), bk = col('#15181b');
    for (let i = 0; i <= NL; i++) { const t = i / NL, x = -1.55 + 3.2 * t, w = .60 * Math.pow(1 - Math.pow(Math.max(0, t - .35) / .65, 2.4), .7) + .01, keel = -.25 + .42 * Math.pow(Math.max(0, t - .5) / .5, 2), deck = .30 + .16 * Math.sin(Math.min(1, t * 1.25) * Math.PI) * (t > .3 ? 1 : .45);
      for (let k = 0; k < NW; k++) { const an = k / NW * 2 * Math.PI, c = Math.cos(an), s = Math.sin(an); const z = Math.sign(c) * Math.pow(Math.abs(c), .7) * w; const y = s > 0 ? .12 + (deck - .12) * Math.pow(s, .6) : .12 + (keel - .12) * -s * 1; P.push(x, y, z * (s > 0 ? 1 - .32 * s : 1)); C.push(...(s < -.15 ? bk : s < .35 ? rd : wh)); } }
    for (let i = 0; i < NL; i++) for (let k = 0; k < NW; k++) { const p = i * NW + k, q = i * NW + (k + 1) % NW; I.push(p, p + NW, q, q, p + NW, q + NW); }
    const h = new T.BufferGeometry(); h.setAttribute('position', new T.Float32BufferAttribute(P, 3)); h.setAttribute('color', new T.Float32BufferAttribute(C, 3)); h.setIndex(I); h.computeVertexNormals();
    const cap = at(paint(new T.SphereGeometry(1, 14, 10), '#15181b'), -1.5, .08, 0, 0, 0, 0, [.12, .22, .52]);
    const seat = at(paint(new T.SphereGeometry(1, 18, 12), '#1b1f23'), -.35, .52, 0, 0, 0, 0, [.72, .20, .19]);
    const cowl = at(paint(new T.SphereGeometry(1, 18, 12), '#d3261f'), .58, .52, 0, 0, 0, .35, [.42, .24, .30]);
    const bar = at(paint(new T.CylinderGeometry(.022, .022, .74, 8), '#101214'), .40, .86, 0, Math.PI / 2, 0, 0);
    const stem = at(paint(new T.CylinderGeometry(.05, .07, .30, 8), '#101214'), .46, .72, 0, 0, 0, .3);
    const sled = box(1.35, .10, .95, '#f4d23a', -2.15, .06, 0);
    const me = new T.Mesh(merge([h, cap, seat, cowl, bar, stem, sled]), mk({ gloss: .7 })); me.frustumCulled = false; g.add(me);
    const d = rider({ accent: '#f4d23a', helmet: '#d3261f' }); d.position.set(-.05, -.32, 0); g.add(d); poseRider(d, { up: new V3(0, 1, 0), crouch: .5, turn: 0, stall: 0, grab: 0, tuck: 0, wob: 0, sit: 1 }); d.position.y = -.22;
    return g;
  }

  /* ---- the headland. Local origin: tip of the promontory at sea level; land runs toward -z ---- */
  const FORT = { x: 0, z: -58, y: 31 }, FS = 1.5;
  function landH(x, z) {
    const r = -z, sst = Wave.sst, bend = 26 * Math.sin(r * .006) + r * .10, big = fbm(x * .011 + 9, z * .011, 4) - .5, w = 30 + Math.min(230, .33 * Math.max(0, r)) + big * 62;
    const dx = Math.abs(x - bend), gul = (fbm(x * .034 + 3, z * .034, 4) - .5) * 62, e0 = Math.min(w + 26 - dx + gul, (r + 26) * 1.25 + gul * .55), side = .16 * sst(0, 12, e0) + .30 * sst(5, 26, e0) + .34 * sst(20, 44, e0) + .20 * sst(38, 96, e0);
    if (e0 <= 0 && r < 580 && Math.hypot(x - FORT.x, (z - FORT.z) * .8) > 46 && Math.hypot((x - 3) / 25, (z + 98) / 11) > 1.4) return -3;      // open sea: nothing to sculpt
    const ridge = Math.abs(fbm(x * .05, z * .05, 4) - .5) * 2;
    let top = Wave.lerp(30, 118, sst(80, 330, r)) + (fbm(x * .02, z * .02) - .5) * 14 * sst(100, 260, r);
    const fd = Math.hypot(x - FORT.x, (z - FORT.z) * .8); top = Wave.lerp(FORT.y, top, sst(38, 74, fd));
    let h = Wave.lerp(side, 1, sst(46, 26, fd) * .96) * top; h -= (1 - side) * 6 + 0; h += ((ridge - .4) * 15 + (fbm(x * .11, z * .11, 3) - .5) * 9) * sst(.04, .4, side) * sst(1.02, .8, side) * sst(26, 44, fd);
    { const pk = Math.hypot((x - 3) / 25, (z + 98) / 11); if (pk < 1.4) h = Wave.lerp(FORT.y, h, sst(.8, 1.4, pk)); }      // a level patch behind the fort, for the car park
    const shore = 700 + 40 * Math.sin(x * .004); const dune = sst(shore - 60, shore + 160, r) * (9 + 34 * sst(shore + 80, shore + 700, r) + 12 * fbm(x * .008, z * .008)) - 3;
    return Math.max(h, dune, -8);
  }
  function terrain(x0, x1, z0, z1, nx, nz) {
    const g = new T.PlaneGeometry(1, 1, nx, nz), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = Wave.lerp(x0, x1, p.getX(i) + .5), z = Wave.lerp(z1, z0, p.getY(i) + .5); p.setXYZ(i, x, landH(x, z), z); }
    g.computeVertexNormals(); { const nn = g.attributes.normal; let s = 0; for (let i = 0; i < 50; i++) s += nn.getY(i * 7); if (s < 0) { for (let i = 0; i < nn.array.length; i++) nn.array[i] *= -1; const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } } }
    { const ix = g.index.array, k = []; for (let i = 0; i < ix.length; i += 3) if (Math.max(p.getY(ix[i]), p.getY(ix[i + 1]), p.getY(ix[i + 2])) > -2.7) k.push(ix[i], ix[i + 1], ix[i + 2]); g.setIndex(k); }      // what never shows above the water is not drawn
    paint(g, [1, 1, 1]); const m = new T.Mesh(g, mk({ rock: 1, gloss: 0 })); m.frustumCulled = false; return m;
  }
  function headland() {
    const g = new T.Group(); g.add(terrain(-330, 420, -760, 45, 270, 300)); g.add(terrain(-5200, -330, -2600, -560, 150, 50)); g.add(terrain(-330, 2600, -2600, -760, 110, 60));
    const st = '#c4ab88', st2 = '#ab9170', wh = '#8f887c', rd = '#c9231c', parts = [];
    // fort of Sao Miguel Arcanjo: a low battered wall with a walkable roof
    const sh = new T.Shape(); [[-15, -9], [-6, -15], [9, -14], [16, -5], [14, 9], [3, 13], [-13, 9]].forEach((p, i) => i ? sh.lineTo(...p) : sh.moveTo(...p)); sh.closePath();
    const wall = (s, h, y, c) => { const e = new T.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }); e.rotateX(-Math.PI / 2); e.scale(s, 1, s); e.translate(FORT.x, FORT.y + y, FORT.z); return paint(e, c); };
    parts.push(wall(1.10, 3, -2, st2), wall(1.05, 7, 0, st), wall(1.09, .5, 6.6, wh));
    for (let i = 0; i < 7; i++) { const pts = [[-15, -9], [-6, -15], [9, -14], [16, -5], [14, 9], [3, 13], [-13, 9]], a = pts[i], b = pts[(i + 1) % 7], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) * 1.06; parts.push(box(l, 1.0, .6, st, FORT.x + (a[0] + b[0]) / 2 * 1.05, FORT.y + 7.5, FORT.z - (a[1] + b[1]) / 2 * 1.05, Math.atan2(dy, dx))); }
    parts.push(box(1.6, 2.6, .4, '#5a2a1c', FORT.x + 2, FORT.y + 1.2, FORT.z + 14.6)); for (const x of [-8, -3, 7, 11]) parts.push(box(.9, 1.2, .5, '#2b2119', FORT.x + x, FORT.y + 3.8, FORT.z + (x > 6 ? 11.9 : x > -5 ? 13.7 : 11.6)));
    // lighthouse: white block, red lantern
    const lx = FORT.x - 4, lz = FORT.z - 1, ly = FORT.y + 7; parts.push(box(6.4, 3.4, 5.2, wh, lx, ly + 1.7, lz), box(6.9, .35, 5.7, st, lx, ly + 3.5, lz), box(1.1, 2, .3, '#7a2018', lx + 1.4, ly + 1, lz + 2.65));
    const cyl = (r1, r2, h, c, y, s = 24) => at(paint(new T.CylinderGeometry(r1, r2, h, s), c), lx - .6, ly + y, lz);
    parts.push(cyl(1.35, 1.5, 2.6, rd, 4.9), cyl(1.95, 1.75, .28, rd, 6.3), cyl(1.12, 1.12, 1.7, '#f8efcf', 7.3), at(paint(new T.SphereGeometry(1.32, 22, 10, 0, 6.2832, 0, 1.5708), rd), lx - .6, ly + 8.12, lz), cyl(1.45, 1.45, .2, rd, 8.12), cyl(.22, .30, .5, rd, 9.55, 10), cyl(.05, .05, 1.4, rd, 9.7, 6));
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; parts.push(at(paint(new T.CylinderGeometry(.045, .045, 1.8, 5), rd), lx - .6 + Math.cos(a) * 1.18, ly + 7.3, lz + Math.sin(a) * 1.18), at(paint(new T.CylinderGeometry(.035, .035, .95, 4), rd), lx - .6 + Math.cos(a) * 1.86, ly + 6.9, lz + Math.sin(a) * 1.86)); }
    parts.push(at(paint(new T.TorusGeometry(1.86, .04, 5, 28), rd), lx - .6, ly + 7.35, lz, Math.PI / 2));
    // the landmark is drawn half as big again as life so it reads from the water
    for (const g of parts) { g.translate(-FORT.x, -FORT.y, -FORT.z); g.scale(FS, FS, FS); g.translate(FORT.x, FORT.y, FORT.z); }
    // Sitio on the plateau
    let k = 0; for (let i = 0; i < 190 && k < 92; i++) { const x = -160 + hash(i, 2) * 430, z = -430 - hash(i, 5) * 300, h = landH(x, z); if (h < 88) continue; k++; const w = 9 + hash(i, 7) * 9, d = 8 + hash(i, 9) * 8, t = 6 + hash(i, 11) * 7, ry = hash(i, 3) * .5; parts.push(box(w, t + 4, d, ['#f3eee2', '#e9dfcb', '#f6f3ec', '#e3cfa8'][i % 4], x, h + t / 2 - 2, z, ry)); parts.push(at(paint(new T.ConeGeometry(.74, 1, 4, 1), '#b4553a'), x, h + t + 1.2, z, 0, ry + Math.PI / 4, 0, [w, 2.6, d])); for (let f = 0; f < 3; f++) parts.push(box(1.1, 1.5, .3, '#3a4650', x - w * .3 + f * w * .3, h + t * .55, z + d / 2 + .02, 0)); }
    const m = new T.Mesh(merge(parts), mk({ gloss: .06, rock: .3 })); m.frustumCulled = false; g.add(m);
    // crowd
    const one = merge([at(paint(new T.SphereGeometry(1, 7, 6), [1, 1, 1]), 0, 1.16, 0, 0, 0, 0, [.25, .42, .17]), at(paint(new T.CylinderGeometry(.09, .07, .82, 5, 1, true), [.05, .06, .09]), -.09, .41, 0), at(paint(new T.CylinderGeometry(.09, .07, .82, 5, 1, true), [.05, .06, .09]), .09, .41, .04), at(paint(new T.SphereGeometry(.125, 6, 5), [.55, .36, .25]), 0, 1.64, 0), at(paint(new T.CylinderGeometry(.05, .06, .5, 4, 1, true), [1, 1, 1]), .2, 1.35, .15, -1.1, 0, 0)]);
    const NCR = 420, cr = new T.InstancedMesh(one, mk({ gloss: 0 }), NCR), ic = new Float32Array(NCR * 3), fl = [], pal = ['#b23a2e', '#d1a23c', '#2c5a86', '#d8d8d0', '#1d2126', '#2b3138', '#3a5e50', '#c4652f', '#5d6b78', '#22303f', '#9fb0b8', '#46382f', '#17191c'].map(col), M = new T.Matrix4();
    for (let i = 0; i < NCR; i++) { let x, y, z; if (i < 130) { const a = hash(i, 1) < .72 ? .12 + hash(i, 19) * 2.9 : hash(i, 19) * 6.283, r = (hash(i, 4) < .7 ? 11.3 + 1.0 * hash(i, 4) : 7 + 4 * hash(i, 4)) * FS; x = FORT.x + Math.cos(a) * r; z = FORT.z + Math.sin(a) * r * .84; y = FORT.y + 7 * FS; if (Math.abs(x - lx) < 6 && Math.abs(z - lz) < 5) z += 9; } else { const u = hash(i, 6); let r = 98 + u * u * 300; r += 14; z = -r; x = 26 * Math.sin(r * .006) + r * .10 + (hash(i, 8) - .72) * (28 + r * .22); y = landH(x, z) - .1; }
      M.makeRotationY((hash(i, 12) - .5) * 1.6 - .5).setPosition(x, y, z); const s = .92 + hash(i, 13) * .18; M.scale(new V3(s, s, s)); cr.setMatrixAt(i, M); ic.set(pal[i % pal.length], i * 3); if (i % 5 < 2) fl.push(x, y + 1.6, z, hash(i, 15)); }
    one.setAttribute('icol', new T.InstancedBufferAttribute(ic, 3)); cr.frustumCulled = false; g.add(cr);
    // what a big day brings with it: umbrellas, long lenses on tripods, parked vans, and the leaning power poles along the track
    const pr = [], rod = (a, b, r, c, s = 5) => { const d = new V3().subVectors(b, a), e = paint(new T.CylinderGeometry(r, r, d.length(), s, 1), c); e.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize())); e.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return e; }, who = i => { cr.getMatrixAt(i, M); return new V3().setFromMatrixPosition(M); };
    [[4, '#e8b81e'], [21, '#1b1e23'], [47, '#c92f24'], [83, '#e8b81e'], [104, '#24506e'], [138, '#1b1e23'], [152, '#e9e4d8'], [176, '#c92f24'], [203, '#e8b81e'], [241, '#1b1e23'], [288, '#3b7a63']].forEach(([i, c], k) => { const p = who(i), t = (hash(i, 21) - .5) * .5; pr.push(at(paint(new T.ConeGeometry(.95, .42, 9, 1, true), c), p.x + .15 + t * .5, p.y + 2.42, p.z, t * .7, 0, t), at(paint(new T.ConeGeometry(.94, .40, 9, 1, true), '#22252a'), p.x + .15 + t * .5, p.y + 2.40, p.z, t * .7, 0, t), rod(new V3(p.x + .2, p.y + 1.2, p.z + .1), new V3(p.x + .15 + t * .3, p.y + 2.6, p.z), .018, '#202226', 4)); });
    for (let i = 0; i < 130; i += 7) { const p = who(i); if (p.z < FORT.z + 4) continue; const a = new V3(p.x + .55, p.y + 1.42, p.z + .35); for (let k = 0; k < 3; k++) pr.push(rod(a, new V3(a.x + Math.cos(k * 2.094 + i) * .42, p.y + .02, a.z + Math.sin(k * 2.094 + i) * .42), .022, '#1a1c1f', 4)); pr.push(box(.17, .19, .24, '#15171a', a.x, a.y + .12, a.z, 0)); pr.push(at(paint(new T.CylinderGeometry(.085, .06, .55, 8), i % 2 ? '#dcdad2' : '#1c1e21'), a.x, a.y + .13, a.z + .36, Math.PI / 2 - .12, 0, 0)); }
    const car = (x, z, ry, c, van) => { const y = landH(x, z); if (Math.max(Math.abs(landH(x + 2.4, z) - landH(x - 2.4, z)), Math.abs(landH(x, z + 2.4) - landH(x, z - 2.4))) > 1.1) return; const L = van ? 5.4 : 4.3, H = van ? 1.75 : .72, bits = [box(L, H, 1.86, c, 0, .42 + H / 2, 0), van ? box(1.5, .95, 1.80, c, L / 2 + .45, .88, 0) : box(2.35, .60, 1.62, '#20262c', -.25, 1.40, 0), van ? box(.5, .62, 1.62, '#20262c', L / 2 + .12, 1.70, 0) : box(1.95, .08, 1.56, c, -.28, 1.73, 0)]; if (van) bits.push(box(L * .92, .16, 1.90, '#c92f24', 0, 1.0, 0)); for (const wx of [-L * .32, L * .32]) for (const wz of [-.86, .86]) bits.push(at(paint(new T.CylinderGeometry(.34, .34, .22, 12), '#141517'), wx, .34, wz, Math.PI / 2)); for (const b of bits) { b.rotateY(ry); b.translate(x, y, z); pr.push(b); } };
    [[-15, -92, .3, '#eceae2', 1], [-9, -99, .5, '#1d2024', 0], [-3, -95, .4, '#d9d6cc', 0], [3, -100, .55, '#26303a', 0], [9, -96, .35, '#8e1f1a', 0], [15, -101, .6, '#17191c', 0], [20, -94, -.2, '#eceae2', 1], [24, -104, .5, '#4a5a66', 0], [-20, -101, .2, '#23272b', 0]].forEach(q => car(...q));
    { const tops = [84, 112, 140, 168, 196, 226, 258].map((r, i) => { const x = 26 * Math.sin(r * .006) + r * .10 - 17 - (i % 2) * 1.5, z = -r, y = landH(x, z), le = (hash(i, 31) - .5) * .9, a = new V3(x, y - .5, z), b = new V3(x + le, y + 9.2, z + le * .5); pr.push(rod(a, b, .15, '#6b5a47', 7), rod(new V3(b.x - .8, b.y - .5, b.z), new V3(b.x + .8, b.y - .5, b.z), .055, '#5c4d3d', 4)); return b; });
      for (let i = 0; i + 1 < tops.length; i++) for (const o of [-.7, .7]) { const a = tops[i], b = tops[i + 1]; let q = null; for (let k = 0; k <= 9; k++) { const t = k / 9, n = new V3(Wave.lerp(a.x, b.x, t) + o, Wave.lerp(a.y, b.y, t) - .45 - 4 * t * (1 - t) * 1.1, Wave.lerp(a.z, b.z, t)); if (q) pr.push(rod(q, n, .028, '#23211f', 3)); q = n; } } }
    { const m2 = new T.Mesh(merge(pr), mk({ gloss: .18 })); m2.frustumCulled = false; g.add(m2); }
    g.userData = { flashes: new Float32Array(fl), lamp: new V3(FORT.x + (lx - .6 - FORT.x) * FS, FORT.y + (ly + 7.3 - FORT.y) * FS, FORT.z + (lz - FORT.z) * FS), crowd: cr }; return g;
  }
  function gulls(count) {
    const w = new T.BufferGeometry(); w.setAttribute('position', new T.Float32BufferAttribute([0, 0, .12, 0, 0, -.14, .55, 0, .02, .55, 0, .02, 0, 0, -.14, 1.1, 0, -.18], 3)); w.computeVertexNormals(); paint(w, '#e9ecec');
    const L2 = w.clone().scale(-1, 1, 1), b = at(paint(new T.SphereGeometry(1, 8, 6), '#f4f5f4'), 0, 0, 0, 0, 0, 0, [.09, .08, .32]);
    const g = new T.Group(); for (let i = 0; i < count; i++) { const q = new T.Group(), mt = mk({ gloss: 0 }); mt.side = T.DoubleSide; const l = new T.Mesh(w, mt), r = new T.Mesh(L2, mt); q.add(l, r, new T.Mesh(b, mt)); q.userData = { l, r, p: hash(i, 21) * 6.28, r0: 14 + hash(i, 22) * 26, h: 16 + hash(i, 23) * 24, s: .35 + hash(i, 24) * .3 }; g.add(q); } return g;
  }
  return { setMaterial, manta, rider, poseRider, board, foil, jetski, headland, gulls, landH, FORT, col, paint, merge, at };
})();
