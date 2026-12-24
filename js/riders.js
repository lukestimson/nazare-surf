/* Who you can be, and what they ride. The original surfer rides neutral, so the game plays as it always has.
   The others are a fan tribute: names and a few public facts, generic faces, no logos, and nobody named here is involved with the game. */
const Riders = (() => {
  const T = THREE;
  /* speed, turns, barrel, air: 1 to 5, and 3 is neutral */
  const loc = (n, c) => ({ n, shape: 'surf', len: 1.86, w: .444, nose: 1.55, tail: .20, rk: .16, th: .031, strap: 1, pat: 'classic', c, s: [3, 3, 3, 3] });
  const LIST = [
    { id: 'local', name: 'The Local', tab: 'Local', from: 'Nazaré, Portugal', line: 'Good at everything', kit: { id: 0 }, acc: null, perk: {},
      boards: [
        loc('Red', ['#f4f5f2', '#d9301f', '#d9301f', '#d9301f']), loc('Yellow', ['#f6d23a', '#1a1d20', '#14181c', '#f6d23a']),
        loc('Sea Glass', ['#19a08f', '#f5f5f0', '#f5f5f0', '#19c7b0']), loc('Night', ['#1c2024', '#e9672a', '#e9672a', '#e9672a'])] },
    { id: 'kai', name: 'Kai Lenny', tab: 'Kai', from: 'Maui, Hawaii', line: 'Tow surfing and foils', acc: '#1fb6ea', perk: { foil: 1.3 }, perkT: 'Foil battery lasts longer',
      kit: { id: 1, a: '#14181e', b: '#1477b8', s: '#c48f68', h: '#f2f5f6', c: '#1fb6ea' },
      boards: [
        { n: 'Jaws Tow', ft: '5\'10"', shape: 'surf', len: 1.78, w: .43, nose: 1.7, tail: .30, rk: .16, th: .030, strap: 1, pat: 'dart', c: ['#f3f5f4', '#1477b8', '#0e1318', '#1fb6ea'], s: [5, 3, 3, 3] },
        { n: 'Air Tow', ft: '5\'6"', shape: 'surf', len: 1.68, w: .46, nose: 1.4, tail: .46, rk: .19, th: .028, strap: 1, pat: 'split', c: ['#12c2c9', '#0f2b46', '#f7f7f2', '#12c2c9'], s: [3, 4, 2, 5] },
        { n: 'Downwinder', ft: '7\'2"', shape: 'surf', len: 2.18, w: .45, nose: 1.15, tail: .34, rk: .11, th: .044, strap: 1, pat: 'fade', c: ['#f5a623', '#e2472b', '#1a1d20', '#f5a623'], s: [4, 2, 4, 3] }] },
    { id: 'john', name: 'John John Florence', tab: 'John John', from: 'Oahu, Hawaii', line: 'Three world titles', acc: '#c9b78e', perk: { hold: 1.15 }, perkT: 'Steadier in the barrel',
      kit: { id: 2, a: '#1a2026', b: '#3d4a45', s: '#dba683', h: '#cfa674', c: '#c9b78e' },
      boards: [
        { n: 'Pipe Pin', ft: '6\'8"', shape: 'surf', len: 2.03, w: .46, nose: 1.9, tail: .07, rk: .17, th: .031, pat: 'pin', c: ['#f7f4ea', '#f7f4ea', '#2d5a4c', '#2d5a4c'], s: [3, 3, 5, 2] },
        { n: 'Title Board', ft: '6\'0"', shape: 'surf', len: 1.83, w: .47, nose: 1.75, tail: .44, rk: .16, th: .029, pat: 'clean', c: ['#fbfbf8', '#fbfbf8', '#c0392b', '#c0392b'], s: [2, 5, 3, 4] },
        { n: 'Big Day Gun', ft: '9\'6"', shape: 'surf', len: 2.90, w: .52, nose: 2.1, tail: .04, rk: .20, th: .042, pat: 'band2', c: ['#c8362b', '#f3e9cf', '#20262b', '#c8362b'], s: [5, 1, 4, 2] }] },
    { id: 'danny', name: 'Danny Duncan', tab: 'Danny', from: 'Englewood, Florida', line: 'YouTube and skateboards', acc: '#ffd23f', perk: { spin: 1.22 }, perkT: 'Spins faster in the air',
      kit: { id: 3, a: '#e0ad8b', b: '#2b3f63', s: '#e0ad8b', h: '#b8322a', c: '#f2efe6', h2: '#4a3020' },
      boards: [
        { n: 'Skate Deck', ft: '3\'10"', shape: 'skate', len: 1.17, w: .29, c: ['#17181a', '#ff5a36', '#ffd23f', '#ffd23f'], s: [2, 5, 1, 5] },
        { n: 'Soft Top', ft: '8\'0"', shape: 'surf', len: 2.44, w: .57, nose: .75, tail: .60, rk: .10, th: .050, pat: 'stripes', c: ['#3cc3f0', '#ffd23f', '#ffffff', '#3cc3f0'], s: [3, 2, 5, 2] },
        { n: 'Front Door', ft: '6\'8"', shape: 'door', len: 2.03, w: .72, c: ['#a8321f', '#7d2114', '#d8a83c', '#a8321f'], s: [4, 1, 4, 3] }] }];
  const GOLD = { n: 'Gold', c: ['#f2b632', '#fff0b8', '#7a4d08', '#f2b632'], gold: 1 };

  /* half width of a surfboard along its length, 0 at the tail and 1 at the nose */
  const outline = (b, t) => { const tp = .47; if (t < tp) { const u = t / tp; return b.w / 2 * (b.tail + (1 - b.tail) * Math.pow(Math.sin(Math.PI / 2 * Math.pow(u, b.tail < .2 ? .80 : .72)), b.tail < .2 ? .92 : 1)); } const u = (t - tp) / (1 - tp); return b.w / 2 * Math.pow(Math.max(0, 1 - Math.pow(u, 1.25 + b.nose * .42)), .50 + .24 * Math.max(0, b.nose - .6)); };
  const pats = {
    classic: (t, l, top, a, b, c) => { const e = Math.abs(l); if (!top) return b; return t < .23 && e < .78 ? (Math.floor(t * 150) & 1 && e < .70 ? [.012, .012, .014] : [.03, .031, .034]) : e < .05 || t > .735 + .03 * e && t < .785 + .03 * e || t > .797 + .03 * e && t < .804 + .03 * e ? c : e > .965 ? b : a; },
    dart: (t, l, top, a, b, c) => top ? (Math.abs(l) < .13 || t > .60 + .36 * Math.abs(l) && t < .72 + .36 * Math.abs(l) ? b : t < .40 && Math.abs(l) < .78 ? c : a) : t > .72 - .3 * Math.abs(l) ? b : a,
    split: (t, l, top, a, b, c) => top ? (t < .42 && Math.abs(l) < .80 ? [.02, .022, .025] : Math.abs(t - .52 - l * .16) < .018 ? c : t > .52 + l * .16 ? a : b) : Math.abs(t - .52 - l * .16) < .018 ? c : t > .52 + l * .16 ? b : a,
    fade: (t, l, top, a, b, c) => { if (top && t > .24 && t < .70 && Math.abs(l) < .66) return [.03, .032, .035]; const k = Math.max(0, Math.min(1, (t - .15) / .75)); return a.map((v, i) => v + (b[i] - v) * k); },
    pin: (t, l, top, a, b, c) => { const e = Math.abs(l); return e > .80 && e < .92 && t > .05 && t < .97 || Math.abs(l) < .05 && top ? c : t > .80 && top && Math.abs(t - .80 - .1 * e) < .012 ? c : a; },
    gold: (t, l, top, a, b, c) => { const e = Math.abs(l); return top && t < .20 && e < .74 ? [.05, .035, .01] : e < .035 || e > .82 && e < .88 && t > .05 && t < .96 ? c : t > .70 && t < .74 || Math.abs(t - .757) < .005 ? b : a; },
    clean: (t, l, top, a, b, c) => top && t < .20 && Math.abs(l) < .72 ? [.05, .053, .056] : Math.abs(l) < .045 && top ? [.42, .33, .20] : t > .70 && t < .735 ? c : t > .745 && t < .757 ? [.03, .03, .035] : a,
    band2: (t, l, top, a, b, c) => Math.abs(l) < .05 ? c : t > .30 && t < .68 ? (t > .315 && t < .665 ? b : c) : a,
    stripes: (t, l, top, a, b, c) => !top ? c : Math.abs(Math.abs(l) - .55) < .15 ? b : Math.abs(l) < .14 ? c : a };
  const { merge, at, paint, col } = Models, bx = (w, h, d, c, x, y, z) => at(paint(new T.BoxGeometry(w, h, d), c), x, y, z), cyl = (r, h, c, x, y, z, rx, s = 16) => at(paint(new T.CylinderGeometry(r, r, h, s), c), x, y, z, rx, 0, 0);
  const strap = x => at(paint(new T.TorusGeometry(.085, .016, 6, 16, Math.PI), '#17191c'), x, .075, 0, 0, Math.PI / 2 - .2, 0);
  function loft(NL, sec, colr) {      // rings of points along x, flat ends closed
    const P = [], C = [], I = []; let NW = 0; const B = []; for (let i = 0; i <= NL; i++) { const r = sec(i / NL); NW = r.length; for (const p of r) { P.push(p[0], p[1], p[2]); C.push(...colr(i / NL, p[3], p[4])); B.push(i / NL, p[3], p[5] ?? (p[4] ? 1 : -1), 1); } } for (let i = 0; i < NL; i++) for (let k = 0; k < NW; k++) { const p = i * NW + k, q = i * NW + (k + 1) % NW; I.push(p, p + NW, q, q, p + NW, q + NW); } for (const [o, f] of [[0, 1], [NL * NW, 0]]) for (let k = 1; k < NW - 1; k++) f ? I.push(o, o + k, o + k + 1) : I.push(o, o + k + 1, o + k);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); g.setAttribute('buv', new T.Float32BufferAttribute(B, 4)); return g;
  }
  /* join the parts, and keep the print coordinates of the first one */
  function join(bits) { const b = bits[0].toNonIndexed().attributes.buv.array, g = merge(bits), a = new Float32Array(g.attributes.position.count * 4); a.set(b); g.setAttribute('buv', new T.BufferAttribute(a, 4)); return g; }
  /* the graphics, drawn once at 2 mm to the dot: deck in one half, bottom in the other */
  function print(b) {
    const W = 1024, H = 128, D = new Uint8Array(W * H * 8), c = b.c.map(col), f = b.shape === 'skate' ? deck : (t, l, top) => pats[b.pat](t, l, top, c[0], c[1], c[2]), s = v => Math.round(255 * Math.min(1, v < .0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - .055)); let o = 0;
    for (let k = 0; k < 2; k++) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = f((i + .5) / W, (j + .5) / H * 2 - 1, k === 1, c); D[o++] = s(q[0]); D[o++] = s(q[1]); D[o++] = s(q[2]); D[o++] = 255; }
    const t = new T.DataTexture(D, W, H * 2); t.colorSpace = T.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
  }
  const deck = (t, l, top, c) => { if (top) return Math.abs(t - .5) < .010 ? c[2] : [.018, .019, .021]; if (Math.abs(l) > .975) return [.48, .30, .15]; const u = t * 1.17, v = l * .145, r = Math.hypot(u - .585, v), k = Math.floor((u * 1.0 + v * .8) * 13) & 1; return r < .118 ? (r > .104 ? [.02, .02, .025] : Math.abs(v - .012 * Math.sin(u * 60)) < .006 || v > .02 && Math.hypot(u - .585, v - .02) < .052 ? c[1] : [.86, .83, .74]) : k ? c[1] : c[2]; };
  function surf(b) {
    const [a, c, d] = b.c.map(col), NW = 40, cy = .079 - b.th, sg = Math.sign, pw = Math.pow, rk = t => b.rk * pw(Math.max(0, t - .52) / .48, 2.2) + .04 * pw(Math.max(0, .28 - t) / .28, 2), pat = pats[b.pat];
    const g = loft(96, t => { const w = Math.max(.003, outline(b, t)), th = b.th * pw(Math.max(.02, Math.sin(Math.PI * Math.min(.985, t * .93 + .055))), .42), r = []; for (let k = 0; k < NW; k++) { const an = k / NW * 2 * Math.PI, cz = Math.cos(an), sy = Math.sin(an), l = sg(cz) * pw(Math.abs(cz), .72); r.push([(t - .47) * b.len, cy + rk(t) + sg(sy) * pw(Math.abs(sy), .8) * th, l * w, l, sy > .02, sy]); } return r; }, (t, l, top) => pat(t, l, top, a, c, d));
    const fin = (x, z, s) => at(paint(new T.ConeGeometry(.06 * s, .14 * s, 4), '#101418'), x, cy - b.th - .055 * s, z, Math.PI, 0, .35, [1, 1, .14]), bk = -.47 * b.len, bits = [g, fin(bk + .16, 0, b.len > 2.3 ? 1.35 : 1)]; if (b.len < 2.6) for (const s of [1, -1]) bits.push(fin(bk + .30, s * b.w * .28, .92)); if (b.strap) bits.push(strap(.36), strap(-.42)); return join(bits);
  }
  function skate(b) {      // an oversized popsicle: grip on top, paint underneath, wheels that have never been so wet
    const [a, c, d] = b.c.map(col), L = b.len, w0 = b.w / 2, y0 = .066, kick = x => .085 * Math.pow(Math.max(0, Math.abs(x) - .40) / .185, 1.5), g = loft(60, t => { const x = (t - .5) * L, e = Math.max(0, Math.abs(x) - (L / 2 - w0)) / w0, w = w0 * Math.sqrt(Math.max(.0004, 1 - e * e)), y = y0 + kick(x), r = []; for (const [l, yy, top] of [[1, .004, 1], [.96, .011, 1], [.5, .007, 1], [0, .005, 1], [-.5, .007, 1], [-.96, .011, 1], [-1, .004, 1], [-1, -.004, 0], [-.9, -.010, 0], [-.4, -.012, 0], [.4, -.012, 0], [.9, -.010, 0], [1, -.004, 0]]) r.push([x, y + yy, l * w, l, top]); return r; }, (t, l, top) => { if (top) return Math.abs(t - .5) < .012 ? d : [.018, .019, .021]; const k = Math.floor((t * 7 + l * .5) % 2); return Math.abs(l) > .97 ? [.48, .30, .15] : k ? c : d; });
    const bits = [g]; for (const x of [-.36, .36]) { bits.push(bx(.10, .012, .075, '#8d9296', x, .046, 0), bx(.05, .034, .05, '#8d9296', x, .026, 0), cyl(.011, .20, '#8d9296', x, .010, 0, Math.PI / 2, 8)); for (const s of [1, -1]) bits.push(cyl(.034, .038, '#f3efe2', x, .008, s * .102, Math.PI / 2), cyl(.013, .040, '#1a1b1d', x, .008, s * .102, Math.PI / 2, 10)); } return join(bits);
  }
  function door(b) {      // six panels, three hinges, one brass knob
    const [a, c, d] = b.c, L = b.len, w = b.w, y = .054, bits = [bx(L, .042, w, a, 0, y, 0)]; for (const s of [1, -1]) for (const [x, l] of [[-.66, .46], [-.06, .58], [.60, .50]]) { bits.push(bx(l, .006, w * .33, c, x, y + .021, s * w * .22), bx(l - .06, .008, w * .33 - .06, a, x, y + .023, s * w * .22), bx(l, .006, w * .33, c, x, y - .021, s * w * .22), bx(l - .06, .008, w * .33 - .06, a, x, y - .023, s * w * .22)); } for (const x of [-.78, 0, .78]) bits.push(bx(.10, .046, .012, '#9b8450', x, y, -w / 2 - .004)); const k = paint(new T.SphereGeometry(.030, 14, 10), d); bits.push(at(k, -.04, y + .066, w * .40), cyl(.026, .006, d, -.04, y + .024, w * .40, 0), cyl(.010, .04, d, -.04, y + .045, w * .40, 0, 10)); return merge(bits);
  }
  const boards = i => LIST[i].boards.concat(LIST.gold ? [Object.assign({}, LIST[i].boards[0], GOLD, { pat: LIST[i].boards[0].pat && 'gold' })] : []);
  const cache = {}, prints = {};
  /* geometry for a board. The original four keep the original shape */
  function geo(who, i) { const b = boards(who)[i], k = who + '-' + i; return cache[k] || (cache[k] = !b.shape ? null : b.shape === 'skate' ? skate(b) : b.shape === 'door' ? door(b) : surf(b)); }
  function tex(who, i) { const b = boards(who)[i], k = who + '-' + i + (b.gold ? 'g' : ''); return !b.shape || b.shape === 'door' ? null : prints[k] || (prints[k] = print(b)); }
  /* a small drawing of the outline for the menu */
  function icon(b) { const L = 58, W = 58 / 2.2, k = L / 2.95, w = (b.len || 1.86) * k, x0 = (60 - w) / 2; let d = ''; if (b.shape === 'door') d = `M${x0} ${13 - b.w * k / 2}h${w}v${b.w * k}h${-w}z`; else if (b.shape === 'skate') d = `M${x0 + 3} ${13 - b.w * k / 2}h${w - 6}a3 3 0 0 1 0 ${b.w * k}h${6 - w}a3 3 0 0 1 0 ${-b.w * k}z`; else { const q = b.shape ? b : { w: .44, tail: .2, nose: 1.4 }, up = [], dn = []; for (let i = 0; i <= 24; i++) { const t = i / 24, h = outline(q, t) * k * 1.15; up.push(`${(x0 + t * w).toFixed(1)} ${(13 - h).toFixed(1)}`); dn.unshift(`${(x0 + t * w).toFixed(1)} ${(13 + h).toFixed(1)}`); } d = 'M' + up.concat(dn).join('L') + 'z'; } return `<svg viewBox="0 0 60 26" aria-hidden="true"><path d="${d}" fill="${b.c[0]}" stroke="${b.c[1] === b.c[0] ? b.c[2] : b.c[1]}" stroke-width="1.6"/></svg>`; }
  /* what the numbers do to the ride */
  function feel(who, i) { const b = boards(who)[i], s = b.s, p = LIST[who].perk; return { v: 1 + (s[0] - 3) * .045, t: 1 + (s[1] - 3) * .065, h: (1 + (s[2] - 3) * .15) * (p.hold || 1), a: 1 + (s[3] - 3) * .055, sp: (1 + (s[3] - 3) * .05) * (p.spin || 1), foil: p.foil || 1 }; }
  return { LIST, boards, geo, tex, icon, feel };
})();
