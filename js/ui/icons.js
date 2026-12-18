(function (global) {
  'use strict';
  const XT = global.XianTu;
  const Icons = {};

  // 24x24 统一水墨线描 SVG 图标路径（零外部依赖，支持 file:// 与明暗主题）
  const PATHS = {
    // --- 武器 ---
    sword: '<path d="M19 3l2 2-9.5 9.5-2-2L19 3z"/><path d="M7.5 11.5l5 5"/><path d="M8.5 15.5L5 19l-1-1 3.5-3.5"/><circle cx="4" cy="20" r="1"/>',
    saber: '<path d="M19 3c2 4 1 9.5-4.5 13.5l-2-2C16.5 11.5 17.5 7 16.5 4L19 3z"/><path d="M10.5 13.5l3 3"/><path d="M11 16l-4 4"/><circle cx="5.5" cy="20" r="1.4"/>',
    staff: '<path d="M5 20L17 8"/><circle cx="18" cy="6.5" r="2.6"/><path d="M14 6l1.5 1.5M18 10.5V12M13 12l2-2"/>',
    whip: '<path d="M4 20l4-4"/><path d="M8 16c2-2 1-5 3.5-6.5S17 10 18.5 8s1-4.5-1.5-5"/>',
    gauntlet: '<path d="M7 11V7a1.5 1.5 0 013 0v3m0-3.5a1.5 1.5 0 013 0V10m0-2.5a1.5 1.5 0 013 0V11m0-1.5a1.3 1.3 0 012.6 0V14a5 5 0 01-5 5H10a4 4 0 01-4-4v-3.5A1.5 1.5 0 017 11z"/><path d="M8 15h8"/>',
    dagger: '<path d="M18 4l-7.5 9.5-2-2L18 4z"/><path d="M7 11.5l4.5 4.5"/><path d="M8.5 15L5 18.5"/>',
    axe: '<path d="M5 20L17 8"/><path d="M12 6c3.5-2.5 7-.5 8 3.5-2.8.8-5.5 0-7.5-1.8z"/><path d="M14 11l3.5 3.5"/>',
    flute: '<path d="M4 19L19 4l1.5 1.5L5.5 20.5z"/><circle cx="9.5" cy="14.5" r=".7" fill="currentColor"/><circle cx="12" cy="12" r=".7" fill="currentColor"/><circle cx="14.5" cy="9.5" r=".7" fill="currentColor"/><path d="M7 19l-1 2.5"/>',
    halberd: '<path d="M5 20L19 6"/><path d="M19 3l2 2-3 2-1-1z"/><path d="M13 6c2 0 4 1.5 4.5 4-2 .5-3.8-.3-5-1.8"/>',

    // --- 防具 / 饰品 / 法宝 ---
    armor: '<path d="M8 4l4 3 4-3 4 3-2 4-2-1v10H8V10l-2 1-2-4 4-3z"/><path d="M12 7v13"/>',
    accessory: '<path d="M12 3v3"/><path d="M8 9l4-3 4 3-1 6-3 2-3-2-1-6z"/><circle cx="12" cy="11" r="1.4"/><path d="M12 17v4m-2-2l2 2 2-2"/>',
    ring: '<circle cx="12" cy="14" r="6"/><path d="M9.5 6.5L12 4l2.5 2.5L12 8.5z"/>',
    treasure: '<rect x="7" y="4" width="10" height="16" rx="2"/><path d="M10 8h4M12 8v8M9.5 12h5"/>',
    gourd: '<path d="M10.5 3h3l-.5 2.5a3 3 0 011.5 5A4.8 4.8 0 0112 20a4.8 4.8 0 01-2.5-9.5 3 3 0 011.5-5L10.5 3z"/><path d="M9.5 10.5h5"/>',
    bell: '<path d="M12 3v2"/><path d="M7 16c0-5 2-9 5-9s5 4 5 9l1.5 2h-13L7 16z"/><circle cx="12" cy="20" r="1.2"/>',
    mirror: '<polygon points="12,3 17,5 19,10 17,15 12,17 7,15 5,10 7,5"/><circle cx="12" cy="10" r="3"/><path d="M12 17v4m-2.5 0h5"/>',
    censer: '<path d="M6 10h12l-1.5 5.5a3 3 0 01-2.9 2.2h-3.2a3 3 0 01-2.9-2.2L6 10z"/><path d="M5 8h14M9 17.7L8 21M15 17.7L16 21M10 5c0-1 .8-1.5.8-2.5M14 5c0-1 .8-1.5.8-2.5"/>',
    seal: '<path d="M9 9V6.5a3 3 0 016 0V9"/><rect x="5" y="9" width="14" height="5" rx="1"/><path d="M4 14h16v4H4zM9 16h6"/>',
    scroll: '<path d="M7 5h11a2 2 0 010 4h-1v10a2 2 0 01-2 2H6a2 2 0 01-2-2V7a2 2 0 013-2z"/><path d="M8 10h6M8 14h5M7 5v2"/>',
    feather: '<path d="M19 4c-5 0-10 4-12 10l3 3c6-2 10-7 10-12l-1-1z"/><path d="M4 20l11-11"/>',
    crown: '<path d="M4 17l2-9 4 4 2-6 2 6 4-4 2 9H4z"/><path d="M5 20h14"/>',
    dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="8.5" cy="8.5" r="1" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1" fill="currentColor"/>',

    // --- 丹药 / 秘籍 / 符文 / 礼物 / 灵材 ---
    pill: '<circle cx="12" cy="12" r="6.5"/><path d="M8.5 11.5a3.5 3.5 0 015-3"/><path d="M12 2.5v1.5M12 20v1.5M2.5 12H4M20 12h1.5"/>',
    pill_break: '<circle cx="12" cy="13" r="5.5"/><path d="M8 7l4-4 4 4"/><path d="M10 13l1.5 1.5L14.5 11"/>',
    book: '<path d="M5 4h11a2 2 0 012 2v13a1 1 0 01-1 1H6a2 2 0 01-2-2V5a1 1 0 011-1z"/><path d="M8 4v16M11 9h4M11 13h4"/>',
    rune: '<polygon points="12,3 20,12 12,21 4,12"/><path d="M12 7v10M8.5 10.5L12 7l3.5 3.5"/>',
    tea: '<path d="M5 10h11v4a5 5 0 01-5 5h-1a5 5 0 01-5-5v-4z"/><path d="M16 11h2a2 2 0 010 4h-2M8 7c0-1 .8-1.5.8-2.5M12 7c0-1 .8-1.5.8-2.5"/>',
    wine: '<path d="M10 4h4l-.6 3c2 .8 3.6 3 3.6 6a5 5 0 01-10 0c0-3 1.6-5.2 3.6-6L10 4z"/><path d="M8 13h8"/>',
    jade: '<polygon points="12,3 18,9 15,20 9,20 6,9"/><path d="M6 9h12M12 3l-2 6 2 11 2-11-2-6"/>',
    token: '<circle cx="9.5" cy="12" r="4.5"/><circle cx="14.5" cy="12" r="4.5"/><path d="M12 5V3M12 21v-2"/>',
    herb: '<path d="M12 20V9"/><path d="M12 14c-4 0-6-3-6-6 3 0 6 2 6 6z"/><path d="M12 12c4 0 6-3 6-6-3 0-6 2-6 6z"/><path d="M12 9c-1.5-2.5-1.5-4.5 0-6 1.5 1.5 1.5 3.5 0 6z"/>',
    core: '<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2.2"/><path d="M12 3a9 9 0 019 9M12 21a9 9 0 01-9-9"/>',
    crystal: '<polygon points="12,2 17,7 17,17 12,22 7,17 7,7"/><path d="M12 2v20M7 7l5 3 5-3M7 17l5-3 5 3"/>',

    // --- 技能 / 元素 / 战斗标签 ---
    slash: '<path d="M4 18C8 10 13 6 20 4"/><path d="M6 20c5-4 9-8 14-14"/><path d="M15 4h5v5"/>',
    combo: '<path d="M4 17L16 5"/><path d="M8 20L20 8"/><path d="M12 5h4v4M16 8h4v4"/>',
    burst: '<path d="M12 2l2.2 6.2L20.5 7l-4.5 4.8L20 17.5l-6.2-1.5L12 22l-1.8-6L4 17.5l4-5.7L3.5 7l6.3 1.2z"/>',
    thunder: '<polygon points="13,2 5,13 11,13 10,22 19,10 13,10"/>',
    flame: '<path d="M12 2c2.5 3.5 6 6.2 6 11a6 6 0 01-12 0c0-2.5 1.2-4.8 2.8-6.5-.2 1.8.8 3 1.8 3C10 7 11 4.5 12 2z"/><path d="M12 19a2.5 2.5 0 002.5-2.5c0-1.5-1.2-2.5-2.5-4-1.3 1.5-2.5 2.5-2.5 4A2.5 2.5 0 0012 19z"/>',
    ice: '<path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1"/><path d="M10 4l2 2 2-2M10 20l2-2 2 2M4 10l2 2-2 2M20 10l-2 2 2 2"/>',
    poison: '<path d="M12 3c3.5 4.5 6 7.5 6 11a6 6 0 01-12 0c0-3.5 2.5-6.5 6-11z"/><circle cx="10" cy="14" r="1" fill="currentColor"/><circle cx="14" cy="14" r="1" fill="currentColor"/><path d="M10.5 17h3"/>',
    shield: '<path d="M12 3l7 3v5c0 5-3.2 8.2-7 10-3.8-1.8-7-5-7-10V6l7-3z"/><path d="M12 7v9M8.5 10.5h7"/>',
    body: '<path d="M3 19l6-11 4 6 3-4 5 9H3z"/>',
    heal: '<path d="M12 5c2.2 2.5 3.2 5 2 8-1.2 1.8-2.8 1.8-4 0-1.2-3-.2-5.5 2-8z"/><path d="M12 15c-3.5-.5-6-2.5-7-5.5 3 0 5.5 1.5 7 5.5z"/><path d="M12 15c3.5-.5 6-2.5 7-5.5-3 0-5.5 1.5-7 5.5z"/><path d="M7 19h10"/>',
    blood: '<path d="M12 3c3.5 4.5 6 7.5 6 11a6 6 0 01-12 0c0-3.5 2.5-6.5 6-11z"/><path d="M9.5 15.5c.6 1 1.6 1.5 2.5 1.5"/>',
    summon: '<path d="M3 14c4-6 10-7 18-8-3 5-5 8-9 10l2 3-5-2-3 2 1-4z"/>',
    control: '<path d="M12 12m-2 0a2 2 0 104 0 4 4 0 10-8 0 6 6 0 1012 0 8 8 0 10-16 0"/>',
    mental: '<circle cx="12" cy="12" r="8"/><path d="M12 4a4 4 0 010 8 4 4 0 000 8"/><circle cx="12" cy="8" r="1" fill="currentColor"/><circle cx="12" cy="16" r="1"/>',
    step: '<path d="M3 9h12a2.5 2.5 0 10-2.5-2.5"/><path d="M3 13h15a2.5 2.5 0 11-2.5 2.5"/><path d="M3 17h7"/>',

    // --- 资源 / 属性 / 天赋 / 界面 ---
    stone: '<polygon points="12,3 20,10 12,21 4,10"/><path d="M4 10h16M12 3l-3 7 3 11 3-11-3-7"/>',
    insight: '<path d="M2.5 12S6.5 6 12 6s9.5 6 9.5 6-4 6-9.5 6S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
    energy: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/>',
    hourglass: '<path d="M6 3h12M6 21h12M7 3v3c0 3 5 4 5 6s-5 3-5 6v3M17 3v3c0 3-5 4-5 6s5 3 5 6v3"/>',
    crit: '<circle cx="12" cy="12" r="6"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/>',
    luck: '<path d="M12 12c0-4-3-7-3-7s-3 3-3 7a3 3 0 006 0z" transform="rotate(45 12 12)"/><path d="M12 12c0-4-3-7-3-7s-3 3-3 7a3 3 0 006 0z" transform="rotate(135 12 12)"/><path d="M12 12c0-4-3-7-3-7s-3 3-3 7a3 3 0 006 0z" transform="rotate(225 12 12)"/><path d="M12 12c0-4-3-7-3-7s-3 3-3 7a3 3 0 006 0z" transform="rotate(315 12 12)"/>',
    star: '<path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z"/>',
    lotus: '<path d="M12 4c2.8 3 3.5 6.5 2 10h-4c-1.5-3.5-.8-7 2-10z"/><path d="M10 14c-3.5-.5-6-3-6.5-6.5 3 0 5.5 1.8 6.5 6.5z"/><path d="M14 14c3.5-.5 6-3 6.5-6.5-3 0-5.5 1.8-6.5 6.5z"/><path d="M6 18h12"/>',
    compass: '<circle cx="12" cy="12" r="9"/><polygon points="15.5,8.5 13.5,13.5 8.5,15.5 10.5,10.5"/>',
    bag: '<path d="M8 7l1.5-3h5L16 7"/><path d="M6 7h12l1.5 11a2 2 0 01-2 2h-11a2 2 0 01-2-2L6 7z"/><path d="M9 11h6"/>',
    sect: '<path d="M3 9l9-5 9 5M5 9v10M19 9v10M9 9v10M15 9v10M3 19h18"/>',
    heart: '<path d="M12 20s-7-4.5-8.5-9A5 5 0 0112 6.5 5 5 0 0120.5 11C19 15.5 12 20 12 20z"/>',
    shop: '<circle cx="12" cy="12" r="8"/><rect x="9.5" y="9.5" width="5" height="5"/>',
    idle: '<path d="M20 11a8 8 0 00-14.5-3.5M4 4v4h4"/><path d="M4 13a8 8 0 0014.5 3.5M20 20v-4h-4"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
    anvil: '<path d="M4 10h12l4 2-3 2h-4l1 4H7l1-4H4z"/><path d="M12 4v3M8 5l1.5 2M16 5l-1.5 2"/>',
    tower: '<path d="M12 2l5 4H7l5-4zM6 10l6-3 6 3H6zM5 15l7-3 7 3H5zM7 15v5h10v-5"/>',
    atlas: '<circle cx="6" cy="7" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="14" cy="17" r="2"/><circle cx="6" cy="18" r="1.5"/><path d="M8 7l8-1M17 8l-2 7M12 17l-4.5.8M6 9v7.5"/>',
    thorns: '<polygon points="12,3 15,9 21,12 15,15 12,21 9,15 3,12 9,9"/><circle cx="12" cy="12" r="2"/>',
    berserk: '<path d="M6 17l6-6 6 6M6 11l6-6 6 6"/>',
    drain: '<path d="M12 3v12M8 11l4 4 4-4"/><path d="M5 19h14"/>',
    resilient: '<polygon points="12,3 19.5,7.5 19.5,16.5 12,21 4.5,16.5 4.5,7.5"/><polygon points="12,8 15.5,10 15.5,14 12,16 8.5,14 8.5,10"/>',
    array: '<polygon points="12,3 19.5,16.5 4.5,16.5"/><polygon points="12,21 4.5,7.5 19.5,7.5"/>',
    cushion: '<ellipse cx="12" cy="16" rx="8" ry="3.5"/><ellipse cx="12" cy="13" rx="6" ry="2.5"/><path d="M12 5v4"/>',
    garden: '<path d="M4 19h16M8 19v-6M16 19v-5"/><path d="M8 13c-2.5 0-4-1.8-4-4 2.2 0 4 1.5 4 4zM8 13c2.5 0 4-1.8 4-4-2.2 0-4 1.5-4 4zM16 14c-2.2 0-3.5-1.5-3.5-3.5 2 0 3.5 1.3 3.5 3.5zM16 14c2.2 0 3.5-1.5 3.5-3.5-2 0-3.5 1.3-3.5 3.5z"/>'
  };

  Icons.PATHS = PATHS;

  Icons.svg = function (name, size, cls, color) {
    const s = size || 15;
    const p = PATHS[name] || PATHS.star;
    const st = color ? ` style="color:${color}"` : '';
    return `<svg class="xi${cls ? ' ' + cls : ''}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${st}>${p}</svg>`;
  };

  Icons.badge = function (name, opts) {
    const o = opts || {};
    const size = o.size || 'sm'; // sm(20) | md(24)
    const px = size === 'md' ? 15 : 13;
    const rarityCls = o.rarity ? ` xi-r-${o.rarity}` : '';
    const style = o.color ? ` style="color:${o.color};border-color:${o.color}55;background:${o.color}18"` : '';
    const title = o.title ? ` title="${o.title}"` : '';
    return `<span class="xi-badge xi-${size}${rarityCls}"${style}${title}>${Icons.svg(name, px)}</span>`;
  };

  // 直接嵌入 <svg id="talent-svg"> 内的矢量图元
  Icons.glyph = function (name, cx, cy, size, color, opacity) {
    const p = PATHS[name] || PATHS.star;
    const sc = (size / 24).toFixed(4);
    const tx = (cx - size / 2).toFixed(2);
    const ty = (cy - size / 2).toFixed(2);
    const op = opacity != null ? ` opacity="${opacity}"` : '';
    return `<g class="talent-glyph" transform="translate(${tx} ${ty}) scale(${sc})" fill="none" stroke="${color}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"${op}>${p}</g>`;
  };

  Icons.getItemIconName = function (item) {
    if (!item) return 'star';
    const id = item.id || '';
    const n = item.name || '';
    if (item.type === 'equip') {
      if (id.includes('dice') || n.includes('骰')) return 'dice';
      if (id.includes('feather') || n.includes('羽')) return 'feather';
      if (id.includes('crown') || n.includes('冕')) return 'crown';
      if (id.includes('bell') || n.includes('钟') || n.includes('铃')) return 'bell';
      if (id.includes('mirror') || n.includes('鉴')) return 'mirror';
      if (id.includes('gourd') || n.includes('葫芦')) return 'gourd';
      if (id.includes('censer') || id.includes('devour') || n.includes('炉') || n.includes('鼎')) return 'censer';
      if (id.includes('seal') || n.includes('印')) return 'seal';
      if (id.includes('scroll') || n.includes('卷')) return 'scroll';
      if (id.includes('ring') || id.includes('bracelet') || n.includes('戒') || n.includes('指环') || n.includes('镯')) return 'ring';
      if (id.includes('thunder_core') || n.includes('石')) return 'crystal';
      if (item.slot === 'weapon') {
        if (id.includes('saber') || id.includes('blade') || n.includes('刀') || n.includes('刃')) {
          return n.includes('剑') ? 'sword' : 'saber';
        }
        if (id.includes('halberd') || n.includes('戟')) return 'halberd';
        if (id.includes('staff') || id.includes('wand') || n.includes('杖')) return 'staff';
        if (id.includes('whip') || n.includes('鞭')) return 'whip';
        if (id.includes('gauntlet') || n.includes('拳套')) return 'gauntlet';
        if (id.includes('dagger') || id.includes('fang') || n.includes('匕')) return 'dagger';
        if (id.includes('axe') || n.includes('斧')) return 'axe';
        if (id.includes('flute') || n.includes('笛')) return 'flute';
        return 'sword';
      }
      if (item.slot === 'armor') return 'armor';
      if (item.slot === 'accessory') return 'accessory';
      if (item.slot === 'treasure') return 'treasure';
    }
    if (item.type === 'book') return 'book';
    if (item.type === 'support') return 'rune';
    if (item.type === 'consumable') {
      return (item.effect && item.effect.breakBonus) ? 'pill_break' : 'pill';
    }
    if (item.type === 'gift') {
      if (item.isBondToken || id.includes('token')) return 'token';
      if (id.includes('tea')) return 'tea';
      if (id.includes('wine')) return 'wine';
      return 'jade';
    }
    if (item.type === 'material') {
      if (id.includes('herb')) return 'herb';
      if (id.includes('core')) return 'core';
      if (id.includes('divine_jade')) return 'jade';
      return 'crystal';
    }
    return 'star';
  };

  Icons.itemBadge = function (item, rarityOverride, size) {
    if (!item) return '';
    return Icons.badge(Icons.getItemIconName(item), {
      rarity: rarityOverride || item.rarity || 'common',
      size: size || 'sm'
    });
  };

  Icons.slotIcon = function (slot, size) {
    const map = { weapon: 'sword', armor: 'armor', accessory: 'accessory', treasure: 'treasure' };
    return Icons.svg(map[slot] || 'star', size || 13);
  };

  Icons.getSkillIcon = function (act) {
    if (!act) return { name: 'slash', color: '#9aa3b0' };
    const tags = Array.isArray(act.tags) ? act.tags : [];
    const id = act.id || '';
    if (id === 'act_prismatic') return { name: 'star', color: '#d4af6a' };
    if (tags.includes('雷霆')) return { name: 'thunder', color: '#c58af9' };
    if (tags.includes('火焰')) return { name: 'flame', color: '#f08c6a' };
    if (tags.includes('寒冰')) return { name: 'ice', color: '#6eaef0' };
    if (tags.includes('剧毒')) return { name: 'poison', color: '#5fb89c' };
    if (tags.includes('血祭')) return { name: 'blood', color: '#d96b6b' };
    if (tags.includes('召唤')) return { name: 'summon', color: '#d4af6a' };
    if (tags.includes('护盾')) return { name: 'shield', color: '#e0a96d' };
    if (tags.includes('续航')) return { name: 'heal', color: '#5fb89c' };
    if (tags.includes('体魄')) return { name: 'body', color: '#e0a96d' };
    if (tags.includes('连击')) return { name: 'combo', color: '#6eaef0' };
    if (tags.includes('爆发')) return { name: 'burst', color: '#ff9e44' };
    return { name: 'slash', color: '#6eaef0' };
  };

  Icons.getManualIconName = function (sk) {
    if (!sk) return 'book';
    if (sk.style === 'sword') return 'sword';
    if (sk.style === 'thunder') return 'thunder';
    if (sk.style === 'poison') return 'poison';
    if (sk.style === 'body') return 'shield';
    if (sk.slot === 'mental') return 'mental';
    if (sk.slot === 'body') return 'step';
    return 'slash';
  };

  Icons.getFlaskIconName = function (flask) {
    if (!flask) return 'gourd';
    const map = {
      flask_heal: 'heal',
      flask_mana: 'insight',
      flask_shield: 'shield',
      flask_crit: 'thunder',
      flask_fury: 'flame',
      flask_venom: 'poison',
      flask_leech: 'blood',
      flask_iron: 'body'
    };
    return map[flask.id] || 'gourd';
  };

  Icons.getAscendancyIconName = function (ascId) {
    const map = {
      asc_sword: 'sword',
      asc_thunder: 'thunder',
      asc_venom: 'poison',
      asc_body: 'shield',
      asc_fate: 'star',
      asc_alchemy: 'censer'
    };
    return map[ascId] || 'star';
  };

  Icons.getTraitIconName = function (traitId) {
    const map = {
      ironwall: 'shield',
      thorns: 'thorns',
      berserk: 'berserk',
      mana_drain: 'drain',
      barrier: 'shield',
      resilient: 'resilient'
    };
    return map[traitId] || 'star';
  };

  Icons.getTalentIconName = function (node) {
    if (!node) return 'star';
    if (node.kind === 'start') return 'lotus';
    const s = node.stats || {};
    const keys = Object.keys(s);
    if (keys.includes('critChance') || keys.includes('critMult')) return 'crit';
    if (keys.includes('comboChance')) return 'combo';
    if (keys.includes('armorPen') || keys.includes('swordMult')) return 'slash';
    if (keys.includes('thunderMult') || keys.includes('shockChance')) return 'thunder';
    if (keys.includes('burnMult') || keys.includes('burnChance')) return 'flame';
    if (keys.includes('iceMult') || keys.includes('chillChance')) return 'ice';
    if (keys.includes('poisonMult') || keys.includes('poisonChance') || keys.includes('dotMult')) return 'poison';
    if (keys.includes('lifesteal') || keys.includes('hpRegenPct') || keys.includes('killHealPct') || keys.includes('regenMult')) return 'heal';
    if (keys.includes('thorns')) return 'thorns';
    if (keys.includes('startShieldPct') || keys.includes('shieldGain') || keys.includes('dmgReduce') || keys.includes('def') || keys.includes('defMult')) return 'shield';
    if (keys.includes('maxHp') || keys.includes('hpMult')) return 'body';
    if (keys.includes('maxMp') || keys.includes('mpRegen') || keys.includes('mpCostReduce') || keys.includes('critMp')) return 'insight';
    if (keys.includes('cdr') || keys.includes('spd')) return 'step';
    if (keys.includes('dropMult') || keys.includes('luck') || keys.includes('stoneMult')) return 'luck';
    if (keys.includes('cultMult') || keys.includes('ins') || keys.includes('breakBonus')) return 'mental';
    if (keys.includes('atk') || keys.includes('atkMult') || keys.includes('finalDmg') || keys.includes('skillDmg') || keys.includes('basicDmg')) return 'sword';
    // 基石与无固定 stats 节点按分支映射
    const bMap = {
      core: 'lotus',
      edge: 'sword',
      mana: 'thunder',
      body: 'shield',
      venom: 'poison',
      elem: 'flame',
      fate: 'star'
    };
    return bMap[node.branch] || 'star';
  };

  XT.UI.Icons = Icons;
})(typeof window !== 'undefined' ? window : globalThis);
