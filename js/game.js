(() => {
'use strict';
const T = THREE, V3 = T.Vector3, W = Wave, WS = W.S, { clamp, lerp, sst } = W, $ = id => document.getElementById(id);
const fail = m => { $('loadT').textContent = m; $('bar').hidden = true; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const Q = new URLSearchParams(location.search), testing = Q.has('test'), lo = testing && !Q.has('hq');

/* ---------- saved choices ---------- */
const KEY = 'nazare-v1';
let save = { size: 2, light: 0, mode: 0, board: 0, qual: 0, cam: 0, look: 0, water: 1, fov: 98, best: {}, found: {}, duck: 0, help: 1, rise: 0, miss: 0, tubes: 0, dare: 1, dares: 0, med: {}, life: {}, sound: true, vol: 100, verse: 60, rides: 0, surfs: 0 };
try { save = Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
Object.assign(save, { mode: 0, size: 0, water: 0, look: 0 });      // every visit opens the same way: Lighthouse, 60 ft, glassy, real. Medals, records and settings are kept
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };

const TN = { cs: 23.5, ck: 1.1, ss: 24.5, judge: 150000, je: 220000, jw: 62000, jf: 110000, tb: .5, tt: 2.8, b0: 2.4, b1: 1.7 };      // how speed and hard turns wear at your balance
/* ---------- choices ---------- */
const SIZES = [{ n: '60 ft', ft: 60, k: .6, vp: 15, up: 4 }, { n: '80 ft', ft: 80, k: .8, vp: 16.2, up: 6 }, { n: '100 ft', ft: 100, k: 1, vp: 17.4, up: 6.4 }];
const c3 = (r, g, b) => new V3(r, g, b);
const LIGHTS = [
  { n: 'Afternoon', sun: [.42, .50, .86], sunC: c3(12, 9.9, 7.1), zen: c3(.020, .125, .35), hor: c3(.36, .53, .70), amb: c3(.40, .54, .72), cloud: .16, haze: .00013, glow: 1.25, deep: c3(.004, .030, .066), scat: c3(.012, .335, .315), exp: 1.0, night: 0, sat: 1.12, grade: c3(.88, .98, 1.07) },
  { n: 'Sunset', sun: [.50, .135, .86], sunC: c3(13, 6.2, 2.5), zen: c3(.085, .15, .36), hor: c3(.98, .56, .34), amb: c3(.38, .36, .46), cloud: .30, haze: .00020, glow: 1.5, deep: c3(.006, .030, .058), scat: c3(.022, .42, .38), exp: 1.12, night: 0, sat: 1.12, grade: c3(.94, .94, 1.08) },
  { n: 'Overcast', sun: [.10, .62, .78], sunC: c3(2.7, 2.8, 2.9), zen: c3(.20, .26, .32), hor: c3(.47, .53, .56), amb: c3(.42, .49, .54), cloud: .95, haze: .00042, glow: .5, deep: c3(.009, .046, .062), scat: c3(.026, .40, .39), exp: 1.0, night: 0, sat: .86, grade: c3(.92, 1, 1.05) },
  { n: 'Full moon', sun: [.40, .55, .80], sunC: c3(1.15, 1.35, 1.75), zen: c3(.006, .014, .040), hor: c3(.035, .062, .105), amb: c3(.044, .071, .122), cloud: .35, haze: .00018, glow: 1.1, deep: c3(.004, .024, .050), scat: c3(.010, .36, .42), exp: 2.5, night: 1, sat: .95, grade: c3(.82, .95, 1.18) }];
/* who is surfing, and on what: a character, and the board each one last picked */
if (!Array.isArray(save.bd)) save.bd = [clamp(save.board | 0, 0, 4), 0, 0, 0]; save.who = clamp(save.who | 0, 0, Riders.LIST.length - 1); let RF = Riders.feel(save.who, 0);
const brdI = (w = save.who) => clamp(save.bd[w] | 0, 0, Riders.boards(w).length - 1), brd = () => Riders.boards(save.who)[brdI()], brdKey = () => save.who + '-' + brdI();
const QUAL = ['Auto', 'Fast', 'Native', 'Ultra'], MODES = ['Lighthouse', 'Endless', 'Free world', 'Hydrofoil', 'Contest'], CAMS = ['Chase', 'First person', 'Wide', 'Lighthouse', 'In the water'], KIND = [0, 3, 1, 2, 6], VIEW = [1, 0, 2, 3, 4];      // C flips between the first two; keys 1 to 5 reach them all, in the order of VIEW
const RIDE = 70;
/* What the wind is doing to the water, whatever the light. back and front set how tightly the waves are packed. */
const WATER = [{ n: 'Glassy', chop: .05, sea: .10, rip: .035, foamy: .30, mist: .42, swell: 1, back: 170, front: 150, hw: 0 }, { n: 'Windy', chop: 1, sea: 1, rip: 1, foamy: 1, mist: 1, swell: 1, back: 170, front: 150, hw: 0 }, { n: 'Storm', chop: 2.3, sea: 2.5, rip: 1.35, foamy: 1.7, mist: 2.1, swell: 1.9, back: 112, front: 98, hw: 16 }];
let WT = WATER[1];
function setWater(i) {
  WT = WATER[i] || WATER[1]; WS.chop = WT.chop; WS.sea = WT.sea; U.uChop.value = WT.chop; U.uSea.value = WT.sea; U.uRip.value = WT.rip; U.uFoamy.value = WT.foamy; U.uMistK.value = WT.mist; U.uSwell.value = WT.swell;
  if (W.BK !== WT.back) { W.build(WT.back, WT.front); if (U.uTab.value) { U.uTab.value.needsUpdate = U.uTabN.value.needsUpdate = true; foamTex(); } }
}
function foamTex() { let t = U.uFT.value; if (!t) { t = U.uFT.value = new T.DataTexture(new Uint16Array(W.foamT.length), W.FW, W.NB, T.RGBAFormat, HF); t.minFilter = t.magFilter = T.LinearFilter; } const h = t.image.data; for (let i = 0; i < h.length; i++) h[i] = T.DataUtils.toHalfFloat(W.foamT[i]); t.needsUpdate = true; }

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
  uFoam: { value: null }, uNrm: { value: null }, uTab: { value: null }, uCm: { value: 0 }, uK: { value: 0 }, uWeb: { value: new T.Vector4(.5, .52, 0, 0) }, uFlk: { value: 0 }, uSt: { value: 0 }, uGw: { value: 0 }, uGs: { value: 0 }, uBeat: { value: 0 }, uP: { value: Array.from({ length: 6 }, () => c3(1, 1, 1)) }, uChop: { value: 1 }, uSea: { value: 1 }, uRip: { value: 1 }, uFoamy: { value: 1 }, uMistK: { value: 1 }, uSwell: { value: 1 }, uFT: { value: null }, uSteps: { value: 44 }, uTabN: { value: null }, uEnv: { value: null }, uTrail: { value: null }, uVol: { value: null }, uZo: { value: 0 }, uMo: { value: 0 }, uWide: { value: 0 }, uXc: { value: 0 }, uXl: { value: -900 }, uDir: { value: 1 }, uUw: { value: 0 }, uWPl: { value: new T.Vector4(0, 1, 0, 0) }, uSunU: { value: c3(0, 1, 0) }, uLace: { value: 0 }, uLand: { value: new T.Vector2(1e4, 1e4) }, uInv: { value: new T.Matrix4() }, uGrow: { value: 1 }, uScale: { value: 1 }, uFlow: { value: 0 }, uSect: { value: 1 },
  uCam: { value: c3(0, 0, 0) }, uCx: { value: 0 }, uDeep: { value: c3(0, 0, 0) }, uScat: { value: c3(0, 0, 0) }, uScatS: { value: c3(0, 0, 0) }, uFocus: { value: new T.Vector4() }, uTrailSize: { value: TRAIL }, uRider: { value: new T.Vector4() }, uVp: { value: 17 }, uPeak: { value: 1 }, uRes: { value: new T.Vector2(1, 1) } };
const mat = (vs, fs, extra = {}, o = {}) => new T.ShaderMaterial(Object.assign({ vertexShader: '#define VERT\n' + vs.replace(/gl_FragCoord/g, 'vec4(0.)'), fragmentShader: fs, uniforms: Object.assign({}, U, extra) }, o));
const solid = o => mat(GL.solidV, GL.solidF, Object.assign({ uTint: { value: c3(1, 1, 1) }, uGloss: { value: o.gloss ?? .2 }, uRock: { value: o.rock || 0 }, uEmit: { value: o.emit || 0 }, uGhost: { value: o.ghost || 0 }, uVar: { value: 0 }, uEcho: { value: -1 }, uBrk: { value: 0 }, uAcc: { value: c3(1, 1, 1) } }, o.extra), Object.assign({ defines: o.defines || {} }, o.ghost ? { transparent: true, depthWrite: false, depthFunc: T.GreaterDepth, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor } : {}));
Models.setMaterial(solid);
const quadG = new T.PlaneGeometry(2, 2), quadS = new T.Scene(), quadM = new T.Mesh(quadG), quadC = new T.Camera(); quadM.frustumCulled = false; quadS.add(quadM);
const pass = (m, target, clear) => { quadM.material = m; R.setRenderTarget(target); if (clear) R.clear(); R.render(quadS, quadC); };
const rt = (w, h, o = {}) => new T.WebGLRenderTarget(w, h, Object.assign({ type: HF, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }, o));

/* ---------- scene ---------- */
const scene = new T.Scene(), cam = new T.PerspectiveCamera(66, 1, .25, 14000);
let surge, foam, mist, nrmRT, nrmMat, ghostB, uwP, rays, mantas = [], water, sky, land, rider, board, rig, ski, rope, spray, drops, gulls, beam, flash, trailRT, trailS, trailC, trailMesh, fadeMat, envRT, main, bA, bB, bC, bD, mats = {};
const DROPS = 1500, dp = new Float32Array(DROPS * 4), da = new Float32Array(DROPS * 2), dl3 = new Float32Array(DROPS * 3), dv = new Float32Array(DROPS * 5); let di = 0;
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
function buildWater(part = 'all', d = 1, nq0 = 184, ST = 6) {   // all: one wave and the sea around it. cell: one wave of a train. rear, front: the sea beyond the train
  const xs = [], qs = []; let x = 0; const half = []; while (x < 6500) { half.push(x); if (x > 90) d *= 1.09; x += d; }
  for (let i = half.length - 1; i > 0; i--) xs.push(-half[i]); xs.push(...half);
  const rear = part === 'all' || part === 'rear', front = part === 'all' || part === 'front', cell = part === 'all' || part === 'cell'; if (rear) for (let i = 72; i > 0; i--) qs.push(-i / 72); if (cell) for (let i = 0; i < nq0; i++) { const u = i / (nq0 - 1); qs.push(u < .12 ? u / .12 * .16 : u < .90 ? .16 + (u - .12) / .78 * .70 : .86 + (u - .90) / .10 * .14); } else qs.push(part === 'rear' ? 0 : 1); if (front) for (let i = 1; i <= 104; i++) qs.push(1 + i / 104);
  const nx = xs.length, nq = qs.length, P = new Float32Array(nx * nq * 3), I = new Uint32Array((nx - 1) * (nq - 1) * 6); let o = 0;
  for (let j = 0; j < nq; j++) for (let i = 0; i < nx; i++) { P[o++] = xs[i]; P[o++] = qs[j]; P[o++] = 0; }
  const tiles = []; o = 0; for (let k = 0; k < nx - 1; k += ST) { const e = Math.min(k + ST, nx - 1); tiles.push([xs[k], xs[e], o]); for (let j = nq - 2; j >= 0; j--) for (let i = k; i < e; i++) { const a = j * nx + i, b = a + 1, c = a + nx, e = c + 1; I[o++] = a; I[o++] = b; I[o++] = c; I[o++] = b; I[o++] = e; I[o++] = c; } }
  tiles.push([0, 0, o]); const g = new T.BufferGeometry(); g.userData.tiles = tiles; g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setIndex(new T.BufferAttribute(I, 1)); return g;
}
/* The sea is drawn in slices along the wave, and only from the first slice in view to the last. */
const slM = new T.Matrix4(), slF = new T.Frustum(), slB = new T.Box3();
function sliced(m, band) {
  m.onBeforeRender = (r, s, c) => {
    const t = m.geometry.userData.tiles, k = WS.scale, z = m.material.uniforms.uZo.value, x = U.uCx.value; slF.setFromProjectionMatrix(slM.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); slB.min.set(0, -16, band < 0 ? z - 7300 : band ? z + (W.BK - 8) * k : z - (W.FR + 10) * k); slB.max.set(0, 70 * k + 10, band < 0 ? z - (W.FR - 8) * k : band ? z + 7300 : z + (W.BK + 10) * k);
    let a = -1, b = -1; for (let i = 0; i < t.length - 1; i++) { slB.min.x = x + t[i][0] - 14; slB.max.x = x + t[i][1] + 14; if (slF.intersectsBox(slB)) { if (a < 0) a = i; b = i + 1; } } m.geometry.setDrawRange(a < 0 ? 0 : t[a][2], a < 0 ? 0 : t[b][2] - t[a][2]);
  }; return m;
}
function inst(n, attrs) { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (const k in attrs) g.setAttribute(k, attrs[k]); g.instanceCount = n; return g; }
const premul = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };

const soft = Object.assign({}, premul, { blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor });     // too fine to be given an ink line
function buildScene(step) {
  U.uTab.value = dataTex(W.pos); U.uTabN.value = dataTex(W.nor);
  const gen = (fs, n, type) => { const r = rt(n, n, { type, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, anisotropy: Math.min(8, maxAni) }); pass(new T.ShaderMaterial({ vertexShader: GL.quadV, fragmentShader: fs }), r); return r.texture; };
  MS.pal.forEach((c, i) => { U.uP.value[i] = c; }); U.uFoam.value = gen(GL.foamGen, 1024, T.UnsignedByteType);
  nrmRT = rt(256, 256, { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, anisotropy: Math.min(8, maxAni) }); nrmMat = new T.ShaderMaterial({ vertexShader: GL.quadV, fragmentShader: GL.nrmGen, uniforms: { uTime: U.uTime }, depthTest: false, depthWrite: false }); U.uNrm.value = nrmRT.texture;
  foamTex();
  sky = new T.Mesh(quadG, mat(GL.skyV, GL.skyF, { uTear: { value: new T.Vector4(.3, .16, .6, 1) }, uRift: { value: c3(0, 0, 1) } }, { depthWrite: false, depthFunc: T.LessEqualDepth })); sky.frustumCulled = false; sky.renderOrder = 5; scene.add(sky);
  water = sliced(new T.Mesh(buildWater('cell'), mat(GL.waterV, GL.waterF, {}, { side: T.DoubleSide })), 0); for (const [p, b] of [['front', -1], ['rear', 1]]) { const e = sliced(new T.Mesh(buildWater(p), water.material), b); e.frustumCulled = false; e.renderOrder = 1.1; water.add(e); } water.frustumCulled = false; water.renderOrder = 1; scene.add(water);
  { // broken water volume, and the sheets of mist off the lip
    const grid = (nx, ny, fx, fy) => { const P = [], I = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) P.push(fx(i / nx), fy(j / ny), 0); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, e = c + 1; I.push(a, b, c, b, e, c); } return [P, I]; };
    const [fp, fi] = grid(230, 74, u => { const v = u * 2 - 1; return 330 * Math.sign(v) * Math.pow(Math.abs(v), 1.25); }, v => -78 + 168 * v), fg = new T.BufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute(fp, 3)); fg.setIndex(fi);
    foam = new T.Mesh(fg, mat(GL.foamV, GL.foamF, {}, Object.assign({ side: T.DoubleSide, defines: { STEPS: lo ? 26 : 44 } }, premul))); foam.frustumCulled = false; foam.renderOrder = 6.5; scene.add(foam);
    const [mp, mi] = grid(124, 15, u => u, v => Math.pow(v, 1.3)), mg = new T.InstancedBufferGeometry(), NL = 7, la = []; mg.setAttribute('position', new T.Float32BufferAttribute(mp, 3)); mg.setIndex(mi); for (const s of [-1, 1]) for (let i = 0; i < NL; i++) la.push(i / (NL - 1), s); mg.setAttribute('lay', new T.InstancedBufferAttribute(new Float32Array(la), 2)); mg.instanceCount = NL * 2;
    mist = new T.Mesh(mg, mat(GL.mistV, GL.mistF, {}, Object.assign({ side: T.DoubleSide }, premul, { blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }))); mist.frustumCulled = false; mist.renderOrder = 6.8; scene.add(mist);
  }
  land = Models.headland(); land.traverse(o => { if (o.isMesh) { o.frustumCulled = true; if (o.isInstancedMesh) o.computeBoundingSphere(); } }); scene.add(land);
  { // where the rock meets open water, walking round the point
    const st = [], PER = 34, F = Models.FORT; for (let k = 0; k < 15; k++) { const a = -.55 + k / 14 * (Math.PI + 1.1), c = Math.cos(a), s2 = Math.sin(a); let r = 30, h = 1; while (r < 140 && (h = Models.landH(F.x + c * r, F.z + s2 * r)) > .8) r += 1.5; if (r < 138) st.push([F.x + c * (r - 1), F.z + s2 * (r - 1), (k * .381966) % 1, a]); }
    const n = st.length * PER, a1 = new Float32Array(n * 4), a2 = new Float32Array(n * 4); let sr = 7; const rd = () => (sr = sr * 16807 % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { for (let k = 0; k < 4; k++) a1[i * 4 + k] = rd(); a2.set(st[i / PER | 0], i * 4); }
    surge = new T.Mesh(inst(n, { seed: new T.InstancedBufferAttribute(a1, 4), site: new T.InstancedBufferAttribute(a2, 4) }), mat(GL.surgeV, GL.sprayF, {}, soft)); surge.frustumCulled = false; surge.renderOrder = 6.9; land.add(surge);
  }
  rig = new T.Group(); scene.add(rig); setRider();
  ski = Models.jetski(); scene.add(ski); rope = new T.Mesh(Models.paint(new T.CylinderGeometry(.025, .025, 1, 6), '#f2d64a'), solid({ gloss: .2 })); rope.frustumCulled = false; scene.add(rope);
  gulls = Models.gulls(9); scene.add(gulls);
  const NS = 4600, sd = new Float32Array(NS * 4), kd = new Float32Array(NS); let s = 1; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < NS; i++) { for (let k = 0; k < 4; k++) sd[i * 4 + k] = rn(); kd[i] = i < 1900 ? 0 : i < 3300 ? 1 : 2; }
  spray = new T.Mesh(inst(NS, { seed: new T.InstancedBufferAttribute(sd, 4), kind: new T.InstancedBufferAttribute(kd, 1) }), mat(GL.sprayV, GL.sprayF, {}, soft)); spray.frustumCulled = false; spray.renderOrder = 7; scene.add(spray);
  drops = new T.Mesh(inst(DROPS, { ip: new T.InstancedBufferAttribute(dp, 4).setUsage(T.DynamicDrawUsage), ia: new T.InstancedBufferAttribute(da, 2).setUsage(T.DynamicDrawUsage), iv: new T.InstancedBufferAttribute(dl3, 3).setUsage(T.DynamicDrawUsage) }), mat(GL.dropV, GL.sprayF, {}, soft)); drops.frustumCulled = false; drops.renderOrder = 8; scene.add(drops);
  const add = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor };
  // the world under the surface
  const NU = 3400, us = new Float32Array(NU * 4), uk = new Float32Array(NU); for (let i = 0; i < NU; i++) { for (let k = 0; k < 4; k++) us[i * 4 + k] = rn(); uk[i] = i < 420 ? 2 : i < 1500 ? 0 : 1; }
  uwP = new T.Mesh(inst(NU, { seed: new T.InstancedBufferAttribute(us, 4), kind: new T.InstancedBufferAttribute(uk, 1) }), mat(GL.uwV, GL.uwF, {}, soft)); uwP.frustumCulled = false; uwP.renderOrder = 10; uwP.visible = false; scene.add(uwP);
  rays = new T.Mesh(quadG, mat(GL.skyV, GL.raysF, {}, Object.assign({ depthTest: false }, add))); rays.frustumCulled = false; rays.renderOrder = 9; rays.visible = false; scene.add(rays);
  const mg = Models.manta(); for (let i = 0; i < 3; i++) { const g = new T.Group(), ex = { uFlap: { value: 0 } }, a = new T.Mesh(mg, solid({ gloss: .25, defines: { MANTA: 1 }, extra: ex })), b = new T.Mesh(mg, solid({ gloss: .25, defines: { MANTA: 1, GHOST: 1 }, extra: ex, ghost: 2 })); a.frustumCulled = b.frustumCulled = false; b.renderOrder = 6; a.material.side = T.DoubleSide; g.add(a, b); g.visible = false; g.userData = { flap: ex.uFlap }; scene.add(g); mantas.push(g); }
  { const st = new T.Mesh(land.userData.fort.shadows, mat(GL.standV, GL.standF, {}, Object.assign({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: T.DoubleSide }, soft))); st.frustumCulled = false; st.renderOrder = 1; land.userData.fort.group.add(st); }
  const fl = land.userData.flashes; flash = new T.Mesh(inst(fl.length / 4, { fl: new T.InstancedBufferAttribute(fl, 4) }), new T.ShaderMaterial(Object.assign({ vertexShader: GL.flashV, fragmentShader: GL.flat, uniforms: { uTime: U.uTime, uFl: { value: 1 }, uFlC: { value: c3(6, 7, 8) } } }, add))); flash.frustumCulled = false; flash.renderOrder = 9; land.add(flash);
  const cone = new T.ConeGeometry(26, 700, 24, 1, true); cone.translate(0, -350, 0); cone.rotateX(-Math.PI / 2);
  beam = new T.Mesh(cone, new T.ShaderMaterial(Object.assign({ side: T.DoubleSide, vertexShader: 'varying float vZ; void main(){ vZ=length(position)/700.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float vZ; void main(){ gl_FragColor=vec4(vec3(1.,.82,.5)*.055*pow(1.-min(vZ,1.),2.),1.); }' }, add))); beam.frustumCulled = false; beam.renderOrder = 9; beam.position.copy(land.userData.lamp); land.add(beam);
  // foam memory
  trailRT = rt(1536, 1536, { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, anisotropy: Math.min(4, maxAni) }); U.uTrail.value = trailRT.texture;
  trailS = new T.Scene(); trailC = new T.Camera(); trailMesh = new T.Mesh(inst(STAMPS, { st: new T.InstancedBufferAttribute(stA, 4).setUsage(T.DynamicDrawUsage) }), new T.ShaderMaterial({ vertexShader: GL.trailV, fragmentShader: GL.trailF, uniforms: { uTrailSize: U.uTrailSize }, transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendEquation: T.MaxEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor })); trailMesh.frustumCulled = false; trailS.add(trailMesh);
  fadeMat = new T.ShaderMaterial({ vertexShader: GL.quadV, fragmentShader: 'uniform vec3 k; void main(){ gl_FragColor=vec4(k,1.); }', uniforms: { k: { value: c3(1, 1, 1) } }, transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.ZeroFactor, blendDst: T.SrcColorFactor });
  R.setRenderTarget(trailRT); R.setClearColor(0, 0); R.clear();
  const pm = (fs, u) => new T.ShaderMaterial({ vertexShader: GL.quadV, fragmentShader: fs, uniforms: Object.assign({ tA: { value: null }, uRS: { value: new T.Vector2(1, 1) }, uPx: { value: new T.Vector2() } }, u), depthTest: false, depthWrite: false });
  mats.bright = pm(GL.bright, {}); mats.blur = pm(GL.blur, { uDir: { value: new T.Vector2() } });
  mats.final = pm(GL.final, { tB: { value: null }, tC: { value: null }, uFoam: U.uFoam, uTime: U.uTime, uWet: { value: 0 }, uVig: { value: .34 }, uExp: { value: 1 }, uWhite: { value: 0 }, uAsp: { value: 1 }, uSpeed: { value: 0 }, uSat: { value: 1 }, uGrade: { value: c3(1, 1, 1) }, uSunS: { value: new T.Vector2() }, uFlare: { value: 0 }, uInv: U.uInv, uWPl: U.uWPl, uCam: U.uCam, uUw: U.uUw, uFlip: { value: 0 } });
  mats.env = mat(GL.quadV, GL.envF, { uSun: { value: sunW }, uSunCol: { value: sunCW }, uDir: { value: 1 }, uUw: { value: 0 }, uCm: { value: 0 } });
}
const sunW = c3(0, 1, 0), sunCW = c3(1, 1, 1);
function setRider() {
  const L = Riders.LIST[save.who], b = brd(), g = Riders.geo(save.who, brdI()), o = { accent: L.acc || b.c[3], kit: L.kit, ghost: 1 }; RF = Riders.feel(save.who, brdI()); if (board && board.userData.own) board.geometry.dispose(); rig.clear();
  const tx = Riders.tex(save.who, brdI()); if (g) { board = new T.Mesh(g, solid(tx ? { gloss: .8, defines: { BTEX: 1 }, extra: { uBt: { value: tx } } } : { gloss: .5 })); board.frustumCulled = false; } else { board = Models.board(b.c[0], b.c[1], b.c[2]); board.userData.own = 1; } if (rider) Models.dress(rider, o); else rider = Models.rider(o);
  ghostB = new T.Mesh(board.geometry, solid({ gloss: .8, ghost: 1, defines: { GHOST: 1 } })); ghostB.frustumCulled = false; ghostB.renderOrder = 6; rig.add(board, rider, ghostB); for (const e of MS.echo) Models.dress(e.g, o); setRide();
}
/* The sky, clouds included, is ray marched once per light setting, in strips so the driver never stalls. */
let envJob = 0;
/* From the cliff the light falls on the face of the wave, as it does in photographs from the fort. On the water you ride toward it. */
const sunT = c3(0, 1, 0); let front = false;
function setSun() { const s = front ? sunT.set(-Math.abs(sunW.x) - .25, sunW.y + .06, -.42).normalize() : sunW; U.uSunCol.value.copy(sunCW).multiplyScalar(front ? .56 : 1); U.uScat.value.copy(LIGHTS[save.light].scat).multiplyScalar(front ? 1.75 : 1); U.uDir.value = WS.dir; U.uSun.value.set(s.x * WS.dir, s.y, s.z); const h = Math.hypot(s.x, s.z) / 1.33; U.uSunU.value.set(s.x * WS.dir / 1.33, Math.sqrt(1 - h * h), s.z / 1.33); }
async function bakeSky(i, onP) {
  const L = LIGHTS[i], job = ++envJob, s = new V3(...L.sun).normalize(); sunW.copy(s); setSun(); sunCW.copy(L.sunC); setSun(); U.uZen.value.copy(L.zen); U.uHor.value.copy(L.hor); U.uAmb.value.copy(L.amb); U.uCloud.value = L.cloud; U.uHaze.value = L.haze; U.uGlow.value = L.glow; U.uNight.value = L.night; U.uDeep.value.copy(L.deep); U.uScatS.value.copy(L.scat);
  mats.final.uniforms.uExp.value = L.exp; mats.final.uniforms.uSat.value = L.sat; mats.final.uniforms.uGrade.value.copy(L.grade); beam.visible = (L.night > 0 || i === 2); flash.material.uniforms.uFl.value = L.night ? 1.5 : .7;
  const w = lo ? 1024 : 4096, h = lo ? 256 : 1024, n = lo ? 2 : 16;
  const nw = rt(w, h, { wrapS: T.RepeatWrapping, generateMipmaps: false, minFilter: T.LinearMipmapLinearFilter }); nw.scissorTest = true;      // painted out of sight, shown when it is finished
  for (let k = 0; k < n; k++) { nw.scissor.set(k * w / n, 0, w / n, h); nw.viewport.set(0, 0, w, h); if (k === n - 1) nw.texture.generateMipmaps = true; pass(mats.env, nw); if (onP) onP((k + 1) / n); await new Promise(r => setTimeout(r, 0)); if (job !== envJob) { nw.dispose(); return; } }
  nw.scissorTest = false; const old = envRT; envRT = nw; U.uEnv.value = envRT.texture; if (old) old.dispose();
}

/* ---------- resolution ---------- */
/* The buffers are made once at full size. When frames run long only the drawn area shrinks, a little at a time, so quality
   moves without a hitch. The buffers themselves are rebuilt smaller only if the drawn area stays small for a long time. */
let scale = 1, base = 1, fps = 60, VW = 1, VH = 1, RW = 1, RH = 1;
function resize() {
  const w = innerWidth || 800, h = innerHeight || 600, dpr = devicePixelRatio || 1; let r = Math.min(dpr, 2);
  if (save.qual === 1) r = Math.min(1, dpr) * .75; else if (save.qual === 2) r = dpr; else if (save.qual === 3) r = Math.max(dpr, 1) * 1.5;
  if (save.qual === 0) r *= base; const cap = (save.qual === 3 ? 3840 : save.qual === 2 ? 3200 : 2880) / Math.max(w, h); r = Math.max(.4, Math.min(r, cap)); if (testing) r = +(Q.get('r') || 1);
  R.setPixelRatio(1); R.setSize(Math.round(w * r), Math.round(h * r), false); VW = Math.round(w * r); VH = Math.round(h * r);
  for (const t of [main, bA, bB, bC, bD]) t && t.dispose();
  main = rt(VW, VH, { depthBuffer: true, samples: lo ? 0 : save.qual === 1 || r >= 1.75 && save.qual === 0 ? 2 : 4 }); const q = (d) => rt(Math.max(2, VW / d | 0), Math.max(2, VH / d | 0)); bA = q(4); bB = q(4); bC = q(12); bD = q(12);
  cam.aspect = w / h; mats.final.uniforms.uAsp.value = w / h; cam.updateProjectionMatrix(); drawArea();
}
function drawArea() { const k = save.qual === 0 && !testing ? scale : 1; RW = Math.max(2, Math.round(VW * k)); RH = Math.max(2, Math.round(VH * k)); main.viewport.set(0, 0, RW, RH); main.scissor.set(0, 0, RW, RH); main.scissorTest = k < 1; U.uSteps.value = save.qual === 1 ? 24 : lerp(26, 44, sst(.5, 1, k * base)); }
let bestMs = 17, msAvg = 16.7, tuneT = 0, lowT = 0, okT = 0, warm = 0;
function tune(ms) {
  msAvg = lerp(msAvg, ms, .06); fps = 1000 / msAvg; if (save.qual !== 0 || testing || document.hidden) return; if (++warm < 40) { msAvg = ms; return; }
  bestMs = Math.max(6.8, Math.min(bestMs * 1.0004, msAvg)); tuneT += ms; if (tuneT < 180) return; tuneT = 0;
  // aim for the refresh rate of the screen while the picture is still sharp, and for a steady 60 below that
  const goal = scale * base > .72 ? Math.min(16.9, bestMs * 1.06) : 16.9, was = scale;
  if (msAvg > goal * 1.07) { scale = Math.max(.5, scale * clamp(Math.sqrt(goal / msAvg), .90, .985)); okT = 0; } else if (msAvg < goal * 1.02 && ++okT > 14 && scale < 1) { scale = Math.min(1, scale * 1.015); okT = 8; }
  if (scale !== was) drawArea(); lowT = scale < .62 ? lowT + 1 : 0; if (lowT > 40 && base > .5) { base *= .66; scale = Math.min(1, scale / .66); lowT = 0; warm = 0; resize(); }
}

/* ---------- game state ---------- */
let mode = 'title', clock = 0, ts = 1, last = 0, SZ = SIZES[2], land01 = 0, vp = 17, camI = clamp(save.cam | 0, 0, 1), back = false, score = 0, shown = 0, combo = 1, comboT = 0, rideT = 0, prog = 0, peak = 1, hold = 0, white = 0, wet = 0, shake = 0, rec = [], log = {}, best = null, stats = { top: 0, tube: 0, air: 0, spin: 0, tricks: 0, drop: 0, multi: 1 }, ended = false, tutorial = 0, hintT = 0, towT = 0, endMsg = '';
const P = {};
const F = {}, F2 = {}, TP = { x: 0, y: 0, z: 0 };
let tl = 4.2, tv = 0; const TL = 27;
let free = 0, lead01 = 0, slide = 0, uwT = 0, wasUw = 0, dunk = 0;
const cin = { x: 0, tuck: 0, stall: 0, jump: 0, jp: 0 };
const inp = { x: 0, tuck: 0, stall: 0, jump: 0, jp: 0, y: 0 };
function resetRider(x, q) { Object.assign(P, { x, q, S: 19, psi: .45, tr: 0, roll: 0, crouch: .35, air: 0, pos: new V3(), vel: new V3(), hop: 0, vh: 0, spin: 0, flip: 0, spinV: 0, flipV: 0, airT: 0, grab: 0, stall: 0, tuck: 0, bal: 100, tube: 0, tubeT: 0, wob: 0, dead: 0, tumble: 0, lipCd: 0, lastDir: 0, hiH: 0, loH: 1, revT: 0, spun: 0, carve: 0, yaw: 0, trv: 0, lead: 0, bump: 0, sway: 0, vis: 1, y: 0, dropFrom: 0, apex: 0, switchT: 0 }); }

const skiState = { on: 0, d: 1, z: 0, x: 0, q: .4, t: 0, away: 0 };
function begin() {
  const from = mode; whoEnd(); introClean(); secretsReset(); gatesOff(); GT.best = 0; dareReset(); CW.next = rnd(9, 14);
  FW = 0; WS.zo = WS.mo = WS.wide = 0; showWaves(); FO.on = save.mode === 3 ? 1 : 0; setRide(); if (save.mode === 2 || save.mode === 3) return beginFree();
  SZ = SIZES[save.size]; WS.scale = SZ.k; WS.sect = 1; WS.grow = .5; WS.dir = 1; free = 1; lead01 = 0; slide = 0; dunk = 0; front = false; setSun(); mantaT = clock + 9 + Math.random() * 8; score = shown = 0; combo = 1; comboT = 0; rideT = 0; prog = 0; peak = 0; hold = 0; white = 0; wet = 0; best = null; ended = false; rec.length = 0; ts = 1;
  stats = { top: 0, tube: 0, air: 0, spin: 0, tricks: 0, drop: 0, multi: 1 }; log = {}; recent = []; towT = 0; vp = SZ.vp;
  if (save.mode < 2 && from === 'title' && !calm && (!testing || /intro/.test(location.search))) return introStart(); towStart();
}
function towStart() {
  mantaT = clock + 9 + Math.random() * 8;
  resetRider(0, .20); WS.xc = -72; WS.xl = 72; P.S = 17; P.psi = chPsi = Math.PI / 2; warnT = clock + 9; skiState.on = 1; skiState.away = 0; skiState.d = Math.random() < .5 ? -1 : 1; clearTrail(); da.fill(0); mode = 'tow'; show('hud'); $('tow').style.display = 'block'; $('pop').textContent = ''; camSnap = 1; hint(touch ? save.rides > 5 ? '' : 'Tap <b>Jump</b> in the green' : 'Press <b>Space</b> to let go of the rope when the marker is in the green. Then pull <b>left</b> or <b>right</b>, the wave breaks both ways.', 20); save.rides++; store(); if (save.mode === 4) contestStart(); canvas.focus({ preventScroll: true });
}
const TOW = 6.4, WIN = [.62, .82];
function letGo(auto) {
  const u = towT / TOW, good = u > WIN[0] && u < WIN[1]; $('tow').style.display = 'none'; mode = 'ride'; skiState.away = .01; P.dropFrom = 1; cin.jp = 0;
  P.S = good ? 21 : 17.5; P.psi = Math.PI / 2 - P.tr * .25; free = 1; if (good) trick('Perfect release', 400); else if (auto) pop('Rope dropped'); else pop(u < WIN[0] ? 'Early release' : 'Late release');
  hint(touch ? save.rides > 8 ? '' : 'Drag left or right' : 'Pull <b>left</b> or <b>right</b> to pick your side', 3.2); tutorial = save.rides < 4 ? 1 : 0; SL.n = !demo && save.mode < 2 && (save.surfs || 0) < 3 ? 0 : -1; SL.go = SL.t = SL.up = 0;
}

