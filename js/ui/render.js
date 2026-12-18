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

  function renderAffixTags(gear) {
    const affixes = (gear && gear.affixes) || [];
    if (affixes.length === 0) return '';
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
          rangeHtml = isOvertier ? `<span class="affix-range">(超阶!)</span>` : `<span class="affix-range">(${minS}~${maxS})</span>`;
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
      tipLines.push('点击锁定/解锁（重铸时保留，每件限锁 1 条）');
      const cls = `affix-tag clickable ${isPre ? 'pre' : 'suf'} ${isOvertier ? 'tier-0' : tier === 1 ? 'tier-1' : ''} ${isPerfect ? 'perfect' : ''} ${isLocked ? 'locked' : ''}`;
      return `<span class="${cls}" data-action="lock-affix" data-uid="${esc(gear.uid)}" data-affix="${esc(af.id)}" title="${esc(tipLines.join('\n'))}">${isLocked ? Icons.svg('lock', 10, 'xi-inline') : ''}[${isPre ? '前' : '后'}·T${tier}] ${esc(formatStatPair(af.stat, af.value))}${rangeHtml}${isPerfect ? '★' : ''}</span>`;
    }).join('')}</div>`;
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
  XT.UI.bagSubTab = 'gear';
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
    if (bgmBtn) {
      const on = state.settings.bgmEnabled !== false;
      const trName = Engine.Audio ? Engine.Audio.getTrackName() : '';
      bgmBtn.textContent = on ? '乐：开' : '乐：关';
      bgmBtn.title = on ? `当前乐曲：《${trName}》（点击静音）` : '点击开启古风背景音乐';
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
              <button class="btn btn-sm btn-primary" data-action="challenge-guardian" data-zone="${breakGateZone.id}" ${p.realmIndex < breakGateZone.reqRealm ? 'disabled' : ''} style="flex-shrink:0">叩关</button>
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
                ${buffs.map((x) => `<button type="button" class="tag boon-chip is-buff" style="color:${x.def.color};border-color:${x.def.color}" data-action="show-tip" data-tip="【灵佑·${esc(x.def.name)}（余${x.charges}场）】${esc(x.def.desc)}" title="【灵佑·${esc(x.def.name)}（余${x.charges}场）】${esc(x.def.desc)}">✦${esc(x.def.name)}·${x.charges}</button>`).join('')}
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
    if (dot) {
      dot.classList.toggle('hidden', !Boolean(state.activeEvent || state.activeDungeon || state.activeExpedition || state.offlineReport));
    }

    // 中栏快捷主线/历练条（方便手机端无需反复切换“功能”页即可直接历练或推进主线）
    if (!state.activeEvent && !state.activeDungeon && !state.activeExpedition) {
      const nextQ = (Data.MAIN_QUESTS || []).find((q) => !state.flags[q.doneFlag]);
      const p = state.player;
      const canExpNow = p.energy >= zone.energyCost;
      const qReady = nextQ && (p.realmIndex || 0) >= (nextQ.minRealm || 0) &&
        (!Array.isArray(nextQ.zones) || nextQ.zones.some((zid) => Engine.isZoneCleared(state, zid)));
      blocks.push(`
        <div class="quick-bar">
          <div class="quick-bar-info">
            ${nextQ
              ? `<span class="quick-bar-kicker">主线 ${Data.MAIN_QUESTS.filter((q) => state.flags[q.doneFlag]).length + 1}/${Data.MAIN_QUESTS.length}</span><span class="quick-bar-title">${esc(nextQ.title)}</span>`
              : `<span class="quick-bar-kicker" style="color:var(--jade)">主线已完结</span><span class="quick-bar-title">当前：${esc(zone.name)}</span>`}
          </div>
          <div class="btn-row" style="gap:6px;flex-shrink:0">
            ${qReady ? `<button class="btn btn-sm btn-primary" data-action="quest-go">推进主线</button>` : ''}
            <button class="btn btn-sm ${qReady ? '' : 'btn-primary'}" data-action="explore" ${canExpNow ? '' : 'disabled'}>历练(${zone.energyCost}精)</button>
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
        const exp = state.activeExpedition;
        const expBarHtml = exp ? (() => {
          const ez = Data.getZone(exp.zoneId || state.idle.zoneId);
          const dots = [];
          for (let i = 1; i <= exp.totalSteps; i++) {
            const cls = i < exp.step ? 'done' : i === exp.step ? 'cur' : '';
            dots.push(`<span class="exp-dot ${cls}">${i < exp.step ? '✓' : i}</span>`);
            if (i < exp.totalSteps) dots.push(`<span class="exp-line ${i < exp.step ? 'done' : ''}"></span>`);
          }
          return `
            <div class="exp-header">
              <span class="exp-meta">${esc(ez.name)} · 连环历练 ${exp.step}/${exp.totalSteps}</span>
              <div class="exp-steps">${dots.join('')}</div>
            </div>
          `;
        })() : '';
        const mqIdx = ev.isMain ? (Data.MAIN_QUESTS || []).findIndex((q) => q.eventId === ev.id) : -1;
        blocks.push(`
          <div class="stage-card ${ev.isMain ? 'main-quest' : ''}">
            ${expBarHtml}
            <div class="stage-kicker">${ev.isMain ? `主线剧情 · 第 ${mqIdx >= 0 ? mqIdx + 1 : ''} 幕 · 《青云秘卷》` : ev.isProcedural ? '江湖见闻 · 历练事件' : '外出历练 · 奇遇见闻'}</div>
            <h3 class="stage-title">${esc(ev.title)}</h3>
            <p class="stage-text">${esc(ev.text)}</p>
            <div class="choice-list">
              ${ev.choices.map((ch, idx) => {
                let disabled = false;
                let extra = '';
                if (ch.cost) {
                  if (ch.cost.stones && p.stones < ch.cost.stones) disabled = true;
                  if (ch.cost.energy && p.energy < ch.cost.energy) disabled = true;
                }
                if (ch.check) {
                  const prob = Math.round(Utils.clamp(ch.check.base + ((c[ch.check.stat] || 10) - 10) * ch.check.perPoint, 0.15, 0.95) * 100);
                  extra = `（当前约 ${prob}% 成功）`;
                }
                return `
                  <button class="choice-btn" data-action="event-choice" data-index="${idx}" ${disabled ? 'disabled' : ''}>
                    <span class="choice-label">${esc(ch.label)}</span>
                    ${ch.desc || extra ? `<span class="choice-desc">${esc(ch.desc || '')}${extra}</span>` : ''}
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        `);
      }
    }

    if (!state.activeEvent && state.activeExpedition) {
      const exp = state.activeExpedition;
      const ez = Data.getZone(exp.zoneId || state.idle.zoneId);
      const cost = ez.energyCost || 10;
      const isDone = exp.phase === 'done';
      const ls = exp.lastSummary || {};
      const canNext = state.player.energy >= cost;
      const energyPillCnt = Engine.getItemCount(state, 'pill_energy');
      const dots = [];
      for (let i = 1; i <= exp.totalSteps; i++) {
        const cls = i <= exp.step ? 'done' : '';
        dots.push(`<span class="exp-dot ${cls}">${i <= exp.step ? '✓' : i}</span>`);
        if (i < exp.totalSteps) dots.push(`<span class="exp-line ${i < exp.step ? 'done' : ''}"></span>`);
      }
      blocks.push(`
        <div class="stage-card ${isDone ? 'main-quest' : 'expedition'}">
          <div class="exp-header">
            <span class="exp-meta">${esc(ez.name)} · 连环历练 ${isDone ? '圆满' : `${exp.step}/${exp.totalSteps}`}</span>
            <div class="exp-steps">${dots.join('')}</div>
          </div>
          <div class="stage-kicker">${isDone ? '远行圆满 · 本程结算' : '本幕结语 · 选择继续或收队'}</div>
          ${ls.title ? `<h3 class="stage-title">${esc(ls.title)}</h3>` : ''}
          ${ls.log ? `<p class="stage-text">${esc(ls.log)}</p>` : ''}
          ${ls.battleSummary ? `<div class="muted" style="font-size:0.857rem;margin-bottom:6px;color:${ls.battleWin ? 'var(--jade)' : 'var(--crimson)'}">${ls.battleWin ? '⚔ 胜出：' : '⚔ 受挫：'}${esc(ls.battleSummary)}</div>` : ''}
          ${Array.isArray(ls.extras) && ls.extras.length ? `
            <div class="synergy-row" style="margin-bottom:8px">
              ${ls.extras.map((t) => `<span class="tag ${/道痕|灵佑/.test(t) ? 'gold' : 'jade'}">${esc(t)}</span>`).join('')}
            </div>
          ` : ''}
          ${isDone && exp.completionBonus && Array.isArray(exp.completionBonus.extras) ? `
            <div class="exp-bonus-box">
              <div class="exp-bonus-title">✦ 远行圆满额外奖励</div>
              <div class="synergy-row">
                ${exp.completionBonus.extras.map((t) => `<span class="tag gold">${esc(t)}</span>`).join('')}
              </div>
            </div>
          ` : ''}
          <div class="btn-row" style="margin-top:8px;flex-wrap:wrap">
            ${!isDone ? `
              <button class="btn btn-primary" data-action="expedition-next" ${canNext ? '' : 'disabled'}>
                ${canNext ? `继续前行（第 ${exp.step + 1}/${exp.totalSteps} 幕 · 耗 ${cost} 精）` : `精力不足（需 ${cost}，余 ${Math.floor(state.player.energy)}）`}
              </button>
              ${!canNext && energyPillCnt > 0 ? `<button class="btn btn-jade" data-action="expedition-use-energy">饮用回神露（余 ${energyPillCnt}）</button>` : ''}
              <button class="btn btn-ghost" data-action="expedition-end">收队返程</button>
            ` : `
              <button class="btn btn-primary" data-action="explore" ${canNext ? '' : 'disabled'}>
                ${canNext ? `再来一程（耗 ${cost} 精）` : '精力不足'}
              </button>
              ${!canNext && energyPillCnt > 0 ? `<button class="btn btn-jade" data-action="expedition-use-energy">饮用回神露（余 ${energyPillCnt}）</button>` : ''}
              <button class="btn btn-jade" data-action="expedition-resume-idle">结束并恢复托管</button>
              <button class="btn btn-ghost" data-action="expedition-end">收队</button>
            `}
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
          <img class="zone-thumb" style="height:108px;margin-bottom:4px" src="assets/img/${esc(dg.id)}.jpg" alt="${esc(dg.name)}" onerror="this.style.display='none'" />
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
        <label class="inline-check" style="font-size:0.821rem" title="默认开启：当前区域收益开始下降（<100%）时自动切往下一级（未开荒将静默尝试叩关）；连败3次自动退回上一已开荒区；手动切回前一级时自动关闭，直到重新勾选。">
          <input type="checkbox" data-action="toggle-auto-zone" ${state.settings.autoSwitchZone !== false ? 'checked' : ''} />
          收益开始下降时自动切换下一级区域
        </label>
        ${state.settings.autoSwitchZone === false ? '<span class="tag" style="font-size:0.714rem;color:var(--accent);border-color:var(--border-accent)">已手动锁定</span>' : '<span class="muted" style="font-size:0.75rem">含自动叩关</span>'}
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
            const locked = curRealm < z.reqRealm;
            const cleared = Engine.isZoneCleared(state, z.id);
            const active = z.id === curZoneId;
            const zEff = Engine.getZoneEfficiency(curRealm, z, Engine.hasAtlas && Engine.hasAtlas(state, 'at_decay'));
            const enemyNames = z.enemies.map((id) => Data.ENEMIES[id].name).join('、');
            const guard = !cleared && !locked ? Engine.buildZoneGuardian(z) : null;
            return `
              <div class="card ${active ? 'active' : ''}" style="${locked ? 'opacity:0.72' : ''}">
                ${!locked ? zoneImgTag(z, 'zone-thumb') : ''}
                <div class="card-head">
                  <span class="card-title">${esc(z.name)} <span class="muted" style="font-weight:400;font-size:0.786rem">${esc(z.realmTag || '')}</span>${!locked && cleared && z.id !== 'zone_qingyun' ? ' <span class="tag jade" style="font-size:0.714rem">已开荒</span>' : ''}</span>
                  <span class="tag ${zEff < 1 ? '' : active ? 'gold' : ''}" ${zEff < 1 ? 'style="color:var(--crimson);border-color:var(--crimson)"' : ''}>${zEff < 1 ? `收益 ${Math.round(zEff * 100)}%` : esc(zoneBonusText(z))}</span>
                </div>
                ${!locked ? `<p class="card-desc">${esc(z.desc)}</p><div class="muted">常见敌手：${esc(enemyNames)}${zEff < 1 ? ' · <span style="color:var(--crimson)">境界过高（手动奇遇不受衰减）</span>' : ''}</div>` : ''}
                ${!locked && Data.getZoneLoot ? (() => {
                  const zl = Data.getZoneLoot(z.id);
                  if (!zl) return '';
                  const rareNames = (zl.rareDrops || []).slice(0, 4).map((r) => Data.ITEMS[r.id] && Data.ITEMS[r.id].name).filter(Boolean).join('、');
                  return `<div class="zone-loot-box"><span><strong>装备产出：</strong>${esc(zl.specialty)}</span><span><strong>词条倾向：</strong>${esc(zl.affixLabel)}（约 ${Math.round((zl.equipChance || 0.35) * 100)}% 掉装）</span>${rareNames ? `<span><strong>低概率惊喜：</strong>${esc(rareNames)}</span>` : ''}</div>`;
                })() : ''}
                ${guard ? `<div class="muted" style="font-size:0.786rem;color:var(--accent)">镇守试炼：${esc(guard.name)}（血 ${Utils.formatNum(guard.hp)} · 攻 ${guard.atk} · 防 ${guard.def}，失败不扣血）${renderTraitTags(guard.traits)}</div>` : ''}
                <div class="card-head" style="margin-top:2px">
                  <span class="muted">${locked ? `需【${esc(Data.getRealm(z.reqRealm).name)}】解锁` : !cleared ? '击败镇守后解锁此地挂机' : `探险耗精力 ${z.energyCost}`}</span>
                  ${active
                    ? '<button class="btn btn-sm" disabled>当前所在</button>'
                    : locked
                      ? '<button class="btn btn-sm" disabled>境界不足</button>'
                      : !cleared
                        ? `<button class="btn btn-sm btn-primary" data-action="challenge-guardian" data-zone="${z.id}">叩关试炼</button>`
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
    const activeExp = state.activeExpedition;
    const canExplore = !busy && !activeExp && state.player.energy >= zone.energyCost;
    const twFloor = (state.tower && state.tower.floor) || 1;
    const twBossTraits = twFloor % 10 === 0 && Data.getTowerBossTraits ? Data.getTowerBossTraits(twFloor) : [];

    const doneCount = Data.MAIN_QUESTS.filter((q) => state.flags[q.doneFlag]).length;
    const nextQuest = Data.MAIN_QUESTS.find((q) => !state.flags[q.doneFlag]);
    const actNums = ['一', '二', '三', '四', '五', '六'];
    let qRealmOk = false;
    let qZoneOk = false;
    let qZoneNeedClear = null;
    let qZoneName = '任意区域';
    if (nextQuest) {
      qRealmOk = (state.player.realmIndex || 0) >= (nextQuest.minRealm || 0);
      if (!Array.isArray(nextQuest.zones) || nextQuest.zones.length === 0) {
        qZoneOk = true;
      } else {
        qZoneName = nextQuest.zones.map((zid) => (Data.getZone(zid) ? Data.getZone(zid).name : zid)).join(' / ');
        const clearedMatch = nextQuest.zones.find((zid) => Engine.isZoneCleared(state, zid));
        if (clearedMatch) qZoneOk = true;
        else qZoneNeedClear = Data.getZone(nextQuest.zones[0]);
      }
    }

    return subBar + `
      <div class="section-label">主线篇章 · 《青云秘卷》（${doneCount}/${Data.MAIN_QUESTS.length}）</div>
      <div class="card ${nextQuest ? 'active' : ''}">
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
            <span class="tag gold">必出主线</span>
          </div>
          <p class="card-desc">${esc(nextQuest.hint)}</p>
          <div class="synergy-row" style="margin:4px 0">
            <span class="tag ${qRealmOk ? 'jade' : ''}" style="${qRealmOk ? '' : 'color:var(--crimson);border-color:var(--crimson)'}">${qRealmOk ? '✓ 境界达标' : `需【${esc(Data.getRealm(nextQuest.minRealm).name)}】`}</span>
            <span class="tag ${qZoneOk ? 'jade' : ''}" style="${qZoneOk ? '' : 'color:var(--accent);border-color:var(--border-accent)'}">${qZoneOk ? `✓ ${esc(qZoneName)}可前往` : `需先叩关【${esc(qZoneNeedClear ? qZoneNeedClear.name : qZoneName)}】`}</span>
            ${nextQuest.rewardHint ? `<span class="tag">赏：${esc(nextQuest.rewardHint)}</span>` : ''}
          </div>
          <div class="btn-row" style="margin-top:4px">
            <button class="btn btn-sm btn-primary" data-action="quest-go" ${busy || !qRealmOk ? 'disabled' : ''}>
              ${!qRealmOk ? `待突破至${esc(Data.getRealm(nextQuest.minRealm).name)}` : !qZoneOk ? `前往叩关【${esc(qZoneNeedClear ? qZoneNeedClear.name : '')}】` : '前往并推进主线'}
            </button>
          </div>
        ` : `
          <div class="card-head" style="margin-top:6px">
            <span class="card-title" style="color:var(--jade)">秘卷圆满 · 仙门初启</span>
            <span class="tag jade">已完结</span>
          </div>
          <p class="card-desc">当前全部六幕主线已圆满完成！你可继续探索支线奇遇、收集本世道痕与打磨流派 Build。</p>
        `}
        <details class="mq-details">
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

      <div class="section-label">连环历练（4 幕远行）</div>
      <div class="card active">
        <div class="card-head">
          <span class="card-title">游历 · ${esc(zone.name)}</span>
          <span class="tag jade">每幕耗精力 ${zone.energyCost}</span>
        </div>
        <p class="card-desc">一次出发连续游历 4 幕（在【游历】页内原地连续推进，无需反复切换）。【奇遇灵佑】与永久【本世道痕】<strong>仅通过历练事件触发</strong>；走完 4 幕必得未习得功法/符文 + 本区装备 + 道痕/灵佑！</p>
        <div class="btn-row">
          ${activeExp ? `
            <button class="btn btn-primary" data-action="expedition-focus">
              继续当前历练（${activeExp.step}/${activeExp.totalSteps}）
            </button>
          ` : `
            <button class="btn btn-primary" data-action="explore" ${canExplore ? '' : 'disabled'}>
              ${busy ? '请先处理当前事件' : !canExplore ? '精力不足' : idling ? '暂停托管并出发历练' : '立即出发历练（4幕）'}
            </button>
          `}
        </div>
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
        const locked = state.player.realmIndex < dg.reqRealm;
        const canEnter = !idling && !busy && !locked && state.player.energy >= dg.energyCost;
        const bTraits = (Data.DUNGEON_BOSS_TRAITS && dg.bossId && Data.DUNGEON_BOSS_TRAITS[dg.bossId]) || [];
        return `
          <div class="card">
            <img class="zone-thumb" src="assets/img/${esc(dg.id)}.jpg" alt="${esc(dg.name)}" onerror="this.style.display='none'" />
            <div class="card-head">
              <span class="card-title">${esc(dg.name)} ${renderTraitTags(bTraits)}</span>
              <span class="tag">${dg.floors} 层 · 精力 ${dg.energyCost}</span>
            </div>
            <p class="card-desc">${esc(dg.desc)}</p>
            <div class="muted">${esc(dg.recLabel)} · 通关必得修为 +${dg.clearBonus.exp}、灵石 +${dg.clearBonus.stones}</div>
            ${Data.getDungeonRewardPool ? (() => {
              const dp = Data.getDungeonRewardPool(dg.id);
              return dp ? `<div class="dg-pool-line"><strong>功法/符文：</strong>${esc(dp.label)}（通关必得 1 件，≥2 词缀双掉；优先未习得）</div>` : '';
            })() : ''}
            <div class="card-head" style="margin-top:2px">
              <span class="muted">${locked ? `需【${esc(Data.getRealm(dg.reqRealm).name)}】` : '可随时撤退保底'}</span>
              <div class="btn-row">
                ${state.flags && state.flags[`cleared_${dg.id}`] ? `
                  <button class="btn btn-sm" data-action="sweep-dungeon" data-dungeon="${dg.id}" ${canEnter ? '' : 'disabled'} title="消耗同等精力快速扫荡（0词缀 · 85% 收益）">扫荡(0词缀)</button>
                ` : ''}
                <button class="btn btn-sm btn-jade" data-action="enter-dungeon" data-dungeon="${dg.id}" ${canEnter ? '' : 'disabled'}>
                  ${locked ? '未解锁' : idling ? '需先关闭托管' : busy ? '进行中' : '踏入秘境'}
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
                ${unlocked.map((aid) => {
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

      <div class="section-label">已习得功法（${ownedIds.length}/${Data.SKILL_LIST.length}）</div>
      <div class="btn-row">
        <button class="chip ${XT.UI.skillFilter === 'all' ? 'active' : ''}" data-action="skill-filter" data-slot="all">全部</button>
        ${Object.keys(SKILL_SLOTS).map((s) => `<button class="chip ${XT.UI.skillFilter === s ? 'active' : ''}" data-action="skill-filter" data-slot="${s}">${SKILL_SLOTS[s]}</button>`).join('')}
      </div>
      ${ownedIds.filter((id) => XT.UI.skillFilter === 'all' || Data.SKILLS[id].slot === XT.UI.skillFilter).map((id) => {
        const sk = Data.SKILLS[id];
        const lv = state.skills.owned[id];
        const isEq = state.skills.equipped[sk.slot] === id;
        const isMax = lv >= sk.maxLevel;
        const cost = Engine.Actions.getSkillUpgradeCost(state, sk, lv);
        const canUpgrade = !isMax && state.player.exp >= cost.exp && (state.player.insight || 0) >= cost.insight;
        const actSk = sk.unlocksActive ? Data.ACTIVE_SKILLS[sk.unlocksActive] : null;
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
            </div>
          </div>
        `;
      }).join('')}
    `;
  }

  function renderBagTab(state) {
    const sub = XT.UI.bagSubTab || 'gear';
    const subBar = `
      <div class="btn-row">
        <button class="chip ${sub === 'gear' ? 'active' : ''}" data-action="bag-subtab" data-sub="gear">${Icons.svg('bag', 12, 'xi-inline')}装备与物品</button>
        <button class="chip ${sub === 'fuse' ? 'active' : ''}" data-action="bag-subtab" data-sub="fuse">${Icons.svg('anvil', 12, 'xi-inline')}器炉融合</button>
        <button class="chip ${sub === 'alchemy' ? 'active' : ''}" data-action="bag-subtab" data-sub="alchemy">${Icons.svg('censer', 12, 'xi-inline')}丹炉炼丹</button>
        <button class="chip ${sub === 'estate' ? 'active' : ''}" data-action="bag-subtab" data-sub="estate">${Icons.svg('array', 12, 'xi-inline')}洞府基建</button>
      </div>
    `;
    if (sub === 'fuse') {
      const eqSet = new Set(Object.values(state.equipment || {}).filter(Boolean));
      const pool = (state.gearBag || []).filter((g) => !eqSet.has(g.uid) && !g.locked && Data.ITEMS[g.templateId] && !Data.ITEMS[g.templateId].uniqueEffect);
      const selA = pool.some((g) => g.uid === XT.UI.fuseA) ? XT.UI.fuseA : (pool[0] ? pool[0].uid : '');
      const gA = pool.find((g) => g.uid === selA) || null;
      const slotA = gA ? Data.ITEMS[gA.templateId].slot : null;
      const poolB = gA ? pool.filter((g) => g.uid !== gA.uid && Data.ITEMS[g.templateId].slot === slotA) : [];
      const selB = poolB.some((g) => g.uid === XT.UI.fuseB) ? XT.UI.fuseB : (poolB[0] ? poolB[0].uid : '');
      const gB = poolB.find((g) => g.uid === selB) || null;
      const costMap = { common: 100, spirit: 240, mystic: 560, earth: 1200 };
      const fCost = gA ? (costMap[gA.rarity] || 240) : 0;
      const labelG = (g) => {
        const lock = g.lockedAffixId ? (g.affixes || []).find((a) => a.id === g.lockedAffixId) : null;
        return `[${EQUIP_SLOTS[Data.ITEMS[g.templateId].slot]}] ${Engine.getGearDisplayName(g)}${lock ? ` (锁:${formatStatPair(lock.stat, lock.value)})` : ''}`;
      };
      return subBar + `
        <div class="card active">
          <div class="card-title">器炉融合（Recombinator 轻量版）</div>
          <div class="muted" style="font-size:0.786rem">将两件<strong>未佩戴、未锁定、同部位</strong>的非异宝装备融合：保留<strong>主胚 A</strong> 的基底与品质，消耗<strong>副胚 B</strong>。两件装备各自<strong>点击锁定的 1 条词条</strong>将优先共同继承！</div>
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

    const equippedSet = new Set(Object.values(state.equipment).filter(Boolean));
    const disc = Engine.getReforgeDiscount(state);
    const bf = XT.UI.bagFilter || 'all';
    const allUnequipped = (state.gearBag || []).filter((g) => !equippedSet.has(g.uid) && Data.ITEMS[g.templateId]);
    const unequippedGear = allUnequipped
      .filter((g) => bf === 'all' || Data.ITEMS[g.templateId].slot === bf)
      .sort((a, b) => Engine.getGearScore(b) - Engine.getGearScore(a));

    const order = { support: 1, book: 2, consumable: 3, gift: 4, material: 5 };
    const inv = state.inventory.slice().sort((a, b) => {
      const ia = Data.ITEMS[a.id];
      const ib = Data.ITEMS[b.id];
      return (order[ia.type] || 9) - (order[ib.type] || 9);
    });

    const divineCount = Engine.getItemCount(state, 'mat_divine_jade');
    return subBar + `
      <div class="muted" style="font-size:0.786rem">点击词条可【锁1条】防重铸；【祝福】消耗造化玉（现有 <strong style="color:var(--blue)">${divineCount}</strong>）保留词条种类并重随数值与T阶。</div>
      <div class="section-label">
        <span>已佩戴装备</span>
        ${disc > 0 ? `<span class="tag jade">铁山重铸 -${Math.round(disc * 100)}%</span>` : ''}
      </div>
      ${state.computed && state.computed.activeSets && state.computed.activeSets.length ? `
        <div class="btn-row" style="margin-bottom:2px">
          ${state.computed.activeSets.map((as) => {
            const def = Data.GEAR_SETS.find((x) => x.id === as.id);
            const tip = def ? `2件：${formatBonus(def.bonuses[2], 1)}\n4件：${formatBonus(def.bonuses[4], 1)}` : '';
            const activeCls = as.count >= 2 ? `style="color:${as.color};border-color:${as.color}"` : '';
            return `<span class="tag" ${activeCls} title="${esc(tip)}">❖ ${esc(as.name)} ${as.count}/4</span>`;
          }).join('')}
        </div>
      ` : ''}
      <div class="equip-grid">
        ${Object.keys(EQUIP_SLOTS).map((slot) => {
          const uid = state.equipment[slot];
          const gear = uid ? Engine.getGear(state, uid) : null;
          const tpl = gear ? Data.ITEMS[gear.templateId] : null;
          const costs = gear ? Engine.getCraftCosts(state, gear.rarity) : null;
          const sc = gear ? Engine.getGearSlotCounts(gear) : null;
          const upCfg = gear && Data.UPGRADE_GEAR_COST ? Data.UPGRADE_GEAR_COST[gear.rarity] : null;
          const canUp = upCfg && state.player.stones >= upCfg.stones && Engine.getItemCount(state, upCfg.matId) >= upCfg.matQty;
          const uq = tpl && tpl.uniqueEffect ? Data.UNIQUE_EFFECTS[tpl.uniqueEffect] : null;
          return `
            <div class="equip-slot ${gear ? 'filled' : ''} ${uq ? 'relic-card' : ''}">
              <div class="mini-line">
                <span class="slot-name xi-row">${Icons.slotIcon(slot, 12)}${EQUIP_SLOTS[slot]}${sc ? ` · 前${sc.pre}/${sc.maxPre} 后${sc.suf}/${sc.maxSuf}` : ''}</span>
                ${gear ? `<span class="muted" style="font-size:0.786rem">评 ${Engine.getGearScore(gear)}</span>` : ''}
              </div>
              ${gear && tpl ? `
                <div class="xi-row" style="font-weight:600;font-size:0.857rem">${Icons.itemBadge(tpl, gear.rarity, 'md')}<span style="min-width:0">${state.heirloomUid === gear.uid ? '<span class="tag gold" style="font-size:0.714rem">本命</span> ' : ''}${raritySpan(Engine.getGearDisplayName(gear), gear.rarity)}${gear.isHeirloom ? ` <span class="muted" style="font-size:0.714rem">(解封${Math.round(Engine.getHeirloomScale(gear, state.player.realmIndex) * 100)}%)</span>` : ''}</span></div>
                <div class="muted" style="font-size:0.786rem">${(() => { const gs = Data.getItemGearSet && Data.getItemGearSet(gear.templateId); return gs ? `<span style="color:${gs.color}">[${esc(gs.name.replace('套', ''))}]</span> · ` : ''; })()}${formatBonus(tpl.stats, 1)}</div>
                ${uq ? `<div class="unique-line">★${esc(uq.name)}：${esc(uq.desc)}</div>` : ''}
                ${renderAffixTags(gear)}
                <div class="btn-row" style="margin-top:4px;gap:4px">
                  <button class="btn-link" data-action="reforge-gear" data-uid="${gear.uid}" data-mode="all" title="重铸全部前后缀" ${state.player.stones < costs.all ? 'disabled' : ''}>重铸(${costs.all})</button>
                  <button class="btn-link" data-action="reforge-gear" data-uid="${gear.uid}" data-mode="prefix" title="保留后缀，只洗前缀" ${state.player.stones < costs.half ? 'disabled' : ''}>洗前(${costs.half})</button>
                  <button class="btn-link" data-action="reforge-gear" data-uid="${gear.uid}" data-mode="suffix" title="保留前缀，只洗后缀" ${state.player.stones < costs.half ? 'disabled' : ''}>洗后(${costs.half})</button>
                  ${sc.hasOpenSlot ? `<button class="btn-link" style="color:var(--jade)" data-action="augment-gear" data-uid="${gear.uid}" title="填充一个空余前后缀槽位" ${state.player.stones < costs.augment ? 'disabled' : ''}>+增幅(${costs.augment})</button>` : ''}
                  ${upCfg ? `<button class="btn-link" data-action="upgrade-gear" data-uid="${gear.uid}" ${canUp ? '' : 'disabled'} title="需 ${upCfg.stones} 灵石 + ${esc(Data.ITEMS[upCfg.matId].name)}×${upCfg.matQty}">升阶</button>` : ''}
                  ${gear.affixes && gear.affixes.length ? `<button class="btn-link" style="color:var(--blue)" data-action="divine-gear" data-uid="${gear.uid}" title="消耗1枚造化玉，保词条种类重随数值与T阶" ${divineCount <= 0 ? 'disabled' : ''}>祝福(1玉)</button>` : ''}
                  <button class="btn-link" data-action="set-heirloom" data-uid="${gear.uid}" title="绑定为本命器，飞升轮回时带入下世">${state.heirloomUid === gear.uid ? '★本命器' : '设本命'}</button>
                  <button class="btn-link" data-action="unequip" data-slot="${slot}">卸下</button>
                </div>
              ` : '<span class="muted">空</span>'}
            </div>
          `;
        }).join('')}
      </div>

      <div class="section-label">
        <span>装备库（${unequippedGear.length}/${allUnequipped.length}）</span>
        <div class="btn-row">
          <button class="btn btn-sm" data-action="sell-rarity" data-rarity="common">卖凡品</button>
          <button class="btn btn-sm" data-action="sell-rarity" data-rarity="spirit">卖灵品</button>
        </div>
      </div>
      <div class="btn-row" style="align-items:center">
        <button class="chip ${bf === 'all' ? 'active' : ''}" data-action="bag-filter" data-slot="all">全部</button>
        ${Object.keys(EQUIP_SLOTS).map((s) => `<button class="chip ${bf === s ? 'active' : ''}" data-action="bag-filter" data-slot="${s}">${Icons.slotIcon(s, 11)} ${EQUIP_SLOTS[s]}</button>`).join('')}
        <label class="inline-check" style="margin-left:auto;font-size:0.786rem">
          <input type="checkbox" data-action="toggle-keep-t1" ${state.settings.keepT1OnSell !== false ? 'checked' : ''} />
          留T0/T1
        </label>
      </div>
      <div class="btn-row" style="align-items:center;font-size:0.786rem;flex-wrap:wrap">
        <span class="muted">自动过滤：</span>
        <label class="inline-check" style="font-size:0.786rem">
          <input type="checkbox" data-action="toggle-auto-sell" data-rarity="common" ${state.settings.autoSellCommon ? 'checked' : ''} />
          卖凡品
        </label>
        <label class="inline-check" style="font-size:0.786rem">
          <input type="checkbox" data-action="toggle-auto-sell" data-rarity="spirit" ${state.settings.autoSellSpirit ? 'checked' : ''} />
          卖灵品
        </label>
        <label class="inline-check" style="font-size:0.786rem">
          <input type="checkbox" data-action="toggle-auto-sell" data-rarity="mystic" ${state.settings.autoSellMystic ? 'checked' : ''} />
          卖玄品
        </label>
      </div>
      ${unequippedGear.length === 0 ? '<div class="muted">当前筛选下暂无备用装备。</div>' : unequippedGear.map((gear) => {
        const tpl = Data.ITEMS[gear.templateId];
        const score = Engine.getGearScore(gear);
        const curUid = state.equipment[tpl.slot];
        const curGear = curUid ? Engine.getGear(state, curUid) : null;
        const diff = curGear ? score - Engine.getGearScore(curGear) : score;
        const diffHtml = diff > 0 ? `<span class="diff-up">↑+${diff}</span>` : diff < 0 ? `<span class="diff-down">↓${diff}</span>` : '<span class="muted">持平</span>';
        const costs = Engine.getCraftCosts(state, gear.rarity);
        const sc = Engine.getGearSlotCounts(gear);
        const upCfg = Data.UPGRADE_GEAR_COST && Data.UPGRADE_GEAR_COST[gear.rarity];
        const canUp = upCfg && state.player.stones >= upCfg.stones && Engine.getItemCount(state, upCfg.matId) >= upCfg.matQty;
        const uq = tpl.uniqueEffect ? Data.UNIQUE_EFFECTS[tpl.uniqueEffect] : null;
        return `
          <div class="card ${uq ? 'relic-card' : ''}">
            <div class="card-head">
              <span class="card-title xi-row">${Icons.itemBadge(tpl, gear.rarity, 'md')}<span style="min-width:0">${state.heirloomUid === gear.uid ? '<span class="tag gold" style="font-size:0.714rem">本命</span> ' : ''}${gear.locked ? `${Icons.svg('lock', 12, 'xi-inline', 'var(--accent)')}` : ''}${raritySpan(Engine.getGearDisplayName(gear), gear.rarity)}${gear.isHeirloom ? ` <span class="muted" style="font-size:0.714rem">(解封${Math.round(Engine.getHeirloomScale(gear, state.player.realmIndex) * 100)}%)</span>` : ''} ${uq ? '<span class="tag" style="color:var(--rarity-relic);border-color:var(--rarity-relic)">异宝</span>' : ''}</span></span>
              <span><span class="muted" style="font-size:0.786rem">评 ${score}</span> ${diffHtml}</span>
            </div>
            <div class="muted" style="font-size:0.786rem">${EQUIP_SLOTS[tpl.slot]}${(() => { const gs = Data.getItemGearSet && Data.getItemGearSet(gear.templateId); return gs ? ` · <span style="color:${gs.color}">[${esc(gs.name.replace('套', ''))}]</span>` : ''; })()} · 前${sc.pre}/${sc.maxPre} 后${sc.suf}/${sc.maxSuf} · 基础：${formatBonus(tpl.stats, 1)}</div>
            ${curGear ? (() => {
              const ns = Engine.getGearStats(gear);
              const os = Engine.getGearStats(curGear);
              const keys = Array.from(new Set([...Object.keys(ns), ...Object.keys(os)]));
              const diffs = keys.map((k) => [k, (ns[k] || 0) - (os[k] || 0)]).filter(([, v]) => Math.abs(v) > 0.0005).slice(0, 6);
              if (!diffs.length) return '';
              return `<div style="font-size:0.75rem;display:flex;flex-wrap:wrap;gap:6px">${diffs.map(([k, v]) => `<span class="${v > 0 ? 'diff-up' : 'diff-down'}">${esc(formatStatPair(k, v))}</span>`).join('')}</div>`;
            })() : ''}
            ${uq ? `<div class="unique-line">★${esc(uq.name)}：${esc(uq.desc)}</div>` : ''}
            ${renderAffixTags(gear)}
            <div class="btn-row" style="margin-top:2px">
              <button class="btn btn-sm btn-primary" data-action="equip-gear" data-uid="${gear.uid}">装备</button>
              <button class="btn btn-sm" data-action="reforge-gear" data-uid="${gear.uid}" data-mode="all" ${state.player.stones < costs.all ? 'disabled' : ''}>重铸(${costs.all})</button>
              <button class="btn btn-sm" data-action="reforge-gear" data-uid="${gear.uid}" data-mode="prefix" ${state.player.stones < costs.half ? 'disabled' : ''}>洗前(${costs.half})</button>
              <button class="btn btn-sm" data-action="reforge-gear" data-uid="${gear.uid}" data-mode="suffix" ${state.player.stones < costs.half ? 'disabled' : ''}>洗后(${costs.half})</button>
              ${sc.hasOpenSlot ? `<button class="btn btn-sm btn-jade" data-action="augment-gear" data-uid="${gear.uid}" ${state.player.stones < costs.augment ? 'disabled' : ''}>+增幅(${costs.augment})</button>` : ''}
              ${upCfg ? `<button class="btn btn-sm" data-action="upgrade-gear" data-uid="${gear.uid}" ${canUp ? '' : 'disabled'} title="需 ${upCfg.stones} 灵石 + ${esc(Data.ITEMS[upCfg.matId].name)}×${upCfg.matQty}">升阶</button>` : ''}
              ${gear.affixes && gear.affixes.length ? `<button class="btn btn-sm" style="color:var(--blue)" data-action="divine-gear" data-uid="${gear.uid}" ${divineCount <= 0 ? 'disabled' : ''}>祝福(1玉)</button>` : ''}
              <button class="btn btn-sm btn-ghost" data-action="set-heirloom" data-uid="${gear.uid}" title="绑定为本命器，飞升轮回时带入下世">${state.heirloomUid === gear.uid ? '★本命' : '设本命'}</button>
              <button class="btn btn-sm btn-ghost" data-action="lock-gear" data-uid="${gear.uid}">${gear.locked ? '解锁' : '锁定'}</button>
              <button class="btn btn-sm" data-action="sell-gear" data-uid="${gear.uid}" ${gear.locked ? 'disabled' : ''}>售 ${tpl.sell}</button>
            </div>
          </div>
        `;
      }).join('')}

      <div class="section-label">
        <span>丹药、秘籍与灵材（${inv.length} 种）</span>
        <button class="btn btn-sm btn-ghost" data-action="sell-dup-books" title="一键出售行囊中已学会的多余功法秘籍与辅助符文">清重复秘籍</button>
      </div>
      ${inv.length === 0 ? '<div class="empty-state">暂无其他物品。</div>' : inv.map((entry) => {
        const it = Data.ITEMS[entry.id];
        const canConsume = it.type === 'consumable' && !(it.effect && it.effect.breakBonus);
        const useLabel = it.type === 'support' ? '炼化解锁' : it.type === 'book' ? '研读' : canConsume ? '服用' : null;
        const isDup = (it.type === 'book' && state.skills.owned[it.skillId]) || (it.type === 'support' && state.skills.unlockedSupports.includes(it.supportId));
        return `
          <div class="card">
            <div class="card-head">
              <span class="card-title xi-row">${Icons.itemBadge(it, it.rarity, 'sm')}${raritySpan(it.name, it.rarity)} <span class="muted">×${entry.count}</span> ${isDup ? '<span class="tag">已拥有</span>' : ''}</span>
              <span class="muted">售 ${it.sell} 灵石</span>
            </div>
            <p class="card-desc">${esc(it.desc)}</p>
            <div class="btn-row">
              ${useLabel ? `<button class="btn btn-sm btn-primary" data-action="use-item" data-item="${it.id}">${useLabel}</button>` : ''}
              ${canConsume && entry.count >= 10 ? `<button class="btn btn-sm" data-action="use-item-batch" data-item="${it.id}" data-qty="10">×10</button>` : ''}
              ${canConsume && entry.count >= 2 ? `<button class="btn btn-sm" data-action="use-item-batch" data-item="${it.id}" data-qty="all">全部服用</button>` : ''}
              <button class="btn btn-sm" data-action="sell-item" data-item="${it.id}" data-qty="1">出售1件</button>
              ${entry.count >= 2 ? `<button class="btn btn-sm btn-ghost" data-action="sell-item" data-item="${it.id}" data-qty="${entry.count}">售全部</button>` : ''}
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
          return `
            <div class="card">
              <div class="card-head">
                <span class="card-title" style="color:var(--accent)">${esc(s.name)}</span>
                <button class="btn btn-sm ${ok ? 'btn-primary' : ''}" data-action="join-sect" data-sect="${s.id}" ${ok ? '' : 'disabled'}>${ok ? '拜入此宗' : '需炼气二层'}</button>
              </div>
              <p class="card-desc">${esc(s.desc)}</p>
              <div class="muted" style="color:var(--jade)">庇佑：${esc(s.perkDesc)}</div>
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
        <div class="btn-row" style="margin-top:4px">
          <button class="btn btn-sm btn-primary" data-action="sect-task" ${state.player.energy < 10 ? 'disabled' : ''}>巡山悬赏(10精力)</button>
          <button class="btn btn-sm btn-jade" data-action="sect-stipend">领取俸禄</button>
          ${nextRank ? `<button class="btn btn-sm ${canPromote ? 'btn-primary' : ''}" data-action="promote-sect" ${canPromote ? '' : 'disabled'}>晋升${esc(nextRank.name)}</button>` : ''}
          <button class="btn btn-sm btn-ghost" data-action="leave-sect">脱离宗门(100灵石)</button>
        </div>
      </div>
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
    const canUnl = !isUnl && Engine.Actions.canUnlockTalent(state, nodeId);
    const text = isUnl
      ? '已点亮'
      : canUnl
        ? '可点亮（1点）'
        : tp <= 0
          ? '天赋点不足'
          : '需先点亮相邻节点';
    return { isUnl, canUnl, tp, text };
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

  XT.UI.renderTalentModal = function (state, inspectId) {
    const modal = document.getElementById('talent-modal');
    if (!modal || modal.classList.contains('hidden')) return;
    if (inspectId && Data.TALENT_MAP[inspectId]) XT.UI.inspectTalentId = inspectId;
    const unlockedSet = new Set(state.talents.unlocked || ['t_start']);
    const tp = state.talents.points || 0;
    const spent = Math.max(0, unlockedSet.size - 1);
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
      '常规天赋点上限 36 点（若放弃 2 件异宝奇遇换天赋最高 38 点，注重取舍与搭配）',
      `初始：2/2`,
      `境界突破（小+1 / 大+2）：${tpRealm}/23`,
      `主线（第1/3/5/6幕）：${tpMq}/4`,
      `成就（化神尊者/异宝藏家）：${tpAch}/2`,
      `奇遇（道果树/陆玄机元婴）：${tpEv}/2`,
      `镇妖塔首通（30/60/100层）：${tpTower}/3`,
      '筑基前可免费洗点，之后每次洗点按已点数 ×8 灵石计费。'
    ].join('\n');

    const badge = document.getElementById('talent-points-badge');
    if (badge) badge.innerHTML = `${Icons.svg('star', 12, 'xi-inline')}余 ${tp} 点`;
    const spentEl = document.getElementById('talent-spent-label');
    if (spentEl) {
      spentEl.innerHTML = `<span class="stat-hint" title="${esc(srcTip)}">已点亮 ${unlockedSet.size} / ${Data.TALENT_NODES.length}（点数来源?）</span>`;
    }
    const resetBtn = document.getElementById('btn-reset-talents');
    if (resetBtn) {
      resetBtn.textContent = spent === 0
        ? '重塑洗点'
        : resetCost === 0
          ? '重塑洗点（炼气免费）'
          : `重塑洗点（${resetCost}灵石）`;
      resetBtn.disabled = spent === 0 || state.player.stones < resetCost;
    }

    const legend = document.getElementById('talent-legend');
    const bf = XT.UI.talentBranchFilter;
    if (legend) {
      const bIcons = { core: 'lotus', edge: 'sword', mana: 'thunder', body: 'shield', venom: 'poison', elem: 'flame', fate: 'star' };
      legend.innerHTML = Object.keys(Data.TALENT_BRANCHES).map((bk) => {
        const b = Data.TALENT_BRANCHES[bk];
        const hint = TALENT_BRANCH_HINTS[bk] ? `<span class="legend-hint">${TALENT_BRANCH_HINTS[bk]}</span>` : '';
        return `<button class="legend-btn ${bf === bk ? 'active' : ''}" style="color:${b.color}" data-action="filter-talent-branch" data-branch="${bk}">${Icons.svg(bIcons[bk] || 'star', 13, 'xi-inline')}${esc(b.name)}${hint}</button>`;
      }).join('') + '<span class="muted" style="margin-left:auto">悬停看效果 · 单击选中 · 再点或点下方按钮解锁 · 菱形=基石</span>';
    }

    const svg = document.getElementById('talent-svg');
    if (svg) {
      const edgeSvg = Data.TALENT_EDGES.map(([a, b]) => {
        const na = Data.TALENT_MAP[a];
        const nb = Data.TALENT_MAP[b];
        if (!na || !nb) return '';
        const dimmed = bf && na.branch !== bf && nb.branch !== bf && na.branch !== 'core' && nb.branch !== 'core';
        const both = unlockedSet.has(a) && unlockedSet.has(b);
        const one = unlockedSet.has(a) || unlockedSet.has(b);
        const col = both ? (Data.TALENT_BRANCHES[nb.branch] || { color: '#d4af6a' }).color : one ? 'rgba(212,175,106,0.58)' : 'rgba(150,160,175,0.24)';
        const w = both ? 3 : one ? 2 : 1.3;
        return `<line x1="${na.x}" y1="${na.y}" x2="${nb.x}" y2="${nb.y}" stroke="${col}" stroke-width="${w}" opacity="${dimmed ? 0.16 : 1}" />`;
      }).join('');

      const nodeSvg = Data.TALENT_NODES.map((n) => {
        const isUnl = unlockedSet.has(n.id);
        const canUnl = !isUnl && Engine.Actions.canUnlockTalent(state, n.id);
        const isActive = n.id === XT.UI.inspectTalentId || n.id === XT.UI.selectedTalentId;
        const dimmed = bf && n.branch !== bf && n.branch !== 'core';
        const bCol = (Data.TALENT_BRANCHES[n.branch] || { color: '#d4af6a' }).color;
        const r = n.kind === 'keystone' ? 19 : n.kind === 'start' ? 17 : n.kind === 'notable' ? 14 : 9.5;
        const hitR = Math.max(r + 8, 18);
        const fill = isUnl ? bCol : canUnl ? '#262d38' : '#151920';
        const stroke = isUnl ? '#fff4d6' : canUnl ? '#f0cf8e' : bCol;
        const strokeOp = isUnl || canUnl ? 1 : 0.45;
        const sw = isUnl || canUnl ? 2.4 : 1.5;
        const dash = canUnl ? 'stroke-dasharray="4 2"' : '';
        const shape = n.kind === 'keystone'
          ? `<rect x="${n.x - r * 0.78}" y="${n.y - r * 0.78}" width="${r * 1.56}" height="${r * 1.56}" transform="rotate(45 ${n.x} ${n.y})" fill="${fill}" stroke="${stroke}" stroke-opacity="${strokeOp}" stroke-width="${sw}" ${dash} />`
          : `<circle cx="${n.x}" cy="${n.y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-opacity="${strokeOp}" stroke-width="${sw}" ${dash} />`;
        const gSize = n.kind === 'keystone' ? 16 : n.kind === 'start' ? 17 : n.kind === 'notable' ? 14 : 10;
        const gColor = isUnl ? '#11151c' : canUnl ? '#f0cf8e' : bCol;
        const gOp = isUnl ? 0.96 : canUnl ? 0.95 : 0.62;
        const glyph = Icons.glyph(Icons.getTalentIconName(n), n.x, n.y, gSize, gColor, gOp);
        const ring = n.kind === 'keystone'
          ? `<rect class="talent-ring" x="${n.x - (r + 5) * 0.78}" y="${n.y - (r + 5) * 0.78}" width="${(r + 5) * 1.56}" height="${(r + 5) * 1.56}" transform="rotate(45 ${n.x} ${n.y})" />`
          : `<circle class="talent-ring" cx="${n.x}" cy="${n.y}" r="${r + 5}" />`;
        const showLabel = n.kind !== 'small' || canUnl || (bf && n.branch === bf);
        const shortName = n.name.replace('【基石】', '');
        const labelCls = n.kind === 'small' ? 'talent-label is-small' : 'talent-label';
        const label = showLabel ? `<text class="${labelCls}" x="${n.x}" y="${n.y + r + 14}" style="${n.kind === 'keystone' ? `fill:${bCol};font-weight:700` : canUnl && n.kind === 'small' ? 'fill:#f0cf8e' : ''}">${esc(shortName)}</text>` : '';
        const hit = `<circle class="talent-hit" cx="${n.x}" cy="${n.y}" r="${hitR}" />`;
        return `<g class="talent-node ${isActive ? 'is-active' : ''} ${canUnl ? 'can-unl' : ''}" data-talent-id="${n.id}" opacity="${dimmed ? 0.2 : 1}">${hit}${ring}${shape}${glyph}${label}</g>`;
      }).join('');

      svg.innerHTML = edgeSvg + nodeSvg;
    }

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
            ${st.isUnl ? '已点亮' : st.canUnl ? '点亮此节点（1点）' : st.tp <= 0 ? '天赋点不足' : '需先点亮相邻节点'}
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
  };
})(typeof window !== 'undefined' ? window : globalThis);
