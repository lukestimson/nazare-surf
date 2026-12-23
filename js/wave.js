/* The wave. One cross-section table drives both the GPU mesh and the physics,
   so the surfer always rides exactly the water you see.
   Frame: x runs along the crest (surfer travels +x), +z is out to sea, the wave
   face looks toward -z (shore). The frame travels with the wave.
   q: 0 far behind the crest, .56 top of the face, .86 trough, 1 flat water ahead.
   b: 0 unbroken shoulder, ~.45 lip starts to throw, 1 lip lands, 2 rolling whitewater. */
const Wave = (() => {
  const NQ = 256, NB = 128, H = 30;
  const QF = .56, QT = .86;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const sst = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  const pos = new Float32Array(NQ * NB * 4);   // d, y, arc, thin
  const nor = new Float32Array(NQ * NB * 4);   // nd, ny, foam, ao

  let BK = 170, D1 = 150;   // every cross section spans the same length, so waves can be laid one behind another. Shorter means a tighter set
  const U = 9.4, W0 = 1.4, G = 9.8, TL = 2.62;
  function tubeProfile(b) {
    const st = sst(0, .46, b), hol = Math.pow(st, 1.35);
    const F = lerp(74, 27, st), Td = 3.2 * st, Lb = lerp(74, 58, st);
    const T = TL * clamp((b - .42) / .58, 0, 1), k = sst(.42, .58, b);
    const back = d => H * Math.exp(-Math.pow(Math.max(-d, 0) / Lb, 1.7)) * sst(-BK, -BK + 50, d);
    const face = p => {
      const th = p * Math.PI / 2;
      return [lerp(F * p, F * (1 - Math.cos(th)), hol),
        lerp(lerp(-Td, H, .5 + .5 * Math.cos(Math.PI * p)), -Td + (H + Td) * (1 - Math.sin(th)), hol)];
    };
    const pts = [], thin = [], foam = [], ao = [];
    const thick = t => (5.2 - 1.55 * t) * Math.sqrt(Math.max(0, 1 - Math.pow(t / Math.max(T, .001), 8)));
    const cover = sst(.5, 1, b);
    for (let i = 0; i < NQ; i++) {
      const q = i / (NQ - 1); let p, tn = 0, fo = 0, a = 1;
      if (q < .16) { const u = q / .16, d = -BK + (BK - 6) * (1 - Math.pow(1 - u, 1.25)); p = [d, back(d)]; tn = .10 * sst(.7, 1, u); }
      else if (q < QT) {
        const u = clamp((q - .16) / .4, 0, 1);
        let base;
        if (q < .24) { const v = (q - .16) / .08, d = -6 + 6 * v; base = [d, back(d)]; }
        else base = face(q < QF ? .1 * (q - .24) / .32 : .1 + .9 * (q - QF) / .3);
        p = base;
        tn = .62 * Math.pow(clamp(base[1] / H, 0, 1), 4.2) * (.35 + .65 * st);
        if (q >= .24 && q < QF && k > 0) {
          const outer = q < .42, t = outer ? T * (q - .24) / .18 : T * (1 - (q - .42) / .14);
          let L = [U * t, H + W0 * t - .5 * G * t * t];
          if (!outer) { const vx = U, vy = W0 - G * t, m = Math.hypot(vx, vy), w = thick(t); L = [L[0] + vy / m * w, L[1] - vx / m * w]; }
          L[1] = Math.max(L[1], -Td);
          p = [lerp(base[0], L[0], k), lerp(base[1], L[1], k)];
          const r = T > 0 ? t / T : 0;
          tn = lerp(tn, .5 + .5 * clamp(t / 1.6, 0, 1), k);
          fo = k * (sst(.55, 1, r) * .72 + .16);
          if (!outer) a = 1 - .55 * cover * (1 - r * .7);
        } else if (q >= QF) a = 1 - .62 * cover * sst(0, .35, (q - QF) / .3 + .15) * sst(1.08, .72, (q - QF) / .3);
        if (q < .24) fo = k * .22 * u;
      } else { const u = (q - QT) / .14, d = F + (D1 - F) * Math.pow(u, 1.25); p = [d, -Td * Math.exp(-(d - F) / 24) * sst(D1, D1 - 30, d)]; }
      pts.push(p); thin.push(tn); foam.push(fo); ao.push(a);
    }
    return { pts, thin, foam, ao };
  }
  function pileProfile(e) {
    const hp = H * (e < .28 ? .86 - .2 * e : lerp(.8, .4, sst(.28, 1, e)));
    const Fp = 27 + 15 * Math.pow(e, .8), pts = [], thin = [], foam = [], ao = [];
    for (let i = 0; i < NQ; i++) {
      const q = i / (NQ - 1); let p, fo = 1, tn = .1;
      if (q < .16) { const u = q / .16, d = -BK + (BK - 6) * (1 - Math.pow(1 - u, 1.25)); p = [d, hp * Math.exp(-Math.pow(-d / 58, 1.5)) * sst(-BK, -BK + 50, d)]; fo = .55 + .45 * u; }
      else if (q < QT) { const f = (q - .16) / .7 * Math.PI / 2; p = [-6 + (Fp + 6) * Math.sin(f), hp * Math.pow(Math.cos(f), .72)]; }
      else { const u = (q - QT) / .14; p = [Fp + (D1 - Fp) * Math.pow(u, 1.25), 0]; fo = Math.exp(-u * 5) * .95; }
      pts.push(p); thin.push(tn); foam.push(fo); ao.push(q < QT ? 1 - .35 * sst(.6, .86, q) : 1);
    }
    return { pts, thin, foam, ao };
  }
  const FW = 256, D0 = -90, DW = 200, foamT = new Float32Array(FW * NB * 4);
  let ARC = 0;
  function build(bk, fr) {
  BK = bk; D1 = fr;
  const tube1 = tubeProfile(1);
  for (let j = 0; j < NB; j++) {
    const b = j / (NB - 1) * 2; let P;
    if (b <= 1) P = tubeProfile(b);
    else {
      const e = b - 1, w = sst(0, .2, e), B = pileProfile(e);
      P = { pts: B.pts.map((p, i) => [lerp(tube1.pts[i][0], p[0], w), lerp(tube1.pts[i][1], p[1], w)]),
        thin: B.thin.map((v, i) => lerp(tube1.thin[i], v, w)), foam: B.foam.map((v, i) => lerp(tube1.foam[i], v, sst(0, .1, e))),
        ao: B.ao.map((v, i) => lerp(tube1.ao[i], v, w)) };
    }
    let a = P.pts;
    for (let k = 0; k < 5; k++) a = a.map((p, i) => i && i < NQ - 1 ? [(a[i - 1][0] + 2 * p[0] + a[i + 1][0]) / 4, (a[i - 1][1] + 2 * p[1] + a[i + 1][1]) / 4] : p);
    for (const key of ['foam', 'ao', 'thin']) for (let k = 0; k < 4; k++) { const s = P[key]; P[key] = s.map((v, i) => i && i < NQ - 1 ? (s[i - 1] + 2 * v + s[i + 1]) / 4 : v); }
    const arc = new Float32Array(NQ), i0 = Math.round(QT * (NQ - 1));
    for (let i = i0 - 1; i >= 0; i--) arc[i] = arc[i + 1] + Math.hypot(a[i][0] - a[i + 1][0], a[i][1] - a[i + 1][1]);
    for (let i = i0 + 1; i < NQ; i++) arc[i] = arc[i - 1] - Math.hypot(a[i][0] - a[i - 1][0], a[i][1] - a[i - 1][1]);
    for (let i = 0; i < NQ; i++) {
      let r = 1, dx, dy, m;
      do { const p = a[Math.max(0, i - r)], n = a[Math.min(NQ - 1, i + r)]; dx = n[0] - p[0]; dy = n[1] - p[1]; m = Math.hypot(dx, dy); r++; } while (m < .05 && r < 6);
      const o = (j * NQ + i) * 4;
      pos[o] = a[i][0]; pos[o + 1] = a[i][1]; pos[o + 2] = arc[i]; pos[o + 3] = P.thin[i];
      nor[o] = -dy / m; nor[o + 1] = dx / m; nor[o + 2] = P.foam[i]; nor[o + 3] = P.ao[i];
    }
  }

  /* Broken water, as a height field over (d, b). The jet lands ahead of the face, punches up a second crest that can
     stand nearly as tall as the wave, then both collapse into a roller that spreads and decays.
     r: height, g: how much foam is there, b: distance along the surface from the crest, a: size of the billows */
  for (let j = 0; j < NB; j++) {
    const b = j / (NB - 1) * 2, e = Math.max(0, b - 1), ds = -80 * Math.log(1 - Math.min(e, .9995)), tau = ds / 15, hs = [];
    const Fp = e > 0 ? 27 + 15 * Math.pow(e, .8) : 26, up = Math.max(0, 28 * tau - 5.8 * tau * tau) * (b >= 1 ? 1 : 0), cS = 25 + 5.5 * tau, wS = 4.5 + 4.2 * tau;
    for (let i = 0; i < FW; i++) {
      const d = D0 + DW * i / (FW - 1); let y = -4;
      for (let k = 1; k < NQ; k++) { const o = (j * NQ + k) * 4, a0 = pos[o - 4], a1 = pos[o]; if ((a0 - d) * (a1 - d) <= 0 && a0 !== a1) y = Math.max(y, pos[o - 3] + (pos[o + 1] - pos[o - 3]) * (d - a0) / (a1 - a0)); }
      const g = up * Math.exp(-Math.pow((d - cS) / wS, 2)), m = Math.max(y, g), n = Math.min(y, g); hs.push(m + 2.2 * Math.exp(-Math.abs(m - n) / 3) * (g > 1 ? 1 : 0));
    }
    const ic = Math.round((-3 - D0) / DW * (FW - 1)), sg = new Float32Array(FW), dx = DW / (FW - 1); for (let i = ic + 1; i < FW; i++) sg[i] = sg[i - 1] + Math.hypot(dx, hs[i] - hs[i - 1]); for (let i = ic - 1; i >= 0; i--) sg[i] = sg[i + 1] - Math.hypot(dx, hs[i] - hs[i + 1]);
    for (let i = 0; i < FW; i++) {
      const d = D0 + DW * i / (FW - 1), o = (j * FW + i) * 4, toe = Math.max(Fp, cS + wS * 1.1 * sst(.2, .8, tau) * sst(6, 2.5, tau)), hit = sst(9, 4, Math.abs(d - 25)) * sst(.965, 1.0, b);
      const on = Math.max(hit, sst(.95, 1.0, b) * sst(-14 - 60 * sst(.05, .8, e), -4 - 6 * e, d)) * sst(toe + 9, toe + 1, d);
      // before it lands, the lip turns to foam from the falling edge back
      const dl = 9.4 * 2.62 * clamp((b - .42) / .58, 0, 1), lip = b > .5 && b < 1.12 ? sst(.10, .62, (b - .66) / .34 - .62 * (1 - clamp((d + 5) / Math.max(4, dl + 5), 0, 1))) * sst(-9, -3, d) * sst(dl + .4, dl - 2.2, d) * sst(1.12, 1.02, b) : 0;
      foamT[o] = hs[i]; foamT[o + 1] = Math.max(on * (1 - .50 * sst(.45, 1, e)), lip * .92); foamT[o + 2] = sg[i];
      foamT[o + 3] = on * (1.1 + 2.7 * sst(1, 1.10, b) - 1.7 * sst(.35, 1, e)) * (.45 + .55 * sst(-16, 4, d)) + 3.1 * up / 28 * Math.exp(-Math.pow((d - cS) / wS, 2)); foamT[o + 3] = Math.max(foamT[o + 3], lip * 1.5);
    }
  }

  ARC = sampleArc(0, REF) - sampleArc(1, REF);
  }

  /* Live state shared with the shaders */
  /* The wave is an A-frame: it breaks from a peak and peels both ways. xc is the break point on the
     side being ridden, xl the one running away from you. dir is -1 when the ride goes left: the game
     always simulates a ride toward +x and the picture is mirrored, so world X is dir * x. */
  const S = { chop: 1, sea: 1, zo: 0, mo: 0, wide: 0, xc: 0, xl: -900, dir: 1, grow: 1, scale: 1, flow: 0, t: 0, sect: 1 };
  const FLOW = 8.5;   // m/s, how fast water is drawn up the face

  const SECT = [[.0213, 1.3, .5], [.0471, .7, .32], [.0109, 0, .55]];
  const sect = x => { let v = 0; for (const c of SECT) v += Math.sin(x * c[0] + c[1]) * c[2]; return v; };
  const RP = 12, sOf = x => { const d = x - (S.xc + S.xl) / 2; return Math.sqrt(d * d + RP * RP) - (S.xc - S.xl) / 2 + S.sect * 7 * sect(x * S.dir + S.mo * .31); };
  const bOf = s => s > 20 ? .45 * Math.exp(-(s - 20) / 58) : s > -24 ? .45 + (20 - s) * .0125 : 1 + (1 - Math.exp((s + 24) / 80));
  const amp = (s, x) => lerp(1, .36, S.wide ? sst(130, 760, s) : sst(42, 300, s)) * S.grow * (1 + .045 * sect((x * S.dir + S.mo * .31) * 1.7) + .022 * Math.sin((x * S.dir + S.mo * .31) * .118 + 1.1) + .013 * Math.sin((x * S.dir + S.mo * .31) * .241 + 4.));

  /* chop: [kx, km, amplitude, phase, speed] in (x, material arc) space */
  const CHOP = [[.11, .19, .36, 0, -1.47], [-.21, .13, .25, 2.1, -1.55], [.31, .37, .15, 4.4, -2.18], [-.47, .29, .10, 1.2, 2.33], [.19, -.61, .08, 3.3, -2.50], [.83, .53, .045, 5.2, -3.11]]   /* speeds obey deep water dispersion */;
  const chop = (x, m) => { let v = 0; x *= S.dir; for (const c of CHOP) v += c[2] * Math.sin(c[0] * x + c[1] * m + c[3] + c[4] * S.t); return v * S.chop; };

  /* open water beyond the trough and behind the crest: [kx, km, amplitude, phase] */
  const SEA = [[.052, .071, .62, .4], [-.083, .110, .46, 2.2], [.150, .128, .34, 4.1], [-.06, .268, .24, 1.3], [.31, .21, .17, 5.5], [-.38, .33, .12, 3.1]].map(w => [...w, Math.sqrt(9.81 * Math.hypot(w[0], w[1]))]);
  const seaMask = q => Math.max(sst(.915, .975, q), 1 - sst(.03, .12, q));
  const sea = (x, m) => { let v = 0; x *= S.dir; for (const c of SEA) v += c[2] * (1.6 * Math.exp(Math.sin(c[0] * x + c[1] * m + c[3] - c[4] * S.t) - 1) - .9); return v * S.sea; };
  /* The painted-on coordinate runs continuously from one wave to the next: both ends of a section use one reference row */
  const REF = .3, refArc = q => sampleArc(q, REF);
  function sampleArc(q, b) { const fq = clamp(q, 0, 1) * (NQ - 1), j = Math.round(b / 2 * (NB - 1)), i = Math.min(NQ - 2, fq | 0), u = fq - i, o = (j * NQ + i) * 4 + 2; return pos[o] * (1 - u) + pos[o + 4] * u; }
  const arcMix = q => Math.max(1 - sst(.02, .20, q), sst(.90, .99, q));

  const T = new Float32Array(8);
  function sample(q, b) {
    const fq = clamp(q, 0, 1) * (NQ - 1), fb = clamp(b / 2, 0, 1) * (NB - 1);
    const i = Math.min(NQ - 2, fq | 0), j = Math.min(NB - 2, fb | 0), u = fq - i, v = fb - j;
    const o = (j * NQ + i) * 4, w0 = (1 - u) * (1 - v), w1 = u * (1 - v), w2 = (1 - u) * v, w3 = u * v, r = NQ * 4;
    for (let k = 0; k < 4; k++) {
      T[k] = pos[o + k] * w0 + pos[o + 4 + k] * w1 + pos[o + r + k] * w2 + pos[o + r + 4 + k] * w3;
      T[4 + k] = nor[o + k] * w0 + nor[o + 4 + k] * w1 + nor[o + r + k] * w2 + nor[o + r + 4 + k] * w3;
    }
    return T;
  }
  function point(x, q, out) {
    const s = sOf(x), b = bOf(s), t = sample(q, b);
    out.x = x; out.y = t[1] * amp(s, x) * S.scale; out.z = -t[0] * S.scale + S.zo; return out;
  }
  /* Full local frame at a point on the water */
  const A = { x: 0, y: 0, z: 0 }, B = { x: 0, y: 0, z: 0 };
  function frame(x, q, F) {
    const s = sOf(x), b = bOf(s), k = S.scale, am = amp(s, x) * k;
    const e = 1.2; point(x + e, q, A); point(x - e, q, B);
    let tx = 1, ty = (A.y - B.y) / (2 * e), tz = (A.z - B.z) / (2 * e);
    const t = sample(q, b);
    F.s = s; F.b = b; { const w = arcMix(q); F.arc = (w > 0 ? lerp(t[2], refArc(q), w) : t[2]) * k + S.mo; } F.foam = t[6];
    let dy = -t[4] * am, dz = -t[5] * k, m = Math.hypot(dy, dz); dy /= m; dz /= m;      // down-face tangent
    F.dx = 0; F.dy = dy; F.dz = dz;
    let nx = ty * dz - tz * dy, ny = -tx * dz, nz = tx * dy; m = Math.hypot(nx, ny, nz); nx /= m; ny /= m; nz /= m;
    F.nx = nx; F.ny = ny; F.nz = nz;
    m = Math.hypot(tx, ty, tz); F.tx = tx / m; F.ty = ty / m; F.tz = tz / m;
    const sm = seaMask(q), M = F.arc - S.flow, c = chop(x, M) * (q > .957 ? 1 : chopMask(q, b)) + (sm > 0 ? sea(x, M) * sm : 0);
    F.x = x + nx * c; F.y = t[1] * am + ny * c; F.z = -t[0] * k + nz * c + S.zo; F.chop = c;
    F.h = t[1] * am;
    const q1 = Math.min(1, q + .004), q0 = Math.max(0, q - .004), a1 = sample(q1, b)[2], a0 = sample(q0, b)[2];
    F.dsdq = Math.max(8, (a0 - a1) * k / (q1 - q0));
    return F;
  }
  const chopMask = (q, b) => 1 - .75 * sst(.4, .6, b) * sst(.2, .28, q) * sst(.62, .52, q);
  /* Lip tip position for a given x */
  function lip(x, out) { return point(x, .42, out); }
  /* Height of the lowest water surface at (x,z), used to keep cameras dry */
  function heightAt(x, z) {
    const s = sOf(x), b = bOf(s), d = (S.zo - z) / S.scale, am = amp(s, x) * S.scale;
    if (d > D1 || d < -BK + 5) return 0;
    let py = 0, pd = 1e9;
    for (let q = 1; q > 0; q -= .008) { const t = sample(q, b), cd = t[0], cy = t[1]; if (cd <= d) { const u = pd > 1e8 ? 0 : (pd - d) / Math.max(.001, pd - cd); return lerp(py, cy, u) * am; } pd = cd; py = cy; }
    return 0;
  }
  /* Closest point on the water to (x,y,z). F.sd is the signed distance, negative under water. */
  function nearest(x, y, z, F) {
    const s = sOf(x), b = bOf(s), k = S.scale, am = amp(s, x) * k, d = S.zo - z; let bd = 1e12, bq = 1, cross = 0, pd = 0, py = 0;
    for (let i = 0; i <= 220; i++) { const t = sample(i / 220, b), cd = t[0] * k, cy = t[1] * am, e = (cd - d) * (cd - d) + (cy - y) * (cy - y); if (e < bd) { bd = e; bq = i / 220; }
      if (i && (pd - d) * (cd - d) <= 0 && pd !== cd) { const yy = py + (cy - py) * (d - pd) / (cd - pd); if (yy > y) cross++; } pd = cd; py = cy; }
    if (d > pd || d < (2 - BK) * k) { cross = y < 0 ? 1 : 0; bd = Math.min(bd, y * y); }
    const q0 = bq; for (let i = -5; i <= 5; i++) { const q = clamp(q0 + i / 1300, 0, 1), t = sample(q, b), a = t[0] * k - d, c = t[1] * am - y, e = a * a + c * c; if (e < bd) { bd = e; bq = q; } }
    frame(x, bq, F); F.near = Math.sqrt(bd); const e = F.nx * (x - F.x) + F.ny * (y - F.y) + F.nz * (z - F.z);
    F.sd = F.near < 1.2 ? e : (cross & 1 ? -1 : 1) * F.near; return F;
  }
  build(170, 150);
  return { build, SEA, REF, get PER() { return BK + D1; }, get ARC() { return ARC; }, get BK() { return BK; }, get FR() { return D1; }, foamT, FW, nearest, NQ, NB, H, QF, QT, FLOW, pos, nor, S, SECT, CHOP, sect, sOf, bOf, amp, chop, sample, point, frame, lip, heightAt, clamp, lerp, sst };
})();
