(() => {
'use strict';
const T = THREE, V3 = T.Vector3, W = Wave, WS = W.S, { clamp, lerp, sst } = W, $ = id => document.getElementById(id);
const fail = m => { $('loadT').textContent = m; $('bar').hidden = true; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const Q = new URLSearchParams(location.search), testing = Q.has('test'), lo = testing && !Q.has('hq');

/* ---------- saved choices ---------- */
const KEY = 'nazare-v1';
let save = { size: 2, light: 0, mode: 0, board: 0, qual: 0, cam: 0, best: {}, sound: true, rides: 0 };
try { save = Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };

/* ---------- choices ---------- */
const SIZES = [{ n: '60 ft', ft: 60, k: .6, vp: 15, up: 4 }, { n: '80 ft', ft: 80, k: .8, vp: 16.2, up: 6 }, { n: '100 ft', ft: 100, k: 1, vp: 17.4, up: 8.6 }];
const c3 = (r, g, b) => new V3(r, g, b);
const LIGHTS = [
  { n: 'Afternoon', sun: [.42, .50, .86], sunC: c3(12, 9.9, 7.1), zen: c3(.020, .125, .35), hor: c3(.36, .53, .70), amb: c3(.40, .54, .72), cloud: .16, haze: .00013, glow: 1.25, deep: c3(.004, .030, .066), scat: c3(.012, .335, .315), exp: 1.0, night: 0, sat: 1.12, grade: c3(.88, .98, 1.07) },
  { n: 'Sunset', sun: [.50, .135, .86], sunC: c3(13, 6.2, 2.5), zen: c3(.085, .15, .36), hor: c3(.98, .56, .34), amb: c3(.38, .36, .46), cloud: .30, haze: .00020, glow: 1.5, deep: c3(.006, .030, .058), scat: c3(.022, .42, .38), exp: 1.12, night: 0, sat: 1.12, grade: c3(.94, .94, 1.08) },
  { n: 'Storm', sun: [.10, .62, .78], sunC: c3(2.7, 2.8, 2.9), zen: c3(.20, .26, .32), hor: c3(.47, .53, .56), amb: c3(.42, .49, .54), cloud: .95, haze: .00042, glow: .5, deep: c3(.006, .028, .036), scat: c3(.020, .27, .25), exp: 1.0, night: 0, sat: .86, grade: c3(.92, 1, 1.05) },
  { n: 'Full moon', sun: [.40, .55, .80], sunC: c3(1.15, 1.35, 1.75), zen: c3(.006, .014, .040), hor: c3(.035, .062, .105), amb: c3(.034, .055, .095), cloud: .35, haze: .00018, glow: 1.1, deep: c3(.004, .024, .050), scat: c3(.010, .36, .42), exp: 2.5, night: 1, sat: .95, grade: c3(.82, .95, 1.18) }];
const BOARDS = [['#f4f5f2', '#d9301f', '#d9301f', '#d9301f'], ['#f6d23a', '#1a1d20', '#14181c', '#f6d23a'], ['#19a08f', '#f5f5f0', '#f5f5f0', '#19c7b0'], ['#1c2024', '#e9672a', '#e9672a', '#e9672a']];
const QUAL = ['Auto', 'Fast', 'Native', 'Ultra'], MODES = ['To the lighthouse', 'Endless'], CAMS = ['Chase', 'Wide', 'Lighthouse', 'Helmet', 'In the water'], KIND = [0, 1, 2, 3, 6];
const RIDE = 70;

/* ---------- renderer ---------- */
const canvas = $('gl'); let R;
try {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  if (!gl) throw 0; R = new T.WebGLRenderer({ canvas, context: gl, antialias: false });
} catch (e) { return fail('This game needs WebGL 2. Try a current version of Chrome, Edge, Safari or Firefox with graphics acceleration turned on.'); }
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); $('load').classList.add('on'); fail('The graphics driver reset. Reload the page to paddle back out.'); });
R.outputColorSpace = T.LinearSRGBColorSpace; R.toneMapping = T.NoToneMapping; R.autoClear = false; R.sortObjects = true;
const gl = R.getContext(), HF = T.HalfFloatType; gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear');
const maxAni = R.capabilities.getMaxAnisotropy();

/* ---------- shared uniforms ---------- */
const TRAIL = 176;
const U = { uSun: { value: c3(0, 1, 0) }, uSunCol: { value: c3(1, 1, 1) }, uZen: { value: c3(0, 0, 0) }, uHor: { value: c3(0, 0, 0) }, uAmb: { value: c3(0, 0, 0) }, uTime: { value: 0 }, uCloud: { value: 0 }, uHaze: { value: 0 }, uGlow: { value: 1 }, uNight: { value: 0 },
  uFoam: { value: null }, uNrm: { value: null }, uTab: { value: null }, uFT: { value: null }, uTabN: { value: null }, uEnv: { value: null }, uTrail: { value: null }, uVol: { value: null }, uXc: { value: 0 }, uXl: { value: -900 }, uDir: { value: 1 }, uUw: { value: 0 }, uWPl: { value: new T.Vector4(0, 1, 0, 0) }, uSunU: { value: c3(0, 1, 0) }, uLace: { value: 0 }, uLand: { value: new T.Vector2(1e4, 1e4) }, uInv: { value: new T.Matrix4() }, uGrow: { value: 1 }, uScale: { value: 1 }, uFlow: { value: 0 }, uSect: { value: 1 },
  uCam: { value: c3(0, 0, 0) }, uCx: { value: 0 }, uDeep: { value: c3(0, 0, 0) }, uScat: { value: c3(0, 0, 0) }, uScatS: { value: c3(0, 0, 0) }, uFocus: { value: new T.Vector4() }, uTrailSize: { value: TRAIL }, uRider: { value: new T.Vector4() }, uVp: { value: 17 }, uPeak: { value: 1 }, uRes: { value: new T.Vector2(1, 1) } };
const mat = (vs, fs, extra = {}, o = {}) => new T.ShaderMaterial(Object.assign({ vertexShader: vs, fragmentShader: fs, uniforms: Object.assign({}, U, extra) }, o));
const solid = o => mat(GL.solidV, GL.solidF, Object.assign({ uTint: { value: c3(1, 1, 1) }, uGloss: { value: o.gloss ?? .2 }, uRock: { value: o.rock || 0 }, uEmit: { value: o.emit || 0 }, uGhost: { value: o.ghost || 0 }, uAcc: { value: c3(1, 1, 1) } }, o.extra), Object.assign({ defines: o.defines || {} }, o.ghost ? { transparent: true, depthWrite: false, depthFunc: T.GreaterDepth, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor } : {}));
Models.setMaterial(solid);
const quadG = new T.PlaneGeometry(2, 2), quadS = new T.Scene(), quadM = new T.Mesh(quadG), quadC = new T.Camera(); quadM.frustumCulled = false; quadS.add(quadM);
const pass = (m, target, clear) => { quadM.material = m; R.setRenderTarget(target); if (clear) R.clear(); R.render(quadS, quadC); };
const rt = (w, h, o = {}) => new T.WebGLRenderTarget(w, h, Object.assign({ type: HF, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }, o));

/* ---------- scene ---------- */
const scene = new T.Scene(), cam = new T.PerspectiveCamera(66, 1, .25, 14000);
let foam, mist, nrmRT, nrmMat, ghostB, uwP, rays, mantas = [], water, sky, land, rider, board, rig, ski, rope, spray, drops, gulls, beam, flash, trailRT, trailS, trailC, trailMesh, fadeMat, envRT, main, bA, bB, bC, bD, mats = {};
const DROPS = 1500, dp = new Float32Array(DROPS * 4), da = new Float32Array(DROPS * 2), dv = new Float32Array(DROPS * 5); let di = 0;
const STAMPS = 24, stA = new Float32Array(STAMPS * 4);

function dataTex(a) { const t = new T.DataTexture(a, W.NQ, W.NB, T.RGBAFormat, T.FloatType); t.needsUpdate = true; return t; }
function buildVolume() {
  const N = 48, d = new Uint8Array(N * N * N * 4), h = (x, y, z, s) => { let n = (x * 374761393 + y * 668265263 + z * 2147483647 + s * 1274126177) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const cells = [4, 8, 16].map((c, s) => { const a = new Float32Array(c * c * c * 3); for (let i = 0; i < c * c * c; i++) for (let k = 0; k < 3; k++) a[i * 3 + k] = h(i, k, s, 7); return { c, a }; });
  const wor = (x, y, z, { c, a }) => { x *= c; y *= c; z *= c; const i = x | 0, j = y | 0, k = z | 0; let m = 9; for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) for (let r = -1; r < 2; r++) { const X = i + p, Y = j + q, Z = k + r, o = (((X + c) % c) + ((Y + c) % c) * c + ((Z + c) % c) * c * c) * 3, e = X + a[o] - x, f = Y + a[o + 1] - y, g = Z + a[o + 2] - z, D = e * e + f * f + g * g; if (D < m) m = D; } return 1 - Math.min(1, Math.sqrt(m)); };
  const val = (x, y, z, c, s) => { x *= c; y *= c; z *= c; const i = x | 0, j = y | 0, k = z | 0, f = t => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k), g = (a, b, e) => h((i + a) % c, (j + b) % c, (k + e) % c, s); return lerp(lerp(lerp(g(0, 0, 0), g(1, 0, 0), u), lerp(g(0, 1, 0), g(1, 1, 0), u), v), lerp(lerp(g(0, 0, 1), g(1, 0, 1), u), lerp(g(0, 1, 1), g(1, 1, 1), u), v), w); };
  let o = 0; for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x / N, Y = y / N, Z = z / N, a = wor(X, Y, Z, cells[0]), b = wor(X, Y, Z, cells[1]), c = wor(X, Y, Z, cells[2]), v = val(X, Y, Z, 4, 1) * .6 + val(X, Y, Z, 8, 2) * .4; d[o++] = 255 * clamp(a * .55 + b * .2 + v * .4 - .05, 0, 1); d[o++] = 255 * (b * .6 + c * .4); d[o++] = 0; d[o++] = 255; }
  const t = new T.Data3DTexture(d, N, N, N); t.format = T.RGBAFormat; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
function buildWater() {
  const xs = [], qs = []; let x = 0, d = .8; const half = []; while (x < 6500) { half.push(x); if (x > 100) d *= 1.075; x += d; }
  for (let i = half.length - 1; i > 0; i--) xs.push(-half[i]); xs.push(...half);
  for (let i = 120; i > 0; i--) qs.push(-i / 120); for (let i = 0; i < W.NQ; i++) qs.push(i / (W.NQ - 1)); for (let i = 1; i <= 170; i++) qs.push(1 + i / 170);
  const nx = xs.length, nq = qs.length, P = new Float32Array(nx * nq * 3), I = new Uint32Array((nx - 1) * (nq - 1) * 6); let o = 0;
  for (let j = 0; j < nq; j++) for (let i = 0; i < nx; i++) { P[o++] = xs[i]; P[o++] = qs[j]; P[o++] = 0; }
  o = 0; for (let j = 0; j < nq - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, e = c + 1; I[o++] = a; I[o++] = b; I[o++] = c; I[o++] = b; I[o++] = e; I[o++] = c; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setIndex(new T.BufferAttribute(I, 1)); return g;
}
function inst(n, attrs) { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (const k in attrs) g.setAttribute(k, attrs[k]); g.instanceCount = n; return g; }
const premul = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };

