/* All sound is synthesised: roar, wind, board hiss, ski engine, crowd, and chimes for tricks. */
const Sound = (() => {
  let ac, out, N = {}, on = true;
  const buf = (sec, f) => { const b = ac.createBuffer(2, ac.sampleRate * sec, ac.sampleRate); for (let c = 0; c < 2; c++) f(b.getChannelData(c)); return b; };
  function loop(b, type, freq, q) { const s = ac.createBufferSource(); s.buffer = b; s.loop = true; const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = ac.createGain(); g.gain.value = 0; s.connect(f).connect(g).connect(out); s.start(0, Math.random() * 2); return { s, f, g }; }
  function start() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    const cp = ac.createDynamicsCompressor(); cp.threshold.value = -16; cp.ratio.value = 5; out = ac.createGain(); out.gain.value = on ? .8 : 0; N.lp = ac.createBiquadFilter(); N.lp.type = 'lowpass'; N.lp.frequency.value = 20000; N.lp.Q.value = .4; out.connect(N.lp).connect(cp).connect(ac.destination);
    const white = buf(3, d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
    const brown = buf(5, d => { let l = 0; for (let i = 0; i < d.length; i++) { l = (l + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.4; } const n = 4000; for (let i = 0; i < n; i++) d[i] = d[i] * i / n + d[d.length - n + i] * (1 - i / n); });
    N.white = white; N.brown = brown;
    N.roar = loop(brown, 'lowpass', 300, .3); N.rumble = loop(brown, 'lowpass', 85, .8); N.crash = loop(white, 'bandpass', 900, .35); N.wind = loop(white, 'bandpass', 520, .8); N.hiss = loop(white, 'highpass', 3200, .4);
    const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = 95; o2.frequency.value = 48; f.type = 'lowpass'; f.frequency.value = 700; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g).connect(out); o.start(); o2.start(); N.ski = { o, o2, g };
  }
  const to = (p, v, t = .12) => { if (ac && isFinite(v)) p.setTargetAtTime(v, ac.currentTime, t); };
  function update(m) {
    if (!ac) return; const c = m.close, tb = m.tube; to(N.lp.frequency, m.under ? 420 : 20000, m.under ? .05 : .09);
    to(N.roar.g.gain, m.live * (.30 + .75 * c)); to(N.roar.f.frequency, (240 + 900 * c) * (1 - .45 * tb)); to(N.rumble.g.gain, m.live * (.35 + 1.1 * c)); to(N.crash.g.gain, m.live * (.02 + .13 * c * c)); to(N.crash.f.frequency, 700 + 500 * c - 300 * tb);
    to(N.wind.g.gain, m.live * (.11 * Math.min(1.5, m.speed / 22) * Math.min(1.2, .4 + .6 * m.gale) + .10 * Math.max(0, m.gale - 1)) * (1 - .6 * tb)); to(N.wind.f.frequency, 360 + 26 * m.speed); to(N.hiss.g.gain, m.live * (.012 + .085 * m.carve) * m.wet, .05);
    to(N.ski.g.gain, m.ski * .06); to(N.ski.o.frequency, 80 + 45 * m.ski); to(N.ski.o2.frequency, 41 + 22 * m.ski);
  }
  function note(f, t, d, v, type = 'triangle') { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .05); }
  function burst(fq, d, v, type = 'lowpass', b = 'brown') { if (!ac) return; const s = ac.createBufferSource(); s.buffer = N[b]; s.loop = true; const f = ac.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(fq, ac.currentTime); f.frequency.exponentialRampToValueAtTime(Math.max(60, fq * .25), ac.currentTime + d); const g = ac.createGain(); g.gain.setValueAtTime(v, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + d); s.connect(f).connect(g).connect(out); s.start(0, Math.random() * 2); s.stop(ac.currentTime + d); }
  const SC = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
  return {
    start, update,
    trick(n) { if (!ac) return; const t = ac.currentTime, i = Math.min(n, 7), f = k => 329.6 * Math.pow(2, SC[Math.min(9, k)] / 12); note(f(i), t, .5, .13); note(f(i + 2), t + .07, .7, .11); },
    click() { if (ac) note(520, ac.currentTime, .09, .08); },
    jump() { burst(1800, .35, .25, 'highpass', 'white'); }, land() { burst(900, .5, 1.1); burst(2600, .4, .18, 'bandpass', 'white'); },
    wipe() { burst(2400, 3.2, 2.6); burst(500, 2.4, 2.4); },
    cheer(v = 1) { if (!ac) return; const t = ac.currentTime; for (const [fr, q, a] of [[820, 3, .5], [1250, 4, .35], [2300, 5, .14]]) { const s = ac.createBufferSource(); s.buffer = N.white; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = fr; f.Q.value = q; f.frequency.linearRampToValueAtTime(fr * 1.2, t + .8); f.frequency.linearRampToValueAtTime(fr * .85, t + 3); const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * v * .55, t + .5); g.gain.exponentialRampToValueAtTime(.001, t + 3.2); s.connect(f).connect(g).connect(out); s.start(0, Math.random()); s.stop(t + 3.3); } },
    shutter() { burst(5200, .06, .35, 'highpass', 'white'); },
    set(v) { on = v; if (ac) to(out.gain, v ? .8 : 0, .05); }, get on() { return on; }
  };
})();
