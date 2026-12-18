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

  Engine.getCraftCosts = function (state, rarity) {
    const base = Data.REFORGE_COST[rarity] || 30;
    const disc = 1 - Engine.getReforgeDiscount(state);
    return {
      all: Math.max(5, Math.round(base * disc)),
      half: Math.max(8, Math.round(base * 1.35 * disc)),
      augment: Math.max(10, Math.round(base * 1.5 * disc))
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
    const rarity = forcedRarity || tpl.rarity || 'common';
    return {
      uid: Utils.uid('g'),
      templateId: tpl.id,
      rarity,
      affixes: Engine.rollAffixes(rarity, opts),
      locked: rarity === 'relic',
      lockedAffixId: null
    };
  };

  Engine.shouldAutoSellGear = function (state, gear) {
    if (!gear) return false;
    const tpl = Data.ITEMS[gear.templateId];
    if (!tpl || tpl.uniqueEffect || gear.locked) return false;
    const st = (state && state.settings) || {};
    const hasHighTier = (st.keepT1OnSell !== false) && (gear.affixes || []).some((a) => (a.tier !== undefined ? a.tier : 4) <= 1);
    if (hasHighTier) return false;
    if (gear.rarity === 'common' && st.autoSellCommon) return true;
    if (gear.rarity === 'spirit' && st.autoSellSpirit) return true;
    if (gear.rarity === 'mystic' && st.autoSellMystic) return true;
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
    const allowAutoSell = Boolean(options.allowAutoSell);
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
      const g = Engine.createGearInstance(tplId, rarity, {
        biasIds: loot.affixBias,
        lucky,
        overtierChance,
        extraAffixChance,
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
              state.gearBag.push(g);
              out.gear.push(g);
            }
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
    return acc;
  };

  Engine.getGearScore = function (gear) {
    const tpl = Data.ITEMS[gear.templateId];
    const st = Engine.getGearStats(gear);
    let score = tpl && tpl.uniqueEffect ? 180 : 0;
    const weights = {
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
    for (const k of Object.keys(st)) {
      score += (st[k] || 0) * (weights[k] || 1);
    }
    return Math.round(score);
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
        skillConditions: ['always', 'always', 'always']
      },
      talents: {
        unlocked: ['t_start'],
        points: 2 // 起步赠 2 点，配合线性突破成长（全周目上限 36 点 ≈ 全盘 1/3）
      },
      ascendancy: { id: null, unlocked: [], trialsCleared: [] },
      atlas: { points: 0, earned: 0, unlocked: [], sources: {} },
      flasks: { unlocked: ['flask_heal'], equipped: ['flask_heal', null], charges: { flask_heal: 100 } },
      heirloomUid: null,
      tribulation: 0,
      skillPresets: [null, null, null],
      sect: { id: null, contribution: 0, totalContrib: 0, rank: 0, lastStipendAt: 0 },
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
      activeExpedition: null,
      activeCg: null,
      boons: [],
      tempBuffs: [],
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
        autoSellCommon: false,
        autoSellSpirit: false,
        autoSellMystic: false,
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
      gearBag: Array.isArray(raw.gearBag) ? raw.gearBag.filter((g) => g && g.uid && Data.ITEMS[g.templateId]) : [],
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
          : ['always', 'always', 'always']
      },
      talents: {
        unlocked: Array.isArray(raw.talents && raw.talents.unlocked)
          ? raw.talents.unlocked.filter((id) => Data.TALENT_MAP[id])
          : ['t_start'],
        points: raw.talents && typeof raw.talents.points === 'number' ? raw.talents.points : 2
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
        lastStipendAt: (raw.sect && Number(raw.sect.lastStipendAt)) || 0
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
      activeExpedition: (raw.activeExpedition && typeof raw.activeExpedition === 'object') ? raw.activeExpedition : null,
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
    if (item.id === 'pill_exp_s' || item.id === 'pill_insight' || (item.effect && item.effect.breakBonus)) {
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
    const base = Math.round(35 * (1 + (realm.majorIndex || 0) * 1.6));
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
      cultMult: 1 + flat.cultMult,
      regenMult: 1 + flat.regenMult,
      dropMult: 1 + flat.dropMult + (luck - 10) * 0.01,
      stoneMult: 1 + flat.stoneMult,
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
