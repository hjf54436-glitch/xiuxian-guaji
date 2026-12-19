(function (global) {
  'use strict';
  const XT = global.XianTu;
  const { Data, Engine, Utils } = XT;

  Engine.SAVE_VERSION = 8;
  Engine.MAX_LOGS = 160;

  Engine.rollFateChoices = function () {
    const pool = (Data.FATES || []).map((f) => f.id);
    const out = [];
    while (out.length < 3 && pool.length > 0) {
      const idx = Math.floor(Math.random() * pool.length);
      out.push(pool.splice(idx, 1)[0]);
    }
    return out;
  };

  Engine.getEstateUpgradeCost = function (bId, lv) {
    const b = (Data.ESTATE_BUILDINGS || []).find((x) => x.id === bId);
    if (!b) return 999999;
    return Math.round(b.baseCost * Math.pow(1.48, lv || 0));
  };

  Engine.isZoneCleared = function (state, zoneId) {
    if (!zoneId || zoneId === 'zone_qingyun') return true;
    return Boolean(state && state.flags && state.flags[`cleared_${zoneId}`]);
  };

  Engine.buildZoneGuardian = function (zone) {
    if (!zone || !Array.isArray(zone.enemies) || zone.enemies.length === 0) return null;
    const base = Data.ENEMIES[zone.enemies[zone.enemies.length - 1]];
    if (!base) return null;
    const req = zone.reqRealm || 0;
    const hpM = req >= 12 ? 2.6 : req >= 8 ? 2.35 : req >= 5 ? 2.15 : 1.95;
    const atkM = req >= 12 ? 1.55 : req >= 8 ? 1.48 : req >= 5 ? 1.40 : 1.45;
    const defM = req >= 12 ? 1.40 : req >= 8 ? 1.35 : req >= 5 ? 1.30 : 1.35;
    return {
      ...base,
      id: `guard_${zone.id}`,
      name: `${zone.name}镇守·${base.name}`,
      isBoss: true,
      hp: Math.round(base.hp * hpM),
      atk: Math.round(base.atk * atkM),
      def: Math.round(base.def * defM),
      traits: (Data.ZONE_GUARDIAN_TRAITS && Data.ZONE_GUARDIAN_TRAITS[zone.id]) ? Data.ZONE_GUARDIAN_TRAITS[zone.id].slice() : [],
      exp: Math.round(base.exp * 4),
      stones: [Math.round(base.stones[0] * 3), Math.round(base.stones[1] * 4)]
    };
  };

  Engine.resetIdleRetreat = function (state) {
    if (!state || !state.idle) return;
    state.idle.autoGuardFailed = {};
    state.idle.autoBlockedZones = {};
    if (state.idle.consecLosses || state.idle.retreated) {
      state.idle.consecLosses = 0;
      state.idle.retreated = false;
      if (state.idle.enabled && state.idle.mode === 'cultivate' && (state.player.battleHeat || 0) <= 0) {
        state.idle.mode = 'hunt';
        state.idle.combatCooldown = 1.5;
      }
    }
  };

  Engine.getHeirloomScale = function (gear, realmIndex) {
    if (!gear || !gear.isHeirloom) return 1;
    const major = Math.max(0, Math.min(4, Math.floor((realmIndex || 0) / 4)));
    return [0.25, 0.45, 0.70, 0.90, 1.0][major];
  };

  Engine.hasAtlas = function (state, id) {
    return Boolean(state && state.atlas && Array.isArray(state.atlas.unlocked) && state.atlas.unlocked.includes(id));
  };

  Engine.grantAtlasPoint = function (state, sourceKey, amount, reason) {
    if (!state || !state.atlas) return 0;
    const maxPts = (Data.ATLAS_MAX_POINTS || 15);
    if ((state.atlas.earned || 0) >= maxPts) return 0;
    if (!state.atlas.sources) state.atlas.sources = {};
    if (sourceKey && state.atlas.sources[sourceKey]) return 0;
    const add = Math.min(amount || 1, maxPts - (state.atlas.earned || 0));
    if (add <= 0) return 0;
    if (sourceKey) state.atlas.sources[sourceKey] = true;
    state.atlas.earned = (state.atlas.earned || 0) + add;
    state.atlas.points = (state.atlas.points || 0) + add;
    if (reason) Engine.addLog(state, 'break', `【异界图谱】${reason}，获图谱点 +${add}（总计 ${state.atlas.earned}/${maxPts}）！`);
    return add;
  };

  Engine.buildTowerEnemy = function (floor) {
    const f = Math.max(1, Math.floor(floor || 1));
    const isBoss = f % 10 === 0;
    const realmIdx = Math.min(19, Math.floor((f - 1) / 5));
    const realm = Data.getRealm(realmIdx);
    const sub = ((f - 1) % 5) * 0.14;
    const extra = f > 100 ? Math.pow(1.06, f - 100) : 1;
    const tierScale = [1.0, 1.5, 2.2, 3.0, 3.9][realm.majorIndex] || 1;
    const mult = (0.95 + sub) * (isBoss ? 1.55 : 1.0) * extra * tierScale;
    const titles = ['镇塔石傀', '幽冥妖将', '噬魂古魅', '玄甲魔卫', '血煞剑魂', '寒渊妖灵', '九霄星煞'];
    const name = isBoss ? `【第${f}层妖王】${titles[(Math.floor(f / 10) - 1) % titles.length]}` : `第${f}层 · ${titles[(f - 1) % titles.length]}`;
    return {
      name,
      hp: Math.round(realm.baseStats.maxHp * 1.12 * mult),
      atk: Math.round(realm.baseStats.atk * 0.92 * mult),
      def: Math.round(realm.baseStats.def * 0.88 * mult),
      spd: Math.round(realm.baseStats.spd * (0.95 + (isBoss ? 0.1 : 0))),
      exp: 0,
      isBoss,
      traits: isBoss && Data.getTowerBossTraits ? Data.getTowerBossTraits(f) : []
    };
  };

  // --- 装备前缀/后缀词条生成与 T 阶计算（T0 为超阶绝品词条，T1 最高 ~ T4） ---
  const NEXT_RARITY_MAP = { common: 'spirit', spirit: 'mystic', mystic: 'earth', earth: null, relic: 'earth' };

  Engine.calcAffixTier = function (def, rarity, value) {
    const range = (def && def.ranges && def.ranges[rarity]) || [1, 2];
    const span = Math.max(0.0001, range[1] - range[0]);
    if (value > range[1] + (def && def.pct ? 0.0005 : 0.01)) return 0;
    const ratio = Utils.clamp((value - range[0]) / span, 0, 1);
    if (ratio >= 0.80) return 1;
    if (ratio >= 0.55) return 2;
    if (ratio >= 0.28) return 3;
    return 4;
  };

  Engine.rollOneAffix = function (slot, rarity, excludeIds, opts) {
    const options = opts || {};
    const basePool = slot === 'prefix' ? Data.PREFIX_AFFIXES : Data.SUFFIX_AFFIXES;
    const pool = basePool.filter((a) => !excludeIds.has(a.id));
    if (pool.length === 0) return null;
    const biasSet = Array.isArray(options.biasIds) && options.biasIds.length ? new Set(options.biasIds) : null;
    const def = biasSet
      ? Utils.weightedPick(pool, (a) => (biasSet.has(a.id) ? 3.2 : 1))
      : Utils.pick(pool);
    excludeIds.add(def.id);

    const baseRange = (def.ranges && def.ranges[rarity]) || [1, 2];
    let range = baseRange;
    let isOvertier = false;
    if (options.overtier) {
      const nextR = NEXT_RARITY_MAP[rarity];
      const nextRange = nextR && def.ranges && def.ranges[nextR];
      if (nextRange && nextRange[1] > baseRange[1]) {
        range = [Math.max(baseRange[1], nextRange[0]), nextRange[1]];
      } else {
        range = [baseRange[1] * 1.08, baseRange[1] * 1.24];
      }
      isOvertier = true;
    }

    let rLo = 0;
    let rHi = 1;
    if (isOvertier) {
      rLo = 0.25;
      rHi = 1;
    } else if (options.forceTier1) {
      rLo = 0.80;
      rHi = 1;
    } else if (options.shopPlain) {
      rLo = 0;
      rHi = 0.48;
    }

    let t = Utils.randFloat(rLo, rHi);
    if (options.lucky && !options.shopPlain) {
      t = Math.max(t, Utils.randFloat(rLo, rHi));
    }
    const rawVal = range[0] + (range[1] - range[0]) * t;
    let value = def.pct
      ? Number(rawVal.toFixed(3))
      : Math.max(Math.round(range[0]), Math.round(rawVal));
    if (isOvertier) {
      if (def.pct && value <= baseRange[1]) value = Number((baseRange[1] + 0.005).toFixed(3));
      if (!def.pct && value <= Math.round(baseRange[1])) value = Math.round(baseRange[1]) + 1;
    }
    const tier = isOvertier ? 0 : Engine.calcAffixTier(def, rarity, value);
    return { id: def.id, slot: def.slot, stat: def.stat, value, tier };
  };

  Engine.rollAffixes = function (rarity, opts) {
    const options = opts || {};
    const cap = Data.RARITY_AFFIX_CAPS[rarity] || { maxPre: 1, maxSuf: 1, initTotal: 1 };
    const exclude = new Set();
    const list = [];
    let pre = 0;
    let suf = 0;
    let targetTotal = options.shopPlain ? 1 : cap.initTotal;
    const maxTotal = cap.maxPre + cap.maxSuf;
    if (!options.shopPlain && options.extraAffixChance && targetTotal < maxTotal && Utils.chance(options.extraAffixChance)) {
      targetTotal = Math.min(maxTotal, targetTotal + 1);
    }
    const overtierSlotIdx = (!options.shopPlain && options.overtierChance && Utils.chance(options.overtierChance))
      ? Utils.randInt(0, Math.max(0, targetTotal - 1))
      : -1;
    const forceT1Left = options.shopPlain ? 0 : (options.forceTier1Count || 0);
    let t1Used = 0;

    for (let i = 0; i < targetTotal; i++) {
      const canPre = pre < cap.maxPre;
      const canSuf = suf < cap.maxSuf;
      let pickSlot = null;
      if (canPre && canSuf) pickSlot = pre < suf ? 'prefix' : suf < pre ? 'suffix' : (Utils.chance(0.5) ? 'prefix' : 'suffix');
      else if (canPre) pickSlot = 'prefix';
      else if (canSuf) pickSlot = 'suffix';
      if (!pickSlot) break;
      const isOver = i === overtierSlotIdx;
      const isForceT1 = !isOver && t1Used < forceT1Left;
      if (isForceT1) t1Used++;
      const af = Engine.rollOneAffix(pickSlot, rarity, exclude, {
        biasIds: options.biasIds,
        lucky: Boolean(options.lucky),
        forceTier1: isForceT1,
        overtier: isOver,
        shopPlain: Boolean(options.shopPlain)
      });
      if (af) {
        list.push(af);
        if (pickSlot === 'prefix') pre++; else suf++;
      }
    }
    return list;
  };

  Engine.normalizeGearAffixes = function (gear) {
    if (!gear || !Array.isArray(gear.affixes)) return;
    gear.affixes = gear.affixes
      .map((af) => {
        const def = Data.getAffixDef(af.id);
        if (!def) return null;
        return {
          id: def.id,
          slot: af.slot || def.slot,
          stat: af.stat || def.stat,
          value: af.value,
          tier: (af.tier !== undefined && af.tier !== null) ? af.tier : Engine.calcAffixTier(def, gear.rarity, af.value)
        };
      })
      .filter(Boolean);
    if (gear.lockedAffixId && !gear.affixes.some((a) => a.id === gear.lockedAffixId)) {
      gear.lockedAffixId = null;
    }
  };

  Engine.SPIRIT_POT_RANGES = {
    common: [14, 22],
    spirit: [22, 32],
    mystic: [30, 44],
    earth: [38, 56],
    relic: [32, 48]
  };
  Engine.CRAFT_POT_COST = { all: 8, half: 6, augment: 10, divine: 6 };
  Engine.TEMPER_AFFIX_POOL = [
    { id: 'tmp_final', name: '破虚', stat: 'finalDmg', pct: true, ranges: { common: [0.05, 0.08], spirit: [0.07, 0.11], mystic: [0.09, 0.13], earth: [0.11, 0.16], relic: [0.10, 0.15] } },
    { id: 'tmp_critm', name: '诛仙', stat: 'critMult', pct: true, ranges: { common: [0.16, 0.24], spirit: [0.22, 0.32], mystic: [0.28, 0.40], earth: [0.34, 0.48], relic: [0.30, 0.44] } },
    { id: 'tmp_pen', name: '贯甲', stat: 'armorPen', pct: true, ranges: { common: [0.06, 0.10], spirit: [0.08, 0.13], mystic: [0.10, 0.16], earth: [0.13, 0.20], relic: [0.11, 0.18] } },
    { id: 'tmp_red', name: '玄盾', stat: 'dmgReduce', pct: true, ranges: { common: [0.04, 0.06], spirit: [0.05, 0.08], mystic: [0.06, 0.10], earth: [0.08, 0.12], relic: [0.07, 0.11] } },
    { id: 'tmp_leech', name: '噬血', stat: 'lifesteal', pct: true, ranges: { common: [0.03, 0.05], spirit: [0.04, 0.06], mystic: [0.05, 0.08], earth: [0.06, 0.10], relic: [0.05, 0.09] } },
    { id: 'tmp_skill', name: '灵涌', stat: 'skillDmg', pct: true, ranges: { common: [0.08, 0.12], spirit: [0.11, 0.16], mystic: [0.14, 0.20], earth: [0.18, 0.26], relic: [0.16, 0.24] } },
    { id: 'tmp_combo', name: '连星', stat: 'comboChance', pct: true, ranges: { common: [0.05, 0.08], spirit: [0.07, 0.11], mystic: [0.09, 0.14], earth: [0.11, 0.17], relic: [0.10, 0.15] } },
    { id: 'tmp_shield', name: '镇岳', stat: 'startShieldPct', pct: true, ranges: { common: [0.08, 0.12], spirit: [0.11, 0.16], mystic: [0.14, 0.22], earth: [0.18, 0.28], relic: [0.16, 0.25] } }
  ];

  Engine.rollSpiritPot = function (rarity, opts) {
    const o = opts || {};
    const [mn, mx] = Engine.SPIRIT_POT_RANGES[rarity] || [16, 24];
    let val = Utils.randInt(mn, mx);
    if (o.shopPlain) val = Math.max(8, Math.round(val * 0.65));
    else if (o.lucky || o.isBoss) val += Utils.randInt(4, 8);
    return val;
  };

  Engine.ensureGearSpirit = function (gear) {
    if (!gear) return gear;
    if (typeof gear.maxSpiritPot !== 'number' || Number.isNaN(gear.maxSpiritPot) || gear.maxSpiritPot <= 0) {
      const [mn, mx] = Engine.SPIRIT_POT_RANGES[gear.rarity] || [18, 26];
      gear.maxSpiritPot = Math.round((mn + mx) / 2);
    }
    if (typeof gear.spiritPot !== 'number' || Number.isNaN(gear.spiritPot)) {
      gear.spiritPot = gear.maxSpiritPot;
    }
    gear.spiritPot = Math.max(0, Math.floor(gear.spiritPot));
    if (typeof gear.craftCount !== 'number' || Number.isNaN(gear.craftCount)) gear.craftCount = 0;
    if (gear.innateAffixId === undefined) gear.innateAffixId = null;
    if (gear.tempered === undefined) gear.tempered = false;
    if (gear.corruptAffix === undefined) gear.corruptAffix = null;
    return gear;
  };

  Engine.getCraftCosts = function (state, rarity, gear) {
    const base = Data.REFORGE_COST[rarity] || 30;
    const disc = 1 - Engine.getReforgeDiscount(state);
    const crafts = (gear && Number(gear.craftCount)) || 0;
    const escalate = 1 + Math.min(2.0, crafts * 0.25); // 每祭炼 1 次 +25% 灵石（上限 +200%）
    return {
      all: Math.max(5, Math.round(base * disc * escalate)),
      half: Math.max(8, Math.round(base * 1.35 * disc * escalate)),
      augment: Math.max(10, Math.round(base * 1.5 * disc * (1 + Math.min(1.0, crafts * 0.15)))),
      temper: Math.max(25, Math.round(base * 1.6 * disc)),
      potAll: Engine.CRAFT_POT_COST.all,
      potHalf: Engine.CRAFT_POT_COST.half,
      potAug: Engine.CRAFT_POT_COST.augment,
      potDiv: Engine.CRAFT_POT_COST.divine
    };
  };

  Engine.getGearSlotCounts = function (gear) {
    const cap = Data.RARITY_AFFIX_CAPS[gear.rarity] || { maxPre: 1, maxSuf: 1 };
    const prefixes = (gear.affixes || []).filter((a) => a.slot === 'prefix');
    const suffixes = (gear.affixes || []).filter((a) => a.slot === 'suffix');
    return {
      prefixes,
      suffixes,
      pre: prefixes.length,
      suf: suffixes.length,
      maxPre: cap.maxPre,
      maxSuf: cap.maxSuf,
      hasOpenSlot: prefixes.length < cap.maxPre || suffixes.length < cap.maxSuf
    };
  };

  Engine.createGearInstance = function (templateId, forcedRarity, opts) {
    const tpl = Data.ITEMS[templateId];
    if (!tpl || tpl.type !== 'equip') return null;
    const o = opts || {};
    const rarity = forcedRarity || tpl.rarity || 'common';
    const affixes = Engine.rollAffixes(rarity, o);
    const maxPot = Engine.rollSpiritPot(rarity, o);
    let innateAffixId = null;
    const innateProb = o.shopPlain ? 0 : (typeof o.innateChance === 'number' ? o.innateChance : (o.lucky ? 0.14 : 0));
    if (innateProb > 0 && affixes.length > 0 && Utils.chance(innateProb)) {
      const sorted = affixes.slice().sort((a, b) => (a.tier !== undefined ? a.tier : 4) - (b.tier !== undefined ? b.tier : 4));
      innateAffixId = sorted[0].id;
    }
    return {
      uid: Utils.uid('g'),
      templateId: tpl.id,
      rarity,
      affixes,
      locked: rarity === 'relic',
      lockedAffixId: null,
      innateAffixId,
      maxSpiritPot: maxPot,
      spiritPot: maxPot,
      craftCount: 0,
      tempered: false,
      corruptAffix: null
    };
  };

  Engine.shouldAutoSellBookOrRune = function (state, itemId) {
    if (!state || !state.settings || !state.settings.autoSellDupBooks) return false;
    const it = Data.ITEMS[itemId];
    if (!it || (it.type !== 'book' && it.type !== 'support')) return false;
    if (Array.isArray(state.lockedItems) && state.lockedItems.includes(itemId)) return false;
    if (it.type === 'book') return Boolean(state.skills && state.skills.owned && state.skills.owned[it.skillId]);
    if (it.type === 'support') return Boolean(state.skills && Array.isArray(state.skills.unlockedSupports) && state.skills.unlockedSupports.includes(it.supportId));
    return false;
  };

  Engine.isSkillHidden = function (state, skillId) {
    if (!state || !state.skills || !skillId) return false;
    const sk = Data.SKILLS && Data.SKILLS[skillId];
    if (!sk) return false;
    if (Object.values(state.skills.equipped || {}).includes(skillId)) return false;
    if (Array.isArray(state.skills.archived) && state.skills.archived.includes(skillId)) return true;
    const hideLvl = (state.settings && state.settings.hideLowSkills) || 'none';
    if (hideLvl === 'none') return false;
    const rOrder = Data.RARITY_ORDER || ['common', 'spirit', 'mystic', 'earth'];
    const maxIdx = rOrder.indexOf(hideLvl);
    const sIdx = rOrder.indexOf(sk.rarity || 'common');
    return maxIdx >= 0 && sIdx >= 0 && sIdx <= maxIdx;
  };

  Engine.isActiveSkillHidden = function (state, activeId) {
    if (!state || !state.skills || !activeId) return false;
    if ((state.skills.activeSlots || []).includes(activeId)) return false;
    const srcSkill = (Data.SKILL_LIST || []).find((sk) => sk.unlocksActive === activeId);
    if (!srcSkill) return false;
    return Engine.isSkillHidden(state, srcSkill.id);
  };

  Engine.shouldAutoSellGear = function (state, gear) {
    if (!gear) return false;
    const tpl = Data.ITEMS[gear.templateId];
    if (!tpl || tpl.uniqueEffect || gear.locked || gear.tempered) return false;
    const st = (state && state.settings) || {};
    const hasHighTier = (st.keepT1OnSell !== false) && (
      Boolean(gear.innateAffixId) ||
      (gear.affixes || []).some((a) => (a.tier !== undefined ? a.tier : 4) <= 1)
    );
    if (hasHighTier) return false;
    if (gear.rarity === 'common' && st.autoSellCommon) return true;
    if (gear.rarity === 'spirit' && st.autoSellSpirit) return true;
    if (gear.rarity === 'mystic' && st.autoSellMystic) return true;
    if (gear.rarity === 'earth' && st.autoSellEarth) return true;
    return false;
  };

  /**
   * 区域定向刷宝（IdlePOE 风格）：按挂机区域产出装备、词条倾向、品阶跃升、超阶 T0 词条与区域珍稀掉落
   */
  Engine.rollZoneLoot = function (state, zone, opts) {
    const options = opts || {};
    const out = { gear: [], items: [], autoSoldCount: 0, autoSoldStones: 0 };
    if (!zone || !Data.getZoneLoot) return out;
    const loot = Data.getZoneLoot(zone.id);
    if (!loot) return out;

    const c = state.computed || Engine.recalcStats(state, false);
    const atlas = c.atlas || {};
    const tribLv = state.tribulation || 0;
    const zoneEff = options.zoneEff !== undefined ? options.zoneEff : 1;
    const mult = (options.mult || 1) * (c.dropMult || 1) * zoneEff;
    const allowAutoSell = options.allowAutoSell !== false;
    const rOrder = Data.RARITY_ORDER || ['common', 'spirit', 'mystic', 'earth'];

    // 1. 装备掉落（掉率超过 100% 时可触发额外多件掉落）
    const totalEquipChance = options.guaranteedEquip ? Math.max(1, (loot.equipChance || 0.35) * mult) : (loot.equipChance || 0.35) * mult;
    let equipDrops = Math.floor(totalEquipChance);
    if (Utils.chance(totalEquipChance - equipDrops)) equipDrops++;
    equipDrops = Math.min(options.isBoss ? 3 : 2, equipDrops);

    for (let i = 0; i < equipDrops; i++) {
      const tplId = Utils.pick(loot.equipPool);
      const tpl = tplId && Data.ITEMS[tplId];
      if (!tpl) continue;
      let rarity = tpl.rarity || 'common';
      const upChance = Utils.clamp((loot.upgradeRarityChance || 0.08) + tribLv * 0.025 + (options.isBoss ? 0.14 : 0), 0, 0.45);
      const rIdx = rOrder.indexOf(rarity);
      if (rIdx >= 0 && rIdx < rOrder.length - 1 && Utils.chance(upChance)) {
        rarity = rOrder[rIdx + 1];
      }
      const lucky = Utils.chance(Utils.clamp((loot.luckyAffixChance || 0.15) + tribLv * 0.04 + (options.isBoss ? 0.18 : 0), 0, 0.75));
      const overtierChance = Utils.clamp((loot.overtierChance || 0.03) + tribLv * 0.015 + (options.isBoss ? 0.06 : 0), 0, 0.30);
      const extraAffixChance = Utils.clamp((loot.extraAffixChance || 0.18) + tribLv * 0.04 + (options.isBoss ? 0.25 : 0), 0, 0.80);
      const innateChance = Utils.clamp(0.11 + tribLv * 0.025 + (options.isBoss ? 0.14 : 0), 0.10, 0.35);
      const g = Engine.createGearInstance(tplId, rarity, {
        biasIds: loot.affixBias,
        lucky,
        isBoss: Boolean(options.isBoss),
        overtierChance,
        extraAffixChance,
        innateChance,
        forceTier1Count: options.isBoss ? 1 : (Utils.chance(0.08 + tribLv * 0.02) ? 1 : 0)
      });
      if (!g) continue;
      if (allowAutoSell && Engine.shouldAutoSellGear(state, g)) {
        const val = tpl.sell || 10;
        state.player.stones += val;
        out.autoSoldCount++;
        out.autoSoldStones += val;
      } else {
        state.gearBag.push(g);
        out.gear.push(g);
      }
    }

    // 2. 区域珍稀定向掉落（秘籍 / 符文 / 造化玉 / 异宝）
    if (!options.skipRare && Array.isArray(loot.rareDrops)) {
      for (const rd of loot.rareDrops) {
        const it = Data.ITEMS[rd.id];
        if (!it) continue;
        // 避免重复刷出大量已学秘籍/符文（降低至 15% 以便出售换灵石）
        const already = (it.type === 'book' && state.skills && state.skills.owned && state.skills.owned[it.skillId]) ||
          (it.type === 'support' && state.skills && Array.isArray(state.skills.unlockedSupports) && state.skills.unlockedSupports.includes(it.supportId));
        const rareBoost = (atlas.at_relic && (it.rarity === 'relic' || it.type === 'support')) ? 1.6 : 1;
        const prob = rd.chance * mult * rareBoost * (options.isBoss ? 1.6 : 1) * (already ? 0.15 : 1);
        if (Utils.chance(prob)) {
          if (it.type === 'equip') {
            const g = Engine.createGearInstance(it.id, it.rarity, { biasIds: loot.affixBias, lucky: true });
            if (g) {
              if (allowAutoSell && Engine.shouldAutoSellGear(state, g)) {
                const val = it.sell || 10;
                state.player.stones += val;
                out.autoSoldCount++;
                out.autoSoldStones += val;
              } else {
                state.gearBag.push(g);
                out.gear.push(g);
              }
            }
          } else if (allowAutoSell && Engine.shouldAutoSellBookOrRune(state, it.id)) {
            const val = it.sell || 1;
            state.player.stones += val;
            out.autoSoldCount++;
            out.autoSoldStones += val;
          } else {
            Engine.addItem(state, it.id, 1);
            out.items.push(it.id);
          }
        }
      }
    }
    return out;
  };

  Engine.getGear = function (state, uid) {
    if (!uid || !state.gearBag) return null;
    return state.gearBag.find((g) => g.uid === uid) || null;
  };

  Engine.getGearDisplayName = function (gear) {
    const tpl = Data.ITEMS[gear.templateId];
    if (!tpl) return '未知法器';
    if (tpl.uniqueEffect) return tpl.name;
    const { prefixes, suffixes } = Engine.getGearSlotCounts(gear);
    const tierOf = (a) => (a && a.tier !== undefined && a.tier !== null ? a.tier : 4);
    const bestPre = prefixes.slice().sort((a, b) => tierOf(a) - tierOf(b))[0];
    const bestSuf = suffixes.slice().sort((a, b) => tierOf(a) - tierOf(b))[0];
    const preDef = bestPre && Data.getAffixDef(bestPre.id);
    const sufDef = bestSuf && Data.getAffixDef(bestSuf.id);
    const left = preDef ? `${preDef.name}·` : '';
    const right = sufDef ? `·${sufDef.name}` : '';
    return `${left}${tpl.name}${right}`;
  };

  Engine.getGearStats = function (gear) {
    const tpl = Data.ITEMS[gear.templateId];
    const acc = {};
    if (!tpl) return acc;
    Engine.applyBonusObj(acc, tpl.stats, 1);
    for (const af of gear.affixes || []) {
      acc[af.stat] = (acc[af.stat] || 0) + af.value;
    }
    if (gear.corruptAffix && gear.corruptAffix.stat) {
      acc[gear.corruptAffix.stat] = (acc[gear.corruptAffix.stat] || 0) + gear.corruptAffix.value;
    }
    return acc;
  };

  Engine.BASE_GEAR_WEIGHTS = {
    atk: 3.2, maxHp: 0.45, def: 2.8, maxMp: 0.6, spd: 2.2,
    ins: 4, luck: 4, mpRegen: 3.5, critMp: 4,
    critChance: 260, critMult: 90, comboChance: 260, lifesteal: 240,
    thorns: 140, dmgReduce: 280, armorPen: 220, finalDmg: 300,
    skillDmg: 200, basicDmg: 170, dotMult: 200,
    poisonMult: 140, burnMult: 140, thunderMult: 140, iceMult: 140, swordMult: 140,
    poisonChance: 150, burnChance: 150, shockChance: 150, chillChance: 150,
    startShieldPct: 180, shieldGain: 150, hpRegenPct: 450, mpCostReduce: 180, killHealPct: 160,
    cultMult: 160, dropMult: 90, stoneMult: 80
  };

  Engine.getGearScore = function (gear) {
    const tpl = Data.ITEMS[gear.templateId];
    const st = Engine.getGearStats(gear);
    let score = tpl && tpl.uniqueEffect ? 180 : 0;
    const weights = Engine.BASE_GEAR_WEIGHTS;
    for (const k of Object.keys(st)) {
      score += (st[k] || 0) * (weights[k] || 1);
    }
    return Math.round(score);
  };

  // 根据玩家【天赋选择 + 事件机缘（道痕/命格/道统）】为主、【功法/主动技】为辅，分析 Build 偏向并给出词条权重
  Engine.analyzePlayerBuild = function (state) {
    const mult = {};
    Object.keys(Engine.BASE_GEAR_WEIGHTS).forEach((k) => { mult[k] = 1.0; });
    const statAlias = { atkMult: 'atk', defMult: 'def', hpMult: 'maxHp', mpMult: 'maxMp' };
    const normStat = (k) => statAlias[k] || k;
    const boost = (k, f) => {
      const nk = normStat(k);
      if (mult[nk] !== undefined) mult[nk] *= f;
    };
    const arch = {
      sword: 0, thunder: 0, burn: 0, ice: 0, poison: 0,
      body: 0, mana: 0, crit: 0, combo: 0, blood: 0
    };
    const coreElems = new Set(); // 由天赋/道痕/命格/道统确立的核心元素
    const basis = [];

    // 将任意属性对象折算为词条权重与流派倾向
    const feedStats = (statsObj, strength, markElem) => {
      if (!statsObj || typeof statsObj !== 'object') return;
      Object.keys(statsObj).forEach((rawK) => {
        const val = statsObj[rawK];
        if (!val || val <= 0) return;
        const k = normStat(rawK);
        if (mult[k] !== undefined) {
          boost(k, 1 + 0.28 * strength);
        }
        if (k === 'swordMult') { arch.sword += 1.4 * strength; if (markElem) coreElems.add('sword'); }
        else if (k === 'thunderMult' || k === 'shockChance') { arch.thunder += 1.3 * strength; if (markElem) coreElems.add('thunder'); }
        else if (k === 'burnMult' || k === 'burnChance') { arch.burn += 1.3 * strength; if (markElem) coreElems.add('burn'); }
        else if (k === 'iceMult' || k === 'chillChance') { arch.ice += 1.3 * strength; if (markElem) coreElems.add('ice'); }
        else if (k === 'poisonMult' || k === 'poisonChance') { arch.poison += 1.35 * strength; if (markElem) coreElems.add('poison'); }
        else if (k === 'dotMult') { arch.poison += 0.65 * strength; arch.burn += 0.65 * strength; }
        else if (k === 'def' || k === 'dmgReduce' || k === 'shieldGain' || k === 'startShieldPct' || k === 'thorns') { arch.body += 0.9 * strength; }
        else if (k === 'maxMp' || k === 'mpRegen' || k === 'mpCostReduce' || k === 'critMp') { arch.mana += 0.9 * strength; }
        else if (k === 'critChance' || k === 'critMult') { arch.crit += 1.0 * strength; }
        else if (k === 'comboChance' || k === 'basicDmg') { arch.combo += 1.1 * strength; }
        else if (k === 'lifesteal' || k === 'hpRegenPct') { arch.blood += 0.9 * strength; }
      });
    };

    // 1.【核心权重】天赋星盘选择（读取所有已点节点的真实属性、分支投入点数与终极基石）
    const branchPts = {};
    const keystones = {};
    const keystoneNames = [];
    const unlocked = (state.talents && Array.isArray(state.talents.unlocked)) ? state.talents.unlocked : [];
    unlocked.forEach((nid) => {
      const n = Data.TALENT_MAP && Data.TALENT_MAP[nid];
      if (!n || n.kind === 'start') return;
      const w = n.kind === 'keystone' ? 3 : n.kind === 'notable' ? 2 : 1;
      branchPts[n.branch] = (branchPts[n.branch] || 0) + w;
      if (n.stats) feedStats(n.stats, n.kind === 'keystone' ? 1.6 : n.kind === 'notable' ? 1.1 : 0.65, true);
      if (n.keystone) {
        keystones[n.keystone] = true;
        keystoneNames.push(n.name.replace('【基石】', ''));
      }
    });
    const sortedBranches = Object.keys(branchPts).sort((a, b) => branchPts[b] - branchPts[a]);
    if (sortedBranches.length > 0 && branchPts[sortedBranches[0]] >= 2) {
      const bNames = sortedBranches.slice(0, 2)
        .filter((bk) => branchPts[bk] >= 2)
        .map((bk) => `${(Data.TALENT_BRANCHES && Data.TALENT_BRANCHES[bk] && Data.TALENT_BRANCHES[bk].name) || bk}${branchPts[bk]}点`);
      basis.push(`天赋「${bNames.join(' / ')}${keystoneNames.length ? ` · ${keystoneNames[0]}` : ''}」`);
    } else if (keystoneNames.length) {
      basis.push(`基石「${keystoneNames.join(' / ')}」`);
    }
    sortedBranches.forEach((bk, rank) => {
      const pts = branchPts[bk];
      if (pts < 2) return;
      const f = Math.min(2.2, pts / 4) * (rank === 0 ? 1 : 0.55);
      if (bk === 'edge') { arch.sword += 1.4 * f; arch.crit += 1.0 * f; boost('swordMult', 1 + 0.35 * f); boost('critChance', 1 + 0.2 * f); boost('critMult', 1 + 0.22 * f); }
      else if (bk === 'mana') { arch.mana += 1.8 * f; boost('maxMp', 1 + 0.32 * f); boost('mpRegen', 1 + 0.32 * f); boost('skillDmg', 1 + 0.26 * f); }
      else if (bk === 'elem') { arch.thunder += 0.7 * f; arch.burn += 0.7 * f; arch.ice += 0.7 * f; boost('skillDmg', 1 + 0.25 * f); }
      else if (bk === 'venom') { arch.poison += 1.6 * f; boost('poisonMult', 1 + 0.35 * f); boost('dotMult', 1 + 0.35 * f); boost('poisonChance', 1 + 0.28 * f); coreElems.add('poison'); }
      else if (bk === 'body') { arch.body += 1.8 * f; boost('def', 1 + 0.38 * f); boost('maxHp', 1 + 0.35 * f); boost('dmgReduce', 1 + 0.28 * f); }
      else if (bk === 'fate') { arch.crit += 0.9 * f; boost('critChance', 1 + 0.22 * f); boost('luck', 1 + 0.3 * f); boost('ins', 1 + 0.25 * f); }
    });

    const tips = [];
    if (keystones.ks_def_to_atk) { boost('def', 2.4); boost('dmgReduce', 1.35); arch.body += 3.0; tips.push('已点「以守代攻」，防御可转化为大量攻击'); }
    if (keystones.ks_immovable) { mult.spd = 0; boost('def', 1.6); boost('dmgReduce', 1.55); boost('maxHp', 1.45); tips.push('「不动如山」锁定速度，无需速度词条'); }
    if (keystones.ks_mom || keystones.ks_archmage) { boost('maxMp', 2.5); boost('mpRegen', 2.0); boost('mpCostReduce', 1.45); arch.mana += 3.0; }
    if (keystones.ks_blood_magic) { mult.maxMp *= 0.2; mult.mpRegen *= 0.2; boost('maxHp', 2.1); boost('lifesteal', 2.1); boost('hpRegenPct', 1.85); arch.blood += 3.0; tips.push('「血祭燃魂」下优先气血与吸血'); }
    if (keystones.ks_toxic_mastery) { boost('dotMult', 2.0); boost('poisonMult', 1.9); boost('poisonChance', 1.7); arch.poison += 3.0; coreElems.add('poison'); }
    if (keystones.ks_shatter) { boost('iceMult', 2.0); boost('chillChance', 1.9); boost('critMult', 1.45); arch.ice += 3.0; coreElems.add('ice'); }
    if (keystones.ks_elemental_harmony) { boost('thunderMult', 1.75); boost('burnMult', 1.75); boost('iceMult', 1.75); boost('skillDmg', 1.45); coreElems.add('thunder'); coreElems.add('burn'); coreElems.add('ice'); }
    if (keystones.ks_frenzy_combo) { boost('comboChance', 2.0); boost('lifesteal', 1.55); boost('spd', 1.4); arch.combo += 2.8; }
    if (keystones.ks_one_strike) { boost('critChance', 1.9); boost('critMult', 2.0); boost('armorPen', 1.45); mult.comboChance *= 0.4; arch.crit += 2.8; }
    if (keystones.ks_low_life) { boost('startShieldPct', 1.9); boost('shieldGain', 1.9); boost('dmgReduce', 1.55); arch.body += 2.2; }
    if (keystones.ks_quick_cast) { boost('skillDmg', 1.6); boost('mpCostReduce', 1.55); boost('mpRegen', 1.5); arch.mana += 2.0; }

    // 2.【核心权重】事件机缘：本世道痕（state.boons）
    const boonNames = [];
    if (Array.isArray(state.boons) && Data.getExploreBoon) {
      state.boons.forEach((bid) => {
        const b = Data.getExploreBoon(bid);
        if (!b) return;
        boonNames.push(b.name);
        if (b.stats) feedStats(b.stats, 1.55, true);
        if (b.hook === 'first_strike_22') { boost('spd', 1.5); boost('critChance', 1.35); boost('finalDmg', 1.25); arch.crit += 1.4; }
        else if (b.hook === 'kill_sustain') { boost('lifesteal', 1.5); boost('killHealPct', 1.45); boost('maxHp', 1.25); arch.blood += 1.6; }
        else if (b.hook === 'crit_mp_spark') { boost('critChance', 1.55); boost('critMult', 1.5); boost('critMp', 1.45); boost('skillDmg', 1.25); arch.crit += 1.8; }
        else if (b.hook === 'low_hp_spark') { boost('startShieldPct', 1.5); boost('shieldGain', 1.45); boost('dmgReduce', 1.35); boost('maxHp', 1.3); arch.body += 1.6; }
      });
    }
    if (boonNames.length) {
      basis.push(`道痕「${boonNames.slice(0, 2).join('、')}${boonNames.length > 2 ? `等${boonNames.length}道` : ''}」`);
    }

    // 3.【核心权重】先天命格（state.fate）与本命道统（state.ascendancy）
    const fate = state.fate && state.fate.id && Data.getFate ? Data.getFate(state.fate.id) : null;
    if (fate) {
      basis.push(`命格「${fate.name}」`);
      if (fate.bonus) feedStats(fate.bonus, 1.65, true);
      if (fate.loneBonus && (!Engine.getCompanions || Engine.getCompanions(state).length === 0)) {
        feedStats(fate.loneBonus, 1.2, false);
      }
    }
    if (state.ascendancy && state.ascendancy.id && Data.getAscendancy) {
      const ascDef = Data.getAscendancy(state.ascendancy.id);
      if (ascDef) basis.push(`道统「${ascDef.name}」`);
      if (Data.getAscNode) {
        (state.ascendancy.unlocked || []).forEach((nid) => {
          const an = Data.getAscNode(state.ascendancy.id, nid);
          if (an && an.stats) feedStats(an.stats, 1.35, true);
        });
      }
    }

    // 4.【轻权重】正向奇遇灵佑（仅临时状态，忽略负面煞厄）与宗门庇佑
    if (Array.isArray(state.tempBuffs) && Data.getExploreBuff) {
      state.tempBuffs.forEach((tb) => {
        if (!tb || tb.charges <= 0) return;
        const def = Data.getExploreBuff(tb.id);
        if (def && !def.isDebuff && def.stats) feedStats(def.stats, 0.35, false);
      });
    }
    const sect = state.sect && state.sect.id && Data.getSect ? Data.getSect(state.sect.id) : null;
    if (sect && sect.bonus) feedStats(sect.bonus, 0.45, false);

    // 5.【辅助参考】已装配主动技与功法（权重低于天赋与机缘，不喧宾夺主）
    const activeIds = (state.skills && Array.isArray(state.skills.activeSlots)) ? state.skills.activeSlots : [];
    activeIds.forEach((aid) => {
      if (!aid || !Data.ACTIVE_SKILLS || !Data.ACTIVE_SKILLS[aid]) return;
      const sk = Data.ACTIVE_SKILLS[aid];
      const tags = sk.tags || [];
      if (sk.mpCost >= 28) { boost('mpRegen', 1.12); boost('mpCostReduce', 1.12); }
      if (tags.includes('斩击')) { arch.sword += 0.6; boost('swordMult', 1.18); }
      if (tags.includes('连击')) { arch.combo += 0.6; boost('comboChance', 1.15); }
      if (tags.includes('爆发')) { arch.crit += 0.5; boost('critMult', 1.15); }
      if (tags.includes('雷霆')) { arch.thunder += 0.6; boost('thunderMult', 1.18); }
      if (tags.includes('火焰')) { arch.burn += 0.6; boost('burnMult', 1.18); }
      if (tags.includes('寒冰')) { arch.ice += 0.6; boost('iceMult', 1.18); }
      if (tags.includes('剧毒')) { arch.poison += 0.6; boost('poisonMult', 1.18); }
      if (tags.includes('护盾')) { arch.body += 0.55; boost('shieldGain', 1.15); }
      if (tags.includes('体魄')) { arch.body += 0.55; boost('maxHp', 1.12); boost('def', 1.12); }
      if (tags.includes('血祭')) { arch.blood += 0.6; boost('lifesteal', 1.18); }
    });
    const eqSkills = (state.skills && state.skills.equipped) ? Object.values(state.skills.equipped) : [];
    eqSkills.forEach((sid) => {
      const sk = sid && Data.SKILLS && Data.SKILLS[sid];
      if (sk && sk.bonusPerLevel) feedStats(sk.bonusPerLevel, 0.3, false);
    });

    // 若天赋/道痕/命格/道统已明确确立主攻元素，压低完全未用到的异系元素词条
    if (coreElems.size > 0) {
      const elemMap = {
        sword: ['swordMult'],
        thunder: ['thunderMult', 'shockChance'],
        burn: ['burnMult', 'burnChance'],
        ice: ['iceMult', 'chillChance'],
        poison: ['poisonMult', 'poisonChance']
      };
      Object.keys(elemMap).forEach((el) => {
        if (!coreElems.has(el)) elemMap[el].forEach((k) => boost(k, 0.42));
      });
      if (!coreElems.has('poison') && !coreElems.has('burn')) boost('dotMult', 0.45);
    }

    // 6. 面板软/硬上限动态修正
    const c = state.computed || {};
    if ((c.critChance || 0) >= 0.90) {
      mult.critChance *= 0.35;
      boost('critMult', 1.4);
      tips.push('暴击率已近上限，优先堆暴击伤害');
    }
    if ((c.dmgReduce || 0) >= 0.65) {
      mult.dmgReduce *= 0.35;
      tips.push('减伤已接近上限，可转堆气血/护盾');
    }
    if ((c.lifesteal || 0) >= 0.55) {
      mult.lifesteal *= 0.4;
    }

    // 7. 生成流派标签与核心/次选/避坑词条
    const archNames = {
      sword: '剑意斩击', thunder: '雷霆法伤', burn: '烈焰灼烧', ice: '极寒控场',
      poison: '剧毒持续', body: '玄甲护体', mana: '灵海奥法', crit: '暴击爆发',
      combo: '连击疾风', blood: '血祭续航'
    };
    const rankedArch = Object.keys(arch)
      .filter((k) => arch[k] >= 1.8)
      .sort((a, b) => arch[b] - arch[a]);
    const label = rankedArch.length >= 2
      ? `${archNames[rankedArch[0]]} · ${archNames[rankedArch[1]]}`
      : rankedArch.length === 1
        ? archNames[rankedArch[0]]
        : '均衡成长（待点天赋/觅道痕）';

    const affixStats = Data.AFFIXES
      ? Array.from(new Set(Data.AFFIXES.map((a) => a.stat)))
      : Object.keys(Engine.BASE_GEAR_WEIGHTS);
    const rankedStats = affixStats
      .filter((k) => mult[k] !== undefined && !['cultMult', 'dropMult', 'stoneMult'].includes(k))
      .sort((a, b) => mult[b] - mult[a]);
    const coreStats = rankedStats.filter((k) => mult[k] >= 1.25).slice(0, 5);
    if (coreStats.length < 3) {
      ['atk', 'finalDmg', 'critChance', 'maxHp', 'def'].forEach((k) => {
        if (coreStats.length < 4 && !coreStats.includes(k)) coreStats.push(k);
      });
    }
    const secondaryStats = rankedStats.filter((k) => !coreStats.includes(k) && mult[k] >= 1.05).slice(0, 3);
    const avoidStats = rankedStats.filter((k) => mult[k] <= 0.45).slice(0, 3);

    return { label, mult, coreStats, secondaryStats, avoidStats, basis, tip: tips[0] || '' };
  };

  Engine.getGearFitScore = function (state, gear, profile) {
    if (!gear) return 0;
    const tpl = Data.ITEMS[gear.templateId];
    if (!tpl) return 0;
    const prof = profile || Engine.analyzePlayerBuild(state);
    const st = Engine.getGearStats(gear);
    const hScale = (gear.isHeirloom && Engine.getHeirloomScale && state && state.player)
      ? Engine.getHeirloomScale(gear, state.player.realmIndex)
      : 1;
    let score = tpl.uniqueEffect ? 180 : 0;
    const base = Engine.BASE_GEAR_WEIGHTS;
    for (const k of Object.keys(st)) {
      const m = prof.mult[k] !== undefined ? prof.mult[k] : 1;
      score += (st[k] || 0) * hScale * (base[k] || 1) * m;
    }
    return Math.round(score);
  };

  const _gearEvalCache = { sig: '', base: null, map: Object.create(null) };
  const _gearSimBaseCache = { key: '', res: null };

  Engine.getGearAffixSig = function (gear) {
    if (!gear) return '';
    const ca = gear.corruptAffix ? `${gear.corruptAffix.id}=${gear.corruptAffix.value}` : '';
    return `${gear.uid}:${gear.rarity}:${gear.isHeirloom ? 1 : 0}:${gear.tempered ? 1 : 0}:${ca}:${(gear.affixes || []).map((a) => `${a.id}=${a.value}`).join(',')}`;
  };

  Engine.getBuildStateSig = function (state) {
    const eq = state.equipment || {};
    const eqSig = Object.keys(eq).sort().map((k) => {
      const g = eq[k] ? Engine.getGear(state, eq[k]) : null;
      return `${k}=${g ? Engine.getGearAffixSig(g) : ''}`;
    }).join('|');
    const talSig = ((state.talents && state.talents.unlocked) || []).length;
    const sk = state.skills || {};
    const actSig = (sk.activeSlots || []).join(',');
    const eqSkSig = Object.values(sk.equipped || {}).map((id) => `${id}:${(sk.owned && sk.owned[id]) || 0}`).join(',');
    const boonSig = (state.boons || []).join(',');
    const fateSig = (state.fate && state.fate.id) || '';
    const ascSig = (state.ascendancy && state.ascendancy.id) || '';
    const zId = (state.idle && state.idle.zoneId) || '';
    const ri = (state.player && state.player.realmIndex) || 0;
    const tr = state.tribulation || 0;
    return `${ri}|${zId}|${tr}|${eqSig}|${talSig}|${actSig}|${eqSkSig}|${boonSig}|${fateSig}|${ascSig}`;
  };

  Engine.getZoneAvgEnemy = function (state) {
    const z = Data.getZone && state.idle ? Data.getZone(state.idle.zoneId) : null;
    const list = (z && Array.isArray(z.enemies) ? z.enemies : [])
      .map((id) => Data.ENEMIES && Data.ENEMIES[id])
      .filter(Boolean);
    if (list.length > 0) {
      const n = list.length;
      return {
        hp: list.reduce((a, e) => a + (e.hp || 100), 0) / n,
        atk: list.reduce((a, e) => a + (e.atk || 15), 0) / n,
        def: list.reduce((a, e) => a + (e.def || 5), 0) / n,
        spd: list.reduce((a, e) => a + (e.spd || 10), 0) / n,
        zoneName: z.name
      };
    }
    const r = Data.getRealm ? Data.getRealm((state.player && state.player.realmIndex) || 0) : null;
    const b = (r && r.baseStats) || { maxHp: 120, atk: 18, def: 6, spd: 10 };
    return { hp: b.maxHp, atk: b.atk, def: b.def, spd: b.spd, zoneName: (z && z.name) || '当前区域' };
  };

  // 安全临时换装执行回调，绝不污染真实装备/血蓝/经验/面板
  Engine.withTempEquip = function (state, slot, gearUid, fn) {
    const prevUid = state.equipment ? state.equipment[slot] : undefined;
    const prevComputed = state.computed;
    const prevHp = state.player.hp;
    const prevMp = state.player.mp;
    const prevExp = state.player.exp;
    try {
      state.equipment[slot] = gearUid;
      Engine.recalcStats(state, false);
      return fn(state.computed);
    } finally {
      state.equipment[slot] = prevUid;
      state.computed = prevComputed;
      state.player.hp = prevHp;
      state.player.mp = prevMp;
      state.player.exp = prevExp;
    }
  };

  // 确定性边际战斗评估（严格对应 combat.js 的减防/暴击/连击/减伤/护盾/吸血公式，零波动）
  Engine.evaluateCombatPower = function (state, avgEnemy) {
    const c = state.computed || Engine.recalcStats(state, false);
    const ks = c.keystones || {};
    const e = avgEnemy || Engine.getZoneAvgEnemy(state);

    // 1. 暴击与破甲期望
    const critCap = ks.ks_frenzy_combo ? 0.35 : 0.98;
    const critProb = Utils.clamp(c.critChance || 0.05, 0.05, critCap);
    const critFactor = (1 - critProb) + critProb * (c.critMult || 1.5);
    const pen = Utils.clamp((c.armorPen || 0) + (ks.ks_one_strike ? critProb * 0.35 : 0), 0, 0.90);
    const effDef = (e.def || 0) * (1 - pen);

    // 2. 主动技与普攻混合输出（含元素倍率与蓝量续航折算）
    const activeIds = (state.skills && Array.isArray(state.skills.activeSlots)) ? state.skills.activeSlots : [];
    const actives = activeIds.map((id) => id && Data.ACTIVE_SKILLS && Data.ACTIVE_SKILLS[id]).filter(Boolean);
    const tagMultOf = (tags) => {
      let m = 1;
      const t = tags || [];
      if (t.includes('斩击')) m *= (c.swordMult || 1);
      if (t.includes('雷霆')) m *= (c.thunderMult || 1);
      if (t.includes('火焰')) m *= (c.burnMult || 1);
      if (t.includes('寒冰')) m *= (c.iceMult || 1);
      if (t.includes('剧毒')) m *= (c.poisonMult || 1);
      return m;
    };

    const basicBase = c.atk * 1.0;
    const basicRaw = Math.max(basicBase * 0.24, basicBase - effDef * 0.62);
    const comboMult = 1 + Utils.clamp(c.comboChance || 0, 0, 0.95) * (ks.ks_one_strike ? 0.25 : 0.65);
    const basicDps = basicRaw * (c.basicDmg || 1) * comboMult;

    let skillShare = 0;
    let avgSkillRaw = basicDps;
    if (actives.length > 0) {
      let sumDps = 0;
      let sumMp = 0;
      actives.forEach((sk) => {
        const hits = sk.hits || 1;
        const mult = sk.mult || 1.25;
        const bp = c.atk * mult;
        const raw = Math.max(bp * 0.24, bp - effDef * 0.62) * hits * tagMultOf(sk.tags);
        sumDps += raw;
        sumMp += (sk.mpCost || 12) * (1 - (c.mpCostReduce || 0));
      });
      avgSkillRaw = (sumDps / actives.length) * (c.skillDmg || 1);
      const avgMpCost = Math.max(1, sumMp / actives.length);
      const mpPerRound = ks.ks_blood_magic
        ? avgMpCost * 1.5
        : (c.mpRegen || 1) + critProb * (c.critMp || 0) + (c.maxMp || 0) * 0.08;
      skillShare = Utils.clamp(mpPerRound / avgMpCost, 0.22, 0.72);
    }

    let dps = (basicDps * (1 - skillShare) + avgSkillRaw * skillShare) * (c.finalDmg || 1) * critFactor;
    if (ks.ks_toxic_mastery) dps *= 0.65;

    // 3. 持续伤害（中毒/灼烧）与速度先手轻微加成
    const dotRate = ((c.poisonChance || 0) * (c.poisonMult || 1) + (c.burnChance || 0) * (c.burnMult || 1)) * (c.dotMult || 1);
    const dotDps = c.atk * 0.22 * dotRate * (ks.ks_toxic_mastery ? 2.1 : 1.0);
    dps += dotDps;
    if ((c.shockChance || 0) > 0) dps *= (1 + Math.min(0.18, (c.shockChance || 0) * 0.22));
    if (c.spd > (e.spd || 10)) dps *= 1.04; // 先手优势

    // 4. 有效生存（EHP = 折合可扛怪物回合数 × 100）
    const enemyRaw = Math.max((e.atk || 10) * 0.22, (e.atk || 10) - (c.def || 0) * 0.65);
    const taken = Math.max(1, enemyRaw * (1 - Utils.clamp(c.dmgReduce || 0, 0, 0.72)) * 1.0175);
    const startShield = Math.min(c.maxHp * 0.9, c.maxHp * (c.startShieldPct || 0) * (c.shieldGain || 1));
    const sustainPerRound = c.maxHp * (c.hpRegenPct || 0) + Math.min(c.maxHp * 0.28, dps * (c.lifesteal || 0));
    const effectivePool = c.maxHp + startShield + Math.min(c.maxHp * 0.65, sustainPerRound * 5);
    const roundsToDie = Math.max(0.5, effectivePool / taken);
    const ehp = roundsToDie * 100;

    // 5. 综合实战战力（输出占 62% 弹性、生存占 38% 弹性）
    const power = Math.pow(Math.max(1, dps), 0.62) * Math.pow(Math.max(1, roundsToDie * 10), 0.38);
    return { dps: Math.round(dps), ehp: Math.round(ehp), power };
  };

  // 获取单件备用装备相对当前槽位装备的边际战力变化（带缓存）
  Engine.getGearCombatDelta = function (state, gear) {
    if (!gear || !state) return null;
    const tpl = Data.ITEMS[gear.templateId];
    if (!tpl || !tpl.slot) return null;
    const sig = Engine.getBuildStateSig(state);
    if (_gearEvalCache.sig !== sig) {
      _gearEvalCache.sig = sig;
      _gearEvalCache.avgEnemy = Engine.getZoneAvgEnemy(state);
      _gearEvalCache.base = Engine.evaluateCombatPower(state, _gearEvalCache.avgEnemy);
      _gearEvalCache.map = Object.create(null);
    }
    const gKey = Engine.getGearAffixSig(gear);
    if (_gearEvalCache.map[gKey]) return _gearEvalCache.map[gKey];

    const base = _gearEvalCache.base;
    const next = Engine.withTempEquip(state, tpl.slot, gear.uid, () => Engine.evaluateCombatPower(state, _gearEvalCache.avgEnemy));
    const pct = (a, b) => (b > 0 ? Math.round(((a - b) / b) * 100) : 0);
    const res = {
      baseDps: base.dps,
      newDps: next.dps,
      dpsPct: pct(next.dps, base.dps),
      baseEhp: base.ehp,
      newEhp: next.ehp,
      ehpPct: pct(next.ehp, base.ehp),
      basePower: Math.round(base.power),
      newPower: Math.round(next.power),
      powerDiff: next.power - base.power,
      powerPct: pct(next.power, base.power)
    };
    _gearEvalCache.map[gKey] = res;
    return res;
  };

  // 真实战斗静默试算（调用 resolveCombat isSpar，完整计入套装/异宝/基石/道痕/蓝耗循环，0 经验/血蓝副作用）
  Engine.simGearVsEquipped = function (state, gear, runs) {
    if (!gear || !state || !Engine.resolveCombat) return null;
    const tpl = Data.ITEMS[gear.templateId];
    if (!tpl || !tpl.slot) return null;
    const z = Data.getZone(state.idle.zoneId);
    const enemyIds = (z && Array.isArray(z.enemies) && z.enemies.length) ? z.enemies : [];
    const enemies = enemyIds.map((id) => Data.ENEMIES[id]).filter(Boolean);
    if (!enemies.length) return null;
    const n = Math.max(3, Math.min(12, runs || 6));

    const runBatch = () => {
      let wins = 0;
      let sumDps = 0;
      let sumRounds = 0;
      for (let i = 0; i < n; i++) {
        const base = enemies[i % enemies.length];
        const safeEnemy = { ...base, exp: 0, stones: [0, 0], drops: [] };
        const r = Engine.resolveCombat(state, null, { enemyObj: safeEnemy, isSpar: true, silent: true, maxRounds: 24 });
        if (r && r.win) wins++;
        const rds = Math.max(1, (r && r.rounds) || 1);
        sumRounds += rds;
        sumDps += ((r && r.totalDealt) || 0) / rds;
      }
      return {
        winPct: Math.round((wins / n) * 100),
        dps: Math.round(sumDps / n),
        rounds: Number((sumRounds / n).toFixed(1))
      };
    };

    const sig = Engine.getBuildStateSig(state);
    const baseKey = `${sig}|${n}`;
    let baseRes = _gearSimBaseCache.key === baseKey ? _gearSimBaseCache.res : null;
    if (!baseRes) {
      baseRes = Engine.withTempEquip(state, tpl.slot, state.equipment[tpl.slot], runBatch);
      _gearSimBaseCache.key = baseKey;
      _gearSimBaseCache.res = baseRes;
    }
    const newRes = Engine.withTempEquip(state, tpl.slot, gear.uid, runBatch);
    const dpsPct = baseRes.dps > 0 ? Math.round(((newRes.dps - baseRes.dps) / baseRes.dps) * 100) : 0;
    return {
      zoneName: (z && z.name) || '当前区域',
      runs: n,
      baseWin: baseRes.winPct,
      newWin: newRes.winPct,
      winDiff: newRes.winPct - baseRes.winPct,
      baseDps: baseRes.dps,
      newDps: newRes.dps,
      dpsPct,
      baseRounds: baseRes.rounds,
      newRounds: newRes.rounds
    };
  };

  Engine.getRecommendedGear = function (state, profile, mode) {
    const prof = profile || Engine.analyzePlayerBuild(state);
    const useCombat = mode !== 'fit';
    const equipped = state.equipment || {};
    const equippedSet = new Set(Object.values(equipped).filter(Boolean));
    const slots = Object.keys(global.XianTu.EQUIP_SLOTS || equipped);
    const bySlot = {};
    const bestUidBySlot = {};
    const list = [];
    slots.forEach((slot) => {
      const curUid = equipped[slot];
      const curGear = curUid ? Engine.getGear(state, curUid) : null;
      const curFit = curGear ? Engine.getGearFitScore(state, curGear, prof) : 0;
      let best = null;
      let bestMetric = useCombat ? 0.001 : curFit;
      let bestFit = curFit;
      let bestDelta = null;
      (state.gearBag || []).forEach((g) => {
        if (!g || equippedSet.has(g.uid)) return;
        const tpl = Data.ITEMS[g.templateId];
        if (!tpl || tpl.slot !== slot) return;
        const f = Engine.getGearFitScore(state, g, prof);
        if (useCombat) {
          const d = Engine.getGearCombatDelta(state, g);
          const metric = d ? d.powerDiff : 0;
          if (metric > bestMetric) {
            bestMetric = metric;
            best = g;
            bestFit = f;
            bestDelta = d;
          }
        } else if (f > bestMetric) {
          bestMetric = f;
          best = g;
          bestFit = f;
        }
      });
      if (best) {
        const entry = { slot, gear: best, curGear, fit: bestFit, curFit, gain: bestFit - curFit, delta: bestDelta };
        bySlot[slot] = entry;
        bestUidBySlot[slot] = best.uid;
        list.push(entry);
      }
    });
    return { bySlot, bestUidBySlot, list };
  };

  Engine.createInitialState = function (daoName) {
    const state = {
      version: Engine.SAVE_VERSION,
      createdAt: Date.now(),
      lastTickAt: Date.now(),
      player: {
        name: (daoName && daoName.trim()) || '无名散修',
        realmIndex: 0,
        exp: 0,
        hp: 120,
        mp: 60,
        energy: 90,
        maxEnergy: 100,
        stones: 90,
        insight: 12,
        battleHeat: 0,
        seclusionBonus: 0,
        age: 16.0,
        baseIns: 10,
        baseLuck: 10,
        breakPity: 0
      },
      equipment: {
        weapon: null,
        armor: null,
        accessory: null,
        treasure: null
      },
      gearBag: [],
      lockedItems: [],
      skills: {
        owned: {
          skill_basic_breath: 1
        },
        equipped: {
          mental: 'skill_basic_breath',
          attack: null,
          body: null
        },
        unlockedActives: ['act_qi_slash'],
        activeSlots: ['act_qi_slash', null, null],
        unlockedSupports: ['sup_poison', 'sup_efficiency'],
        supportSlots: [
          ['sup_poison', null],
          [null, null],
          [null, null]
        ],
        skillConditions: ['always', 'always', 'always'],
        archived: []
      },
      talents: {
        unlocked: ['t_start'],
        points: 2, // 起步赠 2 点，配合分层消耗（小1 / 专精2 / 基石3）强调取舍
        spentPoints: 0
      },
      ascendancy: { id: null, unlocked: [], trialsCleared: [] },
      atlas: { points: 0, earned: 0, unlocked: [], sources: {} },
      flasks: { unlocked: ['flask_heal'], equipped: ['flask_heal', null], charges: { flask_heal: 100 } },
      heirloomUid: null,
      tribulation: 0,
      skillPresets: [null, null, null],
      sect: { id: null, contribution: 0, totalContrib: 0, rank: 0, lastStipendAt: 0, taskCharges: 3, taskUpdatedAt: Date.now() },
      achievements: { claimed: [] },
      tower: { floor: 1, bestFloor: 0 },
      estate: { gather: 0, cushion: 0, garden: 0, gardenTimer: 0 },
      fate: { id: null, choices: Engine.rollFateChoices(), rerolled: false },
      inventory: [
        { id: 'pill_heal_s', count: 3 },
        { id: 'pill_exp_s', count: 1 }
      ],
      idle: {
        enabled: true,
        mode: 'hunt',
        resting: false,
        consecLosses: 0,
        retreated: false,
        lastRounds: 4,
        focusSkillId: null,
        zoneId: 'zone_qingyun',
        autoRestPct: 0.30,
        combatCooldown: 2.0,
        tickCounter: 0
      },
      npcs: {},
      mainCompanionId: null,
      flags: {},
      stats: {
        kills: 0,
        explores: 0,
        dungeonClears: 0,
        breakthroughs: 0
      },
      meta: {
        ascensions: 0,
        endings: [],
        pastCompanions: []
      },
      activeEvent: null,
      activeDungeon: null,
      journey: null,
      activeCg: null,
      boons: [],
      tempBuffs: [],
      mqClues: 0,
      mqFullMisses: 0,
      recentEvents: [],
      shop: { items: [], nextRefreshAt: 0, manualRefreshes: 0 },
      lastBattleReport: null,
      offlineReport: null,
      settings: {
        theme: 'dark',
        fontSize: 'auto',
        logFilter: 'all',
        useBreakPill: true,
        autoBreakMinor: false,
        autoSwitchZone: true,
        keepT1OnSell: true,
        keepUnlearnedBooks: true,
        autoSellCommon: false,
        autoSellSpirit: false,
        autoSellMystic: false,
        autoSellEarth: false,
        autoSellDupBooks: false,
        hideLowSkills: 'none',
        hideOwnedShop: false,
        dungeonModCount: 0,
        bgmEnabled: true,
        sfxEnabled: true,
        bgmTrack: 'auto',
        volume: 0.35,
        bgmVolume: 1,
        sfxVolume: 1
      },
      logs: []
    };

    Engine.recalcStats(state, true);
    if (Engine.ensureShopFresh) Engine.ensureShopFresh(state, true);
    Engine.addLog(state, 'system', '晨雾初散，你于青云山脚筑起一间简陋草庐，就此踏上问仙之途。');
    Engine.addLog(state, 'system', '提示：本作无固定职业限制！可打开【万象道图】自由点选天赋与基石，在【功法】页为技能链接【辅助符文】，并围绕奇遇【异宝】与随机词条构筑专属玩法。');
    return state;
  };

  Engine.migrateState = function (raw) {
    if (!raw || typeof raw !== 'object' || !raw.player) return null;
    const base = Engine.createInitialState(raw.player.name);
    const oldVer = Number(raw.version) || 1;
    const merged = {
      ...base,
      ...raw,
      player: { ...base.player, ...(raw.player || {}) },
      equipment: { ...base.equipment, ...(raw.equipment || {}) },
      gearBag: Array.isArray(raw.gearBag) ? raw.gearBag.filter((g) => g && g.uid && Data.ITEMS[g.templateId]).map((g) => Engine.ensureGearSpirit(g)) : [],
      lockedItems: Array.isArray(raw.lockedItems) ? Array.from(new Set(raw.lockedItems.filter((id) => typeof id === 'string' && Data.ITEMS[id]))) : [],
      skills: {
        owned: { ...base.skills.owned, ...((raw.skills && raw.skills.owned) || {}) },
        equipped: { ...base.skills.equipped, ...((raw.skills && raw.skills.equipped) || {}) },
        unlockedActives: Array.isArray(raw.skills && raw.skills.unlockedActives)
          ? raw.skills.unlockedActives.filter((id) => Data.ACTIVE_SKILLS[id])
          : ['act_qi_slash'],
        activeSlots: Array.isArray(raw.skills && raw.skills.activeSlots)
          ? [0, 1, 2].map((i) => (raw.skills.activeSlots[i] && Data.ACTIVE_SKILLS[raw.skills.activeSlots[i]] ? raw.skills.activeSlots[i] : null))
          : ['act_qi_slash', null, null],
        unlockedSupports: Array.isArray(raw.skills && raw.skills.unlockedSupports)
          ? raw.skills.unlockedSupports.filter((id) => Data.SUPPORTS[id])
          : ['sup_poison', 'sup_efficiency'],
        supportSlots: Array.isArray(raw.skills && raw.skills.supportSlots)
          ? [0, 1, 2].map((i) => {
            const pair = Array.isArray(raw.skills.supportSlots[i]) ? raw.skills.supportSlots[i] : [null, null];
            return [0, 1].map((j) => (pair[j] && Data.SUPPORTS[pair[j]] ? pair[j] : null));
          })
          : [['sup_poison', null], [null, null], [null, null]],
        skillConditions: Array.isArray(raw.skills && raw.skills.skillConditions)
          ? [0, 1, 2].map((i) => raw.skills.skillConditions[i] || 'always')
          : ['always', 'always', 'always'],
        archived: Array.isArray(raw.skills && raw.skills.archived)
          ? Array.from(new Set(raw.skills.archived.filter((id) => Data.SKILLS[id])))
          : []
      },
      talents: {
        unlocked: Array.isArray(raw.talents && raw.talents.unlocked)
          ? raw.talents.unlocked.filter((id) => Data.TALENT_MAP[id])
          : ['t_start'],
        points: raw.talents && typeof raw.talents.points === 'number' ? raw.talents.points : 2,
        spentPoints: (raw.talents && typeof raw.talents.spentPoints === 'number')
          ? Math.max(0, Math.floor(raw.talents.spentPoints))
          : Math.max(0, (Array.isArray(raw.talents && raw.talents.unlocked) ? raw.talents.unlocked.length : 1) - 1)
      },
      ascendancy: {
        id: (raw.ascendancy && Data.getAscendancy && Data.getAscendancy(raw.ascendancy.id)) ? raw.ascendancy.id : null,
        unlocked: Array.isArray(raw.ascendancy && raw.ascendancy.unlocked) ? raw.ascendancy.unlocked.slice() : [],
        trialsCleared: Array.isArray(raw.ascendancy && raw.ascendancy.trialsCleared) ? raw.ascendancy.trialsCleared.slice() : []
      },
      atlas: {
        points: Math.max(0, (raw.atlas && Number(raw.atlas.points)) || 0),
        earned: Math.max(0, (raw.atlas && Number(raw.atlas.earned)) || 0),
        unlocked: Array.isArray(raw.atlas && raw.atlas.unlocked) ? raw.atlas.unlocked.slice() : [],
        sources: (raw.atlas && raw.atlas.sources && typeof raw.atlas.sources === 'object') ? { ...raw.atlas.sources } : {}
      },
      flasks: {
        unlocked: Array.isArray(raw.flasks && raw.flasks.unlocked) && raw.flasks.unlocked.length
          ? raw.flasks.unlocked.slice()
          : ['flask_heal'],
        equipped: Array.isArray(raw.flasks && raw.flasks.equipped)
          ? [0, 1].map((i) => raw.flasks.equipped[i] || null)
          : ['flask_heal', null],
        charges: (raw.flasks && raw.flasks.charges && typeof raw.flasks.charges === 'object')
          ? { ...raw.flasks.charges }
          : { flask_heal: 100 }
      },
      heirloomUid: raw.heirloomUid || null,
      tribulation: Math.max(0, Math.min(Data.TRIBULATION_MAX || 5, Math.floor(Number(raw.tribulation) || 0))),
      skillPresets: Array.isArray(raw.skillPresets)
        ? [0, 1, 2].map((i) => raw.skillPresets[i] || null)
        : [null, null, null],
      sect: {
        id: (raw.sect && Data.getSect && Data.getSect(raw.sect.id)) ? raw.sect.id : null,
        contribution: (raw.sect && Number(raw.sect.contribution)) || 0,
        totalContrib: (raw.sect && Number(raw.sect.totalContrib != null ? raw.sect.totalContrib : raw.sect.contribution)) || 0,
        rank: Math.max(0, Math.min(3, Math.floor((raw.sect && Number(raw.sect.rank)) || 0))),
        lastStipendAt: (raw.sect && Number(raw.sect.lastStipendAt)) || 0,
        taskCharges: (raw.sect && raw.sect.taskCharges !== undefined)
          ? Math.max(0, Math.min(Data.SECT_TASK_MAX || 3, Math.floor(Number(raw.sect.taskCharges) || 0)))
          : (Data.SECT_TASK_MAX || 3),
        taskUpdatedAt: (raw.sect && Number(raw.sect.taskUpdatedAt)) || Date.now()
      },
      achievements: {
        claimed: Array.isArray(raw.achievements && raw.achievements.claimed) ? raw.achievements.claimed.slice() : []
      },
      tower: {
        floor: Math.max(1, (raw.tower && Number(raw.tower.floor)) || 1),
        bestFloor: Math.max(0, (raw.tower && Number(raw.tower.bestFloor)) || 0)
      },
      estate: {
        gather: Math.max(0, (raw.estate && Number(raw.estate.gather)) || 0),
        cushion: Math.max(0, (raw.estate && Number(raw.estate.cushion)) || 0),
        garden: Math.max(0, (raw.estate && Number(raw.estate.garden)) || 0),
        gardenTimer: Math.max(0, (raw.estate && Number(raw.estate.gardenTimer)) || 0)
      },
      fate: {
        id: (raw.fate && Data.getFate && Data.getFate(raw.fate.id)) ? raw.fate.id : null,
        choices: Array.isArray(raw.fate && raw.fate.choices) && raw.fate.choices.length > 0 ? raw.fate.choices : Engine.rollFateChoices(),
        rerolled: Boolean(raw.fate && raw.fate.rerolled)
      },
      idle: { ...base.idle, ...(raw.idle || {}) },
      npcs: raw.npcs || {},
      mainCompanionId: (raw.mainCompanionId && raw.npcs && raw.npcs[raw.mainCompanionId] && raw.npcs[raw.mainCompanionId].companion) ? raw.mainCompanionId : null,
      flags: raw.flags || {},
      stats: { ...base.stats, ...(raw.stats || {}) },
      meta: {
        ascensions: (raw.meta && Number(raw.meta.ascensions)) || 0,
        endings: Array.isArray(raw.meta && raw.meta.endings) ? raw.meta.endings.slice() : [],
        pastCompanions: Array.isArray(raw.meta && raw.meta.pastCompanions) ? raw.meta.pastCompanions.slice() : []
      },
      settings: { ...base.settings, ...(raw.settings || {}) },
      boons: Array.isArray(raw.boons)
        ? Array.from(new Set(raw.boons.filter((id) => !Data.getExploreBoon || Data.getExploreBoon(id))))
        : [],
      tempBuffs: Array.isArray(raw.tempBuffs)
        ? raw.tempBuffs.filter((b) => b && b.id && b.charges > 0 && (!Data.getExploreBuff || Data.getExploreBuff(b.id)))
          .map((b) => ({ id: b.id, charges: Math.max(1, Math.floor(b.charges)) }))
        : [],
      journey: (raw.journey && typeof raw.journey === 'object' && raw.journey.open) ? raw.journey : null,
      mqClues: Math.max(0, Math.floor(Number(raw.mqClues) || 0)),
      mqFullMisses: Math.max(0, Math.floor(Number(raw.mqFullMisses) || 0)),
      recentEvents: Array.isArray(raw.recentEvents) ? raw.recentEvents.slice(-14) : [],
      shop: (raw.shop && typeof raw.shop === 'object' && Array.isArray(raw.shop.items))
        ? {
          items: raw.shop.items.filter((x) => x && x.id && Data.ITEMS[x.id]).map((x) => ({
            id: x.id,
            qty: Math.max(1, Math.floor(x.qty || 1)),
            bought: Boolean(x.bought)
          })),
          nextRefreshAt: Number(raw.shop.nextRefreshAt) || 0,
          manualRefreshes: Math.max(0, Math.floor(Number(raw.shop.manualRefreshes) || 0))
        }
        : { items: [], nextRefreshAt: 0, manualRefreshes: 0 },
      inventory: [],
      logs: Array.isArray(raw.logs) ? raw.logs.slice(-Engine.MAX_LOGS) : base.logs,
      offlineReport: null,
      lastBattleReport: null,
      activeCg: null
    };

    if (!merged.talents.unlocked.includes('t_start')) {
      merged.talents.unlocked.unshift('t_start');
    }
    if (merged.idle && merged.idle.zoneId && merged.idle.zoneId !== 'zone_qingyun') {
      merged.flags[`cleared_${merged.idle.zoneId}`] = true;
    }
    // 兼容旧存档：已跨过对应大境界时自动标记其前置叩关已完成
    if (Data.MAJOR_BREAK_GATES) {
      Object.keys(Data.MAJOR_BREAK_GATES).forEach((mKey) => {
        const mIdx = Number(mKey);
        if ((merged.player.realmIndex || 0) >= (mIdx + 1) * 4) {
          merged.flags[`cleared_${Data.MAJOR_BREAK_GATES[mKey]}`] = true;
        }
      });
    }

    // 兼容 v1：将已装备的模板 ID 转为装备实例
    for (const slot of Object.keys(merged.equipment)) {
      const val = merged.equipment[slot];
      if (!val) continue;
      if (Data.ITEMS[val] && Data.ITEMS[val].type === 'equip') {
        const inst = Engine.createGearInstance(val);
        if (inst) {
          merged.gearBag.push(inst);
          merged.equipment[slot] = inst.uid;
        } else {
          merged.equipment[slot] = null;
        }
      } else if (!Engine.getGear(merged, val)) {
        merged.equipment[slot] = null;
      }
    }

    // 兼容 v1：将背包里的装备模板转为装备实例
    const rawInv = Array.isArray(raw.inventory) ? raw.inventory : [];
    for (const entry of rawInv) {
      if (!entry || !entry.id || entry.count <= 0) continue;
      const tpl = Data.ITEMS[entry.id];
      if (!tpl) continue;
      if (tpl.type === 'equip') {
        const n = Math.min(20, Math.floor(entry.count));
        for (let i = 0; i < n; i++) {
          const inst = Engine.createGearInstance(tpl.id);
          if (inst) merged.gearBag.push(inst);
        }
      } else {
        merged.inventory.push({ id: entry.id, count: Math.floor(entry.count) });
      }
    }

    // 确保已习得功法对应的主动技能已解锁
    if (!merged.skills.unlockedActives.includes('act_qi_slash')) {
      merged.skills.unlockedActives.unshift('act_qi_slash');
    }
    for (const sid of Object.keys(merged.skills.owned)) {
      const sk = Data.SKILLS[sid];
      if (sk && sk.unlocksActive && Data.ACTIVE_SKILLS[sk.unlocksActive] && !merged.skills.unlockedActives.includes(sk.unlocksActive)) {
        merged.skills.unlockedActives.push(sk.unlocksActive);
      }
    }

    // 兼容旧版 3 模式
    if (merged.idle.mode === 'rest') {
      merged.idle.mode = 'hunt';
      merged.idle.resting = true;
    }
    if (merged.idle.mode !== 'cultivate' && merged.idle.mode !== 'hunt') {
      merged.idle.mode = 'cultivate';
    }
    if (typeof merged.idle.enabled !== 'boolean') merged.idle.enabled = true;
    if (typeof merged.player.insight !== 'number' || Number.isNaN(merged.player.insight)) merged.player.insight = 12;
    merged.player.battleHeat = Utils.clamp(Number(merged.player.battleHeat) || 0, 0, 100);
    merged.player.seclusionBonus = Utils.clamp(Number(merged.player.seclusionBonus) || 0, 0, 0.15);
    delete merged.idle.prevMode;

    // 兼容 v1~v3 升级至 v4：按境界补发天赋点
    if (oldVer < 4) {
      const ri = merged.player.realmIndex || 0;
      const majorCount = Math.floor(ri / 4);
      merged.talents.points = 2 + ri + majorCount;
      if (!merged.skills.unlockedSupports.includes('sup_poison')) merged.skills.unlockedSupports.push('sup_poison');
      if (!merged.skills.unlockedSupports.includes('sup_efficiency')) merged.skills.unlockedSupports.push('sup_efficiency');
    }

    // 兼容旧版装备词条：补齐 prefix/suffix 与 T 阶
    merged.gearBag.forEach((g) => Engine.normalizeGearAffixes(g));

    merged.version = Engine.SAVE_VERSION;
    if (!Data.getZone(merged.idle.zoneId)) merged.idle.zoneId = 'zone_qingyun';
    Engine.recalcStats(merged, false);
    if (Engine.ensureShopFresh) Engine.ensureShopFresh(merged, false);
    return merged;
  };

  Engine.addLog = function (state, type, text) {
    if (!state.logs) state.logs = [];
    state.logs.push({
      id: Utils.uid('log'),
      time: Utils.nowTimeStr(),
      type: type || 'system',
      text: String(text)
    });
    if (state.logs.length > Engine.MAX_LOGS) {
      state.logs.splice(0, state.logs.length - Engine.MAX_LOGS);
    }
  };

  Engine.getItemCount = function (state, itemId) {
    const found = state.inventory.find((x) => x.id === itemId);
    return found ? found.count : 0;
  };

  Engine.addItem = function (state, itemId, count, opts) {
    const qty = Math.floor(Number(count) || 0);
    const tpl = Data.ITEMS[itemId];
    if (qty <= 0 || !tpl) return false;
    if (tpl.type === 'equip') {
      const added = [];
      for (let i = 0; i < qty; i++) {
        const inst = Engine.createGearInstance(itemId, null, opts);
        if (inst) {
          state.gearBag.push(inst);
          added.push(inst);
        }
      }
      return added;
    }
    const found = state.inventory.find((x) => x.id === itemId);
    if (found) found.count += qty;
    else state.inventory.push({ id: itemId, count: qty });
    return true;
  };

  Engine.addDropItem = function (state, itemId, count, opts) {
    const qty = Math.floor(Number(count) || 0);
    const tpl = Data.ITEMS[itemId];
    const out = { tpl: tpl || null, keptGear: [], keptQty: 0, autoSoldCount: 0, autoSoldStones: 0 };
    if (qty <= 0 || !tpl) return out;
    if (tpl.type === 'equip') {
      for (let i = 0; i < qty; i++) {
        const inst = Engine.createGearInstance(itemId, null, opts);
        if (!inst) continue;
        if (Engine.shouldAutoSellGear && Engine.shouldAutoSellGear(state, inst)) {
          const val = tpl.sell || 10;
          state.player.stones += val;
          out.autoSoldCount++;
          out.autoSoldStones += val;
        } else {
          state.gearBag.push(inst);
          out.keptGear.push(inst);
        }
      }
      return out;
    }
    if (Engine.shouldAutoSellBookOrRune && Engine.shouldAutoSellBookOrRune(state, itemId)) {
      const val = (tpl.sell || 1) * qty;
      state.player.stones += val;
      out.autoSoldCount += qty;
      out.autoSoldStones += val;
      return out;
    }
    Engine.addItem(state, itemId, qty);
    out.keptQty = qty;
    return out;
  };

  Engine.removeItem = function (state, itemId, count) {
    const qty = Math.floor(Number(count) || 0);
    if (qty <= 0) return true;
    const idx = state.inventory.findIndex((x) => x.id === itemId);
    if (idx === -1 || state.inventory[idx].count < qty) return false;
    state.inventory[idx].count -= qty;
    if (state.inventory[idx].count <= 0) state.inventory.splice(idx, 1);
    return true;
  };

  Engine.getCompanions = function (state) {
    return Object.keys(state.npcs)
      .filter((id) => state.npcs[id] && state.npcs[id].companion && Data.NPCS[id])
      .map((id) => Data.NPCS[id]);
  };

  Engine.getCompanionBonusMult = function (state, npcId) {
    const rec = state && state.npcs && state.npcs[npcId];
    const npc = Data.NPCS && Data.NPCS[npcId];
    if (!rec || !rec.companion || !npc) return 1;
    const stage = Data.getBondStage(rec.affinity, true, npc.romancable);
    const tierMult = stage.bonusMult || 1;
    const mainMult = state.mainCompanionId === npcId ? (Data.MAIN_COMPANION_MULT || 1.15) : 1;
    return tierMult * mainMult;
  };

  Engine.getReforgeDiscount = function (state) {
    let disc = 0;
    const rec = state.npcs && state.npcs.npc_tie_shan;
    if (rec && rec.met) {
      if (rec.affinity >= 70) disc += 0.40;
      else if (rec.affinity >= 30) disc += 0.20;
    }
    const fate = state.fate && state.fate.id && Data.getFate ? Data.getFate(state.fate.id) : null;
    if (fate && fate.reforgeDiscount) disc += fate.reforgeDiscount;
    if (state.computed && state.computed.asc && state.computed.asc.craft_discount) disc += 0.15;
    return Utils.clamp(disc, 0, 0.72);
  };

  Engine.getAffinityMult = function (state) {
    const fate = state.fate && state.fate.id && Data.getFate ? Data.getFate(state.fate.id) : null;
    return 1 + ((fate && fate.affinityMult) || 0);
  };

  Engine.syncSectTasks = function (state) {
    if (!state || !state.sect) return { charges: 0, max: 3, nextInSec: 0 };
    const max = Data.SECT_TASK_MAX || 3;
    const recoverMs = Data.SECT_TASK_RECOVER_MS || (5 * 60 * 1000);
    const now = Date.now();
    if (typeof state.sect.taskCharges !== 'number' || Number.isNaN(state.sect.taskCharges)) {
      state.sect.taskCharges = max;
      state.sect.taskUpdatedAt = now;
    }
    if (state.sect.taskCharges >= max) {
      state.sect.taskCharges = max;
      state.sect.taskUpdatedAt = now;
      return { charges: max, max, nextInSec: 0 };
    }
    const last = Number(state.sect.taskUpdatedAt) || now;
    const elapsed = Math.max(0, now - last);
    const gained = Math.floor(elapsed / recoverMs);
    if (gained > 0) {
      state.sect.taskCharges = Math.min(max, state.sect.taskCharges + gained);
      state.sect.taskUpdatedAt = state.sect.taskCharges >= max ? now : (last + gained * recoverMs);
    }
    const nextInSec = state.sect.taskCharges >= max
      ? 0
      : Math.max(1, Math.ceil((recoverMs - (now - state.sect.taskUpdatedAt)) / 1000));
    return { charges: state.sect.taskCharges, max, nextInSec };
  };

  Engine.getShopDiscount = function (state) {
    const rec = state.npcs && state.npcs.npc_gu_changfeng;
    if (!rec || !rec.met) return 0;
    if (rec.affinity >= 70) return 0.20;
    if (rec.affinity >= 30) return 0.10;
    return 0;
  };

  Engine.getShopBasePrice = function (item, qty) {
    if (!item) return 0;
    const n = Math.max(1, Math.floor(qty || 1));
    const multByRarity = (Data.SHOP_PRICE_MULT && Data.SHOP_PRICE_MULT[item.rarity]) || 2.2;
    let extra = 1;
    if (item.id === 'mat_divine_jade') {
      extra = 2.0;
    } else if (item.id === 'pill_exp_s' || item.id === 'pill_insight' || (item.effect && item.effect.breakBonus)) {
      extra = 1.35;
    } else if (item.type === 'gift') {
      extra = 0.85;
    }
    return Math.max(10, Math.round(item.price * multByRarity * extra)) * n;
  };

  Engine.getShopReqRealm = function (item) {
    if (!item) return 0;
    if (Data.SHOP_REQ_REALM && Data.SHOP_REQ_REALM[item.id] !== undefined) {
      return Data.SHOP_REQ_REALM[item.id];
    }
    if (item.rarity === 'spirit') return 3;
    if (item.rarity === 'mystic') return 7;
    if (item.rarity === 'earth') return 12;
    return 0;
  };

  Engine.getShopPrice = function (state, item, qty) {
    if (!item) return 0;
    const base = Engine.getShopBasePrice(item, qty);
    return Math.max(1, Math.round(base * (1 - Engine.getShopDiscount(state))));
  };

  Engine.getShopRefreshCost = function (state) {
    const realm = Data.getRealm((state && state.player && state.player.realmIndex) || 0);
    const count = (state && state.shop && state.shop.manualRefreshes) || 0;
    const base = Math.round(50 * (1 + (realm.majorIndex || 0) * 1.8));
    return Math.round(base * Math.pow(1.75, Math.min(8, count)));
  };

  Engine.rollShopItems = function (state) {
    const pools = Data.SHOP_POOLS || {};
    const slotCount = Data.SHOP_SLOT_COUNT || 7;
    const r = (state && state.player && state.player.realmIndex) || 0;
    const pickedIds = new Set();
    const result = [];
    let bookCount = 0;
    let runeCount = 0;

    const pickFromPool = (poolKey) => {
      const raw = Array.isArray(pools[poolKey]) ? pools[poolKey] : [];
      let cands = raw.filter((e) => {
        if (!Data.ITEMS[e.id] || pickedIds.has(e.id)) return false;
        if (e.minRealm !== undefined && r < e.minRealm) return false;
        if (e.maxRealm !== undefined && r > e.maxRealm) return false;
        return true;
      });
      if (cands.length === 0) {
        cands = raw.filter((e) => Data.ITEMS[e.id] && !pickedIds.has(e.id) && (e.minRealm === undefined || r >= e.minRealm));
      }
      if (cands.length === 0) return null;
      // 功法/符文优先抽取未习得/未解锁的条目
      if (poolKey === 'books' && state && state.skills && state.skills.owned) {
        const unowned = cands.filter((e) => {
          const it = Data.ITEMS[e.id];
          return it && !state.skills.owned[it.skillId];
        });
        if (unowned.length > 0) cands = unowned;
      }
      if (poolKey === 'runes' && state && state.skills && Array.isArray(state.skills.unlockedSupports)) {
        const unowned = cands.filter((e) => {
          const it = Data.ITEMS[e.id];
          return it && !state.skills.unlockedSupports.includes(it.supportId);
        });
        if (unowned.length > 0) cands = unowned;
      }
      const chosen = Utils.weightedPick(cands, (e) => e.weight || 10);
      if (!chosen) return null;
      pickedIds.add(chosen.id);
      return { id: chosen.id, qty: Math.max(1, Math.floor(chosen.qty || 1)), bought: false };
    };

    // 第 1 格保底为日常补给/灵材，其余 6 格完全按权重随机（不固定种类，功法/符文为低概率偶遇）
    const first = pickFromPool('supplies');
    if (first) result.push(first);

    let guard = 0;
    while (result.length < slotCount && guard < 40) {
      guard++;
      const catWeights = [
        { key: 'supplies', w: 30 },
        { key: 'gear', w: 26 },
        { key: 'gifts', w: 14 },
        { key: 'curios', w: 10 },
        { key: 'books', w: bookCount >= 1 ? 0 : 10 },
        { key: 'runes', w: runeCount >= 1 ? 0 : 10 }
      ];
      const cat = Utils.weightedPick(catWeights, (x) => x.w);
      if (!cat) break;
      const entry = pickFromPool(cat.key);
      if (entry) {
        result.push(entry);
        if (cat.key === 'books') bookCount++;
        if (cat.key === 'runes') runeCount++;
      }
    }
    return result;
  };

  Engine.ensureShopFresh = function (state, force) {
    if (!state) return false;
    const now = Date.now();
    const interval = Data.SHOP_REFRESH_MS || (15 * 60 * 1000);
    if (!state.shop || !Array.isArray(state.shop.items)) {
      state.shop = { items: [], nextRefreshAt: 0, manualRefreshes: 0 };
    }
    if (force || state.shop.items.length === 0 || now >= (state.shop.nextRefreshAt || 0)) {
      state.shop.items = Engine.rollShopItems(state);
      state.shop.nextRefreshAt = now + interval;
      state.shop.manualRefreshes = 0;
      return true;
    }
    return false;
  };

  Engine.getDoubleAlchemyChance = function (state) {
    let prob = 0;
    const su = state.npcs && state.npcs.npc_su_qingqiu;
    if (su && su.met) {
      if (su.companion) prob += 0.50;
      else if (su.affinity >= 70) prob += 0.30;
      else if (su.affinity >= 30) prob += 0.15;
    }
    const sect = state.sect && state.sect.id && Data.getSect ? Data.getSect(state.sect.id) : null;
    if (sect && sect.doubleAlchemy) prob += sect.doubleAlchemy;
    const fate = state.fate && state.fate.id && Data.getFate ? Data.getFate(state.fate.id) : null;
    if (fate && fate.doubleAlchemy) prob += fate.doubleAlchemy;
    if (state.computed && state.computed.asc && state.computed.asc.alchemy_master) prob += 0.25;
    if (Engine.hasAtlas(state, 'at_alchemy')) prob += 0.20;
    return Utils.clamp(prob, 0, 0.95);
  };

  Engine.getUnclaimedAchievementCount = function (state) {
    if (!Data.ACHIEVEMENTS) return 0;
    const claimed = new Set((state.achievements && state.achievements.claimed) || []);
    return Data.ACHIEVEMENTS.filter((a) => !claimed.has(a.id) && a.check(state)).length;
  };

  /**
   * 区域收益衰减：当主角境界高于该区域推荐上限（reqRealm + 3）时，每高 1 阶挂机收益 -20%，最低 20%。
   * 手动奇遇与秘境不受此衰减影响，避免影响补做旧图支线。
   */
  Engine.getZoneEfficiency = function (realmIndex, zone, soften) {
    if (!zone || zone.id === 'zone_sky') return 1.0;
    const maxRealm = (zone.reqRealm || 0) + 3;
    const over = Math.max(0, (Number(realmIndex) || 0) - maxRealm);
    if (over === 0) return 1.0;
    const step = soften ? 0.10 : 0.20;
    const floor = soften ? 0.50 : 0.20;
    return Math.max(floor, Number((1 - over * step).toFixed(2)));
  };

  Engine.getActiveEventObj = function (state) {
    if (!state || !state.activeEvent) return null;
    if (state.activeEvent.eventData) return state.activeEvent.eventData;
    return Data.EVENTS.find((e) => e.id === state.activeEvent.eventId) || null;
  };

  Engine.applyBonusObj = function (acc, obj, scale) {
    if (!obj) return;
    const k = scale === undefined ? 1 : scale;
    for (const key of Object.keys(obj)) {
      acc[key] = (acc[key] || 0) + obj[key] * k;
    }
  };

  Engine.recalcStats = function (state, refill) {
    const p = state.player;
    const realm = Data.getRealm(p.realmIndex);
    const zone = Data.getZone(state.idle.zoneId);

    const flat = {
      maxHp: realm.baseStats.maxHp,
      maxMp: realm.baseStats.maxMp,
      atk: realm.baseStats.atk,
      def: realm.baseStats.def,
      spd: realm.baseStats.spd,
      ins: p.baseIns || 10,
      luck: p.baseLuck || 10,
      hpMult: 0,
      mpMult: 0,
      atkMult: 0,
      defMult: 0,
      critChance: 0.08,
      critMult: 1.65,
      comboChance: 0,
      lifesteal: 0,
      thorns: 0,
      dmgReduce: 0,
      armorPen: 0,
      finalDmg: 0,
      skillDmg: 0,
      basicDmg: 0,
      dotMult: 0,
      poisonMult: 0,
      burnMult: 0,
      thunderMult: 0,
      iceMult: 0,
      swordMult: 0,
      poisonChance: 0,
      burnChance: 0,
      shockChance: 0,
      chillChance: 0,
      shieldGain: 0,
      startShieldPct: 0,
      hpRegenPct: 0,
      mpRegen: 4,
      mpRegenMult: 0,
      mpCostReduce: 0,
      critMp: 0,
      killHealPct: 0,
      cdr: 0,
      cultMult: 0,
      regenMult: 0,
      dropMult: 0,
      stoneMult: 0,
      breakBonus: 0
    };

    const keystones = {};
    const uniques = {};

    // 1. 装备实例（基础 + 随机词条 + 异宝特效）
    const setCounts = {};
    Object.values(state.equipment).forEach((uid) => {
      if (!uid) return;
      const gear = Engine.getGear(state, uid);
      if (!gear) return;
      const tpl = Data.ITEMS[gear.templateId];
      if (!tpl) return;
      const hScale = Engine.getHeirloomScale(gear, p.realmIndex);
      Engine.applyBonusObj(flat, Engine.getGearStats(gear), hScale);
      if (tpl.uniqueEffect && Data.UNIQUE_EFFECTS[tpl.uniqueEffect]) {
        uniques[tpl.uniqueEffect] = true;
      }
      const gs = Data.getItemGearSet && Data.getItemGearSet(gear.templateId);
      if (gs) setCounts[gs.id] = (setCounts[gs.id] || 0) + 1;
    });
    const activeSets = [];
    if (Data.GEAR_SETS) {
      Data.GEAR_SETS.forEach((gs) => {
        const cnt = setCounts[gs.id] || 0;
        if (cnt >= 2 && gs.bonuses[2]) Engine.applyBonusObj(flat, gs.bonuses[2], 1);
        if (cnt >= 4 && gs.bonuses[4]) Engine.applyBonusObj(flat, gs.bonuses[4], 1);
        if (cnt > 0) activeSets.push({ id: gs.id, name: gs.name, color: gs.color, count: cnt });
      });
    }

    // 2. 已运转功法
    Object.values(state.skills.equipped).forEach((skillId) => {
      if (!skillId) return;
      const skill = Data.SKILLS[skillId];
      const lv = (state.skills.owned && state.skills.owned[skillId]) || 0;
      if (skill && lv > 0) {
        Engine.applyBonusObj(flat, skill.bonusPerLevel, lv);
      }
    });

    // 3. 《万象道图》已点亮天赋
    ((state.talents && state.talents.unlocked) || []).forEach((tid) => {
      const node = Data.TALENT_MAP[tid];
      if (!node) return;
      Engine.applyBonusObj(flat, node.stats, 1);
      if (node.keystone) keystones[node.keystone] = true;
    });

    // 4. NPC 羁绊与道侣
    Object.keys(state.npcs).forEach((npcId) => {
      const rec = state.npcs[npcId];
      const npc = Data.NPCS[npcId];
      if (!rec || !rec.met || !npc) return;
      if (rec.companion) {
        Engine.applyBonusObj(flat, npc.companionBonus, Engine.getCompanionBonusMult(state, npcId));
      } else {
        const stage = Data.getBondStage(rec.affinity, false, npc.romancable);
        if (stage.canDual) Engine.applyBonusObj(flat, npc.friendBonus, 1);
      }
    });

    // 5. 轮回印记与当前区域特色加成
    const asc = (state.meta && state.meta.ascensions) || 0;
    if (asc > 0) {
      flat.cultMult += asc * 0.25;
      flat.ins += asc * 3;
      flat.luck += asc * 3;
    }
    if (zone.bonus) {
      if (zone.bonus.stoneMult) flat.stoneMult += zone.bonus.stoneMult;
      if (zone.bonus.dropMult) flat.dropMult += zone.bonus.dropMult;
    }
    const sect = state.sect && state.sect.id && Data.getSect ? Data.getSect(state.sect.id) : null;
    const sectRank = Data.getSectRank ? Data.getSectRank(state.sect && state.sect.rank) : { bonusMult: 1 };
    if (sect && sect.bonus) Engine.applyBonusObj(flat, sect.bonus, sectRank.bonusMult || 1);

    // 先天命格加成
    const fate = state.fate && state.fate.id && Data.getFate ? Data.getFate(state.fate.id) : null;
    if (fate) {
      if (fate.bonus) Engine.applyBonusObj(flat, fate.bonus, 1);
      if (fate.loneBonus && Engine.getCompanions(state).length === 0) {
        Engine.applyBonusObj(flat, fate.loneBonus, 1);
      }
    }

    // 5.5 本命道统升华、异界图谱、历练道痕/灵佑与天劫压制
    const boonHooks = {};
    if (Array.isArray(state.boons) && Data.getExploreBoon) {
      for (const bid of state.boons) {
        const b = Data.getExploreBoon(bid);
        if (!b) continue;
        if (b.stats) Engine.applyBonusObj(flat, b.stats, 1);
        if (b.hook) boonHooks[b.hook] = true;
      }
    }
    if (Array.isArray(state.tempBuffs) && Data.getExploreBuff) {
      for (const tb of state.tempBuffs) {
        if (!tb || tb.charges <= 0) continue;
        const def = Data.getExploreBuff(tb.id);
        if (def && def.stats) Engine.applyBonusObj(flat, def.stats, 1);
      }
    }
    const ascHooks = {};
    if (state.ascendancy && state.ascendancy.id && Data.getAscNode) {
      for (const nid of state.ascendancy.unlocked || []) {
        const an = Data.getAscNode(state.ascendancy.id, nid);
        if (!an) continue;
        if (an.stats) Engine.applyBonusObj(flat, an.stats, 1);
        if (an.hook) ascHooks[an.hook] = true;
      }
    }
    const atlas = {};
    ((state.atlas && state.atlas.unlocked) || []).forEach((aid) => { atlas[aid] = true; });
    if (atlas.at_stone) flat.stoneMult += 0.30;
    if (atlas.at_drop) flat.dropMult += 0.28;
    if (atlas.at_alchemy) flat.cultMult += 0.18;

    const trib = Data.getTribulationBonus ? Data.getTribulationBonus(state.tribulation || 0) : { level: 0, dropBonus: 0, stoneBonus: 0 };
    if (trib.level > 0) {
      flat.dropMult += trib.dropBonus;
      flat.stoneMult += trib.stoneBonus;
    }

    if (ascHooks.bond_power) {
      const friendCount = Math.min(5, Object.keys(state.npcs || {}).filter((nid) => {
        const rec = state.npcs[nid];
        const npc = Data.NPCS[nid];
        return rec && rec.met && npc && (rec.companion || Data.getBondStage(rec.affinity, false, npc.romancable).canDual);
      }).length);
      flat.finalDmg += friendCount * 0.05;
      flat.cultMult += friendCount * 0.06;
    }

    // 6. 基石与异宝面板转化
    if (uniques.uq_chaos_dice) flat.critMult += 0.60;
    if (ascHooks.ins_to_elem) {
      const insSteps = Math.floor(Math.max(0, flat.ins) / 10);
      flat.skillDmg += insSteps * 0.06;
      flat.thunderMult += insSteps * 0.06;
      flat.burnMult += insSteps * 0.06;
      flat.iceMult += insSteps * 0.06;
    }

    const rawCrit = flat.critChance + (flat.luck - 10) * 0.0025;
    let critChance = Utils.clamp(rawCrit, 0.05, 0.90);
    let comboChance = Utils.clamp(flat.comboChance, 0, 0.85);
    let critMult = Math.max(1.2, flat.critMult);
    if (ascHooks.crit_overflow && rawCrit > 0.90) {
      critMult += (rawCrit - 0.90) * 2.5;
    }

    if (keystones.ks_one_strike) {
      critMult += comboChance * 1.6;
      comboChance = 0;
    }
    if (keystones.ks_frenzy_combo) {
      comboChance = Utils.clamp(comboChance * 2, 0, 0.92);
      critChance = Math.min(0.35, critChance);
    }

    const maxHp = Math.max(10, Math.round(flat.maxHp * (1 + flat.hpMult)));
    const maxMp = Math.max(10, Math.round(flat.maxMp * (1 + flat.mpMult)));
    const def = Math.max(0, Math.round(flat.def * (1 + flat.defMult)));
    let atk = Math.max(1, Math.round(flat.atk * (1 + flat.atkMult)));
    if (keystones.ks_def_to_atk) {
      atk += Math.round(def * 0.48);
    }
    const spd = keystones.ks_immovable ? 1 : Math.max(1, Math.round(flat.spd));
    const ins = Math.max(1, Math.round(flat.ins));
    const luck = Math.max(1, Math.round(flat.luck));

    const zoneEff = Engine.getZoneEfficiency(p.realmIndex, zone, Boolean(atlas.at_decay));
    const est = state.estate || { gather: 0, cushion: 0 };
    const gatherMult = 1 + (est.gather || 0) * 0.10;
    const cushionMult = 1 + (est.cushion || 0) * 0.10;
    const insMult = 1 + (ins - 10) * 0.015;
    const cultPerSec = Math.max(0.5, Number((realm.cultivationRate * 2.4 * zone.cultMult * (1 + flat.cultMult) * insMult * gatherMult * zoneEff).toFixed(2)));
    const zoneInsMult = 1 + ((zone.bonus && zone.bonus.insightMult) || 0) + (atlas.at_heat ? 0.25 : 0);
    const insightPerSec = Number((0.75 * (1 + (ins - 10) * 0.03) * (1 + realm.majorIndex * 0.35) * zoneInsMult * cushionMult * zoneEff).toFixed(2));

    state.computed = {
      maxHp,
      maxMp,
      atk,
      def,
      spd,
      ins,
      luck,
      critChance,
      critMult,
      comboChance,
      lifesteal: Utils.clamp(flat.lifesteal, 0, 0.70),
      thorns: Utils.clamp(flat.thorns, 0, 2.5),
      dmgReduce: Utils.clamp(flat.dmgReduce, 0, 0.72),
      armorPen: Utils.clamp(flat.armorPen, 0, 0.85),
      finalDmg: Math.max(0.2, 1 + flat.finalDmg),
      skillDmg: Math.max(0.3, 1 + flat.skillDmg),
      basicDmg: Math.max(0.3, 1 + flat.basicDmg),
      dotMult: Math.max(0.3, 1 + flat.dotMult),
      poisonMult: 1 + flat.poisonMult,
      burnMult: 1 + flat.burnMult,
      thunderMult: 1 + flat.thunderMult,
      iceMult: 1 + flat.iceMult,
      swordMult: 1 + flat.swordMult,
      poisonChance: Utils.clamp(flat.poisonChance, 0, 1),
      burnChance: Utils.clamp(flat.burnChance, 0, 1),
      shockChance: Utils.clamp(flat.shockChance, 0, 1),
      chillChance: Utils.clamp(flat.chillChance, 0, 1),
      shieldGain: 1 + flat.shieldGain,
      startShieldPct: Utils.clamp(flat.startShieldPct, 0, 0.8),
      hpRegenPct: Utils.clamp(flat.hpRegenPct, 0, 0.25),
      mpRegen: Math.max(1, Math.round(flat.mpRegen * Math.max(0.2, 1 + flat.mpRegenMult))),
      mpCostReduce: Utils.clamp(flat.mpCostReduce, 0, 0.65),
      critMp: Math.max(0, Math.round(flat.critMp)),
      killHealPct: Utils.clamp(flat.killHealPct, 0, 0.5),
      cdr: Math.max(0, Math.floor(flat.cdr)),
      cultMult: Math.max(0.25, 1 + flat.cultMult),
      regenMult: Math.max(0.25, 1 + flat.regenMult),
      dropMult: Math.max(0.25, 1 + flat.dropMult + (luck - 10) * 0.01),
      stoneMult: Math.max(0.25, 1 + flat.stoneMult),
      breakBonus: flat.breakBonus + Math.max(0, (ins - 10) * 0.002),
      cultPerSec,
      insightPerSec,
      zoneEff,
      maxLifespan: realm.maxLifespan,
      keystones,
      uniques,
      asc: ascHooks,
      boonHooks,
      atlas,
      activeSets
    };

    if (refill) {
      p.hp = maxHp;
      p.mp = maxMp;
    } else {
      p.hp = Utils.clamp(p.hp, 1, maxHp);
      p.mp = Utils.clamp(p.mp, 0, maxMp);
    }
    p.energy = Utils.clamp(p.energy, 0, p.maxEnergy);
    return state.computed;
  };
  Engine.canAscend = function (state) {
    const realm = Data.getRealm(state.player.realmIndex);
    return Boolean(realm.isTop && state.flags && state.flags.mq_5_done);
  };

  Engine.getDaoTitle = function (state) {
    const c = state.computed || Engine.recalcStats(state, false);
    const ks = c.keystones || {};
    if (ks.ks_blood_magic && ks.ks_low_life) return '血祭修罗';
    if (ks.ks_toxic_mastery) return '万毒天尊';
    if (ks.ks_immovable) return '不动明王';
    if (ks.ks_elemental_harmony) return '元素主宰';
    if (ks.ks_archmage && ks.ks_mom) return '太虚法神';
    if (ks.ks_frenzy_combo) return '狂风剑圣';
    if (ks.ks_one_strike) return '绝影一剑';
    if (ks.ks_def_to_atk) return '玄武战尊';
    if (ks.ks_shatter) return '玄霜冰君';
    if (c.burnMult >= 1.5) return '焚天火圣';
    if (c.thunderMult >= 1.5) return '九霄雷帝';
    if (c.swordMult >= 1.5) return '青冥剑仙';
    return '逍遥真仙';
  };

  Engine.diagnoseDefeat = function (state, enemyTraits) {
    if (!state) return [];
    const tips = [];
    const emptySlots = Object.keys(state.equipment || {}).filter((k) => !state.equipment[k]).length;
    if (emptySlots > 0) tips.push(`尚有 ${emptySlots} 个装备槽空置，前往【行囊】穿戴装备或去【坊市】购置。`);
    const tp = (state.talents && state.talents.points) || 0;
    if (tp > 0) tips.push(`还有 ${tp} 点未分配天赋点，打开【万象道图】可大幅提升战力。`);
    const activeSlots = (state.skills && state.skills.activeSlots) || [];
    const supSlots = (state.skills && state.skills.supportSlots) || [];
    const unlockedSups = (state.skills && state.skills.unlockedSupports) || [];
    if (unlockedSups.length > 0 && activeSlots.some((aid, i) => aid && !(supSlots[i] && supSlots[i].some(Boolean)))) {
      tips.push('有主动技能尚未链接【辅助符文】，在【功法】页镶嵌可显著放大伤害或续航。');
    }
    const fl = state.flasks || {};
    if ((fl.unlocked || []).length >= 2 && !(fl.equipped && fl.equipped[1])) {
      tips.push('已解锁 2 种以上【随身灵葫芦】，记得在【功法 → 灵葫芦】装满第 2 槽。');
    }
    if ((state.player.realmIndex || 0) >= 4 && !(state.ascendancy && state.ascendancy.id)) {
      tips.push('已达筑基期，可前往【功法 → 道统升华】择定本命道统并挑战问心试炼。');
    }
    const trList = Array.isArray(enemyTraits) ? enemyTraits : [];
    const counterMap = {
      ironwall: '敌方【铁壁】：直伤 -35%，建议换【破甲锋芒】符文或改用中毒/灼烧持续伤。',
      thorns: '敌方【荆棘】：反弹 18% 直伤，建议带【嗜血汲取】/【护盾转化】或【嗜血丹露】葫芦。',
      berserk: '敌方【狂暴】：残血双连击，建议带【处决斩杀】/【终结之印】或寒冰/眩晕控场。',
      mana_drain: '敌方【汲灵】：命中抽蓝，建议带【节能运转】/【汲灵魔印】/护盾或 0 蓝【血祭狂刃】。',
      barrier: '敌方【聚盾】：每 3 回合生厚盾，建议堆高爆发或【过载爆发】破盾。',
      resilient: '敌方【顽抗】：单异常持续伤 -40%，同时挂 2 种及以上异常即可破除！'
    };
    trList.forEach((tid) => { if (counterMap[tid]) tips.push(counterMap[tid]); });
    return tips.slice(0, 4);
  };

  Engine.createReincarnatedState = function (prev) {
    const prevMeta = prev.meta || { ascensions: 0, endings: [], pastCompanions: [] };
    const nextAsc = (prevMeta.ascensions || 0) + 1;
    const prevPast = Array.isArray(prevMeta.pastCompanions) ? prevMeta.pastCompanions : [];
    const bondedNow = Object.keys(prev.npcs || {}).filter((id) => prev.npcs[id] && prev.npcs[id].companion);
    const pastCompanions = Array.from(new Set([...prevPast, ...bondedNow]));
    const fresh = Engine.createInitialState(prev.player.name);
    fresh.meta = {
      ascensions: nextAsc,
      endings: Array.isArray(prevMeta.endings) ? prevMeta.endings.slice() : [],
      pastCompanions
    };
    fresh.settings = { ...fresh.settings, ...(prev.settings || {}) };
    fresh.skills.unlockedSupports = Array.isArray(prev.skills && prev.skills.unlockedSupports)
      ? prev.skills.unlockedSupports.slice()
      : fresh.skills.unlockedSupports;
    fresh.skillPresets = Array.isArray(prev.skillPresets) ? Utils.deepClone(prev.skillPresets) : [null, null, null];
    fresh.achievements = { claimed: Array.isArray(prev.achievements && prev.achievements.claimed) ? prev.achievements.claimed.slice() : [] };
    fresh.estate = prev.estate ? { ...prev.estate, gardenTimer: 0 } : fresh.estate;
    fresh.atlas = prev.atlas ? Utils.deepClone(prev.atlas) : fresh.atlas;
    fresh.flasks = prev.flasks ? Utils.deepClone(prev.flasks) : fresh.flasks;
    fresh.tribulation = Math.max(0, Math.min(Data.TRIBULATION_MAX || 5, prev.tribulation || 0));
    fresh.tower = { floor: 1, bestFloor: (prev.tower && prev.tower.bestFloor) || 0 };
    fresh.fate = { id: null, choices: Engine.rollFateChoices(), rerolled: false };
    fresh.player.stones += nextAsc * 300;
    fresh.player.insight += Math.round((prev.player.insight || 0) * 0.15);
    fresh.talents.points = 2;
    Engine.addItem(fresh, 'mat_divine_jade', 1);
    let heirloomNote = '';
    if (prev.heirloomUid) {
      const hg = (prev.gearBag || []).find((g) => g.uid === prev.heirloomUid);
      if (hg && Data.ITEMS[hg.templateId]) {
        const clone = Utils.deepClone(hg);
        clone.uid = Utils.uid('g');
        clone.isHeirloom = true;
        clone.locked = true;
        fresh.gearBag.push(clone);
        fresh.heirloomUid = clone.uid;
        heirloomNote = `、本命器【${Engine.getGearDisplayName(clone)}】（随大境界解封威力）`;
      }
    }
    fresh.logs = [];
    Engine.recalcStats(fresh, true);
    const reincText = `带着前世道印重返青云山脚！永久修炼 +${nextAsc * 25}%、悟性/福缘 +${nextAsc * 3}，已保留全部辅助符文、洞府、异界图谱、灵葫芦${heirloomNote}，并获赠【造化玉】×1（炼气期洗点免费）！`;
    fresh.activeCg = {
      kind: 'reincarnation',
      kicker: '六道轮回 · 重踏仙途',
      title: `第 ${nextAsc + 1} 世轮回`,
      poem: '“千劫散尽道心在，一念重开万古天。”',
      image: 'assets/img/cg_reincarnation.jpg',
      fallbackImage: 'assets/img/cg_ascension.jpg',
      text: reincText
    };
    Engine.addLog(fresh, 'break', `【第 ${nextAsc + 1} 世轮回】${reincText}`);
    return fresh;
  };
})(typeof window !== 'undefined' ? window : globalThis);