/* ---------- scoring ---------- */
/* One voice at a time. A trick name beats a comic word, a word beats a hint, a hint beats a dare, and on a phone everything is short and gone quickly. */
let popT = -9;
function pop(a, b) { if (touch && /^Going/.test(a)) return; popT = clock; const s = document.createElement('span'); s.textContent = a; if (b) { const m = document.createElement('small'); m.textContent = b; s.append(m); } $('pop').replaceChildren(s); if (touch) { $('fx').replaceChildren(); $('hint').classList.add('wait'); clearTimeout(pop.t); pop.t = setTimeout(() => $('hint').classList.remove('wait'), 1300); } }
/* small moves on a phone only tick up beside the score */
function gain(v) { const e = $('gain'); e.textContent = '+' + v.toLocaleString('en-US'); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
let hintEnd = 0, warnT = 0, recent = []; function hint(h, sec = 4) { $('hint').innerHTML = h; hintEnd = h ? clock + sec : 0; }
function trick(name, pts, quiet) {
  if (demo) return; const kind = name.replace(/[\d,]+|\bft\b|clean/gi, '').trim().toLowerCase(), seen = recent.filter(k => k === kind).length; recent.push(kind); if (recent.length > 5) recent.shift(); pts = Math.round(pts / (1 + seen * .9)); const got = Math.round(pts * combo); score += got; stats.tricks++; log[name] = (log[name] || 0) + 1; misTrick(name, got); dareTrick(name); if (!quiet && !(MS.on && got < 500)) { if (touch && got < 6000 && !/barrel|spat|flip|roll|corkscrew|\d{3}\b(?! ft)|wave|gate|air/i.test(name)) gain(got); else pop(touch ? name.replace(/^Clean /, '').replace(/^./, c => c.toUpperCase()).replace(/, \d+ ft$/, '') : name, '+' + got.toLocaleString('en-US')); Sound.trick(combo); }
  if (!seen) combo = Math.min(8, combo + 1); { const L = FW ? 9 : 5; comboT = seen > 1 ? Math.max(comboT, L * (1 - seen * .2)) : L; } stats.multi = Math.max(stats.multi, combo); if (got > 900) cheer = Math.max(cheer, Math.min(1, .35 + got / 5000)); if (got > 900 && !calm) Sound.cheer(Math.min(1, got / 6000)); if (!/gate|on foil|release/i.test(name)) { const b0 = best; note(got * 1); if (best && best !== b0) best.n = name; }
}
function note(v) { if (demo || !rec.length) return; if (!best || v > best.v) best = { v, f: rec[rec.length - 1] }; }

/* ---------- physics ---------- */
const qTop = b => lerp(.29, .578, sst(.40, .54, b));
function qAt(x, z, from) { const s = W.sOf(x), b = W.bOf(s), d = -z / WS.scale; for (let q = from ? .16 : 0; q < 1; q += .004) if (W.sample(q, b)[0] >= d) return q; return 1; }
const spinIn = I => demo ? 0 : I.x;   // a turn you are holding at takeoff becomes the spin
let lv = 17;
function launch(up, boost) {
  const g = 9.8; W.frame(P.x, P.q, F); P.air = 1; P.airT = 0; P.spin = P.flip = 0; P.spinV = P.flipV = 0; P.hold = cin.tuck ? 1 : cin.stall ? -1 : 0; P.pos.set(F.x, F.y + .1, F.z);
  P.spinV = P.yaw; const vy = clamp((up * .74 + 3.6) * (boost ? 1.15 : 1) * RF.a, 7, 20 * Math.sqrt(WS.scale) * RF.a), t = 2 * vy / g + .35, s = F.s, need = Math.max(0, 26 - s) / t;
  P.vel.set(clamp(P.S * Math.cos(P.psi) * .7 + 5, lv + need, lv + 3 + need), vy, (-13 * WS.scale - F.z) / t); P.apex = F.y; P.y0 = F.y; word('fly', vy > 14); Sound.jump(); burst(F.x, F.y, F.z, 26, 1.2);
}
function physics(dt) {
  if (!demo) { cin.x = inp.x * WS.dir; cin.tuck = inp.tuck; cin.stall = inp.stall; cin.jump = inp.jump; if (inp.jp) { cin.jp = 1; inp.jp = 0; } }
  const I = demo ? auto(dt) : cin;
  // the eyes and shoulders go first, then the rail sets, then the board comes round
  P.lead += (I.x - P.lead) * Math.min(1, dt * 7); { const w = 6.2; P.trv += ((P.lead - P.tr) * w * w - P.trv * 1.9 * w) * dt; P.tr += P.trv * dt; } P.tuck += (I.tuck - P.tuck) * dt * 7; P.stall += (I.stall - P.stall) * dt * 7; P.lipCd -= dt;
  if (P.air) return fly(dt, I);
  W.frame(P.x, P.q, F); const slope = clamp(-F.dy, -.2, 1), hN = F.h / (30 * WS.scale), b = F.b, s = F.s, top = qTop(b), hopping = P.hop > 0;
  // steering, with a trim assist that finds the angle that holds height when hands are off
  const grip = hopping ? 0 : 1; { const far = P.tr < 0 ? sst(1.25, 1.75, P.psi) : sst(1.15, 1.6, -P.psi); const rate = P.tr * (1.92 - .017 * P.S) * RF.t * grip * (1 - .3 * P.tuck) * (1 - (free ? 0 : .62) * far); P.yaw += (rate - P.yaw) * Math.min(1, dt * 7); P.psi -= P.yaw * dt; if (!hopping) P.psi += dt * .10 * Math.sin(clock * 1.9 + Math.sin(clock * 1.1) * 1.4) * (1 - Math.abs(P.tr)); const lim = lerp(1.3, 2.5, sst(.28, .5, hN)); if (!free && P.psi > lim) P.psi += (lim - P.psi) * Math.min(1, dt * 5); P.psi = Math.max(P.psi, -2.3); }
  if (free) pickSide(I, hN, dt); else if (Math.abs(I.x) < .12 && !hopping) { const want = Math.asin(clamp(W.FLOW / Math.max(P.S, 9), 0, .9)) + (hN - .48) * .7, e = want - P.psi; P.trim = lerp(P.trim || 0, clamp(e * 1.5, -.75, .75), Math.min(1, dt * 4)); P.psi += P.trim * dt; } else P.trim = 0;
  const sn = Math.sin(P.psi), cs = Math.cos(P.psi), pocket = sst(58, 12, s) * sst(-30, -4, s);
  let a = 9.8 * .64 * slope * sn + 1.5 * slope * pocket + (hN < .16 ? .5 : 0) - (.0045 - .0012 * P.tuck) / (RF.v * RF.v) * P.S * P.S - Math.abs(P.tr) * P.S * .055 - P.stall * 7.5 * sst(10.5, 13, P.S) - (hopping ? 0 : 0);
  P.S = clamp(P.S + a * dt, 6, 36); P.carve = Math.abs(P.tr) * clamp(P.S / 22, 0, 1.3);
  P.x += P.S * cs * dt; const flow = hopping ? 0 : W.FLOW; P.q -= (-P.S * sn + flow) * dt / F.dsdq; if (P.q > .955) { P.q = .955; }
  // small hops off the chop
  if (hopping) { P.vh -= 9.8 * .85 * dt; P.hop += P.vh * dt; { const sx = spinIn(I), late = P.vh < -2.2; P.spinV += ((late ? settle(P.spin) * 12 : sx * 9 * RF.sp) - P.spinV) * dt * 14; if (Math.abs(sx) < .1) P.spinV += (settle(P.spin) * 9 - P.spinV) * dt * 8; } P.spin -= P.spinV * dt; if (P.hop <= 0) { P.hop = 0; touchdown(false); } }
  else if (I.jp) { I.jp = 0; if (P.q > top + .02) { secretHop(); P.vh = (5.4 + P.S * .06) * RF.a; P.hop = .02; P.spin = 0; P.spinV = P.yaw; P.airT = 0; Sound.jump(); burst(F.x, F.y, F.z, 12, .7); } }
  // the top of the wave: launch, or get turned back down by the lip
  if (P.q < top && !free) {
    const up = -P.S * sn; if (up > 6 && b < .74 && P.lipCd <= 0) { P.q = top; launch(up + W.FLOW * .5, I.jump); return; }
    P.q = top; if (P.psi < .3 && P.lipCd <= 0) { if (P.S > 12 && b > .3) { trick(b > .6 ? 'Under the lip' : 'Lip smack', 260 + P.S * 12); P.bal -= 12; burst(F.x, F.y, F.z, 30, 1.6); } P.lipCd = 1.2; }
    P.psi += (1.0 - P.psi) * Math.min(1, dt * 6);
  }
  // turns read as moves
  const climb = sn < Math.sin(.18) && cs > -.4 ? 1 : -1; if (P.lastDir && climb !== P.lastDir && !hopping) { if (climb > 0 && hN < .42 && P.S > 14) { trick('Bottom turn', 120 + P.S * 9 * (1 + P.carve)); P.S = Math.min(28, P.S + .5 + .9 * Math.min(1, P.carve)); } if (climb < 0 && hN > .6 && P.S > 11 && P.lipCd <= 0) trick(b > .3 ? 'Top turn' : 'High line', 150 + hN * 260); } P.lastDir = climb;
  if (cs < -.35) P.revT += dt; else { if (P.revT > .22) trick('Cutback', 320 + P.revT * 260); P.revT = 0; }
  if (P.dropFrom && !free) { P.dropFrom = Math.max(P.dropFrom, hN); if (hN < .2 && P.dropFrom > .7) { const ft = Math.round((P.dropFrom - hN) * SZ.ft); stats.drop = Math.max(stats.drop, ft); trick(ft + ' ft drop', ft * 9); P.dropFrom = 0; if (tutorial === 1 && (SL.n < 0 || demo)) { { const d = WS.dir > 0 ? 'right' : 'left'; hint(touch ? `Drag ${d} to climb` : `Now hold <b>${d}</b> and climb. Hit the top at speed to fly.`, 6); } tutorial = 2; } } } else if (hN > .82) P.dropFrom = hN;
  // the barrel
  W.lip(P.x, TP); const under = b > .56 && F.z > TP.z + .8 && (b > .74 || F.y < TP.y + 1) && P.q > .56 && b < 1.0; P.tube += ((under ? 1 : 0) - P.tube) * dt * 4;
  if (under) { P.tubeT += dt; if (!demo) { stats.tube += dt; score += dt * 750 * combo; comboT = 5; note(400 + P.tubeT * 900); } if (P.tubeT > .5 && P.tubeT - dt <= .5 && !demo) pop('In the barrel'); if (P.tubeT > 1.3 && P.tubeT - dt <= 1.3 && !demo && save.tubes < 4) { save.tubes++; hint(touch ? 'Hold <b>Tuck</b> to drive out' : 'Hold <b>up</b> to drive out, or <b>down</b> to sit deeper.', 3); } }
  else if (P.tubeT > 0) { if (P.tubeT > .7 && s > -20) { trick(P.tubeT > 2.4 ? 'Spat out' : 'Barrel', 700 * P.tubeT + 300); spitOut(P.tubeT); wet = 1; } P.tubeT = 0; }
  // balance
  if (TN.log) TN.log(P.S, P.carve, under, s, dt);
  const rough = Math.max(0, P.S - TN.ss * RF.v) * .9 * (1 - P.tuck) + P.carve * Math.max(0, P.S - TN.cs * RF.v) * TN.ck * (1 - .35 * P.tuck) + (s < -14 && !under ? 45 : 0); P.bal = clamp(P.bal + ((under ? -(TN.b0 + P.tubeT * TN.b1) / RF.h : 13 * (1 - P.carve * .7)) - rough) * dt, 0, 100); if (!demo) { if (s < 5 && !under && !P.stall && b < 1 && clock > warnT) { warnT = clock + 5; hint(touch ? save.rides > 6 ? '' : `Lip! Go ${WS.dir > 0 ? 'right' : 'left'}` : `The lip is on you. Turn <b>${WS.dir > 0 ? 'right' : 'left'}</b> and hold <b>up</b> to tuck.`, 1.8); } if (under && P.bal < 45 && clock > warnT) { warnT = clock + 5; hint(touch ? save.rides > 6 ? '' : 'Foam! Hold <b>Tuck</b>' : 'Foam ball. Hold <b>up</b> and get out.', 1.6); } } P.wob += (sst(45, 8, P.bal) - P.wob) * dt * 4;
  // caught
  const hit = under === false && b > .82 && b < 1.02 && Math.abs(F.z - TP.z) < 2.4 * WS.scale && TP.y < F.y + 2.4 && F.z < -8;
  if (b > 1.0) return demo ? resetDemo() : wipe(P.tubeT > .3 ? 'The barrel shut' : 'The lip caught you'); if (hit) return demo ? resetDemo() : wipe('The lip landed on you'); if (P.bal <= 0) return demo ? (P.bal = 60) : wipe(under ? 'The foam ball got you' : 'You lost your edge');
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
  const sx = spinIn(I), gap = P.vel.y > 1 ? 99 : Math.max(0, P.pos.y - W.point(P.x, qAt(P.x, P.pos.z, 1), TP).y), eta = P.vel.y > 1 ? 9 : gap / Math.max(4, -P.vel.y), late = eta < .62; P.spinV += ((late ? settle(P.spin) * 11 : sx * 4.9 * RF.sp) - P.spinV) * dt * (late ? 12 : 6); if (Math.abs(sx) < .1) P.spinV += (settle(P.spin) * 7 - P.spinV) * dt * 7; P.spin -= P.spinV * dt;
  if (P.hold > 0 && !I.tuck || P.hold < 0 && !I.stall) P.hold = 0; const fy = late || P.hold ? 0 : I.stall - I.tuck; P.flipV += (fy * 6 - P.flipV) * dt * 6; if (!fy) P.flipV += (-settle(P.flip) * (late ? 10 : 7) - P.flipV) * dt * (late ? 12 : 7); P.flip += P.flipV * dt;
  if (P.grab > .6) { score += demo ? 0 : dt * 200 * combo; P.grabbed = (P.grabbed || 0) + dt; }
  if (!demo && P.vel.y < 1 && P.vel.y > 1 - 9.8 * dt * 1.5) note(500 + (P.apex - P.y0) * 90 + Math.abs(P.spin) * 160);
  if (P.vel.y < 0) { const b = W.bOf(W.sOf(P.x)); let q = qAt(P.x, P.pos.z, 1); if (b > .5 && q < .56) q = .60; W.frame(P.x, q, F); if (P.pos.y <= F.y + .15) { P.q = Math.max(q, qTop(b) + .012); P.air = 0; P.S = clamp(Math.hypot(P.vel.x, P.vel.y * .55), 15, 27); P.psi = .62; touchdown(true); return; } if (P.pos.y < -4) { P.q = .8; P.air = 0; touchdown(true); } }
  if (W.bOf(W.sOf(P.x)) > 1.05) return demo ? resetDemo() : wipe('The lip caught you');
}
function touchdown(big) {
  const off = Math.abs(settle(P.spin)) > .999 ? 9 : Math.abs(P.spin - Math.round(P.spin / (2 * Math.PI)) * 2 * Math.PI), fo = Math.abs(P.flip - Math.round(P.flip / (2 * Math.PI)) * 2 * Math.PI), spins = Math.round(Math.abs(P.spin) / (2 * Math.PI)), flips = big ? Math.round(Math.abs(P.flip) / (2 * Math.PI)) : 0; Sound.land(); kickV -= big ? 3.4 : 1.1;
  if (demo) { P.spin = P.flip = 0; return; }
  if (big && (off > (FW ? 2.1 : 1.5) || fo > (FW ? 1.7 : 1.25))) return wipe(fo > 1.1 ? 'Landed upside down' : 'Landed sideways');
  const ft = Math.round((P.apex - P.y0) * 3.281), clean = off < .4 && fo < .4; P.bal = clamp(P.bal - (big ? 10 : 3) - (clean ? 0 : 22), 1, 100); shake = Math.max(shake, big ? .8 : .3); if (big) dunk = 1; W.frame(P.x, P.q, F); if (big) crown(F, .9); else burst(F.x, F.y, F.z, 9, .8);
  if (big) { wet = Math.max(wet, .7); stats.air = Math.max(stats.air, ft); stats.spin = Math.max(stats.spin, spins * 360); let n = flips ? (flips > 1 ? 'Double ' : '') + (P.flip > 0 ? 'backflip' : 'front flip') : ''; if (spins) n = (n ? n + ' ' : '') + spins * 360; if (!n) n = 'Air'; if ((P.grabbed || 0) > .35) n += ' grab'; n = n[0].toUpperCase() + n.slice(1); trick((clean && (spins || flips) ? 'Clean ' + n.toLowerCase() : n) + ', ' + ft + ' ft', 300 + ft * 14 + spins * 900 + flips * 1200 + (P.grabbed || 0) * 300 + (clean ? 200 : 0)); if (tutorial === 2) { hint(touch ? 'In the air, drag to spin' : 'In the air: <b>left</b> and <b>right</b> spin, <b>up</b> and <b>down</b> flip, hold <b>Space</b> to grab.', 7); tutorial = 3; } }
  else if (spins) trick(spins * 360 + ' hop', 380 * spins); P.spin = P.flip = 0; P.grabbed = 0;
}
function wipe(why) {
  if (mode !== 'ride') return; if (FW) return fwCrash(why); mode = 'wipe'; endMsg = why; hold = 0; P.dead = 1; P.hop = 0; if (!P.air) { W.frame(P.x, P.q, F); P.pos.set(F.x, F.y + .5, F.z); P.vel.set(P.S * Math.cos(P.psi) * .8, 6, -4); } P.air = 1; word('crash', 1); misHit(1); P.under = 0; inp.jp = 0; free = 0; Sound.wipe(); shake = 1.4; wet = 1; combo = 1; hint(''); burst(P.pos.x, P.pos.y, P.pos.z, 90, 3);
}
function wipePhys(dt) {
  if (P.under) {                 // held down: the wave keeps pulling you up the face while it rolls over the top
    hold += dt; const u = hold - 1.15; P.x += 3.2 * dt; P.q = Math.max(.60, P.q - .022 * dt); W.frame(P.x, P.q, F); const de = 1.4 + 4.8 * sst(0, 1.7, u) - 4.4 * sst(2.3, 4.2, u); P.pos.set(P.x, F.y - F.ny * de, F.z - F.nz * de); P.tumble += dt * lerp(4.5, 1.1, sst(0, 1.4, u)); white = .95 * (1 - sst(.05, .7, u));
    if (inp.jp && u > .4 || hold > 5.5) { inp.jp = 0; finish(false); } return;
  }
  hold += dt; P.vel.y -= 9.8 * dt; P.vel.x *= 1 - dt * .5; P.pos.addScaledVector(P.vel, dt); P.x = P.pos.x; const q = Math.max(.57, qAt(P.x, P.pos.z, 1)); W.frame(P.x, q, F); if (P.pos.y < F.y) { P.pos.y = F.y; P.vel.y = Math.abs(P.vel.y) * .35; P.vel.x *= .6; P.vel.z *= .5; if (Math.random() < .5) burst(P.pos.x, P.pos.y, P.pos.z, 14, 2); }
  P.tumble += dt * 7; P.q = q; white = .95 * sst(.75, 1.15, hold); if (hold > 1.15) { P.under = 1; P.q = Math.min(q, .74); camSnap = 1; wet = 0; inp.jp = 0; if (Math.random() < .7) mantaGo(-7, 17, Math.min(.72, P.q + .04), 3.2, 6.5); hint(touch ? 'Tap <b>Jump</b> to come up' : 'Held down. Press <b>Space</b> to come up.', 3); }
}
function finish(made, done) {
  if (ended) return; ended = true; white = 0; const final = Math.round(score + (made ? 24000 + 14000 * save.size + score * .15 : 0)); if (!FW && save.mode === 0) save.miss = made ? 0 : Math.min(9, (save.miss || 0) + 1); if (made) { score = final; Sound.cheer(1.4); } const j = Math.min(9.99, 10 * (1 - Math.exp(-final / (FO.on ? TN.jf : FW ? TN.jw : save.mode === 1 ? TN.je : TN.judge)))); const k = save.size + '-' + save.mode, prev = save.best[k] || 0; if (final > prev) save.best[k] = final; store();
  $('oTitle').textContent = made ? 'You made the lighthouse' : done ? (FO.on && fw.jumped < 2 ? (GT.best > 1 ? GT.best + ' gates in a row' : 'Good flying') : fw.jumped === 0 ? 'Good session' : fw.jumped === 1 ? 'One wave jumped' : fw.jumped + ' waves jumped') : endMsg; $('judge').textContent = j.toFixed(2); $('oSub').textContent = final.toLocaleString('en-US') + ' points' + (final > prev ? '. New best on ' + SZ.n + '.' : '. Your best is ' + prev.toLocaleString('en-US') + '.');
  const top = Math.round(stats.top * 3.6); $('stats').innerHTML = [[top + ' km/h', 'Top speed'], [stats.air + ' ft', 'Biggest air'], [stats.tube.toFixed(1) + ' s', 'In the barrel'], [Math.round(rideT) + ' s', 'Ride time'], ['x' + stats.multi, 'Best combo'], FO.on ? [Math.round(FO.best) + ' s', 'Longest on foil'] : [stats.drop + ' ft', 'Biggest drop']].map(a => `<div><b>${a[0]}</b><span>${a[1]}</span></div>`).join('');
  $('goals').innerHTML = (FO.on ? [[fw.jumped >= 3, 'Fly over three waves'], [FO.best >= 45, 'Stay on the foil for 45 seconds'], [FO.all, 'Flip back, forward, left and right'], [top >= 70, 'Hit 70 km/h']] : FW ? [[fw.jumped >= 5, 'Jump five waves'], [stats.air >= 60, 'Fly 60 ft above the wave'], [stats.spin >= 720, 'Land a 720'], [stats.multi >= 6, 'Reach a x6 combo']] : [[made || save.mode === 1 && rideT > 70, save.mode === 1 ? 'Ride for 70 seconds' : 'Reach the lighthouse'], [stats.tube >= 2, 'Spend 2 seconds in the barrel'], [stats.spin >= 360, 'Land a 360 off the lip'], [top >= 95, 'Hit 95 km/h']]).map(g => `<li class="${g[0] ? 'ok' : ''}">${g[1]}</li>`).join(''); { const n = $('goals').querySelector('li:not(.ok)'); if (n) n.classList.add('nx'); }
  $('bAgain').textContent = 'Go again'; $('stats').hidden = save.mode === 4; if (save.mode === 4) { const m = contestScore(j); if (m) medal(m); else $('medal').textContent = ''; $('medal').hidden = !m; } else { $('medal').hidden = false; medal(j); } if (made) { SX.fest = 0; SX.boomN = 0; cheer = 1; } makeCover(j, final); mode = 'over'; startReplay(false); show('over'); if (matchMedia('(hover:hover)').matches) $('bAgain').focus({ preventScroll: true });
}

/* ---------- attract mode rider ---------- */
let demo = false; const ai = { x: 0, jump: 0, jp: 0, tuck: 0, stall: 0, phase: 0 };
function auto(dt) { const hN = F.h ? F.h / (30 * WS.scale) : .5; ai.phase += dt; const c = ai.phase % 9; let want = c < 2.6 ? .95 : c < 4.4 ? -.75 : .5; if (hN < .2) want = -.6; if (hN > .8) want = .9; if (W.sOf(P.x) < 12) want = Math.max(want, .45); ai.x = clamp((P.psi - want) * 1.6, -1, 1); return ai; }
/* The title shows whole waves, start to finish: a swell stands up, peaks, throws, and peels both ways as it runs in. */
function titleWave(g) {
  tl += g; if (tl > (CH.on ? CX.end : TL)) { tl = CH.on ? CX.t0 : 0; tv ^= 1; clearTrail(); } const u = Math.max(0, tl - 8); WS.grow = lerp(.26, 1, sst(0, 8.6, tl)) * lerp(1, .55, sst(19, TL, tl)); vp = 15; peak = sst(8, 11, tl) * lerp(1, .5, sst(20, TL, tl));
  const hw = tl < 8 ? lerp(-90, -26, sst(0, 8, tl)) : -26 + 15 * (u - 1.1 * (1 - Math.exp(-u / 1.1))); WS.xc = hw; WS.xl = -hw; white = calm ? 0 : .8 * Math.max(sst(TL - 1.5, TL, tl), 1 - sst(0, 1.3, tl));
  if (CH.on) { white = calm ? 0 : .7 * Math.max(sst(CX.end - .9, CX.end, tl), CH.t > 2 ? 1 - sst(CX.t0, CX.t0 + .9, tl) : 0); P.vis = 0; return; }
  if (tl < 7.6) P.vis = 0; else if (!P.vis && tl < 9) { resetRider(12, .34); P.psi = 1.15; P.S = 17; poseSnap = 1; }
  if (P.vis) { const s = W.sOf(P.x); if (s > 34) P.x -= (s - 34) * g * .9; }
}
function resetDemo() { if (mode === 'title') { P.vis = 0; return; } free = 0; if (WS.dir < 0) { WS.dir = 1; setSun(); } WS.xl = WS.xc - 900; resetRider(WS.xc + 38, .62); clearTrail(); }

/* ---------- free world ----------
   An endless train of waves rolls in, each with its own peak and break. Ride anywhere, launch off any face, land behind it
   and the next wave is already coming. fw.c holds four waves: 0 toward the beach, 1 the one you are on, 2 and 3 out to sea.
   Positions are always measured from wave 1, so nothing ever drifts far from the origin. */
let FW = 0; const fw = { c: [], mo: 0, lx: 0, lz: 0, jumped: 0, down: 0, from: 0, id: 0, carveT: 0 }, fwM = [], G = {};
const PERk = () => W.PER * WS.scale, ARCk = () => W.ARC * WS.scale;
const newWave = (hw = rnd(-52, -22)) => ({ id: ++fw.id, m: P.x + clamp(P.S * Math.cos(P.psi), -20, 20) * 5 + (Math.random() < .5 ? -1 : 1) * rnd(30, 135), hw: hw + WT.hw, g: fw.id % 4 === 0 ? 1.08 : WT.hw ? rnd(.68, 1.05) : rnd(.80, 1) });
function cell(i) { const c = fw.c[i]; WS.xc = c.m + c.hw; WS.xl = c.m - c.hw; WS.grow = c.g; WS.zo = (i - 1) * PERk(); WS.mo = fw.mo + (i - 1) * ARCk(); }
function inCell(z, fn) { if (!FW) return fn(); const i = clamp(1 + Math.floor((z / WS.scale + W.FR) / W.PER), 0, 3); if (i === 1) return fn(); cell(i); const r = fn(); cell(1); return r; }
const groundY = (x, z) => inCell(z, () => W.heightAt(x, z));
function shiftZ(d) { P.pos.z += d; WL.a.z += d; for (const k in SX.props) SX.props[k].userData.z += d; for (const f of SX.fish) f.p.z += d; for (const g of GT.g) g.z += d; rpos.z += d; cam.position.z += d; fw.lz += d; if (F.z) F.z += d; for (let i = 0; i < DROPS; i++) dp[i * 4 + 2] += d; }
function rotate(n) { if (n > 0) { fw.c.shift(); fw.c.push(newWave()); fw.mo += ARCk(); shiftZ(-PERk()); } else { fw.c.pop(); fw.c.unshift(newWave(rnd(10, 60))); fw.mo -= ARCk(); shiftZ(PERk()); } MA.on = 0; cell(1); }

function buildTrain() {
  if (!fwM.length) {
    const lo2 = buildWater('cell', 2.4, 110, 1e5), geo = [lo2, buildWater('cell', 1, 184, 1e5), lo2, lo2];      // unsliced: seen head on, nearest rows first is quicker
    for (let i = 0; i < 4; i++) {
      const u = {}; for (const k of ['uXc', 'uXl', 'uGrow', 'uZo', 'uMo']) u[k] = { value: 0 }; const add = (g, m, base) => { const e = new T.Mesh(g, m); e.frustumCulled = false; e.renderOrder = base.renderOrder; scene.add(e); return e; }, wm = mat(GL.waterV, GL.waterF, u, { side: T.DoubleSide }), o = { u, water: add(geo[i], wm, water) };
      if (i === 0) o.edge = add(buildWater('front', 2.4, 184, 1e5), wm, water); if (i === 3) o.edge = add(buildWater('rear', 2.4, 184, 1e5), wm, water);
      if (i < 3) o.foam = add(foam.geometry, mat(GL.foamV, GL.foamF, u, Object.assign({ side: T.DoubleSide, defines: foam.material.defines }, premul)), foam);
      if (i === 1 || i === 2) { o.mist = add(mist.geometry, mat(GL.mistV, GL.mistF, u, Object.assign({ side: T.DoubleSide }, premul, { blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor })), mist); o.spray = add(spray.geometry, mat(GL.sprayV, GL.sprayF, u, soft), spray); }
      fwM.push(o);
    }
  }
}
function showWaves(all) { water.visible = foam.visible = mist.visible = spray.visible = !FW; for (const m of fwM) for (const k of ['water', 'edge', 'foam', 'mist', 'spray']) if (m[k]) m[k].visible = !!(FW || all); }
function fwUniforms() { for (let i = 0; i < 4; i++) { const c = fw.c[i], u = fwM[i].u; u.uXc.value = c.m + c.hw; u.uXl.value = c.m - c.hw; u.uGrow.value = c.g; u.uZo.value = (i - 1) * PERk(); u.uMo.value = fw.mo + (i - 1) * ARCk(); } cell(1); }

function beginFree() {
  FW = 1; keyList(); SZ = SIZES[save.size]; WS.scale = SZ.k; WS.sect = 1; WS.dir = 1; WS.wide = 1; free = 0; dunk = 0; front = false; setSun(); score = shown = 0; combo = 1; comboT = 0; rideT = 0; prog = 0; peak = 1; hold = 0; white = 0; wet = 0; best = null; ended = false; rec.length = 0; ts = 1; vp = 0;
  stats = { top: 0, tube: 0, air: 0, spin: 0, tricks: 0, drop: 0, multi: 1 }; log = {}; recent = []; resetRider(0, .92); P.S = 18; P.psi = chPsi = -Math.PI / 2; Object.assign(fw, { mo: 0, jumped: 0, down: 0, id: 0, carveT: 0, lx: 150 }); fw.lz = -430;
  fw.c = [newWave(20), newWave(-34), newWave(), newWave()]; cell(1); skiState.on = 0; $('tow').style.display = 'none'; showWaves(); clearTrail(); da.fill(0); mantaT = clock + 14; if (FO.on) { Object.assign(FO, { batt: 1, flat: 0, thr: 0, best: 0, all: 0, done: {}, hinted: 0, bank: 0, les: (save.foils || 0) < 3 ? 0 : -1, lt: 0, ld: 0 }); save.foils = Math.min(9, (save.foils || 0) + 1); foilReset(0, .93, -Math.PI / 2, 10.5); } mode = 'ride'; show('hud'); $('pop').textContent = ''; camSnap = poseSnap = 1; tutorial = 0; save.rides++; store();
  if (FO.on && FO.les >= 0) hint('', 0); else if (FO.on) hint(touch ? save.rides > 8 ? '' : 'Drag to lean, pump for speed' : '<b>Left</b> and <b>right</b> lean into a carve. <b>Up</b> leans you forward, <b>down</b> leans back and rises. Pump the two in rhythm for speed. Hold <b>Space</b> for the propeller.', 8); else hint(touch ? save.rides > 8 ? '' : 'Hold <b>Tuck</b>, hit the wave, fly' : 'Steer with <b>left</b> and <b>right</b>. Hold <b>up</b> for speed, charge the wave and fly over the back.', 7); canvas.focus({ preventScroll: true });
}

function readInput(dt) { cin.x = inp.x; cin.tuck = inp.tuck; cin.stall = inp.stall; cin.jump = inp.jump; if (inp.jp) { cin.jp = 1; inp.jp = 0; } P.lead += (cin.x - P.lead) * Math.min(1, dt * 7); { const w = 6.6; P.trv += ((P.lead - P.tr) * w * w - P.trv * 1.9 * w) * dt; P.tr += P.trv * dt; } P.tuck += (cin.tuck - P.tuck) * dt * 7; P.stall += (cin.stall - P.stall) * dt * 7; }
function fwStep(dt) {
  for (let i = 0; i < 4; i++) { const c = fw.c[i], far = P.x - c.m, lim = 300 + Math.max(0, c.hw); c.hw = Math.min(150, c.hw + dt * [5, 5.5, 3, 1][i]); if (Math.abs(far) > lim) c.m += (far - Math.sign(far) * lim) * dt * .6; } cell(1);
  const rz = P.air || FO.on ? P.pos.z : F.z || 0; fw.lz = clamp(fw.lz + W.FLOW * dt, rz - 950, rz - 270); fw.lx = clamp(fw.lx, P.x - 520, P.x + 520); if (!FO.on || fw.down > 0) readInput(dt);
  if (fw.down > 0) return fwDown(dt); if (FO.on) return foilStep(dt); if (P.air) fwFly(dt); else fwRide(dt);
}
const vert = (f, c, s) => (f.ty * c + f.dy * s) * P.S - f.dy * W.FLOW;      // how fast the water under you is lifting you, in the frame of the wave
function fwRide(dt) {
  W.frame(P.x, P.q, F); const I = cin; const hN = F.h / (30 * WS.scale), b = F.b, top = qTop(b);
  const rate = P.tr * (2.15 - .020 * P.S) * RF.t * (1 - .22 * P.tuck) * (1 + .5 * P.stall); P.yaw += (rate - P.yaw) * Math.min(1, dt * 7.5); P.psi -= P.yaw * dt; P.psi = Math.atan2(Math.sin(P.psi), Math.cos(P.psi));
  const sn = Math.sin(P.psi), cs = Math.cos(P.psi), grade = F.ty * cs + F.dy * sn, vt = (18.5 + 11.5 * P.tuck) * RF.v, vy0 = vert(F, cs, sn);
  let a = -9.8 * .44 * grade + (P.S < vt ? (vt - P.S) * .85 * (1 - P.stall) : -(P.S - vt) * .10) - Math.abs(P.tr) * P.S * .030 - P.stall * 12 * sst(7, 12, P.S); P.S = clamp(P.S + a * dt, 6, 40); P.carve = Math.abs(P.tr) * clamp(P.S / 20, 0, 1.3);
  if (I.jp) { I.jp = 0; return takeoff(Math.max(vy0, 0) + 5.2 + P.S * .06, cs, sn); }
  P.x += P.S * cs * dt; P.q -= (-P.S * sn + W.FLOW) * dt / F.dsdq; if (P.q < 0) { rotate(1); P.q = .9995; } else if (P.q > 1) { rotate(-1); P.q = .0005; }
  W.frame(P.x, P.q, G); const vy1 = vert(G, cs, sn), up = -P.S * sn + W.FLOW;
  // wherever the water drops away faster than gravity can pull you down, you fly
  if (vy0 > 4.4 + 3.2 * Math.max(0, WS.chop - 1) && (vy1 - vy0) / dt < -11.5) return takeoff(vy0, cs, sn);
  if (G.b > .44 && P.q < qTop(G.b) && P.q > .30) { if (sn > .1) { if (P.q > .405) return takeoff(1, cs, sn); } else if (G.b > .86) return fwCrash('The lip threw you'); else if (up > 5) { P.q = qTop(G.b); return takeoff(Math.max(vy0, 7), cs, sn); } else { P.q = qTop(G.b); P.psi += (1 - P.psi) * Math.min(1, dt * 5); } }
  // the barrel and the whitewater
  W.lip(P.x, TP); const under = b > .56 && F.z > TP.z + .8 && (b > .74 || F.y < TP.y + 1) && P.q > .56 && b < 1; P.tube += ((under ? 1 : 0) - P.tube) * dt * 4; if (under) { P.tubeT += dt; stats.tube += dt; score += dt * 750 * combo; comboT = 5; note(400 + P.tubeT * 900); if (P.tubeT > .4 && P.tubeT - dt <= .4) pop('In the barrel'); } else if (P.tubeT > 0) { if (P.tubeT > .6) { trick('Barrel', 700 * P.tubeT + 300); spitOut(P.tubeT); wet = 1; } P.tubeT = 0; }
  if (!under && b > .82 && b < 1.02 && Math.abs(F.z - TP.z) < 2.4 * WS.scale && TP.y < F.y + 2.4 && P.q > .56 && F.z < -8) return fwCrash('The lip landed on you');
  const churn = b > 1.02 && P.q > .14 && P.q < .90; P.bal = clamp(P.bal + (churn ? -34 : 18) * dt, 0, 100); if (churn) { P.S = Math.max(8, P.S - 9 * dt); shake = Math.max(shake, .35); if (Math.random() < dt * 14) burst(F.x, F.y + .4, F.z, 5, 1.6); } if (P.bal <= 0) return fwCrash('Swallowed by the whitewater'); P.wob += (sst(45, 8, P.bal) - P.wob) * dt * 4;
  if (P.carve > .62) { fw.carveT += dt; if (fw.carveT > 1.05 && fw.carveT - dt <= 1.05) trick(hN > .35 ? 'Wall carve' : 'Power carve', 260 + P.S * 8); } else fw.carveT = 0;
  if (hN > .82) P.dropFrom = hN; else if (P.dropFrom && sn > .3 && hN < .2) { const ft = Math.round((P.dropFrom - hN) * SZ.ft); stats.drop = Math.max(stats.drop, ft); trick(ft + ' ft drop', ft * 9); P.dropFrom = 0; } else if (hN < .1) P.dropFrom = 0;
  track(dt, F); if (P.carve > .22 || Math.random() < .4) carveSpray(dt, F, sn, cs);
}
function takeoff(vy, cs, sn) {
  W.frame(P.x, P.q, F); const hN = F.h / (30 * WS.scale), out = sn < -.15 && hN > .45; P.air = 1; P.airT = 0; P.spin = P.flip = 0; P.spinV = P.yaw; P.flipV = 0; P.grabbed = 0; P.hold = cin.tuck ? 1 : cin.stall ? -1 : 0; P.pos.set(F.x, F.y + .1, F.z); const boost = out ? 1.12 : 1;
  P.vel.set(F.tx * cs * P.S, clamp(vy * boost + (out && cin.jump ? 2.5 : 0), 1, 25 * Math.sqrt(WS.scale)), (F.tz * cs + F.dz * sn) * P.S - F.dz * W.FLOW); if (out) { P.vel.z = Math.max(P.vel.z, 11); P.vel.y = Math.max(P.vel.y, 9); } P.vel.y *= 1.12 * RF.a; P.apex = P.y0 = F.y; if (vy > 9) { word('fly', vy > 15); MS.slipK = Math.max(MS.slipK, .5); } fw.from = out ? fw.c[1].id : 0; Sound.jump(); burst(F.x, F.y, F.z, vy > 7 ? 30 : 10, vy > 7 ? 1.5 : .7);
}
function airTurn(dt, I, eta) {
  const sx = I.x, late = eta < .62; P.spinV += ((late ? settle(P.spin) * 11 : sx * 6.3 * RF.sp) - P.spinV) * dt * (late ? 12 : 6); if (Math.abs(sx) < .1) P.spinV += (settle(P.spin) * 7 - P.spinV) * dt * 7; P.spin -= P.spinV * dt;
  if (P.hold > 0 && !I.tuck || P.hold < 0 && !I.stall) P.hold = 0; const fy = late || P.hold ? 0 : I.stall - I.tuck; P.flipV += (fy * 6.6 - P.flipV) * dt * 6; if (!fy) P.flipV += (-settle(P.flip) * (late ? 10 : 7) - P.flipV) * dt * (late ? 12 : 7); P.flip += P.flipV * dt; P.grab += ((I.jump ? 1 : 0) - P.grab) * dt * 6; if (P.grab > .6) { score += dt * 200 * combo; P.grabbed = (P.grabbed || 0) + dt; }
}
const GA = 15.5;      // free surf flights are as high as ever but quicker up and down: six storeys at true gravity feels like floating
function fwFly(dt) {
  P.airT += dt; P.vel.y -= GA * dt; P.pos.addScaledVector(P.vel, dt); P.x = P.pos.x; P.apex = Math.max(P.apex, P.pos.y); if (P.pos.z > W.BK * WS.scale) rotate(1); else if (P.pos.z < -W.FR * WS.scale) rotate(-1);
  let q = qAt(P.x, P.pos.z); W.frame(P.x, q, F); const gap = Math.max(0, P.pos.y - F.y); airTurn(dt, cin, P.vel.y > 1 ? 9 : gap / Math.max(4, -P.vel.y)); if (P.vel.y < 1 && P.vel.y > 1 - GA * 1.5 * dt) note(500 + (P.apex - P.y0) * 90 + Math.abs(P.spin) * 160);
  if (P.pos.y <= F.y + .12 && P.airT > .1 && P.vel.y < 6) {
    const wz = P.vel.z - W.FLOW, sp = Math.hypot(P.vel.x, wz), over = fw.from && (fw.from !== fw.c[1].id || P.q < 2 && q < .24), h = P.airT > .75; if (F.b > .5 && q > .42 && q < .56) q = .58; P.q = q; P.air = 0; P.psi = sp > 3 ? Math.atan2(-wz, P.vel.x) : P.psi; P.S = clamp(sp + 2, 14, 30); touchdown(h); if (!P.dead && over) { fw.jumped++; trick('Over wave ' + fw.jumped, 500, 1); } fw.from = 0;
  }
}
function fwCrash(why) { if (fw.down > 0) return; fw.down = 2.1; P.dead = 1; P.air = 1; P.hop = 0; P.tumble = 0; W.frame(P.x, P.q, F); if (P.pos.distanceTo(up2.set(F.x, F.y, F.z)) > 3) P.pos.set(F.x, F.y + .4, F.z); P.vel.set(P.S * Math.cos(P.psi) * .6, 5, -P.S * Math.sin(P.psi) * .5 + W.FLOW); word('crash', 1); misHit(1); Sound.wipe(); shake = 1.1; wet = 1; combo = 1; pop(why); burst(P.pos.x, P.pos.y, P.pos.z, 60, 2.4); }
function fwDown(dt) {
  fw.down -= dt; P.vel.y -= 9.8 * dt; P.vel.x *= 1 - dt; P.pos.addScaledVector(P.vel, dt); P.x = P.pos.x; if (P.pos.z > W.BK * WS.scale) rotate(1); else if (P.pos.z < -W.FR * WS.scale) rotate(-1); const q = qAt(P.x, P.pos.z); W.frame(P.x, q, F); P.q = q; P.tumble += dt * (P.pos.y < F.y + .2 ? 2 : 7);
  if (P.pos.y < F.y - .3) { P.pos.y = F.y - .3; P.vel.y = Math.max(0, P.vel.y) + 1.5; P.vel.z += (W.FLOW - P.vel.z) * dt * 3; } white = .9 * sst(.55, .12, fw.down);
  if (fw.down <= 0) {      // up you pop, board under your feet, on clean water with the next wave ahead
    const c = fw.c[1], side = P.x > c.m ? 1 : -1; P.q = .925; if (Math.abs(P.x - c.m) < c.hw + 46) P.x = c.m + side * (Math.max(0, c.hw) + 60); Object.assign(P, { dead: 0, air: 0, S: 15, psi: -Math.PI / 2, tr: 0, trv: 0, yaw: 0, lead: 0, bal: 100, tumble: 0, spin: 0, flip: 0, tubeT: 0, wob: 0, vis: 1 }); chPsi = P.psi; camSnap = poseSnap = 1; whiteOut = 1; cin.jp = 0; if (FO.on) foilReset(P.x, .93, P.psi, 10);
  }
}
let whiteOut = 0;
/* low and far back, always behind the way you are heading */
let chV = 0; function seaHead(dt, snap) { let d = chPsi - P.psi; d = Math.atan2(Math.sin(d), Math.cos(d)); if (snap) { chPsi = P.psi; chV = 0; } else if (!P.dead) { const w = P.air ? 2.6 : 6.4, e = Math.exp(-w * dt), j = (chV + w * d) * dt; chPsi = P.psi + (d + j) * e; chV = (chV - w * j) * e; } else chV = 0; }
/* the lighthouse seen from the open sea is too far off and swells keep getting in the way, so the lens hangs in the air on that side of you and climbs until it can see over them */
let lhY = 60, wy = 0; function camShore(dt, snap, zf) {
  const L = land.position, dx = L.x + Models.FORT.x + 9 - rpos.x, dz = L.z + Models.FORT.z + 8 - rpos.z, D = Math.hypot(dx, dz) || 1, R = Math.min(D, 230), ux = dx / D, uz = dz / D, e = rpos.y + 1; let need = Models.FORT.y + 15.5;
  for (let t = .08; t <= 1; t += .092) need = Math.max(need, e + (groundY(rpos.x + ux * R * t, rpos.z + uz * R * t) + 2 - e) / t); need = Math.min(need, 150); lhY = snap ? need : lerp(lhY, need, 1 - Math.exp(-dt * (need > lhY ? 3.2 : .8)));
  cam.position.set(rpos.x + ux * R, lhY, rpos.z + uz * R); cam.up.set(0, 1, 0); cam.lookAt(tgt.set(rpos.x, e + 1, rpos.z)); setFov(fovFit(clamp(2 * Math.atan(19 * WS.scale / cam.position.distanceTo(tgt)) * 57.3 * zf, 3, 60)), dt, snap);
}
function camFree(dt, snap) {
  seaHead(dt, snap); const c = Math.cos(chPsi), s = Math.sin(chPsi), L = FO.on ? (P.air ? 9.4 : 7.0) + P.S * .055 : (P.air ? 10.2 : 8.4) + P.S * .035, gy = groundY(rpos.x - c * L, rpos.z + s * L); wantO.set(-c * L, 0, s * L);
  if (P.air) { wantO.y = Math.max(1.9 - clamp(P.vel.y, -14, 14) * .13, gy + 1.5 - rpos.y); tgt.set(c * 7, .4 + clamp(P.vel.y, -14, 14) * .06 - clamp(rpos.y - gy, 0, 22) * .15 * sst(3, -9, P.vel.y), -s * 7); }
  else { const rise = clamp(rpos.y - gy, -12, 12); wantO.y = Math.max(lerp(2.8, gy + 2.5 - rpos.y, .62), gy + 1.4 - rpos.y); const ld = turnA * 1.9; tgt.set(c * 9 - s * ld, 1.1 + clamp(rise, -6, 7) * .42, -s * 9 - c * ld); }
  if (back) { wantO.set(c * 8.5, Math.max(2.6, groundY(rpos.x + c * 8.5, rpos.z - s * 8.5) + 1.6 - rpos.y), -s * 8.5); tgt.set(-c * 9, 2, s * 9); }
  return vfov(save.fov) + clamp(P.S - 17, 0, 14) * .65 + (P.air ? 3 : 0);
}

/* ---------- hydrofoil ----------
   A board on a one metre mast with a wing at the bottom. Everything that moves it is a force: lift and drag from the water flowing
   over the wing, grip from the mast, thrust from the propeller, gravity, and the hull when it touches. The rider is a second layer:
   feet that tilt the wing a little late and a body that leans. Body axes: X nose, Y deck, Z right rail. */
const FO = { on: 0, q: new T.Quaternion(), w: new V3(), sq: .9, batt: 1, flat: 0, thr: 0, a: 0, wet: 1, hb: .5, hf: .5, bank: 0, out: 0, inT: 0, turn: new V3(), fly: 0, best: 0, churn: 0, load: 1, done: {}, n0: new V3(0, 1, 0), qd: new T.Quaternion(), wd: new V3(), gt: 0, ch: 0, buried: 0, spr: 0, hinted: 0, seen: 0 };
const FC = { m: 88, mast: 1.12, A: .115, CLa: 4.35, a0: .035, stall: .215, slope: .55, rho: 1025, batt: 14, hg: 2.0, kz: 3, ft: .025, cs: .9, cf: .05 };      // the last five: how the legs hold the ride height at speed, and how much small chop they let pass      // kg, m, m2, per radian, built in angle, angle where the flow lets go, seconds of boost in a full battery
const fX = new V3(), fY = new V3(), fZ = new V3(), fN = new V3(), fV = new V3(), fA = new V3(), fE = new V3(), fT1 = new V3(), fT2 = new V3(), fT3 = new V3(), fM = new T.Matrix4(), fQ = new T.Quaternion(), SF = {};
/* the water under a point: follow it along the surface instead of searching for it every step */
function surfAt(x, z, S) {
  let q = FO.sq, e = 9; for (let i = 0; i < 4; i++) { W.frame(x, q, S); e = z - (S.z - S.nz * S.chop); if (Math.abs(e) < .03) break; if (Math.abs(S.dz) < .2) break; q = clamp(q + clamp(e / (S.dz * S.dsdq), -.06, .06), 0, 1); }
  if (Math.abs(e) > 1.2 || Math.abs(S.dz) < .2) { q = qAt(x, z); W.frame(x, q, S); } FO.sq = q; return q;
}
function foilReset(x, q, psi, S) {
  W.frame(x, q, SF); const c = Math.cos(psi), s = Math.sin(psi); fY.set(SF.nx, SF.ny, SF.nz); fX.set(SF.tx * c, SF.ty * c + SF.dy * s, SF.tz * c + SF.dz * s).normalize(); fZ.crossVectors(fX, fY).normalize(); fY.crossVectors(fZ, fX); FO.q.setFromRotationMatrix(fM.makeBasis(fX, fY, fZ));
  P.pos.set(SF.x, SF.y, SF.z).addScaledVector(fY, .48); P.vel.copy(fX).multiplyScalar(S); P.vel.y -= SF.dy * W.FLOW; P.vel.z -= SF.dz * W.FLOW; P.air = 0; P.dead = 0; P.x = x; P.q = FO.sq = q; P.psi = psi; P.S = S; FO.w.set(0, 0, 0); FO.turn.set(0, 0, 0); FO.n0.set(SF.nx, SF.ny, SF.nz); FO.ch = SF.chop; FO.a = .05; FO.out = FO.inT = FO.fly = FO.churn = FO.buried = 0; FO.pt = 9; FO.ps = FO.pk = FO.pn = FO.pf = FO.pr = 0; FO.batt = Math.max(FO.batt, .6); FO.wet = 1;
}
const FMAX = [8.8, 8.8, 8.6];      // rad/s the body can wind up to: roll, flat spin, flip
function foilStep(dt) {
  const k = WS.scale, p = P.pos, v = P.vel, w = FO.w; if (p.z > W.BK * k) { rotate(1); FO.sq = qAt(p.x, p.z); } else if (p.z < -W.FR * k) { rotate(-1); FO.sq = qAt(p.x, p.z); }
  let ix = inp.x, iy = inp.y; const qw = P.q, q = surfAt(p.x, p.z, SF), b = SF.b; if (!P.air && qw > .44 && q < .42 && v.y > 3 && b < .95) { p.y = Math.max(p.y, SF.y + FC.mast + .25); FO.out = .06; burst(SF.x, SF.y + .5, SF.z, 26, 1.1); }      // up a wall and out through the lip
  fN.set(SF.nx, SF.ny, SF.nz); fX.set(1, 0, 0).applyQuaternion(FO.q); fY.set(0, 1, 0).applyQuaternion(FO.q); fZ.set(0, 0, 1).applyQuaternion(FO.q);
  const hb = (p.x - SF.x) * SF.nx + (p.y - SF.y) * SF.ny + (p.z - SF.z) * SF.nz, yn = fY.dot(fN), hf = FC.mast * yn - hb;      // how high the board rides, how deep the wing swims
  // speed through the water, felt at the wing
  fV.copy(v); fV.y += SF.dy * W.FLOW; fV.z += SF.dz * W.FLOW; const V = fV.length(), vn = fV.dot(fN); const vx = fV.dot(fX), vy = fV.dot(fY), vz = fV.dot(fZ), q0 = .5 * FC.rho * V * V;
  const wet = sst(-.05, .11, hf) * (yn > 0 ? 1 : 0), hull = hb < .02; FO.wet = wet; FO.hb = hb; FO.hf = hf;
  // propeller
  const want = inp.jump && !FO.flat ? 1 : 0; FO.thr += ((want && wet > .2 ? 1 : 0) - FO.thr) * Math.min(1, dt * 7); if (want && wet > .2) { FO.batt = Math.max(0, FO.batt - dt / FC.batt / RF.foil); if (FO.batt <= 0) { FO.flat = 1; hint('Battery flat. Let it recharge.', 2); } } else if (wet > .2 || hull) FO.batt = Math.min(1, FO.batt + dt / (hull && hb < -.02 ? 7 : SF.ny < .93 ? 8 : 14)); if (FO.flat && FO.batt > .16) FO.flat = 0;
  /* gravity. The water on a slope is already falling with you, so only part of the pull along the slope is felt. */
  fE.set(0, -9.81, 0); const gn = fE.dot(fN), touch = Math.max(wet, hull ? 1 : 0); fA.copy(fE); fA.addScaledVector(fN, -gn).multiplyScalar(lerp(1, FC.slope, touch)).addScaledVector(fN, gn); fE.copy(fA).multiplyScalar(-1).normalize();
  // the wing
  const al = Math.atan2(-vy, Math.max(vx, .6)) + FC.a0, sk = 1 - .46 * Math.exp(-Math.max(hf, 0) / .17); let CL = FC.CLa * al; const over = Math.abs(al) - FC.stall; if (over > 0) CL = Math.sign(al) * FC.CLa * FC.stall * Math.max(.35, 1 - over * 3.2); if (vx < 0) CL *= .15; const Lf = q0 * FC.A * CL * sk * wet, cd = .0115 + CL * CL / 21.4 + (over > 0 ? over * .9 : 0) + (vx < 0 ? .5 : 0), pl = Math.hypot(vx, vy) || 1;
  if (V > .3) { fA.addScaledVector(fX, -vy / pl * Lf / FC.m).addScaledVector(fY, vx / pl * Lf / FC.m); const ml = clamp(hf, 0, FC.mast) * (yn > .2 ? 1 : 0); let D = q0 * (FC.A * cd * wet + ml * .00125) + .32 * V * V; if (hull) D += q0 * .0035 * clamp(-hb / .08, 0, 3) + 34 * V * clamp(-hb / .1, 0, 2); fA.addScaledVector(fV, -D / FC.m / V); fA.addScaledVector(fZ, -clamp(.5 * FC.rho * V * ml * .125 * 2.7 * vz, -4200, 4200) / FC.m * (1 - .7 * sst(.5, 1, Math.abs(vz) / V))); }
  if (FO.thr > .01) fA.addScaledVector(fX, FO.thr * wet * Math.min(1500, 21800 / (Math.max(vx, 0) + 1.5)) / FC.m);
  // the hull, when it comes down
  if (hull) { fA.addScaledVector(fN, clamp(-hb * 105 - vn * 10.5, 0, 95)); if (V > 3 && Math.random() < dt * (6 + V)) burst(SF.x - fX.x * .3, SF.y, SF.z - fX.z * .3, 1, .22 + V * .014); }
  // ---- the rider
  const grip = Math.max(wet * sst(1.2, 5, V), hull ? .55 : 0), help = save.help; if (grip > .05) {
    // climbing and sinking are measured against the moving, curving surface
    fT1.copy(fN).sub(FO.n0).multiplyScalar(1 / dt); const curl = clamp(v.dot(fT1), -30, 30), chv = clamp((SF.chop - FO.ch) / dt, -5, 5); FO.cv = lerp(FO.cv || 0, chv, Math.min(1, dt * 18)); const gm = lerp(.17, .54, sst(6, 15, V)); let wc = iy * V * Math.sin(gm); if (iy < 0) wc *= sst(-.02, .35, hb); FO.ca = lerp(FO.ca || 0, SF.chop, Math.min(1, dt * 3)); const rgh = Math.min(1, WS.chop) * sst(13, 24, V), hm = hb + (SF.chop - FO.ca) * FC.cs * rgh;      // at speed you hold your height over the swell and let the small chop pass underneath
    if (Math.abs(iy) < .12) wc = help ? clamp((.53 * FC.mast * clamp(yn, .4, 1) - hm) * lerp(3.2, FC.hg, sst(14, 25, V)), -2.4, 1.8) : 0; wc += FO.cv * lerp(.85, FC.cf, rgh);
    /* Pumping. Every stroke of the legs works against the lift of the wing, and in a steady rhythm that work comes out as speed.
       Strokes about a third to two thirds of a second long pay best; mashing or holding pays nothing. */
    const sg = iy > .4 ? 1 : iy < -.4 ? -1 : 0; FO.pt += dt; if (sg && sg !== FO.pk) {
      const T = FO.pt, alt = sg === -FO.ps, good = FO.ps ? sst(.12, .26, T) * sst(1.25, .72, T) * (alt ? 1 : .6) : 0; FO.pn = good > .3 ? FO.pn + 1 : FO.pn >> 1; if (FO.pn > 1 && good > .3) FO.pr = 1.6; if (good > .3 && (wet > .3 || hull)) { FO.pf += 1.75 * good * (.6 + .1 * Math.min(4, FO.pn)) * (1 - sst(12.5, 20, V)) * (hull ? .6 : 1); Sound.slap(.35 + .1 * Math.min(4, FO.pn)); burst(SF.x - fX.x * .4, SF.y, SF.z - fX.z * .4, 2, .3); if (FO.pn > 0 && FO.pn % 6 === 0) trick('Pump x' + FO.pn, 60 * FO.pn); }
      FO.ps = sg; FO.pt = 0;
    }
    FO.pk = sg; FO.pr = Math.max(0, FO.pr - dt); if (FO.pt > 1.3) FO.pn = FO.pr = 0; if (FO.pf > .001 && V > .5) { const a = FO.pf * Math.min(1, dt / .16); FO.pf -= a; fA.addScaledVector(fV, a / dt / V); }
    if (sg) { const tw = FO.pr > 0 ? .7 : .26, u = sst(tw, tw + .2, FO.pt); if (u < 1) wc = lerp(FO.pr > 0 || FO.pn ? clamp(sg * .8 + (.44 * FC.mast * clamp(yn, .4, 1) - hb) * 2.4, -1.4, 1.3) : sg < 0 ? Math.max(wc, -1.3) * sst(.04, .40, hb) : Math.min(wc, 1.6), wc, u); }      // a stroke of the legs only works the board up and down around its ride height, and one missed beat does not break the rhythm. hold it, and you dive or climb out
    let an = clamp((wc - vn) * 8.5, -18, 28) - curl - gn; FO.dbg = { vn, curl, an, wc, al, L: Lf / FC.m / 9.81 }; const nz = Math.max(.34, yn); FO.load = lerp(FO.load, clamp(an / nz / 9.81, -.5, 4), Math.min(1, dt * 8)); an = clamp(an / nz, -8, 37); const need = an * FC.m / Math.max(60, q0 * FC.A * sk * FC.CLa); FO.a += (clamp(need, -.13, FC.stall * .94) - FO.a) * Math.min(1, dt / lerp(.055, FC.ft, sst(13, 25, V)));
    const lean = lerp(.42, .92, sst(4, 14, V)), bk = ix * lean; FO.bank += clamp((bk - FO.bank) * 7, -4.2, 4.2) * dt;
    fT1.copy(V > 1.2 ? fV : fX).normalize(); fT2.crossVectors(fT1, fE).normalize(); fT3.copy(fE).multiplyScalar(Math.cos(FO.bank)).addScaledVector(fT2, Math.sin(FO.bank)); { const dn = fT3.dot(fN); if (dn < .60) fT3.addScaledVector(fN, (.60 - dn) * 1.5).normalize(); } fT2.crossVectors(fT1, fT3).normalize(); fT3.crossVectors(fT2, fT1);      // path, up, right
    const at = FO.a - FC.a0; fX.copy(fT1).multiplyScalar(Math.cos(at)).addScaledVector(fT3, Math.sin(at)); { const dn = fX.dot(fN), lim = V > 5 ? -.20 : -.35; if (dn < lim) { fX.addScaledVector(fN, lim - dn).normalize(); fT2.crossVectors(fX, fT3).normalize(); } } fT3.crossVectors(fT2, fX); fQ.setFromRotationMatrix(fM.makeBasis(fX, fT3, fT2)); QB.copy(FO.q).invert().multiply(fQ); if (QB.w < 0) QB.set(-QB.x, -QB.y, -QB.z, -QB.w); const an2 = 2 * Math.acos(clamp(QB.w, -1, 1)), sn2 = Math.sqrt(Math.max(1e-9, 1 - QB.w * QB.w)), ea = an2 / Math.max(sn2, 1e-3);
    // turn along with the path: only the difference from that turn is resisted
    const ex = QB.x * ea, ey = QB.y * ea, ez = QB.z * ea; QA.copy(FO.qd).invert().multiply(fQ); if (QA.w < 0) QA.set(-QA.x, -QA.y, -QA.z, -QA.w); const lk = Math.min(1, dt * 22); if (FO.gt > .1) { FO.wd.x += (clamp(2 * QA.x / dt, -5, 5) - FO.wd.x) * lk; FO.wd.y += (clamp(2 * QA.y / dt, -5, 5) - FO.wd.y) * lk; FO.wd.z += (clamp(2 * QA.z / dt, -5, 5) - FO.wd.z) * lk; } else FO.wd.set(0, 0, 0); FO.qd.copy(fQ); FO.gt += dt;
    const fs = sst(13, 25, V), K = [66, 74, 230 * (1 + FC.kz * fs)], G = [16, 15, 27 * Math.sqrt(1 + FC.kz * fs)]; w.x += (ex * K[0] - (w.x - FO.wd.x) * G[0]) * grip * dt; w.y += (ey * K[1] - (w.y - FO.wd.y) * G[1]) * grip * dt; w.z += (ez * K[2] - (w.z - FO.wd.z) * G[2]) * grip * dt;
    if (!help || WS.chop > 1.5) { const bump = (help ? .35 : 1) * WS.chop * V * .05; w.x += (Math.random() - .5) * bump * dt * 60 * .22; w.z += (Math.random() - .5) * bump * dt * 60 * .10; }
  } else {
    FO.gt = 0;      // nothing to push against but your own body: up and down flip, left and right roll, with Space held left and right spin flat
    // a key still held from the carve is not a trick until you press it again
    if (FO.hop && P.airT < .7) iy = 0;      // a wing that pops out mid pump is a hop, not a flip: the pump keys wait until you are back in
    if (FO.hx) { if (ix * FO.hx > .15) ix = 0; else FO.hx = 0; } if (FO.hy) { if (iy * FO.hy > .15) iy = 0; else FO.hy = 0; }
    const flat = inp.jump && P.air, tq = [flat ? 0 : ix * 50, flat ? -ix * 44 : 0, iy * 48], ax = ['x', 'y', 'z'], busy = Math.abs(ix) > .15 || Math.abs(iy) > .15; if (busy && P.air) FO.meant += dt; let late = 0; if (vn < 0 && hf < 0) { const eta = -hf / Math.max(1, -vn); late = sst(.75, .25, eta); }
    for (let i = 0; i < 3; i++) { const a = ax[i], t = tq[i]; w[a] += t * Math.max(0, 1 - Math.sign(t) * w[a] / FMAX[i]) * dt; if (busy && !t) w[a] *= Math.exp(-dt * 2.2); }
    /* let go and you look for the water: a flip already going round is carried on until the landing comes into view, then caught */
    if (!busy) {
      fT1.copy(fV).addScaledVector(fN, -vn); if (fT1.length() < 1.5) fT1.copy(fX).addScaledVector(fN, -fX.dot(fN)); fT1.normalize(); fT3.copy(Yw).lerp(fN, sst(14, 3, -hf)).normalize(); fT2.crossVectors(fT1, fT3).normalize(); fT1.crossVectors(fT3, fT2); fQ.setFromRotationMatrix(fM.makeBasis(fT1, fT3, fT2)); QB.copy(FO.q).invert().multiply(fQ); if (QB.w < 0) QB.set(-QB.x, -QB.y, -QB.z, -QB.w);
      const an2 = 2 * Math.acos(clamp(QB.w, -1, 1)), sn2 = Math.max(1e-3, Math.sqrt(1 - QB.w * QB.w)), ex = QB.x / sn2 * an2, ey = QB.y / sn2 * an2, ez = QB.z / sn2 * an2, wl = w.length(), away = w.x * ex + w.y * ey + w.z * ez < 0 && wl > 1.6 && an2 > 1.0 && late < .8 && FO.meant > .06, sk2 = (help ? 1 : .32) * (1 + 2.2 * late) * (FO.meant > .06 ? 1 : 1.7);
      if (away) w.multiplyScalar(Math.exp(-dt * .25)); else { const K = 24 * sk2, G = 9 * Math.sqrt(sk2); w.x += (ex * K - w.x * G) * dt; w.y += (ey * K - w.y * G) * dt; w.z += (ez * K - w.z * G) * dt; }
    }
    FO.bank *= 1 - dt * 3; FO.a = lerp(FO.a, .05, dt * 4);
  }
  FO.n0.copy(fN); FO.ch = SF.chop;
  // move
  const am = fA.length(); if (am > 120) fA.multiplyScalar(120 / am); v.addScaledVector(fA, dt); p.addScaledVector(v, dt); const wl = w.length() * dt; if (wl > 1e-6) { fQ.setFromAxisAngle(fT1.copy(w).normalize(), wl); FO.q.multiply(fQ).normalize(); }
  if (hb < -.55) p.addScaledVector(fN, (-.55 - hb) * .5);
  // what the rest of the game reads
  fX.set(1, 0, 0).applyQuaternion(FO.q); fY.set(0, 1, 0).applyQuaternion(FO.q); P.x = p.x; P.q = q; P.S = V; const flying = hf < -.03 && hb > .04; FO.out = flying ? FO.out + dt : 0; FO.inT = flying ? 0 : FO.inT + dt; { const hx = flying ? fV.x : fX.x, hz = flying ? fV.z : fX.z; if (Math.hypot(hx, hz) > .3 && (yn > .3 || flying)) P.psi = Math.atan2(-hz, hx); } P.tr = clamp(FO.bank / .95, -1, 1); P.carve = grip > .05 ? Math.abs(P.tr) * clamp(V / 16, 0, 1) : 0; P.lead = ix; P.grab = 0; P.wob = 0; P.crouch = .5;
  if (flying) {
    if (!P.air && FO.out > .05) { P.air = 1; P.airT = 0; P.y0 = P.apex = p.y; FO.turn.set(0, 0, 0); fw.from = fw.c[1].id; FO.q0 = q; FO.slip = -1; FO.meant = 0; FO.hop = FO.pr > 0 && vn < 3.6; { const meant = vn > 5.5 || iy > .4 && vn > 2.2; FO.hx = meant ? 0 : Math.sign(ix) * (Math.abs(ix) > .15 ? 1 : 0); FO.hy = meant ? 0 : Math.sign(iy) * (Math.abs(iy) > .15 ? 1 : 0); } if (iy > .4 && vn > 1.5 && !FO.hop) v.addScaledVector(fN, 1.5 * iy);      // legs push as the wing comes free
      if (vn > 3) { Sound.jump(); burst(SF.x, SF.y, SF.z, 14 + vn * 3 | 0, .6 + vn * .08); if (vn > 6) word('fly', vn > 10); } if (FO.hinted < 1 && vn > 2.5) { FO.hinted = 1; hint(touch ? 'Drag to flip and roll' : 'Flying. <b>Up</b> and <b>down</b> flip, <b>left</b> and <b>right</b> roll. Hold <b>Space</b> with them to spin flat.', 5); } }
    if (P.air) { P.airT += dt; P.apex = Math.max(P.apex, p.y); FO.turn.addScaledVector(w, dt); if (v.y < 1 && v.y > 1 - 14.7 * dt) note(400 + (P.apex - P.y0) * 90 + FO.turn.length() * 160); }
  } else if (P.air) { if (FO.slip < 0) { FO.slip = Math.abs(Math.atan2(vz, Math.abs(vx))) * 57.3; FO.bk = vx < -2; FO.yn = yn; } if (FO.inT > .10 || hull) foilLand(vn, Math.min(yn, FO.yn + .25), V, q); }
  if (P.dead) return;
  // time on the foil
  if (!hull && wet > .3 || P.air) { FO.fly += dt; if (FO.fly > 1 && Math.floor(FO.fly / 12) !== Math.floor((FO.fly - dt) / 12)) trick(Math.floor(FO.fly / 12) * 12 + ' s on foil', 260 * Math.floor(FO.fly / 12)); FO.best = Math.max(FO.best, FO.fly); score += dt * 22 * combo * clamp((V - 6) / 10, 0, 1.4); } else if (hull && hb < -.03) { if (FO.fly > 3) Sound.land(); FO.fly = 0; }
  if (P.carve > .55) { fw.carveT += dt; if (fw.carveT > 1.2 && fw.carveT - dt <= 1.2) trick(SF.ny < .86 ? 'Wall carve' : 'Foil carve', 260 + V * 12); } else fw.carveT = 0;
  // ways to fall
  const head = (p.x + fY.x * 1.5 - SF.x) * SF.nx + (p.y + fY.y * 1.5 - SF.y) * SF.ny + (p.z + fY.z * 1.5 - SF.z) * SF.nz, nose = hb + fX.dot(fN) * .72; if (head < .1 && yn < .35) return fwCrash('Upside down'); if (hull && yn < .30) return fwCrash('Fell off the side');
  if (nose < -.34 && fX.dot(fN) < -.34 && V > 9) { FO.buried += dt; if (FO.buried > .05) return fwCrash('Buried the nose'); } else FO.buried = 0;
  W.lip(P.x, TP); const under = b > .56 && SF.z > TP.z + .8 && (b > .74 || p.y < TP.y + 1) && q > .56 && b < 1; P.tube += ((under ? 1 : 0) - P.tube) * dt * 4; if (under) { P.tubeT += dt; stats.tube += dt; score += dt * 900 * combo; comboT = 5; if (P.tubeT > .4 && P.tubeT - dt <= .4) pop('Foiling the barrel'); } else if (P.tubeT > 0) { if (P.tubeT > .6) { trick('Foil barrel', 900 * P.tubeT + 400); spitOut(P.tubeT); wet2(); } P.tubeT = 0; }
  if (!under && !P.air && b > .82 && b < 1.02 && Math.abs(p.z - TP.z) < 2.2 * k && TP.y < p.y + 2.4 && q > .56 && p.z < -8) return fwCrash('The lip landed on you');
  if (b > 1.02 && q > .14 && q < .90 && hb < 1.1) { FO.churn += dt; const j = 26 * dt; w.x += (Math.random() - .5) * j * 2; w.z += (Math.random() - .5) * j; v.multiplyScalar(1 - dt * .9); shake = Math.max(shake, .35); if (Math.random() < dt * 14) burst(p.x, p.y + .4, p.z, 5, 1.6); if (FO.churn > 1.3) return fwCrash('Swallowed by the whitewater'); } else FO.churn = Math.max(0, FO.churn - dt);
  P.bal = 100; foilWake(dt); if (FO.les >= 0) lesson(dt, ix, iy, V, hb);
}
/* the first few waves come with a lesson too, one step at a time, each waiting until you have done it */
const SL = { n: -1, go: 0, t: 0, up: 0 };
const surfSay = [(a, b, t) => t ? `Drag ${a} to climb` : `Hold <b>${a}</b> to turn up the wave.`, (a, b, t) => t ? `Drag ${b} to drop. That is your speed` : `Now hold <b>${b}</b> and drop back down. Going up and down is where speed comes from.`, (a, b, t) => t ? `Climb, then <b>Jump</b> at the top` : `Climb again with speed, and press <b>Space</b> at the very top to fly.`, (a, b, t) => t ? 'Drag to spin, let go to land' : 'Hold <b>left</b> or <b>right</b> to spin. Let go before you land.', (a, b, t) => t ? 'Stay near the foam and <b>Tuck</b>' : 'Last one. Stay close to the breaking part and hold <b>up</b> to ride inside the barrel.'];
function surfLesson(dt) {
  if (P.dead || free) return; if (!SL.go) { SL.t += dt; if (P.q > .80 || SL.t > 2.6) { SL.go = 1; SL.t = 0; SL.up = P.q; } return; } const n = SL.n; if (!P.air) SL.up = Math.min(SL.up, P.q); const a = WS.dir > 0 ? 'right' : 'left', b = WS.dir > 0 ? 'left' : 'right'; SL.t += dt;
  const done = n === 0 ? P.q < .68 && P.psi < .2 : n === 1 ? P.q > SL.up + .07 && P.psi > .1 : n === 2 ? P.air : n === 3 ? !P.air && SL.t > .3 : P.tubeT > .5;
  if (done && (SL.t > .9 || n > 1) || n === 2 && SL.t > 26) { SL.n = n === 2 && !P.air ? 4 : n + 1; SL.t = 0; SL.up = P.q; Sound.chime(0); hint('', 0); if (SL.n > 4) { SL.n = -1; save.surfs = 9; store(); hint(touch ? 'That is surfing' : 'That is surfing. The rest is nerve.', touch ? 2 : 3.5); } return; }
  if (n === 4 && SL.t > 40) { SL.n = -1; return; } if (hintEnd < clock + .3 && clock > warnT - 3.2 && (!touch || SL.t % 10 < 3)) hint(surfSay[n](a, b, touch), 1.2);
}
/* the first few flights come with a lesson: each step waits until you have done it */
const LES = [['Lean with <b>left</b> and <b>right</b>.', 'Drag left and right to lean', (ix, iy) => Math.abs(ix) > .5, .9], ['<b>Up</b> leans you forward and lowers the board, <b>down</b> leans you back and it rises. Keep the white mark in the green.', 'Drag up to sink, down to rise', (ix, iy) => Math.abs(iy) > .5, .7], ['Now pump for speed: <b>up</b>, <b>down</b>, <b>up</b>, <b>down</b>, in a steady rhythm.', 'Pump: up, down, up, down', () => FO.pn > 3, .4], ['Hold <b>Space</b> for the propeller. It drains the battery, so use it in bursts.', 'Hold <b>Boost</b>', () => FO.thr > .5, 1.2], ['To jump: get some speed, press <b>up</b> for a moment, then hold <b>down</b>.', 'Jump: tap up, then hold down', () => P.air && P.apex - P.y0 > .9, .01]];
function lesson(dt, ix, iy, V, hb) {
  const L = LES[FO.les]; if (!L) { FO.les = -1; save.foils = 9; store(); hint(touch ? 'Now find a gate or a wave' : 'That is all of it. Now thread the gates, or go and find a wave.', touch ? 2.5 : 4); return; } if (FO.lt <= 0) { FO.lt = .001; FO.ld = 0; } FO.lt += dt; if (hintEnd < clock + .4 && !P.air && fw.down <= 0 && (!touch || FO.lt % 10 < 2.6)) hint(L[touch ? 1 : 0], touch ? 1.4 : 2); if (L[2](ix, iy)) FO.ld += dt; if (FO.ld >= L[3] && FO.lt > 1.6) { FO.les++; FO.lt = 0; Sound.chime(0); hint('', 0); }
}
const wet2 = () => { wet = 1; };
const turns = a => Math.floor(Math.abs(a) / (2 * Math.PI) + .24);
function foilLand(vn, yn, V, q) {
  const t = FO.turn, slip = FO.slip, back1 = FO.bk, ft = Math.max(0, Math.round((P.apex - P.y0) * 3.281)), big = P.airT > .55; P.air = 0; FO.out = 0; if (P.airT < .28) { FO.turn.set(0, 0, 0); return; }
  if (yn < .30) return fwCrash('Landed on your side'); if (V > 6 && (slip > 62 || back1) && !save.help || V > 6 && slip > 78 || back1 && V > 8) return fwCrash('Caught the foil sideways');
  kickV -= clamp(-vn * .32, .4, 3.6); shake = Math.max(shake, clamp(-vn * .06, 0, .9)); Sound.land(); if (vn < -4) crown(SF, clamp(-vn * .085, .35, 1.1)); else burst(SF.x, SF.y, SF.z, clamp(-vn * 3, 3, 12) | 0, clamp(-vn * .13, .3, .7)); if (V > 4) P.vel.multiplyScalar(1 - .10 * sst(20, 70, slip));
  const mixd = Math.hypot(t.x, t.z), cork = Math.min(Math.abs(t.x), Math.abs(t.z)) > .38 * mixd ? turns(mixd) : 0, np = cork || turns(t.z), nr = cork || turns(t.x), ny = turns(t.y), nm = ['', 'Double ', 'Triple ', 'Quad '], cl = yn > .93 && slip < 14; stats.air = Math.max(stats.air, ft); stats.spin = Math.max(stats.spin, (np + nr + ny) * 360); let n = '';
  if (cork) n = nm[Math.min(3, cork - 1)] + 'corkscrew'; else if (np && nr) n = 'Backflip and roll'; else if (np) n = nm[Math.min(3, np - 1)] + (t.z > 0 ? 'backflip' : 'front flip'); else if (nr) n = nm[Math.min(3, nr - 1)] + (t.x > 0 ? 'right roll' : 'left roll'); if (ny) n = (n ? n + ' ' : 'Flat ') + ny * 360; if (np) FO.done[t.z > 0 ? 'b' : 'f'] = 1; if (nr) FO.done[t.x > 0 ? 'r' : 'l'] = 1; if (FO.done.b && FO.done.f && FO.done.r && FO.done.l) FO.all = 1; if (!n) n = big ? 'Foil air' : 'Breach'; n = n.trim(); n = n[0].toUpperCase() + n.slice(1).toLowerCase();
  if (big || np + nr + ny) trick((cl && np + nr + ny ? 'Clean ' + n.toLowerCase() : n) + (ft > 2 ? ', ' + ft + ' ft' : ''), 200 + ft * 16 + np * 1300 + nr * 1200 + ny * 900 + (np && nr ? 900 : 0) + (cl ? 200 : 0)); if (big) { dunk = 0; wet = Math.max(wet, .4); } if (fw.from && (fw.from !== fw.c[1].id || FO.q0 > .30 && q < .24)) { fw.jumped++; trick('Over wave ' + fw.jumped, 500, 1); } fw.from = 0; FO.turn.set(0, 0, 0);
}
/* a foil hardly marks the water: a thread where the mast cuts through, a little spray, a wider wash when the propeller is pushing */
function foilWake(dt) {
  if (P.air || P.dead) return; const s = P.S, M = SF.arc - WS.flow, on = FO.hb < .03, n = SF.ny || 1; if (stN < STAMPS - 4) { const c = Math.cos(P.psi), z = Math.sin(P.psi); if (on) { for (const o of [-.22, 0, .22]) stamp(P.x - c * .5 + z * o, M + z * .5 + c * o, .42, .75); } else stamp(P.x - c * .1, M + z * .1, .15 + .30 * FO.thr, .34 + .40 * FO.thr); }
  FO.spr += dt * (on ? 60 : 9 + s * 2.2 + 60 * P.carve * sst(9, 18, s) + 60 * FO.thr); while (FO.spr > 1) { FO.spr--; const u = rnd(.6, 2.2) * (.5 + s / 16), o = rnd(-1, 1) * (.7 + s / 14); drop(SF.x + rnd(-.1, .1), SF.y + .05, SF.z + rnd(-.1, .1), P.vel.x * .45 + fZ.x * o + SF.nx * u, P.vel.y * .45 + u * .8 + fZ.y * o, P.vel.z * .45 + fZ.z * o + SF.nz * u, ...(Math.random() < .72 ? [rnd(.010, .035), rnd(.3, .8), .8] : [rnd(.10, .30), rnd(.3, .7), .07 + .06 * FO.thr])); }
}
function foilPose(dt) {
  rig.visible = P.vis > .5; rpos.copy(P.pos); hd.set(1, 0, 0).applyQuaternion(FO.q); rig.position.copy(rpos); rig.quaternion.copy(FO.q); rig.scale.z = 1;
  // knees take up the load, hands and head go where you are about to go
  const w = FO.w, sp = w.length(), air = P.air, tk = air ? .52 + .40 * sst(1.5, 5.5, sp) : clamp(.24 + .26 * (FO.load - 1) + .10 * Math.abs(P.tr) + .14 * FO.thr + .16 * Math.min(1, FO.pn || 0) * Math.max(-.7, -(FO.ly || 0)) + .03 * Math.sin(clock * 3.1), .06, .95); FO.cr = lerp(FO.cr ?? .4, tk, Math.min(1, dt * (air ? 6 : 9))); const iy = inp.y || 0; FO.ly = lerp(FO.ly || 0, mode === 'ride' ? iy : 0, Math.min(1, dt * 7)); FO.lx = lerp(FO.lx || 0, mode === 'ride' ? inp.x : P.tr, Math.min(1, dt * 7)); up.set(-FO.ly * (FO.ly < 0 ? .34 : .22) * (air ? 0 : 1) + .05 + .12 * FO.thr * (air ? 0 : 1), 1, FO.lx * (air ? .10 : .16)).normalize();
  { const f = twos(); if (f && Math.floor(clock * f) === poseTick && mode !== 'photo') return poseEnd(); poseTick = Math.floor(clock * f); } Models.poseRider(rider, { t: clock, air: air ? .75 : 0, lead: clamp(FO.lx * .8, -1, 1), up, crouch: FO.cr, turn: FO.lx * .55, stall: Math.max(0, FO.ly) * .5, grab: air && inp.jump && mode === 'ride' ? .9 : 0, tuck: 0, wob: 0 }); poseEnd();
}

/* ---------- the Spidey-Verse ----------
   A second way of seeing the whole game: an original comic universe whose colour plates never quite line up. You ride as
   Overprint. Everything here is drawn by the same water, waves and physics, just printed instead of photographed.
   MS.k is the slider, 0 to 1. Low down the picture is real with a few printing faults. Higher up, the drawn world spreads across
   it as a web hung on the surfer, and airs, barrels and big tricks make it surge. At the top nothing real is left. */
const hexL = h => { const c = Models.col(h); return c3(c[0], c[1], c[2]); };
const PRINTS = [                                                // ink, dark, mid, light, hot, paper
  { n: 'First print', c: ['#160b3a', '#3b1f9e', '#1597c9', '#6df0c2', '#ff6a2b', '#fff4dc'] },
  { n: 'Citrus press', c: ['#1d1a05', '#0f5c3f', '#4fae2c', '#ffe23d', '#ff4f1f', '#fffbe6'] },
  { n: 'Night run', c: ['#07060f', '#2a0f3d', '#7a1f6b', '#ff9a3c', '#3dffb0', '#fff0d6'] },
  { n: 'Blueprint', c: ['#06123d', '#0b2f8f', '#1f62e0', '#8fd0ff', '#ffd21f', '#f4fbff'] },
  { n: 'Newsprint', c: ['#14110d', '#4a443a', '#a39882', '#dccfae', '#ff5a1f', '#fbf3df'] },
  { n: 'Coral edition', c: ['#22062b', '#7d1550', '#e8486b', '#ffb199', '#19d3c5', '#fff6ea'] }];
const MS = { on: 0, print: 0, st: 0, step: 0, gw: 0, gs: 0, scr: 0, imp: 0, pan: 0, next: 3, gT: 0, beat: 0, varT: 0, slipK: 0, k: 0, e: 0, ei: 0, cov: 0, fl: 0, ting: 0, pr: 9, pa: 0, hop: 0, hopT: 9, echo: [], echoT: 0, birds: [], gates: [], pal: PRINTS[0].c.map(hexL), hops: 0, tubeHop: 0 }, UM = {};
let msBuilt = false; const mv1 = new V3(), mv2 = new V3(), mv3 = new V3();
const preserveA = { blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor };
function setPrint(i) { MS.print = (i + PRINTS.length) % PRINTS.length; PRINTS[MS.print].c.forEach((h, k) => MS.pal[k].copy(hexL(h))); }
function buildMis() {
  if (msBuilt) return; msBuilt = true;
  mats.comic = new T.ShaderMaterial({ vertexShader: GL.quadV, fragmentShader: GL.comic, depthTest: false, depthWrite: false, uniforms: Object.assign({}, mats.final.uniforms, { uRes2: { value: new T.Vector2(1, 1) }, uFocal: { value: new T.Vector2(.5, .5) }, uScr: { value: 0 }, uImp: { value: 0 }, uPan: { value: 0 }, uSlipK: { value: 0 }, uPulse: { value: new T.Vector2(9, 0) }, uHead: { value: new V3(.5, .5, .05) }, uTing: { value: 0 }, uQt: { value: 1 } }, { uP: U.uP, uCm: U.uCm, uK: U.uK, uWeb: U.uWeb, uSt: U.uSt, uBeat: U.uBeat }) });
  // prints of yourself left hanging in the air
  for (let k = 0; k < 4; k++) { const g = Models.rider({ echo: k + 2, kit: Riders.LIST[save.who].kit, accent: Riders.LIST[save.who].acc || brd().c[3] }); g.visible = false; g.children[0].renderOrder = 6; scene.add(g); MS.echo.push({ g, t: 9 }); }
  // folded paper birds
  const tri = [], cl = [], add = (a, b, c, v) => { tri.push(...a, ...b, ...c); cl.push(v, v, v, v, v, v, v, v, v); }; for (const s of [-1, 1]) { add([0, .05, .30], [s * 1.25, .10, -.18], [0, .02, -.22], .9); add([0, .05, .30], [s * .75, .16, .26], [s * 1.25, .10, -.18], .5); add([0, .05, .30], [0, -.16, .02], [s * .10, .02, -.22], .1); add([0, .02, -.22], [s * .16, .10, -.72], [0, -.03, -.45], .5); } add([0, .05, .30], [.05, .20, .62], [-.05, .20, .62], .5); add([.05, .20, .62], [0, .14, .86], [-.05, .20, .62], .9);
  const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(tri, 3)); bg.setAttribute('color', new T.Float32BufferAttribute(cl, 3));
  for (let i = 0; i < 16; i++) { const u = { uFl: { value: 0 }, uBrk: { value: 0 }, uHue: { value: 3 + i % 2 } }, m = new T.Mesh(bg, mat(GL.birdV, GL.birdF, u, { side: T.DoubleSide })); m.frustumCulled = false; m.visible = false; scene.add(m); MS.birds.push({ m, u, t: rnd(-6, 2), life: 0, o: new V3(), v: new V3(), ph: rnd(0, 6) }); }
  buildCrew();
  // doorways
  for (let i = 0; i < 2; i++) { const u = { uOpen: { value: 0 }, uSeed: { value: i * .37 + .1 } }, m = new T.Mesh(new T.PlaneGeometry(2, 2), mat(GL.gateV, GL.gateF, u, { side: T.DoubleSide })); m.frustumCulled = false; m.visible = false; scene.add(m); MS.gates.push({ m, u, id: -1, used: 0, dx: 0, r: 15 }); }
}
function setLook(i) {
  MS.on = i && save.verse > 0 ? 1 : 0; MS.k = MS.on ? save.verse / 100 : 0; U.uCm.value = MS.on; U.uK.value = MS.k; const full = MS.k >= .5, cl = document.documentElement.classList; cl.toggle('mis', full); cl.toggle('vs', !!MS.on); cl.toggle('vsel', !!i); if (MS.on) { buildMis(); if (!setLook.was) setPrint(save.light); if (envRT) U.uEnv.value = envRT.texture; } else hideMis(); setLook.was = MS.on;
  for (const e of document.querySelectorAll('.vsr')) e.value = i ? save.verse : 0; for (const e of document.querySelectorAll('.vsv')) e.textContent = i ? save.verse : 0; for (const e of document.querySelectorAll('.vst')) e.textContent = tier(i ? save.verse : 0); [...$('oLook').children].forEach((b, n) => b.setAttribute('aria-pressed', n === (i ? 1 : 0)));
  $('ttl').textContent = full ? 'Spidey-Verse' : 'Nazaré'; $('sub').textContent = full ? touch ? 'Every trick lets a little more of it in.' : 'Somewhere past the horizon the world was printed twice. You are Overprint, and every trick lets a little more of it in.' : touch ? 'A hundred feet of Atlantic.' : 'A hundred feet of Atlantic. Outrun the lip to the lighthouse, jump every wave on the open sea, or fly above it all on a foil.'; Sound.style(sst(.24, .8, MS.k)); gulls.visible = !full;
}
const tier = v => v < 1 ? 'All real' : v < 21 ? 'A hint' : v < 46 ? 'Leaking in' : v < 71 ? 'Torn open' : v < 97 ? 'Mostly ink' : 'All the way';
/* the slider. moving it up from nothing turns the look on, and down to nothing turns it off */
function setVerse(v, say) { v = clamp(Math.round(v), 0, 100); save.verse = v; save.look = v > 0 ? 1 : save.look; setLook(v > 0 || mode === 'title' && save.look ? 1 : 0); store(); if (say) hint('Spidey-Verse ' + v + (touch ? '' : '. ' + tier(v) + '.'), 1.4); }
/* how often the figure moves: smooth when real, on threes and then on twos as it turns to ink, and always stepped in the middle of a trick */
const twos = () => !MS.on ? 0 : MS.k > .62 ? 12 : (P.air || P.tubeT > .3) && MS.k > .07 ? (MS.k > .3 ? 12 : 15) : MS.k > .34 ? 20 : 0;
function hideMis() { for (const v of CW.list) { v.on = 0; v.g.visible = false; } for (const e of MS.echo) e.g.visible = false; for (const b of MS.birds) b.m.visible = false; for (const g of MS.gates) g.m.visible = false; if (WL.m) WL.m.visible = false; }

