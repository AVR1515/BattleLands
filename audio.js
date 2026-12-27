'use strict';
/* Audio de BattleLands: todo se sintetiza por código con WebAudio (sin archivos).
   - Bus maestro con compresor y reverb de convolución generada.
   - Efectos: ruido filtrado + parciales metálicos (espadas, yunque, piedra, flechas…).
   - Música: pad + bajo + laúd + flauta + percusión; la intensidad sube cuando hay combates. */
const Sound = (() => {
  let ctx = null, master, comp, sfxBus, cmbBus, musBus, rev, revSend, noiseBuf, curBus;
  const S = { muted: false, vol: 0.8, mvol: 0.5, svol: 1, cvol: 1, rvb: 0.32, quiet: false, intensity: 0, _int: 0, mode: null };
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  function init() {
    if (ctx) return ctx;
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
    comp = ctx.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 2.6; comp.knee.value = 18; comp.attack.value = 0.005; comp.release.value = 0.2;
    master = ctx.createGain(); sfxBus = ctx.createGain(); cmbBus = ctx.createGain(); curBus = sfxBus; musBus = ctx.createGain(); revSend = ctx.createGain(); rev = ctx.createConvolver();
    const len = Math.floor(ctx.sampleRate * 2.4), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    rev.buffer = ir; revSend.gain.value = 0.32;
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); { const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    sfxBus.connect(master); cmbBus.connect(master); musBus.connect(master); sfxBus.connect(revSend); cmbBus.connect(revSend); musBus.connect(revSend); revSend.connect(rev); rev.connect(master);
    master.connect(comp); comp.connect(ctx.destination);
    apply(); return ctx;
  }
  function apply() {
    if (!ctx) return; const t = ctx.currentTime;
    const cv = (x, k = 1) => x * x * k; // curva perceptual: subir o bajar el control se nota de verdad
    master.gain.setTargetAtTime(S.muted ? 0 : cv(S.vol, 1.25), t, 0.05); musBus.gain.setTargetAtTime(cv(S.mvol, 1.8), t, 0.1); sfxBus.gain.setTargetAtTime(cv(S.svol), t, 0.05); cmbBus.gain.setTargetAtTime(cv(S.cvol), t, 0.05); revSend.gain.setTargetAtTime(S.rvb, t, 0.1);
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
    last.connect(g); g.connect(o.bus || curBus); od.start(t); od.stop(t + dur + 0.05); return od;
  }
  function noise(t, dur, peak, o = {}) { // ruido filtrado (o.f = frecuencia, o.to = barrido, o.type = tipo de filtro)
    const src = ctx.createBufferSource(), g = ctx.createGain(), fl = ctx.createBiquadFilter(); src.buffer = noiseBuf; src.loop = true;
    fl.type = o.type || 'bandpass'; fl.frequency.setValueAtTime(o.f || 1000, t); if (o.to) fl.frequency.exponentialRampToValueAtTime(o.to, t + dur); fl.Q.value = o.q || 1;
    const att = o.att || 0.004; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(fl); fl.connect(g); g.connect(o.bus || curBus); src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
  }
  const metal = (t, f, dur, peak) => [1, 2.76, 5.4, 8.9].forEach((m, i) => osc('sine', f * m, t, dur / (1 + i * 0.7), peak / (1 + i * 0.9)));
  const thump = (t, f, peak, dur = 0.22) => { osc('sine', f * 2.2, t, dur, peak, { to: f }); noise(t, 0.05, peak * 0.4, { type: 'lowpass', f: 600 }); };
  const now = () => ctx.currentTime;
  const gate = (key, ms) => { const t = performance.now(); if (t - (S['_g' + key] || 0) < ms) return false; S['_g' + key] = t; return true; };

  const gameFx = (fn, combat) => (...a) => { if (S.quiet) return; const p = curBus; curBus = combat ? cmbBus : sfxBus; try { return fn(...a); } finally { curBus = p; } }; // efectos de partida: mudos en el fondo del menú; los de combate van a su propio canal
  // ── voces medievales: metales, timbales, campana, platillo y multitud ──
  function brass(t, m, dur, v, o = {}) { // trompeta (o cuerno si o.horn): dientes de sierra con filtro que "abre" al atacar, formante y vibrato retardado
    const f = mtof(m), bus = o.bus || curBus, g = ctx.createGain(), lp = ctx.createBiquadFilter(), fm = ctx.createBiquadFilter(), vib = ctx.createOscillator(), vg = ctx.createGain();
    lp.type = 'lowpass'; lp.Q.value = 1.2; lp.frequency.setValueAtTime(f * 1.4, t); lp.frequency.linearRampToValueAtTime(Math.min(9000, f * (o.horn ? 3.2 : 6)), t + (o.att || 0.07)); lp.frequency.setTargetAtTime(f * (o.horn ? 2.2 : 3.6), t + (o.att || 0.07), 0.25);
    fm.type = 'peaking'; fm.frequency.value = o.horn ? 520 : 1250; fm.gain.value = 7; fm.Q.value = 1.1;
    vib.frequency.value = 5.4; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.005, t + Math.min(dur * 0.6, 0.35)); vib.connect(vg);
    const att = o.att || 0.05; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.11 * v, t + att); g.gain.setValueAtTime(0.1 * v, t + Math.max(att, dur - 0.1)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.08);
    [[1, 0], [1.004, 6], [o.horn ? 0.5 : 2, -4]].forEach(([r, det], i) => { const od = ctx.createOscillator(), og = ctx.createGain(); od.type = i === 2 && !o.horn ? 'square' : 'sawtooth'; od.frequency.value = f * r; od.detune.value = det; og.gain.value = i === 2 ? 0.35 : 1; vg.connect(od.frequency); od.connect(og); og.connect(lp); od.start(t); od.stop(t + dur + 0.2); });
    lp.connect(fm); fm.connect(g); g.connect(bus); vib.start(t); vib.stop(t + dur + 0.2);
    noise(t, 0.06, 0.05 * v, { f: f * 3, q: 1.5, bus }); // "blat" del ataque
  }
  const timp = (t, f, v, bus) => { osc('sine', f * 1.9, t, 0.6, 0.4 * v, { to: f, bus: bus || curBus }); osc('sine', f * 3.1, t, 0.18, 0.1 * v, { to: f * 2, bus: bus || curBus }); noise(t, 0.09, 0.14 * v, { type: 'lowpass', f: 900, bus: bus || curBus }); };
  const bell = (t, m, v, dur = 2.4) => { const f = mtof(m); [[1, 1], [2.01, 0.5], [2.76, 0.4], [4.07, 0.25], [5.43, 0.15]].forEach(([r, a], i) => osc('sine', f * r, t, dur / (1 + i * 0.6), 0.07 * v * a)); noise(t, 0.04, 0.05 * v, { type: 'highpass', f: 4000 }); };
  const crash = (t, v, dur = 1.6) => { noise(t, dur, 0.16 * v, { type: 'highpass', f: 5200, att: 0.01 }); noise(t, dur * 0.6, 0.08 * v, { f: 8500, q: 0.8, att: 0.02 }); };
  const cheer = (t, dur, v) => { [1100, 1800, 2700].forEach((f, i) => noise(t + i * 0.05, dur, 0.05 * v, { f, q: 1.4, att: dur * 0.35 })); for (let k = 0; k < 7; k++) osc('sawtooth', 300 + Math.random() * 220, t + Math.random() * dur * 0.6, 0.35, 0.012 * v, { to: 360 + Math.random() * 220, lp: 1800, att: 0.08 }); };
  const roll = (t, dur, v) => { for (let x = 0; x < dur; x += 0.055) { noise(t + x, 0.05, (0.04 + 0.1 * (x / dur)) * v, { f: 2200, q: 0.8, att: 0.002 }); } };

  // ── efectos ──
  S.beep = (freq, dur = 0.08, type = 'square', vol = 0.05) => { if (!ready()) return; osc(type, freq, now(), dur, vol * 2.2, { lp: 5000 }); };
  S.tone = (freq, dur, type, vol) => { if (!ready()) return; osc(type, freq, now(), dur, vol * 2, { att: 0.08, bus: sfxBus }); };
  S.click = () => { if (!ready() || !gate('click', 40)) return; const t = now(); osc('triangle', 1500, t, 0.05, 0.12, { to: 900 }); thump(t, 120, 0.12, 0.07); };
  S.select = () => { if (!ready() || !gate('sel', 60)) return; const t = now(); osc('triangle', 660, t, 0.09, 0.12); osc('sine', 990, t + 0.04, 0.1, 0.09); };
  S.send = () => { if (!ready()) return; const t = now(); noise(t, 0.28, 0.14, { f: 500, to: 2600, q: 1.2, att: 0.05 }); timp(t, 82, 0.45); brass(t + 0.05, 55, 0.2, 0.55, { horn: true, att: 0.03 }); brass(t + 0.2, 62, 0.28, 0.5, { horn: true, att: 0.03 }); };
  S.clash = () => { if (!ready() || !gate('clash', 90)) return; const t = now(), f = 1400 + Math.random() * 900; noise(t, 0.09, 0.22, { f: 3400, q: 3 }); metal(t, f, 0.34, 0.07); thump(t, 70 + Math.random() * 20, 0.16, 0.12); };
  S.arrow = () => { if (!ready() || !gate('arrow', 70)) return; const t = now(); noise(t, 0.14, 0.1, { f: 4500, to: 1800, q: 2, att: 0.01 }); osc('sine', 1700, t, 0.1, 0.05, { to: 600 }); };
  S.up = () => { if (!ready()) return; const t = now(); [0, 0.13].forEach((d, i) => { metal(t + d, 880 + i * 120, 0.28, 0.1); thump(t + d, 110, 0.1, 0.08); }); brass(t + 0.26, 72, 0.12, 0.7); brass(t + 0.38, 79, 0.4, 0.8); bell(t + 0.38, 91, 0.6, 1.4); };
  S.wall = () => { if (!ready()) return; const t = now(); thump(t, 62, 0.32, 0.34); noise(t, 0.3, 0.14, { type: 'lowpass', f: 900, to: 200 }); [0.12, 0.22].forEach((d) => thump(t + d, 90, 0.16, 0.12)); osc('triangle', 392, t + 0.34, 0.22, 0.08); };
  S.coin = () => { if (!ready() || !gate('coin', 80)) return; const t = now(); osc('sine', 1319, t, 0.1, 0.1); osc('sine', 1760, t + 0.07, 0.35, 0.1); metal(t + 0.07, 2637, 0.3, 0.03); };
  S.capture = () => { if (!ready() || !gate('cap', 220)) return; const t = now(); // conquista: pequeña fanfarria de trompetas con timbal, banderola y campana
    [[67, 0, 0.12], [72, 0.11, 0.12], [76, 0.22, 0.55]].forEach(([m, d, l]) => { brass(t + d, m, l, 0.9); brass(t + d, m - 7, l, 0.5); });
    timp(t, 98, 0.8); timp(t + 0.22, 98, 0.9); noise(t, 0.3, 0.1, { f: 900, to: 3000, q: 0.9, att: 0.1 }); bell(t + 0.22, 88, 0.7, 1.6); crash(t + 0.22, 0.35, 0.9); };
  S.lose = () => { if (!ready()) return; const t = now(); // pierdes un edificio: cuerno grave descendente y golpe sordo
    brass(t, 52, 0.4, 0.8, { horn: true, att: 0.06 }); brass(t + 0.38, 48, 0.7, 0.8, { horn: true, att: 0.06 }); timp(t, 58, 0.9); timp(t + 0.38, 52, 0.8); bell(t, 55, 0.5, 1.8); };
  S.victory = () => { if (!ready()) return; const t = now(); // fanfarria de victoria: dos trompetas a tercera, cuernos, timbales, platillo, campanas y multitud
    [[67, 0, 0.15], [67, 0.18, 0.15], [67, 0.36, 0.15], [72, 0.54, 0.55], [71, 1.15, 0.2], [72, 1.4, 0.22], [76, 1.65, 1.5]].forEach(([m, d, l]) => { brass(t + d, m, l, 1); brass(t + d, m - 4 - (m > 71 ? 1 : 0), l, 0.75); brass(t + d, m - 12, l, 0.5, { horn: true }); });
    [0, 0.36, 0.54, 1.4, 1.65].forEach((d) => timp(t + d, d > 1.5 ? 73 : 98, 0.9)); roll(t + 0.9, 0.55, 0.9); crash(t + 1.65, 0.9, 2.2);
    [84, 88, 91, 96].forEach((m, i) => bell(t + 1.7 + i * 0.12, m, 0.8, 2.6)); cheer(t + 1.7, 2.2, 1); };
  const endM = (k, ms) => { if (S.mode === 'game' && !S.quiet && !S.noEnd) setTimeout(() => { if (S.mode === 'game') S.endTheme(k); }, ms); };
  S.defeat = () => { if (!ready()) return; const t = now(); // marcha fúnebre: cuernos descendentes, redoble apagado y campana de duelo
    [[55, 0, 0.5], [53, 0.55, 0.5], [51, 1.1, 0.5], [43, 1.7, 1.8]].forEach(([m, d, l]) => { brass(t + d, m, l, 0.9, { horn: true, att: 0.1 }); brass(t + d, m - 7, l, 0.6, { horn: true, att: 0.1 }); });
    [0, 0.55, 1.1, 1.7].forEach((d) => timp(t + d, 55, 0.8)); roll(t + 1.2, 0.5, 0.5); [0, 0.9, 1.8].forEach((d) => bell(t + d, 43, 0.9, 3)); };
  S.horn = () => { if (!ready()) return; const t = now(); // cuerno de guerra al empezar: dos notas graves que crecen, con timbal y eco
    brass(t, 43, 0.9, 1, { horn: true, att: 0.28 }); brass(t, 50, 0.9, 0.7, { horn: true, att: 0.28 }); brass(t + 0.85, 50, 1.3, 1, { horn: true, att: 0.2 }); brass(t + 0.85, 55, 1.3, 0.6, { horn: true, att: 0.2 }); timp(t + 0.85, 65, 0.9); timp(t + 1.15, 65, 0.6); };
  S.spell = (kind) => {
    if (!ready()) return; const t = now();
    if (kind === 'meteor') { noise(t, 0.9, 0.3, { type: 'lowpass', f: 3000, to: 120, att: 0.2 }); thump(t + 0.55, 45, 0.5, 0.7); noise(t + 0.55, 0.5, 0.25, { type: 'lowpass', f: 1200, to: 150 }); }
    else if (kind === 'bolt') { noise(t, 0.12, 0.3, { type: 'highpass', f: 2500 }); noise(t + 0.08, 0.5, 0.2, { type: 'lowpass', f: 500, to: 80 }); osc('sawtooth', 900, t, 0.25, 0.08, { to: 80 }); }
    else { [523, 659, 784, 1047, 1319].forEach((f, i) => osc('sine', f, t + i * 0.06, 0.5, 0.08)); noise(t, 0.5, 0.05, { f: 6000, q: 0.5, att: 0.2 }); }
  };
  ['clash', 'arrow', 'send', 'wall', 'spell'].forEach((k) => { S[k] = gameFx(S[k], true); });
  ['capture', 'lose', 'up', 'horn', 'victory', 'defeat'].forEach((k) => { S[k] = gameFx(S[k], false); });
  { const v0 = S.victory, d0 = S.defeat; S.victory = () => { v0(); endM('victory', 3300); }; S.defeat = () => { d0(); endM('defeat', 4200); }; } // tras la fanfarria, suena la música de victoria o de derrota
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
  THEMES.victory = { bpm: 112, root: 60, scale: [0, 2, 4, 5, 7, 9, 11], prog: [[60, 64, 67], [67, 71, 74], [57, 60, 64], [65, 69, 72], [60, 64, 67], [67, 71, 74], [65, 69, 72], [60, 64, 67]], drums: 0.7, flute: 0.3, lute: 1, lead: 'brass', drone: 0, frame: 0.7, harp: 0.8, bells: 0.6 };
  THEMES.defeat = { bpm: 56, root: 50, scale: [0, 2, 3, 5, 7, 8, 10], prog: [[50, 53, 57], [46, 50, 53], [48, 52, 55], [45, 48, 52], [50, 53, 57], [46, 50, 53], [45, 48, 52], [50, 53, 57]], drums: 0.3, flute: 0, lute: 0.2, lead: 'horn', drone: 1.4, frame: 0, harp: 0.35, bells: 0.8 };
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
        if (T.lead === 'brass' || T.lead === 'horn') { brass(tt, scaleNote(d + oct), b * BEAT * 0.96, v * (T.lead === 'horn' ? 0.7 : 0.8), { bus: musBus, horn: T.lead === 'horn', att: 0.06 }); if (T.lead === 'brass') brass(tt, scaleNote(d + oct - 2), b * BEAT * 0.96, v * 0.45, { bus: musBus, att: 0.06 }); tt += b * BEAT; return; }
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
    if (!menu && I > 0.55 && inBar === 0 && bar % 4 === 0) { brass(t, chord[0] - 12, BEAT * 3.6, 0.55 * I, { horn: true, att: 0.5, bus: musBus }); brass(t, chord[2] - 12, BEAT * 3.6, 0.4 * I, { horn: true, att: 0.5, bus: musBus }); } // cuernos de guerra cuando arrecia el combate
    if (T.bells && inBar === 0 && bar % 4 === 0) bell(t, chord[0] + (T === THEMES.defeat ? 12 : 24), 0.5 * T.bells, 3); // campanas de la pieza de victoria o de duelo
    if (menu && inBar === 0 && bar === 4) bell(t, chord[0] + 24, 0.35, 3); // campana lejana en el menú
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
    const m = mode === true ? 'game' : mode || null; if (T === THEMES.victory || T === THEMES.defeat) S.theme(null);
    if (m === S.mode && timer) return;
    S.mode = m; if (!m) { clearInterval(timer); timer = null; return; }
    init(); if (!timer) { next = ctx ? ctx.currentTime + 0.2 : 0; timer = setInterval(schedule, 120); }
  };
  S.theme = (id) => { // cambia la pieza (vista previa de un modo); sin id vuelve a la base
    const n = THEMES[id] || THEMES.base; if (n === T) return; T = n; BEAT = 60 / T.bpm; beat = 0; leadNote = 0; if (ctx) next = ctx.currentTime + 0.15;
  };
  S.endTheme = (k) => { S.theme(k); };
  S.curTheme = () => Object.keys(THEMES).find((k) => THEMES[k] === T);
  S.setIntensity = (x) => { S.intensity = Math.max(0, Math.min(1, x)); };
  return S;
})();
