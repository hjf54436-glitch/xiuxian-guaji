(function (global) {
  'use strict';
  const Data = global.XianTu.Data;

  /**
   * 功法表
   * slot: mental(主修心法) | attack(攻伐术法) | body(护体身法)
   * style: sword | thunder | body | poison | null
   * unlocksActive: 习得后自动解锁的主动技能 ID
   */
  const skills = [
    // --- 主修心法 ---
    {
      id: 'skill_basic_breath',
      name: '引气诀',
      slot: 'mental',
      style: null,
      rarity: 'common',
      maxLevel: 5,
      baseCostExp: 60,
      desc: '修真界最常见的吐纳法门，中正平和，助初入仙途者感应天地灵气。',
      bonusPerLevel: { cultMult: 0.12, maxMp: 18, ins: 1, mpRegen: 2 },
      unlocksActive: 'act_qi_slash'
    },
    {
      id: 'skill_qingyun_xin',
      name: '青云养元经',
      slot: 'mental',
      style: 'poison',
      rarity: 'spirit',
      maxLevel: 5,
      baseCostExp: 260,
      desc: '青云宗外门秘传丹道心法，灵气绵长如云海，兼顾疗伤与药雾毒理。',
      bonusPerLevel: { cultMult: 0.24, maxHp: 55, maxMp: 45, regenMult: 0.12, poisonMult: 0.06, ins: 2 },
      unlocksActive: 'act_herb_heal'
    },
    {
      id: 'skill_xuanfrost_jue',
      name: '玄霜太清录',
      slot: 'mental',
      style: 'sword',
      rarity: 'mystic',
      maxLevel: 5,
      baseCostExp: 1100,
      desc: '寒谷残卷所载剑心妙法，心若冰清，剑意与吐纳效率俱增。',
      bonusPerLevel: { cultMult: 0.42, maxHp: 130, maxMp: 110, swordMult: 0.10, critChance: 0.025, ins: 4 },
      unlocksActive: 'act_myriad_sword'
    },
    {
      id: 'skill_zixiao_xin',
      name: '紫霄御灵诀',
      slot: 'mental',
      style: 'thunder',
      rarity: 'spirit',
      maxLevel: 5,
      baseCostExp: 320,
      desc: '天雷阁基础内功，令丹田灵海充盈奔涌，大幅加快战斗回蓝。',
      bonusPerLevel: { cultMult: 0.25, maxMp: 85, mpRegen: 8, thunderMult: 0.08, ins: 2 },
      unlocksActive: 'act_thunder_net'
    },
    {
      id: 'skill_titan_heart',
      name: '撼地炼体经',
      slot: 'mental',
      style: 'body',
      rarity: 'spirit',
      maxLevel: 5,
      baseCostExp: 300,
      desc: '以灵气反复淬炼筋骨血肉，令气血如渊、体魄似铁。',
      bonusPerLevel: { cultMult: 0.20, maxHp: 130, def: 12, dmgReduce: 0.02, thorns: 0.03 },
      unlocksActive: 'act_iron_roar'
    },

    // --- 攻伐术法 ---
    {
      id: 'skill_basic_sword',
      name: '流风剑式',
      slot: 'attack',
      style: 'sword',
      rarity: 'common',
      maxLevel: 5,
      baseCostExp: 70,
      desc: '轻灵利落的基础剑法，出手如风，擅打连击与积攒剑意。',
      bonusPerLevel: { atk: 8, critChance: 0.018, comboChance: 0.02 },
      unlocksActive: 'act_wind_thrust'
    },
    {
      id: 'skill_luoxia_sword',
      name: '落霞分光剑',
      slot: 'attack',
      style: 'sword',
      rarity: 'spirit',
      maxLevel: 5,
      baseCostExp: 320,
      desc: '剑光分化如暮色残霞，凌厉非常，受散修剑客推崇。',
      bonusPerLevel: { atk: 24, atkMult: 0.05, critChance: 0.03, swordMult: 0.08 },
      unlocksActive: 'act_luoxia_cut'
    },
    {
      id: 'skill_palm_thunder_book',
      name: '青冥引雷手',
      slot: 'attack',
      style: 'thunder',
      rarity: 'common',
      maxLevel: 5,
      baseCostExp: 85,
      desc: '入门级雷系符掌，能凝聚一丝电弧感电敌手。',
      bonusPerLevel: { atk: 9, maxMp: 16, thunderMult: 0.06, armorPen: 0.015 },
      unlocksActive: 'act_palm_thunder'
    },
    {
      id: 'skill_thunder_palm',
      name: '九霄御雷诀',
      slot: 'attack',
      style: 'thunder',
      rarity: 'mystic',
      maxLevel: 5,
      baseCostExp: 1300,
      desc: '引动九霄天雷入掌，对妖邪有天然震慑，威力卓绝。',
      bonusPerLevel: { atk: 68, atkMult: 0.09, critChance: 0.03, thunderMult: 0.12, spd: 4 },
      unlocksActive: 'act_nine_thunder'
    },
    {
      id: 'skill_poison_art',
      name: '碧磷蚀骨掌',
      slot: 'attack',
      style: 'poison',
      rarity: 'common',
      maxLevel: 5,
      baseCostExp: 80,
      desc: '将毒草灵液融于掌风，专攻持续侵蚀与嗜血续航。',
      bonusPerLevel: { atk: 7, poisonMult: 0.09, lifesteal: 0.018 },
      unlocksActive: 'act_poison_palm'
    },
    {
      id: 'skill_nether_venom',
      name: '幽冥万毒典',
      slot: 'attack',
      style: 'poison',
      rarity: 'mystic',
      maxLevel: 5,
      baseCostExp: 1200,
      desc: '古修秘传毒丹绝学，可令毒素瞬间爆发并汲取敌方生机。',
      bonusPerLevel: { atk: 54, poisonMult: 0.16, lifesteal: 0.03, maxMp: 50 },
      unlocksActive: 'act_venom_burst'
    },
    {
      id: 'skill_quake_fist',
      name: '震岳崩山拳',
      slot: 'attack',
      style: 'body',
      rarity: 'spirit',
      maxLevel: 5,
      baseCostExp: 310,
      desc: '体修刚猛拳法，防御越高拳势越沉重。',
      bonusPerLevel: { atk: 20, def: 16, maxHp: 90, armorPen: 0.02 },
      unlocksActive: 'act_mountain_fist'
    },

    // --- 护体身法 ---
    {
      id: 'skill_basic_step',
      name: '踏云步',
      slot: 'body',
      style: 'sword',
      rarity: 'common',
      maxLevel: 5,
      baseCostExp: 65,
      desc: '腾挪闪避的轻身功法，可抢占先机并提升连击流畅度。',
      bonusPerLevel: { def: 5, spd: 4, maxHp: 28, comboChance: 0.015 }
    },
    {
      id: 'skill_iron_cloth',
      name: '玄龟镇岳功',
      slot: 'body',
      style: 'body',
      rarity: 'spirit',
      maxLevel: 5,
      baseCostExp: 300,
      desc: '引灵气护持周身百骸，如老龟负山，反震来犯之敌。',
      bonusPerLevel: { def: 20, defMult: 0.05, maxHp: 120, thorns: 0.04, dmgReduce: 0.015 },
      unlocksActive: 'act_turtle_guard'
    },
    {
      id: 'skill_phantom_wing',
      name: '惊鸿雷遁',
      slot: 'body',
      style: 'thunder',
      rarity: 'mystic',
      maxLevel: 5,
      baseCostExp: 1200,
      desc: '身形一闪化作电光流影，既能夺得先手，亦可助益福缘与回蓝。',
      bonusPerLevel: { def: 42, spd: 14, maxHp: 210, luck: 3, mpRegen: 6 }
    },
    {
      id: 'skill_jade_lotus',
      name: '青莲避毒体',
      slot: 'body',
      rarity: 'spirit',
      maxLevel: 5,
      baseCostExp: 290,
      desc: '百毒不侵的护体奇功，令气血回复与吸血效果显著增强。',
      bonusPerLevel: { def: 14, maxHp: 105, lifesteal: 0.02, regenMult: 0.14 }
    },
    // --- 新增自由搭配功法（火焰/寒冰/召唤/血祭/护盾/万象） ---
    {
      id: 'skill_flame_art',
      name: '赤阳焚心诀',
      slot: 'attack',
      rarity: 'common',
      maxLevel: 5,
      baseCostExp: 85,
      desc: '引动赤阳真火附于兵刃，擅长叠加高额灼烧。',
      bonusPerLevel: { atk: 9, burnMult: 0.08, burnChance: 0.03 },
      unlocksActive: 'act_flame_slash'
    },
    {
      id: 'skill_fire_lotus',
      name: '红莲业火典',
      slot: 'attack',
      rarity: 'mystic',
      maxLevel: 5,
      baseCostExp: 1250,
      desc: '上古火修奇书，可将敌方灼烧尽数引爆。',
      bonusPerLevel: { atk: 60, burnMult: 0.15, dotMult: 0.08, critMult: 0.08 },
      unlocksActive: 'act_fire_lotus'
    },
    {
      id: 'skill_ice_art',
      name: '寒霜凝气诀',
      slot: 'attack',
      rarity: 'common',
      maxLevel: 5,
      baseCostExp: 85,
      desc: '凝水成冰的灵巧术法，寒霜叠满即可冰冻敌手。',
      bonusPerLevel: { atk: 8, iceMult: 0.08, chillChance: 0.03, critChance: 0.015 },
      unlocksActive: 'act_ice_lance'
    },
    {
      id: 'skill_frost_nova',
      name: '太阴玄冰录',
      slot: 'body',
      rarity: 'spirit',
      maxLevel: 5,
      baseCostExp: 310,
      desc: '以寒气护体兼顾控场，可同时凝聚护盾与霜雾。',
      bonusPerLevel: { def: 16, maxHp: 95, iceMult: 0.08, shieldGain: 0.06 },
      unlocksActive: 'act_frost_nova'
    },
    {
      id: 'skill_summon_sword',
      name: '养剑御灵篇',
      slot: 'mental',
      rarity: 'spirit',
      maxLevel: 5,
      baseCostExp: 320,
      desc: '温养一缕灵识附于飞剑，令其每回合自动攻敌。',
      bonusPerLevel: { cultMult: 0.22, atk: 16, spd: 4, comboChance: 0.02 },
      unlocksActive: 'act_summon_sword'
    },
    {
      id: 'skill_blood_blade',
      name: '修罗燃血斩',
      slot: 'attack',
      rarity: 'spirit',
      maxLevel: 5,
      baseCostExp: 330,
      desc: '以己身气血催动狂暴刀气，零蓝耗且附带高额吸血。',
      bonusPerLevel: { atk: 22, maxHp: 75, lifesteal: 0.025, finalDmg: 0.03 },
      unlocksActive: 'act_blood_blade'
    },
    {
      id: 'skill_shield_slam',
      name: '灵盾破阵式',
      slot: 'body',
      rarity: 'spirit',
      maxLevel: 5,
      baseCostExp: 310,
      desc: '将防御护盾瞬间化作爆裂冲击，攻守一念之间。',
      bonusPerLevel: { def: 16, startShieldPct: 0.04, shieldGain: 0.07, maxHp: 85 },
      unlocksActive: 'act_shield_slam'
    },
    {
      id: 'skill_prismatic',
      name: '万象混元经',
      slot: 'mental',
      rarity: 'mystic',
      maxLevel: 5,
      baseCostExp: 1350,
      desc: '不拘一格的混元心法，鼓励同时叠加多种元素异常。',
      bonusPerLevel: { cultMult: 0.36, ins: 4, luck: 3, dotMult: 0.07, skillDmg: 0.06 },
      unlocksActive: 'act_prismatic'
    },
    {
      id: 'skill_chain_lightning',
      name: '奔雷连弧诀',
      slot: 'attack',
      rarity: 'mystic',
      maxLevel: 5,
      baseCostExp: 1180,
      desc: '将狂暴雷霆分化为连绵电弧，兼顾高频连击与感电。',
      bonusPerLevel: { atk: 52, thunderMult: 0.12, comboChance: 0.025, shockChance: 0.04 },
      unlocksActive: 'act_chain_lightning'
    },
    {
      id: 'skill_ice_barrage',
      name: '千霜万针术',
      slot: 'attack',
      rarity: 'mystic',
      maxLevel: 5,
      baseCostExp: 1200,
      desc: '顷刻间凝出漫天冰针，极易触发冰冻与暴击连携。',
      bonusPerLevel: { atk: 50, iceMult: 0.12, critChance: 0.025, chillChance: 0.04 },
      unlocksActive: 'act_frost_barrage'
    },
    {
      id: 'skill_life_drain',
      name: '玄阴吸星诀',
      slot: 'mental',
      rarity: 'mystic',
      maxLevel: 5,
      baseCostExp: 1280,
      desc: '奇诡阴柔的吐纳秘法，临阵可同时吸取敌方气血与灵力。',
      bonusPerLevel: { cultMult: 0.34, maxHp: 110, maxMp: 90, lifesteal: 0.028, mpRegen: 6 },
      unlocksActive: 'act_life_drain'
    },
    {
      id: 'skill_qingluan',
      name: '青鸾伴生经',
      slot: 'body',
      rarity: 'mystic',
      maxLevel: 5,
      baseCostExp: 1220,
      desc: '古修御灵身法，可唤出青鸾虚影伴随护主并持续回血。',
      bonusPerLevel: { def: 38, maxHp: 185, spd: 8, hpRegenPct: 0.008, shieldGain: 0.06 },
      unlocksActive: 'act_soul_spirit'
    },
    {
      id: 'skill_meteor',
      name: '焚天陨星录',
      slot: 'attack',
      rarity: 'earth',
      maxLevel: 5,
      baseCostExp: 3200,
      desc: '引动域外天火坠落的绝世法门，一击毁天灭地。',
      bonusPerLevel: { atk: 145, atkMult: 0.08, burnMult: 0.18, critMult: 0.14, armorPen: 0.04 },
      unlocksActive: 'act_meteor_fall'
    },
    {
      id: 'skill_taiji_heart',
      name: '太极两仪心经',
      slot: 'mental',
      rarity: 'earth',
      maxLevel: 5,
      baseCostExp: 3400,
      desc: '阴阳调和的无上心法，不设攻伐招式，却令周身根基圆融无瑕。',
      bonusPerLevel: { cultMult: 0.62, maxHp: 280, maxMp: 220, dmgReduce: 0.03, shieldGain: 0.10, critChance: 0.03, finalDmg: 0.05, ins: 6 }
    },
    {
      id: 'skill_void_step',
      name: '太虚遁空步',
      slot: 'body',
      rarity: 'earth',
      maxLevel: 5,
      baseCostExp: 3100,
      desc: '踏破虚空的绝世护体身法，令身法与防御皆臻化境。',
      bonusPerLevel: { def: 95, defMult: 0.06, maxHp: 460, spd: 20, dmgReduce: 0.03, startShieldPct: 0.05, luck: 5 }
    }
  ];

  Data.SKILLS = {};
  Data.SKILL_LIST = skills;
  skills.forEach((s) => { Data.SKILLS[s.id] = s; });
})(typeof window !== 'undefined' ? window : globalThis);