/* ---- lettering ---- */
const WORDS = { land: ['WHUMP!', 'THWOMP!', 'KA-DOOSH!', 'FLOOMP!'], fly: ['FWOOOSH!', 'UP, UP, UP!', 'SKYBOUND!', 'ZWIPP!'], carve: ['SKRRRSH!', 'SHHHRIP!', 'KRSSSH!'], crash: ['KRA-SPLOOSH!', 'GLUB!', 'BLOOOSH!'], tube: ['HOLLOW!', 'INTO THE FOLD!'], hop: ['SLIIIP!', 'NEXT PAGE!', 'WRONG WORLD!'], spin: ['TWIST!', 'WHIRRR!', 'ROUND AGAIN!'] };
const pick = a => a[Math.random() * a.length | 0]; let wordN = 0, wordT = -9;
function word(kind, big) {
  if (!MS.on || mode === 'title' || clock - wordT < (touch ? 2.4 : 1) || MS.k < .5 && Math.random() > (big ? .25 : .05) + MS.k * 1.5) return; if (touch && (!/crash|hop|tube/.test(kind) || clock - popT < 1.4)) return; wordT = clock; $('fx').replaceChildren(); const e = document.createElement('div'), n = 11 + (Math.random() * 5 | 0), pts = []; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * 6.2832, r = i % 2 ? .66 + Math.random() * .08 : .86 + Math.random() * .14; pts.push((50 + Math.cos(a) * r * 50).toFixed(1) + '% ' + (50 + Math.sin(a) * r * 50).toFixed(1) + '%'); }
  const sx = mats.comic.uniforms.uFocal.value, left = (WS.dir < 0 ? 1 - sx.x : sx.x) * 100, side = wordN++ % 2 ? 1 : -1, k = MS.pal.map((c, i) => PRINTS[MS.print].c[i]); e.className = 'wd' + (big ? ' big' : ''); e.style.setProperty('--z', (.52 + .48 * sst(.05, .7, MS.k)).toFixed(2)); e.style.setProperty('--o', (.62 + .38 * sst(.05, .5, MS.k)).toFixed(2)); e.style.left = clamp(left + side * rnd(15, 27), 14, 82) + '%'; e.style.top = clamp((1 - sx.y) * 100 - rnd(4, 24), 12, 66) + '%'; e.style.setProperty('--r', rnd(-13, 13).toFixed(1) + 'deg'); e.style.setProperty('--b', k[wordN % 3 ? 4 : 3]); e.style.setProperty('--i', k[0]); e.style.setProperty('--p', k[5]); const s = document.createElement('i'), s2 = document.createElement('i'), t = document.createElement('b'); s.style.clipPath = s2.style.clipPath = 'polygon(' + pts.join(',') + ')'; s2.className = 'in'; t.textContent = pick(WORDS[kind]); e.append(s, s2, t); $('fx').append(e); setTimeout(() => e.remove(), 950);
}
function caption(txt, sec = 3.4) { if (!MS.on || MS.k < .45 || touch || hintEnd) return; const e = $('cap'); e.textContent = txt; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); clearTimeout(caption.t); caption.t = setTimeout(() => e.classList.remove('on'), sec * 1000); }
const CAPS = ['Meanwhile, nine oceans over...', 'The tide here was drawn by somebody else.', 'Do not look directly at the margins.', 'Some birds are only visiting.', 'Every wave is a page. Turn it.', 'The lighthouse is in every version.', 'Proof copy. Not for resale.'];

