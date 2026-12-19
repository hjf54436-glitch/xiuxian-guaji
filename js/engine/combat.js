(function (global) {
  'use strict';
  const { Data, Engine, Utils } = global.XianTu;

  /**
   * 编译单个主动技能槽位（合并 2 枚辅助符文 + 面板减耗/减冷却/基石），供战斗与 UI 预览复用
   */
  Engine.compileSkillSlot = function (state, slotIdx) {
    const c = state.computed || Engine.recalcStats(state, false);
    const ks = c.keystones || {};
    const aid = (state.skills.activeSlots || [])[slotIdx];
    const base = aid && Data.ACTIVE_SKILLS[aid];
    if (!base) return null;
    const pair = Array.isArray((state.skills.supportSlots || [])[slotIdx]) ? state.skills.supportSlots[slotIdx] : [];
    const mod = {
      hits: base.hits || 1,
      dmgMult: 1,
      mpMult: 1,
      cdDelta: -(c.cdr || 0),
      addPoison: 0,
      addBurn: 0,
      addShock: 0,
      addChill: 0,
      noAilments: false,
      addLifesteal: 0,
      addPen: 0,
      addCrit: 0,
      addCritMult: 0,
      shieldOnHitPct: 0,
      critDetonate: false,
      executeMult: 1,
      cullPct: 0,
      mpOnHit: 0,
      critCdr: 0
    };
    const supNames = [];
    for (const sid of pair) {
      const sup = sid && Data.SUPPORTS[sid];
      if (!sup || !sup.mod) continue;
      supNames.push(sup.name);
      const m = sup.mod;
      if (m.addHits) mod.hits += m.addHits;
      if (m.dmgMult) mod.dmgMult *= m.dmgMult;
      if (m.mpMult) mod.mpMult *= m.mpMult;
      if (m.cdDelta) mod.cdDelta += m.cdDelta;
      if (m.addPoison) mod.addPoison += m.addPoison;
      if (m.addBurn) mod.addBurn += m.addBurn;
      if (m.addShock) mod.addShock += m.addShock;
      if (m.addChill) mod.addChill += m.addChill;
      if (m.noAilments) mod.noAilments = true;
      if (m.addLifesteal) mod.addLifesteal += m.addLifesteal;
      if (m.addPen) mod.addPen += m.addPen;
      if (m.addCrit) mod.addCrit += m.addCrit;
      if (m.addCritMult) mod.addCritMult += m.addCritMult;
      if (m.shieldOnHitPct) mod.shieldOnHitPct += m.shieldOnHitPct;
      if (m.critDetonate) mod.critDetonate = true;
      if (m.executeMult) mod.executeMult = Math.max(mod.executeMult, m.executeMult);
      if (m.cullPct) mod.cullPct = Math.max(mod.cullPct, m.cullPct);
      if (m.mpOnHit) mod.mpOnHit += m.mpOnHit;
      if (m.critCdr) mod.critCdr += m.critCdr;
    }
    const effCd = Math.max(1, (base.cd || 1) + mod.cdDelta);
    let effMp = Math.max(0, Math.round((base.mpCost || 0) * mod.mpMult * (1 - c.mpCostReduce)));
    if (ks.ks_archmage && effMp > 0) effMp = Math.round(effMp * 1.5);
    const hpCost = (ks.ks_blood_magic ? Math.round(effMp * 0.35) : 0) + Math.round(c.maxHp * (base.hpCostPct || 0));
    return { base, mod, effCd, effMp: ks.ks_blood_magic ? 0 : effMp, hpCost, supNames, cdLeft: 0 };
  };

  /**
   * 自由构筑回合制战斗引擎（PoE2 风格）
   * 支持：辅助符文连携、12 大基石天赋、8 种奇遇异宝、4 大元素异常（毒/烧/感电/寒霜→冰冻）、召唤飞剑、护盾爆破、血祭燃魂、演武木桩
   */
  Engine.resolveCombat = function (state, enemyId, opts) {
    const options = opts || {};
    const baseEnemy = options.enemyObj || Data.ENEMIES[enemyId];
    if (!baseEnemy) return null;

    const rewardMult = options.rewardMult || 1;
    const isSpar = Boolean(options.isSpar);
    const c = state.computed || Engine.recalcStats(state, false);
    const ks = c.keystones || {};
    const uq = c.uniques || {};
    const asc = c.asc || {};
    const boonHooks = c.boonHooks || {};
    const atlas = c.atlas || {};
    const p = state.player;

    const trib = (!options.isDummy && Data.getTribulationBonus) ? Data.getTribulationBonus(state.tribulation || 0) : { level: 0, enemyHpMult: 1, enemyAtkMult: 1, enemyDefMult: 1, expMult: 1, divineChance: 0 };
    const defaultBossTraits = (!Array.isArray(baseEnemy.traits) && Data.DUNGEON_BOSS_TRAITS && Data.DUNGEON_BOSS_TRAITS[baseEnemy.id])
      ? Data.DUNGEON_BOSS_TRAITS[baseEnemy.id]
      : [];
    const enemy = {
      ...baseEnemy,
      hp: Math.max(10, Math.round(baseEnemy.hp * trib.enemyHpMult)),
      atk: Math.max(1, Math.round(baseEnemy.atk * trib.enemyAtkMult)),
      def: Math.max(0, Math.round(baseEnemy.def * trib.enemyDefMult)),
      traits: Array.isArray(baseEnemy.traits) ? baseEnemy.traits.slice() : defaultBossTraits.slice()
    };
    const traits = {};
    enemy.traits.forEach((t) => { traits[t] = true; });

    let pHp = isSpar ? c.maxHp : p.hp;
    let pMp = isSpar ? c.maxMp : Math.max(Math.round(c.maxMp * 0.45), p.mp);
    const maxShield = Math.round(c.maxHp * 0.9);
    let pShield = Math.min(maxShield, Math.round(c.maxHp * (c.startShieldPct || 0) * c.shieldGain));
    let extraThorns = 0;
    let intent = 0; // 锐意（每层 +6% 攻）
    let frenzyStacks = 0; // 以战养战连击叠层
    let summonTurns = 0;
    let summonMult = 0.5;
    let summonHealPct = 0;
    let phoenixUsed = false;

    let eHp = enemy.hp;
    let eShield = 0;
    let ePoison = 0;
    let eBurn = 0;
    let eShock = 0;
    let eChill = 0;
    let eFreeze = 0;
    let eStun = 0;
    const maxPoison = (ks.ks_toxic_mastery ? 25 : 12) + (asc.poison_weaken ? 6 : 0);
    let castCount = 0;
    let emergencyUsed = false;
    let sparkUsed = false;
    const compSet = new Set(Object.keys(state.npcs || {}).filter((id) => state.npcs[id] && state.npcs[id].companion));
    let suAssistUsed = false;
    let yunAssistCount = 0;
    let xiaoFirstHitUsed = false;

    const flaskPow = (1 + (asc.flask_master ? 0.45 : 0) + (atlas.at_flask ? 0.30 : 0));
    const flaskCostMult = asc.flask_master ? 0.85 : 1;
    const equippedFlasks = ((state.flasks && state.flasks.equipped) || []).filter(Boolean);
    const flaskCharges = {};
    equippedFlasks.forEach((fid) => {
      flaskCharges[fid] = isSpar ? 100 : Math.max(0, Math.min(100, (state.flasks && state.flasks.charges && state.flasks.charges[fid]) || 0));
    });
    const flaskBuff = { crit: 0, fury: 0, venom: 0, leech: 0, iron: 0 };

    const transcript = [];
    if (enemy.traits.length > 0 && Data.ENEMY_TRAITS) {
      const tNames = enemy.traits.map((id) => Data.ENEMY_TRAITS[id] ? `【${Data.ENEMY_TRAITS[id].name}】` : '').filter(Boolean).join('');
      if (tNames) transcript.push(`敌方特性：${tNames}`);
    }
    if (pShield > 0) transcript.push(`开局结界凝聚 ${pShield} 点护盾。`);
    if (compSet.has('npc_bai_li')) {
      eChill = Math.min(2, eChill + 2);
      transcript.push(`道侣援护：白璃施展【狐火凝霜】，为 ${enemy.name} 附加 2 层【寒霜】！`);
    }
    if (compSet.has('npc_xiao_lin')) {
      intent = Math.min(5, intent + 2);
      transcript.push('道侣援护：萧凛触发【战意共鸣】，开局赋予 2 层【锐意】！');
    }

    const healPlayer = (rawAmt) => {
      const amt = Math.max(0, Math.round(rawAmt));
      if (amt <= 0) return 0;
      const before = pHp;
      pHp = Math.min(c.maxHp, pHp + amt);
      const actual = pHp - before;
      const overflow = amt - actual;
      if (uq.uq_overheal_shield && overflow > 0) {
        pShield = Math.min(maxShield, pShield + Math.round(overflow * 0.55 * c.shieldGain));
      }
      return actual;
    };

    const addShield = (rawAmt) => {
      const add = Math.max(0, Math.round(rawAmt * c.shieldGain));
      if (add <= 0) return 0;
      pShield = Math.min(maxShield, pShield + add);
      return add;
    };

    const applyBurn = (stacks) => {
      if (stacks <= 0) return;
      eBurn = Math.min(10, eBurn + stacks);
      if (uq.uq_frostfire && Utils.chance(0.55)) eChill = Math.min(3, eChill + 1);
    };

    const applyChill = (stacks) => {
      if (stacks <= 0) return;
      eChill += stacks;
      if (uq.uq_frostfire && Utils.chance(0.55)) eBurn = Math.min(10, eBurn + 1);
      if (eChill >= 3) {
        eChill -= 3;
        eFreeze = 1;
        transcript.push(`第${rounds}合：寒霜叠满，触发【冰冻】！${enemy.name}将被冻结 1 回合！`);
      }
    };

    // 预编译 3 个主动技能及其链接的辅助符文
    const compiledSkills = [];
    const skillConds = (state.skills && Array.isArray(state.skills.skillConditions)) ? state.skills.skillConditions : ['always', 'always', 'always'];
    for (let i = 0; i < 3; i++) {
      const cs = Engine.compileSkillSlot(state, i);
      if (cs) {
        cs.slotIdx = i;
        cs.condition = skillConds[i] || 'always';
        compiledSkills.push(cs);
      }
    }

    const checkSkillCond = (cond) => {
      switch (cond) {
        case 'ailment_4': return (ePoison + eBurn + eChill) >= 4;
        case 'enemy_low_40': return eHp / enemy.hp <= 0.40;
        case 'enemy_high_70': return eHp / enemy.hp >= 0.70;
        case 'no_shield': return pShield <= 0;
        case 'hp_low_60': return pHp / c.maxHp <= 0.60;
        default: return true;
      }
    };

    const damageEnemy = (rawDmg, isDirect) => {
      let amt = Math.max(0, Math.round(rawDmg));
      if (amt <= 0) return 0;
      if (eShield > 0) {
        const effVsShield = asc.shield_breaker ? amt * 2 : amt;
        const abs = Math.min(eShield, effVsShield);
        eShield -= abs;
        amt = Math.max(0, amt - Math.round(asc.shield_breaker ? abs / 2 : abs));
      }
      if (amt > 0) eHp -= amt;
      return amt;
    };

    const checkFlasks = () => {
      for (const fid of equippedFlasks) {
        const fl = Data.getFlask ? Data.getFlask(fid) : null;
        if (!fl) continue;
        const cost = Math.max(10, Math.round(fl.cost * flaskCostMult));
        if ((flaskCharges[fid] || 0) < cost) continue;
        let fired = false;
        let note = '';
        if (fid === 'flask_heal' && pHp / c.maxHp < 0.45 && pHp > 0) {
          const h = healPlayer(c.maxHp * 0.30 * flaskPow);
          fired = true; note = `回血 +${h}`;
        } else if (fid === 'flask_mana' && pMp / c.maxMp < 0.30) {
          const m = Math.round(c.maxMp * 0.45 * flaskPow);
          pMp = Math.min(c.maxMp, pMp + m);
          fired = true; note = `回蓝 +${m}`;
        } else if (fid === 'flask_shield' && (pShield <= 0 || pHp / c.maxHp < 0.65)) {
          const s = addShield(c.maxHp * 0.26 * flaskPow);
          fired = true; note = `获盾 +${s}`;
        } else if (fid === 'flask_crit' && flaskBuff.crit <= 0) {
          flaskBuff.crit = 3; fired = true; note = '3回合暴击/暴伤提升';
        } else if (fid === 'flask_fury' && flaskBuff.fury <= 0 && eHp / enemy.hp <= 0.45) {
          flaskBuff.fury = 3; fired = true; note = '3回合总伤害提升';
        } else if (fid === 'flask_venom' && flaskBuff.venom <= 0) {
          flaskBuff.venom = 3; fired = true; note = '3回合异常率与毒烧提升';
        } else if (fid === 'flask_leech' && flaskBuff.leech <= 0 && pHp / c.maxHp < 0.60) {
          flaskBuff.leech = 3; fired = true; note = '3回合吸血提升';
        } else if (fid === 'flask_iron' && flaskBuff.iron <= 0) {
          flaskBuff.iron = 3; fired = true; note = '3回合减伤与反伤提升';
        }
        if (fired) {
          flaskCharges[fid] -= cost;
          if (rounds <= 15) transcript.push(`第${Math.max(1, rounds)}合：灵葫芦【${fl.name}】自动触发（${note}）！`);
        }
      }
    };

    let rounds = 0;
    const maxRounds = options.maxRounds || 32;
    const playerFirst = c.spd >= enemy.spd;
    let critCount = 0;
    const dmgStats = { direct: 0, poison: 0, burn: 0, summon: 0, thorns: 0, burst: 0 };
    const mapMods = Array.isArray(options.mapMods) ? options.mapMods : [];
    const enemyMapThorns = mapMods.reduce((s, m) => s + (m.enemyThorns || 0), 0);
    const playerMapMpMult = mapMods.reduce((s, m) => s * (m.playerMpRegenMult || 1), 1);

    const getAilmentTypes = () => {
      let n = 0;
      if (ePoison > 0) n++;
      if (eBurn > 0) n++;
      if (eShock > 0) n++;
      if (eChill > 0 || eFreeze > 0) n++;
      return n;
    };

    const getMissingHpTens = () => Math.floor(((c.maxHp - pHp) / c.maxHp) * 10);

    const tagMult = (tags) => {
      if (!Array.isArray(tags)) return 1;
      let m = 1;
      if (tags.includes('斩击')) m *= c.swordMult;
      if (tags.includes('雷霆')) m *= c.thunderMult;
      if (tags.includes('火焰')) m *= c.burnMult;
      if (tags.includes('寒冰')) m *= c.iceMult;
      if (tags.includes('剧毒')) m *= c.poisonMult;
      return m;
    };

    const dealHit = (basePower, ctx) => {
      const optsCtx = ctx || {};
      const mod = optsCtx.mod || {};
      const tags = optsCtx.tags || [];
      const missTens = getMissingHpTens();

      let critProb = c.critChance + (optsCtx.critBonus || 0) + (mod.addCrit || 0);
      if (flaskBuff.crit > 0) critProb += 0.26 * flaskPow;
      if (uq.uq_blood_ring) critProb += missTens * 0.05;
      if (asc.low_life_surge && pHp / c.maxHp < 0.50) critProb += 0.25;
      if (ks.ks_shatter && eFreeze > 0) critProb += 0.35;
      critProb = Utils.clamp(critProb, 0.05, ks.ks_frenzy_combo ? 0.35 : 0.98);
      const isCrit = (asc.first_round_crit && rounds === 1) ? true : Utils.chance(critProb);

      let pen = c.armorPen + (optsCtx.armorPenBonus || 0) + (mod.addPen || 0);
      if (isCrit && ks.ks_one_strike) pen += 0.35;
      pen = Utils.clamp(pen, 0, 0.90);

      const effDef = enemy.def * (1 - pen);
      const variance = uq.uq_chaos_dice ? Utils.randFloat(0.65, 1.65) : Utils.randFloat(0.94, 1.06);
      const powerMult = (1 + intent * 0.06) * (1 + frenzyStacks * 0.04);
      let raw = Math.max(basePower * 0.24, basePower * powerMult - effDef * 0.62) * variance;

      raw *= c.finalDmg * tagMult(tags);
      raw *= optsCtx.isSkill ? c.skillDmg : c.basicDmg;
      if (optsCtx.extraMult) raw *= optsCtx.extraMult;
      if (asc.first_round_crit && rounds === 1) raw *= 1.30;
      if (boonHooks.first_strike_22 && rounds === 1) raw *= 1.22;
      if (asc.exec_35 && eHp / enemy.hp < 0.40) raw *= 1.35;
      if (asc.shield_dmg && pShield > 0) raw *= 1.18;
      if (flaskBuff.fury > 0) raw *= (1 + 0.35 * flaskPow);
      if (eShock > 0) raw *= (asc.super_shock ? 1.28 : 1.12);
      if (traits.ironwall) raw *= (asc.pierce_iron ? 0.825 : 0.65);
      if (uq.uq_venom_spread && ePoison > 0) raw *= (1 + ePoison * 0.02);
      if (uq.uq_shield_atk && pShield > 0) raw *= (1 + (pShield / c.maxHp) * 1.2);
      if (ks.ks_elemental_harmony && getAilmentTypes() >= 2) raw *= 1.40;
      if (ks.ks_low_life && missTens > 0) raw *= (1 + missTens * 0.07);
      if (mod.executeMult && eHp / enemy.hp < 0.35) raw *= mod.executeMult;
      if (ks.ks_toxic_mastery) raw *= 0.65;

      if (isCrit) {
        const chillStacksTotal = eChill + (eFreeze > 0 ? 1 : 0);
        const glacialCrit = uq.uq_glacial_armor ? chillStacksTotal * 0.20 : 0;
        const flaskCritM = flaskBuff.crit > 0 ? 0.35 * flaskPow : 0;
        raw *= (c.critMult + (mod.addCritMult || 0) + glacialCrit + flaskCritM);
        critCount++;
        if (optsCtx.onCrit) optsCtx.onCrit();
        if (c.critMp > 0) pMp = Math.min(c.maxMp, pMp + c.critMp);
        if (boonHooks.crit_mp_spark && Utils.chance(0.30)) {
          pMp = Math.min(c.maxMp, pMp + Math.max(4, Math.round(c.maxMp * 0.08)));
        }
        if (compSet.has('npc_yun_shu') && yunAssistCount < 4 && eHp > 0 && Utils.chance(0.45)) {
          yunAssistCount++;
          const yDmg = Math.max(3, Math.round(c.atk * 0.28 * c.thunderMult));
          eShock = Math.max(eShock, 2);
          damageEnemy(yDmg, true);
          dmgStats.summon += yDmg;
          if (rounds <= 15) transcript.push(`第${rounds}合：云舒【紫电随行】引雷追击 ${yDmg} 伤害并附【感电】！`);
        }
      }

      const dmg = Math.max(1, Math.round(raw));
      damageEnemy(dmg, true);
      if (tags.includes('召唤')) dmgStats.summon += dmg;
      else dmgStats.direct += dmg;
      const totalEnemyThorns = enemyMapThorns + (traits.thorns ? 0.18 : 0);
      if (totalEnemyThorns > 0 && dmg > 0) {
        const refRed = (asc.shield_regen_thorns && pShield > 0) ? 0.35 : 1;
        let ref = Math.max(1, Math.round(dmg * totalEnemyThorns * refRed * (1 - Utils.clamp(c.dmgReduce, 0, 0.72))));
        if (pShield > 0) {
          const abs = Math.min(pShield, ref);
          pShield -= abs;
          ref -= abs;
        }
        if (ref > 0) pHp = Math.max(1, pHp - ref);
      }
      if (mod.cullPct > 0 && eHp > 0 && eHp / enemy.hp < mod.cullPct) {
        eHp = 0;
        transcript.push(`第${rounds}合：【终结之印】直接斩杀了残血的 ${enemy.name}！`);
      }

      // 吸血
      let ls = c.lifesteal + (optsCtx.lifestealBonus || 0) + (mod.addLifesteal || 0);
      if (uq.uq_blood_ring) ls += missTens * 0.03;
      if (asc.low_life_surge && pHp / c.maxHp < 0.50) ls += 0.25;
      if (flaskBuff.leech > 0) ls += 0.22 * flaskPow;
      const healed = ls > 0 ? healPlayer(dmg * ls) : 0;

      // 护盾转化符文
      if (mod.shieldOnHitPct > 0) addShield(dmg * mod.shieldOnHitPct);

      // 万劫雷心石
      if (uq.uq_thunder_core && eShock > 0) {
        pMp = Math.min(c.maxMp, pMp + Math.max(1, Math.round(c.maxMp * 0.05)));
      }

      // 施加异常状态（残暴符文禁止）
      if (!mod.noAilments && eHp > 0) {
        if (compSet.has('npc_xiao_lin') && !xiaoFirstHitUsed) {
          xiaoFirstHitUsed = true;
          applyBurn(2);
          transcript.push(`第${rounds}合：萧凛【战意共鸣】令首击附带 2 层【灼烧】！`);
        }
        const venomBonus = flaskBuff.venom > 0 ? 0.35 * flaskPow : 0;
        if (ks.ks_toxic_mastery || Utils.chance(c.poisonChance + venomBonus)) ePoison = Math.min(maxPoison, ePoison + 1);
        if (Utils.chance(c.burnChance + venomBonus)) applyBurn(1);
        if (Utils.chance(c.shockChance)) eShock = Math.max(eShock, 2);
        if (Utils.chance(c.chillChance)) applyChill(1);
      }

      // 碎冰极寒基石
      if (isCrit && ks.ks_shatter && eFreeze > 0 && eHp > 0) {
        const burst = Math.max(1, Math.round(c.atk * 0.60 * c.iceMult));
        eHp -= burst;
        dmgStats.burst += burst;
        transcript.push(`第${rounds}合：触发【碎冰极寒】，额外爆发 ${burst} 寒冰伤害！`);
      }

      // 紫霄惊雷剑异宝
      if (isCrit && uq.uq_crit_shock && eHp > 0) {
        eShock = Math.max(eShock, 2);
        const zDmg = Math.max(1, Math.round(c.atk * 0.42 * c.thunderMult));
        eHp -= zDmg;
        dmgStats.burst += zDmg;
        if (rounds <= 15) transcript.push(`第${rounds}合：【惊雷破空】暴击引雷追击 ${zDmg} 伤害！`);
      }

      // 暴击引爆符文
      if (isCrit && mod.critDetonate && eHp > 0) {
        const popP = Math.min(2, ePoison);
        const popB = Math.min(2, eBurn);
        if (popP > 0 || popB > 0) {
          const bDmg = Math.round((popP * c.atk * 0.36 * c.poisonMult + popB * c.atk * 0.44 * c.burnMult) * c.dotMult);
          ePoison -= popP;
          eBurn -= popB;
          eHp -= bDmg;
          dmgStats.burst += bDmg;
          transcript.push(`第${rounds}合：【暴击引爆】引燃异常状态，追加 ${bDmg} 爆发伤害！`);
        }
      }

      if (optsCtx.label) {
        transcript.push(`第${rounds}合：${optsCtx.label}造成 ${dmg} 伤害${isCrit ? '（暴击!）' : ''}${healed > 0 ? `，吸 +${healed}` : ''}。`);
      }
      return dmg;
    };

    const playerTurn = () => {
      // 回蓝与回合回血与升华/灵葫芦刷新
      const regen = Math.round((c.mpRegen + Math.round(c.maxMp * (0.08 + (asc.immune_drain ? 0.04 : 0)))) * playerMapMpMult);
      pMp = Math.min(c.maxMp, pMp + regen);
      if (c.hpRegenPct > 0) healPlayer(c.maxHp * c.hpRegenPct);
      if (uq.uq_overheal_shield) healPlayer(c.maxHp * 0.05);
      if (asc.shield_regen_thorns && pShield > 0) addShield(c.maxHp * 0.05);
      if (asc.flask_regen) {
        for (const fid of equippedFlasks) flaskCharges[fid] = Math.min(100, (flaskCharges[fid] || 0) + 10);
      }
      Object.keys(flaskBuff).forEach((k) => { if (flaskBuff[k] > 0) flaskBuff[k]--; });
      if (traits.barrier && rounds % 3 === 1 && eHp > 0) {
        const es = Math.round(enemy.hp * 0.22);
        eShield += es;
        if (rounds <= 15) transcript.push(`第${rounds}合：${enemy.name}触发【聚盾】，凝聚 ${es} 点护盾！`);
      }
      checkFlasks();
      if (rounds === 1 && compSet.has('npc_shen_mochen') && eHp > 0) {
        const sd = Math.max(5, Math.round((c.atk * 0.65 - enemy.def * 0.31) * c.swordMult));
        damageEnemy(sd, true);
        dmgStats.summon += sd;
        transcript.push(`第1合：沈墨尘【寒锋破阵】远程补出破甲剑气，造成 ${sd} 伤害！`);
      }

      // 主伴道侣合击技（第 4 回合触发，每场 1 次）
      if (rounds === 4 && state.mainCompanionId && compSet.has(state.mainCompanionId) && eHp > 0) {
        const mid = state.mainCompanionId;
        const mNpc = Data.NPCS && Data.NPCS[mid];
        const mName = mNpc ? mNpc.name : '主伴';
        if (mid === 'npc_su_qingqiu') {
          healPlayer(c.maxHp * 0.25);
          pShield = Math.min(maxShield, pShield + Math.round(c.maxHp * 0.18 * c.shieldGain));
          ePoison += 4;
          transcript.push(`第4合：✦合击【青莲净世阵】！你与${mName}心意相通，回血 25%、获盾 18%，敌方中毒 +4 层！`);
        } else if (mid === 'npc_shen_mochen') {
          const cd = Math.max(10, Math.round((c.atk * 1.85 - enemy.def * 0.25) * c.swordMult * c.finalDmg));
          damageEnemy(cd, true);
          dmgStats.burst += cd;
          transcript.push(`第4合：✦合击【双剑合璧·斩星】！你与${mName}联手斩出破甲剑气，造成 ${cd} 伤害！`);
        } else if (mid === 'npc_yun_shu') {
          const cd = Math.max(10, Math.round((c.atk * 1.65 - enemy.def * 0.45) * c.thunderMult * c.finalDmg));
          damageEnemy(cd, true);
          dmgStats.burst += cd;
          eShock = Math.max(eShock, 4);
          if (Math.random() < 0.5) eStun = Math.max(eStun, 1);
          transcript.push(`第4合：✦合击【九霄紫电共鸣】！你与${mName}引雷轰落 ${cd} 伤害并附加 4 回合感电！`);
        } else if (mid === 'npc_bai_li') {
          const cd = Math.max(10, Math.round((c.atk * 1.50 - enemy.def * 0.45) * c.iceMult * c.finalDmg));
          damageEnemy(cd, true);
          dmgStats.burst += cd;
          eChill += 3;
          pShield = Math.min(maxShield, pShield + Math.round(c.maxHp * 0.20 * c.shieldGain));
          transcript.push(`第4合：✦合击【冰月狐火劫】！你与${mName}联手造成 ${cd} 伤害，敌方寒霜 +3，获盾 20%！`);
        } else if (mid === 'npc_xiao_lin') {
          const cd = Math.max(10, Math.round((c.atk * 1.75 - enemy.def * 0.45) * c.burnMult * c.finalDmg));
          damageEnemy(cd, true);
          dmgStats.burst += cd;
          eBurn += 5;
          intent = Math.min(10, intent + 3);
          transcript.push(`第4合：✦合击【赤焰同袍斩】！你与${mName}烈焰齐发造成 ${cd} 伤害，灼烧 +5 层，锐意 +3！`);
        }
      }

      // 异宝：残缺剑灵玉每回合自动飞剑
      if (uq.uq_auto_sword && eHp > 0) {
        const d = dealHit(c.atk * 0.48, { tags: ['斩击', '召唤'], isSkill: false });
        if (rounds <= 15) transcript.push(`第${rounds}合：【残缺剑灵玉】自动飞剑斩出 ${d} 伤害。`);
      }
      // 召唤飞剑/青鸾技能
      if (summonTurns > 0 && eHp > 0) {
        summonTurns--;
        const sd = dealHit(c.atk * summonMult, { tags: ['斩击', '召唤'], isSkill: true });
        if (summonHealPct > 0) healPlayer(c.maxHp * summonHealPct);
        if (rounds <= 15) transcript.push(`第${rounds}合：召唤物追击造成 ${sd} 伤害。`);
      }
      if (eHp <= 0) return;

      for (const cs of compiledSkills) {
        if (cs.cdLeft > 0) cs.cdLeft--;
      }

      // 选第一个满足冷却、消耗且符合条件触发器的主动技能
      let chosen = null;
      for (const cs of compiledSkills) {
        if (cs.cdLeft > 0) continue;
        if (!checkSkillCond(cs.condition)) continue;
        if (pMp >= cs.effMp && pHp > cs.hpCost + 1) { chosen = cs; break; }
      }

      if (chosen) {
        castCount++;
        const b = chosen.base;
        const m = chosen.mod;
        chosen.cdLeft = chosen.effCd + 1;

        const spentMp = chosen.effMp;
        pMp -= spentMp;
        if (chosen.hpCost > 0) {
          pHp = Math.max(1, pHp - chosen.hpCost);
        }
        if (b.mpRestore) pMp = Math.min(c.maxMp, pMp + b.mpRestore);
        if (m.mpOnHit) pMp = Math.min(c.maxMp, pMp + m.mpOnHit);
        if (uq.uq_echo_cast && Utils.chance(0.28)) {
          if (spentMp > 0) pMp = Math.min(c.maxMp, pMp + Math.round(spentMp * 0.5));
          addShield(c.maxHp * 0.08);
        }

        if (b.shieldHpPct) {
          const sh = addShield(c.maxHp * b.shieldHpPct);
          if (rounds <= 15) transcript.push(`第${rounds}合：施展【${b.name}】，获护盾 +${sh}。`);
        }
        if (b.buffThorns && extraThorns < b.buffThorns) extraThorns = b.buffThorns;
        if (b.healPct) healPlayer(c.maxHp * b.healPct);
        if (b.summonTurns) {
          summonTurns = Math.max(summonTurns, b.summonTurns);
          summonMult = b.summonMult || 0.55;
          summonHealPct = b.summonHealPct || 0;
        }

        let extraMult = m.dmgMult;
        if (asc.every_3rd_cast && castCount % 3 === 0) extraMult *= 1.45;
        if (ks.ks_archmage && spentMp > 0) extraMult *= (1 + spentMp * 0.015);
        if (b.perAilmentMult) extraMult *= (1 + getAilmentTypes() * b.perAilmentMult);

        if (b.mult) {
          let totalMult = b.mult;
          if (b.consumeIntent && intent > 0) {
            totalMult += intent * (b.intentBonusPerStack || 0.22);
            intent = 0;
          }
          let basePow = c.atk * totalMult + (b.defScale ? c.def * b.defScale : 0);
          if (b.consumeShieldMult && pShield > 0) {
            basePow += pShield * b.consumeShieldMult;
            pShield = 0;
          }
          let sumDmg = 0;
          let didCrit = false;
          let critHits = 0;
          for (let h = 0; h < m.hits && eHp > 0; h++) {
            sumDmg += dealHit(basePow, {
              tags: b.tags,
              isSkill: true,
              mod: m,
              extraMult,
              critBonus: b.critBonus,
              armorPenBonus: b.armorPenBonus,
              lifestealBonus: b.lifestealBonus,
              onCrit: () => { didCrit = true; critHits++; },
              label: m.hits === 1 ? `施展【${b.name}】` : null
            });
          }
          if (didCrit && m.critCdr > 0) {
            chosen.cdLeft = Math.max(2, chosen.cdLeft - m.critCdr);
          }
          if (m.hits > 1) {
            transcript.push(`第${rounds}合：施展【${b.name}】${m.hits}连击，共造成 ${sumDmg} 伤害${critHits > 0 ? `（暴击 ${critHits}/${m.hits}）` : ''}！`);
          }
        }

        if (b.gainIntent) intent = Math.min(5, intent + b.gainIntent);
        if (!m.noAilments && eHp > 0) {
          const pAdd = (b.poisonStacks || 0) + m.addPoison;
          if (pAdd > 0) ePoison = Math.min(maxPoison, ePoison + pAdd);
          applyBurn((b.burnStacks || 0) + m.addBurn);
          const sAdd = Math.max(b.shockTurns || 0, m.addShock || 0);
          if (sAdd > 0) eShock = Math.max(eShock, sAdd);
          applyChill((b.chillStacks || 0) + m.addChill);
          if (b.stunChance && Utils.chance(b.stunChance)) {
            eStun = 1;
            transcript.push(`第${rounds}合：${enemy.name}被眩晕 1 回合！`);
          }
        }
        if (b.detonatePoison && ePoison > 0 && eHp > 0) {
          const burst = Math.round(ePoison * c.atk * 0.42 * c.poisonMult * c.dotMult * (ks.ks_toxic_mastery ? 2.1 : 1));
          eHp -= burst;
          dmgStats.burst += burst;
          healPlayer(burst * 0.25);
          transcript.push(`第${rounds}合：引爆 ${ePoison} 层【中毒】，爆发 ${burst} 毒伤！`);
          ePoison = 0;
        }
        if (b.detonateBurn && eBurn > 0 && eHp > 0) {
          const burst = Math.round(eBurn * c.atk * 0.50 * c.burnMult * c.dotMult);
          eHp -= burst;
          dmgStats.burst += burst;
          transcript.push(`第${rounds}合：引爆 ${eBurn} 层【灼烧】，爆发 ${burst} 烈焰伤害！`);
          eBurn = 0;
        }
      } else {
        dealHit(c.atk, { isSkill: false, label: '普通攻击' });
        if (eHp > 0 && Utils.chance(c.comboChance)) {
          if (ks.ks_frenzy_combo) frenzyStacks = Math.min(10, frenzyStacks + 1);
          dealHit(c.atk * 0.88, { isSkill: false, label: '触发【连击】追斩' });
        }
      }
    };

    const enemyTurn = () => {
      // 持续伤害结算
      const resilientMult = (traits.resilient && !asc.ignore_resilient && getAilmentTypes() < 2) ? 0.60 : 1;
      const flaskDotMult = flaskBuff.venom > 0 ? (1 + 0.30 * flaskPow) : 1;
      if (ePoison > 0 && eHp > 0) {
        const dot = Math.max(2, Math.round(ePoison * c.atk * 0.16 * c.poisonMult * c.dotMult * flaskDotMult * resilientMult * (ks.ks_toxic_mastery ? 2.1 : 1)));
        damageEnemy(dot, false);
        dmgStats.poison += dot;
        if (asc.dot_leech) healPlayer(dot * 0.25);
        if (rounds <= 15 || eHp <= 0) transcript.push(`第${rounds}合：${enemy.name}因 ${ePoison} 层中毒损失 ${dot} 气血${resilientMult < 1 ? '（顽抗减伤）' : ''}。`);
        if (asc.auto_pop_poison && ePoison >= maxPoison && eHp > 0) {
          const pop = Math.min(3, ePoison);
          const popDmg = Math.max(5, Math.round(pop * c.atk * 0.29 * c.poisonMult * c.dotMult * flaskDotMult));
          ePoison -= pop;
          damageEnemy(popDmg, false);
          dmgStats.burst += popDmg;
          if (rounds <= 15 || eHp <= 0) transcript.push(`第${rounds}合：【毒满自爆】自动引爆 ${pop} 层中毒，爆发 ${popDmg} 伤害！`);
        }
      }
      if (eBurn > 0 && eHp > 0) {
        const dot = Math.max(3, Math.round(eBurn * c.atk * 0.24 * c.burnMult * c.dotMult * flaskDotMult * resilientMult));
        damageEnemy(dot, false);
        dmgStats.burn += dot;
        if (rounds <= 15 || eHp <= 0) transcript.push(`第${rounds}合：${enemy.name}因 ${eBurn} 层灼烧损失 ${dot} 气血。`);
        eBurn = Math.max(0, eBurn - 1);
      }
      if (eShock > 0) eShock--;
      if (eHp <= 0) return;

      if (eFreeze > 0) { eFreeze--; return; }
      if (eStun > 0) { eStun--; return; }

      const isBerserk = Boolean(traits.berserk && eHp / enemy.hp < 0.45);
      const enemyHits = (isBerserk && rounds % 2 === 0) ? 2 : 1;
      for (let eh = 0; eh < enemyHits && pHp > 0 && eHp > 0; eh++) {
        const variance = Utils.randFloat(0.92, 1.08);
        const poisonWeak = asc.poison_weaken ? Math.max(0.85, 1 - ePoison * 0.01) : 1;
        const effEnemyAtk = enemy.atk * (isBerserk ? 1.45 : 1) * poisonWeak;
        let raw = Math.max(effEnemyAtk * 0.22, effEnemyAtk - c.def * 0.65) * variance;
        const eCrit = Utils.chance(0.05);
        if (eCrit) raw *= 1.35;
        if (eChill > 0) raw *= Math.max(0.65, 1 - eChill * 0.08);
        if (rounds === 1 && compSet.has('npc_bai_li')) raw *= 0.80;
        const lowLifeRed = ks.ks_low_life ? getMissingHpTens() * 0.03 : 0;
        const glacialRed = uq.uq_glacial_armor ? (eChill + (eFreeze > 0 ? 1 : 0)) * 0.08 : 0;
        const flaskRed = flaskBuff.iron > 0 ? 0.20 * flaskPow : 0;
        const burstRed = (asc.anti_burst && (eCrit || eh === 1)) ? 0.20 : 0;
        raw *= (1 - Utils.clamp(c.dmgReduce + lowLifeRed + glacialRed + flaskRed + burstRed, 0, 0.85));
        const dmg = Math.max(1, Math.round(raw));

        let remain = dmg;
        const hadShield = pShield > 0;
        if (pShield > 0) {
          const absorbed = Math.min(pShield, remain);
          pShield -= absorbed;
          remain -= absorbed;
        }
        // 汲灵特性：抽蓝
        if (traits.mana_drain && !asc.immune_drain && pMp > 0 && eh === 0) {
          const drain = Math.round(c.maxMp * (hadShield ? 0.07 : 0.14));
          pMp = Math.max(0, pMp - drain);
        }
        // 以灵代血（Mind over Matter）
        if (ks.ks_mom && remain > 0 && pMp > 0) {
          const want = Math.round(remain * 0.40);
          const mpCost = Math.min(pMp, Math.ceil(want / 1.2));
          const blocked = Math.min(remain, Math.round(mpCost * 1.2));
          pMp -= mpCost;
          remain -= blocked;
        }
        pHp -= remain;
        if (asc.emergency_shield && !emergencyUsed && pHp > 0 && pHp / c.maxHp < 0.25) {
          emergencyUsed = true;
          const esh = addShield(c.maxHp * 0.35);
          transcript.push(`第${rounds}合：【龟息续命】危急时刻凝聚 ${esh} 点护盾！`);
        }
        if (boonHooks.low_hp_spark && !sparkUsed && pHp > 0 && pHp / c.maxHp < 0.35) {
          sparkUsed = true;
          const sh = healPlayer(c.maxHp * 0.14);
          const ss = addShield(c.maxHp * 0.08);
          transcript.push(`第${rounds}合：【长生余火】触发道痕，回复 ${sh} 气血并凝聚 ${ss} 护盾！`);
        }
        if (compSet.has('npc_su_qingqiu') && !suAssistUsed && pHp > 0 && pHp / c.maxHp < 0.40) {
          suAssistUsed = true;
          const sh1 = healPlayer(c.maxHp * 0.22);
          const sh2 = addShield(c.maxHp * 0.10);
          transcript.push(`第${rounds}合：苏清秋【青囊援手】回血 +${sh1}、获盾 +${sh2}！`);
        }
        if (pHp <= 0 && uq.uq_phoenix && !phoenixUsed) {
          phoenixUsed = true;
          pHp = Math.max(1, Math.round(c.maxHp * 0.45));
          applyBurn(4);
          transcript.push(`第${rounds}合：【涅槃火羽】触发！免死重生回复 45% 气血，并施加 4 层【灼烧】！`);
        }
        checkFlasks();

        const flaskThorns = flaskBuff.iron > 0 ? 0.45 * flaskPow : 0;
        const totalThorns = (c.thorns + extraThorns + flaskThorns) * (uq.uq_mirror_shell && hadShield ? 2 : 1);
        if (totalThorns > 0) {
          const ref = Math.max(1, Math.round(dmg * totalThorns));
          damageEnemy(ref, false);
          dmgStats.thorns += ref;
          if (ref >= 4 && rounds <= 8) {
            transcript.push(`第${rounds}合：${enemy.name}${isBerserk ? '(狂暴)' : ''}造成 ${remain} 伤害，被反伤 ${ref}！`);
            continue;
          }
        }
        if (rounds <= 6 || remain > c.maxHp * 0.18 || eh === 1) {
          transcript.push(`第${rounds}合：${enemy.name}${isBerserk ? '(狂暴)' : ''}${eh === 1 ? '连击' : '攻击'}造成 ${remain} 伤害${remain < dmg ? `（抵挡 ${dmg - remain}）` : ''}。`);
        }
      }
    };

    while (pHp > 0 && eHp > 0 && rounds < maxRounds) {
      rounds++;
      if (playerFirst) {
        playerTurn();
        if (eHp > 0) enemyTurn();
      } else {
        enemyTurn();
        if (pHp > 0) playerTurn();
      }
      if (!options.isIdleHunt && (rounds <= 15 || eHp <= 0 || pHp <= 0)) {
        const ails = [];
        if (ePoison > 0) ails.push(`毒${ePoison}`);
        if (eBurn > 0) ails.push(`烧${eBurn}`);
        if (eShock > 0) ails.push(`感电${eShock}`);
        if (eChill > 0) ails.push(`霜${eChill}`);
        if (eFreeze > 0) ails.push('冰冻');
        if (eStun > 0) ails.push('眩晕');
        const ailStr = ails.length ? ` [${ails.join(' ')}]` : '';
        const eShStr = eShield > 0 ? `+盾${Math.round(eShield)}` : '';
        transcript.push(`[第${rounds}合结] 敌血 ${Math.max(0, Math.round(eHp))}/${enemy.hp}${eShStr}${ailStr} ｜ 我血 ${Math.max(0, Math.round(pHp))}${pShield > 0 ? `+盾${Math.round(pShield)}` : ''} · 蓝 ${Math.round(pMp)}`);
      }
      if (eHp <= 0 || pHp <= 0) break;
    }

    const win = eHp <= 0;
    const damageTaken = isSpar ? 0 : Math.max(0, Math.round(p.hp - Math.max(1, pHp)));
    if (!isSpar) {
      p.hp = win ? Math.max(1, Math.round(pHp)) : Math.max(1, Math.round(c.maxHp * 0.14));
      p.mp = Utils.clamp(Math.round(pMp), 0, c.maxMp);
      if (win) {
        if (c.killHealPct > 0) p.hp = Math.min(c.maxHp, p.hp + Math.round(c.maxHp * c.killHealPct));
        if (boonHooks.kill_sustain) {
          p.hp = Math.min(c.maxHp, p.hp + Math.round(c.maxHp * 0.06));
          p.mp = Math.min(c.maxMp, p.mp + 10);
        }
        if (uq.uq_devour) {
          p.hp = Math.min(c.maxHp, p.hp + Math.round(c.maxHp * 0.15));
          p.mp = Math.min(c.maxMp, p.mp + Math.round(c.maxMp * 0.25));
        }
      }
    }

    let expGain = 0;
    let stoneGain = 0;
    const dropNames = [];

    if (win) {
      if (!isSpar) {
        state.stats.kills = (state.stats.kills || 0) + 1;
        const zoneEff = options.isIdleHunt ? (c.zoneEff || 1) : 1;
        expGain = Math.max(1, Math.round(enemy.exp * rewardMult * trib.expMult * zoneEff * (1 + (c.ins - 10) * 0.008)));
        const baseStone = Utils.randInt(enemy.stones[0], enemy.stones[1]);
        stoneGain = Math.max(1, Math.round(baseStone * rewardMult * c.stoneMult * zoneEff));
        Engine.grantExp(state, expGain);
        p.stones += stoneGain;

        // 写回灵葫芦充能并按击杀自动充能
        if (state.flasks && state.flasks.charges) {
          const refill = 25 + (atlas.at_flask ? 10 : 0) + (asc.flask_charge_kill ? 15 : 0);
          equippedFlasks.forEach((fid) => {
            state.flasks.charges[fid] = Math.min(100, (flaskCharges[fid] || 0) + refill);
          });
        }

        // 异界图谱「造化涌泉」+ 天劫压制额外掉造化玉
        const extraDivine = ((atlas.at_divine && zoneEff >= 0.6) ? 0.012 : 0) + (trib.divineChance || 0);
        if (extraDivine > 0 && Utils.chance(extraDivine * zoneEff)) {
          Engine.addItem(state, 'mat_divine_jade', 1);
          dropNames.push('★造化玉');
        }

        let autoSoldStones = 0;
        let autoSoldCount = 0;
        for (const d of enemy.drops || []) {
          const tplCheck = Data.ITEMS[d.id];
          const rareBoost = (atlas.at_relic && tplCheck && (tplCheck.rarity === 'relic' || tplCheck.type === 'support')) ? 1.6 : 1;
          if (Utils.chance(d.chance * c.dropMult * rareBoost * zoneEff)) {
            const dr = Engine.addDropItem ? Engine.addDropItem(state, d.id, 1) : null;
            if (dr) {
              autoSoldCount += dr.autoSoldCount;
              autoSoldStones += dr.autoSoldStones;
              dr.keptGear.forEach((g) => {
                const hasT0 = (g.affixes || []).some((a) => a.tier === 0);
                dropNames.push(`${hasT0 ? '★T0·' : ''}${Engine.getGearDisplayName(g)}`);
              });
              if (dr.keptQty > 0 && dr.tpl) dropNames.push(dr.tpl.name);
            } else {
              const added = Engine.addItem(state, d.id, 1);
              if (Array.isArray(added) && added[0]) {
                const g = added[0];
                const hasT0 = (g.affixes || []).some((a) => a.tier === 0);
                dropNames.push(`${hasT0 ? '★T0·' : ''}${Engine.getGearDisplayName(g)}`);
              } else if (Data.ITEMS[d.id]) {
                dropNames.push(Data.ITEMS[d.id].name);
              }
            }
          }
        }

        // 区域定向刷宝（IdlePOE 风格：高频装备掉落、区域词条倾向、品阶跃升与超阶 T0 词条）
        if (Engine.rollZoneLoot && (options.isIdleHunt || enemy.isBoss || options.zoneId)) {
          const lootZone = Data.getZone(options.zoneId || (state.idle && state.idle.zoneId));
          const zl = Engine.rollZoneLoot(state, lootZone, {
            zoneEff,
            mult: options.isIdleHunt ? 1 : Math.max(0.9, rewardMult * 0.85),
            isBoss: Boolean(enemy.isBoss),
            allowAutoSell: true,
            skipRare: Boolean(!options.isIdleHunt && !enemy.isBoss && !options.allowZoneRare)
          });
          autoSoldCount += zl.autoSoldCount;
          autoSoldStones += zl.autoSoldStones;
          for (const g of zl.gear) {
            const tpl = Data.ITEMS[g.templateId];
            const hasT0 = (g.affixes || []).some((a) => a.tier === 0);
            const hasT1 = (g.affixes || []).some((a) => a.tier === 1);
            const upgraded = tpl && g.rarity !== tpl.rarity && g.rarity !== 'relic';
            const prefix = (tpl && tpl.uniqueEffect) ? '★' : hasT0 ? '✦T0·' : upgraded ? '↑' : hasT1 ? '◆' : '';
            dropNames.push(`${prefix}${Engine.getGearDisplayName(g)}`);
          }
          for (const iid of zl.items) {
            const it = Data.ITEMS[iid];
            if (it) dropNames.push(`★${it.name}`);
          }
        }

        if (autoSoldCount > 0) {
          dropNames.push(`自动售${autoSoldCount}件+${autoSoldStones}灵石`);
        }

        // 消耗临时历练灵佑次数
        if (Array.isArray(state.tempBuffs) && state.tempBuffs.length > 0) {
          const beforeLen = state.tempBuffs.length;
          state.tempBuffs.forEach((tb) => { tb.charges = Math.max(0, (tb.charges || 0) - 1); });
          state.tempBuffs = state.tempBuffs.filter((tb) => tb.charges > 0);
          if (state.tempBuffs.length !== beforeLen) {
            Engine.recalcStats(state, false);
          }
        }
      } else if (enemy.exp) {
        expGain = enemy.exp;
        Engine.grantExp(state, expGain);
      }
    }

    const dropText = dropNames.length > 0 ? `，拾得 ${dropNames.map((n) => `【${n}】`).join('、')}` : '';
    const critText = critCount > 0 ? `（暴击${critCount}次）` : '';

    const summary = isSpar
      ? (win ? `切磋 ${rounds} 合胜出【${enemy.name}】${critText}，获修为 +${expGain}。` : `与【${enemy.name}】切磋 ${rounds} 合惜败，彼此拱手致意。`)
      : (win
        ? `激战 ${rounds} 合击败【${enemy.name}】${critText}，损血 ${damageTaken}，获修为 +${expGain}、灵石 +${stoneGain}${dropText}。`
        : `与【${enemy.name}】苦战 ${rounds} 合不敌，负伤退走（剩余气血 ${p.hp}）。`);

    if (!options.silent) {
      Engine.addLog(state, isSpar ? 'npc' : 'combat', summary);
    }

    const totalDealt = Math.max(0, Math.round(enemy.hp - Math.max(0, eHp)));
    const result = { win, rounds, enemy, damageTaken, totalDealt, dmgStats, expGain, stoneGain, dropNames, summary, transcript: transcript.slice(0, 90), isSpar };
    if (options.showReport) {
      state.lastBattleReport = {
        title: `${isSpar ? '切磋战报' : '战斗详报'} · ${enemy.name}`,
        win,
        summary,
        dmgStats,
        transcript: result.transcript
      };
    }
    return result;
  };

  Engine.grantExp = function (state, amount) {
    const realm = Data.getRealm(state.player.realmIndex);
    const val = Math.max(0, Number(amount) || 0);
    if (realm.isTop) {
      state.player.exp += val;
      return val;
    }
    const cap = Math.round(realm.expRequired * 1.5);
    state.player.exp = Math.min(cap, state.player.exp + val);
    return val;
  };
})(typeof window !== 'undefined' ? window : globalThis);
