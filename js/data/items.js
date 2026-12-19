(function (global) {
  'use strict';
  const Data = global.XianTu.Data;

  /**
   * 物品表
   * type: equip(模板，获取时生成带词条的独立实例) | consumable | gift | material | book
   */
  const items = [
    // --- 丹药与消耗品 ---
    { id: 'pill_heal_s', name: '回气丹', type: 'consumable', rarity: 'common', price: 25, sell: 10, desc: '恢复 45% 最大气血与灵力。', effect: { healPct: 0.45 } },
    { id: 'pill_exp_s', name: '凝神丹', type: 'consumable', rarity: 'common', price: 45, sell: 18, desc: '直接获得 95 点修为。', effect: { exp: 95 } },
    { id: 'pill_exp_m', name: '聚灵丹', type: 'consumable', rarity: 'spirit', price: 180, sell: 70, desc: '直接获得 520 点修为。', effect: { exp: 520 } },
    { id: 'pill_exp_l', name: '玄灵丹', type: 'consumable', rarity: 'mystic', price: 560, sell: 220, desc: '中后期灵丹，直接获得当前境界所需修为的 18%（巅峰 +12000）。', effect: { expPct: 0.18 } },
    { id: 'pill_exp_xl', name: '九转金丹', type: 'consumable', rarity: 'earth', price: 1450, sell: 580, desc: '绝品灵丹，获得当前境界所需修为的 35%（巅峰 +28000）并回满气血灵力！', effect: { expPct: 0.35, healPct: 1.0 } },
    { id: 'pill_insight', name: '悟道清心丹', type: 'consumable', rarity: 'spirit', price: 160, sell: 60, desc: '服用后直接获得 35 点【悟道点】，可加速升级功法。', effect: { insight: 35 } },
    { id: 'pill_energy', name: '回神露', type: 'consumable', rarity: 'common', price: 40, sell: 15, desc: '恢复 32 点精力。', effect: { energy: 32 } },
    { id: 'pill_qi_break', name: '筑基丹', type: 'consumable', rarity: 'spirit', price: 220, sell: 90, desc: '冲击筑基境灵丹，突破成功率 +30%。', effect: { breakBonus: 0.30 } },
    { id: 'pill_zhuji_break', name: '结金丹', type: 'consumable', rarity: 'mystic', price: 900, sell: 360, desc: '助筑基圆满凝结金丹，突破成功率 +30%。', effect: { breakBonus: 0.30 } },
    { id: 'pill_jindan_break', name: '化婴破障丹', type: 'consumable', rarity: 'earth', price: 2600, sell: 1000, desc: '助金丹圆满凝聚元婴，突破成功率 +30%。', effect: { breakBonus: 0.30 } },
    { id: 'pill_huashen_break', name: '化神登仙丹', type: 'consumable', rarity: 'earth', price: 5200, sell: 2000, desc: '助元婴圆满踏入化神，突破成功率 +30%。', effect: { breakBonus: 0.30 } },
    { id: 'pill_ins', name: '悟道茶丸', type: 'consumable', rarity: 'mystic', price: 620, sell: 240, desc: '珍稀灵药，永久提升基础悟性 +2（每世最多服用 20 颗）。', effect: { permIns: 2 } },
    { id: 'pill_luck', name: '锦鲤福丹', type: 'consumable', rarity: 'mystic', price: 620, sell: 240, desc: '奇缘丹药，永久提升基础福缘 +2（每世最多服用 20 颗）。', effect: { permLuck: 2 } },

    // --- 礼物与信物 ---
    { id: 'gift_tea', name: '清心灵茶', type: 'gift', rarity: 'common', price: 55, sell: 20, desc: '清香淡雅的灵叶，丹师与隐士颇为喜爱。', affinity: 18 },
    { id: 'gift_wine', name: '百花灵酒', type: 'gift', rarity: 'spirit', price: 110, sell: 42, desc: '甘醇烈口，剑客与体修皆好此物。', affinity: 24 },
    { id: 'gift_jade', name: '暖阳灵玉', type: 'gift', rarity: 'spirit', price: 130, sell: 50, desc: '触手温润的玉髓，常被视为珍重之礼。', affinity: 26 },
    { id: 'gift_token', name: '同心玉佩', type: 'gift', rarity: 'mystic', price: 520, sell: 200, desc: '双生灵玉所雕，情投意合时以此缔结道侣之约。', affinity: 40, isBondToken: true },

    // --- 装备：武器（带流派倾向 style） ---
    { id: 'eq_wood_sword', name: '桃木灵剑', type: 'equip', slot: 'weapon', style: 'sword', rarity: 'common', price: 60, sell: 24, desc: '刻有微弱聚灵纹的木剑，初入剑道者常备。', stats: { atk: 12, spd: 1 } },
    { id: 'eq_iron_blade', name: '青钢剑', type: 'equip', slot: 'weapon', style: 'sword', rarity: 'spirit', price: 220, sell: 90, desc: '精铁混入灵砂锻造，剑锋隐有寒芒。', stats: { atk: 38, spd: 3, critChance: 0.02 } },
    { id: 'eq_crimson_sword', name: '赤霞飞剑', type: 'equip', slot: 'weapon', style: 'sword', rarity: 'mystic', price: 880, sell: 360, desc: '可御风丈许的飞剑，挥斩间宛若火云掠空。', stats: { atk: 115, spd: 8, critChance: 0.05 } },
    { id: 'eq_frost_saber', name: '玄霜寒刃', type: 'equip', slot: 'weapon', style: 'sword', rarity: 'earth', price: 2600, sell: 1050, desc: '千年寒玉淬炼而成，刃气所至草木凝霜。', stats: { atk: 310, spd: 14, critChance: 0.08, ins: 6 } },
    { id: 'eq_thunder_staff', name: '引雷桃杖', type: 'equip', slot: 'weapon', style: 'thunder', rarity: 'spirit', price: 240, sell: 95, desc: '雷击枣木制成的法杖，极易导引天雷。', stats: { atk: 34, maxMp: 55, thunderMult: 0.12 } },
    { id: 'eq_zixiao_whip', name: '紫霄雷鞭', type: 'equip', slot: 'weapon', style: 'thunder', rarity: 'mystic', price: 920, sell: 370, desc: '抽击时雷鸣电闪，令敌手防不胜防。', stats: { atk: 108, maxMp: 140, thunderMult: 0.22, armorPen: 0.08 } },
    { id: 'eq_iron_gauntlet', name: '玄铁重拳套', type: 'equip', slot: 'weapon', style: 'body', rarity: 'spirit', price: 230, sell: 92, desc: '沉重无比的体修护手，攻守兼备。', stats: { atk: 30, def: 16, maxHp: 120 } },
    { id: 'eq_venom_dagger', name: '碧磷短匕', type: 'equip', slot: 'weapon', rarity: 'spirit', price: 230, sell: 92, desc: '淬以灵蛇毒液的灵巧短刃。', stats: { atk: 32, spd: 4, poisonMult: 0.16, lifesteal: 0.03 } },
    { id: 'eq_flame_blade', name: '赤阳刀', type: 'equip', slot: 'weapon', rarity: 'spirit', price: 235, sell: 94, desc: '刀身炽热如阳，劈斩间自带灼烧火星。', stats: { atk: 36, burnMult: 0.16, burnChance: 0.08 } },
    { id: 'eq_ice_wand', name: '寒玉杖', type: 'equip', slot: 'weapon', rarity: 'spirit', price: 240, sell: 96, desc: '极北寒玉雕琢的灵杖，极擅导引霜气。', stats: { atk: 32, maxMp: 60, iceMult: 0.16, chillChance: 0.08 } },
    { id: 'eq_blood_axe', name: '饮血重斧', type: 'equip', slot: 'weapon', rarity: 'mystic', price: 900, sell: 360, desc: '沉重凶悍的血纹战斧，砍杀间汲取生机。', stats: { atk: 122, maxHp: 220, lifesteal: 0.08 } },
    { id: 'eq_spirit_flute', name: '御灵玉笛', type: 'equip', slot: 'weapon', rarity: 'mystic', price: 940, sell: 375, desc: '清越笛音可令术法与连击愈发灵动。', stats: { atk: 98, spd: 12, comboChance: 0.08, skillDmg: 0.16 } },
    { id: 'eq_thunder_halberd', name: '紫霄天戟', type: 'equip', slot: 'weapon', rarity: 'earth', price: 2700, sell: 1080, desc: '缠绕九霄紫雷的神兵，破甲与雷威俱绝。', stats: { atk: 295, maxMp: 260, thunderMult: 0.30, armorPen: 0.14 } },

    // --- 装备：道袍 ---
    { id: 'eq_cloth_robe', name: '青布道袍', type: 'equip', slot: 'armor', style: null, rarity: 'common', price: 55, sell: 22, desc: '朴素耐穿的麻布道袍，略有避尘之效。', stats: { maxHp: 65, def: 6 } },
    { id: 'eq_cloud_robe', name: '流云法衣', type: 'equip', slot: 'armor', style: 'thunder', rarity: 'spirit', price: 210, sell: 85, desc: '灵蚕丝织就，内蕴回灵阵纹。', stats: { maxHp: 210, def: 20, maxMp: 60, mpRegen: 5 } },
    { id: 'eq_blackgold_armor', name: '玄金软甲', type: 'equip', slot: 'armor', style: 'body', rarity: 'mystic', price: 850, sell: 340, desc: '黑风古矿玄铁炼制，轻若无物却坚逾磐石。', stats: { maxHp: 640, def: 62, thorns: 0.10, dmgReduce: 0.05 } },
    { id: 'eq_lotus_cloak', name: '青莲药袍', type: 'equip', slot: 'armor', style: 'poison', rarity: 'spirit', price: 225, sell: 90, desc: '浸润百草灵露，能大幅增强回复与毒抗。', stats: { maxHp: 240, def: 18, regenMult: 0.18, lifesteal: 0.03 } },
    { id: 'eq_sword_robe', name: '青冥剑衫', type: 'equip', slot: 'armor', rarity: 'spirit', price: 230, sell: 92, desc: '袖口暗绣剑纹，令身法与出剑更迅捷。', stats: { maxHp: 195, def: 19, spd: 5, comboChance: 0.04 } },
    { id: 'eq_flame_robe', name: '朱雀羽衣', type: 'equip', slot: 'armor', rarity: 'mystic', price: 880, sell: 350, desc: '织入火羽的灵衣，温养气血并增幅烈焰。', stats: { maxHp: 560, def: 48, burnMult: 0.22, hpRegenPct: 0.025 } },
    { id: 'eq_frost_mantle', name: '太阴冰氅', type: 'equip', slot: 'armor', rarity: 'mystic', price: 890, sell: 355, desc: '寒雾缭绕的护身披氅，大幅强化护盾与寒霜。', stats: { maxHp: 540, def: 52, chillChance: 0.12, shieldGain: 0.24 } },
    { id: 'eq_star_robe', name: '星辰道袍', type: 'equip', slot: 'armor', rarity: 'earth', price: 2650, sell: 1060, desc: '缀满星辉灵纹的仙家法衣，攻守兼备。', stats: { maxHp: 1320, def: 138, maxMp: 320, ins: 12, finalDmg: 0.12 } },

    // --- 装备：玉佩 ---
    { id: 'eq_peace_jade', name: '安神玉符', type: 'equip', slot: 'accessory', style: null, rarity: 'common', price: 75, sell: 30, desc: '佩戴可令灵台清明，微幅加快吐纳。', stats: { ins: 3, maxMp: 25, cultMult: 0.05 } },
    { id: 'eq_fox_charm', name: '灵狐尾坠', type: 'equip', slot: 'accessory', style: 'thunder', rarity: 'spirit', price: 280, sell: 112, desc: '蕴含微弱灵气的护身坠饰，据说能招来好运。', stats: { luck: 6, spd: 5, atk: 12, mpRegen: 4 } },
    { id: 'eq_star_pendant', name: '星辉佩', type: 'equip', slot: 'accessory', style: 'sword', rarity: 'mystic', price: 960, sell: 390, desc: '夜观星象时隐有微光流转，助益悟性与剑意。', stats: { ins: 10, luck: 6, maxMp: 180, cultMult: 0.14, swordMult: 0.14 } },
    { id: 'eq_stone_ring', name: '磐石指环', type: 'equip', slot: 'accessory', rarity: 'spirit', price: 260, sell: 105, desc: '厚重古朴的玄石指环，稳固根基。', stats: { maxHp: 180, def: 15, thorns: 0.06 } },
    { id: 'eq_jade_bracelet', name: '碧灵镯', type: 'equip', slot: 'accessory', rarity: 'spirit', price: 250, sell: 100, desc: '灵气流畅的玉镯，显著节省术法耗蓝。', stats: { maxMp: 85, mpRegen: 6, mpCostReduce: 0.10 } },
    { id: 'eq_blood_pendant', name: '修罗血坠', type: 'equip', slot: 'accessory', rarity: 'mystic', price: 920, sell: 368, desc: '殷红如血的坠饰，嗜血与暴击俱佳。', stats: { atk: 58, critMult: 0.28, lifesteal: 0.07 } },
    { id: 'eq_void_ring', name: '太虚戒', type: 'equip', slot: 'accessory', rarity: 'earth', price: 2900, sell: 1160, desc: '蕴含一丝空间之力的宝戒，可令万物招式更迅捷。', stats: { maxMp: 280, skillDmg: 0.22, critChance: 0.08, cdr: 1 } },

    // --- 装备：法宝 ---
    { id: 'eq_wood_charm', name: '桃木辟邪符', type: 'equip', slot: 'treasure', rarity: 'common', price: 85, sell: 32, desc: '刻有微弱护身纹的入门法宝。', stats: { maxHp: 45, def: 4, startShieldPct: 0.05 } },
    { id: 'eq_gourd', name: '聚灵葫芦', type: 'equip', slot: 'treasure', rarity: 'spirit', price: 340, sell: 135, desc: '内藏纳灵阵，既可聚气又能温养毒丹。', stats: { maxHp: 140, maxMp: 90, cultMult: 0.12, poisonMult: 0.12 } },
    { id: 'eq_fire_censer', name: '离火炉', type: 'equip', slot: 'treasure', rarity: 'spirit', price: 350, sell: 140, desc: '常年温养离火的铜炉，擅长灼烧持续伤害。', stats: { atk: 28, burnMult: 0.18, burnChance: 0.10, dotMult: 0.08 } },
    { id: 'eq_ice_mirror', name: '玄冰鉴', type: 'equip', slot: 'treasure', rarity: 'mystic', price: 1080, sell: 430, desc: '映照霜寒的古镜，开局即生灵盾并增幅冰伤。', stats: { def: 46, startShieldPct: 0.18, iceMult: 0.20, chillChance: 0.10 } },
    { id: 'eq_sword_seal', name: '残破剑印', type: 'equip', slot: 'treasure', style: 'sword', rarity: 'mystic', price: 1100, sell: 440, desc: '古剑冢出土的遗宝，虽有裂纹仍锋芒毕露。', stats: { atk: 75, def: 28, critChance: 0.06, swordMult: 0.18 } },
    { id: 'eq_qingyun_scroll', name: '青云秘卷·真本', type: 'equip', slot: 'treasure', style: 'thunder', rarity: 'earth', price: 3200, sell: 1280, desc: '主线集齐的上古秘卷，灵气浩瀚如海。', stats: { atk: 210, maxHp: 900, maxMp: 420, cultMult: 0.30, ins: 14, luck: 10 } },
    { id: 'eq_xuanwu_bell', name: '玄武镇魂钟', type: 'equip', slot: 'treasure', rarity: 'earth', price: 3000, sell: 1200, desc: '上古体修重宝，敲响时万邪不侵。', stats: { maxHp: 1400, def: 150, dmgReduce: 0.12, thorns: 0.20 } },

    // --- 奇遇专属异宝（Unique，带独一无二机制特效，不可直接购买） ---
    { id: 'uq_item_sword_jade', name: '残缺剑灵玉', type: 'equip', slot: 'accessory', rarity: 'relic', uniqueEffect: 'uq_auto_sword', price: 0, sell: 450, desc: '沉睡着一缕古剑灵的残玉，可围绕它构筑召唤/叠毒/连击。', stats: { atk: 28, spd: 6 } },
    { id: 'uq_item_blood_ring', name: '燃血魔戒', type: 'equip', slot: 'accessory', rarity: 'relic', uniqueEffect: 'uq_blood_ring', price: 0, sell: 480, desc: '越是濒危越是狂暴的血色指环。', stats: { maxHp: 160, lifesteal: 0.05 } },
    { id: 'uq_item_frostfire', name: '霜火双生佩', type: 'equip', slot: 'accessory', rarity: 'relic', uniqueEffect: 'uq_frostfire', price: 0, sell: 520, desc: '半冰半火的阴阳玉佩，极易触发元素交响。', stats: { burnMult: 0.18, iceMult: 0.18, ins: 6 } },
    { id: 'uq_item_devour', name: '贪狼吞灵鼎', type: 'equip', slot: 'treasure', rarity: 'relic', uniqueEffect: 'uq_devour', price: 0, sell: 560, desc: '秘境续航神器，以战养战。', stats: { maxHp: 260, maxMp: 140, atk: 42 } },
    { id: 'uq_item_thunder_core', name: '万劫雷心石', type: 'equip', slot: 'treasure', rarity: 'relic', uniqueEffect: 'uq_thunder_core', price: 0, sell: 580, desc: '跳动着紫色电弧的灵核，高耗蓝法术的永动机。', stats: { maxMp: 220, thunderMult: 0.22, shockChance: 0.12 } },
    { id: 'uq_item_mirror_shell', name: '玄龟镜甲印', type: 'equip', slot: 'armor', rarity: 'relic', uniqueEffect: 'uq_mirror_shell', price: 0, sell: 600, desc: '将护盾与反伤合二为一的古老战甲。', stats: { maxHp: 420, def: 48, thorns: 0.18, startShieldPct: 0.14 } },
    { id: 'uq_item_chaos_dice', name: '天机百变骰', type: 'equip', slot: 'treasure', rarity: 'relic', uniqueEffect: 'uq_chaos_dice', price: 0, sell: 520, desc: '陆玄机曾提及的奇物，赌徒与暴击流的挚爱。', stats: { luck: 14, critChance: 0.08 } },
    { id: 'uq_item_overheal', name: '枯木逢春藤', type: 'equip', slot: 'armor', rarity: 'relic', uniqueEffect: 'uq_overheal_shield', price: 0, sell: 540, desc: '将生生不息的治疗化作厚实护盾的灵藤甲。', stats: { maxHp: 380, def: 32, regenMult: 0.25 } },
    { id: 'uq_item_soul_bell', name: '镇魂引灵铃', type: 'equip', slot: 'treasure', rarity: 'relic', uniqueEffect: 'uq_echo_cast', price: 0, sell: 560, desc: '轻摇即可引起灵力回响的古铜小铃。', stats: { maxMp: 180, mpRegen: 12, skillDmg: 0.14 } },
    { id: 'uq_item_venom_fang', name: '千毒蛇牙匕', type: 'equip', slot: 'weapon', rarity: 'relic', uniqueEffect: 'uq_venom_spread', price: 0, sell: 580, desc: '上古毒蛟獠牙磨制，叠毒越深直伤越痛。', stats: { atk: 82, spd: 10, poisonChance: 0.18, poisonMult: 0.20 } },
    { id: 'uq_item_phoenix_feather', name: '涅槃火羽', type: 'equip', slot: 'accessory', rarity: 'relic', uniqueEffect: 'uq_phoenix', price: 0, sell: 680, desc: '蕴含一丝真凤余烬的赤金翎羽，绝境重生之宝。', stats: { maxHp: 280, burnMult: 0.24, luck: 8 } },
    { id: 'uq_item_glacial_crown', name: '玄霜冰冕', type: 'equip', slot: 'armor', rarity: 'relic', uniqueEffect: 'uq_glacial_armor', price: 0, sell: 640, desc: '冰晶铸就的古修宝甲，令受寒敌手无力破防。', stats: { maxHp: 520, def: 58, iceMult: 0.20, chillChance: 0.14 } },
    { id: 'uq_item_thunder_sword', name: '紫霄惊雷剑', type: 'equip', slot: 'weapon', rarity: 'relic', uniqueEffect: 'uq_crit_shock', price: 0, sell: 660, desc: '暴击即引动天雷的传世神剑。', stats: { atk: 128, spd: 12, critChance: 0.08, thunderMult: 0.18 } },
    { id: 'uq_item_shield_greatsword', name: '噬魂玄重剑', type: 'equip', slot: 'weapon', rarity: 'relic', uniqueEffect: 'uq_shield_atk', price: 0, sell: 660, desc: '护盾越厚重，剑锋越致命的玄铁巨剑。', stats: { atk: 118, def: 32, maxHp: 240, startShieldPct: 0.16 } },

    // --- 功法秘籍 ---
    { id: 'book_basic_sword', name: '《流风剑式》残卷', type: 'book', skillId: 'skill_basic_sword', rarity: 'common', price: 80, sell: 30, desc: '剑道入门，解锁主动技【疾风连刺】。' },
    { id: 'book_palm_thunder', name: '《青冥引雷手》', type: 'book', skillId: 'skill_palm_thunder_book', rarity: 'common', price: 90, sell: 35, desc: '雷法入门，解锁主动技【掌心引雷】。' },
    { id: 'book_poison_art', name: '《碧磷蚀骨掌》', type: 'book', skillId: 'skill_poison_art', rarity: 'common', price: 85, sell: 32, desc: '毒丹入门，解锁主动技【碧磷毒砂】。' },
    { id: 'book_basic_step', name: '《踏云步》拓本', type: 'book', skillId: 'skill_basic_step', rarity: 'common', price: 90, sell: 35, desc: '剑道身法，提升身法与连击率。' },
    { id: 'book_qingyun_xin', name: '《青云养元经》', type: 'book', skillId: 'skill_qingyun_xin', rarity: 'spirit', price: 240, sell: 90, desc: '毒丹心法，解锁主动技【百草回春诀】。' },
    { id: 'book_zixiao_xin', name: '《紫霄御灵诀》', type: 'book', skillId: 'skill_zixiao_xin', rarity: 'spirit', price: 300, sell: 115, desc: '雷法心法，解锁主动技【紫霄雷印】。' },
    { id: 'book_titan_heart', name: '《撼地炼体经》', type: 'book', skillId: 'skill_titan_heart', rarity: 'spirit', price: 290, sell: 110, desc: '体修心法，解锁主动技【不动明王印】。' },
    { id: 'book_luoxia_sword', name: '《落霞分光剑》', type: 'book', skillId: 'skill_luoxia_sword', rarity: 'spirit', price: 360, sell: 140, desc: '剑道绝学，解锁主动技【分光剑影】。' },
    { id: 'book_quake_fist', name: '《震岳崩山拳》', type: 'book', skillId: 'skill_quake_fist', rarity: 'spirit', price: 330, sell: 125, desc: '体修拳法，解锁主动技【震岳崩拳】。' },
    { id: 'book_iron_cloth', name: '《玄龟镇岳功》', type: 'book', skillId: 'skill_iron_cloth', rarity: 'spirit', price: 340, sell: 130, desc: '体修护体，解锁主动技【玄龟铁壁】。' },
    { id: 'book_jade_lotus', name: '《青莲避毒体》', type: 'book', skillId: 'skill_jade_lotus', rarity: 'spirit', price: 310, sell: 120, desc: '毒丹护体，增强吸血与回复。' },
    { id: 'book_xuanfrost_jue', name: '《玄霜太清录》', type: 'book', skillId: 'skill_xuanfrost_jue', rarity: 'mystic', price: 1200, sell: 460, desc: '高阶剑心，解锁主动技【万剑归宗】。' },
    { id: 'book_thunder_palm', name: '《九霄御雷诀》', type: 'book', skillId: 'skill_thunder_palm', rarity: 'mystic', price: 1500, sell: 580, desc: '高阶雷法，解锁主动技【九霄神雷】。' },
    { id: 'book_nether_venom', name: '《幽冥万毒典》', type: 'book', skillId: 'skill_nether_venom', rarity: 'mystic', price: 1350, sell: 520, desc: '高阶毒丹，解锁主动技【幽冥蚀魂爆】。' },
    { id: 'book_phantom_wing', name: '《惊鸿雷遁》', type: 'book', skillId: 'skill_phantom_wing', rarity: 'mystic', price: 1400, sell: 540, desc: '高阶雷遁身法，大幅提升身法与福缘。' },
    { id: 'book_flame_art', name: '《赤阳焚心诀》', type: 'book', skillId: 'skill_flame_art', rarity: 'common', price: 90, sell: 35, desc: '解锁主动技【烈焰焚斩】。' },
    { id: 'book_fire_lotus', name: '《红莲业火典》', type: 'book', skillId: 'skill_fire_lotus', rarity: 'mystic', price: 1350, sell: 520, desc: '解锁主动技【焚天火莲】（引爆灼烧）。' },
    { id: 'book_ice_art', name: '《寒霜凝气诀》', type: 'book', skillId: 'skill_ice_art', rarity: 'common', price: 90, sell: 35, desc: '解锁主动技【玄冰锥】。' },
    { id: 'book_frost_nova', name: '《太阴玄冰录》', type: 'book', skillId: 'skill_frost_nova', rarity: 'spirit', price: 310, sell: 120, desc: '解锁主动技【霜寒新星】。' },
    { id: 'book_summon_sword', name: '《养剑御灵篇》', type: 'book', skillId: 'skill_summon_sword', rarity: 'spirit', price: 320, sell: 125, desc: '解锁主动技【御剑飞灵】（召唤飞剑）。' },
    { id: 'book_blood_blade', name: '《修罗燃血斩》', type: 'book', skillId: 'skill_blood_blade', rarity: 'spirit', price: 330, sell: 130, desc: '解锁主动技【血祭狂刃】（耗血0蓝）。' },
    { id: 'book_shield_slam', name: '《灵盾破阵式》', type: 'book', skillId: 'skill_shield_slam', rarity: 'spirit', price: 310, sell: 120, desc: '解锁主动技【灵盾爆破】（引保护盾）。' },
    { id: 'book_prismatic', name: '《万象混元经》', type: 'book', skillId: 'skill_prismatic', rarity: 'mystic', price: 1450, sell: 560, desc: '解锁主动技【万象归一】（异常增伤）。' },
    { id: 'book_chain_lightning', name: '《奔雷连弧诀》', type: 'book', skillId: 'skill_chain_lightning', rarity: 'mystic', price: 1320, sell: 510, desc: '解锁主动技【奔雷连弧】（3连感电）。' },
    { id: 'book_ice_barrage', name: '《千霜万针术》', type: 'book', skillId: 'skill_ice_barrage', rarity: 'mystic', price: 1340, sell: 520, desc: '解锁主动技【万冰齐发】（4连寒霜）。' },
    { id: 'book_life_drain', name: '《玄阴吸星诀》', type: 'book', skillId: 'skill_life_drain', rarity: 'mystic', price: 1400, sell: 540, desc: '解锁主动技【吸星大法】（吸血流+回蓝）。' },
    { id: 'book_qingluan', name: '《青鸾伴生经》', type: 'book', skillId: 'skill_qingluan', rarity: 'mystic', price: 1360, sell: 530, desc: '解锁主动技【唤灵青鸾】（召唤回血）。' },
    { id: 'book_meteor', name: '《焚天陨星录》', type: 'book', skillId: 'skill_meteor', rarity: 'earth', price: 3200, sell: 1240, desc: '地品绝学，解锁主动技【天火陨星】。' },
    { id: 'book_taiji_heart', name: '《太极两仪心经》', type: 'book', skillId: 'skill_taiji_heart', rarity: 'earth', price: 3400, sell: 1320, desc: '地品无上心法，全面提升根基与修炼效率。' },
    { id: 'book_void_step', name: '《太虚遁空步》', type: 'book', skillId: 'skill_void_step', rarity: 'earth', price: 3100, sell: 1200, desc: '地品护体身法，大幅提升防御、身法与开局护盾。' },

    // --- 辅助符文物品（研读/镶嵌解锁，可在功法页自由链接到主动技能） ---
    { id: 'rune_multicast', name: '符文·多重施法', type: 'support', supportId: 'sup_multicast', rarity: 'spirit', price: 160, sell: 60, desc: '解锁辅助符文：攻击次数 +1，单次伤害 ×0.68。' },
    { id: 'rune_poison', name: '符文·淬毒附魔', type: 'support', supportId: 'sup_poison', rarity: 'common', price: 90, sell: 35, desc: '解锁辅助符文：技能额外附 2 层中毒。' },
    { id: 'rune_burn', name: '符文·灼热附魔', type: 'support', supportId: 'sup_burn', rarity: 'common', price: 95, sell: 35, desc: '解锁辅助符文：技能额外附 2 层灼烧。' },
    { id: 'rune_shock', name: '符文·引雷附魔', type: 'support', supportId: 'sup_shock', rarity: 'common', price: 95, sell: 35, desc: '解锁辅助符文：技能额外附 2 回合感电。' },
    { id: 'rune_chill', name: '符文·寒霜附魔', type: 'support', supportId: 'sup_chill', rarity: 'common', price: 95, sell: 35, desc: '解锁辅助符文：技能额外附 1 层寒霜。' },
    { id: 'rune_brutality', name: '符文·残暴增幅', type: 'support', supportId: 'sup_brutality', rarity: 'spirit', price: 180, sell: 70, desc: '解锁辅助符文：直伤 +40%，无法施加异常。' },
    { id: 'rune_haste', name: '符文·极速吟唱', type: 'support', supportId: 'sup_haste', rarity: 'spirit', price: 190, sell: 75, desc: '解锁辅助符文：冷却 -1（最低 1）。' },
    { id: 'rune_efficiency', name: '符文·节能运转', type: 'support', supportId: 'sup_efficiency', rarity: 'common', price: 85, sell: 30, desc: '解锁辅助符文：蓝耗 -40%。' },
    { id: 'rune_leech', name: '符文·嗜血汲取', type: 'support', supportId: 'sup_leech', rarity: 'spirit', price: 150, sell: 60, desc: '解锁辅助符文：额外 +20% 吸血。' },
    { id: 'rune_pierce', name: '符文·破甲锋芒', type: 'support', supportId: 'sup_pierce', rarity: 'spirit', price: 170, sell: 65, desc: '解锁辅助符文：+30% 破甲、+22% 暴伤。' },
    { id: 'rune_sniper', name: '符文·精准狙击', type: 'support', supportId: 'sup_sniper', rarity: 'spirit', price: 165, sell: 65, desc: '解锁辅助符文：暴击率 +22%。' },
    { id: 'rune_fortify', name: '符文·护盾转化', type: 'support', supportId: 'sup_fortify', rarity: 'spirit', price: 175, sell: 68, desc: '解锁辅助符文：22% 伤害转为护盾。' },
    { id: 'rune_crit_detonate', name: '符文·暴击引爆', type: 'support', supportId: 'sup_crit_detonate', rarity: 'mystic', price: 380, sell: 150, desc: '解锁辅助符文：暴击时引爆 2 层毒/烧。' },
    { id: 'rune_execute', name: '符文·处决斩杀', type: 'support', supportId: 'sup_execute', rarity: 'spirit', price: 160, sell: 62, desc: '解锁辅助符文：对 35% 血以下敌人 +58% 伤害。' },
    { id: 'rune_overcharge', name: '符文·过载爆发', type: 'support', supportId: 'sup_overcharge', rarity: 'mystic', price: 360, sell: 140, desc: '解锁辅助符文：伤害 +52%，冷却 +1，蓝耗 ×1.3。' },
    { id: 'rune_cull', name: '符文·终结之印', type: 'support', supportId: 'sup_cull', rarity: 'mystic', price: 420, sell: 165, desc: '解锁辅助符文：目标低于 12% 血直接斩杀！' },
    { id: 'rune_mana_leech', name: '符文·汲灵魔印', type: 'support', supportId: 'sup_mana_leech', rarity: 'spirit', price: 155, sell: 60, desc: '解锁辅助符文：命中回复 14 点灵力。' },
    { id: 'rune_chain_crit', name: '符文·会心连携', type: 'support', supportId: 'sup_chain_crit', rarity: 'spirit', price: 195, sell: 75, desc: '解锁辅助符文：暴击时冷却额外 -1。' },

    // --- 灵材 ---
    { id: 'mat_spirit_herb', name: '青灵草', type: 'material', rarity: 'common', price: 18, sell: 12, desc: '山野常见低阶灵草，可换取灵石。' },
    { id: 'mat_beast_core', name: '妖兽内丹', type: 'material', rarity: 'spirit', price: 68, sell: 45, desc: '凝聚妖兽灵力的圆珠。' },
    { id: 'mat_frost_crystal', name: '寒髓晶', type: 'material', rarity: 'mystic', price: 220, sell: 150, desc: '玄霜灵谷产出的珍稀灵矿。' },
    { id: 'mat_divine_jade', name: '造化玉', type: 'material', rarity: 'mystic', price: 320, sell: 120, desc: '珍稀灵玉。可在【行囊】中对装备【祝福】，保留前后缀种类并重新随机词条数值与 T 阶！' }
  ];

  Data.ITEMS = {};
  Data.ITEM_LIST = items;
  items.forEach((it) => {
    // 配合高频掉装，下调装备回收价，避免自动卖装导致灵石过剩
    if (it.type === 'equip' && it.sell > 0 && !it.uniqueEffect) {
      it.sell = Math.max(6, Math.round(it.sell * 0.45));
    }
    Data.ITEMS[it.id] = it;
  });

  // 坊市定价倍率（不影响出售价 sell，配合定时刷新与限购，杜绝靠坊市直达化神）
  Data.SHOP_PRICE_MULT = {
    common: 2.8,
    spirit: 4.5,
    mystic: 5.8,
    earth: 7.5
  };

  Data.SHOP_REQ_REALM = {
    pill_qi_break: 2,
    pill_zhuji_break: 6,
    gift_token: 4,
    pill_insight: 2,
    mat_divine_jade: 12
  };

  // 定时随机刷新坊市配置（每 15 分钟自动刷新 7 件游商货品，每件限购 1 次，不设固定常驻全种类）
  Data.SHOP_REFRESH_MS = 15 * 60 * 1000;
  Data.SHOP_SLOT_COUNT = 7;

  Data.SHOP_POOLS = {
    // 日常补给与灵材（常见）
    supplies: [
      { id: 'pill_heal_s', weight: 18, minRealm: 0 },
      { id: 'pill_energy', weight: 16, minRealm: 0 },
      { id: 'pill_exp_s', weight: 12, minRealm: 0 },
      { id: 'pill_insight', weight: 9, minRealm: 2 },
      { id: 'mat_spirit_herb', weight: 14, minRealm: 0, qty: 2 },
      { id: 'mat_beast_core', weight: 10, minRealm: 4 },
      { id: 'mat_frost_crystal', weight: 7, minRealm: 9 },
      { id: 'pill_qi_break', weight: 5, minRealm: 2 },
      { id: 'pill_zhuji_break', weight: 4, minRealm: 6 }
    ],
    // 礼信
    gifts: [
      { id: 'gift_tea', weight: 16, minRealm: 0 },
      { id: 'gift_wine', weight: 12, minRealm: 2 },
      { id: 'gift_jade', weight: 10, minRealm: 3 },
      { id: 'gift_token', weight: 5, minRealm: 4 }
    ],
    // 制式过渡装备（购买后仅带单条普通词条，不含地品与异宝）
    gear: [
      { id: 'eq_wood_sword', weight: 12, minRealm: 0, maxRealm: 5 },
      { id: 'eq_cloth_robe', weight: 12, minRealm: 0, maxRealm: 5 },
      { id: 'eq_peace_jade', weight: 12, minRealm: 0, maxRealm: 5 },
      { id: 'eq_wood_charm', weight: 12, minRealm: 0, maxRealm: 5 },
      { id: 'eq_iron_blade', weight: 10, minRealm: 2, maxRealm: 11 },
      { id: 'eq_thunder_staff', weight: 10, minRealm: 2, maxRealm: 11 },
      { id: 'eq_iron_gauntlet', weight: 10, minRealm: 2, maxRealm: 11 },
      { id: 'eq_cloud_robe', weight: 10, minRealm: 2, maxRealm: 11 },
      { id: 'eq_lotus_cloak', weight: 10, minRealm: 2, maxRealm: 11 },
      { id: 'eq_gourd', weight: 9, minRealm: 2, maxRealm: 11 },
      { id: 'eq_stone_ring', weight: 9, minRealm: 2, maxRealm: 11 },
      { id: 'eq_jade_bracelet', weight: 9, minRealm: 2, maxRealm: 11 },
      { id: 'eq_blackgold_armor', weight: 5, minRealm: 7 },
      { id: 'eq_crimson_sword', weight: 5, minRealm: 7 },
      { id: 'eq_flame_robe', weight: 5, minRealm: 7 },
      { id: 'eq_frost_mantle', weight: 5, minRealm: 8 },
      { id: 'eq_ice_mirror', weight: 5, minRealm: 8 }
    ],
    // 低概率偶遇功法秘籍（不含地品绝学）
    books: [
      { id: 'book_basic_sword', weight: 10, minRealm: 0, maxRealm: 7 },
      { id: 'book_palm_thunder', weight: 10, minRealm: 0, maxRealm: 7 },
      { id: 'book_poison_art', weight: 10, minRealm: 0, maxRealm: 7 },
      { id: 'book_flame_art', weight: 10, minRealm: 0, maxRealm: 7 },
      { id: 'book_ice_art', weight: 10, minRealm: 0, maxRealm: 7 },
      { id: 'book_basic_step', weight: 10, minRealm: 0, maxRealm: 7 },
      { id: 'book_qingyun_xin', weight: 7, minRealm: 2, maxRealm: 12 },
      { id: 'book_zixiao_xin', weight: 7, minRealm: 2, maxRealm: 12 },
      { id: 'book_titan_heart', weight: 7, minRealm: 2, maxRealm: 12 },
      { id: 'book_jade_lotus', weight: 7, minRealm: 2, maxRealm: 12 },
      { id: 'book_frost_nova', weight: 7, minRealm: 3, maxRealm: 12 },
      { id: 'book_luoxia_sword', weight: 5, minRealm: 4 },
      { id: 'book_summon_sword', weight: 5, minRealm: 4 },
      { id: 'book_quake_fist', weight: 5, minRealm: 4 },
      { id: 'book_iron_cloth', weight: 5, minRealm: 5 },
      { id: 'book_shield_slam', weight: 5, minRealm: 4 },
      { id: 'book_blood_blade', weight: 5, minRealm: 5 },
      { id: 'book_xuanfrost_jue', weight: 2, minRealm: 9 },
      { id: 'book_thunder_palm', weight: 2, minRealm: 9 },
      { id: 'book_nether_venom', weight: 2, minRealm: 9 },
      { id: 'book_fire_lotus', weight: 2, minRealm: 9 },
      { id: 'book_prismatic', weight: 2, minRealm: 10 }
    ],
    // 低概率偶遇辅助符文
    runes: [
      { id: 'rune_poison', weight: 10, minRealm: 0, maxRealm: 8 },
      { id: 'rune_burn', weight: 10, minRealm: 0, maxRealm: 8 },
      { id: 'rune_shock', weight: 10, minRealm: 0, maxRealm: 8 },
      { id: 'rune_chill', weight: 10, minRealm: 0, maxRealm: 8 },
      { id: 'rune_efficiency', weight: 10, minRealm: 0, maxRealm: 8 },
      { id: 'rune_leech', weight: 6, minRealm: 3 },
      { id: 'rune_fortify', weight: 6, minRealm: 3 },
      { id: 'rune_execute', weight: 6, minRealm: 3 },
      { id: 'rune_sniper', weight: 6, minRealm: 3 },
      { id: 'rune_mana_leech', weight: 5, minRealm: 4 },
      { id: 'rune_haste', weight: 4, minRealm: 5 },
      { id: 'rune_pierce', weight: 4, minRealm: 5 },
      { id: 'rune_brutality', weight: 4, minRealm: 5 },
      { id: 'rune_multicast', weight: 3, minRealm: 6 },
      { id: 'rune_chain_crit', weight: 3, minRealm: 6 },
      { id: 'rune_overcharge', weight: 2, minRealm: 10 },
      { id: 'rune_crit_detonate', weight: 2, minRealm: 10 },
      { id: 'rune_cull', weight: 2, minRealm: 10 }
    ],
    // 压轴珍品（限购 1 件）
    curios: [
      { id: 'pill_insight', weight: 14, minRealm: 0 },
      { id: 'gift_token', weight: 10, minRealm: 4 },
      { id: 'pill_qi_break', weight: 10, minRealm: 1, maxRealm: 7 },
      { id: 'pill_zhuji_break', weight: 8, minRealm: 5, maxRealm: 11 },
      { id: 'mat_beast_core', weight: 10, minRealm: 3, qty: 2 },
      { id: 'mat_frost_crystal', weight: 8, minRealm: 8 },
      { id: 'mat_divine_jade', weight: 4, minRealm: 12 }
    ]
  };

  // 兼容引用：当前所有可能出现在坊市的物品集合
  Data.SHOP_STOCK = Array.from(new Set(
    Object.values(Data.SHOP_POOLS).flat().map((e) => e.id)
  ));
})(typeof window !== 'undefined' ? window : globalThis);
