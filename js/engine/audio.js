(function (global) {
  'use strict';
  const XT = global.XianTu;
  const Engine = XT.Engine;

  /**
   * 零依赖 Web Audio API 古风音乐与音效引擎（14 首完整多乐段古风曲目 + 场景多曲轮播 + 19 种音效）
   * 音色：温润古筝（含刮奏）/ 木质琵琶 / 气声洞箫竹笛 / 丝弦二胡 / 扬琴 / 五度丝竹和弦铺底 / 堂鼓 / 木鱼 / 泛音软钟
   * 母带：温暖低通（滤除刺耳高频）+ 动态压缩 + 合成丝绒立体声混响 + 轻量声像分布 + Lookahead 精准节拍调度
   * 完全离线兼容 file://，自动在用户首次点击后解锁 AudioContext
   */
  const MODES = {
    gong: [0, 2, 4, 7, 9],   // 宫调（1 2 3 5 6）明朗典雅
    yu: [0, 3, 5, 7, 10],    // 羽调（6 1 2 3 5）深情豪迈
    shang: [0, 2, 5, 7, 10], // 商调（2 3 5 6 1）苍茫悠远
    zhi: [0, 2, 5, 7, 9]     // 徵调（5 6 1 2 3）灵动欢快
  };

  function buildScale(rootHz, mode) {
    const semi = MODES[mode] || MODES.gong;
    const out = [];
    for (let oct = 0; oct < 3; oct++) {
      for (let i = 0; i < 5; i++) {
        out.push(rootHz * Math.pow(2, (semi[i] + oct * 12) / 12));
      }
    }
    return out; // 0..4 低音, 5..9 温润中音主唱区, 10..14 柔和中高音
  }

  // 解析简谱五声旋律字符串（空格分隔，每小节 8 个八分音符，4 小节 = 32 步）
  // 0..9 / a=10 / b=11 / c=12 / d=13，'-' 延音，'.' 休止
  function parseMelody(str) {
    const tokens = String(str || '').trim().split(/\s+/).filter(Boolean);
    const events = new Array(tokens.length).fill(null);
    for (let i = 0; i < tokens.length; i++) {
      const tk = tokens[i];
      if (tk === '.' || tk === '-') continue;
      const deg = parseInt(tk, 16);
      if (Number.isNaN(deg)) continue;
      let dur = 1;
      while (i + dur < tokens.length && tokens[i + dur] === '-') dur++;
      events[i] = { deg, dur };
    }
    return events;
  }

  // 古筝/扬琴 8 步分解和弦织体（以和弦根音 r 为基准偏移）
  const ARP_PATTERNS = {
    flow:   [0, 3, 5, 7, 5, 3, 2, 3],      // 流水琶音
    ripple: [0, 5, 3, 5, 7, 5, 3, 5],      // 涟漪分解
    gentle: [0, 3, 5, -1, 7, 5, 3, -1],    // 舒缓留白
    lively: [0, 5, 3, 7, 5, 8, 7, 5],      // 轻快跳跃
    stride: [0, 3, 5, 3, 0, 5, 7, 5],      // 铿锵推进
    gallop: [0, -1, 3, 5, 0, 3, 5, 7],     // 策马疾驰
    calm:   [0, -1, 3, -1, 5, -1, 3, -1],  // 尾声渐疏
    sparse: [0, 3, -1, 5, -1, 3, -1, -1]   // 引子静谧
  };

  // 每小节 4 拍（8 步）鼓点与木鱼律动
  const GROOVES = {
    none:   {},
    zen:    { wood: [0, 4], bell: [0] },
    breeze: { drum: [[0, 0.42]], wood: [2, 6] },
    folk:   { drum: [[0, 0.55], [4, 0.42]], wood: [1, 2, 5, 6] },
    ballad: { drum: [[0, 0.50], [5, 0.30]], wood: [2, 4, 6] },
    march:  { drum: [[0, 0.72], [3, 0.42], [4, 0.62], [6, 0.48]], wood: [2, 5, 7] },
    battle: { drum: [[0, 0.85], [2, 0.45], [3, 0.55], [4, 0.78], [6, 0.58], [7, 0.42]], wood: [1, 3, 5, 7] },
    boss:   { drum: [[0, 0.95], [1, 0.42], [3, 0.62], [4, 0.88], [6, 0.68], [7, 0.55]], bell: [0, 4] },
    grand:  { drum: [[0, 0.68], [4, 0.50]], wood: [2, 6], bell: [0] }
  };

  function makeTrack(cfg) {
    const scale = buildScale(cfg.rootHz, cfg.mode);
    return {
      ...cfg,
      scale,
      stepSec: 60 / (cfg.bpm * 2), // 八分音符时长（秒）
      form: cfg.form || ['I', 'A', 'A2', 'B', 'A', 'B2', 'C', 'O'],
      melA: parseMelody(cfg.mA),
      melA2: parseMelody(cfg.mA2 || cfg.mA),
      melB: parseMelody(cfg.mB),
      melC: parseMelody(cfg.mC || cfg.mA)
    };
  }

  // ==================== 14 首完整多乐段古风曲目（每首 32 小节，约 65–100 秒） ====================
  const TRACKS = {
    calm: makeTrack({
      id: 'calm', name: '青云问道', desc: '古筝洞箫 · 舒缓典雅',
      rootHz: 146.83, mode: 'gong', bpm: 78, // D3 宫
      lead: 'xiao', chorusLead: 'erhu', arpInst: 'guzheng', counterInst: 'guzheng',
      arp: 'flow', arpB: 'ripple', groove: 'breeze', grooveB: 'ballad',
      chordsA: [0, 3, 4, 2], chordsB: [2, 3, 1, 0], chordsC: [4, 2, 1, 3],
      mA:  '5 - 6 7 8 - 7 -  6 7 6 5 3 - - .  5 - 6 8 7 - 6 -  5 - 3 5 6 - - .',
      mA2: '5 6 7 8 9 - 8 7  6 - 7 6 5 - 3 .  6 - 7 8 7 6 5 -  6 5 3 2 5 - - .',
      mB:  '8 - 9 a 9 - 8 7  8 - 7 6 5 - - .  9 - a b a - 9 8  7 8 9 7 8 - - .',
      mC:  '7 - 6 5 6 - 7 -  8 - 7 6 5 - 3 .  4 - 5 6 7 - 6 5  6 - - . . . . .'
    }),

    bamboo: makeTrack({
      id: 'bamboo', name: '竹影听泉', desc: '扬琴竹笛 · 清新灵动',
      rootHz: 196.00, mode: 'gong', bpm: 88, // G3 宫
      lead: 'xiao', chorusLead: 'xiao', arpInst: 'yangqin', counterInst: 'pipa',
      arp: 'lively', arpB: 'flow', groove: 'breeze', grooveB: 'folk',
      chordsA: [0, 2, 3, 0], chordsB: [4, 3, 2, 0], chordsC: [1, 3, 4, 3],
      mA:  '7 8 7 5 6 - 5 .  3 5 6 7 8 - - .  8 7 6 5 6 7 8 -  7 6 5 3 5 - - .',
      mA2: '7 8 9 8 7 - 5 6  7 8 7 6 5 - - .  6 7 8 9 8 - 7 6  5 6 7 5 6 - - .',
      mB:  'a - 9 8 9 - 7 -  8 9 8 7 6 - - .  9 - a 9 8 7 6 7  8 - 7 6 5 - - .',
      mC:  '5 6 7 - 6 5 3 -  5 6 8 7 6 - - .  7 8 9 7 8 - 6 -  7 - - . . . . .'
    }),

    courtyard: makeTrack({
      id: 'courtyard', name: '长街烟火', desc: '琵琶扬琴 · 温暖轻快',
      rootHz: 174.61, mode: 'zhi', bpm: 96, // F3 徵
      lead: 'pipa', chorusLead: 'xiao', arpInst: 'yangqin', counterInst: 'guzheng',
      arp: 'lively', arpB: 'stride', groove: 'folk', grooveB: 'folk',
      chordsA: [0, 3, 1, 0], chordsB: [2, 3, 4, 0], chordsC: [4, 1, 2, 3],
      mA:  '5 7 8 7 6 5 7 -  8 9 8 7 6 - 5 .  6 7 8 6 7 - 5 -  6 5 3 5 7 - - .',
      mA2: '5 7 8 9 8 7 6 5  7 8 9 7 8 - - .  9 8 7 6 7 8 7 5  6 7 6 5 5 - - .',
      mB:  '8 - 9 a 9 8 7 -  8 9 a 8 9 - - .  a 9 8 7 8 9 7 -  6 7 8 6 5 - - .',
      mC:  '7 6 5 3 5 6 7 -  8 7 6 5 6 - - .  5 7 8 7 9 - 8 -  7 - - . . . . .'
    }),

    lantern: makeTrack({
      id: 'lantern', name: '疏雨挑灯', desc: '二胡古筝 · 温柔治愈',
      rootHz: 146.83, mode: 'yu', bpm: 74, // D3 羽
      lead: 'erhu', chorusLead: 'erhu', arpInst: 'guzheng', counterInst: 'guzheng',
      arp: 'gentle', arpB: 'flow', groove: 'zen', grooveB: 'ballad',
      chordsA: [0, 3, 4, 0], chordsB: [2, 3, 4, 0], chordsC: [3, 2, 1, 4],
      mA:  '5 - - 7 6 - 5 -  4 - 5 6 5 - - .  7 - - 8 7 - 6 5  6 - 5 4 5 - - .',
      mA2: '5 - 6 7 8 - 7 6  7 - 6 5 4 - - .  6 - 7 8 7 - 5 -  4 5 6 4 5 - - .',
      mB:  '9 - - a 9 - 8 7  8 - 7 6 7 - - .  8 - 9 8 7 6 5 -  6 5 4 3 5 - - .',
      mC:  '7 - 6 5 4 - 5 -  6 - 7 6 5 - - .  4 - 5 7 6 - 5 4  5 - - . . . . .'
    }),

    jianghu: makeTrack({
      id: 'jianghu', name: '醉剑江湖', desc: '琵琶二胡 · 潇洒豪迈',
      rootHz: 164.81, mode: 'yu', bpm: 106, // E3 羽
      lead: 'pipa', chorusLead: 'erhu', arpInst: 'guzheng', counterInst: 'pipa',
      arp: 'stride', arpB: 'gallop', groove: 'march', grooveB: 'march',
      chordsA: [0, 4, 3, 4], chordsB: [2, 3, 4, 0], chordsC: [3, 4, 2, 0],
      mA:  '5 - 7 8 7 5 4 -  5 7 8 9 7 - - .  8 - 7 5 6 7 5 -  4 3 4 5 7 - - .',
      mA2: '5 7 8 9 8 7 5 -  7 8 9 a 8 - - .  9 8 7 5 7 8 7 4  5 4 3 4 5 - - .',
      mB:  'a - 9 8 9 - 7 -  8 9 a 9 8 - - .  9 - 8 7 8 7 5 -  7 8 7 4 5 - - .',
      mC:  '7 5 4 5 7 - 8 -  9 8 7 5 7 - - .  6 7 8 7 5 - 4 -  5 - - . . . . .'
    }),

    east: makeTrack({
      id: 'east', name: '沧澜春晓', desc: '东陵灵域 · 清润流水',
      rootHz: 164.81, mode: 'gong', bpm: 90, // E3 宫
      lead: 'xiao', chorusLead: 'xiao', arpInst: 'guzheng', counterInst: 'yangqin',
      arp: 'ripple', arpB: 'lively', groove: 'breeze', grooveB: 'folk',
      chordsA: [0, 3, 2, 4], chordsB: [1, 3, 4, 0], chordsC: [2, 4, 1, 3],
      mA:  '5 6 8 - 7 6 5 -  6 7 8 9 8 - - .  7 6 5 3 5 6 7 -  8 7 6 5 6 - - .',
      mA2: '8 7 6 5 6 8 7 -  6 7 8 9 7 - - .  9 8 7 6 5 6 8 -  7 6 5 3 5 - - .',
      mB:  'a - 9 8 9 8 7 -  8 - 9 a 9 - - .  8 9 a 8 7 - 6 7  8 - 7 5 6 - - .',
      mC:  '6 - 7 8 7 - 5 -  6 7 6 5 3 - - .  5 - 6 7 8 - 7 6  7 - - . . . . .'
    }),

    dusk: makeTrack({
      id: 'dusk', name: '落霞孤鹜', desc: '落霞古域 · 苍茫深情',
      rootHz: 138.59, mode: 'yu', bpm: 80, // C#3 羽
      lead: 'erhu', chorusLead: 'erhu', arpInst: 'guzheng', counterInst: 'pipa',
      arp: 'flow', arpB: 'stride', groove: 'ballad', grooveB: 'march',
      chordsA: [0, 3, 4, 2], chordsB: [3, 4, 2, 0], chordsC: [4, 2, 3, 0],
      mA:  '7 - - 5 4 - 5 7  8 - 7 5 4 - - .  5 - 7 8 9 - 8 7  5 - 4 3 4 - - .',
      mA2: '7 - 8 7 5 - 4 5  7 8 9 7 8 - - .  9 - 8 7 5 - 7 -  4 5 4 3 5 - - .',
      mB:  '9 - a 9 8 - 7 -  8 - 9 8 7 - - .  a - 9 8 7 5 7 -  8 7 5 4 5 - - .',
      mC:  '5 - 4 3 4 - 5 -  7 - 5 4 3 - - .  4 - 5 7 8 - 7 5  7 - - . . . . .'
    }),

    mystic: makeTrack({
      id: 'mystic', name: '玄霜幽谷', desc: '矿域北冥 · 清冷雅致',
      rootHz: 164.81, mode: 'yu', bpm: 76, // E3 羽
      lead: 'xiao', chorusLead: 'erhu', arpInst: 'yangqin', counterInst: 'guzheng',
      arp: 'gentle', arpB: 'ripple', groove: 'zen', grooveB: 'ballad',
      chordsA: [0, 2, 3, 4], chordsB: [3, 2, 4, 0], chordsC: [1, 3, 2, 0],
      mA:  '5 - 7 - 8 - 7 5  6 - 5 4 5 - - .  8 - 7 - 5 - 6 5  4 - 3 4 5 - - .',
      mA2: '5 7 8 - 9 - 8 7  8 - 7 5 6 - - .  7 - 8 7 5 - 4 -  3 4 5 7 5 - - .',
      mB:  '9 - 8 - 7 - 8 9  a - 9 8 7 - - .  8 - 7 5 7 - 8 -  7 5 4 3 5 - - .',
      mC:  '4 - 5 - 7 - 5 4  3 - 4 5 4 - - .  5 - 7 8 7 - 5 -  4 - - . . . . .'
    }),

    sky: makeTrack({
      id: 'sky', name: '九霄仙乐', desc: '九霄天域 · 恢弘壮丽',
      rootHz: 174.61, mode: 'gong', bpm: 84, // F3 宫
      lead: 'erhu', chorusLead: 'xiao', arpInst: 'guzheng', counterInst: 'yangqin',
      arp: 'flow', arpB: 'stride', groove: 'grand', grooveB: 'grand',
      chordsA: [0, 3, 4, 3], chordsB: [2, 3, 4, 0], chordsC: [4, 2, 3, 0],
      mA:  '5 - 7 8 a - 9 8  7 - 8 7 5 - - .  6 - 8 9 8 - 7 6  7 - 8 9 8 - - .',
      mA2: '5 6 7 8 a - 9 -  8 9 8 7 6 - - .  7 8 9 a 9 - 8 7  8 - 7 6 5 - - .',
      mB:  'a - b c b - a 9  a - 9 8 7 - - .  9 - a b a - 9 8  9 - a 9 8 - - .',
      mC:  '7 - 8 9 8 - 6 -  7 - 8 7 5 - - .  6 - 7 8 9 - 8 7  8 - - . . . . .'
    }),

    battle: makeTrack({
      id: 'battle', name: '剑气凌云', desc: '历战秘境 · 琵琶与战鼓',
      rootHz: 146.83, mode: 'yu', bpm: 114, // D3 羽
      lead: 'pipa', chorusLead: 'erhu', arpInst: 'pipa', counterInst: 'guzheng',
      arp: 'gallop', arpB: 'gallop', groove: 'battle', grooveB: 'battle',
      chordsA: [0, 0, 4, 3], chordsB: [2, 3, 4, 0], chordsC: [3, 4, 3, 2],
      mA:  '5 5 7 5 8 7 5 4  5 7 8 9 7 - - .  8 8 9 8 7 5 4 5  7 5 4 3 5 - - .',
      mA2: '5 7 8 7 9 8 7 5  8 9 a 9 8 - - .  a 9 8 7 8 7 5 4  5 7 8 5 7 - - .',
      mB:  'a - 9 8 9 - a 9  8 7 8 9 7 - - .  a 9 a b a - 9 8  7 8 7 4 5 - - .',
      mC:  '7 5 7 8 7 - 5 4  3 4 5 7 4 - - .  5 7 8 7 9 - 8 7  5 - - . . . . .'
    }),

    bond: makeTrack({
      id: 'bond', name: '月下良缘', desc: '红尘结契 · 婉转二重奏',
      rootHz: 130.81, mode: 'gong', bpm: 74, // C3 宫
      lead: 'erhu', chorusLead: 'xiao', arpInst: 'guzheng', counterInst: 'guzheng',
      arp: 'gentle', arpB: 'flow', groove: 'breeze', grooveB: 'ballad',
      chordsA: [0, 2, 4, 3], chordsB: [1, 3, 2, 0], chordsC: [4, 3, 1, 3],
      mA:  '7 - 8 9 8 - 7 6  5 - 6 7 6 - - .  5 - 6 8 7 - 6 5  6 - 5 3 5 - - .',
      mA2: '7 - 8 a 9 - 8 7  8 - 7 6 5 - - .  6 - 7 8 9 - 8 7  6 - 7 6 5 - - .',
      mB:  '9 - a b a - 9 8  9 - 8 7 6 - - .  8 - 9 a 9 - 8 7  8 - 7 6 5 - - .',
      mC:  '6 - 7 8 7 - 6 5  6 - 5 3 5 - - .  7 - 8 7 6 - 5 -  6 - - . . . . .'
    }),

    boss: makeTrack({
      id: 'boss', name: '镇魂天劫', desc: '妖王首领 · 编钟与战鼓',
      rootHz: 130.81, mode: 'yu', bpm: 120, // C3 羽
      lead: 'pipa', chorusLead: 'erhu', arpInst: 'pipa', counterInst: 'guzheng',
      arp: 'gallop', arpB: 'stride', groove: 'boss', grooveB: 'boss',
      chordsA: [0, 4, 3, 4], chordsB: [0, 2, 3, 4], chordsC: [4, 3, 2, 0],
      mA:  '5 5 5 7 8 - 7 5  4 4 4 5 7 - - .  8 8 9 8 7 - 5 4  3 4 5 4 5 - - .',
      mA2: '5 7 8 5 9 8 7 5  8 9 a 8 9 - - .  a 8 9 7 8 7 5 4  5 7 5 4 5 - - .',
      mB:  'a - a 9 8 - 9 a  b - a 9 8 - - .  9 - 8 7 8 - 7 5  7 5 4 3 5 - - .',
      mC:  '4 5 7 5 4 - 3 -  5 7 8 7 5 - - .  7 8 9 8 7 5 4 3  5 - - . . . . .'
    }),

    star: makeTrack({
      id: 'star', name: '星陨古墟', desc: '星陨废墟 · 沉静悠远',
      rootHz: 146.83, mode: 'shang', bpm: 74, // D3 商
      lead: 'xiao', chorusLead: 'erhu', arpInst: 'guzheng', counterInst: 'yangqin',
      arp: 'gentle', arpB: 'ripple', groove: 'zen', grooveB: 'breeze',
      chordsA: [0, 3, 2, 0], chordsB: [4, 2, 3, 0], chordsC: [1, 3, 4, 2],
      mA:  '5 - - 6 8 - 7 -  6 - 5 4 5 - - .  7 - - 8 7 - 6 -  5 - 4 3 5 - - .',
      mA2: '5 - 6 8 9 - 8 7  8 - 6 5 6 - - .  7 - 8 9 8 - 6 -  5 - 4 5 6 - - .',
      mB:  '9 - - a 9 - 8 -  7 - 8 7 6 - - .  8 - 9 a 8 - 7 -  6 - 5 4 5 - - .',
      mC:  '6 - 5 4 5 - 7 -  6 - 5 3 4 - - .  5 - 6 7 6 - 5 -  5 - - . . . . .'
    }),

    reincarnation: makeTrack({
      id: 'reincarnation', name: '轮回幽思', desc: '六道轮回 · 沧桑宿命',
      rootHz: 130.81, mode: 'shang', bpm: 76, // C3 商
      lead: 'erhu', chorusLead: 'erhu', arpInst: 'guzheng', counterInst: 'guzheng',
      arp: 'flow', arpB: 'flow', groove: 'ballad', grooveB: 'grand',
      chordsA: [0, 4, 3, 2], chordsB: [3, 4, 2, 0], chordsC: [2, 3, 4, 0],
      mA:  '8 - - 7 6 - 5 -  7 - 6 5 4 - - .  5 - 6 7 8 - 7 6  5 - 4 3 4 - - .',
      mA2: '8 - 9 8 7 - 6 5  7 - 8 7 6 - - .  5 - 7 8 9 - 8 7  6 - 5 4 5 - - .',
      mB:  'a - - 9 8 - 7 -  9 - 8 7 6 - - .  8 - 9 8 7 - 6 5  6 - 5 4 5 - - .',
      mC:  '5 - 4 3 4 - 6 -  5 - 4 3 2 - - .  4 - 5 6 7 - 6 5  5 - - . . . . .'
    })
  };

  const TRACK_LIST = Object.values(TRACKS);
  const BASE_BGM_GAIN = 0.44;
  const BASE_SFX_GAIN = 0.55;

  let ctx = null;
  let masterGain = null;
  let bgmGain = null;
  let bgmDry = null;
  let bgmReverb = null;
  let bgmRevSend = null;
  let sfxGain = null;
  let delayNode = null;
  let noiseBuf = null;
  let gearNoiseBuf = null;
  let gearToothFlip = 0;

  let schedTimer = null;
  let nextNoteTime = 0;
  let songStep = 0; // 当前曲目全局八分音符步数
  let currentTrackId = 'calm';
  let playlistKey = 'main';
  let playlistIds = ['calm', 'bamboo', 'lantern', 'courtyard', 'jianghu', 'east'];
  let onTrackChangeCb = null;
  let pendingSwapTimer = null;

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
    const tc = smooth || 0.05;
    if (masterGain) masterGain.gain.setTargetAtTime(volume, t, tc);
    if (bgmGain) bgmGain.gain.setTargetAtTime(bgmEnabled ? BASE_BGM_GAIN * bgmVolume : 0, t, tc);
    if (sfxGain) sfxGain.gain.setTargetAtTime(sfxEnabled ? BASE_SFX_GAIN * sfxVolume : 0, t, tc);
  }

  // 生成丝绒感立体声混响脉冲（高频柔和衰减，无空洞尖锐回声）
  function createWarmReverb(c) {
    const conv = c.createConvolver();
    const rate = c.sampleRate;
    const len = Math.floor(rate * 1.75);
    const buf = c.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        lp = lp * 0.82 + white * 0.18; // 单极点低通，让混响尾音温暖如木质厅堂
        const env = Math.pow(1 - i / len, 2.8);
        data[i] = lp * env;
      }
    }
    conv.buffer = buf;
    return conv;
  }

  function getNoiseBuffer() {
    if (!ctx) return null;
    if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
    const len = Math.floor(ctx.sampleRate * 1.2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    noiseBuf = buf;
    return buf;
  }

  function connectBgm(node, pan, revAmt) {
    if (!ctx || !bgmDry) return;
    let out = node;
    if (pan && typeof ctx.createStereoPanner === 'function') {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-0.8, Math.min(0.8, pan));
      node.connect(p);
      out = p;
    }
    out.connect(bgmDry);
    if (revAmt && bgmRevSend) {
      const rg = ctx.createGain();
      rg.gain.value = revAmt;
      out.connect(rg);
      rg.connect(bgmRevSend);
    }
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

      // BGM 温暖母带总线：柔和低通 -> 动态压缩 -> bgmGain -> master
      bgmGain = ctx.createGain();
      bgmGain.gain.value = bgmEnabled ? BASE_BGM_GAIN * bgmVolume : 0;
      bgmGain.connect(masterGain);

      const comp = ctx.createDynamicsCompressor ? ctx.createDynamicsCompressor() : null;
      if (comp) {
        comp.threshold.value = -16;
        comp.knee.value = 18;
        comp.ratio.value = 3;
        comp.attack.value = 0.015;
        comp.release.value = 0.22;
      }

      const masterLp = ctx.createBiquadFilter();
      masterLp.type = 'lowpass';
      masterLp.frequency.value = 2350; // 温和削去易致头痛的尖锐高频
      masterLp.Q.value = 0.5;

      bgmDry = ctx.createGain();
      bgmDry.gain.value = 0.88;
      if (comp) {
        bgmDry.connect(masterLp);
        masterLp.connect(comp);
        comp.connect(bgmGain);
      } else {
        bgmDry.connect(masterLp);
        masterLp.connect(bgmGain);
      }

      if (typeof ctx.createConvolver === 'function') {
        bgmRevSend = ctx.createGain();
        bgmRevSend.gain.value = 0.34;
        bgmReverb = createWarmReverb(ctx);
        bgmRevSend.connect(bgmReverb);
        bgmReverb.connect(masterLp);
      }

      sfxGain = ctx.createGain();
      sfxGain.gain.value = sfxEnabled ? BASE_SFX_GAIN * sfxVolume : 0;
      sfxGain.connect(masterGain);

      // 轻柔短延迟（供部分 SFX 保留古风余韵，受音效音量控制）
      delayNode = ctx.createDelay(0.8);
      delayNode.delayTime.value = 0.28;
      const fb = ctx.createGain();
      fb.gain.value = 0.16;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1400;
      delayNode.connect(lp);
      lp.connect(fb);
      fb.connect(delayNode);
      lp.connect(sfxGain);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  // ==================== 传统古风乐器合成 ====================

  // 温润古筝拨弦（双微失谐三角波 + 柔泛音 + 渐暗木质低通 + 可选吟揉滑音）
  function playGuzheng(freq, when, dur, gainVal, pan, slide) {
    if (!ctx || !freq || !bgmDry) return;
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const o3 = ctx.createOscillator();
    o1.type = 'triangle';
    o2.type = 'triangle';
    o3.type = 'sine';
    o1.frequency.setValueAtTime(slide ? freq * 0.965 : freq, when);
    o2.frequency.setValueAtTime(slide ? freq * 0.965 * 1.0022 : freq * 1.0022, when);
    o3.frequency.setValueAtTime(freq * 2, when);
    if (slide) {
      o1.frequency.exponentialRampToValueAtTime(freq, when + 0.055);
      o2.frequency.exponentialRampToValueAtTime(freq * 1.0022, when + 0.055);
    }

    const g3 = ctx.createGain();
    g3.gain.setValueAtTime(0.18, when);
    g3.gain.exponentialRampToValueAtTime(0.0001, when + dur * 0.35);

    const flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(Math.min(2600, freq * 4.4), when);
    flt.frequency.exponentialRampToValueAtTime(Math.max(280, freq * 1.15), when + dur * 0.78);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gainVal, when + 0.009);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    o1.connect(flt);
    o2.connect(flt);
    o3.connect(g3);
    g3.connect(flt);
    flt.connect(g);
    connectBgm(g, pan !== undefined ? pan : -0.22, 0.36);

    o1.start(when); o2.start(when); o3.start(when);
    o1.stop(when + dur + 0.04); o2.stop(when + dur + 0.04); o3.stop(when + dur + 0.04);
  }

  // 古筝刮奏（乐段切换时的华彩上行/下行）
  function playGlissando(scale, startIdx, count, when, gainVal) {
    if (!ctx || !scale || !scale.length) return;
    for (let i = 0; i < count; i++) {
      const idx = Math.max(0, Math.min(scale.length - 1, startIdx + i));
      playGuzheng(scale[idx], when + i * 0.032, 1.35, gainVal * (0.72 + (i / count) * 0.28), -0.35 + (i / count) * 0.55, false);
    }
  }

  // 木质琵琶（锯齿+三角紧致弹拨 + 极短指尖噪点）
  function playPipa(freq, when, dur, gainVal, pan) {
    if (!ctx || !freq || !bgmDry) return;
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    o1.type = 'sawtooth';
    o2.type = 'triangle';
    o1.frequency.setValueAtTime(freq, when);
    o2.frequency.setValueAtTime(freq, when);

    const g1 = ctx.createGain();
    g1.gain.value = 0.42;
    const flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(Math.min(2200, freq * 3.8), when);
    flt.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 1.1), when + dur * 0.65);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gainVal, when + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    o1.connect(g1); g1.connect(flt);
    o2.connect(flt);
    flt.connect(g);
    connectBgm(g, pan !== undefined ? pan : 0.24, 0.26);

    o1.start(when); o2.start(when);
    o1.stop(when + dur + 0.03); o2.stop(when + dur + 0.03);
  }

  // 扬琴（清脆竹槌击弦，比风铃温暖得多）
  function playYangqin(freq, when, dur, gainVal, pan) {
    if (!ctx || !freq || !bgmDry) return;
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    o1.type = 'triangle';
    o2.type = 'sine';
    o1.frequency.setValueAtTime(freq, when);
    o2.frequency.setValueAtTime(freq * 2, when);

    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.28, when);
    g2.gain.exponentialRampToValueAtTime(0.0001, when + dur * 0.30);

    const flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(Math.min(2500, freq * 4.0), when);
    flt.frequency.exponentialRampToValueAtTime(Math.max(400, freq * 1.3), when + dur * 0.8);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gainVal, when + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    o1.connect(flt);
    o2.connect(g2); g2.connect(flt);
    flt.connect(g);
    connectBgm(g, pan !== undefined ? pan : 0.26, 0.30);

    o1.start(when); o2.start(when);
    o1.stop(when + dur + 0.03); o2.stop(when + dur + 0.03);
  }

  // 温润洞箫 / 竹笛（中音区三角+正弦 + 柔和气声噪声 + 延迟轻颤音，绝不刺耳）
  function playXiao(freq, when, dur, gainVal, pan) {
    if (!ctx || !freq || !bgmDry) return;
    // 防止过高音刺耳
    const f = freq > 760 ? freq * 0.5 : freq;
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    o1.type = 'triangle';
    o2.type = 'sine';
    o1.frequency.setValueAtTime(f * 0.992, when);
    o1.frequency.exponentialRampToValueAtTime(f, when + Math.min(0.08, dur * 0.2));
    o2.frequency.setValueAtTime(f, when);

    const lfo = ctx.createOscillator();
    const lfoG = ctx.createGain();
    lfo.frequency.setValueAtTime(4.2, when);
    lfoG.gain.setValueAtTime(0.0001, when);
    lfoG.gain.linearRampToValueAtTime(f * 0.0042, when + Math.min(0.28, dur * 0.45));
    lfo.connect(lfoG);
    lfoG.connect(o1.frequency);
    lfoG.connect(o2.frequency);

    const flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(Math.min(1550, f * 2.4), when);

    const g = ctx.createGain();
    const atk = Math.min(0.16, dur * 0.28);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gainVal, when + atk);
    g.gain.setValueAtTime(gainVal * 0.88, when + Math.max(atk, dur * 0.72));
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur + 0.06);

    o1.connect(flt);
    const g2 = ctx.createGain();
    g2.gain.value = 0.55;
    o2.connect(g2); g2.connect(flt);

    // 极轻竹笛气声
    const nb = getNoiseBuffer();
    if (nb) {
      const ns = ctx.createBufferSource();
      ns.buffer = nb;
      ns.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(Math.min(1900, f * 1.9), when);
      bp.Q.value = 4.5;
      const ng = ctx.createGain();
      ng.gain.value = 0.06;
      ns.connect(bp); bp.connect(ng); ng.connect(flt);
      ns.start(when);
      ns.stop(when + dur + 0.08);
    }

    flt.connect(g);
    connectBgm(g, pan || 0.04, 0.46);

    o1.start(when); o2.start(when); lfo.start(when);
    o1.stop(when + dur + 0.08); o2.stop(when + dur + 0.08); lfo.stop(when + dur + 0.08);
  }

  // 丝弦二胡（柔和拉弦起音 + 鼻音共振峰 + 微滑音与延迟揉弦）
  function playErhu(freq, when, dur, gainVal, pan) {
    if (!ctx || !freq || !bgmDry) return;
    const f = freq > 740 ? freq * 0.5 : freq;
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    o1.type = 'sawtooth';
    o2.type = 'triangle';
    o1.frequency.setValueAtTime(f * 0.982, when);
    o1.frequency.exponentialRampToValueAtTime(f, when + Math.min(0.09, dur * 0.22));
    o2.frequency.setValueAtTime(f * 1.0018, when);

    const lfo = ctx.createOscillator();
    const lfoG = ctx.createGain();
    lfo.frequency.setValueAtTime(4.9, when);
    lfoG.gain.setValueAtTime(0.0001, when);
    lfoG.gain.linearRampToValueAtTime(f * 0.0055, when + Math.min(0.24, dur * 0.42));
    lfo.connect(lfoG);
    lfoG.connect(o1.frequency);
    lfoG.connect(o2.frequency);

    const g1 = ctx.createGain();
    g1.gain.value = 0.45;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(1650, f * 2.8), when);
    const peak = ctx.createBiquadFilter();
    peak.type = 'peaking';
    peak.frequency.value = 920;
    peak.Q.value = 1.6;
    peak.gain.value = 3.5;

    const g = ctx.createGain();
    const atk = Math.min(0.14, dur * 0.25);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gainVal, when + atk);
    g.gain.setValueAtTime(gainVal * 0.90, when + Math.max(atk, dur * 0.74));
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur + 0.07);

    o1.connect(g1); g1.connect(lp);
    o2.connect(lp);
    lp.connect(peak);
    peak.connect(g);
    connectBgm(g, pan || -0.05, 0.44);

    o1.start(when); o2.start(when); lfo.start(when);
    o1.stop(when + dur + 0.09); o2.stop(when + dur + 0.09); lfo.stop(when + dur + 0.09);
  }

  // 温润丝竹五度和弦铺底（开放三音：根音 + 五度 + 八度，低通过滤无刺耳泛音）
  function playWarmChord(rootHz, when, dur, gainVal) {
    if (!ctx || !rootHz || !bgmDry) return;
    const ratios = [1, 1.4983, 2];
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(860, when);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gainVal, when + Math.min(0.55, dur * 0.25));
    g.gain.setValueAtTime(gainVal * 0.85, when + dur * 0.72);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur + 0.35);

    ratios.forEach((r, idx) => {
      const o = ctx.createOscillator();
      o.type = idx === 0 ? 'triangle' : 'sine';
      o.frequency.setValueAtTime(rootHz * r * (idx === 1 ? 1.001 : 1), when);
      const og = ctx.createGain();
      og.gain.value = idx === 0 ? 0.55 : idx === 1 ? 0.32 : 0.20;
      o.connect(og); og.connect(lp);
      o.start(when);
      o.stop(when + dur + 0.4);
    });
    lp.connect(g);
    connectBgm(g, 0, 0.32);
  }

  // 堂鼓（厚实低沉鼓腔 + 极轻鼓皮瞬态）
  function playTaigu(when, gainVal) {
    if (!ctx || !bgmDry) return;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(108, when);
    o.frequency.exponentialRampToValueAtTime(46, when + 0.18);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gainVal, when + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.28);
    o.connect(g);
    connectBgm(g, 0, 0.16);
    o.start(when);
    o.stop(when + 0.32);
  }

  // 木鱼（温和木质节拍点缀）
  function playWoodblock(when, gainVal, accent) {
    if (!ctx || !bgmDry) return;
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(accent ? 820 : 640, when);
    o.frequency.exponentialRampToValueAtTime(accent ? 540 : 420, when + 0.032);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = accent ? 920 : 720;
    bp.Q.value = 3.0;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gainVal, when + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.048);
    o.connect(bp); bp.connect(g);
    connectBgm(g, accent ? 0.16 : -0.14, 0.14);
    o.start(when);
    o.stop(when + 0.06);
  }

  // 柔和泛音编钟（纯整数泛音，彻底告别刺耳金属声）
  function playSoftBell(freq, when, dur, gainVal) {
    if (!ctx || !freq || !bgmDry) return;
    const f = freq > 560 ? freq * 0.5 : freq;
    [1, 2, 3].forEach((r, idx) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(f * r, when);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(gainVal * (idx === 0 ? 1 : idx === 1 ? 0.25 : 0.08), when + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, when + dur / (idx + 1));
      o.connect(g);
      connectBgm(g, 0.12, 0.5);
      o.start(when);
      o.stop(when + dur + 0.06);
    });
  }

  function playLead(inst, freq, when, dur, gainVal, pan) {
    if (inst === 'erhu') playErhu(freq, when, dur, gainVal, pan);
    else if (inst === 'pipa') playPipa(freq, when, Math.min(dur, 0.72), gainVal * 1.15, pan);
    else if (inst === 'yangqin') playYangqin(freq, when, Math.min(dur, 0.95), gainVal * 1.05, pan);
    else if (inst === 'guzheng') playGuzheng(freq, when, Math.min(dur * 1.4, 1.8), gainVal * 1.1, pan, true);
    else playXiao(freq, when, dur, gainVal, pan);
  }

  function playArp(inst, freq, when, dur, gainVal, pan) {
    if (inst === 'yangqin') playYangqin(freq, when, dur * 0.9, gainVal, pan);
    else if (inst === 'pipa') playPipa(freq, when, dur * 0.75, gainVal, pan);
    else playGuzheng(freq, when, dur * 1.35, gainVal, pan, false);
  }

  // ==================== 多乐段编曲调度器（Lookahead 精准节拍） ====================
  function scheduleStep(tr, step, when) {
    const totalSteps = tr.form.length * 32; // 每段 4 小节 × 8 步 = 32 步
    if (step >= totalSteps) return;
    const secIdx = Math.floor(step / 32);
    const sec = tr.form[secIdx];
    const inSec = step % 32;
    const bar = Math.floor(inSec / 8); // 0..3
    const beat = inSec % 8;            // 0..7
    const ss = tr.stepSec;
    const sc = tr.scale;

    const chords = (sec === 'B' || sec === 'B2') ? tr.chordsB : sec === 'C' ? tr.chordsC : tr.chordsA;
    const rootDeg = chords[bar % chords.length];
    const rootHz = sc[rootDeg % 5];

    // 1. 和弦铺底与低音（每小节第一拍）
    if (beat === 0) {
      const padVol = (sec === 'B' || sec === 'B2') ? 0.14 : sec === 'I' || sec === 'O' ? 0.10 : 0.115;
      playWarmChord(rootHz, when, ss * 8.0, padVol);
      // 柔和古筝低音托底
      if (sec !== 'O' || bar < 3) {
        playGuzheng(rootHz, when, ss * 4.5, (sec === 'B' || sec === 'B2') ? 0.12 : 0.09, -0.08, false);
      }
      // 进副歌或引子结束时的古筝刮奏华彩
      if (bar === 0 && (sec === 'B' || sec === 'B2')) {
        playGlissando(sc, 3, 6, when - 0.12 > ctx.currentTime ? when - 0.12 : when, 0.075);
      }
    }

    // 2. 分解和弦伴奏织体（古筝 / 扬琴 / 琵琶）
    if (sec === 'O' && bar === 3) {
      if (beat === 0) {
        playGuzheng(sc[5], when, 2.8, 0.13, 0, false);
        playSoftBell(sc[5], when + 0.04, 3.2, 0.055);
      }
    } else {
      const patName = sec === 'I' ? 'sparse'
        : sec === 'O' ? 'calm'
        : sec === 'C' ? 'gentle'
        : (sec === 'B' || sec === 'B2') ? tr.arpB : tr.arp;
      const pat = ARP_PATTERNS[patName] || ARP_PATTERNS.flow;
      const off = pat[beat];
      if (off >= 0) {
        const deg = Math.min(sc.length - 1, rootDeg + off);
        const arpVol = (sec === 'B' || sec === 'B2') ? 0.085 : sec === 'I' ? 0.068 : 0.075;
        const accent = beat === 0 ? 1.15 : beat === 4 ? 1.05 : 0.88;
        playArp(tr.arpInst, sc[deg], when, ss * 2.2, arpVol * accent, tr.arpInst === 'guzheng' ? -0.24 : 0.24);
      }
      // A2 / B2 / C 增加第二件内声部轻拨对位
      if ((sec === 'A2' || sec === 'B2') && (beat === 2 || beat === 6)) {
        const cDeg = Math.min(sc.length - 1, rootDeg + (beat === 2 ? 7 : 5));
        playArp(tr.counterInst, sc[cDeg], when, ss * 1.8, 0.052, tr.arpInst === 'guzheng' ? 0.28 : -0.28);
      }
    }

    // 3. 主旋律声部（I 与 O 仅留白或零星呼应，A/A2/B/B2/C 完整歌唱）
    if (sec !== 'I' && sec !== 'O') {
      const mel = sec === 'A' ? tr.melA
        : sec === 'A2' ? tr.melA2
        : (sec === 'B' || sec === 'B2') ? tr.melB : tr.melC;
      const ev = mel[inSec];
      if (ev) {
        const idx = Math.max(0, Math.min(sc.length - 1, ev.deg));
        const freq = sc[idx];
        const dur = ev.dur * ss;
        const inst = (sec === 'B' || sec === 'B2') ? tr.chorusLead : sec === 'C' ? 'guzheng' : tr.lead;
        const leadVol = (sec === 'B' || sec === 'B2') ? 0.135 : sec === 'C' ? 0.12 : 0.115;
        playLead(inst, freq, when, dur, leadVol, 0.03);
        // 副歌高潮 B2 叠一层轻柔古筝/扬琴齐奏增加厚度
        if (sec === 'B2' && ev.dur >= 2 && inst !== 'guzheng') {
          playGuzheng(sc[Math.max(0, idx - 5)], when + 0.01, dur * 1.1, 0.06, -0.18, false);
        }
      }
    } else if (sec === 'I' && bar >= 2 && beat === 0) {
      // 引子后半段轻轻浮现一句箫/二胡长音
      const deg = bar === 2 ? 5 : 7;
      playLead(tr.lead, sc[deg], when, ss * 4.5, 0.075, 0.02);
    }

    // 4. 打击乐律动（堂鼓 / 木鱼 / 软编钟）
    if (sec !== 'I' && sec !== 'O') {
      const gName = (sec === 'B' || sec === 'B2') ? tr.grooveB
        : sec === 'A' ? (tr.groove === 'battle' || tr.groove === 'boss' || tr.groove === 'march' ? tr.groove : 'breeze')
        : sec === 'C' ? 'zen' : tr.groove;
      const gr = GROOVES[gName] || GROOVES.none;
      if (gr.drum && (sec !== 'A' || tr.groove === 'battle' || tr.groove === 'boss' || tr.groove === 'march')) {
        for (const [b, v] of gr.drum) {
          if (b === beat) playTaigu(when, v * (sec === 'B2' ? 0.16 : 0.125));
        }
      }
      if (gr.wood && gr.wood.includes(beat)) {
        playWoodblock(when, 0.042, beat === 0 || beat === 4);
      }
      if (gr.bell && bar === 0 && gr.bell.includes(beat)) {
        playSoftBell(rootHz * 2, when, 2.8, 0.048);
      }
    }
  }

  function pickNextInPlaylist(excludeId) {
    const valid = (playlistIds || []).filter((id) => TRACKS[id]);
    const pool = valid.length ? valid : [currentTrackId];
    if (pool.length <= 1) return pool[0];
    const others = pool.filter((id) => id !== excludeId);
    return others[Math.floor(Math.random() * others.length)] || pool[0];
  }

  function schedulerTick() {
    if (!bgmEnabled || !ctx || ctx.state !== 'running') return;
    const tr = TRACKS[currentTrackId] || TRACKS.calm;
    const totalSteps = tr.form.length * 32;
    const lookahead = 0.22;
    if (nextNoteTime < ctx.currentTime - 0.1) {
      nextNoteTime = ctx.currentTime + 0.06;
    }
    while (nextNoteTime < ctx.currentTime + lookahead) {
      if (songStep >= totalSteps) {
        // 一曲奏毕：留 1.6 秒安静气息，自动切换到歌单下一首
        const nextId = pickNextInPlaylist(currentTrackId);
        currentTrackId = nextId;
        songStep = 0;
        nextNoteTime += 1.6;
        if (typeof onTrackChangeCb === 'function') {
          try { onTrackChangeCb(TRACKS[currentTrackId]); } catch (_) {}
        }
        break;
      }
      scheduleStep(tr, songStep, nextNoteTime);
      nextNoteTime += tr.stepSec;
      songStep++;
    }
  }

  function startScheduler() {
    if (schedTimer) return;
    if (!bgmEnabled) return;
    if (ctx) nextNoteTime = ctx.currentTime + 0.08;
    schedTimer = global.setInterval(schedulerTick, 70);
  }

  function stopScheduler() {
    if (schedTimer) {
      global.clearInterval(schedTimer);
      schedTimer = null;
    }
    if (pendingSwapTimer) {
      global.clearTimeout(pendingSwapTimer);
      pendingSwapTimer = null;
    }
  }

  function switchTrackSmooth(nextId, notify) {
    const target = TRACKS[nextId] ? nextId : 'calm';
    if (target === currentTrackId && schedTimer) return;
    if (pendingSwapTimer) {
      global.clearTimeout(pendingSwapTimer);
      pendingSwapTimer = null;
    }
    if (!ctx || !bgmGain || !bgmEnabled || ctx.state !== 'running') {
      currentTrackId = target;
      songStep = 0;
      if (notify && typeof onTrackChangeCb === 'function') {
        try { onTrackChangeCb(TRACKS[currentTrackId]); } catch (_) {}
      }
      return;
    }
    const now = ctx.currentTime;
    bgmGain.gain.cancelScheduledValues(now);
    bgmGain.gain.setTargetAtTime(0.0001, now, 0.14);
    pendingSwapTimer = global.setTimeout(() => {
      pendingSwapTimer = null;
      currentTrackId = target;
      songStep = 0;
      if (ctx) {
        nextNoteTime = ctx.currentTime + 0.08;
        if (bgmGain && bgmEnabled) {
          bgmGain.gain.cancelScheduledValues(ctx.currentTime);
          bgmGain.gain.setTargetAtTime(BASE_BGM_GAIN * bgmVolume, ctx.currentTime, 0.22);
        }
      }
      if (notify && typeof onTrackChangeCb === 'function') {
        try { onTrackChangeCb(TRACKS[currentTrackId]); } catch (_) {}
      }
    }, 280);
  }

  // ==================== SFX 合成（保留全部既有音效） ====================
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
    g2.gain.setValueAtTime(bright ? 0.14 : 0.20, when);
    g2.gain.exponentialRampToValueAtTime(0.001, when + dur * 0.45);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(3200, freq * (bright ? 3.8 : 4.5)), when);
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

    osc1.start(when); osc2.start(when);
    osc1.stop(when + dur + 0.05); osc2.stop(when + dur + 0.05);
  }

  function playChime(freq, when, dur, gainVal, dest) {
    if (!ctx || !freq) return;
    const target = dest || sfxGain;
    [1, 2, 3].forEach((ratio, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * ratio, when);
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(idx === 0 ? gainVal : idx === 1 ? gainVal * 0.22 : gainVal * 0.08, when + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, when + dur / (idx + 1));
      osc.connect(g);
      g.connect(target);
      if (delayNode) g.connect(delayNode);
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
    g.connect(dest || sfxGain);
    osc.start(when);
    osc.stop(when + 0.34);
  }

  function getGearNoiseBuffer() {
    if (!ctx) return null;
    if (gearNoiseBuf && gearNoiseBuf.sampleRate === ctx.sampleRate) return gearNoiseBuf;
    const len = Math.max(1, Math.floor(ctx.sampleRate * 0.06));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.22));
    }
    gearNoiseBuf = buf;
    return buf;
  }

  function playGearClick(when, gainVal, pitchScale) {
    if (!ctx || !sfxGain) return;
    const ps = pitchScale || 1;
    const gv = gainVal || 0.22;

    const nBuf = getGearNoiseBuffer();
    if (nBuf) {
      const src = ctx.createBufferSource();
      src.buffer = nBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2600 * ps, when);
      bp.Q.setValueAtTime(3.2, when);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(gv * 0.95, when);
      ng.gain.exponentialRampToValueAtTime(0.0001, when + 0.022);
      src.connect(bp); bp.connect(ng); ng.connect(sfxGain);
      src.start(when);
      src.stop(when + 0.028);
    }

    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(980 * ps, when);
    osc.frequency.exponentialRampToValueAtTime(340 * ps, when + 0.026);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2100 * ps, when);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.0001, when);
    og.gain.linearRampToValueAtTime(gv * 0.34, when + 0.002);
    og.gain.exponentialRampToValueAtTime(0.0001, when + 0.032);
    osc.connect(lp); lp.connect(og); og.connect(sfxGain);
    osc.start(when);
    osc.stop(when + 0.038);

    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(195 * ps, when);
    body.frequency.exponentialRampToValueAtTime(72, when + 0.045);
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.0001, when);
    bg.gain.linearRampToValueAtTime(gv * 0.55, when + 0.003);
    bg.gain.exponentialRampToValueAtTime(0.0001, when + 0.052);
    body.connect(bg); bg.connect(sfxGain);
    body.start(when);
    body.stop(when + 0.058);
  }

  // ==================== 对外接口 ====================
  Engine.Audio = {
    TRACK_LIST,

    getTrackName(id) {
      const tr = TRACKS[id || currentTrackId];
      return tr ? tr.name : '青云问道';
    },

    getCurrentTrackId() {
      return currentTrackId;
    },

    setOnTrackChange(fn) {
      onTrackChangeCb = typeof fn === 'function' ? fn : null;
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
        if (bgmEnabled) startScheduler();
        else stopScheduler();
      }
    },

    unlock() {
      const c = ensureContext();
      if (!c) return;
      applyGains(0.08);
      if (bgmEnabled) startScheduler();
    },

    setBgmEnabled(val) {
      bgmEnabled = Boolean(val);
      const c = ensureContext();
      if (c && bgmGain) {
        bgmGain.gain.setTargetAtTime(bgmEnabled ? BASE_BGM_GAIN * bgmVolume : 0, c.currentTime, 0.15);
      }
      if (bgmEnabled) startScheduler();
      else stopScheduler();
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
      if (ctx && masterGain) masterGain.gain.setTargetAtTime(volume, ctx.currentTime, 0.05);
    },

    setBgmVolume(val) {
      bgmVolume = clamp01(val, 1);
      if (ctx && bgmGain && bgmEnabled) bgmGain.gain.setTargetAtTime(BASE_BGM_GAIN * bgmVolume, ctx.currentTime, 0.05);
    },

    setSfxVolume(val) {
      sfxVolume = clamp01(val, 1);
      if (ctx && sfxGain && sfxEnabled) sfxGain.gain.setTargetAtTime(BASE_SFX_GAIN * sfxVolume, ctx.currentTime, 0.05);
    },

    // 单曲固定模式
    setTrack(trackId) {
      const next = TRACKS[trackId] ? trackId : 'calm';
      playlistKey = `single:${next}`;
      playlistIds = [next];
      if (next !== currentTrackId) switchTrackSmooth(next, true);
    },

    // 场景多曲歌单轮播（同一歌单内不会打断当前正在播放的曲目）
    setPlaylist(key, ids) {
      const valid = Array.isArray(ids) ? ids.filter((id) => TRACKS[id]) : [];
      if (!valid.length) return;
      const sameKey = key && key === playlistKey;
      playlistKey = key || valid.join(',');
      playlistIds = valid.slice();
      if (sameKey && valid.includes(currentTrackId)) return;
      if (!valid.includes(currentTrackId)) {
        const picked = valid[Math.floor(Math.random() * valid.length)];
        switchTrackSmooth(picked, true);
      }
    },

    // 手动切下一首（从当前歌单挑一首不同的；若单曲模式则在全 14 首里切）
    nextTrack() {
      const pool = playlistIds.length > 1 ? playlistIds : TRACK_LIST.map((t) => t.id);
      const others = pool.filter((id) => id !== currentTrackId);
      const next = others.length ? others[Math.floor(Math.random() * others.length)] : pool[0];
      switchTrackSmooth(next, true);
      return TRACKS[next];
    },

    setMood(mood) {
      if (mood === 'hunt') Engine.Audio.setPlaylist('battle', ['battle', 'jianghu']);
      else Engine.Audio.setPlaylist('main', ['calm', 'bamboo', 'lantern', 'courtyard', 'jianghu', 'east']);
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
        case 'dial_tick':
          gearToothFlip ^= 1;
          playGearClick(now, 0.17, gearToothFlip ? 1.06 : 0.94);
          break;
        case 'dial':
          gearToothFlip ^= 1;
          playGearClick(now, 0.21, gearToothFlip ? 1.04 : 0.96);
          playGearClick(now + 0.034, 0.16, 1.18);
          break;
        case 'dial_spin':
          [0, 0.038, 0.082, 0.132, 0.190, 0.258].forEach((dt, i) => {
            const p = (i % 2 === 0 ? 1.05 : 0.95) - i * 0.025;
            playGearClick(now + dt, i === 5 ? 0.28 : 0.16, p);
          });
          break;
        case 'dial_zoom':
          playGearClick(now, 0.24, 0.86);
          playGearClick(now + 0.052, 0.20, 1.12);
          playChime(587.33, now + 0.06, 0.28, 0.045, sfxGain);
          break;
        default:
          break;
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