function buildScene(step) {
  U.uTab.value = dataTex(W.pos); U.uTabN.value = dataTex(W.nor);
  const gen = (fs, n, type) => { const r = rt(n, n, { type, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, anisotropy: Math.min(8, maxAni) }); pass(new T.ShaderMaterial({ vertexShader: GL.quadV, fragmentShader: fs }), r); return r.texture; };
  U.uFoam.value = gen(GL.foamGen, 1024, T.UnsignedByteType);
  nrmRT = rt(256, 256, { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, anisotropy: Math.min(8, maxAni) }); nrmMat = new T.ShaderMaterial({ vertexShader: GL.quadV, fragmentShader: GL.nrmGen, uniforms: { uTime: U.uTime }, depthTest: false, depthWrite: false }); U.uNrm.value = nrmRT.texture;
  { const h = new Uint16Array(W.foamT.length); for (let i = 0; i < h.length; i++) h[i] = T.DataUtils.toHalfFloat(W.foamT[i]); const t = new T.DataTexture(h, W.FW, W.NB, T.RGBAFormat, HF); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; U.uFT.value = t; }
  sky = new T.Mesh(quadG, mat(GL.skyV, GL.skyF, {}, { depthWrite: false, depthFunc: T.LessEqualDepth })); sky.frustumCulled = false; sky.renderOrder = 5; scene.add(sky);
  water = new T.Mesh(buildWater(), mat(GL.waterV, GL.waterF, {}, { side: T.DoubleSide })); water.frustumCulled = false; water.renderOrder = 1; scene.add(water);
  { // broken water volume, and the sheets of mist off the lip
    const grid = (nx, ny, fx, fy) => { const P = [], I = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) P.push(fx(i / nx), fy(j / ny), 0); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, e = c + 1; I.push(a, b, c, b, e, c); } return [P, I]; };
    const [fp, fi] = grid(230, 74, u => { const v = u * 2 - 1; return 330 * Math.sign(v) * Math.pow(Math.abs(v), 1.25); }, v => -78 + 168 * v), fg = new T.BufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute(fp, 3)); fg.setIndex(fi);
    foam = new T.Mesh(fg, mat(GL.foamV, GL.foamF, {}, Object.assign({ side: T.DoubleSide, defines: { STEPS: lo ? 26 : 44 } }, premul))); foam.frustumCulled = false; foam.renderOrder = 6.5; scene.add(foam);
    const [mp, mi] = grid(170, 22, u => u, v => Math.pow(v, 1.3)), mg = new T.InstancedBufferGeometry(), NL = 9, la = []; mg.setAttribute('position', new T.Float32BufferAttribute(mp, 3)); mg.setIndex(mi); for (const s of [-1, 1]) for (let i = 0; i < NL; i++) la.push(i / (NL - 1), s); mg.setAttribute('lay', new T.InstancedBufferAttribute(new Float32Array(la), 2)); mg.instanceCount = NL * 2;
    mist = new T.Mesh(mg, mat(GL.mistV, GL.mistF, {}, Object.assign({ side: T.DoubleSide }, premul))); mist.frustumCulled = false; mist.renderOrder = 6.8; scene.add(mist);
  }
  land = Models.headland(); scene.add(land);
  rig = new T.Group(); scene.add(rig); setBoard(save.board);
  ski = Models.jetski(); scene.add(ski); rope = new T.Mesh(Models.paint(new T.CylinderGeometry(.025, .025, 1, 6), '#f2d64a'), solid({ gloss: .2 })); rope.frustumCulled = false; scene.add(rope);
  gulls = Models.gulls(9); scene.add(gulls);
  const NS = 4600, sd = new Float32Array(NS * 4), kd = new Float32Array(NS); let s = 1; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < NS; i++) { for (let k = 0; k < 4; k++) sd[i * 4 + k] = rn(); kd[i] = i < 1900 ? 0 : i < 3300 ? 1 : 2; }
  spray = new T.Mesh(inst(NS, { seed: new T.InstancedBufferAttribute(sd, 4), kind: new T.InstancedBufferAttribute(kd, 1) }), mat(GL.sprayV, GL.sprayF, {}, premul)); spray.frustumCulled = false; spray.renderOrder = 7; scene.add(spray);
  drops = new T.Mesh(inst(DROPS, { ip: new T.InstancedBufferAttribute(dp, 4).setUsage(T.DynamicDrawUsage), ia: new T.InstancedBufferAttribute(da, 2).setUsage(T.DynamicDrawUsage) }), mat(GL.dropV, GL.sprayF, {}, premul)); drops.frustumCulled = false; drops.renderOrder = 8; scene.add(drops);
  const add = { transparent: true, depthWrite: false, blending: T.AdditiveBlending };
  // the world under the surface
  const NU = 3400, us = new Float32Array(NU * 4), uk = new Float32Array(NU); for (let i = 0; i < NU; i++) { for (let k = 0; k < 4; k++) us[i * 4 + k] = rn(); uk[i] = i < 420 ? 2 : i < 1500 ? 0 : 1; }
  uwP = new T.Mesh(inst(NU, { seed: new T.InstancedBufferAttribute(us, 4), kind: new T.InstancedBufferAttribute(uk, 1) }), mat(GL.uwV, GL.uwF, {}, premul)); uwP.frustumCulled = false; uwP.renderOrder = 10; uwP.visible = false; scene.add(uwP);
  rays = new T.Mesh(quadG, mat(GL.skyV, GL.raysF, {}, Object.assign({ depthTest: false }, add))); rays.frustumCulled = false; rays.renderOrder = 9; rays.visible = false; scene.add(rays);
  const mg = Models.manta(); for (let i = 0; i < 3; i++) { const g = new T.Group(), ex = { uFlap: { value: 0 } }, a = new T.Mesh(mg, solid({ gloss: .25, defines: { MANTA: 1 }, extra: ex })), b = new T.Mesh(mg, solid({ gloss: .25, defines: { MANTA: 1, GHOST: 1 }, extra: ex, ghost: 2 })); a.frustumCulled = b.frustumCulled = false; b.renderOrder = 6; a.material.side = T.DoubleSide; g.add(a, b); g.visible = false; g.userData = { flap: ex.uFlap }; scene.add(g); mantas.push(g); }
  const fl = land.userData.flashes; flash = new T.Mesh(inst(fl.length / 4, { fl: new T.InstancedBufferAttribute(fl, 4) }), new T.ShaderMaterial(Object.assign({ vertexShader: GL.flashV, fragmentShader: GL.flat, uniforms: { uTime: U.uTime, uFl: { value: 1 }, uFlC: { value: c3(6, 7, 8) } } }, add))); flash.frustumCulled = false; flash.renderOrder = 9; land.add(flash);
  const cone = new T.ConeGeometry(26, 700, 24, 1, true); cone.translate(0, -350, 0); cone.rotateX(-Math.PI / 2);
  beam = new T.Mesh(cone, new T.ShaderMaterial(Object.assign({ side: T.DoubleSide, vertexShader: 'varying float vZ; void main(){ vZ=length(position)/700.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float vZ; void main(){ gl_FragColor=vec4(vec3(1.,.82,.5)*.055*pow(1.-min(vZ,1.),2.),1.); }' }, add))); beam.frustumCulled = false; beam.renderOrder = 9; beam.position.copy(land.userData.lamp); land.add(beam);
  // foam memory
  trailRT = rt(1536, 1536, { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, anisotropy: Math.min(4, maxAni) }); U.uTrail.value = trailRT.texture;
  trailS = new T.Scene(); trailC = new T.Camera(); trailMesh = new T.Mesh(inst(STAMPS, { st: new T.InstancedBufferAttribute(stA, 4).setUsage(T.DynamicDrawUsage) }), new T.ShaderMaterial({ vertexShader: GL.trailV, fragmentShader: GL.trailF, uniforms: { uTrailSize: U.uTrailSize }, transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendEquation: T.MaxEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor })); trailMesh.frustumCulled = false; trailS.add(trailMesh);
  fadeMat = new T.ShaderMaterial({ vertexShader: GL.quadV, fragmentShader: 'uniform float k; void main(){ gl_FragColor=vec4(k); }', uniforms: { k: { value: 1 } }, transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.ZeroFactor, blendDst: T.SrcAlphaFactor });
  R.setRenderTarget(trailRT); R.setClearColor(0, 0); R.clear();
  const pm = (fs, u) => new T.ShaderMaterial({ vertexShader: GL.quadV, fragmentShader: fs, uniforms: Object.assign({ tA: { value: null }, uPx: { value: new T.Vector2() } }, u), depthTest: false, depthWrite: false });
  mats.bright = pm(GL.bright, {}); mats.blur = pm(GL.blur, { uDir: { value: new T.Vector2() } });
  mats.final = pm(GL.final, { tB: { value: null }, tC: { value: null }, uFoam: U.uFoam, uTime: U.uTime, uWet: { value: 0 }, uVig: { value: .34 }, uExp: { value: 1 }, uWhite: { value: 0 }, uAsp: { value: 1 }, uSpeed: { value: 0 }, uSat: { value: 1 }, uGrade: { value: c3(1, 1, 1) }, uSunS: { value: new T.Vector2() }, uFlare: { value: 0 }, uInv: U.uInv, uWPl: U.uWPl, uCam: U.uCam, uUw: U.uUw, uFlip: { value: 0 } });
  mats.env = mat(GL.quadV, GL.envF, { uSun: { value: sunW }, uSunCol: { value: sunCW }, uDir: { value: 1 }, uUw: { value: 0 } });
}
const sunW = c3(0, 1, 0), sunCW = c3(1, 1, 1);
function setBoard(i) {
  const b = BOARDS[i] || BOARDS[0]; rig.clear(); board = Models.board(b[0], b[1], b[2]); rider = Models.rider({ accent: b[3], ghost: 1 }); ghostB = new T.Mesh(board.geometry, solid({ gloss: .8, ghost: 1, defines: { GHOST: 1 } })); ghostB.frustumCulled = false; ghostB.renderOrder = 6; rig.add(board, rider, ghostB);
}
/* The sky, clouds included, is ray marched once per light setting, in strips so the driver never stalls. */
let envJob = 0;
/* From the cliff the light falls on the face of the wave, as it does in photographs from the fort. On the water you ride toward it. */
const sunT = c3(0, 1, 0); let front = false;
function setSun() { const s = front ? sunT.set(-Math.abs(sunW.x) - .25, sunW.y + .06, -.42).normalize() : sunW; U.uSunCol.value.copy(sunCW).multiplyScalar(front ? .56 : 1); U.uScat.value.copy(LIGHTS[save.light].scat).multiplyScalar(front ? 1.75 : 1); U.uDir.value = WS.dir; U.uSun.value.set(s.x * WS.dir, s.y, s.z); const h = Math.hypot(s.x, s.z) / 1.33; U.uSunU.value.set(s.x * WS.dir / 1.33, Math.sqrt(1 - h * h), s.z / 1.33); }
async function bakeSky(i, onP) {
  const L = LIGHTS[i], job = ++envJob, s = new V3(...L.sun).normalize(); sunW.copy(s); setSun(); sunCW.copy(L.sunC); setSun(); U.uZen.value.copy(L.zen); U.uHor.value.copy(L.hor); U.uAmb.value.copy(L.amb); U.uCloud.value = L.cloud; U.uHaze.value = L.haze; U.uGlow.value = L.glow; U.uNight.value = L.night; U.uDeep.value.copy(L.deep); U.uScatS.value.copy(L.scat);
  mats.final.uniforms.uExp.value = L.exp; mats.final.uniforms.uSat.value = L.sat; mats.final.uniforms.uGrade.value.copy(L.grade); beam.visible = L.night > 0 || i === 2; flash.material.uniforms.uFl.value = L.night ? 1.5 : .7;
  const w = lo ? 1024 : 4096, h = lo ? 256 : 1024, n = lo ? 2 : 16;
  if (!envRT) { envRT = rt(w, h, { wrapS: T.RepeatWrapping, generateMipmaps: false, minFilter: T.LinearMipmapLinearFilter }); }
  envRT.texture.generateMipmaps = false; envRT.scissorTest = true;
  for (let k = 0; k < n; k++) { envRT.scissor.set(k * w / n, 0, w / n, h); envRT.viewport.set(0, 0, w, h); if (k === n - 1) envRT.texture.generateMipmaps = true; pass(mats.env, envRT); if (onP) onP((k + 1) / n); await new Promise(r => setTimeout(r, 0)); if (job !== envJob) return; }
  envRT.scissorTest = false; U.uEnv.value = envRT.texture;
}

/* ---------- resolution ---------- */
let scale = 1, fps = 60, VW = 1, VH = 1;
function resize() {
  const w = innerWidth || 800, h = innerHeight || 600, dpr = devicePixelRatio || 1; let r = Math.min(dpr, 2.5);
  if (save.qual === 1) r = Math.min(1, dpr) * .75; else if (save.qual === 2) r = dpr; else if (save.qual === 3) r = Math.max(dpr, 1) * 1.5;
  if (save.qual === 0) r *= scale; const cap = (save.qual === 3 ? 3840 : 3200) / Math.max(w, h); r = Math.max(.4, Math.min(r, cap)); if (testing) r = +(Q.get('r') || 1);
  R.setPixelRatio(1); R.setSize(Math.round(w * r), Math.round(h * r), false); VW = Math.round(w * r); VH = Math.round(h * r);
  for (const t of [main, bA, bB, bC, bD]) t && t.dispose();
  main = rt(VW, VH, { depthBuffer: true, samples: lo ? 0 : save.qual === 1 ? 2 : 4 }); const q = (d) => rt(Math.max(2, VW / d | 0), Math.max(2, VH / d | 0)); bA = q(4); bB = q(4); bC = q(12); bD = q(12);
  cam.aspect = w / h; mats.final.uniforms.uAsp.value = w / h; cam.updateProjectionMatrix();
}
let slow = 0, fast = 0, tuned = 0;
function tune(ms) {
  fps = lerp(fps, 1000 / Math.max(1, ms), .05); if (save.qual !== 0 || testing || document.hidden) return; if (++tuned < 90) return;
  if (fps < 50) slow++; else slow = Math.max(0, slow - 2); if (fps > 58.5 && scale < 1) fast++; else fast = 0;
  if (slow > 40 && scale > .45) { scale = Math.max(.45, scale * (fps < 34 ? .74 : .87)); slow = 0; tuned = 40; fps = 60; resize(); } else if (fast > 900) { scale = Math.min(1, scale * 1.07); fast = 0; tuned = 0; resize(); }
}

/* ---------- game state ---------- */
let mode = 'title', clock = 0, ts = 1, last = 0, SZ = SIZES[2], land01 = 0, vp = 17, camI = save.cam | 0, back = false, score = 0, shown = 0, combo = 1, comboT = 0, rideT = 0, prog = 0, peak = 1, hold = 0, white = 0, wet = 0, shake = 0, rec = [], log = {}, best = null, stats = { top: 0, tube: 0, air: 0, spin: 0, tricks: 0, drop: 0, multi: 1 }, ended = false, tutorial = 0, hintT = 0, towT = 0, endMsg = '';
const P = {};
const F = {}, F2 = {}, TP = { x: 0, y: 0, z: 0 };
let tl = 4.2; const TL = 27;
let free = 0, lead01 = 0, slide = 0, uwT = 0, wasUw = 0, dunk = 0;
const cin = { x: 0, tuck: 0, stall: 0, jump: 0, jp: 0 };
const inp = { x: 0, tuck: 0, stall: 0, jump: 0, jp: 0, y: 0 };
function resetRider(x, q) { Object.assign(P, { x, q, S: 19, psi: .45, tr: 0, roll: 0, crouch: .35, air: 0, pos: new V3(), vel: new V3(), hop: 0, vh: 0, spin: 0, flip: 0, spinV: 0, flipV: 0, airT: 0, grab: 0, stall: 0, tuck: 0, bal: 100, tube: 0, tubeT: 0, wob: 0, dead: 0, tumble: 0, lipCd: 0, lastDir: 0, hiH: 0, loH: 1, revT: 0, spun: 0, carve: 0, yaw: 0, trv: 0, lead: 0, bump: 0, sway: 0, vis: 1, y: 0, dropFrom: 0, apex: 0, switchT: 0 }); }