/* ---- slipping between worlds ---- */
function slipTo(why) { if (MS.hopT < 1.2) return; MS.hopT = 0; MS.hops++; { const un = PRINTS.map((p, i) => i).filter(i => !CW.seen.has(i) && i !== MS.print); setPrint(un.length ? un[Math.random() * un.length | 0] : MS.print + 1 + (Math.random() * (PRINTS.length - 2) | 0)); } MS.hop = 1; vsSurge(1); MS.imp = calm || MS.k < .7 ? 0 : .16; MS.scr = calm ? .2 : MS.k; MS.gs = MS.gw = 1; MS.varT = 1.1; MS.slipK = 1; clearTrail(); word('hop', 1); caption(PRINTS[MS.print].n + '. World ' + (1000 + Math.random() * 8999 | 0).toLocaleString('en-US') + '.'); Sound.slip(); shake = Math.max(shake, .7); if (!demo) trick('Slipped to ' + PRINTS[MS.print].n, 900, 1); }
const misHit = k => { if (!MS.on) return; vsSurge(k * .8); if (MS.k > .62) MS.imp = Math.max(MS.imp, calm ? 0 : k > .7 ? .15 : .08); MS.scr = Math.max(MS.scr, calm ? 0 : k * .6 * (.25 + .75 * MS.k)); };
/* something big happened: a ring runs out along the web, and more of the other world shows for a moment */
function vsSurge(k) { if (!MS.on) return; MS.ei = Math.min(1, MS.ei + k * .75); MS.fl = Math.max(MS.fl, k * .8); if (MS.pr > .35) { MS.pr = 0; MS.pa = Math.min(1, .30 + .5 * k + .3 * MS.k); } }
function misTrick(name, got) {
  if (!MS.on) return; const n = name.toLowerCase(); if (/slipped/.test(n)) return; vsSurge(clamp(got / 3500, .12, .9)); if (/air|flip|\d{3}|over wave/.test(n) && !/drop/.test(n)) { word(/\d{3}|flip/.test(n) ? 'spin' : 'land', got > 1500); if (got > 2200 && !calm) { if (MS.k > .7) MS.pan = 1; misHit(1); } else misHit(.5); } else if (/barrel|spat/.test(n)) word('tube', 1); else if (/turn|cutback|carve|smack/.test(n)) word('carve');
}

function misStep(dt) {
  if (!MS.on) return; if (mode !== 'ride') $('cap').classList.remove('on'); const still = mode === 'paused' || mode === 'photo'; MS.hopT += dt; MS.step += dt; const fps = 12; if (MS.step > 1 / fps) { MS.st += Math.floor(MS.step * fps) / fps; MS.step %= 1 / fps; } if (still) return;
  MS.beat = Sound.beat() * sst(.3, .8, MS.k); const k = MS.k, air = P.air && !P.dead;
  { const hold = mode === 'title' ? 0 : (air ? .30 + Math.min(.35, P.airT * .16) : 0) + (P.tubeT > .2 ? .30 + Math.min(.45, P.tubeT * .16) : 0); MS.ei = Math.max(0, MS.ei - dt * .85); const t = clamp(hold + MS.ei, 0, 1) * (calm ? .4 : 1); MS.e += (t - MS.e) * (1 - Math.exp(-dt * (t > MS.e ? 9 : 2.2))); MS.pr += dt * 1.5; MS.pa = Math.max(0, MS.pa - dt * .62); MS.fl = Math.max(0, MS.fl - dt * 1.6);
    const dg = danger(); MS.ting += ((eyes() ? 0 : dg) * sst(.03, .16, k) - MS.ting) * (1 - Math.exp(-dt * 7)); }
  // the glitch director: never constant, never regular
  MS.gT -= dt; if (MS.gT <= 0) { MS.gT = rnd(1.6, 5.2) * (calm ? 2.2 : 1) * (touch ? 2 : 1) * (1.9 - .9 * MS.k); const r = Math.random(), k = rnd(.45, 1), a = sst(.02, .7, MS.k); if (r < .42) { MS.gw = k * a; MS.fl = Math.max(MS.fl, k * .55); } else if (r < .74) { MS.gs = k * a; if (MS.k < .5 && MS.pr > 1) { MS.pr = 0; MS.pa = .28; } } else if (r < .88) { MS.scr = calm ? 0 : k * .55 * (.2 + .8 * a); MS.varT = Math.max(MS.varT, .22); MS.fl = Math.max(MS.fl, k * .7); } else { MS.gw = MS.gs = k * a; MS.scr = calm ? 0 : .5 * (.2 + .8 * a); } if (mode !== 'title' && MS.k > .35) Sound.glitch(k * a); }
  const d = (v, r) => Math.max(0, v - dt * r); MS.gw = d(MS.gw, 1.9); MS.gs = d(MS.gs, 1.7); MS.scr = d(MS.scr, 2.6); MS.imp = d(MS.imp, 1); MS.pan = d(MS.pan, 1.5); MS.varT = d(MS.varT, 1); MS.slipK = d(MS.slipK, .8); MS.hop = d(MS.hop, 1.2);
  if (mode === 'ride' && (MS.next -= dt) < 0) { MS.next = rnd(16, 30); caption(pick(CAPS)); }
  if (P.tubeT > 1.1) { if (!MS.tubeHop) { MS.tubeHop = 1; if (MS.k > .3) slipTo('barrel'); else vsSurge(1); } } else if (P.tubeT <= 0) MS.tubeHop = 0;
  if (mode === 'ride' && !demo) CW.seen.add(MS.print); echoes(dt); paperBirds(dt); doorways(dt); crewStep(dt); webLine(dt);
}
function misUniforms() {
  const k = MS.k, base = k >= .97 ? 1 : .93 * Math.pow(sst(.13, 1.0, k), .92), cv = clamp(base + (k >= .97 ? 0 : MS.e * (.09 + .62 * k)), 0, 1); MS.cov = cv; U.uWeb.value.z = k >= .97 ? 1 : Math.min(.99, cv); U.uWeb.value.w = MS.st * .021; U.uFlk.value = calm ? 0 : MS.fl > .12 ? MS.fl * (.35 + .5 * k) : 0;
  const c = mats.comic.uniforms; c.uQt.value = touch ? .4 : 1; if (touch) { MS.imp = 0; MS.pan = 0; MS.scr = Math.min(MS.scr, .35); } c.uTing.value = MS.ting;      // a small screen gets a quieter page c.uPulse.value.set(MS.pr, MS.pa); if (MS.ting > .02) { rider.userData.m.head.getWorldPosition(mv1); const d = Math.max(1, mv1.distanceTo(cam.position)); mv1.project(cam); c.uHead.value.set(mv1.x * .5 + .5, mv1.y * .5 + .5, Math.max(.030, .30 / (2 * d * Math.tan(cam.fov * Math.PI / 360)))); }
  U.uSt.value = MS.st; U.uGw.value = MS.gw > .12 ? MS.gw : 0; U.uGs.value = MS.gs > .12 ? MS.gs : 0; U.uBeat.value = MS.beat; const v = MS.varT > 0 ? 1 + (Math.floor(MS.st * 12) + MS.hops) % 3 : 0; rider.userData.uVar.value = v; const w = sky.material.uniforms; w.uTear.value.set((kindT ? 0 : .35) * WS.dir, .16, .62, kindT ? .8 : 1 + .5 * MS.gs + 1.5 * sst(0, 1.5, CW.fin)); w.uRift.value.set(.88, .10, .40).normalize();
}
function echoes(dt) {
  MS.echoT -= dt; const act = (P.air && !P.dead && P.airT > .15 || MS.hop > 0 || P.tubeT > .4) && mode !== 'title' && P.vis > .5; if (act && MS.k > .24 && MS.echoT <= 0) { MS.echoT = lerp(.24, .11, sst(.1, .6, MS.k)); const e = MS.echo.reduce((a, b) => a.t > b.t ? a : b); e.t = 0; rig.updateMatrixWorld(true); e.g.matrixAutoUpdate = false; e.g.matrix.copy(rider.matrixWorld); e.g.matrixWorldNeedsUpdate = true; for (let i = 0; i < 15; i++) e.g.userData.bones[i].copy(rider.userData.bones[i]); }
  for (const e of MS.echo) { e.t += dt; e.g.visible = e.t < .42 && mv3.setFromMatrixPosition(e.g.matrix).distanceTo(cam.position) > 7.5; }
}
function paperBirds(dt) {
  const near = mode === 'title', nb = Math.round((touch ? 7 : 16) * sst(.2, .85, MS.k)); for (const b of MS.birds) { b.t += dt; if (MS.birds.indexOf(b) >= nb) b.t = Math.min(b.t, -.2); if (b.t < 0) { b.m.visible = false; continue; } if (b.life <= 0) { b.life = rnd(3.5, 9); b.t = 0; const a = near ? rnd(-.6, .6) : Math.atan2(-hd.z, hd.x) + rnd(-.9, .9), r = near ? rnd(90, 210) : rnd(13, 46); if (near) b.o.set(cam.position.x + Math.sin(a) * r, cam.position.y - rnd(4, 34), cam.position.z + Math.cos(a) * r); else b.o.set(rpos.x + Math.cos(a) * r, Math.max(rpos.y, groundY(rpos.x + Math.cos(a) * r, rpos.z - Math.sin(a) * r)) + rnd(3, 15), rpos.z - Math.sin(a) * r); b.v.set(rnd(-4, 4), rnd(-.4, .8), rnd(-4, 4)); if (!near) b.v.addScaledVector(hd, (P.air ? 14 : P.S * .92)); b.say = 0; }
    b.life -= dt; const br = b.life < .55 ? 1 - b.life / .55 : b.t < .30 ? 1 - b.t / .30 : Math.sin(b.t * 2.3 + b.ph) > .985 ? .35 : 0; b.o.addScaledVector(b.v, dt); b.m.visible = true; b.m.position.copy(b.o); b.m.rotation.set(0, Math.atan2(b.v.x, b.v.z), Math.sin(b.t * 1.4 + b.ph) * .3); b.m.scale.setScalar(near ? 2.6 : 1.05); b.u.uFl.value = Math.floor((clock * 9 + b.ph) * 1.4) / 1.4; b.u.uBrk.value = br; if (b.life < .55 && !b.say) { b.say = 1; if (!near && mv1.copy(b.o).distanceTo(rpos) < 34) Sound.blip(); } if (b.life <= 0) { b.t = -rnd(.4, 3.5); b.m.visible = false; } }
}
/* doorways stand over the waves. Fly through one and the whole world is reprinted. */
/* leave the lip and a thread stays stuck to it: it pays out as you climb, pulls tight, and snaps */
const WL = { m: null, pt: null, on: 0, t: 0, len: 0, a: new V3(), snap: 0, vis: 0, u: null };
function webLine(dt) {
  if (!WL.m) { const n = 16, P0 = [], S = [], I = []; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { P0.push(i, 0, 0); S.push(s); } for (let i = 0; i < n - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P0, 3)); g.setAttribute('side', new T.Float32BufferAttribute(S, 1)); g.setIndex(I); WL.pt = Array.from({ length: n }, () => new V3()); WL.u = { uPt: { value: WL.pt }, uWid: { value: .02 }, uFade: { value: 1 } }; WL.m = new T.Mesh(g, mat(GL.ribbonV, GL.silkF, WL.u, Object.assign({ side: T.DoubleSide }, soft))); WL.m.frustumCulled = false; WL.m.visible = false; WL.m.renderOrder = 7; scene.add(WL.m); }
  const air = P.air && !P.dead && P.vis > .5 && mode === 'ride'; if (air && !WL.was && MS.k > .06 && P.vel.y > 3.5) { Object.assign(WL, { on: 1, t: 0, snap: 0 }); WL.a.copy(rpos); WL.a.y = groundY(rpos.x, rpos.z) + .1; } WL.was = air; if (!WL.on) { WL.m.visible = false; return; }
  WL.t += dt; rider.updateWorldMatrix(true, true); rider.userData.m.hdF.getWorldPosition(mv1); const L = mv1.distanceTo(WL.a), max = lerp(34, 62, sst(.1, .7, MS.k)); if (!WL.snap && (L > max || !air || WL.t > 3)) { WL.snap = .0001; if (air) vsSurge(.18); } if (WL.snap) { WL.snap += dt * 2.6; if (WL.snap > 1) { WL.on = 0; WL.m.visible = false; return; } }
  const tight = WL.snap ? 0 : sst(.35, .95, L / max); for (let i = 0; i < 16; i++) { const t = i / 15, u = WL.snap ? t * (1 - WL.snap) : t, sag = (1 - tight) * L * .16 * 4 * u * (1 - u), w = (WL.snap ? .5 : .16 * (1 - tight)) * Math.sin(u * 11 - WL.t * 17) * u; WL.pt[i].lerpVectors(mv1, WL.a, u); WL.pt[i].y -= sag; WL.pt[i].x += w * hd.z; WL.pt[i].z -= w * hd.x; }
  WL.u.uWid.value = lerp(.032, .060, sst(.1, .8, MS.k)) * Math.max(1, mv1.distanceTo(cam.position) * .09); WL.u.uFade.value = (WL.snap ? 1 - WL.snap : 1) * lerp(.55, 1, sst(.08, .5, MS.k)); WL.m.visible = true;
}
function doorways(dt) {
  if (MS.k < .45) { for (const g of MS.gates) g.m.visible = false; return; }
  const act = mode === 'ride' && FW; MS.gates.forEach((g, i) => {
    if (!act) { g.m.visible = false; g.id = -1; return; } const c = fw.c[i + 1]; if (g.id !== c.id) { g.id = c.id; g.used = 0; g.u.uOpen.value = 0; g.has = c.id % 2 === 0 || Math.random() < .35; g.dx = clamp(P.x - c.m, -90, 90) + rnd(-26, 26); g.r = 13 + 5 * WS.scale; }
    if (!g.has) { g.m.visible = false; return; } const x = c.m + g.dx; cell(i + 1); const z = WS.zo + 24 * WS.scale, y = Math.max(8, 30 * W.amp(W.sOf(x), x) * WS.scale) + g.r * .62 + 2; cell(1); if (!g.used) { const far = Math.abs(P.x - x); if (i === 1 && far > 70) g.dx += Math.sign(P.x - x) * dt * 22; }
    g.u.uOpen.value = lerp(g.u.uOpen.value, g.used ? 0 : 1 + .05 * MS.beat, Math.min(1, dt * (g.used ? 9 : 2.2))); g.m.visible = g.u.uOpen.value > .02; g.m.position.set(x, y, z); g.m.scale.setScalar(g.r); g.m.rotation.set(0, clamp((P.x - x) * .008, -.6, .6), Math.sin(MS.st * .5) * .15);
    if (!g.used && P.air && !P.dead && Math.abs(P.pos.z - z) < 5 && Math.hypot(P.pos.x - x, P.pos.y - y) < g.r * .98) { g.used = 1; slipTo('door'); score += 1500 * combo; P.vel.y = Math.max(P.vel.y, 7); }
  });
}
/* where the surfer is on the page: ink stays in register there and slips toward the edges */
const eyes = () => camI === 1 && (mode === 'ride' || mode === 'paused');      // looking out of the surfer's own eyes
function focal() { mv3.copy(rpos); mv3.y += .8; mv3.project(cam); const f = mats.comic.uniforms.uFocal.value, on = !kindT && mv3.z < 1 && !eyes(); f.x += ((on ? clamp(mv3.x * .5 + .5, .2, .8) : .5) - f.x) * .2; f.y += ((on ? clamp(mv3.y * .5 + .5, .2, .8) : .52) - f.y) * .2; }

/* ---------- secrets ----------
   Things to stumble on, in both kinds of ride. What you have found is kept in the logbook. */
const SECRETS = [
  ['bottle', 'Message in a bottle', 'Free world. Something small is drifting with a red pennant on it.', 'Somebody uncorked a very short letter.'],
  ['whale', 'The singer', 'Free world. When you hear a low song, watch the water ahead.', 'A humpback, showing off.'],
  ['duck', 'The Admiral', 'Free world. Very large, very yellow, outranks you.', 'Lost from a very big bath. Bouncy.'],
  ['boat', 'The late shift', 'Free world under a full moon. Follow the lanterns.', 'They have been fishing out there for a long, long time.'],
  ['star', 'Make a wish', 'Any ride under a full moon. Be in the air when it falls.', 'You were flying when it fell.'],
  ['shake', 'Driver\u2019s handshake', 'On the tow rope, swing left and right until the driver notices.', 'Now you are friends for life.'],
  ['lamp', 'The keeper says hello', 'Near the lighthouse the lamp starts to blink. Answer with two quick hops.', 'Three long, one short, two short, one short, one long. Ol\u00e1.'],
  ['fish', 'Rush hour', 'Stay in the barrel until you have company.', 'The sardines had right of way.'],
  ['festa', 'Festa on the fort', 'Lighthouse or Endless. Build a x6 combo and look at the fort.', 'They were saving those for August.'],
  ['pato', 'Pato', 'On the title screen, type the Portuguese word for duck, or tap the title five times.', 'Your board is now a duck. Do it again to change back.'],
  ['crew', 'The whole crew', 'Spidey-Verse at 60 or more. Surf with all three visitors.', 'Grain, Pane and Stitch, together on one page.'],
  ['centre', 'Centrefold', 'Spidey-Verse at 30 or more. See all six prints in one session.', 'Every world on a single sheet.']];
