(function (global) {
  'use strict';
  const XT = global.XianTu;
  const { Engine, UI } = XT;

  let state = Engine.Storage.load();
  if (!state) {
    state = Engine.createInitialState('无名散修');
    Engine.Storage.save(state);
  } else {
    Engine.applyOfflineProgress(state);
  }
  XT.state = state;
  if (Engine.Audio) Engine.Audio.init(state.settings);

  function sfx(name) {
    if (Engine.Audio) Engine.Audio.play(name);
  }

  function syncAudioMood() {
    if (!Engine.Audio) return;
    const pref = state.settings.bgmTrack || 'auto';
    if (pref !== 'auto') {
      Engine.Audio.setTrack(pref);
      return;
    }
    if (state.activeCg) {
      if (state.activeCg.kind === 'bond') { Engine.Audio.setTrack('bond'); return; }
      if (state.activeCg.kind === 'reincarnation') { Engine.Audio.setTrack('reincarnation'); return; }
      if (state.activeCg.kind === 'ascension' || state.activeCg.kind === 'story') { Engine.Audio.setTrack('sky'); return; }
    }
    if (state.activeDungeon) {
      const isBossRoom = state.activeDungeon.room && state.activeDungeon.room.type === 'boss';
      Engine.Audio.setTrack(isBossRoom ? 'boss' : 'battle');
      return;
    }
    if ((state.tribulation || 0) >= 3 && state.idle.enabled && state.idle.mode === 'hunt') {
      Engine.Audio.setTrack('boss');
      return;
    }
    const zone = XT.Data.getZone(state.idle.zoneId);
    if (zone.id === 'zone_star') {
      Engine.Audio.setTrack('star');
      return;
    }
    if (state.idle.enabled && state.idle.mode === 'cultivate') {
      if (zone.domainId === 'dom_sky') Engine.Audio.setTrack('sky');
      else if (zone.domainId === 'dom_north' || zone.domainId === 'dom_mine') Engine.Audio.setTrack('mystic');
      else Engine.Audio.setTrack('calm');
      return;
    }
    const map = {
      dom_east: 'east',
      dom_dusk: 'dusk',
      dom_mine: 'mystic',
      dom_north: 'mystic',
      dom_sky: 'sky'
    };
    Engine.Audio.setTrack(map[zone.domainId] || 'calm');
  }

  function saveQuiet() {
    Engine.Storage.save(state);
  }

  function setMobileView(view) {
    const grid = document.getElementById('main-grid');
    if (grid) grid.setAttribute('data-mobile-view', view);
    document.querySelectorAll('#mobile-nav .mobile-nav-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.mobileTarget === view);
    });
  }

  function focusCenterOnMobile() {
    if (global.innerWidth <= 860) setMobileView('center');
  }

  function handleAction(el) {
    const act = el.dataset.action;
    if (!act) return;
    let res = null;

    switch (act) {
      case 'rename': {
        const next = global.prompt('请输入你的新道号（最多12字）：', state.player.name);
        if (next !== null) res = Engine.Actions.rename(state, next);
        break;
      }
      case 'toggle-pill':
        state.settings.useBreakPill = Boolean(el.checked);
        break;
      case 'toggle-auto-break':
        state.settings.autoBreakMinor = Boolean(el.checked);
        break;
      case 'toggle-auto-zone':
        state.settings.autoSwitchZone = Boolean(el.checked);
        if (state.settings.autoSwitchZone) {
          Engine.resetIdleRetreat(state);
          const sw = Engine.tryAutoSwitchZone ? Engine.tryAutoSwitchZone(state) : null;
          if (sw && sw.switched) {
            sfx(sw.clearedGuardian ? 'break' : 'click');
            syncAudioMood();
            UI.toast(`已恢复自动切区，前往【${sw.zone.name}】`);
          } else {
            UI.toast('已开启自动切区（收益开始下降时切换）');
          }
        } else {
          UI.toast('已关闭自动切区，停留在当前区域');
        }
        break;
      case 'toggle-auto-sell':
        if (el.dataset.rarity === 'common') state.settings.autoSellCommon = Boolean(el.checked);
        if (el.dataset.rarity === 'spirit') state.settings.autoSellSpirit = Boolean(el.checked);
        if (el.dataset.rarity === 'mystic') state.settings.autoSellMystic = Boolean(el.checked);
        break;
      case 'set-dungeon-mods':
        state.settings.dungeonModCount = Math.max(0, Math.min(3, Number(el.value) || 0));
        break;
      case 'choose-fate':
        res = Engine.Actions.chooseFate(state, el.dataset.fate);
        if (res && res.ok) { Engine.resetIdleRetreat(state); sfx('break'); UI.toast(`择定命格【${res.fate.name}】！`); }
        break;
      case 'reroll-fate':
        res = Engine.Actions.rerollFate(state);
        if (res && res.ok) sfx('click');
        break;
      case 'upgrade-estate':
        res = Engine.Actions.upgradeEstate(state, el.dataset.building);
        if (res && res.ok) { sfx('levelup'); UI.toast(`【${res.name}】升至 ${res.level} 级！`); }
        break;
      case 'divine-gear':
        res = Engine.Actions.divineGear(state, el.dataset.uid);
        if (res && res.ok) { sfx('epiphany'); UI.toast('造化祝福完成，词条数值已刷新！'); }
        break;
      case 'challenge-tower':
        res = Engine.Actions.challengeTower(state);
        if (res && res.ok) {
          sfx(res.win ? 'break' : 'hit');
          UI.toast(res.win ? `攻克镇妖塔第 ${res.floor} 层！` : `第 ${res.floor} 层挑战惜败`);
          focusCenterOnMobile();
        }
        break;
      case 'breakthrough':
        res = Engine.Actions.breakthrough(state);
        if (res && res.ok) {
          sfx(res.success ? 'break' : 'fail');
          UI.toast(res.success ? `突破成功！晋入【${res.nextRealm.name}】` : '突破受阻，道心更坚');
        }
        break;
      case 'dismiss-offline':
        state.offlineReport = null;
        break;
      case 'dismiss-report':
        state.lastBattleReport = null;
        break;
      case 'close-cg':
        state.activeCg = null;
        syncAudioMood();
        break;
      case 'ascend':
        res = Engine.Actions.ascend(state);
        if (res && res.ok) { sfx('break'); syncAudioMood(); }
        break;
      case 'reincarnate':
        if (!global.confirm('确定兵解轮回、开启新的一世吗？（将永久继承轮回加成与全部已解锁辅助符文）')) return;
        state = Engine.createReincarnatedState(state);
        XT.state = state;
        sfx('break');
        syncAudioMood();
        UI.toast(`轮回重修 · 第 ${(state.meta.ascensions || 0) + 1} 世开启！`);
        break;
      case 'toggle-idle':
        res = Engine.Actions.toggleIdle(state);
        if (res && res.ok) {
          sfx('click');
          syncAudioMood();
          UI.toast(res.enabled ? '已开启系统托管' : '已关闭托管，可外出历练');
        }
        break;
      case 'set-mode':
        Engine.Actions.setMode(state, el.dataset.mode);
        sfx('click');
        syncAudioMood();
        break;
      case 'set-focus-skill':
        Engine.Actions.setFocusSkill(state, el.value);
        break;
      case 'set-rest-pct':
        state.idle.autoRestPct = Math.max(0.15, Math.min(0.8, Number(el.value) || 0.3));
        break;
      case 'toggle-keep-t1':
        state.settings.keepT1OnSell = Boolean(el.checked);
        break;
      case 'toggle-hide-owned':
        state.settings.hideOwnedShop = Boolean(el.checked);
        break;
      case 'shop-rarity':
        UI.shopRarity = el.dataset.rarity || 'all';
        break;
      case 'set-zone':
        res = Engine.Actions.setZone(state, el.dataset.zone);
        if (res && res.ok) {
          sfx('click');
          syncAudioMood();
          if (res.pausedAuto) UI.toast(`已返回【${XT.Data.getZone(el.dataset.zone).name}】，已暂停自动切区`);
        }
        break;
      case 'challenge-guardian':
        res = Engine.Actions.challengeZoneGuardian(state, el.dataset.zone);
        if (res && res.ok) {
          sfx(res.win ? 'break' : 'hit');
          syncAudioMood();
          focusCenterOnMobile();
          UI.toast(res.win ? `叩关成功！已开荒【${res.zone.name}】` : '叩关惜败，请强化 Build 后再试！');
        }
        break;
      case 'retry-hunt':
        res = Engine.Actions.retryIdleHunt(state);
        if (res && res.ok) { sfx('click'); syncAudioMood(); }
        break;
      case 'explore':
        state.lastBattleReport = null;
        res = Engine.Actions.explore(state, { autoPauseIdle: true });
        if (res && res.ok) {
          sfx('event');
          syncAudioMood();
          focusCenterOnMobile();
          if (res.pausedIdle) UI.toast('已自动暂停托管，启程连环历练（4幕）');
        }
        break;
      case 'event-choice':
        res = Engine.Actions.chooseEventOption(state, Number(el.dataset.index));
        if (res && res.ok) {
          sfx((res.summary && (res.summary.boon || res.summary.buff)) ? 'epiphany' : 'click');
          if (res.summary && res.summary.boon) UI.toast(`✦ 觉醒本世道痕【${res.summary.boon.name}】！`);
          else if (res.summary && res.summary.buff) UI.toast(`✦ 获得灵佑【${res.summary.buff.name}】！`);
          if (res.expedition && res.expedition.phase === 'done' && res.expedition.completionBonus && res.expedition.completionBonus.boonName) {
            UI.toast(`★ 远行圆满！觉醒道痕【${res.expedition.completionBonus.boonName}】`);
          }
        }
        break;
      case 'expedition-next':
        res = Engine.Actions.nextExpeditionStep(state);
        if (res && res.ok) { sfx('event'); focusCenterOnMobile(); }
        break;
      case 'expedition-end':
        res = Engine.Actions.endExpedition(state);
        if (res && res.ok) { sfx('click'); }
        break;
      case 'expedition-resume-idle':
        res = Engine.Actions.endExpedition(state, { resumeIdle: true });
        if (res && res.ok) { sfx('click'); syncAudioMood(); UI.toast('已结束历练并恢复全自动托管'); }
        break;
      case 'expedition-use-energy':
        res = Engine.Actions.useItem(state, 'pill_energy');
        if (res && res.ok) { sfx('heal'); UI.toast('已饮用【回神露】，精力恢复 +32'); }
        break;
      case 'expedition-focus':
        focusCenterOnMobile();
        break;
      case 'quest-go':
        res = Engine.Actions.goToMainQuest(state);
        if (res && res.ok) {
          sfx('event');
          syncAudioMood();
          focusCenterOnMobile();
          UI.toast('已前往主线区域，推进剧情！');
        } else if (res && res.needGuardian && res.zoneId) {
          UI.currentTab = 'idle';
          document.querySelectorAll('#main-tabs .tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === 'idle'));
          if (global.innerWidth <= 860) setMobileView('right');
        }
        break;
      case 'show-tip':
        if (el.dataset.tip) UI.toast(el.dataset.tip);
        break;
      case 'enter-dungeon':
        state.lastBattleReport = null;
        res = Engine.Actions.enterDungeon(state, el.dataset.dungeon);
        if (res && res.ok) { sfx('event'); syncAudioMood(); focusCenterOnMobile(); }
        break;
      case 'sweep-dungeon':
        res = Engine.Actions.sweepDungeon(state, el.dataset.dungeon);
        if (res && res.ok) { sfx('loot'); UI.toast(`扫荡完成：修为 +${res.expG} · 灵石 +${res.stoneG}`); }
        break;
      case 'dungeon-proceed':
        res = Engine.Actions.dungeonProceed(state);
        if (res && res.ended && res.win) { sfx('break'); UI.toast('秘境通关，满载而归！'); }
        else if (res && res.ok) sfx('hit');
        syncAudioMood();
        break;
      case 'dungeon-retreat':
        Engine.Actions.dungeonRetreat(state);
        sfx('click');
        syncAudioMood();
        UI.toast('已安全撤离秘境');
        break;
      case 'equip-skill':
        Engine.Actions.equipSkill(state, el.dataset.skill);
        break;
      case 'upgrade-skill':
        res = Engine.Actions.upgradeSkill(state, el.dataset.skill);
        if (res && res.ok) { Engine.resetIdleRetreat(state); sfx('levelup'); UI.toast('功法参悟精进！'); }
        break;
      case 'set-active-skill':
        Engine.Actions.setActiveSkill(state, el.dataset.slot, el.value);
        break;
      case 'set-support-slot':
        Engine.Actions.setSupportSlot(state, el.dataset.slot, el.dataset.sub, el.value);
        break;
      case 'set-skill-cond':
        Engine.Actions.setSkillCondition(state, el.dataset.slot, el.value);
        break;
      case 'skill-subtab':
        UI.skillSubTab = el.dataset.sub || 'main';
        break;
      case 'adv-subtab':
        UI.advSubTab = el.dataset.sub || 'explore';
        break;
      case 'choose-asc':
        res = Engine.Actions.chooseAscendancy(state, el.dataset.asc);
        if (res && res.ok) { sfx('ascend'); UI.toast(`已择定本命道统【${res.asc.name}】！`); }
        break;
      case 'challenge-asc-trial':
        res = Engine.Actions.challengeAscTrial(state, el.dataset.idx);
        if (res && res.ok) {
          sfx(res.win ? 'break' : 'hit');
          focusCenterOnMobile();
          UI.toast(res.win ? `问心成功！获升华点 +1` : '试炼惜败，请调整 Build 后再试');
        }
        break;
      case 'unlock-asc-node':
        res = Engine.Actions.unlockAscNode(state, el.dataset.node);
        if (res && res.ok) { sfx('ascend'); UI.toast(`觉醒【${res.node.name}】！`); }
        break;
      case 'reset-asc':
        if (!global.confirm('确定花费 120 灵石重置本命道统升华节点吗？')) return;
        res = Engine.Actions.resetAscNodes(state);
        if (res && res.ok) { sfx('click'); UI.toast(`已返还 ${res.refunded} 点升华点`); }
        break;
      case 'unlock-atlas':
        res = Engine.Actions.unlockAtlasNode(state, el.dataset.node);
        if (res && res.ok) { sfx('ascend'); UI.toast(`已激活图谱【${res.node.name}】`); }
        break;
      case 'reset-atlas':
        if (!global.confirm('确定花费 100 灵石重置异界图谱吗？')) return;
        res = Engine.Actions.resetAtlas(state);
        if (res && res.ok) { sfx('click'); UI.toast('异界图谱已重置'); }
        break;
      case 'buy-flask':
        res = Engine.Actions.buyFlask(state, el.dataset.flask);
        if (res && res.ok) { sfx('flask'); UI.toast(`购入灵葫芦【${res.flask.name}】`); }
        break;
      case 'equip-flask':
        res = Engine.Actions.equipFlask(state, el.dataset.slot, el.dataset.flask);
        if (res && res.ok) sfx('flask');
        break;
      case 'set-fuse-a':
        UI.fuseA = el.value;
        UI.fuseB = '';
        break;
      case 'set-fuse-b':
        UI.fuseB = el.value;
        break;
      case 'recombine-gear':
        if (!global.confirm('确定融合这两件装备吗？副胚 B 将被消耗，各自锁定的 1 条词条将优先共同继承。')) return;
        res = Engine.Actions.recombineGear(state, el.dataset.a, el.dataset.b);
        if (res && res.ok) {
          UI.fuseA = res.gear.uid;
          UI.fuseB = '';
          sfx('fuse');
          UI.toast(`融合成功：【${Engine.getGearDisplayName(res.gear)}】！`);
        }
        break;
      case 'set-heirloom':
        res = Engine.Actions.setHeirloom(state, el.dataset.uid);
        if (res && res.ok) { sfx('lock'); UI.toast(res.cleared ? '已取消本命器绑定' : '已绑定为本命器（轮回继承）'); }
        break;
      case 'set-tribulation':
        res = Engine.Actions.setTribulation(state, el.value);
        if (res && res.ok) { sfx('ascend'); syncAudioMood(); UI.toast(res.level > 0 ? `已开启天劫压制 · ${res.level} 阶` : '已关闭天劫压制'); }
        break;
      case 'open-talents': {
        const tm = document.getElementById('talent-modal');
        if (tm) {
          UI.selectedTalentId = UI.selectedTalentId || 't_start';
          tm.classList.remove('hidden');
          UI.renderTalentModal(state, UI.selectedTalentId);
        }
        return;
      }
      case 'unlock-talent':
        res = Engine.Actions.unlockTalent(state, el.dataset.talent);
        if (res && res.ok) { sfx('epiphany'); UI.toast(`已点亮【${res.node.name}】`); }
        UI.renderAll(state);
        UI.renderTalentModal(state, el.dataset.talent);
        saveQuiet();
        return;
      case 'reset-talents':
        if (!global.confirm('确定重塑《万象道图》并返还所有已点天赋点吗？')) return;
        res = Engine.Actions.resetTalents(state);
        if (res && res.ok) UI.toast(`已返还 ${res.refunded} 点天赋点`);
        UI.selectedTalentId = 't_start';
        UI.renderAll(state);
        UI.renderTalentModal(state, 't_start');
        saveQuiet();
        return;
      case 'filter-talent-branch': {
        const bk = el.dataset.branch;
        UI.talentBranchFilter = UI.talentBranchFilter === bk ? null : bk;
        UI.renderTalentModal(state);
        return;
      }
      case 'test-dummy':
        res = Engine.Actions.testDummy(state);
        if (res && res.ok) { UI.toast(`演武结束：均伤 ${res.dps}/回合`); focusCenterOnMobile(); }
        break;
      case 'equip-gear':
        res = Engine.Actions.equipGear(state, el.dataset.uid);
        if (res && res.ok) sfx('equip');
        break;
      case 'reforge-gear': {
        const mode = el.dataset.mode || 'all';
        res = Engine.Actions.reforgeGear(state, el.dataset.uid, mode);
        if (res && res.ok) { sfx('equip'); UI.toast(`${mode === 'prefix' ? '前缀' : mode === 'suffix' ? '后缀' : '全部'}洗练完成（-${res.cost}）`); }
        break;
      }
      case 'augment-gear':
        res = Engine.Actions.augmentGear(state, el.dataset.uid);
        if (res && res.ok) { sfx('epiphany'); UI.toast(`增幅成功！获得 T${res.added.tier} 词条`); }
        break;
      case 'lock-affix':
        Engine.Actions.toggleLockAffix(state, el.dataset.uid, el.dataset.affix);
        sfx('lock');
        break;
      case 'upgrade-gear':
        res = Engine.Actions.upgradeGearRarity(state, el.dataset.uid);
        if (res && res.ok) { sfx('break'); UI.toast('法器升阶成功！'); }
        break;
      case 'bag-subtab':
        UI.bagSubTab = el.dataset.sub || 'gear';
        break;
      case 'brew-pill':
        res = Engine.Actions.brewPill(state, el.dataset.recipe);
        if (res && res.ok) { sfx('brew'); UI.toast(`${res.isDouble ? '双倍出丹！' : ''}炼成【${res.name}】×${res.qty}`); }
        break;
      case 'brew-pill-batch':
        res = Engine.Actions.brewPillBatch(state, el.dataset.recipe, el.dataset.qty);
        if (res && res.ok) { sfx('brew'); UI.toast(`批量炼丹 ${res.times} 炉，获【${res.name}】×${res.totalQty}`); }
        break;
      case 'join-sect':
        res = Engine.Actions.joinSect(state, el.dataset.sect);
        if (res && res.ok) { sfx('break'); UI.toast(`已拜入【${res.sect.name}】`); }
        break;
      case 'leave-sect':
        if (!global.confirm('确定花 100 灵石脱离当前宗门吗？（未花费贡献将清零）')) return;
        res = Engine.Actions.leaveSect(state);
        if (res && res.ok) UI.toast('已脱离宗门');
        break;
      case 'sect-task':
        res = Engine.Actions.sectTask(state);
        if (res && res.ok) { sfx('loot'); UI.toast(`巡山完成：贡献 +${res.contrib}`); }
        break;
      case 'sect-stipend':
        res = Engine.Actions.sectStipend(state);
        if (res && res.ok) { sfx('loot'); UI.toast(`领取俸禄 +${res.stones} 灵石`); }
        break;
      case 'promote-sect':
        res = Engine.Actions.promoteSect(state);
        if (res && res.ok) { sfx('break'); UI.toast(`恭喜晋升为【${res.rank.name}】！`); }
        break;
      case 'buy-sect-item':
        res = Engine.Actions.buySectItem(state, el.dataset.entry);
        if (res && res.ok) { sfx('loot'); UI.toast('兑换成功'); }
        break;
      case 'wv-subtab':
        UI.renderWorldviewModal(state, el.dataset.sub || 'world');
        return;
      case 'claim-ach':
        res = Engine.Actions.claimAchievement(state, el.dataset.ach);
        if (res && res.ok) { sfx('epiphany'); UI.toast(`领取成就《${res.ach.name}》奖励！`); }
        UI.renderAll(state);
        UI.renderWorldviewModal(state, 'ach');
        saveQuiet();
        return;
      case 'save-preset':
        Engine.Actions.saveSkillPreset(state, el.dataset.idx);
        sfx('click');
        UI.toast(`已保存至方案 ${Number(el.dataset.idx) + 1}`);
        break;
      case 'load-preset':
        res = Engine.Actions.loadSkillPreset(state, el.dataset.idx);
        if (res && res.ok) { Engine.resetIdleRetreat(state); sfx('equip'); UI.toast(`已切换至方案 ${Number(el.dataset.idx) + 1}`); }
        break;
      case 'bag-filter':
        UI.bagFilter = el.dataset.slot || 'all';
        break;
      case 'sell-rarity':
        res = Engine.Actions.sellByRarity(state, el.dataset.rarity);
        if (res && res.ok) UI.toast(`售出 ${res.count} 件，获灵石 +${res.total}`);
        break;
      case 'lock-gear':
        Engine.Actions.toggleLockGear(state, el.dataset.uid);
        break;
      case 'sell-gear':
        res = Engine.Actions.sellGear(state, el.dataset.uid);
        break;
      case 'use-item':
        res = Engine.Actions.useItem(state, el.dataset.item);
        break;
      case 'use-item-batch':
        res = Engine.Actions.useItemBatch(state, el.dataset.item, el.dataset.qty);
        if (res && res.ok) UI.toast(`已服用【${res.name}】×${res.used}${res.stoppedMsg ? `（${res.stoppedMsg}）` : ''}`);
        break;
      case 'unequip':
        Engine.Actions.unequip(state, el.dataset.slot);
        break;
      case 'sell-item':
        res = Engine.Actions.sellItem(state, el.dataset.item, Number(el.dataset.qty) || 1);
        if (res && res.ok && Number(el.dataset.qty) > 1) UI.toast(`售出得灵石 +${res.gain}`);
        break;
      case 'sell-dup-books':
        res = Engine.Actions.sellDuplicateBooksAndRunes(state);
        if (res && res.ok) { sfx('loot'); UI.toast(`清理 ${res.count} 件，获灵石 +${res.total}`); }
        break;
      case 'sell-junk':
        res = Engine.Actions.sellCommonJunk(state);
        if (res && res.ok) UI.toast(`售出 ${res.count} 件，获灵石 +${res.total}`);
        break;
      case 'buy-item':
        res = Engine.Actions.buyItem(state, el.dataset.slot !== undefined ? Number(el.dataset.slot) : el.dataset.item);
        if (res && res.ok) { sfx('loot'); UI.toast('购入成功'); }
        break;
      case 'refresh-shop':
        res = Engine.Actions.refreshShop(state);
        if (res && res.ok) { sfx('click'); UI.toast('坊市货架已刷新！'); }
        break;
      case 'shop-filter':
        UI.shopFilter = el.dataset.filter || 'all';
        break;
      case 'skill-filter':
        UI.skillFilter = el.dataset.slot || 'all';
        break;
      case 'npc-chat':
        res = Engine.Actions.chatNpc(state, el.dataset.npc);
        if (res && res.ok) UI.toast(`好感 +${res.delta}`);
        break;
      case 'npc-spar':
        res = Engine.Actions.sparNpc(state, el.dataset.npc);
        if (res && res.ok) { UI.toast(res.win ? `切磋胜出！好感 +${res.delta}` : `切磋惜败，好感 +${res.delta}`); focusCenterOnMobile(); }
        break;
      case 'npc-gift':
        res = Engine.Actions.giftNpc(state, el.dataset.npc, el.dataset.item);
        if (res && res.ok) UI.toast(`${res.isFav ? '对方十分欢喜！' : ''}好感 +${res.delta}`);
        break;
      case 'npc-dual':
        res = Engine.Actions.dualCultivate(state, el.dataset.npc);
        if (res && res.ok) UI.toast(`共修得修为 +${res.expGain}${res.insightGain ? ` · 悟道 +${res.insightGain}` : ''}`);
        break;
      case 'npc-bond':
        res = Engine.Actions.bondNpc(state, el.dataset.npc);
        if (res && res.ok) { sfx('bond'); syncAudioMood(); UI.toast('恭喜喜结道侣！'); }
        break;
      case 'npc-date':
        res = Engine.Actions.dateNpc(state, el.dataset.npc);
        if (res && res.ok) {
          sfx('bond');
          UI.toast(`同游归来！好感 +${res.delta} · 悟道 +${res.insightGain}`);
        }
        break;
      case 'npc-claim-gift':
        res = Engine.Actions.claimCompanionGift(state, el.dataset.npc);
        if (res && res.ok) {
          sfx('loot');
          UI.toast(`收到道侣私礼！${res.gotDivine ? '✦附赠造化玉！' : `好感 +${res.delta}`}`);
        }
        break;
      case 'npc-set-main':
        res = Engine.Actions.setMainCompanion(state, el.dataset.npc);
        if (res && res.ok) {
          sfx('click');
          UI.toast(res.active ? '已设为洞府主伴（加成 +15%）' : '已取消洞府主伴');
        }
        break;
      case 'npc-replay-cg':
        res = Engine.Actions.replayBondCg(state, el.dataset.npc);
        if (res && res.ok) { sfx('bond'); syncAudioMood(); }
        break;
      default:
        return;
    }

    if (res && res.ok === false && res.msg) {
      UI.toast(res.msg);
    }

    UI.renderAll(state);
    saveQuiet();
  }

  document.addEventListener('click', (e) => {
    if (Engine.Audio) Engine.Audio.unlock();
    const mobBtn = e.target.closest('#mobile-nav .mobile-nav-btn');
    if (mobBtn) {
      setMobileView(mobBtn.dataset.mobileTarget);
      return;
    }
    const tabBtn = e.target.closest('#main-tabs .tab');
    if (tabBtn) {
      UI.currentTab = tabBtn.dataset.tab;
      UI.renderTab(state);
      return;
    }
    const filterBtn = e.target.closest('#log-filters .chip');
    if (filterBtn) {
      state.settings.logFilter = filterBtn.dataset.filter;
      document.querySelectorAll('#log-filters .chip').forEach((c) => c.classList.toggle('active', c === filterBtn));
      UI.renderLogs(state, true);
      saveQuiet();
      return;
    }
    const actionEl = e.target.closest('[data-action]');
    if (actionEl && !actionEl.disabled && actionEl.tagName !== 'INPUT' && actionEl.tagName !== 'SELECT') {
      handleAction(actionEl);
    }
  });

  document.addEventListener('change', (e) => {
    const actionEl = e.target.closest('input[data-action], select[data-action]');
    if (actionEl) handleAction(actionEl);
  });

  // 顶部与弹窗按钮
  document.getElementById('btn-bgm').addEventListener('click', () => {
    const next = state.settings.bgmEnabled === false;
    state.settings.bgmEnabled = next;
    if (Engine.Audio) Engine.Audio.setBgmEnabled(next);
    syncAudioMood();
    UI.renderTop(state);
    saveQuiet();
  });

  document.getElementById('btn-sfx').addEventListener('click', () => {
    const next = state.settings.sfxEnabled === false;
    state.settings.sfxEnabled = next;
    if (Engine.Audio) Engine.Audio.setSfxEnabled(next);
    if (next) sfx('click');
    UI.renderTop(state);
    saveQuiet();
  });

  document.getElementById('btn-theme').addEventListener('click', () => {
    state.settings.theme = state.settings.theme === 'dark' ? 'light' : 'dark';
    UI.renderAll(state);
    saveQuiet();
    UI.toast(state.settings.theme === 'dark' ? '已切换为【墨夜玄金】' : '已切换为【宣纸水墨】');
  });

  const wvModal = document.getElementById('worldview-modal');
  document.getElementById('btn-worldview').addEventListener('click', () => {
    UI.renderWorldviewModal(state);
    wvModal.classList.remove('hidden');
  });
  document.getElementById('btn-close-worldview').addEventListener('click', () => {
    wvModal.classList.add('hidden');
  });
  wvModal.addEventListener('click', (e) => {
    if (e.target === wvModal) wvModal.classList.add('hidden');
  });

  document.getElementById('btn-clear-logs').addEventListener('click', () => {
    state.logs = [];
    UI.renderLogs(state, true);
    saveQuiet();
  });

  const modal = document.getElementById('save-modal');
  const textarea = document.getElementById('save-textarea');
  const volSlider = document.getElementById('volume-slider');
  const volLabel = document.getElementById('volume-label');
  const topVolSlider = document.getElementById('top-volume-slider');
  const topVolVal = document.getElementById('top-volume-val');
  const bgmVolSlider = document.getElementById('bgm-volume-slider');
  const bgmVolLabel = document.getElementById('bgm-volume-label');
  const sfxVolSlider = document.getElementById('sfx-volume-slider');
  const sfxVolLabel = document.getElementById('sfx-volume-label');
  const bgmSelect = document.getElementById('bgm-select');
  const fontSizeSelect = document.getElementById('font-size-select');

  function applyFontSize(val) {
    const allowed = ['auto', 'sm', 'md', 'lg', 'xl', 'xxl'];
    const v = allowed.includes(val) ? val : 'auto';
    document.documentElement.setAttribute('data-font-size', v);
    if (fontSizeSelect) fontSizeSelect.value = v;
  }
  applyFontSize(state.settings.fontSize || 'auto');
  if (fontSizeSelect) {
    fontSizeSelect.addEventListener('change', () => {
      state.settings.fontSize = fontSizeSelect.value || 'auto';
      applyFontSize(state.settings.fontSize);
      saveQuiet();
    });
  }

  function syncVolUi() {
    const pct = Math.round((typeof state.settings.volume === 'number' ? state.settings.volume : 0.35) * 100);
    const bgmPct = Math.round((typeof state.settings.bgmVolume === 'number' ? state.settings.bgmVolume : 1) * 100);
    const sfxPct = Math.round((typeof state.settings.sfxVolume === 'number' ? state.settings.sfxVolume : 1) * 100);
    if (volSlider) volSlider.value = String(pct);
    if (volLabel) volLabel.textContent = `${pct}%`;
    if (topVolSlider) topVolSlider.value = String(pct);
    if (topVolVal) topVolVal.textContent = `${pct}%`;
    if (bgmVolSlider) bgmVolSlider.value = String(bgmPct);
    if (bgmVolLabel) bgmVolLabel.textContent = `${bgmPct}%`;
    if (sfxVolSlider) sfxVolSlider.value = String(sfxPct);
    if (sfxVolLabel) sfxVolLabel.textContent = `${sfxPct}%`;
    if (bgmSelect && Engine.Audio) {
      if (bgmSelect.options.length === 0) {
        const autoOpt = document.createElement('option');
        autoOpt.value = 'auto';
        autoOpt.textContent = '自动随境切换（推荐）';
        bgmSelect.appendChild(autoOpt);
        for (const tr of Engine.Audio.TRACK_LIST) {
          const opt = document.createElement('option');
          opt.value = tr.id;
          opt.textContent = `${tr.name} — ${tr.desc}`;
          bgmSelect.appendChild(opt);
        }
      }
      bgmSelect.value = state.settings.bgmTrack || 'auto';
    }
  }
  syncVolUi();
  if (bgmSelect) {
    bgmSelect.addEventListener('change', () => {
      state.settings.bgmTrack = bgmSelect.value || 'auto';
      syncAudioMood();
      UI.renderTop(state);
      saveQuiet();
      UI.toast(bgmSelect.value === 'auto' ? '乐曲已设为：自动随境切换' : `正在播放：《${Engine.Audio.getTrackName()}》`);
    });
  }
  function onMasterVolInput(rawPct) {
    const pct = Math.max(0, Math.min(100, Number(rawPct) || 0));
    const val = pct / 100;
    state.settings.volume = val;
    if (volSlider) volSlider.value = String(pct);
    if (volLabel) volLabel.textContent = `${pct}%`;
    if (topVolSlider) topVolSlider.value = String(pct);
    if (topVolVal) topVolVal.textContent = `${pct}%`;
    if (Engine.Audio) Engine.Audio.setVolume(val);
  }
  [volSlider, topVolSlider].forEach((el) => {
    if (!el) return;
    el.addEventListener('input', () => onMasterVolInput(el.value));
    el.addEventListener('change', saveQuiet);
  });
  if (bgmVolSlider) {
    bgmVolSlider.addEventListener('input', () => {
      const pct = Math.max(0, Math.min(100, Number(bgmVolSlider.value) || 0));
      state.settings.bgmVolume = pct / 100;
      if (bgmVolLabel) bgmVolLabel.textContent = `${pct}%`;
      if (Engine.Audio) Engine.Audio.setBgmVolume(pct / 100);
    });
    bgmVolSlider.addEventListener('change', saveQuiet);
  }
  if (sfxVolSlider) {
    sfxVolSlider.addEventListener('input', () => {
      const pct = Math.max(0, Math.min(100, Number(sfxVolSlider.value) || 0));
      state.settings.sfxVolume = pct / 100;
      if (sfxVolLabel) sfxVolLabel.textContent = `${pct}%`;
      if (Engine.Audio) Engine.Audio.setSfxVolume(pct / 100);
    });
    sfxVolSlider.addEventListener('change', () => {
      saveQuiet();
      sfx('click');
    });
  }

  document.getElementById('btn-save-modal').addEventListener('click', () => {
    syncVolUi();
    modal.classList.remove('hidden');
  });
  document.getElementById('btn-close-modal').addEventListener('click', () => {
    modal.classList.add('hidden');
  });
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.add('hidden');
  });

  // 《万象道图》弹窗交互
  const talentModal = document.getElementById('talent-modal');
  const talentSvg = document.getElementById('talent-svg');
  const talentTooltip = document.getElementById('talent-tooltip');
  UI.selectedTalentId = UI.selectedTalentId || 't_start';
  let hoveredTalentId = null;

  function hideTalentTooltip() {
    hoveredTalentId = null;
    if (talentTooltip) talentTooltip.classList.add('hidden');
  }

  function positionTalentTooltip(clientX, clientY) {
    if (!talentTooltip || talentTooltip.classList.contains('hidden')) return;
    const pad = 12;
    const offset = 16;
    const rect = talentTooltip.getBoundingClientRect();
    let left = clientX + offset;
    let top = clientY + offset;
    if (left + rect.width + pad > global.innerWidth) {
      left = Math.max(pad, clientX - rect.width - offset);
    }
    if (top + rect.height + pad > global.innerHeight) {
      top = Math.max(pad, clientY - rect.height - offset);
    }
    talentTooltip.style.left = `${left}px`;
    talentTooltip.style.top = `${top}px`;
  }

  function showTalentTooltip(tid, clientX, clientY) {
    if (!talentTooltip || !tid) return;
    if (hoveredTalentId !== tid) {
      hoveredTalentId = tid;
      talentTooltip.innerHTML = UI.getTalentTooltipHtml(state, tid);
    }
    talentTooltip.classList.remove('hidden');
    if (typeof clientX === 'number' && typeof clientY === 'number') {
      positionTalentTooltip(clientX, clientY);
    }
  }

  function closeTalentModal() {
    hideTalentTooltip();
    talentModal.classList.add('hidden');
  }

  document.getElementById('btn-close-talents').addEventListener('click', closeTalentModal);
  talentModal.addEventListener('click', (e) => {
    if (e.target === talentModal) closeTalentModal();
  });
  talentSvg.addEventListener('mouseover', (e) => {
    const g = e.target.closest('.talent-node');
    if (!g || !g.dataset.talentId) return;
    const tid = g.dataset.talentId;
    UI.renderTalentInspector(state, tid);
    showTalentTooltip(tid, e.clientX, e.clientY);
  });
  talentSvg.addEventListener('mousemove', (e) => {
    if (!hoveredTalentId) return;
    const g = e.target.closest('.talent-node');
    if (!g) {
      hideTalentTooltip();
      if (UI.selectedTalentId) UI.renderTalentInspector(state, UI.selectedTalentId);
      return;
    }
    positionTalentTooltip(e.clientX, e.clientY);
  });
  talentSvg.addEventListener('mouseleave', () => {
    hideTalentTooltip();
    if (UI.selectedTalentId) UI.renderTalentInspector(state, UI.selectedTalentId);
  });
  talentSvg.addEventListener('click', (e) => {
    const g = e.target.closest('.talent-node');
    if (!g || !g.dataset.talentId) return;
    const tid = g.dataset.talentId;
    if (UI.selectedTalentId === tid && Engine.Actions.canUnlockTalent(state, tid)) {
      const r = Engine.Actions.unlockTalent(state, tid);
      if (r && r.ok) { sfx('epiphany'); UI.toast(`已点亮【${r.node.name}】`); }
      hideTalentTooltip();
      UI.renderAll(state);
      saveQuiet();
      UI.renderTalentModal(state, tid);
      return;
    }
    UI.selectedTalentId = tid;
    UI.renderTalentInspector(state, tid);
    if (hoveredTalentId === tid && talentTooltip && !talentTooltip.classList.contains('hidden')) {
      talentTooltip.innerHTML = UI.getTalentTooltipHtml(state, tid);
    }
  });

  document.getElementById('btn-save-now').addEventListener('click', () => {
    const ok = Engine.Storage.save(state);
    UI.toast(ok ? '玉简存档已保存' : '保存失败，请检查浏览器存储权限');
  });

  document.getElementById('btn-export-save').addEventListener('click', () => {
    textarea.value = Engine.Storage.exportString(state);
    textarea.select();
    UI.toast('已导出至下方文本框');
  });

  document.getElementById('btn-import-save').addEventListener('click', () => {
    const raw = textarea.value.trim();
    if (!raw) return UI.toast('请先粘贴存档内容');
    try {
      state = Engine.Storage.importString(raw);
      XT.state = state;
      if (Engine.Audio) Engine.Audio.init(state.settings);
      syncVolUi();
      syncAudioMood();
      saveQuiet();
      UI.renderAll(state);
      modal.classList.add('hidden');
      UI.toast('存档导入成功！');
    } catch (err) {
      UI.toast('导入失败：存档格式有误');
    }
  });

  document.getElementById('btn-reset-save').addEventListener('click', () => {
    if (!global.confirm('确定要散去修为、重开一世吗？此操作无法撤销。')) return;
    Engine.Storage.clear();
    state = Engine.createInitialState('无名散修');
    XT.state = state;
    if (Engine.Audio) Engine.Audio.init(state.settings);
    syncVolUi();
    syncAudioMood();
    saveQuiet();
    UI.renderAll(state);
    modal.classList.add('hidden');
    UI.toast('重开一世，再踏仙途！');
  });

  // 同步真实可视视口高度（解决 iOS Safari / 微信 / 安卓浏览器底栏遮挡与 100vh 裁切）
  function syncViewportHeight() {
    const h = (global.visualViewport && global.visualViewport.height) || global.innerHeight;
    if (h > 0) document.documentElement.style.setProperty('--app-h', `${Math.floor(h)}px`);
  }
  syncViewportHeight();
  global.addEventListener('resize', syncViewportHeight);
  global.addEventListener('orientationchange', () => global.setTimeout(syncViewportHeight, 120));
  if (global.visualViewport) global.visualViewport.addEventListener('resize', syncViewportHeight);

  // 初始渲染
  syncAudioMood();
  UI.renderAll(state);

  // 主循环：每秒 1 次
  let secCount = 0;
  let lastMode = state.idle.mode;
  let lastResting = Boolean(state.idle.resting);
  let lastZoneId = state.idle.zoneId;
  let lastStone = state.player.stones;
  let lastCanExplore = state.player.energy >= (XT.Data.getZone(state.idle.zoneId).energyCost || 10);
  let lastShopRefreshAt = (state.shop && state.shop.nextRefreshAt) || 0;
  const totalInvCount = () =>
    state.inventory.reduce((sum, x) => sum + (x.count || 0), 0) + (state.gearBag ? state.gearBag.length : 0);
  let lastInvCount = totalInvCount();

  global.setInterval(() => {
    Engine.tick(state, 1);
    secCount++;
    UI.renderHud(state);

    // 仅在状态切换/掉落/关键数值变动时刷新右栏，避免影响滚动或下拉框
    const modeChanged = state.idle.mode !== lastMode || Boolean(state.idle.resting) !== lastResting;
    const zoneChanged = state.idle.zoneId !== lastZoneId;
    const curZoneCost = (XT.Data.getZone(state.idle.zoneId).energyCost || 10);
    const curCanExplore = state.player.energy >= curZoneCost;
    const expEnergyChanged = curCanExplore !== lastCanExplore;
    if (zoneChanged || (!state.activeEvent && (expEnergyChanged || (state.activeExpedition && state.activeExpedition.phase === 'summary' && !curCanExplore && secCount % 5 === 0)))) {
      lastZoneId = state.idle.zoneId;
      lastCanExplore = curCanExplore;
      if (zoneChanged) syncAudioMood();
      UI.renderStage(state);
    }
    const curInvCount = totalInvCount();
    const invChanged = curInvCount !== lastInvCount;
    const stoneChanged = state.player.stones !== lastStone;
    const curShopRefreshAt = (state.shop && state.shop.nextRefreshAt) || 0;
    const shopAutoRefreshed = curShopRefreshAt !== lastShopRefreshAt;
    if (UI.currentTab === 'shop' && !shopAutoRefreshed) {
      const cdEl = document.getElementById('shop-countdown');
      if (cdEl) {
        const rem = Math.max(0, Math.ceil((curShopRefreshAt - Date.now()) / 1000));
        cdEl.textContent = `${String(Math.floor(rem / 60)).padStart(2, '0')}:${String(rem % 60).padStart(2, '0')}`;
      }
    }
    const activeInTab = document.activeElement && document.activeElement.closest && document.activeElement.closest('#tab-body');
    const isSelectFocused = activeInTab && document.activeElement.tagName === 'SELECT';
    if (
      !isSelectFocused &&
      (modeChanged ||
      zoneChanged ||
      invChanged ||
      (UI.currentTab === 'idle' && state.idle.enabled && secCount % 2 === 0) ||
      (UI.currentTab === 'shop' && (stoneChanged || shopAutoRefreshed)) ||
      ((UI.currentTab === 'adventure' || UI.currentTab === 'skills' || UI.currentTab === 'npc') && secCount % 3 === 0))
    ) {
      lastMode = state.idle.mode;
      lastResting = Boolean(state.idle.resting);
      lastInvCount = curInvCount;
      lastStone = state.player.stones;
      lastShopRefreshAt = curShopRefreshAt;
      UI.renderTab(state);
    }

    if (secCount % 15 === 0) {
      saveQuiet();
    }
  }, 1000);

  global.addEventListener('beforeunload', saveQuiet);
})(window);
