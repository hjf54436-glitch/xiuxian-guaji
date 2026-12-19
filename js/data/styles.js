(function (global) {
  'use strict';
  const Data = global.XianTu.Data;

  /**
   * 主动战斗技能表（20 个，完全自由搭配，不再绑定固定流派套装）
   * tags: 描述性标签（影响对应伤害词条：斩击/雷霆/火焰/寒冰/剧毒/体魄/护盾/召唤/血祭/连击）
   */
  const activeSkills = [
    { id: 'act_qi_slash', name: '灵气斩', tags: ['斩击'], mpCost: 12, cd: 1, mult: 1.35, desc: '凝聚灵气挥出气刃，造成 135% 攻击伤害。' },
    { id: 'act_wind_thrust', name: '疾风连刺', tags: ['斩击', '连击'], mpCost: 16, cd: 2, hits: 2, mult: 0.78, gainIntent: 1, desc: '极速连刺 2 下，每次 78% 伤害，叠 1 层【锐意】（+6%攻）。' },
    { id: 'act_luoxia_cut', name: '分光剑影', tags: ['斩击', '连击'], mpCost: 26, cd: 3, hits: 3, mult: 0.68, critBonus: 0.15, gainIntent: 1, desc: '分化 3 击，每击 68% 伤害（暴击 +15%），叠 1 层【锐意】。' },
    { id: 'act_myriad_sword', name: '万剑归宗', tags: ['斩击', '爆发'], mpCost: 42, cd: 4, mult: 2.15, consumeIntent: true, intentBonusPerStack: 0.24, armorPenBonus: 0.25, desc: '造成 215% 伤害（破甲 +25%），消耗全部【锐意】每层 +24% 伤害。' },
    { id: 'act_summon_sword', name: '御剑飞灵', tags: ['召唤', '斩击'], mpCost: 24, cd: 4, summonTurns: 4, summonMult: 0.55, mult: 0.90, desc: '造成 90% 伤害，并唤出飞剑伴随 4 回合（每回合自动造成 55% 伤害）。' },
    { id: 'act_palm_thunder', name: '掌心引雷', tags: ['雷霆'], mpCost: 20, cd: 2, mult: 1.58, shockTurns: 2, desc: '造成 158% 雷伤并附加 2 回合【感电】（易伤 +12%）。' },
    { id: 'act_thunder_net', name: '紫霄雷印', tags: ['雷霆', '连击'], mpCost: 28, cd: 3, hits: 2, mult: 0.96, shockTurns: 3, desc: '连落两道紫雷，各 96% 伤害并令目标【感电】3 回合。' },
    { id: 'act_nine_thunder', name: '九霄神雷', tags: ['雷霆', '爆发'], mpCost: 38, cd: 4, mult: 2.45, armorPenBonus: 0.30, stunChance: 0.25, desc: '245% 雷伤（破甲 +30%），25% 几率眩晕敌人 1 回合。' },
    { id: 'act_flame_slash', name: '烈焰焚斩', tags: ['火焰', '斩击'], mpCost: 18, cd: 2, mult: 1.28, burnStacks: 2, desc: '造成 128% 火伤并附加 2 层【灼烧】（每回合持续高额火伤）。' },
    { id: 'act_fire_lotus', name: '焚天火莲', tags: ['火焰', '爆发'], mpCost: 34, cd: 4, mult: 1.85, burnStacks: 3, detonateBurn: true, desc: '造成 185% 伤害，叠加 3 层【灼烧】后立即引爆全部灼烧！' },
    { id: 'act_ice_lance', name: '玄冰锥', tags: ['寒冰'], mpCost: 16, cd: 2, mult: 1.32, chillStacks: 1, critBonus: 0.10, desc: '造成 132% 冰伤（暴击 +10%）并附 1 层【寒霜】（3层冰冻）。' },
    { id: 'act_frost_nova', name: '霜寒新星', tags: ['寒冰', '控制'], mpCost: 30, cd: 3, mult: 1.40, chillStacks: 2, shieldHpPct: 0.16, desc: '造成 140% 冰伤、附 2 层【寒霜】并获得 16% 气血护盾。' },
    { id: 'act_poison_palm', name: '碧磷毒砂', tags: ['剧毒'], mpCost: 16, cd: 2, mult: 1.15, poisonStacks: 2, desc: '造成 115% 伤害并叠加 2 层【中毒】。' },
    { id: 'act_herb_heal', name: '百草回春诀', tags: ['剧毒', '续航'], mpCost: 22, cd: 3, healPct: 0.24, poisonStacks: 1, mult: 0.65, desc: '回复 24% 最大气血，散出药雾造成 65% 伤害并附 1 层【中毒】。' },
    { id: 'act_venom_burst', name: '幽冥蚀魂爆', tags: ['剧毒', '爆发'], mpCost: 34, cd: 4, mult: 1.40, detonatePoison: true, lifestealBonus: 0.25, desc: '引爆目标全部【中毒】并额外附带 25% 吸血。' },
    { id: 'act_turtle_guard', name: '玄龟铁壁', tags: ['护盾', '体魄'], mpCost: 18, cd: 3, shieldHpPct: 0.30, healPct: 0.08, mult: 0.85, desc: '获得 30% 最大气血护盾并回复 8% 气血，震击造成 85% 伤害。' },
    { id: 'act_mountain_fist', name: '震岳崩拳', tags: ['体魄'], mpCost: 22, cd: 3, mult: 1.25, defScale: 1.50, desc: '造成（125% 攻击 + 150% 防御）的重击。' },
    { id: 'act_iron_roar', name: '不动明王印', tags: ['护盾', '体魄'], mpCost: 30, cd: 4, shieldHpPct: 0.38, buffThorns: 0.35, desc: '凝聚 38% 气血护盾，本场额外提升 35% 反伤。' },
    { id: 'act_shield_slam', name: '灵盾爆破', tags: ['护盾', '爆发'], mpCost: 24, cd: 3, mult: 0.90, consumeShieldMult: 1.85, desc: '引爆自身全部护盾，造成（90% 攻击 + 185% 护盾值）的巨额伤害！' },
    { id: 'act_blood_blade', name: '血祭狂刃', tags: ['血祭', '斩击'], mpCost: 0, hpCostPct: 0.12, cd: 2, mult: 2.10, lifestealBonus: 0.18, desc: '消耗 12% 气血（0蓝耗），造成 210% 伤害并附 18% 吸血。' },
    { id: 'act_prismatic', name: '万象归一', tags: ['爆发', '雷霆', '火焰', '寒冰'], mpCost: 32, cd: 3, mult: 1.35, perAilmentMult: 0.35, desc: '造成 135% 伤害；敌人身上每种异常状态使本击额外 +35% 伤害！' },
    { id: 'act_chain_lightning', name: '奔雷连弧', tags: ['雷霆', '连击'], mpCost: 26, cd: 3, hits: 3, mult: 0.62, shockTurns: 2, desc: '连击 3 道雷弧，每次 62% 伤害并附加【感电】2 回合。' },
    { id: 'act_frost_barrage', name: '万冰齐发', tags: ['寒冰', '连击'], mpCost: 28, cd: 3, hits: 4, mult: 0.52, chillStacks: 2, desc: '连发 4 枚冰针，每枚 52% 伤害，共附加 2 层【寒霜】。' },
    { id: 'act_life_drain', name: '吸星大法', tags: ['剧毒', '续航', '血祭'], mpCost: 14, cd: 3, mult: 1.45, lifestealBonus: 0.65, mpRestore: 18, desc: '造成 145% 伤害，回复造成伤害 65% 的气血，并吸取 18 点灵力！' },
    { id: 'act_meteor_fall', name: '天火陨星', tags: ['火焰', '爆发'], mpCost: 46, cd: 5, mult: 2.75, armorPenBonus: 0.22, burnStacks: 3, desc: '召天火坠落，造成 275% 伤害（破甲 +22%）并附加 3 层【灼烧】。' },
    { id: 'act_soul_spirit', name: '唤灵青鸾', tags: ['召唤', '续航'], mpCost: 28, cd: 4, summonTurns: 4, summonMult: 0.42, summonHealPct: 0.05, shieldHpPct: 0.14, desc: '唤出青鸾伴随 4 回合（每回合自动造成 42% 伤害并回血 5%），获 14% 护盾。' }
  ];

  Data.ACTIVE_SKILLS = {};
  Data.ACTIVE_SKILL_LIST = activeSkills;
  activeSkills.forEach((s) => { Data.ACTIVE_SKILLS[s.id] = s; });

  /**
   * 辅助符文（Support Gems）— 每个主动技能可链接 2 枚，自由改变技能形态！
   */
  const supports = [
    { id: 'sup_multicast', name: '多重施法', rarity: 'spirit', price: 160, desc: '攻击次数 +1，单次伤害 ×0.68，蓝耗 ×1.35。', mod: { addHits: 1, dmgMult: 0.68, mpMult: 1.35 } },
    { id: 'sup_poison', name: '淬毒附魔', rarity: 'common', price: 90, desc: '技能额外附加 2 层【中毒】，伤害 ×0.88。', mod: { addPoison: 2, dmgMult: 0.88 } },
    { id: 'sup_burn', name: '灼热附魔', rarity: 'common', price: 95, desc: '技能额外附加 2 层【灼烧】，蓝耗 ×1.2。', mod: { addBurn: 2, mpMult: 1.2 } },
    { id: 'sup_shock', name: '引雷附魔', rarity: 'common', price: 95, desc: '技能额外附加 2 回合【感电】，蓝耗 ×1.2。', mod: { addShock: 2, mpMult: 1.2 } },
    { id: 'sup_chill', name: '寒霜附魔', rarity: 'common', price: 95, desc: '技能额外附加 1 层【寒霜】，蓝耗 ×1.2。', mod: { addChill: 1, mpMult: 1.2 } },
    { id: 'sup_brutality', name: '残暴增幅', rarity: 'spirit', price: 180, desc: '直接伤害 +40%，但该技能无法施加任何异常状态。', mod: { dmgMult: 1.40, noAilments: true } },
    { id: 'sup_haste', name: '极速吟唱', rarity: 'spirit', price: 190, desc: '冷却 -1 回合（最低 1），伤害 ×0.84。', mod: { cdDelta: -1, dmgMult: 0.84 } },
    { id: 'sup_efficiency', name: '节能运转', rarity: 'common', price: 85, desc: '灵力消耗 -40%。', mod: { mpMult: 0.60 } },
    { id: 'sup_leech', name: '嗜血汲取', rarity: 'spirit', price: 150, desc: '该技能额外 +20% 吸血，伤害 ×0.92。', mod: { addLifesteal: 0.20, dmgMult: 0.92 } },
    { id: 'sup_pierce', name: '破甲锋芒', rarity: 'spirit', price: 170, desc: '该技能额外 +30% 破甲、+22% 暴伤。', mod: { addPen: 0.30, addCritMult: 0.22 } },
    { id: 'sup_sniper', name: '精准狙击', rarity: 'spirit', price: 165, desc: '该技能暴击率 +22%，蓝耗 ×1.2。', mod: { addCrit: 0.22, mpMult: 1.2 } },
    { id: 'sup_fortify', name: '护盾转化', rarity: 'spirit', price: 175, desc: '造成伤害的 22% 转化为自身护盾。', mod: { shieldOnHitPct: 0.22 } },
    { id: 'sup_crit_detonate', name: '暴击引爆', rarity: 'mystic', price: 380, desc: '该技能暴击时，额外引爆敌人 2 层中毒或灼烧！', mod: { critDetonate: true } },
    { id: 'sup_execute', name: '处决斩杀', rarity: 'spirit', price: 160, desc: '对气血低于 35% 的敌人伤害 +58%。', mod: { executeMult: 1.58 } },
    { id: 'sup_overcharge', name: '过载爆发', rarity: 'mystic', price: 360, desc: '直接伤害 +52%，但冷却 +1 回合、蓝耗 ×1.3。', mod: { dmgMult: 1.52, cdDelta: 1, mpMult: 1.30 } },
    { id: 'sup_cull', name: '终结之印', rarity: 'mystic', price: 420, desc: '目标受击后若气血低于 12%，直接斩杀！', mod: { cullPct: 0.12 } },
    { id: 'sup_mana_leech', name: '汲灵魔印', rarity: 'spirit', price: 155, desc: '该技能命中后回复 14 点灵力，伤害 ×0.92。', mod: { mpOnHit: 14, dmgMult: 0.92 } },
    { id: 'sup_chain_crit', name: '会心连携', rarity: 'spirit', price: 195, desc: '该技能若触发暴击，冷却额外 -1 回合（最低 1），蓝耗 ×1.15。', mod: { critCdr: 1, mpMult: 1.15 } }
  ];

  Data.SUPPORTS = {};
  Data.SUPPORT_LIST = supports;
  supports.forEach((s) => { Data.SUPPORTS[s.id] = s; });

  /**
   * 奇遇专属异宝特效（Unique Effects — 围绕它构建独特 Build！）
   */
  Data.UNIQUE_EFFECTS = {
    uq_auto_sword: { name: '残灵护主', desc: '每回合开始自动召唤 1 道飞剑造成 48% 攻击伤害（可触发中毒/灼烧/连击）。' },
    uq_blood_ring: { name: '燃血狂怒', desc: '每损失 10% 气血，暴击率 +5%、吸血 +3%。' },
    uq_frostfire: { name: '霜火双生', desc: '施加灼烧时 55% 几率同时附 1 层寒霜，施加寒霜时亦然。' },
    uq_devour: { name: '贪狼吞灵', desc: '击杀敌人后额外回复 15% 气血与 25% 灵力。' },
    uq_thunder_core: { name: '万劫回响', desc: '每次对处于感电状态的敌人造成伤害，回复 5% 最大灵力。' },
    uq_mirror_shell: { name: '玄龟镜甲', desc: '受击时若拥有护盾，反弹伤害翻倍！' },
    uq_chaos_dice: { name: '天机莫测', desc: '每次攻击伤害在 65% ~ 165% 间随机波动，暴伤额外 +60%。' },
    uq_overheal_shield: { name: '枯木生盾', desc: '每回合回复 5% 最大气血，溢出治疗的 55% 转化为护盾！' },
    uq_echo_cast: { name: '回响灵铃', desc: '每次施展主动技能有 28% 几率返还 50% 灵力消耗，并获 8% 气血护盾。' },
    uq_venom_spread: { name: '蚀骨易伤', desc: '敌人每有 1 层【中毒】，其受到的直接伤害额外 +2%（满25层即+50%）。' },
    uq_phoenix: { name: '涅槃重生', desc: '每场战斗首次气血归零时免疫致死，回复 45% 气血并对敌施加 4 层【灼烧】！' },
    uq_glacial_armor: { name: '玄霜庇护', desc: '敌人每有 1 层寒霜（或冰冻），你获得额外 8% 减伤与 20% 暴伤。' },
    uq_crit_shock: { name: '惊雷破空', desc: '每次暴击必附加 2 回合【感电】，并额外触发 42% 攻击的雷霆追击！' },
    uq_shield_atk: { name: '重盾化锋', desc: '当前每拥有 10% 最大气血值的护盾，本击伤害额外 +12%！' }
  };

  /**
   * 装备前后缀词条池（36 种：18 前缀 + 18 后缀）
   * - 前缀（prefix）：偏核心基础数值、元素/技能伤害、护盾与回复
   * - 后缀（suffix）：偏机制、暴击、连击、吸血、反伤、异常触发、续航与福缘
   * - T 阶（T1 最高 ~ T4）：roll 值落在对应区间越高，阶级越高
   */
  Data.RARITY_AFFIX_CAPS = {
    common: { maxPre: 1, maxSuf: 1, initTotal: 1 },
    spirit: { maxPre: 1, maxSuf: 1, initTotal: 2 },
    mystic: { maxPre: 2, maxSuf: 2, initTotal: 3 },
    earth:  { maxPre: 2, maxSuf: 2, initTotal: 4 },
    relic:  { maxPre: 2, maxSuf: 2, initTotal: 3 }
  };

  Data.AFFIXES = [
    // --- 前缀（18） ---
    { id: 'af_atk', slot: 'prefix', stat: 'atk', name: '锋锐', ranges: { common: [3, 9], spirit: [10, 24], mystic: [26, 60], earth: [65, 140], relic: [45, 105] } },
    { id: 'af_hp', slot: 'prefix', stat: 'maxHp', name: '厚土', ranges: { common: [22, 60], spirit: [65, 150], mystic: [170, 380], earth: [420, 860], relic: [260, 580] } },
    { id: 'af_def', slot: 'prefix', stat: 'def', name: '坚壁', ranges: { common: [2, 7], spirit: [7, 17], mystic: [18, 40], earth: [44, 92], relic: [28, 66] } },
    { id: 'af_mp', slot: 'prefix', stat: 'maxMp', name: '蕴灵', ranges: { common: [12, 30], spirit: [32, 72], mystic: [80, 175], earth: [190, 380], relic: [120, 250] } },
    { id: 'af_skilldmg', slot: 'prefix', stat: 'skillDmg', name: '秘法', pct: true, ranges: { common: [0.03, 0.07], spirit: [0.07, 0.14], mystic: [0.12, 0.22], earth: [0.20, 0.34], relic: [0.14, 0.26] } },
    { id: 'af_basicdmg', slot: 'prefix', stat: 'basicDmg', name: '狂舞', pct: true, ranges: { common: [0.04, 0.09], spirit: [0.09, 0.16], mystic: [0.15, 0.26], earth: [0.24, 0.40], relic: [0.16, 0.30] } },
    { id: 'af_dot', slot: 'prefix', stat: 'dotMult', name: '蚀魂', pct: true, ranges: { common: [0.04, 0.09], spirit: [0.09, 0.17], mystic: [0.15, 0.28], earth: [0.24, 0.42], relic: [0.18, 0.32] } },
    { id: 'af_final', slot: 'prefix', stat: 'finalDmg', name: '太初', pct: true, ranges: { common: [0.02, 0.04], spirit: [0.04, 0.08], mystic: [0.07, 0.13], earth: [0.12, 0.20], relic: [0.08, 0.15] } },
    { id: 'af_sword', slot: 'prefix', stat: 'swordMult', name: '剑鸣', pct: true, ranges: { common: [0.04, 0.08], spirit: [0.08, 0.15], mystic: [0.14, 0.24], earth: [0.22, 0.35], relic: [0.15, 0.26] } },
    { id: 'af_thunder', slot: 'prefix', stat: 'thunderMult', name: '雷纹', pct: true, ranges: { common: [0.04, 0.08], spirit: [0.08, 0.15], mystic: [0.14, 0.24], earth: [0.22, 0.35], relic: [0.15, 0.26] } },
    { id: 'af_burn', slot: 'prefix', stat: 'burnMult', name: '炽炎', pct: true, ranges: { common: [0.04, 0.08], spirit: [0.08, 0.15], mystic: [0.14, 0.24], earth: [0.22, 0.35], relic: [0.15, 0.26] } },
    { id: 'af_ice', slot: 'prefix', stat: 'iceMult', name: '寒霜', pct: true, ranges: { common: [0.04, 0.08], spirit: [0.08, 0.15], mystic: [0.14, 0.24], earth: [0.22, 0.35], relic: [0.15, 0.26] } },
    { id: 'af_poison', slot: 'prefix', stat: 'poisonMult', name: '淬毒', pct: true, ranges: { common: [0.05, 0.10], spirit: [0.10, 0.18], mystic: [0.16, 0.28], earth: [0.25, 0.40], relic: [0.18, 0.32] } },
    { id: 'af_sshield', slot: 'prefix', stat: 'startShieldPct', name: '结界', pct: true, ranges: { common: [0.03, 0.06], spirit: [0.06, 0.11], mystic: [0.10, 0.18], earth: [0.16, 0.26], relic: [0.12, 0.20] } },
    { id: 'af_sgain', slot: 'prefix', stat: 'shieldGain', name: '灵幕', pct: true, ranges: { common: [0.05, 0.10], spirit: [0.10, 0.18], mystic: [0.16, 0.28], earth: [0.24, 0.40], relic: [0.18, 0.30] } },
    { id: 'af_hpregen', slot: 'prefix', stat: 'hpRegenPct', name: '长生', pct: true, ranges: { common: [0.008, 0.015], spirit: [0.015, 0.025], mystic: [0.022, 0.038], earth: [0.035, 0.055], relic: [0.025, 0.042] } },
    { id: 'af_cult', slot: 'prefix', stat: 'cultMult', name: '聚灵', pct: true, ranges: { common: [0.03, 0.06], spirit: [0.06, 0.11], mystic: [0.10, 0.18], earth: [0.16, 0.28], relic: [0.12, 0.20] } },
    { id: 'af_reduce', slot: 'prefix', stat: 'dmgReduce', name: '护元', pct: true, ranges: { common: [0.015, 0.03], spirit: [0.03, 0.055], mystic: [0.05, 0.085], earth: [0.075, 0.12], relic: [0.05, 0.09] } },

    // --- 后缀（18） ---
    { id: 'af_spd', slot: 'suffix', stat: 'spd', name: '之疾风', ranges: { common: [1, 3], spirit: [3, 6], mystic: [6, 12], earth: [12, 22], relic: [8, 16] } },
    { id: 'af_ins', slot: 'suffix', stat: 'ins', name: '之明心', ranges: { common: [1, 2], spirit: [2, 5], mystic: [5, 10], earth: [10, 18], relic: [6, 14] } },
    { id: 'af_luck', slot: 'suffix', stat: 'luck', name: '之鸿运', ranges: { common: [1, 2], spirit: [2, 5], mystic: [5, 10], earth: [10, 18], relic: [6, 14] } },
    { id: 'af_crit', slot: 'suffix', stat: 'critChance', name: '之破军', pct: true, ranges: { common: [0.015, 0.03], spirit: [0.025, 0.055], mystic: [0.045, 0.085], earth: [0.07, 0.12], relic: [0.05, 0.10] } },
    { id: 'af_critm', slot: 'suffix', stat: 'critMult', name: '之诛仙', pct: true, ranges: { common: [0.06, 0.12], spirit: [0.12, 0.24], mystic: [0.22, 0.38], earth: [0.35, 0.58], relic: [0.25, 0.45] } },
    { id: 'af_combo', slot: 'suffix', stat: 'comboChance', name: '之连环', pct: true, ranges: { common: [0.02, 0.04], spirit: [0.04, 0.075], mystic: [0.06, 0.12], earth: [0.10, 0.17], relic: [0.07, 0.14] } },
    { id: 'af_life', slot: 'suffix', stat: 'lifesteal', name: '之嗜血', pct: true, ranges: { common: [0.015, 0.03], spirit: [0.03, 0.055], mystic: [0.05, 0.09], earth: [0.08, 0.13], relic: [0.06, 0.10] } },
    { id: 'af_thorns', slot: 'suffix', stat: 'thorns', name: '之荆棘', pct: true, ranges: { common: [0.04, 0.08], spirit: [0.08, 0.14], mystic: [0.12, 0.22], earth: [0.18, 0.30], relic: [0.14, 0.24] } },
    { id: 'af_pen', slot: 'suffix', stat: 'armorPen', name: '之穿甲', pct: true, ranges: { common: [0.025, 0.055], spirit: [0.05, 0.095], mystic: [0.08, 0.15], earth: [0.13, 0.22], relic: [0.09, 0.17] } },
    { id: 'af_pchance', slot: 'suffix', stat: 'poisonChance', name: '之剧毒', pct: true, ranges: { common: [0.04, 0.08], spirit: [0.08, 0.15], mystic: [0.14, 0.24], earth: [0.22, 0.34], relic: [0.15, 0.25] } },
    { id: 'af_bchance', slot: 'suffix', stat: 'burnChance', name: '之引火', pct: true, ranges: { common: [0.04, 0.08], spirit: [0.08, 0.15], mystic: [0.14, 0.24], earth: [0.22, 0.34], relic: [0.15, 0.25] } },
    { id: 'af_schance', slot: 'suffix', stat: 'shockChance', name: '之奔雷', pct: true, ranges: { common: [0.04, 0.08], spirit: [0.08, 0.14], mystic: [0.12, 0.22], earth: [0.18, 0.30], relic: [0.12, 0.22] } },
    { id: 'af_cchance', slot: 'suffix', stat: 'chillChance', name: '之冰心', pct: true, ranges: { common: [0.04, 0.08], spirit: [0.08, 0.14], mystic: [0.12, 0.22], earth: [0.18, 0.30], relic: [0.12, 0.22] } },
    { id: 'af_mpregen', slot: 'suffix', stat: 'mpRegen', name: '之回春', ranges: { common: [2, 4], spirit: [4, 9], mystic: [10, 20], earth: [22, 42], relic: [14, 28] } },
    { id: 'af_mpcost', slot: 'suffix', stat: 'mpCostReduce', name: '之节灵', pct: true, ranges: { common: [0.03, 0.06], spirit: [0.06, 0.11], mystic: [0.10, 0.16], earth: [0.14, 0.22], relic: [0.10, 0.18] } },
    { id: 'af_critmp', slot: 'suffix', stat: 'critMp', name: '之灵涌', ranges: { common: [2, 4], spirit: [4, 8], mystic: [8, 15], earth: [16, 28], relic: [10, 20] } },
    { id: 'af_killheal', slot: 'suffix', stat: 'killHealPct', name: '之饮魂', pct: true, ranges: { common: [0.03, 0.06], spirit: [0.06, 0.11], mystic: [0.10, 0.16], earth: [0.14, 0.24], relic: [0.10, 0.18] } },
    { id: 'af_drop', slot: 'suffix', stat: 'dropMult', name: '之寻宝', pct: true, ranges: { common: [0.04, 0.08], spirit: [0.08, 0.15], mystic: [0.14, 0.24], earth: [0.22, 0.36], relic: [0.16, 0.28] } }
  ];

  Data.PREFIX_AFFIXES = Data.AFFIXES.filter((a) => a.slot === 'prefix');
  Data.SUFFIX_AFFIXES = Data.AFFIXES.filter((a) => a.slot === 'suffix');

  Data.REFORGE_COST = {
    common: 35,
    spirit: 140,
    mystic: 520,
    earth: 1800,
    relic: 900
  };

  Data.getAffixDef = function (id) {
    return Data.AFFIXES.find((a) => a.id === id) || null;
  };
})(typeof window !== 'undefined' ? window : globalThis);