const SX = { props: {}, next: 13, kind: null, morse: 0, hops: [], swing: 0, swingD: 0, star: 0, starT: 9, fest: -1, festD: 0, fish: [], fishOn: 0, tap: 0, typed: '' }, foundN = () => SECRETS.filter(s => save.found[s[0]]).length;
const NOTES = ['The next one is bigger.', 'If found, please return to the sea.', 'You surf like my aunt. She was very good.', 'Wax. Send wax.', 'It was me who took the lighthouse key.'];
function found(id) {
  if (demo && id !== 'pato') return; const s = SECRETS.find(a => a[0] === id), fresh = !save.found[id]; if (fresh) { save.found[id] = 1; store(); book(); } const n = foundN();
  if (mode === 'ride' || mode === 'tow') { const got = (fresh ? 1500 : 400) * combo; score += got; comboT = 5; pop(s[1], fresh ? 'Secret ' + n + ' of ' + SECRETS.length + ', +' + got.toLocaleString('en-US') : '+' + got.toLocaleString('en-US')); }
  Sound.chime(fresh); if (fresh && n === 6) { goldBoard(); hint('Six secrets found. Every character has a gold board now.', 5); }
}
function book() {
  const n = foundN(); $('bookN').textContent = $('bookP').textContent = n + ' of ' + SECRETS.length; $('bookL').replaceChildren(...SECRETS.map(s => { const li = document.createElement('li'), b = document.createElement('b'), p = document.createElement('span'), ok = save.found[s[0]]; li.className = ok ? 'ok' : ''; b.textContent = ok ? s[1] : 'Not found yet'; p.textContent = ok ? s[3] : s[2]; li.append(b, p); return li; }));
}
let bookFrom = 'title'; function openBook() { bookFrom = mode === 'paused' ? 'pause' : 'title'; book(); medalTable(); show('book'); $('bBookX').focus({ preventScroll: true }); } function closeBook() { show(bookFrom); }
const addM = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor };
function glow(c, w, h, a = 0) { const m = new T.Mesh(quadG, new T.ShaderMaterial(Object.assign({ vertexShader: 'uniform vec3 uC; uniform vec3 uE; varying vec3 vC; varying vec2 vUv; void main(){ vUv=position.xy; vC=uC; float s=sin(uE.z),c=cos(uE.z); vec4 v=viewMatrix*modelMatrix*vec4(0.,0.,0.,1.); v.xy+=mat2(c,s,-s,c)*(position.xy*uE.xy); gl_Position=projectionMatrix*v; }', fragmentShader: GL.flat, uniforms: { uC: { value: c }, uE: { value: c3(w, h, a) } } }, addM))); m.frustumCulled = false; m.renderOrder = 9; m.visible = false; return m; }
const ball = (c, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => Models.at(Models.paint(new T.SphereGeometry(1, 22, 16), c), x, y, z, rx, ry, rz, [sx, sy, sz]), tube = (c, r1, r2, h, x, y, z, rx = 0, ry = 0, rz = 0, n = 12) => Models.at(Models.paint(new T.CylinderGeometry(r1, r2, h, n), c), x, y, z, rx, ry, rz);
const duckGeo = () => { const y = '#f7a800', o = '#ee5a10'; return Models.merge([ball(y, 0, .72, 0, 1.45, .92, 1.10), ball(y, -1.25, 1.18, 0, .52, .34, .42, 0, 0, -.7), ball(y, .82, 1.95, 0, .72, .70, .68), ball(o, 1.52, 1.86, 0, .36, .11, .34), ball(o, 1.47, 1.72, 0, .28, .07, .27), ball('#0b0c10', 1.30, 2.16, .36, .10, .13, .08), ball('#0b0c10', 1.30, 2.16, -.36, .10, .13, .08), ball(y, -.15, .95, 1.0, .80, .42, .22, .2), ball(y, -.15, .95, -1.0, .80, .42, .22, -.2), Models.at(Models.paint(new T.ConeGeometry(.62, .62, 4), '#e9eef2'), .74, 2.82, 0, 0, .78, 0, [1, 1, .45])]); };
function whaleGeo() {
  const NL = 46, NW = 26, P0 = [], C = [], I = [], dk = Models.col('#28333e'), wh = Models.col('#d7dfe0'), gr = Models.col('#8d9aa0'); for (let i = 0; i <= NL; i++) { const t = i / NL, x = 6.6 - 13.6 * t, r = 1.72 * Math.pow(Math.sin(Math.PI * Math.pow(Math.min(1, t * .97 + .012), .62)), .85) * (1 - .30 * sst(.45, 1, t)) + .10, jaw = sst(.30, .02, t); for (let k = 0; k < NW; k++) { const a = k / NW * 6.28318, s = Math.sin(a), c = Math.cos(a), low = s < -.12 && t < .62; P0.push(x, s * r * (low ? 1.06 + .20 * sst(.5, .15, t) : .94 - .25 * jaw), c * r * .96); C.push(...(low ? (k % 2 ? gr : wh) : dk)); } }
  for (let i = 0; i < NL; i++) for (let k = 0; k < NW; k++) { const p = i * NW + k, q = i * NW + (k + 1) % NW; I.push(p, p + NW, q, q, p + NW, q + NW); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P0, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); { const n = g.attributes.normal; if (n.getY(20 * NW + 6) < 0) { for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } g.setIndex(I); g.computeVertexNormals(); } }
  return Models.merge([g, ball('#dfe6e6', 2.3, -.5, 2.9, .62, .13, 2.1, .30, -.45), ball('#dfe6e6', 2.3, -.5, -2.9, .62, .13, 2.1, -.30, .45), ball('#28333e', -7.0, .05, 1.15, .62, .10, 1.45, 0, .55), ball('#28333e', -7.0, .05, -1.15, .62, .10, 1.45, 0, -.55), ball('#28333e', -2.7, 1.42, 0, .62, .34, .10, 0, 0, .25), ball('#07090b', 4.0, .05, 1.28, .10, .10, .06), ball('#07090b', 4.0, .05, -1.28, .10, .10, .06)]);
}
function boatGeo() {
  const NL = 24, NW = 12, P0 = [], C = [], I = [], a = Models.col('#1f7d78'), b = Models.col('#e8dcc0'), w = Models.col('#7b5a3a'); for (let i = 0; i <= NL; i++) { const t = i / NL, x = -5.2 + 10.8 * t, h = 1.05 + 1.9 * Math.pow(Math.abs(t * 2 - 1), 2.6) * (t > .5 ? 1.25 : .7), wd = 1.75 * Math.pow(Math.sin(Math.PI * (t * .94 + .03)), .55); for (let k = 0; k <= NW; k++) { const u = k / NW * 2 - 1, d = Math.abs(u); P0.push(x, -.5 + (h + .5) * Math.pow(d, 1.7), Math.sign(u) * wd * Math.pow(d, .6)); C.push(...(d > .92 ? b : d > .55 ? a : w)); } } for (let i = 0; i < NL; i++) for (let k = 0; k < NW; k++) { const p = i * (NW + 1) + k, q = p + 1; I.push(p, q, p + NW + 1, q, q + NW + 1, p + NW + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P0, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); const fig = (x, z, c) => [ball(c, x, 1.55, z, .30, .55, .28), ball('#c99a78', x, 2.25, z, .17, .19, .17), tube('#2a2f36', .10, .24, .16, x, 2.42, z)]; return Models.merge([g, tube('#5b4028', .09, .12, 5.6, .6, 3.2, 0), tube('#5b4028', .05, .05, 5.2, .2, 5.3, 0, 0, 0, Math.PI / 2 + .35), ball('#b9b29c', .1, 5.0, 0, 2.3, .22, .24, 0, 0, .35), ...fig(-2.4, .3, '#6d2f2a'), ...fig(-1.1, -.4, '#2f4a66'), ...fig(2.4, .2, '#4d5d3a')]);
}
function buildSecrets() {
  const own = (g, o = {}) => { const m = new T.Mesh(g, solid(Object.assign({ gloss: .35 }, o))); m.frustumCulled = false; m.material.side = T.DoubleSide; const r = new T.Group(); r.add(m); r.visible = false; scene.add(r); return r; };
  const bt = Models.merge([tube('#2f8f6b', .26, .26, .85, 0, .42, 0), tube('#2f8f6b', .11, .24, .28, 0, .98, 0), tube('#2f8f6b', .10, .10, .22, 0, 1.2, 0), tube('#b98a56', .09, .09, .16, 0, 1.36, 0), tube('#f3e6c4', .15, .15, .60, 0, .45, .13), tube('#3a2c1e', .018, .018, 1.3, 0, 1.9, 0), Models.at(Models.paint(new T.ConeGeometry(.24, .75, 3), '#e2331f'), .34, 2.32, 0, 0, 0, -Math.PI / 2, [1, 1, .15])]);
  SX.props = { bottle: own(bt, { gloss: .8 }), duck: own(duckGeo(), { gloss: .6 }), whale: own(whaleGeo(), { gloss: .55 }), boat: own(boatGeo(), { gloss: .1, emit: .10 }) };
  SX.lamps = [[5.2, 3.6], [-4.7, 2.7], [.6, 6.2], [2.2, 2.6]].map(a => { const g = glow(c3(5, 2.6, .8), 1.5, 1.5); g.position.set(a[0], a[1], 0); g.visible = true; SX.props.boat.add(g); return g; });
  SX.lamp = glow(c3(6, 4.2, 2), 10, 10); SX.lamp.position.copy(land.userData.lamp); land.add(SX.lamp); SX.starM = glow(c3(8, 9, 11), 520, 7, .5); scene.add(SX.starM);
  // fish
  const fin = (w, h, c, x, y, z, rx, ry, rz) => { const s = new T.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(-w * .1, h * .7, -w * .55, h); s.quadraticCurveTo(-w * .75, h * .5, -w, h * .12); s.lineTo(-w * .5, 0); s.closePath(); const g = Models.paint(new T.ShapeGeometry(s, 5), c); return Models.at(g, x, y, z, rx, ry, rz); };
  const fbody = (() => { const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(new T.Vector2(.062 * Math.pow(Math.sin(Math.PI * Math.min(1, t * .93 + .035)), .75) * (1 - .35 * t), .34 - .68 * t)); } const g = new T.LatheGeometry(pts, 12); g.rotateZ(-Math.PI / 2); const p = g.attributes.position, n = p.count, c = new Float32Array(n * 3), bk = [.010, .045, .11], sd2 = [.09, .26, .42], bl = [.80, .88, .92]; for (let i = 0; i < n; i++) { const y = p.getY(i) / .062, k = y > .25 ? bk : y > -.12 ? sd2 : bl; p.setZ(i, p.getZ(i) * .72); c.set(k, i * 3); } g.setAttribute('color', new T.BufferAttribute(c, 3)); return g; })();
  const fg = Models.merge([fbody, fin(.30, .34, '#5f86a0', .13, .02, .03, Math.PI / 2 - .22, 0, -.12), fin(.30, .34, '#5f86a0', .13, .02, -.03, -Math.PI / 2 + .22, 0, -.12), fin(.13, .14, '#54788f', -.08, -.02, .03, Math.PI / 2 - .3, 0, -.1), fin(.13, .14, '#54788f', -.08, -.02, -.03, -Math.PI / 2 + .3, 0, -.1), fin(.15, .11, '#2f4f66', -.30, .0, 0, 0, 0, .1), fin(.17, -.16, '#2f4f66', -.30, .0, 0, 0, 0, -.1)]), NF2 = 40; fg.setAttribute('icol', new T.InstancedBufferAttribute(new Float32Array(NF2 * 3).fill(1), 3)); SX.fishM = new T.InstancedMesh(fg, solid({ gloss: .9 }), NF2); SX.fishM.frustumCulled = false; SX.fishM.visible = false; scene.add(SX.fishM); for (let i = 0; i < NF2; i++) SX.fish.push({ t: 9, p: new V3(), v: new V3() });
  // fireworks
  const NB2 = 560, sd = new Float32Array(NB2 * 4); for (let i = 0; i < NB2 * 4; i++) sd[i] = Math.random(); SX.festU = { uT: { value: 9 }, uC: { value: [c3(6, 1.2, .5), c3(6, 4, .8), c3(.7, 4.5, 3), c3(5, 5, 5.5), c3(4.5, .9, 3.4), c3(1, 2.4, 6)] } };
  SX.festM = new T.Mesh(inst(NB2, { seed: new T.InstancedBufferAttribute(sd, 4) }), new T.ShaderMaterial(Object.assign({ uniforms: SX.festU, fragmentShader: GL.flat, vertexShader: 'attribute vec4 seed; uniform float uT; uniform vec3 uC[6]; varying vec3 vC; varying vec2 vUv; void main(){ vUv=position.xy; float b=floor(seed.w*7.99), t=uT-b*.62; vec3 c=vec3((fract(b*.618)-.5)*86.,48.+fract(b*.37)*34.,(fract(b*.27)-.5)*30.); float a=seed.x*6.2832, z=seed.y*2.-1., r=sqrt(1.-z*z); vec3 d=vec3(cos(a)*r,z,sin(a)*r)*(.75+.25*seed.z); vec3 p=c+d*23.*(1.-exp(-max(t,0.)*2.4)); p.y-=2.2*t*t; float on=step(0.,t)*max(0.,1.-t/2.3); int k=int(mod(b,6.)); vC=uC[k]*on*on*(.6+.8*step(.5,fract(t*9.+seed.z*5.))); vec4 v=modelViewMatrix*vec4(p,1.); v.xy+=position.xy*(.9*on+.25*step(.01,on)); gl_Position=projectionMatrix*v; }' }, addM))); SX.festM.frustumCulled = false; SX.festM.visible = false; SX.festM.renderOrder = 9; SX.festM.position.set(Models.FORT.x, Models.FORT.y, Models.FORT.z); land.add(SX.festM);
  book(); if (foundN() >= 6) goldBoard();
}
/* one thing at a time floats out there. It drifts with the water, so it rides up and over each wave as the wave passes under it. */
function spawnProp(kind, d = 170, side = rnd(-9, 9)) {
  const c = Math.cos(P.psi), s = Math.sin(P.psi), m = SX.props[kind]; Object.assign(m.userData, { x: rpos.x + c * d + s * side, z: rpos.z - s * d + c * side, t: 0, hit: 0, y: 0, a: rnd(0, 6), out: 0 }); SX.kind = kind; m.visible = true; if (kind === 'whale') Sound.song(); if (kind === 'boat') { m.userData.a = P.psi + 1.3; }
}
function dropProp() { if (SX.kind) SX.props[SX.kind].visible = false; SX.kind = null; }
function propsStep(dt) {
  if (!FW || mode !== 'ride') { if (SX.kind && !(FW && mode === 'paused')) dropProp(); return; }
  if (!SX.kind) { if ((SX.next -= dt) < 0 && !P.dead) { const pool = ['bottle', 'whale', 'duck'].concat(LIGHTS[save.light].night ? ['boat'] : []), fresh = pool.filter(k => !save.found[k]), from = fresh.length && Math.random() < .75 ? fresh : pool; spawnProp(from[Math.random() * from.length | 0], 190); SX.next = rnd(16, 34); } return; }
  const k = SX.kind, m = SX.props[k], o = m.userData; o.t += dt; o.z += W.FLOW * dt; const dx = o.x - rpos.x, dz = o.z - rpos.z, far = Math.hypot(dx, dz), ahead = dx * Math.cos(P.psi) - dz * Math.sin(P.psi), side = dx * Math.sin(P.psi) + dz * Math.cos(P.psi); if (far > 330 || ahead < -70) return dropProp();
  // it helps you a little: things ahead edge toward your line
  if (!o.hit && ahead > 12 && Math.abs(side) > (k === 'boat' ? 19 : 1.5) && k !== 'whale') { const pull = -Math.sign(side) * dt * (k === 'boat' ? 1.5 : 3.4); o.x += Math.sin(P.psi) * pull; o.z += Math.cos(P.psi) * pull; }
  const gy = groundY(o.x, o.z), sx = groundY(o.x + 2, o.z) - groundY(o.x - 2, o.z), sz = groundY(o.x, o.z + 2) - groundY(o.x, o.z - 2);
  if (k === 'whale') {
    if (!o.go) { if (ahead > 95 && o.t < 9) { m.visible = false; return; } o.go = 1; o.t = 0; o.x = rpos.x + Math.cos(P.psi) * 62 + Math.sin(P.psi) * (o.s = Math.random() < .5 ? -15 : 15); o.z = rpos.z - Math.sin(P.psi) * 62 + Math.cos(P.psi) * o.s; m.scale.setScalar(1.35); o.y0 = groundY(o.x, o.z); o.a = P.psi + (o.s > 0 ? .7 : -.7); return; }
    m.visible = true; const t = o.t, y = -13 + 23 * t - 5.6 * t * t, pt = lerp(1.35, -.25, sst(.5, 3.5, t)); m.position.set(o.x + Math.cos(o.a) * t * 2.2, lerp(o.y0, gy, .5) + y, o.z - Math.sin(o.a) * t * 2.2); m.rotation.set(0, 0, 0); m.quaternion.setFromAxisAngle(Yw, o.a).multiply(QB.setFromAxisAngle(up2.set(0, 0, 1), pt)).multiply(QB.setFromAxisAngle(up2.set(1, 0, 0), sst(.9, 3.2, t) * 2.1));
    if (t < 1.4 && y > -7 || o.out === 1 && y < -1) { if (Math.random() < dt * 26) burst(o.x + rnd(-4, 4), gy + .3, o.z + rnd(-4, 4), 9, 1.8); if (!o.out) { o.out = 1; Sound.boom(.5); found('whale'); } } if (o.out === 1 && t > 2.6 && y < -1) { o.out = 2; Sound.boom(1); for (let i = 0; i < 5; i++) burst(o.x + rnd(-5, 5), gy + .5, o.z + rnd(-5, 5), 60, 4.5); shake = Math.max(shake, clamp(1.2 - far / 90, 0, .9)); }
    if (P.air && !o.over && far < 15 && rpos.y > m.position.y) { o.over = 1; trick('Over the whale', 2500); } if (t > 4.6) { o.go = 0; dropProp(); } return;
  }
  const bob = Math.sin(clock * 1.7 + o.a) * .12; m.position.set(o.x, gy + bob + (k === 'duck' ? -.25 : k === 'boat' ? .15 - 7 * sst(0, 4, o.out) : -.1), o.z); up.set(-sx / 4, 1, -sz / 4).normalize(); m.quaternion.setFromUnitVectors(Yw, up).multiply(QB.setFromAxisAngle(Yw, o.a + (k === 'boat' ? 0 : clock * .22))); m.scale.setScalar(k === 'duck' ? 1.7 * (1 - .18 * Math.max(0, Math.sin(o.hit * 24)) * Math.exp(-o.hit * 4) * (o.hit > 0 ? 1 : 0)) : k === 'bottle' ? 1.25 : 1.55); if (o.hit) o.hit += dt;
  if (k === 'boat') { if (far < 58 && !o.hit && inSight(o.x, m.position.y + 3, o.z)) { o.hit = .01; found('boat'); Sound.song(); } if (o.hit > 3) o.out += dt; if (o.out > 4) dropProp(); SX.lamps.forEach((g, i) => { g.material.uniforms.uC.value.set(5, 2.6, .8).multiplyScalar(.75 + .25 * Math.sin(clock * 7 + i * 2)); }); return; }
  const dy = rpos.y - m.position.y; if (!o.hit && !P.dead && far < (k === 'duck' ? 4.4 : 5) && dy < (k === 'duck' ? 5.5 : 9) && dy > -3) { o.hit = .01; if (k === 'duck') { Sound.squeak(); found('duck'); if (P.air || FO.on) P.vel.y = Math.max(P.vel.y, 15); else takeoff(15, Math.cos(P.psi), Math.sin(P.psi)); word('land', 1); } else { found('bottle'); hint('The letter says: \u201c' + NOTES[Math.random() * NOTES.length | 0] + '\u201d', 5); m.visible = false; dropProp(); } }
}
const MORSE = (() => { const o = []; let t = 0; for (const l of ['---', '.-..', '.-']) { for (const c of l) { const d = c === '-' ? .54 : .18; o.push([t, t + d]); t += d + .2; } t += .42; } return { o, len: t + 1.6 }; })();
function inSight(x, y, z) { for (const t of [.2, .4, .6, .8]) if (groundY(lerp(cam.position.x, x, t), lerp(cam.position.z, z, t)) > lerp(cam.position.y, y, t)) return false; const p = up2.set(x, y, z).project(cam); return p.z < 1 && Math.abs(p.x) < .95 && Math.abs(p.y) < .95; }
function secretsStep(dt) {
  propsStep(dt); const riding = mode === 'ride' && !FW;
  // the keeper
  const blink = riding && !free && prog > .30 && !SX.lampOk; if (blink) { SX.morse = (SX.morse + dt) % MORSE.len; SX.lamp.visible = MORSE.o.some(a => SX.morse >= a[0] && SX.morse < a[1]); } else if (SX.lampOk > 0) { SX.lampOk -= dt; SX.lamp.visible = SX.lampOk > 0 && Math.sin(clock * (calm ? 4 : 14)) > 0; if (SX.lampOk <= 0) SX.lampOk = -1; } else SX.lamp.visible = false; SX.blink = blink;
  // the tow
  if (mode === 'tow' && Math.abs(inp.x) > .5) { const d = Math.sign(inp.x); if (d !== SX.swingD) { SX.swingD = d; if (++SX.swing === 5) { Sound.horn(); found('shake'); } } }
  // stars
  const night = LIGHTS[save.light].night && (mode === 'ride'); if (night && SX.star <= 0) { SX.starT -= dt; if (SX.starT < 0 || P.air && P.airT > .25 && P.airT - dt <= .25 && Math.random() < .4) { SX.starT = rnd(12, 26); SX.star = 1.7; SX.starA = rnd(-.5, .5); } }
  if (SX.star > 0) { SX.star -= dt; const u = 1 - SX.star / 1.7, a = Math.atan2(hd.x, hd.z) + SX.starA + (u - .5) * .55, e = .62 - u * .34; SX.starM.visible = night; SX.starM.position.set(cam.position.x + Math.sin(a) * Math.cos(e) * 6000, cam.position.y + Math.sin(e) * 6000, cam.position.z + Math.cos(a) * Math.cos(e) * 6000); const w = Math.sin(Math.PI * clamp(u, 0, 1)), un = SX.starM.material.uniforms; un.uE.value.set(900 * w + 20, 26, -.55 * (WS.dir > 0 ? -1 : -1)); un.uC.value.set(9, 10, 12).multiplyScalar(w); if (P.air && !P.dead && !SX.wish && night && u > .15) { SX.wish = 1; found('star'); } } else { SX.starM.visible = false; SX.wish = 0; }
  // the barrel at rush hour
  if (mode === 'ride' && P.tubeT > 1.0 && !SX.fishOn) { SX.fishOn = 1; found('fish'); Sound.blub(); SX.fish.forEach((f, i) => { f.t = -i * .022; f.w = 0; }); } if (P.tubeT <= 0) SX.fishOn = 0; fishStep(dt);
  if (riding && combo >= 6 && !SX.festD) { SX.festD = 1; SX.fest = 0; SX.boomN = 0; found('festa'); hint('Look at the fort', 2.5); } festStep(dt);
}
function festStep(dt) { if (SX.fest >= 0) { SX.fest += dt; if (SX.boomN < 8 && SX.fest > SX.boomN * .62) { SX.boomN++; Sound.boom(.45); } SX.festM.visible = !FW; SX.festU.uT.value = SX.fest; if (SX.fest > 8) { SX.fest = -1; SX.festM.visible = false; } } }
function fishStep(dt) {
  let any = 0; const M = SX.fishM; for (let i = 0; i < SX.fish.length; i++) { const f = SX.fish[i]; f.t += dt; if (f.t >= 0 && f.t < 2.2) { if (!f.w) { f.w = 1; const x = P.x + rnd(1.5, 11), q = clamp(P.q + rnd(-.05, .12), .59, .93); inCell(rpos.z, () => W.frame(x, q, F2)); f.p.set(F2.x, F2.y, F2.z); f.v.set(P.S * Math.cos(P.psi) * rnd(.75, 1.05), rnd(3.4, 6.5), F2.nz * rnd(1, 3.5)); if (i % 3 === 0) burst(f.p.x, f.p.y, f.p.z, 3, .5); } f.v.y -= 9.8 * dt; f.p.addScaledVector(f.v, dt); any = 1; X.copy(f.v).normalize(); Z.crossVectors(X, Yw).normalize(); Y.crossVectors(Z, X); M4.makeBasis(X.multiplyScalar(1.05), Y.multiplyScalar(1.05), Z.multiplyScalar(1.05)); M4.setPosition(f.p); } else M4.makeScale(0, 0, 0); M.setMatrixAt(i, M4); } M.visible = !!any; if (any) M.instanceMatrix.needsUpdate = true;
}
function secretHop() { if (!SX.blink) return; SX.hops = SX.hops.filter(t => clock - t < 3.6); SX.hops.push(clock); if (SX.hops.length >= 2) { SX.lampOk = 2.4; SX.hops.length = 0; Sound.horn(); found('lamp'); } }
function secretsReset() { dropProp(); Object.assign(SX, { next: rnd(9, 15), swing: 0, swingD: 0, lampOk: 0, festD: 0, fest: -1, star: 0, starT: rnd(6, 14), fishOn: 0, morse: 0 }); SX.hops.length = 0; SX.festM.visible = SX.lamp.visible = SX.starM.visible = false; for (const f of SX.fish) f.t = 9; }
/* ride the duck */
let duckB = null; function duckBoard() { if (!duckB) { duckB = new T.Mesh(duckGeo(), solid({ gloss: .6 })); duckB.frustumCulled = false; duckB.scale.set(.62, .42, .46); duckB.position.y = -.52; } board.visible = ghostB.visible = !save.duck; if (save.duck) rig.add(duckB); else rig.remove(duckB); }
/* which board is under your feet */
let foilB = null, foilG = null; function setRide() {
  if (!rig || !board) return; keyList(); if (FO.on && (!foilB || foilB.userData.i !== brdKey())) { const b = brd().c; if (foilB) rig.remove(foilB, foilG); foilB = Models.foil(b[0], b[1], b[2]); foilB.userData.i = brdKey(); foilG = new T.Mesh(foilB.geometry, solid({ gloss: .8, ghost: 1, defines: { GHOST: 1 } })); foilG.frustumCulled = false; foilG.renderOrder = 6; } if (FO.on) { rig.add(foilB, foilG); board.visible = ghostB.visible = false; if (duckB) rig.remove(duckB); } else { if (foilB) rig.remove(foilB, foilG); board.visible = ghostB.visible = true; if (save.duck || duckB) duckBoard(); }
}
function pato() { save.duck = save.duck ? 0 : 1; store(); duckBoard(); Sound.squeak(); found('pato'); $('sub').textContent = save.duck ? 'Quack. Your board is a duck now.' : 'Your board is a board again.'; }
function goldBoard() { if (Riders.LIST.gold) return; Riders.LIST.gold = 1; if (rig && brd().gold) setRider(); }

/* ---------- dares, gates, medals ----------
   Dares: small optional challenges while you ride. They start easy and get harder as you land them. */
const DARES = {
  surf: [['Pull off a top turn', /top turn|under the lip|lip smack|high line/i], ['Drop 40 ft down the face', 0, () => stats.drop - DR.s0.drop0 >= 0 && DR.ev === 'drop' && DR.ft >= 40 * SZ.k], ['Get inside the barrel', /barrel|spat/i], ['Fly off the lip', 0, () => DR.ev === 'air'], ['Cut back toward the break', /cutback/i], ['Build a x5 combo', 0, () => combo >= 5], ['Stay in the barrel for 2 seconds', 0, () => P.tubeT >= 2], ['Land a 360', /360|720|1080/], ['Land a flip', /flip/i], ['Build a x8 combo', 0, () => combo >= 8]],
  free: [['Jump a wave', /over wave/i], ['Grab the board in the air', /grab/i], ['Carve hard', /carve/i], ['Fly 40 ft up', 0, () => DR.ev === 'air' && DR.ft >= 40 * SZ.k], ['Land a 360', /360|720|1080/], ['Land a backflip', /backflip/i], ['Land a front flip', /front flip/i], ['Fly 70 ft up', 0, () => DR.ev === 'air' && DR.ft >= 70 * SZ.k], ['Flip and grab in one jump', /flip.*grab/i], ['Land a double flip', /double/i], ['Land a 720', /720|1080/]],
  foil: [['Stay on the foil for 12 seconds', 0, () => FO.fly - (DR.f0 || 0) >= 12 || (FO.fly < (DR.f0 || 0) ? (DR.f0 = 0, false) : false)], ['Carve on the foil', /carve/i], ['Go through a gate', 0, () => DR.ev === 'gate'], ['Breach and fly 10 ft', 0, () => DR.ev === 'air' && DR.ft >= 10], ['Land a backflip', /backflip/i], ['Roll to the right', /right roll/i], ['Roll to the left', /left roll/i], ['Land a front flip', /front flip/i], ['Fly 40 ft up', 0, () => DR.ev === 'air' && DR.ft >= 40 * SZ.k], ['Go through 3 gates in a row', 0, () => GT.streak >= 3], ['Land a corkscrew', /corkscrew/i], ['Spin flat, all the way round', /flat 360|360|720/i], ['Hit 72 km/h', 0, () => P.S * 3.6 >= 72 && !P.air]] };
const DR = { cur: null, t: 0, len: 30, next: 9, i: 0, won: 0, ev: '', ft: 0, s0: {}, name: '' };
function dareReset() { Object.assign(DR, { cur: null, t: 0, next: FO.on ? 8 : FW ? 7 : 11, i: 0, won: 0, ev: '', ft: 0, f0: 0 }); dareShow(); }
function dareShow() { const e = $('dare'); if (!DR.cur) { e.hidden = true; $('pDare').textContent = ''; return; } e.hidden = false; e.classList.remove('seen'); clearTimeout(dareShow.t); dareShow.t = setTimeout(() => e.classList.add('seen'), 3200); $('pDare').textContent = DR.cur[0] + ', +' + dareWorth().toLocaleString('en-US'); e.firstElementChild.textContent = DR.cur[0]; e.children[1].textContent = '+' + dareWorth().toLocaleString('en-US'); }
const dareWorth = () => 1000 + 500 * DR.i;
/* called with every trick that lands */
function dareTrick(name) { DR.name = name; const m = name.match(/(\d+) ft/); DR.ft = m ? +m[1] : 0; DR.ev = /drop/.test(name) ? 'drop' : /air|flip|roll|corkscrew|360|720|1080|grab|breach/i.test(name) && !/hop|barrel/i.test(name) ? 'air' : /gate/i.test(name) ? 'gate' : ''; if (DR.cur && DR.cur[1] && DR.cur[1].test(name)) dareWin(); }
function dareWin() { const w = dareWorth() * Math.max(1, Math.min(combo, 4)); score += w; comboT = FW ? 9 : 5; const t = DR.cur[0]; DR.cur = null; DR.won++; DR.i++; DR.next = 7; dareShow(); save.dares = (save.dares || 0) + 1; setTimeout(() => { if (mode === 'ride') { pop('Dare done', '+' + w.toLocaleString('en-US')); Sound.chime(0); } }, 900); }
function dareStep(dt) {
  if (mode !== 'ride' || !save.dare || !FW && free) { if (DR.cur && mode !== 'ride') { DR.cur = null; dareShow(); } return; } const L = DARES[FO.on ? 'foil' : FW ? 'free' : 'surf'];
  if (!DR.cur) { if ((DR.next -= dt) < 0 && !P.air && !P.dead) { DR.cur = L[Math.min(L.length - 1, DR.i)]; DR.len = DR.t = FW ? 34 : 22; DR.f0 = FO.fly; DR.ev = ''; DR.s0 = { drop0: 0 }; dareShow(); } return; }
  DR.t -= dt; $('dare').lastElementChild.firstElementChild.style.width = clamp(DR.t / DR.len, 0, 1) * 100 + '%'; if (DR.cur[2] && DR.cur[2]()) dareWin(); else if (DR.t <= 0) { DR.cur = null; DR.next = 9; DR.i = DR.i + 1 < L.length ? DR.i + 1 : Math.max(0, L.length - 5); dareShow(); } DR.ev = '';
}
/* Gates: two buoys on the water, for the foil. Each one you thread tops up the battery. */
const GT = { g: [], streak: 0, best: 0, next: 3 };
function buildGates() {
  const geo = Models.merge([tube('#ff5a14', .30, .46, .95, 0, .42, 0, 0, 0, 0, 18), tube('#f4f1e6', .415, .44, .20, 0, .40, 0, 0, 0, 0, 18), ball('#ff5a14', 0, .92, 0, .30, .16, .30), tube('#20262b', .028, .028, 1.7, 0, 1.75, 0), Models.at(Models.paint(new T.ConeGeometry(.30, .85, 3), '#ffd21a'), .40, 2.32, 0, 0, 0, -Math.PI / 2, [1, 1, .12]), ball('#20262b', 0, -.15, 0, .5, .22, .5)]);
  for (let i = 0; i < 2; i++) { const a = [0, 1].map(() => { const m = new T.Mesh(geo, solid({ gloss: .5 })); m.frustumCulled = false; m.material.side = T.DoubleSide; m.visible = false; m.scale.setScalar(1.7); scene.add(m); return m; }); GT.g.push({ a, on: 0, x: 0, z: 0, h: 0, w: 9, last: 0, hit: 0 }); }
}
function gatesOff() { for (const g of GT.g) { g.on = 0; g.a[0].visible = g.a[1].visible = false; } GT.streak = 0; GT.next = 3; }
function placeGate(g) {
  const other = GT.g.find(o => o !== g && o.on), bx = other ? other.x : rpos.x, bz = other ? other.z : rpos.z, h0 = other ? other.h : P.psi; for (let k = 0; k < 6; k++) { const h = h0 + rnd(-.34, .34), d = other ? 105 : 120, x = bx + Math.cos(h) * d, z = bz - Math.sin(h) * d; if (Math.abs(z - rpos.z) > 420) continue; const ok = inCell(z, () => W.bOf(W.sOf(x)) < .85); if (!ok && k < 5) continue; Object.assign(g, { on: 1, x, z, h, w: Math.max(6.5, 10 - .35 * GT.streak), last: 1, hit: 0 }); return; }
}
function gatesStep(dt) {
  if (!FO.on || mode !== 'ride') { if (GT.g.length && (GT.g[0].on || GT.g[1].on) && mode !== 'paused' && mode !== 'photo') gatesOff(); return; }
  if ((GT.next -= dt) > 0) return; for (const g of GT.g) {
    if (!g.on) { placeGate(g); continue; } g.z += W.FLOW * dt; const c = Math.cos(g.h), s = Math.sin(g.h), dx = rpos.x - g.x, dz = rpos.z - g.z, al = dx * c - dz * s, si = dx * s + dz * c; if (g.hit) g.hit += dt;
    if (g.last < 0 && al >= 0 && !g.hit && !P.dead) { if (Math.abs(si) < g.w && rpos.y - groundY(g.x, g.z) < 12) { g.hit = .01; GT.streak++; GT.best = Math.max(GT.best, GT.streak); FO.batt = Math.min(1, FO.batt + .34); FO.flat = 0; trick(GT.streak > 1 ? 'Gate x' + GT.streak : 'Gate', 350 + 150 * Math.min(8, GT.streak)); Sound.gate(GT.streak); if (MS.on) { MS.slipK = .5; word('carve'); } } else { GT.streak = 0; } } g.last = al;
    if (al > 26 || Math.hypot(dx, dz) > 420 || P.dead) { g.on = 0; g.a[0].visible = g.a[1].visible = false; continue; }
    for (let i = 0; i < 2; i++) { const o = i ? 1 : -1, x = g.x + s * g.w * o, z = g.z + c * g.w * o, y = groundY(x, z), sx = (groundY(x + 1.5, z) - groundY(x - 1.5, z)) / 3, sz = (groundY(x, z + 1.5) - groundY(x, z - 1.5)) / 3, m = g.a[i]; m.position.set(x, y + .08 * Math.sin(clock * 2.1 + i * 2), z); up.set(-sx * .7 + .10 * Math.sin(clock * 1.7 + i), 1, -sz * .7 + .08 * Math.cos(clock * 1.4 + i * 3)).normalize(); m.quaternion.setFromUnitVectors(Yw, up); m.visible = true; m.scale.setScalar(1.7 * (g.hit ? 1 + .25 * Math.sin(g.hit * 22) * Math.exp(-g.hit * 5) : 1)); }
  }
}
/* Contest: three waves, the best two count, against seven invented locals */
const RIVALS = [['The Dentist', 8.0], ['Quiet In\u00eas', 7.5], ['Big Tom\u00e9', 6.9], ['Dona Odete', 6.3], ['Captain Sal', 5.6], ['Rui Two Boards', 4.9], ['Little Thunder', 4.1]];
const CT = { n: 0, me: [], riv: [], rank: 0 }, lhRide = () => save.mode === 0 || save.mode === 4, ORD = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'], best2 = a => { const b = [...a].sort((x, y) => y - x); return (b[0] || 0) + (b[1] || 0); };
function contestStart() { if (!CT.riv.length || CT.n >= 3) { CT.n = 0; CT.me = []; CT.riv = RIVALS.map(r => ({ n: r[0], a: [], form: rnd(-.45, .45) })); } hint('Wave ' + (CT.n + 1) + ' of 3' + (touch ? '' : '. Your best two count.'), touch ? 2 : 5); }
function contestScore(j) {
  CT.n++; CT.me.push(j); CT.riv.forEach((r, i) => r.a.push(clamp(RIVALS[i][1] + r.form + rnd(-1.5, 1.2) - (Math.random() < .14 ? rnd(2, 4.5) : 0), .4, 9.9))); const all = CT.riv.map(r => ({ n: r.n, a: r.a })).concat({ n: 'You', a: CT.me, me: 1 }).map(r => ({ ...r, t: best2(r.a) })).sort((a, b) => b.t - a.t); CT.rank = all.findIndex(r => r.me) + 1;
  const end = CT.n >= 3; $('goals').innerHTML = '<li class="ch">' + (end ? 'Final result, best two of three' : 'After wave ' + CT.n + ' of 3, best two count') + '</li>' + all.map((r, i) => `<li class="ct${r.me ? ' me' : ''}"><i>${i + 1}</i><span>${r.n}</span><b>${r.t.toFixed(2)}</b></li>`).join(''); if (end) $('oTitle').textContent = CT.rank === 1 ? 'You won the contest' : ORD[CT.rank] + ' in the contest'; $('bAgain').textContent = end ? 'New contest' : 'Wave ' + (CT.n + 1) + ' of 3'; if (end && CT.rank <= 3) { Sound.cheer(1.4); SX.fest = CT.rank === 1 ? 0 : SX.fest; SX.boomN = 0; }
  return end ? [0, 9, 7, 5][CT.rank] || 1 : 0;
}
/* Medals: the best mark the judges ever gave you, for each ride and swell */
const MEDAL = [[8.5, 'Gold', 'g'], [6, 'Silver', 's'], [3.5, 'Bronze', 'b']], medalOf = j => MEDAL.find(m => j >= m[0]);
function medal(j) {
  const k = save.size + '-' + save.mode, was = save.med[k] || 0, m = medalOf(j), old = medalOf(was); if (j > was) save.med[k] = +j.toFixed(2); const L = save.life; L.waves = (L.waves || 0) + (FW ? fw.jumped : 0); L.air = Math.max(L.air || 0, stats.air); L.tube = Math.max(L.tube || 0, +stats.tube.toFixed(1)); L.top = Math.max(L.top || 0, Math.round(stats.top * 3.6)); L.foil = Math.max(L.foil || 0, Math.round(FO.on ? FO.best : 0)); L.gates = Math.max(L.gates || 0, FO.on ? GT.best : 0); L.time = (L.time || 0) + rideT; store();
  const nx = [...MEDAL].reverse().find(a => j < a[0]); $('medal').className = m ? m[2] : ''; $('medal').textContent = save.mode === 4 ? (m ? m[1] + ' medal' : 'The top three win medals') : m ? m[1] + (m !== old && j > was ? ', a first for you here' : '') + (nx ? '. ' + nx[1] + ' starts at ' + nx[0].toFixed(1) : '') : 'Bronze starts at 3.5';
}
function medalTable() {
  const rows = MODES.map((n, i) => '<tr><th>' + n + '</th>' + SIZES.map((s, z) => { const v = save.med[z + '-' + i] || 0, m = medalOf(v); return '<td class="' + (m ? m[2] : '') + '">' + (!v ? '-' : i === 4 ? v >= 9 ? '1st' : v >= 7 ? '2nd' : v >= 5 ? '3rd' : 'Rode' : v.toFixed(2)) + '</td>'; }).join('') + '</tr>').join(''); $('medT').innerHTML = '<tr><th></th>' + SIZES.map(s => '<th>' + s.n + '</th>').join('') + '</tr>' + rows;
  const L = save.life, f = v => v ? v.toLocaleString('en-US') : '0'; $('life').innerHTML = [[f(Math.round((L.time || 0) / 60)) + ' min', 'On the water'], [f(L.waves), 'Waves jumped'], [f(L.air) + ' ft', 'Highest air'], [(L.tube || 0) + ' s', 'Longest in the barrel'], [f(L.top) + ' km/h', 'Top speed'], [f(L.foil) + ' s', 'Longest on foil'], [f(L.gates), 'Gates in a row'], [f(save.dares), 'Dares done']].map(a => `<div><b>${a[0]}</b><span>${a[1]}</span></div>`).join('');
}

/* ---------- visitors ----------
   Three surfers from other presses drop in on you: Grain, cut from a block of wood; Pane, leaded glass with the light on; Stitch,
   sewn onto linen. They ride the same water a beat behind you, copy your airs with their own twist, and tear away again. */
const CREW = [{ n: 'Grain', say: 'Grain. Carved, inked and pressed by hand.', b: ['#e8d5ae', '#5a2414', '#a33a1c'], lag: .16, sp: 1, fl: 0 }, { n: 'Pane', say: 'Pane. Mind the edges.', b: ['#f0b429', '#0d7f74', '#8e1b5e'], lag: .30, sp: -1, fl: 0 }, { n: 'Stitch', say: 'Stitch. Holding this world together.', b: ['#efe4cf', '#c2273d', '#2b55a8'], lag: .44, sp: 1, fl: 1 }];
const CW = { list: [], hist: [], next: 11, met: {}, fin: 0, seen: new Set(), k: 0 };
function buildCrew() {
  const hats = [() => Models.merge([tube('#7a2a14', .27, .28, .022, 0, .075, 0, 0, 0, .05, 30), tube('#7a2a14', .115, .135, .15, 0, .155, 0, 0, 0, 0, 22), tube('#e8d5ae', .137, .139, .035, 0, .102, 0, 0, 0, 0, 22)]), () => { const p = []; for (let i = 0; i < 7; i++) { const a = (i - 3) * .36; p.push(Models.at(Models.paint(new T.ConeGeometry(.045, .26, 4), ['#e0218a', '#f7b51b', '#17a78f', '#4a45c9'][i % 4]), 0, .10 + Math.cos(a) * .17, Math.sin(a) * .17, a, 0, 0, [1, 1, .4])); } return Models.merge(p); }, () => Models.merge([ball('#1f3f9e', 0, .10, 0, .142, .13, .142), ball('#f2a91c', 0, .25, 0, .062, .062, .062), Models.at(Models.paint(new T.TorusGeometry(.130, .026, 8, 22), '#f2a91c'), 0, .055, 0, Math.PI / 2)])];
  CREW.forEach((c, i) => { const g = new T.Group(), b = Models.board(...c.b), r = Models.rider({}), h = new T.Mesh(hats[i](), solid({ gloss: .1 })); h.frustumCulled = false; h.position.y = [-.055, -.085, -.075][i]; r.userData.m.head.add(h); r.userData.uVar.value = 4 + i; r.userData.uBrk.value = 1; g.add(b, r); g.visible = false; scene.add(g); CW.list.push({ c, g, b, r, h, on: 0, br: 1, t: 0, x: 0, z: 0, q: 0, side: 0, ah: 0, qs: new T.Quaternion(), said: 0 }); });
}
function invite(ids, sec) { for (const i of ids) { const v = CW.list[i]; if (v.on) { v.t = Math.max(v.t, sec); continue; } v.on = 1; v.t = sec; v.br = 1; v.snap = 1; v.side = ids.length > 1 ? [-1, 1, -1.9][i] : Math.random() < .5 ? -1 : 1; } Sound.glitch(1); MS.scr = Math.max(MS.scr, calm ? 0 : .45); }
const histAt = lag => { const h = CW.hist; let i = h.length - 1; while (i > 0 && clock - h[i].t < lag) i--; return h[i]; };
function crewStep(dt) {
  const ok = MS.on && MS.k >= .6 && mode === 'ride' && (FW || !free); if (!ok) { for (const v of CW.list) { v.on = 0; v.g.visible = false; } CW.hist.length = 0; return; }
  const gd = groundY(rpos.x, rpos.z); CW.hist.push({ t: clock, h: P.air ? Math.max(0, rpos.y - gd) : P.hop, psi: P.psi, sp: P.spin, fl: P.flip, air: P.air && !P.dead ? 1 : 0, tr: P.tr, cr: P.crouch, vy: P.air ? P.vel.y : 0, gr: P.grab }); if (CW.hist.length > 90) CW.hist.shift();
  if (!CW.fin && (CW.next -= dt) < 0 && !P.dead) { CW.next = rnd(17, 30); invite([CW.k++ % 3], rnd(10, 14)); }
  for (const v of CW.list) {
    if (!v.on) { v.g.visible = false; continue; } v.t -= dt; v.br = clamp(v.br + dt * (v.t < 0 ? 1.7 : -1.9), 0, 1); if (v.t < 0 && v.br >= 1) { v.on = 0; v.g.visible = false; continue; } if (!v.said && v.br < .5) { v.said = 1; if (!CW.fin) caption(v.c.say, 3); if (CW.met[v.c.n] !== 1) { CW.met[v.c.n] = 1; if (Object.keys(CW.met).length === 3) found('crew'); } } if (v.t < 0) v.said = 0;
    const o = histAt(v.c.lag), i = CW.list.indexOf(v), wob = Math.sin(clock * .8 + i * 2.1), kS = v.snap ? 1 : 1 - Math.exp(-dt * 3.2); let x, z; if (FW) { const c = Math.cos(chPsi), s = Math.sin(chPsi), a = 3.4 + 1.5 * i + wob * 1.3, d = v.side * (5.2 + .9 * wob); v.ah += (a - v.ah) * kS; v.q += (d - v.q) * kS; x = rpos.x + c * v.ah + s * v.q; z = rpos.z - s * v.ah + c * v.q; inCell(z, () => W.frame(x, qAt(x, z - WS.zo), F2)); } else { const c = Math.cos(chPsi), s = Math.sin(chPsi); v.ah += (3.2 + 1.5 * i + wob * 1.2 - v.ah) * kS; v.q += (v.side * (4.6 + .8 * wob) - v.q) * kS; if (!P.air) { W.frame(P.x, P.q, F2); v.dq = F2.dsdq; } x = rpos.x + c * v.ah + s * v.q; const q = clamp(P.q + (s * v.ah - c * v.q) / (v.dq || 60), qTop(W.bOf(W.sOf(x))) + .03, .94); W.frame(x, q, F2); }
    const c = Math.cos(o.psi), s = Math.sin(o.psi), hop = o.h + (o.air ? .5 * Math.sin(clock * 2 + i) : 0); X.set(F2.tx * c, F2.ty * c + F2.dy * s, F2.tz * c + F2.dz * s).normalize(); if (o.air) X.set(c, .3 * clamp(o.vy / 12, -1, 1), -s).normalize(); Y.set(F2.nx, F2.ny, F2.nz); if (o.air) Y.set(0, 1, 0); Z.crossVectors(X, Y).normalize(); Y.crossVectors(Z, X); M4.makeBasis(X, Y, Z); QA.setFromRotationMatrix(M4); if (v.snap) v.qs.copy(QA); else v.qs.slerp(QA, 1 - Math.exp(-dt * 9)); v.snap = 0; QA.copy(v.qs); QA.multiply(QB.setFromAxisAngle(up.set(0, 1, 0), o.sp * v.c.sp)); const fl = o.fl + (v.c.fl && o.air && o.h > 3 ? -o.sp : 0); if (fl) QA.multiply(QB.setFromAxisAngle(up.set(0, 0, 1), fl)); QA.multiply(QB.setFromAxisAngle(up.set(1, 0, 0), o.tr * .8 * (o.air ? .3 : 1)));
    v.g.position.set(F2.x + F2.nx * .02, F2.y + .02 + hop, F2.z + F2.nz * .02); v.g.quaternion.copy(QA); v.g.scale.z = WS.dir; v.g.visible = true; v.b.visible = v.h.visible = v.br < .55; v.r.userData.uBrk.value = v.br > .02 ? v.br : MS.gw > .6 && i === (MS.hops % 3) ? .35 : 0;
    if (Math.floor(clock * 12) !== v.tick) { v.tick = Math.floor(clock * 12); up.set(0, 1, 0).applyQuaternion(QB.copy(QA).invert()); if (o.air) up.set(0, 1, 0); else { up.y += 1.15; up.normalize(); up.x = clamp(up.x, -.35, .35); up.z = clamp(up.z, -.6, .6); up.y = Math.max(up.y, .55); up.normalize(); } up.z *= WS.dir; Models.poseRider(v.r, { t: clock + i * 3, air: o.air, lead: o.tr * WS.dir, up, crouch: clamp(o.cr + .08 * wob, 0, 1), turn: o.tr * WS.dir, stall: 0, grab: o.air ? Math.max(o.gr, i === 1 ? .9 : 0) : 0, tuck: i === 0 ? .4 : 0, wob: 0 }); }
  }
  if (CW.fin) { CW.fin -= dt; CW.finT += dt; const step = calm ? 3 : 1.35; if (Math.floor(CW.finT / step) !== CW.finN) { CW.finN = Math.floor(CW.finT / step); setPrint(MS.print + 1); MS.slipK = .8; MS.gs = Math.max(MS.gs, .5); } if (CW.fin <= 0) { CW.fin = 0; CW.seen.clear(); caption('And everyone went home to a different ocean.', 4); } }
  else if (CW.seen.size >= PRINTS.length) { CW.fin = 15; CW.finT = 0; CW.finN = 0; invite([0, 1, 2], 15); found('centre'); caption('Centrefold. Every world on a single sheet.', 5); word('hop', 1); if (!calm) MS.pan = 1; Sound.slip(); }
}

