'use strict';
/* Audio de BattleLands: todo se sintetiza por código con WebAudio (sin archivos).
   - Bus maestro con compresor y reverb de convolución generada.
   - Efectos: ruido filtrado + parciales metálicos (espadas, yunque, piedra, flechas…).
   - Música: pad + bajo + laúd + flauta + percusión; la intensidad sube cuando hay combates. */
const Sound = (() => {
  let ctx = null, master, comp, sfxBus, musBus, rev, revSend, noiseBuf;
  const S = { muted: false, vol: 0.8, mvol: 0.5, svol: 1, intensity: 0, _int: 0, mode: null };
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  function init() {
    if (ctx) return ctx;
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
    comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = 0.005; comp.release.value = 0.2;
    master = ctx.createGain(); sfxBus = ctx.createGain(); musBus = ctx.createGain(); revSend = ctx.createGain(); rev = ctx.createConvolver();
    const len = Math.floor(ctx.sampleRate * 2.4), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    rev.buffer = ir; revSend.gain.value = 0.32;
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); { const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    sfxBus.connect(master); musBus.connect(master); sfxBus.connect(revSend); musBus.connect(revSend); revSend.connect(rev); rev.connect(master);
    master.connect(comp); comp.connect(ctx.destination);
    apply(); return ctx;
  }
  function apply() {
    if (!ctx) return; const t = ctx.currentTime;
    master.gain.setTargetAtTime(S.muted ? 0 : S.vol, t, 0.05); musBus.gain.setTargetAtTime(S.mvol * 0.9, t, 0.1); sfxBus.gain.setTargetAtTime(S.svol, t, 0.05);
  }
  S.apply = apply;
  S.unlock = () => { if (!init()) return; if (ctx.state === 'suspended') ctx.resume(); };
  ['pointerdown', 'keydown'].forEach((ev) => document.addEventListener(ev, () => S.unlock(), { passive: true }));

  // ── bloques de construcción ──
  function ready() { if (!init()) return false; if (ctx.state === 'suspended') ctx.resume(); return !S.muted && S.vol > 0; }
  function osc(type, f, t, dur, peak, o = {}) { // oscilador con envolvente; o.to = frecuencia final, o.lp = filtro, o.att = ataque, o.bus = destino
    const od = ctx.createOscillator(), g = ctx.createGain(); od.type = type; od.frequency.setValueAtTime(f, t);
    if (o.to) od.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    if (o.det) od.detune.value = o.det;
    const att = o.att || 0.005; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let last = od; if (o.lp) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = o.lp; fl.Q.value = o.q || 0.7; od.connect(fl); last = fl; }
    last.connect(g); g.connect(o.bus || sfxBus); od.start(t); od.stop(t + dur + 0.05); return od;
  }
  function noise(t, dur, peak, o = {}) { // ruido filtrado (o.f = frecuencia, o.to = barrido, o.type = tipo de filtro)
    const src = ctx.createBufferSource(), g = ctx.createGain(), fl = ctx.createBiquadFilter(); src.buffer = noiseBuf; src.loop = true;
    fl.type = o.type || 'bandpass'; fl.frequency.setValueAtTime(o.f || 1000, t); if (o.to) fl.frequency.exponentialRampToValueAtTime(o.to, t + dur); fl.Q.value = o.q || 1;
    const att = o.att || 0.004; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(fl); fl.connect(g); g.connect(o.bus || sfxBus); src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
  }
  const metal = (t, f, dur, peak) => [1, 2.76, 5.4, 8.9].forEach((m, i) => osc('sine', f * m, t, dur / (1 + i * 0.7), peak / (1 + i * 0.9)));
  const thump = (t, f, peak, dur = 0.22) => { osc('sine', f * 2.2, t, dur, peak, { to: f }); noise(t, 0.05, peak * 0.4, { type: 'lowpass', f: 600 }); };
  const now = () => ctx.currentTime;
  const gate = (key, ms) => { const t = performance.now(); if (t - (S['_g' + key] || 0) < ms) return false; S['_g' + key] = t; return true; };

  // ── efectos ──
  S.beep = (freq, dur = 0.08, type = 'square', vol = 0.05) => { if (!ready()) return; osc(type, freq, now(), dur, vol * 2.2, { lp: 5000 }); };
  S.tone = (freq, dur, type, vol) => { if (!ready()) return; osc(type, freq, now(), dur, vol * 2, { att: 0.08, bus: sfxBus }); };
  S.click = () => { if (!ready() || !gate('click', 40)) return; const t = now(); osc('triangle', 1500, t, 0.05, 0.12, { to: 900 }); thump(t, 120, 0.12, 0.07); };
  S.select = () => { if (!ready() || !gate('sel', 60)) return; const t = now(); osc('triangle', 660, t, 0.09, 0.12); osc('sine', 990, t + 0.04, 0.1, 0.09); };
  S.send = () => { if (!ready()) return; const t = now(); noise(t, 0.28, 0.16, { f: 500, to: 2600, q: 1.2, att: 0.05 }); thump(t, 90, 0.2, 0.2); osc('sawtooth', 196, t + 0.02, 0.22, 0.05, { lp: 900, att: 0.04 }); osc('sawtooth', 294, t + 0.12, 0.3, 0.05, { lp: 900, att: 0.04 }); };
  S.clash = () => { if (!ready() || !gate('clash', 90)) return; const t = now(), f = 1400 + Math.random() * 900; noise(t, 0.09, 0.22, { f: 3400, q: 3 }); metal(t, f, 0.34, 0.07); thump(t, 70 + Math.random() * 20, 0.16, 0.12); };
  S.arrow = () => { if (!ready() || !gate('arrow', 70)) return; const t = now(); noise(t, 0.14, 0.1, { f: 4500, to: 1800, q: 2, att: 0.01 }); osc('sine', 1700, t, 0.1, 0.05, { to: 600 }); };
  S.up = () => { if (!ready()) return; const t = now(); [0, 0.13].forEach((d, i) => { metal(t + d, 880 + i * 120, 0.28, 0.1); thump(t + d, 110, 0.1, 0.08); }); [1047, 1319, 1568].forEach((f, i) => osc('triangle', f, t + 0.28 + i * 0.07, 0.3, 0.08)); };
  S.wall = () => { if (!ready()) return; const t = now(); thump(t, 62, 0.32, 0.34); noise(t, 0.3, 0.14, { type: 'lowpass', f: 900, to: 200 }); [0.12, 0.22].forEach((d) => thump(t + d, 90, 0.16, 0.12)); osc('triangle', 392, t + 0.34, 0.22, 0.08); };
  S.coin = () => { if (!ready() || !gate('coin', 80)) return; const t = now(); osc('sine', 1319, t, 0.1, 0.1); osc('sine', 1760, t + 0.07, 0.35, 0.1); metal(t + 0.07, 2637, 0.3, 0.03); };
  S.capture = () => { if (!ready()) return; const t = now(); [[392, 0], [494, 0.11], [587, 0.22], [784, 0.36]].forEach(([f, d], i) => { osc('sawtooth', f, t + d, i === 3 ? 0.7 : 0.26, 0.08, { lp: 2200, att: 0.03 }); osc('square', f / 2, t + d, i === 3 ? 0.7 : 0.26, 0.04, { lp: 900, att: 0.03 }); }); thump(t, 80, 0.2); thump(t + 0.36, 70, 0.22, 0.3); };
  S.lose = () => { if (!ready()) return; const t = now(); [[392, 0], [349, 0.22], [311, 0.44], [196, 0.7]].forEach(([f, d], i) => osc('sawtooth', f, t + d, i === 3 ? 1.2 : 0.3, 0.08, { lp: 800, att: 0.04 })); thump(t, 60, 0.3, 0.4); thump(t + 0.7, 50, 0.3, 0.6); };
  S.victory = () => { if (!ready()) return; const t = now(), seq = [[392, 0, 0.18], [392, 0.2, 0.18], [392, 0.4, 0.18], [523, 0.6, 0.5], [440, 1.1, 0.2], [523, 1.35, 0.9]]; seq.forEach(([f, d, l]) => { osc('sawtooth', f, t + d, l, 0.09, { lp: 2400, att: 0.02 }); osc('sawtooth', f * 1.003, t + d, l, 0.06, { lp: 2400, att: 0.02 }); osc('square', f / 2, t + d, l, 0.04, { lp: 800 }); }); [0, 0.6, 1.35].forEach((d) => thump(t + d, 70, 0.25, 0.4)); [1568, 2093, 2637].forEach((f, i) => osc('sine', f, t + 1.4 + i * 0.1, 0.8, 0.05)); };
  S.defeat = () => S.lose();
  S.horn = () => { if (!ready()) return; const t = now(); osc('sawtooth', 147, t, 1.1, 0.1, { lp: 700, att: 0.15 }); osc('sawtooth', 220, t, 1.1, 0.08, { lp: 700, att: 0.15 }); osc('sawtooth', 147, t + 0.7, 0.9, 0.1, { lp: 700, att: 0.1 }); osc('sawtooth', 196, t + 0.7, 0.9, 0.08, { lp: 700, att: 0.1 }); };
  S.spell = (kind) => {
    if (!ready()) return; const t = now();
    if (kind === 'meteor') { noise(t, 0.9, 0.3, { type: 'lowpass', f: 3000, to: 120, att: 0.2 }); thump(t + 0.55, 45, 0.5, 0.7); noise(t + 0.55, 0.5, 0.25, { type: 'lowpass', f: 1200, to: 150 }); }
    else if (kind === 'bolt') { noise(t, 0.12, 0.3, { type: 'highpass', f: 2500 }); noise(t + 0.08, 0.5, 0.2, { type: 'lowpass', f: 500, to: 80 }); osc('sawtooth', 900, t, 0.25, 0.08, { to: 80 }); }
    else { [523, 659, 784, 1047, 1319].forEach((f, i) => osc('sine', f, t + i * 0.06, 0.5, 0.08)); noise(t, 0.5, 0.05, { f: 6000, q: 0.5, att: 0.2 }); }
  };
  S.tick = () => { if (!ready() || !gate('tick', 250)) return; osc('triangle', 880, now(), 0.06, 0.06); };

  // ── música ──
  // Menor dórico en La; 8 compases. Capa de pad, bajo, laúd y flauta; la percusión depende de S.intensity.
  const THEMES = { // cada modo tiene su propia pieza: tonalidad, escala, tempo y qué instrumentos suenan
    base: { bpm: 78, root: 57, scale: [0, 2, 3, 5, 7, 9, 10], prog: [[57, 60, 64], [53, 57, 60], [55, 59, 62], [50, 53, 57], [57, 60, 64], [53, 57, 60], [50, 53, 57], [52, 56, 59]], drums: 0, flute: 1, lute: 1 },
    skirmish: { bpm: 92, root: 55, scale: [0, 2, 4, 5, 7, 9, 10], prog: [[55, 59, 62], [60, 64, 67], [53, 57, 60], [55, 59, 62], [55, 59, 62], [60, 64, 67], [62, 66, 69], [55, 59, 62]], drums: 0.45, flute: 0.8, lute: 1 },
    daily: { bpm: 100, root: 60, scale: [0, 2, 4, 7, 9, 12, 14], prog: [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62], [60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]], drums: 0.3, flute: 1, lute: 1.2 },
    survival: { bpm: 104, root: 52, scale: [0, 1, 3, 5, 7, 8, 10], prog: [[52, 55, 59], [53, 56, 60], [52, 55, 59], [50, 53, 57], [52, 55, 59], [53, 56, 60], [55, 58, 62], [53, 56, 60]], drums: 0.9, flute: 0.2, lute: 0.4 },
    koth: { bpm: 110, root: 57, scale: [0, 2, 4, 5, 7, 9, 11], prog: [[57, 61, 64], [62, 66, 69], [59, 62, 66], [64, 68, 71], [57, 61, 64], [62, 66, 69], [64, 68, 71], [57, 61, 64]], drums: 0.8, flute: 0.5, lute: 1 },
    conquest: { bpm: 70, root: 57, scale: [0, 2, 3, 5, 7, 8, 11], prog: [[57, 60, 64], [56, 59, 64], [53, 57, 60], [52, 56, 59], [57, 60, 64], [53, 57, 60], [52, 56, 59], [57, 60, 64]], drums: 0.25, flute: 1, lute: 0.8 },
    mundial: { bpm: 84, root: 55, scale: [0, 2, 4, 6, 7, 9, 11], prog: [[55, 59, 62], [62, 66, 69], [55, 59, 62], [64, 67, 71], [55, 59, 62], [62, 66, 69], [60, 64, 67], [62, 66, 69]], drums: 0, flute: 1.5, lute: 0.7 },
    limitados: { bpm: 88, root: 50, scale: [0, 2, 3, 5, 7, 8, 10], prog: [[50, 53, 57], [46, 50, 53], [48, 52, 55], [45, 49, 52], [50, 53, 57], [46, 50, 53], [45, 49, 52], [50, 53, 57]], drums: 0.55, flute: 0.4, lute: 0.7 },
    campaign: { bpm: 84, root: 57, scale: [0, 2, 3, 5, 7, 9, 10], prog: [[57, 60, 64], [53, 57, 60], [55, 59, 62], [50, 53, 57], [57, 60, 64], [53, 57, 60], [55, 59, 62], [57, 60, 64]], drums: 0.3, flute: 1, lute: 1 },
    rogue: { bpm: 90, root: 50, scale: [0, 2, 3, 6, 7, 8, 11], prog: [[50, 53, 57], [51, 55, 58], [50, 53, 57], [48, 52, 55], [50, 53, 57], [51, 55, 58], [53, 56, 60], [50, 53, 57]], drums: 0.5, flute: 0.8, lute: 0.8 },
    imperio: { bpm: 96, root: 53, scale: [0, 2, 3, 5, 7, 9, 10], prog: [[53, 57, 60], [58, 62, 65], [55, 58, 62], [60, 64, 67], [53, 57, 60], [58, 62, 65], [60, 64, 67], [53, 57, 60]], drums: 0.85, flute: 0.7, lute: 0.9 },
  };
  Object.keys(THEMES).forEach((k) => { THEMES[k] = Object.assign({ lead: 'flute', drone: 0.6, frame: 0.45, harp: 0.6 }, THEMES[k]); });
  Object.assign(THEMES.survival, { lead: 'shawm', frame: 0.9, drone: 0.9, harp: 0.2 }); Object.assign(THEMES.koth, { lead: 'shawm', frame: 0.8, drone: 0.5 }); Object.assign(THEMES.imperio, { lead: 'shawm', frame: 0.8, drone: 0.7 }); Object.assign(THEMES.skirmish, { lead: 'shawm', frame: 0.7 }); Object.assign(THEMES.mundial, { frame: 0.15, harp: 1 }); Object.assign(THEMES.conquest, { harp: 0.9, frame: 0.25 }); Object.assign(THEMES.limitados, { lead: 'shawm', drone: 1, harp: 0.2 });
  const PHRASES = [ // frases medievales (grado de la escala, duración en pulsos); cada una dura 8 pulsos
    [[4, 1.5], [3, 0.5], [2, 1], [0, 1], [1, 1], [2, 1], [0, 2]],
    [[0, 1], [2, 1], [4, 1], [5, 0.5], [4, 0.5], [2, 1], [3, 1], [1, 1], [0, 1]],
    [[4, 1], [4, 0.5], [5, 0.5], [6, 1], [4, 1], [2, 1], [3, 1], [1, 1], [0, 1]],
    [[2, 0.5], [4, 0.5], [2, 0.5], [4, 0.5], [5, 1], [4, 1], [2, 1], [0, 1], [1, 1], [0, 1]],
  ], ORDER = [0, 1, 0, 2, 0, 3, 0, 1];
  let T = THEMES.base, BEAT = 60 / T.bpm, phr = 0;
  let next = 0, beat = 0, timer = null, leadNote = 0, leadRest = 0;
  const scaleNote = (deg) => T.root + 12 * Math.floor(deg / 7) + T.scale[((deg % 7) + 7) % 7];
  function pluck(t, m, v) { const f = mtof(m), B = { bus: musBus }; osc('triangle', f, t, 0.9, 0.13 * v, { lp: 2600, att: 0.004, ...B }); osc('sine', f * 2, t, 0.35, 0.05 * v, { att: 0.004, ...B }); osc('triangle', f, t, 0.2, 0.05 * v, { lp: 5000, att: 0.002, ...B }); }
  function harp(t, m, v) { const f = mtof(m), B = { bus: musBus }; osc('sine', f, t, 2.2, 0.12 * v, { att: 0.003, ...B }); osc('triangle', f * 2, t, 1.1, 0.04 * v, { att: 0.003, lp: 3500, ...B }); osc('sine', f * 3, t, 0.5, 0.02 * v, { att: 0.003, ...B }); }
  function shawm(t, m, dur, v) { const f = mtof(m), B = { bus: musBus, lp: 2100, q: 2.2, att: 0.03 }; osc('sawtooth', f, t, dur + 0.1, 0.05 * v, B); osc('sawtooth', f * 1.006, t, dur + 0.1, 0.035 * v, B); osc('square', f * 2, t, dur * 0.6, 0.012 * v, B); noise(t, dur * 0.7, 0.01 * v, { f: f * 3, q: 4, att: 0.05, bus: musBus }); }
  function drone(t, root, dur, v) { [root - 12, root - 5, root].forEach((m, i) => { const f = mtof(m); osc('sawtooth', f, t, dur, (i === 2 ? 0.02 : 0.034) * v, { lp: 520 + i * 160, q: 3, att: 0.8, bus: musBus }); osc('sawtooth', f * 1.004, t, dur, 0.02 * v, { lp: 520, q: 3, att: 0.8, bus: musBus }); }); }
  function frame(t, v, accent) { osc('sine', accent ? 120 : 150, t, 0.2, (accent ? 0.34 : 0.2) * v, { to: accent ? 70 : 100, bus: musBus }); noise(t, 0.05, 0.07 * v, { type: 'bandpass', f: accent ? 600 : 1200, q: 1.5, bus: musBus }); }
  function tamb(t, v) { for (let k = 0; k < 3; k++) noise(t + k * 0.022, 0.05, 0.035 * v, { type: 'highpass', f: 7000, bus: musBus }); }
  function pad(t, chord, dur, v) { chord.forEach((m, i) => { const f = mtof(m); [-7, 7].forEach((det) => osc('sawtooth', f, t, dur + 0.8, 0.02 * v, { lp: 700 + 120 * i, att: 0.9, det, bus: musBus })); osc('sine', f / 2, t, dur + 0.8, 0.03 * v, { att: 1.2, bus: musBus }); }); }
  function flute(t, m, dur, v) {
    const f = mtof(m), od = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain(), g = ctx.createGain();
    od.type = 'sine'; od.frequency.value = f; lfo.frequency.value = 5.2; lg.gain.value = f * 0.006; lfo.connect(lg); lg.connect(od.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.085 * v, t + 0.12); g.gain.setTargetAtTime(0.0001, t + dur, 0.12);
    od.connect(g); g.connect(musBus); od.start(t); lfo.start(t); od.stop(t + dur + 0.8); lfo.stop(t + dur + 0.8);
    noise(t, dur * 0.8, 0.012 * v, { f: f * 2, q: 6, att: 0.1, bus: musBus }); // soplo
  }
  function drum(t, v, low = 62) { osc('sine', low * 2.4, t, 0.3, 0.32 * v, { to: low, bus: musBus }); noise(t, 0.07, 0.08 * v, { type: 'lowpass', f: 800, bus: musBus }); }
  function tick(t, beatIdx) { // programa un pulso (corchea) de la pieza
    const bar = Math.floor(beatIdx / 4) % 8, inBar = beatIdx % 4, chord = T.prog[bar], menu = S.mode === 'menu', I = S._int, v = menu ? 0.85 : 1;
    if (inBar === 0) { pad(t, chord, BEAT * 4, v); osc('sine', mtof(chord[0] - 12), t, BEAT * 2.2, 0.16 * v, { att: 0.03, bus: musBus }); }
    if (inBar === 2) osc('sine', mtof(chord[0] - (bar % 2 ? 5 : 12)), t, BEAT * 1.6, 0.11 * v, { att: 0.03, bus: musBus });
    for (let h = 0; h < 2; h++) { // laúd: arpegio en corcheas
      const pat = [0, 1, 2, 1, 2, 1, 2, 0], k = (inBar * 2 + h) % 8; if (!(k % 2 === 0 || Math.random() < 0.55) || T.lute <= 0) continue;
      pluck(t + h * BEAT / 2, chord[pat[k] % 3] + (pat[k] === 2 ? 12 : 0) + (pat[k] === 0 ? 12 : 0), v * T.lute * (0.8 + 0.2 * (k % 2 === 0)));
    }
    if (inBar === 0 && bar % 2 === 0) { // frase medieval (flauta o chirimía) cada dos compases, con adornos
      const ph = PHRASES[ORDER[phr++ % ORDER.length]], oct = T.lead === 'shawm' ? 7 : 7; let tt = t;
      ph.forEach(([d, b], k) => {
        const dur = b * BEAT, deg = d + oct + (k === 0 && bar % 4 === 0 ? 0 : 0), orn = b >= 1 && Math.random() < 0.4;
        if (T.lead === 'shawm') { if (orn) shawm(tt, scaleNote(deg + 1), BEAT * 0.12, v); shawm(tt + (orn ? BEAT * 0.12 : 0), scaleNote(deg), dur * (orn ? 0.88 : 0.95), v * T.lute * 0 + v); }
        else if (T.flute > 0) { if (orn) flute(tt, scaleNote(deg + 1), BEAT * 0.12, v * T.flute * 0.7); flute(tt + (orn ? BEAT * 0.12 : 0), scaleNote(deg), dur * (orn ? 0.88 : 0.95), v * T.flute * (0.8 + 0.4 * (1 - I))); }
        if (b >= 2 && k === ph.length - 1) { for (let q = 0; q < 4; q++) (T.lead === 'shawm' ? shawm : (x, m, d2, vv) => flute(x, m, d2, vv * T.flute * 0.7))(tt + BEAT * (1 + q * 0.25), scaleNote(deg + (q % 2)), BEAT * 0.22, v * 0.8); } // trino final
        tt += dur;
      });
    }
    if (inBar === 0 && bar % 2 === 0 && T.drone > 0) drone(t, chord[0] > 52 ? chord[0] - 0 : chord[0] + 12, BEAT * 8, v * T.drone);
    if (inBar === 0 && T.harp > 0) [0, 1, 2, 1, 2, 0].forEach((q, k) => harp(t + k * BEAT * 0.16, chord[q % 3] + 12 + (k > 3 ? 12 : 0), v * T.harp)); // arpa en glissando
    if (T.frame > 0) { // pandero y sonajas
      if (inBar === 0) frame(t, v * T.frame, true); if (inBar === 2) frame(t, v * T.frame * 0.85, true);
      if (inBar === 1 || inBar === 3) frame(t + BEAT * 0.5, v * T.frame * 0.5, false);
      tamb(t + BEAT * 0.5, v * T.frame); if (Math.random() < 0.5) tamb(t + BEAT * 0.75, v * T.frame * 0.6);
    }
    const DI = menu ? T.drums : Math.max(I, T.drums * 0.6);
    if (DI > 0.05) { // percusión de guerra
      if (inBar === 0 || inBar === 2) drum(t, 0.5 + 0.7 * DI);
      if (DI > 0.35 && (inBar === 1 || inBar === 3)) drum(t + BEAT * 0.5, 0.35 * DI, 80);
      if (DI > 0.6) { drum(t + BEAT * 0.25, 0.3 * DI, 70); drum(t + BEAT * 0.75, 0.3 * DI, 70); osc('sawtooth', mtof(chord[0] - 12), t, BEAT, 0.07 * DI, { lp: 500, bus: musBus }); }
    }
  }
  function schedule() {
    if (!ctx || ctx.state !== 'running' || !S.mode) return; apply();
    S._int += (S.intensity - S._int) * 0.08;
    if (S.muted || S.mvol <= 0 || document.hidden) { next = Math.max(next, ctx.currentTime); return; }
    if (next < ctx.currentTime - 0.5) next = ctx.currentTime + 0.1;
    while (next < ctx.currentTime + 0.5) { tick(next, beat++); next += BEAT; }
  }
  S.music = (mode) => { // 'menu' | 'game' | true (= 'game') | false (= parar)
    const m = mode === true ? 'game' : mode || null; if (m === S.mode && timer) return;
    S.mode = m; if (!m) { clearInterval(timer); timer = null; return; }
    init(); if (!timer) { next = ctx ? ctx.currentTime + 0.2 : 0; timer = setInterval(schedule, 120); }
  };
  S.theme = (id) => { // cambia la pieza (vista previa de un modo); sin id vuelve a la base
    const n = THEMES[id] || THEMES.base; if (n === T) return; T = n; BEAT = 60 / T.bpm; beat = 0; leadNote = 0; if (ctx) next = ctx.currentTime + 0.15;
  };
  S.setIntensity = (x) => { S.intensity = Math.max(0, Math.min(1, x)); };
  return S;
})();
