(function (global) {
  'use strict';
  const { Data, Engine, Utils } = global.XianTu;

  const MAX_OFFLINE_SEC = 12 * 3600;
  const HEAT_TRIGGER = 80;       // 心火达到 80 自动切入闭关炼化
  const HEAT_DRAIN_PER_SEC = 4;  // 闭关每秒炼化 4 点心火（约 20 秒炼完一波）
  const HEAT_CULT_MULT = 2.2;    // 有心火时闭关修为倍率
  const SAFE_CULT_MULT = 0.25;   // 无心火（连败撤退）安全静修兜底修为倍率
  const SAFE_INS_MULT = 0.30;    // 无心火安全静修悟道倍率
  const MAX_CONSEC_LOSSES = 3;   // 连败 3 次自动退入安全静修

  Engine.MAX_SECLUSION_BONUS = 0.15;
  Engine.HEAT_TRIGGER = HEAT_TRIGGER;
  Engine.HEAT_CULT_MULT = HEAT_CULT_MULT;
  Engine.SAFE_CULT_MULT = SAFE_CULT_MULT;

  function calcCombatInterval(rounds, state) {
    const hasSpeed = state && Engine.hasAtlas && Engine.hasAtlas(state, 'at_speed');
    const minCd = hasSpeed ? 1.9 : 2.4;
    const base = hasSpeed ? 1.3 : 1.8;
    return Math.max(minCd, Number((base + Math.max(1, rounds || 4) * 0.5).toFixed(2)));
  }
  Engine.calcCombatInterval = calcCombatInterval;

  function getHeatCultMult(state) {
    return (state && Engine.hasAtlas && Engine.hasAtlas(state, 'at_heat')) ? 2.75 : HEAT_CULT_MULT;
  }
  Engine.getHeatCultMult = getHeatCultMult;

  Engine.tryAutoSwitchZone = function (state) {
    if (!state || !state.idle || !state.player) return { switched: false, reason: 'invalid' };
    if (state.settings && state.settings.autoSwitchZone === false) return { switched: false, reason: 'disabled' };
    if (state.activeEvent || state.activeDungeon || (state.journey && state.journey.open)) return { switched: false, reason: 'busy' };
    const p = state.player;
    const idle = state.idle;
    const zones = Data.ZONES || [];
    const curIdx = zones.findIndex((z) => z.id === idle.zoneId);
    if (curIdx < 0 || curIdx >= zones.length - 1) return { switched: false, reason: 'top' };
    const curZone = zones[curIdx];
    const soften = Boolean(Engine.hasAtlas && Engine.hasAtlas(state, 'at_decay'));
    const curEff = Engine.getZoneEfficiency(p.realmIndex, curZone, soften);
    // 只要当前收益已降至 100% 或以下（即非增益期/开始衰减），就积极向上试探；
    // 打不过镇守或新区域连败 3 次会被记入 failed/blocked 并退回，待战力提升（resetIdleRetreat）后再试
    if (curEff > 1) return { switched: false, reason: 'bonus_eff' };
    if (idle.retreated) return { switched: false, reason: 'retreated' };

    const blocked = idle.autoBlockedZones || (idle.autoBlockedZones = {});
    const failed = idle.autoGuardFailed || (idle.autoGuardFailed = {});
    let bestTarget = null;
    let clearedGuardian = null;

    for (let i = curIdx + 1; i < zones.length; i++) {
      const z = zones[i];
      if (blocked[z.id]) break;
      const isOverRealm = (p.realmIndex || 0) < (z.reqRealm || 0);
      if (Engine.isZoneCleared(state, z.id)) {
        bestTarget = z;
        continue;
      }
      if (failed[z.id]) break;
      // 尚未开荒：静默执行一次叩关试炼（不损气血，允许越级挑战，单次最多尝试 1 关）
      const guardian = Engine.buildZoneGuardian(z);
      if (!guardian) break;
      const res = Engine.resolveCombat(state, null, { enemyObj: guardian, isSpar: true, silent: true, maxRounds: 32 });
      if (res.win) {
        state.flags[`cleared_${z.id}`] = true;
        const firstStones = Math.round((guardian.stones[0] + guardian.stones[1]) * 0.5);
        const firstInsight = Math.max(10, Math.round(10 + z.reqRealm * 3.5));
        p.stones += firstStones;
        p.insight = (p.insight || 0) + firstInsight;
        Engine.grantExp(state, guardian.exp);
        bestTarget = z;
        clearedGuardian = z;
        const tag = isOverRealm ? '【自动越级叩关】' : '【自动叩关】';
        Engine.addLog(
          state,
          'break',
          `${tag}自动击败【${guardian.name}】（${res.rounds}合）并推进至【${z.name}】${isOverRealm ? '（越级开荒！）' : ''}！获灵石 +${firstStones}、悟道 +${firstInsight}、修为 +${guardian.exp}。`
        );
      } else {
        failed[z.id] = Date.now();
        const tag = isOverRealm ? '【越级试探】' : '【自动叩关】';
        const reason = curEff < 1 ? `当前【${curZone.name}】收益已衰减（${Math.round(curEff * 100)}%），` : '';
        Engine.addLog(
          state,
          'combat',
          `${tag}${reason}暂未能击败【${z.name}】镇守（造伤 ${res.totalDealt}/${guardian.hp}），继续留在【${curZone.name}】历练，战力提升后将再次尝试。`
        );
      }
      break;
    }

    if (bestTarget && bestTarget.id !== curZone.id) {
      const isOverRealm = (p.realmIndex || 0) < (bestTarget.reqRealm || 0);
      idle.zoneId = bestTarget.id;
      idle.consecLosses = 0;
      idle.retreated = false;
      Engine.recalcStats(state, false);
      if (!clearedGuardian) {
        Engine.addLog(
          state,
          'system',
          `【自动推进】已自动御风前往【${bestTarget.name}】（灵气倍率 ×${bestTarget.cultMult}${isOverRealm ? ' · 越级挂机' : ''}）；若连败 ${MAX_CONSEC_LOSSES} 次将自动退回。`
        );
      }
      return { switched: true, zone: bestTarget, clearedGuardian, isOverRealm };
    }
    return { switched: false, reason: 'blocked_or_failed' };
  };

  /**
   * 每秒执行一次的循环（统一全自动心火闭环）
   * - idle.enabled === false：仅缓慢恢复精力与微弱回气（此时可自由历练）
   * - idle.enabled === true：
   *   1. hunt（自动历战）：按真实清怪回合决定节奏；每胜攒心火（+10 × 区域效率）；心火 ≥ 80 自动转 cultivate 炼化
   *   2. rest（原地调息）：血量低于 autoRestPct 或战败时快速回满至 96%
   *   3. cultivate（闭关炼化）：有心火时修为 ×2.2 + 悟道 + 破境感悟 + 顿悟 + 回满血蓝；心火归 0 自动回 hunt
   *   4. 连败 ≥ 3 次：进入安全静修（retreated = true，仅 25% 修为兜底），换装/点天赋/升功法/切区后自动重新试战
   */
  Engine.tick = function (state, dtSec) {
    const dt = Utils.clamp(Number(dtSec) || 1, 0.1, 5);
    const p = state.player;
    const c = state.computed || Engine.recalcStats(state, false);
    const idle = state.idle;
    state.lastTickAt = Date.now();
    idle.tickCounter = (idle.tickCounter || 0) + dt;
    if (Engine.ensureShopFresh) Engine.ensureShopFresh(state, false);

    // 寿元缓慢流逝（约 12 分钟 = 1 岁）
    p.age = Number((p.age + dt / 720).toFixed(4));

    // 精力自然恢复（闭关时略快）
    const isSeclusion = idle.enabled && idle.mode === 'cultivate';
    const energyRate = isSeclusion ? 0.18 : 0.12;
    if (p.energy < p.maxEnergy) {
      p.energy = Math.min(p.maxEnergy, p.energy + dt * energyRate);
    }

    // 洞府药园灵田定时产出（每 60 秒）
    const est = state.estate;
    if (est && (est.garden || 0) > 0) {
      est.gardenTimer = (est.gardenTimer || 0) + dt;
      if (est.gardenTimer >= 60) {
        est.gardenTimer -= 60;
        const herbs = (1 + Math.floor(est.garden / 4)) * (Engine.hasAtlas(state, 'at_garden') ? 2 : 1);
        Engine.addItem(state, 'mat_spirit_herb', herbs);
        const notes = [`青灵草×${herbs}`];
        if (est.garden >= 5 && Utils.chance(0.35)) { Engine.addItem(state, 'mat_beast_core', 1); notes.push('妖兽内丹×1'); }
        if (est.garden >= 10 && Utils.chance(0.25)) { Engine.addItem(state, 'mat_frost_crystal', 1); notes.push('寒髓晶×1'); }
        Engine.addLog(state, 'loot', `洞府【药园灵田】成熟，自动收获 ${notes.join('、')}。`);
      }
    }

    // 自动突破小境界（大境界仍保留手动渡劫 CG）
    if (state.settings && state.settings.autoBreakMinor && Engine.Actions) {
      const realm = Data.getRealm(p.realmIndex);
      if (!realm.isTop && !realm.isMajorBreak && p.exp >= realm.expRequired) {
        Engine.Actions.breakthrough(state);
      }
    }

    // 托管关闭：仅微弱回气
    if (!idle.enabled) {
      p.hp = Math.min(c.maxHp, p.hp + c.maxHp * 0.015 * dt);
      p.mp = Math.min(c.maxMp, p.mp + c.maxMp * 0.025 * dt);
      return;
    }

    // 若正处于未结束的事件/副本/漫行历练，暂停自动战斗与闭关
    if (state.activeEvent || state.activeDungeon || (state.journey && state.journey.open)) {
      return;
    }

    // 收益开始下降时自动切往下一级区域（每 2 秒检查一次）
    if (Math.floor(idle.tickCounter) % 2 === 0 && (!state.settings || state.settings.autoSwitchZone !== false)) {
      Engine.tryAutoSwitchZone(state);
    }

    // --- 闭关炼化 / 安全静修 ---
    if (idle.mode === 'cultivate') {
      idle.resting = false;
      const hasHeat = (p.battleHeat || 0) > 0;

      // 无心火且未处于战败撤退状态 -> 自动出发历战攒心火
      if (!hasHeat && !idle.retreated) {
        idle.mode = 'hunt';
        idle.combatCooldown = 1.6;
        Engine.addLog(state, 'cult', '历战心火炼化完毕，自动外出历战寻机！');
        return;
      }

      let cultMult = SAFE_CULT_MULT;
      let insMult = SAFE_INS_MULT;
      if (hasHeat) {
        p.battleHeat = Math.max(0, p.battleHeat - dt * HEAT_DRAIN_PER_SEC);
        cultMult = getHeatCultMult(state);
        insMult = 1;
      }

      const expRate = c.cultPerSec * cultMult;
      const insRate = c.insightPerSec * insMult;
      Engine.grantExp(state, expRate * dt);
      p.insight = Number(((p.insight || 0) + insRate * dt).toFixed(3));

      // 仅在炼化心火期间积累破境感悟（上限 +15%）
      if (hasHeat && (p.seclusionBonus || 0) < Engine.MAX_SECLUSION_BONUS) {
        p.seclusionBonus = Math.min(Engine.MAX_SECLUSION_BONUS, (p.seclusionBonus || 0) + dt * 0.0012);
      }

      // 闭关快速回血回蓝
      p.hp = Math.min(c.maxHp, p.hp + c.maxHp * 0.10 * c.regenMult * dt);
      p.mp = Math.min(c.maxMp, p.mp + c.maxMp * 0.14 * c.regenMult * dt);

      // 若本 tick 刚炼完心火，记录汇总并切回历战（若未撤退）
      if (hasHeat && p.battleHeat <= 0) {
        const gain = Math.round(expRate * (HEAT_TRIGGER / HEAT_DRAIN_PER_SEC));
        const insGain = Math.round(insRate * (HEAT_TRIGGER / HEAT_DRAIN_PER_SEC));
        const epiphanyProb = Utils.clamp(0.18 + (c.ins - 10) * 0.004, 0.15, 0.40);
        if (Utils.chance(epiphanyProb)) {
          const bonusExp = Math.round(expRate * 14);
          const bonusIns = Math.max(5, Math.round(insRate * 10));
          Engine.grantExp(state, bonusExp);
          p.insight += bonusIns;
          const focusSk = idle.focusSkillId && Data.SKILLS[idle.focusSkillId] ? Data.SKILLS[idle.focusSkillId] : null;
          const focusText = focusSk ? `参研【${focusSk.name}】忽有所感，` : '炼化心火至极处，灵光破空，';
          Engine.addLog(state, 'break', `【闭关顿悟】${focusText}额外获修为 +${bonusExp}、悟道 +${bonusIns}！`);
        } else {
          Engine.addLog(state, 'cult', `心火炼化圆满（本轮约获修为 +${gain}、悟道 +${insGain}），${idle.retreated ? '因此前受挫暂留静修。' : '重返山野历战！'}`);
        }
        if (!idle.retreated) {
          idle.mode = 'hunt';
          idle.combatCooldown = 1.8;
        }
      }
      return;
    }

    // --- 自动历战（内置残血/战败自动调息） ---
    if (idle.resting) {
      p.hp = Math.min(c.maxHp, p.hp + c.maxHp * 0.16 * c.regenMult * dt);
      p.mp = Math.min(c.maxMp, p.mp + c.maxMp * 0.22 * c.regenMult * dt);
      if (p.hp >= c.maxHp * 0.96) {
        p.hp = c.maxHp;
        p.mp = c.maxMp;
        idle.resting = false;
        if ((p.battleHeat || 0) >= HEAT_TRIGGER) {
          idle.mode = 'cultivate';
          Engine.addLog(state, 'cult', '调息完毕，心火充盈，自动转入闭关炼化！');
        } else {
          Engine.addLog(state, 'cult', '调息完毕，气血充盈，继续自动历战！');
        }
      }
      return;
    }

    if (p.hp / c.maxHp < (idle.autoRestPct || 0.30)) {
      idle.resting = true;
      Engine.addLog(state, 'cult', `气血低于 ${Math.round((idle.autoRestPct || 0.30) * 100)}%，自动原地调息疗伤。`);
      return;
    }

    idle.combatCooldown = (idle.combatCooldown || 0) - dt;
    if (idle.combatCooldown <= 0) {
      const zone = Data.getZone(idle.zoneId);
      const enemyId = Utils.pick(zone.enemies);
      const res = Engine.resolveCombat(state, enemyId, { isIdleHunt: true });
      const rounds = (res && res.rounds) || 4;
      idle.lastRounds = rounds;
      idle.combatCooldown = calcCombatInterval(rounds, state);

      if (res && res.win) {
        idle.consecLosses = 0;
        const zEff = c.zoneEff || 1;
        const heatGain = zEff >= 0.4 ? Math.max(4, Math.round(10 * zEff)) : 3;
        p.battleHeat = Math.min(100, (p.battleHeat || 0) + heatGain);
        if (p.battleHeat >= HEAT_TRIGGER) {
          idle.mode = 'cultivate';
          idle.resting = false;
          Engine.addLog(state, 'cult', `历战心火积满（${Math.round(p.battleHeat)}），自动转入闭关炼化（修为 ×${HEAT_CULT_MULT}）！`);
        }
      } else {
        idle.consecLosses = (idle.consecLosses || 0) + 1;
        if (idle.consecLosses >= MAX_CONSEC_LOSSES) {
          let fellBack = false;
          if (!state.settings || state.settings.autoSwitchZone !== false) {
            const blocked = idle.autoBlockedZones || (idle.autoBlockedZones = {});
            blocked[zone.id] = true;
            const zones = Data.ZONES || [];
            const curIdx = zones.findIndex((z) => z.id === zone.id);
            for (let i = curIdx - 1; i >= 0; i--) {
              const prevZ = zones[i];
              if (Engine.isZoneCleared(state, prevZ.id) && !blocked[prevZ.id]) {
                idle.zoneId = prevZ.id;
                idle.consecLosses = 0;
                idle.retreated = false;
                idle.resting = true;
                Engine.recalcStats(state, false);
                Engine.addLog(state, 'system', `⚠ 在【${zone.name}】连续战败 ${MAX_CONSEC_LOSSES} 次，已自动退回【${prevZ.name}】继续历练（战力提升后将重新推进）。`);
                fellBack = true;
                break;
              }
            }
          }
          if (!fellBack) {
            idle.retreated = true;
            idle.mode = 'cultivate';
            idle.resting = false;
            Engine.addLog(state, 'system', `⚠ 在【${zone.name}】连续战败 ${MAX_CONSEC_LOSSES} 次，已自动退入安全静修（仅 ${Math.round(SAFE_CULT_MULT * 100)}% 修为）。请优化 Build 或退回低一阶区域！`);
          }
        } else {
          idle.resting = true;
          Engine.addLog(state, 'cult', `历战受挫（连败 ${idle.consecLosses}/${MAX_CONSEC_LOSSES}），自动退后调息疗伤。`);
        }
      }
    }
  };

  /**
   * 离线收益结算（真实 Build 战斗采样 + 全自动心火循环比例折算）
   */
  Engine.applyOfflineProgress = function (state) {
    const now = Date.now();
    const elapsed = Math.floor((now - (state.lastTickAt || now)) / 1000);
    state.lastTickAt = now;
    if (elapsed < 60) return null;

    const sec = Math.min(MAX_OFFLINE_SEC, elapsed);
    const c = Engine.recalcStats(state, false);
    const p = state.player;
    const idle = state.idle;

    p.age = Number((p.age + sec / 720).toFixed(4));
    p.energy = Math.min(p.maxEnergy, p.energy + sec * (idle.enabled ? 0.14 : 0.12));
    p.hp = c.maxHp;
    p.mp = c.maxMp;

    // 离线药园灵田收获
    const offlineItems = {};
    if (state.estate && (state.estate.garden || 0) > 0) {
      const ticks = Math.min(240, Math.floor(sec / 60));
      const lv = state.estate.garden;
      if (ticks > 0) {
        const h = ticks * (1 + Math.floor(lv / 4)) * (Engine.hasAtlas(state, 'at_garden') ? 2 : 1);
        Engine.addItem(state, 'mat_spirit_herb', h);
        offlineItems.mat_spirit_herb = (offlineItems.mat_spirit_herb || 0) + h;
        if (lv >= 5) {
          const bc = Math.floor(ticks * 0.35);
          if (bc > 0) { Engine.addItem(state, 'mat_beast_core', bc); offlineItems.mat_beast_core = (offlineItems.mat_beast_core || 0) + bc; }
        }
        if (lv >= 10) {
          const fc = Math.floor(ticks * 0.25);
          if (fc > 0) { Engine.addItem(state, 'mat_frost_crystal', fc); offlineItems.mat_frost_crystal = (offlineItems.mat_frost_crystal || 0) + fc; }
        }
      }
    }

    if (!idle.enabled) {
      Engine.addLog(state, 'system', `你离开了 ${Utils.formatDuration(sec)}（系统托管处于关闭状态，仅恢复了精力与气血）。`);
      return null;
    }

    const zone = Data.getZone(idle.zoneId);
    const zEff = c.zoneEff || 1;
    const sampleCount = 8;
    let wins = 0;
    let totalRounds = 0;
    let sumWinExp = 0;
    let sumWinStone = 0;
    for (let i = 0; i < sampleCount; i++) {
      const eid = Utils.pick(zone.enemies);
      const e = Data.ENEMIES[eid];
      const sim = Engine.resolveCombat(state, eid, { isSpar: true, silent: true });
      totalRounds += (sim && sim.rounds) || 6;
      if (sim && sim.win) {
        wins++;
        sumWinExp += e.exp;
        sumWinStone += (e.stones[0] + e.stones[1]) * 0.5;
      }
    }

    const winRate = wins / sampleCount;
    const avgRounds = totalRounds / sampleCount;
    const itemsFound = { ...offlineItems };
    let expGain = 0;
    let stoneGain = 0;
    let insightGain = 0;
    let kills = 0;
    let retreated = false;

    if (winRate === 0) {
      retreated = true;
      idle.retreated = true;
      idle.mode = 'cultivate';
      expGain = Math.round(c.cultPerSec * SAFE_CULT_MULT * sec);
      insightGain = Math.round(c.insightPerSec * SAFE_INS_MULT * sec);
    } else {
      const heatPerWin = zEff >= 0.4 ? Math.max(4, Math.round(10 * zEff)) : 3;
      const huntInterval = calcCombatInterval(avgRounds, state) + (1 - winRate) * 6.5;
      const winsPerCycle = HEAT_TRIGGER / heatPerWin;
      const huntSecPerCycle = (winsPerCycle / winRate) * huntInterval;
      const medSecPerCycle = HEAT_TRIGGER / HEAT_DRAIN_PER_SEC;
      const cycleSec = huntSecPerCycle + medSecPerCycle;
      const cycles = sec / cycleSec;
      const offEff = Engine.hasAtlas(state, 'at_offline') ? 1.0 : 0.88;
      const hMult = getHeatCultMult(state);

      const avgExpPerWin = (sumWinExp / wins) * zEff * (1 + (c.ins - 10) * 0.008);
      const avgStonePerWin = (sumWinStone / wins) * c.stoneMult * zEff;

      kills = Math.max(1, Math.round(cycles * winsPerCycle * offEff));
      const huntExp = kills * avgExpPerWin;
      const medSec = cycles * medSecPerCycle * offEff;
      const medExp = medSec * c.cultPerSec * hMult;

      expGain = Math.round(huntExp + medExp);
      stoneGain = Math.round(kills * avgStonePerWin);
      insightGain = Math.round(medSec * c.insightPerSec);
      p.seclusionBonus = Math.min(Engine.MAX_SECLUSION_BONUS, (p.seclusionBonus || 0) + medSec * 0.0012);

      const dropRolls = Math.min(80, Math.floor(kills / 3));
      let offlineAutoSold = 0;
      let offlineAutoStones = 0;
      for (let i = 0; i < dropRolls; i++) {
        const e = Data.ENEMIES[Utils.pick(zone.enemies)];
        for (const d of e.drops || []) {
          if (Utils.chance(d.chance * c.dropMult * 0.70 * zEff)) {
            const dr = Engine.addDropItem ? Engine.addDropItem(state, d.id, 1) : null;
            if (dr) {
              offlineAutoSold += dr.autoSoldCount;
              offlineAutoStones += dr.autoSoldStones;
              if (dr.keptGear.length > 0 || dr.keptQty > 0) {
                itemsFound[d.id] = (itemsFound[d.id] || 0) + (dr.keptGear.length || dr.keptQty);
              }
            } else {
              Engine.addItem(state, d.id, 1);
              itemsFound[d.id] = (itemsFound[d.id] || 0) + 1;
            }
          }
        }
        if (Engine.rollZoneLoot) {
          const zl = Engine.rollZoneLoot(state, zone, { zoneEff: zEff, mult: 0.75, allowAutoSell: true });
          offlineAutoSold += zl.autoSoldCount;
          offlineAutoStones += zl.autoSoldStones;
          zl.gear.forEach((g) => { itemsFound[g.templateId] = (itemsFound[g.templateId] || 0) + 1; });
          zl.items.forEach((iid) => { itemsFound[iid] = (itemsFound[iid] || 0) + 1; });
        }
      }
      if (offlineAutoSold > 0) {
        stoneGain += offlineAutoStones;
        state._offlineAutoSold = { count: offlineAutoSold, stones: offlineAutoStones };
      } else {
        state._offlineAutoSold = null;
      }
      if (Array.isArray(state.tempBuffs) && state.tempBuffs.length > 0) {
        state.tempBuffs.forEach((tb) => { tb.charges = Math.max(0, (tb.charges || 0) - kills); });
        state.tempBuffs = state.tempBuffs.filter((tb) => tb.charges > 0);
        Engine.recalcStats(state, false);
      }
      state.stats.kills = (state.stats.kills || 0) + kills;
    }

    Engine.grantExp(state, expGain);
    p.stones += Math.max(0, stoneGain - ((state._offlineAutoSold && state._offlineAutoSold.stones) || 0));
    p.insight = (p.insight || 0) + insightGain;

    const autoSoldInfo = state._offlineAutoSold || null;
    delete state._offlineAutoSold;

    const report = {
      durationSec: sec,
      mode: 'auto',
      winRate: Math.round(winRate * 100),
      avgRounds: Number(avgRounds.toFixed(1)),
      retreated,
      zoneName: zone.name,
      expGain,
      stoneGain,
      insightGain,
      kills,
      zoneEff: zEff,
      autoSoldCount: autoSoldInfo ? autoSoldInfo.count : 0,
      autoSoldStones: autoSoldInfo ? autoSoldInfo.stones : 0,
      items: Object.keys(itemsFound).map((id) => ({ id, count: itemsFound[id] }))
    };
    state.offlineReport = report;
    return report;
  };
})(typeof window !== 'undefined' ? window : globalThis);