const skiState = { on: 0, d: 1, z: 0, x: 0, q: .4, t: 0, away: 0 };
function begin() {
  SZ = SIZES[save.size]; WS.scale = SZ.k; WS.sect = 1; WS.grow = .5; WS.dir = 1; free = 1; lead01 = 0; slide = 0; dunk = 0; front = false; setSun(); mantaT = clock + 9 + Math.random() * 8; score = shown = 0; combo = 1; comboT = 0; rideT = 0; prog = 0; peak = 0; hold = 0; white = 0; wet = 0; best = null; ended = false; rec.length = 0; ts = 1;
  stats = { top: 0, tube: 0, air: 0, spin: 0, tricks: 0, drop: 0, multi: 1 }; log = {}; recent = []; towT = 0; vp = SZ.vp;
  resetRider(0, .20); WS.xc = -72; WS.xl = 72; P.S = 17; P.psi = chPsi = Math.PI / 2; warnT = clock + 9; skiState.on = 1; skiState.away = 0; skiState.d = Math.random() < .5 ? -1 : 1; clearTrail(); da.fill(0); mode = 'tow'; show('hud'); $('tow').style.display = 'block'; $('pop').textContent = ''; camSnap = 1; hint(touch ? 'Tap <b>Jump</b> to let go when the marker is in the green. Then drag left or right, the wave breaks both ways.' : 'Press <b>Space</b> to let go of the rope when the marker is in the green. Then pull <b>left</b> or <b>right</b>, the wave breaks both ways.', 20); save.rides++; store(); canvas.focus({ preventScroll: true });
}
const TOW = 7.5, WIN = [.62, .82];
function letGo(auto) {
  const u = towT / TOW, good = u > WIN[0] && u < WIN[1]; $('tow').style.display = 'none'; mode = 'ride'; skiState.away = .01; P.dropFrom = 1; cin.jp = 0;
  P.S = good ? 21 : 17.5; P.psi = Math.PI / 2 - P.tr * .25; free = 1; if (good) trick('Perfect release', 400); else if (auto) pop('Rope dropped'); else pop(u < WIN[0] ? 'Early release' : 'Late release');
  hint(touch ? 'Drag left or right to pick your side' : 'Pull <b>left</b> or <b>right</b> to pick your side', 3.2); tutorial = save.rides < 4 ? 1 : 0;
}

/* ---------- scoring ---------- */
function pop(a, b) { const s = document.createElement('span'); s.textContent = a; if (b) { const m = document.createElement('small'); m.textContent = b; s.append(m); } $('pop').replaceChildren(s); }
let hintEnd = 0, warnT = 0, recent = []; function hint(h, sec = 4) { $('hint').innerHTML = h; hintEnd = h ? clock + sec : 0; }
function trick(name, pts, quiet) {
  if (demo) return; const kind = name.replace(/[\d,]+|ft|clean/gi, '').trim().toLowerCase(), seen = recent.filter(k => k === kind).length; recent.push(kind); if (recent.length > 5) recent.shift(); pts = Math.round(pts / (1 + seen * .9)); const got = Math.round(pts * combo); score += got; stats.tricks++; log[name] = (log[name] || 0) + 1; if (!quiet) { pop(name, '+' + got.toLocaleString('en-US')); Sound.trick(combo); }
  if (!seen) combo = Math.min(8, combo + 1); comboT = 5; stats.multi = Math.max(stats.multi, combo); if (got > 900 && !calm) Sound.cheer(Math.min(1, got / 6000)); note(got * 1);
}
function note(v) { if (demo || !rec.length) return; if (!best || v > best.v) best = { v, f: rec[rec.length - 1] }; }

