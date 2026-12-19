(function (global) {
  'use strict';
  const Data = global.XianTu.Data;

  /**
   * 炼丹配方表（消耗灵材 + 灵石；苏清秋好感提升双倍出丹几率）
   */
  Data.RECIPES = [
    { id: 'rec_heal_s', outId: 'pill_heal_s', outQty: 2, stones: 15, mats: [{ id: 'mat_spirit_herb', count: 2 }] },
    { id: 'rec_energy', outId: 'pill_energy', outQty: 1, stones: 20, mats: [{ id: 'mat_spirit_herb', count: 2 }] },
    { id: 'rec_exp_s', outId: 'pill_exp_s', outQty: 1, stones: 25, mats: [{ id: 'mat_spirit_herb', count: 3 }] },
    { id: 'rec_insight', outId: 'pill_insight', outQty: 1, stones: 60, mats: [{ id: 'mat_spirit_herb', count: 3 }, { id: 'mat_beast_core', count: 1 }] },
    { id: 'rec_exp_m', outId: 'pill_exp_m', outQty: 1, stones: 90, mats: [{ id: 'mat_beast_core', count: 2 }] },
    { id: 'rec_exp_l', outId: 'pill_exp_l', outQty: 1, stones: 220, mats: [{ id: 'mat_beast_core', count: 3 }, { id: 'mat_frost_crystal', count: 1 }] },
    { id: 'rec_exp_xl', outId: 'pill_exp_xl', outQty: 1, stones: 520, mats: [{ id: 'mat_frost_crystal', count: 3 }] },
    { id: 'rec_qi_break', outId: 'pill_qi_break', outQty: 1, stones: 110, mats: [{ id: 'mat_spirit_herb', count: 5 }, { id: 'mat_beast_core', count: 1 }] },
    { id: 'rec_zhuji_break', outId: 'pill_zhuji_break', outQty: 1, stones: 420, mats: [{ id: 'mat_beast_core', count: 5 }] },
    { id: 'rec_jindan_break', outId: 'pill_jindan_break', outQty: 1, stones: 1100, mats: [{ id: 'mat_frost_crystal', count: 4 }] },
    { id: 'rec_huashen_break', outId: 'pill_huashen_break', outQty: 1, stones: 2200, mats: [{ id: 'mat_frost_crystal', count: 7 }, { id: 'mat_beast_core', count: 4 }] },
    { id: 'rec_ins', outId: 'pill_ins', outQty: 1, stones: 480, mats: [{ id: 'mat_frost_crystal', count: 2 }, { id: 'mat_beast_core', count: 2 }] },
    { id: 'rec_luck', outId: 'pill_luck', outQty: 1, stones: 480, mats: [{ id: 'mat_frost_crystal', count: 2 }, { id: 'mat_spirit_herb', count: 5 }] }
  ];

  /**
   * 可拜入的五大宗门（联动《苍溟志》世界观）
   */
  Data.SECTS = [
    {
      id: 'sect_qingyun',
      name: '青云宗',
      reqRealm: 1,
      desc: '东陵正道名门，以养元心法与丹道著称。',
      bonus: { cultMult: 0.14, regenMult: 0.20 },
      perkDesc: '修炼 +14%，疗伤 +20%，炼丹双倍出丹率额外 +12%。',
      doubleAlchemy: 0.12
    },
    {
      id: 'sect_thunder',
      name: '天雷阁',
      reqRealm: 1,
      desc: '雷泽古派，专修引雷秘术，弟子迅捷凌厉。',
      bonus: { thunderMult: 0.16, mpRegen: 6, spd: 6 },
      perkDesc: '雷伤 +16%，回蓝 +6，身法 +6。'
    },
    {
      id: 'sect_crimson',
      name: '赤霄宗',
      reqRealm: 1,
      desc: '南荒炽焰大宗，崇尚极致进攻与烈焰灼烧。',
      bonus: { burnMult: 0.16, atkMult: 0.08, critMult: 0.12 },
      perkDesc: '火伤 +16%，攻击 +8%，暴伤 +12%。'
    },
    {
      id: 'sect_ice',
      name: '玄冰阁',
      reqRealm: 1,
      desc: '北冥寒修商盟，擅护盾控场与灵石经营。',
      bonus: { iceMult: 0.16, shieldGain: 0.18, stoneMult: 0.10 },
      perkDesc: '冰伤 +16%，护盾值 +18%，灵石 +10%。'
    },
    {
      id: 'sect_fox',
      name: '青丘妖族',
      reqRealm: 1,
      desc: '北冥隐世灵狐一族，天生福缘深厚，擅寻宝叠毒。',
      bonus: { dropMult: 0.18, luck: 8, poisonMult: 0.12 },
      perkDesc: '掉落 +18%，福缘 +8，毒伤 +12%。'
    }
  ];

  Data.SECT_TASK_MAX = 3;
  Data.SECT_TASK_RECOVER_MS = 5 * 60 * 1000; // 每 5 分钟恢复 1 枚巡山令（最多存 3 枚）
  Data.SECT_TASK_ENERGY = 12;

  Data.SECT_SHOP = [
    { id: 'ss_energy', itemId: 'pill_energy', qty: 1, cost: 45 },
    { id: 'ss_insight', itemId: 'pill_insight', qty: 1, cost: 45 },
    { id: 'ss_exp_l', itemId: 'pill_exp_l', qty: 1, cost: 160 },
    { id: 'ss_qi', itemId: 'pill_qi_break', qty: 1, cost: 75 },
    { id: 'ss_zhuji', itemId: 'pill_zhuji_break', qty: 1, cost: 180 },
    { id: 'ss_jindan', itemId: 'pill_jindan_break', qty: 1, cost: 360 },
    { id: 'ss_huashen', itemId: 'pill_huashen_break', qty: 1, cost: 580 },
    { id: 'ss_ins', itemId: 'pill_ins', qty: 1, cost: 220 },
    { id: 'ss_luck', itemId: 'pill_luck', qty: 1, cost: 220 },
    { id: 'ss_divine', itemId: 'mat_divine_jade', qty: 1, cost: 110 }
  ];

  // 各宗门藏经阁传承（仅提供凡品/灵品流派入门与进阶功法，高贡献兑换；玄品/地品顶级功法绝不在此出售）
  Data.SECT_MANUALS = {
    sect_qingyun: [
      { id: 'sm_qy_sword', itemId: 'book_basic_sword', qty: 1, cost: 180, reqRank: 0 },
      { id: 'sm_qy_xin', itemId: 'book_qingyun_xin', qty: 1, cost: 420, reqRank: 1 },
      { id: 'sm_qy_luoxia', itemId: 'book_luoxia_sword', qty: 1, cost: 460, reqRank: 1 }
    ],
    sect_thunder: [
      { id: 'sm_th_palm', itemId: 'book_palm_thunder', qty: 1, cost: 180, reqRank: 0 },
      { id: 'sm_th_step', itemId: 'book_basic_step', qty: 1, cost: 180, reqRank: 0 },
      { id: 'sm_th_xin', itemId: 'book_zixiao_xin', qty: 1, cost: 460, reqRank: 1 }
    ],
    sect_crimson: [
      { id: 'sm_cr_flame', itemId: 'book_flame_art', qty: 1, cost: 180, reqRank: 0 },
      { id: 'sm_cr_fist', itemId: 'book_quake_fist', qty: 1, cost: 420, reqRank: 1 },
      { id: 'sm_cr_blood', itemId: 'book_blood_blade', qty: 1, cost: 480, reqRank: 1 }
    ],
    sect_ice: [
      { id: 'sm_ic_art', itemId: 'book_ice_art', qty: 1, cost: 180, reqRank: 0 },
      { id: 'sm_ic_nova', itemId: 'book_frost_nova', qty: 1, cost: 440, reqRank: 1 },
      { id: 'sm_ic_cloth', itemId: 'book_iron_cloth', qty: 1, cost: 440, reqRank: 1 }
    ],
    sect_fox: [
      { id: 'sm_fx_poison', itemId: 'book_poison_art', qty: 1, cost: 180, reqRank: 0 },
      { id: 'sm_fx_xin', itemId: 'book_qingyun_xin', qty: 1, cost: 420, reqRank: 1 },
      { id: 'sm_fx_lotus', itemId: 'book_jade_lotus', qty: 1, cost: 420, reqRank: 1 }
    ]
  };
  Data.getSectManuals = function (sectId) {
    return (Data.SECT_MANUALS && Data.SECT_MANUALS[sectId]) || [];
  };

  Data.SECT_RANKS = [
    { rank: 0, name: '外门弟子', reqTotal: 0, reqRealm: 0, bonusMult: 1.0, stipendMult: 1.0 },
    { rank: 1, name: '内门弟子', reqTotal: 150, reqRealm: 4, bonusMult: 1.25, stipendMult: 1.35 },
    { rank: 2, name: '真传弟子', reqTotal: 500, reqRealm: 8, bonusMult: 1.55, stipendMult: 1.80 },
    { rank: 3, name: '宗门长老', reqTotal: 1200, reqRealm: 12, bonusMult: 1.90, stipendMult: 2.40 }
  ];
  Data.getSectRank = function (rankIdx) {
    const i = Math.max(0, Math.min(Data.SECT_RANKS.length - 1, Math.floor(rankIdx || 0)));
    return Data.SECT_RANKS[i];
  };

  Data.getSect = function (id) {
    return Data.SECTS.find((s) => s.id === id) || null;
  };

  /**
   * 成就里程碑（14 项，达成可领取天赋点 / 悟道点 / 灵石）
   */
  Data.ACHIEVEMENTS = [
    { id: 'ach_explore_1', name: '初入仙途', desc: '完成首次外出探险', reward: { stones: 60, insight: 10 }, check: (s) => (s.stats.explores || 0) >= 1 },
    { id: 'ach_talent_8', name: '初窥道图', desc: '在《万象道图》中点亮 8 个节点', reward: { insight: 25, stones: 120 }, check: (s) => (s.talents.unlocked || []).length >= 8 },
    { id: 'ach_kill_50', name: '百战余生', desc: '累计斩妖 50 只', reward: { stones: 260, insight: 25 }, check: (s) => (s.stats.kills || 0) >= 50 },
    { id: 'ach_kill_300', name: '妖邪克星', desc: '累计斩妖 300 只', reward: { stones: 960, insight: 60 }, check: (s) => (s.stats.kills || 0) >= 300 },
    { id: 'ach_realm_zhuji', name: '筑基有成', desc: '突破至筑基初期', reward: { stones: 200, insight: 20 }, check: (s) => s.player.realmIndex >= 4 },
    { id: 'ach_realm_jindan', name: '金丹大道', desc: '突破至金丹初期', reward: { stones: 900, insight: 50 }, check: (s) => s.player.realmIndex >= 8 },
    { id: 'ach_realm_yuanying', name: '元婴老祖', desc: '突破至元婴初期', reward: { stones: 2400, insight: 100 }, check: (s) => s.player.realmIndex >= 12 },
    { id: 'ach_realm_huashen', name: '化神尊者', desc: '突破至化神初期', reward: { stones: 4000, insight: 160, talentPoints: 1 }, check: (s) => s.player.realmIndex >= 16 },
    { id: 'ach_dg_3', name: '秘境行者', desc: '累计通关秘境副本 3 次', reward: { insight: 40, stones: 300 }, check: (s) => (s.stats.dungeonClears || 0) >= 3 },
    { id: 'ach_npc_3', name: '广结善缘', desc: '结识至少 3 位 NPC', reward: { stones: 220, insight: 20 }, check: (s) => Object.values(s.npcs || {}).filter((n) => n && n.met).length >= 3 },
    { id: 'ach_bond_1', name: '神仙眷侣', desc: '与 1 位道侣缔结契约', reward: { stones: 400, insight: 90 }, check: (s) => Object.values(s.npcs || {}).some((n) => n && n.companion) },
    { id: 'ach_relic_4', name: '异宝藏家', desc: '收集至少 4 种奇遇异宝', reward: { talentPoints: 1, stones: 500 }, check: (s) => new Set((s.gearBag || []).map((g) => Data.ITEMS[g.templateId]).filter((t) => t && t.uniqueEffect).map((t) => t.id)).size >= 4 },
    { id: 'ach_mq_5', name: '秘卷圆满', desc: '完成主线第五幕《仙门初启》', reward: { stones: 1800, insight: 120 }, check: (s) => Boolean(s.flags && s.flags.mq_5_done) },
    { id: 'ach_ascend', name: '白日飞升', desc: '达成任意飞升结局', reward: { insight: 120, stones: 3000 }, check: (s) => Boolean((s.meta && s.meta.endings && s.meta.endings.length > 0) || (s.flags && s.flags.ascended_this_life)) },
    { id: 'ach_asc_unlock', name: '道统初醒', desc: '觉醒至少 1 个本命道统升华节点', reward: { insight: 40, stones: 400 }, check: (s) => Boolean(s.ascendancy && Array.isArray(s.ascendancy.unlocked) && s.ascendancy.unlocked.length >= 1) },
    { id: 'ach_atlas_5', name: '万界行图', desc: '激活至少 5 个异界图谱节点', reward: { insight: 80, stones: 1200 }, check: (s) => Boolean(s.atlas && Array.isArray(s.atlas.unlocked) && s.atlas.unlocked.length >= 5) },
    { id: 'ach_fuse_1', name: '神兵初熔', desc: '在器炉中完成 1 次装备融合', reward: { insight: 35, stones: 500 }, check: (s) => (s.stats && (s.stats.fuses || 0)) >= 1 },
    { id: 'ach_tower_50', name: '镇妖中坚', desc: '镇妖塔最高纪录达到第 50 层', reward: { insight: 75, stones: 1500 }, check: (s) => Boolean(s.tower && (s.tower.bestFloor || 0) >= 50) },
    { id: 'ach_tower_100', name: '百层塔主', desc: '镇妖塔最高纪录达到第 100 层', reward: { insight: 180, stones: 5000 }, check: (s) => Boolean(s.tower && (s.tower.bestFloor || 0) >= 100) },
    { id: 'ach_trib_5', name: '逆天迎劫', desc: '开启最高【天劫压制 · 5 阶】', reward: { insight: 120, stones: 2500 }, check: (s) => (s.tribulation || 0) >= 5 },
    { id: 'ach_bond_max', name: '三生契阔', desc: '任意道侣契合达到【三生契阔】（好感 ≥ 500）', reward: { insight: 120, stones: 1800 }, check: (s) => Object.values(s.npcs || {}).some((n) => n && n.companion && (n.affinity || 0) >= 500) },
    { id: 'ach_chain_stele', name: '残碑归元', desc: '完成三幕连环奇缘《残碑问剑》', reward: { insight: 100, stones: 2200 }, check: (s) => Boolean(s.flags && s.flags.chain_stele_3) }
  ];

  Data.RARITY_ORDER = ['common', 'spirit', 'mystic', 'earth'];
  Data.UPGRADE_GEAR_COST = {
    common: { stones: 260, matId: 'mat_spirit_herb', matQty: 3 },
    spirit: { stones: 1200, matId: 'mat_beast_core', matQty: 4 },
    mystic: { stones: 4800, matId: 'mat_frost_crystal', matQty: 5 }
  };

  /**
   * 先天命格（12 种，开局与每次轮回重修可三选一）
   */
  Data.FATES = [
    { id: 'fate_sword', name: '天生剑骨', desc: '斩击伤害 +20%，攻击 +6%。', bonus: { swordMult: 0.20, atkMult: 0.06 } },
    { id: 'fate_thunder', name: '雷灵圣体', desc: '雷伤 +22%，回蓝 +5。', bonus: { thunderMult: 0.22, mpRegen: 5 } },
    { id: 'fate_fire', name: '赤阳火体', desc: '火伤 +22%，灼烧率 +10%。', bonus: { burnMult: 0.22, burnChance: 0.10 } },
    { id: 'fate_ice', name: '玄冰灵根', desc: '冰伤 +22%，护盾值 +18%。', bonus: { iceMult: 0.22, shieldGain: 0.18 } },
    { id: 'fate_poison', name: '万毒之躯', desc: '毒伤 +24%，吸血 +5%。', bonus: { poisonMult: 0.24, lifesteal: 0.05 } },
    { id: 'fate_alchemy', name: '丹道奇才', desc: '双倍出丹率 +25%，悟性 +4。', bonus: { ins: 4 }, doubleAlchemy: 0.25 },
    { id: 'fate_lone', name: '天煞孤星', desc: '无道侣时攻击 +22%、暴伤 +20%。', bonus: {}, loneBonus: { atkMult: 0.22, critMult: 0.20 } },
    { id: 'fate_peach', name: '桃花仙缘', desc: 'NPC 好感获取 +40%，福缘 +6。', bonus: { luck: 6 }, affinityMult: 0.40 },
    { id: 'fate_koi', name: '锦鲤附体', desc: '福缘 +14，掉落 +20%。', bonus: { luck: 14, dropMult: 0.20 } },
    { id: 'fate_martial', name: '武痴道心', desc: '连击率 +8%，暴击率 +5%。', bonus: { comboChance: 0.08, critChance: 0.05 } },
    { id: 'fate_long', name: '长生仙苗', desc: '修炼速度 +18%，气血 +15%。', bonus: { cultMult: 0.18, hpMult: 0.15 } },
    { id: 'fate_forge', name: '炼器宗师', desc: '洗练费用额外 -20%，防御 +12%。', bonus: { defMult: 0.12 }, reforgeDiscount: 0.20 }
  ];

  Data.getFate = function (id) {
    return Data.FATES.find((f) => f.id === id) || null;
  };

  /**
   * 洞府三建筑（灵石永久出口）
   */
  Data.ESTATE_BUILDINGS = [
    { id: 'gather', name: '聚灵阵', maxLevel: 20, baseCost: 140, desc: '每级永久提升闭关修为倍率 +10%。' },
    { id: 'cushion', name: '悟道蒲团', maxLevel: 20, baseCost: 180, desc: '每级永久提升闭关悟道产出 +10%。' },
    { id: 'garden', name: '药园灵田', maxLevel: 20, baseCost: 160, desc: '每 60 秒自动产出青灵草；≥5级偶产内丹，≥10级偶产寒髓晶。' }
  ];

  /**
   * PoE 风格词缀秘境（高风险高回报）
   */
  Data.MAP_MODS = [
    { id: 'mm_fury', name: '狂暴', desc: '敌人攻击 +30%', enemyAtkMult: 1.30 },
    { id: 'mm_vital', name: '厚血', desc: '敌人气血 +45%', enemyHpMult: 1.45 },
    { id: 'mm_armor', name: '坚韧', desc: '敌人防御 +35%', enemyDefMult: 1.35 },
    { id: 'mm_swift', name: '迅捷', desc: '敌人身法 +30%', enemySpdMult: 1.30 },
    { id: 'mm_thorns', name: '荆棘', desc: '敌人反弹 14% 伤害', enemyThorns: 0.14 },
    { id: 'mm_drain', name: '绝灵', desc: '我方回合回蓝 -30%', playerMpRegenMult: 0.70 }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
