(function (global) {
  'use strict';
  const { Data, Engine, Utils } = global.XianTu;

  Engine.Actions = {
    toggleIdle(state, forceVal) {
      const next = typeof forceVal === 'boolean' ? forceVal : !state.idle.enabled;
      if (next && (state.activeEvent || state.activeDungeon)) {
        return { ok: false, msg: '请先处理完眼前的奇遇或撤出秘境，再开启托管。' };
      }
      if (next && state.journey && state.journey.open) {
        state.journey = null;
      }
      if (state.idle.enabled === next) return { ok: true, enabled: next };
      state.idle.enabled = next;
      if (!next) {
        state.idle.resting = false;
        Engine.addLog(state, 'system', '已暂停系统托管，现在可以自由外出探险与挑战秘境。');
      } else {
        Engine.addLog(state, 'system', '已开启全自动托管（自动历战攒心火 → 满 80 转闭关炼化）。');
      }
      return { ok: true, enabled: next };
    },

    // 兼容旧调用（现已统一为全自动心火循环）
    setMode(state, mode) {
      if (mode !== 'cultivate' && mode !== 'hunt') return;
      state.idle.mode = mode;
      state.idle.resting = false;
    },

    retryIdleHunt(state) {
      state.idle.consecLosses = 0;
      state.idle.retreated = false;
      state.idle.resting = false;
      state.idle.mode = (state.player.battleHeat || 0) >= (Engine.HEAT_TRIGGER || 80) ? 'cultivate' : 'hunt';
      state.idle.combatCooldown = 1.2;
      Engine.addLog(state, 'system', '重整旗鼓，恢复自动历战！');
      return { ok: true };
    },

    setFocusSkill(state, skillId) {
      if (!skillId) {
        state.idle.focusSkillId = null;
        return;
      }
      if (Data.SKILLS[skillId] && state.skills.owned[skillId]) {
        state.idle.focusSkillId = skillId;
      }
    },

    setZone(state, zoneId) {
      const zone = Data.getZone(zoneId);
      if (!zone) return { ok: false, msg: '未知区域' };
      if (!Engine.isZoneCleared(state, zone.id)) {
        return { ok: false, msg: `需先通过【叩关试炼】击败${zone.name}镇守，方可在此挂机！` };
      }
      const zones = Data.ZONES || [];
      const curIdx = zones.findIndex((z) => z.id === state.idle.zoneId);
      const targetIdx = zones.findIndex((z) => z.id === zone.id);
      const isStepBack = curIdx >= 0 && targetIdx >= 0 && targetIdx < curIdx;
      state.idle.zoneId = zone.id;
      Engine.resetIdleRetreat(state);
      let pausedAuto = false;
      if (isStepBack && state.settings && state.settings.autoSwitchZone !== false) {
        state.settings.autoSwitchZone = false;
        pausedAuto = true;
      }
      Engine.recalcStats(state, false);
      Engine.addLog(
        state,
        'system',
        `御风${isStepBack ? '返回' : '前往'}【${zone.name}】（灵气倍率 ×${zone.cultMult}）${pausedAuto ? '。已手动切回前一级区域，暂停自动切区，重新勾选即可恢复。' : '。'}`
      );
      return { ok: true, pausedAuto };
    },

    challengeZoneGuardian(state, zoneId) {
      const zone = Data.getZone(zoneId);
      if (!zone) return { ok: false, msg: '未知区域' };
      const zones = Data.ZONES || [];
      const zIdx = zones.findIndex((z) => z.id === zone.id);
      if (zIdx > 0 && state.player.realmIndex < (zone.reqRealm || 0) && !Engine.isZoneCleared(state, zones[zIdx - 1].id)) {
        return { ok: false, msg: `需先击败上一境【${zones[zIdx - 1].name}】镇守，方可越级叩关。` };
      }
      if (Engine.isZoneCleared(state, zone.id)) {
        return Engine.Actions.setZone(state, zone.id);
      }
      const guardian = Engine.buildZoneGuardian(zone);
      if (!guardian) return { ok: false, msg: '该区域暂无镇守' };
      const res = Engine.resolveCombat(state, null, { enemyObj: guardian, isSpar: true, silent: true, maxRounds: 32 });
      const firstStones = Math.round((guardian.stones[0] + guardian.stones[1]) * 0.5);
      const firstInsight = Math.max(10, Math.round(10 + zone.reqRealm * 3.5));
      if (res.win) {
        state.flags[`cleared_${zone.id}`] = true;
        state.player.stones += firstStones;
        state.player.insight = (state.player.insight || 0) + firstInsight;
        Engine.grantExp(state, guardian.exp);
        state.idle.zoneId = zone.id;
        Engine.resetIdleRetreat(state);
        Engine.recalcStats(state, false);
        Engine.addLog(state, 'break', `【叩关成功】击败【${guardian.name}】（${res.rounds}合），成功开荒【${zone.name}】！获灵石 +${firstStones}、悟道 +${firstInsight}、修为 +${guardian.exp}。`);
      } else {
        Engine.addLog(state, 'combat', `【叩关受挫】未能击败【${guardian.name}】（共造成 ${res.totalDealt}/${guardian.hp} 伤害），请强化 Build 后再战！`);
      }
      state.lastBattleReport = {
        title: `叩关试炼 · ${zone.name}`,
        win: res.win,
        traits: guardian.traits || [],
        summary: res.win
          ? `叩关成功（${res.rounds}合）！已解锁【${zone.name}】挂机，首通获灵石 +${firstStones}、悟道 +${firstInsight}、修为 +${guardian.exp}。`
          : `未能击败【${guardian.name}】（${res.rounds}合，造成 ${res.totalDealt}/${guardian.hp} 伤害）。试炼不损真实气血，请调整星盘/装备/符文后再试！`,
        dmgStats: res.dmgStats,
        transcript: res.transcript
      };
      return { ok: true, win: res.win, zone, guardian, res };
    },

    rename(state, newName) {
      const trimmed = String(newName || '').trim().slice(0, 12);
      if (!trimmed) return { ok: false, msg: '道号不能为空' };
      state.player.name = trimmed;
      Engine.addLog(state, 'system', `改易道号为【${trimmed}】。`);
      return { ok: true };
    },

    getBreakChance(state) {
      const realm = Data.getRealm(state.player.realmIndex);
      if (realm.isTop) return 0;
      const c = state.computed || Engine.recalcStats(state, false);
      let prob = realm.breakBaseChance + (state.player.breakPity || 0) * 0.10 + (state.player.seclusionBonus || 0) + (c.breakBonus || 0);
      if (realm.isMajorBreak && realm.breakPillId && state.settings.useBreakPill && Engine.getItemCount(state, realm.breakPillId) > 0) {
        prob += 0.30;
      }
      return Utils.clamp(prob, 0.15, 0.99);
    },

    breakthrough(state) {
      const p = state.player;
      const realm = Data.getRealm(p.realmIndex);
      if (realm.isTop) return { ok: false, msg: '已臻此界巅峰，静候后续飞升篇章！' };
      const gateId = Data.getBreakGateZoneId ? Data.getBreakGateZoneId(realm) : null;
      if (gateId && !Engine.isZoneCleared(state, gateId)) {
        const gz = Data.getZone(gateId);
        return { ok: false, msg: `大境界破境前置：需先在【${gz ? gz.name : gateId}】完成叩关试炼！` };
      }
      if (p.exp < realm.expRequired) {
        return { ok: false, msg: `修为尚差 ${Math.ceil(realm.expRequired - p.exp)} 点。` };
      }

      const prob = Engine.Actions.getBreakChance(state);
      let usedPillName = '';
      if (realm.isMajorBreak && realm.breakPillId && state.settings.useBreakPill && Engine.getItemCount(state, realm.breakPillId) > 0) {
        Engine.removeItem(state, realm.breakPillId, 1);
        usedPillName = Data.ITEMS[realm.breakPillId].name;
      }

      const success = Utils.chance(prob);
      if (success) {
        p.exp = Math.max(0, p.exp - realm.expRequired);
        p.realmIndex += 1;
        p.breakPity = 0;
        p.seclusionBonus = 0;
        p.battleHeat = Math.max(0, (p.battleHeat || 0) - 40);
        state.stats.breakthroughs = (state.stats.breakthroughs || 0) + 1;
        const next = Data.getRealm(p.realmIndex);
        const tpGain = realm.isMajorBreak ? 2 : 1;
        state.talents.points = (state.talents.points || 0) + tpGain;
        Engine.resetIdleRetreat(state);
        Engine.recalcStats(state, true);
        p.energy = p.maxEnergy;
        Engine.addLog(
          state,
          'break',
          `${usedPillName ? `服下【${usedPillName}】后，` : ''}丹田轰然一震，成功突破至【${next.name}】！寿元上限增至 ${next.maxLifespan} 岁，获道果天赋点 +${tpGain}！`
        );
        if (Engine.tryAutoSwitchZone) {
          Engine.tryAutoSwitchZone(state);
        }
        if (realm.isMajorBreak) {
          const poems = {
            1: '“脱胎换骨筑道基，自此凡尘隔云泥。”',
            2: '“一粒金丹吞入腹，始知我命不由天！”',
            3: '“碎丹成婴出紫府，逍遥天地任遨游。”',
            4: '“元神化道凌九霄，抬手可摘日月星！”'
          };
          state.activeCg = {
            kind: 'breakthrough',
            kicker: '大境界渡劫成功',
            title: `晋入 · ${next.name}`,
            poem: poems[next.majorIndex] || '“大道漫漫，今朝破境！”',
            image: 'assets/img/cg_breakthrough.jpg',
            text: `天雷散尽，金莲涌现。你的寿元上限跃升至 ${next.maxLifespan} 岁，气血灵力尽数圆满，并领悟 ${tpGain} 点道果天赋！`
          };
        }
        return { ok: true, success: true, nextRealm: next };
      } else {
        const loss = Math.round(realm.expRequired * 0.25);
        p.exp = Math.max(0, p.exp - loss);
        p.breakPity = (p.breakPity || 0) + 1;
        p.seclusionBonus = 0;
        p.hp = Math.max(1, Math.round(state.computed.maxHp * 0.55));
        Engine.addLog(
          state,
          'break',
          `突破【${realm.name}】瓶颈受阻，灵气略微反噬，损修为 ${loss}。然道心更坚（下次突破成功率 +10%）。`
        );
        return { ok: true, success: false };
      }
    },

    // --- 装备实例操作 ---
    equipGear(state, uid) {
      const gear = Engine.getGear(state, uid);
      if (!gear) return { ok: false, msg: '装备不存在' };
      const tpl = Data.ITEMS[gear.templateId];
      if (!tpl) return { ok: false };
      state.equipment[tpl.slot] = uid;
      Engine.resetIdleRetreat(state);
      Engine.recalcStats(state, false);
      Engine.addLog(state, 'loot', `装备了【${Engine.getGearDisplayName(gear)}】。`);
      return { ok: true };
    },

    equipRecommendedGear(state) {
      if (!Engine.getRecommendedGear) return { ok: false, msg: '暂不支持推荐换装。' };
      const prof = Engine.analyzePlayerBuild(state);
      const rec = Engine.getRecommendedGear(state, prof);
      if (!rec.list.length) return { ok: false, msg: '当前各部位已穿戴契合度最高的装备。' };
      const names = [];
      rec.list.forEach((item) => {
        state.equipment[item.slot] = item.gear.uid;
        names.push(Engine.getGearDisplayName(item.gear));
      });
      Engine.resetIdleRetreat(state);
      Engine.recalcStats(state, false);
      Engine.addLog(state, 'loot', `【推荐换装】按【${prof.label}】更换 ${rec.list.length} 件装备：${names.join('、')}。`);
      return { ok: true, count: rec.list.length, names };
    },

    unequip(state, slot) {
      const cur = state.equipment[slot];
      if (!cur) return;
      const gear = Engine.getGear(state, cur);
      state.equipment[slot] = null;
      Engine.recalcStats(state, false);
      if (gear) Engine.addLog(state, 'loot', `卸下了【${Engine.getGearDisplayName(gear)}】。`);
    },

    toggleLockGear(state, uid) {
      const gear = Engine.getGear(state, uid);
      if (!gear) return;
      gear.locked = !gear.locked;
    },

    toggleLockAffix(state, uid, affixId) {
      const gear = Engine.getGear(state, uid);
      if (!gear || !affixId) return;
      if (gear.tempered) return;
      if (gear.innateAffixId && gear.innateAffixId === affixId) return; // 天成灵纹天然永固，不占手动锁位
      if (!gear.affixes.some((a) => a.id === affixId)) return;
      gear.lockedAffixId = gear.lockedAffixId === affixId ? null : affixId;
    },

    _trySpiritResonance(state, gear, targetAffixes) {
      const ins = (state.computed && state.computed.ins) || 10;
      const prob = Utils.clamp(0.12 + Math.max(0, ins - 10) * 0.004, 0.12, 0.24);
      if (!Utils.chance(prob)) return { triggered: false };
      let upgraded = null;
      const list = Array.isArray(targetAffixes) && targetAffixes.length ? targetAffixes : (gear.affixes || []);
      const cand = list.find((a) => (a.tier !== undefined ? a.tier : 4) > 1);
      if (cand) {
        const def = Data.getAffixDef(cand.id);
        const range = def && def.ranges && def.ranges[gear.rarity];
        if (range) {
          const [mn, mx] = range;
          const low = mn + (mx - mn) * 0.82;
          cand.value = def.pct ? Number(Utils.randFloat(low, mx).toFixed(3)) : Utils.randInt(Math.round(low), Math.round(mx));
          cand.tier = Engine.calcAffixTier(def, gear.rarity, cand.value);
          upgraded = cand;
        }
      }
      return { triggered: true, upgraded };
    },

    reforgeGear(state, uid, mode) {
      // mode: 'all' | 'prefix' | 'suffix'（保留天成灵纹 innateAffixId + 手动锁 lockedAffixId）
      const gear = Engine.getGear(state, uid);
      if (!gear) return { ok: false, msg: '装备不存在' };
      Engine.ensureGearSpirit(gear);
      if (gear.tempered) return { ok: false, msg: '该法器已经历兵解淬火彻底定型，不可再祭炼。' };
      const which = mode || 'all';
      const costs = Engine.getCraftCosts(state, gear.rarity, gear);
      const cost = which === 'all' ? costs.all : costs.half;
      const potCost = which === 'all' ? costs.potAll : costs.potHalf;
      if (gear.spiritPot < potCost) {
        return { ok: false, msg: `器韵不足（需 ${potCost}，余 ${gear.spiritPot}）。可升阶回补、淬火一搏或进器炉融合！` };
      }
      if (state.player.stones < cost) return { ok: false, msg: `祭炼需灵石 ${cost}。` };
      state.player.stones -= cost;

      const innateAf = gear.innateAffixId ? gear.affixes.find((a) => a.id === gear.innateAffixId) : null;
      const lockedAf = (gear.lockedAffixId && gear.lockedAffixId !== gear.innateAffixId)
        ? gear.affixes.find((a) => a.id === gear.lockedAffixId)
        : null;
      const pinned = [innateAf, lockedAf].filter(Boolean);
      let rolledFresh = [];

      if (which === 'all') {
        const fresh = Engine.rollAffixes(gear.rarity);
        if (pinned.length > 0) {
          const cap = Data.RARITY_AFFIX_CAPS[gear.rarity] || { maxPre: 1, maxSuf: 1 };
          const out = [...pinned];
          const usedIds = new Set(out.map((a) => a.id));
          let pre = out.filter((a) => a.slot === 'prefix').length;
          let suf = out.filter((a) => a.slot === 'suffix').length;
          for (const af of fresh) {
            if (usedIds.has(af.id)) continue;
            if (af.slot === 'prefix' && pre >= cap.maxPre) continue;
            if (af.slot === 'suffix' && suf >= cap.maxSuf) continue;
            out.push(af);
            rolledFresh.push(af);
            usedIds.add(af.id);
            if (af.slot === 'prefix') pre++; else suf++;
          }
          gear.affixes = out;
        } else {
          gear.affixes = fresh;
          rolledFresh = fresh;
        }
      } else {
        const keepSlot = which === 'prefix' ? 'suffix' : 'prefix';
        const pinnedIds = new Set(pinned.map((a) => a.id));
        const kept = (gear.affixes || []).filter((a) => a.slot === keepSlot || pinnedIds.has(a.id));
        const cap = Data.RARITY_AFFIX_CAPS[gear.rarity] || { maxPre: 1, maxSuf: 1 };
        const maxNew = which === 'prefix' ? cap.maxPre : cap.maxSuf;
        const alreadyInWhich = kept.filter((a) => a.slot === which).length;
        const oldCount = (gear.affixes || []).filter((a) => a.slot === which).length;
        const targetCount = Math.max(1, Math.min(maxNew, oldCount || 1));
        const needRoll = Math.max(0, targetCount - alreadyInWhich);
        const exclude = new Set(kept.map((a) => a.id));
        for (let i = 0; i < needRoll; i++) {
          const af = Engine.rollOneAffix(which, gear.rarity, exclude);
          if (af) rolledFresh.push(af);
        }
        gear.affixes = [...kept, ...rolledFresh];
      }

      const res = Engine.Actions._trySpiritResonance(state, gear, rolledFresh);
      if (!res.triggered) {
        gear.spiritPot = Math.max(0, gear.spiritPot - potCost);
      }
      gear.craftCount = (gear.craftCount || 0) + 1;
      const pinNote = pinned.length === 2 ? '（双锁保住天成+锁定词条）' : innateAf ? '（保留天成灵纹）' : lockedAf ? '（保留锁定词条）' : '';
      const resNote = res.triggered ? ' ✦【器灵共鸣】未损器韵' + (res.upgraded ? '且词条跃升 T1！' : '！') : `（耗器韵 ${potCost}，余 ${gear.spiritPot}）`;
      const actLabel = which === 'all' ? '重铸' : which === 'prefix' ? '洗练前缀' : '洗练后缀';
      Engine.addLog(state, res.triggered ? 'break' : 'loot', `花费 ${cost} 灵石${actLabel}【${Engine.getGearDisplayName(gear)}】${pinNote}${resNote}`);
      Engine.recalcStats(state, false);
      return { ok: true, cost, resonance: res.triggered, spiritPot: gear.spiritPot };
    },

    upgradeGearRarity(state, uid) {
      const gear = Engine.getGear(state, uid);
      if (!gear) return { ok: false, msg: '装备不存在' };
      Engine.ensureGearSpirit(gear);
      if (gear.tempered) return { ok: false, msg: '已淬火定型的法器不可再升阶。' };
      const order = Data.RARITY_ORDER || ['common', 'spirit', 'mystic', 'earth'];
      const idx = order.indexOf(gear.rarity);
      if (idx === -1 || idx >= order.length - 1) return { ok: false, msg: '该装备已达最高品质或不可升阶。' };
      const cfg = Data.UPGRADE_GEAR_COST[gear.rarity];
      if (!cfg) return { ok: false, msg: '暂无升阶配方' };
      if (state.player.stones < cfg.stones) return { ok: false, msg: `升阶需灵石 ${cfg.stones}。` };
      if (Engine.getItemCount(state, cfg.matId) < cfg.matQty) {
        return { ok: false, msg: `需【${Data.ITEMS[cfg.matId].name}】×${cfg.matQty}。` };
      }
      const nextRarity = order[idx + 1];
      state.player.stones -= cfg.stones;
      Engine.removeItem(state, cfg.matId, cfg.matQty);
      const oldRarity = gear.rarity;
      gear.rarity = nextRarity;
      // 按原区间比例平滑缩放现有词条数值到新品质区间（保留 T0 超阶！）
      gear.affixes = gear.affixes.map((af) => {
        const def = Data.getAffixDef(af.id);
        if (!def || !def.ranges[oldRarity] || !def.ranges[nextRarity]) return af;
        const [oMin, oMax] = def.ranges[oldRarity];
        const [nMin, nMax] = def.ranges[nextRarity];
        if (af.tier === 0) {
          const val = def.pct ? Number((nMax * 1.20).toFixed(3)) : Math.round(nMax * 1.20);
          return { ...af, value: val, tier: 0 };
        }
        const ratio = Utils.clamp((af.value - oMin) / Math.max(0.0001, oMax - oMin), 0.1, 1);
        const val = def.pct
          ? Number((nMin + (nMax - nMin) * ratio).toFixed(3))
          : Math.round(nMin + (nMax - nMin) * ratio);
        return { ...af, value: val, tier: Engine.calcAffixTier(def, nextRarity, val) };
      });
      // 破阶重焕灵性：提高器韵上限并回补 +12 器韵
      const [, nextMax] = Engine.SPIRIT_POT_RANGES[nextRarity] || [30, 44];
      gear.maxSpiritPot = Math.max(gear.maxSpiritPot, Math.min(nextMax, gear.maxSpiritPot + 10));
      gear.spiritPot = Math.min(gear.maxSpiritPot, gear.spiritPot + 12);
      Engine.recalcStats(state, false);
      Engine.addLog(state, 'break', `【法器升阶】【${Engine.getGearDisplayName(gear)}】晋升为【${global.XianTu.RARITY[nextRarity].name}】！词条跃升并重焕器韵 +12（当前 ${gear.spiritPot}/${gear.maxSpiritPot}）。`);
      return { ok: true, nextRarity, spiritPot: gear.spiritPot };
    },

    augmentGear(state, uid) {
      const gear = Engine.getGear(state, uid);
      if (!gear) return { ok: false, msg: '装备不存在' };
      Engine.ensureGearSpirit(gear);
      if (gear.tempered) return { ok: false, msg: '已淬火定型的法器不可再增幅。' };
      const info = Engine.getGearSlotCounts(gear);
      if (!info.hasOpenSlot) return { ok: false, msg: '该装备前/后缀槽位已满。' };
      const costs = Engine.getCraftCosts(state, gear.rarity, gear);
      if (gear.spiritPot < costs.potAug) {
        return { ok: false, msg: `增幅铭刻需器韵 ${costs.potAug}（余 ${gear.spiritPot}）。` };
      }
      if (state.player.stones < costs.augment) return { ok: false, msg: `增幅铭刻需灵石 ${costs.augment}。` };
      const canPre = info.pre < info.maxPre;
      const canSuf = info.suf < info.maxSuf;
      const pickSlot = (canPre && canSuf) ? (Utils.chance(0.5) ? 'prefix' : 'suffix') : (canPre ? 'prefix' : 'suffix');
      const exclude = new Set((gear.affixes || []).map((a) => a.id));
      const added = Engine.rollOneAffix(pickSlot, gear.rarity, exclude);
      if (!added) return { ok: false, msg: '无可用新词条。' };
      state.player.stones -= costs.augment;
      gear.affixes.push(added);
      const res = Engine.Actions._trySpiritResonance(state, gear, [added]);
      if (!res.triggered) gear.spiritPot = Math.max(0, gear.spiritPot - costs.potAug);
      gear.craftCount = (gear.craftCount || 0) + 1;
      Engine.recalcStats(state, false);
      const resNote = res.triggered ? ' ✦【器灵共鸣】未损器韵！' : `（耗器韵 ${costs.potAug}，余 ${gear.spiritPot}）`;
      Engine.addLog(state, res.triggered ? 'break' : 'loot', `花费 ${costs.augment} 灵石为【${Engine.getGearDisplayName(gear)}】增幅铭刻了一条新${pickSlot === 'prefix' ? '前缀' : '后缀'}（T${added.tier}）${resNote}`);
      return { ok: true, cost: costs.augment, added, resonance: res.triggered };
    },

    // 修仙特色：兵解淬火（每件限 1 次，不耗器韵，引天雷做终极一搏，完成后彻底定型）
    temperGear(state, uid) {
      const gear = Engine.getGear(state, uid);
      if (!gear) return { ok: false, msg: '装备不存在' };
      Engine.ensureGearSpirit(gear);
      if (gear.tempered) return { ok: false, msg: '该法器已经历兵解淬火，无法再次引雷。' };
      const cost = Engine.getCraftCosts(state, gear.rarity, gear).temper;
      if (state.player.stones < cost) return { ok: false, msg: `引雷淬火需灵石 ${cost}。` };
      state.player.stones -= cost;
      gear.tempered = true;
      gear.spiritPot = 0;

      const roll = Math.random();
      let outcomeKind = 'neutral';
      let detail = '';

      if (roll < 0.30) {
        // 大吉 · 雷劫成器：50% 诞生天劫铭文 / 50% 某条词条升华为 T0 超阶
        outcomeKind = 'jackpot';
        const nonT0 = (gear.affixes || []).filter((a) => (a.tier !== undefined ? a.tier : 4) > 0);
        if (nonT0.length > 0 && Utils.chance(0.45)) {
          const target = nonT0.slice().sort((a, b) => (a.tier !== undefined ? a.tier : 4) - (b.tier !== undefined ? b.tier : 4))[0];
          const def = Data.getAffixDef(target.id);
          const range = def && def.ranges && def.ranges[gear.rarity];
          if (range) {
            target.value = def.pct ? Number((range[1] * 1.22).toFixed(3)) : Math.round(range[1] * 1.22);
            target.tier = 0;
            detail = `词条【${def.name}】渡劫蜕变为 T0 超阶！`;
          }
        }
        if (!detail) {
          const tpl = Utils.pick(Engine.TEMPER_AFFIX_POOL);
          const [mn, mx] = tpl.ranges[gear.rarity] || tpl.ranges.spirit;
          const val = tpl.pct ? Number(Utils.randFloat(mn, mx).toFixed(3)) : Utils.randInt(mn, mx);
          gear.corruptAffix = { id: tpl.id, name: tpl.name, stat: tpl.stat, value: val };
          const pctStr = tpl.pct ? `${Math.round(val * 100)}%` : String(val);
          detail = `额外凝结天劫铭文【天劫·${tpl.name}】(+${pctStr})！`;
        }
        Engine.addLog(state, 'break', `⚡【兵解淬火·大吉】天雷淬器成灵！【${Engine.getGearDisplayName(gear)}】${detail}`);
      } else if (roll < 0.60) {
        // 吉 · 灵韵重焕：全部词条数值 +12%
        outcomeKind = 'good';
        gear.affixes = (gear.affixes || []).map((af) => {
          const def = Data.getAffixDef(af.id);
          const newVal = (def && def.pct) ? Number((af.value * 1.12).toFixed(3)) : Math.max(af.value + 1, Math.round(af.value * 1.12));
          const newTier = af.tier === 0 ? 0 : (def ? Engine.calcAffixTier(def, gear.rarity, newVal) : af.tier);
          return { ...af, value: newVal, tier: newTier };
        });
        detail = '全部词条数值跃升 +12% 并彻底定型！';
        Engine.addLog(state, 'break', `⚡【兵解淬火·吉】【${Engine.getGearDisplayName(gear)}】受雷火洗礼，${detail}`);
      } else if (roll < 0.82) {
        // 平 · 器身定型
        outcomeKind = 'neutral';
        detail = '雷火散去，法器无损亦无增，就此定型。';
        Engine.addLog(state, 'loot', `⚡【兵解淬火·平】【${Engine.getGearDisplayName(gear)}】${detail}`);
      } else {
        // 凶 · 雷火反噬：随机一条非天成词条衰减 25%
        outcomeKind = 'bad';
        const cand = (gear.affixes || []).filter((a) => a.id !== gear.innateAffixId);
        const target = Utils.pick(cand.length ? cand : (gear.affixes || []));
        if (target) {
          const def = Data.getAffixDef(target.id);
          target.value = (def && def.pct) ? Number((target.value * 0.75).toFixed(3)) : Math.max(1, Math.round(target.value * 0.75));
          target.tier = def ? Engine.calcAffixTier(def, gear.rarity, target.value) : 4;
          detail = `雷火反噬，词条【${(def && def.name) || target.stat}】灵性受损衰减 25% 并定型！`;
        } else {
          detail = '雷火反噬，法器灵性受损就此定型！';
        }
        Engine.addLog(state, 'combat', `⚡【兵解淬火·凶】【${Engine.getGearDisplayName(gear)}】${detail}`);
      }

      Engine.recalcStats(state, false);
      return { ok: true, outcomeKind, detail, cost };
    },

    sellGear(state, uid) {
      const gear = Engine.getGear(state, uid);
      if (!gear) return { ok: false };
      if (gear.locked) return { ok: false, msg: '该装备已锁定，请先解锁。' };
      if (Object.values(state.equipment).includes(uid)) {
        return { ok: false, msg: '请先卸下装备再出售。' };
      }
      const tpl = Data.ITEMS[gear.templateId];
      const gain = (tpl && tpl.sell) || 10;
      state.gearBag = state.gearBag.filter((g) => g.uid !== uid);
      state.player.stones += gain;
      Engine.addLog(state, 'loot', `售出【${Engine.getGearDisplayName(gear)}】，得灵石 +${gain}。`);
      return { ok: true, gain };
    },

    // --- 堆叠物品操作 ---
    useItem(state, itemId, silent) {
      const item = Data.ITEMS[itemId];
      if (!item || Engine.getItemCount(state, itemId) <= 0) return { ok: false, msg: '物品不足' };

      if (item.type === 'support') {
        const sup = Data.SUPPORTS[item.supportId];
        if (!sup) return { ok: false, msg: '符文残缺' };
        if (state.skills.unlockedSupports.includes(sup.id)) {
          return { ok: false, msg: `已解锁【${sup.name}】，多余符文可出售。` };
        }
        Engine.removeItem(state, itemId, 1);
        state.skills.unlockedSupports.push(sup.id);
        Engine.addLog(state, 'cult', `炼化【${item.name}】，解锁辅助符文【${sup.name}】！可在【功法】页链接到任意主动技能。`);
        return { ok: true };
      }

      if (item.type === 'book') {
        const skill = Data.SKILLS[item.skillId];
        if (!skill) return { ok: false, msg: '残卷内容残缺' };
        if (state.skills.owned[skill.id]) {
          return { ok: false, msg: `已习得【${skill.name}】，可将多余秘籍出售换取灵石。` };
        }
        Engine.removeItem(state, itemId, 1);
        state.skills.owned[skill.id] = 1;
        if (!state.skills.equipped[skill.slot]) {
          state.skills.equipped[skill.slot] = skill.id;
        }
        let activeNote = '';
        if (skill.unlocksActive && Data.ACTIVE_SKILLS[skill.unlocksActive]) {
          if (!state.skills.unlockedActives.includes(skill.unlocksActive)) {
            state.skills.unlockedActives.push(skill.unlocksActive);
          }
          const emptyIdx = state.skills.activeSlots.indexOf(null);
          if (emptyIdx !== -1 && !state.skills.activeSlots.includes(skill.unlocksActive)) {
            state.skills.activeSlots[emptyIdx] = skill.unlocksActive;
          }
          activeNote = `，同时领悟主动技【${Data.ACTIVE_SKILLS[skill.unlocksActive].name}】`;
        }
        Engine.recalcStats(state, false);
        Engine.addLog(state, 'cult', `研读【${item.name}】，成功领悟【${skill.name}】第一重${activeNote}！`);
        return { ok: true };
      }

      if (item.type === 'consumable') {
        const eff = item.effect || {};
        if (eff.breakBonus) {
          return { ok: false, msg: '破境丹无需直接服用，在左侧勾选后突破大境界时自动消耗。' };
        }
        const permCap = Engine.MAX_PERM_PILL_PER_LIFE || 20;
        if (eff.permIns && (state.stats.permInsUsed || 0) >= permCap) {
          return { ok: false, msg: `本世【悟道茶丸】已服满上限（${permCap}/${permCap}），丹毒积郁难以再吸收。` };
        }
        if (eff.permLuck && (state.stats.permLuckUsed || 0) >= permCap) {
          return { ok: false, msg: `本世【锦鲤福丹】已服满上限（${permCap}/${permCap}），丹毒积郁难以再吸收。` };
        }
        Engine.removeItem(state, itemId, 1);
        const p = state.player;
        const c = state.computed;
        const notes = [];
        if (eff.healPct) {
          const dh = Math.round(c.maxHp * eff.healPct);
          p.hp = Math.min(c.maxHp, p.hp + dh);
          p.mp = Math.min(c.maxMp, p.mp + Math.round(c.maxMp * eff.healPct));
          notes.push(`恢复气血 ${dh}`);
        }
        if (eff.exp) {
          Engine.grantExp(state, eff.exp);
          notes.push(`修为 +${eff.exp}`);
        }
        if (eff.expPct) {
          const realm = Data.getRealm(p.realmIndex);
          const gain = realm.isTop ? (eff.expPct >= 0.3 ? 28000 : 12000) : Math.max(120, Math.round(realm.expRequired * eff.expPct));
          Engine.grantExp(state, gain);
          notes.push(`修为 +${Utils.formatNum(gain)}`);
        }
        if (eff.insight) {
          p.insight = (p.insight || 0) + eff.insight;
          notes.push(`悟道 +${eff.insight}`);
        }
        if (eff.energy) {
          p.energy = Math.min(p.maxEnergy, p.energy + eff.energy);
          notes.push(`精力 +${eff.energy}`);
        }
        if (eff.permIns) {
          p.baseIns = (p.baseIns || 10) + eff.permIns;
          state.stats.permInsUsed = (state.stats.permInsUsed || 0) + 1;
          notes.push(`基础悟性 +${eff.permIns}（本世 ${state.stats.permInsUsed}/${permCap}）`);
        }
        if (eff.permLuck) {
          p.baseLuck = (p.baseLuck || 10) + eff.permLuck;
          state.stats.permLuckUsed = (state.stats.permLuckUsed || 0) + 1;
          notes.push(`基础福缘 +${eff.permLuck}（本世 ${state.stats.permLuckUsed}/${permCap}）`);
        }
        if (!silent) {
          Engine.recalcStats(state, false);
          Engine.addLog(state, 'loot', `服下【${item.name}】，${notes.join('，')}。`);
        }
        return { ok: true };
      }

      return { ok: false, msg: '该物品无法直接使用。' };
    },

    useItemBatch(state, itemId, qty) {
      const item = Data.ITEMS[itemId];
      if (!item || item.type !== 'consumable') return { ok: false, msg: '该物品不支持批量服用' };
      const have = Engine.getItemCount(state, itemId);
      const want = Math.min(have, qty === 'all' ? have : Math.max(1, Number(qty) || 1));
      if (want <= 0) return { ok: false, msg: '数量不足' };
      let used = 0;
      let lastErr = '';
      for (let i = 0; i < want; i++) {
        const r = Engine.Actions.useItem(state, itemId, true);
        if (!r || !r.ok) { lastErr = (r && r.msg) || ''; break; }
        used++;
      }
      if (used === 0) return { ok: false, msg: lastErr || '无法服用' };
      Engine.recalcStats(state, false);
      Engine.addLog(state, 'loot', `批量服下【${item.name}】×${used}${lastErr ? `（${lastErr}）` : ''}。`);
      return { ok: true, used, name: item.name, stoppedMsg: lastErr };
    },

    toggleLockItem(state, itemId) {
      if (!itemId || !Data.ITEMS[itemId]) return { ok: false };
      if (!Array.isArray(state.lockedItems)) state.lockedItems = [];
      const idx = state.lockedItems.indexOf(itemId);
      if (idx >= 0) {
        state.lockedItems.splice(idx, 1);
        return { ok: true, locked: false };
      }
      state.lockedItems.push(itemId);
      return { ok: true, locked: true };
    },

    isItemLocked(state, itemId) {
      return Boolean(state && Array.isArray(state.lockedItems) && state.lockedItems.includes(itemId));
    },

    sellDuplicateBooksAndRunes(state) {
      let count = 0;
      let total = 0;
      const toSell = [];
      (state.inventory || []).forEach((entry) => {
        const it = Data.ITEMS[entry.id];
        if (!it || entry.count <= 0) return;
        if (Engine.Actions.isItemLocked(state, it.id)) return;
        const isDup = (it.type === 'book' && state.skills.owned[it.skillId]) ||
          (it.type === 'support' && state.skills.unlockedSupports.includes(it.supportId));
        if (isDup) toSell.push({ id: it.id, qty: entry.count, sell: it.sell || 1 });
      });
      if (toSell.length === 0) return { ok: false, msg: '暂无可清理的未锁定已学秘籍或符文。' };
      toSell.forEach((x) => {
        Engine.removeItem(state, x.id, x.qty);
        count += x.qty;
        total += x.sell * x.qty;
      });
      state.player.stones += total;
      Engine.addLog(state, 'loot', `一键售出多余已学秘籍/符文共 ${count} 件，得灵石 +${total}。`);
      return { ok: true, count, total };
    },

    sellBooksByRarity(state, targetRarity, upTo) {
      const rOrder = Data.RARITY_ORDER || ['common', 'spirit', 'mystic', 'earth'];
      const rarity = targetRarity || 'common';
      const maxIdx = rOrder.indexOf(rarity);
      if (maxIdx < 0) return { ok: false, msg: '未知品阶。' };
      const keepUnlearned = !state.settings || state.settings.keepUnlearnedBooks !== false;
      const toSell = [];
      let skippedUnlearned = 0;
      let skippedLocked = 0;
      (state.inventory || []).forEach((entry) => {
        const it = Data.ITEMS[entry.id];
        if (!it || entry.count <= 0) return;
        if (it.type !== 'book' && it.type !== 'support') return;
        const rIdx = rOrder.indexOf(it.rarity || 'common');
        if (rIdx < 0) return;
        const match = upTo ? (rIdx <= maxIdx) : (it.rarity === rarity);
        if (!match) return;
        if (Engine.Actions.isItemLocked(state, it.id)) {
          skippedLocked += entry.count;
          return;
        }
        const isOwned = (it.type === 'book' && Boolean(state.skills.owned[it.skillId])) ||
          (it.type === 'support' && state.skills.unlockedSupports.includes(it.supportId));
        if (keepUnlearned && !isOwned) {
          skippedUnlearned += entry.count;
          return;
        }
        toSell.push({ id: it.id, qty: entry.count, sell: it.sell || 1 });
      });
      const rName = (global.XianTu.RARITY[rarity] && global.XianTu.RARITY[rarity].name) || rarity;
      const scopeLabel = (upTo && maxIdx > 0) ? `${rName}及以下` : rName;
      if (toSell.length === 0) {
        const hints = [];
        if (skippedLocked > 0) hints.push(`已锁 ${skippedLocked} 件`);
        if (skippedUnlearned > 0) hints.push(`未学 ${skippedUnlearned} 件`);
        const hint = hints.length ? `（跳过：${hints.join('、')}）` : '';
        return { ok: false, msg: `没有可清理的${keepUnlearned ? '已学' : ''}${scopeLabel}秘籍/符文${hint}。` };
      }
      let count = 0;
      let total = 0;
      toSell.forEach((x) => {
        Engine.removeItem(state, x.id, x.qty);
        count += x.qty;
        total += x.sell * x.qty;
      });
      state.player.stones += total;
      const skips = [];
      if (skippedUnlearned > 0) skips.push(`${skippedUnlearned} 件未学`);
      if (skippedLocked > 0) skips.push(`${skippedLocked} 件已锁`);
      const skipNote = skips.length ? `，已跳过 ${skips.join('、')}` : '';
      Engine.addLog(state, 'loot', `一键清理${scopeLabel}秘籍/符文共 ${count} 件，得灵石 +${total}${skipNote}。`);
      return { ok: true, count, total, skippedUnlearned, skippedLocked };
    },

    sellItem(state, itemId, qty) {
      const item = Data.ITEMS[itemId];
      if (!item) return { ok: false };
      if (Engine.Actions.isItemLocked(state, itemId)) return { ok: false, msg: '该物品已锁定，请先解锁再出售。' };
      const have = Engine.getItemCount(state, itemId);
      const n = Math.min(have, qty || 1);
      if (n <= 0) return { ok: false };
      Engine.removeItem(state, itemId, n);
      const gain = (item.sell || 1) * n;
      state.player.stones += gain;
      Engine.addLog(state, 'loot', `售出【${item.name}】×${n}，得灵石 +${gain}。`);
      return { ok: true, gain };
    },

    sellByRarity(state, targetRarity, upTo) {
      const rOrder = Data.RARITY_ORDER || ['common', 'spirit', 'mystic', 'earth'];
      const rarity = targetRarity || 'common';
      if (rarity === 'relic') return { ok: false, msg: '奇遇异宝不可批量出售。' };
      const maxIdx = rOrder.indexOf(rarity);
      if (maxIdx < 0) return { ok: false, msg: '未知品阶。' };
      let total = 0;
      let count = 0;
      const equippedSet = new Set(Object.values(state.equipment).filter(Boolean));
      const keepT1 = state.settings.keepT1OnSell !== false;
      const keptGear = [];
      for (const g of state.gearBag) {
        const tpl = Data.ITEMS[g.templateId];
        const gIdx = rOrder.indexOf(g.rarity);
        const matchRarity = gIdx >= 0 && (upTo ? gIdx <= maxIdx : g.rarity === rarity);
        const hasProtected = keepT1 && (Boolean(g.innateAffixId) || (g.affixes || []).some((a) => (a.tier !== undefined ? a.tier : 4) <= 1));
        const isUnique = Boolean(tpl && tpl.uniqueEffect);
        if (matchRarity && !isUnique && !g.locked && !g.tempered && !hasProtected && !equippedSet.has(g.uid)) {
          total += (tpl && tpl.sell) || 10;
          count++;
        } else {
          keptGear.push(g);
        }
      }
      state.gearBag = keptGear;

      const rName = (global.XianTu.RARITY[rarity] && global.XianTu.RARITY[rarity].name) || rarity;
      const scopeLabel = (upTo && maxIdx > 0) ? `${rName}及以下` : rName;
      if (count === 0) return { ok: false, msg: `没有可清理的未锁定${scopeLabel}装备（已保护异宝/已淬火${keepT1 ? '/T0/T1/天成' : ''}）。` };
      state.player.stones += total;
      Engine.addLog(state, 'loot', `一键清理未锁定${scopeLabel}装备共 ${count} 件，得灵石 +${total}。`);
      return { ok: true, total, count };
    },

    sellCommonJunk(state) {
      return Engine.Actions.sellByRarity(state, 'common');
    },

    buyItem(state, slotOrId) {
      if (Engine.ensureShopFresh) Engine.ensureShopFresh(state, false);
      const slots = (state.shop && Array.isArray(state.shop.items)) ? state.shop.items : [];
      let entry = null;
      if (typeof slotOrId === 'number' || /^\d+$/.test(String(slotOrId))) {
        entry = slots[Number(slotOrId)] || null;
      } else {
        entry = slots.find((x) => x && x.id === slotOrId && !x.bought) || null;
      }
      if (!entry) return { ok: false, msg: '该货位商品不存在或已刷新。' };
      if (entry.bought) return { ok: false, msg: '该货品已售罄，请等待下次坊市刷新。' };
      const item = Data.ITEMS[entry.id];
      if (!item) return { ok: false, msg: '商品不存在' };
      const reqRealm = Engine.getShopReqRealm ? Engine.getShopReqRealm(item) : 0;
      if ((state.player.realmIndex || 0) < reqRealm) {
        return { ok: false, msg: `需达到【${Data.getRealm(reqRealm).name}】方可购入此物。` };
      }
      if (item.type === 'book' && state.skills && state.skills.owned && state.skills.owned[item.skillId]) {
        return { ok: false, msg: '你已习得此功法，无需重复购买。' };
      }
      if (item.type === 'support' && state.skills && Array.isArray(state.skills.unlockedSupports) && state.skills.unlockedSupports.includes(item.supportId)) {
        return { ok: false, msg: '你已解锁此辅助符文，无需重复购买。' };
      }
      const qty = Math.max(1, Math.floor(entry.qty || 1));
      const cost = Engine.getShopPrice(state, item, qty);
      if (state.player.stones < cost) return { ok: false, msg: '灵石不足！' };
      state.player.stones -= cost;
      entry.bought = true;
      // 坊市装备为制式过渡货，仅带 1 条普通词条（无高阶/超阶）
      const added = Engine.addItem(state, item.id, qty, item.type === 'equip' ? { shopPlain: true } : undefined);
      const label = Array.isArray(added) && added[0] ? Engine.getGearDisplayName(added[0]) : `${item.name}${qty > 1 ? `×${qty}` : ''}`;
      Engine.addLog(state, 'loot', `在坊市花费 ${cost} 灵石购入【${label}】。`);
      return { ok: true, cost, label };
    },

    refreshShop(state) {
      if (Engine.ensureShopFresh) Engine.ensureShopFresh(state, false);
      const cost = Engine.getShopRefreshCost ? Engine.getShopRefreshCost(state) : 50;
      if (state.player.stones < cost) return { ok: false, msg: `灵石不足（刷新需 ${cost} 灵石）。` };
      state.player.stones -= cost;
      state.shop.manualRefreshes = (state.shop.manualRefreshes || 0) + 1;
      state.shop.items = Engine.rollShopItems(state);
      Engine.addLog(state, 'system', `花费 ${cost} 灵石打点游商，坊市货架已重新刷新！`);
      return { ok: true, cost };
    },

    // --- 功法与主动技能 ---
    equipSkill(state, skillId) {
      const skill = Data.SKILLS[skillId];
      if (!skill || !state.skills.owned[skillId]) return;
      state.skills.equipped[skill.slot] = skillId;
      if (Array.isArray(state.skills.archived)) {
        state.skills.archived = state.skills.archived.filter((id) => id !== skillId);
      }
      Engine.recalcStats(state, false);
      Engine.addLog(state, 'cult', `改运【${skill.name}】作为${global.XianTu.SKILL_SLOTS[skill.slot]}。`);
    },

    toggleArchiveSkill(state, skillId) {
      const skill = Data.SKILLS[skillId];
      if (!skill || !state.skills.owned[skillId]) return { ok: false, msg: '尚未习得此功法' };
      if (state.skills.equipped[skill.slot] === skillId) {
        return { ok: false, msg: '运转中的功法不可归藏，请先切换其他功法。' };
      }
      if (!Array.isArray(state.skills.archived)) state.skills.archived = [];
      const idx = state.skills.archived.indexOf(skillId);
      if (idx >= 0) {
        state.skills.archived.splice(idx, 1);
        return { ok: true, archived: false, skill };
      }
      state.skills.archived.push(skillId);
      return { ok: true, archived: true, skill };
    },

    getSkillUpgradeCost(state, skill, lv) {
      const exp = Math.round(skill.baseCostExp * Math.pow(1.75, lv - 1));
      const baseIns = Math.round(8 * Math.pow(1.65, lv - 1));
      const isFocus = state.idle.focusSkillId === skill.id;
      const insight = Math.max(4, Math.round(baseIns * (isFocus ? 0.85 : 1)));
      return { exp, insight, isFocus };
    },

    upgradeSkill(state, skillId) {
      const skill = Data.SKILLS[skillId];
      const lv = state.skills.owned[skillId] || 0;
      if (!skill || lv <= 0) return { ok: false, msg: '尚未习得此功法' };
      if (lv >= skill.maxLevel) return { ok: false, msg: '此功法已参悟至圆满！' };
      const cost = Engine.Actions.getSkillUpgradeCost(state, skill, lv);
      if (state.player.exp < cost.exp) return { ok: false, msg: `参悟需修为 ${cost.exp} 点。` };
      if ((state.player.insight || 0) < cost.insight) {
        return { ok: false, msg: `悟道点不足（需 ${cost.insight}，请开启【闭关修炼】获取）。` };
      }
      state.player.exp -= cost.exp;
      state.player.insight -= cost.insight;
      state.skills.owned[skillId] = lv + 1;
      if (lv + 1 >= skill.maxLevel && state.idle.focusSkillId === skillId) {
        state.idle.focusSkillId = null;
      }
      Engine.recalcStats(state, false);
      Engine.addLog(state, 'cult', `消耗修为 ${cost.exp}、悟道 ${cost.insight}，将【${skill.name}】推演至第 ${lv + 1} 重！`);
      return { ok: true };
    },

    setActiveSkill(state, slotIdx, activeId) {
      const idx = Number(slotIdx);
      if (idx < 0 || idx > 2) return;
      if (!activeId) {
        state.skills.activeSlots[idx] = null;
      } else {
        if (!state.skills.unlockedActives.includes(activeId)) return;
        // 避免重复装配同一技能，直接互换
        const prevIdx = state.skills.activeSlots.indexOf(activeId);
        if (prevIdx !== -1 && prevIdx !== idx) {
          state.skills.activeSlots[prevIdx] = state.skills.activeSlots[idx];
        }
        state.skills.activeSlots[idx] = activeId;
      }
      Engine.recalcStats(state, false);
    },

    setSupportSlot(state, skillSlotIdx, supportSlotIdx, supportId) {
      const i = Number(skillSlotIdx);
      const j = Number(supportSlotIdx);
      if (i < 0 || i > 2 || j < 0 || j > 1) return;
      if (!Array.isArray(state.skills.supportSlots[i])) state.skills.supportSlots[i] = [null, null];
      if (!supportId) {
        state.skills.supportSlots[i][j] = null;
      } else if (state.skills.unlockedSupports.includes(supportId)) {
        // 同一技能下不重复插同一枚符文
        const other = j === 0 ? 1 : 0;
        if (state.skills.supportSlots[i][other] === supportId) {
          state.skills.supportSlots[i][other] = null;
        }
        state.skills.supportSlots[i][j] = supportId;
      }
      Engine.recalcStats(state, false);
    },

    getTalentCost(nodeOrId) {
      const node = typeof nodeOrId === 'string' ? (Data.TALENT_MAP && Data.TALENT_MAP[nodeOrId]) : nodeOrId;
      if (!node || node.kind === 'start') return 0;
      if (node.kind === 'keystone') return 3;
      if (node.kind === 'notable') return 2;
      return 1;
    },

    getTalentSpentPoints(state) {
      if (!state || !state.talents) return 0;
      if (typeof state.talents.spentPoints === 'number' && !Number.isNaN(state.talents.spentPoints)) {
        return Math.max(0, Math.floor(state.talents.spentPoints));
      }
      return Math.max(0, (state.talents.unlocked || ['t_start']).length - 1);
    },

    canUnlockTalent(state, nodeId) {
      const node = Data.TALENT_MAP[nodeId];
      if (!node) return false;
      if (state.talents.unlocked.includes(nodeId)) return false;
      const cost = Engine.Actions.getTalentCost(node);
      if ((state.talents.points || 0) < cost) return false;
      const adj = Data.TALENT_ADJ[nodeId] || [];
      return adj.some((nid) => state.talents.unlocked.includes(nid));
    },

    unlockTalent(state, nodeId) {
      const node = Data.TALENT_MAP[nodeId];
      if (!node) return { ok: false, msg: '节点不存在' };
      const cost = Engine.Actions.getTalentCost(node);
      if (!Engine.Actions.canUnlockTalent(state, nodeId)) {
        return { ok: false, msg: (state.talents.points || 0) < cost ? `道果天赋点不足（需 ${cost} 点）` : '需先点亮相邻节点' };
      }
      state.talents.points -= cost;
      state.talents.spentPoints = Engine.Actions.getTalentSpentPoints(state) + cost;
      state.talents.unlocked.push(nodeId);
      Engine.resetIdleRetreat(state);
      Engine.recalcStats(state, false);
      Engine.addLog(state, 'cult', `消耗 ${cost} 点天赋，在《万象道图》中点亮【${node.name}】！`);
      return { ok: true, node, cost };
    },

    getTalentResetCost(state) {
      const spent = Engine.Actions.getTalentSpentPoints(state);
      if (spent === 0) return 0;
      if ((state.player && state.player.realmIndex || 0) < 4) return 0; // 筑基前免费洗点
      return Math.max(15, spent * 8);
    },

    resetTalents(state) {
      const extraNodes = Math.max(0, (state.talents.unlocked || ['t_start']).length - 1);
      const spent = Engine.Actions.getTalentSpentPoints(state);
      if (extraNodes === 0 && spent === 0) return { ok: false, msg: '尚未点亮任何额外天赋节点。' };
      const cost = Engine.Actions.getTalentResetCost(state);
      if (state.player.stones < cost) return { ok: false, msg: `洗点需灵石 ${cost}。` };
      state.player.stones -= cost;
      state.talents.points += spent;
      state.talents.spentPoints = 0;
      state.talents.unlocked = ['t_start'];
      Engine.recalcStats(state, false);
      Engine.addLog(state, 'system', cost === 0 ? `筑基前免费重塑道图，返还 ${spent} 点天赋点。` : `花费 ${cost} 灵石重塑道图，返还 ${spent} 点天赋点。`);
      return { ok: true, cost, refunded: spent };
    },
    // --- 炼丹、宗门、成就与 Build 预设 ---
    brewPill(state, recipeId) {
      const rec = (Data.RECIPES || []).find((r) => r.id === recipeId);
      if (!rec) return { ok: false, msg: '丹方不存在' };
      if (state.player.stones < rec.stones) return { ok: false, msg: `灵石不足（需 ${rec.stones}）。` };
      for (const m of rec.mats) {
        if (Engine.getItemCount(state, m.id) < m.count) {
          return { ok: false, msg: `【${Data.ITEMS[m.id].name}】不足（需 ${m.count}）。` };
        }
      }
      state.player.stones -= rec.stones;
      for (const m of rec.mats) Engine.removeItem(state, m.id, m.count);
      const isDouble = Utils.chance(Engine.getDoubleAlchemyChance(state));
      const qty = rec.outQty * (isDouble ? 2 : 1);
      Engine.addItem(state, rec.outId, qty);
      const name = Data.ITEMS[rec.outId].name;
      Engine.addLog(state, 'loot', `开炉炼丹成功！${isDouble ? '丹香四溢触发【双倍出丹】！' : ''}获【${name}】×${qty}。`);
      return { ok: true, qty, isDouble, name };
    },

    brewPillBatch(state, recipeId, qty) {
      const rec = (Data.RECIPES || []).find((r) => r.id === recipeId);
      if (!rec) return { ok: false, msg: '丹方不存在' };
      let maxCan = Math.floor(state.player.stones / Math.max(1, rec.stones));
      for (const m of rec.mats) {
        maxCan = Math.min(maxCan, Math.floor(Engine.getItemCount(state, m.id) / Math.max(1, m.count)));
      }
      const n = Math.min(maxCan, qty === 'all' ? maxCan : Math.max(1, Number(qty) || 1));
      if (n <= 0) return { ok: false, msg: '灵石或灵材不足，无法炼制。' };
      let totalQty = 0;
      let dblCount = 0;
      state.player.stones -= rec.stones * n;
      for (const m of rec.mats) Engine.removeItem(state, m.id, m.count * n);
      const dblChance = Engine.getDoubleAlchemyChance(state);
      for (let i = 0; i < n; i++) {
        const isDbl = Utils.chance(dblChance);
        if (isDbl) dblCount++;
        totalQty += rec.outQty * (isDbl ? 2 : 1);
      }
      Engine.addItem(state, rec.outId, totalQty);
      const name = Data.ITEMS[rec.outId].name;
      Engine.addLog(state, 'loot', `批量炼丹 ${n} 炉${dblCount > 0 ? `（触发双倍出丹 ${dblCount} 次！）` : ''}，共获【${name}】×${totalQty}。`);
      return { ok: true, times: n, totalQty, dblCount, name };
    },

    joinSect(state, sectId) {
      if (state.sect && state.sect.id) return { ok: false, msg: '你已身在宗门，请先脱离后再拜入他宗。' };
      const sect = Data.getSect(sectId);
      if (!sect) return { ok: false, msg: '宗门不存在' };
      if (state.player.realmIndex < sect.reqRealm) {
        return { ok: false, msg: `需达到【${Data.getRealm(sect.reqRealm).name}】方可拜入${sect.name}。` };
      }
      const prevCharges = (state.sect && typeof state.sect.taskCharges === 'number') ? state.sect.taskCharges : (Data.SECT_TASK_MAX || 3);
      const prevUpdated = (state.sect && Number(state.sect.taskUpdatedAt)) || Date.now();
      const prevStipend = (state.sect && Number(state.sect.lastStipendAt)) || 0;
      state.sect = { id: sect.id, contribution: 20, totalContrib: 20, rank: 0, lastStipendAt: prevStipend, taskCharges: prevCharges, taskUpdatedAt: prevUpdated };
      Engine.recalcStats(state, false);
      Engine.addLog(state, 'break', `【拜入宗门】你正式成为【${sect.name}】外门弟子，获赠见面贡献 +20！`);
      return { ok: true, sect };
    },

    leaveSect(state) {
      if (!state.sect || !state.sect.id) return { ok: false };
      const cost = 100;
      if (state.player.stones < cost) return { ok: false, msg: `脱离宗门需缴纳 100 灵石遣散费。` };
      const name = Data.getSect(state.sect.id).name;
      state.player.stones -= cost;
      if (Engine.syncSectTasks) Engine.syncSectTasks(state);
      const keepCharges = state.sect.taskCharges;
      const keepUpdated = state.sect.taskUpdatedAt;
      const keepStipend = state.sect.lastStipendAt || 0;
      state.sect = { id: null, contribution: 0, totalContrib: 0, rank: 0, lastStipendAt: keepStipend, taskCharges: keepCharges, taskUpdatedAt: keepUpdated };
      Engine.recalcStats(state, false);
      Engine.addLog(state, 'system', `你拱手辞别【${name}】，重归自由散修之身。`);
      return { ok: true };
    },

    promoteSect(state) {
      if (!state.sect || !state.sect.id) return { ok: false, msg: '尚未拜入宗门' };
      const curRank = state.sect.rank || 0;
      const next = Data.SECT_RANKS && Data.SECT_RANKS[curRank + 1];
      if (!next) return { ok: false, msg: '你已贵为宗门长老，位极人臣！' };
      const total = state.sect.totalContrib || 0;
      if (state.player.realmIndex < next.reqRealm) {
        return { ok: false, msg: `晋升【${next.name}】需达到【${Data.getRealm(next.reqRealm).name}】。` };
      }
      if (total < next.reqTotal) {
        return { ok: false, msg: `晋升【${next.name}】需累计宗门贡献 ${next.reqTotal}（当前 ${total}）。` };
      }
      state.sect.rank = next.rank;
      Engine.recalcStats(state, false);
      Engine.addLog(state, 'break', `【宗门晋升】恭喜晋升为【${Data.getSect(state.sect.id).name} · ${next.name}】！宗门加成 ×${next.bonusMult.toFixed(2)}，俸禄 ×${next.stipendMult.toFixed(2)}！`);
      return { ok: true, rank: next };
    },

    sectTask(state) {
      if (!state.sect || !state.sect.id) return { ok: false, msg: '尚未拜入宗门' };
      const tk = Engine.syncSectTasks ? Engine.syncSectTasks(state) : { charges: 1, max: 3, nextInSec: 0 };
      if (tk.charges <= 0) {
        const m = Math.floor(tk.nextInSec / 60);
        const s = tk.nextInSec % 60;
        return { ok: false, msg: `巡山令已用尽，${m > 0 ? `${m}分` : ''}${s}秒后恢复 1 枚。` };
      }
      const cost = Data.SECT_TASK_ENERGY || 12;
      if (state.player.energy < cost) return { ok: false, msg: `宗门巡山需精力 ${cost} 点。` };
      state.player.energy -= cost;
      const wasFull = state.sect.taskCharges >= tk.max;
      state.sect.taskCharges = Math.max(0, state.sect.taskCharges - 1);
      if (wasFull) state.sect.taskUpdatedAt = Date.now();

      const rank = Data.getSectRank ? Data.getSectRank(state.sect.rank) : { rank: 0 };
      const rankMult = 1 + (rank.rank || 0) * 0.25;
      const contrib = Math.round(45 * rankMult);
      const realm = Data.getRealm(state.player.realmIndex);
      const exp = Math.round(Math.max(45, realm.cultivationRate * 65));
      const stones = Math.round((state.player.realmIndex + 1) * 32 * (1 + (rank.rank || 0) * 0.15));
      state.sect.contribution += contrib;
      state.sect.totalContrib = (state.sect.totalContrib || 0) + contrib;
      Engine.grantExp(state, exp);
      state.player.stones += stones;

      let matNote = '';
      if (Utils.chance(0.25)) {
        const matId = (state.player.realmIndex || 0) >= 8 ? 'mat_beast_core' : 'mat_spirit_herb';
        if (Data.ITEMS[matId]) {
          Engine.addItem(state, matId, 1);
          matNote = `、顺手采得【${Data.ITEMS[matId].name}】×1`;
        }
      }
      Engine.addLog(state, 'event', `完成一趟【${Data.getSect(state.sect.id).name}】巡山悬赏：贡献 +${contrib}、修为 +${exp}、灵石 +${stones}${matNote}（余 ${state.sect.taskCharges}/${tk.max} 令）。`);
      return { ok: true, contrib, exp, stones };
    },

    sectStipend(state) {
      if (!state.sect || !state.sect.id) return { ok: false, msg: '尚未拜入宗门' };
      const now = Date.now();
      const cd = 60000;
      if (now - (state.sect.lastStipendAt || 0) < cd) {
        return { ok: false, msg: `俸禄尚需 ${Math.ceil((cd - (now - state.sect.lastStipendAt)) / 1000)} 秒后方可再领。` };
      }
      state.sect.lastStipendAt = now;
      const rank = Data.getSectRank ? Data.getSectRank(state.sect.rank) : { stipendMult: 1 };
      const stones = Math.round((30 + state.player.realmIndex * 28) * (rank.stipendMult || 1));
      const cGain = Math.round(15 * (rank.stipendMult || 1));
      state.sect.contribution += cGain;
      state.sect.totalContrib = (state.sect.totalContrib || 0) + cGain;
      state.player.stones += stones;
      Engine.addLog(state, 'loot', `领取宗门俸禄：灵石 +${stones}、贡献 +${cGain}。`);
      return { ok: true, stones, cGain };
    },

    buySectItem(state, entryId) {
      if (!state.sect || !state.sect.id) return { ok: false, msg: '尚未拜入宗门' };
      const manuals = Data.getSectManuals ? Data.getSectManuals(state.sect.id) : [];
      const entry = (Data.SECT_SHOP || []).find((x) => x.id === entryId) || manuals.find((x) => x.id === entryId);
      if (!entry) return { ok: false, msg: '本宗门无此可兑换物品。' };
      const curRank = state.sect.rank || 0;
      if (entry.reqRank && curRank < entry.reqRank) {
        const rName = Data.getSectRank ? Data.getSectRank(entry.reqRank).name : '更高职阶';
        return { ok: false, msg: `需晋升为【${rName}】方可兑换此传承。` };
      }
      const item = Data.ITEMS[entry.itemId];
      if (!item) return { ok: false };
      if (item.type === 'book' && state.skills && state.skills.owned && state.skills.owned[item.skillId]) {
        return { ok: false, msg: '你已习得此功法，无需重复兑换。' };
      }
      if ((item.type === 'book' || item.type === 'support') && Engine.getItemCount(state, item.id) > 0) {
        return { ok: false, msg: '行囊中已有此典籍，请先研读。' };
      }
      if (state.sect.contribution < entry.cost) return { ok: false, msg: '宗门贡献不足！' };
      state.sect.contribution -= entry.cost;
      Engine.addItem(state, entry.itemId, entry.qty || 1);
      Engine.addLog(state, 'loot', `消耗 ${entry.cost} 宗门贡献兑换【${item.name}】×${entry.qty || 1}。`);
      return { ok: true };
    },

    claimAchievement(state, achId) {
      const ach = (Data.ACHIEVEMENTS || []).find((a) => a.id === achId);
      if (!ach) return { ok: false };
      if (state.achievements.claimed.includes(ach.id)) return { ok: false, msg: '已领取过该奖励' };
      if (!ach.check(state)) return { ok: false, msg: '尚未达成条件' };
      state.achievements.claimed.push(ach.id);
      const r = ach.reward || {};
      if (r.stones) state.player.stones += r.stones;
      if (r.insight) state.player.insight = (state.player.insight || 0) + r.insight;
      if (r.talentPoints) state.talents.points = (state.talents.points || 0) + r.talentPoints;
      Engine.addLog(state, 'break', `【达成成就】领取《${ach.name}》奖励！`);
      return { ok: true, ach };
    },

    saveSkillPreset(state, idx) {
      const i = Number(idx);
      if (i < 0 || i > 2) return;
      state.skillPresets[i] = {
        activeSlots: state.skills.activeSlots.slice(),
        supportSlots: Utils.deepClone(state.skills.supportSlots),
        skillConditions: Array.isArray(state.skills.skillConditions) ? state.skills.skillConditions.slice() : ['always', 'always', 'always']
      };
    },

    loadSkillPreset(state, idx) {
      const i = Number(idx);
      const preset = state.skillPresets && state.skillPresets[i];
      if (!preset) return { ok: false, msg: `方案 ${i + 1} 尚未保存。` };
      state.skills.activeSlots = [0, 1, 2].map((k) =>
        (preset.activeSlots[k] && state.skills.unlockedActives.includes(preset.activeSlots[k])) ? preset.activeSlots[k] : null
      );
      state.skills.supportSlots = [0, 1, 2].map((k) => {
        const pair = Array.isArray(preset.supportSlots && preset.supportSlots[k]) ? preset.supportSlots[k] : [null, null];
        return [0, 1].map((j) => (pair[j] && state.skills.unlockedSupports.includes(pair[j]) ? pair[j] : null));
      });
      if (Array.isArray(preset.skillConditions)) {
        state.skills.skillConditions = [0, 1, 2].map((k) => preset.skillConditions[k] || 'always');
      }
      Engine.resetIdleRetreat(state);
      Engine.recalcStats(state, false);
      return { ok: true };
    },

    setSkillCondition(state, slotIdx, condId) {
      const i = Number(slotIdx);
      if (i < 0 || i > 2) return;
      if (!Array.isArray(state.skills.skillConditions)) state.skills.skillConditions = ['always', 'always', 'always'];
      const valid = (Data.SKILL_CONDITIONS || []).some((c) => c.id === condId);
      state.skills.skillConditions[i] = valid ? condId : 'always';
      Engine.resetIdleRetreat(state);
    },

    divineGear(state, uid) {
      const gear = Engine.getGear(state, uid);
      if (!gear || !gear.affixes || gear.affixes.length === 0) return { ok: false, msg: '该装备无词条可祝福。' };
      Engine.ensureGearSpirit(gear);
      if (gear.tempered) return { ok: false, msg: '已淬火定型的法器不可再祝福。' };
      const potCost = Engine.CRAFT_POT_COST.divine;
      if (gear.spiritPot < potCost) return { ok: false, msg: `造化祝福需器韵 ${potCost}（余 ${gear.spiritPot}）。` };
      if (Engine.getItemCount(state, 'mat_divine_jade') <= 0) {
        return { ok: false, msg: '需消耗 1 枚【造化玉】（镇妖塔/词缀秘境/坊市/宗门可得）。' };
      }
      Engine.removeItem(state, 'mat_divine_jade', 1);
      gear.affixes = gear.affixes.map((af) => {
        if (af.tier === 0) return af; // T0 超阶词条不降级
        const def = Data.getAffixDef(af.id);
        if (!def || !def.ranges[gear.rarity]) return af;
        const [min, max] = def.ranges[gear.rarity];
        const low = min + (max - min) * 0.35; // 造化玉保底前 65% 区间，更易出 T1/T2
        const val = def.pct
          ? Number(Utils.randFloat(low, max).toFixed(3))
          : Utils.randInt(Math.round(low), Math.round(max));
        return { ...af, value: val, tier: Engine.calcAffixTier(def, gear.rarity, val) };
      });
      const res = Engine.Actions._trySpiritResonance(state, gear, gear.affixes);
      if (!res.triggered) gear.spiritPot = Math.max(0, gear.spiritPot - potCost);
      gear.craftCount = (gear.craftCount || 0) + 1;
      Engine.recalcStats(state, false);
      const resNote = res.triggered ? ' ✦【器灵共鸣】未损器韵！' : `（耗器韵 ${potCost}，余 ${gear.spiritPot}）`;
      Engine.addLog(state, 'break', `【造化祝福】以造化玉重塑【${Engine.getGearDisplayName(gear)}】词条数值与 T 阶${resNote}`);
      return { ok: true, resonance: res.triggered };
    },

    chooseFate(state, fateId) {
      if (!state.fate || state.fate.id) return { ok: false, msg: '本世命格已定（轮回重修可重新择定）。' };
      const f = Data.getFate(fateId);
      if (!f) return { ok: false, msg: '命格不存在' };
      state.fate.id = f.id;
      state.fate.choices = [];
      Engine.recalcStats(state, true);
      Engine.addLog(state, 'break', `【先天命格】本世择定命格【${f.name}】：${f.desc}`);
      return { ok: true, fate: f };
    },

    rerollFate(state) {
      if (!state.fate || state.fate.id) return { ok: false };
      if (state.fate.rerolled) {
        const cost = 40;
        if (state.player.stones < cost) return { ok: false, msg: `逆天改命需灵石 ${cost}。` };
        state.player.stones -= cost;
      } else {
        state.fate.rerolled = true;
      }
      state.fate.choices = Engine.rollFateChoices();
      return { ok: true };
    },

    upgradeEstate(state, bId) {
      const b = (Data.ESTATE_BUILDINGS || []).find((x) => x.id === bId);
      if (!b) return { ok: false };
      if (!state.estate) state.estate = { gather: 0, cushion: 0, garden: 0, gardenTimer: 0 };
      const lv = state.estate[bId] || 0;
      if (lv >= b.maxLevel) return { ok: false, msg: `【${b.name}】已达最高等级！` };
      const cost = Engine.getEstateUpgradeCost(bId, lv);
      if (state.player.stones < cost) return { ok: false, msg: `升级需灵石 ${cost}。` };
      state.player.stones -= cost;
      state.estate[bId] = lv + 1;
      Engine.recalcStats(state, false);
      Engine.addLog(state, 'cult', `消耗 ${cost} 灵石，将洞府【${b.name}】升至 ${lv + 1} 级！`);
      return { ok: true, level: lv + 1, name: b.name };
    },

    challengeTower(state) {
      if (!state.tower) state.tower = { floor: 1, bestFloor: 0 };
      const floor = state.tower.floor || 1;
      const foe = Engine.buildTowerEnemy(floor);
      const res = Engine.resolveCombat(state, null, { enemyObj: foe, isSpar: true, silent: true, maxRounds: 28 });
      const rewardNotes = [];
      if (res.win) {
        state.tower.floor = floor + 1;
        state.tower.bestFloor = Math.max(state.tower.bestFloor || 0, floor);
        const realmIdx = Math.min(19, Math.floor((floor - 1) / 5));
        const atMult = (foe.isBoss && Engine.hasAtlas(state, 'at_dungeon')) ? 1.35 : 1;
        const stones = Math.round((20 + floor * 14) * (foe.isBoss ? 2.4 : 1) * atMult);
        const insight = Math.round((4 + floor * 0.9) * (foe.isBoss ? 2 : 1));
        const exp = Math.round(Data.getRealm(realmIdx).cultivationRate * 28 * (foe.isBoss ? 2.5 : 1) * atMult);
        state.player.stones += stones;
        state.player.insight = (state.player.insight || 0) + insight;
        Engine.grantExp(state, exp);
        rewardNotes.push(`灵石 +${stones}`, `悟道 +${insight}`, `修为 +${exp}`);
        if (foe.isBoss) {
          Engine.addItem(state, 'mat_divine_jade', 1);
          const eqId = Engine.pickRandomEquipTemplate(realmIdx);
          const eqDrop = Engine.addDropItem ? Engine.addDropItem(state, eqId, 1) : null;
          const isTpMilestone = (floor === 30 || floor === 60 || floor === 100);
          const tpFlag = `tower_tp_${floor}`;
          if (isTpMilestone && !state.flags[tpFlag]) {
            state.flags[tpFlag] = true;
            state.talents.points = (state.talents.points || 0) + 1;
            rewardNotes.push('天赋点 +1（首通）');
          }
          if (floor <= 100) {
            const gotAt = Engine.grantAtlasPoint(state, `tower_at_${floor}`, 1, `首通镇妖塔第 ${floor} 层妖王`);
            if (gotAt > 0) rewardNotes.push('图谱点 +1');
          }
          rewardNotes.push('【造化玉】×1');
          if (eqDrop) {
            eqDrop.keptGear.forEach((g) => rewardNotes.push(`【${Engine.getGearDisplayName(g)}】`));
            if (eqDrop.autoSoldCount > 0) rewardNotes.push(`自动售出+${eqDrop.autoSoldStones}灵石`);
          }
          const mrFlag = `tower_mr_${floor}`;
          if (!state.flags[mrFlag] && Engine.Actions._grantManualOrRune) {
            state.flags[mrFlag] = true;
            const maxR = floor >= 70 ? 'earth' : floor >= 30 ? 'mystic' : 'spirit';
            const mr = Engine.Actions._grantManualOrRune(state, { kind: 'any', maxRarity: maxR, preferUnowned: true });
            if (mr) rewardNotes.push(mr.text);
          }
        }
        Engine.addLog(state, foe.isBoss ? 'break' : 'combat', `【镇妖塔】成功攻克第 ${floor} 层！获 ${rewardNotes.join('、')}。`);
      } else {
        Engine.addLog(state, 'combat', `【镇妖塔】挑战第 ${floor} 层（${foe.name}）惜败，可继续调整 Build 或提升境界。`);
      }
      state.lastBattleReport = {
        title: `镇妖塔 · 第 ${floor} 层`,
        win: res.win,
        summary: res.win ? `通关成功（${res.rounds}合）！获 ${rewardNotes.join('、')}` : `挑战惜败（${res.rounds}合），共造成 ${res.totalDealt} 伤害。`,
        dmgStats: res.dmgStats,
        transcript: res.transcript
      };
      return { ok: true, win: res.win, floor };
    },

    testDummy(state) {
      const realm = Data.getRealm(state.player.realmIndex);
      const dummy = {
        name: `演武木桩（${realm.name}）`,
        hp: Math.round(realm.baseStats.maxHp * 18),
        atk: Math.max(4, Math.round(realm.baseStats.atk * 0.35)),
        def: Math.round(realm.baseStats.def * 0.75),
        spd: realm.baseStats.spd,
        exp: 0
      };
      const res = Engine.resolveCombat(state, null, { enemyObj: dummy, isSpar: true, isDummy: true, silent: true, maxRounds: 10 });
      const dps = Math.round(res.totalDealt / Math.max(1, res.rounds));
      state.lastBattleReport = {
        title: `演武试炼 · ${res.rounds} 回合`,
        win: true,
        summary: `总伤害：${res.totalDealt} ｜ 场均每回合：${dps} 伤害（0 消耗、不损真实气血）`,
        dmgStats: res.dmgStats,
        transcript: res.transcript
      };
      return { ok: true, totalDealt: res.totalDealt, dps, rounds: res.rounds };
    },

        // --- 深度系统：本命道统升华、异界图谱、灵葫芦、装备融合、本命器、天劫 ---
    chooseAscendancy(state, ascId) {
      if ((state.player.realmIndex || 0) < 4) return { ok: false, msg: '需达到【筑基初期】方可择定本命道统。' };
      const asc = Data.getAscendancy && Data.getAscendancy(ascId);
      if (!asc) return { ok: false, msg: '道统不存在' };
      if (!state.ascendancy) state.ascendancy = { id: null, unlocked: [], trialsCleared: [] };
      if (state.ascendancy.id && state.ascendancy.id !== ascId) {
        if (state.player.stones < 180) return { ok: false, msg: '改换本命道统需 180 灵石。' };
        state.player.stones -= 180;
        state.ascendancy.unlocked = [];
      }
      state.ascendancy.id = ascId;
      Engine.resetIdleRetreat(state);
      Engine.recalcStats(state, false);
      Engine.addLog(state, 'break', `【本命道统】择定【${asc.name}】！通过问心试炼可点亮升华节点。`);
      return { ok: true, asc };
    },

    challengeAscTrial(state, trialIdx) {
      const idx = Number(trialIdx);
      const t = (Data.ASCENDANCY_TRIALS || []).find((x) => x.idx === idx);
      if (!t) return { ok: false, msg: '试炼不存在' };
      if ((state.player.realmIndex || 0) < t.reqRealm) {
        return { ok: false, msg: `需达到【${Data.getRealm(t.reqRealm).name}】方可挑战。` };
      }
      if (!state.ascendancy) state.ascendancy = { id: null, unlocked: [], trialsCleared: [] };
      if (state.ascendancy.trialsCleared.includes(idx)) return { ok: false, msg: '已通过该问心试炼。' };
      const r = Data.getRealm(t.reqRealm);
      const tScale = [1.0, 1.45, 2.0, 2.7, 3.4][r.majorIndex] || 1;
      const foe = {
        name: `【心魔试炼】${t.name}`,
        hp: Math.round(r.baseStats.maxHp * 2.1 * t.mult * tScale),
        atk: Math.round(r.baseStats.atk * 1.22 * t.mult * tScale),
        def: Math.round(r.baseStats.def * 1.15 * t.mult * tScale),
        spd: Math.round(r.baseStats.spd * 1.05),
        exp: 0,
        isBoss: true,
        traits: t.traits.slice()
      };
      const res = Engine.resolveCombat(state, null, { enemyObj: foe, isSpar: true, silent: true, maxRounds: 34 });
      if (res.win) {
        state.ascendancy.trialsCleared.push(idx);
        Engine.addLog(state, 'break', `【问心成功】击败【${t.name}】，获得 1 点本命道统升华点（共 ${state.ascendancy.trialsCleared.length}/4）！`);
      } else {
        Engine.addLog(state, 'combat', `【问心受挫】未能通过【${t.name}】，试炼不损气血，请调整 Build 后再试！`);
      }
      state.lastBattleReport = {
        title: `问心试炼 · ${t.name}`,
        win: res.win,
        traits: t.traits || [],
        summary: res.win ? `试炼通关（${res.rounds}合）！获得 1 点本命道统升华点。` : `挑战惜败（${res.rounds}合，造成 ${res.totalDealt}/${foe.hp} 伤害）。`,
        dmgStats: res.dmgStats,
        transcript: res.transcript
      };
      return { ok: true, win: res.win, trial: t };
    },

    unlockAscNode(state, nodeId) {
      if (!state.ascendancy || !state.ascendancy.id) return { ok: false, msg: '请先择定本命道统。' };
      const node = Data.getAscNode && Data.getAscNode(state.ascendancy.id, nodeId);
      if (!node) return { ok: false, msg: '节点不存在' };
      if (state.ascendancy.unlocked.includes(nodeId)) return { ok: false, msg: '已点亮该节点' };
      const avail = (state.ascendancy.trialsCleared || []).length - (state.ascendancy.unlocked || []).length;
      if (avail <= 0) return { ok: false, msg: '升华点不足，请先通过下一阶【问心试炼】。' };
      state.ascendancy.unlocked.push(nodeId);
      Engine.resetIdleRetreat(state);
      Engine.recalcStats(state, false);
      Engine.addLog(state, 'break', `【道统升华】觉醒【${node.name}】：${node.desc}`);
      return { ok: true, node };
    },

    resetAscNodes(state) {
      if (!state.ascendancy || !(state.ascendancy.unlocked || []).length) return { ok: false, msg: '尚未点亮升华节点。' };
      if (state.player.stones < 120) return { ok: false, msg: '洗点需 120 灵石。' };
      state.player.stones -= 120;
      const n = state.ascendancy.unlocked.length;
      state.ascendancy.unlocked = [];
      Engine.resetIdleRetreat(state);
      Engine.recalcStats(state, false);
      return { ok: true, refunded: n };
    },

    unlockAtlasNode(state, nodeId) {
      const node = (Data.ATLAS_NODES || []).find((x) => x.id === nodeId);
      if (!node) return { ok: false };
      if (!state.atlas) state.atlas = { points: 0, earned: 0, unlocked: [], sources: {} };
      if (state.atlas.unlocked.includes(nodeId)) return { ok: false, msg: '已点亮' };
      if ((state.atlas.points || 0) < node.cost) return { ok: false, msg: `需 ${node.cost} 点图谱点。` };
      state.atlas.points -= node.cost;
      state.atlas.unlocked.push(nodeId);
      Engine.recalcStats(state, false);
      Engine.addLog(state, 'break', `【异界图谱】激活【${node.name}】：${node.desc}`);
      return { ok: true, node };
    },

    resetAtlas(state) {
      if (!state.atlas || !(state.atlas.unlocked || []).length) return { ok: false, msg: '尚未点亮图谱节点。' };
      if (state.player.stones < 100) return { ok: false, msg: '重置图谱需 100 灵石。' };
      state.player.stones -= 100;
      state.atlas.unlocked = [];
      state.atlas.points = state.atlas.earned || 0;
      Engine.recalcStats(state, false);
      return { ok: true };
    },

    buyFlask(state, flaskId) {
      const fl = Data.getFlask && Data.getFlask(flaskId);
      if (!fl) return { ok: false };
      if (!state.flasks) state.flasks = { unlocked: ['flask_heal'], equipped: ['flask_heal', null], charges: { flask_heal: 100 } };
      if (state.flasks.unlocked.includes(flaskId)) return { ok: false, msg: '已拥有该灵葫芦' };
      if (state.player.stones < fl.price) return { ok: false, msg: `需灵石 ${fl.price}。` };
      state.player.stones -= fl.price;
      state.flasks.unlocked.push(flaskId);
      state.flasks.charges[flaskId] = 100;
      Engine.addLog(state, 'loot', `购入随身灵葫芦【${fl.name}】（满充能）。`);
      return { ok: true, flask: fl };
    },

    equipFlask(state, slotIdx, flaskId) {
      const i = Number(slotIdx);
      if (i !== 0 && i !== 1) return { ok: false };
      if (!state.flasks) state.flasks = { unlocked: ['flask_heal'], equipped: ['flask_heal', null], charges: { flask_heal: 100 } };
      if (!flaskId) {
        state.flasks.equipped[i] = null;
        return { ok: true };
      }
      if (!state.flasks.unlocked.includes(flaskId)) return { ok: false, msg: '尚未拥有该灵葫芦' };
      const other = i === 0 ? 1 : 0;
      if (state.flasks.equipped[other] === flaskId) state.flasks.equipped[other] = null;
      state.flasks.equipped[i] = flaskId;
      if (typeof state.flasks.charges[flaskId] !== 'number') state.flasks.charges[flaskId] = 100;
      Engine.resetIdleRetreat(state);
      return { ok: true };
    },

    recombineGear(state, uidA, uidB) {
      if (!uidA || !uidB || uidA === uidB) return { ok: false, msg: '请选择两件不同的装备。' };
      const eqSet = new Set(Object.values(state.equipment || {}).filter(Boolean));
      if (eqSet.has(uidA) || eqSet.has(uidB)) return { ok: false, msg: '请先卸下装备再进行融合。' };
      const gA = Engine.getGear(state, uidA);
      const gB = Engine.getGear(state, uidB);
      if (!gA || !gB) return { ok: false, msg: '装备不存在' };
      if (gA.locked || gB.locked) return { ok: false, msg: '请先解锁待融合的装备（词条锁不受影响）。' };
      if (gA.tempered || gB.tempered) return { ok: false, msg: '已淬火定型的法器不可再参与器炉融合。' };
      Engine.ensureGearSpirit(gA);
      Engine.ensureGearSpirit(gB);
      const tA = Data.ITEMS[gA.templateId];
      const tB = Data.ITEMS[gB.templateId];
      if (!tA || !tB || tA.slot !== tB.slot) return { ok: false, msg: '只能融合相同部位的装备。' };
      if (tA.uniqueEffect || tB.uniqueEffect) return { ok: false, msg: '奇遇异宝不可参与融合。' };
      const costMap = { common: 180, spirit: 600, mystic: 1800, earth: 5500 };
      const cost = costMap[gA.rarity] || 240;
      if (state.player.stones < cost) return { ok: false, msg: `融合需灵石 ${cost}。` };
      state.player.stones -= cost;

      const cap = Data.RARITY_AFFIX_CAPS[gA.rarity] || { maxPre: 1, maxSuf: 1 };
      const keep = [];
      const usedIds = new Set();
      let pre = 0; let suf = 0;
      const tryAdd = (af) => {
        if (!af || usedIds.has(af.id)) return false;
        if (af.slot === 'prefix' && pre >= cap.maxPre) return false;
        if (af.slot === 'suffix' && suf >= cap.maxSuf) return false;
        const copy = { ...af };
        const def = Data.getAffixDef(copy.id);
        if (copy.tier !== 0 && def && def.ranges && def.ranges[gA.rarity]) {
          const [mn, mx] = def.ranges[gA.rarity];
          copy.value = Utils.clamp(copy.value, mn, mx);
          copy.tier = Engine.calcAffixTier(def, gA.rarity, copy.value);
        }
        keep.push(copy);
        usedIds.add(copy.id);
        if (copy.slot === 'prefix') pre++; else suf++;
        return true;
      };
      // 优先继承天成灵纹与双方各自锁定的词条！
      let inheritedInnate = null;
      const inA = gA.innateAffixId ? (gA.affixes || []).find((a) => a.id === gA.innateAffixId) : null;
      const inB = gB.innateAffixId ? (gB.affixes || []).find((a) => a.id === gB.innateAffixId) : null;
      if (inA && tryAdd(inA)) inheritedInnate = inA.id;
      else if (inB && tryAdd(inB)) inheritedInnate = inB.id;
      if (gA.lockedAffixId) tryAdd((gA.affixes || []).find((a) => a.id === gA.lockedAffixId));
      if (gB.lockedAffixId) tryAdd((gB.affixes || []).find((a) => a.id === gB.lockedAffixId));
      // 其余词条从两件剩余池中随机抽取填充
      const pool = [...(gA.affixes || []), ...(gB.affixes || [])].sort(() => Math.random() - 0.5);
      const targetTotal = Math.min(cap.maxPre + cap.maxSuf, Math.max(gA.affixes.length, gB.affixes.length));
      for (const af of pool) {
        if (keep.length >= targetTotal) break;
        tryAdd(af);
      }
      gA.affixes = keep;
      gA.innateAffixId = inheritedInnate;
      const nonInnate = keep.find((a) => a.id !== inheritedInnate);
      gA.lockedAffixId = nonInnate ? nonInnate.id : null;
      // 融合重塑器韵：保留较高余韵并微幅回补，归零递增计数
      gA.maxSpiritPot = Math.max(gA.maxSpiritPot, gB.maxSpiritPot);
      gA.spiritPot = Math.min(gA.maxSpiritPot, Math.max(gA.spiritPot, gB.spiritPot, 10) + 8);
      gA.craftCount = 0;
      state.gearBag = state.gearBag.filter((x) => x.uid !== uidB);
      if (state.heirloomUid === uidB) state.heirloomUid = null;
      state.stats.fuses = (state.stats.fuses || 0) + 1;
      Engine.addLog(state, 'break', `【器炉融合】消耗 ${cost} 灵石与副胚，融成【${Engine.getGearDisplayName(gA)}】（共 ${keep.length} 条词条，器韵 ${gA.spiritPot}/${gA.maxSpiritPot}）！`);
      return { ok: true, gear: gA, cost };
    },

    setHeirloom(state, uid) {
      if (!uid) { state.heirloomUid = null; return { ok: true }; }
      const g = Engine.getGear(state, uid);
      if (!g) return { ok: false, msg: '装备不存在' };
      if (state.heirloomUid === uid) {
        state.heirloomUid = null;
        return { ok: true, cleared: true };
      }
      state.heirloomUid = uid;
      g.locked = true;
      Engine.addLog(state, 'break', `【本命器】已绑定【${Engine.getGearDisplayName(g)}】！飞升轮回时将随你带入下世（随大境界解封威力）。`);
      return { ok: true, gear: g };
    },

    setTribulation(state, lv) {
      const unlocked = ((state.meta && state.meta.ascensions) || 0) >= 1 || (state.player.realmIndex || 0) >= 16;
      if (!unlocked) return { ok: false, msg: '需达到【化神初期】或完成 1 次轮回方可开启天劫压制。' };
      state.tribulation = Math.max(0, Math.min(Data.TRIBULATION_MAX || 5, Math.floor(Number(lv) || 0)));
      Engine.resetIdleRetreat(state);
      Engine.recalcStats(state, false);
      Engine.addLog(state, 'system', state.tribulation > 0 ? `已开启【天劫压制 · ${state.tribulation} 阶】！怪物大幅增强，掉宝与造化玉收益跃升。` : '已关闭天劫压制，恢复常规难度。');
      return { ok: true, level: state.tribulation };
    },

    // --- 功法秘籍与辅助符文发放（事件、秘境副本、镇妖塔主渠道；优先不重复） ---
    _grantManualOrRune(state, opts) {
      const options = opts || {};
      const kind = options.kind || 'any'; // 'book' | 'rune' | 'any'
      const preferUnowned = options.preferUnowned !== false;
      const rOrder = ['common', 'spirit', 'mystic', 'earth'];
      const rIdx = (state && state.player && state.player.realmIndex) || 0;
      const defaultMaxR = rIdx >= 14 ? 'earth' : rIdx >= 8 ? 'mystic' : rIdx >= 2 ? 'spirit' : 'common';
      const maxRarity = options.maxRarity || defaultMaxR;
      const maxIdx = Math.max(0, rOrder.indexOf(maxRarity));

      const sourceList = Array.isArray(options.pool)
        ? options.pool.map((id) => Data.ITEMS[id]).filter(Boolean)
        : Data.ITEM_LIST;

      const isOwned = (it) => {
        if (it.type === 'book') return Boolean(state.skills && state.skills.owned && state.skills.owned[it.skillId]);
        if (it.type === 'support') return Boolean(state.skills && Array.isArray(state.skills.unlockedSupports) && state.skills.unlockedSupports.includes(it.supportId));
        return false;
      };

      const wantTypes = kind === 'book' ? ['book'] : kind === 'rune' ? ['support'] : ['book', 'support'];
      let cands = sourceList.filter((it) => {
        if (!wantTypes.includes(it.type)) return false;
        const idx = rOrder.indexOf(it.rarity || 'common');
        if (!Array.isArray(options.pool) && idx > maxIdx) return false;
        return true;
      });
      if (preferUnowned) {
        cands = cands.filter((it) => !isOwned(it));
      }
      if (cands.length === 0) {
        const insBonus = Math.max(15, 15 + rIdx * 2);
        const stBonus = Math.max(45, (rIdx + 1) * 30);
        state.player.insight = (state.player.insight || 0) + insBonus;
        state.player.stones += stBonus;
        return { fallback: true, text: `残卷已通，化作悟道 +${insBonus}、灵石 +${stBonus}` };
      }
      const prof = Engine.analyzePlayerBuild ? Engine.analyzePlayerBuild(state) : null;
      const coreSet = prof ? new Set(prof.coreStats || []) : null;
      const matchesBuild = (it) => {
        if (!coreSet || !it) return false;
        if (it.type === 'book' && Data.SKILLS && Data.SKILLS[it.skillId]) {
          const sk = Data.SKILLS[it.skillId];
          if (sk.bonusPerLevel && Object.keys(sk.bonusPerLevel).some((k) => sk.bonusPerLevel[k] > 0 && coreSet.has(k))) return true;
          const act = sk.unlocksActive && Data.ACTIVE_SKILLS && Data.ACTIVE_SKILLS[sk.unlocksActive];
          const tags = (act && act.tags) || [];
          if (tags.includes('剧毒') && (coreSet.has('poisonMult') || coreSet.has('poisonChance') || coreSet.has('dotMult'))) return true;
          if (tags.includes('雷霆') && (coreSet.has('thunderMult') || coreSet.has('shockChance'))) return true;
          if (tags.includes('火焰') && (coreSet.has('burnMult') || coreSet.has('burnChance'))) return true;
          if (tags.includes('寒冰') && (coreSet.has('iceMult') || coreSet.has('chillChance'))) return true;
          if (tags.includes('斩击') && coreSet.has('swordMult')) return true;
          if ((tags.includes('体魄') || tags.includes('护盾')) && (coreSet.has('def') || coreSet.has('shieldGain') || coreSet.has('dmgReduce'))) return true;
        }
        return false;
      };
      const chosen = Utils.weightedPick(cands, (it) => {
        const idx = rOrder.indexOf(it.rarity || 'common');
        const baseW = idx === 0 ? 12 : idx === 1 ? 9 : idx === 2 ? 6 : 3;
        return matchesBuild(it) ? Math.round(baseW * 2.2) : baseW;
      });
      if (!chosen) return null;
      Engine.addItem(state, chosen.id, 1);
      return { item: chosen, text: `★获【${chosen.name}】` };
    },

    // --- 历练机缘：授予本世道痕（隐藏被动）与临时灵佑（Buff） — 严格仅通过历练事件触发 ---
    _grantBoon(state, idOrTrue) {
      if (!Data.EXPLORE_BOONS || !Data.EXPLORE_BOONS.length) return null;
      if (!Array.isArray(state.boons)) state.boons = [];
      const maxBoons = Data.MAX_EXPLORE_BOONS || 8;
      let chosen = null;
      if (typeof idOrTrue === 'string') {
        chosen = Data.getExploreBoon(idOrTrue);
        if (chosen && state.boons.includes(chosen.id)) chosen = null;
      } else {
        const unowned = Data.EXPLORE_BOONS.filter((b) => !state.boons.includes(b.id));
        if (unowned.length > 0 && state.boons.length < maxBoons) {
          chosen = Utils.weightedPick(unowned, (b) => (b.rarity === 'relic' ? 4 : b.rarity === 'mystic' ? 7 : 10));
        }
      }
      if (!chosen || state.boons.length >= maxBoons) {
        // 道痕已满或重复：转化为悟道与灵石补偿
        const insBonus = Math.max(12, 12 + (state.player.realmIndex || 0) * 2);
        const stBonus = Math.max(40, ((state.player.realmIndex || 0) + 1) * 35);
        state.player.insight = (state.player.insight || 0) + insBonus;
        state.player.stones += stBonus;
        return { fallback: true, text: `道痕已满，化作悟道 +${insBonus}、灵石 +${stBonus}` };
      }
      state.boons.push(chosen.id);
      Engine.recalcStats(state, false);
      return { boon: chosen, text: `觉醒道痕【${chosen.name}】（${chosen.desc}）` };
    },

    _grantBuff(state, idOrTrue, opts) {
      if (!Data.EXPLORE_BUFFS || !Data.EXPLORE_BUFFS.length) return null;
      if (!Array.isArray(state.tempBuffs)) state.tempBuffs = [];
      const wantDebuff = Boolean(opts && opts.debuff);
      let def = null;
      if (typeof idOrTrue === 'string') {
        def = Data.getExploreBuff(idOrTrue);
      } else {
        const pool = Data.EXPLORE_BUFFS.filter((b) => Boolean(b.isDebuff) === wantDebuff);
        def = Utils.pick(pool);
      }
      if (!def) return null;
      const isDeb = Boolean(def.isDebuff);
      const cap = isDeb ? (Data.MAX_EXPLORE_DEBUFFS || 2) : (Data.MAX_EXPLORE_BUFFS || 3);
      const existing = state.tempBuffs.find((tb) => tb.id === def.id);
      const addCharges = def.charges || (isDeb ? 15 : 25);
      if (existing) {
        existing.charges = Math.min(addCharges * 2, (existing.charges || 0) + addCharges);
      } else {
        const sameKindIdxs = [];
        state.tempBuffs.forEach((tb, i) => {
          const d = Data.getExploreBuff(tb.id);
          if (Boolean(d && d.isDebuff) === isDeb) sameKindIdxs.push(i);
        });
        while (sameKindIdxs.length >= cap) {
          const rm = sameKindIdxs.shift();
          state.tempBuffs.splice(rm, 1);
          for (let j = 0; j < sameKindIdxs.length; j++) sameKindIdxs[j] -= 1;
        }
        state.tempBuffs.push({ id: def.id, charges: addCharges });
      }
      Engine.recalcStats(state, false);
      const text = isDeb
        ? `染煞厄【${def.name}】（${addCharges}场：${def.desc}）`
        : `获灵佑【${def.name}】（${addCharges}场：${def.desc}）`;
      return { buff: def, text };
    },

    // --- 统一漫行历练：主线线索自然融入奇遇与红尘，无固定拼盘感 ---
    _getEventNpc(ev) {
      if (!ev || !Data.NPCS) return null;
      if (ev.requireCompanion && Data.NPCS[ev.requireCompanion]) return Data.NPCS[ev.requireCompanion];
      if (ev.minAffinity && ev.minAffinity.id && Data.NPCS[ev.minAffinity.id]) return Data.NPCS[ev.minAffinity.id];
      for (const ch of ev.choices || []) {
        const effs = [ch.effect, ch.success, ch.fail].filter(Boolean);
        for (const e of effs) {
          if (e.unlockNpc && Data.NPCS[e.unlockNpc]) return Data.NPCS[e.unlockNpc];
          if (e.affinity && e.affinity.id && Data.NPCS[e.affinity.id]) return Data.NPCS[e.affinity.id];
        }
      }
      return null;
    },

    _canTriggerEvent(state, ev, zone) {
      if (!ev) return false;
      if (ev.zones && ev.zones.length > 0 && !ev.zones.includes(zone.id)) return false;
      if (ev.minRealm !== undefined && state.player.realmIndex < ev.minRealm) return false;
      if (ev.requireFlag && !state.flags[ev.requireFlag]) return false;
      if (ev.forbidFlag && state.flags[ev.forbidFlag]) return false;
      if (ev.minAffinity) {
        const rec = state.npcs[ev.minAffinity.id];
        if (!rec || !rec.met || rec.affinity < ev.minAffinity.val) return false;
      }
      if (ev.requireCompanion) {
        const rec = state.npcs[ev.requireCompanion];
        if (!rec || !rec.companion) return false;
      }
      if (ev.requireAscension && ((state.meta && state.meta.ascensions) || 0) < ev.requireAscension) return false;
      if (ev.requireTribulation && (state.tribulation || 0) < ev.requireTribulation) return false;
      if (ev.requireAscendancy && !(state.ascendancy && state.ascendancy.id)) return false;
      return true;
    },

    getZoneRumor(state, zoneId) {
      const zone = Data.getZone(zoneId || (state.idle && state.idle.zoneId));
      if (!zone) return null;
      const meetEv = Data.EVENTS.find((ev) => ev.id && ev.id.startsWith('ev_meet_') && Engine.Actions._canTriggerEvent(state, ev, zone));
      if (meetEv) {
        const npc = Engine.Actions._getEventNpc(meetEv);
        if (npc) return { kind: 'meet', npc, text: `传闻：此地偶有【${npc.name}】现身` };
      }
      const storyEv = Data.EVENTS.find((ev) => (ev.minAffinity || ev.requireCompanion) && Engine.Actions._canTriggerEvent(state, ev, zone));
      if (storyEv) {
        const npc = Engine.Actions._getEventNpc(storyEv);
        if (npc) return { kind: 'story', npc, text: `红尘：似乎能与【${npc.name}】续缘` };
      }
      return null;
    },

    _triggerExploreEvent(state, zone) {
      const recent = Array.isArray(state.recentEvents) ? state.recentEvents : [];
      const nextQuest = (Data.MAIN_QUESTS || []).find((q) => !state.flags[q.doneFlag]);
      const mqNeeded = nextQuest ? (nextQuest.cluesNeeded || 2) : 0;
      const mqReady = Boolean(
        nextQuest &&
        (state.player.realmIndex || 0) >= (nextQuest.minRealm || 0) &&
        (state.mqClues || 0) >= mqNeeded
      );
      const mqEv = (nextQuest && nextQuest.eventId)
        ? Data.EVENTS.find((ev) => ev.id === nextQuest.eventId)
        : null;
      const mqCanHere = Boolean(mqReady && mqEv && Engine.Actions._canTriggerEvent(state, mqEv, zone));

      // 线索齐备且已连续 2 次未遇正幕时兜底触发，避免非酋卡死
      if (mqCanHere && (state.mqFullMisses || 0) >= 2) {
        state.activeEvent = { eventId: mqEv.id, zoneId: zone.id };
        Engine.addLog(state, 'event', `【主线交汇】你在【${zone.name}】漫行时，过往线索尽数串联，触发【${mqEv.title}】！`);
        return mqEv;
      }

      // 筛选候选事件：未攒够线索前不抽出主线正幕，让主线随游历自然酝酿
      const candidates = Data.EVENTS.filter((ev) => {
        if (ev.isMain && (!mqCanHere || (mqEv && ev.id !== mqEv.id))) return false;
        return Engine.Actions._canTriggerEvent(state, ev, zone);
      });
      const maxBlock = Math.min(recent.length, Math.max(3, Math.floor(candidates.length * 0.55)));
      const recentBlock = recent.slice(-maxBlock);
      const fresh = candidates.filter((ev) => !recentBlock.includes(ev.id));
      const pool = (fresh.length > 0 ? fresh : candidates).slice();

      const weightOf = (ev) => {
        if (ev.__procedural) return ev.weight;
        let w = ev.weight || 10;
        if (ev.isMain && mqCanHere) return 160; // 线索齐备后高权重自然融入（非生硬强制）
        const isMeet = Boolean(ev.id && ev.id.startsWith('ev_meet_'));
        const isNpcStory = Boolean(ev.minAffinity || ev.requireCompanion);
        if (isMeet) w *= 1.7;
        else if (isNpcStory) w *= 1.55;
        else if (ev.forbidFlag) w *= 1.35; // 优先展示未经历过的一次性手写故事
        return w;
      };

      // 程序化罐头事件按当前手写池权重动态占 ~14%（手写事件与红尘故事始终占 85%+ 主导）
      if (typeof Engine.generateProceduralEvent === 'function') {
        const handWeight = pool.reduce((sum, ev) => sum + weightOf(ev), 0);
        const procW = Math.max(6, Math.min(28, Math.round(handWeight * 0.15)));
        pool.push({ __procedural: true, weight: procW });
      }

      const picked = Utils.weightedPick(pool, weightOf);
      if (!picked) return null;

      const makeChoiceOrder = (ev) => {
        if (!ev || ev.isMain || !Array.isArray(ev.choices) || ev.choices.length < 2) return null;
        const arr = ev.choices.map((_, i) => i);
        for (let i = arr.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
        }
        return arr;
      };

      if (picked.__procedural) {
        let gen = Engine.generateProceduralEvent(state, zone);
        for (let k = 0; k < 4 && gen && recent.includes(gen.id); k++) {
          gen = Engine.generateProceduralEvent(state, zone);
        }
        state.activeEvent = { eventId: gen.id, zoneId: zone.id, eventData: gen, choiceOrder: makeChoiceOrder(gen) };
        Engine.addLog(state, 'event', `你在【${zone.name}】漫行，偶遇：${gen.title}。`);
        return gen;
      }

      state.activeEvent = { eventId: picked.id, zoneId: zone.id, choiceOrder: makeChoiceOrder(picked) };
      const npc = Engine.Actions._getEventNpc(picked);
      const tag = picked.isMain ? '【主线交汇】' : npc ? '【红尘奇缘】' : '';
      Engine.addLog(state, npc ? 'npc' : 'event', `${tag}你在【${zone.name}】漫行，触发：【${picked.title}】！`);
      return picked;
    },

    _recordRecentEvent(state, eventId) {
      if (!eventId) return;
      if (!Array.isArray(state.recentEvents)) state.recentEvents = [];
      state.recentEvents = state.recentEvents.filter((id) => id !== eventId);
      state.recentEvents.push(eventId);
      if (state.recentEvents.length > 14) {
        state.recentEvents = state.recentEvents.slice(-14);
      }
    },

    _grantJourneyMilestone(state, zone) {
      const p = state.player;
      const realm = Data.getRealm(p.realmIndex);
      const extras = [];
      const expBonus = Math.round(Math.max(45, realm.cultivationRate * 55 * (zone.cultMult || 1)));
      const stoneBonus = Math.max(35, (p.realmIndex + 1) * 35);
      Engine.grantExp(state, expBonus);
      p.stones += stoneBonus;
      extras.push(`修为 +${expBonus}`, `灵石 +${stoneBonus}`);

      if (Engine.rollZoneLoot) {
        const zl = Engine.rollZoneLoot(state, zone, {
          zoneEff: 1,
          mult: 1.25,
          guaranteedEquip: true,
          allowAutoSell: true,
          skipRare: false
        });
        zl.gear.forEach((g) => extras.push(`获【${Engine.getGearDisplayName(g)}】`));
        zl.items.forEach((iid) => {
          const it = Data.ITEMS[iid];
          if (it) extras.push(`★获【${it.name}】`);
        });
        if (zl.autoSoldCount > 0) extras.push(`自动售${zl.autoSoldCount}件+${zl.autoSoldStones}灵石`);
      }

      const mr = Engine.Actions._grantManualOrRune(state, { kind: 'any', preferUnowned: true });
      if (mr) extras.push(mr.text);

      let boonName = null;
      let buffName = null;
      if (Utils.chance(0.50) && (state.boons || []).length < (Data.MAX_EXPLORE_BOONS || 8)) {
        const br = Engine.Actions._grantBoon(state, true);
        if (br) {
          extras.push(br.text);
          if (br.boon) boonName = br.boon.name;
        }
      } else {
        const fr = Engine.Actions._grantBuff(state, true);
        if (fr) {
          extras.push(fr.text);
          if (fr.buff) buffName = fr.buff.name;
        }
      }

      Engine.addLog(state, 'break', `【行万里路·顿悟】累计游历 ${state.stats.explores} 次，心有所感！额外收获：${extras.join('、')}。`);
      return { extras, boonName, buffName };
    },

    explore(state, opts) {
      const options = opts || {};
      let pausedIdle = false;
      if (state.idle.enabled) {
        if (options.autoPauseIdle !== false) {
          state.idle.enabled = false;
          state.idle.resting = false;
          pausedIdle = true;
          Engine.addLog(state, 'system', '已自动暂停托管，启程随缘漫行。');
        } else {
          return { ok: false, msg: '请先关闭系统托管，再外出历练。' };
        }
      }
      if (state.activeEvent || state.activeDungeon) {
        return { ok: false, msg: '请先处理眼前的机缘或秘境。' };
      }
      const zone = Data.getZone(state.idle.zoneId);
      const cost = zone.energyCost || 10;
      if (state.player.energy < cost) {
        return { ok: false, msg: `精力不足（需 ${cost} 点，可等待恢复或饮用回神露）。` };
      }
      state.player.energy -= cost;
      state.stats.explores = (state.stats.explores || 0) + 1;
      state.lastBattleReport = null;
      state.journey = { open: true, zoneId: zone.id, lastResult: null };

      const ev = Engine.Actions._triggerExploreEvent(state, zone);
      if (!ev) {
        const gain = Math.round(state.computed.cultPerSec * 12);
        Engine.grantExp(state, gain);
        const msg = `你在【${zone.name}】四处游历，虽无特别奇遇，却也领略山川灵气，修为 +${gain}。`;
        Engine.addLog(state, 'event', msg);
        const milestone = (state.stats.explores % 4 === 0) ? Engine.Actions._grantJourneyMilestone(state, zone) : null;
        state.journey.lastResult = { title: '山川漫行', log: msg, extras: [`修为 +${gain}`], milestone };
        return { ok: true, pausedIdle };
      }
      return { ok: true, event: ev, pausedIdle };
    },

    nextJourneyStep(state) {
      return Engine.Actions.explore(state, { autoPauseIdle: true });
    },

    endJourney(state, opts) {
      if (state.activeEvent) return { ok: false, msg: '请先做出当前事件抉择。' };
      state.journey = null;
      state.lastBattleReport = null;
      if (opts && opts.resumeIdle && !state.idle.enabled) {
        Engine.Actions.toggleIdle(state, true);
      }
      return { ok: true };
    },

    goToQuestZone(state) {
      const nextQuest = (Data.MAIN_QUESTS || []).find((q) => !state.flags[q.doneFlag]);
      if (!nextQuest) return { ok: false, msg: '全部主线已圆满完成！' };
      if ((state.player.realmIndex || 0) < (nextQuest.minRealm || 0)) {
        return { ok: false, msg: `需先突破至【${Data.getRealm(nextQuest.minRealm).name}】方可听闻【${nextQuest.title}】的线索。` };
      }
      let targetZone = Data.getZone(state.idle.zoneId);
      if (Array.isArray(nextQuest.zones) && nextQuest.zones.length > 0 && !nextQuest.zones.includes(targetZone.id)) {
        const clearedMatch = nextQuest.zones.find((zid) => Engine.isZoneCleared(state, zid));
        targetZone = Data.getZone(clearedMatch || nextQuest.zones[0]);
      }
      if (!Engine.isZoneCleared(state, targetZone.id)) {
        return { ok: false, needGuardian: true, zoneId: targetZone.id, msg: `需先击败【${targetZone.name}】镇守完成开荒。` };
      }
      if (state.idle.zoneId !== targetZone.id) {
        state.idle.zoneId = targetZone.id;
        state.idle.consecLosses = 0;
        state.idle.retreated = false;
        Engine.recalcStats(state, false);
        Engine.addLog(state, 'system', `御风前往【${targetZone.name}】，准备在此一带随缘漫行。`);
      }
      return Engine.Actions.explore(state, { autoPauseIdle: true });
    },

    chooseEventOption(state, choiceIndex) {
      if (!state.activeEvent) return { ok: false };
      const ev = Engine.getActiveEventObj(state);
      if (!ev || !ev.choices[choiceIndex]) {
        state.activeEvent = null;
        return { ok: false };
      }
      const choice = ev.choices[choiceIndex];
      const p = state.player;
      const c = state.computed;

      if (choice.cost) {
        if (choice.cost.stones && p.stones < choice.cost.stones) {
          return { ok: false, msg: `灵石不足（需 ${choice.cost.stones}）` };
        }
        if (choice.cost.energy && p.energy < choice.cost.energy) {
          return { ok: false, msg: `精力不足（需 ${choice.cost.energy}）` };
        }
        const hpCost = choice.cost.hpPct ? Math.max(1, Math.round(c.maxHp * choice.cost.hpPct)) : 0;
        if (hpCost && p.hp <= hpCost) {
          return { ok: false, msg: `气血不足（需 ${hpCost}）` };
        }
        if (choice.cost.stones) p.stones -= choice.cost.stones;
        if (choice.cost.energy) p.energy -= choice.cost.energy;
        if (hpCost) p.hp = Math.max(1, p.hp - hpCost);
      }

      let outcome = choice.effect;
      if (choice.check) {
        const statVal = c[choice.check.stat] || 10;
        const prob = Utils.clamp(choice.check.base + (statVal - 10) * choice.check.perPoint, 0.12, 0.88);
        outcome = Utils.chance(prob) ? choice.success : choice.fail;
      } else if (Array.isArray(choice.outcomes) && choice.outcomes.length > 0) {
        outcome = Utils.weightedPick(choice.outcomes, (o) => (o && o.weight) || 1);
      }

      const zoneId = state.activeEvent.zoneId;
      const zone = Data.getZone(zoneId || state.idle.zoneId);
      state.activeEvent = null;
      Engine.Actions._recordRecentEvent(state, ev.id);

      let summary = null;
      if (outcome) {
        summary = Engine.Actions._applyOutcome(state, outcome, zoneId, { fromExplore: true });
      }

      // 将主线线索自然织入普通游历结果
      let clueGain = null;
      if (!ev.isMain) {
        const nextQuest = (Data.MAIN_QUESTS || []).find((q) => !state.flags[q.doneFlag]);
        if (nextQuest && (p.realmIndex || 0) >= (nextQuest.minRealm || 0)) {
          const needed = nextQuest.cluesNeeded || 2;
          const cur = state.mqClues || 0;
          const inZone = !Array.isArray(nextQuest.zones) || nextQuest.zones.length === 0 || nextQuest.zones.includes(zone.id);
          if (cur < needed) {
            if (Utils.chance(inZone ? 0.85 : 0.45)) {
              const snippet = (nextQuest.clueSnippets && nextQuest.clueSnippets[cur]) || `你在途中隐约听闻了关于【${nextQuest.title}】的新线索。`;
              state.mqClues = cur + 1;
              clueGain = { questTitle: nextQuest.title, cur: state.mqClues, needed, snippet, ready: state.mqClues >= needed };
              Engine.addLog(state, 'event', `【主线线索 ${state.mqClues}/${needed}】${snippet}${state.mqClues >= needed ? '（线索已齐，正幕将随后续漫行自然浮现！）' : ''}`);
            }
          } else if (inZone) {
            state.mqFullMisses = (state.mqFullMisses || 0) + 1;
          }
        }
      }

      // 后台每累计 4 次历练触发一次「行万里路 · 道心顿悟」（保留功法/符文 + 装备 + 道痕/灵佑节奏）
      const milestone = (state.journey && state.journey.open && (state.stats.explores || 0) > 0 && state.stats.explores % 4 === 0)
        ? Engine.Actions._grantJourneyMilestone(state, zone)
        : null;

      if (state.journey && state.journey.open) {
        state.journey.zoneId = zone.id;
        state.journey.lastResult = {
          title: ev.title,
          isMain: Boolean(ev.isMain),
          npcId: (Engine.Actions._getEventNpc(ev) || {}).id || null,
          log: (summary && summary.log) || (outcome && outcome.log) || '机缘已了。',
          extras: (summary && summary.extras) || [],
          battleSummary: summary && summary.battleSummary,
          battleWin: summary && summary.battleWin,
          boon: summary && summary.boon,
          buff: summary && summary.buff,
          clueGain,
          milestone
        };
      }
      return { ok: true, summary, clueGain, milestone };
    },

    _applyOutcome(state, eff, zoneId, meta) {
      const p = state.player;
      const c = state.computed;
      const realm = Data.getRealm(p.realmIndex);
      const extras = [];
      let gotBoon = null;
      let gotBuff = null;
      let battleSummary = null;
      let battleWin = null;

      if (eff.setFlag) {
        const wasDone = Boolean(state.flags[eff.setFlag]);
        state.flags[eff.setFlag] = true;
        if (!wasDone && /^mq_[1-6]_done$/.test(eff.setFlag)) {
          state.mqClues = 0;
          state.mqFullMisses = 0;
          // 每幕主线首次完成必赠一道随机本世道痕（或满额补偿）
          const br = Engine.Actions._grantBoon(state, true);
          if (br) {
            extras.push(br.text);
            if (br.boon) gotBoon = br.boon;
          }
        }
        if (eff.setFlag === 'mq_5_done') {
          state.activeCg = {
            kind: 'story',
            kicker: '主线终章 · 《青云秘卷》',
            title: '仙门初启',
            poem: '“九天云开现仙阙，只待化神圆满时。”',
            image: 'assets/img/cg_ascension.jpg',
            fallbackImage: 'assets/img/zone_frost.jpg',
            text: '《青云秘卷·真本》的金光直贯苍穹，上界仙门已在云端显露轮廓。待你修炼至【化神圆满】，便可随时引动飞升之劫！'
          };
        }
      }

      if (eff.unlockNpc && Data.NPCS[eff.unlockNpc]) {
        const isNew = !state.npcs[eff.unlockNpc] || !state.npcs[eff.unlockNpc].met;
        const isPast = isNew && state.meta && Array.isArray(state.meta.pastCompanions) && state.meta.pastCompanions.includes(eff.unlockNpc);
        if (!state.npcs[eff.unlockNpc]) {
          state.npcs[eff.unlockNpc] = { met: true, affinity: isPast ? 40 : 0, companion: false, lastChatAt: 0, lastDualAt: 0 };
        } else {
          state.npcs[eff.unlockNpc].met = true;
          if (isPast) state.npcs[eff.unlockNpc].affinity += 40;
        }
        if (isPast) {
          const npc = Data.NPCS[eff.unlockNpc];
          Engine.addLog(state, 'npc', `【前世情缘】初见【${npc.name}】时竟觉似曾相识，前世道侣羁绊余温犹在（初始好感 +40）！`);
        }
      }

      if (eff.affinity && state.npcs[eff.affinity.id]) {
        const delta = eff.affinity.delta || 0;
        state.npcs[eff.affinity.id].affinity = Math.max(0, (state.npcs[eff.affinity.id].affinity || 0) + delta);
        Engine.recalcStats(state, false);
        const npc = Data.NPCS[eff.affinity.id];
        if (npc && delta !== 0) extras.push(`${npc.name}好感 ${delta > 0 ? '+' : ''}${delta}`);
      }

      let expGain = eff.exp || 0;
      if (eff.expScale) expGain += Math.round(Math.max(30, realm.cultivationRate * 36) * eff.expScale);
      if (expGain > 0) {
        Engine.grantExp(state, expGain);
        extras.push(`修为 +${expGain}`);
      } else if (expGain < 0) {
        const lost = Math.min(Math.max(0, Math.floor(p.exp || 0)), Math.abs(expGain));
        if (lost > 0) {
          p.exp = Math.max(0, (p.exp || 0) - lost);
          extras.push(`损修为 ${lost}`);
        }
      }

      let stoneGain = eff.stones || 0;
      if (eff.stonesScale) stoneGain += Math.round(Math.max(20, (p.realmIndex + 1) * 18) * eff.stonesScale);
      if (stoneGain > 0) {
        p.stones += stoneGain;
        extras.push(`灵石 +${stoneGain}`);
      } else if (stoneGain < 0) {
        const lost = Math.min(Math.max(0, Math.floor(p.stones || 0)), Math.abs(stoneGain));
        if (lost > 0) {
          p.stones = Math.max(0, (p.stones || 0) - lost);
          extras.push(`失灵石 ${lost}`);
        }
      }

      if (eff.healPct) {
        p.hp = Math.min(c.maxHp, p.hp + Math.round(c.maxHp * eff.healPct));
        p.mp = Math.min(c.maxMp, p.mp + Math.round(c.maxMp * eff.healPct));
      }
      if (eff.hpPct && eff.hpPct < 0) {
        const dmg = Math.round(c.maxHp * Math.abs(eff.hpPct));
        p.hp = Math.max(1, p.hp - dmg);
        extras.push(`损血 ${dmg}`);
      }
      if (eff.mpPct && eff.mpPct < 0) {
        const lostMp = Math.min(Math.max(0, Math.floor(p.mp || 0)), Math.round(c.maxMp * Math.abs(eff.mpPct)));
        if (lostMp > 0) {
          p.mp = Math.max(0, p.mp - lostMp);
          extras.push(`损灵力 ${lostMp}`);
        }
      }
      if (eff.energy) {
        const before = p.energy;
        p.energy = Utils.clamp(p.energy + eff.energy, 0, p.maxEnergy);
        const diff = Math.round(p.energy - before);
        if (diff > 0) extras.push(`精力 +${diff}`);
        else if (diff < 0) extras.push(`损精力 ${Math.abs(diff)}`);
      }
      if (eff.insight) {
        const before = p.insight || 0;
        p.insight = Math.max(0, before + eff.insight);
        const diff = p.insight - before;
        if (diff > 0) extras.push(`悟道 +${diff}`);
        else if (diff < 0) extras.push(`损悟道 ${Math.abs(diff)}`);
      }
      if (eff.talentPoints) {
        state.talents.points = (state.talents.points || 0) + eff.talentPoints;
        extras.push(`天赋点 +${eff.talentPoints}`);
      }
      if (eff.unlockRandomFlask && Data.FLASKS) {
        if (!state.flasks) state.flasks = { unlocked: ['flask_heal'], equipped: ['flask_heal', null], charges: { flask_heal: 100 } };
        const unowned = Data.FLASKS.filter((f) => !state.flasks.unlocked.includes(f.id));
        if (unowned.length > 0) {
          const pick = Utils.pick(unowned);
          state.flasks.unlocked.push(pick.id);
          state.flasks.charges[pick.id] = 100;
          extras.push(`解锁灵葫芦【${pick.name}】`);
        } else {
          state.player.stones += 350;
          extras.push('灵石 +350（灵葫芦已全满）');
        }
      }

      if (Array.isArray(eff.items)) {
        for (const it of eff.items) {
          if (Data.ITEMS[it.id]) {
            const dr = Engine.addDropItem(state, it.id, it.count || 1);
            dr.keptGear.forEach((g) => extras.push(`获【${Engine.getGearDisplayName(g)}】`));
            if (dr.keptQty > 0) extras.push(`获【${Data.ITEMS[it.id].name}】×${dr.keptQty}`);
            if (dr.autoSoldCount > 0) extras.push(`自动售【${Data.ITEMS[it.id].name}】+${dr.autoSoldStones}灵石`);
          }
        }
      }

      if (eff.randomEquip && typeof Engine.pickRandomEquipTemplate === 'function') {
        const z = Data.getZone(zoneId || state.idle.zoneId);
        const loot = Data.getZoneLoot && Data.getZoneLoot(z.id);
        const tplId = (loot && loot.equipPool && Utils.chance(0.65)) ? Utils.pick(loot.equipPool) : Engine.pickRandomEquipTemplate(p.realmIndex);
        const dr = Engine.addDropItem(state, tplId, 1, loot ? { biasIds: loot.affixBias, lucky: true, extraAffixChance: 0.30, overtierChance: (loot.overtierChance || 0.04) * 1.5 } : undefined);
        dr.keptGear.forEach((g) => extras.push(`获【${Engine.getGearDisplayName(g)}】`));
        if (dr.autoSoldCount > 0) extras.push(`自动售装备+${dr.autoSoldStones}灵石`);
      }

      if (eff.randomBook || eff.randomRune || eff.randomManual) {
        const kind = eff.randomBook ? 'book' : eff.randomRune ? 'rune' : 'any';
        const mr = Engine.Actions._grantManualOrRune(state, { kind, preferUnowned: true });
        if (mr) extras.push(mr.text);
      }

      if (eff.grantBoon) {
        const br = Engine.Actions._grantBoon(state, eff.grantBoon);
        if (br) {
          extras.push(br.text);
          if (br.boon) gotBoon = br.boon;
        }
      } else if (eff.boonChance && Utils.chance(eff.boonChance)) {
        const br = Engine.Actions._grantBoon(state, true);
        if (br) {
          extras.push(br.text);
          if (br.boon) gotBoon = br.boon;
        }
      }

      if (eff.grantBuff) {
        const fr = Engine.Actions._grantBuff(state, eff.grantBuff);
        if (fr) {
          extras.push(fr.text);
          if (fr.buff) gotBuff = fr.buff;
        }
      }

      if (eff.grantDebuff) {
        const dr = Engine.Actions._grantBuff(state, eff.grantDebuff, { debuff: true });
        if (dr) extras.push(dr.text);
      }

      // 普通历练正向奇遇也有一定几率顺带触发道痕/灵佑
      const hasPositive = expGain > 0 || stoneGain > 0 || (eff.insight && eff.insight > 0) || eff.randomEquip || (Array.isArray(eff.items) && eff.items.length > 0);
      if (meta && meta.fromExplore && hasPositive && !eff.isBad && !eff.grantDebuff && !eff.noBoonRoll && !gotBoon && !gotBuff && !eff.grantBoon && !eff.grantBuff) {
        if (Utils.chance(0.08) && (state.boons || []).length < (Data.MAX_EXPLORE_BOONS || 8)) {
          const br = Engine.Actions._grantBoon(state, true);
          if (br) {
            extras.push(br.text);
            if (br.boon) gotBoon = br.boon;
          }
        } else if (Utils.chance(0.20)) {
          const fr = Engine.Actions._grantBuff(state, true);
          if (fr) {
            extras.push(fr.text);
            if (fr.buff) gotBuff = fr.buff;
          }
        }
      }

      if (eff.log) {
        Engine.addLog(state, 'event', `${eff.log}${extras.length ? `（${extras.join('，')}）` : ''}`);
      }

      const mergeSub = (sub) => {
        if (!sub) return;
        if (sub.extras && sub.extras.length) extras.push(...sub.extras);
        if (sub.boon && !gotBoon) gotBoon = sub.boon;
        if (sub.buff && !gotBuff) gotBuff = sub.buff;
        if (sub.battleSummary) {
          battleSummary = sub.battleSummary;
          battleWin = sub.battleWin;
        }
      };

      if (eff.triggerCombat) {
        const zone = Data.getZone(zoneId || state.idle.zoneId);
        const enemyId = Utils.pick(zone.enemies);
        const base = Data.ENEMIES[enemyId];
        const elite = base ? {
          ...base,
          name: `历练精英·${base.name}`,
          hp: Math.round(base.hp * 1.45),
          atk: Math.round(base.atk * 1.20),
          def: Math.round(base.def * 1.15)
        } : null;
        const res = Engine.resolveCombat(state, enemyId, { enemyObj: elite, zoneId: zone.id, allowZoneRare: true, rewardMult: (eff.bonusMult || 1.2) * 1.35, showReport: true });
        if (res) {
          battleSummary = res.summary;
          battleWin = res.win;
        }
      }

      if (eff.customEnemy) {
        const res = Engine.resolveCombat(state, null, { enemyObj: eff.customEnemy, zoneId: zoneId || state.idle.zoneId, allowZoneRare: true, rewardMult: eff.bonusMult || 1.2, showReport: true });
        if (res) {
          battleSummary = res.summary;
          battleWin = res.win;
        }
        if (res && res.win && eff.onWin) mergeSub(Engine.Actions._applyOutcome(state, eff.onWin, zoneId, meta));
        else if (res && !res.win && eff.onLose) mergeSub(Engine.Actions._applyOutcome(state, eff.onLose, zoneId, meta));
      }

      if (eff.triggerCombatEnemy) {
        const base = Data.ENEMIES[eff.triggerCombatEnemy];
        const enemyObj = eff.elite && base ? {
          ...base,
          name: `异宝守卫·${base.name}`,
          hp: Math.round(base.hp * 1.40),
          atk: Math.round(base.atk * 1.18),
          def: Math.round(base.def * 1.15)
        } : undefined;
        const res = Engine.resolveCombat(state, eff.triggerCombatEnemy, { enemyObj, zoneId: zoneId || state.idle.zoneId, allowZoneRare: true, rewardMult: eff.bonusMult || 1.1, showReport: true });
        if (res) {
          battleSummary = res.summary;
          battleWin = res.win;
        }
        if (res && res.win && eff.onWin) {
          mergeSub(Engine.Actions._applyOutcome(state, eff.onWin, zoneId, meta));
        } else if (res && !res.win && eff.onLose) {
          mergeSub(Engine.Actions._applyOutcome(state, eff.onLose, zoneId, meta));
        }
      }

      return { log: eff.log || '', extras, boon: gotBoon, buff: gotBuff, battleSummary, battleWin };
    },

    // --- 秘境副本 ---
    enterDungeon(state, dungeonId) {
      if (state.idle.enabled) {
        return { ok: false, msg: '请先关闭系统托管，再踏入秘境。' };
      }
      if (state.activeEvent || state.activeDungeon) {
        return { ok: false, msg: '当前已有正在进行的机缘或秘境。' };
      }
      const dg = Data.getDungeon(dungeonId);
      if (!dg) return { ok: false, msg: '秘境不存在' };
      if (state.player.energy < dg.energyCost) {
        return { ok: false, msg: `精力不足（需 ${dg.energyCost} 点）。` };
      }
      state.player.energy -= dg.energyCost;
      state.journey = null;
      const modCount = Math.max(0, Math.min(3, (state.settings && Number(state.settings.dungeonModCount)) || 0));
      const pool = (Data.MAP_MODS || []).slice();
      const mods = [];
      for (let i = 0; i < modCount && pool.length > 0; i++) {
        mods.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
      }
      const modText = mods.length ? `（词缀：${mods.map((m) => m.name).join('·')}）` : '';
      state.activeDungeon = {
        dungeonId: dg.id,
        floor: 1,
        maxFloors: dg.floors,
        mods,
        room: Engine.Actions._rollDungeonRoom(dg, 1),
        lastMessage: `你推开沉重的石门，正式步入【${dg.name}】${modText}。`,
        lastTranscript: []
      };
      Engine.addLog(state, 'event', `消耗精力 ${dg.energyCost}，踏入秘境【${dg.name}】${modText}（共 ${dg.floors} 层）。`);
      return { ok: true };
    },

    _rollDungeonRoom(dg, floor) {
      if (floor >= dg.floors) {
        return { type: 'boss', enemyId: dg.bossId, title: '秘境深处 · 首领殿', desc: `一股凌厉威压扑面而来，【${Data.ENEMIES[dg.bossId].name}】正盘踞在玉台之前！` };
      }
      const r = Math.random();
      if (r < 0.56) {
        const eid = Utils.pick(dg.enemies);
        return { type: 'combat', enemyId: eid, title: '幽暗石廊 · 遭遇守卫', desc: `阴影中窜出一只【${Data.ENEMIES[eid].name}】，挡住了通往下一层的道路。` };
      } else if (r < 0.80) {
        return { type: 'treasure', title: '偏殿密室 · 尘封古箱', desc: '角落里静静放着一只刻满符文的铜箱，似乎尚未被人开启。' };
      } else {
        return { type: 'spring', title: '灵眼石室 · 清心泉', desc: '一泓灵泉自石壁渗出，灵气充沛，适合短暂休整。' };
      }
    },

    dungeonProceed(state) {
      const ad = state.activeDungeon;
      if (!ad) return { ok: false };
      const dg = Data.getDungeon(ad.dungeonId);
      const room = ad.room;

      if (room.type === 'combat' || room.type === 'boss') {
        const mods = Array.isArray(ad.mods) ? ad.mods : [];
        const baseEnemy = Data.ENEMIES[room.enemyId];
        let enemyObj = baseEnemy;
        if (baseEnemy) {
          // 秘境小怪随层数获得精英增幅，让多层消耗与灵泉休整更有意义
          const floorScale = room.type === 'combat' ? (1.35 + Math.max(0, ad.floor - 1) * 0.10) : 1;
          const atkScale = room.type === 'combat' ? (1.18 + Math.max(0, ad.floor - 1) * 0.05) : 1;
          const defScale = room.type === 'combat' ? (1.15 + Math.max(0, ad.floor - 1) * 0.04) : 1;
          const mHp = mods.reduce((s, m) => s * (m.enemyHpMult || 1), 1);
          const mAtk = mods.reduce((s, m) => s * (m.enemyAtkMult || 1), 1);
          const mDef = mods.reduce((s, m) => s * (m.enemyDefMult || 1), 1);
          const mSpd = mods.reduce((s, m) => s * (m.enemySpdMult || 1), 1);
          enemyObj = {
            ...baseEnemy,
            name: room.type === 'combat' ? `秘境守卫·${baseEnemy.name}` : baseEnemy.name,
            hp: Math.round(baseEnemy.hp * floorScale * mHp),
            atk: Math.round(baseEnemy.atk * atkScale * mAtk),
            def: Math.round(baseEnemy.def * defScale * mDef),
            spd: Math.round(baseEnemy.spd * mSpd)
          };
        }
        const modRewardMult = [1, 1.35, 1.75, 2.25][mods.length] || 1;
        const res = Engine.resolveCombat(state, room.enemyId, {
          enemyObj,
          mapMods: mods,
          rewardMult: (room.type === 'boss' ? 1.85 : 1.35) * modRewardMult,
          showReport: room.type === 'boss'
        });
        if (!res.win) {
          state.activeDungeon = null;
          state.idle.mode = 'hunt';
          state.idle.resting = true;
          state.lastBattleReport = {
            title: `败退战报 · ${res.enemy.name}`,
            win: false,
            traits: (room.type === 'boss' && Data.DUNGEON_BOSS_TRAITS && Data.DUNGEON_BOSS_TRAITS[room.enemyId]) || [],
            summary: res.summary,
            dmgStats: res.dmgStats,
            transcript: res.transcript
          };
          Engine.addLog(state, 'combat', `在【${dg.name}】第 ${ad.floor} 层重伤退走，所幸保住了性命。`);
          return { ok: true, ended: true, win: false };
        }
        ad.lastMessage = res.summary;
        ad.lastTranscript = res.transcript.slice(0, 30);
      } else if (room.type === 'treasure') {
        const stone = Math.round((dg.reqRealm + 2) * Utils.randInt(18, 32));
        const exp = Math.round((dg.reqRealm + 1) * 45);
        state.player.stones += stone;
        Engine.grantExp(state, exp);
        let extraMsg = '';
        if (Data.getDungeonRewardPool && Utils.chance(0.32)) {
          const dp = Data.getDungeonRewardPool(dg.id);
          const mr = Engine.Actions._grantManualOrRune(state, { kind: 'any', pool: dp.books.concat(dp.runes), preferUnowned: true });
          if (mr) extraMsg = `，更意外翻出 ${mr.text}`;
        }
        const msg = `开启古箱，拾得灵石 +${stone}，并从残简中领悟修为 +${exp}${extraMsg}！`;
        ad.lastMessage = msg;
        ad.lastTranscript = [];
        Engine.addLog(state, 'loot', `【${dg.name}】${msg}`);
      } else if (room.type === 'spring') {
        const c = state.computed;
        state.player.hp = Math.min(c.maxHp, state.player.hp + Math.round(c.maxHp * 0.55));
        state.player.mp = c.maxMp;
        const msg = '饮下灵泉，气血恢复 55%，灵力回满！';
        ad.lastMessage = msg;
        ad.lastTranscript = [];
        Engine.addLog(state, 'event', `【${dg.name}】${msg}`);
      }

      if (ad.floor >= ad.maxFloors) {
        const mods = Array.isArray(ad.mods) ? ad.mods : [];
        const modMult = [1, 1.35, 1.75, 2.25][mods.length] || 1;
        const b = dg.clearBonus;
        const expG = Math.round(b.exp * modMult);
        const stoneG = Math.round(b.stones * modMult);
        Engine.grantExp(state, expG);
        state.player.stones += stoneG;
        const itemNotes = [];
        for (const it of b.items || []) {
          const dr = Engine.addDropItem(state, it.id, it.count || 1);
          dr.keptGear.forEach((g) => itemNotes.push(`【${Engine.getGearDisplayName(g)}】`));
          if (dr.keptQty > 0) itemNotes.push(`【${Data.ITEMS[it.id].name}】×${dr.keptQty}`);
          if (dr.autoSoldCount > 0) itemNotes.push(`自动售【${Data.ITEMS[it.id].name}】+${dr.autoSoldStones}灵石`);
        }
        // 秘境通关必得本秘境主题功法/符文 1 件（优先未习得）；≥2 词缀额外再赠 1 件（不含道痕/灵佑）
        if (Data.getDungeonRewardPool) {
          const dp = Data.getDungeonRewardPool(dg.id);
          const mr1 = Engine.Actions._grantManualOrRune(state, { kind: mods.length >= 2 ? 'book' : 'any', pool: dp.books.concat(dp.runes), preferUnowned: true });
          if (mr1) itemNotes.push(mr1.text);
          if (mods.length >= 2) {
            const mr2 = Engine.Actions._grantManualOrRune(state, { kind: 'rune', pool: dp.runes, preferUnowned: true });
            if (mr2) itemNotes.push(mr2.text);
          }
        }
        if (mods.length >= 3 || (mods.length === 2 && Utils.chance(0.4))) {
          Engine.addItem(state, 'mat_divine_jade', 1);
          itemNotes.push('【造化玉】×1');
        }
        if (Engine.hasAtlas(state, 'at_dungeon')) {
          const bonusE = Math.round(expG * 0.35);
          const bonusS = Math.round(stoneG * 0.35);
          Engine.grantExp(state, bonusE);
          state.player.stones += bonusS;
          expG += bonusE;
          stoneG += bonusS;
        }
        if (mods.length >= 1) {
          const gotAt = Engine.grantAtlasPoint(state, `dg_at_${dg.id}`, 1, `首次通关词缀秘境【${dg.name}】`);
          if (gotAt > 0) itemNotes.push('图谱点 +1');
        }
        state.flags[`cleared_${dg.id}`] = true;
        state.stats.dungeonClears = (state.stats.dungeonClears || 0) + 1;
        state.activeDungeon = null;
        Engine.addLog(
          state,
          'break',
          `恭喜通关秘境【${dg.name}】${mods.length ? `（${mods.length}词缀）` : ''}！额外获修为 +${expG}、灵石 +${stoneG}${itemNotes.length ? `、${itemNotes.join('、')}` : ''}。`
        );
        return { ok: true, ended: true, win: true };
      }

      ad.floor += 1;
      ad.room = Engine.Actions._rollDungeonRoom(dg, ad.floor);
      return { ok: true, ended: false };
    },

    sweepDungeon(state, dungeonId) {
      if (state.idle.enabled) return { ok: false, msg: '请先关闭系统托管，再扫荡秘境。' };
      if (state.activeEvent || state.activeDungeon) return { ok: false, msg: '当前已有正在进行的机缘或秘境。' };
      const dg = Data.getDungeon(dungeonId);
      if (!dg) return { ok: false, msg: '秘境不存在' };
      if (!state.flags || !state.flags[`cleared_${dg.id}`]) {
        return { ok: false, msg: '需先手动通关该秘境一次，方可解锁快速扫荡。' };
      }
      if (state.player.energy < dg.energyCost) return { ok: false, msg: `精力不足（需 ${dg.energyCost} 点）。` };
      state.player.energy -= dg.energyCost;
      state.journey = null;
      const b = dg.clearBonus;
      const boss = Data.ENEMIES[dg.bossId];
      const bossStones = boss ? Utils.randInt(boss.stones[0], boss.stones[1]) : 0;
      const expG = Math.round((b.exp + (boss ? boss.exp : 0)) * 0.85);
      const stoneG = Math.round((b.stones + bossStones) * 0.85);
      Engine.grantExp(state, expG);
      state.player.stones += stoneG;
      const itemNotes = [];
      for (const it of b.items || []) {
        const dr = Engine.addDropItem(state, it.id, it.count || 1);
        dr.keptGear.forEach((g) => itemNotes.push(`【${Engine.getGearDisplayName(g)}】`));
        if (dr.keptQty > 0) itemNotes.push(`【${Data.ITEMS[it.id].name}】×${dr.keptQty}`);
        if (dr.autoSoldCount > 0) itemNotes.push(`自动售【${Data.ITEMS[it.id].name}】+${dr.autoSoldStones}灵石`);
      }
      if (boss && Array.isArray(boss.drops)) {
        const dropMult = (state.computed && state.computed.dropMult) || 1;
        boss.drops.forEach((d) => {
          if (Utils.chance(Math.min(0.95, d.chance * dropMult * 0.85))) {
            const dr = Engine.addDropItem(state, d.id, 1);
            dr.keptGear.forEach((g) => itemNotes.push(`【${Engine.getGearDisplayName(g)}】`));
            if (dr.keptQty > 0) itemNotes.push(`【${Data.ITEMS[d.id].name}】×${dr.keptQty}`);
            if (dr.autoSoldCount > 0) itemNotes.push(`自动售【${Data.ITEMS[d.id].name}】+${dr.autoSoldStones}灵石`);
          }
        });
      }
      if (Data.getDungeonRewardPool && Utils.chance(0.55)) {
        const dp = Data.getDungeonRewardPool(dg.id);
        const mr = Engine.Actions._grantManualOrRune(state, { kind: 'any', pool: dp.books.concat(dp.runes), preferUnowned: true });
        if (mr) itemNotes.push(mr.text);
      }
      state.stats.dungeonClears = (state.stats.dungeonClears || 0) + 1;
      Engine.addLog(state, 'loot', `【快速扫荡】轻松扫荡【${dg.name}】（常规 0 词缀 · 85% 收益）：修为 +${expG}、灵石 +${stoneG}${itemNotes.length ? `、${itemNotes.join('、')}` : ''}。`);
      return { ok: true, expG, stoneG, itemNotes };
    },

    dungeonRetreat(state) {
      if (!state.activeDungeon) return;
      const dg = Data.getDungeon(state.activeDungeon.dungeonId);
      state.activeDungeon = null;
      Engine.addLog(state, 'event', `见好就收，你从【${dg ? dg.name : '秘境'}】御风撤离，安全带回此前收获。`);
    },

    // --- NPC 与道侣互动 ---
    chatNpc(state, npcId) {
      const npc = Data.NPCS[npcId];
      const rec = state.npcs[npcId];
      if (!npc || !rec || !rec.met) return { ok: false, msg: '尚未结识此人' };
      const now = Date.now();
      if (now - (rec.lastChatAt || 0) < 12000) {
        const left = Math.ceil((12000 - (now - rec.lastChatAt)) / 1000);
        return { ok: false, msg: `方才刚叙过话，${left} 秒后再去拜访吧。` };
      }
      rec.lastChatAt = now;
      const delta = Math.round(Utils.randInt(5, 9) * Engine.getAffinityMult(state));
      rec.affinity += delta;
      Engine.recalcStats(state, false);

      const realm = Data.getRealm(state.player.realmIndex);
      const rPool = npc.realmGreetings && npc.realmGreetings[realm.majorIndex];
      let pool = (rec.companion && npc.greetings.companion && npc.greetings.companion.length)
        ? npc.greetings.companion
        : rec.affinity >= 70 ? npc.greetings.mid : npc.greetings.low;
      if (rPool && rPool.length > 0 && Utils.chance(0.55)) {
        pool = rPool;
      }
      const line = Utils.pick(pool);
      let bonusText = '';
      if (npc.perk === 'divination') {
        const exp = Math.round(state.computed.cultPerSec * 14);
        Engine.grantExp(state, exp);
        bonusText = `，天机点拨修为 +${exp}`;
      }
      Engine.addLog(state, 'npc', `你拜访了【${npc.name}】。${npc.name}道：${line}（好感 +${delta}${bonusText}）`);
      return { ok: true, line, delta };
    },

    giftNpc(state, npcId, itemId) {
      const npc = Data.NPCS[npcId];
      const rec = state.npcs[npcId];
      const item = Data.ITEMS[itemId];
      if (!npc || !rec || !rec.met || !item || item.type !== 'gift') return { ok: false, msg: '无法赠送此物' };
      if (Engine.getItemCount(state, itemId) <= 0) return { ok: false, msg: '行囊中暂无此礼' };

      Engine.removeItem(state, itemId, 1);
      const isFav = (npc.favoriteGifts || []).includes(itemId);
      const delta = Math.round((item.affinity || 12) * (isFav ? 1.5 : 1) * Engine.getAffinityMult(state));
      rec.affinity += delta;
      Engine.recalcStats(state, false);
      Engine.addLog(
        state,
        'npc',
        `你将【${item.name}】赠予【${npc.name}】，${isFav ? '对方眼中一亮，显然极为喜欢！' : '对方含笑致谢。'}（好感 +${delta}）`
      );
      return { ok: true, delta, isFav };
    },

    dualCultivate(state, npcId) {
      const npc = Data.NPCS[npcId];
      const rec = state.npcs[npcId];
      if (!npc || !rec || !rec.met) return { ok: false, msg: '尚未结识此人' };
      const stage = Data.getBondStage(rec.affinity, rec.companion, npc.romancable);
      if (!stage.canDual) return { ok: false, msg: '需好感达到【相知】（70）方可共同修炼。' };
      const cost = 15;
      if (state.player.energy < cost) return { ok: false, msg: `精力不足（需 ${cost} 点）。` };
      state.player.energy -= cost;
      const mult = rec.companion ? 48 : 30;
      const expGain = Math.round(state.computed.cultPerSec * mult);
      Engine.grantExp(state, expGain);
      const major = Data.getRealm(state.player.realmIndex).majorIndex || 0;
      const insightGain = rec.companion ? Math.round(5 + major * 3) : 0;
      if (insightGain > 0) state.player.insight += insightGain;
      const delta = Math.round((rec.companion ? 8 : 6) * Engine.getAffinityMult(state));
      rec.affinity += delta;
      rec.lastDualAt = Date.now();
      Engine.recalcStats(state, false);
      Engine.addLog(state, 'npc', `${Utils.pick(npc.dualTexts)}（修为 +${expGain}${insightGain > 0 ? `，悟道 +${insightGain}` : ''}，好感 +${delta}）`);
      return { ok: true, expGain, insightGain, delta };
    },

    sparNpc(state, npcId) {
      const npc = Data.NPCS[npcId];
      const rec = state.npcs[npcId];
      if (!npc || !rec || !rec.met || !npc.spar) return { ok: false, msg: '对方不善切磋' };
      const cost = 8;
      if (state.player.energy < cost) return { ok: false, msg: `切磋需精力 ${cost} 点。` };
      state.player.energy -= cost;
      // 当主角境界显著高于 NPC 初始切磋面板时，自动同步为随境切磋
      const realm = Data.getRealm(state.player.realmIndex);
      let opponent = npc.spar;
      if (realm.baseStats.maxHp * 1.1 > npc.spar.hp) {
        opponent = {
          name: `${npc.name}（随境演法 · ${realm.name}）`,
          hp: Math.round(realm.baseStats.maxHp * 1.35),
          atk: Math.round(realm.baseStats.atk * 1.05),
          def: Math.round(realm.baseStats.def * 1.0),
          spd: Math.round(realm.baseStats.spd * 1.02),
          exp: Math.round(Math.max(npc.spar.exp, realm.cultivationRate * 55))
        };
      }
      const res = Engine.resolveCombat(state, null, { enemyObj: opponent, isSpar: true, showReport: true });
      const delta = res.win ? 6 : 3;
      rec.affinity += delta;
      Engine.recalcStats(state, false);
      return { ok: true, win: res.win, delta, scaled: opponent !== npc.spar };
    },

    bondNpc(state, npcId) {
      const npc = Data.NPCS[npcId];
      const rec = state.npcs[npcId];
      if (!npc || !rec || !rec.met) return { ok: false, msg: '尚未结识此人' };
      if (npc.romancable === false) return { ok: false, msg: `与【${npc.name}】以道友挚交相称更合心意。` };
      if (rec.companion) return { ok: false, msg: '你们早已结为道侣。' };
      const stage = Data.getBondStage(rec.affinity, false, npc.romancable);
      if (!stage.canBond) return { ok: false, msg: '需好感达到【倾心】（130）方可缔结道侣之约。' };
      if (Engine.getItemCount(state, 'gift_token') <= 0) {
        return { ok: false, msg: '需在坊市准备一枚【同心玉佩】作为信物。' };
      }
      Engine.removeItem(state, 'gift_token', 1);
      rec.companion = true;
      rec.affinity += 30;
      if (!state.mainCompanionId) state.mainCompanionId = npcId;
      Engine.recalcStats(state, true);
      Engine.addLog(state, 'break', `【红尘结契】${npc.bondText}你与【${npc.name}】正式结为道侣！`);
      state.activeCg = {
        kind: 'bond',
        kicker: '红尘结契 · 道侣同心',
        title: `${state.player.name} × ${npc.name}`,
        poem: '“死生契阔，与子成说；仙路漫漫，与子同行。”',
        image: 'assets/img/cg_bond.jpg',
        fallbackImage: 'assets/img/zone_luoxia.jpg',
        portrait: `assets/img/${npc.id}.jpg`,
        text: npc.bondText
      };
      return { ok: true };
    },

    dateNpc(state, npcId) {
      const npc = Data.NPCS[npcId];
      const rec = state.npcs[npcId];
      if (!npc || !rec || !rec.met || !rec.companion) return { ok: false, msg: '需先结为道侣方可同游雅约。' };
      const now = Date.now();
      const cd = Data.COMPANION_DATE_CD_MS || 120000;
      if (now - (rec.lastDateAt || 0) < cd) {
        const left = Math.ceil((cd - (now - rec.lastDateAt)) / 1000);
        return { ok: false, msg: `方才刚同游归来，${left} 秒后再相约吧。` };
      }
      const cost = 12;
      if (state.player.energy < cost) return { ok: false, msg: `同游需精力 ${cost} 点。` };
      state.player.energy -= cost;
      rec.lastDateAt = now;

      const pool = (Data.COMPANION_DATES && Data.COMPANION_DATES[npcId]) || [`你与${npc.name}并肩漫步山野，心境一片宁和。`];
      let idx = Math.floor(Math.random() * pool.length);
      if (pool.length > 1 && idx === rec.lastDateIdx) idx = (idx + 1) % pool.length;
      rec.lastDateIdx = idx;
      const scene = pool[idx];

      const major = Data.getRealm(state.player.realmIndex).majorIndex || 0;
      const delta = Math.round(Utils.randInt(15, 22) * Engine.getAffinityMult(state));
      const insightGain = Math.round((12 + major * 8) * (0.9 + Math.random() * 0.25));
      rec.affinity += delta;
      state.player.insight += insightGain;

      const prevSec = state.player.seclusionBonus || 0;
      const nextSec = Utils.clamp(prevSec + 0.03, 0, 0.15);
      state.player.seclusionBonus = nextSec;
      const breakAdded = Math.round((nextSec - prevSec) * 100);

      if (state.flasks && Array.isArray(state.flasks.equipped)) {
        if (!state.flasks.charges) state.flasks.charges = {};
        state.flasks.equipped.forEach((fid) => {
          if (fid) state.flasks.charges[fid] = Math.min(100, (state.flasks.charges[fid] || 0) + 50);
        });
      }

      Engine.recalcStats(state, true);
      state.player.hp = state.computed.maxHp;
      state.player.mp = state.computed.maxMp;
      Engine.addLog(
        state,
        'npc',
        `【道侣同游】${scene}（好感 +${delta}，悟道 +${insightGain}${breakAdded > 0 ? `，突破率 +${breakAdded}%` : ''}，气血灵力全满，灵葫芦充能 +50）`
      );
      return { ok: true, scene, delta, insightGain, breakAdded };
    },

    claimCompanionGift(state, npcId) {
      const npc = Data.NPCS[npcId];
      const rec = state.npcs[npcId];
      if (!npc || !rec || !rec.met || !rec.companion) return { ok: false, msg: '需先结为道侣方可收取私礼。' };
      const now = Date.now();
      const cd = Data.COMPANION_GIFT_CD_MS || 600000;
      if (now - (rec.lastGiftFromAt || 0) < cd) {
        const left = Math.ceil((cd - (now - rec.lastGiftFromAt)) / 1000);
        const mins = Math.floor(left / 60);
        const secs = left % 60;
        return { ok: false, msg: `下一份传音私礼仍在筹备中（余 ${mins > 0 ? `${mins}分` : ''}${secs}秒）。` };
      }
      rec.lastGiftFromAt = now;

      const major = Data.getRealm(state.player.realmIndex).majorIndex || 0;
      const rewards = [];
      const giveItem = (itemId, count) => {
        const it = Data.ITEMS[itemId];
        if (!it || count <= 0) return;
        Engine.addItem(state, itemId, count);
        rewards.push(`【${it.name}】×${count}`);
      };

      if (npcId === 'npc_su_qingqiu') {
        giveItem(major >= 3 ? 'pill_exp_l' : 'pill_exp_m', 1);
        giveItem('mat_spirit_herb', 2 + major);
      } else if (npcId === 'npc_shen_mochen') {
        const ins = 20 + major * 14;
        const st = 80 + major * 90;
        state.player.insight += ins;
        state.player.stones += st;
        rewards.push(`悟道 +${ins}`, `灵石 +${st}`);
        giveItem('pill_energy', 1);
      } else if (npcId === 'npc_yun_shu') {
        const st = 120 + major * 110;
        state.player.stones += st;
        rewards.push(`灵石 +${st}`);
        giveItem('pill_insight', 1);
      } else if (npcId === 'npc_bai_li') {
        giveItem(major >= 2 ? 'mat_frost_crystal' : 'mat_beast_core', 1 + Math.floor(major / 2));
        const st = 90 + major * 85;
        state.player.stones += st;
        rewards.push(`灵石 +${st}`);
      } else if (npcId === 'npc_xiao_lin') {
        giveItem('mat_beast_core', 1 + major);
        giveItem('pill_heal_s', 2);
        const ins = 14 + major * 10;
        state.player.insight += ins;
        rewards.push(`悟道 +${ins}`);
      } else {
        const st = 100 + major * 80;
        state.player.stones += st;
        rewards.push(`灵石 +${st}`);
      }

      const gotDivine = Utils.chance(0.10);
      if (gotDivine) giveItem('mat_divine_jade', 1);

      const delta = Math.round(5 * Engine.getAffinityMult(state));
      rec.affinity += delta;
      Engine.recalcStats(state, false);

      const cfg = Data.COMPANION_RETURN_GIFTS && Data.COMPANION_RETURN_GIFTS[npcId];
      const note = cfg && cfg.notes && cfg.notes.length ? Utils.pick(cfg.notes) : '“一点心意，盼君安好。”';
      Engine.addLog(state, 'npc', `【道侣私礼】收到【${npc.name}】寄来的锦囊：${note}获得 ${rewards.join('、')}（好感 +${delta}）`);
      return { ok: true, note, rewards, delta, gotDivine };
    },

    setMainCompanion(state, npcId) {
      const npc = Data.NPCS[npcId];
      const rec = state.npcs[npcId];
      if (!npc || !rec || !rec.met || !rec.companion) return { ok: false, msg: '仅可将已结契的道侣设为洞府主伴。' };
      if (state.mainCompanionId === npcId) {
        state.mainCompanionId = null;
        Engine.recalcStats(state, false);
        Engine.addLog(state, 'npc', `已取消【${npc.name}】的洞府主伴。`);
        return { ok: true, active: false };
      }
      state.mainCompanionId = npcId;
      Engine.recalcStats(state, false);
      Engine.addLog(state, 'npc', `【洞府同居】已将【${npc.name}】设为洞府主伴，其道侣加成额外提升 15%！`);
      return { ok: true, active: true };
    },

    replayBondCg(state, npcId) {
      const npc = Data.NPCS[npcId];
      const rec = state.npcs[npcId];
      if (!npc || !rec || !rec.met || !rec.companion) return { ok: false, msg: '尚未与对方缔结道侣之约。' };
      state.activeCg = {
        kind: 'bond',
        kicker: '红尘结契 · 往事重温',
        title: `${state.player.name} × ${npc.name}`,
        poem: '“死生契阔，与子成说；仙路漫漫，与子同行。”',
        image: 'assets/img/cg_bond.jpg',
        fallbackImage: 'assets/img/zone_luoxia.jpg',
        portrait: `assets/img/${npc.id}.jpg`,
        text: npc.bondText
      };
      return { ok: true };
    },

    ascend(state) {
      if (!Engine.canAscend(state)) {
        return { ok: false, msg: '需达到【化神圆满】并完成主线第五幕《仙门初启》方可飞升！' };
      }
      const companions = Engine.getCompanions(state);
      const closeFriends = Data.NPC_LIST.filter((n) => state.npcs[n.id] && state.npcs[n.id].met && state.npcs[n.id].affinity >= 70);
      const daoTitle = Engine.getDaoTitle(state);

      const relicCount = new Set(
        (state.gearBag || [])
          .map((g) => Data.ITEMS[g.templateId])
          .filter((t) => t && t.uniqueEffect)
          .map((t) => t.id)
      ).size;

      let endingId = 'end_solo';
      let endingTitle = '独断万古 · 孤剑登仙';
      let poem = '“一念斩开九重天，万古长夜独自行。”';
      let text = `你孑然一身踏上星光阶梯，回首下界山河，往昔风云尽数化作云烟。世人铭记了【${daoTitle}·${state.player.name}】的传说，从此九天之上多了一位威震四方的绝世真仙！`;

      if ((state.tribulation || 0) >= 5) {
        endingId = 'end_tribulation';
        endingTitle = '劫火成尊 · 逆天证道';
        poem = '“五重天劫铸我身，敢叫苍穹低眉听！”';
        text = `你在最高五阶天劫压制下硬撼九霄雷海，以无敌之姿踏碎仙门禁制！三界震动，【${daoTitle}·${state.player.name}】之名自此成为逆天证道的万古传说！`;
      } else if (companions.length > 0) {
        endingId = 'end_companion';
        endingTitle = '双宿飞升 · 眷侣仙缘';
        poem = '“不羡孤高独成仙，只愿携手共长生。”';
        const names = companions.map((m) => `【${m.name}】`).join('、');
        text = `霞光漫天，仙鹤齐鸣。你紧握${names}的手，在漫天星辉中并肩步入九天仙门。红尘未曾绊住你的道心，反而成就了【${daoTitle}·${state.player.name}】最为圆满的仙缘佳话！`;
      } else if (!(state.sect && state.sect.id) && relicCount >= 8) {
        endingId = 'end_wanderer';
        endingTitle = '逍遥散仙 · 绝世藏家';
        poem = '“不入宗门不受羁，怀揣万宝笑红尘。”';
        text = `你一生未受宗门拘束，踏遍苍溟五域集齐 ${relicCount} 件稀世异宝。飞升之日，你踏葫芦负古剑，在一众名门长老艳羡目光中潇洒登仙！`;
      } else if (closeFriends.length >= 4) {
        endingId = 'end_friends';
        endingTitle = '群仙同贺 · 红尘问道';
        poem = '“莫愁前路无知己，天下谁人不识君。”';
        const names = closeFriends.slice(0, 5).map((m) => `【${m.name}】`).join('、');
        text = `青云山巅群英汇聚，${names}等故人遥举灵酒为你送行。你含笑拱手作别，乘风化虹直入仙门。纵使身在上界，这段红尘情谊亦将流传千古！`;
      }

      if (!state.meta) state.meta = { ascensions: 0, endings: [], pastCompanions: [] };
      if (!state.meta.endings.includes(endingId)) state.meta.endings.push(endingId);
      state.flags.ascended_this_life = true;

      state.activeCg = {
        kind: 'ascension',
        kicker: `飞升结局 · 结局 ${state.meta.endings.length}/5`,
        title: endingTitle,
        poem,
        image: 'assets/img/cg_ascension.jpg',
        fallbackImage: 'assets/img/cg_breakthrough.jpg',
        text,
        summaryStats: [
          ['飞升道号', `${daoTitle} · ${state.player.name}`],
          ['历世轮回', `第 ${(state.meta.ascensions || 0) + 1} 世`],
          ['飞升寿元', `${Math.floor(state.player.age)} 岁`],
          ['累计斩妖', `${state.stats.kills || 0} 只`],
          ['探险 / 通关', `${state.stats.explores || 0} / ${state.stats.dungeonClears || 0}`],
          ['习得功法', `${Object.keys(state.skills.owned).length} / ${Data.SKILL_LIST.length}`],
          ['点亮天赋', `${state.talents.unlocked.length} / ${Data.TALENT_NODES.length}`],
          ['拥有异宝', `${relicCount} 种`],
          ['道侣 / 至交', `${companions.length} / ${closeFriends.length}`]
        ]
      };
      Engine.addLog(state, 'break', `【飞升成仙】恭喜达成结局《${endingTitle}》！`);
      return { ok: true, endingId, endingTitle, daoTitle };
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