/* ---------- physics ---------- */
const qTop = b => lerp(.29, .578, sst(.40, .54, b));
function qAt(x, z, from) { const s = W.sOf(x), b = W.bOf(s), d = -z / WS.scale; for (let q = from ? .16 : 0; q < 1; q += .004) if (W.sample(q, b)[0] >= d) return q; return 1; }
const spinIn = I => demo ? 0 : I.x;   // a turn you are holding at takeoff becomes the spin
let lv = 17;
function launch(up, boost) {
  const g = 9.8; W.frame(P.x, P.q, F); P.air = 1; P.airT = 0; P.spin = P.flip = 0; P.spinV = P.flipV = 0; P.pos.set(F.x, F.y + .1, F.z);
  P.spinV = P.yaw; const vy = clamp((up * .74 + 3.6) * (boost ? 1.15 : 1), 7, 20 * Math.sqrt(WS.scale)), t = 2 * vy / g + .35, s = F.s, need = Math.max(0, 26 - s) / t;
  P.vel.set(clamp(P.S * Math.cos(P.psi) * .7 + 5, lv + need, lv + 3 + need), vy, (-13 * WS.scale - F.z) / t); P.apex = F.y; P.y0 = F.y; Sound.jump(); burst(F.x, F.y, F.z, 26, 1.2);
}
function physics(dt) {
  if (!demo) { cin.x = inp.x * WS.dir; cin.tuck = inp.tuck; cin.stall = inp.stall; cin.jump = inp.jump; if (inp.jp) { cin.jp = 1; inp.jp = 0; } }
  const I = demo ? auto(dt) : cin;
  // the eyes and shoulders go first, then the rail sets, then the board comes round
  P.lead += (I.x - P.lead) * Math.min(1, dt * 7); { const w = 6.2; P.trv += ((P.lead - P.tr) * w * w - P.trv * 1.9 * w) * dt; P.tr += P.trv * dt; } P.tuck += (I.tuck - P.tuck) * dt * 7; P.stall += (I.stall - P.stall) * dt * 7; P.lipCd -= dt;
  if (P.air) return fly(dt, I);
  W.frame(P.x, P.q, F); const slope = clamp(-F.dy, -.2, 1), hN = F.h / (30 * WS.scale), b = F.b, s = F.s, top = qTop(b), hopping = P.hop > 0;
  // steering, with a trim assist that finds the angle that holds height when hands are off
  const grip = hopping ? 0 : 1; { const far = P.tr < 0 ? sst(1.25, 1.75, P.psi) : sst(1.15, 1.6, -P.psi); const rate = P.tr * (1.92 - .017 * P.S) * grip * (1 - .3 * P.tuck) * (1 - (free ? 0 : .62) * far); P.yaw += (rate - P.yaw) * Math.min(1, dt * 7); P.psi -= P.yaw * dt; if (!hopping) P.psi += dt * .10 * Math.sin(clock * 1.9 + Math.sin(clock * 1.1) * 1.4) * (1 - Math.abs(P.tr)); const lim = lerp(1.3, 2.5, sst(.28, .5, hN)); if (!free && P.psi > lim) P.psi += (lim - P.psi) * Math.min(1, dt * 5); P.psi = Math.max(P.psi, -2.3); }
  if (free) pickSide(I, hN, dt); else if (Math.abs(I.x) < .12 && !hopping) { const want = Math.asin(clamp(W.FLOW / Math.max(P.S, 9), 0, .9)) + (hN - .48) * .7, e = want - P.psi; P.trim = lerp(P.trim || 0, clamp(e * 1.5, -.75, .75), Math.min(1, dt * 4)); P.psi += P.trim * dt; } else P.trim = 0;
  const sn = Math.sin(P.psi), cs = Math.cos(P.psi), pocket = sst(58, 12, s) * sst(-30, -4, s);
  let a = 9.8 * .64 * slope * sn + 1.5 * slope * pocket + (hN < .16 ? .5 : 0) - (.0045 - .0012 * P.tuck) * P.S * P.S - Math.abs(P.tr) * P.S * .055 - P.stall * 7.5 * sst(10.5, 13, P.S) - (hopping ? 0 : 0);
  P.S = clamp(P.S + a * dt, 6, 36); P.carve = Math.abs(P.tr) * clamp(P.S / 22, 0, 1.3);
  P.x += P.S * cs * dt; const flow = hopping ? 0 : W.FLOW; P.q -= (-P.S * sn + flow) * dt / F.dsdq; if (P.q > .955) { P.q = .955; }
  // small hops off the chop
  if (hopping) { P.vh -= 9.8 * .85 * dt; P.hop += P.vh * dt; { const sx = spinIn(I), late = P.vh < -2.2; P.spinV += ((late ? settle(P.spin) * 12 : sx * 9) - P.spinV) * dt * 14; if (Math.abs(sx) < .1) P.spinV += (settle(P.spin) * 9 - P.spinV) * dt * 8; } P.spin -= P.spinV * dt; if (P.hop <= 0) { P.hop = 0; touchdown(false); } }
  else if (I.jp) { I.jp = 0; if (P.q > top + .02) { P.vh = 5.4 + P.S * .06; P.hop = .02; P.spin = 0; P.spinV = P.yaw; P.airT = 0; Sound.jump(); burst(F.x, F.y, F.z, 12, .7); } }
  // the top of the wave: launch, or get turned back down by the lip
  if (P.q < top && !free) {
    const up = -P.S * sn; if (up > 6 && b < .74 && P.lipCd <= 0) { P.q = top; launch(up + W.FLOW * .5, I.jump); return; }
    P.q = top; if (P.psi < .3 && P.lipCd <= 0) { if (P.S > 12 && b > .3) { trick(b > .6 ? 'Under the lip' : 'Lip smack', 260 + P.S * 12); P.bal -= 12; burst(F.x, F.y, F.z, 30, 1.6); } P.lipCd = 1.2; }
    P.psi += (1.0 - P.psi) * Math.min(1, dt * 6);
  }
  // turns read as moves
  const climb = sn < Math.sin(.18) && cs > -.4 ? 1 : -1; if (P.lastDir && climb !== P.lastDir && !hopping) { if (climb > 0 && hN < .42 && P.S > 14) { trick('Bottom turn', 120 + P.S * 9 * (1 + P.carve)); } if (climb < 0 && hN > .6 && P.S > 11 && P.lipCd <= 0) trick(b > .3 ? 'Top turn' : 'High line', 150 + hN * 260); } P.lastDir = climb;
  if (cs < -.35) P.revT += dt; else { if (P.revT > .22) trick('Cutback', 320 + P.revT * 260); P.revT = 0; }
  if (P.dropFrom && !free) { P.dropFrom = Math.max(P.dropFrom, hN); if (hN < .2 && P.dropFrom > .7) { const ft = Math.round((P.dropFrom - hN) * SZ.ft); stats.drop = Math.max(stats.drop, ft); trick(ft + ' ft drop', ft * 9); P.dropFrom = 0; if (tutorial === 1) { { const d = WS.dir > 0 ? 'right' : 'left'; hint(touch ? `Now hold ${d} and climb. Hit the top at speed to fly.` : `Now hold <b>${d}</b> and climb. Hit the top at speed to fly.`, 6); } tutorial = 2; } } } else if (hN > .82) P.dropFrom = hN;
  // the barrel
  W.lip(P.x, TP); const under = b > .56 && F.z > TP.z + .8 && F.y < TP.y + 1 && P.q > .56 && b < 1.0; P.tube += ((under ? 1 : 0) - P.tube) * dt * 4;
  if (under) { P.tubeT += dt; if (!demo) { stats.tube += dt; score += dt * 750 * combo; comboT = 5; note(400 + P.tubeT * 900); } if (P.tubeT > .5 && P.tubeT - dt <= .5 && !demo) pop('In the barrel'); }
  else if (P.tubeT > 0) { if (P.tubeT > .7 && s > -20) { trick(P.tubeT > 2.4 ? 'Spat out' : 'Barrel', 700 * P.tubeT + 300); burst(F.x - 6, F.y + 3, F.z, 60, 3); wet = 1; } P.tubeT = 0; }
  // balance
  const rough = Math.max(0, P.S - 24) * .9 * (1 - P.tuck) + P.carve * Math.max(0, P.S - 21) * 1.5 + (s < -14 && !under ? 45 : 0); P.bal = clamp(P.bal + ((under ? -(3 + P.tubeT * 5) : 13 * (1 - P.carve * .7)) - rough) * dt, 0, 100); if (!demo) { if (s < 5 && !under && !P.stall && b < 1 && clock > warnT) { warnT = clock + 5; hint(touch ? `The lip is on you. Turn ${WS.dir > 0 ? 'right' : 'left'} and hold Tuck.` : `The lip is on you. Turn <b>${WS.dir > 0 ? 'right' : 'left'}</b> and hold <b>up</b> to tuck.`, 1.8); } if (under && P.bal < 45 && clock > warnT) { warnT = clock + 5; hint(touch ? 'Foam ball. Tuck and get out.' : 'Foam ball. Hold <b>up</b> and get out.', 1.6); } } P.wob += (sst(45, 8, P.bal) - P.wob) * dt * 4;
  // caught
  const hit = under === false && b > .82 && b < 1.02 && Math.abs(F.z - TP.z) < 2.4 * WS.scale && TP.y < F.y + 2.4 && F.z < -8;
  if (b > 1.0) return demo ? resetDemo() : wipe(P.tubeT > .3 ? 'The barrel shut' : 'The lip caught you'); if (hit) return demo ? resetDemo() : wipe('The lip landed on you'); if (P.bal <= 0) return demo ? (P.bal = 60) : wipe('You lost your edge');
  if (!hopping) { track(dt, F); if (P.carve > .28 || Math.random() < .35) carveSpray(dt, F, sn, cs); }
}
/* The drop starts pointing straight at the beach. The first pull decides whether this is a right or a left. */
function pickSide(I, hN, dt) {
  const off = P.psi - Math.PI / 2; if (Math.abs(I.x) < .12) P.psi -= off * dt * .5;
  const pull = Math.abs(I.x) > .1; if (pull && off * I.x < -.30 * Math.abs(I.x) || hN < .30 || rideT > 3.4) { const left = pull ? I.x < 0 : off > 0; if (left) mirror(); free = 0; slide = 0; pop(WS.dir > 0 ? 'Going right' : 'Going left'); }
}
/* Same instant seen in a mirror: everything flips around the peak and so does the picture, so nothing moves on screen. */
function mirror() {
  WS.dir = -WS.dir; P.x = -P.x; P.psi = Math.PI - P.psi; P.tr = -P.tr; P.trv = -P.trv; P.yaw = -P.yaw; P.lead = -P.lead; P.pos.x *= -1; P.vel.x *= -1; [WS.xc, WS.xl] = [-WS.xl, -WS.xc]; cin.x = -cin.x; skiState.x = -skiState.x; skiState.d = -skiState.d;
  for (let i = 0; i < DROPS; i++) { dp[i * 4] = -dp[i * 4]; dv[i * 5] = -dv[i * 5]; } off.x *= -1; look.x *= -1; wantO.x *= -1; chPsi = Math.PI - chPsi; roll = -roll; cam.position.x *= -1; setSun(); W.frame(P.x, P.q, F);
  { M4.makeRotationFromQuaternion(QS); X.setFromMatrixColumn(M4, 0); Y.setFromMatrixColumn(M4, 1); X.x *= -1; Y.x *= -1; Z.crossVectors(X, Y); QS.setFromRotationMatrix(M4.makeBasis(X, Y, Z)); }
}
const settle = a => { const t = Math.round(a / (2 * Math.PI)) * 2 * Math.PI; return clamp(a - t, -1, 1); };
function fly(dt, I) {
  P.airT += dt; P.vel.y -= 9.8 * dt; P.pos.addScaledVector(P.vel, dt); P.x = P.pos.x; P.apex = Math.max(P.apex, P.pos.y); P.grab += ((I.jump ? 1 : 0) - P.grab) * dt * 6;
  const sx = spinIn(I), gap = P.vel.y > 1 ? 99 : Math.max(0, P.pos.y - W.point(P.x, qAt(P.x, P.pos.z, 1), TP).y), eta = P.vel.y > 1 ? 9 : gap / Math.max(4, -P.vel.y), late = eta < .62; P.spinV += ((late ? settle(P.spin) * 11 : sx * 4.9) - P.spinV) * dt * (late ? 12 : 6); if (Math.abs(sx) < .1) P.spinV += (settle(P.spin) * 7 - P.spinV) * dt * 7; P.spin -= P.spinV * dt;
  const fy = late ? 0 : I.stall - I.tuck; P.flipV += (fy * 6 - P.flipV) * dt * 6; if (!fy) P.flipV += (-settle(P.flip) * (late ? 10 : 7) - P.flipV) * dt * (late ? 12 : 7); P.flip += P.flipV * dt;
  if (P.grab > .6) { score += demo ? 0 : dt * 200 * combo; P.grabbed = (P.grabbed || 0) + dt; }
  if (!demo && P.vel.y < 1 && P.vel.y > 1 - 9.8 * dt * 1.5) note(500 + (P.apex - P.y0) * 90 + Math.abs(P.spin) * 160);
  if (P.vel.y < 0) { const b = W.bOf(W.sOf(P.x)); let q = qAt(P.x, P.pos.z, 1); if (b > .5 && q < .56) q = .60; W.frame(P.x, q, F); if (P.pos.y <= F.y + .15) { P.q = Math.max(q, qTop(b) + .012); P.air = 0; P.S = clamp(Math.hypot(P.vel.x, P.vel.y * .55), 15, 27); P.psi = .62; touchdown(true); return; } if (P.pos.y < -4) { P.q = .8; P.air = 0; touchdown(true); } }
  if (W.bOf(W.sOf(P.x)) > 1.05) return demo ? resetDemo() : wipe('The lip caught you');
}
function touchdown(big) {
  const off = Math.abs(settle(P.spin)) > .999 ? 9 : Math.abs(P.spin - Math.round(P.spin / (2 * Math.PI)) * 2 * Math.PI), fo = Math.abs(P.flip - Math.round(P.flip / (2 * Math.PI)) * 2 * Math.PI), spins = Math.round(Math.abs(P.spin) / (2 * Math.PI)), flips = big ? Math.round(Math.abs(P.flip) / (2 * Math.PI)) : 0; Sound.land();
  if (demo) { P.spin = P.flip = 0; return; }
  if (big && (off > 1.5 || fo > 1.25)) return wipe(fo > 1.1 ? 'Landed upside down' : 'Landed sideways');
  const ft = Math.round((P.apex - P.y0) * 3.281), clean = off < .4 && fo < .4; P.bal = clamp(P.bal - (big ? 10 : 3) - (clean ? 0 : 22), 1, 100); shake = Math.max(shake, big ? .8 : .3); if (big) dunk = 1; W.frame(P.x, P.q, F); burst(F.x, F.y, F.z, big ? 60 : 16, big ? 2.4 : 1);
  if (big) { wet = Math.max(wet, .7); stats.air = Math.max(stats.air, ft); stats.spin = Math.max(stats.spin, spins * 360); let n = flips ? (flips > 1 ? 'Double ' : '') + (P.flip > 0 ? 'backflip' : 'front flip') : ''; if (spins) n = (n ? n + ' ' : '') + spins * 360; if (!n) n = 'Air'; if ((P.grabbed || 0) > .35) n += ' grab'; n = n[0].toUpperCase() + n.slice(1); trick((clean && (spins || flips) ? 'Clean ' + n.toLowerCase() : n) + ', ' + ft + ' ft', 300 + ft * 14 + spins * 900 + flips * 1200 + (P.grabbed || 0) * 300 + (clean ? 200 : 0)); if (tutorial === 2) { hint(touch ? 'In the air, drag to spin. Tuck and Stall flip you. Hold Jump to grab.' : 'In the air: <b>left</b> and <b>right</b> spin, <b>up</b> and <b>down</b> flip, hold <b>Space</b> to grab.', 7); tutorial = 3; } }
  else if (spins) trick(spins * 360 + ' hop', 380 * spins); P.spin = P.flip = 0; P.grabbed = 0;
}
function wipe(why) {
  if (mode !== 'ride') return; mode = 'wipe'; endMsg = why; hold = 0; P.dead = 1; P.hop = 0; if (!P.air) { W.frame(P.x, P.q, F); P.pos.set(F.x, F.y + .5, F.z); P.vel.set(P.S * Math.cos(P.psi) * .8, 6, -4); } P.air = 1; P.under = 0; inp.jp = 0; free = 0; Sound.wipe(); shake = 1.4; wet = 1; combo = 1; hint(''); burst(P.pos.x, P.pos.y, P.pos.z, 90, 3);
}
function wipePhys(dt) {
  if (P.under) {                 // held down: the wave keeps pulling you up the face while it rolls over the top
    hold += dt; const u = hold - 1.15; P.x += 3.2 * dt; P.q = Math.max(.60, P.q - .022 * dt); W.frame(P.x, P.q, F); const de = 1.4 + 4.8 * sst(0, 1.7, u) - 4.4 * sst(2.3, 4.2, u); P.pos.set(P.x, F.y - F.ny * de, F.z - F.nz * de); P.tumble += dt * lerp(4.5, 1.1, sst(0, 1.4, u)); white = .95 * (1 - sst(.05, .7, u));
    if (inp.jp && u > .4 || hold > 5.5) { inp.jp = 0; finish(false); } return;
  }
  hold += dt; P.vel.y -= 9.8 * dt; P.vel.x *= 1 - dt * .5; P.pos.addScaledVector(P.vel, dt); P.x = P.pos.x; const q = Math.max(.57, qAt(P.x, P.pos.z, 1)); W.frame(P.x, q, F); if (P.pos.y < F.y) { P.pos.y = F.y; P.vel.y = Math.abs(P.vel.y) * .35; P.vel.x *= .6; P.vel.z *= .5; if (Math.random() < .5) burst(P.pos.x, P.pos.y, P.pos.z, 14, 2); }
  P.tumble += dt * 7; P.q = q; white = .95 * sst(.75, 1.15, hold); if (hold > 1.15) { P.under = 1; P.q = Math.min(q, .74); camSnap = 1; wet = 0; inp.jp = 0; if (Math.random() < .7) mantaGo(-7, 17, Math.min(.72, P.q + .04), 3.2, 6.5); hint(touch ? 'Held down. Tap Jump to come up.' : 'Held down. Press <b>Space</b> to come up.', 3); }
}
function finish(made) {
  if (ended) return; ended = true; white = 0; const final = Math.round(score + (made ? 3000 : 0)); if (made) { score = final; Sound.cheer(1.4); } const j = Math.min(9.99, 10 * (1 - Math.exp(-final / 45000))); const k = save.size + '-' + save.mode, prev = save.best[k] || 0; if (final > prev) save.best[k] = final; store();
  $('oTitle').textContent = made ? 'You made the lighthouse' : endMsg; $('judge').textContent = j.toFixed(2); $('oSub').textContent = final.toLocaleString('en-US') + ' points' + (final > prev ? '. New best on ' + SZ.n + '.' : '. Your best is ' + prev.toLocaleString('en-US') + '.');
  const top = Math.round(stats.top * 3.6); $('stats').innerHTML = [[top + ' km/h', 'Top speed'], [stats.air + ' ft', 'Biggest air'], [stats.tube.toFixed(1) + ' s', 'In the barrel'], [Math.round(rideT) + ' s', 'Ride time'], ['x' + stats.multi, 'Best combo'], [stats.drop + ' ft', 'Biggest drop']].map(a => `<div><b>${a[0]}</b><span>${a[1]}</span></div>`).join('');
  $('goals').innerHTML = [[made || save.mode === 1 && rideT > 70, save.mode ? 'Ride for 70 seconds' : 'Reach the lighthouse'], [stats.tube >= 2, 'Spend 2 seconds in the barrel'], [stats.spin >= 360, 'Land a 360 off the lip'], [top >= 95, 'Hit 95 km/h']].map(g => `<li class="${g[0] ? 'ok' : ''}">${g[1]}</li>`).join('');
  makeCover(j, final); mode = 'over'; startReplay(false); show('over'); if (matchMedia('(hover:hover)').matches) $('bAgain').focus({ preventScroll: true });
}

/* ---------- attract mode rider ---------- */
let demo = false; const ai = { x: 0, jump: 0, jp: 0, tuck: 0, stall: 0, phase: 0 };
function auto(dt) { const hN = F.h ? F.h / (30 * WS.scale) : .5; ai.phase += dt; const c = ai.phase % 9; let want = c < 2.6 ? .95 : c < 4.4 ? -.75 : .5; if (hN < .2) want = -.6; if (hN > .8) want = .9; if (W.sOf(P.x) < 12) want = Math.max(want, .45); ai.x = clamp((P.psi - want) * 1.6, -1, 1); return ai; }
/* The title shows whole waves, start to finish: a swell stands up, peaks, throws, and peels both ways as it runs in. */
function titleWave(g) {
  tl += g; if (tl > TL) { tl = 0; clearTrail(); } const u = Math.max(0, tl - 8); WS.grow = lerp(.26, 1, sst(0, 8.6, tl)) * lerp(1, .55, sst(19, TL, tl)); vp = 15; peak = sst(8, 11, tl) * lerp(1, .5, sst(20, TL, tl));
  const hw = tl < 8 ? lerp(-90, -26, sst(0, 8, tl)) : -26 + 15 * (u - 1.1 * (1 - Math.exp(-u / 1.1))); WS.xc = hw; WS.xl = -hw; white = calm ? 0 : .8 * Math.max(sst(TL - 1.5, TL, tl), 1 - sst(0, 1.3, tl));
  if (tl < 7.6) P.vis = 0; else if (!P.vis && tl < 9) { resetRider(12, .34); P.psi = 1.15; P.S = 17; poseSnap = 1; }
  if (P.vis) { const s = W.sOf(P.x); if (s > 34) P.x -= (s - 34) * g * .9; }
}
function resetDemo() { if (mode === 'title') { P.vis = 0; return; } free = 0; if (WS.dir < 0) { WS.dir = 1; setSun(); } WS.xl = WS.xc - 900; resetRider(WS.xc + 38, .62); clearTrail(); }

