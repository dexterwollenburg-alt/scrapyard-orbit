// Scrapyard Orbit - retro synth sound, all made in code with Web Audio (no sound files).
// Sfx.play(name) for one-shot effects, Sfx.tick(dt, state) every frame for the space hum, drone chatter
// and the crew working inside the station. Settings (on, effects volume, ambience volume) live in localStorage.
const Sfx = (() => {
  const KEY = 'scrapyardOrbit.sound';
  let pref = { on: true, vol: 0.7, amb: 0.5, mus: 0.35 };
  try { Object.assign(pref, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (_) { }
  const savePref = () => { try { localStorage.setItem(KEY, JSON.stringify(pref)); } catch (_) { } };

  let ac = null, master, fxBus, ambBus, musBus, noiseBuf, hum = null;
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
      musBus = ac.createGain(); musBus.connect(comp);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1;
      apply();
    }
    if (ac.state === 'suspended' && !away()) ac.resume();
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach(e => window.addEventListener(e, unlock, { capture: true, passive: true }));

  // silence everything when the game is not in front (another app, the home screen, the screen off), and come back after
  let blurred = false;
  const away = () => document.hidden || blurred;
  function pause() {
    if (!ac) return;
    try { master.gain.cancelScheduledValues(0); master.gain.value = 0; } catch (_) { }
    if (ac.state === 'running') ac.suspend().catch(() => { });
  }
  function wake() {
    if (!ac || away()) return;
    mNext = 0; // drop the notes queued before we left; the tune carries on from here
    apply();
    if (ac.state === 'suspended') ac.resume().catch(() => { });
  }
  document.addEventListener('visibilitychange', () => (document.hidden ? pause() : wake()));
  window.addEventListener('pagehide', pause);
  window.addEventListener('pageshow', wake);
  window.addEventListener('blur', () => { blurred = true; pause(); });
  window.addEventListener('focus', () => { blurred = false; wake(); });

  function apply() {
    if (!ac) return;
    master.gain.value = pref.on && !away() ? 1 : 0;
    fxBus.gain.value = pref.vol * 0.9;
    ambBus.gain.value = pref.amb * 0.8;
    musBus.gain.value = pref.mus * 0.9;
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
    pew: () => tone('square', 1500 + R() * 200, 500, 0.06, 0.025),
    epew: () => tone('sawtooth', 700 + R() * 100, 250, 0.09, 0.025),
    missile: () => { noise(0.3, 0.08, 'bandpass', 600, 2400, 0, 2, fxBus, 0.03); tone('triangle', 300, 600, 0.2, 0.04); },
    boom: () => { noise(0.35, 0.28, 'lowpass', 2500, 150, 0, 0.8); tone('triangle', 110 + R() * 30, 35, 0.3, 0.18); },
    alarm: () => { for (let i = 0; i < 3; i++) { tone('square', 880, 660, 0.22, 0.06, i * 0.3); tone('square', 660, 880, 0.08, 0.04, i * 0.3 + 0.22); } },
    weld: () => { noise(0.07, 0.07, 'highpass', 5000, 3000, 0, 1); tone('square', 1500 + R() * 800, 900, 0.03, 0.02); },
  };
  // the same sound will not stack up faster than this (seconds)
  const GAP = { pew: 0.05, epew: 0.08, boom: 0.06, missile: 0.15, thud: 0.05, tap: 0.04, drone: 0.05, cutter: 0.1, crack: 0.06, toast: 0.3, click: 0.03, buy: 0.05, stamp: 0.03, crackle: 0.04, weld: 0.05 };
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

  // ---------- music ----------
  // "Orbit Salvage": a 48-bar chiptune song (about two minutes at 96 BPM) composed once from a fixed seed, so it is the
  // same song every time: intro, verse A, verse B, verse A again, a quiet bridge, a big last chorus, outro, then loops.
  const BPM = 96, STEP = 60 / BPM / 4; // a sixteenth note
  const CH = { // pad notes, bass root, scale of chord tones for the tunes
    Am: [[57, 60, 64], 45], F: [[57, 60, 65], 41], C: [[55, 60, 64], 36], G: [[55, 59, 62], 43],
    Dm: [[57, 62, 65], 38], Em: [[55, 59, 64], 40], E: [[56, 59, 64], 40],
  };
  const SECTIONS = [
    { n: 'intro', bars: ['Am', 'Am', 'F', 'F'], drums: 0, lead: 0, arp: 1 },
    { n: 'A', bars: ['Am', 'F', 'C', 'G', 'Am', 'F', 'G', 'E'], drums: 1, lead: 1, arp: 2 },
    { n: 'B', bars: ['F', 'G', 'Em', 'Am', 'F', 'G', 'E', 'E'], drums: 2, lead: 1, arp: 2 },
    { n: 'A2', bars: ['Am', 'F', 'C', 'G', 'Am', 'F', 'G', 'E'], drums: 1, lead: 1, arp: 2, same: 'A', up: 1 },
    { n: 'bridge', bars: ['Dm', 'Am', 'Dm', 'E', 'F', 'C', 'G', 'G'], drums: 3, lead: 0, arp: 3 },
    { n: 'C', bars: ['Am', 'F', 'C', 'G', 'Dm', 'F', 'E', 'E'], drums: 2, lead: 1, arp: 2 },
    { n: 'outro', bars: ['Am', 'F', 'Am', 'Am'], drums: 0, lead: 0, arp: 1 },
  ];
  const SCALE = [57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 83, 84];
  let song = null;
  function compose() {
    let q = 20260; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
    const bars = [];
    const phrase = (chs) => { // a two-bar tune over two chords: eighth notes mostly, a few sixteenths and long notes
      const out = []; let pos = 0, idx = 9 + Math.floor(r() * 4);
      while (pos < 32) {
        const tones = CH[chs[pos < 16 ? 0 : 1]][0].map(n => n % 12), onBeat = pos % 4 === 0;
        let len = r() < 0.15 ? 1 : r() < 0.75 ? 2 : r() < 0.7 ? 4 : 6; if (pos + len > 32) len = 32 - pos;
        if (r() < (onBeat ? 0.08 : 0.22)) { out.push({ at: pos, n: null }); pos += len; continue; }
        idx = Math.max(3, Math.min(SCALE.length - 2, idx + [-2, -1, -1, 0, 1, 1, 2][Math.floor(r() * 7)]));
        if (onBeat) { let best = idx, d = 99; for (let k = 2; k < SCALE.length; k++) if (tones.includes(SCALE[k] % 12) && Math.abs(k - idx) < d) { d = Math.abs(k - idx); best = k; } idx = best; }
        out.push({ at: pos, n: SCALE[idx], len }); pos += len;
      }
      const last = out[out.length - 1]; if (last.n) last.len = Math.max(last.len, 4);
      return out;
    };
    const tunes = {};
    for (const sec of SECTIONS) {
      let ph = [];
      if (sec.lead) {
        if (sec.same && tunes[sec.same]) ph = tunes[sec.same].map((p, i) => i === 3 ? phrase(sec.bars.slice(6, 8)) : p);
        else { const p1 = phrase(sec.bars.slice(0, 2)), p2 = phrase(sec.bars.slice(2, 4)), p3 = phrase(sec.bars.slice(6, 8)); ph = [p1, p2, p1.map(x => ({ ...x })), p3]; }
        tunes[sec.n] = ph;
      }
      sec.bars.forEach((c, b) => bars.push({ c, sec, b, lead: sec.lead ? { ph: ph[b >> 1], half: b & 1 } : null }));
    }
    return { bars, len: bars.length * 16 * STEP };
  }
  let mNext = 0, mStep = 0, echo = null;
  function musicFx() { // a soft echo for the arpeggio and lead
    const d = ac.createDelay(1), fb = ac.createGain(), lp = ac.createBiquadFilter(), wet = ac.createGain();
    d.delayTime.value = STEP * 3; fb.gain.value = 0.32; lp.type = 'lowpass'; lp.frequency.value = 2200; wet.gain.value = 0.5;
    d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(wet); wet.connect(musBus);
    return d;
  }
  function note(type, f, at, dur, vol, out = musBus, attack = 0.006, release = 0.08) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(vol, at + attack);
    g.gain.setValueAtTime(vol, at + Math.max(attack, dur - release)); g.gain.linearRampToValueAtTime(0.0001, at + dur);
    o.connect(g); g.connect(out); if (out !== musBus) g.connect(musBus); o.start(at); o.stop(at + dur + 0.05);
  }
  function hit(kind, at, vol) {
    if (kind === 'k') { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(140, at); o.frequency.exponentialRampToValueAtTime(42, at + 0.12); g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.18); o.connect(g); g.connect(musBus); o.start(at); o.stop(at + 0.2); return; }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = kind === 'h' ? 'highpass' : 'bandpass'; f.frequency.value = kind === 'h' ? 7000 : 1800; f.Q.value = kind === 'h' ? 1 : 0.8;
    const len = kind === 'h' ? 0.04 : 0.13;
    g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    s.connect(f); f.connect(g); g.connect(musBus); s.start(at, Math.random()); s.stop(at + len + 0.02);
  }
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  function playStep(i, at) {
    const bar = song.bars[Math.floor(i / 16) % song.bars.length], st = i % 16, [pad, root] = CH[bar.c], sec = bar.sec;
    // pad: the chord held for the bar, soft and slow
    if (st === 0) pad.forEach(n => note('triangle', hz(n), at, 16 * STEP, 0.022, musBus, 0.35, 0.5));
    // bass: a syncopated pulse on the root, octave jump at the end of the bar
    const bassHits = sec.drums === 3 ? [0, 8] : sec.drums ? [0, 3, 6, 8, 11, 14] : [0, 8];
    if (bassHits.includes(st)) { const m = root + (st === 14 ? 12 : 0); note('triangle', hz(m), at, STEP * (st === 0 ? 3 : 2), 0.09); note('square', hz(m), at, STEP * 1.5, 0.018); }
    // arpeggio through the chord, an octave up, into the echo
    const arpEvery = sec.arp === 1 ? 4 : sec.arp === 3 ? 2 : 1;
    if (st % arpEvery === 0) { const seq = [0, 1, 2, 1, 2, 0, 1, 2], n = pad[seq[(st / arpEvery) % seq.length]] + 12; note('square', hz(n), at, STEP * 0.9, sec.arp === 2 ? 0.012 : 0.016, echo); }
    // drums: kick, snare, hats (none in the intro and outro, half-time in the bridge)
    if (sec.drums) {
      const half = sec.drums === 3;
      if (half ? st === 0 : st === 0 || st === 8 || (sec.drums === 2 && st === 10)) hit('k', at, 0.32);
      if (half ? st === 8 : st === 4 || st === 12) hit('s', at, 0.09);
      if (!half && (sec.drums === 2 ? st % 2 === 0 : st % 4 === 2)) hit('h', at, st % 4 === 2 ? 0.05 : 0.03);
      if (bar.b === bar.sec.bars.length - 1 && st >= 12 && sec.drums === 2) hit('s', at, 0.05); // a little fill into the next part
    }
    // lead tune
    if (bar.lead && bar.lead.ph) for (const nt of bar.lead.ph) if (nt.n && nt.at === st + bar.lead.half * 16) note('square', hz(nt.n + (sec.up ? 0 : 0)), at, nt.len * STEP * 0.92, 0.03, echo, 0.01, 0.05);
  }
  function music() {
    if (!pref.on || pref.mus <= 0) { mNext = 0; return; }
    if (!song) song = compose();
    if (!echo) echo = musicFx();
    const t = now();
    if (mNext < t) mNext = t + 0.1; // (re)start or after the page was hidden: carry on from here
    while (mNext < t + 0.4) { playStep(mStep, mNext); mStep = (mStep + 1) % (song.bars.length * 16); mNext += STEP; }
  }
  // st: { inside, drones (how many salvage drones are out), splash }
  function tick(dt, st = {}) {
    if (!ac || ac.state !== 'running') return;
    if (!hum) startHum();
    if (!st.splash) music();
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
    get on() { return pref.on; }, get vol() { return pref.vol; }, get amb() { return pref.amb; }, get mus() { return pref.mus; },
    set(k, v) { pref[k] = v; savePref(); apply(); },
  };
})();