/* ---------- foam memory, spray ---------- */
let stN = 0; function stamp(x, a, r, v) { if (stN >= STAMPS) return; const o = stN++ * 4; stA[o] = x; stA[o + 1] = a; stA[o + 2] = r; stA[o + 3] = v; }
function clearTrail() { if (!trailRT) return; R.setRenderTarget(trailRT); R.setClearColor(0, 0); R.clear(); R.setRenderTarget(null); }
let lastSt = null; function track(dt, f) { const M = f.arc - WS.flow, w = .16 + P.carve * .30, cx = Math.cos(P.psi), sx = Math.sin(P.psi), n = 2; if (stN > STAMPS - 5) return; const x = P.x - cx * .7, a = M + sx * .7, D = WS.dir; stamp(D * (x - sx * w), a - cx * w, .30, .95); stamp(D * (x + sx * w), a + cx * w, .30, .95); stamp(D * x, a, .42 + P.carve * .5, .42 + .5 * P.carve); if (WT.rip < .9) stamp(D * (x - cx * .8), a + sx * .8, 1.7 + 1.6 * P.carve, -.9); }
function trailPass(dt) {
  fadeMat.uniforms.k.value.set(Math.exp(-dt / 3.4), Math.exp(-dt / 10), 0); pass(fadeMat, trailRT);
  if (stN) { for (let i = stN; i < STAMPS; i++) { stA[i * 4 + 2] = 0; stA[i * 4 + 3] = 0; } trailMesh.geometry.attributes.st.needsUpdate = true; trailMesh.geometry.instanceCount = stN; R.setRenderTarget(trailRT); R.render(trailS, trailC); stN = 0; }
}
function drop(x, y, z, vx, vy, vz, size, life, al) { const i = di = (di + 1) % DROPS; dp[i * 4] = x; dp[i * 4 + 1] = y; dp[i * 4 + 2] = z; dp[i * 4 + 3] = size; da[i * 2] = al; da[i * 2 + 1] = Math.random(); const o = i * 5; dv[o] = vx; dv[o + 1] = vy; dv[o + 2] = vz; dv[o + 3] = life; dv[o + 4] = al; }
const rnd = (a, b) => a + Math.random() * (b - a);
const bx = () => FW ? Math.cos(P.psi) : 1;
function burst(x, y, z, n, k) { for (let i = 0; i < n * 2; i++) i & 1 ? drop(x + rnd(-1, 1) * k * .4, y + rnd(0, .5), z + rnd(-1, 1) * k * .4, P.S * .4 * bx() + rnd(-5, 5) * k, rnd(2, 8) * Math.sqrt(k), rnd(-5, 5) * k, rnd(.014, .055), rnd(.5, 1.5), .9) : drop(x + rnd(-1, 1) * k * .5, y + rnd(0, .5), z + rnd(-1, 1) * k * .5, P.S * .4 * bx() + rnd(-4, 4) * k, rnd(2, 6) * Math.sqrt(k), rnd(-4, 4) * k, rnd(.25, .8) * Math.sqrt(k), rnd(.5, 1.4), .26); }
/* a big landing throws a crown: water goes out to the sides and up, a little behind you, and leaves the middle clear so you never lose sight of the board */
function crown(f, k) {
  const ax = Math.cos(P.psi), az = -Math.sin(P.psi), sp = P.S * .72; for (let i = 0; i < 64; i++) { const sd = i & 1 ? 1 : -1, a = rnd(-.95, .85), c = Math.cos(a) * sd, s = Math.sin(a) - .25, r = rnd(.5, 1.1), v = rnd(2.5, 8.5) * k, u = rnd(2, 8.5) * Math.sqrt(k), x = -az * c + ax * s, z = ax * c + az * s; drop(f.x + x * r, f.y + rnd(.05, .4), f.z + z * r, ax * sp + x * v, u, az * sp + z * v, rnd(.014, .060), rnd(.5, 1.3), .9); }
  for (let i = 0; i < 26; i++) { const sd = i & 1 ? 1 : -1, a = rnd(-1.1, .5), c = Math.cos(a) * sd, s = Math.sin(a) - .35, r = rnd(1.0, 1.7), v = rnd(2.5, 6.5) * k, x = -az * c + ax * s, z = ax * c + az * s; drop(f.x + x * r, f.y + rnd(0, .3), f.z + z * r, ax * sp + x * v, rnd(1, 4.5) * k, az * sp + z * v, rnd(.28, .75) * Math.sqrt(k), rnd(.45, 1.0), .11); }
}
let sprAcc = 0;
function carveSpray(dt, f, sn, cs) {
  const c = P.carve, sgn = P.tr >= 0 ? -1 : 1; sprAcc += dt * (22 + 260 * c * clamp((P.S - 9) / 12, 0, 1.4)); // thrown off the outside rail
  const hx = f.tx * cs, hy = f.ty * cs + f.dy * sn, hz = f.tz * cs + f.dz * sn; let rx = hy * f.nz - hz * f.ny, ry = hz * f.nx - hx * f.nz, rz = hx * f.ny - hy * f.nx;
  while (sprAcc > 1) { sprAcc--; const o = sgn * rnd(1, 10) * c * P.S / 16, u = rnd(1, 6.4) * (.4 + c) * P.S / 18, b = rnd(-.55, .15) * P.S, t = rnd(-.8, .2); drop(f.x + hx * t + rx * sgn * .3 + f.nx * .3, f.y + hy * t + .1 + f.ny * .3, f.z + hz * t + rz * sgn * .3 + f.nz * .3, hx * b + rx * o + f.nx * u * .5 + vp * .35, hy * b + ry * o + u * .8 + f.ny * u * .3, hz * b + rz * o + f.nz * u * .5, ...(Math.random() < .42 ? [rnd(.012, .05), rnd(.5, 1.2), .9] : [rnd(.16, .45) + c * rnd(.1, .95), rnd(.45, 1.1), .06 + .13 * c])); }
}
/* a big barrel cannot hold its air: it fires a jet of mist out past you as you leave */
const SP = { t: 0, k: 0 }; function spitOut(t) { SP.k = clamp(t / 4, .25, 1); SP.t = .35 + .55 * SP.k; Sound.spit(SP.k); if (!calm) { shake = Math.max(shake, .22 * SP.k); kickV += 1.6 * SP.k; } }
function spitStep(dt) {
  if (SP.t <= 0) return; SP.t -= dt; const c = FW ? Math.cos(P.psi) : 1, s = FW ? -Math.sin(P.psi) : 0, e = sst(0, .25, SP.t); for (let n = Math.ceil(dt * 560 * SP.k); n-- > 0;) { const b = camI === 1 ? rnd(-6, 5) : rnd(5, 15), w = rnd(-2.6, 2.6), v = P.S + rnd(13, 31) * e, big = Math.random() < .7; drop(rpos.x - c * b - s * w, rpos.y + rnd(.2, 5.6), rpos.z - s * b + c * w - rnd(.4, 5.5), v * c + rnd(-2, 2), rnd(-1.2, 2.6), v * s + rnd(-2.2, 1.2), big ? rnd(.6, 1.9) : rnd(.015, .05), rnd(.45, .95), big ? .27 : .9); }
}
function dropsStep(dt) {
  for (let i = 0; i < DROPS; i++) { const o = i * 5; if (dv[o + 3] <= 0) { da[i * 2] = 0; continue; } dv[o + 3] -= dt; dv[o + 1] -= 7.5 * dt; const k = 1 - dt * 1.1; dv[o] *= k; dv[o + 2] *= k; dv[o + 2] += dt * 2.5; dp[i * 4] += dv[o] * dt; dp[i * 4 + 1] += dv[o + 1] * dt; dp[i * 4 + 2] += dv[o + 2] * dt; if (dp[i * 4 + 3] > .13) dp[i * 4 + 3] += dt * 1.15; da[i * 2] = dv[o + 4] * clamp(dv[o + 3] * 2, 0, 1); dl3[i * 3] = dv[o]; dl3[i * 3 + 1] = dv[o + 1]; dl3[i * 3 + 2] = dv[o + 2]; }
  drops.geometry.attributes.ip.needsUpdate = drops.geometry.attributes.ia.needsUpdate = drops.geometry.attributes.iv.needsUpdate = true;
}

/* ---------- record and replay ---------- */
const FIELDS = ['x', 'q', 'S', 'psi', 'tr', 'crouch', 'air', 'hop', 'spin', 'flip', 'grab', 'stall', 'tuck', 'tube', 'wob', 'carve', 'vis', 'tumble', 'dead', 'lead', 'bump', 'under'];
function snap() { const o = { t: clock, xc: WS.xc, xl: WS.xl, dir: WS.dir, slide, flow: WS.flow, grow: WS.grow, prog, peak, px: P.pos.x, py: P.pos.y, pz: P.pos.z, sc: WS.scale }; if (FO.on) { o.fq = [FO.q.x, FO.q.y, FO.q.z, FO.q.w]; o.ft = FO.thr; o.fh = FO.hb; o.fc = FO.cr; } if (FW) o.fw = { c: fw.c.map(c => ({ ...c })), mo: fw.mo, lx: fw.lx, lz: fw.lz }; for (const f of FIELDS) o[f] = P[f]; return o; }
function apply(o) { clock = o.t; WS.xc = o.xc; WS.xl = o.xl; slide = o.slide; if (WS.dir !== o.dir) { WS.dir = o.dir; setSun(); camSnap = 1; } WS.flow = o.flow; WS.grow = o.grow; WS.scale = o.sc; prog = o.prog; peak = o.peak; P.pos.set(o.px, o.py, o.pz); if (o.fw) { fw.c = o.fw.c; fw.mo = o.fw.mo; fw.lx = o.fw.lx; fw.lz = o.fw.lz; cell(1); } if (o.fq) { FO.q.set(o.fq[0], o.fq[1], o.fq[2], o.fq[3]).normalize(); FO.thr = o.ft; FO.hb = o.fh; } for (const f of FIELDS) P[f] = o[f]; }
let rp = { t: 0, i0: 0, cut: 0, cam: 2 };
function startReplay(full) { rp.full = full; rp.i0 = Math.max(0, rec.length - 60 * 16); if (best) { const i = rec.indexOf(best.f); if (i > 0 && i < rp.i0) rp.i0 = Math.max(0, i - 240); } rp.t = 0; rp.cam = 0; rp.cut = 0; rp.hold = 0; rp.ib = best ? rec.indexOf(best.f) : -1; rp.li = -1; $('rAng').textContent = 'Angle: auto'; P.pos = new V3(); clearTrail(); da.fill(0); for (let i = 0; i < DROPS; i++) dv[i * 5 + 3] = 0; camSnap = 1; }
const RC = [4, 6, 1, 2, 0, 3], RCN = ['Front', 'In the water', 'Wide', 'Lighthouse', 'Chase', 'First person'], RCY = 5;
function repAngle(i) { rp.cam = i ?? (rp.cam + 1) % RCY; rp.hold = 1; rp.cut = 0; camSnap = 1; $('rAng').textContent = 'Angle: ' + RCN[rp.cam]; }
/* between two recorded moments, so slow motion stays smooth */
const HARD = new Set(['air', 'dead', 'under', 'vis', 'dir', 'grabbed', 'lastDir']);
function between(a, b, u) { const o = Object.assign({}, a); if (!b || b.dir !== a.dir || Math.abs(b.pz - a.pz) > 6 || Math.abs((b.q || 0) - (a.q || 0)) > .1 || b.air !== a.air || b.dead !== a.dead) return o; for (const k in a) if (typeof a[k] === 'number' && !HARD.has(k) && Math.abs(b[k] - a[k]) < 1.5) o[k] = a[k] + (b[k] - a[k]) * u; if (a.fq && b.fq) { const s = a.fq[0] * b.fq[0] + a.fq[1] * b.fq[1] + a.fq[2] * b.fq[2] + a.fq[3] * b.fq[3] < 0 ? -1 : 1; o.fq = a.fq.map((x, i) => x + (b.fq[i] * s - x) * u); } if (a.fw && a.fw.c[1].id === b.fw.c[1].id) { o.fw = { ...a.fw, c: a.fw.c.map((c, i) => ({ ...c, m: lerp(c.m, b.fw.c[i].m, u), hw: lerp(c.hw, b.fw.c[i].hw, u) })), mo: lerp(a.fw.mo, b.fw.mo, u), lx: lerp(a.fw.lx, b.fw.lx, u), lz: lerp(a.fw.lz, b.fw.lz, u) }; } return o; }
/* picks the angle for what is happening instead of counting seconds, and lingers on the best moment */
function director() { const dn = P.dead && P.under ? 1 : 0; if (dn !== rp.dn) { rp.dn = dn; camSnap = 1; } if (rp.hold || dn) return; const barrel = P.tubeT > .25, air = P.air && !P.dead, want = P.dead ? (FW ? 2 : 0) : barrel ? 1 : air ? (rp.alt ? 0 : 2) : !FW && Math.sin(P.psi) > .55 && P.S > 20 ? 3 : -1; if (want >= 0 && want !== rp.cam && rp.cut > 2.1) { if (air) rp.alt = !rp.alt; rp.cam = want; } else if (rp.cut > (want === rp.cam ? 6 : 4.6)) { rp.cam = (rp.cam + 1) % RCY; if (FW && rp.cam === 3) rp.cam = 4; if (rp.cam === 1 && P.air) rp.cam = 2; } else return; rp.cut = 0; camSnap = 1; }
function replayStep(dt) { if (rec.length < 5) return; const near = rp.ib >= 0 ? Math.abs(rp.i0 + rp.t - rp.ib) : 999; rp.t += dt * 60 * (calm ? .8 : lerp(.34, .85, sst(14, 46, near))); rp.cut += dt; let i = rp.i0 + (rp.t | 0); if (P.under) hold += dt; else hold = 0; if (i >= rec.length - 2) { rp.t = 0; i = rp.i0; clearTrail(); camSnap = 1; } { const h = P.pos.z; apply(between(rec[i], rec[i + 1], rp.t - (rp.t | 0))); if (Math.abs(P.pos.z - h) > 60 && P.air) camSnap = 1; } director(); W.S.t = clock; if (FO.on) { if (!P.air && !P.dead) { surfAt(P.pos.x, P.pos.z, SF); foilWake(dt); } } else if (!P.air && !P.dead && P.hop <= 0) { W.frame(P.x, P.q, F); track(dt, F); if (P.carve > .28 || Math.random() < .3) carveSpray(dt, F, Math.sin(P.psi), Math.cos(P.psi)); } }

/* ---------- pose ---------- */
const QS = new T.Quaternion(), X = new V3(), Y = new V3(), Z = new V3(), M4 = new T.Matrix4(), QA = new T.Quaternion(), QB = new T.Quaternion(), up = new V3(), rpos = new V3(), Yw = new V3(0, 1, 0), hd = new V3(1, 0, 0);
let poseSnap = 1; function pose(dt) {
  if (mode === 'intro') return introPose(dt); if (CH.on) return whoPose(dt); if (FO.on && !P.dead) return foilPose(dt);
  rig.visible = P.vis > .5;
  if (P.air) { rpos.copy(P.pos); const h = Math.atan2(-P.vel.z, P.vel.x || 1); if (P.dead) { X.set(1, 0, 0); Y.set(0, 1, 0); } else if (FW) { X.set(Math.cos(P.psi), .30 * clamp(P.vel.y / 12, -1, 1), -Math.sin(P.psi)).normalize(); Y.set(0, 1, 0); } else { X.set(.93, .16 * clamp(P.vel.y / 8, -1, 1), -.30).normalize(); Y.set(-.05, .92, -.32); } Z.crossVectors(X, Y).normalize(); Y.crossVectors(Z, X); }
  else { W.frame(P.x, P.q, F); const c = Math.cos(P.psi), s = Math.sin(P.psi); X.set(F.tx * c, F.ty * c + F.dy * s, F.tz * c + F.dz * s).normalize(); Y.set(F.nx, F.ny, F.nz); Z.crossVectors(X, Y).normalize(); Y.crossVectors(Z, X); rpos.set(F.x + F.nx * (P.hop + .02), F.y + F.ny * (P.hop + .02), F.z + F.nz * (P.hop + .02)); }
  hd.copy(X); M4.makeBasis(X, Y, Z); QA.setFromRotationMatrix(M4); if (P.dead || QS.dot(QA) === 0 || poseSnap) QS.copy(QA); else QS.slerp(QA, 1 - Math.exp(-dt * (P.air ? 5 : 13))); poseSnap = 0; QA.copy(QS); hd.set(1, 0, 0).applyQuaternion(QA); rig.scale.z = WS.dir; const roll = P.tr * (.62 + .012 * P.S) * (P.air || P.hop > 0 ? .3 : 1);
  QA.multiply(QB.setFromAxisAngle(up.set(0, 1, 0), P.spin)); if (P.flip) QA.multiply(QB.setFromAxisAngle(up.set(0, 0, 1), P.flip)); QA.multiply(QB.setFromAxisAngle(up.set(1, 0, 0), roll)); if (P.dead) QA.multiply(QB.setFromEuler(new T.Euler(P.tumble * 1.1, P.tumble * .7, P.tumble * .9)));
  rig.position.copy(rpos); rig.quaternion.copy(QA); if (!P.air && dt > .001) { const cv = (F.chop - (P.lc ?? F.chop)) / dt; P.lc = F.chop; if (mode === 'ride' && Math.abs(cv) * P.S > 34 && P.hop <= 0) Sound.slap(clamp((Math.abs(cv) * P.S - 34) / 60, .15, 1)); P.bump = lerp(P.bump || 0, clamp(cv * .055, -.16, .20), Math.min(1, dt * 9)); } else P.bump = (P.bump || 0) * .95;
  // body balances between the board and gravity
  up.set(0, 1, 0).applyQuaternion(QB.copy(QA).invert()); if (P.air || P.hop > .3 || P.dead) up.set(0, 1, 0); else { up.y += 1.15; up.normalize(); up.z += P.tr * (P.tr > 0 ? .10 : .26); up.x = clamp(up.x, -.35, .35); up.z = clamp(up.z, -.6, .6); up.y = Math.max(up.y, .55); up.normalize(); }
  const cr = P.air ? .72 + .2 * P.grab : clamp(.34 + .34 * P.carve + .4 * P.tuck + .30 * P.tube + .02 * Math.sin(clock * 9), 0, 1); P.crouch = lerp(P.crouch, clamp(cr + P.bump, 0, 1), Math.min(1, dt * 7)); if (P.dead) P.crouch = .6;
  up.z *= WS.dir; { const f = twos(); if (f && !P.dead && Math.floor(clock * f) === poseTick && mode !== 'photo') return poseEnd(); poseTick = Math.floor(clock * f); } Models.poseRider(rider, { t: clock, air: P.air && !P.dead ? 1 : 0, lead: (P.lead || 0) * WS.dir, up, crouch: P.crouch, turn: P.tr * WS.dir, stall: P.stall, grab: P.air ? P.grab : 0, tuck: P.tuck, wob: P.wob * Math.sin(clock * 16) + (P.dead ? Math.sin(P.tumble * 2) : 0) });
  poseEnd();
}
let poseTick = -1; const poseEnd = () => U.uRider.value.set(rpos.x, rpos.y + .6, rpos.z, P.vis > .5 ? .85 : 0);
const skP = new V3();
function skiStep(dt) {
  if (mode === 'intro') return;
  if (!skiState.on) { ski.visible = rope.visible = false; return; } ski.visible = true; const aw = skiState.away, d = skiState.d; let x, q; if (aw) { skiState.away += dt; skiState.x += d * (6 + 15 * sst(0, 1, aw) + aw * 5) * dt; x = skiState.x; q = Math.max(.02, skiState.q - aw * aw * .05); if (aw > 7) skiState.on = 0; } else { const al = .10 + .95 * sst(.35, 1, towT / TOW); W.frame(P.x, P.q, F2); x = skiState.x = P.sway * .35 + d * 12 * Math.sin(al); q = skiState.q = qAt(x, F2.z - 12 * Math.cos(al)); }
  W.frame(x, q, F2); const yaw = lerp(Math.PI / 2 - d * .5 * sst(.35, 1, towT / TOW), d > 0 ? -.45 : Math.PI + .45, aw ? sst(0, 1.3, aw) : 0); X.set(F2.tx * Math.cos(yaw), F2.ty * Math.cos(yaw) + F2.dy * Math.sin(yaw), F2.tz * Math.cos(yaw) + F2.dz * Math.sin(yaw)).normalize(); X.y += .07 + .03 * Math.sin(clock * 6); X.normalize(); Y.set(F2.nx * .6, F2.ny * .6 + .4, F2.nz * .6).normalize(); Z.crossVectors(X, Y).normalize(); Y.crossVectors(Z, X); M4.makeBasis(X, Y, Z); ski.quaternion.setFromRotationMatrix(M4); ski.position.set(F2.x, F2.y + .28 + .12 * Math.sin(clock * 5.3), F2.z);
  if (Math.random() < dt * 60) for (let i = 0; i < 2; i++) drop(F2.x - X.x * 1.7, F2.y + .2, F2.z - X.z * 1.7, X.x * rnd(2, 9) + rnd(-2, 2), rnd(1.5, 5.5), X.z * rnd(-4, 5) + rnd(-2, 2), rnd(.2, .6), rnd(.5, 1.1), .42);
  stamp(WS.dir * (x - X.x * 1.6), F2.arc - WS.flow, .7, .8);
  rope.visible = !aw; if (!aw) { const m = rider.userData.m; rider.updateWorldMatrix(true, true); const a = m.hdF.getWorldPosition(new V3()), b = ski.localToWorld(skP.set(-1.6, .5, 0)).clone(), d = b.clone().sub(a); rope.position.copy(a).addScaledVector(d, .5); rope.scale.set(1, d.length(), 1); rope.quaternion.setFromUnitVectors(Yw, d.normalize()); }
}

/* ---------- going out ----------
   Lighthouse and Endless open on the rocks under the fort. You run, jump, land on the rescue sled, and the ski takes you out through the first swell.
   One take: the only cut is hidden in the splash when you come down behind the wave, where the tow begins. All of it runs at normal speed. */
const IN = { on: 0, ph: 0, t: 0, tp: 0, tb: 0, fl: 0, lx: 62, lz: 0, x: 0, z: 0, y: 0, vy: 0, v: 0, th: 0, air: 0, at: 0, eng: 0, ry: 0, rv: 0, ay: 0, turn: 0, pitch: 0, leg: 0 };
const EDGE = [-49.2, 8.8], RUN = [-.9, .436], START = [-44.7, 6.62], SKI0 = [-54.2, 12.6], HEAD0 = 2.21;      // on the land. headings are measured from +x toward +z
const qRun = new T.Quaternion(), qSki = new T.Quaternion(), iv = new V3(), iw = new V3(), iu = new V3(), camP = new V3(), camT = new V3();
const farY = (x, z) => { const e = -z - W.FR * WS.scale; return groundY(x, z) + (e > 0 ? .6 * sst(0, 80, e) * Math.sin(z * .045 + x * .01 + clock * .35) : 0); };
function introStart() {
  resetRider(0, .2); WS.xc = -72; WS.xl = 72; WS.grow = .55; Object.assign(IN, { ph: 0, t: 0, tp: 0, tb: 0, fl: 0, lz: -112 - SKI0[1], v: 0, vy: 0, th: HEAD0, air: 0, at: 0, eng: .3, ry: 0, rv: 0, ay: 0, turn: 0, pitch: 0, leg: 0, said: 0, out: 0, gy: undefined, vm: 0 }); IN.x = IN.lx + SKI0[0]; IN.z = IN.lz + SKI0[1]; IN.y = farY(IN.x, IN.z) + .22;
  skiState.on = 1; skiState.away = 0; skiState.d = Math.random() < .5 ? -1 : 1; clearTrail(); da.fill(0); mode = 'intro'; IN.on = 1; camSnap = 1; inp.jp = 0; $('tow').style.display = 'none'; $('pop').textContent = ''; hint(''); show('hud'); surge.visible = false; document.documentElement.classList.add('intro'); canvas.focus({ preventScroll: true });
}
/* puts everything back the way the rides expect it, however the intro stops */
function introClean() { if (!IN.on) return; IN.on = 0; $('bSkip').blur(); surge.visible = true; document.documentElement.classList.remove('intro', 'aboard'); board.position.set(0, 0, 0); board.quaternion.identity(); ghostB.position.set(0, 0, 0); ghostB.quaternion.identity(); poseSnap = 1; }
function introEnd(cut) { introClean(); inp.jp = 0; whiteOut = cut ? .5 : 1.25; wet = 1; towStart(); }
function introStep(g) {
  IN.t += g; IN.tp += g; IN.fl += ((IN.ph > 0 ? 1 : 0) - IN.fl) * Math.min(1, g * 2.5); IN.lz += W.FLOW * IN.fl * g; P.S = IN.v; if (hintEnd && clock > hintEnd) hint('');
  if (IN.ph === 0) { if (IN.t > 1.7 && !IN.said) { IN.said = 1; hint(touch ? 'Tap <b>Jump</b>' : '<b>Space</b> to jump on', 9); } if (inp.jp && IN.t > .9 || IN.t > 6) { inp.jp = 0; IN.ph = 1; IN.tp = 0; hint(''); } else inp.jp = 0; }
  else if (IN.ph === 1) { if (IN.tp > .92) { IN.ph = 2; IN.tp = 0; Sound.jump(); } }
  else if (IN.ph === 2) { if (IN.tp > .60) { IN.ph = 3; IN.tp = 0; IN.vy = -1.5; IN.rv = .9; cheer = 1; Sound.cheer(.8); Sound.land(); document.documentElement.classList.add('aboard'); introSplash(16, .55); } }
  if (IN.ph < 3 && IN.t > .25) for (let i = 0; i < 3; i++) if (Math.random() < g * 34) { const wt = IN.ph === 0 && Math.random() < .75, a = wt ? rnd(-4.6, -1.2) : rnd(-4, 5.5), b = wt ? rnd(1.8, 4.2) : rnd(5.4, 8); drop(IN.lx - 44.2 + a * RUN[0] + b * .436, rnd(.8, 3), IN.lz + 6.6 + a * RUN[1] + b * .9, rnd(-.5, .2), rnd(3.6, 4.8), rnd(-.2, .4) + W.FLOW * IN.fl, rnd(.8, 1.6), rnd(.9, 1.4), .030); }
  const on = IN.ph === 3, t = IN.tp; IN.eng = on ? lerp(.45, 1, sst(.1, .9, t)) * (IN.air ? 1.25 : 1) : .28 + .05 * Math.sin(clock * 9);
  if (!on) { IN.x = IN.lx + SKI0[0]; IN.z = IN.lz + SKI0[1]; const y = farY(IN.x, IN.z) + .20 + .07 * Math.sin(clock * 1.9); IN.y = y; IN.pitch = .03 * Math.sin(clock * 1.5); return; }
  const want = 19.5 * (1 - Math.exp(-Math.max(0, t - .28) / 1.15)); IN.v = want; const th = HEAD0 + (Math.PI / 2 - HEAD0) * sst(2.1, 3.9, t) + .07 * Math.sin(t * 1.9) * sst(.8, 1.8, t); IN.turn = lerp(IN.turn, (th - IN.th) / Math.max(g, 1e-4), Math.min(1, g * 6)); IN.th = th; const c = Math.cos(th), s = Math.sin(th); IN.x += c * IN.v * g; IN.z += (s * IN.v + W.FLOW * IN.fl) * g;
  const G2 = d => farY(IN.x + c * d, IN.z + s * d), gy = (G2(-1.6) + G2(0) * 2 + G2(1.6)) / 4 + .20 + .10 * sst(6, 16, IN.v), sl = (G2(1.8) - G2(-1.8)) / 3.6, v0 = IN.vy;
  if (IN.air) { IN.at += g; IN.vy -= 9.8 * g; IN.y += IN.vy * g; IN.pitch += (clamp(IN.vy * .035, -.30, .32) - IN.pitch) * Math.min(1, g * 3); if (IN.y <= gy && IN.at > .15) { IN.y = gy; const big = IN.at > .55; IN.air = 0; introSplash(big ? 60 : 14, big ? 1.5 : .6); Sound.land(); shake = Math.max(shake, big ? .8 : .25); IN.vy = 0; if (big) IN.out = .001; } }
  else { const vg = IN.gy === undefined ? 0 : (gy - IN.gy) / Math.max(g, 1e-4); if (!IN.vm && IN.v > 9 && IN.z > -5 * WS.scale) { IN.air = 1; IN.at = 0; IN.vy = 4.7 * Math.sqrt(WS.scale); IN.vm = 1; IN.y = Math.max(IN.y, gy) + .05; Sound.jump(); introSplash(20, .8); } else { IN.vy += (clamp(vg, -12, 12) - IN.vy) * Math.min(1, g * 9); IN.y = lerp(IN.y + clamp(vg, -12, 12) * g, gy, Math.min(1, g * 7)); IN.pitch += (Math.atan(sl) + .10 * sst(0, 6, IN.v) * (1 - sst(9, 17, IN.v)) - IN.pitch) * Math.min(1, g * 9); } }
  IN.gy = gy; IN.ay = (IN.vy - v0) / Math.max(g, 1e-4); IN.rv += (-9.8 - clamp(IN.ay, -14, 30) * .55) * g; if (IN.air) IN.rv += 8.6 * g; IN.ry += IN.rv * g; if (IN.ry < 0) { IN.ry = 0; IN.rv = Math.max(0, -IN.rv * .18); } if (IN.ry > .34) { IN.ry = .34; IN.rv = Math.min(0, IN.rv); } IN.leg += (clamp(IN.air ? .55 - IN.vy * .05 : .10 + IN.ry * 1.2, 0, .75) - IN.leg) * Math.min(1, g * 7);
  if (!IN.air && IN.v > 2) { const k = IN.v / 19; for (let i = 0; i < 3; i++) if (Math.random() < g * 60) { const e = i < 2 ? -3.6 : -1.2, sd = (Math.random() < .5 ? -1 : 1) * (i < 2 ? rnd(.45, .8) : .55); drop(IN.x + c * e - s * sd, IN.y - .05, IN.z + s * e + c * sd, c * IN.v * rnd(.2, .5) - s * sd * rnd(3, 9) * k, rnd(1.5, 5.5) * k, s * IN.v * rnd(.2, .5) + W.FLOW + c * sd * rnd(3, 9) * k, ...(i < 2 && Math.random() < .5 ? [rnd(.18, .5) * (.5 + k), rnd(.3, .8), .15 * k] : [rnd(.015, .055), rnd(.4, 1), .9])); } W.frame(IN.x, qAt(IN.x, IN.z - s * 2), F2); stamp(WS.dir * (IN.x - c * 2.4), F2.arc - WS.flow, .75, .85 * k); }
  if (IN.out) { IN.out += g; if (IN.out > .16) introEnd(); } else if (t > 9) introEnd();
}
function introSplash(n, k) { const c = Math.cos(IN.th), s = Math.sin(IN.th); for (let i = 0; i < n; i++) { const a = rnd(-Math.PI, Math.PI), u = rnd(2, 7) * k, e = -1.9 + Math.cos(a) * 1.1, sd = Math.sin(a) * .7; drop(IN.x + c * e - s * sd, IN.y, IN.z + s * e + c * sd, c * (IN.v * .7) - s * Math.sin(a) * u, rnd(1.5, 6.5) * Math.sqrt(k), s * (IN.v * .7) + W.FLOW + c * Math.sin(a) * u, ...(i % 3 ? [rnd(.014, .06), rnd(.5, 1.2), .9] : [rnd(.25, .7) * Math.sqrt(k), rnd(.4, 1), .16])); } }
/* poses. index 0 is the left side, 1 the right, in a frame where +x is forward */
const mixP = (a, b, k) => { const o = {}; for (const n in a) o[n] = Array.isArray(a[n][0]) ? a[n].map((v, i) => v.map((q, j) => lerp(q, b[n][i][j], k))) : a[n].map((q, j) => lerp(q, b[n][j], k)); return o; };
const poseWait = t => { const b = .012 * Math.sin(t * 2.1), w = .03 * Math.sin(t * .8); return { hip: [w * .4, .915 + b * .4, w], sp: [.05, 1, .02 - w], s2: [.09, 1, .02], sh: [.10, 0, -1], look: [1, -.10 + .06 * Math.sin(t * .7), .10 * Math.sin(t * .5)], ft: [[-.06, .09, -.15], [.12, .09, .15]], toe: [[1, 0, -.25], [1, 0, .22]], fu: [0, 1, 0], kp: [1, .1, 0], hd: [[.10, .86 + b, -.36], [.10, .80 + b, .44]], ep: [[-.6, -.4, -.8], [-.8, -.1, .8]] }; };
const poseRun = p => { const f = i => { const a = p + (i ? Math.PI : 0), up = Math.max(0, Math.sin(a)); return [.46 * Math.cos(a) - .04, .09 + .36 * up * (1 - .35 * Math.cos(a)), i ? .10 : -.10]; }, sw = Math.cos(p); return { hip: [0, .87 + .045 * Math.abs(Math.sin(p)), 0], sp: [.26, 1, 0], s2: [.34, 1, 0], sh: [-.26 * sw, 0, -1], look: [1, -.16, 0], ft: [f(0), f(1)], toe: [[1, -.35 * Math.max(0, -Math.cos(p)), 0], [1, -.35 * Math.max(0, Math.cos(p)), 0]], fu: [.12, 1, 0], kp: [1, .15, 0], hd: [[.16 - .34 * sw, 1.10 + .10 * Math.abs(sw), -.32], [.12, .80, .44]], ep: [[-1, -.4, -.4], [-.8, -.1, .8]] }; };
const poseLeap = { hip: [.05, .98, 0], sp: [.62, .80, 0], s2: [.80, .62, 0], sh: [0, 0, -1], look: [1, -.35, 0], ft: [[-.62, .72, -.13], [-.36, .48, .14]], toe: [[.2, -1, 0], [.5, -.8, 0]], fu: [.7, .5, 0], kp: [.8, -.3, 0], hd: [[.74, 1.18, -.24], [.72, 1.12, .28]], ep: [[-.3, -.6, -1], [-.3, -.6, 1]] };
const poseHang = () => { const r = IN.ry, l = IN.leg, k = sst(2, 14, IN.v), sw = clamp(-IN.turn * .30, -.4, .4) + .05 * Math.sin(clock * 5.1) * k, fl = .05 * Math.sin(clock * 11) * k; return { hip: [-2.42 - .05 * k, .40 + r * .9, sw * .18], sp: [.97, .20 - r * .5 - l * .1, -sw * .12], s2: [.90, .42, 0], sh: [.04 * Math.sin(clock * 3.3), 0, -1], look: [1, .10 + .05 * Math.sin(clock * 2.3), clamp(IN.turn * .2, -.3, .3) + .06 * Math.sin(clock * 1.1)], ft: [[-3.24, .28 + l * .85 + fl, -.17 + sw * .62], [-3.22, .27 + l * .70 - fl, .17 + sw * .62]], toe: [[-.55, -.8, 0], [-.55, -.8, 0]], fu: [.85, -.35 - l * .3, 0], kp: [.1, -1, 0], hd: [[-1.66, .36, -.36], [-1.66, .36, .36]], ep: [[-.35, .15, -1], [-.35, .15, 1]] }; };
const bdQ = [new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2 - .10, 0, .06)), new T.Quaternion()], bdP = [new V3(.10, 1.03, .335), new V3(-2.42, .165, 0)];
function introPose(dt) {
  rig.visible = ski.visible = true; rope.visible = false; rig.scale.z = 1; P.vis = 1; const c = Math.cos(IN.th), s = Math.sin(IN.th), cp = Math.cos(IN.pitch), sp = Math.sin(IN.pitch), rl = clamp(-IN.turn * .30, -.35, .35) + (IN.ph < 3 ? .05 * Math.sin(clock * 1.3) : 0);
  X.set(c * cp, sp, s * cp); Z.set(-s, 0, c); Y.crossVectors(Z, X).normalize(); M4.makeBasis(X, Y, Z); qSki.setFromRotationMatrix(M4).multiply(QB.setFromAxisAngle(up.set(1, 0, 0), rl)); ski.quaternion.copy(qSki); ski.position.set(IN.x, IN.y, IN.z);
  Models.poseRider(ski.userData.driver, { t: clock, up: up.set(clamp(-sp * .5, -.3, .3), 1, 0).clone().normalize(), crouch: .5, turn: 0, stall: 0, grab: 0, tuck: 0, wob: 0, sit: 1, lead: IN.ph < 3 ? 1.5 + .3 * Math.sin(clock * .9) : 1.5 * (1 - sst(.2, .8, IN.tp)) });
  qRun.setFromAxisAngle(Yw, Math.atan2(-RUN[1], RUN[0])); const at = d => iv.set(IN.lx + START[0] + RUN[0] * d, Models.landH(START[0] + RUN[0] * d, START[1] + RUN[1] * d), IN.lz + START[1] + RUN[1] * d); let body, bk = 0; const D = Math.hypot(EDGE[0] - START[0], EDGE[1] - START[1]);
  if (IN.ph === 0) { at(0); rig.position.copy(iv); rig.quaternion.copy(qRun); body = poseWait(clock); }
  else if (IN.ph === 1) { const u = IN.tp / .92, d = D * (.35 * u + .65 * u * u); at(d); iv.y = Math.max(iv.y, 1.7); rig.position.copy(iv); rig.quaternion.copy(qRun); body = mixP(poseWait(clock), poseRun(d * 3.05 + .6), sst(0, .22, u)); }
  else if (IN.ph === 2) { const u = clamp(IN.tp / .60, 0, 1), e = sst(0, 1, u); at(D); iv.y = Math.max(iv.y, 1.7); rig.position.copy(iv).lerp(ski.position, u); rig.position.y += 4 * u * (1 - u) * .62; rig.quaternion.copy(qRun).slerp(qSki, e); body = u < .45 ? mixP(poseRun(D * 3.05 + .6), poseLeap, sst(0, .45, u)) : mixP(poseLeap, poseHang(), sst(.45, 1, u)); bk = sst(.18, .85, u); }
  else { rig.position.copy(ski.position); rig.quaternion.copy(qSki); body = poseHang(); bk = 1; }
  board.position.copy(bdP[0]).lerp(bdP[1], bk); board.quaternion.copy(bdQ[0]).slerp(bdQ[1], bk); ghostB.position.copy(board.position); ghostB.quaternion.copy(board.quaternion);
  Models.poseRider(rider, { t: clock, up: up.set(0, 1, 0), crouch: .3, turn: 0, stall: 0, tuck: 0, wob: 0, body }); rpos.set(body.hip[0] + .3, body.hip[1], 0).applyQuaternion(rig.quaternion).add(rig.position); P.x = rpos.x; hd.set(1, 0, 0).applyQuaternion(rig.quaternion); rig.updateMatrixWorld(true); U.uRider.value.set(rpos.x, rpos.y, rpos.z, .85);
}
/* the camera comes down off the fort to the water, waits by the ski, looks back at the cliff as you pull away, then swings round behind for the wave */
function introCam(dt) {
  const L = (x, y, z, o) => o.set(IN.lx + x, y, IN.lz + z), c = Math.cos(IN.th), s = Math.sin(IN.th), on = IN.ph === 3 ? IN.tp : 0; let fov;
  if (camI === 1) {      // through your own eyes
    rider.updateWorldMatrix(true, true); const h = rider.userData.m.head.getWorldPosition(iv), k = IN.ph === 0 ? 0 : IN.ph === 1 ? .15 * sst(0, .7, IN.tp) : IN.ph === 2 ? lerp(.15, 1, sst(0, 1, IN.tp / .6)) : 1; camP.copy(h).addScaledVector(iu.set(lerp(RUN[0], c, k), 0, lerp(RUN[1], s, k)).normalize(), .14); camP.y += .08; camT.set(IN.x - c * 1.6, IN.y + .4, IN.z - s * 1.6).lerp(iw.set(IN.x + c * 12, IN.y + 1.2 + Math.sin(IN.pitch) * 8, IN.z + s * 12), k); fov = 84;
    if (camSnap) { camSnap = 0; ip0.set(IN.x, IN.y, IN.z); camP2.copy(camP); camT2.copy(camT); } iv.set(IN.x, IN.y, IN.z); if (IN.ph === 3 && IN.tp > dt) { iw.copy(iv).sub(ip0); camP2.add(iw); camT2.add(iw); } ip0.copy(iv); camP2.lerp(camP, 1 - Math.exp(-dt * 24)); camT2.lerp(camT, 1 - Math.exp(-dt * 9)); cam.position.copy(camP2); cam.up.set(0, 1, 0); cam.lookAt(camT2); setFov(fovFit(fov)); return;
  }
  const u = sst(0, 1, clamp(IN.t / 2.3, 0, 1)), u2 = sst(0, 1, clamp(IN.t / 1.95, 0, 1)); L(lerp(-88, -58.6, u), lerp(43, 2.35, u) + 5 * u * (1 - u), lerp(38, 3.4, u), camP); { const pt = sst(1.25, .7, innerWidth / innerHeight); L(lerp(2, lerp(-49.0, -46.4, pt), u2), lerp(43.5, 2.45, u2), lerp(-42, lerp(9.6, 8.0, pt), u2), camT); } fov = lerp(34, 47, u);
  if (IN.ph > 0) { const f = IN.ph === 1 ? sst(0, 1, IN.tp) * .5 : IN.ph === 2 ? .5 + .5 * sst(0, .6, IN.tp) : 1; const pt = innerWidth < innerHeight ? .45 : .12; camT.lerp(iw.set(IN.x - c * 2, IN.y + .8, IN.z - s * 2).lerp(rpos, 1 - pt).setY(rpos.y + .25), f); }
  if (on || IN.ph === 2) {
    const b = IN.ph === 2 ? 0 : sst(0, 1.55, on), o = sst(2.45, 4.55, on), al = lerp(lerp(1.15, .50, sst(.2, 1.9, on)), Math.PI + .10, o), Rr = lerp(5.3, 6.3, o) + .9 * Math.sin(Math.PI * o), hh = lerp(.75, 2.65, o); iu.set(IN.x - c * 1.2 + (c * Math.cos(al) - s * Math.sin(al)) * Rr, 0, IN.z - s * 1.2 + (s * Math.cos(al) + c * Math.sin(al)) * Rr); const wy2 = Math.max(farY(iu.x, iu.z) + .9, IN.y + hh - IN.air * 0); iu.y = wy2;
    iw.set(IN.x - c * 2.6, IN.y + 2.35, IN.z - s * 2.6).lerp(up2.set(IN.x + c * 3.5, IN.y + .95 + Math.sin(IN.pitch) * 2, IN.z + s * 3.5), o); camP.lerp(iu, b); camT.lerp(iw, b); fov = lerp(fov, lerp(60, 64, o), b);
  }
  const cut = camSnap; if (cut) { camSnap = 0; camP2.copy(camP); camT2.copy(camT); } const k = 1 - Math.exp(-dt * 14), fw2 = sst(0, 1.5, on); iv.set(IN.x, IN.y, IN.z); iu.copy(iv).sub(ip0).multiplyScalar(cut ? 0 : fw2); camP2.add(iu); camT2.add(iu); ip0.copy(iv); camP2.lerp(camP, k); camT2.lerp(camT, k); cam.position.copy(camP2); const sh = shakeS * .2 + sst(10, 19, IN.v) * .012; shakeS += (Math.min(1, shake) - shakeS) * (1 - Math.exp(-dt * 16)); cam.position.x += Math.sin(clock * 41) * sh * .5; cam.position.y += Math.sin(clock * 37 + 2) * sh * .5; cam.up.set(0, 1, 0); cam.lookAt(camT2); setFov(fovFit(fov));
}
const camP2 = new V3(), camT2 = new V3(), ip0 = new V3();

