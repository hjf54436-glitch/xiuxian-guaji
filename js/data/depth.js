(function (global) {
  'use strict';
  const Data = global.XianTu.Data;

  /**
   * 1. 敌人 / 首领特性词缀（打破“一套万金油”，迫使针对性切 Build / 符文 / 异宝）
   */
  Data.ENEMY_TRAITS = {
    ironwall: { id: 'ironwall', name: '铁壁', color: '#e0a96d', desc: '直接击中伤害 -35%（中毒/灼烧持续伤无视；高破甲可缓解）。' },
    thorns: { id: 'thorns', name: '荆棘', color: '#d96b6b', desc: '反弹所受直接伤害的 18%（建议携带吸血、护盾或减伤）。' },
    berserk: { id: 'berserk', name: '狂暴', color: '#f08c6a', desc: '气血低于 45% 时攻击 +45%，且每 2 回合发动双连击（建议斩杀/控场）。' },
    mana_drain: { id: 'mana_drain', name: '汲灵', color: '#c58af9', desc: '命中时抽取你 14% 最大灵力（有护盾减半；建议节能/暴击回蓝/血祭）。' },
    barrier: { id: 'barrier', name: '聚盾', color: '#6eaef0', desc: '每 3 回合凝聚相当于 22% 最大气血的护盾（建议高爆发破盾）。' },
    resilient: { id: 'resilient', name: '顽抗', color: '#5fb89c', desc: '仅受 1 种异常时持续伤 -40%；同时挂 2 种及以上异常即可破除！' }
  };

  Data.ZONE_GUARDIAN_TRAITS = {
    zone_canglan: ['ironwall'],
    zone_luoxia: ['resilient'],
    zone_chiyan: ['berserk'],
    zone_mine: ['ironwall', 'thorns'],
    zone_thunder: ['mana_drain'],
    zone_frost: ['barrier', 'resilient'],
    zone_qingqiu: ['mana_drain', 'berserk'],
    zone_star: ['barrier', 'thorns'],
    zone_sky: ['ironwall', 'barrier', 'berserk']
  };

  Data.DUNGEON_BOSS_TRAITS = {
    boss_bamboo_spider: ['resilient'],
    boss_sword_soul: ['thorns', 'berserk'],
    boss_frost_lord: ['barrier', 'resilient'],
    boss_thunder_spirit: ['mana_drain', 'berserk'],
    boss_star_emperor: ['ironwall', 'barrier']
  };

  Data.getTowerBossTraits = function (floor) {
    const f = Math.max(10, Math.floor(floor || 10));
    const pool = ['ironwall', 'thorns', 'berserk', 'mana_drain', 'barrier', 'resilient'];
    const idx = Math.floor(f / 10) - 1;
    const t1 = pool[idx % pool.length];
    if (f < 30) return [t1];
    const t2 = pool[(idx * 2 + 3) % pool.length];
    return t1 === t2 ? [t1] : [t1, t2];
  };

  /**
   * 2. 主动技能「条件触发器」（兼容全自动挂机）
   */
  Data.SKILL_CONDITIONS = [
    { id: 'always', name: '冷却即放', short: '常规' },
    { id: 'ailment_4', name: '敌方异常 ≥ 4 层', short: '异常≥4' },
    { id: 'enemy_low_40', name: '敌方气血 ≤ 40%', short: '斩杀≤40%' },
    { id: 'enemy_high_70', name: '敌方气血 ≥ 70%', short: '先手≥70%' },
    { id: 'no_shield', name: '自身无护盾时', short: '无盾时' },
    { id: 'hp_low_60', name: '自身气血 ≤ 60%', short: '残血≤60%' }
  ];

  /**
   * 3. 「本命道统」升华系统（PoE2 Ascendancy：6 选 1，4 次问心试炼各得 1 点，每条 6 选 4）
   */
  Data.ASCENDANCY_TRIALS = [
    { idx: 0, name: '一劫 · 筑基问心', reqRealm: 4, mult: 1.05, traits: ['ironwall'] },
    { idx: 1, name: '二劫 · 金丹斩妄', reqRealm: 8, mult: 1.15, traits: ['mana_drain', 'resilient'] },
    { idx: 2, name: '三劫 · 元婴破执', reqRealm: 12, mult: 1.25, traits: ['barrier', 'thorns'] },
    { idx: 3, name: '四劫 · 化神证道', reqRealm: 16, mult: 1.35, traits: ['ironwall', 'berserk'] }
  ];

  Data.ASCENDANCIES = [
    {
      id: 'asc_sword',
      name: '太上剑道',
      color: '#6eaef0',
      desc: '专精暴击、破甲与溢出转化，一剑破万法。',
      nodes: [
        { id: 'as_overflow', name: '剑心溢出', desc: '超出 90% 上限的暴击率按 ×2.5 转化为暴击伤害；暴击率 +10%。', stats: { critChance: 0.10 }, hook: 'crit_overflow' },
        { id: 'as_pierce', name: '无坚不摧', desc: '破甲 +25%，且无视敌方【铁壁】一半的减伤。', stats: { armorPen: 0.25 }, hook: 'pierce_iron' },
        { id: 'as_open', name: '首剑惊鸿', desc: '每场战斗第 1 回合的攻击必暴击且总伤害 +30%。', stats: { swordMult: 0.16 }, hook: 'first_round_crit' },
        { id: 'as_combo', name: '剑影重重', desc: '连击率 +12%，普攻伤害 +28%。', stats: { comboChance: 0.12, basicDmg: 0.28 } },
        { id: 'as_exec', name: '断水绝尘', desc: '对气血低于 40% 的敌人总伤害 +35%。', stats: { critMult: 0.25 }, hook: 'exec_35' },
        { id: 'as_speed', name: '御剑如风', desc: '身法 +18，主动技能暴击时回复 10 点灵力。', stats: { spd: 18, critMp: 10 } }
      ]
    },
    {
      id: 'asc_thunder',
      name: '九霄雷道',
      color: '#c58af9',
      desc: '以悟性与灵海驱动天雷，法术连绵不绝。',
      nodes: [
        { id: 'at_ins', name: '悟道引雷', desc: '每 10 点悟性额外提供 +6% 技能伤与 +6% 元素伤。', stats: { ins: 10 }, hook: 'ins_to_elem' },
        { id: 'at_shock', name: '天威感电', desc: '敌方处于【感电】时承受的额外伤害从 12% 提升至 28%。', stats: { shockChance: 0.20 }, hook: 'super_shock' },
        { id: 'at_mana', name: '灵海回流', desc: '灵力上限 +30%，每回合回蓝 +12，省蓝 +12%。', stats: { mpMult: 0.30, mpRegen: 12, mpCostReduce: 0.12 } },
        { id: 'at_chain', name: '紫电连击', desc: '每施展 3 次主动技能，第 3 次总伤害 +45%。', stats: { thunderMult: 0.22 }, hook: 'every_3rd_cast' },
        { id: 'at_anti_drain', name: '避雷稳脉', desc: '免疫敌方【汲灵】抽蓝，且每回合额外获 4% 最大灵力。', stats: { mpRegenMult: 0.20 }, hook: 'immune_drain' },
        { id: 'at_cdr', name: '迅雷不及', desc: '技能伤 +20%，暴击率 +8%，身法 +12。', stats: { skillDmg: 0.20, critChance: 0.08, spd: 12 } }
      ]
    },
    {
      id: 'asc_venom',
      name: '万毒魔道',
      color: '#5fb89c',
      desc: '以毒攻毒、元素交蚀，越打越致命的持续折磨。',
      nodes: [
        { id: 'av_pop', name: '毒满自爆', desc: '敌方中毒达到上限时，每回合自动引爆 3 层造成 180% 毒伤爆发！', stats: { poisonChance: 0.20 }, hook: 'auto_pop_poison' },
        { id: 'av_dual', name: '双蚀破抗', desc: '直接无视敌方【顽抗】减伤；持续伤 +28%。', stats: { dotMult: 0.28 }, hook: 'ignore_resilient' },
        { id: 'av_leech', name: '以毒养血', desc: '吸血 +12%，中毒结算伤害的 25% 转化为自身气血。', stats: { lifesteal: 0.12 }, hook: 'dot_leech' },
        { id: 'av_burn', name: '毒火交攻', desc: '毒伤 +26%，火伤 +26%，灼烧率 +18%。', stats: { poisonMult: 0.26, burnMult: 0.26, burnChance: 0.18 } },
        { id: 'av_cap', name: '蚀骨入髓', desc: '中毒层数上限额外 +6，且每层中毒令敌方攻击 -1%（最多 -15%）。', stats: { poisonMult: 0.20 }, hook: 'poison_weaken' },
        { id: 'av_frost', name: '玄冰剧瘴', desc: '冰伤 +24%，寒霜率 +18%，气血上限 +18%。', stats: { iceMult: 0.24, chillChance: 0.18, hpMult: 0.18 } }
      ]
    },
    {
      id: 'asc_body',
      name: '玄武圣道',
      color: '#e0a96d',
      desc: '不动如山、反伤克敌，护盾与厚血兼备的铁壁。',
      nodes: [
        { id: 'ab_shield', name: '圣盾反照', desc: '拥有护盾时，受到的反伤降低 65%，且每回合回复 5% 最大气血护盾。', stats: { startShieldPct: 0.20 }, hook: 'shield_regen_thorns' },
        { id: 'ab_thorns', name: '百倍奉还', desc: '反伤 +55%，防御 +24%。', stats: { thorns: 0.55, defMult: 0.24 } },
        { id: 'ab_hp', name: '荒古神躯', desc: '气血上限 +32%，每回合回血 +4%。', stats: { hpMult: 0.32, hpRegenPct: 0.04 } },
        { id: 'ab_guard', name: '金刚不坏', desc: '减伤 +10%，受暴击/双连击时额外减伤 20%。', stats: { dmgReduce: 0.10 }, hook: 'anti_burst' },
        { id: 'ab_bash', name: '以盾破阵', desc: '护盾获取 +30%，拥有护盾时自身总伤害 +18%。', stats: { shieldGain: 0.30 }, hook: 'shield_dmg' },
        { id: 'ab_revive', name: '龟息续命', desc: '每场战斗首次气血低于 25% 时，立刻凝聚 35% 最大气血护盾。', stats: { defMult: 0.16 }, hook: 'emergency_shield' }
      ]
    },
    {
      id: 'asc_fate',
      name: '轮回天机',
      color: '#e295b3',
      desc: '掌控气运、残血逆转与全方位收益增幅。',
      nodes: [
        { id: 'af_luck', name: '天命所归', desc: '福缘 +18，掉宝 +30%，灵石 +30%。', stats: { luck: 18, dropMult: 0.30, stoneMult: 0.30 } },
        { id: 'af_cult', name: '缩地成寸', desc: '修炼速度 +32%，破境成功率 +8%。', stats: { cultMult: 0.32, breakBonus: 0.08 } },
        { id: 'af_final', name: '万法皆通', desc: '总伤害 +18%，全属性暴击/连击各 +6%。', stats: { finalDmg: 0.18, critChance: 0.06, comboChance: 0.06 } },
        { id: 'af_low', name: '绝境逢生', desc: '气血低于 50% 时，获得 +25% 吸血与 +25% 暴击率。', stats: { hpMult: 0.16 }, hook: 'low_life_surge' },
        { id: 'af_break_shield', name: '破妄之眼', desc: '对敌方【聚盾】护盾造成双倍伤害；破甲 +16%。', stats: { armorPen: 0.16 }, hook: 'shield_breaker' },
        { id: 'af_echo', name: '因果循环', desc: '击败敌人后回复 12% 气血，且额外回复 15 点灵葫芦充能。', stats: { killHealPct: 0.12 }, hook: 'flask_charge_kill' }
      ]
    },
    {
      id: 'asc_alchemy',
      name: '红尘丹心',
      color: '#d4af6a',
      desc: '极致强化灵葫芦药剂、炼丹与红尘羁绊。',
      nodes: [
        { id: 'al_flask', name: '葫芦仙酿', desc: '所有随身灵葫芦效果 +45%，充能消耗 -15%。', stats: { ins: 8 }, hook: 'flask_master' },
        { id: 'al_charge', name: '灵泉自生', desc: '战斗中每回合自动为已装备灵葫芦回复 10 点充能。', stats: { mpRegen: 8 }, hook: 'flask_regen' },
        { id: 'al_brew', name: '丹道宗师', desc: '炼丹双倍出丹率额外 +25%，悟性 +14。', stats: { ins: 14 }, hook: 'alchemy_master' },
        { id: 'al_bond', name: '红尘证道', desc: '每拥有 1 位相知/道侣（最多 5 位），总伤害 +5%、修炼 +6%。', stats: { luck: 8 }, hook: 'bond_power' },
        { id: 'al_sustain', name: '百草回春', desc: '疗伤效率 +35%，气血上限 +20%，每回合回血 +3%。', stats: { regenMult: 0.35, hpMult: 0.20, hpRegenPct: 0.03 } },
        { id: 'al_jade', name: '点石成金', desc: '重铸费用额外 -15%，灵石收益 +25%，福缘 +10。', stats: { stoneMult: 0.25, luck: 10 }, hook: 'craft_discount' }
      ]
    }
  ];

  Data.getAscendancy = function (id) {
    return Data.ASCENDANCIES.find((a) => a.id === id) || null;
  };
  Data.getAscNode = function (ascId, nodeId) {
    const a = Data.getAscendancy(ascId);
    if (!a) return null;
    return a.nodes.find((n) => n.id === nodeId) || null;
  };

  /**
   * 4. 「异界图谱」刷宝偏好天赋（PoE Atlas 轻量版，最多 15 点，跨轮回保留）
   */
  Data.ATLAS_NODES = [
    { id: 'at_divine', name: '造化涌泉', cost: 2, cat: '掉落', desc: '每次击杀怪物额外 +1.2% 几率掉落【造化玉】（高阶区有效）。' },
    { id: 'at_relic', name: '寻宝罗盘', cost: 2, cat: '掉落', desc: '奇遇异宝与珍稀符文掉率提升 +60%。' },
    { id: 'at_stone', name: '灵脉丰收', cost: 1, cat: '收益', desc: '全渠道灵石收益 +30%。' },
    { id: 'at_drop', name: '福星高照', cost: 1, cat: '掉落', desc: '全局装备与材料掉率 +28%。' },
    { id: 'at_heat', name: '心火如炉', cost: 2, cat: '挂机', desc: '心火炼化倍率从 ×2.2 升至 ×2.75，闭关悟道 +25%。' },
    { id: 'at_speed', name: '疾行掠影', cost: 2, cat: '挂机', desc: '全自动历战战斗间隔缩短 0.5 秒（最低 1.9 秒）。' },
    { id: 'at_offline', name: '元神出窍', cost: 1, cat: '挂机', desc: '离线挂机效率从 88% 提升至 100%。' },
    { id: 'at_decay', name: '大智若愚', cost: 1, cat: '挂机', desc: '低阶区域收益衰减减半（下限提至 50%）。' },
    { id: 'at_garden', name: '沃土灵田', cost: 1, cat: '洞府', desc: '洞府药园灵田收获数量翻倍（含离线）。' },
    { id: 'at_alchemy', name: '丹火纯青', cost: 1, cat: '洞府', desc: '炼丹双倍出丹率 +20%，修炼速度 +18%。' },
    { id: 'at_flask', name: '灵液精纯', cost: 1, cat: '战斗', desc: '随身灵葫芦效果 +30%，击杀充能 +10。' },
    { id: 'at_dungeon', name: '秘境深掘', cost: 2, cat: '秘境', desc: '词缀秘境与镇妖塔首领的灵石与修为奖励 +35%。' }
  ];
  Data.ATLAS_MAX_POINTS = 15;

  /**
   * 5. 「随身灵葫芦」自动药剂（PoE Flask：2 槽，击杀自动充能，战斗自动触发）
   */
  Data.FLASKS = [
    { id: 'flask_heal', name: '回春露', color: '#5fb89c', cost: 40, price: 0, trigger: '血量 < 45%', desc: '自动回复 30% 最大气血。' },
    { id: 'flask_mana', name: '聚灵饮', color: '#6eaef0', cost: 40, price: 520, trigger: '灵力 < 30%', desc: '自动回复 45% 最大灵力。' },
    { id: 'flask_shield', name: '玄龟膏', color: '#e0a96d', cost: 45, price: 780, trigger: '无盾或血 < 65%', desc: '凝聚相当于 26% 最大气血的护盾。' },
    { id: 'flask_crit', name: '紫霄酿', color: '#d4af6a', cost: 50, price: 1100, trigger: '战斗中常驻', desc: '3 回合内暴击率 +26%、暴击伤害 +35%。' },
    { id: 'flask_fury', name: '狂战酒', color: '#f08c6a', cost: 50, price: 1300, trigger: '敌血 ≤ 45%', desc: '3 回合内总伤害 +35%。' },
    { id: 'flask_venom', name: '百毒浆', color: '#5fb89c', cost: 45, price: 1050, trigger: '战斗中常驻', desc: '3 回合内中毒/灼烧率 +35%、持续伤 +30%。' },
    { id: 'flask_leech', name: '嗜血丹露', color: '#d96b6b', cost: 45, price: 1450, trigger: '血量 < 60%', desc: '3 回合内吸血 +22%。' },
    { id: 'flask_iron', name: '金刚液', color: '#9aa3b0', cost: 45, price: 1200, trigger: '战斗中常驻', desc: '3 回合内减伤 +20%、反伤 +45%。' }
  ];
  Data.getFlask = function (id) {
    return Data.FLASKS.find((f) => f.id === id) || null;
  };

  /**
   * 6. 天劫压制（终局难度 0–5 阶）
   */
  Data.TRIBULATION_MAX = 5;
  Data.getTribulationBonus = function (lv) {
    const n = Math.max(0, Math.min(Data.TRIBULATION_MAX, Math.floor(lv || 0)));
    return {
      level: n,
      enemyHpMult: 1 + n * 0.35,
      enemyAtkMult: 1 + n * 0.22,
      enemyDefMult: 1 + n * 0.15,
      dropBonus: n * 0.25,
      stoneBonus: n * 0.20,
      expMult: 1 + n * 0.20,
      divineChance: n * 0.015
    };
  };

  /**
   * 7. 道侣战斗被动援护（结为道侣后每场战斗自动生效）
   */
  Data.COMPANION_ASSISTS = {
    npc_su_qingqiu: { name: '青囊援手', desc: '每场首次气血 < 40% 时，苏清秋为你回复 22% 最大气血并凝聚 10% 护盾。' },
    npc_shen_mochen: { name: '寒锋破阵', desc: '第 1 回合沈墨尘远程补出 1 道 65% 攻击的破甲剑气（无视 50% 防御）。' },
    npc_yun_shu: { name: '紫电随行', desc: '你的攻击暴击时，45% 几率顺势引雷附加 2 回合【感电】与 28% 攻击雷伤（每场最多 4 次）。' },
    npc_bai_li: { name: '狐火凝霜', desc: '开局为敌人施加 2 层【寒霜】，且敌方首回合攻击伤害 -20%。' },
    npc_xiao_lin: { name: '战意共鸣', desc: '开局赋予 2 层【锐意】（+12% 攻击），并令你首击额外附带 2 层【灼烧】。' }
  };

  /**
   * 8. 道侣专属互动：同游雅约 & 传音私礼
   */
  Data.COMPANION_DATE_CD_MS = 120000;
  Data.COMPANION_GIFT_CD_MS = 600000;
  Data.MAIN_COMPANION_MULT = 1.15;

  Data.COMPANION_DATES = {
    npc_su_qingqiu: [
      '晨雾未散，你陪苏清秋提篮入药圃采露。她踮脚摘下一朵沾霜灵花，顺手替你拭去眉梢水汽，轻声道：“今日不谈炼丹，只与你赏花。”',
      '青云古亭烹茶对坐，竹影在茶汤里轻晃。苏清秋将温热的青瓷盏推到你手边，悄悄把一缕清心木灵渡入你经脉，两人相视而笑。',
      '暮色四合时，你们沿着山涧并肩缓行。她拾起一枚萤火微亮的鹅卵石放进你掌心：“仙途虽长，有这般安稳的傍晚，便觉不虚此行。”'
    ],
    npc_shen_mochen: [
      '你与沈墨尘御风登上落霞崖巅。漫天残阳如洗，他收剑入鞘，难得卸下冷峻神色，解下外袍披在你肩头：“风大，站近些。”',
      '月下寒潭边，你们对饮一壶百花灵酒。沈墨尘微醺时指着水中倒影低语：“从前以为剑道唯孤，直到遇你，方知身旁有人更令剑心稳固。”',
      '细雨打湿青石阶，他撑起一道淡青剑罡为你挡住雨丝，自己半边肩头却沾了水珠。见你看来，只偏过头轻咳一声：“走吧，前头有家热茶摊。”'
    ],
    npc_yun_shu: [
      '云舒拉着你悄悄溜出坊市，一路飞上云海看远方紫电翻涌。她迎风张开双臂，回眸笑得张扬：“怎样？本姑娘挑的观景台，比闭关洞府强多了吧！”',
      '夜市灯火如昼，云舒兴致勃勃拽着你逛遍杂货摊，买下两串灵糖葫芦硬塞给你一串，嘴上还嫌弃：“别磨蹭，待会儿放河灯赶不上了。”',
      '午后雷雨初歇，一道长虹横跨天际。云舒靠在你身旁轻轻晃着腰间引雷玉牌，声音难得软了几分：“以后无论去多险的雷池，都不许丢下我。”'
    ],
    npc_bai_li: [
      '青丘雪原银辉满地，白璃赤足踩在霜花上回身朝你招手，狐尾虚影在月色下轻摇：“再跟不上，今晚的暖炉与蜜饯可就全归我独享咯。”',
      '温泉水汽氤氲，白璃懒洋洋倚在池畔白石上，指尖凝出一朵晶莹冰莲飘到你面前：“人类修士总是活得太紧绷，偶尔像我们狐族这般偷会儿懒嘛。”',
      '你们在古梅树下布下隔绝阵法小憩。白璃枕着你的肩头半眯起眼，唇角勾起狡黠笑意：“你的心跳听起来很安心……嗯，这辈子的归宿没选错。”'
    ],
    npc_xiao_lin: [
      '赤焰荒原的孤峰上，萧凛燃起一堆噼啪作响的灵木篝火，把烤得外焦里嫩的妖兽肉撕下最大一块递给你：“吃饱了才有力气跟这老天爷叫板！”',
      '烈日当空，你们在荒野纵身竞速，输赢未分却双双滚进软草坡。萧凛仰面大笑，伸手一把将你拉进怀里：“痛快！世上也只有你接得住我的性子。”',
      '繁星坠满夜幕，萧凛靠在岩壁上擦拭佩刀，忽然把刀往地上一插，侧首望向你：“旁人都说我孤僻狂妄，可只要你在，我倒也愿意多守几分规矩。”'
    ]
  };

  Data.COMPANION_RETURN_GIFTS = {
    npc_su_qingqiu: {
      notes: [
        '“刚出炉的一瓶成丹，特意挑了药性最温和的留给你，修炼切莫急躁。”',
        '“晒干的灵草与几颗丹丸已包好托传音鹤送去，记得按时调息。”'
      ]
    },
    npc_shen_mochen: {
      notes: [
        '“昨夜演剑偶有所得，连同随手整理的灵石与回神露一并寄你。”',
        '“途径坊市顺手带了些补给，剑道一途亦需劳逸结合。”'
      ]
    },
    npc_yun_shu: {
      notes: [
        '“哼，这可是本姑娘从雷池边顺手捡的便宜，分你一半悟道丹与灵石，别太感动！”',
        '“传音符快烧完了，东西先收着，得空记得来找我同游！”'
      ]
    },
    npc_bai_li: {
      notes: [
        '“小狐狸们在雪谷翻出的好东西，我挑了几件最衬你的藏进锦囊啦。”',
        '“一点心意，换你下次见我时多夸我两句，划算吧？”'
      ]
    },
    npc_xiao_lin: {
      notes: [
        '“顺路宰了头不长眼的妖兽，内丹与伤药留给你傍身，别让我担心。”',
        '“这几枚内丹火气足，拿去炼丹或换灵石都随你，我先去前面探路了！”'
      ]
    }
  };

  /**
   * 9. 主伴道侣合击技（战斗第 4 回合由洞府主伴发动，每场 1 次）
   */
  Data.COMPANION_COMBOS = {
    npc_su_qingqiu: { name: '青莲净世阵', desc: '第 4 回合回复 25% 气血、凝聚 18% 护盾并施加 4 层中毒。' },
    npc_shen_mochen: { name: '双剑合璧·斩星', desc: '第 4 回合斩出 185% 攻击的破甲剑气（无视 60% 防御）。' },
    npc_yun_shu: { name: '九霄紫电共鸣', desc: '第 4 回合引落 165% 攻击雷伤，附 4 回合感电且 50% 几率眩晕。' },
    npc_bai_li: { name: '冰月狐火劫', desc: '第 4 回合造成 150% 攻击冰伤、施加 3 层寒霜并凝聚 20% 护盾。' },
    npc_xiao_lin: { name: '赤焰同袍斩', desc: '第 4 回合造成 175% 攻击火伤、施加 5 层灼烧并赋予 3 层锐意。' }
  };

  /**
   * 10. 装备套装（佩戴同套装 2 件 / 4 件自动激活）
   */
  Data.GEAR_SETS = [
    {
      id: 'set_sword',
      name: '青冥剑意套',
      color: '#6eaef0',
      items: ['eq_iron_blade', 'eq_crimson_sword', 'eq_frost_saber', 'eq_sword_robe', 'eq_star_pendant', 'eq_sword_seal'],
      bonuses: {
        2: { swordMult: 0.15, critChance: 0.05 },
        4: { critMult: 0.35, comboChance: 0.10, armorPen: 0.12 }
      }
    },
    {
      id: 'set_thunder',
      name: '紫霄雷霆套',
      color: '#c58af9',
      items: ['eq_thunder_staff', 'eq_zixiao_whip', 'eq_thunder_halberd', 'eq_cloud_robe', 'eq_void_ring', 'eq_qingyun_scroll'],
      bonuses: {
        2: { thunderMult: 0.18, mpRegen: 8 },
        4: { shockChance: 0.15, skillDmg: 0.22, cdr: 1 }
      }
    },
    {
      id: 'set_flame',
      name: '赤霄焚天套',
      color: '#f08c6a',
      items: ['eq_flame_blade', 'eq_blood_axe', 'eq_flame_robe', 'eq_blood_pendant', 'eq_fire_censer'],
      bonuses: {
        2: { burnMult: 0.18, lifesteal: 0.06 },
        4: { burnChance: 0.16, atkMult: 0.15, dotMult: 0.18 }
      }
    },
    {
      id: 'set_frost',
      name: '玄霜镇岳套',
      color: '#5fb89c',
      items: ['eq_ice_wand', 'eq_frost_mantle', 'eq_star_robe', 'eq_ice_mirror', 'eq_xuanwu_bell', 'eq_blackgold_armor'],
      bonuses: {
        2: { iceMult: 0.16, startShieldPct: 0.15 },
        4: { shieldGain: 0.28, dmgReduce: 0.10, thorns: 0.20 }
      }
    }
  ];
  Data.getItemGearSet = function (templateId) {
    if (!templateId) return null;
    return Data.GEAR_SETS.find((s) => s.items.includes(templateId)) || null;
  };

  /**
   * 11. 历练机缘 · 本世道痕（隐藏被动 / 角色词条，本世永久生效，每世最多铭刻 8 条）
   */
  Data.MAX_EXPLORE_BOONS = 8;
  Data.EXPLORE_BOONS = [
    { id: 'boon_sword_heart', name: '剑骨初鸣', rarity: 'spirit', color: '#6eaef0', desc: '斩击伤 +12%，暴击率 +5%。', stats: { swordMult: 0.12, critChance: 0.05 } },
    { id: 'boon_thunder_vein', name: '引雷灵脉', rarity: 'spirit', color: '#c58af9', desc: '雷伤 +12%，感电率 +8%。', stats: { thunderMult: 0.12, shockChance: 0.08 } },
    { id: 'boon_ember_blood', name: '余烬血脉', rarity: 'spirit', color: '#f08c6a', desc: '火伤 +12%，灼烧率 +8%。', stats: { burnMult: 0.12, burnChance: 0.08 } },
    { id: 'boon_frost_soul', name: '玄冰道心', rarity: 'spirit', color: '#5fb89c', desc: '冰伤 +12%，开局护盾 +10%。', stats: { iceMult: 0.12, startShieldPct: 0.10 } },
    { id: 'boon_venom_body', name: '百毒不侵体', rarity: 'spirit', color: '#5fb89c', desc: '毒伤 +14%，每回合回血 +1.5%。', stats: { poisonMult: 0.14, hpRegenPct: 0.015 } },
    { id: 'boon_iron_skin', name: '金刚胎息', rarity: 'spirit', color: '#e0a96d', desc: '防御 +10%，减伤 +5%。', stats: { defMult: 0.10, dmgReduce: 0.05 } },
    { id: 'boon_combo_flow', name: '行云流水', rarity: 'spirit', color: '#6eaef0', desc: '连击率 +7%，普攻伤 +15%。', stats: { comboChance: 0.07, basicDmg: 0.15 } },
    { id: 'boon_spell_echo', name: '灵韵回响', rarity: 'spirit', color: '#c58af9', desc: '技能伤 +12%，每回合回蓝 +6。', stats: { skillDmg: 0.12, mpRegen: 6 } },
    { id: 'boon_greedy_eye', name: '寻宝灵瞳', rarity: 'mystic', color: '#d4af6a', desc: '全局掉落 +18%，福缘 +6。', stats: { dropMult: 0.18, luck: 6 } },
    { id: 'boon_clear_mind', name: '太虚明镜', rarity: 'mystic', color: '#d4af6a', desc: '修炼 +12%，悟性 +6，省蓝 +8%。', stats: { cultMult: 0.12, ins: 6, mpCostReduce: 0.08 } },
    { id: 'boon_first_blood', name: '先发制人', rarity: 'mystic', color: '#f08c6a', desc: '身法 +8；每场战斗第 1 回合伤害 +22%。', stats: { spd: 8 }, hook: 'first_strike_22' },
    { id: 'boon_blood_thirst', name: '嗜战狂意', rarity: 'mystic', color: '#d96b6b', desc: '吸血 +5%；击败敌人后回复 6% 气血与 10 灵力。', stats: { lifesteal: 0.05 }, hook: 'kill_sustain' },
    { id: 'boon_lucky_crit', name: '天机一闪', rarity: 'relic', color: '#e295b3', desc: '暴伤 +18%；暴击时 30% 几率回复 8% 最大灵力。', stats: { critMult: 0.18 }, hook: 'crit_mp_spark' },
    { id: 'boon_undying_spark', name: '长生余火', rarity: 'relic', color: '#5fb89c', desc: '气血上限 +8%；每场首次气血 < 35% 时回复 14% 气血并获 8% 护盾。', stats: { hpMult: 0.08 }, hook: 'low_hp_spark' }
  ];
  Data.getExploreBoon = function (id) {
    return Data.EXPLORE_BOONS.find((b) => b.id === id) || null;
  };

  /**
   * 12. 历练灵佑 · 临时特殊 Buff（持续 N 场战斗，最多同时生效 3 个，重复获得刷新并叠加场次）
   */
  Data.MAX_EXPLORE_BUFFS = 3;
  Data.MAX_EXPLORE_DEBUFFS = 2;
  Data.EXPLORE_BUFFS = [
    { id: 'buff_battle_fervor', name: '战意沸腾', charges: 25, color: '#f08c6a', desc: '攻击 +15%，暴击率 +8%。', stats: { atkMult: 0.15, critChance: 0.08 } },
    { id: 'buff_treasure_aura', name: '福星庇佑', charges: 30, color: '#d4af6a', desc: '掉落 +35%，灵石 +25%。', stats: { dropMult: 0.35, stoneMult: 0.25 } },
    { id: 'buff_spirit_tide', name: '灵潮灌顶', charges: 25, color: '#6eaef0', desc: '修炼 +28%，每回合回蓝 +10。', stats: { cultMult: 0.28, mpRegen: 10 } },
    { id: 'buff_jade_barrier', name: '玄玉护体', charges: 20, color: '#5fb89c', desc: '减伤 +12%，开局护盾 +18%。', stats: { dmgReduce: 0.12, startShieldPct: 0.18 } },
    { id: 'buff_keen_edge', name: '破甲锐气', charges: 25, color: '#e0a96d', desc: '破甲 +18%，总伤害 +12%。', stats: { armorPen: 0.18, finalDmg: 0.12 } },
    { id: 'buff_ailment_surge', name: '万煞同鸣', charges: 25, color: '#c58af9', desc: '持续伤 +28%，中毒/灼烧率各 +10%。', stats: { dotMult: 0.28, poisonChance: 0.10, burnChance: 0.10 } },
    // 历练煞厄 · 临时负面状态（仅由历练事件触发，持续 N 场战斗后消散，与正向灵佑分开计数）
    { id: 'debuff_qi_chaos', name: '气血翻涌', isDebuff: true, charges: 14, color: '#e06c75', desc: '攻击 -12%，暴击率 -6%。', stats: { atkMult: -0.12, critChance: -0.06 } },
    { id: 'debuff_inner_chill', name: '寒煞侵脉', isDebuff: true, charges: 15, color: '#d97762', desc: '修炼 -20%，速度 -3。', stats: { cultMult: -0.20, spd: -3 } },
    { id: 'debuff_muddle', name: '灵台蒙尘', isDebuff: true, charges: 16, color: '#c85a7c', desc: '悟性 -4，总伤害 -10%。', stats: { ins: -4, finalDmg: -0.10 } },
    { id: 'debuff_hex', name: '晦气缠身', isDebuff: true, charges: 18, color: '#b86bc2', desc: '福缘 -4，掉落 -20%，灵石 -15%。', stats: { luck: -4, dropMult: -0.20, stoneMult: -0.15 } },
    { id: 'debuff_frail', name: '护体受损', isDebuff: true, charges: 14, color: '#d46a6a', desc: '防御 -15%，减伤 -8%。', stats: { defMult: -0.15, dmgReduce: -0.08 } }
  ];
  Data.getExploreBuff = function (id) {
    return Data.EXPLORE_BUFFS.find((b) => b.id === id) || null;
  };
})(typeof window !== 'undefined' ? window : globalThis);