/* ---------- foam memory, spray ---------- */
let stN = 0; function stamp(x, a, r, v) { if (stN >= STAMPS) return; const o = stN++ * 4; stA[o] = x; stA[o + 1] = a; stA[o + 2] = r; stA[o + 3] = v; }
function clearTrail() { if (!trailRT) return; R.setRenderTarget(trailRT); R.setClearColor(0, 0); R.clear(); R.setRenderTarget(null); }
let lastSt = null; function track(dt, f) { const M = f.arc - WS.flow, w = .16 + P.carve * .30, cx = Math.cos(P.psi), sx = Math.sin(P.psi), n = 2; if (stN > STAMPS - 4) return; const x = P.x - cx * .7, a = M + sx * .7, D = WS.dir; stamp(D * (x - sx * w), a - cx * w, .30, .95); stamp(D * (x + sx * w), a + cx * w, .30, .95); stamp(D * x, a, .42 + P.carve * .5, .42 + .5 * P.carve); }
function trailPass(dt) {
  fadeMat.uniforms.k.value = Math.exp(-dt / 3.4); pass(fadeMat, trailRT);
  if (stN) { for (let i = stN; i < STAMPS; i++) { stA[i * 4 + 2] = 0; stA[i * 4 + 3] = 0; } trailMesh.geometry.attributes.st.needsUpdate = true; trailMesh.geometry.instanceCount = stN; R.setRenderTarget(trailRT); R.render(trailS, trailC); stN = 0; }
}
function drop(x, y, z, vx, vy, vz, size, life, al) { const i = di = (di + 1) % DROPS; dp[i * 4] = x; dp[i * 4 + 1] = y; dp[i * 4 + 2] = z; dp[i * 4 + 3] = size; da[i * 2] = al; da[i * 2 + 1] = Math.random(); const o = i * 5; dv[o] = vx; dv[o + 1] = vy; dv[o + 2] = vz; dv[o + 3] = life; dv[o + 4] = al; }
const rnd = (a, b) => a + Math.random() * (b - a);
function burst(x, y, z, n, k) { for (let i = 0; i < n * 2; i++) i & 1 ? drop(x + rnd(-1, 1) * k * .4, y + rnd(0, .5), z + rnd(-1, 1) * k * .4, P.S * .4 + rnd(-5, 5) * k, rnd(2, 8) * Math.sqrt(k), rnd(-5, 5) * k, rnd(.014, .055), rnd(.5, 1.5), .9) : drop(x + rnd(-1, 1) * k * .5, y + rnd(0, .5), z + rnd(-1, 1) * k * .5, P.S * .4 + rnd(-4, 4) * k, rnd(2, 6) * Math.sqrt(k), rnd(-4, 4) * k, rnd(.25, .8) * Math.sqrt(k), rnd(.5, 1.4), .26); }
let sprAcc = 0;
function carveSpray(dt, f, sn, cs) {
  const c = P.carve, sgn = P.tr >= 0 ? -1 : 1; sprAcc += dt * (22 + 260 * c * clamp((P.S - 9) / 12, 0, 1.4)); // thrown off the outside rail
  const hx = f.tx * cs, hy = f.ty * cs + f.dy * sn, hz = f.tz * cs + f.dz * sn; let rx = hy * f.nz - hz * f.ny, ry = hz * f.nx - hx * f.nz, rz = hx * f.ny - hy * f.nx;
  while (sprAcc > 1) { sprAcc--; const o = sgn * rnd(1, 10) * c * P.S / 16, u = rnd(1, 6.4) * (.4 + c) * P.S / 18, b = rnd(-.55, .15) * P.S, t = rnd(-.8, .2); drop(f.x + hx * t + rx * sgn * .3 + f.nx * .3, f.y + hy * t + .1 + f.ny * .3, f.z + hz * t + rz * sgn * .3 + f.nz * .3, hx * b + rx * o + f.nx * u * .5 + vp * .35, hy * b + ry * o + u * .8 + f.ny * u * .3, hz * b + rz * o + f.nz * u * .5, ...(Math.random() < .42 ? [rnd(.012, .05), rnd(.5, 1.2), .9] : [rnd(.16, .45) + c * rnd(.1, .95), rnd(.45, 1.1), .06 + .13 * c])); }
}
function dropsStep(dt) {
  for (let i = 0; i < DROPS; i++) { const o = i * 5; if (dv[o + 3] <= 0) { da[i * 2] = 0; continue; } dv[o + 3] -= dt; dv[o + 1] -= 7.5 * dt; const k = 1 - dt * 1.1; dv[o] *= k; dv[o + 2] *= k; dv[o + 2] += dt * 2.5; dp[i * 4] += dv[o] * dt; dp[i * 4 + 1] += dv[o + 1] * dt; dp[i * 4 + 2] += dv[o + 2] * dt; if (dp[i * 4 + 3] > .13) dp[i * 4 + 3] += dt * 1.15; da[i * 2] = dv[o + 4] * clamp(dv[o + 3] * 2, 0, 1); }
  drops.geometry.attributes.ip.needsUpdate = drops.geometry.attributes.ia.needsUpdate = true;
}

/* ---------- record and replay ---------- */
const FIELDS = ['x', 'q', 'S', 'psi', 'tr', 'crouch', 'air', 'hop', 'spin', 'flip', 'grab', 'stall', 'tuck', 'tube', 'wob', 'carve', 'vis', 'tumble', 'dead', 'lead', 'bump', 'under'];
function snap() { const o = { t: clock, xc: WS.xc, xl: WS.xl, dir: WS.dir, slide, flow: WS.flow, grow: WS.grow, prog, peak, px: P.pos.x, py: P.pos.y, pz: P.pos.z, sc: WS.scale }; for (const f of FIELDS) o[f] = P[f]; return o; }
function apply(o) { clock = o.t; WS.xc = o.xc; WS.xl = o.xl; slide = o.slide; if (WS.dir !== o.dir) { WS.dir = o.dir; setSun(); camSnap = 1; } WS.flow = o.flow; WS.grow = o.grow; WS.scale = o.sc; prog = o.prog; peak = o.peak; P.pos.set(o.px, o.py, o.pz); for (const f of FIELDS) P[f] = o[f]; }
let rp = { t: 0, i0: 0, cut: 0, cam: 2 };
function startReplay(full) { rp.full = full; rp.i0 = Math.max(0, rec.length - 60 * 16); if (best) { const i = rec.indexOf(best.f); if (i > 0 && i < rp.i0) rp.i0 = Math.max(0, i - 240); } rp.t = 0; rp.cam = 2; rp.cut = 0; rp.hold = 0; $('rAng').textContent = 'Angle: auto'; P.pos = new V3(); clearTrail(); da.fill(0); for (let i = 0; i < DROPS; i++) dv[i * 5 + 3] = 0; camSnap = 1; }
const RC = [4, 6, 1, 0, 2, 5, 3], RCN = ['Front', 'In the water', 'Wide', 'Chase', 'Lighthouse', 'Orbit', 'Helmet'];
function repAngle() { rp.cam = (rp.cam + 1) % RC.length; rp.hold = 1; rp.cut = 0; camSnap = 1; $('rAng').textContent = 'Angle: ' + RCN[rp.cam]; }
function replayStep(dt) { if (rec.length < 5) return; rp.t += dt * 60 * .8; rp.cut += dt; let i = rp.i0 + (rp.t | 0); if (i >= rec.length - 1) { rp.t = 0; i = rp.i0; clearTrail(); camSnap = 1; } apply(rec[i]); if (rp.cut > 4.2 && !rp.hold) { rp.cut = 0; rp.cam = (rp.cam + 1) % RC.length; camSnap = 1; } W.S.t = clock; if (!P.air && !P.dead && P.hop <= 0) { W.frame(P.x, P.q, F); track(dt, F); if (P.carve > .28 || Math.random() < .3) carveSpray(dt, F, Math.sin(P.psi), Math.cos(P.psi)); } }

/* ---------- pose ---------- */
const QS = new T.Quaternion(), X = new V3(), Y = new V3(), Z = new V3(), M4 = new T.Matrix4(), QA = new T.Quaternion(), QB = new T.Quaternion(), up = new V3(), rpos = new V3(), Yw = new V3(0, 1, 0), hd = new V3(1, 0, 0);
let poseSnap = 1; function pose(dt) {
  rig.visible = P.vis > .5;
  if (P.air) { rpos.copy(P.pos); const h = Math.atan2(-P.vel.z, P.vel.x || 1); if (P.dead) { X.set(1, 0, 0); Y.set(0, 1, 0); } else { X.set(.93, .16 * clamp(P.vel.y / 8, -1, 1), -.30).normalize(); Y.set(-.05, .92, -.32); } Z.crossVectors(X, Y).normalize(); Y.crossVectors(Z, X); }
  else { W.frame(P.x, P.q, F); const c = Math.cos(P.psi), s = Math.sin(P.psi); X.set(F.tx * c, F.ty * c + F.dy * s, F.tz * c + F.dz * s).normalize(); Y.set(F.nx, F.ny, F.nz); Z.crossVectors(X, Y).normalize(); Y.crossVectors(Z, X); rpos.set(F.x + F.nx * (P.hop + .02), F.y + F.ny * (P.hop + .02), F.z + F.nz * (P.hop + .02)); }
  hd.copy(X); M4.makeBasis(X, Y, Z); QA.setFromRotationMatrix(M4); if (P.dead || QS.dot(QA) === 0 || poseSnap) QS.copy(QA); else QS.slerp(QA, 1 - Math.exp(-dt * (P.air ? 5 : 13))); poseSnap = 0; QA.copy(QS); hd.set(1, 0, 0).applyQuaternion(QA); rig.scale.z = WS.dir; const roll = P.tr * (.62 + .012 * P.S) * (P.air || P.hop > 0 ? .3 : 1);
  QA.multiply(QB.setFromAxisAngle(up.set(0, 1, 0), P.spin)); if (P.flip) QA.multiply(QB.setFromAxisAngle(up.set(0, 0, 1), P.flip)); QA.multiply(QB.setFromAxisAngle(up.set(1, 0, 0), roll)); if (P.dead) QA.multiply(QB.setFromEuler(new T.Euler(P.tumble * 1.1, P.tumble * .7, P.tumble * .9)));
  rig.position.copy(rpos); rig.quaternion.copy(QA); if (!P.air && dt > .001) { const cv = (F.chop - (P.lc ?? F.chop)) / dt; P.lc = F.chop; P.bump = lerp(P.bump || 0, clamp(cv * .055, -.16, .20), Math.min(1, dt * 9)); } else P.bump = (P.bump || 0) * .95;
  // body balances between the board and gravity
  up.set(0, 1, 0).applyQuaternion(QB.copy(QA).invert()); if (P.air || P.hop > .3 || P.dead) up.set(0, 1, 0); else { up.y += 1.15; up.normalize(); up.z += P.tr * .34; up.x = clamp(up.x, -.35, .35); up.z = clamp(up.z, -.6, .6); up.y = Math.max(up.y, .55); up.normalize(); }
  const cr = P.air ? .72 + .2 * P.grab : clamp(.34 + .34 * P.carve + .4 * P.tuck + .30 * P.tube + .02 * Math.sin(clock * 9), 0, 1); P.crouch = lerp(P.crouch, clamp(cr + P.bump, 0, 1), Math.min(1, dt * 7)); if (P.dead) P.crouch = .6;
  up.z *= WS.dir; Models.poseRider(rider, { t: clock, air: P.air && !P.dead ? 1 : 0, lead: (P.lead || 0) * WS.dir, up, crouch: P.crouch, turn: P.tr * WS.dir, stall: P.stall, grab: P.air ? P.grab : 0, tuck: P.tuck, wob: P.wob * Math.sin(clock * 16) + (P.dead ? Math.sin(P.tumble * 2) : 0) });
  U.uRider.value.set(rpos.x, rpos.y + .6, rpos.z, P.vis > .5 ? .85 : 0);
}
const skP = new V3();
function skiStep(dt) {
  if (!skiState.on) { ski.visible = rope.visible = false; return; } ski.visible = true; const aw = skiState.away, d = skiState.d; let x, q; if (aw) { skiState.away += dt; skiState.x += d * (6 + 15 * sst(0, 1, aw) + aw * 5) * dt; x = skiState.x; q = Math.max(.02, skiState.q - aw * aw * .05); if (aw > 7) skiState.on = 0; } else { const al = .10 + .95 * sst(.35, 1, towT / TOW); W.frame(P.x, P.q, F2); x = skiState.x = P.sway * .35 + d * 12 * Math.sin(al); q = skiState.q = qAt(x, F2.z - 12 * Math.cos(al)); }
  W.frame(x, q, F2); const yaw = lerp(Math.PI / 2 - d * .5 * sst(.35, 1, towT / TOW), d > 0 ? -.45 : Math.PI + .45, aw ? sst(0, 1.3, aw) : 0); X.set(F2.tx * Math.cos(yaw), F2.ty * Math.cos(yaw) + F2.dy * Math.sin(yaw), F2.tz * Math.cos(yaw) + F2.dz * Math.sin(yaw)).normalize(); X.y += .07 + .03 * Math.sin(clock * 6); X.normalize(); Y.set(F2.nx * .6, F2.ny * .6 + .4, F2.nz * .6).normalize(); Z.crossVectors(X, Y).normalize(); Y.crossVectors(Z, X); M4.makeBasis(X, Y, Z); ski.quaternion.setFromRotationMatrix(M4); ski.position.set(F2.x, F2.y + .28 + .12 * Math.sin(clock * 5.3), F2.z);
  if (Math.random() < dt * 60) for (let i = 0; i < 2; i++) drop(F2.x - X.x * 1.7, F2.y + .2, F2.z - X.z * 1.7, X.x * rnd(2, 9) + rnd(-2, 2), rnd(1.5, 5.5), X.z * rnd(-4, 5) + rnd(-2, 2), rnd(.2, .6), rnd(.5, 1.1), .42);
  stamp(WS.dir * (x - X.x * 1.6), F2.arc - WS.flow, .7, .8);
  rope.visible = !aw; if (!aw) { const m = rider.userData.m; rider.updateWorldMatrix(true, true); const a = m.hdF.getWorldPosition(new V3()), b = ski.localToWorld(skP.set(-1.6, .5, 0)).clone(), d = b.clone().sub(a); rope.position.copy(a).addScaledVector(d, .5); rope.scale.set(1, d.length(), 1); rope.quaternion.setFromUnitVectors(Yw, d.normalize()); }
}

