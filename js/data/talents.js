(function (global) {
  'use strict';
  const Data = global.XianTu.Data;

  /**
   * 《万象道图》— 自由天赋星盘（PoE2 风格）
   * - 无强制职业/流派绑定，从中央【道心初萌】出发，沿连线自由延伸，可跨枝混搭
   * - 节点类型：start | small | notable | keystone（颠覆性机制基石）
   * - 画布坐标：1000 x 720，中心 (500, 360)
   */
  const CX = 500;
  const CY = 360;

  function polar(deg, r) {
    const rad = (deg * Math.PI) / 180;
    return { x: Math.round(CX + Math.cos(rad) * r), y: Math.round(CY + Math.sin(rad) * r) };
  }

  Data.TALENT_BRANCHES = {
    core: { name: '道心', color: '#d4af6a' },
    edge: { name: '锐锋', color: '#6eaef0' },
    mana: { name: '灵海', color: '#c58af9' },
    body: { name: '玄体', color: '#e0a96d' },
    venom: { name: '幽毒', color: '#5fb89c' },
    elem: { name: '寒炎', color: '#f08c6a' },
    fate: { name: '造化', color: '#e295b3' }
  };

  const nodes = [];
  const edges = [];

  function add(id, name, branch, kind, deg, r, stats, desc, keystoneId) {
    const pos = r === 0 ? { x: CX, y: CY } : polar(deg, r);
    nodes.push({ id, name, branch, kind, x: pos.x, y: pos.y, stats: stats || {}, desc: desc || '', keystone: keystoneId || null });
  }
  function link(a, b) {
    edges.push([a, b]);
  }

  // 中央起点
  add('t_start', '道心初萌', 'core', 'start', 0, 0, { atk: 4, maxHp: 20, maxMp: 10 }, '万法归一的起点，可向六方任意延展。');

  // --- 1. 锐锋（左上 -150°）暴击 / 连击 / 破甲 ---
  add('e1', '利刃', 'edge', 'small', -150, 82, { atkMult: 0.06 }, '');
  add('e2', '疾影', 'edge', 'small', -168, 145, { comboChance: 0.04, spd: 3 }, '');
  add('e3', '寻隙', 'edge', 'small', -132, 145, { critChance: 0.04 }, '');
  add('e4', '连环步', 'edge', 'notable', -172, 215, { comboChance: 0.08, basicDmg: 0.14 }, '普攻更易触发追击。');
  add('e5', '穿云劲', 'edge', 'small', -150, 195, { armorPen: 0.08, swordMult: 0.08 }, '');
  add('e6', '诛心', 'edge', 'notable', -128, 215, { critChance: 0.07, critMult: 0.28 }, '大幅强化暴击收益。');
  add('e7', '破军锋', 'edge', 'small', -150, 265, { atkMult: 0.10, armorPen: 0.10 }, '');
  add('e8', '剑胆', 'edge', 'small', -164, 300, { critMult: 0.18, spd: 5 }, '');
  add('ek1', '【基石】以战养战', 'edge', 'keystone', -175, 345, {}, '连击率翻倍，且每次连击本场攻击 +4%（最多 10 层）；但暴击率上限锁定为 35%。', 'ks_frenzy_combo');
  add('ek2', '【基石】一击必杀', 'edge', 'keystone', -126, 315, {}, '失去连击能力，将所有连击率 ×1.6 转化为暴击伤害；暴击额外附带 35% 破甲。', 'ks_one_strike');
  link('t_start', 'e1'); link('e1', 'e2'); link('e1', 'e3'); link('e1', 'e5');
  link('e2', 'e4'); link('e3', 'e6'); link('e5', 'e7'); link('e4', 'e8');
  link('e8', 'ek1'); link('e7', 'ek2'); link('e6', 'ek2'); link('e4', 'e7');

  // --- 2. 灵海（右上 -90° -> -30°，放到 -90° 正上）灵力 / 回蓝 / 技能伤 ---
  add('m1', '纳灵', 'mana', 'small', -90, 82, { mpMult: 0.10, mpRegen: 3 }, '');
  add('m2', '涌泉', 'mana', 'small', -108, 145, { mpRegenMult: 0.16, mpRegen: 5 }, '');
  add('m3', '秘术', 'mana', 'small', -72, 145, { skillDmg: 0.10 }, '');
  add('m4', '灵渊', 'mana', 'notable', -106, 215, { mpMult: 0.22, critMp: 10 }, '大幅扩容灵海并暴击回蓝。');
  add('m5', '雷息', 'mana', 'small', -90, 190, { thunderMult: 0.12, shockChance: 0.08 }, '');
  add('m6', '节能诀', 'mana', 'notable', -74, 215, { mpCostReduce: 0.18, skillDmg: 0.12 }, '降低所有主动技能灵力消耗。');
  add('m7', '天雷引', 'mana', 'small', -90, 255, { thunderMult: 0.15, armorPen: 0.08 }, '');
  add('m8', '气海无涯', 'mana', 'small', -100, 290, { mpMult: 0.15, ins: 5 }, '');
  add('mk1', '【基石】以灵代血', 'mana', 'keystone', -108, 325, {}, '受到伤害的 40% 优先由当前灵力承受（每 1 点灵力抵 1.2 伤害）。', 'ks_mom');
  add('mk2', '【基石】大法源流', 'mana', 'keystone', -72, 315, {}, '主动技能蓝耗 +50%，但每消耗 1 点灵力，本次技能额外 +1.5% 最终伤害！', 'ks_archmage');
  link('t_start', 'm1'); link('m1', 'm2'); link('m1', 'm3'); link('m1', 'm5');
  link('m2', 'm4'); link('m3', 'm6'); link('m5', 'm7'); link('m4', 'm8');
  link('m8', 'mk1'); link('m7', 'mk2'); link('m6', 'mk2');

  // --- 3. 寒炎（右上 -30°）火焰 / 寒冰 / 感电 / 异常联动 ---
  add('el1', '五行感', 'elem', 'small', -30, 82, { burnMult: 0.08, iceMult: 0.08 }, '');
  add('el2', '炙炎', 'elem', 'small', -48, 145, { burnChance: 0.12, burnMult: 0.14 }, '');
  add('el3', '凝霜', 'elem', 'small', -12, 145, { chillChance: 0.12, iceMult: 0.14 }, '');
  add('el4', '业火', 'elem', 'notable', -48, 215, { burnMult: 0.28, dotMult: 0.12 }, '强化灼烧与持续伤害。');
  add('el5', '交融', 'elem', 'small', -30, 195, { shockChance: 0.10, dotMult: 0.10 }, '');
  add('el6', '凛冬', 'elem', 'notable', -12, 215, { iceMult: 0.25, dmgReduce: 0.05 }, '强化寒冰并略增防御。');
  add('el7', '异象', 'elem', 'small', -30, 265, { dotMult: 0.16, ins: 4 }, '');
  add('el8', '霜华', 'elem', 'small', -14, 295, { chillChance: 0.15, critChance: 0.04 }, '');
  add('elk1', '【基石】元素交响', 'elem', 'keystone', -48, 320, {}, '敌人同时拥有 2 种及以上异常状态（毒/烧/感电/寒霜）时，你对其总伤害 +40%！', 'ks_elemental_harmony');
  add('elk2', '【基石】碎冰极寒', 'elem', 'keystone', -6, 350, {}, '敌方处于【冰冻】时受到的暴击率 +35%，且被暴击时额外触发 60% 攻击的寒冰爆发。', 'ks_shatter');
  link('t_start', 'el1'); link('el1', 'el2'); link('el1', 'el3'); link('el1', 'el5');
  link('el2', 'el4'); link('el3', 'el6'); link('el5', 'el7'); link('el6', 'el8');
  link('el4', 'elk1'); link('el7', 'elk1'); link('el8', 'elk2');

  // --- 4. 幽毒（右下 +30°）中毒 / 持续 / 吸血 / 血祭 ---
  add('v1', '淬毒', 'venom', 'small', 30, 82, { poisonChance: 0.14, poisonMult: 0.10 }, '');
  add('v2', '蚀骨', 'venom', 'small', 12, 145, { poisonMult: 0.18, dotMult: 0.10 }, '');
  add('v3', '嗜血', 'venom', 'small', 48, 145, { lifesteal: 0.04, hpMult: 0.06 }, '');
  add('v4', '剧毒蔓延', 'venom', 'notable', 12, 215, { poisonChance: 0.20, poisonMult: 0.28 }, '极易叠毒并大幅增伤。');
  add('v5', '衰弱', 'venom', 'small', 30, 195, { dmgReduce: 0.04, dotMult: 0.12 }, '');
  add('v6', '血海', 'venom', 'notable', 48, 215, { lifesteal: 0.08, hpMult: 0.14 }, '强力续航与气血上限。');
  add('v7', '腐化', 'venom', 'small', 30, 265, { poisonMult: 0.22, armorPen: 0.06 }, '');
  add('v8', '生生不息', 'venom', 'small', 16, 295, { killHealPct: 0.08, hpRegenPct: 0.02 }, '');
  add('vk1', '【基石】万毒同源', 'venom', 'keystone', 6, 350, {}, '直接击中伤害 -35%，但所有攻击必附 1 层中毒；毒伤 +110% 且上限扩至 25 层！', 'ks_toxic_mastery');
  add('vk2', '【基石】血祭燃魂', 'venom', 'keystone', 48, 320, { lifesteal: 0.22, hpMult: 0.25 }, '移除所有技能灵力消耗，改为消耗等量 35% 的气血（无视蓝量不足）！', 'ks_blood_magic');
  link('t_start', 'v1'); link('v1', 'v2'); link('v1', 'v3'); link('v1', 'v5');
  link('v2', 'v4'); link('v3', 'v6'); link('v5', 'v7'); link('v4', 'v8');
  link('v8', 'vk1'); link('v7', 'vk1'); link('v6', 'vk2');

  // --- 5. 玄体（正下 +90°）气血 / 防御 / 护盾 / 反伤 ---
  add('b1', '固本', 'body', 'small', 90, 82, { hpMult: 0.08, defMult: 0.08 }, '');
  add('b2', '铁骨', 'body', 'small', 72, 145, { defMult: 0.14, dmgReduce: 0.04 }, '');
  add('b3', '荆棘', 'body', 'small', 108, 145, { thorns: 0.14 }, '');
  add('b4', '玄盾', 'body', 'notable', 74, 215, { startShieldPct: 0.16, shieldGain: 0.22 }, '开局护盾并强化护盾获取。');
  add('b5', '厚德', 'body', 'small', 90, 190, { hpMult: 0.14, hpRegenPct: 0.02 }, '');
  add('b6', '反震', 'body', 'notable', 106, 215, { thorns: 0.28, defMult: 0.12 }, '反伤流核心专精。');
  add('b7', '镇岳', 'body', 'small', 90, 255, { dmgReduce: 0.07, defMult: 0.14 }, '');
  add('b8', '长生体', 'body', 'small', 100, 290, { hpMult: 0.16, hpRegenPct: 0.03 }, '');
  add('bk1', '【基石】以守代攻', 'body', 'keystone', 72, 315, { critMult: -0.25 }, '将 48% 总防御力转化为额外攻击力！', 'ks_def_to_atk');
  add('bk2', '【基石】不动如山', 'body', 'keystone', 108, 325, { defMult: 0.35, dmgReduce: 0.22, thorns: 0.60 }, '身法固定视为 1（必然先手让敌），换取极致的坦度与反伤！', 'ks_immovable');
  link('t_start', 'b1'); link('b1', 'b2'); link('b1', 'b3'); link('b1', 'b5');
  link('b2', 'b4'); link('b3', 'b6'); link('b5', 'b7'); link('b6', 'b8');
  link('b4', 'bk1'); link('b7', 'bk1'); link('b8', 'bk2');

  // --- 6. 造化（左下 +150°）冷却 / 低血 / 修炼 / 福缘 ---
  add('f1', '悟道', 'fate', 'small', 150, 82, { cultMult: 0.12, ins: 3 }, '');
  add('f2', '气运', 'fate', 'small', 132, 145, { luck: 5, dropMult: 0.12 }, '');
  add('f3', '灵动', 'fate', 'small', 168, 145, { spd: 5, finalDmg: 0.06 }, '');
  add('f4', '聚宝', 'fate', 'notable', 128, 215, { stoneMult: 0.24, dropMult: 0.20, luck: 6 }, '大幅提升掉宝与灵石收益。');
  add('f5', '明镜', 'fate', 'small', 150, 195, { cultMult: 0.18, breakBonus: 0.04 }, '');
  add('f6', '绝境', 'fate', 'notable', 172, 215, { finalDmg: 0.10, critChance: 0.05 }, '全面强化输出能力。');
  add('f7', '瞬息', 'fate', 'small', 150, 265, { skillDmg: 0.12, spd: 6 }, '');
  add('f8', '天佑', 'fate', 'small', 164, 300, { luck: 8, breakBonus: 0.05 }, '');
  add('fk1', '【基石】苦尽甘来', 'fate', 'keystone', 126, 315, {}, '气血每损失 10%，获得 +7% 最终伤害与 +3% 减伤（低血反杀流！）。', 'ks_low_life');
  add('fk2', '【基石】法随心动', 'fate', 'keystone', 175, 345, { cdr: 1, mpRegenMult: -0.25 }, '所有主动技能冷却 -1 回合（最低 1）！', 'ks_quick_cast');
  link('t_start', 'f1'); link('f1', 'f2'); link('f1', 'f3'); link('f1', 'f5');
  link('f2', 'f4'); link('f3', 'f6'); link('f5', 'f7'); link('f6', 'f8');
  link('f4', 'fk1'); link('f7', 'fk1'); link('f8', 'fk2');

  // --- 跨枝混搭专精（6 枚：坐落于六方交汇处，奖励自由跨系构筑） ---
  add('h_em', '雷刃合流', 'edge', 'notable', -120, 158, { swordMult: 0.14, thunderMult: 0.14, critMp: 6 }, '锐锋与灵海交汇，暴击回蓝兼增雷斩伤害。');
  add('h_mel', '元素风暴', 'mana', 'notable', -60, 158, { skillDmg: 0.12, shockChance: 0.08, burnChance: 0.08, chillChance: 0.08 }, '灵海与寒炎交汇，全面强化元素触发。');
  add('h_elv', '冰毒交蚀', 'elem', 'notable', 0, 168, { dotMult: 0.18, poisonChance: 0.10, chillChance: 0.10 }, '寒炎与幽毒交汇，令持续伤害与寒霜并进。');
  add('h_vb', '血盾共生', 'venom', 'notable', 60, 158, { lifesteal: 0.06, startShieldPct: 0.10, hpMult: 0.10 }, '幽毒与玄体交汇，兼顾吸血与开局护盾。');
  add('h_bf', '厚积薄发', 'body', 'notable', 120, 158, { shieldGain: 0.18, defMult: 0.12, cultMult: 0.10 }, '玄体与造化交汇，护盾、防御与修炼并重。');
  add('h_fe', '瞬影夺魄', 'fate', 'notable', 180, 168, { comboChance: 0.06, critMult: 0.20, spd: 6 }, '造化与锐锋交汇，强化连击与暴伤爆发。');

  // --- 内环补强小节点（6 枚：填充六方中轴，保持星盘舒朗易读） ---
  add('e9', '御剑灵心', 'edge', 'small', -150, 138, { skillDmg: 0.08, critChance: 0.03 }, '');
  add('m9', '源源不绝', 'mana', 'small', -90, 136, { mpRegen: 6, mpCostReduce: 0.06 }, '');
  add('el9', '霜火亲和', 'elem', 'small', -30, 138, { burnMult: 0.10, iceMult: 0.10, dotMult: 0.06 }, '');
  add('v9', '毒血沸腾', 'venom', 'small', 30, 138, { poisonMult: 0.12, lifesteal: 0.03 }, '');
  add('b9', '不动护心', 'body', 'small', 90, 136, { startShieldPct: 0.08, shieldGain: 0.10 }, '');
  add('f9', '灵机一动', 'fate', 'small', 150, 138, { ins: 4, luck: 4, finalDmg: 0.04 }, '');

  link('e1', 'e9'); link('e9', 'e5');
  link('m1', 'm9'); link('m9', 'm5');
  link('el1', 'el9'); link('el9', 'el5');
  link('v1', 'v9'); link('v9', 'v5');
  link('b1', 'b9'); link('b9', 'b5');
  link('f1', 'f9'); link('f9', 'f5');

  // --- 跨枝连接桥（经由混搭专精节点） ---
  link('e3', 'h_em'); link('h_em', 'm2');
  link('m3', 'h_mel'); link('h_mel', 'el2');
  link('el3', 'h_elv'); link('h_elv', 'v2');
  link('v3', 'h_vb'); link('h_vb', 'b2');
  link('b3', 'h_bf'); link('h_bf', 'f2');
  link('f3', 'h_fe'); link('h_fe', 'e2');

  // --- 内环六芒星通道（6 枚：鼓励早期跨枝探索） ---
  add('hs_em', '灵锋初引', 'edge', 'small', -120, 106, { atkMult: 0.04, mpMult: 0.06 }, '');
  add('hs_mel', '星火凝灵', 'mana', 'small', -60, 106, { skillDmg: 0.05, mpRegen: 3 }, '');
  add('hs_elv', '寒瘴交织', 'elem', 'small', 0, 106, { dotMult: 0.06, iceMult: 0.06 }, '');
  add('hs_vb', '血脉滋养', 'venom', 'small', 60, 106, { hpMult: 0.05, lifesteal: 0.02 }, '');
  add('hs_bf', '玄心定神', 'body', 'small', 120, 106, { defMult: 0.06, cultMult: 0.06 }, '');
  add('hs_fe', '机锋暗藏', 'fate', 'small', 180, 106, { critChance: 0.02, luck: 3 }, '');
  link('e1', 'hs_em'); link('hs_em', 'h_em'); link('hs_em', 'm1');
  link('m1', 'hs_mel'); link('hs_mel', 'h_mel'); link('hs_mel', 'el1');
  link('el1', 'hs_elv'); link('hs_elv', 'h_elv'); link('hs_elv', 'v1');
  link('v1', 'hs_vb'); link('hs_vb', 'h_vb'); link('hs_vb', 'b1');
  link('b1', 'hs_bf'); link('hs_bf', 'h_bf'); link('hs_bf', 'f1');
  link('f1', 'hs_fe'); link('hs_fe', 'h_fe'); link('hs_fe', 'e1');

  // --- 外环六方专精星团（每枝 2 小节点 + 1 专精 = 18 枚） ---
  add('e10', '破空斩', 'edge', 'small', -159, 342, { swordMult: 0.14, atkMult: 0.08 }, '');
  add('e11', '追魂步', 'edge', 'small', -141, 342, { critChance: 0.05, comboChance: 0.04 }, '');
  add('en3', '剑意通玄', 'edge', 'notable', -150, 408, { swordMult: 0.22, critMult: 0.26, armorPen: 0.12 }, '极致的剑道专精，斩击与暴击破甲兼备。');
  link('e7', 'e10'); link('e7', 'e11'); link('e10', 'en3'); link('e11', 'en3');

  add('m10', '聚灵渊', 'mana', 'small', -99, 342, { mpMult: 0.16, mpRegenMult: 0.12 }, '');
  add('m11', '法相威', 'mana', 'small', -81, 342, { skillDmg: 0.12, thunderMult: 0.12 }, '');
  add('mn3', '元灵归宗', 'mana', 'notable', -90, 408, { skillDmg: 0.20, mpCostReduce: 0.10, critMp: 12 }, '大幅强化法术输出并稳固灵力循环。');
  link('m7', 'm10'); link('m7', 'm11'); link('m10', 'mn3'); link('m11', 'mn3');

  add('el10', '焚心焰', 'elem', 'small', -39, 342, { burnMult: 0.18, burnChance: 0.10 }, '');
  add('el11', '冰魄魂', 'elem', 'small', -21, 342, { iceMult: 0.18, chillChance: 0.10 }, '');
  add('eln3', '五行轮转', 'elem', 'notable', -30, 408, { dotMult: 0.22, burnMult: 0.20, iceMult: 0.20 }, '冰火相济，令元素与持续伤害同步跃升。');
  link('el7', 'el10'); link('el7', 'el11'); link('el10', 'eln3'); link('el11', 'eln3');

  add('v10', '腐骨瘴', 'venom', 'small', 21, 342, { poisonMult: 0.18, poisonChance: 0.12 }, '');
  add('v11', '噬魂血', 'venom', 'small', 39, 342, { lifesteal: 0.05, killHealPct: 0.06 }, '');
  add('vn3', '九幽毒体', 'venom', 'notable', 30, 408, { poisonMult: 0.30, dotMult: 0.18, hpMult: 0.12 }, '以毒养身，极大幅度强化剧毒与生存。');
  link('v7', 'v10'); link('v7', 'v11'); link('v10', 'vn3'); link('v11', 'vn3');

  add('b10', '金钟罩', 'body', 'small', 81, 342, { startShieldPct: 0.12, shieldGain: 0.16 }, '');
  add('b11', '金刚身', 'body', 'small', 99, 342, { defMult: 0.16, dmgReduce: 0.05 }, '');
  add('bn3', '不灭圣躯', 'body', 'notable', 90, 408, { hpMult: 0.22, defMult: 0.18, thorns: 0.24 }, '体修外环至境，厚血高防兼备反震。');
  link('b7', 'b10'); link('b7', 'b11'); link('b10', 'bn3'); link('b11', 'bn3');

  add('f10', '天运筹', 'fate', 'small', 141, 342, { dropMult: 0.16, stoneMult: 0.16 }, '');
  add('f11', '绝处生', 'fate', 'small', 159, 342, { finalDmg: 0.06, critMult: 0.16 }, '');
  add('fn3', '大道独尊', 'fate', 'notable', 150, 408, { finalDmg: 0.12, cultMult: 0.18, breakBonus: 0.06 }, '全面拔高伤害、修炼效率与破境机缘。');
  link('f7', 'f10'); link('f7', 'f11'); link('f10', 'fn3'); link('f11', 'fn3');

  // --- 中外环跨枝专精（6 枚：打通相邻专精节点） ---
  add('h2_em', '雷霆御剑', 'edge', 'notable', -117, 266, { swordMult: 0.14, thunderMult: 0.14, armorPen: 0.08 }, '中环剑雷交汇，兼顾穿透与法武双修。');
  add('h2_mel', '星焰雷鸣', 'mana', 'notable', -60, 266, { thunderMult: 0.14, burnMult: 0.14, mpCostReduce: 0.08 }, '中环灵焰交汇，强化元素爆发与省蓝。');
  add('h2_elv', '霜毒噬魂', 'elem', 'notable', 0, 266, { iceMult: 0.14, poisonMult: 0.16, dotMult: 0.12 }, '中环冰毒交汇，稳步放大寒霜与毒伤。');
  add('h2_vb', '血甲荆棘', 'venom', 'notable', 60, 266, { lifesteal: 0.05, thorns: 0.22, startShieldPct: 0.10 }, '中环毒体交汇，吸血反伤护盾三位一体。');
  add('h2_bf', '禅定归元', 'body', 'notable', 117, 266, { hpRegenPct: 0.03, shieldGain: 0.18, cultMult: 0.14 }, '中环体道交汇，强化续航护盾与打坐悟道。');
  add('h2_fe', '破命惊鸿', 'fate', 'notable', 180, 266, { comboChance: 0.06, finalDmg: 0.08, basicDmg: 0.14 }, '中环道锋交汇，大幅增强普攻追击与终伤。');
  link('e6', 'h2_em'); link('h2_em', 'm4');
  link('m6', 'h2_mel'); link('h2_mel', 'el4');
  link('el6', 'h2_elv'); link('h2_elv', 'v4');
  link('v6', 'h2_vb'); link('h2_vb', 'b4');
  link('b6', 'h2_bf'); link('h2_bf', 'f4');
  link('f6', 'h2_fe'); link('h2_fe', 'e4');

  // --- 最外环大道冠冕（6 枚：连接六方基石/外环星团的终极混搭通道） ---
  add('h3_em', '天剑惊雷', 'mana', 'notable', -117, 422, { critMult: 0.22, skillDmg: 0.14, thunderMult: 0.16 }, '外环剑雷冠冕，大幅拔高暴击法术上限。');
  add('h3_mel', '混沌法源', 'elem', 'notable', -60, 422, { finalDmg: 0.09, shockChance: 0.10, burnChance: 0.10 }, '外环元素冠冕，统筹全系异常与终伤。');
  add('h3_elv', '永冻剧瘴', 'venom', 'notable', 0, 422, { dotMult: 0.22, poisonMult: 0.20, chillChance: 0.12 }, '外环寒毒冠冕，极寒与剧毒双重侵蚀。');
  add('h3_vb', '魔躯不朽', 'body', 'notable', 60, 422, { hpMult: 0.20, lifesteal: 0.06, dmgReduce: 0.06 }, '外环血体冠冕，令残血续航坚如磐石。');
  add('h3_bf', '太虚承天', 'fate', 'notable', 117, 422, { defMult: 0.18, dropMult: 0.18, breakBonus: 0.05 }, '外环体道冠冕，守御之余倍增机缘。');
  add('h3_fe', '无影绝杀', 'edge', 'notable', 180, 422, { atkMult: 0.14, critChance: 0.06, spd: 8 }, '外环锋道冠冕，攻速暴击极致凌厉。');
  link('ek2', 'h3_em'); link('h3_em', 'mk1');
  link('mk2', 'h3_mel'); link('h3_mel', 'elk1');
  link('elk2', 'h3_elv'); link('h3_elv', 'vk1');
  link('vk2', 'h3_vb'); link('h3_vb', 'bk1');
  link('bk2', 'h3_bf'); link('h3_bf', 'fk1');
  link('fk2', 'h3_fe'); link('h3_fe', 'ek1');

  Data.TALENT_NODES = nodes;
  Data.TALENT_EDGES = edges;
  Data.TALENT_MAP = {};
  Data.TALENT_ADJ = {};
  nodes.forEach((n) => {
    Data.TALENT_MAP[n.id] = n;
    Data.TALENT_ADJ[n.id] = [];
  });
  edges.forEach(([a, b]) => {
    if (Data.TALENT_ADJ[a] && Data.TALENT_ADJ[b]) {
      Data.TALENT_ADJ[a].push(b);
      Data.TALENT_ADJ[b].push(a);
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
