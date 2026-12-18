(function (global) {
  'use strict';
  const XT = global.XianTu;
  const Engine = XT.Engine;

  /**
   * 零依赖 Web Audio API 古风音乐与音效引擎（7 首多器乐五声音阶曲目 + 13 种音效）
   * 音色：古筝拨弦 / 洞箫颤音 / 玉磬风铃 / 琵琶短拨 / 古鼓 / 温暖铺底
   * 完全离线兼容 file://，自动在用户首次点击后解锁 AudioContext
   */
  const TRACKS = {
    calm: {
      id: 'calm',
      name: '青云问道',
      desc: '闭关禅意 · 古筝与洞箫',
      tempoMs: 780,
      scaleMid: [293.66, 329.63, 369.99, 440.00, 493.88, 587.33], // D 宫
      scaleHigh: [587.33, 659.25, 739.99, 880.00, 987.77, 1174.66],
      bass: [146.83, 220.00, 185.00, 164.81],
      motifs: [
        [0, 2, 3, -1, 4, 3, 2, -1],
        [3, -1, 2, 1, 0, -1, 2, 3],
        [5, 3, 2, -1, 1, 2, 0, -1],
        [2, 3, 4, -1, 5, 3, 2, -1]
      ],
      lead: 'flute',
      drum: false,
      chimeProb: 0.14
    },
    east: {
      id: 'east',
      name: '沧澜春晓',
      desc: '东陵灵域 · 清润流水',
      tempoMs: 620,
      scaleMid: [392.00, 440.00, 493.88, 587.33, 659.25, 783.99], // G 宫
      scaleHigh: [783.99, 880.00, 987.77, 1174.66, 1318.51, 1567.98],
      bass: [196.00, 146.83, 164.81, 196.00],
      motifs: [
        [0, 1, 2, 4, 3, 2, 1, -1],
        [2, 3, 5, 4, 3, -1, 2, 0],
        [0, 2, 3, 2, 1, 0, -1, 2],
        [4, 3, 2, 3, 5, -1, 4, 2]
      ],
      lead: 'flute',
      drum: false,
      chimeProb: 0.20
    },
    dusk: {
      id: 'dusk',
      name: '落霞孤鹜',
      desc: '落霞古域 · 苍凉箫吟',
      tempoMs: 740,
      scaleMid: [220.00, 261.63, 293.66, 329.63, 392.00, 440.00], // A 羽
      scaleHigh: [440.00, 523.25, 587.33, 659.25, 783.99, 880.00],
      bass: [110.00, 130.81, 146.83, 164.81],
      motifs: [
        [0, -1, 3, 2, 1, -1, 0, -1],
        [4, 3, 2, 3, 1, -1, 0, 2],
        [5, -1, 4, 3, 2, 1, 0, -1],
        [1, 2, 3, -1, 4, 2, 1, -1]
      ],
      lead: 'flute',
      drum: 'soft',
      chimeProb: 0.10
    },
    mystic: {
      id: 'mystic',
      name: '玄霜幽谷',
      desc: '矿域北冥 · 空灵玉磬',
      tempoMs: 820,
      scaleMid: [329.63, 392.00, 440.00, 493.88, 587.33, 659.25], // E 羽
      scaleHigh: [659.25, 783.99, 880.00, 987.77, 1174.66, 1318.51],
      bass: [164.81, 123.47, 146.83, 130.81],
      motifs: [
        [0, -1, 2, -1, 4, 3, 2, -1],
        [5, 4, -1, 2, 1, -1, 0, -1],
        [2, 4, 5, -1, 3, 2, 0, -1],
        [1, -1, 3, 4, -1, 2, 1, -1]
      ],
      lead: 'chime',
      drum: false,
      chimeProb: 0.36
    },
    sky: {
      id: 'sky',
      name: '九霄仙乐',
      desc: '九霄天域 · 宏大钟磬',
      tempoMs: 680,
      scaleMid: [349.23, 392.00, 440.00, 523.25, 587.33, 698.46], // F 宫
      scaleHigh: [698.46, 783.99, 880.00, 1046.50, 1174.66, 1396.91],
      bass: [174.61, 130.81, 220.00, 196.00],
      motifs: [
        [0, 2, 3, 5, -1, 4, 3, 2],
        [3, 4, 5, -1, 4, 3, 2, 0],
        [0, 3, 4, 3, 5, -1, 3, 2],
        [2, 3, 5, 4, 3, 2, 1, 0]
      ],
      lead: 'both',
      drum: 'soft',
      chimeProb: 0.28
    },
    battle: {
      id: 'battle',
      name: '剑气凌云',
      desc: '历战秘境 · 琵琶与战鼓',
      tempoMs: 430,
      scaleMid: [293.66, 349.23, 392.00, 440.00, 523.25, 587.33], // D 羽
      scaleHigh: [587.33, 698.46, 783.99, 880.00, 1046.50, 1174.66],
      bass: [146.83, 146.83, 116.54, 130.81],
      motifs: [
        [0, 3, 2, 3, 4, 3, 2, 1],
        [0, 2, 3, 5, 4, 3, 2, -1],
        [3, 4, 5, 3, 2, 0, 2, 3],
        [5, 3, 4, 2, 3, 1, 0, 2]
      ],
      lead: 'pipa',
      drum: 'battle',
      chimeProb: 0.05
    },
    bond: {
      id: 'bond',
      name: '月下良缘',
      desc: '红尘结契 · 温柔二重奏',
      tempoMs: 760,
      scaleMid: [261.63, 293.66, 329.63, 392.00, 440.00, 523.25], // C 宫
      scaleHigh: [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50],
      bass: [130.81, 164.81, 174.61, 196.00],
      motifs: [
        [2, 3, 4, -1, 3, 2, 1, -1],
        [0, 1, 2, 4, -1, 3, 2, -1],
        [4, 5, 4, 3, 2, -1, 1, 0],
        [2, 4, 3, -1, 2, 1, 0, -1]
      ],
      lead: 'flute',
      drum: false,
      chimeProb: 0.22
    },
    boss: {
      id: 'boss',
      name: '镇魂天劫',
      desc: '妖王首领 · 编钟与战鼓',
      tempoMs: 390,
      scaleMid: [220.00, 261.63, 293.66, 329.63, 392.00, 440.00], // A 羽低沉
      scaleHigh: [440.00, 523.25, 587.33, 659.25, 783.99, 880.00],
      bass: [110.00, 110.00, 98.00, 82.41],
      motifs: [
        [0, 0, 3, 2, 0, 4, 3, 2],
        [5, 4, 3, 2, 3, 4, 2, 0],
        [0, 2, 4, 5, 4, 3, 1, 0],
        [3, 3, 5, 4, 2, 2, 1, 0]
      ],
      lead: 'pipa',
      drum: 'battle',
      chimeProb: 0.18
    },
    star: {
      id: 'star',
      name: '星陨古墟',
      desc: '星陨废墟 · 空灵星辉',
      tempoMs: 880,
      scaleMid: [369.99, 440.00, 493.88, 554.37, 659.25, 739.99], // F# 羽
      scaleHigh: [739.99, 880.00, 987.77, 1108.73, 1318.51, 1479.98],
      bass: [185.00, 146.83, 164.81, 138.59],
      motifs: [
        [0, -1, 3, -1, 5, -1, 4, 2],
        [4, -1, 2, 1, -1, 3, -1, 0],
        [2, 5, -1, 4, 3, -1, 1, -1],
        [5, -1, 3, 2, 0, -1, 2, -1]
      ],
      lead: 'both',
      drum: false,
      chimeProb: 0.42
    },
    reincarnation: {
      id: 'reincarnation',
      name: '轮回幽思',
      desc: '六道轮回 · 悠远古筝',
      tempoMs: 860,
      scaleMid: [293.66, 329.63, 392.00, 440.00, 523.25, 587.33], // D 商
      scaleHigh: [587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66],
      bass: [146.83, 130.81, 110.00, 130.81],
      motifs: [
        [3, -1, 2, 0, -1, 1, 2, -1],
        [5, -1, 3, 2, 1, -1, 0, -1],
        [0, 2, 3, -1, 4, 3, 2, -1],
        [2, -1, 1, 0, -1, 2, 3, -1]
      ],
      lead: 'flute',
      drum: 'soft',
      chimeProb: 0.26
    }
  };

  const BASE_BGM_GAIN = 0.42;
  const BASE_SFX_GAIN = 0.55;

  let ctx = null;
  let masterGain = null;
  let bgmGain = null;
  let sfxGain = null;
  let delayNode = null;
  let bgmTimer = null;
  let stepIdx = 0;
  let motifIdx = 0;
  let currentTrackId = 'calm';
  let bgmEnabled = true;
  let sfxEnabled = true;
  let volume = 0.35;
  let bgmVolume = 1;
  let sfxVolume = 1;

  function clamp01(val, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(0, Math.min(1, n));
  }

  function applyGains(smooth) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const tc = smooth ? smooth : 0.05;
    if (masterGain) masterGain.gain.setTargetAtTime(volume, t, tc);
    if (bgmGain) bgmGain.gain.setTargetAtTime(bgmEnabled ? BASE_BGM_GAIN * bgmVolume : 0, t, tc);
    if (sfxGain) sfxGain.gain.setTargetAtTime(sfxEnabled ? BASE_SFX_GAIN * sfxVolume : 0, t, tc);
  }

  function ensureContext() {
    if (typeof global.AudioContext === 'undefined' && typeof global.webkitAudioContext === 'undefined') {
      return null;
    }
    if (!ctx) {
      const AC = global.AudioContext || global.webkitAudioContext;
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = volume;
      masterGain.connect(ctx.destination);

      bgmGain = ctx.createGain();
      bgmGain.gain.value = bgmEnabled ? BASE_BGM_GAIN * bgmVolume : 0;
      bgmGain.connect(masterGain);

      // 柔和山谷延迟回响
      delayNode = ctx.createDelay(1.0);
      delayNode.delayTime.value = 0.44;
      const fb = ctx.createGain();
      fb.gain.value = 0.30;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1750;
      delayNode.connect(lp);
      lp.connect(fb);
      fb.connect(delayNode);
      lp.connect(bgmGain);

      sfxGain = ctx.createGain();
      sfxGain.gain.value = sfxEnabled ? BASE_SFX_GAIN * sfxVolume : 0;
      sfxGain.connect(masterGain);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  // 古筝拨弦
  function pluck(freq, when, dur, gainVal, dest, useDelay, bright) {
    if (!ctx || !freq) return;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc1.type = bright ? 'sawtooth' : 'triangle';
    osc1.frequency.setValueAtTime(freq, when);
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, when);

    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(bright ? 0.14 : 0.22, when);
    g2.gain.exponentialRampToValueAtTime(0.001, when + dur * 0.45);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(4200, freq * (bright ? 4.2 : 5.2)), when);
    filter.frequency.exponentialRampToValueAtTime(Math.max(360, freq * 1.15), when + dur * 0.85);

    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gainVal, when + (bright ? 0.006 : 0.012));
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    osc1.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    filter.connect(g);
    g.connect(dest);
    if (useDelay && delayNode) g.connect(delayNode);

    osc1.start(when);
    osc2.start(when);
    osc1.stop(when + dur + 0.05);
    osc2.stop(when + dur + 0.05);
  }

  // 洞箫 / 玉笛（带轻微柔和颤音）
  function playFlute(freq, when, dur, gainVal) {
    if (!ctx || !freq) return;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const g = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, when);
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(4.8, when);
    lfoGain.gain.setValueAtTime(freq * 0.006, when);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gainVal, when + Math.min(0.32, dur * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    osc.connect(g);
    g.connect(bgmGain);
    if (delayNode) g.connect(delayNode);

    osc.start(when);
    lfo.start(when);
    osc.stop(when + dur + 0.05);
    lfo.stop(when + dur + 0.05);
  }

  // 玉磬 / 风铃（清脆泛音）
  function playChime(freq, when, dur, gainVal, dest) {
    if (!ctx || !freq) return;
    const target = dest || bgmGain;
    [1, 2.756].forEach((ratio, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * ratio, when);
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(idx === 0 ? gainVal : gainVal * 0.24, when + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, when + (idx === 0 ? dur : dur * 0.45));
      osc.connect(g);
      g.connect(target);
      if (delayNode && target === bgmGain) g.connect(delayNode);
      osc.start(when);
      osc.stop(when + dur + 0.05);
    });
  }

  // 低音铺底（含柔和五度叠音）
  function playPad(freq, when, dur, gainVal, addFifth) {
    if (!ctx || !freq) return;
    const ratios = addFifth ? [1, 1.5] : [1];
    ratios.forEach((r, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * r, when);
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(idx === 0 ? gainVal : gainVal * 0.42, when + 0.65);
      g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      osc.connect(g);
      g.connect(bgmGain);
      osc.start(when);
      osc.stop(when + dur + 0.05);
    });
  }

  function playDrum(when, gainVal, pitch, dest) {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch || 118, when);
    osc.frequency.exponentialRampToValueAtTime(44, when + 0.22);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gainVal, when + 0.007);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.30);
    osc.connect(g);
    g.connect(dest || bgmGain);
    osc.start(when);
    osc.stop(when + 0.34);
  }

  function bgmStep() {
    if (!bgmEnabled || !ctx || ctx.state !== 'running') return;
    const tr = TRACKS[currentTrackId] || TRACKS.calm;
    const now = ctx.currentTime + 0.03;
    const motif = tr.motifs[motifIdx % tr.motifs.length];
    const beat = stepIdx % motif.length;
    const deg = motif[beat];

    if (deg >= 0) {
      const isPipa = tr.lead === 'pipa';
      const freq = tr.scaleMid[deg % tr.scaleMid.length];
      pluck(freq, now, isPipa ? 0.95 : 2.5, isPipa ? 0.13 : 0.14, bgmGain, true, isPipa);

      // 高音长音点缀（洞箫 / 玉磬 / 双音）
      if ((tr.lead === 'flute' || tr.lead === 'both') && beat % 4 === 0 && Math.random() < 0.52) {
        const hf = tr.scaleHigh[deg % tr.scaleHigh.length];
        playFlute(hf, now + 0.05, (tr.tempoMs / 1000) * 2.4, 0.055);
      }
      if ((tr.lead === 'chime' || tr.lead === 'both') && Math.random() < tr.chimeProb) {
        const cf = tr.scaleHigh[(deg + 2) % tr.scaleHigh.length];
        playChime(cf, now + 0.08, 3.2, 0.06, bgmGain);
      } else if (tr.lead === 'flute' && Math.random() < tr.chimeProb * 0.45) {
        playChime(tr.scaleHigh[deg % tr.scaleHigh.length], now + 0.12, 2.8, 0.04, bgmGain);
      }
    }

    if (beat === 0) {
      const root = tr.bass[motifIdx % tr.bass.length];
      playPad(root, now, (tr.tempoMs / 1000) * 7.2, 0.11, tr.id === 'sky' || tr.id === 'bond');
    }

    if (tr.drum === 'battle') {
      if (beat % 4 === 0) playDrum(now, 0.16, 118);
      else if (beat === 6 || beat === 3) playDrum(now, 0.10, 148);
    } else if (tr.drum === 'soft' && beat === 0) {
      playDrum(now, 0.08, 96);
    }

    stepIdx++;
    if (beat === motif.length - 1 && Math.random() < 0.72) {
      motifIdx = (motifIdx + 1) % tr.motifs.length;
    }
  }

  function restartBgmLoop() {
    if (bgmTimer) {
      global.clearInterval(bgmTimer);
      bgmTimer = null;
    }
    if (!bgmEnabled) return;
    const tr = TRACKS[currentTrackId] || TRACKS.calm;
    bgmTimer = global.setInterval(bgmStep, tr.tempoMs);
  }

  Engine.Audio = {
    TRACK_LIST: Object.values(TRACKS),

    getTrackName(id) {
      const tr = TRACKS[id || currentTrackId];
      return tr ? tr.name : '青云问道';
    },

    getCurrentTrackId() {
      return currentTrackId;
    },

    init(settings) {
      if (settings) {
        if (typeof settings.bgmEnabled === 'boolean') bgmEnabled = settings.bgmEnabled;
        if (typeof settings.sfxEnabled === 'boolean') sfxEnabled = settings.sfxEnabled;
        if (typeof settings.volume === 'number') volume = clamp01(settings.volume, 0.35);
        if (typeof settings.bgmVolume === 'number') bgmVolume = clamp01(settings.bgmVolume, 1);
        if (typeof settings.sfxVolume === 'number') sfxVolume = clamp01(settings.sfxVolume, 1);
      }
      applyGains(0.05);
      if (ctx) {
        if (bgmEnabled && !bgmTimer) restartBgmLoop();
        else if (!bgmEnabled && bgmTimer) { global.clearInterval(bgmTimer); bgmTimer = null; }
      }
    },

    unlock() {
      const c = ensureContext();
      if (!c) return;
      applyGains(0.08);
      if (bgmEnabled && !bgmTimer) {
        restartBgmLoop();
        bgmStep();
      }
    },

    setBgmEnabled(val) {
      bgmEnabled = Boolean(val);
      const c = ensureContext();
      if (c && bgmGain) {
        bgmGain.gain.setTargetAtTime(bgmEnabled ? BASE_BGM_GAIN * bgmVolume : 0, c.currentTime, 0.15);
      }
      if (bgmEnabled) restartBgmLoop();
      else if (bgmTimer) { global.clearInterval(bgmTimer); bgmTimer = null; }
    },

    setSfxEnabled(val) {
      sfxEnabled = Boolean(val);
      const c = ensureContext();
      if (c && sfxGain) {
        sfxGain.gain.setTargetAtTime(sfxEnabled ? BASE_SFX_GAIN * sfxVolume : 0, c.currentTime, 0.05);
      }
    },

    setVolume(val) {
      volume = clamp01(val, 0);
      if (ctx && masterGain) {
        masterGain.gain.setTargetAtTime(volume, ctx.currentTime, 0.05);
      }
    },

    setBgmVolume(val) {
      bgmVolume = clamp01(val, 1);
      if (ctx && bgmGain && bgmEnabled) {
        bgmGain.gain.setTargetAtTime(BASE_BGM_GAIN * bgmVolume, ctx.currentTime, 0.05);
      }
    },

    setSfxVolume(val) {
      sfxVolume = clamp01(val, 1);
      if (ctx && sfxGain && sfxEnabled) {
        sfxGain.gain.setTargetAtTime(BASE_SFX_GAIN * sfxVolume, ctx.currentTime, 0.05);
      }
    },

    setTrack(trackId) {
      const next = TRACKS[trackId] ? trackId : 'calm';
      if (next === currentTrackId) return;
      currentTrackId = next;
      stepIdx = 0;
      motifIdx = 0;
      if (bgmEnabled && bgmTimer) restartBgmLoop();
    },

    // 兼容旧调用
    setMood(mood) {
      Engine.Audio.setTrack(mood === 'hunt' ? 'battle' : 'calm');
    },

    play(name) {
      if (!sfxEnabled) return;
      const c = ensureContext();
      if (!c || c.state !== 'running') return;
      const now = c.currentTime + 0.005;

      switch (name) {
        case 'click':
          pluck(740, now, 0.14, 0.13, sfxGain, false);
          break;
        case 'lock':
          pluck(980, now, 0.09, 0.14, sfxGain, false, true);
          break;
        case 'equip':
          pluck(523.25, now, 0.18, 0.16, sfxGain, false);
          pluck(783.99, now + 0.05, 0.24, 0.15, sfxGain, false);
          break;
        case 'loot':
          pluck(880, now, 0.18, 0.15, sfxGain, false);
          pluck(1174.66, now + 0.07, 0.28, 0.15, sfxGain, false);
          break;
        case 'heal':
          [440, 587.33, 739.99, 880].forEach((f, i) => pluck(f, now + i * 0.065, 0.35, 0.12, sfxGain, false));
          break;
        case 'brew':
          [523.25, 659.25, 783.99, 1046.50].forEach((f, i) => playChime(f, now + i * 0.08, 0.9, 0.11, sfxGain));
          break;
        case 'levelup':
          [392, 493.88, 587.33, 783.99].forEach((f, i) => pluck(f, now + i * 0.06, 0.42, 0.15, sfxGain, false));
          break;
        case 'event':
          [587.33, 739.99, 880, 1174.66].forEach((f, i) => pluck(f, now + i * 0.08, 0.55, 0.14, sfxGain, true));
          break;
        case 'epiphany':
          [739.99, 880, 1174.66, 1479.98].forEach((f, i) => playChime(f, now + i * 0.07, 1.1, 0.12, sfxGain));
          break;
        case 'break':
          [293.66, 440, 587.33, 739.99, 880, 1174.66].forEach((f, i) => pluck(f, now + i * 0.075, 1.4, 0.19, sfxGain, true));
          playDrum(now, 0.28, 108, sfxGain);
          break;
        case 'bond':
          [523.25, 659.25, 783.99, 1046.50, 1318.51].forEach((f, i) => playChime(f, now + i * 0.10, 1.6, 0.12, sfxGain));
          break;
        case 'fail':
          pluck(220, now, 0.22, 0.16, sfxGain, false);
          pluck(174.61, now + 0.10, 0.35, 0.14, sfxGain, false);
          break;
        case 'hit':
          playDrum(now, 0.20, 118, sfxGain);
          pluck(220, now, 0.12, 0.14, sfxGain, false, true);
          break;
        case 'flask':
          [587.33, 880, 1174.66].forEach((f, i) => playChime(f, now + i * 0.055, 0.45, 0.11, sfxGain));
          break;
        case 'fuse':
          playDrum(now, 0.26, 92, sfxGain);
          [329.63, 493.88, 659.25, 987.77].forEach((f, i) => playChime(f, now + 0.04 + i * 0.075, 1.15, 0.13, sfxGain));
          break;
        case 'ascend':
          playDrum(now, 0.22, 84, sfxGain);
          [261.63, 392.00, 523.25, 659.25, 783.99, 1046.50].forEach((f, i) => playChime(f, now + i * 0.085, 1.65, 0.13, sfxGain));
          break;
        default:
          break;
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