/* ---------- cameras ---------- */
const up2 = new V3(); let dropW = 0, camSnap = 1, chPsi = .4, orbit = { a: 0, e: .18, d: 11 }, lens = 35, roll = 0, kick = 0, kickV = 0, lift = 0, turnA = 0; const fpO = new V3(), fpQ = new T.Quaternion(), fpD = new V3(); const off = new V3(), wantO = new V3(), tgt = new V3(), look = new V3(), cp = new V3(), Cf = {};
const fovFit = f => { const a = innerWidth / innerHeight; return a >= 1.2 ? f : clamp(2 * Math.atan(Math.tan(f * Math.PI / 360) * lerp(1.45, 1, clamp((a - .45) / .75, 0, 1))) * 180 / Math.PI, 10, 98); };
/* keeps the lens above the water. Close to the surface it starts to float up early, so there is no hard floor to hit */
function dry(p, m, soft = 0) { const y = groundY(p.x, p.z) + m, d = p.y - y; if (soft && d < soft) p.y = d < -soft ? y : y + (d + soft) * (d + soft) / (4 * soft); else if (d < 0) p.y = y; }
const vfov = h => 2 * Math.atan(Math.tan(h * Math.PI / 360) / 1.7778) * 57.2958;      // the setting is the familiar horizontal angle on a 16:9 screen
function setView(v, quiet) { save.fov = clamp(Math.round(v), 70, 130); store(); $('fov').value = save.fov; $('fovV').textContent = save.fov + '\u00b0'; if (!quiet && (mode === 'ride' || mode === 'tow')) hint('Field of view ' + save.fov + '\u00b0', 1.1); }
/* The camera has weight. A follower that closes a fraction of the gap each frame starts at full speed the instant its target moves, which reads as a jolt at every
   takeoff and landing. These springs are critically damped: they ease in, never overshoot, and end up just as close. */
const offV = new V3(), lookV = new V3(), rLast = new V3(), rVel = new V3(), carry = new V3(), carryV = new V3(), fpS = new V3(), cq = new V3(); let limW = 1, kickW = 1, liftV = 0, dunkO = 0, dryL = 0, dryV = 0, kickS = 0, shakeS = 0, fpA = 0, fpA2 = 0;
function spring(x, v, t, w, dt) { const e = Math.exp(-w * dt); cq.copy(x).sub(t); for (const k of ['x', 'y', 'z']) { const j = (v[k] + w * cq[k]) * dt; x[k] = t[k] + (cq[k] + j) * e; v[k] = (v[k] - w * j) * e; } }
/* when the board stops dead on the water the lens carries on for a moment, then catches up */
function carryOn(dt, snap) {
  if (snap || dt <= 0 || dt > .06) { carry.set(0, 0, 0); carryV.set(0, 0, 0); rVel.set(0, 0, 0); rLast.copy(rpos); carryOn.n = 0; return; }
  cq.copy(rpos).sub(rLast).multiplyScalar(1 / dt); rLast.copy(rpos); if (carryOn.n++ > 1) { const dv = tgtv.copy(cq).sub(rVel), l = dv.length(); if (l > 60) { carry.set(0, 0, 0); carryV.set(0, 0, 0); } else if (l > 1.6) carryV.addScaledVector(dv, -Math.min(1, (l - 1.6) / 2)); } rVel.copy(cq); spring(carry, carryV, tgtv.set(0, 0, 0), 11, dt);
} const tgtv = new V3();
function camera(dt, kind) {
  const k = WS.scale, zf = mode === 'ride' ? save.fov / 98 : 1; let fov = 66, tx, snap = camSnap; camSnap = 0; const cd = Math.min(dt, .033); if (snap || calm) kick = kickV = 0; else { kickV += (-kick * 95 - kickV * 12) * cd; kick += kickV * cd; } kickS = snap ? kick : kickS + (kick - kickS) * (1 - Math.exp(-dt * 16)); shakeS = snap ? 0 : shakeS + (Math.min(shake, 1) - shakeS) * (1 - Math.exp(-dt * (shake > shakeS ? 14 : 30))); fpA += ((P.air ? 1 : 0) - fpA) * (snap ? 1 : 1 - Math.exp(-dt * 7)); fpA2 += (fpA - fpA2) * (snap ? 1 : 1 - Math.exp(-dt * 9)); turnA += ((P.lead || 0) - turnA) * (snap ? 1 : 1 - Math.exp(-dt * 4));
  if (kind === 'title') {
    if (CH.on) { camSnap = snap; return whoCam(dt); }
    if (tv && innerWidth > innerHeight) {      // the second shot: over the car park, with the fort between you and the wave
      const L = land.position, u = tl / TL, wd = sst(.5, 1.3, innerWidth / innerHeight), x = lerp(-70, -48, u), z = lerp(-158, -170, u); cp.set(L.x + x, 0, L.z + z); cp.y = Math.max(lerp(66, 78, u), Models.landH(x, z) + 9); tgt.set(L.x + lerp(4, lerp(-14, -6, u), wd), lerp(6, 14, wd), L.z - 40); cam.position.copy(cp); cam.lookAt(tgt); setFov(fovFit(lerp(38, 41, wd))); return;
    }
    const a = Math.sin(clock * .05) * .5, L = land.position; cp.set(L.x + 4 + a * 6, 0, L.z - 232); cp.y = Models.landH(4, -232) + 5; tgt.set(lerp(4, 12, sst(6, 22, tl)) + a * 8, lerp(-58, -2, sst(.5, 1.3, innerWidth / innerHeight)), 0); cam.position.copy(cp); cam.lookAt(tgt); setFov(fovFit(innerWidth / innerHeight < 1 ? 22 : 15.5)); return;
  }
  if (kind === 0 && FW) fov = camFree(dt, snap);
  else if (kind === 0) {            // rides the water behind the board, so you look up the wall as you climb it
    if (P.air) { wantO.set(-7.4, clamp(2.2 - P.vel.y * .16, -.8, 4.2), -5.2); tgt.set(5, .8 - clamp(P.vel.y, -12, 8) * -.06, 2.2); }
    else {
      let d = P.psi - chPsi; d = Math.atan2(Math.sin(d), Math.cos(d)); chPsi += d * (snap ? 1 : Math.min(1, dt * 2.7)); W.frame(P.x, P.q, Cf); const L = 6.9 - .8 * P.tube, c = Math.cos(chPsi), s = Math.sin(chPsi), b = Cf.b; let qx = clamp(P.q - s * L / Cf.dsdq, b > .5 ? .585 : .2, .985); qx = lerp(qx, clamp(qx, .66, .76), P.tube); const rx = P.x, ry = Cf.y, rz = Cf.z;
      W.frame(P.x - Math.max(c * L, 5.6 * P.tube * sst(.45, .9, Math.abs(s))), qx, F2);      // straight up or down in the barrel, hang back along the tube, never on top of the surfer
      const h = lerp(2.6, 1.7, P.tube); wantO.set(F2.x + F2.nx * h - rx, F2.y + F2.ny * h * .8 + h * .45 - ry, F2.z + F2.nz * h - rz - 3.4 * (1 - P.tube) * Math.max(0, c)); W.frame(P.x + c * lerp(7, 11, P.tube), lerp(clamp(P.q + s * 7 / Cf.dsdq, .2, .98), .67, P.tube * .7), F2); tgt.set(F2.x - rx, F2.y - ry + 1.0 + 3.0 * (1 - Math.abs(s)), F2.z - rz + (.4 - 5 * land01 * slide * (1 - Math.abs(s))) * Math.max(0, c));
      { const w = sst(.78, .97, s) * sst(.86, .72, P.q); if (w > 0) { wantO.y += 1.4 * w; wantO.z += 1.6 * w; const a = Math.atan2(wantO.y - 1, Math.max(1, wantO.z)) * .60; tgt.lerp(look2.set(0, wantO.y - 18 * Math.tan(a), wantO.z - 18), w); } dropW = Math.max(0, w); }
      if (mode === 'tow') { wantO.set(0, 3.5, 8.4); tgt.set(0, 1.4, -18); }
    }
    { const a = innerWidth / innerHeight; if (a < 1 && mode !== 'tow') tgt.multiplyScalar(lerp(.42, 1, sst(.45, 1, a))); }
    if (back) { wantO.set(8.5, 2.8, -7.5); tgt.set(-9, 3.5, 1.5); } fov = vfov(save.fov) + clamp(P.S - 16, 0, 14) * .7 + P.tube * 8 + (P.air ? 0 : dropW * 9);
  } else if (kind === 1 && FW) { seaHead(dt, snap); const c = Math.cos(chPsi), s = Math.sin(chPsi), x = -c * 25 - s * 15, z = s * 25 - c * 15; wantO.set(x, Math.max(8, groundY(rpos.x + x, rpos.z + z) + 4 - rpos.y), z); tgt.set(c * 6, 1.5, -s * 6); fov = 56 * zf; }
  else if (kind === 2 && FW) return camShore(dt, snap, zf);
  else if (kind === 1) { wantO.set(-26 * k, 13 * k - rpos.y * .25, -46 * k); tgt.set(9 * k, (14 * k - rpos.y) * .75, 6); fov = 56 * zf; }
  else if (kind === 2) { const L = land.position; cp.set(L.x + WS.dir * (Models.FORT.x + 9), L.y + Models.FORT.y + 15.5, L.z + Models.FORT.z + 8); cam.position.copy(cp); tgt.set(rpos.x - 6, lerp(rpos.y, 15 * k, .6), rpos.z); cam.lookAt(tgt); setFov(fovFit(clamp(2 * Math.atan(27 * k / cp.distanceTo(tgt)) * 57.3 * zf, 3, 60))); return; }
  else if (kind === 3 && FO.on && !P.dead) {      // your own eyes: level while you glide, all the way round with the board when you flip
    rider.updateWorldMatrix(true, true); const h = rider.userData.m.head.getWorldPosition(new V3()), sp = P.air && !calm ? sst(.4, 2.2, FO.w.length()) : 0; FO.fpk = lerp(FO.fpk || 0, sp, snap ? 1 : Math.min(1, dt * 5)); up2.set(0, 1, 0).applyQuaternion(FO.q); h.addScaledVector(hd, .16).addScaledVector(up2, .10).sub(rpos); fpO.lerp(h, snap ? 1 : 1 - Math.exp(-dt * 16)); cam.position.copy(rpos).add(fpO); cam.position.y += kickS * .4;
    const c = Math.cos(P.psi), s = Math.sin(P.psi), fall = P.air ? clamp(FO.hb, 0, 24) : 0; fpD.set(c, clamp(P.vel.y * .012, -.35, .35) - .13 - fall * .02 * sst(5, -9, P.vel.y), -s).normalize().lerp(up.copy(hd).addScaledVector(up2, -.10), FO.fpk).normalize(); if (!P.air) fpD.applyAxisAngle(Yw, -turnA * .20); if (snap) fpS.copy(fpD); else { const kf = 1 - Math.exp(-dt * lerp(18, 60, FO.fpk)); fpD.copy(fpS.lerp(fpD, kf)); } if (back) fpD.applyAxisAngle(up2, Math.PI); cam.up.set(0, 1, 0).lerp(up2, Math.max(FO.fpk, calm ? .1 : .30)).normalize(); cam.lookAt(look.copy(cam.position).addScaledVector(fpD, 10)); if (snap) fpQ.copy(cam.quaternion); else fpQ.slerp(cam.quaternion, 1 - Math.exp(-dt * lerp(18, 45, FO.fpk))); cam.quaternion.copy(fpQ); cam.up.set(0, 1, 0); setFov(fovFit(Math.min(105, vfov(save.fov + 14)))); return;
  }
  else if (kind === 3) { rider.updateWorldMatrix(true, true); const h = rider.userData.m.head.getWorldPosition(new V3()); // steady eyes: small bumps are ironed out, the head leads into the turn, and in the air you look for the landing
    h.addScaledVector(hd, .10).addScaledVector(Yw, .20).sub(rpos); fpO.lerp(h, snap ? 1 : 1 - Math.exp(-dt * 10)); cam.position.copy(rpos).add(fpO); if (!P.dead) cam.position.y += kickS * .55;
    const fall = P.air ? clamp(rpos.y - groundY(rpos.x, rpos.z), 0, 24) : 0; fpD.copy(hd).multiplyScalar(10); fpD.y -= lerp(lerp(1.5, -2.7, P.tube), 1.6 + fall * .30 * sst(5, -9, P.vel.y), fpA2); if (!FW) fpD.z += (1 - fpA2) * lerp(2, -.6, P.tube) * Math.cos(P.psi); if (!P.dead) fpD.applyAxisAngle(Yw, -turnA * lerp(.24, .08, fpA2)); if (snap) fpS.copy(fpD); else fpD.copy(fpS.lerp(fpD, 1 - Math.exp(-dt * 20))); if (back) fpD.applyAxisAngle(Yw, Math.PI); cam.up.set(0, 1, 0); cam.lookAt(look.copy(cam.position).add(fpD)); cam.rotateZ(-P.tr * (calm ? .08 : .20)); if (snap) fpQ.copy(cam.quaternion); else fpQ.slerp(cam.quaternion, 1 - Math.exp(-dt * 20)); cam.quaternion.copy(fpQ); if (P.spin) cam.rotateY(P.spin); setFov(fovFit(Math.min(105, vfov(save.fov + 14) + 7 * P.tube))); return; }
  else if (kind === 4) { wantO.set(15, 3.5 - Math.min(rpos.y, 9) * .15, -17); tgt.set(-5, 3.6, 2); fov = 58; }
  else if (kind === 5) { const a = clock * .22; wantO.set(Math.cos(a) * 16 + 6, 9 + 2 * Math.sin(a), -22 + Math.sin(a) * 6); tgt.set(-2, 1, 0); fov = 52; }
  else if (kind === 6 && FW) { seaHead(dt, snap); const c = Math.cos(chPsi), s = Math.sin(chPsi), a = 6.8 + clamp(rpos.y - groundY(rpos.x, rpos.z), 0, 30) * .9; wantO.set(c * a - s * 1.9, 0, -s * a - c * 1.9); tgt.set(0, 1, 0); fov = Math.min(105, 84 * zf); }
  else if (kind === 6) {         // a housing held in the wave ahead of the board: half in, half out, often under
    const q = P.air ? qAt(P.x, P.pos.z, 1) : P.q, h = .42 + .85 * Math.sin(clock * .95) + .35 * Math.sin(clock * 2.1 + 1); W.frame(P.x + 7.2, clamp(q + .015, .3, .95), F2); wantO.set(F2.x + F2.nx * h - rpos.x, F2.y + F2.ny * h - rpos.y, F2.z + F2.nz * h - rpos.z); tgt.set(-1, .9, 0); fov = Math.min(105, 84 * zf);
  } else if (kind === 7) { W.frame(P.x, P.q, F2); const a = hold * .5; wantO.set(-5.4 - Math.sin(a), 0, 0).addScaledVector(tgt.set(F2.nx, F2.ny, F2.nz), -3.0 - .6 * Math.sin(a * 1.7)); tgt.set(.6, .3, 0); fov = 86; }
  if (snap) { off.copy(wantO); look.copy(tgt); offV.set(0, 0, 0); lookV.set(0, 0, 0); } else { const w = P.air ? 6.5 : FW ? 10 : 7; spring(off, offV, wantO, w, dt); spring(look, lookV, tgt, w, dt); } carryOn(dt, snap || kind > 0 && kind !== 5 && kind !== 7); cam.position.copy(rpos).add(off).add(carry); if (kind < 6 && kind !== 0) dry(cam.position, 1.4, 1); if (kind === 0) { const y0 = cam.position.y; let nd = 0; if (P.air || back) { dry(cam.position, 1.6, 4); nd = cam.position.y - y0; cam.position.y = y0; } if (snap) { dryL = nd; dryV = 0; } else { const w = nd > dryL ? 26 : 7, e = Math.exp(-w * dt), d = dryL - nd, j = (dryV + w * d) * dt; dryL = nd + (d + j) * e; dryV = (dryV - w * j) * e; } cam.position.y += dryL; }
  if (kind === 0 && FW || kind === 1 || kind === 4) {        // never let a crest come between you and the lens: rise over it before it does
    let need = 0; const ey = rpos.y + .9; if (P.tubeT <= 0) for (const t of [.3, .5, .72, 1]) { const y = groundY(lerp(rpos.x, cam.position.x, t), lerp(rpos.z, cam.position.z, t)) + (t === 1 ? 1.3 : .5) - lerp(ey, cam.position.y, t); if (y > 0) need = Math.max(need, y / t); } need = Math.min(need, 11); if (snap) { lift = need; liftV = 0; } else { const w = need > lift ? 17 : 4.6, e = Math.exp(-w * dt), d = lift - need, j = (liftV + w * d) * dt; lift = need + (d + j) * e; liftV = (liftV - w * j) * e; } cam.position.y += lift;
  } else if (snap) lift = liftV = 0; else { lift *= Math.exp(-dt * 6); liftV = 0; cam.position.y += lift; } limW = snap ? (kind === 0 && !back ? 1 : 0) : limW + ((kind === 0 && !back ? 1 : 0) - limW) * (1 - Math.exp(-dt * 6)); kickW = snap ? (kind === 0 && !P.dead ? 1 : 0) : kickW + ((kind === 0 && !P.dead ? 1 : 0) - kickW) * (1 - Math.exp(-dt * 9)); if (kickW > .01) cam.position.y += kickS * kickW; { const b = kind === 0 && dunk > 0 && !P.air && !calm ? 4.9 * Math.sin(Math.PI * dunk) ** 2 : 0; dunkO = snap ? 0 : dunkO + (b - dunkO) * (1 - Math.exp(-dt * 15)); if (kind === 0 && dunkO > .01) cam.position.addScaledVector(up2.set(Cf.nx || 0, Cf.ny || 1, Cf.nz || 0), -dunkO); }
  const sh = calm ? 0 : shakeS * .26 + close * .05 + clamp((P.S - 20) / 16, 0, 1) * .02 * (P.air ? 0 : 1); cam.position.x += Math.sin(clock * 47) * sh * .5; cam.position.y += Math.sin(clock * 39 + 2) * sh * .5;
  if (kind === 6 && FW) { const y = groundY(cam.position.x, cam.position.z) + Math.max(P.air || FO.on ? .42 : -.35, .5 + .75 * Math.sin(clock * .95) + .3 * Math.sin(clock * 2.1 + 1)), e = y - rpos.y; wy = snap ? e : wy + clamp((e - wy) * (1 - Math.exp(-dt * 12)), -28 * dt, 28 * dt); cam.position.y = rpos.y + wy; }      // bobs with the swell, and stays up when you are above the water
  tgt.copy(rpos).add(look); if (kind === 0) tgt.addScaledVector(carry, .85);
  if (limW > .01) {     // the surfer never drifts out of the middle of the frame
    const a = up2.copy(tgt).sub(cam.position).normalize(), b = look2.copy(rpos).addScaledVector(carry, .6).sub(cam.position); b.y += 1; b.normalize(); const an = a.angleTo(b), lim = .40 * clamp(cam.aspect / 1.3, .55, 1); if (an > lim * .7) { const am = lim * (.7 + .3 * (1 - Math.exp(-(an / lim - .7) / .3))), f = lerp(1, am / an, limW); a.multiplyScalar(f).addScaledVector(b, 1 - f); tgt.copy(cam.position).addScaledVector(a, 20); }
  }
  cam.up.set(0, 1, 0); cam.lookAt(tgt); roll = lerp(roll, kind === 0 && !back ? P.air ? -P.tr * .05 : -P.tr * (FW ? .13 : .10) : 0, Math.min(1, dt * 4)); cam.rotateZ(calm ? 0 : roll + (kind === 7 ? .16 * Math.sin(hold * 1.1) : kind === 6 ? .05 * Math.sin(clock * 1.3) : 0)); setFov(fovFit(fov), dt, snap);
}
function setFov(f, dt, sn) { const v = dt && !sn ? lerp(cam.fov, f, Math.min(1, dt * 4)) : f; if (Math.abs(v - cam.fov) > .003) { cam.fov = v; } cam.updateProjectionMatrix(); }
function photoCam() { const d = orbit.d * lens / 24, c = Math.cos(orbit.e); cam.position.set(rpos.x + Math.sin(orbit.a) * c * d, rpos.y + 1 + Math.sin(orbit.e) * d, rpos.z - Math.cos(orbit.a) * c * d); X.set(0, .85, 0).applyQuaternion(rig.quaternion).setY(X.y - .9).multiplyScalar(clamp(1.35 - d * .05, 0, 1)); if (FO.on) X.y -= .62; cam.position.add(X); cam.up.set(0, 1, 0); cam.lookAt(tgt.set(rpos.x, rpos.y + 1, rpos.z).add(X)); setFov(2 * Math.atan(12 / lens) * 57.2958); }

/* ---------- draw ---------- */
let close = 0, cheer = 0, crowdT = 0;
/* the people on the fort follow you with their eyes, and jump about when you land something */
function crowdStep() {
  const ft = land.userData.fort, u = ft.uni, dt = clamp(clock - crowdT, 0, .1); crowdT = clock; cheer = Math.max(0, cheer - dt * .30); u.uCheer.value = lerp(u.uCheer.value, calm ? Math.min(.4, cheer) : cheer, Math.min(1, dt * 5));
  if (mode === 'title') mv1.set(WS.xc + 34, 12, WS.zo); else mv1.copy(rpos); u.uLook.value.lerp(mv1, Math.min(1, dt * 3 + (u.uLook.value.distanceTo(mv1) > 200 ? 1 : 0)));
  mv1.copy(ft.group.position).setX(ft.group.position.x * WS.dir).add(land.position); ft.lod(mv1.distanceTo(cam.position) * Math.tan(cam.fov * Math.PI / 360) / .47);
}
function uniforms(kindTitle) {
  if (MS.on) misUniforms(); if (FW) fwUniforms(); U.uZo.value = WS.zo; U.uMo.value = WS.mo; U.uWide.value = WS.wide; U.uTime.value = clock; WS.t = clock; U.uXc.value = WS.xc; U.uGrow.value = WS.grow; U.uScale.value = WS.scale; U.uFlow.value = WS.flow; U.uSect.value = WS.sect; U.uVp.value = vp; U.uPeak.value = peak * WS.scale;
  U.uLace.value = kindTitle ? 1 : .22; U.uXl.value = WS.xl; land.scale.x = WS.dir;
  if (FW) land.position.set(fw.lx, 0, fw.lz);
  else if (CH.on) land.position.set(CX.x, 0, -(CX.z + W.FLOW * (18 - tl)));
  else if (kindTitle) land.position.set(-30, 0, -(205 + W.FLOW * (18 - tl)));
  else {                         // the ski points you straight at the fort, then it swings round ahead of whichever way you go and keeps growing
    const e = sst(0, 1, slide), p = land01, m = (WS.xc + WS.xl) / 2, f = (1 / lerp(1 / 555, 1 / 206, p) - 206) / 349, fz = lerp(lerp(760, 520, sst(0, 1, lead01)), lerp(142, 240, f), e), fx = e * (lerp(150, 500, f) - 60 * sst(.92, 1, p)); land.position.set(lerp(m, WS.xc + 35, e) + fx, 0, 58 - fz);
  }
  if (IN.on) land.position.set(IN.lx, 0, IN.lz); U.uLand.value.set(land.position.x, land.position.z); crowdStep();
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
  const c = cam.position; if (k) { U.uUw.value = 0; } else { inCell(c.z, () => W.nearest(c.x, c.y, c.z, NF)); const v = U.uWPl.value; if (NF.sd < -1) v.set(0, 0, 0, -1); else v.set(NF.nx, NF.ny, NF.nz, -(NF.nx * NF.x + NF.ny * NF.y + NF.nz * NF.z)); U.uUw.value = NF.sd < 1 ? 1 : 0; }
  const on = U.uUw.value > .5; uwP.visible = rays.visible = ghostB.visible = rider.userData.ghost.visible = on; under = on && NF.sd < 0;
}
let under = false;
const VP = new T.Matrix4(), VP2 = new T.Matrix4(), frus = new T.Frustum(), bx3 = new T.Box3();
function drawScene(target) {
  cam.updateMatrixWorld(); U.uCam.value.copy(cam.position); U.uCx.value = Math.round(kindT ? 40 : lerp(rpos.x, cam.position.x, .4)); U.uFocus.value.set(rpos.x, 0, rpos.z, 0);
  if (MS.on) { if (target === main) focal(); else mats.comic.uniforms.uFocal.value.set(.5, .5); const f = mats.comic.uniforms.uFocal.value; U.uWeb.value.x = f.x; U.uWeb.value.y = f.y; }
  waterline(kindT); if (target === main) U.uRes.value.set(RW, RH); else U.uRes.value.set(target.width, target.height); const v = cam.matrixWorldInverse.clone(); v.elements[12] = v.elements[13] = v.elements[14] = 0; VP.multiplyMatrices(cam.projectionMatrix, v); U.uInv.value.copy(VP).invert(); beam.rotation.y = clock * .55;
  foam.visible = !under && !FW; frus.setFromProjectionMatrix(VP2.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); if (!FW) { const k = WS.scale, hw = (WS.xc - WS.xl) / 2; bx3.min.set(WS.xl - 200, -6, -92 * k); bx3.max.set(WS.xc + 200, 62 * k, 95 * k); const s = frus.intersectsBox(bx3); mist.visible = s && hw > -48; spray.visible = s && hw > -30; foam.visible = foam.visible && s && hw > -16; } if (FW) {        // skip whole waves that are out of the picture, and effects on waves that are not breaking
    const k = WS.scale, P2 = PERk(), cx = cam.position.x;
    for (let i = 0; i < 4; i++) { const m = fwM[i], z = (i - 1) * P2, c = fw.c[i], see = (z0, z1, y1, x = 6500) => { bx3.min.set(cx - x, -12, z0); bx3.max.set(cx + x, y1, z1); return frus.intersectsBox(bx3); }, on = see(z - (W.FR + 2) * k, z + (W.BK + 2) * k, 42 * k), near = Math.abs(z - cam.position.z) < 520 * k, brk = c.hw > -16;
      m.water.visible = on; if (m.edge) m.edge.visible = i ? see(z + (W.BK - 2) * k, z + 7200, 34) : see(z - 7200, z - (W.FR - 2) * k, 8);
      const L = c.m - c.hw - 200, Rr = c.m + c.hw + 200; bx3.min.set(L, -6, z - 92 * k); bx3.max.set(Rr, 62 * k, z + 90 * k); const fx = near && frus.intersectsBox(bx3); if (m.foam) m.foam.visible = !under && fx && brk; if (m.mist) m.mist.visible = fx && c.hw > -48; if (m.spray) m.spray.visible = fx && c.hw > -30; }
  } R.setRenderTarget(target); R.setClearColor(0, 1); R.clear(); R.render(scene, cam);
}
let kindT = false;
function postTo(target, src, w, h) {
  const m = mats; m.bright.uniforms.tA.value = src.texture; { const k = src === main ? 1 : 0, rx = k ? RW / VW : 1, ry = k ? RH / VH : 1; for (const e of [m.bright, m.final]) { e.uniforms.uRS.value.set(rx, ry); e.uniforms.uPx.value.set(1.5 / w, 1.5 / h); } } pass(m.bright, bA);
  const bl = (a, b, dx, dy) => { m.blur.uniforms.tA.value = a.texture; m.blur.uniforms.uDir.value.set(dx / b.width, dy / b.height); pass(m.blur, b); }; bl(bA, bB, 1, 0); bl(bB, bA, 0, 1); bl(bA, bC, 1, 0); bl(bC, bD, 0, 1); bl(bD, bC, 2, 0); bl(bC, bD, 0, 2);
  const f = m.final.uniforms; f.uFlip.value = WS.dir < 0 ? 1 : 0; f.tA.value = src.texture; f.tB.value = bA.texture; f.tC.value = bD.texture; if (MS.on) { const u = m.comic.uniforms; u.uRes2.value.set(w * f.uRS.value.x, h * f.uRS.value.y); u.uScr.value = src === main && MS.scr > .1 / (1 + 4 * (1 - MS.k)) ? MS.scr : 0; u.uImp.value = src === main && MS.imp > 0 ? 1 : 0; u.uPan.value = src === main ? sst(0, .35, MS.pan) : 0; u.uSlipK.value = MS.slipK * MS.k; return pass(m.comic, target); } pass(m.final, target);
}
function shoot(w, h, setCam) {      // render one still at its own size
  const keep = { asp: cam.aspect, sp: mats.final.uniforms.uSpeed.value, wt: mats.final.uniforms.uWet.value, wh: mats.final.uniforms.uWhite.value }, a = rt(w, h, { depthBuffer: true, samples: lo ? 0 : 4 }), o = rt(w, h, { type: T.UnsignedByteType }); cam.aspect = w / h; mats.final.uniforms.uSpeed.value = mats.final.uniforms.uWet.value = mats.final.uniforms.uWhite.value = 0; mats.final.uniforms.uAsp.value = w / h; setCam(); cam.updateProjectionMatrix(); drawScene(a); postTo(o, a, w, h);
  const px = new Uint8Array(w * h * 4); R.readRenderTargetPixels(o, 0, 0, w, h, px); a.dispose(); o.dispose(); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h); for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; g.putImageData(im, 0, 0);
  cam.aspect = keep.asp; mats.final.uniforms.uAsp.value = keep.asp; mats.final.uniforms.uSpeed.value = keep.sp; mats.final.uniforms.uWet.value = keep.wt; mats.final.uniforms.uWhite.value = keep.wh; cam.updateProjectionMatrix(); return c;
}
function makeCover(j, pts) {
  const c = $('cover').firstElementChild, g = c.getContext('2d'), now = snap(), l0 = land01; const f = (best && best.f) || rec.filter(o => !o.dead).slice(-30)[0] || now; apply(f); land01 = l0; uniforms(); pose(.016); skiState.on = 0; ski.visible = rope.visible = false;
  let img; try { img = shoot(960, 1200, () => { let pick = null; for (const [ox, oz] of [[9, -12], [-9, -12], [13, -4], [-13, -4], [8, 12]]) { cp.set(rpos.x + ox, Math.max(3, rpos.y + (P.air ? 1.5 : .2)), rpos.z + oz); dry(cp, 1.6); let need = 0; for (const t of [.12, .25, .4, .55, .7, .85, 1]) { const y = groundY(lerp(rpos.x, cp.x, t), lerp(rpos.z, cp.z, t)) + .7 - lerp(rpos.y + .8, cp.y, t); if (y > 0) need = Math.max(need, y / t); } if (!pick || need < pick[0] - .4) pick = [need, ox, oz, cp.y]; } cam.position.set(rpos.x + pick[1], pick[3] + Math.min(pick[0], 16), rpos.z + pick[2]); cam.up.set(0, 1, 0); cam.lookAt(tgt.set(rpos.x - 1.2, rpos.y + 1.1, rpos.z + 1)); cam.fov = clamp(114.6 * Math.atan(4.6 / cam.position.distanceTo(rpos)), 14, 46); }); g.drawImage(img, 0, 0); } catch (e) { g.fillStyle = '#0a4a58'; g.fillRect(0, 0, 960, 1200); }
  const gr = g.createLinearGradient(0, 0, 0, 1200); gr.addColorStop(0, '#05222f99'); gr.addColorStop(.28, '#05222f00'); gr.addColorStop(.7, '#05222f00'); gr.addColorStop(1, '#05222fd0'); g.fillStyle = gr; g.fillRect(0, 0, 960, 1200); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '700 250px "Barlow Condensed","Arial Narrow",sans-serif'; g.fillText(MS.k >= .5 ? 'SPIDEY-VERSE' : 'Nazaré', 480, 222, 880); g.textAlign = 'left';
  const names = Object.keys(log).filter(n => !/release|turn|line/i.test(n)); g.font = '700 84px "Barlow Condensed","Arial Narrow",sans-serif'; g.fillText(best && best.n ? best.n : names.length ? names[names.length - 1] : 'The drop', 56, 1066, 850); g.font = '500 44px Barlow,sans-serif'; g.fillText(`${SZ.n} at Praia do Norte. Judges gave it ${j.toFixed(2)}.`, 58, 1128, 850); g.fillStyle = '#d9301f'; g.fillRect(56, 948, 90, 12);
  apply(now); Sound.shutter();
}