/* ---------- cameras ---------- */
const up2 = new V3(); let dropW = 0, camSnap = 1, chPsi = .4, orbit = { a: 0, e: .18, d: 11 }, lens = 35, roll = 0; const off = new V3(), wantO = new V3(), tgt = new V3(), look = new V3(), cp = new V3(), Cf = {};
const fovFit = f => { const a = innerWidth / innerHeight; return a >= 1.2 ? f : clamp(2 * Math.atan(Math.tan(f * Math.PI / 360) * lerp(1.45, 1, clamp((a - .45) / .75, 0, 1))) * 180 / Math.PI, 10, 98); };
function dry(p, m) { const y = W.heightAt(p.x, p.z) + m; if (p.y < y) p.y = y; }
function camera(dt, kind) {
  const k = WS.scale; let fov = 66, tx, snap = camSnap; camSnap = 0;
  if (kind === 'title') {
    const a = Math.sin(clock * .05) * .5, L = land.position; cp.set(L.x + 4 + a * 6, 0, L.z - 232); cp.y = Models.landH(4, -232) + 5; tgt.set(lerp(4, 12, sst(6, 22, tl)) + a * 8, lerp(-58, -2, sst(.5, 1.3, innerWidth / innerHeight)), 0); cam.position.copy(cp); cam.lookAt(tgt); setFov(fovFit(innerWidth / innerHeight < 1 ? 22 : 15.5)); return;
  }
  if (kind === 0) {            // rides the water behind the board, so you look up the wall as you climb it
    if (P.air) { wantO.set(-7.4, clamp(2.2 - P.vel.y * .16, -.8, 4.2), -5.2); tgt.set(5, .8 - clamp(P.vel.y, -12, 8) * -.06, 2.2); }
    else {
      let d = P.psi - chPsi; d = Math.atan2(Math.sin(d), Math.cos(d)); chPsi += d * (snap ? 1 : Math.min(1, dt * 2.7)); W.frame(P.x, P.q, Cf); const L = 6.9 - .8 * P.tube, c = Math.cos(chPsi), s = Math.sin(chPsi), b = Cf.b; const qx = clamp(P.q - s * L / Cf.dsdq, b > .5 ? .585 : .2, .985); const rx = P.x, ry = Cf.y, rz = Cf.z;
      W.frame(P.x - c * L, qx, F2); const h = lerp(2.6, 1.7, P.tube); wantO.set(F2.x + F2.nx * h - rx, F2.y + F2.ny * h * .8 + h * .45 - ry, F2.z + F2.nz * h - rz - 3.4 * (1 - P.tube) * Math.max(0, c)); W.frame(P.x + c * 7, clamp(P.q + s * 7 / Cf.dsdq, .2, .98), F2); tgt.set(F2.x - rx, F2.y - ry + 1.0 + 3.0 * (1 - Math.abs(s)), F2.z - rz + (.4 - 5 * land01 * slide * (1 - Math.abs(s))) * Math.max(0, c));
      { const w = sst(.78, .97, s) * sst(.86, .72, P.q); if (w > 0) { wantO.y += 1.4 * w; wantO.z += 1.6 * w; const a = Math.atan2(wantO.y - 1, Math.max(1, wantO.z)) * .60; tgt.lerp(look2.set(0, wantO.y - 18 * Math.tan(a), wantO.z - 18), w); } dropW = Math.max(0, w); }
      if (mode === 'tow') { wantO.set(0, 3.5, 8.4); tgt.set(0, 1.4, -18); }
    }
    { const a = innerWidth / innerHeight; if (a < 1 && mode !== 'tow') tgt.multiplyScalar(lerp(.42, 1, sst(.45, 1, a))); }
    if (back) { wantO.set(8.5, 2.8, -7.5); tgt.set(-9, 3.5, 1.5); } fov = 66 + clamp(P.S - 16, 0, 14) * .7 + P.tube * 8 + (P.air ? 0 : dropW * 9);
  } else if (kind === 1) { wantO.set(-26 * k, 13 * k - rpos.y * .25, -46 * k); tgt.set(9 * k, (14 * k - rpos.y) * .75, 6); fov = 56; }
  else if (kind === 2) { const L = land.position; cp.set(L.x + WS.dir * (Models.FORT.x + 9), L.y + Models.FORT.y + 15.5, L.z + Models.FORT.z + 8); cam.position.copy(cp); tgt.set(rpos.x - 6, lerp(rpos.y, 15 * k, .6), rpos.z); cam.lookAt(tgt); setFov(fovFit(clamp(2 * Math.atan(27 * k / cp.distanceTo(tgt)) * 57.3, 3, 60))); return; }
  else if (kind === 3) { rider.updateWorldMatrix(true, true); const h = rider.userData.m.head.getWorldPosition(new V3()); cam.position.copy(h).addScaledVector(hd, .16).addScaledVector(Yw, .16); look.copy(h).addScaledVector(hd, 10); look.y += 1.2; look.z += P.air ? 0 : 2 * Math.cos(P.psi); cam.up.set(0, 1, 0); cam.lookAt(look); cam.rotateZ(-P.tr * .22); if (P.spin) cam.rotateY(P.spin); setFov(fovFit(88)); return; }
  else if (kind === 4) { wantO.set(15, 3.5 - Math.min(rpos.y, 9) * .15, -17); tgt.set(-5, 3.6, 2); fov = 58; }
  else if (kind === 5) { const a = clock * .22; wantO.set(Math.cos(a) * 16 + 6, 9 + 2 * Math.sin(a), -22 + Math.sin(a) * 6); tgt.set(-2, 1, 0); fov = 52; }
  else if (kind === 6) {         // a housing held in the wave ahead of the board: half in, half out, often under
    const q = P.air ? qAt(P.x, P.pos.z, 1) : P.q, h = .42 + .85 * Math.sin(clock * .95) + .35 * Math.sin(clock * 2.1 + 1); W.frame(P.x + 7.2, clamp(q + .015, .3, .95), F2); wantO.set(F2.x + F2.nx * h - rpos.x, F2.y + F2.ny * h - rpos.y, F2.z + F2.nz * h - rpos.z); tgt.set(-1, .9, 0); fov = 84;
  } else if (kind === 7) { W.frame(P.x, P.q, F2); const a = hold * .5; wantO.set(-5.4 - Math.sin(a), 0, 0).addScaledVector(tgt.set(F2.nx, F2.ny, F2.nz), -3.0 - .6 * Math.sin(a * 1.7)); tgt.set(.6, .3, 0); fov = 86; }
  const r = snap ? 1 : 1 - Math.exp(-dt * (P.air ? 3 : 5)); off.lerp(wantO, r); look.lerp(tgt, r); cam.position.copy(rpos).add(off); if (kind < 6 && (kind !== 0 || P.air || back)) dry(cam.position, 1.4); if (kind === 0 && dunk > 0 && !P.air && !calm) cam.position.addScaledVector(up2.set(Cf.nx || 0, Cf.ny || 1, Cf.nz || 0), -5.2 * Math.sin(Math.PI * dunk));
  const sh = calm ? 0 : shake * .35 + close * .05 + clamp((P.S - 20) / 16, 0, 1) * .02 * (P.air ? 0 : 1); cam.position.x += Math.sin(clock * 47) * sh * .5; cam.position.y += Math.sin(clock * 39 + 2) * sh * .5;
  tgt.copy(rpos).add(look);
  if (kind === 0 && !back) {     // the surfer never drifts out of the middle of the frame
    const a = up2.copy(tgt).sub(cam.position).normalize(), b = look2.copy(rpos).sub(cam.position); b.y += 1; b.normalize(); const an = a.angleTo(b), lim = .40 * clamp(cam.aspect / 1.3, .55, 1); if (an > lim) { a.multiplyScalar(lim / an).addScaledVector(b, 1 - lim / an); tgt.copy(cam.position).addScaledVector(a, 20); }
  }
  cam.up.set(0, 1, 0); cam.lookAt(tgt); roll = lerp(roll, kind === 0 && !back ? -P.tr * .10 : 0, Math.min(1, dt * 4)); cam.rotateZ(calm ? 0 : roll + (kind === 7 ? .16 * Math.sin(hold * 1.1) : kind === 6 ? .05 * Math.sin(clock * 1.3) : 0)); setFov(fovFit(fov), dt, snap);
}
function setFov(f, dt, sn) { const v = dt && !sn ? lerp(cam.fov, f, Math.min(1, dt * 4)) : f; if (Math.abs(v - cam.fov) > .003) { cam.fov = v; } cam.updateProjectionMatrix(); }
function photoCam() { const d = orbit.d * lens / 24, c = Math.cos(orbit.e); cam.position.set(rpos.x + Math.sin(orbit.a) * c * d, rpos.y + 1 + Math.sin(orbit.e) * d, rpos.z - Math.cos(orbit.a) * c * d); cam.up.set(0, 1, 0); cam.lookAt(tgt.set(rpos.x, rpos.y + 1, rpos.z)); setFov(2 * Math.atan(12 / lens) * 57.2958); }

/* ---------- draw ---------- */
let close = 0;
function uniforms(kindTitle) {
  U.uTime.value = clock; WS.t = clock; U.uXc.value = WS.xc; U.uGrow.value = WS.grow; U.uScale.value = WS.scale; U.uFlow.value = WS.flow; U.uSect.value = WS.sect; U.uVp.value = vp; U.uPeak.value = peak * WS.scale;
  U.uLace.value = kindTitle ? 1 : .22; U.uXl.value = WS.xl; land.scale.x = WS.dir;
  if (kindTitle) land.position.set(-30, 0, -(205 + W.FLOW * (18 - tl)));
  else {                         // the ski points you straight at the fort, then it swings round ahead of whichever way you go and keeps growing
    const e = sst(0, 1, slide), p = land01, m = (WS.xc + WS.xl) / 2, f = (1 / lerp(1 / 555, 1 / 206, p) - 206) / 349, fz = lerp(lerp(760, 520, sst(0, 1, lead01)), lerp(142, 240, f), e), fx = e * (lerp(150, 500, f) - 60 * sst(.92, 1, p)); land.position.set(lerp(m, WS.xc + 35, e) + fx, 0, 58 - fz);
  }
  U.uLand.value.set(land.position.x, land.position.z);
}
function placeGulls() { gulls.children.forEach((g, i) => { const d = g.userData, a = clock * d.s + d.p; g.position.set(rpos.x + WS.dir * 26 + Math.cos(a) * d.r0 + i * 6, 38 * WS.scale + d.h * .6 + Math.sin(a * 1.7) * 3, -34 + Math.sin(a) * d.r0); g.rotation.set(0, -a - Math.PI * .0, .25); const f = Math.sin(clock * 6 + d.p * 5) * .45 * (Math.sin(clock * .7 + d.p) > -.2 ? 1 : .1); d.l.rotation.z = f; d.r.rotation.z = -f; g.scale.setScalar(1.1); }); }
/* ---------- under the surface ---------- */
const NF = {}, MA = { on: 0, t: 0, dur: 1, a: 0, b: 0, q: .7, de: 4 }; let mantaT = 1e9, lastUw = -99;
function mantaGo(a, b, q, de, dur) { Object.assign(MA, { on: 1, t: 0, a, b, q, de, dur }); mantaT = clock + 22 + Math.random() * 20; }
function placeMantas(dt) {
  if (mode === 'title') { MA.on = 0; mantaT = 1e9; } if (MA.on && (MA.t += dt) > MA.dur) MA.on = 0;
  if (!MA.on && mode === 'ride' && !P.air && clock > mantaT && W.sOf(P.x) > 12) mantaGo(-6, 46, .68, 2.2, 13);
  if (!MA.on && uwT > .15 && clock - lastUw > 9 && mode !== 'wipe') { lastUw = clock; if (Math.random() < .6) { const c = cam.position.x - P.x, s = cam.getWorldDirection(look2).x > 0 ? 1 : -1; mantaGo(c + s * 3, c + s * 17, clamp(P.q + .02, .58, .84), 2.3, 6.5); } }
  mantas.forEach((g, i) => {
    g.visible = !!MA.on; if (!MA.on) return; const u = MA.t / MA.dur, k = [0, -5.5, -3.2][i], x = P.x + lerp(MA.a, MA.b, u) + k, q = clamp(MA.q + [0, .035, -.045][i] + .02 * Math.sin(clock * .5 + i * 2), .57, .9), de = MA.de + [0, .9, 1.7][i] + .5 * Math.sin(clock * .7 + i), go = MA.b > MA.a ? 1 : -1;
    W.frame(x, q, F2); const yw = .16 * Math.sin(clock * .45 + i * 1.7); X.set(go * F2.tx, F2.ty * go - F2.dy * yw, F2.tz * go - F2.dz * yw).normalize(); Y.set(F2.nx, F2.ny + .35, F2.nz).normalize(); Z.crossVectors(X, Y).normalize(); Y.crossVectors(Z, X); g.quaternion.setFromRotationMatrix(M4.makeBasis(X, Y, Z)); const a = sst(0, .08, u) * (1 - sst(.93, 1, u)); g.position.set(F2.x - F2.nx * (de + (1 - a) * 7), F2.y - F2.ny * (de + (1 - a) * 7), F2.z - F2.nz * (de + (1 - a) * 7)); g.scale.setScalar([1, .82, .7][i]); g.userData.flap.value = clock * [1.9, 2.2, 2.5][i] + i * 2;
  });
}
const look2 = new V3();
function waterline(k) {
  const c = cam.position; if (k) { U.uUw.value = 0; } else { W.nearest(c.x, c.y, c.z, NF); const v = U.uWPl.value; if (NF.sd < -1) v.set(0, 0, 0, -1); else v.set(NF.nx, NF.ny, NF.nz, -(NF.nx * NF.x + NF.ny * NF.y + NF.nz * NF.z)); U.uUw.value = NF.sd < 1 ? 1 : 0; }
  const on = U.uUw.value > .5; uwP.visible = rays.visible = ghostB.visible = rider.userData.ghost.visible = on; under = on && NF.sd < 0;
}
let under = false;
const VP = new T.Matrix4();
function drawScene(target) {
  cam.updateMatrixWorld(); U.uCam.value.copy(cam.position); U.uCx.value = Math.round((kindT ? 40 : lerp(rpos.x, cam.position.x, .4)) / .8) * .8; U.uFocus.value.set(rpos.x, 0, rpos.z, 0);
  waterline(kindT); U.uRes.value.set(target.width, target.height); const v = cam.matrixWorldInverse.clone(); v.elements[12] = v.elements[13] = v.elements[14] = 0; VP.multiplyMatrices(cam.projectionMatrix, v); U.uInv.value.copy(VP).invert(); beam.rotation.y = clock * .55;
  foam.visible = !under; R.setRenderTarget(target); R.setClearColor(0, 1); R.clear(); R.render(scene, cam);
}
let kindT = false;
function postTo(target, src, w, h) {
  const m = mats; m.bright.uniforms.tA.value = src.texture; m.bright.uniforms.uPx.value.set(1.5 / w, 1.5 / h); pass(m.bright, bA);
  const bl = (a, b, dx, dy) => { m.blur.uniforms.tA.value = a.texture; m.blur.uniforms.uDir.value.set(dx / b.width, dy / b.height); pass(m.blur, b); }; bl(bA, bB, 1, 0); bl(bB, bA, 0, 1); bl(bA, bC, 1, 0); bl(bC, bD, 0, 1); bl(bD, bC, 2, 0); bl(bC, bD, 0, 2);
  const f = m.final.uniforms; f.uFlip.value = WS.dir < 0 ? 1 : 0; f.tA.value = src.texture; f.tB.value = bA.texture; f.tC.value = bD.texture; pass(m.final, target);
}
function shoot(w, h, setCam) {      // render one still at its own size
  const keep = { asp: cam.aspect, sp: mats.final.uniforms.uSpeed.value, wt: mats.final.uniforms.uWet.value, wh: mats.final.uniforms.uWhite.value }, a = rt(w, h, { depthBuffer: true, samples: lo ? 0 : 4 }), o = rt(w, h, { type: T.UnsignedByteType }); cam.aspect = w / h; mats.final.uniforms.uSpeed.value = mats.final.uniforms.uWet.value = mats.final.uniforms.uWhite.value = 0; mats.final.uniforms.uAsp.value = w / h; setCam(); cam.updateProjectionMatrix(); drawScene(a); postTo(o, a, w, h);
  const px = new Uint8Array(w * h * 4); R.readRenderTargetPixels(o, 0, 0, w, h, px); a.dispose(); o.dispose(); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h); for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; g.putImageData(im, 0, 0);
  cam.aspect = keep.asp; mats.final.uniforms.uAsp.value = keep.asp; mats.final.uniforms.uSpeed.value = keep.sp; mats.final.uniforms.uWet.value = keep.wt; mats.final.uniforms.uWhite.value = keep.wh; cam.updateProjectionMatrix(); return c;
}
function makeCover(j, pts) {
  const c = $('cover').firstElementChild, g = c.getContext('2d'), now = snap(), l0 = land01; const f = (best && best.f) || rec.filter(o => !o.dead).slice(-30)[0] || now; apply(f); land01 = l0; uniforms(); pose(.016); skiState.on = 0; ski.visible = rope.visible = false;
  let img; try { img = shoot(960, 1200, () => { cam.position.set(rpos.x + 9, Math.max(3, rpos.y + (P.air ? 1.5 : .2)), rpos.z - 12); dry(cam.position, 1.6); cam.up.set(0, 1, 0); cam.lookAt(tgt.set(rpos.x - 1.2, rpos.y + 1.1, rpos.z + 1)); cam.fov = 46; }); g.drawImage(img, 0, 0); } catch (e) { g.fillStyle = '#0a4a58'; g.fillRect(0, 0, 960, 1200); }
  const gr = g.createLinearGradient(0, 0, 0, 1200); gr.addColorStop(0, '#05222f99'); gr.addColorStop(.28, '#05222f00'); gr.addColorStop(.7, '#05222f00'); gr.addColorStop(1, '#05222fd0'); g.fillStyle = gr; g.fillRect(0, 0, 960, 1200); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '700 250px "Barlow Condensed","Arial Narrow",sans-serif'; g.fillText('Nazaré', 480, 222, 880); g.textAlign = 'left';
  const names = Object.keys(log).filter(n => !/release|turn|line/i.test(n)); g.font = '700 84px "Barlow Condensed","Arial Narrow",sans-serif'; g.fillText(names.length ? names[names.length - 1] : 'The drop', 56, 1066, 850); g.font = '500 44px Barlow,sans-serif'; g.fillText(`${SZ.n} at Praia do Norte. Judges gave it ${j.toFixed(2)}.`, 58, 1128, 850); g.fillStyle = '#d9301f'; g.fillRect(56, 948, 90, 12);
  apply(now); Sound.shutter();
}

