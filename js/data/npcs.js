(function (global) {
  'use strict';
  const Data = global.XianTu.Data;

  Data.BOND_STAGES = [
    { min: 0, name: '初识', canDual: false, canBond: false },
    { min: 30, name: '友善', canDual: false, canBond: false },
    { min: 70, name: '相知', canDual: true, canBond: false },
    { min: 130, name: '倾心', canDual: true, canBond: true },
    { min: 200, name: '挚爱', canDual: true, canBond: true }
  ];

  // 结为道侣后的契合阶梯（持续互动突破 200 好感仍可获得加成倍率）
  Data.COMPANION_TIERS = [
    { min: 130, name: '道侣', bonusMult: 1.0 },
    { min: 220, name: '灵犀相通', bonusMult: 1.1 },
    { min: 350, name: '比翼连枝', bonusMult: 1.2 },
    { min: 500, name: '三生契阔', bonusMult: 1.3 }
  ];

  Data.getBondStage = function (affinity, isCompanion, romancable) {
    if (isCompanion) {
      let curIdx = 0;
      for (let i = 0; i < Data.COMPANION_TIERS.length; i++) {
        if (affinity >= Data.COMPANION_TIERS[i].min) curIdx = i;
      }
      const tier = Data.COMPANION_TIERS[curIdx];
      const next = Data.COMPANION_TIERS[curIdx + 1] || null;
      return {
        ...tier,
        nextMin: next ? next.min : null,
        nextName: next ? next.name : null,
        canDual: true,
        canBond: false
      };
    }
    let cur = Data.BOND_STAGES[0];
    for (const s of Data.BOND_STAGES) {
      if (affinity >= s.min) cur = s;
    }
    if (romancable === false) {
      return {
        ...cur,
        name: cur.min >= 130 ? '生死之交' : cur.min >= 70 ? '莫逆之交' : cur.name,
        canBond: false
      };
    }
    return cur;
  };

  /**
   * NPC 与道侣表（共 6 位，覆盖四大流派与特色功能）
   * - romancable: 是否可结为道侣（默认 true）
   * - style: 流派倾向，用于标签展示
   * - spar: 切磋面板（不扣真实气血，打出回合战报）
   * - perk: 特殊功能（如 discountReforge 降低重铸费 / divination 占卜）
   */
  const npcs = [
    {
      id: 'npc_su_qingqiu',
      name: '苏清秋',
      title: '青云外门丹师',
      style: 'poison',
      romancable: true,
      meetHint: '在【青云山脚】外出探险时，有缘在药圃古亭相逢。',
      desc: '一袭月白素裙，袖口总带着淡淡药香。性情温婉却极有主见，精通丹道与百草毒理。',
      favoriteGifts: ['gift_tea', 'gift_jade'],
      friendBonus: { cultMult: 0.08, regenMult: 0.15, poisonMult: 0.08 },
      companionBonus: { cultMult: 0.28, regenMult: 0.35, maxHp: 220, lifesteal: 0.05, breakBonus: 0.05 },
      spar: { name: '苏清秋（点到为止）', hp: 220, atk: 28, def: 12, spd: 15, exp: 65 },
      greetings: {
        low: [
          '“道友今日气色尚可，山中露重，采药历练莫忘带些回气丹。”',
          '“我新试了一炉清心茶，火候还差半分，改日请道友品鉴。”',
          '“医毒本同源，用得好了救人，用得巧了亦能护身。”'
        ],
        mid: [
          '“远远便认出你的气息了。来，这盏刚沏好的灵茶还温着。”',
          '“自与道友相识，连枯燥的守炉时光都变得轻快许多。”',
          '“外门长老夸我近来心境稳了不少，其实……多半是托了你的福。”'
        ],
        companion: [
          '“不论前路仙途多远，丹炉旁的这一盏灯，永远为你留着。”',
          '“刚才又多备了几瓶疗伤丹，你出去闯荡秘境，可不许逞强。”',
          '“今日灵气清和，不如暂且放下俗务，与我一同静坐共修？”'
        ]
      },
      realmGreetings: {
        1: ['“短短时日竟已踏入筑基！外门师姐妹们提起你都赞不绝口呢。”', '“筑基之后寿元大增，这炉温养根基的新丹正合你用。”'],
        2: ['“金丹大道……昔日古亭初见时，我便知你绝非池中之物。”', '“如今连宗门长老见了你都要称一声真人，可你还是老样子。”'],
        3: ['“元婴之境，举手投足皆引动天地灵气……你飞升那日，可别忘了带我一程。”', '“站在你身旁，竟连丹火都比往日温顺三分。”'],
        4: ['“化神尊者却还肯乖乖来喝我泡的粗茶，说出去怕是没人信呢。”']
      },
      dualTexts: [
        '月华如水，你与苏清秋相对而坐，两股温润灵息交融流转，周身经脉竟通透了几分。',
        '丹房外竹影婆娑，苏清秋轻声指点吐纳韵律，二人气息相合，修为悄然精进。'
      ],
      bondText: '苏清秋接过同心玉佩，耳尖微红，轻声道：“往后岁岁年年，愿与道友共赴长生。”'
    },
    {
      id: 'npc_shen_mochen',
      name: '沈墨尘',
      title: '落霞散修剑客',
      style: 'sword',
      romancable: true,
      meetHint: '在【落霞幽林】外出探险时，可循着剑鸣声与之结识。',
      desc: '青衫负剑，眉目冷峻如霜。不隶属任何宗门，只愿以手中三尺青锋遍访天下奇峰。',
      favoriteGifts: ['gift_wine', 'gift_tea'],
      friendBonus: { atkMult: 0.08, critChance: 0.03, swordMult: 0.08 },
      companionBonus: { atkMult: 0.25, critChance: 0.08, comboChance: 0.06, spd: 12, cultMult: 0.16 },
      spar: { name: '沈墨尘（收锋演剑）', hp: 620, atk: 78, def: 26, spd: 26, exp: 190 },
      greetings: {
        low: [
          '“剑道无他，唯心定与手稳而已。道友根骨不错。”',
          '“林中妖兽近日躁动，若遇强敌，切记抢占先手。”',
          '“好酒配快剑，可惜坊市里的灵酒总淡了些。”'
        ],
        mid: [
          '“方才演练了一套残剑，总觉得差个对手。待你再进一层，定要痛快一战。”',
          '“这把剑跟了我十年，从不轻示于人——不过若你需要，我可替你斩开前路。”',
          '“落霞甚美，只是独看久了，偶尔也会想起你的声音。”'
        ],
        companion: [
          '“你放心去探寻你的大道，背后的一切，交给我的剑。”',
          '“从前以为剑客当孑然一身，遇见你后，才知有牵挂的剑更稳。”',
          '“今夜风清，先共饮一杯，再论剑修心。”'
        ]
      },
      dualTexts: [
        '你与沈墨尘于霞雾中切磋演法，剑意与灵力彼此激荡印证，两人皆有所悟。',
        '晚风拂过林梢，沈墨尘与你并肩吐纳，锐利剑气化作温润灵流，洗练着丹田根基。'
      ],
      realmGreetings: {
        1: ['“筑基已成，你的剑气比初见时凝实了数倍。”'],
        2: ['“好一个金丹剑意！来，今日不必再留手，与我痛快一战！”', '“我追寻多年的对手，原来就在身边。”'],
        3: ['“元婴境……连我手中这柄剑都在向你低鸣。此生能与你论剑，足矣。”'],
        4: ['“化神之姿，已可开宗立派。只是别忘了陪我饮酒。”']
      },
      bondText: '沈墨尘郑重将同心玉佩系于剑穗旁，唇角罕见地扬起笑意：“此剑为誓，此生不负。”'
    },
    {
      id: 'npc_yun_shu',
      name: '云舒',
      title: '天雷阁游历女修',
      style: 'thunder',
      romancable: true,
      meetHint: '在【落霞幽林】或【黑风古矿】雷雨探险时，有缘相逢。',
      desc: '紫衣束发，腰悬引雷玉牌。言辞犀利略带傲气，却最护短，外出游历只为寻找一处天然雷池。',
      favoriteGifts: ['gift_jade', 'gift_wine'],
      friendBonus: { maxMp: 80, mpRegen: 6, thunderMult: 0.10 },
      companionBonus: { maxMp: 260, mpRegen: 18, thunderMult: 0.25, armorPen: 0.08, cultMult: 0.22 },
      spar: { name: '云舒（指尖戏雷）', hp: 880, atk: 112, def: 34, spd: 32, exp: 310 },
      greetings: {
        low: [
          '“哼，你这引灵的架势还算像样，勉强配与我同行一阵。”',
          '“天雷阁的雷法讲究快、准、绝，可别像凡俗修士那般畏首畏尾。”',
          '“方才云层里隐隐有紫雷闪过，可惜没劈中那只吵闹的妖兽。”'
        ],
        mid: [
          '“呐，这枚避雷符你拿着——才不是担心你，只是怕你劈焦了没人替我拎灵石！”',
          '“和你一起斗法倒是痛快，比宗门里那些古板师兄有趣多了。”',
          '“下次若寻到雷击灵木，第一眼要拿给我看哦。”'
        ],
        companion: [
          '“既然成了我云舒的道侣，往后天塌下来……本姑娘一记神雷替你劈开！”',
          '“别总是看别人，我今日特意换了支新玉簪，你还没夸我呢。”',
          '“雷鸣之夜灵气最盛，过来陪我一同引雷共修吧。”'
        ]
      },
      dualTexts: [
        '紫电在指尖轻轻跳跃却不伤分毫，你与云舒灵力交汇，丹田灵海隐隐传来雷鸣回响。',
        '云舒收起平日的傲气，细致替你梳理灵脉，半日共修令你灵力精纯不少。'
      ],
      realmGreetings: {
        1: ['“哼，才筑基而已，别得意——不过确实比宗门那些笨蛋快些。”'],
        2: ['“哇……真让你结成金丹了！好吧好吧，本姑娘勉强承认你很厉害！”'],
        3: ['“元、元婴老祖？！喂，就算你这么强了，也不许欺负我！”'],
        4: ['“化神尊者大人，今日天雷阁的弟子们听说我认识你，眼睛都直啦！”']
      },
      bondText: '云舒轻轻哼了一声，却紧紧攥住同心玉佩，耳根泛红：“便宜你了……以后不许反悔！”'
    },
    {
      id: 'npc_bai_li',
      name: '白璃',
      title: '玄霜狐族灵修',
      style: 'thunder',
      romancable: true,
      meetHint: '在【黑风古矿】或【玄霜灵谷】探险时，可能会撞见她的身影。',
      desc: '银发如雪，眼尾微挑，说话总带三分狡黠笑意。擅长寻宝辨阵，对人族的奇珍异宝颇感兴趣。',
      favoriteGifts: ['gift_jade', 'gift_wine'],
      friendBonus: { luck: 6, dropMult: 0.14 },
      companionBonus: { luck: 18, dropMult: 0.30, stoneMult: 0.25, cultMult: 0.20, ins: 6 },
      spar: { name: '白璃（灵狐幻阵）', hp: 1650, atk: 168, def: 62, spd: 42, exp: 640 },
      greetings: {
        low: [
          '“哎呀，这位人族小修士，你身上的灵气闻起来还挺讨喜呢。”',
          '“黑风矿里藏了不少旧宝贝，不过没有本姑娘带路，你可容易踩阵哦。”',
          '“若找到暖阳灵玉，记得先拿来给我瞧瞧！”'
        ],
        mid: [
          '“嘻嘻，我就知道你会来找我。说吧，今天又淘到什么新鲜玩意儿了？”',
          '“这枚护身符是我随手画的，拿去戴着，若在秘境丢了小命我可会生气的。”',
          '“人族寿元虽短，但和你待在一起，倒真希望时间慢些走。”'
        ],
        companion: [
          '“既收了你的同心玉佩，那你这辈子——包括下辈子——都是我的人啦。”',
          '“快些修炼吧，等咱们飞升上界，我要逛遍天宫的珍宝阁！”',
          '“风雪好大，靠过来些，我替你暖暖手再继续吐纳。”'
        ]
      },
      dualTexts: [
        '雪落无声，白璃指尖轻点灵阵，四周灵气骤然汇聚，你与她相视一笑，共纳天地精华。',
        '灵狐秘法最善调和阴阳灵气，半日共修后，你只觉神清气爽，福缘似乎也更盛了。'
      ],
      realmGreetings: {
        1: ['“筑基啦？身上的灵气闻起来更香甜了呢，嘻嘻。”'],
        2: ['“金丹真人！这下就算去玄霜深处撬古阵，也完全不怕啦！”'],
        3: ['“人族修士能修到元婴可真了不起，看来本姑娘的眼光天下第一！”'],
        4: ['“化神尊者~ 以后飞升上界，记得牵紧我的手哦。”']
      },
      bondText: '白璃眨了眨琥珀色的眼眸，将同心玉佩贴近心口，笑靥如花：“好呀，那以后仙路漫漫，我陪你闹个够。”'
    },
    {
      id: 'npc_tie_shan',
      name: '铁山',
      title: '黑风体修 · 炼器师',
      style: 'body',
      romancable: false,
      perk: 'reforgeDiscount',
      perkDesc: '友善后装备重铸费用 -20%，相知后 -40%。',
      meetHint: '在【黑风古矿】探险时，可在轰鸣的打铁炉旁结识这位豪爽大汉。',
      desc: '身高九尺、赤膊披围裙的粗犷体修。一手炼器锤法震慑群妖，最敬重重情重义的硬骨头。',
      favoriteGifts: ['gift_wine'],
      friendBonus: { maxHp: 280, def: 28, thorns: 0.08, dmgReduce: 0.04 },
      companionBonus: { maxHp: 280, def: 28, thorns: 0.08, dmgReduce: 0.04 },
      spar: { name: '铁山（玄铁硬功）', hp: 1400, atk: 120, def: 75, spd: 18, exp: 480 },
      greetings: {
        low: [
          '“哈哈！小兄弟身板还不错，来喝一碗矿洞烧刀子？”',
          '“法宝词条不趁手？带灵石来找老铁重铸就是！”',
          '“法修花里胡哨，挨老子一拳还不都得趴下！”'
        ],
        mid: [
          '“好兄弟来了！今日炉火正旺，你的法器若要洗练，老铁只收成本价！”',
          '“当年血煞门抢了俺的玄铁矿，迟早要连本带利砸回去。”',
          '“走，去空地过两招，别怕打疼俺！”'
        ],
        companion: []
      },
      dualTexts: [
        '铁山扛起巨锤陪你在岩壁间锤炼气血，一拳一脚皆带风雷之声，筋骨愈发坚韧。',
        '二人对饮烈酒后各守一方吐纳，铁山传授的几句护体口诀令你受益良多。'
      ],
      realmGreetings: {
        1: ['“哈哈，筑基了！这身板总算经得起老铁半锤了！”'],
        2: ['“好小子，都成金丹真人了还记得来看老铁！快，拿你的地品法宝来洗洗词条！”'],
        3: ['“元婴老祖驾临俺这破矿洞，老铁的打铁炉都要沾仙气喽！”'],
        4: ['“化神尊者！俺这辈子能替尊者重铸过法器，吹牛能吹一千年！”']
      },
    },
    {
      id: 'npc_lu_xuanji',
      name: '陆玄机',
      title: '云游天机盲叟',
      style: null,
      romancable: false,
      perk: 'divination',
      perkDesc: '常驻悟性与福缘加持，闲谈可偶获天机修为点拨。',
      meetHint: '达到【炼气二层】后在【青云山脚】探险，可偶遇摆摊算卦的老道。',
      desc: '双目覆以青布，手持竹幡的神秘老道。言语常带机锋，似对上古《青云秘卷》知之甚详。',
      favoriteGifts: ['gift_tea', 'gift_wine'],
      friendBonus: { ins: 8, luck: 8, cultMult: 0.14, breakBonus: 0.04 },
      companionBonus: { ins: 8, luck: 8, cultMult: 0.14, breakBonus: 0.04 },
      spar: null,
      greetings: {
        low: [
          '“道友印堂隐有紫气，只是前路伴有一缕血煞，须慎之又慎。”',
          '“一饮一啄，莫非前定。能遇上《青云秘卷》者，绝非凡俗。”',
          '“莫问老夫来历，且问你自己——修仙所求者，长生乎？自在乎？”'
        ],
        mid: [
          '“不错不错，你的道心比初见时稳固了数倍。寒渊将启，机缘就在其中。”',
          '“天机不可尽泄，但这句口诀你且记牢：剑雷体毒，皆是渡河之舟。”',
          '“喝了道友这杯好茶，老夫便替你多看顾三分气运吧。”'
        ],
        companion: []
      },
      dualTexts: [
        '陆玄机以竹杖在青石上划出八卦星图，你凝神观之，竟觉天地灵气运转如掌上观纹。',
        '老道轻声诵念半卷无名道经，字字如晨钟暮鼓，震散了你心头积郁的瓶颈。'
      ],
      realmGreetings: {
        1: ['“不错，筑基之象稳如泰山，老夫没看走眼。”'],
        2: ['“金丹既成，命数已开始由己不由天。前路奇遇，将愈发浩瀚。”'],
        3: ['“元婴出窍，可窥大道一角。此界之笼，怕是快关不住道友了。”'],
        4: ['“化神圆满之日，便是仙门大开之时。老夫静候佳音。”']
      }
    },
    {
      id: 'npc_xiao_lin',
      name: '萧凛',
      title: '赤霄狂徒',
      romancable: true,
      meetHint: '达到【筑基初期】后在【落霞幽林】或【黑风古矿】探险，可撞见这位嗜酒焚天的红衣散修。',
      desc: '玄红大氅，眉宇间带着几分桀骜不驯的野气。因不满宗门虚伪叛出赤霄宗，最擅炽焰与燃血爆发。',
      favoriteGifts: ['gift_wine', 'gift_jade'],
      friendBonus: { burnMult: 0.14, critMult: 0.16, lifesteal: 0.03 },
      companionBonus: { burnMult: 0.30, critMult: 0.35, lifesteal: 0.07, finalDmg: 0.08, cultMult: 0.20 },
      spar: { name: '萧凛（烈焰狂斩）', hp: 1150, atk: 142, def: 42, spd: 30, exp: 420 },
      greetings: {
        low: [
          '“少拿正道那套规矩教训我，实力才是修仙界唯一的道理。”',
          '“有好酒吗？没有就别挡着我晒太阳。”',
          '“赤霄宗那群伪君子若敢追来，我一把火全烧了！”'
        ],
        mid: [
          '“喂，今晚去喝一坛？就咱俩，不许推辞。”',
          '“世人皆骂我狂徒，唯有你从不戴有色眼镜看我。”',
          '“谁敢动你一根汗毛，我让他连灰都剩不下。”'
        ],
        companion: [
          '“老子这辈子不拜天地、不敬宗门，唯独栽在你手里了。”',
          '“来，靠紧点，我的火焰永远不会伤到你。”',
          '“只要你在身边，就算与全天下为敌又何妨？”'
        ]
      },
      realmGreetings: {
        2: ['“哈哈！金丹了！这下咱俩联手，这方圆千里谁敢惹？”'],
        3: ['“元婴老祖……行啊，看来我也得拼命修炼，免得被你甩太远！”'],
        4: ['“化神尊者？在我眼里，你还是那个肯陪我喝酒的傻瓜。”']
      },
      dualTexts: [
        '篝火映红了夜空，萧凛与你并肩吐纳，炽烈灵火化作暖流淬炼着你的丹田。',
        '你与萧凛在烈焰剑气中彼此交锋，痛快淋漓，修为随之暴涨。'
      ],
      bondText: '萧凛一把夺过同心玉佩塞进怀里，耳根通红却依旧嘴硬：“既给了我，这辈子你可别想赖账！”'
    },
    {
      id: 'npc_gu_changfeng',
      name: '顾长风',
      title: '玄冰阁外事执事',
      romancable: false,
      perk: 'shopDiscount',
      perkDesc: '友善后坊市购物 -10%，相知后 -20%！',
      meetHint: '达到【金丹初期】后在【黑风古矿】或【玄霜灵谷】探险，可偶遇这位摇扇而行的儒雅商人。',
      desc: '青衫玉扇，举止温文尔雅。执掌玄冰阁对外商路，消息灵通，最善结交有潜力的青年才俊。',
      favoriteGifts: ['gift_tea', 'gift_jade'],
      friendBonus: { stoneMult: 0.18, dropMult: 0.14, ins: 6 },
      companionBonus: { stoneMult: 0.18, dropMult: 0.14, ins: 6 },
      spar: null,
      greetings: {
        low: [
          '“和气生财，道友若在坊市看中什么秘籍符文，尽管报顾某的名字。”',
          '“玄霜灵谷近来风雪渐大，寒髓晶的价格怕是要涨喽。”'
        ],
        mid: [
          '“道友如今已是贵客，坊市所有货品顾某皆按八折奉上。”',
          '“与道友结交，是顾某近百年来最划算的一笔买卖。”'
        ],
        companion: []
      },
      realmGreetings: {
        2: ['“金丹真人光临，顾某有失远迎！请上座！”'],
        3: ['“元婴老祖亲至，莫说八折，便是替老祖跑腿也是顾某的荣幸。”'],
        4: ['“化神尊者！阁中珍宝任凭挑选，顾某愿为尊者效犬马之劳。”']
      },
      dualTexts: [
        '顾长风取出珍藏的古商手札与你品茗论道，奇闻异事间竟令你灵台豁然开朗。'
      ]
    }
  ];

  Data.NPCS = {};
  Data.NPC_LIST = npcs;
  npcs.forEach((n) => { Data.NPCS[n.id] = n; });
})(typeof window !== 'undefined' ? window : globalThis);
