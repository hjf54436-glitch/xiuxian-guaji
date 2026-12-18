(function (global) {
  'use strict';
  const Data = global.XianTu.Data;

  /**
   * 秘境副本表
   * 进入后逐层推进，支持遭遇战 / 机缘宝箱 / 灵泉调息 / 最终首领
   */
  Data.DUNGEONS = [
    {
      id: 'dg_bamboo',
      name: '青竹试炼洞',
      reqRealm: 1,
      recLabel: '推荐 炼气二层~圆满',
      energyCost: 22,
      floors: 4,
      desc: '青云宗外围的一处天然洞窟，洞内灵气聚而不散，常有妖兽盘踞。',
      enemies: ['en_wolf', 'en_bandit'],
      bossId: 'boss_bamboo_spider',
      clearBonus: {
        exp: 220,
        stones: 120,
        items: [{ id: 'pill_exp_s', count: 2 }]
      }
    },
    {
      id: 'dg_sword_tomb',
      name: '古剑冢外围',
      reqRealm: 4,
      recLabel: '推荐 筑基初期~后期',
      energyCost: 30,
      floors: 5,
      desc: '遍地插满断剑的古老遗迹，凛冽剑气犹存，传闻深处藏有剑修遗宝。',
      enemies: ['en_snake', 'en_wraith'],
      bossId: 'boss_sword_soul',
      clearBonus: {
        exp: 720,
        stones: 340,
        items: [{ id: 'pill_exp_m', count: 1 }, { id: 'gift_wine', count: 1 }]
      }
    },
    {
      id: 'dg_frost_hall',
      name: '玄霜废殿',
      reqRealm: 8,
      recLabel: '推荐 金丹初期~元婴',
      energyCost: 38,
      floors: 6,
      desc: '冰封千年的古宗大殿，寒雾弥漫，每一步都伴随机遇与凶险。',
      enemies: ['en_cultist', 'en_fox_guard'],
      bossId: 'boss_frost_lord',
      clearBonus: {
        exp: 2600,
        stones: 980,
        items: [{ id: 'mat_frost_crystal', count: 2 }, { id: 'pill_exp_m', count: 2 }]
      }
    },
    {
      id: 'dg_thunder_altar',
      name: '紫霄雷池',
      reqRealm: 12,
      recLabel: '推荐 元婴初期~后期',
      energyCost: 44,
      floors: 6,
      desc: '天雷阁深处积蓄万年的雷液古池，唯有肉身与神魂兼强方能渡过。',
      enemies: ['en_snow_wolf', 'en_phantom_fox'],
      bossId: 'boss_thunder_spirit',
      clearBonus: {
        exp: 14000,
        stones: 3200,
        items: [{ id: 'pill_jindan_break', count: 1 }, { id: 'pill_exp_m', count: 3 }]
      }
    },
    {
      id: 'dg_sky_ruin',
      name: '太古星辰殿',
      reqRealm: 16,
      recLabel: '推荐 化神初期~圆满',
      energyCost: 50,
      floors: 7,
      desc: '天门之变遗落的星辰古殿，盘踞着执念未散的星骸古帝与无数顶级遗宝。',
      enemies: ['en_sky_guard', 'en_cloud_dragon'],
      bossId: 'boss_star_emperor',
      clearBonus: {
        exp: 58000,
        stones: 9600,
        items: [{ id: 'pill_ins', count: 2 }, { id: 'pill_luck', count: 2 }]
      }
    }
  ];

  // 秘境副本专属功法与符文池（功法与符文的主渠道之一；道痕/灵佑 Buff 仅通过历练事件触发）
  Data.DUNGEON_REWARD_POOLS = {
    dg_bamboo: {
      label: '入门六系秘籍 · 基础附魔符文',
      books: ['book_basic_sword', 'book_palm_thunder', 'book_poison_art', 'book_flame_art', 'book_ice_art', 'book_basic_step', 'book_qingyun_xin', 'book_zixiao_xin', 'book_titan_heart', 'book_jade_lotus'],
      runes: ['rune_poison', 'rune_burn', 'rune_shock', 'rune_chill', 'rune_efficiency']
    },
    dg_sword_tomb: {
      label: '灵品剑/体/盾秘籍 · 进阶攻击符文',
      books: ['book_luoxia_sword', 'book_summon_sword', 'book_quake_fist', 'book_iron_cloth', 'book_blood_blade', 'book_shield_slam', 'book_frost_nova', 'book_qingyun_xin', 'book_zixiao_xin', 'book_titan_heart', 'book_jade_lotus'],
      runes: ['rune_multicast', 'rune_brutality', 'rune_haste', 'rune_pierce', 'rune_sniper', 'rune_execute', 'rune_leech']
    },
    dg_frost_hall: {
      label: '玄品剑/冰/毒秘籍 · 续航与连携符文',
      books: ['book_xuanfrost_jue', 'book_ice_barrage', 'book_nether_venom', 'book_life_drain', 'book_qingluan', 'book_frost_nova', 'book_luoxia_sword'],
      runes: ['rune_fortify', 'rune_mana_leech', 'rune_chain_crit', 'rune_crit_detonate', 'rune_cull', 'rune_leech']
    },
    dg_thunder_altar: {
      label: '玄品雷/火/万象秘籍 · 核心玄品符文',
      books: ['book_thunder_palm', 'book_chain_lightning', 'book_phantom_wing', 'book_fire_lotus', 'book_prismatic', 'book_xuanfrost_jue', 'book_nether_venom'],
      runes: ['rune_overcharge', 'rune_crit_detonate', 'rune_cull', 'rune_multicast', 'rune_haste', 'rune_chain_crit']
    },
    dg_sky_ruin: {
      label: '地品绝学（陨星/太极/太虚）· 玄品符文',
      books: ['book_meteor', 'book_taiji_heart', 'book_void_step', 'book_prismatic', 'book_fire_lotus', 'book_thunder_palm', 'book_xuanfrost_jue'],
      runes: ['rune_cull', 'rune_overcharge', 'rune_crit_detonate', 'rune_multicast', 'rune_pierce', 'rune_brutality']
    }
  };

  Data.getDungeonRewardPool = function (id) {
    return Data.DUNGEON_REWARD_POOLS[id] || Data.DUNGEON_REWARD_POOLS.dg_bamboo;
  };

  Data.getDungeon = function (id) {
    return Data.DUNGEONS.find((d) => d.id === id) || null;
  };
})(typeof window !== 'undefined' ? window : globalThis);