/* ---------- HUD ---------- */
const mapC = $('map').getContext('2d'); let hudT = 0;
function hud(dt) {
  if ((hudT += dt) < .04) return; hudT = 0; shown = lerp(shown, score, .35); if (score - shown < 2) shown = score; $('score').textContent = Math.round(shown).toLocaleString('en-US'); $('mult').textContent = 'x' + combo; $('mbar').firstElementChild.style.width = clamp(comboT / 5, 0, 1) * 100 + '%'; $('spd').textContent = Math.round((P.air ? Math.hypot(P.vel.x, P.vel.y) : P.S) * 3.6); $('hgt').textContent = Math.max(0, Math.round((rpos.y) * 3.281)); $('bal').firstElementChild.style.width = P.bal + '%'; $('bal').classList.toggle('low', P.bal < 35);
  $('route').style.visibility = save.mode ? 'hidden' : ''; $('route').style.scale = $('map').style.scale = WS.dir < 0 ? '-1 1' : '1 1'; $('route').querySelector('i').style.width = prog * 100 + '%'; if (hintEnd && clock > hintEnd) hint('');
  if (mode === 'tow') { const e = $('tow'), u = towT / TOW; e.children[0].style.cssText = `left:${WIN[0] * 100}%;width:${(WIN[1] - WIN[0]) * 100}%`; e.children[1].style.left = u * 100 + '%'; }
  // the wall seen from the water: breaking part on the left, open face on the right
  const g = mapC, w = 460, h = 172, sx = s => 130 + s * 3.1; g.clearRect(0, 0, w, h); const yy = (s, f) => { const b = W.bOf(s), am = W.amp(s, 0) / Math.max(.2, 1) * (b > 1 ? lerp(1, .45, sst(1, 1.8, b)) : 1); return h - 14 - f * am * 128; };
  g.beginPath(); g.moveTo(0, h - 14); for (let s = -42; s <= 107; s += 3) g.lineTo(sx(s), yy(s, 1)); g.lineTo(w, h - 14); g.closePath(); const gr = g.createLinearGradient(0, 20, 0, h); gr.addColorStop(0, '#2cc4b3e0'); gr.addColorStop(1, '#06303fd0'); g.fillStyle = gr; g.fill();
  g.beginPath(); g.moveTo(0, h - 14); for (let s = -42; s <= -22; s += 2) g.lineTo(sx(s), yy(s, 1)); const e = sx(-20); g.quadraticCurveTo(e + 34, yy(-6, .75), e + 14, h - 14); g.closePath(); g.fillStyle = '#fffffff0'; g.fill();
  g.beginPath(); g.moveTo(sx(-22), yy(-22, 1)); for (let s = -20; s <= 24; s += 2) g.lineTo(sx(s), yy(s, 1)); g.lineWidth = 7; g.strokeStyle = '#fff'; g.stroke();
  const s = W.sOf(P.x), px = clamp(sx(s), 10, w - 12), py = P.air ? 16 : clamp(h - 14 - clamp(rpos.y / (30 * WS.scale), 0, 1.05) * 128, 14, h - 14); g.beginPath(); g.arc(px, py, 11, 0, 7); g.fillStyle = '#d9301f'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke();
}
function show(id) { for (const l of document.querySelectorAll('.layer')) if (l.id !== 'load') l.classList.toggle('on', l.id === id || (id === 'pause' && l.id === 'hud' && 0)); }

/* ---------- step ---------- */
let acc = 0, recA = 0, prevMode = 'ride';
function update(dt) {
  if (mode === 'paused' || mode === 'photo') return;
  if (mode === 'over' || mode === 'replay') { replayStep(dt); land01 = prog; dropsStep(dt); wet = 0; return; }
  const want = !calm && mode === 'ride' && (P.tubeT > .4 ? .72 : P.air && P.vel.y < 5 && P.vel.y > -7 && P.apex - P.y0 > 6 ? .55 : 1) || (mode === 'wipe' && !P.under ? .62 : 1); ts += (want - ts) * Math.min(1, dt * 6); const g = dt * ts; acc += g; clock += g; WS.flow += W.FLOW * g; WS.t = clock;
  if (mode === 'tow') {
    towT += g; const u = towT / TOW; WS.grow = lerp(.5, 1, sst(0, 1, u)); vp = SZ.vp; lead01 = Math.min(1, u); P.S = 17.5; const hw = lerp(-72, -28, u); WS.xc = hw; WS.xl = -hw; P.lead += (inp.x + .12 * Math.sin(clock * 1.3) - P.lead) * Math.min(1, g * 5); P.tr += (P.lead - P.tr) * Math.min(1, g * 4); P.sway += (P.tr * 5.5 - P.sway) * Math.min(1, g * 1.6); P.x = P.sway; P.q = lerp(.142, .236, Math.min(1, u)); P.psi = Math.PI / 2 - P.tr * .32; peak = sst(.3, 1, u); acc = 0; W.frame(P.x, P.q, F); track(g, F); if (inp.jp) { inp.jp = 0; letGo(false); } else if (u >= 1) letGo(true);
  } else if (mode === 'title') titleWave(g);
  while (acc > 1 / 120) { acc -= 1 / 120; const h = 1 / 120; if (mode === 'ride') { waveStep(h); if (mode === 'ride') physics(h); } else if (mode === 'wipe') { waveStep(h); if (mode === 'wipe') wipePhys(h); } else if (mode === 'title' && P.vis) physics(h); }
  if (mode === 'ride') { rideT += g; score += g * 14 * combo * (1 + 2 * sst(45, 10, W.sOf(P.x))); comboT -= g; if (comboT <= 0 && combo > 1) { combo--; comboT = 1.4; } stats.top = Math.max(stats.top, P.air ? 0 : P.S); }
  if (mode === 'ride' || mode === 'wipe') { recA += g; while (recA > 1 / 60) { recA -= 1 / 60; rec.push(snap()); if (rec.length > 60 * 120) rec.splice(0, 600); } }
  if (mode === 'title') land01 = 1; else land01 = prog; wet = Math.max(0, wet - g * .3); shake = Math.max(0, shake - g * 1.6); dunk = Math.max(0, dunk - g * .95); if (mode === 'ride' && !free) slide = Math.min(1, slide + g / 5.5); dropsStep(g);
}
function waveStep(h) {
  WS.grow = Math.min(1, WS.grow + h * .25); peak = Math.min(1, peak + h * .4); const s = W.sOf(P.x), v0 = SZ.vp + Math.min(SZ.up, rideT * SZ.up / 58); lv = v0; let v = lv; if (s > 21) v += Math.min(18, (s - 21) * .5); if (s < 8 && !P.stall) v -= 1.3; if (P.air) v = Math.min(v, lv + 5); else if (Math.cos(P.psi) < .3) v -= 4.5 * (.3 - Math.cos(P.psi)); if (P.tubeT > 0 && s < 2) v = lerp(v, P.S * Math.cos(P.psi) + (s < -12 ? -1.2 : .4), .8); vp = lerp(vp, v, h * 3); { const r = mode === 'ride' ? sst(0, 3.4, rideT) : 1; WS.xc += vp * h * r; WS.xl -= SZ.vp * h * r; }
  if (mode === 'ride') { if (save.mode === 0) { prog = Math.min(1, prog + h / RIDE); if (prog >= 1 && !P.air && P.hop <= 0) { WS.grow = Math.max(.55, WS.grow - h * .5); finish(true); } } else prog = .62 * (1 - Math.exp(-rideT / 60)); }
}
function frame(now) {
  requestAnimationFrame(frame); const ms = now - last; last = now; if (ms > 0 && ms < 400) tune(ms); render(clamp(ms / 1000, 0, .05));
}
function render(dt, skip) {
  pads(); demo = mode === 'title'; update(dt); if (!ready) return; const still = mode === 'paused' || mode === 'photo'; kindT = mode === 'title'; uniforms(kindT); if (!still) { pose(dt); skiStep(mode === 'over' || mode === 'replay' ? 0 : dt * ts); placeGulls(); placeMantas(mode === 'over' || mode === 'replay' ? dt : dt * ts); if (!skip) { trailPass(dt * ts); pass(nrmMat, nrmRT); } }
  const s = W.sOf(P.x); close = kindT ? .25 : sst(60, -10, s);
  if (kindT) camera(dt, 'title'); else if (mode === 'photo') photoCam(); else if (!still) camera(dt, mode === 'over' || mode === 'replay' ? RC[rp.cam] : mode === 'wipe' ? (P.under ? 7 : camI === 2 ? 2 : 1) : mode === 'tow' ? 0 : KIND[camI]);
  if (skip) waterline(kindT); if (under) uwT += dt; else { if (uwT > .1 && mode === 'ride') wet = 1; uwT = 0; }
  const f = mats.final.uniforms; f.uSpeed.value = calm || kindT || mode === 'photo' || camI === 2 && mode !== 'over' ? 0 : clamp((P.S - 13) / 12, 0, 1.4) * (mode === 'over' || mode === 'replay' ? .4 : 1); f.uWet.value = mode === 'photo' || kindT ? 0 : wet; f.uWhite.value = white; f.uSat.value = LIGHTS[save.light].sat * (kindT ? .88 : 1); f.uExp.value = LIGHTS[save.light].exp * (kindT ? .92 : 1) * (mode === 'photo' ? Math.pow(2, +$('pExp').value / 10) : 1);
  if (!skip) { drawScene(main); postTo(null, main, VW, VH); } if (mode === 'ride' || mode === 'tow') hud(dt);
  const live = still ? 0 : kindT ? .45 : mode === 'over' ? .4 : 1; Sound.update({ under, close, tube: P.tube, speed: P.S, carve: P.air ? 0 : P.carve + .15, wet: P.air || P.hop > 0 ? 0 : 1, live, ski: skiState.on && !still && (mode === 'tow' || mode === 'ride') ? Math.max(0, 1 - skiState.away * .2) : 0 });
}

