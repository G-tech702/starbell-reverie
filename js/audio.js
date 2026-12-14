/* =========================================================
   星铃物语 · 音频引擎
   纯 WebAudio 合成：背景音乐、技能音效、环境音色
   无任何外部音频文件，离线可用
   ========================================================= */
(function () {
  'use strict';

  var AC = window.AudioContext || window.webkitAudioContext;
  var S = {
    ctx: null, master: null, musicBus: null, sfxBus: null, delay: null,
    noise: null, timer: null, mode: 'none', step: 0, nextTime: 0,
    muted: false, volume: 0.78, ready: false
  };

  var MODES = {
    title:   { bpm: 66,  volume: 0.70, drums: false, lead: 0.045, arp: 0.052, pad: 0.03 },
    explore: { bpm: 92,  volume: 0.74, drums: true,  lead: 0.058, arp: 0.056, pad: 0.03 },
    boss:    { bpm: 146, volume: 0.60, drums: true,  lead: 0.062, arp: 0.048, pad: 0.025 }
  };

  // D 大调 / B 小调
  var PROG = {
    title: [
      { pad: [50, 57, 61, 66], arp: [62, 66, 69, 73], bass: 38 },
      { pad: [47, 54, 57, 62], arp: [59, 62, 66, 69], bass: 35 },
      { pad: [43, 50, 54, 59], arp: [55, 59, 62, 66], bass: 31 },
      { pad: [45, 52, 55, 61], arp: [57, 61, 64, 67], bass: 33 }
    ],
    explore: [
      { pad: [50, 57, 61, 66], arp: [62, 66, 69, 73], bass: 38 },
      { pad: [47, 54, 57, 62], arp: [59, 62, 66, 69], bass: 35 },
      { pad: [43, 50, 54, 59], arp: [55, 59, 62, 66], bass: 31 },
      { pad: [45, 52, 55, 61], arp: [57, 61, 64, 67], bass: 33 }
    ],
    boss: [
      { pad: [47, 54, 59, 62], arp: [59, 62, 66, 69], bass: 35 },
      { pad: [43, 50, 55, 59], arp: [55, 59, 62, 67], bass: 31 },
      { pad: [40, 47, 52, 55], arp: [52, 55, 59, 64], bass: 28 },
      { pad: [42, 49, 54, 58], arp: [54, 58, 61, 66], bass: 30 }
    ]
  };

  // [step, midi, lengthInSteps]
  var LEAD = {
    title: [
      [[0, 78, 4], [4, 81, 2], [6, 83, 4], [10, 81, 2], [12, 78, 4]],
      [[0, 76, 2], [2, 78, 2], [4, 81, 4], [8, 78, 2], [10, 76, 2], [12, 74, 4]],
      [[0, 79, 4], [4, 78, 2], [6, 76, 4], [10, 74, 2], [12, 76, 4]],
      [[0, 78, 2], [2, 81, 2], [4, 76, 4], [8, 73, 2], [10, 74, 2], [12, 74, 6]]
    ],
    explore: [
      [[0, 78, 4], [4, 81, 2], [6, 83, 4], [10, 81, 2], [12, 78, 4]],
      [[0, 76, 2], [2, 78, 2], [4, 81, 4], [8, 78, 2], [10, 76, 2], [12, 74, 4]],
      [[0, 79, 4], [4, 78, 2], [6, 76, 4], [10, 74, 2], [12, 76, 4]],
      [[0, 78, 2], [2, 81, 2], [4, 76, 4], [8, 73, 2], [10, 74, 2], [12, 74, 6]]
    ],
    boss: [
      [[0, 71, 2], [2, 78, 2], [4, 76, 2], [6, 74, 2], [8, 78, 2], [10, 81, 2], [12, 78, 2], [14, 76, 2]],
      [[0, 74, 2], [2, 79, 2], [4, 78, 2], [6, 74, 2], [8, 71, 2], [10, 74, 2], [12, 76, 2], [14, 74, 2]],
      [[0, 76, 2], [2, 79, 2], [4, 83, 2], [6, 81, 2], [8, 78, 2], [10, 76, 2], [12, 78, 2], [14, 81, 2]],
      [[0, 78, 2], [2, 81, 2], [4, 78, 2], [6, 76, 2], [8, 74, 2], [10, 78, 2], [12, 73, 2], [14, 78, 2]]
    ]
  };

  var ARP_PATTERN = [0, 1, 2, 1, 3, 2, 1, 2];

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function now() { return S.ctx ? S.ctx.currentTime : 0; }
  function out() { return S.sfxBus || S.master; }

  function init() {
    if (S.ctx) {
      if (S.ctx.state === 'suspended') { try { S.ctx.resume(); } catch (e) { } }
      return S.ctx;
    }
    if (!AC) { return null; }
    try {
      var ctx = new AC();
      S.ctx = ctx;

      var master = ctx.createGain();
      master.gain.value = S.muted ? 0 : S.volume;
      var comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 24; comp.ratio.value = 3.2;
      comp.attack.value = 0.004; comp.release.value = 0.24;
      master.connect(comp); comp.connect(ctx.destination);
      S.master = master;

      var musicBus = ctx.createGain();
      musicBus.gain.value = 0.7;
      musicBus.connect(master);
      S.musicBus = musicBus;

      var sfxBus = ctx.createGain();
      sfxBus.gain.value = 0.88;
      sfxBus.connect(master);
      S.sfxBus = sfxBus;

      // 轻量回声，让拨弦与铃音更空灵
      var delay = ctx.createDelay(1.0);
      delay.delayTime.value = 0.34;
      var fb = ctx.createGain(); fb.gain.value = 0.24;
      var wet = ctx.createGain(); wet.gain.value = 0.2;
      delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(master);
      S.delay = delay;

      var len = Math.floor(ctx.sampleRate * 2);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) { data[i] = Math.random() * 2 - 1; }
      S.noise = buf;

      S.ready = true;
      if (S.mode !== 'none' && !S.timer) { startScheduler(true); }
      if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) { } }
      return ctx;
    } catch (e) {
      S.ctx = null; S.ready = false;
      return null;
    }
  }

  /* ---------------- 基础发声 ---------------- */
  function gainNode(vol, attack, dur, sustained, at) {
    var ctx = S.ctx;
    var g = ctx.createGain();
    var t = at === undefined ? now() : at;
    var peak = Math.max(vol, 0.0002);
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(0.0001, t);
    if (sustained) {
      var rel = Math.min(dur * 0.35, 1.2);
      var attackEnd = t + Math.min(attack, dur * 0.4);
      var decayEnd = Math.min(t + dur * 0.6, attackEnd + 0.9);
      var releaseStart = Math.max(t + dur - rel, decayEnd + 0.02);
      var low = Math.max(peak * 0.7, 0.0002);
      g.gain.exponentialRampToValueAtTime(peak, attackEnd);
      g.gain.exponentialRampToValueAtTime(low, decayEnd);
      g.gain.setValueAtTime(low, releaseStart);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    } else {
      g.gain.exponentialRampToValueAtTime(peak, t + Math.min(attack, dur * 0.9));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    }
    return g;
  }

  function tone(freq, dur, opts) {
    opts = opts || {};
    if (!init()) return;
    var ctx = S.ctx, t = now() + (opts.delay || 0);
    var osc = ctx.createOscillator();
    var g = gainNode(opts.vol === undefined ? 0.08 : opts.vol, opts.attack || 0.006, dur, !!opts.sustained, t);
    osc.type = opts.type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (opts.to) { osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.to), t + dur); }
    osc.connect(g);
    if (opts.pan && ctx.createStereoPanner) {
      var p = ctx.createStereoPanner(); p.pan.value = clamp(opts.pan, -1, 1);
      g.connect(p); p.connect(opts.dest || out());
    } else {
      g.connect(opts.dest || out());
    }
    if (opts.send && S.delay) {
      var s = ctx.createGain(); s.gain.value = 0.34;
      g.connect(s); s.connect(S.delay);
    }
    osc.start(t); osc.stop(t + dur + 0.04);
    return g;
  }

  function noiseBurst(dur, opts) {
    opts = opts || {};
    if (!init()) return;
    var ctx = S.ctx, t = now() + (opts.delay || 0);
    if (!S.noise) return;
    var src = ctx.createBufferSource(); src.buffer = S.noise;
    var f = ctx.createBiquadFilter();
    f.type = opts.type || 'highpass';
    f.frequency.setValueAtTime(opts.freq || 1400, t);
    if (opts.to) { f.frequency.exponentialRampToValueAtTime(Math.max(30, opts.to), t + dur); }
    f.Q.value = opts.q === undefined ? 0.8 : opts.q;
    var g = ctx.createGain();
    var v = opts.vol === undefined ? 0.08 : opts.vol;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + (opts.attack || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g);
    if (opts.pan && ctx.createStereoPanner) {
      var p = ctx.createStereoPanner(); p.pan.value = clamp(opts.pan, -1, 1);
      g.connect(p); p.connect(opts.dest || out());
    } else {
      g.connect(opts.dest || out());
    }
    src.start(t); src.stop(t + dur + 0.03);
  }

  function noteAt(midiNote, t, dur, opts) {
    opts = opts || {};
    if (!S.ctx) return;
    var ctx = S.ctx, osc = ctx.createOscillator(), g = ctx.createGain();
    var freq = midi(midiNote);
    var vol = opts.vol === undefined ? 0.06 : opts.vol;
    var attack = opts.attack || 0.006;
    var attackEnd = t + Math.min(attack, dur * 0.4);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(vol, 0.0002), attackEnd);
    if (opts.sustained) {
      var rel = Math.min(dur * 0.35, 1.2);
      var decayEnd = Math.min(t + dur * 0.6, attackEnd + 0.8);
      var releaseStart = Math.max(t + dur - rel, decayEnd + 0.02);
      var low = Math.max(vol * 0.7, 0.0002);
      g.gain.exponentialRampToValueAtTime(low, decayEnd);
      g.gain.setValueAtTime(low, releaseStart);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    } else {
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    }
    osc.type = opts.type || 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    if (opts.detune) osc.detune.value = opts.detune;
    var node = osc;
    if (opts.filter) {
      var f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = opts.filter; f.Q.value = 0.4;
      osc.connect(f); node = f;
    }
    node.connect(g);
    var dest = opts.dest || S.musicBus;
    if (opts.pan && ctx.createStereoPanner) {
      var p = ctx.createStereoPanner(); p.pan.value = clamp(opts.pan, -1, 1);
      g.connect(p); p.connect(dest);
    } else {
      g.connect(dest);
    }
    if (opts.send && S.delay) {
      var s = ctx.createGain(); s.gain.value = opts.send;
      g.connect(s); s.connect(S.delay);
    }
    osc.start(t); osc.stop(t + dur + 0.04);
  }

  /* ---------------- 背景音乐 ---------------- */
  function startScheduler(reset) {
    if (!S.ctx) return;
    if (S.timer) { clearInterval(S.timer); S.timer = null; }
    if (reset) { S.step = 0; S.nextTime = S.ctx.currentTime + 0.09; }
    S.timer = setInterval(schedule, 25);
  }

  function schedule() {
    if (!S.ctx || S.mode === 'none') return;
    var conf = MODES[S.mode];
    if (!conf) return;
    if (S.nextTime < S.ctx.currentTime - 0.35) { S.nextTime = S.ctx.currentTime + 0.06; }
    var guard = 0;
    while (S.nextTime < S.ctx.currentTime + 0.18 && guard++ < 12) {
      var stepDur = 60 / conf.bpm / 4; // 十六分音符
      playStep(S.step, S.nextTime, S.mode, conf, stepDur);
      S.nextTime += stepDur;
      S.step = (S.step + 1) % 64;
    }
  }

  function playStep(step, t, mode, conf, stepDur) {
    var bar = Math.floor(step / 16) % 4;
    var s = step % 16;
    var chord = PROG[mode][bar];
    var barLen = stepDur * 16;
    var boss = mode === 'boss';

    // 柔和的铺底和弦
    if (s === 0) {
      for (var i = 0; i < chord.pad.length; i++) {
        noteAt(chord.pad[i], t, barLen * 1.18, {
          vol: conf.pad, type: 'triangle', attack: 0.5, sustained: true,
          filter: boss ? 1150 : 900, detune: i * 2, pan: (i - 1.5) * 0.2
        });
      }
      noteAt(chord.bass, t, barLen * 0.72, {
        vol: boss ? 0.13 : 0.08, type: 'sine', attack: 0.02, filter: 500
      });
    }

    // 拨弦琶音
    if (s % 2 === 0) {
      var arpIdx = ARP_PATTERN[(s / 2) % ARP_PATTERN.length];
      var arpNote = chord.arp[arpIdx] + (boss && (s % 8 === 6) ? 12 : 0);
      noteAt(arpNote, t, stepDur * (boss ? 1.2 : 2.0), {
        vol: conf.arp * (boss ? 0.9 : 1), type: boss ? 'sawtooth' : 'triangle',
        attack: 0.006, filter: boss ? 2400 : 3200, send: S.delay ? 0.34 : 0,
        pan: ((s / 2) % 2 === 0 ? -0.28 : 0.28)
      });
      if (!boss && mode !== 'title' && s % 4 === 2) {
        noteAt(arpNote + 12, t, stepDur * 1.4, {
          vol: conf.arp * 0.28, type: 'sine', attack: 0.006, send: 0.22, pan: 0.38
        });
      }
    }

    // 主旋律
    var lead = LEAD[mode][bar];
    for (var j = 0; j < lead.length; j++) {
      if (lead[j][0] === s) {
        var len = lead[j][2] * stepDur * (boss ? 0.86 : 0.94);
        noteAt(lead[j][1], t, len, {
          vol: conf.lead, type: boss ? 'sawtooth' : 'triangle', attack: 0.008,
          filter: boss ? 1800 : 3000, send: S.delay ? 0.28 : 0, pan: 0.08
        });
        if (!boss) {
          noteAt(lead[j][1] + 12, t, len * 0.7, {
            vol: conf.lead * 0.2, type: 'sine', attack: 0.006, send: 0.2, pan: -0.25
          });
        }
      }
    }

    // 轻打击乐
    if (conf.drums) {
      if (boss) {
        if (s === 0 || s === 3 || s === 8 || s === 11) {
          toneAtMusic(150, 0.16, 0.19, 46, 'sine', t);
        }
        if (s === 4 || s === 12) {
          noteNoiseAt(t, 0.14, 0.08, 'highpass', 1500);
          noteAt(48, t, 0.1, { vol: 0.06, type: 'triangle', attack: 0.002, dest: S.musicBus });
        }
        if (s % 2 === 0) { noteNoiseAt(t, s === 14 ? 0.08 : 0.03, s === 14 ? 0.035 : 0.022, 'highpass', 6800); }
        if (s === 0) {
          for (var k = 0; k < 3; k++) {
            noteAt(chord.pad[k] + 12, t, stepDur * 1.6, {
              vol: 0.036, type: 'sawtooth', attack: 0.004, filter: 1700, pan: (k - 1) * 0.3
            });
          }
        }
      } else {
        if (s % 4 === 2) { noteNoiseAt(t, 0.035, 0.014, 'highpass', 7200); }
        if (s === 4 || s === 12) { noteNoiseAt(t, 0.07, 0.022, 'bandpass', 1700, 1.4); }
        if (s === 0 || s === 8) toneAtMusic(105, 0.18, 0.085, 40, 'sine', t);
      }
    } else if (s === 0) {
      // 标题界面：一声遥远的风铃
      noteAt(chord.arp[0] + 24, t + barLen * 0.5, stepDur * 4, {
        vol: 0.028, type: 'sine', attack: 0.01, send: 0.4, pan: 0.35
      });
    }
  }

  function toneAtMusic(freq, dur, vol, toFreq, type, t) {
    if (!S.ctx) return;
    var osc = S.ctx.createOscillator(), g = S.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (toFreq) osc.frequency.exponentialRampToValueAtTime(toFreq, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(S.musicBus);
    osc.start(t); osc.stop(t + dur + 0.03);
  }

  function noteNoiseAt(t, dur, vol, type, freq, q) {
    if (!S.ctx || !S.noise) return;
    var src = S.ctx.createBufferSource(); src.buffer = S.noise;
    var f = S.ctx.createBiquadFilter(); f.type = type || 'highpass'; f.frequency.value = freq || 1800; f.Q.value = q || 0.8;
    var g = S.ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(S.musicBus);
    src.start(t); src.stop(t + dur + 0.02);
  }

  /* ---------------- 音效 ---------------- */
  function sfx(name, arg) {
    if (!S.ctx) { init(); }
    if (!S.ctx) return;
    if (S.ctx.state === 'suspended') { try { S.ctx.resume(); } catch (e) { } }
    switch (name) {
      case 'ui':
        tone(640, 0.07, { type: 'sine', vol: 0.055, to: 880 });
        break;
      case 'hover':
        tone(880, 0.045, { type: 'sine', vol: 0.025, to: 1040 });
        break;
      case 'slash': {
        var c = arg || 0;
        noiseBurst(0.15, { type: 'bandpass', freq: 2800 + c * 420, to: 700, q: 1.2, vol: 0.12 });
        tone(1280 - c * 90, 0.13, { type: 'triangle', vol: 0.05, to: 380 });
        if (c === 2) {
          tone(560, 0.28, { type: 'sine', vol: 0.06, to: 1280 });
          noiseBurst(0.32, { type: 'bandpass', freq: 1200, to: 3800, q: 0.8, vol: 0.07, delay: 0.04 });
        }
        break;
      }
      case 'hit':
        tone(190, 0.1, { type: 'square', vol: 0.075, to: 70 });
        noiseBurst(0.07, { type: 'bandpass', freq: 900, q: 1.4, vol: 0.07 });
        break;
      case 'crit':
        tone(210, 0.12, { type: 'square', vol: 0.08, to: 68 });
        noiseBurst(0.1, { type: 'bandpass', freq: 1300, q: 1.2, vol: 0.09 });
        tone(1320, 0.22, { type: 'sine', vol: 0.06, to: 1760, send: false });
        break;
      case 'hurt':
        tone(260, 0.28, { type: 'sawtooth', vol: 0.09, to: 82 });
        noiseBurst(0.12, { type: 'lowpass', freq: 800, q: 0.5, vol: 0.1 });
        break;
      case 'jump':
        tone(360, 0.16, { type: 'sine', vol: 0.06, to: 760 });
        noiseBurst(0.08, { type: 'highpass', freq: 2500, vol: 0.025 });
        break;
      case 'land':
        tone(110, 0.14, { type: 'sine', vol: 0.08, to: 52 });
        noiseBurst(0.08, { type: 'lowpass', freq: 420, vol: 0.04 });
        break;
      case 'dash':
        noiseBurst(0.22, { type: 'bandpass', freq: 500, to: 2600, q: 1.8, vol: 0.12 });
        tone(300, 0.2, { type: 'sine', vol: 0.045, to: 880 });
        break;
      case 'bell': {
        var notes = [86, 90, 93];
        for (var i = 0; i < notes.length; i++) {
          tone(midi(notes[i]), 0.8, { type: 'sine', vol: 0.07 - i * 0.012, delay: i * 0.06, send: true });
          tone(midi(notes[i] + 12), 0.45, { type: 'triangle', vol: 0.018, delay: i * 0.06, send: true });
        }
        break;
      }
      case 'allBells': {
        var seq = [74, 78, 81, 86, 90, 93, 98];
        for (var b = 0; b < seq.length; b++) {
          tone(midi(seq[b]), 0.9, { type: 'sine', vol: 0.075, delay: b * 0.075, send: true, pan: (b % 2 ? 0.25 : -0.25) });
        }
        break;
      }
      case 'orb':
        tone(880, 0.12, { type: 'sine', vol: 0.05, to: 1320 });
        tone(1320, 0.18, { type: 'triangle', vol: 0.025, delay: 0.05, to: 1760 });
        break;
      case 'skill':
        noiseBurst(0.28, { type: 'bandpass', freq: 600, to: 3800, q: 2, vol: 0.11 });
        tone(420, 0.28, { type: 'triangle', vol: 0.075, to: 1560 });
        tone(1560, 0.36, { type: 'sine', vol: 0.04, to: 880, delay: 0.06, send: true });
        break;
      case 'skillHit':
        tone(820, 0.28, { type: 'sine', vol: 0.06, to: 280 });
        noiseBurst(0.2, { type: 'bandpass', freq: 1800, to: 500, q: 1.2, vol: 0.09 });
        break;
      case 'ultStart': {
        noiseBurst(0.7, { type: 'bandpass', freq: 350, to: 3600, q: 1.6, vol: 0.15, attack: 0.2 });
        var chord = [62, 69, 74, 78, 81, 86];
        for (var u = 0; u < chord.length; u++) {
          tone(midi(chord[u]), 0.8, { type: 'triangle', vol: 0.06, delay: u * 0.045, to: midi(chord[u] + 12), send: true });
        }
        break;
      }
      case 'ultHit':
        tone(72, 0.7, { type: 'sine', vol: 0.22, to: 32 });
        noiseBurst(0.9, { type: 'lowpass', freq: 1800, to: 180, q: 0.6, vol: 0.2 });
        for (var h = 0; h < 5; h++) {
          tone([1046, 1318, 1568, 2093, 2637][h], 0.7, { type: 'sine', vol: 0.05, delay: 0.04 * h, send: true });
        }
        break;
      case 'enemyCast':
        noiseBurst(0.28, { type: 'bandpass', freq: 360, to: 1400, q: 1.5, vol: 0.055 });
        tone(250, 0.25, { type: 'triangle', vol: 0.04, to: 540 });
        break;
      case 'bossCast':
        tone(150, 0.4, { type: 'sawtooth', vol: 0.065, to: 340 });
        noiseBurst(0.42, { type: 'bandpass', freq: 300, to: 1500, q: 1.6, vol: 0.08 });
        break;
      case 'bossAoe':
        tone(96, 0.5, { type: 'sine', vol: 0.1, to: 58 });
        break;
      case 'explode':
        tone(70, 0.5, { type: 'sine', vol: 0.16, to: 32 });
        noiseBurst(0.45, { type: 'lowpass', freq: 1400, to: 160, q: 0.7, vol: 0.15 });
        break;
      case 'enemyDie':
        tone(420, 0.32, { type: 'triangle', vol: 0.075, to: 90 });
        noiseBurst(0.24, { type: 'bandpass', freq: 2000, to: 400, q: 0.9, vol: 0.075 });
        break;
      case 'bossPhase':
        tone(64, 0.9, { type: 'sawtooth', vol: 0.14, to: 40 });
        noiseBurst(0.9, { type: 'lowpass', freq: 1200, to: 220, q: 0.5, vol: 0.16, attack: 0.2 });
        tone(1046, 0.6, { type: 'sine', vol: 0.055, to: 1568, delay: 0.22, send: true });
        break;
      case 'bossDie':
        tone(60, 1.8, { type: 'sine', vol: 0.22, to: 28 });
        noiseBurst(1.8, { type: 'lowpass', freq: 2200, to: 100, q: 0.5, vol: 0.22, attack: 0.05 });
        for (var d = 0; d < 8; d++) {
          tone(midi([74, 78, 81, 86, 90, 93, 98, 102][d]), 1.4, { type: 'sine', vol: 0.065, delay: 0.12 + d * 0.1, send: true });
        }
        break;
      case 'win': {
        var winSeq = [74, 78, 81, 86, 90, 93, 98];
        for (var w = 0; w < winSeq.length; w++) {
          tone(midi(winSeq[w]), 0.55, { type: 'triangle', vol: 0.08, delay: w * 0.11, send: true });
          tone(midi(winSeq[w] - 12), 0.7, { type: 'sine', vol: 0.04, delay: w * 0.11 });
        }
        break;
      }
      case 'lose': {
        var loseSeq = [74, 71, 67, 64, 59];
        for (var l = 0; l < loseSeq.length; l++) {
          tone(midi(loseSeq[l]), 0.9, { type: 'triangle', vol: 0.065, delay: l * 0.22, to: midi(loseSeq[l] - 5) });
        }
        break;
      }
      case 'deny':
        tone(180, 0.07, { type: 'square', vol: 0.045, to: 140 });
        tone(140, 0.09, { type: 'square', vol: 0.04, delay: 0.09, to: 100 });
        break;
      case 'portal':
        noiseBurst(0.9, { type: 'bandpass', freq: 250, to: 2200, q: 2, vol: 0.1, attack: 0.4 });
        break;
      default:
        break;
    }
  }

  /* ---------------- 控制接口 ---------------- */
  function setMode(mode) {
    if (S.mode === mode && (S.timer || mode === 'none')) return;
    S.mode = mode;
    if (mode === 'none') {
      if (S.timer) { clearInterval(S.timer); S.timer = null; }
      return;
    }
    if (!MODES[mode]) { S.mode = 'none'; return; }
    if (!S.ctx) { init(); }
    if (!S.ctx) return;
    S.musicBus.gain.cancelScheduledValues(S.ctx.currentTime);
    S.musicBus.gain.setTargetAtTime(MODES[mode].volume, S.ctx.currentTime, 0.4);
    startScheduler(true);
  }

  function setMuted(m) {
    S.muted = !!m;
    if (S.ctx) {
      var t = S.ctx.currentTime;
      S.master.gain.cancelScheduledValues(t);
      S.master.gain.setTargetAtTime(S.muted ? 0 : S.volume, t, 0.05);
    }
  }

  function setVolume(v) {
    S.volume = clamp(Number(v) || 0, 0, 1);
    if (S.ctx && !S.muted) {
      var t = S.ctx.currentTime;
      S.master.gain.cancelScheduledValues(t);
      S.master.gain.setTargetAtTime(S.volume, t, 0.05);
    }
  }

  function resume() {
    if (!S.ctx) init();
    if (S.ctx && S.ctx.state === 'suspended') { try { S.ctx.resume(); } catch (e) { } }
  }

  window.BellAudio = {
    init: init,
    resume: resume,
    sfx: sfx,
    setMode: setMode,
    setMuted: setMuted,
    isMuted: function () { return S.muted; },
    setVolume: setVolume,
    getVolume: function () { return S.volume; },
    getMode: function () { return S.mode; }
  };
})();