/* ---------- HUD ---------- */
const mapC = $('map').getContext('2d'); let hudT = 0;
/* how close the lip or the foam is to having you, 0 to 1 */
const danger = () => mode !== 'ride' || P.dead || P.air ? 0 : Math.max(sst(38, 12, FO.on ? 99 : P.bal), FW ? sst(.62, .95, close) : free ? 0 : P.tubeT > 0 ? 0 : sst(8, 2.5, W.sOf(P.x))); let edgeV = 0;
function hud(dt) {
  if ((hudT += dt) < .04) return; hudT = 0; shown = lerp(shown, score, .35); if (score - shown < 2) shown = score; $('score').textContent = Math.round(shown).toLocaleString('en-US'); $('mult').textContent = 'x' + combo; $('mult').parentNode.classList.toggle('one', combo < 2); $('mbar').firstElementChild.style.width = clamp(comboT / (FW ? 9 : 5), 0, 1) * 100 + '%'; $('spd').textContent = Math.round((P.air && !FO.on ? Math.hypot(P.vel.x, P.vel.y) : P.S) * 3.6); $('hgt').textContent = Math.max(0, Math.round((rpos.y) * 3.281)); { const v = FO.on ? FO.batt * 100 : P.bal; $('bal').firstElementChild.style.width = v + '%'; $('bal').classList.toggle('low', FO.on ? FO.flat || v < 18 : v < 35); $('bal').parentNode.classList.toggle('calm', !FO.on && v > 72); if (FO.on) { const u = clamp(FO.hb / FC.mast, -.1, 1.15); $('fgI').style.bottom = clamp(u, 0, 1) * 100 + '%'; $('fg').classList.toggle('hi', !P.air && u > .84); $('fg').classList.toggle('lo', !P.air && u < .08); $('fg').classList.toggle('air', !!P.air); } }
  { const v = mode === 'ride' ? danger() : 0; if (Math.abs(v - edgeV) > .02 || !v && edgeV) $('edge').style.opacity = edgeV = Math.round(v * 50) / 50; }
  $('route').style.visibility = lhRide() ? '' : 'hidden'; $('route').style.scale = $('map').style.scale = WS.dir < 0 ? '-1 1' : '1 1'; $('route').querySelector('i').style.width = prog * 100 + '%'; if (hintEnd && clock > hintEnd) hint('');
  if (mode === 'tow') { const e = $('tow'), u = towT / TOW; e.children[0].style.cssText = `left:${WIN[0] * 100}%;width:${(WIN[1] - WIN[0]) * 100}%`; e.children[1].style.left = u * 100 + '%'; }
  $('map').style.visibility = FW ? 'hidden' : ''; $('waves').hidden = !FW; if (FW) { $('waves').firstElementChild.textContent = fw.jumped; $('waves').classList.toggle('none', !fw.jumped); $('waves').lastChild.textContent = fw.jumped === 1 ? ' wave jumped' : ' waves jumped'; return; }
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
let lastShake = 0; function rumble(k, ms) { if (calm || demo || !gp.on) return; try { const p = [...navigator.getGamepads()].find(q => q && q.connected && q.vibrationActuator); if (p) p.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: clamp(k, 0, 1), weakMagnitude: clamp(k * .7, 0, 1) }).catch(() => {}); } catch (e) {} }
function update(dt) {
  if (mode === 'paused' || mode === 'photo') return;
  if (mode === 'over' || mode === 'replay') { festStep(dt); replayStep(dt); land01 = prog; dropsStep(dt); wet = 0; return; }
  const want = !calm && mode === 'ride' && (!FW || FO.on) && (P.tubeT > .4 ? .72 : P.air && P.vel.y < 5 && P.vel.y > -7 && P.apex - P.y0 > 6 ? (FW ? .72 : .55) : 1) || (mode === 'wipe' && !P.under ? .62 : 1); ts += (want - ts) * Math.min(1, dt * 6); const g = dt * ts; acc += g; clock += g; WS.flow += W.FLOW * g * (mode === 'intro' ? IN.fl : 1); WS.t = clock; if (mode === 'intro') introStep(g);
  if (mode === 'tow') {
    towT += g; const u = towT / TOW; WS.grow = lerp(.5, 1, sst(0, 1, u)); vp = SZ.vp; lead01 = Math.min(1, u); P.S = 17.5; const hw = lerp(-72, -28, u); WS.xc = hw; WS.xl = -hw; P.lead += (inp.x + .12 * Math.sin(clock * 1.3) - P.lead) * Math.min(1, g * 5); P.tr += (P.lead - P.tr) * Math.min(1, g * 4); P.sway += (P.tr * 5.5 - P.sway) * Math.min(1, g * 1.6); P.x = P.sway; P.q = lerp(.142, .236, Math.min(1, u)); P.psi = Math.PI / 2 - P.tr * .32; peak = sst(.3, 1, u); acc = 0; W.frame(P.x, P.q, F); track(g, F); if (inp.jp) { inp.jp = 0; letGo(false); } else if (u >= 1) letGo(true);
  } else if (mode === 'title') titleWave(g);
  const nS = mode === 'tow' || mode === 'intro' ? 0 : Math.max(1, Math.ceil(acc * 125 - .05)), h = acc / Math.max(1, nS); acc = 0; for (let iS = 0; iS < nS; iS++) {   // whole steps that end exactly on this frame, so motion never beats against the screen
    if (mode === 'ride') { if (FW) fwStep(h); else { waveStep(h); if (mode === 'ride') physics(h); } } else if (mode === 'wipe') { waveStep(h); if (mode === 'wipe') wipePhys(h); } else if (mode === 'title' && P.vis) physics(h); }
  if (SL.n >= 0 && mode === 'ride' && !FW) surfLesson(g);
  if (SP.t > 0) spitStep(mode === 'ride' ? g : 9);
  if (mode === 'ride') { rideT += g; score += FW ? g * 5 * combo : g * 14 * combo * (1 + 2 * sst(45, 10, W.sOf(P.x))); comboT -= g; if (comboT <= 0 && combo > 1) { combo--; comboT = 1.4; } stats.top = Math.max(stats.top, P.air ? 0 : P.S); }
  if (mode === 'ride' || mode === 'wipe') { recA += g; while (recA > 1 / 60) { recA -= 1 / 60; rec.push(snap()); if (rec.length > 60 * 120) rec.splice(0, 600); } }
  if (mode === 'title') land01 = 1; else land01 = prog; wet = Math.max(0, wet - g * .3); if (whiteOut > 0) { whiteOut = Math.max(0, whiteOut - g * 1.6); white = .9 * whiteOut; } if (shake > lastShake + .22) rumble(Math.min(1, shake), 90 + 160 * Math.min(1, shake)); lastShake = shake; shake = Math.max(0, shake - g * 1.6); dunk = Math.max(0, dunk - g * .95); if (mode === 'ride' && !free) slide = Math.min(1, slide + g / 5.5); dropsStep(g);
}
/* after a few wipeouts in a row the wave lets you breathe, up to a third slower to build. Making it to the lighthouse resets that. */
const ease = () => demo || save.mode === 4 ? 1 : 1 - .11 * clamp((save.miss || 0) - 1, 0, 3);
function waveStep(h) {
  WS.grow = Math.min(1, WS.grow + h * .25); peak = Math.min(1, peak + h * .4); const s = W.sOf(P.x), up = SZ.up * ease(), v0 = SZ.vp * (.94 + .06 * ease()) + Math.min(up, rideT * up / 58); lv = v0; let v = lv; if (s > 21) v += Math.min(18, (s - 21) * .5); if (s < 8 && !P.stall) v -= 1.3; if (P.air) v = Math.min(v, lv + 5); else if (Math.cos(P.psi) < .3) v -= 4.5 * (.3 - Math.cos(P.psi)); if (P.tubeT > 0 && s < 2) v = lerp(v, P.S * Math.cos(P.psi) + (s < -12 ? -1.6 : 0) + TN.tb - TN.tt * P.tuck + 1.6 * P.stall - (P.stall ? 0 : clamp((P.tubeT - 2.5) * .7, 0, 2.6)), .8); vp = lerp(vp, v, h * 3); { const r = mode === 'ride' ? sst(0, 3.4, rideT) : 1; WS.xc += vp * h * r; WS.xl -= SZ.vp * h * r; }
  if (mode === 'ride') { if (lhRide()) { prog = Math.min(1, prog + h / RIDE); if (prog >= 1 && !P.air && P.hop <= 0) { WS.grow = Math.max(.55, WS.grow - h * .5); finish(true); } } else prog = .62 * (1 - Math.exp(-rideT / 60)); }
}
let beat = 16.7, debt = 0;
function frame(now) {
  requestAnimationFrame(frame); const ms = now - last; last = now; if (ms > 0 && ms < 400) tune(ms); if (ms > 100 || ms <= 0) { debt = 0; return render(clamp(ms / 1000, 0, .1)); }
  // screens refresh on an even beat but the browser reports it with jitter: follow the beat, and pay back any difference slowly
  beat = lerp(beat, ms, Math.abs(ms - beat) > 4 ? .35 : .08); debt += ms - beat; const pay = clamp(debt, -beat * .06, beat * .06); debt -= pay; render(clamp((beat + pay) / 1000, 0, .1));      // a slow machine draws fewer pictures, never slower waves
}
function render(dt, skip) {
  pads(); demo = mode === 'title'; update(dt); if (!ready) return; const still = mode === 'paused' || mode === 'photo'; kindT = mode === 'title'; uniforms(kindT); if (!still) { pose(dt); skiStep(mode === 'over' || mode === 'replay' ? 0 : dt * ts); placeGulls(); if (mode !== 'over' && mode !== 'replay' && mode !== 'intro') { secretsStep(dt * ts); gatesStep(dt * ts); dareStep(dt * ts); } misStep(dt * (mode === 'over' || mode === 'replay' ? 1 : ts)); placeMantas(mode === 'over' || mode === 'replay' ? dt : dt * ts); if (skip !== 1) { trailPass(dt * ts); pass(nrmMat, nrmRT); } }
  const s = W.sOf(P.x); close = kindT ? .25 : sst(60, -10, s);
  if (kindT) camera(dt, 'title'); else if (mode === 'photo') photoCam(); else if (mode === 'intro') introCam(dt); else if (!still) camera(dt, mode === 'over' || mode === 'replay' ? (P.dead && P.under && !FW ? 7 : RC[rp.cam]) : mode === 'wipe' ? (P.under ? 7 : camI === 3 && !FW ? 2 : 1) : mode === 'tow' ? 0 : KIND[camI]);
  if (skip) waterline(kindT); if (under) uwT += dt; else { if (uwT > .1 && mode === 'ride') wet = 1; uwT = 0; }
  const f = mats.final.uniforms; f.uSpeed.value = calm || kindT || mode === 'photo' ? 0 : clamp((P.S - 13) / 12, 0, 1.4) * (mode === 'over' || mode === 'replay' ? .4 : 1); f.uWet.value = mode === 'photo' || kindT ? 0 : wet; f.uWhite.value = white; f.uSat.value = LIGHTS[save.light].sat * (kindT && !CH.on ? .88 : 1); f.uExp.value = LIGHTS[save.light].exp * (kindT && !CH.on ? .92 : 1) * (mode === 'photo' ? Math.pow(2, +$('pExp').value / 10) : 1);
  if (!skip) { drawScene(main); postTo(null, main, VW, VH); } if (mode === 'ride' || mode === 'tow') hud(dt);
  const live = still ? 0 : kindT ? .45 : mode === 'over' ? .4 : 1; Sound.update({ combo, gale: WT.mist, under, close, tube: P.tube, speed: P.S, carve: P.air ? 0 : P.carve + .15, wet: P.air || P.hop > 0 ? 0 : 1, live, foil: FO.on, motor: FO.on && !still ? FO.thr : 0, side: FW ? 0 : WS.dir, gulls: MS.k < .5 && !under && (kindT || mode === 'ride' && close < .5) && !still, ski: mode === 'intro' ? IN.eng : FO.on ? 0 : skiState.on && !still && (mode === 'tow' || mode === 'ride') ? Math.max(0, 1 - skiState.away * .2) : 0 });
}

/* ---------- input ---------- */
const keys = {}; let touch = false, gp = {};
const K = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'j' };
function mix() { inp.x = clamp((keys.r ? 1 : 0) - (keys.l ? 1 : 0) + (st.on ? st.x : 0) + (gp.x || 0), -1, 1); inp.tuck = keys.u || gp.u ? 1 : 0; inp.stall = keys.d || gp.d ? 1 : 0; inp.jump = keys.j || gp.j || gp.t ? 1 : 0; inp.y = clamp((keys.u ? 1 : 0) - (keys.d ? 1 : 0) + (st.on ? st.y : 0) + (gp.y2 || 0), -1, 1) * (save.rise ? 1 : -1); }      // inside the simulation plus is nose up. Up on the keys leans you forward, which is nose down, unless you ask for the reverse
const st = { on: false, x: 0, y: 0, id: -1, cx: 0, cy: 0 };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; if ($('book').classList.contains('on')) { if (e.code === 'Escape') closeBook(); return; } if (CH.on && whoKey(e)) return; if (mode === 'title' && ready && e.key.length === 1 && !e.repeat) { SX.typed = (SX.typed + e.key.toLowerCase()).slice(-4); if (SX.typed === 'pato') { SX.typed = ''; pato(); } } const k = K[e.code], menu = mode === 'title' || mode === 'over' || mode === 'paused' || mode === 'photo'; if (mode === 'replay') { const c = e.code; if (c === 'KeyC') { e.preventDefault(); if (!e.repeat) repAngle(); } else if (viewKey(c) >= 0) { if (!e.repeat) repAngle(RC.indexOf(KIND[viewKey(c)])); } else if (c === 'KeyM') { if (!e.repeat) snd(); } else if (c === 'Escape' || (c === 'Enter' || c === 'Space') && !(document.activeElement instanceof HTMLButtonElement)) { e.preventDefault(); closeReplay(); } return; }
  if (menu && (e.code === 'Space' || e.code === 'Enter') && !(document.activeElement instanceof HTMLButtonElement) && ready) { e.preventDefault(); if (e.repeat) return; Sound.start(); if (mode === 'title' || mode === 'over') begin(); else if (mode === 'paused') resume(); return; }
  if (e.code === 'Escape' || e.code === 'KeyP') { if (mode === 'photo') endPhoto(); else if (mode === 'paused') resume(); else pause(); return; }
  if (e.code === 'KeyM' && menu && !e.repeat) { Sound.start(); snd(); return; }
  if (mode === 'intro' && e.code === 'Enter') { introEnd(1); return; }
  if (menu) return; if (k) { e.preventDefault(); if (k === 'j' && !e.repeat) inp.jp = 1; keys[k] = 1; mix(); }
  else if (e.code === 'Comma' || e.code === 'Period') setVerse((MS.on ? save.verse : 0) + (e.code === 'Period' ? 10 : -10), 1);
  else if (e.code === 'Minus' || e.code === 'BracketLeft') setView(save.fov - 4); else if (e.code === 'Equal' || e.code === 'BracketRight') setView(save.fov + 4);
  else if (viewKey(e.code) >= 0) { if (!e.repeat) setCam(viewKey(e.code)); }
  else if (e.code === 'KeyC' && !e.repeat) nextCam(); else if (e.code === 'KeyV') back = true; else if (e.code === 'KeyR' && !e.repeat) begin(); else if (e.code === 'KeyM' && !e.repeat) snd(); else if (e.code === 'KeyF' && !e.repeat) { pause(); photo(); }
});
addEventListener('keyup', e => { const k = K[e.code]; if (k) { keys[k] = 0; mix(); } if (e.code === 'KeyV') back = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = 0; st.on = false; back = false; mix(); if (mode === 'ride' || mode === 'tow' || mode === 'intro') pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && (mode === 'ride' || mode === 'tow' || mode === 'intro')) pause(); });
let drag = null;
canvas.addEventListener('pointerdown', e => {
  Sound.start(); if (CH.on) { if (e.pointerType === 'touch') setTouch(); CH.d = { x: e.clientX, id: e.pointerId, t: performance.now() }; CH.av = 0; CH.t = Math.max(CH.t, 2); canvas.setPointerCapture(e.pointerId); return; } if (mode === 'replay') return repAngle(); if (e.pointerType === 'touch') setTouch(); if (mode === 'photo') { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); return; }
  if (e.pointerType === 'touch' && (mode === 'ride' || mode === 'tow') && st.id < 0) { st.on = true; st.id = e.pointerId; st.cx = e.clientX; st.cy = e.clientY; st.x = st.y = 0; const s = $('stick'); s.style.display = 'block'; s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; s.firstElementChild.style.transform = ''; canvas.setPointerCapture(e.pointerId); }
});
canvas.addEventListener('pointermove', e => { if (CH.d && e.pointerId === CH.d.id) { const n = performance.now(), dx = (e.clientX - CH.d.x) * .011; CH.a += dx; CH.av = clamp(lerp(CH.av, dx / Math.max(.004, (n - CH.d.t) / 1000), .4), -9, 9); CH.d.x = e.clientX; CH.d.t = n; } if (drag) { orbit.a += (e.clientX - drag.x) * .006 * WS.dir; orbit.e = clamp(orbit.e + (e.clientY - drag.y) * .005, -.35, 1.35); drag = { x: e.clientX, y: e.clientY }; } if (st.on && e.pointerId === st.id) { const d = e.clientX - st.cx; if (Math.abs(d) > 62) st.cx = e.clientX - Math.sign(d) * 62; st.x = clamp(d / 52, -1, 1); if (Math.abs(st.x) < .12) st.x = 0; if (FO.on) { const v = e.clientY - st.cy; if (Math.abs(v) > 62) st.cy = e.clientY - Math.sign(v) * 62; st.y = clamp(-v / 52, -1, 1); if (Math.abs(st.y) < .14) st.y = 0; } else st.y = 0; $('stick').firstElementChild.style.transform = `translate(${st.x * 36}px,${-st.y * 36}px)`; mix(); } });
const pu = e => { drag = CH.d = null; if (e.pointerId === st.id) { st.on = false; st.id = -1; st.x = st.y = 0; $('stick').style.display = 'none'; mix(); } }; canvas.addEventListener('pointerup', pu); canvas.addEventListener('pointercancel', pu);
canvas.addEventListener('wheel', e => { if (mode === 'ride' || mode === 'tow') { setView(save.fov + clamp(e.deltaY * .05, -6, 6)); e.preventDefault(); } if (mode === 'photo') { orbit.d = clamp(orbit.d * (1 + e.deltaY * .001), 3, 60); e.preventDefault(); } }, { passive: false });
function setTouch() { if (!touch) { touch = true; document.documentElement.classList.add('touch'); } } if (matchMedia('(pointer:coarse)').matches) setTouch();
for (const [id, k] of [['pJump', 'j'], ['pTuck', 'u'], ['pStall', 'd']]) { const b = $(id), up = () => { keys[k] = 0; b.classList.remove('dn'); mix(); }; b.addEventListener('pointerdown', e => { e.preventDefault(); keys[k] = 1; if (k === 'j') inp.jp = 1; b.classList.add('dn'); mix(); }); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up); }
function pads() { let p = null; try { p = [...navigator.getGamepads()].find(g => g && g.connected && g.buttons.length > 9); } catch (e) {} if (!p) { if (gp.on) { gp = {}; mix(); } return; } const b = i => p.buttons[i] && p.buttons[i].pressed, n = { on: 1, x: Math.abs(p.axes[0]) > .16 ? p.axes[0] : b(15) ? 1 : b(14) ? -1 : 0, u: b(7) || p.axes[1] < -.6 || b(12), d: b(6) || p.axes[1] > .6 || b(13), j: b(0), s: b(9), y: b(3), t: FO.on && b(7) ? 1 : 0, y2: Math.abs(p.axes[1]) > .16 ? -p.axes[1] : b(12) ? 1 : b(13) ? -1 : 0 }; if (n.j && !gp.j) { if (mode === 'title' || mode === 'over') { Sound.start(); if (ready) begin(); } else inp.jp = 1; } if (n.s && !gp.s) mode === 'paused' ? resume() : pause(); if (CH.on) { if (b(15) && !gp.r2 || b(14) && !gp.l2) { Sound.click(); pickWho(save.who + (b(15) ? 1 : -1)); } if (b(12) && !gp.u2 || b(13) && !gp.d2) { Sound.click(); pickBoard(brdI() + (b(13) ? 1 : -1)); } if (b(1)) whoClose(); n.r2 = b(15); n.l2 = b(14); n.u2 = b(12); n.d2 = b(13); } if (n.y && !gp.y) mode === 'replay' ? repAngle() : nextCam(); if (mode === 'replay' && n.j && !gp.j) closeReplay(); gp = n; mix(); }

/* ---------- menus ---------- */
function pause() { if (mode !== 'ride' && mode !== 'tow' && mode !== 'intro') return; keyList(); $('pause').classList.remove('more'); $('bMoreP').textContent = 'More'; prevMode = mode; mode = 'paused'; $('bEnd').hidden = !FW; show('pause'); $('bResume').focus({ preventScroll: true }); }
function resume() { mode = prevMode; inp.jp = 0; show('hud'); canvas.focus({ preventScroll: true }); }
/* open the photo camera where nothing stands between it and the surfer */
function photo() {
  mode = 'photo'; orbit.e = .12; orbit.d = 11; let bst = 1e9; for (const a of [.75, -.75, 2.4, -2.4, 0, Math.PI]) { let need = 0; const x = rpos.x + Math.sin(a) * 11, z = rpos.z - Math.cos(a) * 11, y = rpos.y + 2.3; for (const t of [.2, .4, .6, .8, 1]) need = Math.max(need, groundY(lerp(rpos.x, x, t), lerp(rpos.z, z, t)) + .6 - lerp(rpos.y + 1, y, t)); if (need < bst - .3) { bst = need; orbit.a = a; } } if (bst > 0) orbit.e = clamp(.12 + bst / 11, .12, 1.1); show('photo');
} function endPhoto() { mode = 'paused'; $('bEnd').hidden = !FW; show('pause'); camSnap = 1; mode = prevMode; if (IN.on) introCam(.016); else camera(.016, prevMode === 'tow' ? 0 : KIND[camI]); mode = 'paused'; }
const viewKey = c => { const m = /^(?:Digit|Numpad)([1-5])$/.exec(c); return m ? VIEW[m[1] - 1] : -1; };
function setCam(i) { camI = i; if (i < 2) { save.cam = i; store(); } camSnap = 1; hint(CAMS[i] + (touch ? '' : ' camera'), touch ? .9 : 1.5); }
function nextCam() { setCam(camI > 1 ? save.cam : 1 - camI); }      // from one of the other views, C brings back the main one you came from
function snd() { save.sound = !Sound.on; Sound.set(save.sound); if (save.sound && !save.vol) setVol(80); store(); sndIcon(); }
function sndIcon() { const b = $('bSnd'), m = !save.sound; b.classList.toggle('mute', m); b.title = m ? 'Unmute (M)' : 'Mute (M)'; b.setAttribute('aria-label', m ? 'Unmute sound' : 'Mute sound'); }
function title() { whoEnd(); introClean(); mode = 'title'; FW = 0; FO.on = 0; setRide(); WS.zo = WS.mo = WS.wide = 0; if (ready) showWaves(); front = true; tl = 4.2; skiState.on = 0; WS.dir = 1; free = 0; resetRider(12, .5); P.vis = 0; setSun(); titleWave(0); SZ = SIZES[save.size]; WS.scale = SZ.k; vp = SZ.vp; white = 0; wet = 0; ts = 1; resetDemo(); bestLine(); goLabel(); show('title'); camSnap = 1; }
const goLabel = () => { $('bGo').textContent = save.mode === 3 ? 'Take off' : save.mode === 2 ? 'Paddle out' : 'Tow in'; };
function closeReplay() { mode = 'over'; show('over'); }
function bestLine() { const b = save.best[save.size + '-' + save.mode]; $('bestL').textContent = 'Best ride, ' + SIZES[save.size].n; $('bestV').textContent = b ? b.toLocaleString('en-US') : 'None yet'; $('bestV').parentNode.classList.toggle('none', !b); }
function seg(id, names, key, fn) { const e = $(id); names.forEach((n, i) => { const b = document.createElement('button'); b.type = 'button'; b.id = id + i; b.textContent = n; b.setAttribute('aria-pressed', save[key] === i); b.onclick = () => { Sound.start(); Sound.click(); save[key] = i; store(); [...e.children].forEach((c, j) => c.setAttribute('aria-pressed', i === j)); fn(i); bestLine(); }; e.append(b); }); }
seg('oSize', SIZES.map(s => s.n), 'size', i => { SZ = SIZES[i]; WS.scale = SZ.k; vp = SZ.vp; resetDemo(); }); seg('oLook', ['Real', 'Spidey-Verse'], 'look', i => { if (i && !save.verse) save.verse = 60; setLook(i); }); for (const e of document.querySelectorAll('.vsr')) e.oninput = () => { setVerse(+e.value); if (mode === 'paused') { document.documentElement.classList.add('peek'); clearTimeout(setVerse.t); setVerse.t = setTimeout(() => document.documentElement.classList.remove('peek'), 1100); } }; seg('oWater', WATER.map(w => w.n), 'water', i => setWater(i)); seg('oLight', LIGHTS.map(l => l.n), 'light', i => { bakeSky(i); if (MS.on) setPrint(i); }); seg('oMode', MODES, 'mode', i => { goLabel(); CT.riv = []; }); seg('oQual', QUAL, 'qual', () => { scale = base = 1; warm = 0; resize(); });
/* ---------- change your character ---------- */
/* They stand on the ledge where the jet ski picks you up, with the wave you are about to ride coming in behind them. */
const CX = { x: 166, z: 160, t0: 10.5, end: 23 };      // where the ledge stands against the wave, and which part of the wave's life you see
const CH = { on: 0, a: 0, av: 0, t: 9, h: 2.4, d: null, sp: new V3() };
const WB = { q: new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(new V3(0, 1, 0), new V3(1, 0, 0), new V3(0, 0, -1))), p: new V3() }, HAND = [[.03, .985, .325, 1], [.09, .80, .335, 0], [.11, .815, .36, 0], [.14, .83, .37, 0]];      // where the free hand rests: on the hip, by the side, loose, thumb hooked high
const poseStand = t => {
  const b = brd(), len = b.len || 1.86, w = b.w || .444, up = b.shape && b.shape !== 'surf' ? .5 : .47, off = .37 + w / 2, br = .010 * Math.sin(t * 2.1), sw = .022 * Math.sin(t * .8), hi = calm ? 0 : sst(.15, .5, CH.t) * sst(1.9, 1.45, CH.t), r = HAND[save.who]; WB.p.set(-.03, up * len + .012, -off);
  const hy = len < 1.4 ? len + .03 : 1.16, hz = len < 1.4 ? -off + .06 : -.37;
  return { hip: [0, .925 + br * .3, .035 + sw], sp: [.02, 1, -.05 - sw], s2: [.05, 1, .03], sh: [.06, 0, -1], look: [1, -.03 + .04 * Math.sin(t * .7), .10 * Math.sin(t * .43) + .06], ft: [[-.02, .09, -.13], [.09, .09, .17]], toe: [[1, 0, -.22], [1, 0, .30]], fu: [0, 1, 0], kp: [1, 0, .06], hd: [[.05, hy + br, hz], [lerp(r[0], .20, hi), lerp(r[1] + br, 1.70, hi), lerp(r[2], .47 + .07 * Math.sin(CH.t * 13), hi)]], ep: [[-.5, -.5, -.9], [lerp(r[3] ? -.35 : -.8, -.1, hi), lerp(-.2, -1, hi), lerp(r[3] ? 1 : .5, .7, hi)]] };
};
function whoPose(dt) {
  CH.t += dt; const L = land.position, sx = L.x + EDGE[0] + 1.9, sz = L.z + EDGE[1] - 1.0, y = Models.landH(EDGE[0] + 1.9, EDGE[1] - 1.0); CH.sp.set(sx, Math.max(y, 1.7) + .02, sz);
  if (!CH.d) { CH.av += (-CH.a * 26 - CH.av * 8.5) * Math.min(dt, .033) * (Math.abs(CH.a) < Math.PI && CH.t < 1.6 ? 1 : 0); CH.av *= Math.exp(-dt * (CH.t < 1.6 ? 0 : 3.5)); CH.a += CH.av * dt; }
  rig.visible = true; rig.scale.z = 1; rig.position.copy(CH.sp); rig.quaternion.setFromAxisAngle(Yw, Math.atan2(-CAMD[1], CAMD[0]) + .20 + CH.a); board.visible = true; const body = poseStand(clock); board.position.copy(WB.p); board.quaternion.copy(WB.q); if (brd().shape === 'skate') board.quaternion.multiply(QB.setFromAxisAngle(up.set(1, 0, 0), Math.PI)); ghostB.position.copy(board.position); ghostB.quaternion.copy(board.quaternion);
  Models.poseRider(rider, { t: clock, up: up.set(0, 1, 0), crouch: .2, turn: 0, stall: 0, tuck: 0, wob: 0, body }); rpos.copy(CH.sp).setY(CH.sp.y + 1); hd.set(1, 0, 0).applyQuaternion(rig.quaternion); rig.updateMatrixWorld(true); U.uRider.value.set(rpos.x, rpos.y, rpos.z, .85);
}
const CAMD = (() => { const x = .62, z = -.78, l = Math.hypot(x, z); return [x / l, z / l]; })();      // from the surfer to the camera: back toward the cliff, so the sea is behind them
function whoCam(dt) {
  const b = brd(), a = innerWidth / innerHeight, tall = a < .9, want = Math.max(2.32, Math.min((b.len || 1.86) + .42, 3.2)); CH.h = camSnap ? want : lerp(CH.h, want, 1 - Math.exp(-dt * 6)); camSnap = 0;
  const H = CH.h / (tall ? .47 : .90), D = 6.4, fx = CAMD[0], fz = CAMD[1], rx = -fz, rz = fx;      // rx, rz: along the picture
  if (CH.zoom) { const [y, h] = CH.zoom; cam.position.set(CH.sp.x + fx * D, CH.sp.y + y + .2, CH.sp.z + fz * D); cam.lookAt(tgt.copy(CH.sp).setY(CH.sp.y + y)); setFov(2 * Math.atan(h / 2 / D) * 57.2958); return; }
  cp.set(CH.sp.x + fx * D, CH.sp.y + 1.22, CH.sp.z + fz * D); const side = tall ? .10 + .55 * Math.max(0, (b.w || .44) - .44) : H * a * .5 * clamp(.36 - .06 * (a - 1.6), .2, .40); tgt.set(CH.sp.x + rx * side, CH.sp.y + (tall ? CH.h * .47 - H * .24 : CH.h * .485), CH.sp.z + rz * side); cam.position.copy(cp); cam.up.set(0, 1, 0); cam.lookAt(tgt); setFov(2 * Math.atan(H / 2 / D) * 57.2958);
}
const STAT = ['Speed', 'Turns', 'Barrel', 'Air'];
function whoUI() {
  const L = Riders.LIST[save.who], bs = Riders.boards(save.who), n = brdI(), b = bs[n], first = L.tab || L.name; $('whoN').textContent = L.name + ', ' + b.n;
  if (!$('wTabs').children.length) Riders.LIST.forEach((q, i) => { const e = document.createElement('button'); e.type = 'button'; e.id = 'wT' + i; e.textContent = q.tab; e.setAttribute('aria-label', q.name); e.onclick = () => { Sound.start(); Sound.click(); pickWho(i); }; $('wTabs').append(e); });
  [...$('wTabs').children].forEach((e, i) => e.setAttribute('aria-pressed', i === save.who)); $('wName').textContent = L.name; $('wLine').textContent = L.from + '. ' + L.line + '.'; $('wPerk').textContent = L.perkT || ''; $('wFan').hidden = !save.who;
  $('wBoards').replaceChildren(...bs.map((q, i) => { const e = document.createElement('button'); e.type = 'button'; e.id = 'wB' + i; e.setAttribute('aria-pressed', i === n); e.innerHTML = Riders.icon(q) + '<b></b><i></i>'; e.children[1].textContent = q.n; e.children[2].textContent = q.ft || ''; e.setAttribute('aria-label', q.n + (q.ft ? ', ' + q.ft.replace("'", ' foot ').replace('"', '') : '')); e.onclick = () => { Sound.start(); Sound.click(); pickBoard(i); $('wB' + i).focus({ preventScroll: true }); }; return e; }));
  $('wStats').replaceChildren(...STAT.map((t, i) => { const e = document.createElement('div'); e.innerHTML = `<dt>${t}</dt><dd role="img" aria-label="${b.s[i]} out of 5">${'<i></i>'.repeat(b.s[i])}${'<s></s>'.repeat(5 - b.s[i])}</dd>`; return e; })); $('bWhoGo').textContent = 'Ride as ' + (save.who ? first : 'The Local');
}
function pickWho(i) { i = (i + Riders.LIST.length) % Riders.LIST.length; if (i !== save.who) { save.who = i; store(); setRider(); CH.t = 0; CH.a = calm ? 0 : -1.5; CH.av = 0; } whoUI(); }
function pickBoard(i) { const n = Riders.boards(save.who).length; i = (i + n) % n; save.bd[save.who] = i; save.duck = 0; store(); setRider(); whoUI(); }
function whoOpen() { if (mode !== 'title') return; CH.on = 1; tl = CX.t0; surge.visible = false; CH.a = CH.av = 0; CH.t = 0; CH.d = null; if (duckB) rig.remove(duckB); whoUI(); show('who'); camSnap = 1; clearTrail(); let k = 0; const warm = () => { if (k < Riders.LIST.length) { Models.warm(Riders.LIST[k++].kit); setTimeout(warm, 30); } }; setTimeout(warm, 60); $('wT' + save.who).focus({ preventScroll: true }); }
/* leaves the ledge. The board goes back under their feet */
function whoEnd() { if (!CH.on) return; CH.on = 0; surge.visible = true; CH.d = null; board.position.set(0, 0, 0); board.quaternion.identity(); ghostB.position.set(0, 0, 0); ghostB.quaternion.identity(); P.vis = 0; setRide(); poseSnap = camSnap = 1; }
function whoClose() { if (!CH.on) return; whoEnd(); show('title'); if (matchMedia('(hover:hover)').matches) $('bWho').focus({ preventScroll: true }); }
function whoKey(e) {
  const c = e.code, x = c === 'ArrowLeft' ? -1 : c === 'ArrowRight' ? 1 : 0, y = c === 'ArrowUp' ? -1 : c === 'ArrowDown' ? 1 : 0;
  if (x || y) { e.preventDefault(); if (e.repeat) return true; Sound.start(); Sound.click(); if (x) { pickWho(save.who + x); $('wT' + save.who).focus({ preventScroll: true }); } else { pickBoard(brdI() + y); $('wB' + brdI()).focus({ preventScroll: true }); } return true; }
  if (c === 'Escape' || c === 'Backspace') { e.preventDefault(); whoClose(); return true; } if (c === 'KeyM') { if (!e.repeat) { Sound.start(); snd(); } return true; } if ((c === 'Enter' || c === 'Space') && !(document.activeElement instanceof HTMLButtonElement)) { e.preventDefault(); if (!e.repeat && ready) begin(); } return true;
}
whoUI();
function keyList() {
  const foil = [['Lean into a carve', 'Left, Right'], ['Lean forward, back to rise', 'Up, Down'], ['Pump for speed', 'Up, Down in rhythm'], ['Propeller', 'Hold Space'], ['Flip in the air', 'Up, Down'], ['Roll in the air', 'Left, Right'], ['Flat spin in the air', 'Space with Left, Right'], ['Look back', 'V'], ['Chase or first person', 'C'], ['All five cameras', '1 to 5'], ['Wider or narrower view', 'Mouse wheel, plus, minus'], ['Less or more Spidey-Verse', 'Comma, period'], ['Photo mode', 'F'], ['Restart', 'R'], ['Sound', 'M'], ['Gamepad', 'Stick, A or right trigger'], ['Replay angle', 'C, or 1 to 5']];
  const surf = [['Pick a side, then carve', 'Left, Right'], ['Tuck for speed', 'Up'], ['Stall into the barrel', 'Down'], ['Jump, or hold to grab', 'Space'], ['Spin in the air', 'Left, Right'], ['Flip in the air', 'Up, Down'], ['Look back', 'V'], ['Chase or first person', 'C'], ['All five cameras', '1 to 5'], ['Wider or narrower view', 'Mouse wheel, plus, minus'], ['Less or more Spidey-Verse', 'Comma, period'], ['Replay angle', 'C, or 1 to 5'], ['Photo mode', 'F'], ['Restart', 'R'], ['Sound', 'M'], ['Gamepad', 'Stick, A, triggers']];
  const tf = [['Lean into a carve', 'Drag left, right'], ['Lean forward, back to rise', 'Drag up, down'], ['Pump for speed', 'Up, down in rhythm'], ['Propeller', 'Hold Boost'], ['Flip in the air', 'Drag up, down'], ['Roll in the air', 'Drag left, right'], ['Flat spin in the air', 'Boost and drag'], ['Replay angle', 'Tap']];
  const ts2 = [['Pick a side, then carve', 'Drag left, right'], ['Speed', 'Hold Tuck'], ['Slow into the barrel', 'Hold Stall'], ['Jump, or hold to grab', 'Jump'], ['Spin in the air', 'Drag left, right'], ['Flip in the air', 'Tuck or Stall'], ['Replay angle', 'Tap']];
  document.documentElement.classList.toggle('sea', !!FW); $('keys').innerHTML = (touch ? FO.on ? tf : ts2 : FO.on ? foil : surf).map(k => `<div><span>${k[0]}</span><b>${k[1]}</b></div>`).join(''); $('bHelp').textContent = 'Foil balance: ' + (save.help ? 'helped' : 'all yours'); $('bInv').textContent = 'Pressing up: ' + (save.rise ? 'leans back' : 'leans forward'); $('balL').textContent = FO.on ? 'Battery' : 'Balance'; $('pJump').lastElementChild.textContent = FO.on ? 'Boost' : 'Jump'; document.documentElement.classList.toggle('learn', save.rides < 4); document.documentElement.classList.toggle('foil', !!FO.on);
}
const on = (id, f) => $(id).addEventListener('click', () => { Sound.start(); Sound.click(); f(); });
$('bDare').textContent = 'Dares: ' + (save.dare ? 'on' : 'off'); on('bDare', () => { save.dare = save.dare ? 0 : 1; store(); $('bDare').textContent = 'Dares: ' + (save.dare ? 'on' : 'off'); DR.cur = null; DR.next = 5; dareShow(); }); on('bHelp', () => { save.help = save.help ? 0 : 1; store(); keyList(); }); on('bInv', () => { save.rise = save.rise ? 0 : 1; store(); keyList(); mix(); }); on('bBook', openBook); on('bBookP', openBook); on('bBookX', closeBook); $('ttl').onclick = () => { if (mode !== 'title') return; clearTimeout(SX.tapT); SX.tapT = setTimeout(() => { SX.tap = 0; }, 1600); if (++SX.tap >= 5) { SX.tap = 0; Sound.start(); pato(); } };
on('bGo', () => ready && begin()); on('bWho', () => ready && whoOpen()); on('bWhoX', whoClose); on('bWhoGo', () => ready && begin()); on('bSkip', () => mode === 'intro' && introEnd(1)); on('bMore', () => { const o = $('title').classList.toggle('more'); $('bMore').textContent = o ? 'Less' : 'More'; $('bMore').setAttribute('aria-expanded', o); }); on('bMoreP', () => { const o = $('pause').classList.toggle('more'); $('bMoreP').textContent = o ? 'Less' : 'More'; $('bMoreP').setAttribute('aria-expanded', o); }); on('bAgain', begin); on('bMenu', title); on('bQuit', title); on('bRestart', begin); on('bResume', resume); on('bPause', pause); on('bCam', nextCam); on('bSnd', () => { snd(); $('bSnd').blur(); if (mode === 'ride' || mode === 'tow' || mode === 'intro') canvas.focus({ preventScroll: true }); }); on('bPhoto', photo); on('bEnd', () => { mode = 'ride'; finish(false, 1); }); on('pDone', endPhoto); on('bWatch', () => { mode = 'replay'; startReplay(true); show('replay'); canvas.focus({ preventScroll: true }); }); on('rAng', () => repAngle()); on('rEnd', closeReplay);
on('bFull', () => { const d = document; if (d.fullscreenElement) d.exitFullscreen(); else { const p = d.documentElement.requestFullscreen && d.documentElement.requestFullscreen(); if (p) p.catch(() => { $('bFull').textContent = 'Full screen is blocked here'; }); else $('bFull').textContent = 'Full screen is blocked here'; } });
function setVol(v) { save.vol = clamp(Math.round(v), 0, 100); store(); $('vol').value = save.vol; $('volV').textContent = save.vol + '%'; Sound.volume(save.vol / 100); } $('vol').oninput = e => { setVol(+e.target.value); if (!save.sound && save.vol) snd(); }; setVol(save.vol);
$('fov').oninput = e => setView(+e.target.value, 1); setView(save.fov, 1);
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
    if (!save.sound) { Sound.set(false); sndIcon(); }
    prg(.08, 'Shaping the wave'); await tick(); U.uVol.value = buildVolume(); prg(.2); await tick(); setWater(save.water); buildScene(); prg(.4, 'Building the headland'); await tick(); resize(); title();
    prg(.45, 'Rolling in the clouds'); await tick(); await bakeSky(save.light, v => prg(.45 + v * .4)); prg(.86, 'Lining up the set'); await tick(); buildTrain(); prg(.9, 'Warming up the ski'); await tick(); try { buildMis(); setLook(save.look); buildSecrets(); buildGates(); await R.compileAsync(scene, cam); } catch (e) {} pass(nrmMat, nrmRT); uniforms(true); pose(.016); ski.visible = rope.visible = true; camera(0, 'title'); showWaves(1); drawScene(main); showWaves(); drawScene(main); await tick();
    ready = true; prg(1); if (R.info.programs.some(p => p.diagnostics && !p.diagnostics.runnable)) throw new Error('shader'); $('load').classList.remove('on'); if (!testing) requestAnimationFrame(t => { last = t; frame(t); });
  } catch (e) { console.error(e); fail('The graphics setup failed on this device. Updating the browser or graphics driver usually fixes it.'); }
})();
window.Nazare = { IN, CH, CX, whoOpen, whoClose, pickWho, pickBoard, get RF() { return RF; }, get rider() { return rider; }, get board() { return board; }, get rig() { return rig; }, introEnd, get rposW() { return rpos; }, setVerse, WL, groundY: (x, z) => groundY(x, z), get camI() { return camI; }, SP, get pcam() { return orbit; }, get scene() { return scene; }, get tv() { return tv; }, set tv(v) { tv = v; }, CT, poseN: n => { for (let i = 0; i < n; i++) pose(1 / 60); }, DR, GT, DARES, placeGate, TN, SIZES, lg: () => log, get save() { return save; }, FO, FC, SF, foilReset, surfAt, towU: () => towT / TOW, rposP: () => rpos.clone().project(cam), get rp() { return rp; }, trk: trick, lookAt: p => { rpos.copy(p); orbit.a = 2.5; orbit.e = .22; orbit.d = 2.9; }, SX, CW, spawnProp, invite, found, pato, begin, secretHop, MS, slipTo, setLook, setPrint, word, caption, mats, view: cam, fw, get FW() { return FW; }, cell, setView, get fwM() { return fwM; }, get tl() { return tl; }, set tl(v) { tl = v; }, get foam() { return foam; }, get mist() { return mist; }, mantaGo, get MA() { return MA; }, NF, U, cam, set dunk(v) { dunk = v; }, get free() { return free; }, get rideT() { return rideT; }, get drops() { return drops; }, get spray() { return spray; }, get water() { return water; }, render, begin, title, letGo, inp, P, WS, get mode() { return mode; }, set cam(v) { camI = v; camSnap = 1; }, get score() { return score; }, get stats() { return stats; }, get prog() { return prog; }, set prog(v) { prog = v; }, light: i => { save.light = i; return bakeSky(i); }, F, get fps() { return fps; }, get rec() { return rec; }, get ready() { return ready; }, finish, wipe, pause, photo, orb(a, e, d) { orbit.a = a; orbit.e = e; orbit.d = d; }, unphoto() { endPhoto(); resume(); } };
})();