/* ---------- input ---------- */
const keys = {}; let touch = false, gp = {};
const K = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'j' };
function mix() { inp.x = clamp((keys.r ? 1 : 0) - (keys.l ? 1 : 0) + (st.on ? st.x : 0) + (gp.x || 0), -1, 1); inp.tuck = keys.u || gp.u ? 1 : 0; inp.stall = keys.d || gp.d ? 1 : 0; inp.jump = keys.j || gp.j ? 1 : 0; }
const st = { on: false, x: 0, id: -1, cx: 0 };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const k = K[e.code], menu = mode === 'title' || mode === 'over' || mode === 'paused' || mode === 'photo'; if (mode === 'replay') { const c = e.code; if (c === 'KeyC') { e.preventDefault(); if (!e.repeat) repAngle(); } else if (c === 'KeyM') { if (!e.repeat) snd(); } else if (c === 'Escape' || (c === 'Enter' || c === 'Space') && !(document.activeElement instanceof HTMLButtonElement)) { e.preventDefault(); closeReplay(); } return; }
  if (menu && (e.code === 'Space' || e.code === 'Enter') && !(document.activeElement instanceof HTMLButtonElement) && ready) { e.preventDefault(); if (e.repeat) return; Sound.start(); if (mode === 'title' || mode === 'over') begin(); else if (mode === 'paused') resume(); return; }
  if (e.code === 'Escape' || e.code === 'KeyP') { if (mode === 'photo') endPhoto(); else if (mode === 'paused') resume(); else pause(); return; }
  if (menu) return; if (k) { e.preventDefault(); if (k === 'j' && !e.repeat) inp.jp = 1; keys[k] = 1; mix(); }
  else if (e.code === 'KeyC' && !e.repeat) nextCam(); else if (e.code === 'KeyV') back = true; else if (e.code === 'KeyR' && !e.repeat) begin(); else if (e.code === 'KeyM' && !e.repeat) snd(); else if (e.code === 'KeyF' && !e.repeat) { pause(); photo(); }
});
addEventListener('keyup', e => { const k = K[e.code]; if (k) { keys[k] = 0; mix(); } if (e.code === 'KeyV') back = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = 0; st.on = false; back = false; mix(); if (mode === 'ride' || mode === 'tow') pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && (mode === 'ride' || mode === 'tow')) pause(); });
let drag = null;
canvas.addEventListener('pointerdown', e => {
  Sound.start(); if (mode === 'replay') return repAngle(); if (e.pointerType === 'touch') setTouch(); if (mode === 'photo') { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); return; }
  if (e.pointerType === 'touch' && (mode === 'ride' || mode === 'tow') && st.id < 0) { st.on = true; st.id = e.pointerId; st.cx = e.clientX; st.x = 0; const s = $('stick'); s.style.display = 'block'; s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; s.firstElementChild.style.transform = ''; canvas.setPointerCapture(e.pointerId); }
});
canvas.addEventListener('pointermove', e => { if (drag) { orbit.a += (e.clientX - drag.x) * .006 * WS.dir; orbit.e = clamp(orbit.e + (e.clientY - drag.y) * .005, -.35, 1.35); drag = { x: e.clientX, y: e.clientY }; } if (st.on && e.pointerId === st.id) { const d = e.clientX - st.cx; if (Math.abs(d) > 62) st.cx = e.clientX - Math.sign(d) * 62; st.x = clamp(d / 52, -1, 1); if (Math.abs(st.x) < .12) st.x = 0; $('stick').firstElementChild.style.transform = `translateX(${st.x * 36}px)`; mix(); } });
const pu = e => { drag = null; if (e.pointerId === st.id) { st.on = false; st.id = -1; st.x = 0; $('stick').style.display = 'none'; mix(); } }; canvas.addEventListener('pointerup', pu); canvas.addEventListener('pointercancel', pu);
canvas.addEventListener('wheel', e => { if (mode === 'photo') { orbit.d = clamp(orbit.d * (1 + e.deltaY * .001), 3, 60); e.preventDefault(); } }, { passive: false });
function setTouch() { if (!touch) { touch = true; document.documentElement.classList.add('touch'); } } if (matchMedia('(pointer:coarse)').matches) setTouch();
for (const [id, k] of [['pJump', 'j'], ['pTuck', 'u'], ['pStall', 'd']]) { const b = $(id), up = () => { keys[k] = 0; b.classList.remove('dn'); mix(); }; b.addEventListener('pointerdown', e => { e.preventDefault(); keys[k] = 1; if (k === 'j') inp.jp = 1; b.classList.add('dn'); mix(); }); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up); }
function pads() { let p = null; try { p = [...navigator.getGamepads()].find(g => g && g.connected && g.buttons.length > 9); } catch (e) {} if (!p) { if (gp.on) { gp = {}; mix(); } return; } const b = i => p.buttons[i] && p.buttons[i].pressed, n = { on: 1, x: Math.abs(p.axes[0]) > .16 ? p.axes[0] : b(15) ? 1 : b(14) ? -1 : 0, u: b(7) || p.axes[1] < -.6 || b(12), d: b(6) || p.axes[1] > .6 || b(13), j: b(0), s: b(9), y: b(3) }; if (n.j && !gp.j) { if (mode === 'title' || mode === 'over') { Sound.start(); if (ready) begin(); } else inp.jp = 1; } if (n.s && !gp.s) mode === 'paused' ? resume() : pause(); if (n.y && !gp.y) mode === 'replay' ? repAngle() : nextCam(); if (mode === 'replay' && n.j && !gp.j) closeReplay(); gp = n; mix(); }

/* ---------- menus ---------- */
function pause() { if (mode !== 'ride' && mode !== 'tow') return; prevMode = mode; mode = 'paused'; show('pause'); $('bResume').focus({ preventScroll: true }); }
function resume() { mode = prevMode; inp.jp = 0; show('hud'); canvas.focus({ preventScroll: true }); }
function photo() { mode = 'photo'; orbit.a = .75; orbit.e = .12; orbit.d = 11; show('photo'); } function endPhoto() { mode = 'paused'; show('pause'); camSnap = 1; mode = prevMode; camera(.016, prevMode === 'tow' ? 0 : KIND[camI]); mode = 'paused'; }
function nextCam() { camI = (camI + 1) % CAMS.length; save.cam = camI; store(); camSnap = 1; hint(CAMS[camI] + ' camera', 1.5); }
function snd() { save.sound = !Sound.on; Sound.set(save.sound); store(); $('wv').style.display = save.sound ? '' : 'none'; }
function title() { mode = 'title'; front = true; tl = 4.2; skiState.on = 0; WS.dir = 1; free = 0; resetRider(12, .5); P.vis = 0; setSun(); titleWave(0); SZ = SIZES[save.size]; WS.scale = SZ.k; vp = SZ.vp; white = 0; wet = 0; ts = 1; resetDemo(); bestLine(); show('title'); camSnap = 1; }
function closeReplay() { mode = 'over'; show('over'); }
function bestLine() { const b = save.best[save.size + '-' + save.mode]; $('bestL').textContent = 'Best ride, ' + SIZES[save.size].n; $('bestV').textContent = b ? b.toLocaleString('en-US') : 'None yet'; }
function seg(id, names, key, fn) { const e = $(id); names.forEach((n, i) => { const b = document.createElement('button'); b.type = 'button'; b.id = id + i; b.textContent = n; b.setAttribute('aria-pressed', save[key] === i); b.onclick = () => { Sound.start(); Sound.click(); save[key] = i; store(); [...e.children].forEach((c, j) => c.setAttribute('aria-pressed', i === j)); fn(i); bestLine(); }; e.append(b); }); }
seg('oSize', SIZES.map(s => s.n), 'size', i => { SZ = SIZES[i]; WS.scale = SZ.k; vp = SZ.vp; resetDemo(); }); seg('oLight', LIGHTS.map(l => l.n), 'light', i => bakeSky(i)); seg('oMode', MODES, 'mode', () => {}); seg('oQual', QUAL, 'qual', () => { scale = 1; tuned = 0; resize(); });
BOARDS.forEach((b, i) => { const e = document.createElement('button'); e.type = 'button'; e.id = 'oBoard' + i; e.setAttribute('aria-label', ['Red and white', 'Yellow and black', 'Teal and white', 'Black and orange'][i] + ' board'); e.style.background = `linear-gradient(120deg,${b[0]} 50%,${b[1]} 50%)`; e.setAttribute('aria-pressed', save.board === i); e.onclick = () => { Sound.start(); Sound.click(); save.board = i; store(); [...$('oBoard').children].forEach((c, j) => c.setAttribute('aria-pressed', i === j)); setBoard(i); }; $('oBoard').append(e); });
$('keys').innerHTML = [['Pick a side, then carve', 'Left, Right'], ['Tuck for speed', 'Up'], ['Stall into the barrel', 'Down'], ['Jump, or hold to grab', 'Space'], ['Spin in the air', 'Left, Right'], ['Flip in the air', 'Up, Down'], ['Look back', 'V'], ['Camera, and replay angle', 'C'], ['Photo mode', 'F'], ['Restart', 'R'], ['Sound', 'M'], ['Gamepad', 'Stick, A, triggers']].map(k => `<div><span>${k[0]}</span><b>${k[1]}</b></div>`).join('');
const on = (id, f) => $(id).addEventListener('click', () => { Sound.start(); Sound.click(); f(); });
on('bGo', () => ready && begin()); on('bAgain', begin); on('bMenu', title); on('bQuit', title); on('bRestart', begin); on('bResume', resume); on('bPause', pause); on('bCam', nextCam); on('bSnd', snd); on('bPhoto', photo); on('pDone', endPhoto); on('bWatch', () => { mode = 'replay'; startReplay(true); show('replay'); canvas.focus({ preventScroll: true }); }); on('rAng', repAngle); on('rEnd', closeReplay);
on('bFull', () => { const d = document; if (d.fullscreenElement) d.exitFullscreen(); else { const p = d.documentElement.requestFullscreen && d.documentElement.requestFullscreen(); if (p) p.catch(() => { $('bFull').textContent = 'Full screen is blocked here'; }); else $('bFull').textContent = 'Full screen is blocked here'; } });
$('pLens').oninput = e => { lens = +e.target.value; $('pLensV').textContent = lens + ' mm'; };
let dl = null; (async () => { try { dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null; } catch (e) {} if (dl) $('bSave').hidden = $('pSave').hidden = false; })();
const saveCanvas = (c, name, b) => c.toBlob(async bl => { const t = b.dataset.t || (b.dataset.t = b.textContent); try { await dl.save({ filename: name, data: bl }); b.textContent = 'Saved'; } catch (e) { b.textContent = 'Not saved'; } setTimeout(() => { b.textContent = t; }, 1800); }, 'image/jpeg', .94);
on('bSave', () => dl && saveCanvas($('cover').firstElementChild, 'nazare-cover.jpg', $('bSave')));
on('pSave', () => { if (!dl) return; const a = innerWidth / innerHeight, w = a >= 1 ? 3840 : Math.round(3840 * a); Sound.shutter(); saveCanvas(shoot(w, Math.round(w / a), photoCam), 'nazare-photo.jpg', $('pSave')); });
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (ready) resize(); }, 120); });

/* ---------- boot ---------- */
let ready = false; const prg = (v, t) => { $('bar').firstElementChild.style.width = v * 100 + '%'; if (t) $('loadT').textContent = t; }, tick = () => new Promise(r => setTimeout(r, 16));
(async () => {
  try {
    if (!save.sound) { Sound.set(false); $('wv').style.display = 'none'; }
    prg(.08, 'Shaping the wave'); await tick(); U.uVol.value = buildVolume(); prg(.2); await tick(); buildScene(); prg(.4, 'Building the headland'); await tick(); resize(); title();
    prg(.45, 'Rolling in the clouds'); await tick(); await bakeSky(save.light, v => prg(.45 + v * .4)); prg(.88, 'Warming up the ski'); await tick(); try { await R.compileAsync(scene, cam); } catch (e) {} pass(nrmMat, nrmRT); uniforms(true); pose(.016); ski.visible = rope.visible = true; camera(0, 'title'); drawScene(main); await tick();
    ready = true; prg(1); if (R.info.programs.some(p => p.diagnostics && !p.diagnostics.runnable)) throw new Error('shader'); $('load').classList.remove('on'); if (!testing) requestAnimationFrame(t => { last = t; frame(t); });
  } catch (e) { console.error(e); fail('The graphics setup failed on this device. Updating the browser or graphics driver usually fixes it.'); }
})();
window.Nazare = { get tl() { return tl; }, set tl(v) { tl = v; }, get foam() { return foam; }, get mist() { return mist; }, mantaGo, get MA() { return MA; }, NF, U, cam, set dunk(v) { dunk = v; }, get free() { return free; }, get rideT() { return rideT; }, get drops() { return drops; }, get spray() { return spray; }, get water() { return water; }, render, begin, title, letGo, inp, P, WS, get mode() { return mode; }, set cam(v) { camI = v; camSnap = 1; }, get score() { return score; }, get stats() { return stats; }, get prog() { return prog; }, set prog(v) { prog = v; }, light: i => { save.light = i; return bakeSky(i); }, F, get fps() { return fps; }, get rec() { return rec; }, get ready() { return ready; }, finish, wipe, pause, photo, orb(a, e, d) { orbit.a = a; orbit.e = e; orbit.d = d; }, unphoto() { endPhoto(); resume(); } };
})();
