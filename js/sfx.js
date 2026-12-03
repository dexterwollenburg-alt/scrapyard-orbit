// Scrapyard Orbit - retro synth sound, all made in code with Web Audio (no sound files).
// Sfx.play(name) for one-shot effects, Sfx.tick(dt, state) every frame for the space hum, drone chatter
// and the crew working inside the station. Settings (on, effects volume, ambience volume) live in localStorage.
const Sfx = (() => {
  const KEY = 'scrapyardOrbit.sound';
  let pref = { on: true, vol: 0.7, amb: 0.5 };
  try { Object.assign(pref, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (_) { }
  const savePref = () => { try { localStorage.setItem(KEY, JSON.stringify(pref)); } catch (_) { } };

  let ac = null, master, fxBus, ambBus, noiseBuf, hum = null;
  const R = Math.random, now = () => ac.currentTime;

  function unlock() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ac = new AC();
      master = ac.createGain(); master.connect(ac.destination);
      // a gentle limiter so a pile of sounds at once never clips
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.connect(master);
      fxBus = ac.createGain(); fxBus.connect(comp);
      ambBus = ac.createGain(); ambBus.connect(comp);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1;
      apply();
    }
    if (ac.state === 'suspended') ac.resume();
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach(e => window.addEventListener(e, unlock, { capture: true, passive: true }));
  function apply() {
    if (!ac) return;
    master.gain.value = pref.on ? 1 : 0;
    fxBus.gain.value = pref.vol * 0.9;
    ambBus.gain.value = pref.amb * 0.8;
  }

  // ---------- building blocks ----------
  // one oscillator with a pitch sweep and a quick attack / exponential decay
  function tone(type, f0, f1, dur, vol, at = 0, bus = fxBus, attack = 0.004) {
    const t = now() + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.02);
  }
  // filtered white noise with a filter sweep
  function noise(dur, vol, type, f0, f1, at = 0, q = 1, bus = fxBus, attack = 0.003) {
    const t = now() + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; s.loop = true; s.playbackRate.value = 0.5 + R();
    f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(bus); s.start(t, R()); s.stop(t + dur + 0.02);
  }
  const notes = (type, fs, step, dur, vol, at = 0) => fs.forEach((f, i) => tone(type, f, f, dur, vol, at + i * step));
  const N = n => 440 * 2 ** ((n - 69) / 12); // midi note to Hz

  // ---------- the effects ----------
  const FX = {
    click: () => tone('square', 1320, 880, 0.035, 0.06),
    tab: () => { tone('square', 660, 660, 0.03, 0.05); tone('square', 990, 990, 0.04, 0.05, 0.03); },
    tap: () => { noise(0.07, 0.22, 'bandpass', 3200 + R() * 1500, 900, 0, 2.5); tone('square', 180 + R() * 80, 70, 0.08, 0.12); },
    crack: () => { noise(0.28, 0.35, 'lowpass', 4000, 300, 0, 0.8); tone('sawtooth', 140, 45, 0.25, 0.16); tone('square', 900 + R() * 300, 400, 0.06, 0.06, 0.02); },
    ship: () => { noise(0.6, 0.3, 'lowpass', 2500, 120, 0, 0.7); tone('triangle', 90, 30, 0.6, 0.25); notes('square', [N(72), N(76), N(79), N(84)], 0.07, 0.14, 0.07, 0.15); },
    cutter: () => { tone('sawtooth', 1800 + R() * 300, 1300, 0.09, 0.035); noise(0.08, 0.05, 'highpass', 5000, 5000, 0, 1); },
    drone: () => tone('square', 2000 + R() * 1400, 2400 + R() * 600, 0.025, 0.018),
    pod: () => { notes('square', [N(79), N(83), N(86), N(91), N(95)], 0.05, 0.12, 0.07); tone('triangle', N(67), N(67), 0.35, 0.08, 0.05); },
    buy: () => { tone('square', N(81), N(81), 0.05, 0.06); tone('square', N(88), N(88), 0.09, 0.06, 0.045); },
    build: () => { noise(0.12, 0.2, 'bandpass', 1200, 600, 0, 3); tone('square', 220, 220, 0.06, 0.08, 0.02); tone('square', 330, 330, 0.06, 0.08, 0.1); notes('triangle', [N(72), N(79)], 0.08, 0.15, 0.1, 0.18); },
    toast: () => tone('triangle', N(84), N(84), 0.12, 0.05),
    ach: () => { notes('square', [N(72), N(76), N(79)], 0.08, 0.12, 0.07); tone('square', N(84), N(84), 0.4, 0.08, 0.24); tone('triangle', N(60), N(60), 0.6, 0.1, 0.24); },
    boss: () => { for (let i = 0; i < 3; i++) { tone('sawtooth', 220, 150, 0.32, 0.1, i * 0.38); tone('square', 110, 75, 0.32, 0.07, i * 0.38); } },
    bossGone: () => { noise(0.9, 0.35, 'lowpass', 3000, 80, 0, 0.7); tone('sawtooth', 120, 25, 0.9, 0.2); notes('square', [N(60), N(67), N(72), N(76), N(79), N(84)], 0.06, 0.16, 0.07, 0.3); },
    whoosh: () => { noise(0.45, 0.18, 'bandpass', 300, 2400, 0, 1.5, fxBus, 0.15); },
    whooshOut: () => { noise(0.45, 0.18, 'bandpass', 2400, 300, 0, 1.5, fxBus, 0.05); },
    warp: () => { tone('sawtooth', 80, 1600, 1.2, 0.1, 0, fxBus, 0.4); noise(1.4, 0.2, 'bandpass', 200, 5000, 0, 2, fxBus, 0.5); notes('triangle', [N(84), N(91), N(96)], 0.1, 0.4, 0.06, 1.1); },
    no: () => { tone('square', 200, 140, 0.12, 0.08); },
    zap: () => { noise(0.9, 0.5, 'lowpass', 9000, 200, 0, 0.5); tone('sawtooth', 70, 30, 0.8, 0.25); for (let i = 0; i < 6; i++) noise(0.04, 0.3, 'highpass', 3000, 3000, i * 0.035 + R() * 0.02, 1); },
    stamp: () => { tone('triangle', 160 + R() * 30, 60, 0.09, 0.14); noise(0.05, 0.1, 'bandpass', 2400, 1200, 0, 2); },
    swoosh: () => noise(0.25, 0.14, 'bandpass', 800, 3500, 0, 2, fxBus, 0.08),
    crackle: () => { for (let i = 0; i < 4; i++) noise(0.025, 0.12, 'highpass', 4000 + R() * 3000, 4000, i * 0.03 + R() * 0.02, 1); },
    shine: () => { notes('sine', [N(96), N(100), N(103)], 0.05, 0.4, 0.05); tone('triangle', N(108), N(108), 0.5, 0.025, 0.15); },
    blip: () => notes('square', [N(88), N(91)], 0.05, 0.05, 0.04),
    thud: () => { tone('triangle', 130 + R() * 20, 45, 0.16, 0.22); noise(0.08, 0.14, 'lowpass', 1800, 300, 0, 1); },
    rumble: () => { tone('sine', 45, 32, 1.6, 0.22, 0, fxBus, 0.4); noise(1.6, 0.1, 'lowpass', 300, 90, 0, 1, fxBus, 0.5); },
    chime: () => { tone('sine', N(72), N(84), 0.8, 0.06, 0, fxBus, 0.2); tone('triangle', N(79), N(91), 0.8, 0.03, 0.1, fxBus, 0.2); },
    fanfare: () => { notes('square', [N(67), N(72), N(76)], 0.1, 0.16, 0.06); notes('triangle', [N(48), N(55)], 0.15, 0.9, 0.12, 0.3); tone('square', N(79), N(79), 0.9, 0.06, 0.3); tone('square', N(84), N(84), 0.9, 0.04, 0.3); },
    weld: () => { noise(0.07, 0.07, 'highpass', 5000, 3000, 0, 1); tone('square', 1500 + R() * 800, 900, 0.03, 0.02); },
  };
  // the same sound will not stack up faster than this (seconds)
  const GAP = { thud: 0.05, tap: 0.04, drone: 0.05, cutter: 0.1, crack: 0.06, toast: 0.3, click: 0.03, buy: 0.05, stamp: 0.03, crackle: 0.04, weld: 0.05 };
  const lastAt = {}; let bigAt = -9;
  const BIG = new Set(['ach', 'ship', 'bossGone', 'boss', 'pod', 'build', 'warp', 'zap', 'fanfare']);
  function play(name) {
    if (!ac || !pref.on || ac.state === 'closed' || !FX[name]) return;
    const t = now();
    if (t - (lastAt[name] ?? -9) < (GAP[name] || 0)) return;
    if (name === 'toast' && t - bigAt < 0.5) return; // a toast that rides on a bigger sound stays quiet
    lastAt[name] = t; if (BIG.has(name)) bigAt = t;
    FX[name]();
  }

  // ---------- ambience ----------
  // a low detuned hum through a slowly breathing filter; louder and warmer inside the station
  function startHum() {
    const f = ac.createBiquadFilter(), g = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
    f.type = 'lowpass'; f.frequency.value = 260; f.Q.value = 3;
    lfo.frequency.value = 0.06; lg.gain.value = 140; lfo.connect(lg); lg.connect(f.frequency); lfo.start();
    const os = [[55, 'sawtooth', 0.05], [55.35, 'sawtooth', 0.05], [82.6, 'triangle', 0.06], [27.5, 'sine', 0.12]].map(([fr, ty, v]) => {
      const o = ac.createOscillator(), og = ac.createGain(); o.type = ty; o.frequency.value = fr; og.gain.value = v; o.connect(og); og.connect(f); o.start(); return o;
    });
    g.gain.value = 0; f.connect(g); g.connect(ambBus);
    hum = { f, g, os };
  }
  let blipT = 3, workT = 1, droneAcc = 0, wasInside = null;
  // far-off space sounds: soft pings and slow radio sweeps
  function spaceBlip() {
    const k = R();
    if (k < 0.5) { const f = N(84 + Math.floor(R() * 12)); tone('sine', f, f, 1.2, 0.025, 0, ambBus, 0.02); tone('sine', f * 1.5, f * 1.5, 0.8, 0.012, 0.25, ambBus, 0.02); }
    else if (k < 0.8) tone('sine', 300 + R() * 300, 900 + R() * 600, 1.6, 0.015, 0, ambBus, 0.5);
    else noise(2.2, 0.03, 'bandpass', 400 + R() * 400, 1500, 0, 6, ambBus, 0.8);
  }
  // the crew at work: clanks, hammering, console beeps, steam, welding, a footstep or two
  function workSound() {
    const k = R();
    if (k < 0.22) { const f = 320 + R() * 400; for (let i = 0, n = 1 + Math.floor(R() * 3); i < n; i++) { tone('square', f, f * 0.98, 0.06, 0.035, i * 0.22, ambBus); tone('square', f * 2.76, f * 2.7, 0.05, 0.02, i * 0.22, ambBus); noise(0.04, 0.05, 'bandpass', 2000, 1500, i * 0.22, 3, ambBus); } }
    else if (k < 0.42) { for (let i = 0, n = 2 + Math.floor(R() * 4); i < n; i++) { const f = N(84 + Math.floor(R() * 10)); tone('square', f, f, 0.05, 0.018, i * 0.08, ambBus); } }
    else if (k < 0.55) noise(0.6 + R() * 0.5, 0.04, 'highpass', 3000, 6000, 0, 1, ambBus, 0.08);
    else if (k < 0.7) { for (let i = 0; i < 6; i++) noise(0.05, 0.035, 'highpass', 4000, 2500, i * 0.06 + R() * 0.03, 1, ambBus); }
    else if (k < 0.85) { tone('triangle', 90, 55, 0.12, 0.06, 0, ambBus); noise(0.15, 0.05, 'lowpass', 900, 200, 0.02, 1, ambBus); }
    else { tone('triangle', 70, 60, 0.05, 0.04, 0, ambBus); tone('triangle', 75, 62, 0.05, 0.04, 0.42, ambBus); }
  }
  // st: { inside, drones (how many salvage drones are out), splash }
  function tick(dt, st = {}) {
    if (!ac || ac.state !== 'running') return;
    if (!hum) startHum();
    const quiet = !pref.on || st.splash;
    if (st.inside !== wasInside) {
      wasInside = st.inside; const t = now();
      hum.g.gain.setTargetAtTime(st.inside ? 0.55 : 0.35, t, 0.6);
      hum.f.frequency.setTargetAtTime(st.inside ? 380 : 240, t, 0.6);
    }
    if (quiet) return;
    blipT -= dt; if (blipT < 0) { blipT = 5 + R() * 9; if (!st.inside) spaceBlip(); }
    if (st.inside) { workT -= dt; if (workT < 0) { workT = 0.5 + R() * 1.6; workSound(); } }
    else if (st.drones > 0) { droneAcc += dt * Math.min(5, 0.4 + st.drones * 0.08); while (droneAcc >= 1) { droneAcc -= 1 + R(); play(R() < 0.75 ? 'drone' : 'weld'); } }
  }

  return {
    play, tick, unlock,
    get on() { return pref.on; }, get vol() { return pref.vol; }, get amb() { return pref.amb; },
    set(k, v) { pref[k] = v; savePref(); apply(); },
  };
})();
