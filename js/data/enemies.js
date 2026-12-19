(function (global) {
  'use strict';
  const Data = global.XianTu.Data;

  const enemies = [
    // 青云山脚（炼气）
    { id: 'en_boar', name: '赤鬃野豕', realmLabel: '炼气一层', hp: 78, atk: 12, def: 3, spd: 8, exp: 18, stones: [6, 12], drops: [{ id: 'mat_spirit_herb', chance: 0.25 }, { id: 'pill_heal_s', chance: 0.14 }, { id: 'eq_wood_sword', chance: 0.06 }] },
    { id: 'en_wolf', name: '青风妖狼', realmLabel: '炼气二层', hp: 118, atk: 18, def: 5, spd: 12, exp: 28, stones: [10, 18], drops: [{ id: 'mat_spirit_herb', chance: 0.30 }, { id: 'eq_cloth_robe', chance: 0.07 }, { id: 'pill_exp_s', chance: 0.08 }] },
    { id: 'en_bandit', name: '劫道散修', realmLabel: '炼气三层', hp: 175, atk: 25, def: 8, spd: 13, exp: 42, stones: [18, 30], drops: [{ id: 'pill_heal_s', chance: 0.22 }, { id: 'eq_peace_jade', chance: 0.08 }, { id: 'book_basic_sword', chance: 0.012 }] },

    // 落霞幽林（炼气圆满~筑基）
    { id: 'en_ape', name: '裂岩灵猿', realmLabel: '炼气圆满', hp: 290, atk: 38, def: 13, spd: 16, exp: 78, stones: [28, 46], drops: [{ id: 'mat_beast_core', chance: 0.20 }, { id: 'eq_iron_blade', chance: 0.06 }] },
    { id: 'en_snake', name: '碧磷妖蟒', realmLabel: '筑基初期', hp: 460, atk: 54, def: 19, spd: 20, exp: 135, stones: [42, 70], drops: [{ id: 'mat_beast_core', chance: 0.28 }, { id: 'eq_cloud_robe', chance: 0.06 }, { id: 'eq_flame_blade', chance: 0.04 }, { id: 'pill_exp_m', chance: 0.08 }, { id: 'uq_item_venom_fang', chance: 0.025 }] },
    { id: 'en_wraith', name: '古林木魅', realmLabel: '筑基中期', hp: 690, atk: 76, def: 26, spd: 22, exp: 215, stones: [65, 105], drops: [{ id: 'gift_tea', chance: 0.14 }, { id: 'eq_fox_charm', chance: 0.06 }, { id: 'pill_qi_break', chance: 0.04 }] },

    // 黑风古矿（筑基后期~金丹）
    { id: 'en_golem', name: '玄铁傀儡', realmLabel: '筑基后期', hp: 1080, atk: 108, def: 44, spd: 19, exp: 360, stones: [100, 160], drops: [{ id: 'mat_beast_core', chance: 0.34 }, { id: 'eq_blackgold_armor', chance: 0.05 }] },
    { id: 'en_cultist', name: '血煞邪修', realmLabel: '金丹初期', hp: 1580, atk: 158, def: 58, spd: 30, exp: 620, stones: [165, 250], drops: [{ id: 'eq_crimson_sword', chance: 0.05 }, { id: 'eq_blood_axe', chance: 0.04 }, { id: 'pill_exp_m', chance: 0.16 }, { id: 'pill_zhuji_break', chance: 0.04 }, { id: 'rune_overcharge', chance: 0.008 }] },

    // 玄霜灵谷（金丹中期~元婴）
    { id: 'en_fox_guard', name: '冰晶灵豹', realmLabel: '金丹中期', hp: 2450, atk: 230, def: 88, spd: 38, exp: 1050, stones: [260, 390], drops: [{ id: 'mat_frost_crystal', chance: 0.26 }, { id: 'eq_star_pendant', chance: 0.05 }] },
    { id: 'en_frost_titan', name: '寒渊古灵', realmLabel: '元婴初期', hp: 4800, atk: 420, def: 165, spd: 46, exp: 2600, stones: [520, 820], drops: [{ id: 'mat_frost_crystal', chance: 0.40 }, { id: 'eq_frost_saber', chance: 0.04 }, { id: 'eq_star_robe', chance: 0.03 }, { id: 'uq_item_glacial_crown', chance: 0.035 }, { id: 'rune_cull', chance: 0.008 }] },

    // 副本与事件首领
    { id: 'boss_bamboo_spider', name: '千丝妖蛛', realmLabel: '炼气圆满·首领', isBoss: true, hp: 420, atk: 44, def: 15, spd: 15, exp: 210, stones: [80, 130], drops: [{ id: 'pill_qi_break', chance: 0.35 }, { id: 'eq_iron_blade', chance: 0.22 }, { id: 'book_qingyun_xin', chance: 0.16 }, { id: 'uq_item_overheal', chance: 0.16 }, { id: 'rune_multicast', chance: 0.22 }] },
    { id: 'boss_sword_soul', name: '残剑剑灵', realmLabel: '筑基中期·首领', isBoss: true, hp: 2600, atk: 205, def: 68, spd: 26, exp: 920, stones: [280, 420], drops: [{ id: 'eq_sword_seal', chance: 0.18 }, { id: 'book_luoxia_sword', chance: 0.22 }, { id: 'pill_zhuji_break', chance: 0.22 }, { id: 'uq_item_sword_jade', chance: 0.20 }, { id: 'rune_pierce', chance: 0.24 }] },
    { id: 'boss_frost_lord', name: '玄霜殿守卫长', realmLabel: '金丹后期·首领', isBoss: true, hp: 11800, atk: 680, def: 230, spd: 40, exp: 3800, stones: [880, 1280], drops: [{ id: 'eq_frost_saber', chance: 0.15 }, { id: 'book_xuanfrost_jue', chance: 0.18 }, { id: 'mat_frost_crystal', chance: 0.85 }, { id: 'uq_item_frostfire', chance: 0.22 }, { id: 'rune_crit_detonate', chance: 0.25 }] },
    // 沧澜古渡（炼气三层）
    { id: 'en_crab', name: '玄甲河蟹', realmLabel: '炼气二层', hp: 140, atk: 20, def: 9, spd: 9, exp: 34, stones: [14, 24], drops: [{ id: 'mat_spirit_herb', chance: 0.25 }, { id: 'eq_cloth_robe', chance: 0.08 }] },
    { id: 'en_pirate', name: '沧澜水匪', realmLabel: '炼气三层', hp: 195, atk: 27, def: 9, spd: 14, exp: 48, stones: [24, 38], drops: [{ id: 'pill_heal_s', chance: 0.22 }, { id: 'eq_peace_jade', chance: 0.08 }, { id: 'book_basic_step', chance: 0.010 }] },

    // 赤焰荒原（筑基中后期）
    { id: 'en_fire_hound', name: '赤焰魔犬', realmLabel: '筑基中期', hp: 780, atk: 88, def: 28, spd: 25, exp: 255, stones: [72, 115], drops: [{ id: 'mat_beast_core', chance: 0.28 }, { id: 'eq_flame_blade', chance: 0.06 }, { id: 'eq_fire_censer', chance: 0.04 }] },
    { id: 'en_magma_imp', name: '熔岩火灵', realmLabel: '筑基后期', hp: 980, atk: 105, def: 36, spd: 22, exp: 325, stones: [90, 140], drops: [{ id: 'pill_exp_m', chance: 0.12 }, { id: 'rune_burn', chance: 0.010 }, { id: 'eq_flame_robe', chance: 0.03 }] },

    // 雷泽渊谷（金丹初期~中期）
    { id: 'en_thunder_bird', name: '紫电雷隼', realmLabel: '金丹初期', hp: 1760, atk: 182, def: 60, spd: 36, exp: 720, stones: [185, 280], drops: [{ id: 'eq_zixiao_whip', chance: 0.04 }, { id: 'rune_shock', chance: 0.010 }, { id: 'pill_zhuji_break', chance: 0.04 }] },
    { id: 'en_storm_eel', name: '狂雷妖蛟', realmLabel: '金丹中期', hp: 2300, atk: 220, def: 78, spd: 34, exp: 960, stones: [230, 350], drops: [{ id: 'mat_beast_core', chance: 0.42 }, { id: 'eq_spirit_flute', chance: 0.04 }, { id: 'uq_item_thunder_core', chance: 0.02 }] },

    // 青丘雪原（元婴初~中期）
    { id: 'en_snow_wolf', name: '银月霜狼', realmLabel: '元婴初期', hp: 5400, atk: 465, def: 175, spd: 52, exp: 3100, stones: [620, 960], drops: [{ id: 'mat_frost_crystal', chance: 0.42 }, { id: 'eq_ice_mirror', chance: 0.05 }, { id: 'eq_frost_mantle', chance: 0.05 }] },
    { id: 'en_phantom_fox', name: '幻月妖狐', realmLabel: '元婴中期', hp: 7400, atk: 590, def: 220, spd: 58, exp: 4400, stones: [820, 1250], drops: [{ id: 'mat_frost_crystal', chance: 0.48 }, { id: 'rune_chain_crit', chance: 0.009 }, { id: 'eq_blood_pendant', chance: 0.05 }] },

    // 星陨废墟（元婴后期~圆满）
    { id: 'en_star_wraith', name: '碎星古魂', realmLabel: '元婴后期', hp: 10600, atk: 820, def: 310, spd: 62, exp: 6800, stones: [1180, 1750], drops: [{ id: 'mat_frost_crystal', chance: 0.50 }, { id: 'eq_star_robe', chance: 0.03 }, { id: 'rune_cull', chance: 0.008 }] },
    { id: 'en_void_beast', name: '裂空星兽', realmLabel: '元婴圆满', hp: 14200, atk: 1080, def: 410, spd: 66, exp: 9800, stones: [1580, 2350], drops: [{ id: 'eq_thunder_halberd', chance: 0.03 }, { id: 'pill_jindan_break', chance: 0.05 }, { id: 'uq_item_devour', chance: 0.02 }] },

    // 凌霄云台（化神期）
    { id: 'en_sky_guard', name: '天门金甲卫', realmLabel: '化神初期', hp: 21000, atk: 1520, def: 590, spd: 74, exp: 15500, stones: [2200, 3200], drops: [{ id: 'eq_void_ring', chance: 0.025 }, { id: 'eq_frost_saber', chance: 0.03 }, { id: 'rune_overcharge', chance: 0.009 }] },
    { id: 'en_cloud_dragon', name: '太古云蛟', realmLabel: '化神中期', hp: 31000, atk: 2150, def: 820, spd: 82, exp: 24000, stones: [3100, 4500], drops: [{ id: 'eq_xuanwu_bell', chance: 0.02 }, { id: 'uq_item_phoenix_feather', chance: 0.02 }, { id: 'pill_ins', chance: 0.06 }] },

    // 新增高阶副本首领
    { id: 'boss_thunder_spirit', name: '九霄雷灵', realmLabel: '元婴后期·首领', isBoss: true, hp: 40000, atk: 2050, def: 680, spd: 68, exp: 17500, stones: [2800, 4000], drops: [{ id: 'eq_thunder_halberd', chance: 0.16 }, { id: 'book_chain_lightning', chance: 0.22 }, { id: 'uq_item_thunder_core', chance: 0.18 }] },
    { id: 'boss_star_emperor', name: '星骸古帝', realmLabel: '化神后期·首领', isBoss: true, hp: 78000, atk: 3800, def: 1400, spd: 88, exp: 64000, stones: [6800, 9800], drops: [{ id: 'eq_void_ring', chance: 0.18 }, { id: 'eq_star_robe', chance: 0.18 }, { id: 'book_taiji_heart', chance: 0.16 }] },

    // 剧情专属敌人
    { id: 'story_blood_scout', name: '血煞门暗哨', realmLabel: '炼气圆满·精英', isBoss: true, hp: 620, atk: 58, def: 20, spd: 18, exp: 280, stones: [110, 170], drops: [{ id: 'eq_venom_dagger', chance: 0.25 }, { id: 'pill_qi_break', chance: 0.25 }] },
    { id: 'story_blood_elder', name: '血煞祭司', realmLabel: '筑基圆满·首领', isBoss: true, hp: 4400, atk: 300, def: 96, spd: 28, exp: 1600, stones: [480, 700], drops: [{ id: 'eq_zixiao_whip', chance: 0.22 }, { id: 'pill_zhuji_break', chance: 0.35 }] },
    { id: 'story_heart_demon', name: '寒渊心魔', realmLabel: '金丹圆满·首领', isBoss: true, hp: 14500, atk: 840, def: 285, spd: 44, exp: 5200, stones: [1100, 1550], drops: [{ id: 'pill_jindan_break', chance: 0.45 }, { id: 'eq_star_pendant', chance: 0.25 }] }
  ];

  Data.ENEMIES = {};
  enemies.forEach((e) => { Data.ENEMIES[e.id] = e; });

  Data.ZONES = [
    {
      id: 'zone_qingyun',
      name: '青云山脚',
      domainId: 'dom_east',
      domainName: '东陵灵域',
      realmTag: '炼气前期',
      reqRealm: 0,
      cultMult: 1.0,
      energyCost: 10,
      desc: '灵气尚算清润，多为低阶妖兽与历练散修，适合初入仙途者稳步根基。',
      enemies: ['en_boar', 'en_wolf', 'en_bandit']
    },
    {
      id: 'zone_canglan',
      name: '沧澜古渡',
      domainId: 'dom_east',
      domainName: '东陵灵域',
      realmTag: '炼气后期',
      reqRealm: 2,
      cultMult: 1.2,
      energyCost: 11,
      bonus: { stoneMult: 0.12 },
      fallbackImg: 'assets/img/zone_qingyun.jpg',
      imgFilter: 'hue-rotate(28deg) saturate(1.15) brightness(0.95)',
      desc: '往来散修乘舟交易的古老江渡，水妖与劫匪出没，灵石产出颇丰。',
      enemies: ['en_crab', 'en_pirate']
    },
    {
      id: 'zone_luoxia',
      name: '落霞幽林',
      domainId: 'dom_dusk',
      domainName: '落霞古域',
      realmTag: '筑基前期',
      reqRealm: 3,
      cultMult: 1.45,
      energyCost: 12,
      desc: '常年笼罩在绯红霞雾中的古林，灵草丰茂，偶有隐世剑客出入。',
      enemies: ['en_ape', 'en_snake', 'en_wraith']
    },
    {
      id: 'zone_chiyan',
      name: '赤焰荒原',
      domainId: 'dom_dusk',
      domainName: '落霞古域',
      realmTag: '筑基后期',
      reqRealm: 5,
      cultMult: 1.7,
      energyCost: 13,
      bonus: { insightMult: 0.12 },
      fallbackImg: 'assets/img/zone_luoxia.jpg',
      imgFilter: 'hue-rotate(-18deg) saturate(1.45) contrast(1.08)',
      desc: '赤霄宗外围的火山焦土，炽烈火灵翻涌，在此闭关更易领悟道韵。',
      enemies: ['en_fire_hound', 'en_magma_imp']
    },
    {
      id: 'zone_mine',
      name: '黑风古矿',
      domainId: 'dom_mine',
      domainName: '幽冥矿域',
      realmTag: '金丹前期',
      reqRealm: 6,
      cultMult: 2.0,
      energyCost: 15,
      bonus: { stoneMult: 0.18 },
      desc: '上古宗门废弃的灵石矿脉，深处游荡着失控傀儡与贪婪邪修。',
      enemies: ['en_golem', 'en_cultist']
    },
    {
      id: 'zone_thunder',
      name: '雷泽渊谷',
      domainId: 'dom_mine',
      domainName: '幽冥矿域',
      realmTag: '金丹中期',
      reqRealm: 8,
      cultMult: 2.4,
      energyCost: 16,
      bonus: { dropMult: 0.15 },
      fallbackImg: 'assets/img/zone_mine.jpg',
      imgFilter: 'hue-rotate(65deg) saturate(1.35) brightness(1.02)',
      desc: '天雷阁禁地外缘的雷雨深谷，紫电常年不绝，极易惊出珍稀掉落。',
      enemies: ['en_thunder_bird', 'en_storm_eel']
    },
    {
      id: 'zone_frost',
      name: '玄霜灵谷',
      domainId: 'dom_north',
      domainName: '北冥寒域',
      realmTag: '金丹后期',
      reqRealm: 9,
      cultMult: 2.9,
      energyCost: 18,
      desc: '终年飞雪的灵脉福地，寒气逼人却孕育着罕见的寒髓晶与奇缘。',
      enemies: ['en_fox_guard', 'en_frost_titan']
    },
    {
      id: 'zone_qingqiu',
      name: '青丘雪原',
      domainId: 'dom_north',
      domainName: '北冥寒域',
      realmTag: '元婴前期',
      reqRealm: 12,
      cultMult: 3.6,
      energyCost: 20,
      bonus: { insightMult: 0.18 },
      fallbackImg: 'assets/img/zone_frost.jpg',
      imgFilter: 'hue-rotate(42deg) saturate(1.18) brightness(1.05)',
      desc: '青丘狐族隐居的幻月雪原，古老灵阵密布，闭关参悟事半功倍。',
      enemies: ['en_snow_wolf', 'en_phantom_fox']
    },
    {
      id: 'zone_star',
      name: '星陨废墟',
      domainId: 'dom_sky',
      domainName: '九霄天域',
      realmTag: '元婴后期',
      reqRealm: 14,
      cultMult: 4.6,
      energyCost: 22,
      bonus: { dropMult: 0.22 },
      fallbackImg: 'assets/img/cg_breakthrough.jpg',
      imgFilter: 'hue-rotate(190deg) saturate(1.15) brightness(0.92)',
      desc: '天门之变后坠落的古仙战场遗迹，星辰残片间藏有无数绝世遗宝。',
      enemies: ['en_star_wraith', 'en_void_beast']
    },
    {
      id: 'zone_sky',
      name: '凌霄云台',
      domainId: 'dom_sky',
      domainName: '九霄天域',
      realmTag: '化神期',
      reqRealm: 16,
      cultMult: 6.0,
      energyCost: 24,
      bonus: { insightMult: 0.25, stoneMult: 0.20 },
      fallbackImg: 'assets/img/cg_breakthrough.jpg',
      imgFilter: 'saturate(1.25) brightness(1.05)',
      desc: '苍溟界距九天仙门最近的绝巅，灵气浓郁如液，乃是化神尊者闭关飞升之圣地。',
      enemies: ['en_sky_guard', 'en_cloud_dragon']
    }
  ];

  // 阶梯强度与经验校准：保留新手 1 号怪（赤鬃野豕）友好度，逐步提升中高阶区挑战性以凸显 Build 价值，并使打怪经验与闭关炼化节奏对齐
  const zoneStatScale = {
    zone_qingyun: 1.06,
    zone_canglan: 1.24,
    zone_luoxia: 1.22,
    zone_chiyan: 1.28,
    zone_mine: 1.32,
    zone_thunder: 1.36,
    zone_frost: 1.38,
    zone_qingqiu: 1.52,
    zone_star: 1.58,
    zone_sky: 1.55
  };
  const zoneExpBase = {
    zone_qingyun: 10,
    zone_canglan: 22,
    zone_luoxia: 45,
    zone_chiyan: 82,
    zone_mine: 135,
    zone_thunder: 210,
    zone_frost: 320,
    zone_qingqiu: 560,
    zone_star: 920,
    zone_sky: 1650
  };
  const zoneStoneScale = {
    zone_qingyun: 0.75,
    zone_canglan: 0.70,
    zone_luoxia: 0.65,
    zone_chiyan: 0.60,
    zone_mine: 0.55,
    zone_thunder: 0.52,
    zone_frost: 0.48,
    zone_qingqiu: 0.42,
    zone_star: 0.38,
    zone_sky: 0.34
  };
  Data.ZONES.forEach((z) => {
    const sc = zoneStatScale[z.id] || 1;
    const eb = zoneExpBase[z.id] || 10;
    const stSc = zoneStoneScale[z.id] || 0.7;
    z.enemies.forEach((eid, idx) => {
      const e = Data.ENEMIES[eid];
      if (!e) return;
      if (Array.isArray(e.stones)) {
        e.stones = [
          Math.max(3, Math.round(e.stones[0] * stSc)),
          Math.max(5, Math.round(e.stones[1] * stSc))
        ];
      }
      if (e.id === 'en_boar') return;
      e.hp = Math.round(e.hp * sc);
      e.atk = Math.round(e.atk * (1 + (sc - 1) * 0.72));
      e.def = Math.round(e.def * (1 + (sc - 1) * 0.65));
      e.exp = Math.max(10, Math.round(eb * (1 + idx * 0.28)));
    });
  });

  Data.ZONE_LOOT = {
    zone_qingyun: {
      specialty: '凡品全套 · 灵品起手 · 剑/步基础',
      affixLabel: '锋锐/厚土/聚灵',
      equipChance: 0.34,
      upgradeRarityChance: 0.08,
      luckyAffixChance: 0.14,
      overtierChance: 0.025,
      extraAffixChance: 0.18,
      equipPool: ['eq_wood_sword', 'eq_cloth_robe', 'eq_peace_jade', 'eq_wood_charm', 'eq_iron_blade', 'eq_jade_bracelet'],
      affixBias: ['af_atk', 'af_hp', 'af_def', 'af_cult', 'af_spd'],
      rareDrops: [
        { id: 'book_basic_sword', chance: 0.035 },
        { id: 'book_basic_step', chance: 0.035 },
        { id: 'rune_efficiency', chance: 0.025 }
      ]
    },
    zone_canglan: {
      specialty: '灵品剑/毒/冰 · 疾行与回蓝符文',
      affixLabel: '连环/灵涌/疾风',
      equipChance: 0.36,
      upgradeRarityChance: 0.10,
      luckyAffixChance: 0.16,
      overtierChance: 0.03,
      extraAffixChance: 0.20,
      equipPool: ['eq_wood_sword', 'eq_iron_blade', 'eq_venom_dagger', 'eq_ice_wand', 'eq_sword_robe', 'eq_jade_bracelet', 'eq_fox_charm', 'eq_stone_ring'],
      affixBias: ['af_spd', 'af_combo', 'af_mpregen', 'af_mpcost', 'af_drop', 'af_luck'],
      rareDrops: [
        { id: 'book_luoxia_sword', chance: 0.022 },
        { id: 'book_summon_sword', chance: 0.022 },
        { id: 'rune_haste', chance: 0.024 },
        { id: 'rune_mana_leech', chance: 0.024 }
      ]
    },
    zone_luoxia: {
      specialty: '灵品剑/毒/木全系 · 青冥剑意套',
      affixLabel: '剑鸣/淬毒/嗜血',
      equipChance: 0.38,
      upgradeRarityChance: 0.11,
      luckyAffixChance: 0.18,
      overtierChance: 0.04,
      extraAffixChance: 0.22,
      equipPool: ['eq_iron_blade', 'eq_venom_dagger', 'eq_sword_robe', 'eq_cloud_robe', 'eq_lotus_cloak', 'eq_fox_charm', 'eq_gourd', 'eq_jade_bracelet'],
      affixBias: ['af_sword', 'af_poison', 'af_pchance', 'af_dot', 'af_life', 'af_hpregen'],
      rareDrops: [
        { id: 'book_luoxia_sword', chance: 0.025 },
        { id: 'book_summon_sword', chance: 0.025 },
        { id: 'book_shield_slam', chance: 0.022 },
        { id: 'rune_multicast', chance: 0.022 },
        { id: 'uq_item_sword_jade', chance: 0.008 }
      ]
    },
    zone_chiyan: {
      specialty: '赤霄焚天套 · 灼烧/血祭流',
      affixLabel: '炽炎/引火/破军',
      equipChance: 0.39,
      upgradeRarityChance: 0.12,
      luckyAffixChance: 0.20,
      overtierChance: 0.045,
      extraAffixChance: 0.24,
      equipPool: ['eq_flame_blade', 'eq_iron_gauntlet', 'eq_fire_censer', 'eq_stone_ring', 'eq_lotus_cloak', 'eq_flame_robe', 'eq_blood_axe'],
      affixBias: ['af_burn', 'af_bchance', 'af_dot', 'af_atk', 'af_crit', 'af_life'],
      rareDrops: [
        { id: 'book_blood_blade', chance: 0.026 },
        { id: 'book_quake_fist', chance: 0.026 },
        { id: 'book_fire_lotus', chance: 0.015 },
        { id: 'rune_brutality', chance: 0.024 },
        { id: 'uq_item_blood_ring', chance: 0.008 }
      ]
    },
    zone_mine: {
      specialty: '玄品体修/剑/血系 · 玄铁重甲',
      affixLabel: '坚壁/荆棘/穿甲',
      equipChance: 0.40,
      upgradeRarityChance: 0.12,
      luckyAffixChance: 0.21,
      overtierChance: 0.05,
      extraAffixChance: 0.25,
      equipPool: ['eq_blackgold_armor', 'eq_crimson_sword', 'eq_blood_axe', 'eq_blood_pendant', 'eq_sword_seal', 'eq_iron_gauntlet', 'eq_stone_ring', 'eq_flame_blade'],
      affixBias: ['af_def', 'af_hp', 'af_thorns', 'af_reduce', 'af_pen', 'af_killheal'],
      rareDrops: [
        { id: 'book_iron_cloth', chance: 0.028 },
        { id: 'book_nether_venom', chance: 0.018 },
        { id: 'book_life_drain', chance: 0.018 },
        { id: 'rune_pierce', chance: 0.026 },
        { id: 'rune_overcharge', chance: 0.018 },
        { id: 'uq_item_mirror_shell', chance: 0.008 }
      ]
    },
    zone_thunder: {
      specialty: '紫霄雷霆套 · 雷法/术法/高阶符文',
      affixLabel: '雷纹/奔雷/秘法',
      equipChance: 0.42,
      upgradeRarityChance: 0.13,
      luckyAffixChance: 0.22,
      overtierChance: 0.055,
      extraAffixChance: 0.26,
      equipPool: ['eq_zixiao_whip', 'eq_spirit_flute', 'eq_thunder_staff', 'eq_cloud_robe', 'eq_star_pendant', 'eq_flame_robe', 'eq_ice_mirror'],
      affixBias: ['af_thunder', 'af_schance', 'af_skilldmg', 'af_mp', 'af_mpregen', 'af_critmp'],
      rareDrops: [
        { id: 'book_thunder_palm', chance: 0.018 },
        { id: 'book_chain_lightning', chance: 0.020 },
        { id: 'book_phantom_wing', chance: 0.018 },
        { id: 'rune_multicast', chance: 0.026 },
        { id: 'rune_chain_crit', chance: 0.024 },
        { id: 'uq_item_thunder_core', chance: 0.009 },
        { id: 'uq_item_thunder_sword', chance: 0.007 }
      ]
    },
    zone_frost: {
      specialty: '玄霜镇岳套 · 冰霜/护盾/剑心',
      affixLabel: '寒霜/冰心/结界',
      equipChance: 0.42,
      upgradeRarityChance: 0.13,
      luckyAffixChance: 0.23,
      overtierChance: 0.06,
      extraAffixChance: 0.28,
      equipPool: ['eq_frost_mantle', 'eq_ice_mirror', 'eq_crimson_sword', 'eq_star_pendant', 'eq_sword_seal', 'eq_blackgold_armor', 'eq_frost_saber'],
      affixBias: ['af_ice', 'af_cchance', 'af_sshield', 'af_sgain', 'af_reduce', 'af_ins'],
      rareDrops: [
        { id: 'book_xuanfrost_jue', chance: 0.018 },
        { id: 'book_ice_barrage', chance: 0.020 },
        { id: 'book_qingluan', chance: 0.018 },
        { id: 'rune_crit_detonate', chance: 0.020 },
        { id: 'rune_cull', chance: 0.016 },
        { id: 'uq_item_glacial_crown', chance: 0.009 },
        { id: 'uq_item_frostfire', chance: 0.007 }
      ]
    },
    zone_qingqiu: {
      specialty: '高阶玄/地品 · 暴击/续航/异宝',
      affixLabel: '诛仙/破军/明心',
      equipChance: 0.44,
      upgradeRarityChance: 0.14,
      luckyAffixChance: 0.25,
      overtierChance: 0.07,
      extraAffixChance: 0.30,
      equipPool: ['eq_frost_mantle', 'eq_ice_mirror', 'eq_blood_pendant', 'eq_spirit_flute', 'eq_star_pendant', 'eq_frost_saber', 'eq_star_robe'],
      affixBias: ['af_critm', 'af_crit', 'af_life', 'af_ins', 'af_luck', 'af_ice'],
      rareDrops: [
        { id: 'book_prismatic', chance: 0.020 },
        { id: 'book_qingluan', chance: 0.020 },
        { id: 'book_life_drain', chance: 0.020 },
        { id: 'rune_crit_detonate', chance: 0.022 },
        { id: 'mat_divine_jade', chance: 0.012 },
        { id: 'uq_item_chaos_dice', chance: 0.009 },
        { id: 'uq_item_soul_bell', chance: 0.009 }
      ]
    },
    zone_star: {
      specialty: '地品神兵/法衣 · 终结符文 · 造化玉',
      affixLabel: '太初/秘法/寻宝',
      equipChance: 0.46,
      upgradeRarityChance: 0.15,
      luckyAffixChance: 0.26,
      overtierChance: 0.08,
      extraAffixChance: 0.32,
      equipPool: ['eq_thunder_halberd', 'eq_star_robe', 'eq_void_ring', 'eq_frost_saber', 'eq_crimson_sword', 'eq_zixiao_whip', 'eq_flame_robe', 'eq_blood_axe'],
      affixBias: ['af_final', 'af_skilldmg', 'af_crit', 'af_critm', 'af_pen', 'af_drop'],
      rareDrops: [
        { id: 'book_meteor', chance: 0.016 },
        { id: 'book_void_step', chance: 0.016 },
        { id: 'book_prismatic', chance: 0.020 },
        { id: 'rune_cull', chance: 0.022 },
        { id: 'rune_overcharge', chance: 0.022 },
        { id: 'mat_divine_jade', chance: 0.018 },
        { id: 'uq_item_devour', chance: 0.010 },
        { id: 'uq_item_shield_greatsword', chance: 0.008 }
      ]
    },
    zone_sky: {
      specialty: '全地品毕业装 · 太极心经 · 绝品词条',
      affixLabel: '太初/诛仙/聚灵',
      equipChance: 0.48,
      upgradeRarityChance: 0.16,
      luckyAffixChance: 0.28,
      overtierChance: 0.10,
      extraAffixChance: 0.36,
      equipPool: ['eq_frost_saber', 'eq_thunder_halberd', 'eq_star_robe', 'eq_void_ring', 'eq_xuanwu_bell', 'eq_star_pendant', 'eq_sword_seal', 'eq_ice_mirror'],
      affixBias: ['af_final', 'af_critm', 'af_combo', 'af_cult', 'af_reduce', 'af_atk'],
      rareDrops: [
        { id: 'book_taiji_heart', chance: 0.018 },
        { id: 'book_meteor', chance: 0.016 },
        { id: 'book_void_step', chance: 0.016 },
        { id: 'rune_cull', chance: 0.024 },
        { id: 'mat_divine_jade', chance: 0.024 },
        { id: 'uq_item_phoenix_feather', chance: 0.010 },
        { id: 'uq_item_overheal', chance: 0.008 }
      ]
    }
  };

  // 挂机定位为「刷装备 + 异宝 + 造化玉」：保留功法/符文的极低概率惊喜掉落（主渠道为历练事件与秘境副本）
  Object.values(Data.ZONE_LOOT).forEach((zl) => {
    if (!Array.isArray(zl.rareDrops)) return;
    zl.rareDrops.forEach((rd) => {
      if (/^(book_|rune_)/.test(rd.id)) {
        rd.chance = Math.max(0.003, Number((rd.chance * 0.25).toFixed(4)));
      }
    });
  });

  Data.getZoneLoot = function (zoneId) {
    return Data.ZONE_LOOT[zoneId] || Data.ZONE_LOOT.zone_qingyun;
  };

  Data.getZone = function (id) {
    return Data.ZONES.find((z) => z.id === id) || Data.ZONES[0];
  };
})(typeof window !== 'undefined' ? window : globalThis);
