(function (global) {
  'use strict';
  const XT = global.XianTu;
  const { Data, Engine, Utils, RARITY, EQUIP_SLOTS, SKILL_SLOTS, STAT_LABELS, PCT_STATS } = XT;
  const Icons = XT.UI.Icons || {
    svg: () => '', badge: () => '', glyph: () => '', itemBadge: () => '', slotIcon: () => '',
    getSkillIcon: () => ({ name: 'slash', color: '#9aa3b0' }), getManualIconName: () => 'book',
    getFlaskIconName: () => 'gourd', getAscendancyIconName: () => 'star',
    getTraitIconName: () => 'star', getTalentIconName: () => 'star', getItemIconName: () => 'star'
  };
  const esc = Utils.escapeHtml;

  function formatStatPair(key, val) {
    const label = STAT_LABELS[key] || key;
    const sign = val < 0 ? '-' : '+';
    const abs = Math.abs(val);
    if (PCT_STATS.has(key)) {
      const pct = abs * 100;
      const str = pct >= 10 || Number.isInteger(pct) ? Math.round(pct) : pct.toFixed(1).replace(/\.0$/, '');
      return `${label} ${sign}${str}%`;
    }
    return `${label} ${sign}${Math.round(abs)}`;
  }

  function formatBonus(obj, mult) {
    if (!obj) return '无';
    const k = mult || 1;
    const parts = [];
    for (const key of Object.keys(obj)) {
      const val = obj[key] * k;
      if (!val) continue;
      parts.push(formatStatPair(key, val));
    }
    return parts.join(' · ') || '无';
  }

  function raritySpan(name, rarityId) {
    const r = RARITY[rarityId] || RARITY.common;
    return `<span style="color:${r.color}">${esc(name)}</span>`;
  }

  function tagChips(tags) {
    if (!Array.isArray(tags) || tags.length === 0) return '';
    return tags.map((t) => `<span class="tag-chip">${esc(t)}</span>`).join(' ');
  }

  function formatStatVal(val, isPct) {
    const abs = Math.abs(val);
    if (isPct) {
      const pct = abs * 100;
      const str = pct >= 10 || Number.isInteger(pct) ? Math.round(pct) : pct.toFixed(1).replace(/\.0$/, '');
      return `${str}%`;
    }
    return String(Math.round(abs));
  }

  function renderSpiritBadge(g) {
    if (!g) return '';
    Engine.ensureGearSpirit && Engine.ensureGearSpirit(g);
    if (g.tempered) return '<span class="tag temper-tag" title="已完成兵解淬火，属性彻底定型">⚡已淬火</span>';
    const pot = g.spiritPot || 0;
    const maxPot = g.maxSpiritPot || 20;
    const crafts = g.craftCount || 0;
    if (pot <= 0) {
      return `<span class="tag crimson" title="器韵已尽（已祭炼 ${crafts} 次）：不可再洗练，可升阶回补 +12 器韵、兵解淬火一搏或进器炉融合提炼词条">器韵已尽</span>`;
    }
    return `<span class="tag ${pot <= 8 ? 'gold' : ''}" title="器韵 ${pot}/${maxPot}（已祭炼 ${crafts} 次）：重铸耗8、洗前/后耗6、增幅耗10、祝福耗6；升阶+12；12%+几率触发器灵共鸣不耗器韵">器韵 ${pot}/${maxPot}</span>`;
  }

  function renderAffixTags(gear, coreSet, opts) {
    const interactive = Boolean(opts && opts.interactive);
    const affixes = (gear && gear.affixes) || [];
    const corrupt = gear && gear.corruptAffix;
    if (affixes.length === 0 && !corrupt) return '';
    const tierOf = (a) => (a && a.tier !== undefined && a.tier !== null ? a.tier : 4);
    const ordered = affixes.slice().sort((a, b) => {
      if (a.slot !== b.slot) return a.slot === 'prefix' ? -1 : 1;
      return tierOf(a) - tierOf(b);
    });
    const rOrder = Data.RARITY_ORDER || ['common', 'spirit', 'mystic', 'earth'];
    const rIdx = rOrder.indexOf(gear.rarity);
    const nextRarity = rIdx >= 0 && rIdx < rOrder.length - 1 ? rOrder[rIdx + 1] : null;

    return `<div class="affix-list">${ordered.map((af) => {
      const def = Data.getAffixDef(af.id);
      const isPre = af.slot === 'prefix';
      const tier = tierOf(af);
      const isOvertier = tier === 0;
      const isLocked = gear.lockedAffixId === af.id;
      const isPct = Boolean((def && def.pct) || PCT_STATS.has(af.stat));
      const range = def && def.ranges && def.ranges[gear.rarity];
      let rangeHtml = '';
      let isPerfect = false;
      const tipLines = [];
      if (def) {
        if (range) {
          const span = Math.max(0.0001, range[1] - range[0]);
          const rollPct = Math.round(Utils.clamp((af.value - range[0]) / span, 0, 1) * 100);
          isPerfect = isOvertier || rollPct >= 99;
          const minS = formatStatVal(range[0], isPct);
          const maxS = formatStatVal(range[1], isPct);
          const t1Val = formatStatVal(range[0] + span * 0.80, isPct);
          if (interactive) {
            rangeHtml = isOvertier ? `<span class="affix-range">(超阶!)</span>` : `<span class="affix-range">(${minS}~${maxS})</span>`;
          }
          tipLines.push(`${isPre ? '前缀' : '后缀'}：${def.name}（${isOvertier ? 'T0 · 超阶绝品!' : `T${tier} · 位次 ${rollPct}%${isPerfect ? ' · 满值!' : ''}`}）`);
          tipLines.push(`常规品质区间：${minS} ~ ${maxS}（T1 需 ≥ ${t1Val}）`);
          if (nextRarity && def.ranges[nextRarity]) {
            const nr = def.ranges[nextRarity];
            const nrName = RARITY[nextRarity] ? RARITY[nextRarity].name : nextRarity;
            tipLines.push(`升阶至【${nrName}】区间：${formatStatVal(nr[0], isPct)} ~ ${formatStatVal(nr[1], isPct)}`);
          }
        } else {
          tipLines.push(`${isPre ? '前缀' : '后缀'}：${def.name}（T${tier}）`);
        }
      }
      const isInnate = Boolean(gear.innateAffixId && gear.innateAffixId === af.id);
      const isFit = Boolean(coreSet && coreSet.has(af.stat));
      if (isInnate) tipLines.unshift('◈ 天成灵纹（掉落天然永固，重铸不消且不占手动锁位）');
      if (isFit) tipLines.unshift('✦ 契合当前流派核心词条');
      const canLockClick = interactive && !isInnate && !gear.tempered;
      if (canLockClick) tipLines.push('点击锁定/解锁（重铸时保留，每件限锁 1 条）');
      const cls = `affix-tag ${canLockClick ? 'clickable' : ''} ${isPre ? 'pre' : 'suf'} ${isOvertier ? 'tier-0' : tier === 1 ? 'tier-1' : ''} ${isPerfect ? 'perfect' : ''} ${isLocked ? 'locked' : ''} ${isInnate ? 'is-innate' : ''} ${isFit ? 'is-fit' : ''}`;
      const prefixTag = isInnate ? `天成·T${tier}` : `${isPre ? '前' : '后'}·T${tier}`;
      return `<span class="${cls}" ${canLockClick ? `data-action="lock-affix" data-uid="${esc(gear.uid)}" data-affix="${esc(af.id)}"` : ''} title="${esc(tipLines.join('\n'))}">${isInnate ? '◈' : isLocked ? Icons.svg('lock', 10, 'xi-inline') : ''}${isFit ? '<span class="fit-dot" aria-hidden="true">✦</span>' : ''}[${prefixTag}] ${esc(formatStatPair(af.stat, af.value))}${rangeHtml}${isPerfect ? '★' : ''}</span>`;
    }).join('')}${corrupt ? `<span class="affix-tag is-temper" title="⚡ 兵解淬火凝结的天劫铭文（终极定型）">⚡天劫·${esc(corrupt.name)} ${esc(formatStatPair(corrupt.stat, corrupt.value))}</span>` : ''}</div>`;
  }

  function renderTranscriptLines(lines) {
    if (!Array.isArray(lines) || lines.length === 0) return '<div class="muted">无详细回合记录</div>';
    return lines.map((raw) => {
      const s = String(raw || '');
      let cls = 'tr-line';
      if (s.startsWith('[第') && s.includes('合结]')) {
        cls += ' tr-round';
      } else if (/暴击|爆发|斩杀|涅槃|引爆/.test(s)) {
        cls += ' tr-crit';
      } else if (/攻击造成/.test(s)) {
        cls += ' tr-enemy';
      } else if (/中毒|灼烧|冰冻|寒霜|眩晕|感电/.test(s)) {
        cls += ' tr-ailment';
      } else if (/护盾|反伤|抵挡|结界|回复/.test(s)) {
        cls += ' tr-def';
      }
      const m = s.match(/^(第\d+合：)(.*)$/);
      if (m) {
        return `<div class="${cls}"><span class="tr-tag">${esc(m[1])}</span>${esc(m[2])}</div>`;
      }
      return `<div class="${cls}">${esc(s)}</div>`;
    }).join('');
  }

  function zoneBonusText(z) {
    const parts = [`灵气 ×${z.cultMult}`];
    if (z.bonus) {
      if (z.bonus.insightMult) parts.push(`悟道 +${Math.round(z.bonus.insightMult * 100)}%`);
      if (z.bonus.stoneMult) parts.push(`灵石 +${Math.round(z.bonus.stoneMult * 100)}%`);
      if (z.bonus.dropMult) parts.push(`掉落 +${Math.round(z.bonus.dropMult * 100)}%`);
    }
    return parts.join(' · ');
  }

  function zoneImgTag(z, cls) {
    const fb = z.fallbackImg || '';
    const flt = z.imgFilter ? `this.style.filter='${z.imgFilter}';` : '';
    const onErr = fb
      ? `if(!this.dataset.fb){this.dataset.fb='1';this.src='${esc(fb)}';${flt}}else{this.style.display='none';}`
      : `this.style.display='none'`;
    return `<img class="${cls}" src="assets/img/${esc(z.id)}.jpg" alt="${esc(z.name)}" onerror="${onErr}" />`;
  }

  function renderTraitTags(traitIds) {
    if (!Array.isArray(traitIds) || traitIds.length === 0 || !Data.ENEMY_TRAITS) return '';
    return traitIds.map((id) => {
      const t = Data.ENEMY_TRAITS[id];
      return t ? `<span class="tag xi-tag" style="color:${t.color};border-color:${t.color};font-size:0.714rem" title="${esc(t.name)}：${esc(t.desc)}">${Icons.svg(Icons.getTraitIconName(id), 11)}${esc(t.name)}</span>` : '';
    }).filter(Boolean).join(' ');
  }

  XT.UI.currentTab = 'idle';
  XT.UI.shopFilter = 'all';
  XT.UI.shopRarity = 'all';
  XT.UI.bagFilter = 'all';
  XT.UI.bagAffixFilter = 'all';
  XT.UI.bagOnlyRec = false;
  XT.UI.bagSort = 'combat';
  XT.UI.bagSellGearRarity = 'spirit';
  XT.UI.bagSellBookRarity = 'spirit';
  XT.UI.showBuildGuide = false;
  XT.UI.showLootFilter = false;
  XT.UI.showCraftHelp = false;
  XT.UI.craftModalUid = null;
  XT.UI.gearSimCache = {};
  XT.UI.bagSubTab = 'gear';
  XT.UI.bookFilter = 'all';
  XT.UI.skillSubTab = 'main';
  XT.UI.advSubTab = 'explore';
  XT.UI.skillFilter = 'all';
  XT.UI.wvSubTab = 'world';
  XT.UI.fuseA = '';
  XT.UI.fuseB = '';
  XT.UI.talentBranchFilter = null;
  XT.UI.inspectTalentId = 't_start';
  XT.UI._lastLogId = null;

  XT.UI.toast = function (msg) {
    const box = document.getElementById('toast-box');
    if (!box) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => { el.remove(); }, 2400);
  };

  XT.UI.renderTop = function (state) {
    const p = state.player;
    const c = state.computed;
    const idle = state.idle;
    const zone = Data.getZone(idle.zoneId);
    const pill = document.getElementById('top-status-pill');
    if (pill) {
      let label = '空闲中 · 可外出历练';
      let color = 'var(--text-muted)';
      if (state.activeDungeon) {
        label = `探索秘境 · ${Data.getDungeon(state.activeDungeon.dungeonId).name}`;
        color = 'var(--accent)';
      } else if (state.activeEvent) {
        label = '触发奇遇见闻';
        color = 'var(--blue)';
      } else if (idle.enabled) {
        const heat = Math.round(p.battleHeat || 0);
        const trig = Engine.HEAT_TRIGGER || 80;
        if (idle.mode === 'hunt') {
          label = idle.resting ? `原地调息 · ${zone.name}` : `自动历战 · 心火 ${heat}/${trig}`;
          color = idle.resting ? 'var(--accent)' : 'var(--crimson)';
        } else if (idle.retreated && heat <= 0) {
          label = `安全静修（战力不足）`;
          color = 'var(--crimson)';
        } else {
          label = `闭关炼化 · 心火 ${heat}/${trig}`;
          color = 'var(--jade)';
        }
      }
      pill.textContent = label;
      pill.style.color = color;
    }

    const toggleBtn = document.getElementById('btn-toggle-idle');
    if (toggleBtn) {
      const compact = typeof global.innerWidth === 'number' && global.innerWidth <= 520;
      toggleBtn.textContent = idle.enabled
        ? (compact ? '● 托管中' : '● 托管中（点击暂停）')
        : (compact ? '○ 已暂停' : '○ 托管已关（点击开启）');
      toggleBtn.className = idle.enabled ? 'btn btn-jade' : 'btn';
    }

    const bgmBtn = document.getElementById('btn-bgm');
    const trName = Engine.Audio ? Engine.Audio.getTrackName() : '';
    if (bgmBtn) {
      const on = state.settings.bgmEnabled !== false;
      bgmBtn.textContent = on ? '乐：开' : '乐：关';
      bgmBtn.title = on ? `当前乐曲：《${trName}》（点击静音）` : '点击开启古风背景音乐';
    }
    const bgmNextBtn = document.getElementById('btn-bgm-next');
    if (bgmNextBtn) {
      bgmNextBtn.title = trName ? `当前：《${trName}》 · 点击切换下一首` : '切换下一首古风乐曲';
    }
    const sfxBtn = document.getElementById('btn-sfx');
    if (sfxBtn) sfxBtn.textContent = state.settings.sfxEnabled !== false ? '声：开' : '声：关';
    const wvBtn = document.getElementById('btn-worldview');
    if (wvBtn) {
      const unclaimed = Engine.getUnclaimedAchievementCount(state);
      wvBtn.textContent = unclaimed > 0 ? `志略(${unclaimed})` : '志略';
      wvBtn.style.color = unclaimed > 0 ? 'var(--accent)' : '';
    }

    // 浏览器标签页动态标题（方便后台摸鱼挂机查看）
    if (typeof document !== 'undefined') {
      const realm = Data.getRealm(p.realmIndex);
      if (state.activeEvent) {
        document.title = `[奇遇!] ${realm.name} - 问仙途`;
      } else if (!realm.isTop && p.exp >= realm.expRequired) {
        const gId = Data.getBreakGateZoneId ? Data.getBreakGateZoneId(realm) : null;
        const gated = gId && !Engine.isZoneCleared(state, gId);
        document.title = `${gated ? '[待叩关!]' : '[可突破!]'} ${realm.name} - 问仙途`;
      } else {
        const pct = realm.isTop ? 100 : Math.min(99, Math.floor((p.exp / realm.expRequired) * 100));
        document.title = `[${realm.name} ${pct}%] 问仙途`;
      }
    }

    // 右栏主页签轻提示红点
    if (typeof document !== 'undefined') {
      const now = Date.now();
      const giftCd = Data.COMPANION_GIFT_CD_MS || 600000;
      const hasGift = Object.values(state.npcs || {}).some((rec) => rec && rec.companion && (now - (rec.lastGiftFromAt || 0) >= giftCd));
      const asc = state.ascendancy || {};
      const hasSkillPt = ((state.talents && state.talents.points) || 0) > 0 || Math.max(0, (asc.trialsCleared || []).length - (asc.unlocked || []).length) > 0;
      const hasAtlasPt = ((state.atlas && state.atlas.points) || 0) > 0;
      const dotMap = { npc: hasGift, skills: hasSkillPt, adventure: hasAtlasPt };
      document.querySelectorAll('#main-tabs .tab').forEach((btn) => {
        const key = btn.dataset.tab;
        if (!(key in dotMap)) return;
        let d = btn.querySelector('.tab-dot');
        if (!d) {
          d = document.createElement('span');
          d.className = 'tab-dot hidden';
          btn.appendChild(d);
        }
        d.classList.toggle('hidden', !dotMap[key]);
      });
    }

    const res = document.getElementById('top-resources');
    if (res) {
      const ageWarn = p.age >= c.maxLifespan * 0.85;
      res.innerHTML = `
        <div class="res-pill"><span class="label">${Icons.svg('stone', 12, 'xi-inline', 'var(--accent)')}灵石</span><span class="val">${Utils.formatNum(p.stones)}</span></div>
        <div class="res-pill" title="闭关修炼专属产出，用于升级功法"><span class="label">${Icons.svg('insight', 12, 'xi-inline', 'var(--jade)')}悟道</span><span class="val" style="color:var(--jade)">${Math.floor(p.insight || 0)}</span></div>
        <div class="res-pill"><span class="label">${Icons.svg('energy', 12, 'xi-inline', 'var(--blue)')}精力</span><span class="val">${Math.floor(p.energy)} / ${p.maxEnergy}</span></div>
        <div class="res-pill" ${ageWarn ? 'style="border-color:var(--crimson)" title="寿元将尽，请尽快突破大境界增寿！"' : ''}><span class="label">${Icons.svg('hourglass', 12, 'xi-inline', ageWarn ? 'var(--crimson)' : 'var(--text-muted)')}寿元</span><span class="val" ${ageWarn ? 'style="color:var(--crimson)"' : ''}>${Math.floor(p.age)} / ${c.maxLifespan} 岁</span></div>
      `;
    }
  };

  XT.UI.renderPlayer = function (state) {
    const host = document.getElementById('panel-player');
    if (!host) return;
    const scrollTop = host.scrollTop;
    const oldDetails = host.querySelector('#stat-details');
    const detailOpen = oldDetails ? oldDetails.open : false;
    const p = state.player;
    const c = state.computed;
    const realm = Data.getRealm(p.realmIndex);
    const expPct = realm.isTop ? 100 : Utils.clamp((p.exp / realm.expRequired) * 100, 0, 100);
    const hpPct = Utils.clamp((p.hp / c.maxHp) * 100, 0, 100);
    const mpPct = Utils.clamp((p.mp / c.maxMp) * 100, 0, 100);
    const breakGateId = Data.getBreakGateZoneId ? Data.getBreakGateZoneId(realm) : null;
    const breakGateZone = breakGateId && !Engine.isZoneCleared(state, breakGateId) ? Data.getZone(breakGateId) : null;
    const canBreak = !realm.isTop && p.exp >= realm.expRequired && !breakGateZone;
    const breakProb = Math.round(Engine.Actions.getBreakChance(state) * 100);
    const pillItem = realm.breakPillId ? Data.ITEMS[realm.breakPillId] : null;
    const pillCount = pillItem ? Engine.getItemCount(state, pillItem.id) : 0;
    const mentalId = state.skills.equipped.mental;
    const mental = mentalId ? Data.SKILLS[mentalId] : null;
    const companions = Engine.getCompanions(state);

    const extraStats = [
      ['comboChance', c.comboChance],
      ['lifesteal', c.lifesteal],
      ['thorns', c.thorns],
      ['dmgReduce', c.dmgReduce],
      ['armorPen', c.armorPen],
      ['startShieldPct', c.startShieldPct],
      ['poisonChance', c.poisonChance],
      ['burnChance', c.burnChance],
      ['shockChance', c.shockChance],
      ['chillChance', c.chillChance],
      ['cdr', c.cdr]
    ].filter(([, v]) => v > 0.001);

    const dmgDetail = [
      `暴伤 ${Math.round(c.critMult * 100)}%`,
      Math.abs((c.finalDmg || 1) - 1) > 0.005 ? formatStatPair('finalDmg', c.finalDmg - 1) : '',
      Math.abs((c.skillDmg || 1) - 1) > 0.005 ? formatStatPair('skillDmg', c.skillDmg - 1) : '',
      Math.abs((c.basicDmg || 1) - 1) > 0.005 ? formatStatPair('basicDmg', c.basicDmg - 1) : '',
      Math.abs((c.dotMult || 1) - 1) > 0.005 ? formatStatPair('dotMult', c.dotMult - 1) : '',
      Math.abs((c.swordMult || 1) - 1) > 0.005 ? formatStatPair('swordMult', c.swordMult - 1) : '',
      Math.abs((c.poisonMult || 1) - 1) > 0.005 ? formatStatPair('poisonMult', c.poisonMult - 1) : '',
      Math.abs((c.burnMult || 1) - 1) > 0.005 ? formatStatPair('burnMult', c.burnMult - 1) : '',
      Math.abs((c.thunderMult || 1) - 1) > 0.005 ? formatStatPair('thunderMult', c.thunderMult - 1) : '',
      Math.abs((c.iceMult || 1) - 1) > 0.005 ? formatStatPair('iceMult', c.iceMult - 1) : ''
    ].filter(Boolean);

    const utilDetail = [
      `回蓝 ${c.mpRegen}/回合`,
      c.mpCostReduce > 0.001 ? formatStatPair('mpCostReduce', c.mpCostReduce) : '',
      c.critMp > 0 ? formatStatPair('critMp', c.critMp) : '',
      Math.abs((c.shieldGain || 1) - 1) > 0.005 ? formatStatPair('shieldGain', c.shieldGain - 1) : '',
      c.hpRegenPct > 0.001 ? formatStatPair('hpRegenPct', c.hpRegenPct) : '',
      c.killHealPct > 0.001 ? formatStatPair('killHealPct', c.killHealPct) : '',
      Math.abs((c.cultMult || 1) - 1) > 0.005 ? formatStatPair('cultMult', c.cultMult - 1) : '',
      Math.abs((c.dropMult || 1) - 1) > 0.005 ? formatStatPair('dropMult', c.dropMult - 1) : '',
      Math.abs((c.stoneMult || 1) - 1) > 0.005 ? formatStatPair('stoneMult', c.stoneMult - 1) : '',
      c.breakBonus > 0.001 ? formatStatPair('breakBonus', c.breakBonus) : ''
    ].filter(Boolean);

    const activeSect = state.sect && state.sect.id ? Data.getSect(state.sect.id) : null;
    const activeFate = state.fate && state.fate.id ? Data.getFate(state.fate.id) : null;

    const activeKeystones = Data.TALENT_NODES.filter((n) => n.keystone && c.keystones && c.keystones[n.keystone]);
    const activeUniques = Object.keys(c.uniques || {}).map((id) => Data.UNIQUE_EFFECTS[id]).filter(Boolean);
    const tp = (state.talents && state.talents.points) || 0;

    host.innerHTML = `
      <div class="player-head">
        <div>
          <div class="player-name">
            <span>${esc(p.name)}</span>
            <button class="btn-link" data-action="rename" title="修改道号">改名</button>
          </div>
          <span class="realm-badge">${esc(realm.name)} · ${esc(Engine.getHonorific(state))}</span>
          ${state.meta && state.meta.ascensions > 0 ? `<span class="tag gold" style="margin-left:4px">第${state.meta.ascensions + 1}世</span>` : ''}
        </div>
        <div class="muted" style="text-align:right">
          <div>${state.idle.enabled && state.idle.mode === 'cultivate'
            ? ((p.battleHeat || 0) > 0
              ? `炼化 +${(c.cultPerSec * (Engine.getHeatCultMult ? Engine.getHeatCultMult(state) : 2.2)).toFixed(1)}/秒`
              : `静修 +${(c.cultPerSec * (Engine.SAFE_CULT_MULT || 0.25)).toFixed(1)}/秒`)
            : `历战 约${Engine.calcCombatInterval ? Engine.calcCombatInterval(state.idle.lastRounds, state) : 4}s/场`}</div>
          <div>斩妖 ${state.stats.kills || 0}</div>
        </div>
      </div>

      <div class="bar-group">
        <div class="bar-meta">
          <span>修为</span>
          <span>${realm.isTop ? Utils.formatNum(p.exp) + '（巅峰）' : `${Utils.formatNum(p.exp)} / ${Utils.formatNum(realm.expRequired)}`}</span>
        </div>
        <div class="bar-track"><div class="bar-fill bar-exp" style="width:${expPct}%"></div></div>
        ${!realm.isTop && p.exp < realm.expRequired && state.idle.enabled && state.idle.mode === 'cultivate' && (p.battleHeat || 0) > 0 ? `
          <div class="muted" style="font-size:0.75rem;text-align:right">炼化速率 ×${Engine.HEAT_CULT_MULT || 2.2}（约 ${Math.ceil((p.battleHeat || 0) / 4)} 秒后自动出战）</div>
        ` : ''}
      </div>

      <div class="bar-group">
        <div class="bar-meta"><span>气血</span><span>${Math.floor(p.hp)} / ${c.maxHp}</span></div>
        <div class="bar-track"><div class="bar-fill bar-hp" style="width:${hpPct}%"></div></div>
      </div>

      <div class="bar-group">
        <div class="bar-meta"><span>灵力</span><span>${Math.floor(p.mp)} / ${c.maxMp}</span></div>
        <div class="bar-track"><div class="bar-fill bar-mp" style="width:${mpPct}%"></div></div>
      </div>

      ${p.age >= c.maxLifespan * 0.85 ? `
        <div class="muted" style="color:var(--crimson);font-size:0.821rem;border:1px solid var(--crimson);background:var(--crimson-soft);padding:5px 8px;border-radius:6px">
          ${p.age >= c.maxLifespan ? '⚠ 大限将至！请尽快突破大境界以续寿元。' : '⚠ 寿元已逾八成半，建议早日突破大境界增寿。'}
        </div>
      ` : ''}

      ${!realm.isTop ? `
        <div class="break-box">
          <div class="break-row">
            <span>${realm.isMajorBreak ? '大境界渡劫突破' : '冲击下一境界'}</span>
            <span style="color:var(--accent)">成功率 ${breakProb}%</span>
          </div>
          ${realm.isMajorBreak && pillItem ? `
            <label class="inline-check">
              <input type="checkbox" data-action="toggle-pill" ${state.settings.useBreakPill ? 'checked' : ''} />
              携带【${esc(pillItem.name)}】+30%（现有 ${pillCount}）
            </label>
          ` : ''}
          ${p.breakPity > 0 ? `<div class="muted">道心印记：已附加 +${p.breakPity * 10}% 成功率</div>` : ''}
          ${(p.seclusionBonus || 0) >= 0.01 ? `<div class="muted" style="color:var(--jade)">闭关感悟：已附加 +${Math.round(p.seclusionBonus * 100)}% 成功率</div>` : ''}
          ${breakGateZone ? `
            <div class="mini-line" style="align-items:center;gap:6px;padding:4px 6px;border:1px solid var(--border-accent);border-radius:6px;background:var(--accent-soft);font-size:0.786rem">
              <span style="color:var(--accent)">破境前置：击败【${esc(breakGateZone.name)}】镇守</span>
              <button class="btn btn-sm btn-primary" data-action="challenge-guardian" data-zone="${breakGateZone.id}" style="flex-shrink:0">叩关</button>
            </div>
          ` : ''}
          <button class="btn ${canBreak ? 'btn-primary' : ''}" data-action="breakthrough" ${canBreak ? '' : 'disabled'}>
            ${breakGateZone ? `需先叩关【${esc(breakGateZone.name)}】` : canBreak ? `突破至【${esc(Data.getRealm(p.realmIndex + 1).name)}】` : '修为未满'}
          </button>
          <label class="inline-check" style="font-size:0.786rem;margin-top:2px">
            <input type="checkbox" data-action="toggle-auto-break" ${state.settings.autoBreakMinor ? 'checked' : ''} />
            自动突破小境界（大境界仍保留手动）
          </label>
        </div>
      ` : `
        <div class="break-box">
          <div class="break-row">
            <span style="color:var(--accent);font-weight:700">✦ 已臻此界巅峰 ✦</span>
            <span class="tag gold">${Engine.canAscend(state) ? '可飞升' : '待启仙门'}</span>
          </div>
          ${Engine.canAscend(state) ? `
            <div class="muted">尊号评定：<strong>${esc(Engine.getDaoTitle(state))}</strong></div>
            <button class="btn btn-primary" data-action="ascend">渡九霄天劫 · 飞升成仙</button>
          ` : `
            <div class="muted">请先完成主线第五幕《仙门初启》，即可引动飞升结局！</div>
          `}
        </div>
      `}

      <div class="stat-grid">
        <div class="stat-cell"><span class="k">${Icons.svg('sword', 11, 'xi-inline')}攻击</span><span class="v">${c.atk}</span></div>
        <div class="stat-cell"><span class="k">${Icons.svg('shield', 11, 'xi-inline')}防御</span><span class="v">${c.def}</span></div>
        <div class="stat-cell"><span class="k">${Icons.svg('step', 11, 'xi-inline')}身法</span><span class="v">${c.spd}</span></div>
        <div class="stat-cell" title="暴击伤害：${Math.round(c.critMult * 100)}%"><span class="k">${Icons.svg('crit', 11, 'xi-inline')}暴击</span><span class="v">${Math.round(c.critChance * 100)}%</span></div>
        <div class="stat-cell"><span class="k">${Icons.svg('insight', 11, 'xi-inline')}悟性</span><span class="v">${c.ins}</span></div>
        <div class="stat-cell"><span class="k">${Icons.svg('luck', 11, 'xi-inline')}福缘</span><span class="v">${c.luck}</span></div>
      </div>

      <details id="stat-details" class="stat-details" ${detailOpen ? 'open' : ''}>
        <summary>详细构筑属性（暴伤 ${Math.round(c.critMult * 100)}%${extraStats.length ? ` · ${extraStats.length}项特效` : ''}）</summary>
        <div class="stat-details-body">
          <div><strong style="color:var(--accent)">输出：</strong>${esc(dmgDetail.join(' · '))}</div>
          ${extraStats.length > 0 ? `<div><strong style="color:var(--jade)">机制：</strong>${esc(extraStats.map(([k, v]) => formatStatPair(k, v)).join(' · '))}</div>` : ''}
          <div><strong style="color:var(--blue)">续航/收益：</strong>${esc(utilDetail.join(' · '))}</div>
        </div>
      </details>

      <div class="mini-section">
        <div class="mini-line" style="align-items:center">
          <span class="mini-title">${Icons.svg('star', 13, 'xi-inline', 'var(--accent)')}万象道图 · 自由构筑</span>
          <span class="tag ${tp > 0 ? 'gold' : ''}">余 ${tp} 点</span>
        </div>
        <button class="btn btn-sm ${tp > 0 ? 'btn-primary' : ''}" data-action="open-talents" style="width:100%">
          ${Icons.svg('star', 13, 'xi-inline')}打开天赋星盘（${state.talents.unlocked.length}/${Data.TALENT_NODES.length}）
        </button>
        ${activeKeystones.length || activeUniques.length ? `
          <div class="synergy-row" style="margin-top:2px">
            ${activeKeystones.map((k) => `<span class="tag gold" title="${esc(k.desc)}">${esc(k.name.replace('【基石】', ''))}</span>`).join('')}
            ${activeUniques.map((u) => `<span class="tag" style="color:var(--rarity-relic);border-color:var(--rarity-relic)" title="${esc(u.desc)}">★${esc(u.name)}</span>`).join('')}
          </div>
        ` : '<div class="muted" style="font-size:0.786rem">尚未激活基石天赋或奇遇异宝。</div>'}
      </div>

      ${(() => {
        const boons = (Array.isArray(state.boons) ? state.boons : []).map((id) => Data.getExploreBoon && Data.getExploreBoon(id)).filter(Boolean);
        const buffs = (Array.isArray(state.tempBuffs) ? state.tempBuffs : [])
          .filter((tb) => tb && tb.charges > 0)
          .map((tb) => ({ ...tb, def: Data.getExploreBuff && Data.getExploreBuff(tb.id) }))
          .filter((x) => x.def);
        return `
          <div class="mini-section">
            <div class="mini-line" style="align-items:center">
              <span class="mini-title">历练道痕 & 灵佑</span>
              <span class="muted" style="font-size:0.75rem">${boons.length}/${Data.MAX_EXPLORE_BOONS || 8} 道痕 · 仅事件</span>
            </div>
            ${boons.length || buffs.length ? `
              <div class="synergy-row" style="margin-top:2px">
                ${boons.map((b) => `<button type="button" class="tag boon-chip" style="color:${b.color};border-color:${b.color}" data-action="show-tip" data-tip="【道痕·${esc(b.name)}】${esc(b.desc)}" title="【道痕·${esc(b.name)}】${esc(b.desc)}">◈${esc(b.name)}</button>`).join('')}
                ${buffs.map((x) => {
                  const isDeb = Boolean(x.def.isDebuff);
                  const kind = isDeb ? '煞厄' : '灵佑';
                  const mark = isDeb ? '✕' : '✦';
                  return `<button type="button" class="tag boon-chip ${isDeb ? 'is-debuff' : 'is-buff'}" style="color:${x.def.color};border-color:${x.def.color}" data-action="show-tip" data-tip="【${kind}·${esc(x.def.name)}（余${x.charges}场）】${esc(x.def.desc)}" title="【${kind}·${esc(x.def.name)}（余${x.charges}场）】${esc(x.def.desc)}">${mark}${esc(x.def.name)}·${x.charges}</button>`;
                }).join('')}
              </div>
            ` : '<div class="muted" style="font-size:0.786rem">暂无道痕与灵佑（所有特殊被动与 Buff 仅能通过历练事件触发）。</div>'}
          </div>
        `;
      })()}

      <div class="mini-section">
        <div class="mini-title">修行概况</div>
        <div class="mini-line"><span class="muted">主修心法</span>${mental ? `<span class="stat-hint" title="当前加成：${esc(formatBonus(mental.bonusPerLevel, state.skills.owned[mental.id]))}">${esc(mental.name)} · ${state.skills.owned[mental.id]}重</span>` : '<span>未运转</span>'}</div>
        <div class="mini-line"><span class="muted">宗门</span>${activeSect ? `<span class="stat-hint" title="${esc(activeSect.perkDesc)}">${esc(activeSect.name)}</span>` : '<span>散修</span>'}</div>
        <div class="mini-line"><span class="muted">命格</span>${activeFate ? `<span class="stat-hint" style="color:var(--accent)" title="${esc(activeFate.desc)}">${esc(activeFate.name)}</span>` : '<span style="color:var(--accent)">待择定</span>'}</div>
        ${state.ascendancy && state.ascendancy.id && Data.getAscendancy(state.ascendancy.id) ? (() => {
          const a = Data.getAscendancy(state.ascendancy.id);
          return `<div class="mini-line"><span class="muted">道统</span><span class="stat-hint" style="color:${a.color}" title="${esc(a.desc)}（已觉醒 ${(state.ascendancy.unlocked || []).length}/4）">${esc(a.name)}</span></div>`;
        })() : ''}
        <div class="mini-line"><span class="muted">道侣</span><span>${companions.length ? companions.map((m) => (m.id === state.mainCompanionId ? `<span style="color:var(--pink);font-weight:600" title="洞府主伴（道侣加成额外 +15%）">♥${esc(m.name)}</span>` : esc(m.name))).join('、') : '尚无道侣'}</span></div>
        <div class="mini-line"><span class="muted">探险 / 通关</span><span>${state.stats.explores || 0} / ${state.stats.dungeonClears || 0}</span></div>
      </div>
    `;
    host.scrollTop = scrollTop;
  };

  XT.UI.renderStage = function (state) {
    const host = document.getElementById('active-stage');
    if (!host) return;
    const blocks = [];
    const zone = Data.getZone(state.idle.zoneId);
    const zEff = (state.computed && state.computed.zoneEff) || Engine.getZoneEfficiency(state.player.realmIndex, zone);
    blocks.push(`
      <div class="scene-banner">
        ${zoneImgTag(zone, '')}
        <div class="scene-banner-overlay">
          <div class="scene-banner-title">${esc(zone.domainName ? `${zone.domainName} · ` : '')}${esc(zone.name)}</div>
          <div class="scene-banner-sub">${esc(zoneBonusText(zone))} ｜ ${esc(zone.desc)}</div>
          ${zEff < 1 ? `<div class="decay-badge">⚠ 境界高于此地，挂机收益衰减至 ${Math.round(zEff * 100)}%（建议前往更高区域）</div>` : ''}
        </div>
      </div>
    `);

    const dot = document.getElementById('mobile-center-dot');
    const inJourney = Boolean(state.journey && state.journey.open);
    if (dot) {
      dot.classList.toggle('hidden', !Boolean(state.activeEvent || state.activeDungeon || inJourney || state.offlineReport));
    }

    // 中栏统一漫行条（主线线索与红尘传闻自然融入，单按钮直接外出历练，手机端无需反复切页）
    if (!state.activeEvent && !state.activeDungeon && !inJourney) {
      const nextQ = (Data.MAIN_QUESTS || []).find((q) => !state.flags[q.doneFlag]);
      const p = state.player;
      const canExpNow = p.energy >= zone.energyCost;
      const rumor = Engine.Actions && Engine.Actions.getZoneRumor ? Engine.Actions.getZoneRumor(state, zone.id) : null;
      const mqNeeded = nextQ ? (nextQ.cluesNeeded || 2) : 0;
      const mqCur = Math.min(mqNeeded, state.mqClues || 0);
      const mqRealmOk = nextQ && (p.realmIndex || 0) >= (nextQ.minRealm || 0);
      blocks.push(`
        <div class="quick-bar">
          <div class="quick-bar-info" style="flex-wrap:wrap;row-gap:4px">
            ${nextQ
              ? `<span class="quick-bar-kicker">线索 ${mqRealmOk ? (mqCur >= mqNeeded ? '已齐' : `${mqCur}/${mqNeeded}`) : '未启'}</span><span class="quick-bar-title">${esc(nextQ.title)}</span>`
              : `<span class="quick-bar-kicker" style="color:var(--jade)">秘卷已圆</span><span class="quick-bar-title">随缘漫行 · ${esc(zone.name)}</span>`}
            ${rumor ? `<span class="rumor-pill">♥ ${esc(rumor.npc.name)}</span>` : ''}
          </div>
          <div class="btn-row" style="gap:6px;flex-shrink:0">
            <button class="btn btn-sm btn-primary" data-action="explore" ${canExpNow ? '' : 'disabled'}>外出历练 (${zone.energyCost}精)</button>
          </div>
        </div>
      `);
    }

    if (state.offlineReport) {
      const r = state.offlineReport;
      const itemsText = r.items.length
        ? r.items.map((x) => {
          const it = Data.ITEMS[x.id];
          if (!it) return '';
          const special = it.rarity === 'relic' || it.type === 'book' || it.type === 'support';
          return `<span style="${special ? 'font-weight:700' : ''}">${special ? '★' : ''}【${raritySpan(it.name, it.rarity)}】×${x.count}</span>`;
        }).filter(Boolean).join('、')
        : '无额外掉落';
      blocks.push(`
        <div class="stage-card">
          <div class="stage-kicker">闭关见闻 · 离线收益</div>
          <h3 class="stage-title">你离开仙途 ${Utils.formatDuration(r.durationSec)}</h3>
          <p class="stage-text">
            挂机区域：<strong>${esc(r.zoneName || zone.name)}</strong>${typeof r.winRate === 'number' ? ` · 模拟胜率 <strong>${r.winRate}%</strong>（均 ${r.avgRounds} 合）` : ''}<br/>
            ${r.retreated
              ? '<span style="color:var(--crimson)">⚠ 无法战胜此地妖兽，期间仅进行安全静修（25% 兜底修为，无掉落），请优化 Build 或退回低阶区域！</span><br/>'
              : (r.kills > 0 ? `共斩妖 <strong>${r.kills}</strong> 只，` : '')}获得修为 <strong>+${Utils.formatNum(r.expGain)}</strong>${r.insightGain ? `、悟道 <strong>+${Utils.formatNum(r.insightGain)}</strong>` : ''}${r.stoneGain ? `、灵石 <strong>+${Utils.formatNum(r.stoneGain)}</strong>` : ''}${r.zoneEff && r.zoneEff < 1 ? ` <span class="muted">（低阶区域衰减 ×${Math.round(r.zoneEff * 100)}%）</span>` : ''}。<br/>
            战利品：${itemsText}${r.autoSoldCount > 0 ? ` <span class="muted">（另自动过滤售出 ${r.autoSoldCount} 件装备，折合 +${r.autoSoldStones} 灵石）</span>` : ''}
            ${(() => {
              const rCur = Data.getRealm(state.player.realmIndex);
              const gId = Data.getBreakGateZoneId ? Data.getBreakGateZoneId(rCur) : null;
              if (!rCur.isTop && state.player.exp >= rCur.expRequired && gId && !Engine.isZoneCleared(state, gId)) {
                const gz = Data.getZone(gId);
                return `<br/><span style="color:var(--accent)">✦ 修为已达大境界瓶颈！请先前往叩关击败【${esc(gz ? gz.name : gId)}】镇守后再突破。</span>`;
              }
              return '';
            })()}
          </p>
          <div><button class="btn btn-primary" data-action="dismiss-offline">收下收益</button></div>
        </div>
      `);
    }

    if (state.activeEvent) {
      const ev = Engine.getActiveEventObj(state);
      if (ev) {
        const p = state.player;
        const c = state.computed;
        const npc = Engine.Actions && Engine.Actions._getEventNpc ? Engine.Actions._getEventNpc(ev) : null;
        const isChain = Boolean(ev.id && ev.id.startsWith('ev_chain_'));
        const isBond = Boolean(ev.requireCompanion);
        const isMeet = Boolean(ev.id && ev.id.startsWith('ev_meet_'));
        const mqIdx = ev.isMain ? (Data.MAIN_QUESTS || []).findIndex((q) => q.eventId === ev.id) : -1;
        const cardCls = ev.isMain ? 'main-quest' : npc ? 'npc-event' : isChain ? 'dungeon' : '';
        const kickerText = ev.isMain
          ? `主线交汇 · 第 ${mqIdx >= 0 ? mqIdx + 1 : ''} 幕 · 《青云秘卷》`
          : isBond
            ? '红尘 · 道侣日常'
            : isMeet
              ? '红尘 · 故人初遇'
              : npc
                ? '红尘 · 奇缘支线'
                : isChain
                  ? '连环奇缘 · 残碑问剑'
                  : ev.isProcedural
                    ? '途中偶遇'
                    : '山川奇遇 · 见闻';
        blocks.push(`
          <div class="stage-card ${cardCls}">
            ${npc ? `
              <div class="event-npc-head">
                <img class="event-npc-avatar" src="assets/img/${esc(npc.id)}.jpg" alt="${esc(npc.name)}" onerror="this.style.display='none'" />
                <div>
                  <div class="stage-kicker">${kickerText}</div>
                  <h3 class="stage-title" style="margin:2px 0 0">${esc(ev.title)}</h3>
                  <div class="muted" style="font-size:0.786rem">${esc(npc.name)} · ${esc(npc.title)}</div>
                </div>
              </div>
            ` : `
              <div class="stage-kicker">${kickerText}</div>
              <h3 class="stage-title">${esc(ev.title)}</h3>
            `}
            <p class="stage-text">${esc(ev.text)}</p>
            <div class="choice-list">
              ${(() => {
                const rawOrder = state.activeEvent && Array.isArray(state.activeEvent.choiceOrder) ? state.activeEvent.choiceOrder : null;
                const order = (rawOrder && rawOrder.length === ev.choices.length) ? rawOrder : ev.choices.map((_, i) => i);
                return order.map((idx) => {
                  const ch = ev.choices[idx];
                  if (!ch) return '';
                  let disabled = false;
                  const costs = [];
                  if (ch.cost) {
                    if (ch.cost.stones) {
                      if (p.stones < ch.cost.stones) disabled = true;
                      costs.push(`需 ${ch.cost.stones} 灵石`);
                    }
                    if (ch.cost.energy) {
                      if (p.energy < ch.cost.energy) disabled = true;
                      costs.push(`耗 ${ch.cost.energy} 精力`);
                    }
                    if (ch.cost.hpPct) {
                      const hpNeed = Math.max(1, Math.round(c.maxHp * ch.cost.hpPct));
                      if (p.hp <= hpNeed) disabled = true;
                      costs.push(`献 ${Math.round(ch.cost.hpPct * 100)}% 气血`);
                    }
                  }
                  const costHtml = costs.length
                    ? `<span class="choice-cost ${disabled ? 'is-short' : ''}">${costs.join(' · ')}${disabled ? '（不足）' : ''}</span>`
                    : '';
                  return `
                    <button class="choice-btn" data-action="event-choice" data-index="${idx}" ${disabled ? 'disabled' : ''}>
                      <span class="choice-label">${esc(ch.label)}</span>
                      ${costHtml}
                    </button>
                  `;
                }).join('');
              })()}
            </div>
          </div>
        `);
      }
    }

    if (!state.activeEvent && inJourney && state.journey.lastResult) {
      const lr = state.journey.lastResult;
      const ez = Data.getZone(state.journey.zoneId || state.idle.zoneId);
      const cost = ez.energyCost || 10;
      const canNext = state.player.energy >= cost;
      const energyPillCnt = Engine.getItemCount(state, 'pill_energy');
      const resNpc = lr.npcId && Data.NPCS ? Data.NPCS[lr.npcId] : null;
      const untilMilestone = 4 - ((state.stats.explores || 0) % 4);
      blocks.push(`
        <div class="stage-card ${lr.milestone || lr.isMain ? 'main-quest' : resNpc ? 'npc-event' : 'expedition'}">
          <div class="stage-kicker">${lr.isMain ? '主线落幕' : resNpc ? `红尘余韵 · ${esc(resNpc.name)}` : `漫行所见 · ${esc(ez.name)}`}</div>
          ${lr.title ? `<h3 class="stage-title">${esc(lr.title)}</h3>` : ''}
          ${lr.log ? `<p class="stage-text">${esc(lr.log)}</p>` : ''}
          ${lr.battleSummary ? `<div class="muted" style="font-size:0.857rem;margin-bottom:6px;color:${lr.battleWin ? 'var(--jade)' : 'var(--crimson)'}">${lr.battleWin ? '⚔ 胜出：' : '⚔ 受挫：'}${esc(lr.battleSummary)}</div>` : ''}
          ${Array.isArray(lr.extras) && lr.extras.length ? `
            <div class="synergy-row" style="margin-bottom:8px">
              ${lr.extras.map((t) => {
                const cls = /煞厄|损血|损灵力|损修为|损精力|损悟道|失灵石|好感 -/.test(t)
                  ? 'crimson'
                  : /道痕|灵佑/.test(t)
                    ? 'gold'
                    : /好感/.test(t)
                      ? 'pink'
                      : 'jade';
                return `<span class="tag ${cls}">${esc(t)}</span>`;
              }).join('')}
            </div>
          ` : ''}
          ${lr.clueGain ? `
            <div class="clue-whisper">
              <div class="clue-whisper-head">
                <span>✦ ${esc(lr.clueGain.questTitle)} · 线索 ${lr.clueGain.cur}/${lr.clueGain.needed}</span>
                ${lr.clueGain.ready ? '<span class="tag gold">线索已齐 · 正幕将现</span>' : ''}
              </div>
              <p>${esc(lr.clueGain.snippet)}</p>
            </div>
          ` : ''}
          ${lr.milestone && Array.isArray(lr.milestone.extras) ? `
            <div class="exp-bonus-box">
              <div class="exp-bonus-title">✦ 行万里路 · 道心顿悟（额外收获）</div>
              <div class="synergy-row">
                ${lr.milestone.extras.map((t) => `<span class="tag gold">${esc(t)}</span>`).join('')}
              </div>
            </div>
          ` : ''}
          <div class="btn-row" style="margin-top:10px;flex-wrap:wrap;align-items:center">
            <button class="btn btn-primary" data-action="journey-next" ${canNext ? '' : 'disabled'}>
              ${canNext ? `继续漫行（耗 ${cost} 精）` : `精力不足（需 ${cost}，余 ${Math.floor(state.player.energy)}）`}
            </button>
            ${!canNext && energyPillCnt > 0 ? `<button class="btn btn-jade" data-action="expedition-use-energy">饮用回神露（余 ${energyPillCnt}）</button>` : ''}
            <button class="btn btn-jade" data-action="journey-resume-idle">暂歇并恢复托管</button>
            <button class="btn btn-ghost" data-action="journey-end">收队</button>
            <span class="muted" style="font-size:0.75rem;margin-left:auto">再游历 ${untilMilestone} 次触发顿悟</span>
          </div>
        </div>
      `);
    }

    if (state.fate && !state.fate.id && Array.isArray(state.fate.choices) && state.fate.choices.length > 0 && !state.activeEvent && !state.activeDungeon && !state.offlineReport) {
      const rerollLabel = state.fate.rerolled ? '逆天改命（40灵石）' : '免费重随一次';
      blocks.push(`
        <div class="stage-card main-quest">
          <div class="card-head">
            <span class="stage-kicker">先天命格 · 本世三选一</span>
            <button class="btn-link" data-action="reroll-fate">${rerollLabel}</button>
          </div>
          <p class="stage-text" style="font-size:0.893rem">踏入仙途之初，天道降下三缕命格（择定后伴随本世，轮回重修可重新抽取）：</p>
          <div class="choice-list">
            ${state.fate.choices.map((fid) => {
              const f = Data.getFate(fid);
              if (!f) return '';
              return `
                <button class="choice-btn" data-action="choose-fate" data-fate="${f.id}">
                  <span class="choice-label" style="color:var(--accent)">【${esc(f.name)}】</span>
                  <span class="choice-desc">${esc(f.desc)}</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      `);
    }

    if (state.activeDungeon) {
      const ad = state.activeDungeon;
      const dg = Data.getDungeon(ad.dungeonId);
      const room = ad.room;
      const btnText = room.type === 'boss' ? '挑战秘境首领' : room.type === 'combat' ? '拔剑迎战' : room.type === 'treasure' ? '开启古箱' : '饮泉调息';
      const modsHtml = Array.isArray(ad.mods) && ad.mods.length
        ? `<div class="btn-row">${ad.mods.map((m) => `<span class="tag" style="color:var(--crimson);border-color:var(--crimson)" title="${esc(m.desc)}">${esc(m.name)}：${esc(m.desc)}</span>`).join('')}</div>`
        : '';
      blocks.push(`
        <div class="stage-card dungeon">
          <img class="zone-thumb" style="height:clamp(100px,7.8rem,170px);margin-bottom:4px" src="assets/img/${esc(dg.id)}.jpg" alt="${esc(dg.name)}" onerror="this.style.display='none'" />
          <div class="stage-kicker">${esc(dg.name)} · 第 ${ad.floor} / ${ad.maxFloors} 层</div>
          <h3 class="stage-title">${esc(room.title)}</h3>
          ${modsHtml}
          <p class="stage-text">${esc(room.desc)}</p>
          ${ad.lastMessage ? `<div class="muted">上一步：${esc(ad.lastMessage)}</div>` : ''}
          ${ad.lastTranscript && ad.lastTranscript.length ? `
            <div class="transcript-box">${renderTranscriptLines(ad.lastTranscript)}</div>
          ` : ''}
          <div class="btn-row">
            <button class="btn btn-jade" data-action="dungeon-proceed">${btnText}</button>
            <button class="btn btn-ghost" data-action="dungeon-retreat">御风撤退（保底带回）</button>
          </div>
        </div>
      `);
    }

    if (state.lastBattleReport && !state.activeEvent && !state.activeDungeon) {
      const br = state.lastBattleReport;
      let dpsHtml = '';
      if (br.dmgStats) {
        const ds = br.dmgStats;
        const tot = Math.max(1, (ds.direct || 0) + (ds.poison || 0) + (ds.burn || 0) + (ds.summon || 0) + (ds.thorns || 0) + (ds.burst || 0));
        const parts = [
          ['直伤', ds.direct, '#6eaef0'],
          ['中毒', ds.poison, '#5fb89c'],
          ['灼烧', ds.burn, '#f08c6a'],
          ['召唤', ds.summon, '#c58af9'],
          ['反伤', ds.thorns, '#e0a96d'],
          ['爆发', ds.burst, '#d4af6a']
        ].filter(([, v]) => v > 0);
        if (parts.length > 0) {
          dpsHtml = `
            <div class="dps-bar">
              ${parts.map(([, v, col]) => `<div style="width:${(v / tot) * 100}%;background:${col}"></div>`).join('')}
            </div>
            <div class="dps-legend">
              <span>总伤 <strong style="color:var(--text)">${Utils.formatNum(Math.round(tot))}</strong></span>
              ${parts.map(([k, v, col]) => `<span title="${k}：${Math.round(v)}"><i style="color:${col}">●</i> ${k} ${Math.round((v / tot) * 100)}% (${Utils.formatNum(Math.round(v))})</span>`).join('')}
            </div>
          `;
        }
      }
      blocks.push(`
        <div class="stage-card report">
          <div class="card-head">
            <span class="stage-kicker">${esc(br.title)} · ${br.win ? '胜出' : '惜败'}</span>
            <button class="btn-link" data-action="dismiss-report">收起</button>
          </div>
          <div style="font-size:0.929rem">${esc(br.summary)}</div>
          ${dpsHtml}
          ${!br.win && Engine.diagnoseDefeat ? (() => {
            const tips = Engine.diagnoseDefeat(state, br.traits);
            if (!tips.length) return '';
            return `<div class="diag-box"><strong>✦ 战败诊断建议：</strong><ul>${tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>`;
          })() : ''}
          <div class="transcript-box">${renderTranscriptLines(br.transcript)}</div>
        </div>
      `);
    }

    host.innerHTML = blocks.join('');
  };

  XT.UI.renderLogs = function (state, force) {
    const list = document.getElementById('log-list');
    if (!list) return;
    const latest = state.logs.length ? state.logs[state.logs.length - 1].id : null;
    if (!force && latest === XT.UI._lastLogId) return;
    XT.UI._lastLogId = latest;

    const filter = state.settings.logFilter || 'all';
    document.querySelectorAll('#log-filters .chip').forEach((c) => {
      c.classList.toggle('active', c.dataset.filter === filter);
    });
    const items = state.logs.filter((l) => filter === 'all' || l.type === filter).slice().reverse();
    if (items.length === 0) {
      list.innerHTML = `<div class="empty-state">暂无相关游历记录。</div>`;
      return;
    }
    list.innerHTML = items.map((l) => `
      <div class="log-item type-${esc(l.type)}">
        <span class="t">${esc(l.time)}</span>${esc(l.text)}
      </div>
    `).join('');
  };

  XT.UI.renderTab = function (state) {
    const host = document.getElementById('tab-body');
    if (!host) return;
    const tab = XT.UI.currentTab;
    const scrollTop = host.scrollTop;
    const openDetailsIds = new Set();
    if (host.querySelectorAll) {
      host.querySelectorAll('details[id]').forEach((d) => {
        if (d.open) openDetailsIds.add(d.id);
      });
    }

    if (!XT.UI._tabIconsReady) {
      const tabIconMap = { idle: 'idle', adventure: 'compass', skills: 'sword', bag: 'bag', sect: 'sect', npc: 'heart', shop: 'shop' };
      document.querySelectorAll('#main-tabs .tab').forEach((btn) => {
        const ic = tabIconMap[btn.dataset.tab];
        if (ic && !btn.querySelector('.tab-xi')) {
          const existingDot = btn.querySelector('.tab-dot');
          const label = btn.textContent.trim();
          btn.innerHTML = `${Icons.svg(ic, 14, 'tab-xi')}<span>${esc(label)}</span>`;
          if (existingDot) btn.appendChild(existingDot);
        }
      });
      XT.UI._tabIconsReady = true;
    }

    document.querySelectorAll('#main-tabs .tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });

    if (tab === 'idle') host.innerHTML = renderIdleTab(state);
    else if (tab === 'adventure') host.innerHTML = renderAdventureTab(state);
    else if (tab === 'skills') host.innerHTML = renderSkillsTab(state);
    else if (tab === 'bag') host.innerHTML = renderBagTab(state);
    else if (tab === 'sect') host.innerHTML = renderSectTab(state);
    else if (tab === 'npc') host.innerHTML = renderNpcTab(state);
    else if (tab === 'shop') host.innerHTML = renderShopTab(state);

    if (openDetailsIds.size > 0) {
      openDetailsIds.forEach((id) => {
        const d = host.querySelector(`details#${id}`);
        if (d) d.open = true;
      });
    }

    host.scrollTop = scrollTop;
  };

  function renderIdleTab(state) {
    const idle = state.idle;
    const mode = idle.mode;
    const p = state.player;
    const c = state.computed;
    const curZoneId = idle.zoneId;
    const curRealm = p.realmIndex;
    const heat = Math.round(p.battleHeat || 0);
    const secPct = Math.round((p.seclusionBonus || 0) * 100);
    const upgradableSkills = Object.keys(state.skills.owned)
      .map((id) => Data.SKILLS[id])
      .filter((sk) => sk && state.skills.owned[sk.id] < sk.maxLevel);

    const trig = Engine.HEAT_TRIGGER || 80;
    const hMult = Engine.getHeatCultMult ? Engine.getHeatCultMult(state) : 2.2;
    const interval = Engine.calcCombatInterval ? Engine.calcCombatInterval(idle.lastRounds, state) : 4;
    const isRetreated = Boolean(idle.retreated && heat <= 0);
    const phaseLabel = !idle.enabled
      ? '已暂停'
      : idle.mode === 'cultivate'
        ? (isRetreated ? '安全静修（战力不足）' : '闭关炼化心火中')
        : idle.resting
          ? '原地调息中'
          : `自动历战中（约 ${interval}s/场）`;
    const phaseColor = !idle.enabled
      ? 'var(--text-muted)'
      : isRetreated
        ? 'var(--crimson)'
        : idle.mode === 'cultivate'
          ? 'var(--jade)'
          : idle.resting
            ? 'var(--accent)'
            : 'var(--blue)';

    return `
      <div class="card ${idle.enabled ? 'active' : ''}">
        <div class="card-head">
          <div>
            <div class="card-title">${idle.enabled ? '全自动托管 · 运行中' : '全自动托管 · 已暂停'}${(state.tribulation || 0) > 0 ? ` <span class="tag" style="color:var(--crimson);border-color:var(--crimson);font-size:0.714rem">天劫 ${state.tribulation} 阶</span>` : ''}</div>
            <div class="muted" style="color:${phaseColor};font-weight:600">当前阶段：${phaseLabel}</div>
          </div>
          <button class="btn ${idle.enabled ? '' : 'btn-jade'}" data-action="toggle-idle">
            ${idle.enabled ? '关闭托管' : '开启托管'}
          </button>
        </div>
        <div class="muted" style="font-size:0.786rem">
          自动循环：<strong>打怪刷装攒心火</strong>（清怪越快间隔越短）→ 残血自动调息 → 心火满 <strong>${trig}</strong> 自动<strong>闭关炼化</strong>（修为 ×${hMult} + 悟道 + 破境感悟）→ 炼完继续出战。关闭托管后可外出探险/刷秘境。
        </div>
        ${isRetreated ? `
          <div class="card-head" style="margin-top:4px;padding:6px 8px;border:1px solid var(--crimson);border-radius:6px;background:var(--crimson-soft)">
            <span style="font-size:0.821rem;color:var(--crimson)">⚠ 连续战败 3 次，已退入安全静修（仅 ${Math.round((Engine.SAFE_CULT_MULT || 0.25) * 100)}% 兜底修为）。强化 Build 或切区后会自动出战。</span>
            <button class="btn btn-sm btn-primary" data-action="retry-hunt" style="flex-shrink:0">重新出战</button>
          </div>
        ` : ''}
      </div>

      <div class="mini-line" style="align-items:center">
        <span class="muted">自动历战残血调息阈值</span>
        <select class="slot-select" style="width:auto;padding:2px 8px;font-size:0.857rem" data-action="set-rest-pct">
          ${[0.2, 0.3, 0.4, 0.5, 0.6].map((v) => `<option value="${v}" ${Math.abs((idle.autoRestPct || 0.3) - v) < 0.01 ? 'selected' : ''}>低于 ${Math.round(v * 100)}% 调息</option>`).join('')}
        </select>
      </div>
      <div class="mini-line" style="align-items:center;margin-top:-2px">
        <label class="inline-check" style="font-size:0.821rem" title="默认开启：收益≤100%时积极尝试叩关并推进至更高区域（支持越级挑战）；若在新区域连败3次，自动退回上一已开荒区，待换装/升级/突破后再试；手动切回前一级时自动关闭。">
          <input type="checkbox" data-action="toggle-auto-zone" ${state.settings.autoSwitchZone !== false ? 'checked' : ''} />
          自动推进更高区域（允许越级试探）
        </label>
        ${state.settings.autoSwitchZone === false ? '<span class="tag" style="font-size:0.714rem;color:var(--accent);border-color:var(--border-accent)">已手动锁定</span>' : '<span class="muted" style="font-size:0.75rem">失败自动退回</span>'}
      </div>

      <div class="card">
        <div class="card-head">
          <span class="card-title">心火与闭关状态</span>
          <span class="tag jade">炼化 +${(c.cultPerSec * hMult).toFixed(1)} 修为/秒 · +${c.insightPerSec.toFixed(1)} 悟道/秒</span>
        </div>
        <div class="bar-group">
          <div class="bar-meta">
            <span>历战心火（满 ${trig} 自动闭关炼化）</span>
            <span style="color:${heat >= trig ? 'var(--jade)' : 'var(--accent)'}">${heat} / ${trig}</span>
          </div>
          <div class="bar-track"><div class="bar-fill bar-heat" style="width:${Math.min(100, (heat / trig) * 100)}%"></div></div>
        </div>
        <div class="bar-group" style="margin-top:4px">
          <div class="bar-meta">
            <span>破境感悟（炼化心火时积累，突破消耗）</span>
            <span style="color:var(--jade)">+${secPct}% / +15%</span>
          </div>
          <div class="bar-track"><div class="bar-fill bar-jade" style="width:${(secPct / 15) * 100}%"></div></div>
        </div>
        <div style="margin-top:6px">
          <div class="muted" style="font-size:0.786rem;margin-bottom:3px">闭关主悟功法（该功法升级悟道消耗 -15%）</div>
          <select class="slot-select" data-action="set-focus-skill">
            <option value="">— 随意吐纳（无指定） —</option>
            ${upgradableSkills.map((sk) => `
              <option value="${sk.id}" ${idle.focusSkillId === sk.id ? 'selected' : ''}>${esc(sk.name)}（当前 ${state.skills.owned[sk.id]}/${sk.maxLevel} 重）</option>
            `).join('')}
          </select>
        </div>
      </div>

      <div class="section-label">苍溟五域 · 修行与挂机区域（10 境）</div>
      ${(Data.WORLDVIEW ? Data.WORLDVIEW.domains : []).map((dom) => {
        const dz = Data.ZONES.filter((z) => z.domainId === dom.id);
        return `
          <div class="muted" style="font-size:0.821rem;margin-top:4px;color:var(--accent);font-weight:600">
            ◈ ${esc(dom.name)}（${esc(dom.realm)}）
          </div>
          ${dz.map((z) => {
            const zIdx = Data.ZONES.findIndex((x) => x.id === z.id);
            const prevCleared = zIdx <= 0 || Engine.isZoneCleared(state, Data.ZONES[zIdx - 1].id);
            const isOverRealm = curRealm < (z.reqRealm || 0);
            const locked = isOverRealm && !prevCleared;
            const cleared = Engine.isZoneCleared(state, z.id);
            const active = z.id === curZoneId;
            const zEff = Engine.getZoneEfficiency(curRealm, z, Engine.hasAtlas && Engine.hasAtlas(state, 'at_decay'));
            const enemyNames = z.enemies.map((id) => Data.ENEMIES[id].name).join('、');
            const guard = !cleared && !locked ? Engine.buildZoneGuardian(z) : null;
            return `
              <div class="card ${active ? 'active' : ''}" style="${locked ? 'opacity:0.72' : ''}">
                ${!locked ? zoneImgTag(z, 'zone-thumb') : ''}
                <div class="card-head">
                  <span class="card-title">${esc(z.name)} <span class="muted" style="font-weight:400;font-size:0.786rem">${esc(z.realmTag || '')}</span>${!locked && isOverRealm ? ' <span class="tag gold" style="font-size:0.714rem">越级</span>' : ''}${!locked && cleared && z.id !== 'zone_qingyun' ? ' <span class="tag jade" style="font-size:0.714rem">已开荒</span>' : ''}</span>
                  <span class="tag ${zEff < 1 ? '' : active ? 'gold' : ''}" ${zEff < 1 ? 'style="color:var(--crimson);border-color:var(--crimson)"' : ''}>${zEff < 1 ? `收益 ${Math.round(zEff * 100)}%` : esc(zoneBonusText(z))}</span>
                </div>
                ${!locked ? `<p class="card-desc">${esc(z.desc)}</p><div class="muted">常见敌手：${esc(enemyNames)}${zEff < 1 ? ' · <span style="color:var(--crimson)">境界过高（手动奇遇不受衰减）</span>' : isOverRealm ? ` · <span style="color:var(--accent)">推荐【${esc(Data.getRealm(z.reqRealm).name)}】</span>` : ''}</div>` : ''}
                ${!locked && Data.getZoneLoot ? (() => {
                  const zl = Data.getZoneLoot(z.id);
                  if (!zl) return '';
                  const rareNames = (zl.rareDrops || []).slice(0, 4).map((r) => Data.ITEMS[r.id] && Data.ITEMS[r.id].name).filter(Boolean).join('、');
                  return `<div class="zone-loot-box"><span><strong>装备产出：</strong>${esc(zl.specialty)}</span><span><strong>词条倾向：</strong>${esc(zl.affixLabel)}（约 ${Math.round((zl.equipChance || 0.35) * 100)}% 掉装）</span>${rareNames ? `<span><strong>低概率惊喜：</strong>${esc(rareNames)}</span>` : ''}</div>`;
                })() : ''}
                ${guard ? `<div class="muted" style="font-size:0.786rem;color:var(--accent)">镇守试炼：${esc(guard.name)}（血 ${Utils.formatNum(guard.hp)} · 攻 ${guard.atk} · 防 ${guard.def}，失败不扣血）${renderTraitTags(guard.traits)}</div>` : ''}
                <div class="card-head" style="margin-top:2px">
                  <span class="muted">${locked ? `需先开荒【${esc(Data.ZONES[zIdx - 1].name)}】或达【${esc(Data.getRealm(z.reqRealm).name)}】` : !cleared ? (isOverRealm ? '可越级挑战镇守解锁挂机' : '击败镇守后解锁此地挂机') : `探险耗精力 ${z.energyCost}`}</span>
                  ${active
                    ? '<button class="btn btn-sm" disabled>当前所在</button>'
                    : locked
                      ? '<button class="btn btn-sm" disabled>未解锁</button>'
                      : !cleared
                        ? `<button class="btn btn-sm btn-primary" data-action="challenge-guardian" data-zone="${z.id}">${isOverRealm ? '越级叩关' : '叩关试炼'}</button>`
                        : `<button class="btn btn-sm btn-jade" data-action="set-zone" data-zone="${z.id}">前往此处</button>`}
                </div>
              </div>
            `;
          }).join('')}
        `;
      }).join('')}
    `;
  }

  function renderAdventureTab(state) {
    const sub = XT.UI.advSubTab || 'explore';
    const at = state.atlas || { points: 0, earned: 0, unlocked: [] };
    const subBar = `
      <div class="btn-row">
        <button class="chip ${sub === 'explore' ? 'active' : ''}" data-action="adv-subtab" data-sub="explore">${Icons.svg('compass', 12, 'xi-inline')}探险与秘境</button>
        <button class="chip ${sub === 'atlas' ? 'active' : ''}" data-action="adv-subtab" data-sub="atlas">${Icons.svg('atlas', 12, 'xi-inline')}异界图谱${at.points > 0 ? `(${at.points})` : ''}</button>
      </div>
    `;
    if (sub === 'atlas') {
      const tribUnlocked = ((state.meta && state.meta.ascensions) || 0) >= 1 || (state.player.realmIndex || 0) >= 16;
      const tribLv = state.tribulation || 0;
      const tb = Data.getTribulationBonus(tribLv);
      return subBar + `
        <div class="card active">
          <div class="card-head">
            <div>
              <div class="card-title">异界图谱 · 刷宝偏好（跨轮回保留）</div>
              <div class="muted" style="font-size:0.786rem">首通镇妖塔 10–100 层妖王（10点）与 5 座词缀秘境（5点）共可获 ${Data.ATLAS_MAX_POINTS} 点。</div>
            </div>
            <div class="btn-row">
              <span class="tag gold">余 ${at.points} / ${at.earned}</span>
              <button class="btn btn-sm" data-action="reset-atlas" ${(at.unlocked || []).length && state.player.stones >= 100 ? '' : 'disabled'}>重置(100)</button>
            </div>
          </div>
        </div>
        ${(Data.ATLAS_NODES || []).map((n) => {
          const on = (at.unlocked || []).includes(n.id);
          const can = !on && (at.points || 0) >= n.cost;
          return `
            <div class="card ${on ? 'active' : ''}">
              <div class="card-head">
                <span class="card-title xi-row">${Icons.badge(n.cat === '洞府' ? 'garden' : n.cat === '战斗' ? 'sword' : n.cat === '秘境' ? 'tower' : 'atlas', { size: 'sm', color: on ? '#d4af6a' : '#9aa3b0' })}${esc(n.name)} <span class="tag">${esc(n.cat)}</span> <span class="muted" style="font-size:0.786rem">耗 ${n.cost} 点</span></span>
                <button class="btn btn-sm ${on ? '' : can ? 'btn-primary' : ''}" data-action="unlock-atlas" data-node="${n.id}" ${on || !can ? 'disabled' : ''}>${on ? '已激活' : '激活'}</button>
              </div>
              <div class="muted" style="font-size:0.821rem">${esc(n.desc)}</div>
            </div>
          `;
        }).join('')}
        <div class="section-label">终局难度 · 天劫压制（0–5 阶）</div>
        <div class="card ${tribLv > 0 ? 'active' : ''}">
          <div class="mini-line" style="align-items:center">
            <span>当前天劫阶数</span>
            <select class="slot-select" style="width:auto;padding:2px 8px;font-size:0.857rem" data-action="set-tribulation" ${tribUnlocked ? '' : 'disabled'}>
              ${[0, 1, 2, 3, 4, 5].map((lv) => `<option value="${lv}" ${tribLv === lv ? 'selected' : ''}>${lv === 0 ? '0 阶（常规）' : `天劫 ${lv} 阶`}</option>`).join('')}
            </select>
          </div>
          <div class="muted" style="font-size:0.786rem;margin-top:4px">
            ${tribUnlocked
              ? (tribLv > 0 ? `敌血 ×${tb.enemyHpMult.toFixed(2)} · 敌攻 ×${tb.enemyAtkMult.toFixed(2)} ｜ 掉宝 +${Math.round(tb.dropBonus * 100)}% · 灵石 +${Math.round(tb.stoneBonus * 100)}% · 修为 ×${tb.expMult.toFixed(1)} · 额外造化玉掉率 +${(tb.divineChance * 100).toFixed(1)}%` : '提升怪物强度以换取大幅掉宝、灵石、修为与造化玉额外掉率。')
              : '需达到【化神初期】或完成 1 次飞升轮回后解锁。'}
          </div>
        </div>
      `;
    }

    const zone = Data.getZone(state.idle.zoneId);
    const idling = Boolean(state.idle.enabled);
    const busy = Boolean(state.activeEvent || state.activeDungeon);
    const inJourney = Boolean(state.journey && state.journey.open);
    const canExplore = !busy && !inJourney && state.player.energy >= zone.energyCost;
    const rumor = Engine.Actions && Engine.Actions.getZoneRumor ? Engine.Actions.getZoneRumor(state, zone.id) : null;
    const untilMilestone = 4 - ((state.stats.explores || 0) % 4);
    const twFloor = (state.tower && state.tower.floor) || 1;
    const twBossTraits = twFloor % 10 === 0 && Data.getTowerBossTraits ? Data.getTowerBossTraits(twFloor) : [];

    const doneCount = Data.MAIN_QUESTS.filter((q) => state.flags[q.doneFlag]).length;
    const nextQuest = Data.MAIN_QUESTS.find((q) => !state.flags[q.doneFlag]);
    const actNums = ['一', '二', '三', '四', '五', '六'];
    let qRealmOk = false;
    let qZoneOk = false;
    let qInZone = false;
    let qZoneNeedClear = null;
    let qZoneName = '任意区域';
    let qClues = 0;
    let qNeeded = 2;
    if (nextQuest) {
      qRealmOk = (state.player.realmIndex || 0) >= (nextQuest.minRealm || 0);
      qNeeded = nextQuest.cluesNeeded || 2;
      qClues = Math.min(qNeeded, state.mqClues || 0);
      if (!Array.isArray(nextQuest.zones) || nextQuest.zones.length === 0) {
        qZoneOk = true;
        qInZone = true;
      } else {
        qZoneName = nextQuest.zones.map((zid) => (Data.getZone(zid) ? Data.getZone(zid).name : zid)).join(' / ');
        qInZone = nextQuest.zones.includes(zone.id);
        const clearedMatch = nextQuest.zones.find((zid) => Engine.isZoneCleared(state, zid));
        if (clearedMatch) qZoneOk = true;
        else qZoneNeedClear = Data.getZone(nextQuest.zones[0]);
      }
    }

    return subBar + `
      <div class="section-label">随缘漫行 · 外出历练</div>
      <div class="card active">
        <div class="card-head">
          <span class="card-title">漫行 · ${esc(zone.name)}</span>
          <span class="tag jade">每次耗精力 ${zone.energyCost}</span>
        </div>
        <p class="card-desc">在山川间随缘游历，邂逅红尘故人、手写奇遇与秘地残阁；<strong>主线线索与特殊道痕/灵佑会自然融入途中</strong>，不再硬性拆分。每累计游历 4 次触发【行万里路·顿悟】（再 ${untilMilestone} 次）。</p>
        ${rumor ? `<div class="rumor-pill" style="width:fit-content;margin-bottom:4px">♥ ${esc(rumor.text)}</div>` : ''}
        <div class="btn-row">
          ${inJourney ? `
            <button class="btn btn-primary" data-action="journey-focus">回到当前漫行</button>
          ` : `
            <button class="btn btn-primary" data-action="explore" ${canExplore ? '' : 'disabled'}>
              ${busy ? '请先处理当前事件' : !canExplore ? '精力不足' : idling ? '暂停托管并外出历练' : '启程外出历练'}
            </button>
          `}
        </div>
      </div>

      <div class="section-label">暗线传闻 · 《青云秘卷》（${doneCount}/${Data.MAIN_QUESTS.length}）</div>
      <div class="card">
        <div class="mq-strip">
          ${Data.MAIN_QUESTS.map((q, i) => {
            const done = Boolean(state.flags[q.doneFlag]);
            const isCur = nextQuest && nextQuest.id === q.id;
            return `<span class="mq-node ${done ? 'done' : isCur ? 'cur' : ''}" title="${esc(q.title)}">${done ? '✓' : actNums[i] || (i + 1)}</span>${i < Data.MAIN_QUESTS.length - 1 ? `<span class="mq-line ${done ? 'done' : ''}"></span>` : ''}`;
          }).join('')}
        </div>
        ${nextQuest ? `
          <div class="card-head" style="margin-top:6px">
            <span class="card-title" style="color:var(--accent)">${esc(nextQuest.title)}</span>
            <span class="tag ${qRealmOk && qClues >= qNeeded ? 'gold' : ''}">${!qRealmOk ? '机缘未至' : qClues >= qNeeded ? '线索已齐 · 待缘现' : `线索 ${qClues}/${qNeeded}`}</span>
          </div>
          ${qRealmOk ? `
            <div class="bar-group" style="margin:4px 0">
              <div class="bar-track"><div class="bar-fill bar-exp" style="width:${Math.round((qClues / qNeeded) * 100)}%"></div></div>
            </div>
          ` : ''}
          <p class="card-desc">${esc(nextQuest.hint)}</p>
          ${qRealmOk && qClues > 0 && nextQuest.clueSnippets && nextQuest.clueSnippets[qClues - 1] ? `
            <div class="muted" style="font-size:0.786rem;font-style:italic;border-left:2px solid var(--border-accent);padding-left:8px;margin:2px 0">
              最新传闻：${esc(nextQuest.clueSnippets[qClues - 1])}
            </div>
          ` : ''}
          <div class="synergy-row" style="margin:4px 0">
            <span class="tag ${qRealmOk ? 'jade' : ''}" style="${qRealmOk ? '' : 'color:var(--crimson);border-color:var(--crimson)'}">${qRealmOk ? '✓ 境界达标' : `需【${esc(Data.getRealm(nextQuest.minRealm).name)}】`}</span>
            <span class="tag ${qInZone ? 'jade' : ''}">${qInZone ? `✓ 身处${esc(qZoneName)}` : `传闻多见于【${esc(qZoneName)}】`}</span>
            ${nextQuest.rewardHint ? `<span class="tag">赏：${esc(nextQuest.rewardHint)}</span>` : ''}
          </div>
          ${qRealmOk && !qInZone ? `
            <div class="btn-row" style="margin-top:4px">
              <button class="btn btn-sm" data-action="quest-go" ${busy ? 'disabled' : ''}>
                ${!qZoneOk ? `前往叩关【${esc(qZoneNeedClear ? qZoneNeedClear.name : '')}】` : `前往【${esc(qZoneName.split(' / ')[0])}】漫行`}
              </button>
            </div>
          ` : ''}
        ` : `
          <div class="card-head" style="margin-top:6px">
            <span class="card-title" style="color:var(--jade)">秘卷圆满 · 仙门初启</span>
            <span class="tag jade">已完结</span>
          </div>
          <p class="card-desc">当前全部六幕主线已圆满完成！你可继续随缘漫行、探索红尘支线与收集本世道痕。</p>
        `}
        <details id="mq-details-box" class="mq-details">
          <summary>查看全部六幕进度</summary>
          <div class="mq-list">
            ${Data.MAIN_QUESTS.map((q) => {
              const done = Boolean(state.flags[q.doneFlag]);
              const isCur = nextQuest && nextQuest.id === q.id;
              return `<div class="mq-list-row ${done ? 'done' : isCur ? 'cur' : ''}"><span>${done ? '✓' : isCur ? '▶' : '○'} ${esc(q.title)}</span><span class="muted">${done ? '已完成' : isCur ? '进行中' : '未解锁'}</span></div>`;
            }).join('')}
          </div>
        </details>
      </div>

      <div class="section-label">
        <span class="xi-row">${Icons.svg('tower', 13, '', 'var(--accent)')}无尽镇妖塔（0精力 · 检验构筑）</span>
        <span class="tag gold">最高第 ${(state.tower && state.tower.bestFloor) || 0} 层</span>
      </div>
      <div class="card">
        <img class="zone-thumb" src="assets/img/banner_tower.jpg" alt="无尽镇妖塔" onerror="this.style.display='none'" />
        <div class="card-head">
          <div>
            <div class="card-title">当前：第 ${twFloor} 层${twFloor % 10 === 0 ? ` <span class="tag" style="color:var(--crimson);border-color:var(--crimson)">妖王层</span> ${renderTraitTags(twBossTraits)}` : ''}</div>
            <div class="muted">不损真实气血、托管中也可随时挑战；每 10 层首通赠【图谱点 +1】【造化玉 ×1】、未习得功法/符文与随机装备（30/60/100 层额外赠天赋点 +1）！</div>
          </div>
          <button class="btn btn-sm btn-primary" data-action="challenge-tower">挑战此层</button>
        </div>
      </div>

      <div class="section-label">
        <span class="xi-row">${Icons.svg('compass', 13, '', 'var(--jade)')}秘境副本（可附加词缀）</span>
        <select class="slot-select" style="width:auto;padding:2px 6px;font-size:0.786rem" data-action="set-dungeon-mods">
          ${[
            [0, '0词缀 · 常规'],
            [1, '1词缀 · 奖励+35%'],
            [2, '2词缀 · 奖励+75%'],
            [3, '3词缀 · +125%必掉造化玉']
          ].map(([v, l]) => `<option value="${v}" ${((state.settings && Number(state.settings.dungeonModCount)) || 0) === v ? 'selected' : ''}>${l}</option>`).join('')}
        </select>
      </div>
      ${Data.DUNGEONS.map((dg) => {
        const isOverRealm = state.player.realmIndex < (dg.reqRealm || 0);
        const canEnter = !idling && !busy && state.player.energy >= dg.energyCost;
        const bTraits = (Data.DUNGEON_BOSS_TRAITS && dg.bossId && Data.DUNGEON_BOSS_TRAITS[dg.bossId]) || [];
        return `
          <div class="card">
            <img class="zone-thumb" src="assets/img/${esc(dg.id)}.jpg" alt="${esc(dg.name)}" onerror="this.style.display='none'" />
            <div class="card-head">
              <span class="card-title">${esc(dg.name)} ${isOverRealm ? '<span class="tag gold" style="font-size:0.714rem">越级</span> ' : ''}${renderTraitTags(bTraits)}</span>
              <span class="tag">${dg.floors} 层 · 精力 ${dg.energyCost}</span>
            </div>
            <p class="card-desc">${esc(dg.desc)}</p>
            <div class="muted">${esc(dg.recLabel)} · 通关必得修为 +${dg.clearBonus.exp}、灵石 +${dg.clearBonus.stones}</div>
            ${Data.getDungeonRewardPool ? (() => {
              const dp = Data.getDungeonRewardPool(dg.id);
              return dp ? `<div class="dg-pool-line"><strong>功法/符文：</strong>${esc(dp.label)}（通关必得 1 件，≥2 词缀双掉；优先未习得）</div>` : '';
            })() : ''}
            <div class="card-head" style="margin-top:2px">
              <span class="muted">${isOverRealm ? `推荐【${esc(Data.getRealm(dg.reqRealm).name)}】 · 可越级挑战（可随时撤退保底）` : '可随时撤退保底'}</span>
              <div class="btn-row">
                ${state.flags && state.flags[`cleared_${dg.id}`] ? `
                  <button class="btn btn-sm" data-action="sweep-dungeon" data-dungeon="${dg.id}" ${canEnter ? '' : 'disabled'} title="消耗同等精力快速扫荡（0词缀 · 85% 收益）">扫荡(0词缀)</button>
                ` : ''}
                <button class="btn btn-sm btn-jade" data-action="enter-dungeon" data-dungeon="${dg.id}" ${canEnter ? '' : 'disabled'}>
                  ${idling ? '需先关闭托管' : busy ? '进行中' : isOverRealm ? '越级踏入' : '踏入秘境'}
                </button>
              </div>
            </div>
          </div>
        `;
      }).join('')}
    `;
  }

  function renderSkillsTab(state) {
    const sub = XT.UI.skillSubTab || 'main';
    const asc = state.ascendancy || { id: null, unlocked: [], trialsCleared: [] };
    const ascAvail = Math.max(0, (asc.trialsCleared || []).length - (asc.unlocked || []).length);
    const subBar = `
      <div class="btn-row">
        <button class="chip ${sub === 'main' ? 'active' : ''}" data-action="skill-subtab" data-sub="main">${Icons.svg('sword', 12, 'xi-inline')}技能与功法</button>
        <button class="chip ${sub === 'asc' ? 'active' : ''}" data-action="skill-subtab" data-sub="asc">${Icons.svg('star', 12, 'xi-inline')}道统升华${ascAvail > 0 ? `(${ascAvail})` : ''}</button>
        <button class="chip ${sub === 'flask' ? 'active' : ''}" data-action="skill-subtab" data-sub="flask">${Icons.svg('gourd', 12, 'xi-inline')}灵葫芦</button>
      </div>
    `;
    if (sub === 'flask') {
      const fl = state.flasks || { unlocked: ['flask_heal'], equipped: ['flask_heal', null], charges: { flask_heal: 100 } };
      return subBar + `
        <div class="muted" style="font-size:0.786rem">随身灵葫芦（2 槽）：击杀怪物自动充能，战斗中满足条件自动触发（切磋/叩关/试炼/镇妖塔满充能且不消耗）。</div>
        <div class="equip-grid">
          ${[0, 1].map((si) => {
            const fid = fl.equipped[si];
            const fObj = fid ? Data.getFlask(fid) : null;
            const ch = fid ? Math.round((fl.charges && fl.charges[fid]) || 0) : 0;
            return `
              <div class="equip-slot ${fObj ? 'filled' : ''}">
                <div class="mini-line"><span class="slot-name xi-row">${Icons.svg('gourd', 12)}灵葫芦槽 ${si + 1}</span>${fObj ? `<button class="btn-link" data-action="equip-flask" data-slot="${si}" data-flask="">卸下</button>` : ''}</div>
                ${fObj ? `
                  <div class="xi-row" style="font-weight:600;color:${fObj.color}">${Icons.badge(Icons.getFlaskIconName(fObj), { color: fObj.color, size: 'md' })}${esc(fObj.name)} <span class="muted" style="font-size:0.75rem">(${esc(fObj.trigger)})</span></div>
                  <div class="muted" style="font-size:0.786rem">${esc(fObj.desc)}</div>
                  <div class="bar-group" style="margin-top:4px">
                    <div class="bar-meta"><span style="font-size:0.714rem">充能（耗 ${fObj.cost}）</span><span style="font-size:0.714rem">${ch}/100</span></div>
                    <div class="bar-track"><div class="bar-fill bar-jade" style="width:${ch}%;background:${fObj.color}"></div></div>
                  </div>
                ` : '<span class="muted">空</span>'}
              </div>
            `;
          }).join('')}
        </div>
        <div class="section-label">灵葫芦图鉴（8 种）</div>
        ${(Data.FLASKS || []).map((fObj) => {
          const owned = (fl.unlocked || []).includes(fObj.id);
          const inSlot = (fl.equipped || []).indexOf(fObj.id);
          return `
            <div class="card ${inSlot >= 0 ? 'active' : ''}">
              <div class="card-head">
                <span class="card-title xi-row" style="color:${fObj.color}">${Icons.badge(Icons.getFlaskIconName(fObj), { color: fObj.color, size: 'sm' })}${esc(fObj.name)} <span class="tag">${esc(fObj.trigger)}</span></span>
                <div class="btn-row">
                  ${owned
                    ? `<button class="btn btn-sm ${inSlot === 0 ? 'btn-primary' : ''}" data-action="equip-flask" data-slot="0" data-flask="${fObj.id}">槽1</button><button class="btn btn-sm ${inSlot === 1 ? 'btn-primary' : ''}" data-action="equip-flask" data-slot="1" data-flask="${fObj.id}">槽2</button>`
                    : `<button class="btn btn-sm btn-primary" data-action="buy-flask" data-flask="${fObj.id}" ${state.player.stones < fObj.price ? 'disabled' : ''}>购买(${fObj.price})</button>`}
                </div>
              </div>
              <div class="muted" style="font-size:0.786rem">${esc(fObj.desc)}（每次触发耗 ${fObj.cost} 充能）</div>
            </div>
          `;
        }).join('')}
      `;
    }
    if (sub === 'asc') {
      const canChoose = (state.player.realmIndex || 0) >= 4;
      const curAsc = asc.id ? Data.getAscendancy(asc.id) : null;
      return subBar + `
        <div class="card active">
          <img class="zone-thumb" src="assets/img/banner_ascendancy.jpg" alt="本命道统" onerror="this.style.display='none'" />
          <div class="card-head">
            <div>
              <div class="card-title">本命道统 · 升华（6 选 1）</div>
              <div class="muted" style="font-size:0.786rem">筑基后择定道统；通过 4 阶问心试炼各获 1 点升华点（共 4 点，每条 6 选 4）。</div>
            </div>
            <span class="tag gold">余 ${ascAvail} / ${(asc.trialsCleared || []).length}</span>
          </div>
        </div>
        <div class="section-label">问心试炼（不损气血 · 随时可战）</div>
        <div class="equip-grid">
          ${(Data.ASCENDANCY_TRIALS || []).map((t) => {
            const done = (asc.trialsCleared || []).includes(t.idx);
            const ok = (state.player.realmIndex || 0) >= t.reqRealm;
            return `
              <div class="card ${done ? 'active' : ''}">
                <div class="card-head">
                  <span class="card-title" style="font-size:0.857rem">${esc(t.name)}</span>
                  <button class="btn btn-sm ${done ? '' : ok ? 'btn-primary' : ''}" data-action="challenge-asc-trial" data-idx="${t.idx}" ${done || !ok ? 'disabled' : ''}>${done ? '已通过' : ok ? '挑战' : `需${Data.getRealm(t.reqRealm).majorName}`}</button>
                </div>
                <div style="margin-top:2px">${renderTraitTags(t.traits)}</div>
              </div>
            `;
          }).join('')}
        </div>
        ${curAsc ? `
          <div class="section-label">
            <span class="xi-row" style="color:${curAsc.color}">${Icons.badge(Icons.getAscendancyIconName(curAsc.id), { color: curAsc.color, size: 'sm' })}当前道统：${esc(curAsc.name)}</span>
            <div class="btn-row">
              <button class="btn btn-sm" data-action="reset-asc" ${(asc.unlocked || []).length && state.player.stones >= 120 ? '' : 'disabled'}>洗点(120)</button>
            </div>
          </div>
          <div class="muted" style="font-size:0.786rem">${esc(curAsc.desc)}</div>
          ${curAsc.nodes.map((n) => {
            const on = (asc.unlocked || []).includes(n.id);
            const can = !on && ascAvail > 0;
            return `
              <div class="card ${on ? 'active' : ''}">
                <div class="card-head">
                  <span class="card-title xi-row" style="color:${curAsc.color}">${Icons.svg(Icons.getAscendancyIconName(curAsc.id), 14, '', curAsc.color)}${esc(n.name)}</span>
                  <button class="btn btn-sm ${on ? '' : can ? 'btn-primary' : ''}" data-action="unlock-asc-node" data-node="${n.id}" ${on || !can ? 'disabled' : ''}>${on ? '已觉醒' : '觉醒(1点)'}</button>
                </div>
                <div class="muted" style="font-size:0.821rem">${esc(n.desc)}</div>
              </div>
            `;
          }).join('')}
          <div class="section-label">改换其他道统（需 180 灵石并返还升华点）</div>
        ` : `<div class="section-label">择定你的本命道统${canChoose ? '' : '（需筑基初期）'}</div>`}
        <div class="equip-grid">
          ${(Data.ASCENDANCIES || []).filter((a) => !curAsc || a.id !== curAsc.id).map((a) => `
            <div class="card">
              <div class="card-head">
                <span class="card-title xi-row" style="color:${a.color}">${Icons.badge(Icons.getAscendancyIconName(a.id), { color: a.color, size: 'sm' })}${esc(a.name)}</span>
                <button class="btn btn-sm btn-primary" data-action="choose-asc" data-asc="${a.id}" ${canChoose && (!curAsc || state.player.stones >= 180) ? '' : 'disabled'}>${curAsc ? '改换(180)' : '择定'}</button>
              </div>
              <div class="muted" style="font-size:0.786rem">${esc(a.desc)}</div>
            </div>
          `).join('')}
        </div>
      `;
    }

    const ownedIds = Object.keys(state.skills.owned).filter((id) => Data.SKILLS[id] && state.skills.owned[id] > 0);
    const unlocked = state.skills.unlockedActives || [];
    const unlockedSups = state.skills.unlockedSupports || [];
    const supSlots = state.skills.supportSlots || [[null, null], [null, null], [null, null]];
    const skillConds = Array.isArray(state.skills.skillConditions) ? state.skills.skillConditions : ['always', 'always', 'always'];
    const c = state.computed;
    const tp = (state.talents && state.talents.points) || 0;

    return subBar + `
      <div class="card active">
        <div class="card-head">
          <div>
            <div class="card-title xi-row">${Icons.svg('star', 16, '', 'var(--accent)')}万象道图（${Data.TALENT_NODES.length} 节点 · 12 基石）</div>
            <div class="muted">无固定职业限制！自由跨枝点选，随时可洗点尝试新构筑。</div>
          </div>
          <div class="btn-row">
            <button class="btn btn-sm btn-jade" data-action="test-dummy" title="0消耗打10回合木桩测试当前构筑伤害">${Icons.svg('sword', 12, 'xi-inline')}演武测伤</button>
            <button class="btn btn-sm ${tp > 0 ? 'btn-primary' : ''}" data-action="open-talents">
              ${Icons.svg('star', 12, 'xi-inline')}星盘${tp > 0 ? `(${tp})` : ''}
            </button>
          </div>
        </div>
      </div>

      <div class="section-label">技能方案预设（一键切换 Build）</div>
      <div class="btn-row">
        ${[0, 1, 2].map((i) => {
          const preset = state.skillPresets && state.skillPresets[i];
          const saved = Boolean(preset);
          let tip = `方案${i + 1}（尚未保存）`;
          if (preset && Array.isArray(preset.activeSlots)) {
            const desc = preset.activeSlots.map((aid, idx) => {
              const a = aid ? Data.ACTIVE_SKILLS[aid] : null;
              if (!a) return '空';
              const sups = ((preset.supportSlots && preset.supportSlots[idx]) || [])
                .map((sid) => (sid && Data.SUPPORTS[sid] ? Data.SUPPORTS[sid].name : ''))
                .filter(Boolean);
              return sups.length ? `${a.name}(${sups.join('+')})` : a.name;
            }).join(' / ');
            tip = `方案${i + 1}：${desc}`;
          }
          return `
            <span class="tag" title="${esc(tip)}" style="display:inline-flex;align-items:center;gap:4px;padding:2px 6px">
              <span>方案${i + 1}</span>
              <button class="btn-link" style="font-size:0.786rem;color:var(--jade)" data-action="save-preset" data-idx="${i}" title="保存当前技能与符文配置">存</button>
              <button class="btn-link" style="font-size:0.786rem;color:${saved ? 'var(--accent)' : 'var(--text-muted)'}" data-action="load-preset" data-idx="${i}" title="${esc(tip)}" ${saved ? '' : 'disabled'}>用</button>
            </span>
          `;
        }).join('')}
      </div>

      <div class="section-label">主动技能与辅助符文连携（按顺序释放）</div>
      <div class="muted" style="font-size:0.786rem">每个主动技能可链接 2 枚【辅助符文】自由改变形态（如多重施法 + 淬毒附魔）。</div>
      ${[0, 1, 2].map((idx) => {
        const curId = state.skills.activeSlots[idx] || '';
        const compiled = Engine.compileSkillSlot(state, idx);
        const curSk = compiled ? compiled.base : null;
        const pair = Array.isArray(supSlots[idx]) ? supSlots[idx] : [null, null];
        let previewStr = '';
        if (compiled) {
          const m = compiled.mod;
          const parts = [];
          if (m.hits > 1) parts.push(`${m.hits}击`);
          if (compiled.effMp > 0) parts.push(`${compiled.effMp}蓝`);
          if (compiled.hpCost > 0) parts.push(`${compiled.hpCost}血`);
          parts.push(`CD${compiled.effCd}`);
          if (Math.abs(m.dmgMult - 1) > 0.01) parts.push(`倍率×${m.dmgMult.toFixed(2)}`);
          if (!m.noAilments) {
            if ((curSk.poisonStacks || 0) + m.addPoison > 0) parts.push(`毒+${(curSk.poisonStacks || 0) + m.addPoison}`);
            if ((curSk.burnStacks || 0) + m.addBurn > 0) parts.push(`烧+${(curSk.burnStacks || 0) + m.addBurn}`);
            if ((curSk.chillStacks || 0) + m.addChill > 0) parts.push(`霜+${(curSk.chillStacks || 0) + m.addChill}`);
            if (Math.max(curSk.shockTurns || 0, m.addShock || 0) > 0) parts.push('感电');
          } else {
            parts.push('无异常');
          }
          previewStr = parts.join(' · ');
        }
        return `
          <div class="card">
            <div class="mini-line" style="align-items:center">
              <span class="muted">技能槽 ${idx + 1}</span>
              <select class="slot-select" style="width:auto;padding:1px 6px;font-size:0.75rem" data-action="set-skill-cond" data-slot="${idx}" title="设置该技能的自动释放条件">
                ${(Data.SKILL_CONDITIONS || []).map((sc) => `<option value="${sc.id}" ${(skillConds[idx] || 'always') === sc.id ? 'selected' : ''}>${esc(sc.name)}</option>`).join('')}
              </select>
              <span>${curSk ? tagChips(curSk.tags) : ''}</span>
            </div>
            <div class="xi-select-row">
              ${(() => {
                const si = Icons.getSkillIcon(curSk);
                return Icons.badge(curSk ? si.name : 'slash', { color: curSk ? si.color : '#6f7785', size: 'md' });
              })()}
              <select class="slot-select" data-action="set-active-skill" data-slot="${idx}">
                <option value="">— 空置（使用普攻） —</option>
                ${unlocked.filter((aid) => aid === curId || !(Engine.isActiveSkillHidden && Engine.isActiveSkillHidden(state, aid))).map((aid) => {
                  const a = Data.ACTIVE_SKILLS[aid];
                  return `<option value="${aid}" ${aid === curId ? 'selected' : ''}>${esc(a.name)}（${a.mpCost}蓝 / CD${a.cd}）</option>`;
                }).join('')}
              </select>
            </div>
            ${curSk ? `<div style="font-size:0.786rem;color:var(--accent)">实际效果：${esc(previewStr)}</div>` : ''}
            ${curSk ? `<div class="muted" style="font-size:0.786rem">${esc(curSk.desc)}</div>` : ''}
            ${curSk ? `
              <div class="support-row">
                ${[0, 1].map((j) => {
                  const sId = pair[j] || '';
                  return `
                    <select class="slot-select" style="font-size:0.786rem;padding:3px 6px" data-action="set-support-slot" data-slot="${idx}" data-sub="${j}">
                      <option value="">+ 辅助符文 ${j + 1}</option>
                      ${unlockedSups.map((uid) => {
                        const sup = Data.SUPPORTS[uid];
                        return `<option value="${uid}" ${uid === sId ? 'selected' : ''}>${esc(sup.name)} — ${esc(sup.desc)}</option>`;
                      }).join('')}
                    </select>
                  `;
                }).join('')}
              </div>
              ${pair.filter(Boolean).map((sid) => {
                const sup = Data.SUPPORTS[sid];
                return sup ? `<div class="muted xi-row" style="font-size:0.75rem;padding-left:6px;color:var(--blue)">${Icons.svg('rune', 11)}<span>${esc(sup.name)}：${esc(sup.desc)}</span></div>` : '';
              }).join('')}
            ` : ''}
          </div>
        `;
      }).join('')}

      ${(() => {
        const skRar = { earth: 4, mystic: 3, spirit: 2, common: 1 };
        const hideLow = (state.settings && state.settings.hideLowSkills) || 'none';
        const archivedSet = new Set((state.skills && state.skills.archived) || []);
        const sortedOwned = ownedIds.slice().sort((a, b) => {
          const sa = Data.SKILLS[a], sb = Data.SKILLS[b];
          const ea = state.skills.equipped[sa.slot] === a ? 0 : 1;
          const eb = state.skills.equipped[sb.slot] === b ? 0 : 1;
          if (ea !== eb) return ea - eb;
          const rr = (skRar[sb.rarity] || 0) - (skRar[sa.rarity] || 0);
          if (rr !== 0) return rr;
          return (state.skills.owned[b] || 0) - (state.skills.owned[a] || 0);
        });
        const slotFiltered = sortedOwned.filter((id) => XT.UI.skillFilter === 'all' || Data.SKILLS[id].slot === XT.UI.skillFilter);
        const visibleIds = slotFiltered.filter((id) => !(Engine.isSkillHidden && Engine.isSkillHidden(state, id)));
        const hiddenIds = slotFiltered.filter((id) => Engine.isSkillHidden && Engine.isSkillHidden(state, id));
        const renderSkillCard = (id, isHiddenCard) => {
          const sk = Data.SKILLS[id];
          const lv = state.skills.owned[id];
          const isEq = state.skills.equipped[sk.slot] === id;
          const isMax = lv >= sk.maxLevel;
          const cost = Engine.Actions.getSkillUpgradeCost(state, sk, lv);
          const canUpgrade = !isMax && state.player.exp >= cost.exp && (state.player.insight || 0) >= cost.insight;
          const actSk = sk.unlocksActive ? Data.ACTIVE_SKILLS[sk.unlocksActive] : null;
          const isArch = archivedSet.has(id);
          return `
            <div class="card ${isEq ? 'active' : ''}">
              <div class="card-head">
                <span class="card-title xi-row">${Icons.badge(Icons.getManualIconName(sk), { rarity: sk.rarity, size: 'sm' })}${raritySpan(sk.name, sk.rarity)} <span class="muted">${lv}/${sk.maxLevel}重</span></span>
                <span class="tag ${isEq ? 'gold' : ''}">${SKILL_SLOTS[sk.slot]}</span>
              </div>
              <p class="card-desc">${esc(sk.desc)}</p>
              <div class="muted">当前加成：${formatBonus(sk.bonusPerLevel, lv)}</div>
              ${actSk ? `<div class="muted" style="font-size:0.786rem">附带主动技：【${esc(actSk.name)}】${esc(actSk.desc)}</div>` : ''}
              <div class="btn-row" style="margin-top:2px">
                <button class="btn btn-sm ${isEq ? '' : 'btn-primary'}" data-action="equip-skill" data-skill="${id}" ${isEq ? 'disabled' : ''}>
                  ${isEq ? '运转中' : '改运此法'}
                </button>
                <button class="btn btn-sm" data-action="upgrade-skill" data-skill="${id}" ${canUpgrade ? '' : 'disabled'}>
                  ${isMax ? '已圆满' : `参悟（${cost.exp}修为 · ${cost.insight}悟道${cost.isFocus ? '↓' : ''}）`}
                </button>
                ${!isEq && (!isHiddenCard || isArch) ? `
                  <button class="btn btn-sm" data-action="archive-skill" data-skill="${id}" title="${isArch ? '取出归藏，恢复在功法与技能列表中显示' : '归藏后不再占用功法与技能列表，但保留已学记录（不会重复掉落）'}">${isArch ? '取出' : '归藏'}</button>
                ` : ''}
              </div>
            </div>
          `;
        };
        return `
          <div class="section-label" style="flex-wrap:wrap;gap:6px">
            <span>已习得功法（${visibleIds.length}/${ownedIds.length} · 运转与高阶置顶）</span>
            <select class="slot-select" style="width:auto;padding:2px 6px;font-size:0.786rem" data-action="set-hide-low-skills" aria-label="隐藏低阶功法" title="隐藏未运转的低阶功法与对应主动技下拉项（保留已学记录，不重复掉落）">
              <option value="none" ${hideLow === 'none' ? 'selected' : ''}>全部显示</option>
              <option value="common" ${hideLow === 'common' ? 'selected' : ''}>隐凡品(白)</option>
              <option value="spirit" ${hideLow === 'spirit' ? 'selected' : ''}>隐灵品(蓝)及以下</option>
              <option value="mystic" ${hideLow === 'mystic' ? 'selected' : ''}>隐玄品(紫)及以下</option>
            </select>
          </div>
          <div class="btn-row">
            <button class="chip ${XT.UI.skillFilter === 'all' ? 'active' : ''}" data-action="skill-filter" data-slot="all">全部</button>
            ${Object.keys(SKILL_SLOTS).map((s) => `<button class="chip ${XT.UI.skillFilter === s ? 'active' : ''}" data-action="skill-filter" data-slot="${s}">${SKILL_SLOTS[s]}</button>`).join('')}
          </div>
          ${visibleIds.length ? visibleIds.map((id) => renderSkillCard(id, false)).join('') : '<div class="muted">当前筛选下已全部隐藏或归藏，可点击下方展开查看。</div>'}
          ${hiddenIds.length ? `
            <button type="button" class="archived-skills-toggle" data-action="toggle-archived-skills">
              <span>${XT.UI.showArchivedSkills ? '▾' : '▸'} 已归藏 / 隐藏的功法（${hiddenIds.length} 门 · 保留已学记录，不重复掉落）</span>
              <span class="muted">${XT.UI.showArchivedSkills ? '点击收起' : '点击展开'}</span>
            </button>
            ${XT.UI.showArchivedSkills ? `
              <div class="archived-skills-list">
                ${hiddenIds.map((id) => renderSkillCard(id, true)).join('')}
              </div>
            ` : ''}
          ` : ''}
        `;
      })()}
    `;
  }

  function renderBagTab(state) {
    const sub = XT.UI.bagSubTab || 'gear';
    const equippedSet = new Set(Object.values(state.equipment || {}).filter(Boolean));
    const allUnequipped = (state.gearBag || []).filter((g) => !equippedSet.has(g.uid) && Data.ITEMS[g.templateId]);
    const validInv = (state.inventory || []).filter((e) => e && e.count > 0 && Data.ITEMS[e.id]);
    const pillEntries = validInv.filter((e) => Data.ITEMS[e.id].type === 'consumable');
    const bookEntries = validInv.filter((e) => {
      const t = Data.ITEMS[e.id].type;
      return t === 'book' || t === 'support';
    });
    const matEntries = validInv.filter((e) => {
      const t = Data.ITEMS[e.id].type;
      return t === 'material' || t === 'gift';
    });
    const isManualOwned = (it) => (it.type === 'book' && Boolean(state.skills.owned[it.skillId])) ||
      (it.type === 'support' && state.skills.unlockedSupports.includes(it.supportId));
    const hasNewBook = bookEntries.some((e) => !isManualOwned(Data.ITEMS[e.id]));
    const rarityRank = { relic: 5, earth: 4, mystic: 3, spirit: 2, common: 1 };

    const subBar = `
      <div class="btn-row">
        <button class="chip ${sub === 'gear' ? 'active' : ''}" data-action="bag-subtab" data-sub="gear">${Icons.svg('bag', 12, 'xi-inline')}装备 <span class="muted">${allUnequipped.length}</span></button>
        <button class="chip ${sub === 'pills' ? 'active' : ''}" data-action="bag-subtab" data-sub="pills">${Icons.svg('pill', 12, 'xi-inline')}丹药 <span class="muted">${pillEntries.length}</span></button>
        <button class="chip ${sub === 'books' ? 'active' : ''}" data-action="bag-subtab" data-sub="books">${Icons.svg('book', 12, 'xi-inline')}秘籍 <span class="muted">${bookEntries.length}</span>${hasNewBook ? '<span style="color:var(--accent);font-weight:700">·新</span>' : ''}</button>
        <button class="chip ${sub === 'mats' ? 'active' : ''}" data-action="bag-subtab" data-sub="mats">${Icons.svg('herb', 12, 'xi-inline')}灵材 <span class="muted">${matEntries.length}</span></button>
        <button class="chip ${sub === 'fuse' ? 'active' : ''}" data-action="bag-subtab" data-sub="fuse">${Icons.svg('anvil', 12, 'xi-inline')}器炉</button>
        <button class="chip ${sub === 'alchemy' ? 'active' : ''}" data-action="bag-subtab" data-sub="alchemy">${Icons.svg('censer', 12, 'xi-inline')}炼丹</button>
        <button class="chip ${sub === 'estate' ? 'active' : ''}" data-action="bag-subtab" data-sub="estate">${Icons.svg('array', 12, 'xi-inline')}洞府</button>
      </div>
    `;

    const lockedItemSet = new Set(Array.isArray(state.lockedItems) ? state.lockedItems : []);
    const renderInvCards = (entries, emptyText) => {
      if (!entries.length) return `<div class="empty-state">${emptyText}</div>`;
      return entries.map((entry) => {
        const it = Data.ITEMS[entry.id];
        const canConsume = it.type === 'consumable' && !(it.effect && it.effect.breakBonus);
        const isDup = isManualOwned(it);
        const isLocked = lockedItemSet.has(it.id);
        const useLabel = (it.type === 'support' && !isDup) ? '炼化解锁'
          : (it.type === 'book' && !isDup) ? '研读'
          : canConsume ? '服用' : null;
        return `
          <div class="card">
            <div class="card-head">
              <span class="card-title xi-row">${Icons.itemBadge(it, it.rarity, 'sm')}${isLocked ? Icons.svg('lock', 12, 'xi-inline', 'var(--accent)') : ''}${raritySpan(it.name, it.rarity)} <span class="muted">×${entry.count}</span> ${isDup ? '<span class="tag">已拥有</span>' : ''}</span>
              <span class="muted">售 ${it.sell} 灵石</span>
            </div>
            <p class="card-desc">${esc(it.desc)}</p>
            <div class="btn-row">
              ${useLabel ? `<button class="btn btn-sm btn-primary" data-action="use-item" data-item="${it.id}">${useLabel}</button>` : ''}
              ${canConsume && entry.count >= 10 ? `<button class="btn btn-sm" data-action="use-item-batch" data-item="${it.id}" data-qty="10">×10</button>` : ''}
              ${canConsume && entry.count >= 2 ? `<button class="btn btn-sm" data-action="use-item-batch" data-item="${it.id}" data-qty="all">全部服用</button>` : ''}
              <button class="btn btn-sm btn-ghost" data-action="lock-item" data-item="${it.id}" title="锁定后不可出售或被批量清理">${isLocked ? '解锁' : '锁定'}</button>
              ${entry.count >= 2 && isDup
                ? `<button class="btn btn-sm" data-action="sell-item" data-item="${it.id}" data-qty="${entry.count}" ${isLocked ? 'disabled' : ''}>售全部 (${it.sell * entry.count})</button>`
                : `<button class="btn btn-sm" data-action="sell-item" data-item="${it.id}" data-qty="1" ${isLocked ? 'disabled' : ''}>出售1件</button>${entry.count >= 2 ? `<button class="btn btn-sm btn-ghost" data-action="sell-item" data-item="${it.id}" data-qty="${entry.count}" ${isLocked ? 'disabled' : ''}>售全部</button>` : ''}`}
            </div>
          </div>
        `;
      }).join('');
    };

    if (sub === 'pills') {
      const sorted = pillEntries.slice().sort((a, b) => {
        const ia = Data.ITEMS[a.id], ib = Data.ITEMS[b.id];
        const ba = ia.effect && ia.effect.breakBonus ? 1 : 0;
        const bb = ib.effect && ib.effect.breakBonus ? 1 : 0;
        if (ba !== bb) return ba - bb;
        return (rarityRank[ib.rarity] || 0) - (rarityRank[ia.rarity] || 0);
      });
      return subBar + `
        <div class="section-label"><span>丹药（${sorted.length} 种）</span></div>
        ${renderInvCards(sorted, '行囊中暂无丹药。')}
      `;
    }

    if (sub === 'books') {
      const bkf = XT.UI.bookFilter || 'all';
      const filtered = bookEntries.filter((e) => {
        const it = Data.ITEMS[e.id];
        if (bkf === 'unlearned') return !isManualOwned(it);
        if (bkf === 'book') return it.type === 'book';
        if (bkf === 'support') return it.type === 'support';
        return true;
      }).sort((a, b) => {
        const ia = Data.ITEMS[a.id], ib = Data.ITEMS[b.id];
        const oa = isManualOwned(ia) ? 1 : 0;
        const ob = isManualOwned(ib) ? 1 : 0;
        if (oa !== ob) return oa - ob; // 未学优先置顶
        const rr = (rarityRank[ib.rarity] || 0) - (rarityRank[ia.rarity] || 0);
        if (rr !== 0) return rr;
        return (ia.type === 'support' ? 0 : 1) - (ib.type === 'support' ? 0 : 1);
      });
      const sellBookR = XT.UI.bagSellBookRarity || 'spirit';
      const rOrderB = Data.RARITY_ORDER || ['common', 'spirit', 'mystic', 'earth'];
      const maxIdxB = rOrderB.indexOf(sellBookR);
      const keepUnlB = !state.settings || state.settings.keepUnlearnedBooks !== false;
      let bookCleanCnt = 0;
      bookEntries.forEach((e) => {
        const it = Data.ITEMS[e.id];
        const ri = rOrderB.indexOf((it && it.rarity) || 'common');
        if (ri >= 0 && ri <= maxIdxB && !lockedItemSet.has(it.id) && (!keepUnlB || isManualOwned(it))) bookCleanCnt += e.count;
      });
      return subBar + `
        <div class="section-label" style="flex-wrap:wrap;gap:6px">
          <span>秘籍与符文（${filtered.length}/${bookEntries.length}）</span>
          <div class="btn-row" style="gap:4px;align-items:center">
            <button class="btn btn-sm" data-action="sell-dup-books" title="一键出售所有未锁定的已学多余功法秘籍与辅助符文">清重复</button>
            <select class="slot-select" style="width:auto;padding:2px 6px;font-size:0.786rem" data-action="set-sell-book-rarity" aria-label="选择批量清理秘籍品阶">
              <option value="common" ${sellBookR === 'common' ? 'selected' : ''}>仅凡品(白)</option>
              <option value="spirit" ${sellBookR === 'spirit' ? 'selected' : ''}>灵品(蓝)及以下</option>
              <option value="mystic" ${sellBookR === 'mystic' ? 'selected' : ''}>玄品(紫)及以下</option>
              <option value="earth" ${sellBookR === 'earth' ? 'selected' : ''}>地品(金)及以下</option>
            </select>
            <button class="btn btn-sm" data-action="sell-books-selected" ${bookCleanCnt <= 0 ? 'disabled' : ''} title="按左侧所选品阶一键清理未锁定秘籍与符文（受「保留未学」开关保护）">清理(${bookCleanCnt})</button>
          </div>
        </div>
        <div class="btn-row" style="align-items:center">
          <button class="chip ${bkf === 'all' ? 'active' : ''}" data-action="book-filter" data-kind="all">全部</button>
          <button class="chip ${bkf === 'unlearned' ? 'active' : ''}" data-action="book-filter" data-kind="unlearned">未学</button>
          <button class="chip ${bkf === 'book' ? 'active' : ''}" data-action="book-filter" data-kind="book">功法</button>
          <button class="chip ${bkf === 'support' ? 'active' : ''}" data-action="book-filter" data-kind="support">符文</button>
          <label class="inline-check" style="margin-left:auto;font-size:0.786rem" title="勾选后，批量清理会跳过尚未学会的秘籍与符文">
            <input type="checkbox" data-action="toggle-keep-unlearned-books" ${keepUnlB ? 'checked' : ''} />
            保留未学
          </label>
          <label class="inline-check" style="font-size:0.786rem" title="勾选后，挂机、离线、秘境、历练掉落的已学重复秘籍/符文会自动售出换灵石（跳过已锁物品）">
            <input type="checkbox" data-action="toggle-auto-sell-dup-books" ${state.settings && state.settings.autoSellDupBooks ? 'checked' : ''} />
            自动售已学重复
          </label>
        </div>
        ${renderInvCards(filtered, '当前筛选下暂无秘籍或符文。')}
      `;
    }

    if (sub === 'mats') {
      const sorted = matEntries.slice().sort((a, b) => {
        const ia = Data.ITEMS[a.id], ib = Data.ITEMS[b.id];
        if (ia.type !== ib.type) return ia.type === 'material' ? -1 : 1;
        return (rarityRank[ib.rarity] || 0) - (rarityRank[ia.rarity] || 0);
      });
      return subBar + `
        <div class="section-label"><span>灵材与赠礼（${sorted.length} 种）</span></div>
        ${renderInvCards(sorted, '行囊中暂无灵材或赠礼。')}
      `;
    }
    if (sub === 'fuse') {
      const eqSet = new Set(Object.values(state.equipment || {}).filter(Boolean));
      const pool = (state.gearBag || []).filter((g) => !eqSet.has(g.uid) && !g.locked && !g.tempered && Data.ITEMS[g.templateId] && !Data.ITEMS[g.templateId].uniqueEffect);
      const selA = pool.some((g) => g.uid === XT.UI.fuseA) ? XT.UI.fuseA : (pool[0] ? pool[0].uid : '');
      const gA = pool.find((g) => g.uid === selA) || null;
      const slotA = gA ? Data.ITEMS[gA.templateId].slot : null;
      const poolB = gA ? pool.filter((g) => g.uid !== gA.uid && Data.ITEMS[g.templateId].slot === slotA) : [];
      const selB = poolB.some((g) => g.uid === XT.UI.fuseB) ? XT.UI.fuseB : (poolB[0] ? poolB[0].uid : '');
      const gB = poolB.find((g) => g.uid === selB) || null;
      const costMap = { common: 180, spirit: 600, mystic: 1800, earth: 5500 };
      const fCost = gA ? (costMap[gA.rarity] || 240) : 0;
      const labelG = (g) => {
        Engine.ensureGearSpirit && Engine.ensureGearSpirit(g);
        const lock = g.lockedAffixId ? (g.affixes || []).find((a) => a.id === g.lockedAffixId) : null;
        const inn = g.innateAffixId ? (g.affixes || []).find((a) => a.id === g.innateAffixId) : null;
        return `[${EQUIP_SLOTS[Data.ITEMS[g.templateId].slot]}] ${Engine.getGearDisplayName(g)} (器韵${g.spiritPot}/${g.maxSpiritPot})${inn ? ` [天成:${formatStatPair(inn.stat, inn.value)}]` : ''}${lock ? ` (锁:${formatStatPair(lock.stat, lock.value)})` : ''}`;
      };
      return subBar + `
        <div class="card active">
          <div class="card-title">器炉融合（Recombinator · 重塑器韵）</div>
          <div class="muted" style="font-size:0.786rem">将两件<strong>未佩戴、未锁定、未淬火、同部位</strong>的非异宝装备融合：保留<strong>主胚 A</strong> 的基底与品质，消耗<strong>副胚 B</strong>。双方的<strong>天成灵纹</strong>与各自<strong>手动锁定的 1 条词条</strong>将优先共同继承，并重塑器韵、重置祭炼递增次数！</div>
        </div>
        ${pool.length < 2 ? '<div class="empty-state">需至少 2 件未佩戴、未锁定的备用装备方可融合。</div>' : `
          <div class="card">
            <div class="muted" style="font-size:0.786rem">主胚 A（保留基底与品质）</div>
            <select class="slot-select" data-action="set-fuse-a">
              ${pool.map((g) => `<option value="${g.uid}" ${g.uid === selA ? 'selected' : ''}>${esc(labelG(g))}</option>`).join('')}
            </select>
            ${gA ? renderAffixTags(gA) : ''}
            <div class="muted" style="font-size:0.786rem;margin-top:6px">副胚 B（必须同部位，融合后销毁）</div>
            ${poolB.length === 0 ? '<div class="muted" style="font-size:0.786rem">暂无与主胚同部位的副胚。</div>' : `
              <select class="slot-select" data-action="set-fuse-b">
                ${poolB.map((g) => `<option value="${g.uid}" ${g.uid === selB ? 'selected' : ''}>${esc(labelG(g))}</option>`).join('')}
              </select>
              ${gB ? renderAffixTags(gB) : ''}
              <div class="btn-row" style="margin-top:8px">
                <button class="btn btn-primary" data-action="recombine-gear" data-a="${selA}" data-b="${selB}" ${state.player.stones < fCost ? 'disabled' : ''}>开始融合（${fCost} 灵石）</button>
              </div>
            `}
          </div>
        `}
      `;
    }
    if (sub === 'estate') {
      const est = state.estate || { gather: 0, cushion: 0, garden: 0 };
      return subBar + `
        <div class="muted">洞府建筑升级消耗灵石，提供<strong>永久加成</strong>且<strong>随轮回重修保留</strong>！药园灵田每 60 秒自动产出炼丹灵材（支持离线）。</div>
        ${(Data.ESTATE_BUILDINGS || []).map((b) => {
          const lv = est[b.id] || 0;
          const isMax = lv >= b.maxLevel;
          const cost = Engine.getEstateUpgradeCost(b.id, lv);
          return `
            <div class="card">
              <div class="card-head">
                <span class="card-title xi-row">${Icons.badge(b.id === 'garden' ? 'garden' : b.id === 'cushion' ? 'cushion' : 'array', { color: '#d4af6a', size: 'sm' })}${esc(b.name)} <span class="tag gold">Lv.${lv}/${b.maxLevel}</span></span>
                <button class="btn btn-sm ${!isMax && state.player.stones >= cost ? 'btn-primary' : ''}" data-action="upgrade-estate" data-building="${b.id}" ${isMax || state.player.stones < cost ? 'disabled' : ''}>
                  ${isMax ? '已满级' : `升级(${cost}灵石)`}
                </button>
              </div>
              <div class="muted">${esc(b.desc)}</div>
            </div>
          `;
        }).join('')}
      `;
    }
    if (sub === 'alchemy') {
      const dbl = Math.round(Engine.getDoubleAlchemyChance(state) * 100);
      const mats = ['mat_spirit_herb', 'mat_beast_core', 'mat_frost_crystal'];
      return subBar + `
        <div class="card active">
          <div class="card-head">
            <span class="card-title xi-row">${Icons.svg('censer', 16, '', 'var(--jade)')}洞府丹炉</span>
            <span class="tag jade">双倍出丹 ${dbl}%</span>
          </div>
          <div class="muted">提升【苏清秋】好感或拜入【青云宗】可提高双倍出丹率。</div>
          <div class="btn-row" style="margin-top:2px">
            ${mats.map((id) => `<span class="tag xi-tag">${Icons.svg(Icons.getItemIconName(Data.ITEMS[id]), 11)}${esc(Data.ITEMS[id].name)} ×${Engine.getItemCount(state, id)}</span>`).join('')}
          </div>
        </div>
        ${(Data.RECIPES || []).map((rec) => {
          const out = Data.ITEMS[rec.outId];
          const okStone = state.player.stones >= rec.stones;
          const okMats = rec.mats.every((m) => Engine.getItemCount(state, m.id) >= m.count);
          const matStr = rec.mats.map((m) => `${Data.ITEMS[m.id].name}×${m.count}`).join(' + ');
          return `
            <div class="card">
              <div class="card-head">
                <span class="card-title xi-row">${Icons.itemBadge(out, out.rarity, 'sm')}${raritySpan(out.name, out.rarity)} <span class="muted">×${rec.outQty}</span></span>
                <div class="btn-row" style="gap:4px">
                  <button class="btn btn-sm ${okStone && okMats ? 'btn-jade' : ''}" data-action="brew-pill" data-recipe="${rec.id}" ${okStone && okMats ? '' : 'disabled'}>炼制</button>
                  <button class="btn btn-sm" data-action="brew-pill-batch" data-recipe="${rec.id}" data-qty="5" ${okStone && okMats ? '' : 'disabled'}>×5</button>
                  <button class="btn btn-sm btn-ghost" data-action="brew-pill-batch" data-recipe="${rec.id}" data-qty="all" ${okStone && okMats ? '' : 'disabled'}>全部</button>
                </div>
              </div>
              <div class="muted" style="font-size:0.786rem">材料：${esc(matStr)} + ${rec.stones} 灵石</div>
              <div class="muted" style="font-size:0.786rem">${esc(out.desc)}</div>
            </div>
          `;
        }).join('')}
      `;
    }

    const disc = Engine.getReforgeDiscount(state);
    const bf = XT.UI.bagFilter || 'all';
    const afFilter = XT.UI.bagAffixFilter || 'all';
    const onlyRec = Boolean(XT.UI.bagOnlyRec);
    const bagSort = XT.UI.bagSort || 'combat';
    const buildProf = Engine.analyzePlayerBuild ? Engine.analyzePlayerBuild(state) : null;
    const coreSet = buildProf ? new Set(buildProf.coreStats || []) : null;
    const recInfo = (buildProf && Engine.getRecommendedGear) ? Engine.getRecommendedGear(state, buildProf, 'combat') : { bestUidBySlot: {}, list: [] };
    const recUidSet = new Set(Object.values(recInfo.bestUidBySlot || {}));
    const fitOf = (g) => (buildProf && Engine.getGearFitScore) ? Engine.getGearFitScore(state, g, buildProf) : Engine.getGearScore(g);
    const deltaOf = (g) => Engine.getGearCombatDelta ? Engine.getGearCombatDelta(state, g) : null;
    const stateSig = Engine.getBuildStateSig ? Engine.getBuildStateSig(state) : '';

    // 统计备用装备中各词条出现次数（含基底与前后缀），方便筛选下拉展示
    const statBagCounts = {};
    let coreBagCount = 0;
    allUnequipped.forEach((g) => {
      const st = Engine.getGearStats(g);
      let hasCore = false;
      Object.keys(st).forEach((k) => {
        if ((st[k] || 0) > 0) {
          statBagCounts[k] = (statBagCounts[k] || 0) + 1;
          if (coreSet && coreSet.has(k)) hasCore = true;
        }
      });
      if (hasCore) coreBagCount++;
    });

    const unequippedGear = allUnequipped
      .filter((g) => bf === 'all' || Data.ITEMS[g.templateId].slot === bf)
      .filter((g) => {
        if (onlyRec && !recUidSet.has(g.uid)) return false;
        if (afFilter === 'all') return true;
        const st = Engine.getGearStats(g);
        if (afFilter === '__core__') return coreSet ? Object.keys(st).some((k) => (st[k] || 0) > 0 && coreSet.has(k)) : true;
        return (st[afFilter] || 0) > 0;
      })
      .sort((a, b) => {
        if (bagSort === 'score') return Engine.getGearScore(b) - Engine.getGearScore(a);
        if (bagSort === 'fit') return fitOf(b) - fitOf(a);
        const da = deltaOf(a), db = deltaOf(b);
        const pd = ((db && db.powerDiff) || 0) - ((da && da.powerDiff) || 0);
        return Math.abs(pd) > 0.05 ? pd : fitOf(b) - fitOf(a);
      });

    const affixGroups = [
      { label: '输出与穿透', stats: ['atk', 'finalDmg', 'skillDmg', 'basicDmg', 'armorPen'] },
      { label: '暴击与连击', stats: ['critChance', 'critMult', 'comboChance', 'spd'] },
      { label: '元素与持续', stats: ['swordMult', 'thunderMult', 'burnMult', 'iceMult', 'poisonMult', 'dotMult', 'shockChance', 'burnChance', 'chillChance', 'poisonChance'] },
      { label: '防御与续航', stats: ['maxHp', 'def', 'dmgReduce', 'startShieldPct', 'shieldGain', 'lifesteal', 'hpRegenPct', 'killHealPct', 'thorns'] },
      { label: '灵力与收益', stats: ['maxMp', 'mpRegen', 'mpCostReduce', 'critMp', 'ins', 'luck', 'cultMult', 'dropMult'] }
    ];
    const statLabel = (k) => (STAT_LABELS && STAT_LABELS[k]) || k;

    const autoSellLabels = [];
    if (state.settings.autoSellCommon) autoSellLabels.push('白');
    if (state.settings.autoSellSpirit) autoSellLabels.push('蓝');
    if (state.settings.autoSellMystic) autoSellLabels.push('紫');
    if (state.settings.autoSellEarth) autoSellLabels.push('金');
    const filterSummary = autoSellLabels.length ? autoSellLabels.join('/') : '关';

    const sellGearR = XT.UI.bagSellGearRarity || 'spirit';
    const rOrderG = Data.RARITY_ORDER || ['common', 'spirit', 'mystic', 'earth'];
    const maxIdxG = rOrderG.indexOf(sellGearR);
    const keepT1G = state.settings.keepT1OnSell !== false;
    const gearCleanCnt = allUnequipped.filter((g) => {
      const tpl = Data.ITEMS[g.templateId];
      const gi = rOrderG.indexOf(g.rarity);
      const hasProt = keepT1G && (Boolean(g.innateAffixId) || (g.affixes || []).some((a) => (a.tier !== undefined ? a.tier : 4) <= 1));
      return gi >= 0 && gi <= maxIdxG && !(tpl && tpl.uniqueEffect) && !g.locked && !g.tempered && !hasProt;
    }).length;

    const guideOpen = Boolean(XT.UI.showBuildGuide);
    const filterOpen = Boolean(XT.UI.showLootFilter);
    const fmtPct = (v) => (v > 0 ? `<span class="diff-up">+${v}%</span>` : v < 0 ? `<span class="diff-down">${v}%</span>` : '<span class="muted">0%</span>');

    return subBar + `
      ${buildProf ? `
        <div class="build-guide-bar">
          <div class="build-guide-bar-head">
            <span class="build-guide-title">◈ 流派：<strong>${esc(buildProf.label)}</strong></span>
            <div class="btn-row" style="gap:4px">
              ${recInfo.list.length ? `<button class="btn btn-sm" data-action="sim-recommended" title="用真实战斗引擎静默跑 6 场，验证全部推荐装备的 DPS 与胜率变化">实战验证</button>` : ''}
              <button class="btn btn-sm ${recInfo.list.length ? 'btn-primary' : ''}" data-action="equip-recommended" ${recInfo.list.length ? '' : 'disabled'} title="${recInfo.list.length ? `一键穿戴 ${recInfo.list.length} 件实战战力更高的装备` : '当前各部位已穿戴实战战力最高的装备'}">
                ${recInfo.list.length ? `一键换装(${recInfo.list.length})` : '最佳穿戴'}
              </button>
              <button class="btn btn-sm btn-ghost" data-action="toggle-build-guide">${guideOpen ? '收起▴' : '词条指引▾'}</button>
            </div>
          </div>
          ${guideOpen ? `
            <div class="build-guide-expand">
              <div class="muted" style="font-size:0.75rem">
                ${buildProf.basis && buildProf.basis.length
                  ? `依据：${buildProf.basis.map((x) => esc(x)).join(' · ')}`
                  : '暂未点亮天赋或获得事件道痕，先按通用成长推荐；点天赋或历练觅得道痕后会自动细化。'}
              </div>
              <div class="build-guide-row">
                <span class="muted">核心词条（点按筛选）：</span>
                ${buildProf.coreStats.map((k) => `<button type="button" class="chip chip-xs ${afFilter === k ? 'active' : ''}" data-action="bag-affix-chip" data-stat="${k}">✦${esc(statLabel(k))}${statBagCounts[k] ? ` <span class="muted">${statBagCounts[k]}</span>` : ''}</button>`).join('')}
              </div>
              ${buildProf.secondaryStats.length || buildProf.avoidStats.length || buildProf.tip ? `
                <div class="muted" style="font-size:0.75rem;line-height:1.45">
                  ${buildProf.secondaryStats.length ? `<span>次选：${buildProf.secondaryStats.map((k) => esc(statLabel(k))).join('、')}</span>` : ''}
                  ${buildProf.avoidStats.length ? `<span style="margin-left:8px">暂不需：${buildProf.avoidStats.map((k) => esc(statLabel(k))).join('、')}</span>` : ''}
                  ${buildProf.tip ? `<span style="margin-left:8px;color:var(--accent)">※ ${esc(buildProf.tip)}</span>` : ''}
                </div>
              ` : ''}
            </div>
          ` : ''}
        </div>
      ` : ''}

      <div class="section-label">
        <span>已佩戴装备（点「祭炼」打开炼器台）</span>
        <span class="btn-row" style="gap:4px">
          ${disc > 0 ? `<span class="tag jade">重铸-${Math.round(disc * 100)}%</span>` : ''}
          <span class="tag" style="color:var(--blue)">造化玉 ${Engine.getItemCount(state, 'mat_divine_jade')}</span>
        </span>
      </div>
      ${state.computed && state.computed.activeSets && state.computed.activeSets.length ? `
        <div class="btn-row" style="margin-bottom:0">
          ${state.computed.activeSets.map((as) => {
            const def = Data.GEAR_SETS.find((x) => x.id === as.id);
            const tip = def ? `2件：${formatBonus(def.bonuses[2], 1)}\n4件：${formatBonus(def.bonuses[4], 1)}` : '';
            const activeCls = as.count >= 2 ? `style="color:${as.color};border-color:${as.color}"` : '';
            return `<span class="tag" ${activeCls} title="${esc(tip)}">❖ ${esc(as.name)} ${as.count}/4</span>`;
          }).join('')}
        </div>
      ` : ''}
      <div class="equip-grid-compact">
        ${Object.keys(EQUIP_SLOTS).map((slot) => {
          const uid = state.equipment[slot];
          const gear = uid ? Engine.getGear(state, uid) : null;
          if (gear && Engine.ensureGearSpirit) Engine.ensureGearSpirit(gear);
          const tpl = gear ? Data.ITEMS[gear.templateId] : null;
          const sc = gear ? Engine.getGearSlotCounts(gear) : null;
          const uq = tpl && tpl.uniqueEffect ? Data.UNIQUE_EFFECTS[tpl.uniqueEffect] : null;
          const barCls = gear ? `rarity-bar-${gear.rarity || 'common'}` : '';
          return `
            <div class="equip-slot-compact ${gear ? 'filled' : ''} ${uq ? 'relic-card' : ''} ${barCls}">
              <div class="mini-line">
                <span class="slot-name xi-row">${Icons.slotIcon(slot, 12)}${EQUIP_SLOTS[slot]}</span>
                ${gear ? `<span class="xi-row" style="gap:4px">${renderSpiritBadge(gear)}<span class="muted" style="font-size:0.75rem">评${Engine.getGearScore(gear)}</span></span>` : '<span class="muted" style="font-size:0.75rem">空槽</span>'}
              </div>
              ${gear && tpl ? `
                <div class="xi-row" style="font-weight:600;font-size:0.857rem">${Icons.itemBadge(tpl, gear.rarity, 'sm')}<span style="min-width:0">${state.heirloomUid === gear.uid ? '<span class="tag gold" style="font-size:0.714rem">本命</span> ' : ''}${gear.locked ? Icons.svg('lock', 11, 'xi-inline', 'var(--accent)') : ''}${raritySpan(Engine.getGearDisplayName(gear), gear.rarity)}${gear.isHeirloom ? ` <span class="muted" style="font-size:0.714rem">(${Math.round(Engine.getHeirloomScale(gear, state.player.realmIndex) * 100)}%)</span>` : ''}</span></div>
                <div class="muted" style="font-size:0.75rem">${(() => { const gs = Data.getItemGearSet && Data.getItemGearSet(gear.templateId); return gs ? `<span style="color:${gs.color}">[${esc(gs.name.replace('套', ''))}]</span> ` : ''; })()}${formatBonus(tpl.stats, 1)}${sc ? ` · 前${sc.pre}/${sc.maxPre}后${sc.suf}/${sc.maxSuf}` : ''}</div>
                ${uq ? `<div class="unique-line">★${esc(uq.name)}：${esc(uq.desc)}</div>` : ''}
                ${renderAffixTags(gear, coreSet, { interactive: false })}
                <div class="equip-slot-actions">
                  <button class="btn-link" style="color:var(--accent);font-weight:600" data-action="open-craft" data-uid="${gear.uid}">祭炼</button>
                  <button class="btn-link" data-action="lock-gear" data-uid="${gear.uid}" title="锁定后卸下也不会被误卖或误清理">${gear.locked ? '解锁' : '锁定'}</button>
                  <button class="btn-link" data-action="unequip" data-slot="${slot}">卸下</button>
                </div>
              ` : ''}
            </div>
          `;
        }).join('')}
      </div>

      <div class="section-label" style="flex-wrap:wrap;gap:6px">
        <span>装备库（${unequippedGear.length}/${allUnequipped.length}）</span>
        <div class="btn-row" style="gap:4px;align-items:center">
          <select class="slot-select" style="width:auto;padding:2px 6px;font-size:0.786rem" data-action="set-sell-gear-rarity" aria-label="选择批量清理装备品阶">
            <option value="common" ${sellGearR === 'common' ? 'selected' : ''}>仅凡品(白)</option>
            <option value="spirit" ${sellGearR === 'spirit' ? 'selected' : ''}>灵品(蓝)及以下</option>
            <option value="mystic" ${sellGearR === 'mystic' ? 'selected' : ''}>玄品(紫)及以下</option>
            <option value="earth" ${sellGearR === 'earth' ? 'selected' : ''}>地品(金)及以下</option>
          </select>
          <button class="btn btn-sm" data-action="sell-gear-selected" ${gearCleanCnt <= 0 ? 'disabled' : ''} title="一键清理左侧所选品阶及以下未锁定装备（自动保护异宝/已淬火${keepT1G ? '/T0/T1/天成' : ''}）">清理(${gearCleanCnt})</button>
          <button class="btn btn-sm ${filterOpen ? 'btn-primary' : 'btn-ghost'}" data-action="toggle-loot-filter" title="配置掉落自动售出与高阶词条保护规则">过滤:${filterSummary} ⚙</button>
        </div>
      </div>

      ${filterOpen ? `
        <div class="loot-filter-panel">
          <div class="btn-row" style="align-items:center;flex-wrap:wrap">
            <span style="color:var(--accent);font-weight:600">掉落自动售出：</span>
            <label class="inline-check"><input type="checkbox" data-action="toggle-auto-sell" data-rarity="common" ${state.settings.autoSellCommon ? 'checked' : ''} /> 凡品(白)</label>
            <label class="inline-check"><input type="checkbox" data-action="toggle-auto-sell" data-rarity="spirit" ${state.settings.autoSellSpirit ? 'checked' : ''} /> 灵品(蓝)</label>
            <label class="inline-check"><input type="checkbox" data-action="toggle-auto-sell" data-rarity="mystic" ${state.settings.autoSellMystic ? 'checked' : ''} /> 玄品(紫)</label>
            <label class="inline-check"><input type="checkbox" data-action="toggle-auto-sell" data-rarity="earth" ${state.settings.autoSellEarth ? 'checked' : ''} /> 地品(金)</label>
          </div>
          <div class="btn-row" style="align-items:center;flex-wrap:wrap">
            <label class="inline-check" title="批量清理与掉落自动售出时跳过含 T0/T1 或天成灵纹的装备">
              <input type="checkbox" data-action="toggle-keep-t1" ${keepT1G ? 'checked' : ''} />
              保护 T0/T1 与天成灵纹
            </label>
            <span class="muted">（挂机/离线/秘境/镇妖塔/历练全生效 · 始终保护异宝、已锁与已淬火）</span>
          </div>
        </div>
      ` : ''}

      <div class="gear-toolbar-row">
        <button class="chip ${bf === 'all' ? 'active' : ''}" data-action="bag-filter" data-slot="all">全部</button>
        ${Object.keys(EQUIP_SLOTS).map((s) => `<button class="chip ${bf === s ? 'active' : ''}" data-action="bag-filter" data-slot="${s}">${Icons.slotIcon(s, 11)} ${EQUIP_SLOTS[s]}</button>`).join('')}
        <button class="chip ${onlyRec ? 'active' : ''}" data-action="toggle-bag-only-rec" style="margin-left:auto">★推荐(${recInfo.list.length})</button>
      </div>
      <div class="gear-toolbar-row">
        <select class="slot-select" style="width:auto;min-width:8.5rem;padding:2px 8px;font-size:0.821rem" data-action="bag-affix-filter" aria-label="按词条筛选装备">
          <option value="all" ${afFilter === 'all' ? 'selected' : ''}>全部词条</option>
          <option value="__core__" ${afFilter === '__core__' ? 'selected' : ''}>★含核心词条 (${coreBagCount})</option>
          ${affixGroups.map((grp) => `
            <optgroup label="${grp.label}">
              ${grp.stats.map((k) => `<option value="${k}" ${afFilter === k ? 'selected' : ''}>${coreSet && coreSet.has(k) ? '✦' : ''}${esc(statLabel(k))}${statBagCounts[k] ? ` (${statBagCounts[k]})` : ''}</option>`).join('')}
            </optgroup>
          `).join('')}
        </select>
        <select class="slot-select" style="width:auto;padding:2px 8px;font-size:0.821rem;margin-left:auto" data-action="bag-sort" aria-label="装备排序方式">
          <option value="combat" ${bagSort === 'combat' ? 'selected' : ''}>按实战提升排序</option>
          <option value="fit" ${bagSort === 'fit' ? 'selected' : ''}>按流派契合排序</option>
          <option value="score" ${bagSort === 'score' ? 'selected' : ''}>按综合评分排序</option>
        </select>
      </div>

      ${unequippedGear.length === 0 ? '<div class="muted">当前筛选下暂无备用装备。</div>' : unequippedGear.map((gear) => {
        const tpl = Data.ITEMS[gear.templateId];
        const score = Engine.getGearScore(gear);
        const fit = fitOf(gear);
        const delta = deltaOf(gear);
        const curUid = state.equipment[tpl.slot];
        const curGear = curUid ? Engine.getGear(state, curUid) : null;
        const rightScoreHtml = bagSort === 'score'
          ? (() => {
            const d = curGear ? score - Engine.getGearScore(curGear) : score;
            return `<span class="muted" style="font-size:0.786rem">评 ${score}</span> ${d > 0 ? `<span class="diff-up">↑+${d}</span>` : d < 0 ? `<span class="diff-down">↓${d}</span>` : '<span class="muted">持平</span>'}`;
          })()
          : bagSort === 'fit'
            ? (() => {
              const d = fit - (curGear ? fitOf(curGear) : 0);
              return `<span class="muted" style="font-size:0.786rem">契 ${fit}</span> ${d > 0 ? `<span class="diff-up">↑+${d}</span>` : d < 0 ? `<span class="diff-down">↓${d}</span>` : '<span class="muted">持平</span>'}`;
            })()
            : (delta
              ? `<span style="font-size:0.786rem">攻 ${fmtPct(delta.dpsPct)} · 存 ${fmtPct(delta.ehpPct)}</span>`
              : `<span class="muted" style="font-size:0.786rem">评 ${score}</span>`);
        if (Engine.ensureGearSpirit) Engine.ensureGearSpirit(gear);
        const isRec = recUidSet.has(gear.uid);
        const simKey = stateSig && Engine.getGearAffixSig ? `${stateSig}|${Engine.getGearAffixSig(gear)}` : '';
        const simRes = simKey && XT.UI.gearSimCache ? XT.UI.gearSimCache[simKey] : null;
        const sc = Engine.getGearSlotCounts(gear);
        const uq = tpl.uniqueEffect ? Data.UNIQUE_EFFECTS[tpl.uniqueEffect] : null;
        return `
          <div class="card gear-card rarity-bar-${gear.rarity || 'common'} ${uq ? 'relic-card' : ''} ${isRec ? 'is-rec' : ''}">
            <div class="card-head">
              <span class="card-title xi-row">${Icons.itemBadge(tpl, gear.rarity, 'sm')}<span style="min-width:0">${isRec ? '<span class="tag gold" style="font-size:0.714rem">★推荐</span> ' : ''}${state.heirloomUid === gear.uid ? '<span class="tag gold" style="font-size:0.714rem">本命</span> ' : ''}${gear.locked ? `${Icons.svg('lock', 11, 'xi-inline', 'var(--accent)')}` : ''}${raritySpan(Engine.getGearDisplayName(gear), gear.rarity)} ${uq ? '<span class="tag" style="color:var(--rarity-relic);border-color:var(--rarity-relic)">异宝</span>' : ''} ${renderSpiritBadge(gear)}</span></span>
              <span style="white-space:nowrap">${rightScoreHtml}</span>
            </div>
            <div class="muted" style="font-size:0.75rem">${EQUIP_SLOTS[tpl.slot]}${(() => { const gs = Data.getItemGearSet && Data.getItemGearSet(gear.templateId); return gs ? ` · <span style="color:${gs.color}">[${esc(gs.name.replace('套', ''))}]</span>` : ''; })()} · 前${sc.pre}/${sc.maxPre} 后${sc.suf}/${sc.maxSuf} · ${formatBonus(tpl.stats, 1)}</div>
            ${uq ? `<div class="unique-line">★${esc(uq.name)}：${esc(uq.desc)}</div>` : ''}
            ${renderAffixTags(gear, coreSet, { interactive: false })}
            ${simRes ? `
              <div class="sim-result-line">
                ⚔ 实战(${simRes.runs}场)：胜率 ${simRes.baseWin}%→<strong class="${simRes.winDiff > 0 ? 'diff-up' : simRes.winDiff < 0 ? 'diff-down' : ''}">${simRes.newWin}%</strong> · DPS ${fmtPct(simRes.dpsPct)} · 均 ${simRes.newRounds} 合
              </div>
            ` : ''}
            <div class="gear-card-foot">
              <div class="btn-row" style="gap:5px">
                <button class="btn btn-sm btn-primary" data-action="equip-gear" data-uid="${gear.uid}">装备</button>
                <button class="btn btn-sm" data-action="open-craft" data-uid="${gear.uid}">祭炼 / 对比</button>
              </div>
              <div class="btn-row" style="gap:5px">
                <button class="btn btn-sm btn-ghost" data-action="lock-gear" data-uid="${gear.uid}">${gear.locked ? '解锁' : '锁定'}</button>
                <button class="btn btn-sm" data-action="sell-gear" data-uid="${gear.uid}" ${gear.locked ? 'disabled' : ''}>售 ${tpl.sell}</button>
              </div>
            </div>
          </div>
        `;
      }).join('')}
    `;
  }

  function renderSectTab(state) {
    const curId = state.sect && state.sect.id;
    const sect = curId && Data.getSect(curId);
    if (!sect) {
      return `
        <div class="section-label">拜入五大宗门</div>
        <div class="muted">达到【炼气二层】后可任选一方势力拜入，获得常驻庇佑与宗门贡献兑换（日后可花 100 灵石脱离换宗）。</div>
        ${(Data.SECTS || []).map((s) => {
          const ok = state.player.realmIndex >= s.reqRealm;
          const manuals = Data.getSectManuals ? Data.getSectManuals(s.id) : [];
          const manualNames = manuals.map((m) => Data.ITEMS[m.itemId] && Data.ITEMS[m.itemId].name).filter(Boolean).join('、');
          return `
            <div class="card">
              <div class="card-head">
                <span class="card-title" style="color:var(--accent)">${esc(s.name)}</span>
                <button class="btn btn-sm ${ok ? 'btn-primary' : ''}" data-action="join-sect" data-sect="${s.id}" ${ok ? '' : 'disabled'}>${ok ? '拜入此宗' : '需炼气二层'}</button>
              </div>
              <p class="card-desc">${esc(s.desc)}</p>
              <div class="muted" style="color:var(--jade)">庇佑：${esc(s.perkDesc)}</div>
              ${manualNames ? `<div class="muted" style="font-size:0.75rem;margin-top:2px">藏经传承：${esc(manualNames)}</div>` : ''}
            </div>
          `;
        }).join('')}
      `;
    }
    const contrib = state.sect.contribution || 0;
    const totalContrib = state.sect.totalContrib != null ? state.sect.totalContrib : contrib;
    const rankObj = Data.getSectRank ? Data.getSectRank(state.sect.rank) : { rank: 0, name: '外门弟子', bonusMult: 1, stipendMult: 1 };
    const nextRank = Data.SECT_RANKS && Data.SECT_RANKS[rankObj.rank + 1];
    const canPromote = nextRank && state.player.realmIndex >= nextRank.reqRealm && totalContrib >= nextRank.reqTotal;
    const tk = Engine.syncSectTasks ? Engine.syncSectTasks(state) : { charges: 3, max: 3, nextInSec: 0 };
    const taskCost = Data.SECT_TASK_ENERGY || 12;
    const canTask = tk.charges > 0 && state.player.energy >= taskCost;
    const stipendRem = Math.max(0, Math.ceil((60000 - (Date.now() - (state.sect.lastStipendAt || 0))) / 1000));
    return `
      <div class="card active">
        <div class="card-head">
          <div>
            <div class="card-title xi-row" style="color:var(--accent)">${Icons.svg('sect', 16, '', 'var(--accent)')}${esc(sect.name)} <span class="tag jade">${esc(rankObj.name)}</span></div>
            <div class="muted" style="color:var(--jade)">当前加成${rankObj.bonusMult > 1 ? `（×${rankObj.bonusMult.toFixed(2)}）` : ''}：${esc(formatBonus(sect.bonus, rankObj.bonusMult))}</div>
            <div class="muted" style="font-size:0.786rem">累计贡献 ${totalContrib}${nextRank ? ` ｜ 下阶【${esc(nextRank.name)}】需 ${nextRank.reqTotal} 累计贡献与【${esc(Data.getRealm(nextRank.reqRealm).name)}】` : ' ｜ 已达最高职阶'}</div>
          </div>
          <span class="tag gold">贡献 ${contrib}</span>
        </div>
        <div class="muted" style="font-size:0.75rem">
          巡山令：<strong>${tk.charges}/${tk.max}</strong>${tk.nextInSec > 0 ? `（<span id="sect-task-cd">${formatCountdownMmSs(tk.nextInSec)}</span> 后恢复 1 枚，每 5 分钟 1 枚）` : '（已满，每 5 分钟恢复 1 枚）'}
        </div>
        <div class="btn-row" style="margin-top:4px;flex-wrap:wrap">
          <button class="btn btn-sm btn-primary" data-action="sect-task" ${canTask ? '' : 'disabled'}>巡山悬赏 ${tk.charges}/${tk.max} (${taskCost}精)</button>
          <button class="btn btn-sm btn-jade" data-action="sect-stipend" ${stipendRem > 0 ? 'disabled' : ''}>${stipendRem > 0 ? `俸禄 (<span id="sect-stipend-cd">${stipendRem}s</span>)` : '领取俸禄'}</button>
          ${nextRank ? `<button class="btn btn-sm ${canPromote ? 'btn-primary' : ''}" data-action="promote-sect" ${canPromote ? '' : 'disabled'}>晋升${esc(nextRank.name)}</button>` : ''}
          <button class="btn btn-sm btn-ghost" data-action="leave-sect">脱离宗门(100灵石)</button>
        </div>
      </div>
      ${(() => {
        const manuals = Data.getSectManuals ? Data.getSectManuals(sect.id) : [];
        if (!manuals.length) return '';
        return `
          <div class="section-label">
            <span>本宗藏经阁（凡/灵阶传承）</span>
            <span class="muted" style="font-size:0.75rem">顶级玄/地阶功法须从秘境奇遇获取</span>
          </div>
          ${manuals.map((e) => {
            const it = Data.ITEMS[e.itemId];
            if (!it) return '';
            const learned = Boolean(it.skillId && state.skills && state.skills.owned && state.skills.owned[it.skillId]);
            const inBag = Engine.getItemCount(state, it.id) > 0;
            const rankLocked = Boolean(e.reqRank && (state.sect.rank || 0) < e.reqRank);
            const reqRankName = rankLocked && Data.getSectRank ? Data.getSectRank(e.reqRank).name : '';
            const canBuy = !learned && !inBag && !rankLocked && contrib >= e.cost;
            return `
              <div class="card">
                <div class="card-head">
                  <span class="card-title xi-row">${Icons.itemBadge(it, it.rarity, 'sm')}${raritySpan(it.name, it.rarity)}${e.reqRank ? ` <span class="tag" style="font-size:0.714rem">需${esc(Data.getSectRank(e.reqRank).name)}</span>` : ''}</span>
                  <button class="btn btn-sm ${canBuy ? 'btn-primary' : ''}" data-action="buy-sect-item" data-entry="${e.id}" ${canBuy ? '' : 'disabled'}>
                    ${learned ? '已习得' : inBag ? '行囊已有' : rankLocked ? `需${esc(reqRankName)}` : `${e.cost} 贡献`}
                  </button>
                </div>
                <div class="muted" style="font-size:0.786rem">${esc(it.desc)}</div>
              </div>
            `;
          }).join('')}
        `;
      })()}
      <div class="section-label">宗门贡献兑换</div>
      ${(Data.SECT_SHOP || []).map((e) => {
        const it = Data.ITEMS[e.itemId];
        return `
          <div class="card">
            <div class="card-head">
              <span class="card-title xi-row">${Icons.itemBadge(it, it.rarity, 'sm')}${raritySpan(it.name, it.rarity)} <span class="muted">×${e.qty}</span></span>
              <button class="btn btn-sm ${contrib >= e.cost ? 'btn-primary' : ''}" data-action="buy-sect-item" data-entry="${e.id}" ${contrib >= e.cost ? '' : 'disabled'}>${e.cost} 贡献</button>
            </div>
            <div class="muted" style="font-size:0.786rem">${esc(it.desc)}</div>
          </div>
        `;
      }).join('')}
    `;
  }

  function renderNpcTab(state) {
    const gifts = state.inventory.filter((x) => {
      const it = Data.ITEMS[x.id];
      return it && it.type === 'gift' && !it.isBondToken;
    });

    return `
      <div class="section-label">红尘相逢 · 同道与道侣（${Data.NPC_LIST.length} 位）</div>
      <div class="muted">好感 70 解锁共修与加成；好感 130 携带【同心玉佩】可结为道侣，解锁同游雅约、传音私礼、洞府主伴（加成额外 +15%）及四阶契合成长（最高 ×1.3）。</div>
      ${Data.NPC_LIST.map((npc) => {
        const rec = state.npcs[npc.id];
        if (!rec || !rec.met) {
          return `
            <div class="card">
              <div class="npc-row">
                <img class="npc-avatar unmet" src="assets/img/${esc(npc.id)}.jpg" alt="${esc(npc.name)}" onerror="this.style.display='none'" />
                <div class="npc-main">
                  <div class="card-head">
                    <span class="card-title">${esc(npc.name)} <span class="muted">· ${esc(npc.title)}</span></span>
                    <span class="tag">未结识</span>
                  </div>
                  <p class="card-desc">传闻：${esc(npc.meetHint)}</p>
                </div>
              </div>
            </div>
          `;
        }
        const stage = Data.getBondStage(rec.affinity, rec.companion, npc.romancable);
        const isMain = rec.companion && state.mainCompanionId === npc.id;
        const compMult = rec.companion ? Engine.getCompanionBonusMult(state, npc.id) : 1;
        let pct = Utils.clamp((rec.affinity / 200) * 100, 0, 100);
        let affText = `${rec.affinity} / 200`;
        if (rec.companion) {
          if (stage.nextMin) {
            pct = Utils.clamp(((rec.affinity - stage.min) / Math.max(1, stage.nextMin - stage.min)) * 100, 0, 100);
            affText = `${rec.affinity} / ${stage.nextMin}（下阶：${stage.nextName}）`;
          } else {
            pct = 100;
            affText = `${rec.affinity}（已臻圆满）`;
          }
        }
        const favNames = (npc.favoriteGifts || []).map((id) => Data.ITEMS[id].name).join('、');
        const hasToken = Engine.getItemCount(state, 'gift_token') > 0;
        const now = Date.now();
        const dateLeft = rec.companion ? Math.max(0, Math.ceil(((Data.COMPANION_DATE_CD_MS || 120000) - (now - (rec.lastDateAt || 0))) / 1000)) : 0;
        const giftLeft = rec.companion ? Math.max(0, Math.ceil(((Data.COMPANION_GIFT_CD_MS || 600000) - (now - (rec.lastGiftFromAt || 0))) / 1000)) : 0;
        const giftLeftText = giftLeft > 0 ? `${Math.floor(giftLeft / 60)}分${giftLeft % 60}秒` : '';
        return `
          <div class="card ${rec.companion ? 'active' : ''}">
            <div class="npc-row">
              <img class="npc-avatar" src="assets/img/${esc(npc.id)}.jpg" alt="${esc(npc.name)}" onerror="this.style.display='none'" />
              <div class="npc-main">
                <div class="card-head">
                  <span class="card-title">${esc(npc.name)} <span class="muted">· ${esc(npc.title)}</span></span>
                  <span class="btn-row" style="gap:4px">
                    ${isMain ? '<span class="tag gold" title="洞府同居主伴，道侣加成额外 +15%">♥主伴</span>' : ''}
                    <span class="tag ${rec.companion ? 'pink' : 'gold'}">${esc(stage.name)}${rec.companion && stage.bonusMult > 1 ? ` ×${stage.bonusMult.toFixed(1)}` : ''}</span>
                  </span>
                </div>
                <p class="card-desc">${esc(npc.desc)}</p>
                ${npc.perkDesc ? `<div class="muted" style="color:var(--jade)">特长：${esc(npc.perkDesc)}</div>` : ''}
              </div>
            </div>
            <div class="bar-group">
              <div class="bar-meta"><span>好感度</span><span>${esc(affText)}</span></div>
              <div class="bar-track"><div class="bar-fill bar-aff" style="width:${pct}%"></div></div>
            </div>
            <div class="muted">偏好：${esc(favNames)}</div>
            <div class="muted">${rec.companion ? `道侣加成${compMult > 1.001 ? `（×${compMult.toFixed(2)}）` : ''}：${formatBonus(npc.companionBonus, compMult)}` : `相知加成：${formatBonus(npc.friendBonus)}`}</div>
            ${Data.COMPANION_ASSISTS && Data.COMPANION_ASSISTS[npc.id] ? `<div class="muted" style="font-size:0.786rem;color:${rec.companion ? 'var(--pink)' : 'var(--text-muted)'}">${rec.companion ? '✦ ' : ''}道侣援护（${esc(Data.COMPANION_ASSISTS[npc.id].name)}）：${esc(Data.COMPANION_ASSISTS[npc.id].desc)}</div>` : ''}
            ${rec.companion && Data.COMPANION_COMBOS && Data.COMPANION_COMBOS[npc.id] ? `<div class="muted" style="font-size:0.786rem;color:${isMain ? 'var(--accent)' : 'var(--text-muted)'}">${isMain ? '★ ' : ''}主伴合击（${esc(Data.COMPANION_COMBOS[npc.id].name)}）：${esc(Data.COMPANION_COMBOS[npc.id].desc)}${isMain ? '' : '（设为主伴生效）'}</div>` : ''}
            <div class="btn-row" style="margin-top:4px">
              <button class="btn btn-sm btn-primary" data-action="npc-chat" data-npc="${npc.id}">闲谈</button>
              ${npc.spar ? `<button class="btn btn-sm" data-action="npc-spar" data-npc="${npc.id}" ${state.player.energy < 8 ? 'disabled' : ''}>${Data.getRealm(state.player.realmIndex).baseStats.maxHp * 1.1 > npc.spar.hp ? '随境切磋' : '切磋'}(8精力)</button>` : ''}
              <button class="btn btn-sm btn-jade" data-action="npc-dual" data-npc="${npc.id}" ${stage.canDual ? '' : 'disabled'}>共修(15精力)</button>
              ${npc.romancable !== false && !rec.companion ? `
                <button class="btn btn-sm" data-action="npc-bond" data-npc="${npc.id}" ${stage.canBond && hasToken ? '' : 'disabled'}>
                  结为道侣
                </button>
              ` : ''}
            </div>
            ${rec.companion ? `
              <div class="btn-row companion-actions">
                <button class="btn btn-sm btn-pink" data-action="npc-date" data-npc="${npc.id}" ${dateLeft > 0 || state.player.energy < 12 ? 'disabled' : ''} title="消耗12精力（冷却2分钟）：好感+15~22、悟道、突破率+3%、回满血蓝、灵葫芦充能+50">
                  ${dateLeft > 0 ? `同游(${dateLeft}s)` : '同游(12精力)'}
                </button>
                <button class="btn btn-sm ${giftLeft === 0 ? 'btn-pink' : ''}" data-action="npc-claim-gift" data-npc="${npc.id}" ${giftLeft > 0 ? 'disabled' : ''} title="每10分钟可收取道侣寄来的专属锦囊，10%几率附赠造化玉">
                  ${giftLeft > 0 ? `私礼(${giftLeftText})` : '收私礼 ✦'}
                </button>
                <button class="btn btn-sm ${isMain ? 'btn-primary' : ''}" data-action="npc-set-main" data-npc="${npc.id}" title="指定1位道侣洞府同居，其道侣加成额外提升15%">
                  ${isMain ? '★已设主伴' : '设为主伴'}
                </button>
                <button class="btn btn-sm btn-ghost" data-action="npc-replay-cg" data-npc="${npc.id}" title="重新打开红尘结契插画与誓言">
                  重温结契
                </button>
              </div>
            ` : ''}
            ${gifts.length > 0 ? `
              <div class="btn-row" style="margin-top:2px">
                ${gifts.map((g) => {
                  const it = Data.ITEMS[g.id];
                  return `<button class="btn btn-sm btn-ghost" data-action="npc-gift" data-npc="${npc.id}" data-item="${it.id}">赠${esc(it.name)}(${g.count})</button>`;
                }).join('')}
              </div>
            ` : '<div class="muted" style="font-size:0.786rem">行囊暂无可赠礼物（可在坊市购买）。</div>'}
          </div>
        `;
      }).join('')}
    `;
  }

  function formatCountdownMmSs(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function renderShopTab(state) {
    if (Engine.ensureShopFresh) Engine.ensureShopFresh(state, false);
    const shop = state.shop || { items: [], nextRefreshAt: 0, manualRefreshes: 0 };
    const remSec = Math.max(0, Math.ceil(((shop.nextRefreshAt || 0) - Date.now()) / 1000));
    const refreshCost = Engine.getShopRefreshCost ? Engine.getShopRefreshCost(state) : 50;
    const canRefresh = state.player.stones >= refreshCost;
    const sDisc = Engine.getShopDiscount(state);
    const typeLabels = {
      consumable: '丹药',
      material: '灵材',
      gift: '礼信',
      equip: '装备',
      book: '秘籍',
      support: '符文'
    };

    return `
      <div class="card active shop-banner">
        <div class="card-head">
          <div>
            <div class="card-title">游商坊市 · 定时随机货架</div>
            <div class="muted" style="font-size:0.821rem">
              下次自动换货：<strong id="shop-countdown" style="color:var(--accent)">${formatCountdownMmSs(remSec)}</strong>
              ${sDisc > 0 ? ` · <span style="color:var(--jade)">顾长风 -${Math.round(sDisc * 100)}%</span>` : ''}
            </div>
          </div>
          <button class="btn btn-sm ${canRefresh ? 'btn-primary' : ''}" data-action="refresh-shop" ${canRefresh ? '' : 'disabled'} title="手动刷新费用随本轮刷新次数递增，自动换货后重置">
            刷新 (${refreshCost} 灵石)
          </button>
        </div>
        <div class="muted" style="font-size:0.786rem;margin-top:4px">
          每 15 分钟随机上架 <strong>${Data.SHOP_SLOT_COUNT || 7} 件</strong>货品（不固定种类，每件限购 1 次）。装备为<strong>制式过渡货</strong>（单条普通词条）；功法与符文偶有现身，主要请通过<strong>历练事件与秘境副本</strong>获取；极品/超阶词条装备请靠<strong>挂机刷怪</strong>。
        </div>
      </div>

      ${(shop.items || []).map((entry, idx) => {
        const it = entry && Data.ITEMS[entry.id];
        if (!it) return '';
        const qty = Math.max(1, Math.floor(entry.qty || 1));
        const sold = Boolean(entry.bought);
        const owned = it.type === 'equip'
          ? (state.gearBag || []).filter((g) => g.templateId === it.id).length
          : Engine.getItemCount(state, it.id);
        const alreadyLearned = (it.type === 'book' && state.skills.owned[it.skillId]) || (it.type === 'support' && state.skills.unlockedSupports.includes(it.supportId));
        const reqRealm = Engine.getShopReqRealm ? Engine.getShopReqRealm(it) : 0;
        const realmLocked = (state.player.realmIndex || 0) < reqRealm;
        const basePrice = Engine.getShopBasePrice ? Engine.getShopBasePrice(it, qty) : it.price * qty;
        const price = Engine.getShopPrice(state, it, qty);
        const canBuy = !sold && !realmLocked && !alreadyLearned && state.player.stones >= price;
        const bookSk = it.type === 'book' ? Data.SKILLS[it.skillId] : null;
        const bookAct = bookSk && bookSk.unlocksActive ? Data.ACTIVE_SKILLS[bookSk.unlocksActive] : null;
        const isRareFind = it.type === 'book' || it.type === 'support' || it.id === 'mat_divine_jade';
        return `
          <div class="card shop-slot ${sold ? 'sold' : ''}" style="${realmLocked && !sold ? 'opacity:0.75' : ''}">
            <div class="card-head">
              <span class="card-title xi-row">
                ${Icons.itemBadge(it, it.rarity, 'sm')}
                ${raritySpan(it.name, it.rarity)}${qty > 1 ? ` <span class="muted">×${qty}</span>` : ''}
                <span class="tag ${isRareFind ? 'gold' : ''}" style="font-size:0.714rem">${typeLabels[it.type] || '杂物'}</span>
                ${owned ? `<span class="muted" style="font-size:0.786rem">已有${owned}</span>` : ''}
                ${realmLocked ? `<span class="tag" style="font-size:0.714rem;color:var(--crimson);border-color:var(--crimson)">需${esc(Data.getRealm(reqRealm).name)}</span>` : ''}
              </span>
              <span style="color:var(--accent);font-weight:600;white-space:nowrap">${price} 灵石${sDisc > 0 ? ` <span class="muted" style="text-decoration:line-through;font-weight:400">${basePrice}</span>` : ''}</span>
            </div>
            <p class="card-desc">${esc(it.desc)}</p>
            ${it.stats ? `<div class="muted">基础：${formatBonus(it.stats)} <span style="opacity:0.75">（制式 · 单条普通词条）</span></div>` : ''}
            ${bookSk ? `<div class="muted" style="font-size:0.786rem;color:var(--jade)">${SKILL_SLOTS[bookSk.slot]} · 每重：${esc(formatBonus(bookSk.bonusPerLevel, 1))}</div>` : ''}
            ${bookAct ? `<div class="muted" style="font-size:0.786rem">附带主动技：【${esc(bookAct.name)}】${esc(bookAct.desc)}</div>` : ''}
            <div class="card-head" style="margin-top:2px">
              <span class="muted" style="font-size:0.786rem">${sold ? '本轮已售罄' : '限购 1 次'}</span>
              <button class="btn btn-sm ${canBuy ? 'btn-primary' : ''}" data-action="buy-item" data-slot="${idx}" data-item="${it.id}" ${canBuy ? '' : 'disabled'}>
                ${sold ? '已售罄' : alreadyLearned ? '已习得' : realmLocked ? `需【${esc(Data.getRealm(reqRealm).name)}】` : canBuy ? '购买' : '灵石不足'}
              </button>
            </div>
          </div>
        `;
      }).join('')}
    `;
  }

  const TALENT_BRANCH_HINTS = {
    edge: '暴击/连击',
    mana: '灵力/雷法',
    elem: '火冰/异常',
    venom: '中毒/吸血',
    body: '气血/反伤',
    fate: '掉落/冷却'
  };

  function talentKindLabel(kind) {
    return kind === 'keystone' ? '基石' : kind === 'notable' ? '专精' : kind === 'start' ? '起点' : '小节点';
  }

  function talentStatusInfo(state, nodeId) {
    const unlockedSet = new Set(state.talents.unlocked || ['t_start']);
    const isUnl = unlockedSet.has(nodeId);
    const tp = state.talents.points || 0;
    const cost = Engine.Actions.getTalentCost ? Engine.Actions.getTalentCost(nodeId) : 1;
    const canUnl = !isUnl && Engine.Actions.canUnlockTalent(state, nodeId);
    const text = isUnl
      ? '已点亮'
      : canUnl
        ? `可点亮（耗 ${cost} 点）`
        : tp < cost
          ? `天赋点不足（需 ${cost} 点）`
          : `需先点亮相邻节点（耗 ${cost} 点）`;
    return { isUnl, canUnl, tp, cost, text };
  }

  XT.UI.getTalentTooltipHtml = function (state, nodeId) {
    const node = Data.TALENT_MAP[nodeId];
    if (!node) return '';
    const b = Data.TALENT_BRANCHES[node.branch] || { name: '道心', color: '#d4af6a' };
    const st = talentStatusInfo(state, node.id);
    const statStr = formatBonus(node.stats, 1);
    const actionHint = st.canUnl
      ? (XT.UI.selectedTalentId === node.id ? '再次点击或点下方按钮即可点亮' : '点击选中 · 再点或点下方按钮解锁')
      : '';
    return `
      <div class="tt-head">
        <strong class="xi-row" style="color:${b.color}">${Icons.badge(Icons.getTalentIconName(node), { color: b.color, size: 'sm' })}${esc(node.name)}</strong>
        <span class="tag">${esc(b.name)} · ${talentKindLabel(node.kind)}</span>
      </div>
      ${statStr !== '无' ? `<div class="tt-stats">${esc(statStr)}</div>` : ''}
      ${node.desc ? `<div class="tt-desc">${esc(node.desc)}</div>` : ''}
      <div class="tt-foot ${st.isUnl ? 'is-unl' : st.canUnl ? 'can-unl' : ''}">${esc(st.text)}${actionHint ? ` · ${esc(actionHint)}` : ''}</div>
    `;
  };

  XT.UI.updateTalentHighlight = function (activeId) {
    const svg = document.getElementById('talent-svg');
    if (!svg) return;
    svg.querySelectorAll('.talent-node.is-active').forEach((el) => el.classList.remove('is-active'));
    if (activeId) {
      const target = svg.querySelector(`.talent-node[data-talent-id="${activeId}"]`);
      if (target) target.classList.add('is-active');
    }
  };

  XT.UI.TALENT_SECTORS = [
    { id: 'mana', angle: 0, label: '灵海' },
    { id: 'elem', angle: 60, label: '寒炎' },
    { id: 'venom', angle: 120, label: '幽毒' },
    { id: 'body', angle: 180, label: '玄体' },
    { id: 'fate', angle: 240, label: '造化' },
    { id: 'edge', angle: 300, label: '锐锋' }
  ];
  XT.UI.TALENT_WEDGE_HALF = 38; // 扇形聚焦半角（总 76°，足以完整覆盖 30° 跨系交界桥与两侧节点）
  XT.UI.talentSectorIdx = 0;
  XT.UI.talentRotDeg = 0;
  XT.UI.talentZoomMode = false;
  XT.UI.talentZoomScale = 1.75;

  XT.UI.talentAngleDiff = function (a, b) {
    return Math.abs(((a - b) % 360 + 540) % 360 - 180);
  };

  XT.UI.applyTalentTransform = function () {
    const sectors = XT.UI.TALENT_SECTORS;
    const rot = Number(XT.UI.talentRotDeg) || 0;
    const facingDeg = ((-rot) % 360 + 360) % 360; // 当前朝向正上方 12 点钟的罗盘刻度（0°=灵海，30°=灵海×寒炎）
    const displayDeg = Math.round(facingDeg) % 360;
    const zoomed = Boolean(XT.UI.talentZoomMode);
    const s = zoomed ? Utils.clamp(Number(XT.UI.talentZoomScale) || 1.75, 1.35, 2.3) : 1;
    const ty = zoomed ? Math.round((360 - 175) * s) : 0;
    const angDiff = XT.UI.talentAngleDiff;
    const wedgeHalf = XT.UI.TALENT_WEDGE_HALF || 38;

    // 根据当前 12 点钟刻度判定：落在主星宫（±14°内）还是两系交界带
    let nearestIdx = 0;
    let nearestDiff = 999;
    sectors.forEach((sec, i) => {
      const d = angDiff(facingDeg, sec.angle);
      if (d < nearestDiff) { nearestDiff = d; nearestIdx = i; }
    });
    XT.UI.talentSectorIdx = nearestIdx;

    let labelText = '';
    let accentColor = '#e6c27a';
    let activeBranches = [];
    if (nearestDiff <= 14) {
      const sec = sectors[nearestIdx];
      const b = (Data.TALENT_BRANCHES && Data.TALENT_BRANCHES[sec.id]) || { name: sec.label, color: '#d4af6a' };
      labelText = `${b.name} · ${displayDeg}°`;
      accentColor = b.color;
      activeBranches = [sec.id];
    } else {
      const i1 = Math.floor(facingDeg / 60) % sectors.length;
      const i2 = (i1 + 1) % sectors.length;
      const b1 = (Data.TALENT_BRANCHES && Data.TALENT_BRANCHES[sectors[i1].id]) || { name: sectors[i1].label };
      const b2 = (Data.TALENT_BRANCHES && Data.TALENT_BRANCHES[sectors[i2].id]) || { name: sectors[i2].label };
      labelText = `${b1.name}×${b2.name} · ${displayDeg}°`;
      accentColor = '#e6c27a';
      activeBranches = [sectors[i1].id, sectors[i2].id];
    }

    const filterBranch = !zoomed ? (XT.UI.talentBranchFilter || null) : null;

    const cam = document.getElementById('talent-camera');
    if (cam) cam.style.transform = `translate(0px, ${ty}px) scale(${s})`;
    const wheel = document.getElementById('talent-wheel');
    if (wheel) wheel.style.transform = `rotate(${rot}deg)`;

    const wedge = document.getElementById('talent-wedge');
    if (wedge) {
      wedge.style.opacity = zoomed ? '1' : '0';
      wedge.setAttribute('fill', accentColor);
      wedge.setAttribute('fill-opacity', '0.10');
      wedge.setAttribute('stroke', accentColor);
      wedge.setAttribute('stroke-opacity', '0.52');
    }
    const needle = document.getElementById('talent-needle');
    if (needle) {
      needle.style.opacity = zoomed ? '1' : '0.48';
      needle.setAttribute('fill', accentColor);
    }

    const svg = document.getElementById('talent-svg');
    if (svg) {
      svg.querySelectorAll('.talent-upright').forEach((el) => {
        el.style.transform = `rotate(${-rot}deg)`;
      });
      svg.querySelectorAll('.talent-node').forEach((el) => {
        if (zoomed) {
          const dist = Number(el.dataset.dist) || 0;
          const ang = Number(el.dataset.angle) || 0;
          const diff = dist < 35 ? 0 : angDiff(ang, facingDeg);
          el.classList.toggle('is-dimmed', diff > wedgeHalf + 2);
          el.classList.toggle('show-small-label', diff <= wedgeHalf - 3);
        } else {
          const nb = el.dataset.branch;
          const dimmed = Boolean(filterBranch && nb !== filterBranch && nb !== 'core');
          el.classList.toggle('is-dimmed', dimmed);
          el.classList.toggle('show-small-label', Boolean(filterBranch && nb === filterBranch));
        }
      });
      svg.querySelectorAll('.talent-edge').forEach((el) => {
        if (zoomed) {
          const distA = Number(el.dataset.distA) || 0;
          const distB = Number(el.dataset.distB) || 0;
          const da = distA < 35 ? 0 : angDiff(Number(el.dataset.angA) || 0, facingDeg);
          const db = distB < 35 ? 0 : angDiff(Number(el.dataset.angB) || 0, facingDeg);
          const inView = (Math.min(da, db) <= wedgeHalf + 2 && Math.max(da, db) <= wedgeHalf + 26);
          el.classList.toggle('is-dimmed', !inView);
        } else {
          const ba = el.dataset.ba;
          const bb = el.dataset.bb;
          const dimmed = Boolean(filterBranch && ba !== filterBranch && bb !== filterBranch && ba !== 'core' && bb !== 'core');
          el.classList.toggle('is-dimmed', dimmed);
        }
      });
    }

    const readout = document.getElementById('talent-dial-readout');
    if (readout) {
      readout.textContent = zoomed ? labelText : `全景 · ${labelText}`;
      readout.style.color = accentColor;
    }
    const zoomBtn = document.getElementById('btn-talent-zoom');
    if (zoomBtn) {
      zoomBtn.textContent = zoomed ? '全景星图' : '扇形放大';
      zoomBtn.classList.toggle('btn-primary', !zoomed);
    }
    const zoomWrap = document.getElementById('talent-zoom-wrap');
    if (zoomWrap) zoomWrap.style.display = zoomed ? 'inline-flex' : 'none';
    const zoomRange = document.getElementById('talent-zoom-range');
    if (zoomRange) zoomRange.value = String(Math.round((XT.UI.talentZoomScale || 1.75) * 100));

    const highlightSet = zoomed ? activeBranches : (filterBranch ? [filterBranch] : []);
    document.querySelectorAll('#talent-legend .legend-btn').forEach((btn) => {
      btn.classList.toggle('active', highlightSet.includes(btn.dataset.branch));
    });
  };

  XT.UI.renderTalentModal = function (state, inspectId) {
    const modal = document.getElementById('talent-modal');
    if (!modal || modal.classList.contains('hidden')) return;
    if (inspectId && Data.TALENT_MAP[inspectId]) XT.UI.inspectTalentId = inspectId;
    const unlockedSet = new Set(state.talents.unlocked || ['t_start']);
    const tp = state.talents.points || 0;
    const spent = Engine.Actions.getTalentSpentPoints ? Engine.Actions.getTalentSpentPoints(state) : Math.max(0, unlockedSet.size - 1);
    const extraNodes = Math.max(0, unlockedSet.size - 1);
    const resetCost = Engine.Actions.getTalentResetCost(state);
    const ri = state.player.realmIndex || 0;
    const f = state.flags || {};
    const claimed = (state.achievements && state.achievements.claimed) || [];
    const tpRealm = ri + Math.floor(ri / 4);
    const tpMq = ['mq_1_done', 'mq_3_done', 'mq_5_done', 'mq_6_done'].filter((k) => f[k]).length;
    const tpAch = ['ach_realm_huashen', 'ach_relic_4'].filter((k) => claimed.includes(k)).length;
    const tpEv = ['got_dao_fruit', 'lu_yuanying_1'].filter((k) => f[k]).length;
    const tpTower = [30, 60, 100].filter((fl) => f[`tower_tp_${fl}`]).length;
    const srcTip = [
      '常规天赋点上限 36 点（放弃 2 件异宝奇遇最高 38 点）',
      '节点消耗：小节点 1 点 · 专精 2 点 · 终极基石 3 点（点满单系需 28 点，强调取舍）',
      `初始：2/2`,
      `境界突破（小+1 / 大+2）：${tpRealm}/23`,
      `主线（第1/3/5/6幕）：${tpMq}/4`,
      `成就（化神尊者/异宝藏家）：${tpAch}/2`,
      `奇遇（道果树/陆玄机元婴）：${tpEv}/2`,
      `镇妖塔首通（30/60/100层）：${tpTower}/3`,
      '筑基前可免费洗点，之后按已消耗点数 ×8 灵石计费。'
    ].join('\n');

    const badge = document.getElementById('talent-points-badge');
    if (badge) badge.innerHTML = `${Icons.svg('star', 12, 'xi-inline')}余 ${tp} 点`;
    const spentEl = document.getElementById('talent-spent-label');
    if (spentEl) {
      spentEl.innerHTML = `<span class="stat-hint" title="${esc(srcTip)}">已点 ${unlockedSet.size}/${Data.TALENT_NODES.length}（已耗 ${spent} 点 · 来源?）</span>`;
    }
    const resetBtn = document.getElementById('btn-reset-talents');
    if (resetBtn) {
      resetBtn.textContent = extraNodes === 0
        ? '重塑洗点'
        : resetCost === 0
          ? '重塑洗点（炼气免费）'
          : `重塑洗点（${resetCost}灵石）`;
      resetBtn.disabled = extraNodes === 0 || state.player.stones < resetCost;
    }

    const legend = document.getElementById('talent-legend');
    const bf = XT.UI.talentZoomMode && XT.UI.TALENT_SECTORS
      ? XT.UI.TALENT_SECTORS[XT.UI.talentSectorIdx || 0].id
      : XT.UI.talentBranchFilter;
    if (legend) {
      const bIcons = { core: 'lotus', edge: 'sword', mana: 'thunder', body: 'shield', venom: 'poison', elem: 'flame', fate: 'star' };
      legend.innerHTML = Object.keys(Data.TALENT_BRANCHES).map((bk) => {
        const b = Data.TALENT_BRANCHES[bk];
        const hint = TALENT_BRANCH_HINTS[bk] ? `<span class="legend-hint">${TALENT_BRANCH_HINTS[bk]}</span>` : '';
        return `<button class="legend-btn ${bf === bk ? 'active' : ''}" style="color:${b.color}" data-action="filter-talent-branch" data-branch="${bk}">${Icons.svg(bIcons[bk] || 'star', 13, 'xi-inline')}${esc(b.name)}${hint}</button>`;
      }).join('') + '<span class="muted" style="margin-left:auto">点击星宫定位 · 拖动/滚轮/←→ 自由转盘（可停在交界）· 小1/专2/基3点</span>';
    }

    const svg = document.getElementById('talent-svg');
    const buildKey = `${(state.talents.unlocked || []).join(',')}|${tp}|${XT.UI.lastUnlockedTalentId || ''}`;
    if (svg && XT.UI._talentSvgBuiltKey !== buildKey) {
      XT.UI._talentSvgBuiltKey = buildKey;
      const CX = 500;
      const CY = 360;
      const rot = XT.UI.talentRotDeg || 0;
      const justUnlocked = XT.UI.lastUnlockedTalentId || null;

      // 装饰性浑天罗盘刻度盘（随星盘旋转）
      const rings = [120, 220, 320, 416, 442, 466].map((rr, idx) =>
        `<circle cx="${CX}" cy="${CY}" r="${rr}" fill="none" stroke="${idx >= 3 ? 'rgba(212,175,106,0.28)' : 'rgba(150,160,175,0.12)'}" stroke-width="${idx === 4 ? 1.5 : 1}" ${idx < 3 ? 'stroke-dasharray="4 6"' : ''} />`
      ).join('');

      let ticks = '';
      let gearTeeth = '';
      for (let deg = 0; deg < 360; deg += 5) {
        const isMajor = deg % 60 === 30; // 跨系交界线
        const isMid = deg % 15 === 0;
        const rad = (deg - 90) * Math.PI / 180;
        const rIn = isMajor ? 416 : isMid ? 432 : 437;
        const rOut = isMajor ? 466 : 444;
        const x1 = (CX + Math.cos(rad) * rIn).toFixed(1);
        const y1 = (CY + Math.sin(rad) * rIn).toFixed(1);
        const x2 = (CX + Math.cos(rad) * rOut).toFixed(1);
        const y2 = (CY + Math.sin(rad) * rOut).toFixed(1);
        ticks += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${isMajor ? 'rgba(212,175,106,0.58)' : isMid ? 'rgba(212,175,106,0.34)' : 'rgba(180,190,205,0.18)'}" stroke-width="${isMajor ? 1.6 : 1}" />`;
        // 外圈黄铜齿轮齿牙（72 齿，随罗盘转动）
        const gx1 = (CX + Math.cos(rad) * 466).toFixed(1);
        const gy1 = (CY + Math.sin(rad) * 466).toFixed(1);
        const gx2 = (CX + Math.cos(rad) * (isMid ? 475 : 472)).toFixed(1);
        const gy2 = (CY + Math.sin(rad) * (isMid ? 475 : 472)).toFixed(1);
        gearTeeth += `<line x1="${gx1}" y1="${gy1}" x2="${gx2}" y2="${gy2}" stroke="rgba(212,175,106,${isMid ? '0.46' : '0.26'})" stroke-width="${isMid ? '3.4' : '2.4'}" stroke-linecap="butt" />`;
      }

      // 6 条扇区径向分割虚线
      let dividers = '';
      for (let i = 0; i < 6; i++) {
        const rad = (30 + i * 60 - 90) * Math.PI / 180;
        const x2 = (CX + Math.cos(rad) * 416).toFixed(1);
        const y2 = (CY + Math.sin(rad) * 416).toFixed(1);
        dividers += `<line x1="${CX}" y1="${CY}" x2="${x2}" y2="${y2}" stroke="rgba(212,175,106,0.16)" stroke-width="1" stroke-dasharray="5 7" />`;
      }

      // 12 地支刻度铭文 + 6 星宫外缘方位名
      const branches12 = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
      let dialGlyphs = '';
      branches12.forEach((ch, i) => {
        const deg = i * 30;
        const rad = (deg - 90) * Math.PI / 180;
        const gx = (CX + Math.cos(rad) * 454).toFixed(1);
        const gy = (CY + Math.sin(rad) * 454 + 4).toFixed(1);
        dialGlyphs += `<text x="${gx}" y="${gy}" text-anchor="middle" fill="rgba(212,175,106,0.38)" font-size="11" font-family="serif" style="pointer-events:none">${ch}</text>`;
      });

      const sectorTitles = (XT.UI.TALENT_SECTORS || []).map((sec) => {
        const b = Data.TALENT_BRANCHES[sec.id] || { name: sec.label, color: '#d4af6a' };
        const rad = (sec.angle - 90) * Math.PI / 180;
        const tx = (CX + Math.cos(rad) * 430).toFixed(1);
        const ty = (CY + Math.sin(rad) * 430 + 4).toFixed(1);
        return `<text class="dial-sector-title" x="${tx}" y="${ty}" text-anchor="middle" fill="${b.color}" font-size="12.5" font-weight="700" opacity="0.72" transform="rotate(${sec.angle} ${tx} ${ty})" style="pointer-events:none">${esc(b.name)}</text>`;
      }).join('');

      const nodePolar = (n) => ({
        ang: (((Math.atan2(n.y - CY, n.x - CX) * 180 / Math.PI) + 450) % 360).toFixed(1),
        dist: Math.hypot(n.x - CX, n.y - CY).toFixed(1)
      });

      const edgeSvg = Data.TALENT_EDGES.map(([a, b]) => {
        const na = Data.TALENT_MAP[a];
        const nb = Data.TALENT_MAP[b];
        if (!na || !nb) return '';
        const pa = nodePolar(na);
        const pb = nodePolar(nb);
        const both = unlockedSet.has(a) && unlockedSet.has(b);
        const one = unlockedSet.has(a) || unlockedSet.has(b);
        const col = both ? (Data.TALENT_BRANCHES[nb.branch] || { color: '#d4af6a' }).color : one ? 'rgba(212,175,106,0.62)' : 'rgba(150,160,175,0.24)';
        const w = both ? 3.2 : one ? 2.1 : 1.3;
        return `<line class="talent-edge ${one && !both ? 'is-ready' : ''}" data-ba="${na.branch}" data-bb="${nb.branch}" data-ang-a="${pa.ang}" data-ang-b="${pb.ang}" data-dist-a="${pa.dist}" data-dist-b="${pb.dist}" x1="${na.x}" y1="${na.y}" x2="${nb.x}" y2="${nb.y}" stroke="${col}" stroke-width="${w}" />`;
      }).join('');

      const nodeSvg = Data.TALENT_NODES.map((n) => {
        const isUnl = unlockedSet.has(n.id);
        const canUnl = !isUnl && Engine.Actions.canUnlockTalent(state, n.id);
        const isActive = n.id === XT.UI.inspectTalentId || n.id === XT.UI.selectedTalentId;
        const isBurst = justUnlocked && n.id === justUnlocked;
        const bCol = (Data.TALENT_BRANCHES[n.branch] || { color: '#d4af6a' }).color;
        const cost = Engine.Actions.getTalentCost ? Engine.Actions.getTalentCost(n) : 1;
        const r = n.kind === 'keystone' ? 20 : n.kind === 'start' ? 18 : n.kind === 'notable' ? 14.5 : 9.8;
        const hitR = Math.max(r + 9, 19);
        const fill = isUnl ? bCol : canUnl ? '#262d38' : '#151920';
        const stroke = isUnl ? '#fff4d6' : canUnl ? '#f0cf8e' : bCol;
        const strokeOp = isUnl || canUnl ? 1 : 0.48;
        const sw = isUnl || canUnl ? 2.5 : 1.5;
        const dash = canUnl ? 'stroke-dasharray="4 2"' : '';
        const shape = n.kind === 'keystone'
          ? `<rect x="${n.x - r * 0.78}" y="${n.y - r * 0.78}" width="${r * 1.56}" height="${r * 1.56}" transform="rotate(45 ${n.x} ${n.y})" fill="${fill}" stroke="${stroke}" stroke-opacity="${strokeOp}" stroke-width="${sw}" ${dash} />`
          : `<circle cx="${n.x}" cy="${n.y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-opacity="${strokeOp}" stroke-width="${sw}" ${dash} />`;
        const gSize = n.kind === 'keystone' ? 16 : n.kind === 'start' ? 17 : n.kind === 'notable' ? 14 : 10;
        const gColor = isUnl ? '#11151c' : canUnl ? '#f0cf8e' : bCol;
        const gOp = isUnl ? 0.96 : canUnl ? 0.95 : 0.65;
        const glyph = Icons.glyph(Icons.getTalentIconName(n), n.x, n.y, gSize, gColor, gOp);
        const ring = n.kind === 'keystone'
          ? `<rect class="talent-ring" x="${n.x - (r + 5) * 0.78}" y="${n.y - (r + 5) * 0.78}" width="${(r + 5) * 1.56}" height="${(r + 5) * 1.56}" transform="rotate(45 ${n.x} ${n.y})" />`
          : `<circle class="talent-ring" cx="${n.x}" cy="${n.y}" r="${r + 5}" />`;
        const burst = isBurst ? `<circle class="star-burst" cx="${n.x}" cy="${n.y}" r="${r + 4}" stroke="${bCol}" />` : '';
        const costBadge = (!isUnl && cost >= 2)
          ? `<g class="talent-cost-pill"><circle cx="${n.x + r * 0.72}" cy="${n.y - r * 0.72}" r="7" fill="#12161d" stroke="${canUnl ? '#f0cf8e' : bCol}" stroke-width="1.2" /><text x="${n.x + r * 0.72}" y="${n.y - r * 0.72 + 3.5}" text-anchor="middle" fill="${canUnl ? '#f0cf8e' : '#cfd6e0'}" font-size="9.5" font-weight="700" style="pointer-events:none">${cost}</text></g>`
          : '';
        const shortName = n.name.replace('【基石】', '');
        const labelCls = n.kind === 'small' ? 'talent-label is-small' : 'talent-label';
        const labelVis = (n.kind !== 'small' || canUnl) ? '' : 'data-small-only="1"';
        const label = `<text class="${labelCls}" ${labelVis} x="${n.x}" y="${n.y + r + 14}" style="${n.kind === 'keystone' ? `fill:${bCol};font-weight:700` : canUnl && n.kind === 'small' ? 'fill:#f0cf8e' : ''}">${esc(shortName)}</text>`;
        const hit = `<circle class="talent-hit" cx="${n.x}" cy="${n.y}" r="${hitR}" />`;
        const upright = `<g class="talent-upright" style="transform-origin:${n.x}px ${n.y}px;transform:rotate(${-rot}deg)">${glyph}${costBadge}${label}</g>`;
        const pn = nodePolar(n);
        return `<g class="talent-node ${isActive ? 'is-active' : ''} ${canUnl ? 'can-unl' : ''}" data-talent-id="${n.id}" data-branch="${n.branch}" data-kind="${n.kind}" data-angle="${pn.ang}" data-dist="${pn.dist}">${hit}${burst}${ring}${shape}${upright}</g>`;
      }).join('');

      // 固定顶部的 76° 扇形光晕与 12 点钟金色刻度指针（不随 wheel 旋转）
      const wR = 466;
      const wh = XT.UI.TALENT_WEDGE_HALF || 38;
      const wX1 = (CX + Math.cos((-90 - wh) * Math.PI / 180) * wR).toFixed(1);
      const wY1 = (CY + Math.sin((-90 - wh) * Math.PI / 180) * wR).toFixed(1);
      const wX2 = (CX + Math.cos((-90 + wh) * Math.PI / 180) * wR).toFixed(1);
      const wY2 = (CY + Math.sin((-90 + wh) * Math.PI / 180) * wR).toFixed(1);
      const wedgePath = `M ${CX} ${CY} L ${wX1} ${wY1} A ${wR} ${wR} 0 0 1 ${wX2} ${wY2} Z`;

      svg.innerHTML = `
        <g class="astrolabe-outer-spin" style="transform-origin:${CX}px ${CY}px">
          <circle cx="${CX}" cy="${CY}" r="482" fill="none" stroke="rgba(212,175,106,0.14)" stroke-width="1" stroke-dasharray="2 10" />
        </g>
        <g id="talent-camera">
          <path id="talent-wedge" d="${wedgePath}" fill="rgba(212,175,106,0.08)" stroke="rgba(212,175,106,0.45)" stroke-width="1.5" style="pointer-events:none" />
          <g id="talent-wheel">
            <g class="astrolabe-dial" style="pointer-events:none">${rings}${dividers}${ticks}${gearTeeth}${dialGlyphs}${sectorTitles}</g>
            ${edgeSvg}
            ${nodeSvg}
          </g>
          <polygon id="talent-needle" points="${CX},${CY - 472} ${CX - 9},${CY - 490} ${CX + 9},${CY - 490}" fill="#f0cf8e" stroke="#16120c" stroke-width="1.2" style="pointer-events:none" />
        </g>
      `;
      XT.UI.lastUnlockedTalentId = null;
    }

    if (XT.UI.applyTalentTransform) XT.UI.applyTalentTransform();
    XT.UI.renderTalentInspector(state, XT.UI.inspectTalentId);
  };

  XT.UI.renderTalentInspector = function (state, inspectId) {
    if (inspectId && Data.TALENT_MAP[inspectId]) XT.UI.inspectTalentId = inspectId;
    const insp = document.getElementById('talent-inspector');
    if (insp) {
      const node = Data.TALENT_MAP[XT.UI.inspectTalentId];
      if (!node) return;
      const st = talentStatusInfo(state, node.id);
      const b = Data.TALENT_BRANCHES[node.branch] || { name: '道心', color: '#d4af6a' };
      const statStr = formatBonus(node.stats, 1);
      insp.innerHTML = `
        <div style="min-width:0;flex:1">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <strong class="xi-row" style="color:${b.color};font-size:1.071rem">${Icons.badge(Icons.getTalentIconName(node), { color: b.color, size: 'md' })}${esc(node.name)}</strong>
            <span class="tag">${esc(b.name)} · ${talentKindLabel(node.kind)}</span>
            ${st.isUnl ? '<span class="tag jade">已点亮</span>' : st.canUnl ? '<span class="tag gold">可点亮</span>' : ''}
          </div>
          <div style="font-size:0.893rem;margin-top:4px;line-height:1.45">
            ${statStr !== '无' ? `<span style="color:var(--jade);font-weight:600">${esc(statStr)}</span>` : ''}
            ${node.desc ? `<span class="muted" style="margin-left:${statStr !== '无' ? '8px' : '0'}">${esc(node.desc)}</span>` : ''}
            ${statStr === '无' && !node.desc ? '<span class="muted">暂无额外属性说明</span>' : ''}
          </div>
        </div>
        <div style="flex-shrink:0">
          <button class="btn btn-sm ${st.canUnl ? 'btn-primary' : ''}" data-action="unlock-talent" data-talent="${node.id}" ${st.canUnl ? '' : 'disabled'}>
            ${st.isUnl ? '已点亮' : st.canUnl ? `点亮此节点（${st.cost}点）` : st.tp < st.cost ? `天赋点不足（需${st.cost}点）` : `需先点亮相邻节点（${st.cost}点）`}
          </button>
        </div>
      `;
    }
    XT.UI.updateTalentHighlight(XT.UI.inspectTalentId);
  };

  XT.UI.renderWorldviewModal = function (state, subTab) {
    const body = document.getElementById('worldview-body');
    const wv = Data.WORLDVIEW;
    if (!body || !wv) return;
    if (subTab) XT.UI.wvSubTab = subTab;
    const sub = XT.UI.wvSubTab || 'world';
    const unclaimed = state ? Engine.getUnclaimedAchievementCount(state) : 0;

    const nav = `
      <div class="btn-row" style="margin-bottom:4px">
        <button class="chip ${sub === 'world' ? 'active' : ''}" data-action="wv-subtab" data-sub="world">苍溟世界观</button>
        <button class="chip ${sub === 'ach' ? 'active' : ''}" data-action="wv-subtab" data-sub="ach">仙途成就${unclaimed > 0 ? `(${unclaimed})` : ''}</button>
        <button class="chip ${sub === 'codex' ? 'active' : ''}" data-action="wv-subtab" data-sub="codex">秘宝图鉴</button>
      </div>
    `;

    if (sub === 'ach' && state) {
      const claimed = new Set((state.achievements && state.achievements.claimed) || []);
      body.innerHTML = nav + (Data.ACHIEVEMENTS || []).map((a) => {
        const isClaimed = claimed.has(a.id);
        const done = isClaimed || a.check(state);
        const rParts = [];
        if (a.reward.stones) rParts.push(`灵石 +${a.reward.stones}`);
        if (a.reward.insight) rParts.push(`悟道 +${a.reward.insight}`);
        if (a.reward.talentPoints) rParts.push(`天赋点 +${a.reward.talentPoints}`);
        return `
          <div class="card ${done && !isClaimed ? 'active' : ''}">
            <div class="card-head">
              <span class="card-title">${esc(a.name)}</span>
              ${isClaimed ? '<span class="tag jade">已领取</span>' : done ? `<button class="btn btn-sm btn-primary" data-action="claim-ach" data-ach="${a.id}">领取奖励</button>` : '<span class="tag">未达成</span>'}
            </div>
            <div class="muted">${esc(a.desc)} ｜ 奖励：${esc(rParts.join(' · '))}</div>
          </div>
        `;
      }).join('');
      return;
    }

    if (sub === 'codex' && state) {
      const ownedRelics = new Set((state.gearBag || []).map((g) => g.templateId));
      const allRelics = Data.ITEM_LIST.filter((i) => i.uniqueEffect);
      const endings = (state.meta && state.meta.endings) || [];
      const endingDefs = [
        ['end_tribulation', '劫火成尊 · 逆天证道'],
        ['end_companion', '双宿飞升 · 眷侣仙缘'],
        ['end_wanderer', '逍遥散仙 · 绝世藏家'],
        ['end_friends', '群仙同贺 · 红尘问道'],
        ['end_solo', '独断万古 · 孤剑登仙']
      ];
      body.innerHTML = nav + `
        <div class="section-label">飞升结局（${endings.length}/5）</div>
        <div class="btn-row">
          ${endingDefs.map(([id, name]) => `<span class="tag ${endings.includes(id) ? 'gold' : ''}">${endings.includes(id) ? '✦ ' : ''}${esc(name)}</span>`).join('')}
        </div>
        <div class="section-label">收集进度</div>
        <div class="muted">功法 ${Object.keys(state.skills.owned).length}/${Data.SKILL_LIST.length} ｜ 辅助符文 ${state.skills.unlockedSupports.length}/${Data.SUPPORT_LIST.length} ｜ NPC ${Object.values(state.npcs).filter((n) => n && n.met).length}/${Data.NPC_LIST.length} ｜ 天赋 ${state.talents.unlocked.length}/${Data.TALENT_NODES.length}</div>
        <div class="section-label">奇遇异宝图鉴（${allRelics.filter((r) => ownedRelics.has(r.id)).length}/${allRelics.length}）</div>
        ${allRelics.map((r) => {
          const got = ownedRelics.has(r.id);
          const uq = Data.UNIQUE_EFFECTS[r.uniqueEffect];
          return `
            <div class="card ${got ? 'relic-card' : ''}" style="${got ? '' : 'opacity:0.55'}">
              <div class="card-head">
                <span class="card-title xi-row">${Icons.itemBadge(r, got ? 'relic' : 'common', 'sm')}${got ? raritySpan(r.name, 'relic') : '？？？'}</span>
                <span class="tag">${EQUIP_SLOTS[r.slot]}${got ? ' · 已拥有' : ' · 未发现'}</span>
              </div>
              <div class="muted" style="font-size:0.786rem">${got && uq ? `★${esc(uq.name)}：${esc(uq.desc)}` : '通过探险奇遇或挑战高阶敌人/首领发现。'}</div>
            </div>
          `;
        }).join('')}
      `;
      return;
    }

    body.innerHTML = nav + `
      <div class="card active">
        <div class="card-head">
          <span class="card-title" style="color:var(--accent)">${esc(wv.worldName)}</span>
          <span class="tag gold">${esc(wv.era)}</span>
        </div>
        <p class="card-desc" style="color:var(--text);line-height:1.8">${esc(wv.intro)}</p>
      </div>
      <div class="section-label">苍溟五域</div>
      ${wv.domains.map((d) => `
        <div class="card">
          <div class="card-head">
            <span class="card-title">${esc(d.name)}</span>
            <span class="tag">${esc(d.realm)}</span>
          </div>
          <p class="card-desc">${esc(d.desc)}</p>
        </div>
      `).join('')}
      <div class="section-label">七大势力</div>
      ${wv.factions.map((f) => `
        <div class="card">
          <div class="card-head">
            <span class="card-title">${esc(f.name)}</span>
            <span class="tag ${f.name === '血煞门' ? '' : 'jade'}">${esc(f.align)}</span>
          </div>
          <p class="card-desc">${esc(f.desc)}</p>
        </div>
      `).join('')}
    `;
  };

  XT.UI.renderCgModal = function (state) {
    const modal = document.getElementById('cg-modal');
    const body = document.getElementById('cg-modal-body');
    if (!modal || !body) return;
    const cg = state.activeCg;
    if (!cg) {
      modal.classList.add('hidden');
      return;
    }
    const emblem = cg.kind === 'bond' ? '缘' : cg.kind === 'ascension' ? '仙' : cg.kind === 'reincarnation' ? '轮' : cg.kind === 'story' ? '道' : '破';
    const fb = cg.fallbackImage || '';
    const onErr = fb ? `if(!this.dataset.fb){this.dataset.fb='1';this.src='${esc(fb)}';}else{this.style.display='none';}` : `this.style.display='none'`;
    body.innerHTML = `
      <div class="cg-art-wrap kind-${esc(cg.kind)}">
        <span class="cg-fallback-emblem">${emblem}</span>
        ${cg.image ? `<img class="cg-img" src="${esc(cg.image)}" alt="${esc(cg.title)}" onerror="${onErr}" />` : ''}
        <div class="cg-art-fade"></div>
        ${cg.portrait ? `<img class="cg-portrait-badge" src="${esc(cg.portrait)}" alt="" onerror="this.style.display='none'" />` : ''}
      </div>
      <div class="cg-content">
        <div class="stage-kicker">${esc(cg.kicker)}</div>
        <h2 class="cg-title">${esc(cg.title)}</h2>
        ${cg.poem ? `<p class="cg-poem">${esc(cg.poem)}</p>` : ''}
        <p class="cg-text">${esc(cg.text)}</p>
        ${Array.isArray(cg.summaryStats) ? `
          <div class="cg-stats-grid">
            ${cg.summaryStats.map(([k, v]) => `<div class="stat-cell"><span class="k">${esc(k)}</span><span class="v" style="font-size:0.857rem">${esc(v)}</span></div>`).join('')}
          </div>
          <div class="muted" style="margin-top:4px">
            轮回重修将永久保留：每次飞升修炼 +25%、悟性/福缘 +3、初始灵石 +300、获赠造化玉 ×1，以及全部辅助符文、洞府、异界图谱、灵葫芦与 1 件本命器！
          </div>
          <div class="btn-row" style="margin-top:8px">
            <button class="btn" data-action="close-cg">留驻下界 · 继续游历</button>
            <button class="btn btn-primary" data-action="reincarnate">兵解轮回 · 携印重修</button>
          </div>
        ` : `
          <div class="btn-row" style="margin-top:6px">
            <button class="btn btn-primary" data-action="close-cg">收起卷轴</button>
          </div>
        `}
      </div>
    `;
    modal.classList.remove('hidden');
  };

  XT.UI.renderCraftModal = function (state) {
    const modal = document.getElementById('craft-modal');
    const body = document.getElementById('craft-modal-body');
    const titleEl = document.getElementById('craft-modal-title');
    const resEl = document.getElementById('craft-modal-res');
    if (!modal || !body) return;
    const uid = XT.UI.craftModalUid;
    const gear = uid ? Engine.getGear(state, uid) : null;
    if (!gear) {
      XT.UI.craftModalUid = null;
      modal.classList.add('hidden');
      return;
    }
    if (Engine.ensureGearSpirit) Engine.ensureGearSpirit(gear);
    const tpl = Data.ITEMS[gear.templateId];
    if (!tpl) {
      XT.UI.craftModalUid = null;
      modal.classList.add('hidden');
      return;
    }
    const isEquipped = Object.values(state.equipment || {}).includes(gear.uid);
    const curUid = state.equipment[tpl.slot];
    const curGear = !isEquipped && curUid ? Engine.getGear(state, curUid) : null;
    const buildProf = Engine.analyzePlayerBuild ? Engine.analyzePlayerBuild(state) : null;
    const coreSet = buildProf ? new Set(buildProf.coreStats || []) : null;
    const disc = Engine.getReforgeDiscount(state);
    const costs = Engine.getCraftCosts(state, gear.rarity, gear);
    const sc = Engine.getGearSlotCounts(gear);
    const upCfg = Data.UPGRADE_GEAR_COST && Data.UPGRADE_GEAR_COST[gear.rarity];
    const upMatName = upCfg && Data.ITEMS[upCfg.matId] ? Data.ITEMS[upCfg.matId].name : '';
    const upMatHave = upCfg ? Engine.getItemCount(state, upCfg.matId) : 0;
    const canUp = upCfg && !gear.tempered && state.player.stones >= upCfg.stones && upMatHave >= upCfg.matQty;
    const divineCount = Engine.getItemCount(state, 'mat_divine_jade');
    const uq = tpl.uniqueEffect ? Data.UNIQUE_EFFECTS[tpl.uniqueEffect] : null;
    const pot = gear.spiritPot || 0;
    const maxPot = Math.max(1, gear.maxSpiritPot || 20);
    const potPct = Math.round(Utils.clamp((pot / maxPot) * 100, 0, 100));
    const isTmp = Boolean(gear.tempered);
    const canFuse = !isEquipped && !gear.locked && !isTmp && !uq;
    const gs = Data.getItemGearSet && Data.getItemGearSet(gear.templateId);
    const delta = !isEquipped && Engine.getGearCombatDelta ? Engine.getGearCombatDelta(state, gear) : null;
    const stateSig = Engine.getBuildStateSig ? Engine.getBuildStateSig(state) : '';
    const simKey = stateSig && Engine.getGearAffixSig ? `${stateSig}|${Engine.getGearAffixSig(gear)}` : '';
    const simRes = simKey && XT.UI.gearSimCache ? XT.UI.gearSimCache[simKey] : null;
    const fmtPct = (v) => (v > 0 ? `<span class="diff-up">+${v}%</span>` : v < 0 ? `<span class="diff-down">${v}%</span>` : '<span class="muted">0%</span>');

    if (titleEl) titleEl.textContent = `炼器台 · ${EQUIP_SLOTS[tpl.slot]}`;
    if (resEl) {
      resEl.textContent = `灵石 ${Utils.formatNum(state.player.stones)} · 造化玉 ${divineCount}${disc > 0 ? ` · 铁山重铸 -${Math.round(disc * 100)}%` : ''}`;
    }

    let compareHtml = '';
    if (isEquipped) {
      compareHtml = `
        <div class="craft-compare-box">
          <div class="mini-line">
            <span style="color:var(--jade);font-weight:600">✓ 当前已佩戴于【${EQUIP_SLOTS[tpl.slot]}】槽位</span>
            <button class="btn btn-sm" data-action="unequip" data-slot="${tpl.slot}">卸下放回背包</button>
          </div>
        </div>
      `;
    } else {
      const diffs = curGear ? (() => {
        const ns = Engine.getGearStats(gear);
        const os = Engine.getGearStats(curGear);
        const keys = Array.from(new Set([...Object.keys(ns), ...Object.keys(os)]));
        return keys.map((k) => [k, (ns[k] || 0) - (os[k] || 0)]).filter(([, v]) => Math.abs(v) > 0.0005);
      })() : [];
      compareHtml = `
        <div class="craft-compare-box">
          <div class="mini-line" style="flex-wrap:wrap;gap:6px">
            <span>${curGear ? `对比已佩戴：<strong>${esc(Engine.getGearDisplayName(curGear))}</strong>` : `当前【${EQUIP_SLOTS[tpl.slot]}】为空槽`}</span>
            ${delta ? `<span>输出 ${fmtPct(delta.dpsPct)} · 生存 ${fmtPct(delta.ehpPct)}</span>` : ''}
          </div>
          ${diffs.length ? `
            <div style="font-size:0.786rem;display:flex;flex-wrap:wrap;gap:6px">
              ${diffs.map(([k, v]) => `<span class="${v > 0 ? 'diff-up' : 'diff-down'}">${esc(formatStatPair(k, v))}</span>`).join('')}
            </div>
          ` : ''}
          ${simRes ? `
            <div class="sim-result-line">
              ⚔ 实战(${simRes.runs}场·${esc(simRes.zoneName)})：胜率 ${simRes.baseWin}%→<strong class="${simRes.winDiff > 0 ? 'diff-up' : simRes.winDiff < 0 ? 'diff-down' : ''}">${simRes.newWin}%</strong> · DPS ${simRes.baseDps}→<strong>${simRes.newDps}</strong> (${fmtPct(simRes.dpsPct)}) · 均 ${simRes.newRounds} 合
            </div>
          ` : ''}
          <div class="btn-row" style="margin-top:2px">
            <button class="btn btn-sm btn-primary" data-action="equip-gear" data-uid="${gear.uid}">穿戴此装备</button>
            <button class="btn btn-sm" data-action="sim-gear" data-uid="${gear.uid}" title="用真实战斗引擎静默跑 6 场对比当前装备的 DPS 与胜率（0 消耗）">⚔ 6场实战试算</button>
          </div>
        </div>
      `;
    }

    body.innerHTML = `
      <div class="craft-hero-card rarity-bar-${gear.rarity || 'common'} ${uq ? 'relic-card' : ''}">
        <div class="card-head">
          <span class="card-title xi-row">${Icons.itemBadge(tpl, gear.rarity, 'md')}<span style="min-width:0">${isEquipped ? '<span class="tag jade" style="font-size:0.714rem">已佩戴</span> ' : ''}${state.heirloomUid === gear.uid ? '<span class="tag gold" style="font-size:0.714rem">本命</span> ' : ''}${gear.locked ? Icons.svg('lock', 12, 'xi-inline', 'var(--accent)') : ''}${raritySpan(Engine.getGearDisplayName(gear), gear.rarity)}${gear.isHeirloom ? ` <span class="muted" style="font-size:0.714rem">(解封${Math.round(Engine.getHeirloomScale(gear, state.player.realmIndex) * 100)}%)</span>` : ''} ${uq ? '<span class="tag" style="color:var(--rarity-relic);border-color:var(--rarity-relic)">异宝</span>' : ''}</span></span>
          <span class="xi-row" style="gap:6px">${renderSpiritBadge(gear)}<span class="muted" style="font-size:0.821rem">评 ${Engine.getGearScore(gear)}</span></span>
        </div>
        <div class="muted" style="font-size:0.786rem">${EQUIP_SLOTS[tpl.slot]}${gs ? ` · <span style="color:${gs.color}">[${esc(gs.name)}]</span>` : ''} · 前缀 ${sc.pre}/${sc.maxPre} · 后缀 ${sc.suf}/${sc.maxSuf} · 基础：${formatBonus(tpl.stats, 1)}</div>
        ${!isTmp ? `
          <div class="bar-group">
            <div class="bar-meta"><span style="font-size:0.75rem">器韵潜能（已祭炼 ${gear.craftCount || 0} 次）</span><span style="font-size:0.75rem">${pot} / ${maxPot}</span></div>
            <div class="bar-track"><div class="bar-fill ${pot <= 8 ? 'bar-hp' : 'bar-exp'}" style="width:${potPct}%"></div></div>
          </div>
        ` : ''}
        ${uq ? `<div class="unique-line">★${esc(uq.name)}：${esc(uq.desc)}</div>` : ''}
        ${renderAffixTags(gear, coreSet, { interactive: true })}
        <div class="muted" style="font-size:0.75rem">${isTmp ? '⚡ 此器已完成兵解淬火定型，词条与品质已永久封印。' : '提示：点击上方任意非天成词条即可【锁定/解锁】（每件限手动锁 1 条，◈天成灵纹天然永固不占锁位）。'}</div>
      </div>

      ${compareHtml}

      <div class="section-label">祭炼通货台</div>
      <div class="craft-ops-grid">
        <button class="craft-op-btn" data-action="reforge-gear" data-uid="${gear.uid}" data-mode="all" ${isTmp || pot < costs.potAll || state.player.stones < costs.all ? 'disabled' : ''}>
          <span class="craft-op-title"><span>重铸全部</span><span class="tag gold">${costs.all} 石</span></span>
          <span class="craft-op-sub">耗 ${costs.potAll} 器韵 · 重随全部未锁前后缀</span>
        </button>
        <button class="craft-op-btn" data-action="reforge-gear" data-uid="${gear.uid}" data-mode="prefix" ${isTmp || pot < costs.potHalf || state.player.stones < costs.half ? 'disabled' : ''}>
          <span class="craft-op-title"><span>单洗前缀</span><span class="tag">${costs.half} 石</span></span>
          <span class="craft-op-sub">耗 ${costs.potHalf} 器韵 · 保留后缀，只洗前缀</span>
        </button>
        <button class="craft-op-btn" data-action="reforge-gear" data-uid="${gear.uid}" data-mode="suffix" ${isTmp || pot < costs.potHalf || state.player.stones < costs.half ? 'disabled' : ''}>
          <span class="craft-op-title"><span>单洗后缀</span><span class="tag">${costs.half} 石</span></span>
          <span class="craft-op-sub">耗 ${costs.potHalf} 器韵 · 保留前缀，只洗后缀</span>
        </button>
        ${sc.hasOpenSlot ? `
          <button class="craft-op-btn is-jade" data-action="augment-gear" data-uid="${gear.uid}" ${isTmp || pot < costs.potAug || state.player.stones < costs.augment ? 'disabled' : ''}>
            <span class="craft-op-title"><span style="color:var(--jade)">+ 增幅词条</span><span class="tag jade">${costs.augment} 石</span></span>
            <span class="craft-op-sub">耗 ${costs.potAug} 器韵 · 填充一条空余词条槽</span>
          </button>
        ` : ''}
        <button class="craft-op-btn is-blue" data-action="divine-gear" data-uid="${gear.uid}" ${isTmp || !(gear.affixes && gear.affixes.length) || pot < costs.potDiv || divineCount <= 0 ? 'disabled' : ''}>
          <span class="craft-op-title"><span style="color:var(--blue)">造化祝福</span><span class="tag">1 造化玉</span></span>
          <span class="craft-op-sub">耗 ${costs.potDiv} 器韵 · 保种类重随数值与T阶</span>
        </button>
        ${upCfg ? `
          <button class="craft-op-btn" data-action="upgrade-gear" data-uid="${gear.uid}" ${canUp ? '' : 'disabled'}>
            <span class="craft-op-title"><span>法器升阶</span><span class="tag">${upCfg.stones} 石</span></span>
            <span class="craft-op-sub">需 ${esc(upMatName)} ${upMatHave}/${upCfg.matQty} · 升阶并回补 +12 器韵</span>
          </button>
        ` : ''}
        ${!isTmp ? `
          <button class="craft-op-btn is-temper" data-action="temper-gear" data-uid="${gear.uid}" ${state.player.stones < costs.temper ? 'disabled' : ''}>
            <span class="craft-op-title"><span style="color:#f09c67">⚡ 兵解淬火</span><span class="tag">${costs.temper} 石</span></span>
            <span class="craft-op-sub">限 1 次不耗器韵 · 30%大吉 / 30%吉 / 22%平 / 18%凶定型</span>
          </button>
        ` : ''}
      </div>

      <div class="craft-util-row">
        <div class="btn-row" style="gap:6px">
          <button class="btn btn-sm" data-action="set-heirloom" data-uid="${gear.uid}" title="绑定为本命器，飞升轮回时带入下世">${state.heirloomUid === gear.uid ? '★已设本命' : '设为本命器'}</button>
          <button class="btn btn-sm" data-action="lock-gear" data-uid="${gear.uid}">${gear.locked ? '解锁装备' : '锁定装备'}</button>
          <button class="btn btn-sm" data-action="send-to-fuse" data-uid="${gear.uid}" ${canFuse ? '' : 'disabled'} title="${canFuse ? '将此装备作为主胚 A 带入器炉融合' : '需未佩戴、未锁定、未淬火的非异宝装备方可融合'}">去器炉融合</button>
          ${!isEquipped ? `<button class="btn btn-sm" data-action="sell-gear" data-uid="${gear.uid}" ${gear.locked ? 'disabled' : ''}>售出 (+${tpl.sell})</button>` : ''}
        </div>
        <button class="btn-link" data-action="toggle-craft-help">${XT.UI.showCraftHelp ? '收起说明▴' : '? 器韵与天成说明▾'}</button>
      </div>
      ${XT.UI.showCraftHelp ? `
        <div class="craft-help-box">
          · <strong>器韵</strong>：每件装备天生携带有限器韵，重铸/增幅/祝福均消耗器韵且灵石成本递增，避免单件无限洗到底。<br/>
          · <strong>✦器灵共鸣</strong>：祭炼时有 12%+ 几率触发共鸣，本次免耗器韵并保底出 T1 词条。<br/>
          · <strong>◈天成灵纹</strong>：野外/首领掉落有几率天生永固 1 条词条，重铸不消且不占手动锁位，可与手动锁形成双锁。<br/>
          · <strong>⚡兵解淬火</strong>：每件仅限 1 次，不耗器韵引天雷定型（30% 凝天劫铭文或升 T0，30% 全词条 +12%，22% 无变化，18% 一条词条 -25%）。
        </div>
      ` : ''}
    `;
    modal.classList.remove('hidden');
  };

  XT.UI.renderHud = function (state) {
    XT.UI.renderTop(state);
    XT.UI.renderPlayer(state);
    XT.UI.renderLogs(state, false);
  };

  XT.UI.renderAll = function (state) {
    document.documentElement.setAttribute('data-theme', state.settings.theme || 'dark');
    XT.UI.renderTop(state);
    XT.UI.renderPlayer(state);
    XT.UI.renderStage(state);
    XT.UI.renderLogs(state, true);
    XT.UI.renderTab(state);
    XT.UI.renderCgModal(state);
    if (XT.UI.craftModalUid) XT.UI.renderCraftModal(state);
  };
})(typeof window !== 'undefined' ? window : globalThis);
