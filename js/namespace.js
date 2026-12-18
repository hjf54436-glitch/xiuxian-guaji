(function (global) {
  'use strict';

  const XianTu = global.XianTu || {};
  XianTu.Data = XianTu.Data || {};
  XianTu.Engine = XianTu.Engine || {};
  XianTu.UI = XianTu.UI || {};

  XianTu.Utils = {
    clamp(val, min, max) {
      return Math.max(min, Math.min(max, val));
    },
    randInt(min, max) {
      return Math.floor(Math.random() * (max - min + 1)) + min;
    },
    randFloat(min, max) {
      return Math.random() * (max - min) + min;
    },
    chance(prob) {
      return Math.random() < prob;
    },
    pick(arr) {
      if (!arr || arr.length === 0) return null;
      return arr[Math.floor(Math.random() * arr.length)];
    },
    weightedPick(items, weightFn) {
      if (!items || items.length === 0) return null;
      let total = 0;
      const weights = items.map((item) => {
        const w = Math.max(0, Number(weightFn ? weightFn(item) : item.weight || 1));
        total += w;
        return w;
      });
      if (total <= 0) return items[0];
      let r = Math.random() * total;
      for (let i = 0; i < items.length; i++) {
        r -= weights[i];
        if (r <= 0) return items[i];
      }
      return items[items.length - 1];
    },
    formatNum(n) {
      const num = Math.floor(Number(n) || 0);
      if (num >= 100000000) return (num / 100000000).toFixed(2).replace(/\.00$/, '') + '亿';
      if (num >= 100000) return (num / 10000).toFixed(1).replace(/\.0$/, '') + '万';
      return String(num);
    },
    formatDuration(seconds) {
      const s = Math.max(0, Math.floor(seconds));
      const h = Math.floor(s / 3600);
      const m = Math.floor((s % 3600) / 60);
      const sec = s % 60;
      if (h > 0) return `${h}时辰${m}分`;
      if (m > 0) return `${m}分${sec}秒`;
      return `${sec}秒`;
    },
    nowTimeStr() {
      const d = new Date();
      const pad = (x) => String(x).padStart(2, '0');
      return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    },
    deepClone(obj) {
      return JSON.parse(JSON.stringify(obj));
    },
    uid(prefix) {
      return `${prefix || 'id'}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    },
    escapeHtml(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }
  };

  XianTu.RARITY = {
    common: { id: 'common', name: '凡品', color: 'var(--rarity-common)' },
    spirit: { id: 'spirit', name: '灵品', color: 'var(--rarity-spirit)' },
    mystic: { id: 'mystic', name: '玄品', color: 'var(--rarity-mystic)' },
    earth: { id: 'earth', name: '地品', color: 'var(--rarity-earth)' },
    relic: { id: 'relic', name: '异宝', color: 'var(--rarity-relic)' }
  };

  XianTu.EQUIP_SLOTS = {
    weapon: '法器',
    armor: '道袍',
    accessory: '玉佩',
    treasure: '法宝'
  };

  XianTu.SKILL_SLOTS = {
    mental: '主修心法',
    attack: '攻伐术法',
    body: '护体身法'
  };

  XianTu.STAT_LABELS = {
    maxHp: '气血',
    maxMp: '灵力',
    atk: '攻击',
    def: '防御',
    spd: '身法',
    ins: '悟性',
    luck: '福缘',
    hpMult: '气血',
    mpMult: '灵力',
    atkMult: '攻击',
    defMult: '防御',
    critChance: '暴击率',
    critMult: '暴伤',
    comboChance: '连击率',
    lifesteal: '吸血',
    thorns: '反伤',
    dmgReduce: '减伤',
    armorPen: '破甲',
    finalDmg: '总伤害',
    skillDmg: '技能伤',
    basicDmg: '普攻伤',
    dotMult: '持续伤',
    poisonMult: '毒伤',
    burnMult: '火伤',
    thunderMult: '雷伤',
    iceMult: '冰伤',
    swordMult: '斩击伤',
    poisonChance: '中毒率',
    burnChance: '灼烧率',
    shockChance: '感电率',
    chillChance: '寒霜率',
    shieldGain: '护盾值',
    startShieldPct: '开局盾',
    hpRegenPct: '回合回血',
    mpRegen: '回蓝',
    mpRegenMult: '回蓝效率',
    mpCostReduce: '省蓝',
    critMp: '暴击回蓝',
    killHealPct: '击杀回血',
    cdr: '冷却缩减',
    cultMult: '修炼',
    regenMult: '疗伤',
    dropMult: '掉落',
    stoneMult: '灵石',
    breakBonus: '破境'
  };

  XianTu.PCT_STATS = new Set([
    'hpMult', 'mpMult', 'atkMult', 'defMult',
    'critChance', 'critMult', 'comboChance', 'lifesteal', 'thorns',
    'dmgReduce', 'armorPen', 'finalDmg', 'skillDmg', 'basicDmg',
    'dotMult', 'poisonMult', 'burnMult', 'thunderMult', 'iceMult', 'swordMult',
    'poisonChance', 'burnChance', 'shockChance', 'chillChance',
    'shieldGain', 'startShieldPct', 'hpRegenPct', 'mpRegenMult',
    'mpCostReduce', 'killHealPct',
    'cultMult', 'regenMult', 'dropMult', 'stoneMult', 'breakBonus'
  ]);

  global.XianTu = XianTu;
})(typeof window !== 'undefined' ? window : globalThis);
