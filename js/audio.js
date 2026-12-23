/* All sound is synthesised: roar, wind, board hiss, ski engine, crowd, and chimes for tricks. */
const Sound = (() => {
  let ac, out, N = {}, on = true;
  const buf = (sec, f) => { const b = ac.createBuffer(2, ac.sampleRate * sec, ac.sampleRate); for (let c = 0; c < 2; c++) f(b.getChannelData(c)); return b; };
  function loop(b, type, freq, q) { const s = ac.createBufferSource(); s.buffer = b; s.loop = true; const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = ac.createGain(); g.gain.value = 0; s.connect(f).connect(g).connect(out); s.start(0, Math.random() * 2); return { s, f, g }; }
  function start() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    const cp = ac.createDynamicsCompressor(); cp.threshold.value = -16; cp.ratio.value = 5; out = ac.createGain(); out.gain.value = on ? .8 : 0; N.lp = ac.createBiquadFilter(); N.lp.type = 'lowpass'; N.lp.frequency.value = 20000; N.lp.Q.value = .4; out.connect(N.lp).connect(cp).connect(ac.destination);
    bus = ac.createGain(); bus.gain.value = mus ? .62 : 0; bus.connect(out);
    const white = buf(3, d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
    const brown = buf(5, d => { let l = 0; for (let i = 0; i < d.length; i++) { l = (l + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.4; } const n = 4000; for (let i = 0; i < n; i++) d[i] = d[i] * i / n + d[d.length - n + i] * (1 - i / n); });
    N.white = white; N.brown = brown;
    N.roar = loop(brown, 'lowpass', 300, .3); N.rumble = loop(brown, 'lowpass', 85, .8); N.crash = loop(white, 'bandpass', 900, .35); N.wind = loop(white, 'bandpass', 520, .8); N.hiss = loop(white, 'highpass', 3200, .4);
    const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = 95; o2.frequency.value = 48; f.type = 'lowpass'; f.frequency.value = 700; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g).connect(out); o.start(); o2.start(); N.ski = { o, o2, g };
  }
  const to = (p, v, t = .12) => { if (ac && isFinite(v)) p.setTargetAtTime(v, ac.currentTime, t); };
  function update(m) {
    if (!ac) return; lev += (Math.min(1, m.live * (.28 + .09 * (m.combo || 1)) + .25 * (m.speed > 24 ? 1 : 0)) - lev) * .02; if (bus && mus) to(bus.gain, m.live > 0 ? .62 : .10, .2); const c = m.close, tb = m.tube; to(N.lp.frequency, m.under ? 420 : 20000, m.under ? .05 : .09);
    to(N.roar.g.gain, m.live * (.30 + .75 * c)); to(N.roar.f.frequency, (240 + 900 * c) * (1 - .45 * tb)); to(N.rumble.g.gain, m.live * (.35 + 1.1 * c)); to(N.crash.g.gain, m.live * (.02 + .13 * c * c)); to(N.crash.f.frequency, 700 + 500 * c - 300 * tb);
    to(N.wind.g.gain, m.live * (.11 * Math.min(1.5, m.speed / 22) * Math.min(1.2, .4 + .6 * m.gale) + .10 * Math.max(0, m.gale - 1)) * (1 - .6 * tb)); to(N.wind.f.frequency, 360 + 26 * m.speed); to(N.hiss.g.gain, m.live * (.012 + .085 * m.carve) * m.wet, .05);
    to(N.ski.g.gain, m.ski * .06); to(N.ski.o.frequency, 80 + 45 * m.ski); to(N.ski.o2.frequency, 41 + 22 * m.ski);
  }
  function note(f, t, d, v, type = 'triangle') { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .05); }
  function glide(a, b, d, v, w = 0, type = 'sine') { if (!ac) return; const t = ac.currentTime + w, o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + d); f.type = 'lowpass'; f.frequency.value = 2600; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.25, d * .3)); g.gain.linearRampToValueAtTime(0, t + d); o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + d + .05); }
  function burst(fq, d, v, type = 'lowpass', b = 'brown') { if (!ac) return; const s = ac.createBufferSource(); s.buffer = N[b]; s.loop = true; const f = ac.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(fq, ac.currentTime); f.frequency.exponentialRampToValueAtTime(Math.max(60, fq * .25), ac.currentTime + d); const g = ac.createGain(); g.gain.setValueAtTime(v, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + d); s.connect(f).connect(g).connect(out); s.start(0, Math.random() * 2); s.stop(ac.currentTime + d); }
  /* Misprint's soundtrack is generated as you play: swung drums, a sub line and clipped chords in a minor mode, original and never
     quite the same twice. It opens up with speed and combo and goes under water with you. */
  const BPM = 96, S16 = 60 / BPM / 4; let mus = 0, bus = null, nx = 0, st16 = 0, bar = 0, lev = .5, lastK = -9, tid = 0; const ROOT = [0, 0, -4, 3, 5, -2], hz = n => 48.999 * Math.pow(2, n / 12);
  let prog = [0, -4, 3, -2], line = [];
  const rewrite = () => { const r = () => ROOT[Math.random() * ROOT.length | 0]; prog = [0, r(), r(), Math.random() < .5 ? -2 : 5]; line = Array.from({ length: 16 }, (_, i) => i === 0 ? 0 : Math.random() < [.1, .16, .42, .25][i % 4] ? [0, 7, 10, 12, 3][Math.random() * 5 | 0] : null); }; rewrite();
  function hit(type, f0, f1, d, v, t, noise) { const g = ac.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); g.connect(bus); if (noise) { const s = ac.createBufferSource(); s.buffer = N.white; s.loop = true; const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = f0; f.Q.value = f1; s.connect(f).connect(g); s.start(t, Math.random() * 2); s.stop(t + d + .02); } else { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + Math.min(d, .11)); o.connect(g); o.start(t); o.stop(t + d + .02); } }
  function chord(root, t, d, v) { const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'lowpass'; f.Q.value = 5; f.frequency.setValueAtTime(700 + 2600 * lev, t); f.frequency.exponentialRampToValueAtTime(300, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); f.connect(g).connect(bus); for (const n of [0, 3, 7, 10, 14]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(root + n + 24); o.detune.value = (Math.random() - .5) * 22; o.connect(f); o.start(t); o.stop(t + d + .02); } }
  function seq() {
    if (!mus || !ac) return; if (nx < ac.currentTime - .3) nx = ac.currentTime + .05; while (nx < ac.currentTime + .16) { const i = st16 % 16, t = nx + (i % 2 ? S16 * .30 : 0), r = prog[bar % 4]; if (i === 0 || i === 10 || i === 7 && bar % 2 || i === 3 && lev > .7) { hit('sine', 150, 42, .30, .85, t); lastK = t; } if (i === 4 || i === 12) { hit('bandpass', 1900, .7, .17, .42, t, 1); hit('triangle', 230, 150, .10, .30, t); } if (i % 2 === 0 || lev > .55 && Math.random() < .5) hit('highpass', 8200, .5, i % 4 === 2 ? .11 : .035, .07 + .07 * lev, t, 1);
      if (line[i] != null) { const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = 'square'; o.frequency.value = hz(r + line[i]); f.type = 'lowpass'; f.frequency.value = 240 + 380 * lev; g.gain.setValueAtTime(.30, t); g.gain.exponentialRampToValueAtTime(.001, t + S16 * 2.4); o.connect(f).connect(g).connect(bus); o.start(t); o.stop(t + S16 * 2.6); }
      if (lev > .35 && (i === 2 || i === 11 && bar % 2)) chord(r, t, .26 + .2 * lev, .035 + .035 * lev); if (lev > .75 && i % 4 === 2) note(hz(r + 36 + [0, 3, 7, 10][st16 / 4 % 4 | 0]), t, .16, .03, 'square'); st16++; nx += S16; if (st16 % 16 === 0) { bar++; if (bar % 8 === 0) rewrite(); } }
  }
  function style(v) { mus = v; if (tid) clearInterval(tid); tid = v ? setInterval(seq, 40) : 0; if (bus) to(bus.gain, v ? .62 : 0, .2); }
  const SC = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
  return {
    start, update, style, beat() { if (!mus || !ac) return Math.max(0, 1 - (performance.now() / 1000 % (60 / BPM)) * 4); const d = ac.currentTime - lastK; return d < 0 || d > .3 ? 0 : 1 - d / .3; },
    chime(big) { if (!ac) return; const t = ac.currentTime; (big ? [0, 4, 7, 11, 14, 19] : [7, 14]).forEach((n, i) => { note(hz(n + 36), t + i * .085, .9, .07, 'sine'); note(hz(n + 48), t + i * .085, .4, .02); }); },
    gate(n = 1) { if (!ac) return; const t = ac.currentTime, k = [0, 2, 4, 7, 9, 12, 14, 16][Math.min(7, n - 1)]; note(hz(k + 36), t, .35, .09, 'triangle'); note(hz(k + 43), t + .07, .5, .07, 'sine'); },
    squeak() { glide(520, 1500, .13, .16, 0, 'square'); glide(1450, 620, .22, .13, .15, 'square'); }, horn() { for (const f of [311, 392]) { glide(f, f, .16, .07, 0, 'sawtooth'); glide(f, f * .98, .5, .08, .22, 'sawtooth'); } }, boom(v = 1) { burst(150, 1.3, 1.6 * v); burst(1400, 1.1, .5 * v, 'bandpass', 'white'); }, blub() { for (let i = 0; i < 9; i++) glide(300 + Math.random() * 500, 900 + Math.random() * 700, .07, .05, i * .06 + Math.random() * .04); },
    song() { glide(190, 330, 1.5, .15, 0); glide(330, 236, 1.1, .13, 1.5); glide(236, 470, .8, .09, 2.7); glide(95, 165, 1.5, .10, 0); },
    slip() { if (!ac) return; const t = ac.currentTime; for (let i = 0; i < 9; i++) hit('square', 1400 - i * 120 + Math.random() * 400, 90, .05, .12, t + i * .035); burst(5200, .9, .5, 'bandpass', 'white'); burst(240, 1.1, 1.3); nx = t + .34; st16 = 0; rewrite(); },
    glitch(k = .5) { if (!ac || !mus) return; const t = ac.currentTime; for (let i = 0; i < 3 + k * 4; i++) hit('square', 200 + Math.random() * 2600, 80 + Math.random() * 500, .022, .05, t + i * .026); }, blip() { if (!ac || !mus) return; const t = ac.currentTime; for (let i = 0; i < 4; i++) note(1800 - i * 330, t + i * .03, .03, .035, 'square'); },
    trick(n) { if (!ac) return; const t = ac.currentTime, i = Math.min(n, 7), f = k => 329.6 * Math.pow(2, SC[Math.min(9, k)] / 12); note(f(i), t, .5, .13); note(f(i + 2), t + .07, .7, .11); },
    click() { if (ac) note(520, ac.currentTime, .09, .08); },
    jump() { burst(1800, .35, .25, 'highpass', 'white'); }, land() { burst(900, .5, 1.1); burst(2600, .4, .18, 'bandpass', 'white'); },
    wipe() { burst(2400, 3.2, 2.6); burst(500, 2.4, 2.4); },
    cheer(v = 1) { if (!ac) return; const t = ac.currentTime; for (const [fr, q, a] of [[820, 3, .5], [1250, 4, .35], [2300, 5, .14]]) { const s = ac.createBufferSource(); s.buffer = N.white; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = fr; f.Q.value = q; f.frequency.linearRampToValueAtTime(fr * 1.2, t + .8); f.frequency.linearRampToValueAtTime(fr * .85, t + 3); const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * v * .55, t + .5); g.gain.exponentialRampToValueAtTime(.001, t + 3.2); s.connect(f).connect(g).connect(out); s.start(0, Math.random()); s.stop(t + 3.3); } },
    shutter() { burst(5200, .06, .35, 'highpass', 'white'); },
    set(v) { on = v; if (ac) to(out.gain, v ? .8 : 0, .05); }, get on() { return on; }
  };
})();
