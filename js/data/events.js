(function (global) {
  'use strict';
  const Data = global.XianTu.Data;

  /**
   * 主线剧情指引（用于在历练页展示清晰目标）
   */
  Data.MAIN_QUESTS = [
    {
      id: 'mq_1',
      eventId: 'ev_mq_1',
      title: '第一幕 · 玉简异象',
      doneFlag: 'mq_1_done',
      zones: ['zone_qingyun'],
      minRealm: 0,
      cluesNeeded: 2,
      clueSnippets: [
        '山风掠过竹梢，你拾起半片刻着残缺云纹的青玉碎屑，指尖隐约感到一丝微弱灵颤。',
        '途经山脚茶棚，听闻老樵夫低语：近日后山夜半常有青光冲天，似有上古玉简将现。'
      ],
      rewardHint: '开启主线 · 本世道痕',
      hint: '在【青云山脚】及周边漫行历练，随缘收集异象传闻；线索齐备后自会引出正幕。'
    },
    {
      id: 'mq_2',
      eventId: 'ev_mq_2',
      title: '第二幕 · 霞林剑痕',
      doneFlag: 'mq_2_done',
      requireFlag: 'mq_1_done',
      zones: ['zone_luoxia'],
      minRealm: 3,
      cluesNeeded: 3,
      clueSnippets: [
        '路旁一株古松树干上留着一道极深的血色剑痕，煞气经年未散，隐约指向落霞深处。',
        '一位匆忙赶路的散修压低声音提醒你：近来有血煞门暗哨在霞雾中四处翻找第二枚秘卷之钥。',
        '怀中青云残简忽而微微发烫，隐隐与霞林深处某处古剑气产生了共鸣。'
      ],
      rewardHint: '血煞线索 · 筑基丹 · 本世道痕',
      hint: '达到炼气圆满后在【落霞幽林】及周边漫行，追查血煞门与秘卷第二钥的踪迹。'
    },
    {
      id: 'mq_3',
      eventId: 'ev_mq_3',
      title: '第三幕 · 矿底黑祭',
      doneFlag: 'mq_3_done',
      requireFlag: 'mq_2_done',
      zones: ['zone_mine'],
      minRealm: 6,
      cluesNeeded: 3,
      clueSnippets: [
        '你在矿道碎石间发现几枚画满诡异暗红符文的祭旗残片，空气中弥漫着刺骨寒意。',
        '从失控傀儡核心的残存灵影里，你窥见黑袍祭司正驱赶大批邪修向古矿最底层汇聚。',
        '脚下大地传来一声低沉闷响，似有某种被镇压千年的古老封印正在矿底剧烈松动！'
      ],
      rewardHint: '寒渊线索 · 结金丹 · 本世道痕',
      hint: '在【黑风古矿】一带漫行探查，循着黑祭线索逼近血煞门祭司的阴谋。'
    },
    {
      id: 'mq_4',
      eventId: 'ev_mq_4',
      title: '第四幕 · 寒渊问道',
      doneFlag: 'mq_4_done',
      requireFlag: 'mq_3_done',
      zones: ['zone_frost'],
      minRealm: 9,
      cluesNeeded: 3,
      clueSnippets: [
        '玄霜谷的冰镜崖壁倒映出的并非你的面容，而是一道模糊却威严的上古剑修虚影。',
        '你在风雪中拾到一页冻僵的古修手札，上面潦草写着：“欲取寒渊真钥，先过己心之劫。”',
        '识海深处忽起清越钟鸣，寒渊封印的入口已在漫天飞雪尽头悄然敞开。'
      ],
      rewardHint: '心魔试炼 · 化婴破障丹 · 本世道痕',
      hint: '踏入【玄霜灵谷】随缘漫行，待寒渊线索齐备，直面心魔抉择己道。'
    },
    {
      id: 'mq_5',
      eventId: 'ev_mq_5',
      title: '第五幕 · 仙门初启',
      doneFlag: 'mq_5_done',
      requireFlag: 'mq_4_done',
      zones: null,
      minRealm: 12,
      cluesNeeded: 3,
      clueSnippets: [
        '夜观天象，苍溟界穹顶的星辰轨迹竟与你怀中青云秘卷的纹路悄然重合。',
        '行至高处，云海深处隐约传来一阵飘渺仙乐，元婴随之轻颤，似有上界召唤。',
        '青云秘卷三钥灵光尽数贯通，只待下一场机缘，便可引动仙门异象！'
      ],
      rewardHint: '青云秘卷·真本（飞升前置）',
      hint: '突破至【元婴初期】后在任意区域漫行，静候秘卷圆满与上界天兆。'
    },
    {
      id: 'mq_6',
      eventId: 'ev_mq_6',
      title: '第六幕 · 天门印信',
      doneFlag: 'mq_6_done',
      requireFlag: 'mq_5_done',
      zones: ['zone_star', 'zone_sky'],
      minRealm: 16,
      cluesNeeded: 3,
      clueSnippets: [
        '星砂残片间闪烁着一点不灭金芒，那是三千七百年前上古尊者陨落时遗留的道印。',
        '凌霄罡风中仿佛回荡着九道沧桑叹息，考验着你这具化神道躯的道心是否纯粹。',
        '九尊残印已尽数响应你的气息，天门印信即将于下一处高台凝聚成形！'
      ],
      rewardHint: '天门印信 · 天赋点 +1 · 本世道痕',
      hint: '踏入【化神初期】后在【星陨废墟】或【凌霄云台】漫行，凝聚登仙印信。'
    }
  ];

  /**
   * 奇遇与剧情事件表（主线 + NPC 初遇/支线 + 丰富随机奇遇）
   * 支持字段：
   * - isMain: true 标记为主线卷轴
   * - zones / minRealm / requireFlag / forbidFlag / minAffinity: { id, val } / weight
   * - choices: { label, desc, cost, check, effect, success, fail }
   */
  Data.EVENTS = [
    // ==================== 主线剧情：《青云秘卷》 ====================
    {
      id: 'ev_mq_1',
      isMain: true,
      title: '【主线】玉简异象',
      zones: ['zone_qingyun'],
      forbidFlag: 'mq_1_done',
      weight: 90,
      text: '你在一处被雷火劈开的枯松根下，拾得半枚温热的青玉残简。灵力刚一注入，简中竟浮现出“青云秘卷·残”五字与一幅指向【落霞幽林】与【黑风古矿】的星图！与此同时，一股微弱的剑意与雷光自简中逸散。',
      choices: [
        {
          label: '引动简中残余剑意入体',
          desc: '偏重剑道，获《流风剑式》残卷与修为',
          effect: {
            setFlag: 'mq_1_done',
            talentPoints: 1,
            exp: 80,
            stones: 40,
            items: [{ id: 'book_basic_sword', count: 1 }],
            log: '一丝凌厉剑意掠过识海，你将残简妥善收好，决定日后前往落霞幽林一探究竟。'
          }
        },
        {
          label: '凝神感应简中雷光符文',
          desc: '偏重雷法，获《青冥引雷手》与修为',
          effect: {
            setFlag: 'mq_1_done',
            talentPoints: 1,
            exp: 80,
            stones: 40,
            items: [{ id: 'book_palm_thunder', count: 1 }],
            log: '指尖跃起一缕细微电弧，你记下星图方位，暗下决心查明青云秘卷的秘密。'
          }
        },
        {
          label: '细察简背沾染的异草药纹',
          desc: '偏重毒丹，获《碧磷蚀骨掌》与回气丹',
          effect: {
            setFlag: 'mq_1_done',
            talentPoints: 1,
            exp: 80,
            stones: 30,
            items: [{ id: 'book_poison_art', count: 1 }, { id: 'pill_heal_s', count: 2 }],
            log: '你在残简背面认出数种古药配伍，并记住了落霞幽林的星图标记。'
          }
        }
      ]
    },
    {
      id: 'ev_mq_2',
      isMain: true,
      title: '【主线】霞林剑痕',
      zones: ['zone_luoxia'],
      requireFlag: 'mq_1_done',
      forbidFlag: 'mq_2_done',
      weight: 95,
      text: '顺着星图指引，你在落霞幽林深处发现一座刻满剑痕的石台。一名身着血袍的暗哨正试图撬走台心的青玉残片！见你现身，他阴恻恻一笑：“多管闲事的小辈，正好拿你祭旗！”',
      choices: [
        {
          label: '拔剑截杀血煞暗哨！',
          desc: '与【血煞门暗哨】交战，胜则推进主线并获秘卷第二钥',
          effect: {
            triggerCombatEnemy: 'story_blood_scout',
            onWin: {
              setFlag: 'mq_2_done',
              exp: 260,
              stones: 220,
              insight: 25,
              items: [{ id: 'pill_qi_break', count: 1 }],
              log: '你击毙暗哨夺回第二枚青玉残片！两片玉简合一，指向了【黑风古矿】深处的血煞祭坛。'
            },
            onLose: {
              log: '暗哨手段狠辣，你被迫暂退，待实力精进后再来夺取残片。'
            }
          }
        },
        {
          label: '先隐匿气息记下方位，改日再来',
          desc: '暂不交战',
          effect: {
            log: '你记下血煞门暗哨的巡逻规律，悄悄退回林外。'
          }
        }
      ]
    },
    {
      id: 'ev_mq_3',
      isMain: true,
      title: '【主线】矿底黑祭',
      zones: ['zone_mine'],
      requireFlag: 'mq_2_done',
      forbidFlag: 'mq_3_done',
      weight: 95,
      text: '黑风古矿最深处火光冲天，血煞祭司正以妖兽内丹催动邪阵，试图强行撕开【玄霜灵谷】的寒渊封印！阵眼处悬浮着最后一块青玉残片。',
      choices: [
        {
          label: '正面冲阵，斩杀血煞祭司！',
          desc: '迎战【血煞祭司】（筑基圆满），胜则推进主线',
          effect: {
            triggerCombatEnemy: 'story_blood_elder',
            onWin: {
              setFlag: 'mq_3_done',
              talentPoints: 1,
              exp: 980,
              stones: 420,
              items: [{ id: 'pill_zhuji_break', count: 1 }, { id: 'pill_ins', count: 1 }],
              log: '血煞祭司伏诛，邪阵轰然崩塌！三枚青玉残片终于集齐，唯有前往【玄霜灵谷】寒渊方可解封真本。'
            },
            onLose: {
              log: '邪阵反噬凶猛，你负伤撤出矿洞，需继续提升境界与装备词条。'
            }
          }
        },
        {
          label: '借矿道阴影先行撤离整备',
          desc: '保全状态',
          effect: {
            log: '你记牢祭坛布局，决定养精蓄锐后再来破阵。'
          }
        }
      ]
    },
    {
      id: 'ev_mq_4',
      isMain: true,
      title: '【主线】寒渊问道',
      zones: ['zone_frost'],
      requireFlag: 'mq_3_done',
      forbidFlag: 'mq_4_done',
      weight: 95,
      text: '暴风雪在寒渊石碑前骤然静止。三枚青玉残片化作流光没入冰壁，一道与你容貌相似的虚影踏雪而出——正是秘卷设下的【寒渊心魔】！“唯有胜过自己，方有资格执掌《青云秘卷》！”',
      choices: [
        {
          label: '直面心魔，一战证道！',
          desc: '迎战【寒渊心魔】（金丹圆满），胜则获地品法宝【青云秘卷·真本】',
          effect: {
            triggerCombatEnemy: 'story_heart_demon',
            onWin: {
              setFlag: 'mq_4_done',
              exp: 3200,
              stones: 1200,
              insight: 60,
              items: [{ id: 'eq_qingyun_scroll', count: 1 }],
              log: '心魔化作点点冰晶消散！完整的【青云秘卷·真本】落入你手，其中记载着元婴之后开启仙门的秘辛。'
            },
            onLose: {
              log: '心魔攻势凌厉，你守住灵台退回谷口。'
            }
          }
        },
        {
          label: '暂且稳固心境，日后再试',
          desc: '退回谷口',
          effect: {
            log: '你深吸一口寒气，转身离开冰壁。'
          }
        }
      ]
    },
    {
      id: 'ev_mq_5',
      isMain: true,
      title: '【主线】仙门初启',
      minRealm: 12,
      requireFlag: 'mq_4_done',
      forbidFlag: 'mq_5_done',
      weight: 100,
      text: '踏入元婴之境的刹那，《青云秘卷·真本》无风自展，万丈金光直冲云霄！九天之上隐约浮现出一座古老仙门的轮廓。远方山头，曾与你并肩的故人与道侣纷纷抬头望来，微笑致意——属于你的下界传奇，才刚刚翻开序章。',
      choices: [
        {
          label: '收拢金光，稳步筹备飞升之道',
          desc: '完成当前全部主线，获丰厚纪念奖励',
          effect: {
            setFlag: 'mq_5_done',
            talentPoints: 1,
            exp: 8000,
            stones: 2400,
            insight: 100,
            items: [{ id: 'pill_ins', count: 2 }, { id: 'pill_luck', count: 2 }, { id: 'eq_xuanwu_bell', count: 1 }],
            log: '恭喜完成《青云秘卷》全部五幕主线！你获赠【玄武镇魂钟】与悟道灵丹，可继续精进 Build、结缘众友或等待后续上界篇章！'
          }
        }
      ]
    },

    // ==================== NPC 初遇与专属支线 ====================
    {
      id: 'ev_meet_su',
      title: '药圃古亭逢故人',
      zones: ['zone_qingyun'],
      forbidFlag: 'met_su',
      weight: 48,
      text: '你沿着青云山脚的碎石小径前行，忽闻一阵清雅药香。转过竹林，只见一位月白素裙的女修正在古亭边轻拂露水，身旁竹篮里盛满青灵草。见你走近，她略一颔首：“道友也是来采药的吗？前坡那几株灵草刚被妖狼惊扰，还请小心。”',
      choices: [
        {
          label: '拱手致谢，赠她两株沿途采的草药',
          desc: '热情结交，结识【苏清秋】',
          effect: {
            setFlag: 'met_su',
            unlockNpc: 'npc_su_qingqiu',
            affinity: { id: 'npc_su_qingqiu', delta: 15 },
            items: [{ id: 'pill_heal_s', count: 1 }],
            log: '女修嫣然一笑，自报家门乃青云外门丹师苏清秋，并回赠了你一瓶回气丹。'
          }
        },
        {
          label: '静立请教草木药理',
          desc: '以诚相待，结识【苏清秋】并获修为',
          effect: {
            setFlag: 'met_su',
            unlockNpc: 'npc_su_qingqiu',
            affinity: { id: 'npc_su_qingqiu', delta: 10 },
            exp: 50,
            log: '苏清秋与你聊了半柱香的养气药理，你顿觉灵台清明，修为略有进益。'
          }
        }
      ]
    },
    {
      id: 'ev_meet_lu',
      title: '青石摊前听天机',
      zones: ['zone_qingyun'],
      minRealm: 1,
      forbidFlag: 'met_lu',
      weight: 38,
      text: '山道旁的古槐下坐着一位双目覆青布的老道，身旁竹幡写着“铁口直断，只渡有缘”。你尚未开口，他便笑道：“小友步履带风，体内灵气虽浅却隐有奇象，可愿坐下喝杯粗茶？”',
      choices: [
        {
          label: '奉上 15 灵石求老道指点一卦',
          desc: '结识【陆玄机】，好感 +20 并获修为',
          cost: { stones: 15 },
          effect: {
            setFlag: 'met_lu',
            unlockNpc: 'npc_lu_xuanji',
            affinity: { id: 'npc_lu_xuanji', delta: 20 },
            expScale: 1.6,
            log: '老道自称陆玄机，轻抚竹幡赠你四字：“顺心而为。”你灵台豁然一亮！'
          }
        },
        {
          label: '躬身行礼，免费讨一杯茶听他闲聊',
          desc: '结识【陆玄机】，好感 +10',
          effect: {
            setFlag: 'met_lu',
            unlockNpc: 'npc_lu_xuanji',
            affinity: { id: 'npc_lu_xuanji', delta: 10 },
            log: '陆玄机哈哈大笑：“倒是个不拘小节的妙人！”二人就此相识。'
          }
        }
      ]
    },
    {
      id: 'ev_meet_shen',
      title: '霞雾松下听剑鸣',
      zones: ['zone_luoxia'],
      forbidFlag: 'met_shen',
      weight: 48,
      text: '落霞幽林深处骤然响起一声清越剑吟，数片枫叶在半空无风自断。你循声拨开雾气，见一名青衫剑客正收剑而立，目光如电地扫来：“脚步还算稳健。来此地历练，胆气倒是不小。”',
      choices: [
        {
          label: '抱拳讨教一二剑招',
          desc: '以武会友，结识【沈墨尘】',
          effect: {
            setFlag: 'met_shen',
            unlockNpc: 'npc_shen_mochen',
            affinity: { id: 'npc_shen_mochen', delta: 15 },
            exp: 120,
            hpPct: -0.06,
            log: '沈墨尘随手递出三招，虽只用了两成力，却令你受益匪浅。收剑后，他将姓氏告之于你。'
          }
        },
        {
          label: '取出清茶相邀共赏晚霞',
          desc: '淡然结交，结识【沈墨尘】',
          effect: {
            setFlag: 'met_shen',
            unlockNpc: 'npc_shen_mochen',
            affinity: { id: 'npc_shen_mochen', delta: 10 },
            stones: 45,
            log: '沈墨尘略感意外，却也落座饮了一盏。临别前，他留下几块灵石与一句“有缘再会”。'
          }
        }
      ]
    },
    {
      id: 'ev_meet_yun',
      title: '紫电骤落逢骄女',
      zones: ['zone_luoxia', 'zone_mine'],
      forbidFlag: 'met_yun',
      weight: 42,
      text: '天色骤暗，一道紫雷擦着你肩头劈下，将身后偷袭的毒藤轰得焦黑！半空落下个紫衣束发的女修，轻轻拍去袖口电花，挑眉道：“喂，呆站着干嘛？连偷袭都躲不开，也敢往深处闯？”',
      choices: [
        {
          label: '拱手盛赞她的雷法精妙',
          desc: '结识【云舒】，好感 +18',
          effect: {
            setFlag: 'met_yun',
            unlockNpc: 'npc_yun_shu',
            affinity: { id: 'npc_yun_shu', delta: 18 },
            items: [{ id: 'pill_energy', count: 1 }],
            log: '云舒嘴角微微一翘，抛来一瓶回神露：“算你还有点眼光，记住我叫云舒！”'
          }
        },
        {
          label: '淡定笑道“其实我方才正准备反击”',
          desc: '结识【云舒】，获少量修为',
          effect: {
            setFlag: 'met_yun',
            unlockNpc: 'npc_yun_shu',
            affinity: { id: 'npc_yun_shu', delta: 12 },
            expScale: 1.4,
            log: '云舒轻哼一声：“嘴倒挺硬，下次切磋让我看看你的真本事！”'
          }
        }
      ]
    },
    {
      id: 'ev_meet_tie',
      title: '矿洞炉火响铁锤',
      zones: ['zone_mine'],
      forbidFlag: 'met_tie',
      weight: 46,
      text: '铛——铛——！废矿拐角处竟燃着一座熊熊地火炉，一名身高九尺的赤膊大汉正抡锤锻打玄铁。见你探头，他咧嘴大笑：“小兄弟，别怕！老铁我只是借这儿的灵火打几件趁手家伙。搭把手拉下风箱？”',
      choices: [
        {
          label: '二话不说挽袖帮忙拉风箱',
          desc: '结识【铁山】，好感 +22 并获灵品防具',
          effect: {
            setFlag: 'met_tie',
            unlockNpc: 'npc_tie_shan',
            affinity: { id: 'npc_tie_shan', delta: 22 },
            items: [{ id: 'eq_stone_ring', count: 1 }],
            log: '铁山拍得你肩膀生疼：“痛快！这枚刚打好的【磐石指环】送你了，以后洗装备词条找老铁打折！”'
          }
        },
        {
          label: '站在一旁请教炼器诀窍',
          desc: '结识【铁山】，好感 +12',
          effect: {
            setFlag: 'met_tie',
            unlockNpc: 'npc_tie_shan',
            affinity: { id: 'npc_tie_shan', delta: 12 },
            stones: 80,
            log: '铁山爽朗地讲了些辨识装备词条的门道，还顺手塞给你一把碎灵石。'
          }
        }
      ]
    },
    {
      id: 'ev_meet_bai',
      title: '残阵之中见银狐',
      zones: ['zone_mine', 'zone_frost'],
      forbidFlag: 'met_bai',
      weight: 48,
      text: '昏暗的古道旁，一道泛着淡蓝微光的禁制阵法困住了一只通体雪白的灵狐——眨眼间白雾散去，化作一名银发狡黠的少女，正托腮冲你挥手：“喂，路过的修士，帮我把那块阵眼石踢歪一点，我分你一半宝贝如何？”',
      choices: [
        {
          label: '以灵力击偏阵眼石助她脱困',
          desc: '仗义相助，结识【白璃】',
          effect: {
            setFlag: 'met_bai',
            unlockNpc: 'npc_bai_li',
            affinity: { id: 'npc_bai_li', delta: 18 },
            stones: 160,
            items: [{ id: 'gift_jade', count: 1 }],
            log: '残阵应声而散，白璃笑盈盈地抛来一袋灵石与一枚暖阳灵玉：“本姑娘叫白璃，记住我啦！”'
          }
        },
        {
          label: '先仔细盘问来历再缓缓破阵',
          desc: '谨慎稳妥，结识【白璃】',
          effect: {
            setFlag: 'met_bai',
            unlockNpc: 'npc_bai_li',
            affinity: { id: 'npc_bai_li', delta: 10 },
            exp: 220,
            log: '白璃撇撇嘴道出自己是玄霜狐族修士，脱困后还顺手点拨了你几句阵法诀窍。'
          }
        }
      ]
    },

    // --- NPC 专属后续支线 ---
    {
      id: 'ev_su_followup',
      title: '亭下重逢赠新茶',
      zones: ['zone_qingyun', 'zone_luoxia'],
      requireFlag: 'met_su',
      forbidFlag: 'su_story_1',
      weight: 28,
      text: '山间微雨初歇，你在凉亭避雨时恰好撞见抱着药篓的苏清秋。她笑着递来一只青瓷小罐：“上次说的清心茶终于焙好了，留了一罐给你。”',
      choices: [
        {
          label: '开心收下，并与她共饮一盏',
          desc: '苏清秋好感 +25，获【清心灵茶】×2',
          effect: {
            setFlag: 'su_story_1',
            affinity: { id: 'npc_su_qingqiu', delta: 25 },
            items: [{ id: 'gift_tea', count: 2 }],
            log: '雨声淅沥，茶香袅袅。二人聊至暮色四合，关系又亲近了不少。'
          }
        }
      ]
    },
    {
      id: 'ev_su_story_2',
      title: '夜雨守炉话心事',
      minAffinity: { id: 'npc_su_qingqiu', val: 70 },
      forbidFlag: 'su_story_2',
      weight: 34,
      text: '深夜雨急，丹房内炉火明灭。苏清秋托腮看着翻滚的丹砂，轻声道：“其实宗门长老曾劝我放弃救治散修，专心冲击长生……道友觉得，我是不是太傻了？”',
      choices: [
        {
          label: '握住她的手：“若失了本心，长生又有何趣？”',
          desc: '苏清秋好感 +35，获【青莲药袍】与修为',
          effect: {
            setFlag: 'su_story_2',
            affinity: { id: 'npc_su_qingqiu', delta: 35 },
            items: [{ id: 'eq_lotus_cloak', count: 1 }],
            expScale: 2.0,
            log: '苏清秋眼眶微润，将亲手缝制的【青莲药袍】披在你肩上，此后你们的情谊愈发深厚。'
          }
        }
      ]
    },
    {
      id: 'ev_shen_story_1',
      title: '断崖共饮论旧剑',
      zones: ['zone_luoxia', 'zone_mine'],
      minAffinity: { id: 'npc_shen_mochen', val: 50 },
      forbidFlag: 'shen_story_1',
      weight: 32,
      text: '残阳如血，沈墨尘独坐断崖饮酒，罕见地向你敞开心扉：“我曾有一位师兄，三年前正是死在血煞门手里。所以我才一直追查至此。”',
      choices: [
        {
          label: '举坛与他碰杯：“这笔账，算我一份。”',
          desc: '沈墨尘好感 +35，获【青冥剑衫】',
          effect: {
            setFlag: 'shen_story_1',
            affinity: { id: 'npc_shen_mochen', delta: 35 },
            items: [{ id: 'eq_sword_robe', count: 1 }],
            expScale: 1.8,
            log: '沈墨尘沉默片刻，深深看了你一眼：“好。”他赠你一件随身多年的【青冥剑衫】。'
          }
        }
      ]
    },
    {
      id: 'ev_yun_story_1',
      title: '雷崖避雨试新符',
      minAffinity: { id: 'npc_yun_shu', val: 50 },
      forbidFlag: 'yun_story_1',
      weight: 32,
      text: '暴雨倾盆，你与云舒同躲在一处窄小山洞中。她鼓着腮帮子把一枚还带余温的法杖递过来：“哼，刚画好的引雷桃杖，本姑娘用不上了，赏你防身！”',
      choices: [
        {
          label: '笑着收下，替她拭去鬓角雨水',
          desc: '云舒好感 +35，获【引雷桃杖】',
          effect: {
            setFlag: 'yun_story_1',
            affinity: { id: 'npc_yun_shu', delta: 35 },
            items: [{ id: 'eq_thunder_staff', count: 1 }],
            log: '云舒瞬间像被雷电击中般往后一缩，偏过头小声嘀咕：“……下不为例！”'
          }
        }
      ]
    },
    {
      id: 'ev_bai_story_1',
      title: '雪夜秘宝分赃大会',
      minAffinity: { id: 'npc_bai_li', val: 60 },
      forbidFlag: 'bai_story_1',
      weight: 32,
      text: '白璃兴冲冲地拽你钻进一处暖烘烘的冰窟，地上堆着一堆闪闪发亮的灵石与玉坠：“嘻嘻，这是我从古老阵法里顺出来的，见者有份！”',
      choices: [
        {
          label: '选走一半灵石与【灵狐尾坠】',
          desc: '白璃好感 +30，获灵石与装备',
          effect: {
            setFlag: 'bai_story_1',
            affinity: { id: 'npc_bai_li', delta: 30 },
            stonesScale: 2.5,
            items: [{ id: 'eq_fox_charm', count: 1 }],
            log: '白璃开心得尾巴虚影都在身后一晃一晃：“果然还是和你一起寻宝最有趣！”'
          }
        }
      ]
    },

    // ==================== 丰富随机奇遇与区域事件 ====================
    {
      id: 'ev_ancient_stele',
      title: '荒草残碑',
      weight: 18,
      text: '山坳荒草间斜立着一块布满苔藓的石碑，隐约刻有上古修士留下的吐纳心得，只是字迹漫漶难辨。',
      choices: [
        {
          label: '静心参悟碑文',
          desc: '悟性越高成功率越高',
          check: { stat: 'ins', base: 0.42, perPoint: 0.026 },
          success: { expScale: 2.4, insight: 12, log: '你凝神细观半晌，忽觉灵光一闪，碑文竟在脑海中连成一段精妙口诀，修为大增！' },
          fail: { mpPct: -0.35, expScale: -0.45, grantDebuff: 'debuff_muddle', isBad: true, log: '残缺碑文暗藏逆乱意境，强行推演反而令你识海剧痛、灵台蒙尘！' }
        },
        {
          label: '拓印边角纹路，顺道搜寻四周',
          desc: '搜索四周',
          outcomes: [
            { weight: 60, stonesScale: 1.4, items: [{ id: 'mat_spirit_herb', count: 2 }], log: '你在石碑底座下拾得几枚前人遗落的灵石与两株青灵草。' },
            { weight: 40, energy: -6, log: '你在荒草里摸索了半天，除了几只惊飞的虫蚁外一无所获，白耗了脚力。' }
          ]
        },
        {
          label: '挥袖拂去苔藓，试图撬动碑座',
          outcomes: [
            { weight: 30, stonesScale: 2.4, log: '碑座松动，底下果然压着一只锈蚀的小钱袋！' },
            { weight: 45, hpPct: -0.22, energy: -6, isBad: true, log: '石碑骤然歪斜砸下，你险险避开要害却仍被碎石震伤！' },
            { weight: 25, triggerCombat: true, bonusMult: 1.2, isBad: true, log: '惊动了蛰伏在碑底的妖物，它咆哮着扑了出来！' }
          ]
        }
      ]
    },
    {
      id: 'ev_spirit_spring',
      title: '幽谷灵泉',
      weight: 16,
      text: '你拨开藤蔓，意外发现一汪氤氲着白气的浅泉，泉水清冽甘甜，竟蕴含着精纯的天地灵气。',
      choices: [
        {
          label: '掬水畅饮，当场调息',
          desc: '恢复气血灵力并获修为',
          effect: { healPct: 1.0, expScale: 1.5, log: '甘泉入腹化作暖流游走百骸，疲惫一扫而空，气血灵力尽数恢复！' }
        },
        {
          label: '装瓶留作后用',
          desc: '获回神露与回气丹',
          effect: { items: [{ id: 'pill_energy', count: 1 }, { id: 'pill_heal_s', count: 1 }], log: '你小心翼翼地盛了两瓶灵泉，日后历练必派上用场。' }
        }
      ]
    },
    {
      id: 'ev_wandering_peddler',
      title: '云游货郎',
      weight: 15,
      text: '路边大石上坐着一位背着大竹篓的怪老头，见你走过便嘿嘿一笑：“小友有缘，我这儿刚收了一枚封蜡丹药，只需 85 灵石，敢不敢赌一把？”',
      choices: [
        {
          label: '付 85 灵石买下并当场服下',
          desc: '福缘赌运',
          cost: { stones: 85 },
          check: { stat: 'luck', base: 0.38, perPoint: 0.024 },
          success: { items: [{ id: 'pill_exp_m', count: 1 }], expScale: 2.2, insight: 16, log: '丹丸入口竟化作滚滚灵潮！怪老头还顺手塞了你另一枚【聚灵丹】！' },
          fail: { hpPct: -0.28, grantDebuff: 'debuff_qi_chaos', isBad: true, log: '丹药刚下肚便泛起一阵恶臭，竟是过期变质的废丹！回头时怪老头早已没了踪影。' }
        },
        {
          label: '压价到 45 灵石只要一只未拆药瓶',
          cost: { stones: 45 },
          outcomes: [
            { weight: 35, items: [{ id: 'pill_exp_s', count: 1 }], log: '瓶里是一枚寻常的【凝神丹】，勉强保本。' },
            { weight: 45, isBad: true, log: '揭开蜡封，瓶里只剩半撮受潮发霉的草木灰。' },
            { weight: 20, items: [{ id: 'pill_insight', count: 1 }], log: '竟意外捡了个漏——里面是一枚【悟道清心丹】！' }
          ]
        },
        {
          label: '婉言谢绝，继续赶路',
          desc: '留存灵石',
          effect: { log: '你拱手告辞，继续沿着山道前行。' }
        }
      ]
    },
    {
      id: 'ev_injured_beast',
      title: '受伤的灵鹤',
      zones: ['zone_qingyun', 'zone_luoxia'],
      weight: 14,
      text: '一只羽翼雪白的幼年灵鹤倒在灌木丛中，左翼被荆棘划开一道血口，正警惕地望着你。',
      choices: [
        {
          label: '轻手替它敷药包扎',
          desc: '消耗 10 灵石，结下善缘',
          cost: { stones: 10 },
          effect: { items: [{ id: 'gift_tea', count: 1 }], expScale: 1.2, log: '灵鹤展翅清鸣一声，飞离前从喙中吐出一包灵茶叶。' }
        },
        {
          label: '远远避开，免得惊动长辈',
          desc: '省下 6 点精力',
          effect: { energy: 6, log: '你放轻脚步绕道而行。' }
        }
      ]
    },
    {
      id: 'ev_abandoned_cave',
      title: '坐化洞府',
      minRealm: 1,
      weight: 14,
      text: '山壁裂缝后竟藏着一座前人开辟的简陋洞府。石榻上只余一具枯骨与一只蒙尘的木匣，四周似有微弱禁制残留。',
      choices: [
        {
          label: '恭敬三拜后尝试开启木匣',
          desc: '福缘检定',
          check: { stat: 'luck', base: 0.44, perPoint: 0.024 },
          success: { stonesScale: 2.8, items: [{ id: 'pill_exp_s', count: 2 }], randomEquip: true, log: '禁制仿佛感应到你的敬意自行消散，木匣中整齐放着灵石、法器与两瓶凝神丹！' },
          fail: { hpPct: -0.32, mpPct: -0.30, grantDebuff: 'debuff_frail', isBad: true, log: '残余禁制轰然炸裂，震得你口吐鲜血、护体受损，木匣也在余波中化为齑粉！' }
        },
        {
          label: '仅搜寻石室外围便退去',
          desc: '安全获取少量修为与灵石',
          effect: { stonesScale: 1.0, expScale: 0.8, log: '你在石室角落翻出几块散落灵石。' }
        }
      ]
    },
    {
      id: 'ev_ambush_wild',
      title: '狭路相逢',
      weight: 18,
      text: '林间忽起腥风，一头目光凶戾的妖兽自草丛跃出，拦住了你的去路！',
      choices: [
        {
          label: '拔剑迎战！',
          desc: '与当前区域敌人交锋（奖励 +35%）',
          effect: { triggerCombat: true, bonusMult: 1.35 }
        },
        {
          label: '施展身法绕路脱身',
          desc: '消耗 4 点精力',
          cost: { energy: 4 },
          effect: { log: '你身形一晃隐入林木阴影，顺利甩开了这头妖兽。' }
        }
      ]
    },
    {
      id: 'ev_ancient_well',
      title: '古井照影',
      zones: ['zone_qingyun'],
      weight: 15,
      text: '荒废道观的庭院里有一口深不见底的古井。你俯身望去，水面映出的并非此刻的自己，而是一道御剑凌空的模糊仙影。',
      choices: [
        {
          label: '凝视井中仙影，体悟身姿',
          desc: '悟性检定',
          check: { stat: 'ins', base: 0.48, perPoint: 0.026 },
          success: { expScale: 2.2, insight: 10, log: '仙影挥袖间似乎暗合大道韵律，你如醍醐灌顶！' },
          fail: { hpPct: -0.20, mpPct: -0.25, grantDebuff: 'debuff_inner_chill', isBad: true, log: '井中身影忽然扭曲咧嘴，一股阴寒刺骨的水气顺着目光钻入经脉！' }
        },
        {
          label: '投下灵石许愿',
          desc: '投入灵石',
          cost: { stones: 15 },
          outcomes: [
            { weight: 35, stones: 45, log: '灵石沉底竟震出一只浮上来的旧荷包，里面装着 45 灵石！' },
            { weight: 45, log: '扑通一声，灵石沉入深不见底的井水，水面很快重归平静。' },
            { weight: 20, grantDebuff: 'debuff_hex', isBad: true, log: '井底传来一声诡异叹息，水纹泛冷，你莫名觉得背脊发凉。' }
          ]
        },
        {
          label: '莫管井中异象，转身离开',
          effect: { log: '你暗觉古井阴森，收回目光径直走出道观。' }
        }
      ]
    },
    {
      id: 'ev_thunder_tree',
      title: '雷击古木',
      zones: ['zone_qingyun', 'zone_luoxia'],
      weight: 15,
      text: '山脊上一株千年老松曾被天雷劈焦，树心处却隐隐跳动着几缕淡紫电弧，散发着淡淡焦香。',
      choices: [
        {
          label: '以灵力牵引雷丝淬炼经脉',
          desc: '可能轻伤，但修为大进',
          check: { stat: 'ins', base: 0.45, perPoint: 0.024 },
          success: { expScale: 2.6, hpPct: -0.08, log: '雷丝虽麻痹周身，却洗去了不少经脉杂质！' },
          fail: { hpPct: -0.34, mpPct: -0.30, expScale: -0.5, isBad: true, log: '雷劲比预想猛烈数倍，劈得你焦黑倒飞，体表灼伤、修为亦有所倒退！' }
        },
        {
          label: '折下一截焦木留作卖钱',
          desc: '稳获灵石',
          effect: { stonesScale: 1.5, log: '这截雷击木虽小，在坊市倒也能换些灵石。' }
        }
      ]
    },
    {
      id: 'ev_broken_sword',
      title: '残剑孤冢',
      zones: ['zone_luoxia'],
      weight: 15,
      text: '乱石堆中斜插着一柄锈迹斑斑的断剑，剑柄缠着褪色布条，靠近时竟发出轻微嗡鸣。',
      choices: [
        {
          label: '拔出断剑感受残存剑意',
          desc: '有概率直接获得【青钢剑】',
          check: { stat: 'luck', base: 0.34, perPoint: 0.022 },
          success: { items: [{ id: 'eq_iron_blade', count: 1 }], log: '锈迹寸寸剥落，露出里面寒光凛冽的【青钢剑】！' },
          fail: { hpPct: -0.26, grantDebuff: 'debuff_qi_chaos', isBad: true, log: '刚一握紧剑柄，残剑骤然反噬出一道凌厉煞气，划伤你的手掌并扰乱气血！' }
        },
        {
          label: '在剑冢前鞠躬致意后离开',
          desc: '稳获修为',
          effect: { expScale: 1.1, log: '你敬重前辈剑修，心中亦生出一股浩然之气。' }
        }
      ]
    },
    {
      id: 'ev_poison_flower',
      title: '瘴气幽莲',
      zones: ['zone_luoxia'],
      weight: 14,
      text: '一处淡紫色毒雾笼罩的沼泽中央，盛开着一朵晶莹剔透的碧色灵花，药香与毒气交织。',
      choices: [
        {
          label: '屏息疾掠采摘灵花',
          desc: '损少许气血，获丰厚灵材与修为',
          effect: { hpPct: -0.12, expScale: 1.8, items: [{ id: 'mat_spirit_herb', count: 3 }], log: '虽沾染少许瘴气，但成功采回珍稀灵草！' }
        },
        {
          label: '远远观察其生长环境',
          desc: '安全获少量修为',
          effect: { expScale: 0.9, log: '你暗记毒莲习性，对毒理又多了一分理解。' }
        }
      ]
    },
    {
      id: 'ev_poor_scholar',
      title: '问仙书生',
      zones: ['zone_qingyun'],
      weight: 13,
      text: '一名背着破书箱的凡人书生拦住你，满眼憧憬：“敢问仙长，我已跋涉三百里，可还有机会踏入仙门？”',
      choices: [
        {
          label: '赠他 10 灵石与一份基础吐纳口诀',
          desc: '结善缘，获修为与道心感悟',
          cost: { stones: 10 },
          effect: { expScale: 1.7, log: '书生含泪叩谢。看着他离去的背影，你不禁想起初入仙途的自己，道心更明。' }
        },
        {
          label: '直言仙路凶险，劝他归乡安稳度日',
          desc: '获少量修为',
          effect: { expScale: 0.9, log: '书生愣了良久，长叹一声转身下山。或许这也是一种慈悲。' }
        }
      ]
    },
    {
      id: 'ev_ore_vein',
      title: '露头灵矿',
      zones: ['zone_mine', 'zone_frost'],
      weight: 16,
      text: '岩壁裂缝中隐隐透出晶莹微光，竟是一小段尚未被人开采的灵石矿脉！',
      choices: [
        {
          label: '以灵力震裂矿石开采',
          desc: '稳获大量灵石',
          effect: { stonesScale: 2.6, log: '一番敲凿后，你收获了满满一袋品相上乘的灵石。' }
        },
        {
          label: '顺着矿脉再往深处探看',
          desc: '福缘检定，可能获内丹与更多灵石',
          check: { stat: 'luck', base: 0.46, perPoint: 0.022 },
          success: { items: [{ id: 'mat_beast_core', count: 2 }], stonesScale: 2.6, log: '矿脉深处竟藏着两枚妖兽内丹与不少碎灵石！' },
          fail: { hpPct: -0.34, energy: -8, stonesScale: -1.0, isBad: true, log: '矿道轰然塌方！你狼狈逃出，不仅被落石砸伤，慌乱间还丢了不少灵石。' }
        }
      ]
    },
    {
      id: 'ev_mine_forge',
      title: '地火遗室',
      zones: ['zone_mine'],
      weight: 14,
      text: '你在矿道深处推开一扇半掩的石门，里面曾是宗门炼器室，石架上还残留着几件沾满灰尘的器具。',
      choices: [
        {
          label: '仔细翻找还能使用的法器',
          desc: '福缘检定，有概率获【玄铁重拳套】',
          check: { stat: 'luck', base: 0.35, perPoint: 0.022 },
          success: { items: [{ id: 'eq_iron_gauntlet', count: 1 }], log: '你在炉灰下掘出一副保存完好的【玄铁重拳套】！' },
          fail: { hpPct: -0.25, mpPct: -0.25, isBad: true, log: '炉灰下埋着一枚残损引火阵，轰然炸开灼伤了你的双臂，一无所获！' }
        },
        {
          label: '借余温打坐淬体',
          desc: '获修为并恢复气血',
          effect: { expScale: 1.7, healPct: 0.4, log: '炽热地火烤得浑身毛孔舒张，伤势大为好转。' }
        }
      ]
    },
    {
      id: 'ev_mine_cavein',
      title: '塌方呼救',
      zones: ['zone_mine'],
      weight: 13,
      text: '前方矿洞传来闷响，两名落单的采矿散修被碎石堵住了退路，正焦急呼救。',
      choices: [
        {
          label: '耗费 8 点精力震开巨石救人',
          desc: '获丰厚谢礼',
          cost: { energy: 8 },
          effect: { stonesScale: 2.2, items: [{ id: 'gift_wine', count: 1 }], log: '两名散修感激涕零，硬塞给你一袋灵石与一壶【百花灵酒】。' }
        },
        {
          label: '力有未逮，留下一句提醒后绕道',
          desc: '无消耗',
          effect: { log: '你暗叹一声，沿着侧道继续前行。' }
        }
      ]
    },
    {
      id: 'ev_frost_lotus',
      title: '绝壁雪莲',
      zones: ['zone_frost'],
      weight: 15,
      text: '万丈冰崖的背风处，一朵通体晶莹的千年雪莲正迎风摇曳，周围寒气令呼吸都仿佛冻结。',
      choices: [
        {
          label: '运功抗寒攀崖采摘',
          desc: '损血，但获大量修为与【寒髓晶】',
          effect: { hpPct: -0.16, expScale: 2.5, items: [{ id: 'mat_frost_crystal', count: 1 }], log: '冒着刺骨严寒采下雪莲与伴生寒髓晶，修为暴涨！' }
        },
        {
          label: '只在远处吸纳逸散的寒灵之气',
          desc: '安全稳妥',
          effect: { expScale: 1.4, log: '清爽寒气洗涤灵台，十分惬意。' }
        }
      ]
    },
    {
      id: 'ev_aurora_enlighten',
      title: '极光顿悟',
      zones: ['zone_frost'],
      weight: 13,
      text: '夜幕降临，玄霜灵谷上空忽现绚烂七彩极光，天地灵气如潮水般涌动！',
      choices: [
        {
          label: '盘膝席地，全心感悟天象',
          desc: '极高修为奖励',
          effect: { expScale: 3.0, healPct: 0.5, log: '在这难得一见的奇景中，你心神与天地共鸣，境界松动了不少！' }
        }
      ]
    },
    {
      id: 'ev_fox_lantern',
      title: '狐火迷阵',
      zones: ['zone_frost'],
      weight: 13,
      text: '风雪中浮现出十余盏幽蓝漂浮的灯火，排成一条蜿蜒小径，仿佛在引诱旅人前行。',
      choices: [
        {
          label: '凭直觉顺着灯火走进去',
          desc: '福缘检定',
          check: { stat: 'luck', base: 0.46, perPoint: 0.022 },
          success: { stonesScale: 3.0, items: [{ id: 'pill_exp_m', count: 1 }], log: '灯火尽头竟是一座温暖的小祭坛，放着前人留下的聚灵丹与灵石！' },
          fail: { energy: -14, hpPct: -0.18, grantDebuff: 'debuff_muddle', isBad: true, log: '你在幻阵里兜兜转转直至筋疲力尽，还被幽蓝狐火灼得神思恍惚！' }
        },
        {
          label: '紧守心神，原路退出',
          desc: '安全离开',
          effect: { expScale: 0.8, log: '你默念清心口诀，顺利避开了幻阵。' }
        }
      ]
    },

    // ==================== 奇遇异宝与天赋点机缘 ====================
    {
      id: 'ev_relic_dice',
      title: '古亭残局 · 天机骰',
      zones: ['zone_qingyun', 'zone_luoxia'],
      forbidFlag: 'got_relic_dice',
      weight: 16,
      text: '荒凉石亭的棋盘上滚落着一枚非金非玉的六面骰子，每当你眨眼，上面的点数便自行变换。',
      choices: [
        {
          label: '掷出一把！赌上灵石',
          desc: '福缘赌运',
          cost: { stones: 120 },
          check: { stat: 'luck', base: 0.34, perPoint: 0.022 },
          success: { setFlag: 'got_relic_dice', items: [{ id: 'uq_item_chaos_dice', count: 1 }], log: '骰子化作一道金光落入你掌心！你获得了奇遇异宝【天机百变骰】！' },
          fail: { hpPct: -0.22, grantDebuff: 'debuff_hex', isBad: true, log: '骰子滴溜溜滚出一点血红，连同你押上的灵石一并化作青烟消散，霉运缠身！' }
        },
        {
          label: '不赌天意，静观棋局领悟',
          desc: '获悟道点与修为',
          effect: { expScale: 1.4, insight: 12, log: '你从残局中悟出几分进退之道。' }
        }
      ]
    },
    {
      id: 'ev_relic_blood',
      title: '赤潭血祭坛',
      zones: ['zone_luoxia', 'zone_mine'],
      forbidFlag: 'got_relic_blood',
      weight: 15,
      text: '一汪泛着微红光泽的幽潭中央，一枚血色古戒悬浮在枯骨指尖，隐隐呼唤着生灵气血。',
      choices: [
        {
          label: '斩杀护潭妖蟒，滴血认主',
          desc: '先战精英妖蟒（胜则损血 30% 获【燃血魔戒】，败后日后可再遇）',
          effect: {
            triggerCombatEnemy: 'en_snake',
            elite: true,
            onWin: { setFlag: 'got_relic_blood', hpPct: -0.30, items: [{ id: 'uq_item_blood_ring', count: 1 }], log: '斩退妖蟒后古戒饮血认主！狂暴的生机涌入经脉，可围绕它构筑低血/血祭 Build。' },
            onLose: { log: '你不敌护潭妖蟒被迫退走，待实力更强后再来取宝。' }
          }
        },
        {
          label: '以灵力封存血潭后离开',
          desc: '获得道果点（天赋点）+1',
          effect: { setFlag: 'got_relic_blood', talentPoints: 1, expScale: 1.5, log: '你不为邪宝所动，道心澄澈，竟多领悟 1 点道果天赋！' }
        }
      ]
    },
    {
      id: 'ev_relic_thunder',
      title: '陨雷深坑',
      zones: ['zone_mine', 'zone_frost'],
      forbidFlag: 'got_relic_thunder',
      weight: 15,
      text: '焦黑的陨石坑底躺着一颗宛若心脏般搏动的紫晶，四周碎石不断被静电吸起。',
      choices: [
        {
          label: '击败盘踞邪修，强行收走',
          desc: '迎战精英血煞邪修，胜则获异宝【万劫雷心石】',
          effect: {
            triggerCombatEnemy: 'en_cultist',
            elite: true,
            onWin: { setFlag: 'got_relic_thunder', hpPct: -0.15, items: [{ id: 'uq_item_thunder_core', count: 1 }], log: '击退邪修成功收服【万劫雷心石】！感电回蓝机制让高耗蓝爆发如虎添翼。' },
            onLose: { log: '邪修凭借雷弧占尽上风，你暂且撤离。' }
          }
        },
        {
          label: '在坑边观摩雷纹',
          desc: '获得【符文·引雷附魔】与悟道 +18',
          effect: { items: [{ id: 'rune_shock', count: 1 }], insight: 18, log: '你将雷纹拓印下来，制成一枚辅助符文。' }
        }
      ]
    },
    {
      id: 'ev_relic_turtle',
      title: '沉渊玄龟碑',
      zones: ['zone_mine'],
      forbidFlag: 'got_relic_turtle',
      weight: 15,
      text: '矿底暗河中浮出一尊巨大的石龟雕塑，背甲上镶嵌着一面流光溢彩的龟甲战印。',
      choices: [
        {
          label: '击败碑前石傀，通过试炼',
          desc: '迎战精英玄铁傀儡，胜则获【玄龟镜甲印】与【符文·护盾转化】',
          effect: {
            triggerCombatEnemy: 'en_golem',
            elite: true,
            onWin: { setFlag: 'got_relic_turtle', items: [{ id: 'uq_item_mirror_shell', count: 1 }, { id: 'rune_fortify', count: 1 }], log: '碑灵认可了你的实力，【玄龟镜甲印】归你所有！护盾存在时反伤翻倍！' },
            onLose: { log: '石傀沉重如山，你未能破开防线，只得退回。' }
          }
        },
        {
          label: '恭敬叩拜后离去',
          desc: '获修为与悟道',
          effect: { expScale: 1.5, insight: 15, log: '石龟微微颔首，一缕厚重灵气拂过你周身。' }
        }
      ]
    },
    {
      id: 'ev_relic_devour',
      title: '贪狼古鼎',
      zones: ['zone_frost'],
      forbidFlag: 'got_relic_devour',
      weight: 15,
      text: '冰壁裂隙中嵌着一只漆黑小鼎，鼎身铭刻吞天巨狼纹路，能吞噬周遭溃散灵气。',
      choices: [
        {
          label: '迎战护鼎古灵，唤醒古鼎',
          desc: '迎战精英寒渊古灵，胜则获异宝【贪狼吞灵鼎】',
          effect: {
            triggerCombatEnemy: 'en_frost_titan',
            elite: true,
            onWin: { setFlag: 'got_relic_devour', items: [{ id: 'uq_item_devour', count: 1 }], log: '击溃古灵后【贪狼吞灵鼎】入手！击杀回复气血与灵力，刷图续航无忧。' },
            onLose: { log: '古灵寒威凛冽，你暂且退避，日后再来降服。' }
          }
        },
        {
          label: '实力尚浅，悄然退去',
          desc: '安全离开，保留奇遇机会',
          effect: { insight: 10, log: '你记下裂隙方位，待修为精进后再来。' }
        }
      ]
    },
    {
      id: 'ev_rune_cache',
      title: '上古符文匣',
      weight: 16,
      text: '你在苔藓覆盖的树洞中摸出一只精巧的铜匣，里面封印着一枚散发奇异波动的【辅助符文】！',
      choices: [
        {
          label: '启封收下符文（随机感悟）',
          desc: '获【符文·嗜血汲取】与悟道 +10',
          effect: { items: [{ id: 'rune_leech', count: 1 }], insight: 10, log: '你小心收好符文，快去【功法】页将其链接到你的主动技能上试试吧！' }
        },
        {
          label: '改取另一枚泛着寒光的符文',
          desc: '获【符文·寒霜附魔】与悟道 +10',
          effect: { items: [{ id: 'rune_chill', count: 1 }], insight: 10, log: '寒霜符文入手，配合多重施法可极速冻结敌手！' }
        }
      ]
    },
    {
      id: 'ev_dao_fruit',
      title: '千年道果树',
      minRealm: 2,
      forbidFlag: 'got_dao_fruit',
      weight: 10,
      text: '云雾缭绕的悬崖边生长着一株灵树，枝头恰好垂落着一颗晶莹剔透的悟道灵果！',
      choices: [
        {
          label: '立即采摘服下',
          desc: '道果点（天赋点）+1，悟道 +20！（仅一次）',
          effect: { setFlag: 'got_dao_fruit', talentPoints: 1, insight: 20, log: '道果入口即化，你对《万象道图》的领悟更深一层，获得 1 点天赋点！' }
        }
      ]
    },
    {
      id: 'ev_relic_bell',
      title: '古寺残檐 · 引灵铃',
      zones: ['zone_qingyun', 'zone_luoxia'],
      forbidFlag: 'got_relic_bell',
      weight: 14,
      text: '破败山寺的飞檐下悬挂着一只布满铜绿的小铃。山风拂过，铃声竟与你丹田内的灵力产生奇妙共鸣。',
      choices: [
        {
          label: '击退守寺劫修，取下小铃',
          desc: '迎战精英劫道散修，胜则获异宝【镇魂引灵铃】',
          effect: {
            triggerCombatEnemy: 'en_bandit',
            elite: true,
            onWin: { setFlag: 'got_relic_bell', items: [{ id: 'uq_item_soul_bell', count: 1 }], log: '【镇魂引灵铃】入手！施法有几率返还一半蓝耗并附加护盾。' },
            onLose: { log: '劫修伏击得手，你无奈退出山寺。' }
          }
        },
        {
          label: '合十聆听铃声静心片刻',
          desc: '获悟道 +16 与修为',
          effect: { insight: 16, expScale: 1.5, log: '清越铃音涤荡心神，你顿觉灵台清明。' }
        }
      ]
    },
    {
      id: 'ev_relic_phoenix',
      title: '熔岩赤巢 · 涅槃羽',
      zones: ['zone_mine', 'zone_frost'],
      minRealm: 6,
      forbidFlag: 'got_relic_phoenix',
      weight: 12,
      text: '地脉裂缝中竟隐藏着一处炽热古巢，巢心残留着一根永不熄灭的赤金翎羽，散发着令人心悸的生机。',
      choices: [
        {
          label: '击败护巢古灵，摘取火羽',
          desc: '迎战精英寒渊古灵，胜则损血 20% 获【涅槃火羽】（免死重生！）',
          effect: {
            triggerCombatEnemy: 'en_frost_titan',
            elite: true,
            onWin: { setFlag: 'got_relic_phoenix', hpPct: -0.20, items: [{ id: 'uq_item_phoenix_feather', count: 1 }], log: '【涅槃火羽】认主！每场战斗首次濒死将浴火重生并灼烧敌人！' },
            onLose: { log: '古灵实力惊人，你被热浪掀飞退走。' }
          }
        },
        {
          label: '借余火淬炼灵气后离去',
          desc: '获天赋点 +1',
          effect: { setFlag: 'got_relic_phoenix', talentPoints: 1, expScale: 2.0, log: '炽热火灵激荡识海，你额外领悟 1 点道果天赋！' }
        }
      ]
    },
    {
      id: 'ev_relic_venom_fang',
      title: '枯骨蛇窟',
      zones: ['zone_luoxia'],
      forbidFlag: 'got_relic_venom',
      weight: 13,
      text: '幽林深处的毒蛇遗蜕旁，一柄泛着幽绿冷光的獠牙短匕斜插在青石之上。',
      choices: [
        {
          label: '斩除护匕木魅，拔出短匕',
          desc: '迎战精英古林木魅，胜则获异宝【千毒蛇牙匕】',
          effect: {
            triggerCombatEnemy: 'en_wraith',
            elite: true,
            onWin: { setFlag: 'got_relic_venom', items: [{ id: 'uq_item_venom_fang', count: 1 }], log: '【千毒蛇牙匕】入手！敌人叠毒越深，受到的直接伤害越高！' },
            onLose: { log: '木魅毒雾难缠，你暂且退离蛇窟。' }
          }
        },
        {
          label: '取走旁边一枚遗落符文',
          desc: '获【符文·汲灵魔印】',
          effect: { setFlag: 'got_relic_venom', items: [{ id: 'rune_mana_leech', count: 1 }], log: '你不喜毒物，只收走了旁边的辅助符文。' }
        }
      ]
    },

    // ==================== 新增 NPC 初遇与高境界专属支线 ====================
    {
      id: 'ev_meet_xiao',
      title: '火海余烬见狂徒',
      zones: ['zone_luoxia', 'zone_mine'],
      minRealm: 4,
      forbidFlag: 'met_xiao',
      weight: 46,
      text: '林间燃起一圈赤红灵火，一名玄红大氅的男子正倚着焦树痛饮烈酒，脚边躺着几名昏迷的赤霄宗追兵。见你走来，他嗤笑一声抛来酒壶：“怎么，又来一个替宗门卖命的乖宝宝？”',
      choices: [
        {
          label: '接过酒壶痛饮一口：“我只是路过看热闹。”',
          desc: '结识【萧凛】，好感 +20 并获【百花灵酒】',
          effect: {
            setFlag: 'met_xiao',
            unlockNpc: 'npc_xiao_lin',
            affinity: { id: 'npc_xiao_lin', delta: 20 },
            items: [{ id: 'gift_wine', count: 1 }],
            log: '萧凛朗声大笑：“对老子胃口！我叫萧凛，有空一起喝酒！”'
          }
        },
        {
          label: '稳稳还回酒壶，称赞他身手不凡',
          desc: '结识【萧凛】，好感 +12 并获修为',
          effect: {
            setFlag: 'met_xiao',
            unlockNpc: 'npc_xiao_lin',
            affinity: { id: 'npc_xiao_lin', delta: 12 },
            expScale: 1.8,
            log: '萧凛挑了挑眉：“嘴倒挺甜。记住我的名字。”'
          }
        }
      ]
    },
    {
      id: 'ev_meet_gu',
      title: '风雪驿站逢儒商',
      zones: ['zone_mine', 'zone_frost'],
      minRealm: 8,
      forbidFlag: 'met_gu',
      weight: 46,
      text: '险峻山道旁竟支起一座暖意融融的玉帐。一名轻摇折扇的青衫男子起身拱手：“久仰金丹真人威名！在下玄冰阁外事执事顾长风，特在此备下热茶，不知可否结个善缘？”',
      choices: [
        {
          label: '欣然入座共饮，畅谈坊市商道',
          desc: '结识【顾长风】，好感 +20（友善起坊市购物打折！）',
          effect: {
            setFlag: 'met_gu',
            unlockNpc: 'npc_gu_changfeng',
            affinity: { id: 'npc_gu_changfeng', delta: 20 },
            stonesScale: 2.0,
            log: '顾长风含笑递上一枚贵宾令牌：“日后坊市采买，报顾某名号皆有优惠！”'
          }
        }
      ]
    },
    {
      id: 'ev_su_realm_high',
      title: '金丹共炼九转炉',
      minRealm: 8,
      minAffinity: { id: 'npc_su_qingqiu', val: 100 },
      forbidFlag: 'su_high_1',
      weight: 34,
      text: '你踏入金丹后，苏清秋邀你借一丝丹火共炼一炉罕见灵丹。炉盖开启瞬间，丹香飘散十里，她眉眼弯弯：“多亏了你的金丹真火，这一炉竟成了上品！”',
      choices: [
        {
          label: '将丹药分她一半，笑言共赴长生',
          desc: '苏清秋好感 +40，获【聚灵丹】×2 与悟道 +30',
          effect: {
            setFlag: 'su_high_1',
            affinity: { id: 'npc_su_qingqiu', delta: 40 },
            items: [{ id: 'pill_exp_m', count: 2 }],
            insight: 30,
            log: '苏清秋满心欢喜，两人的羁绊在丹香中愈发深厚。'
          }
        }
      ]
    },
    {
      id: 'ev_shen_realm_high',
      title: '绝巅并肩斩浮云',
      minRealm: 8,
      minAffinity: { id: 'npc_shen_mochen', val: 100 },
      forbidFlag: 'shen_high_1',
      weight: 34,
      text: '云海之巅，沈墨尘望着你周身凝而不散的金丹剑意，轻叹一声：“昔日我曾以为自己会孤身走完剑道……如今看来，有人同行实在更好。”',
      choices: [
        {
          label: '拔剑与他并指斩开万里云海',
          desc: '沈墨尘好感 +40，获悟道 +45、灵石与随机装备',
          effect: {
            setFlag: 'shen_high_1',
            affinity: { id: 'npc_shen_mochen', delta: 40 },
            insight: 45,
            stonesScale: 2.0,
            randomEquip: true,
            log: '双剑合璧，云海一分为二！你对大道的领悟豁然贯通。'
          }
        }
      ]
    },
    {
      id: 'ev_yun_realm_high',
      title: '雷云之上听天音',
      minRealm: 8,
      minAffinity: { id: 'npc_yun_shu', val: 100 },
      forbidFlag: 'yun_high_1',
      weight: 34,
      text: '雷雨之夜，云舒拉着你的衣袖御风直冲云层深处，四周紫电轰鸣却被你们的灵力轻松隔绝。“看，这就是我一直想带你看的风景！”',
      choices: [
        {
          label: '反手握紧她的手：“很美，但不及你。”',
          desc: '云舒好感 +40，获【符文·会心连携】与修为',
          effect: {
            setFlag: 'yun_high_1',
            affinity: { id: 'npc_yun_shu', delta: 40 },
            items: [{ id: 'rune_chain_crit', count: 1 }],
            expScale: 2.8,
            log: '云舒脸颊绯红，在轰鸣雷声中悄悄靠向了你。'
          }
        }
      ]
    },
    {
      id: 'ev_xiao_realm_high',
      title: '赤霄旧账一夕清',
      minRealm: 8,
      minAffinity: { id: 'npc_xiao_lin', val: 90 },
      forbidFlag: 'xiao_high_1',
      weight: 34,
      text: '萧凛提着两坛烈酒找来，笑得畅快无比：“听说你成了金丹真人，赤霄宗那群老家伙昨晚连夜撤了我的通缉令！走，今夜不醉不归！”',
      choices: [
        {
          label: '放怀痛饮，畅叙平生',
          desc: '萧凛好感 +40，获【修罗血坠】、悟道 +45 与灵石',
          effect: {
            setFlag: 'xiao_high_1',
            affinity: { id: 'npc_xiao_lin', delta: 40 },
            items: [{ id: 'eq_blood_pendant', count: 1 }],
            insight: 45,
            stonesScale: 2.0,
            log: '酒过三巡，萧凛将珍藏的【修罗血坠】赠予你。'
          }
        }
      ]
    },
    {
      id: 'ev_bai_realm_high',
      title: '月下青丘旧梦',
      minRealm: 10,
      minAffinity: { id: 'npc_bai_li', val: 100 },
      forbidFlag: 'bai_high_1',
      weight: 34,
      text: '银月高悬，白璃难得安静地坐在雪地上，身后九尾虚影若隐若现：“等我们飞升之后，陪我回青丘看看好不好？”',
      choices: [
        {
          label: '轻抚她的银发：“一言为定。”',
          desc: '白璃好感 +40，获【锦鲤福丹】与灵石',
          effect: {
            setFlag: 'bai_high_1',
            affinity: { id: 'npc_bai_li', delta: 40 },
            items: [{ id: 'pill_luck', count: 1 }],
            stonesScale: 3.0,
            log: '白璃展颜一笑，将一枚【锦鲤福丹】塞进你手心。'
          }
        }
      ]
    },
    {
      id: 'ev_lu_realm_yuanying',
      title: '天机终问 · 元婴见道',
      minRealm: 12,
      requireFlag: 'met_lu',
      forbidFlag: 'lu_yuanying_1',
      weight: 50,
      text: '陆玄机缓缓摘下覆眼的青布，双眸宛若蕴藏星河。他向你郑重一揖：“恭喜元婴老祖！老夫等候百年，终见一位走出己道的奇才。这最后一颗道果与秘藏，便赠予你吧。”',
      choices: [
        {
          label: '躬身回礼，拜谢前辈一路点拨',
          desc: '陆玄机好感 +50，获天赋点 +1、悟道 +120',
          effect: {
            setFlag: 'lu_yuanying_1',
            affinity: { id: 'npc_lu_xuanji', delta: 50 },
            talentPoints: 1,
            insight: 120,
            log: '星河在老道眼中隐去，他重新系上青布，笑着化作清风散去：“上界再会！”'
          }
        }
      ]
    },
    // --- 新区域特色奇遇 ---
    {
      id: 'ev_canglan_ferry',
      title: '沧澜渡口老艄公',
      zones: ['zone_canglan'],
      weight: 18,
      text: '迷雾江面上飘来一叶乌篷船，蓑衣老艄公慢悠悠摇橹：“顺风捎你一程，只收 12 灵石，沿途顺便给你讲讲苍溟五域的旧闻。”',
      choices: [
        { label: '付 12 灵石乘船听闻', desc: '获修为与悟道 +10', cost: { stones: 12 }, effect: { expScale: 1.8, insight: 10, log: '老艄公讲起三千年前天门之变的往事，令你大开眼界！' } },
        { label: '沿江岸步行历练', desc: '稳获少量灵石', effect: { stonesScale: 1.2, log: '你在浅滩拾得几枚商船遗落的碎灵石。' } }
      ]
    },
    {
      id: 'ev_chiyan_lotus',
      title: '地心火莲',
      zones: ['zone_chiyan'],
      weight: 18,
      text: '滚烫的岩浆裂隙边绽放着一朵赤红九瓣火莲，热浪灼得衣袂猎猎作响。',
      choices: [
        { label: '以灵力隔绝热浪采摘炼化', desc: '损血 15%，获大量修为与悟道', effect: { hpPct: -0.15, expScale: 2.5, insight: 18, log: '火莲精气入体，丹田温暖如春！' } },
        { label: '借热浪锤炼护体灵气', desc: '安全获修为', effect: { expScale: 1.4, log: '周身灵气在炙烤下愈发凝练。' } }
      ]
    },
    {
      id: 'ev_star_monolith',
      title: '古仙断碑',
      zones: ['zone_star'],
      weight: 18,
      text: '一块半截插入星砂的巨型石碑上，残留着上古尊者临终前以指刻下的八个大字：“天门虽碎，道心不灭。”',
      choices: [
        { label: '肃立参悟碑中不屈道意', desc: '获海量修为、悟道 +45，有几率领悟随机装备', effect: { expScale: 3.0, insight: 45, randomEquip: true, log: '苍凉宏大的道意震荡识海，你在碑脚还发现一件前人遗宝！' } }
      ]
    },
    {
      id: 'ev_sky_echo',
      title: '凌霄天门回响',
      zones: ['zone_sky'],
      weight: 18,
      text: '云台尽头的罡风骤然平息，九天之上隐约传来一阵悠远仙乐，无数金色灵雨洒满周身！',
      choices: [
        { label: '沐浴仙雨，静心接引', desc: '恢复满状态，获海量修为与悟道 +60', effect: { healPct: 1.0, expScale: 3.6, insight: 60, log: '仙乐余韵绕梁，你隐隐听见了上界在呼唤你的道号！' } }
      ]
    },
    // --- 主线第六幕与补齐六大新区域事件 ---
    {
      id: 'ev_mq_6',
      isMain: true,
      title: '【主线】天门印信',
      zones: ['zone_star', 'zone_sky'],
      minRealm: 16,
      requireFlag: 'mq_5_done',
      forbidFlag: 'mq_6_done',
      weight: 95,
      text: '你立于九霄天域的星砂之巅，身周化神灵压引动残破仙门共鸣。九道上古尊者留下的虚影在云端浮现，齐声叹道：“三千七百年矣，终见后辈重铸天门印信！”',
      choices: [
        {
          label: '接过九尊残印，直指飞升大道',
          desc: '完成第六幕，获天赋点 +1、九转金丹 ×1、化神登仙丹 ×1',
          effect: { setFlag: 'mq_6_done', talentPoints: 1, items: [{ id: 'pill_exp_xl', count: 1 }, { id: 'pill_huashen_break', count: 1 }], insight: 160, log: '天门印信融入识海！只需修炼至【化神圆满】，随时便可破界飞升！' }
        }
      ]
    },
    {
      id: 'ev_canglan_wreck',
      title: '沉舟寻宝',
      zones: ['zone_canglan'],
      weight: 16,
      text: '退潮的江滩露出一艘古老商舟的残骸，船舱缝隙里隐约闪着灵石微光。',
      choices: [
        { label: '潜入残骸搜寻', desc: '福缘检定', check: { stat: 'luck', base: 0.46, perPoint: 0.022 }, success: { stonesScale: 2.2, items: [{ id: 'eq_wood_charm', count: 1 }], log: '你在船舱摸出一袋灵石与一枚【桃木辟邪符】！' }, fail: { hpPct: -0.26, energy: -8, isBad: true, log: '暗流骤起，你被腐朽船板划得鲜血淋漓，呛了好几口江水才逃回岸上。' } },
        { label: '在岸边拾些零碎灵草', desc: '安全稳妥', effect: { items: [{ id: 'mat_spirit_herb', count: 2 }], log: '采得两株青灵草，刚好可用于炼丹。' } }
      ]
    },
    {
      id: 'ev_chiyan_furnace',
      title: '赤霄遗炉',
      zones: ['zone_chiyan'],
      weight: 16,
      text: '焦土坑中半埋着赤霄宗早年废弃的炼器火炉，炉底竟还温养着一柄玄铁重剑！',
      choices: [
        {
          label: '击溃护炉火灵，拔出重剑',
          desc: '迎战精英熔岩火灵，胜则获武器异宝【噬魂玄重剑】',
          effect: {
            triggerCombatEnemy: 'en_magma_imp',
            elite: true,
            onWin: { setFlag: 'got_relic_gsword', items: [{ id: 'uq_item_shield_greatsword', count: 1 }], log: '【噬魂玄重剑】轰然出世！护盾越厚剑威越强！' },
            onLose: { log: '火灵炙热难当，你暂且退避。' }
          }
        },
        { label: '只收集炉旁残留的妖兽内丹', desc: '获妖兽内丹 ×2', effect: { items: [{ id: 'mat_beast_core', count: 2 }], log: '收获两枚炼丹灵材。' } }
      ],
      forbidFlag: 'got_relic_gsword'
    },
    {
      id: 'ev_thunder_sword',
      title: '雷柱剑影',
      zones: ['zone_thunder'],
      forbidFlag: 'got_relic_tsword',
      weight: 18,
      text: '一道水桶粗的紫雷劈在焦岩之上，电光散去后，一柄通体流淌电弧的长剑静静悬于半空！',
      choices: [
        {
          label: '力战引雷妖蛟，夺取雷剑',
          desc: '迎战精英狂雷妖蛟，胜则获武器异宝【紫霄惊雷剑】',
          effect: {
            triggerCombatEnemy: 'en_storm_eel',
            elite: true,
            onWin: { setFlag: 'got_relic_tsword', items: [{ id: 'uq_item_thunder_sword', count: 1 }], log: '【紫霄惊雷剑】鸣啸认主！每次暴击皆可引动惊雷追击！' },
            onLose: { log: '雷蛟狂暴无比，你被迫抽身而退。' }
          }
        },
        { label: '在远处观摩剑意', desc: '获悟道 +22', effect: { insight: 22, expScale: 1.5, log: '雷霆剑意令你获益良多。' } }
      ]
    },
    {
      id: 'ev_thunder_pool',
      title: '雷液灵潭',
      zones: ['zone_thunder'],
      weight: 16,
      text: '山谷凹陷处积蓄着一小汪泛着紫光的雷液，蕴含精纯天地灵力。',
      choices: [
        { label: '引一丝雷液淬炼灵海', desc: '获大量修为与悟道', effect: { hpPct: -0.10, expScale: 2.3, insight: 18, log: '雷液入体麻酥难耐，修为却突飞猛进！' } }
      ]
    },
    {
      id: 'ev_qingqiu_shrine',
      title: '青丘古狐祠',
      zones: ['zone_qingqiu'],
      weight: 16,
      text: '雪原松林间掩映着一座朱红小祠，供奉着上古九尾狐仙石像，香火虽断却灵气不绝。',
      choices: [
        { label: '虔诚奉香三拜', desc: '获悟道 +32 与寒髓晶', effect: { insight: 32, items: [{ id: 'mat_frost_crystal', count: 1 }], log: '石像双眸似有微光闪过，一颗寒髓晶悄然落在供桌上。' } }
      ]
    },
    {
      id: 'ev_qingqiu_moon',
      title: '幻月倒影',
      zones: ['zone_qingqiu'],
      weight: 16,
      text: '冰封湖面倒映出一轮皎洁明月，湖心飘荡着点点幽蓝灵光。',
      choices: [
        { label: '踏冰拾取灵光', desc: '福缘检定', check: { stat: 'luck', base: 0.44, perPoint: 0.022 }, success: { randomEquip: true, insight: 25, log: '灵光凝聚成一件匹配你境界的精良法器！' }, fail: { hpPct: -0.28, grantDebuff: 'debuff_inner_chill', isBad: true, log: '脚下薄冰咔嚓裂开，刺骨寒水瞬间吞没双腿，灵光也消散无踪！' } },
        { label: '留在岸边静观月影', effect: { expScale: 0.9, log: '冷月倒映冰面，你并未贸然踏足。' } }
      ]
    },
    {
      id: 'ev_star_meteor',
      title: '坠星残核',
      zones: ['zone_star'],
      weight: 16,
      text: '一颗刚坠落不久的幽蓝陨星嵌在星砂中，表面仍在散发温热灵辉。',
      choices: [
        { label: '劈开陨星取出寒髓晶', desc: '获寒髓晶 ×2 与修为', effect: { items: [{ id: 'mat_frost_crystal', count: 2 }], expScale: 2.4, log: '两块品相极佳的寒髓晶入手！' } }
      ]
    },
    {
      id: 'ev_sky_crane',
      title: '仙鹤衔丹',
      zones: ['zone_sky'],
      weight: 16,
      text: '一只羽翼泛着金光的古老仙鹤掠过凌霄云台，冲你清鸣一声，投下一只温润玉瓶。',
      choices: [
        { label: '拱手致谢，接住玉瓶', desc: '获【玄灵丹】×1 与悟道 +40', effect: { items: [{ id: 'pill_exp_l', count: 1 }], insight: 40, log: '仙鹤绕云盘旋三周后振翅飞向九霄！' } }
      ]
    },

    // --- 补充：新 6 大区域深度奇遇（14 个） ---
    {
      id: 'ev_canglan_ferryman',
      title: '古渡白发摆渡人',
      zones: ['zone_canglan'],
      forbidFlag: 'canglan_ferry_1',
      weight: 22,
      text: '晨雾弥漫江面，一名蓑衣白发老翁摇着乌篷船靠岸，笑问：“小友赶路，是求灵石，还是求一缕江上悟意？”',
      choices: [
        { label: '求一缕江上悟意', desc: '获悟道 +22 与修为', effect: { setFlag: 'canglan_ferry_1', insight: 22, expScale: 1.8, log: '老翁以桨击水三声，水纹如道图扩散，你顿觉灵台清明。' } },
        { label: '讨几枚沉江古币', desc: '获灵石与【青灵草】×3', effect: { setFlag: 'canglan_ferry_1', stonesScale: 2.2, items: [{ id: 'mat_spirit_herb', count: 3 }], log: '老翁从篓底摸出一把温润灵石与灵草抛给了你。' } }
      ]
    },
    {
      id: 'ev_canglan_fog_duel',
      title: '雾锁江心劫舟',
      zones: ['zone_canglan'],
      weight: 14,
      text: '芦苇荡中忽窜出一条快艇，几名沧澜水匪拦住一艘运送药材的商船！',
      choices: [
        { label: '御风登船击退水匪', desc: '迎战沧澜水匪，胜则获丰厚谢礼', effect: { triggerCombatEnemy: 'en_pirate', onWin: { stonesScale: 2.0, items: [{ id: 'mat_spirit_herb', count: 3 }], insight: 10, log: '商船管事千恩万谢，奉上一袋灵石与上等青灵草。' }, onLose: { log: '你略微吃亏，借江雾脱身。' } } },
        { label: '远远避开是非', desc: '稳妥离开', effect: { log: '你不欲节外生枝，悄然绕道而行。' } }
      ]
    },
    {
      id: 'ev_chiyan_forge_ruin',
      title: '赤霄旧炼兵台',
      zones: ['zone_chiyan'],
      forbidFlag: 'chiyan_forge_1',
      weight: 22,
      text: '焦黑玄武岩下露出一座废弃的赤霄宗炼兵台，炉灰深处竟还留着一块未散尽火灵的奇玉！',
      choices: [
        { label: '以灵力护手取出奇玉', desc: '获【造化玉】×1 与随机装备', effect: { setFlag: 'chiyan_forge_1', items: [{ id: 'mat_divine_jade', count: 1 }], randomEquip: true, log: '灼热退去，一枚晶莹的【造化玉】与一柄古兵落入掌中！' } }
      ]
    },
    {
      id: 'ev_chiyan_lava_lotus',
      title: '岩浆火莲绽放',
      zones: ['zone_chiyan'],
      weight: 14,
      text: '滚烫的熔岩裂隙边缘，一朵赤红火莲正值花期，但一头熔岩火灵盘踞其旁。',
      choices: [
        { label: '斩杀火灵夺莲', desc: '迎战熔岩火灵', effect: { triggerCombatEnemy: 'en_magma_imp', onWin: { items: [{ id: 'mat_beast_core', count: 2 }, { id: 'pill_exp_m', count: 1 }], insight: 18, log: '火莲到手，精纯火灵助你修为大进！' }, onLose: { log: '热浪逼人，你只得暂退。' } } },
        { label: '借余温打坐片刻', desc: '获悟道 +16 与修为', effect: { insight: 16, expScale: 1.4, log: '你顺着火脉吐纳周天，收获颇丰。' } }
      ]
    },
    {
      id: 'ev_thunder_stele',
      title: '天雷试心碑',
      zones: ['zone_thunder'],
      forbidFlag: 'thunder_stele_1',
      weight: 22,
      text: '峡谷中央矗立着一块刻满紫电符文的断碑，相传唯能承受一道引雷而不退者，可得天雷阁遗泽。',
      choices: [
        { label: '运功引雷淬体', desc: '悟性检定', check: { stat: 'ins', base: 0.46, perPoint: 0.02 }, success: { setFlag: 'thunder_stele_1', items: [{ id: 'mat_divine_jade', count: 1 }, { id: 'pill_ins', count: 1 }], insight: 30, log: '紫电贯体而过，碑底暗格弹开，露出【造化玉】与悟道丹！' }, fail: { hpPct: -0.35, mpPct: -0.35, grantDebuff: 'debuff_qi_chaos', isBad: true, log: '引雷失控，紫电直贯脏腑，将你劈得口吐黑烟、倒退数丈！' } },
        { label: '拓印碑文后离去', desc: '稳获悟道 +24', effect: { setFlag: 'thunder_stele_1', insight: 24, log: '你细细记下几道雷纹，对术法运转有了新解。' } }
      ]
    },
    {
      id: 'ev_thunder_eel_nest',
      title: '雷蛟蜕皮水潭',
      zones: ['zone_thunder'],
      weight: 14,
      text: '暴雨倾盆的深潭边，几片带着电弧的蛟鳞散落石上，水底传来低沉嘶鸣。',
      choices: [
        { label: '出手降服狂雷妖蛟', desc: '迎战狂雷妖蛟', effect: { triggerCombatEnemy: 'en_storm_eel', onWin: { randomEquip: true, stonesScale: 2.4, items: [{ id: 'mat_beast_core', count: 2 }], log: '妖蛟伏诛，你从潭底捞出一件宝物与两枚内丹！' }, onLose: { log: '雷水汹涌，你抽身而退。' } } },
        { label: '悄悄拾起外围蛟鳞', desc: '获灵石', effect: { stonesScale: 1.5, log: '几片完整的蛟鳞在坊市颇值灵石。' } }
      ]
    },
    {
      id: 'ev_qingqiu_elder_fox',
      title: '青丘守祠老狐',
      zones: ['zone_qingqiu'],
      forbidFlag: 'qingqiu_elder_1',
      weight: 22,
      text: '银月下，一只生有七尾的白狐端坐朱红小祠阶前，口吐人言：“外域修士，你心中所求，是长生，还是故人？”',
      choices: [
        { label: '“长生为舟，载故人同行。”', desc: '获【造化玉】×1 与【锦鲤福丹】×1', effect: { setFlag: 'qingqiu_elder_1', items: [{ id: 'mat_divine_jade', count: 1 }, { id: 'pill_luck', count: 1 }], insight: 40, log: '七尾老狐微微颔首，拂袖赠你两件珍宝。' } },
        { label: '“唯求大道绝巅，无愧于心。”', desc: '获【造化玉】×1 与【玄灵丹】×1', effect: { setFlag: 'qingqiu_elder_1', items: [{ id: 'mat_divine_jade', count: 1 }, { id: 'pill_exp_l', count: 1 }], insight: 40, log: '老狐眼中赞许一闪而过，赐下珍贵灵丹。' } }
      ]
    },
    {
      id: 'ev_qingqiu_ice_spring',
      title: '幽月寒泉秘境',
      zones: ['zone_qingqiu'],
      forbidFlag: 'qingqiu_spring_1',
      weight: 18,
      text: '你在雪松深处发现一汪不冻的月华泉，泉底沉着数块千年寒髓晶与一枚玉简。',
      choices: [
        { label: '潜入泉底收取', desc: '获寒髓晶 ×4 与随机装备', effect: { setFlag: 'qingqiu_spring_1', items: [{ id: 'mat_frost_crystal', count: 4 }], randomEquip: true, log: '寒气刺骨，但收获足以令元婴修士动容！' } }
      ]
    },
    {
      id: 'ev_qingqiu_illusion',
      title: '狐火迷阵试炼',
      zones: ['zone_qingqiu'],
      weight: 14,
      text: '十几簇幽蓝狐火骤然围拢，化作一头幻月妖狐的虚实身影挡住去路。',
      choices: [
        { label: '以力破阵！', desc: '迎战幻月妖狐', effect: { triggerCombatEnemy: 'en_phantom_fox', onWin: { stonesScale: 2.6, insight: 35, items: [{ id: 'mat_frost_crystal', count: 2 }], log: '迷阵崩解，你满载灵石与寒髓晶而归。' }, onLose: { log: '你稳住心神退出迷雾。' } } },
        { label: '静观狐火方位走出', desc: '获悟道 +28', effect: { insight: 28, log: '你看穿阵眼，顺势领悟几分幻阵奥妙。' } }
      ]
    },
    {
      id: 'ev_star_sword_tomb',
      title: '上古碎星剑冢',
      zones: ['zone_star'],
      forbidFlag: 'star_sword_1',
      weight: 22,
      text: '一座悬浮碎岛上插着数百柄锈蚀古剑，唯有中央一柄残剑仍在微微嗡鸣，剑柄镶嵌着造化玉石。',
      choices: [
        { label: '行剑礼后拔取残剑', desc: '获【造化玉】×1 与高阶随机装备', effect: { setFlag: 'star_sword_1', items: [{ id: 'mat_divine_jade', count: 1 }], randomEquip: true, insight: 50, log: '古剑化作一道星芒融入识海，留下一枚造化玉与精良法器！' } }
      ]
    },
    {
      id: 'ev_star_altar',
      title: '残破观星祭坛',
      zones: ['zone_star'],
      forbidFlag: 'star_altar_1',
      weight: 18,
      text: '罡风吹过断裂的牌坊，祭坛星盘竟隐隐与你体内的《万象道图》产生共鸣。',
      choices: [
        { label: '引动星盘共鸣', desc: '获悟道 +85 与【九转金丹】×1', effect: { setFlag: 'star_altar_1', insight: 85, items: [{ id: 'pill_exp_xl', count: 1 }], log: '万千星辉垂落，你对大道推演的造诣更上一层！' } }
      ]
    },
    {
      id: 'ev_star_void_rift',
      title: '裂空星兽巡游',
      zones: ['zone_star'],
      weight: 14,
      text: '一道星光裂缝在浮岛旁撕开，一头裂空星兽正吞吐着璀璨星髓。',
      choices: [
        { label: '迎击星兽夺取星髓', desc: '迎战裂空星兽', effect: { triggerCombatEnemy: 'en_void_beast', onWin: { stonesScale: 2.8, randomEquip: true, insight: 42, log: '星兽溃散，坠落大量灵石与一枚闪耀法器！' }, onLose: { log: '星兽威势惊人，你御风避入乱石带。' } } },
        { label: '拾取边缘星砂', desc: '获灵石与悟道 +25', effect: { stonesScale: 1.6, insight: 25, log: '你收敛一袋星砂，稳妥离去。' } }
      ]
    },
    {
      id: 'ev_sky_gate_echo',
      title: '仙门遗音',
      zones: ['zone_sky'],
      forbidFlag: 'sky_echo_1',
      weight: 22,
      text: '远方半开的金色仙门忽然传来一阵悠远钟声，白玉云台上的云海瞬间化作金色灵雨。',
      choices: [
        { label: '沐浴金雨静心参悟', desc: '获【造化玉】×2 与悟道 +120', effect: { setFlag: 'sky_echo_1', items: [{ id: 'mat_divine_jade', count: 2 }], insight: 120, log: '钟声涤荡神魂，两枚【造化玉】在金雨中凝聚成形！' } }
      ]
    },
    {
      id: 'ev_sky_dragon_challenge',
      title: '云海蛟龙问战',
      zones: ['zone_sky'],
      weight: 14,
      text: '一头太古云蛟盘旋在白玉天桥上方，俯视着你发出震彻九霄的龙吟，似在考验飞升者成色。',
      choices: [
        { label: '拔剑回应龙吟！', desc: '迎战太古云蛟', effect: { triggerCombatEnemy: 'en_cloud_dragon', onWin: { stonesScale: 3.0, items: [{ id: 'pill_exp_l', count: 1 }], randomEquip: true, insight: 55, log: '云蛟长啸一声满意离去，留下一片金鳞化作丰厚重宝！' }, onLose: { log: '你拱手认输，云蛟亦未再追击。' } } },
        { label: '抱拳致敬后退', desc: '获悟道 +35', effect: { insight: 35, log: '观摩太古真龙气韵，亦让你受益匪浅。' } }
      ]
    },

    // --- 补充：NPC 个人支线深化（3 个） ---
    {
      id: 'ev_tie_shan_heart',
      title: '铁山的未竟之兵',
      minRealm: 4,
      minAffinity: { id: 'npc_tie_shan', val: 40 },
      forbidFlag: 'tie_shan_q1',
      weight: 30,
      text: '铁山蹲在炉火旁擦拭一柄断剑，罕见地沉默许久：“这是当年师父留下的半成品，差一点火候。小友，帮老铁搭把手控一下灵力？”',
      choices: [
        { label: '全力注入灵力助其淬火', desc: '铁山好感 +35，获【造化玉】×1 与随机装备', effect: { setFlag: 'tie_shan_q1', affinity: { id: 'npc_tie_shan', delta: 35 }, items: [{ id: 'mat_divine_jade', count: 1 }], randomEquip: true, log: '炉火骤变金蓝！铁山哈哈大笑，将多余的造化玉与新铸胚子塞给了你。' } }
      ]
    },
    {
      id: 'ev_gu_changfeng_snow',
      title: '玉帐雪夜弈棋',
      minRealm: 4,
      minAffinity: { id: 'npc_gu_changfeng', val: 40 },
      forbidFlag: 'gu_q1',
      weight: 30,
      text: '风雪夜，顾长风摇着白玉折扇邀你入帐对弈：“几家商会今夜抬价抢货，小友陪我下完这盘棋，顺便帮我拿个主意。”',
      choices: [
        { label: '落子定局，劝其稳守货源', desc: '顾长风好感 +35，获大量灵石与【锦鲤福丹】×1', effect: { setFlag: 'gu_q1', affinity: { id: 'npc_gu_changfeng', delta: 35 }, stonesScale: 3.5, items: [{ id: 'pill_luck', count: 1 }], log: '顾长风抚掌赞叹：“妙手！这份分红与灵丹，小友务必收下。”' } }
      ]
    },
    {
      id: 'ev_xiao_lin_revenge',
      title: '残阳焚剑录',
      minRealm: 8,
      minAffinity: { id: 'npc_xiao_lin', val: 50 },
      forbidFlag: 'xiao_q1',
      weight: 30,
      text: '萧凛靠在焦岩边，抛给你一卷微微发烫的残卷：“赤霄宗当年藏私的《焚剑篇》残页，我练不了太细的法门，留着也是浪费，给你参考吧。”',
      choices: [
        { label: '接过残卷与他痛饮一碗', desc: '萧凛好感 +30，获【造化玉】×1 与悟道 +55', effect: { setFlag: 'xiao_q1', affinity: { id: 'npc_xiao_lin', delta: 30 }, items: [{ id: 'mat_divine_jade', count: 1 }], insight: 55, log: '烈酒入喉，豪气顿生！' } }
      ]
    },

    // --- 补充：5 位道侣结缘后专属同行事件（5 个） ---
    {
      id: 'ev_bond_su_tea',
      title: '【道侣】桃林共煎新茶',
      requireCompanion: 'npc_su_qingqiu',
      forbidFlag: 'bond_su_1',
      weight: 34,
      text: '苏清秋在洞府外的小亭里支起青瓷药炉，笑着朝你招手：“别总紧绷着修炼啦，我采了清晨的灵露，陪我喝杯新焙的凝神茶。”',
      choices: [
        { label: '并肩落座，轻品灵茶', desc: '苏清秋好感 +40，获悟道 +60 与【玄灵丹】×1', effect: { setFlag: 'bond_su_1', affinity: { id: 'npc_su_qingqiu', delta: 40 }, insight: 60, items: [{ id: 'pill_exp_l', count: 1 }], log: '茶香袅袅，她在花影下轻声嘱咐：“往后遇险，别忘了我一直在你身后。”' } }
      ]
    },
    {
      id: 'ev_bond_shen_duel',
      title: '【道侣】月下以枝论剑',
      requireCompanion: 'npc_shen_mochen',
      forbidFlag: 'bond_shen_1',
      weight: 34,
      text: '沈墨尘折下两截枯竹，递给你一枝：“你的剑势比初见时沉稳许多。今晚不谈杀伐，只拆三十招。”',
      choices: [
        { label: '接竹起势，欣然赴约', desc: '沈墨尘好感 +40，获悟道 +65 与【造化玉】×1', effect: { setFlag: 'bond_shen_1', affinity: { id: 'npc_shen_mochen', delta: 40 }, insight: 65, items: [{ id: 'mat_divine_jade', count: 1 }], log: '三十招罢，月光洒满二人肩头。他收竹入袖，难得露出一抹浅笑。' } }
      ]
    },
    {
      id: 'ev_bond_yun_kite',
      title: '【道侣】雷云纸鸢之约',
      requireCompanion: 'npc_yun_shu',
      forbidFlag: 'bond_yun_1',
      weight: 34,
      text: '云舒神秘兮兮地拿出两只缠满灵丝的纸鸢：“听说把心愿写在上面，借雷风放到九霄去，仙门就能听见！快来陪我放！”',
      choices: [
        { label: '牵着她的手共放纸鸢', desc: '云舒好感 +40，获悟道 +60 与【锦鲤福丹】×1', effect: { setFlag: 'bond_yun_1', affinity: { id: 'npc_yun_shu', delta: 40 }, insight: 60, items: [{ id: 'pill_luck', count: 1 }], log: '纸鸢乘风直上云海，云舒笑得比漫天紫电还要耀眼。' } }
      ]
    },
    {
      id: 'ev_bond_bai_moon',
      title: '【道侣】雪原共赏狐灯',
      requireCompanion: 'npc_bai_li',
      forbidFlag: 'bond_bai_1',
      weight: 34,
      text: '白璃轻轻挥袖，漫天狐火化作百盏温暖灯笼飘满夜空。她往你怀里靠了靠，耳尖微红：“这是青丘只有伴侣才能看到的灯海哦。”',
      choices: [
        { label: '轻拥入怀，静看灯海', desc: '白璃好感 +40，获悟道 +65 与【寒髓晶】×3', effect: { setFlag: 'bond_bai_1', affinity: { id: 'npc_bai_li', delta: 40 }, insight: 65, items: [{ id: 'mat_frost_crystal', count: 3 }], log: '漫天温柔灯火映在她的琥珀眼眸中，这一刻胜却无数枯坐千年。' } }
      ]
    },
    {
      id: 'ev_bond_xiao_wine',
      title: '【道侣】烽火台畔对饮',
      requireCompanion: 'npc_xiao_lin',
      forbidFlag: 'bond_xiao_1',
      weight: 34,
      text: '萧凛扛着两坛陈年烧刀子坐在古堡墙头，朝你举坛：“别人结道侣都爱风花雪月，我就想跟你在这儿吹着晚风喝酒，敬苍天，也敬咱们自己！”',
      choices: [
        { label: '碰坛满饮，快意江湖', desc: '萧凛好感 +40，获悟道 +60 与【造化玉】×1', effect: { setFlag: 'bond_xiao_1', affinity: { id: 'npc_xiao_lin', delta: 40 }, insight: 60, items: [{ id: 'mat_divine_jade', count: 1 }], log: '大笑声回荡山谷，萧凛将一枚护身造化玉系在你腰间。' } }
      ]
    },

    // --- 补充：新系统与轮回二周目联动奇遇（4 个） ---
    {
      id: 'ev_lost_flask',
      title: '古松下的遗落葫芦',
      minRealm: 1,
      forbidFlag: 'got_lost_flask',
      weight: 26,
      text: '山道旁的千年古松树洞里，静静躺着一只刻满聚灵阵纹的紫皮葫芦，摇晃时内里传来清脆灵液声。',
      choices: [
        { label: '滴血认主收入囊中', desc: '免费解锁 1 种未拥有的【随身灵葫芦】（全满则获灵石）', effect: { setFlag: 'got_lost_flask', unlockRandomFlask: true, log: '葫芦灵光一闪，化作流光挂回你腰间！快去【功法 → 灵葫芦】装备吧。' } }
      ]
    },
    {
      id: 'ev_asc_mirror',
      title: '太古问心镜',
      requireAscendancy: true,
      forbidFlag: 'asc_mirror_1',
      weight: 28,
      text: '荒野石亭中悬着一面铜镜，镜面并未照出你的容貌，而是映出了你本命道统的无尽法相，周身道韵沸腾。',
      choices: [
        { label: '凝视镜中法相印证己道', desc: '获【造化玉】×1 与悟道 +70', effect: { setFlag: 'asc_mirror_1', items: [{ id: 'mat_divine_jade', count: 1 }], insight: 70, log: '镜面化作点点金砂没入眉心，你的道统感悟愈发圆融！' } }
      ]
    },
    {
      id: 'ev_past_life_dream',
      title: '【轮回】前世残梦',
      requireAscension: 1,
      forbidFlag: 'past_dream_1',
      weight: 38,
      text: '风拂过青草，你忽然恍惚了一瞬——脑海中闪过上一世踏上凌霄玉阶、回望苍溟界与故人作别的画面。前世的些许道韵重新苏醒。',
      choices: [
        { label: '铭记前世，再走更远的路', desc: '获【造化玉】×1、悟道 +90 与大量灵石', effect: { setFlag: 'past_dream_1', items: [{ id: 'mat_divine_jade', count: 1 }], insight: 90, stonesScale: 3.5, log: '前世印记与今生相融，你的心境澄澈如镜！' } }
      ]
    },
    {
      id: 'ev_tribulation_omen',
      title: '【天劫】紫霄雷眼',
      requireTribulation: 1,
      weight: 10,
      text: '因你主动开启天劫压制，苍穹裂开一只炽烈雷眼！雷眼核心处悬浮着两枚凝结天道威压的造化玉。',
      choices: [
        { label: '逆天探手强取！', desc: '福缘检定', check: { stat: 'luck', base: 0.38, perPoint: 0.018 }, success: { items: [{ id: 'mat_divine_jade', count: 2 }], insight: 55, log: '雷霆炸响，你竟硬生生夺下【造化玉】×2！' }, fail: { hpPct: -0.45, mpPct: -0.45, expScale: -1.0, grantDebuff: 'debuff_frail', isBad: true, log: '天威雷弧轰然反噬！你经脉重创、修为震散，未能夺下造化玉！' } },
        { label: '借天威磨砺道心', desc: '稳获悟道 +60 与灵石', effect: { insight: 60, stonesScale: 2.2, log: '你在雷威下盘膝吐纳，收获颇丰。' } }
      ]
    },

    // ==================== 20 个新增高风味事件（补齐 6 大新区域 + 全局抉择 + 三幕连环奇缘） ====================
    {
      id: 'ev_canglan_ghost_boat',
      title: '雾夜幽灵渡船',
      zones: ['zone_canglan'],
      weight: 16,
      text: '浓雾锁江，一叶挂着青白灯笼的乌篷船无声靠岸。船头蓑衣客沙哑开口：“过路客，投灵石买一件江底旧物，或与我水匪弟兄过过招？”',
      choices: [
        { label: '投下 45 灵石买下旧匣', desc: '随机装备 ×1 与少量悟道', cost: { stones: 45 }, effect: { randomEquip: true, insight: 10, log: '蓑衣客抛来一只沾满水草的铁匣，随即撑篙没入白雾。' } },
        { label: '拔兵迎战船上水匪！', desc: '战精英沧澜水匪，胜获灵石与妖兽内丹', effect: { triggerCombatEnemy: 'en_pirate', elite: true, onWin: { stonesScale: 2.4, items: [{ id: 'mat_beast_core', count: 1 }], log: '水匪仓皇跳江，船舱内留下一袋灵石与内丹！' }, onLose: { log: '船身摇晃失了先机，你跃回岸边。' } } },
        { label: '冷眼目送渡船离去', desc: '稳获修为', effect: { expScale: 1.4, log: '江雾散去，唯有涛声依旧。' } }
      ]
    },
    {
      id: 'ev_canglan_fisher_song',
      title: '白发渔翁的断竿',
      zones: ['zone_canglan'],
      forbidFlag: 'canglan_fisher_1',
      weight: 18,
      text: '断桥边坐着一位独钓寒江的白发老翁，鱼线竟无钩。他笑问：“小友可曾见过不求鱼的钓客？”',
      choices: [
        { label: '坐下听他吟完一曲渔歌', desc: '悟性检定', check: { stat: 'ins', base: 0.44, perPoint: 0.022 }, success: { setFlag: 'canglan_fisher_1', items: [{ id: 'pill_insight', count: 1 }], insight: 28, log: '“善！”老翁赠你一枚【悟道清心丹】，化作一缕青烟消散。' }, fail: { setFlag: 'canglan_fisher_1', energy: -10, insight: -8, isBad: true, log: '渔歌绵长诡谲，你越听越觉头昏脑胀，醒来时老翁已去，自己反倒耗神不少。' } },
        { label: '敬赠 30 灵石请教行水法门', desc: '获青灵草 ×3 与悟道 +18', cost: { stones: 30 }, effect: { setFlag: 'canglan_fisher_1', items: [{ id: 'mat_spirit_herb', count: 3 }], insight: 18, log: '老翁指点几句吐纳诀窍，令你受益匪浅。' } }
      ]
    },
    {
      id: 'ev_chiyan_glass_flower',
      title: '熔岩琉璃花',
      zones: ['zone_chiyan'],
      weight: 16,
      text: '沸腾的岩浆池畔绽放着一株晶莹剔透的琉璃火莲，花蕊正吞吐着精纯火灵。',
      choices: [
        { label: '冒着热浪徒手采摘', desc: '福缘检定', check: { stat: 'luck', base: 0.42, perPoint: 0.02 }, success: { items: [{ id: 'mat_beast_core', count: 2 }, { id: 'pill_exp_m', count: 1 }], log: '火莲在掌心化作灵液与丹丸！' }, fail: { hpPct: -0.34, grantDebuff: 'debuff_qi_chaos', isBad: true, log: '岩浆骤然喷溅，炽热火毒顺着掌心窜入经脉，你痛呼退开！' } },
        { label: '斩杀池边护花魔犬后取花', desc: '战精英赤焰魔犬，胜获内丹×2与灵石', effect: { triggerCombatEnemy: 'en_fire_hound', elite: true, onWin: { items: [{ id: 'mat_beast_core', count: 2 }], stonesScale: 2.5, log: '魔犬伏诛，你从容收下琉璃花与内丹。' }, onLose: { log: '魔犬烈焰逼人，你只得退避。' } } },
        { label: '远观火韵片刻离去', desc: '稳获修为', effect: { expScale: 1.5, log: '火灵燥气在观摩间竟化作几分清明。' } }
      ]
    },
    {
      id: 'ev_chiyan_sunken_banner',
      title: '赤霄古战旗',
      zones: ['zone_chiyan'],
      forbidFlag: 'chiyan_banner_1',
      weight: 18,
      text: '焦岩之巅斜插着半面破损的赤色战旗，虽历经千年风沙，旗面仍隐隐传出金戈铁马的肃杀之音。',
      choices: [
        { label: '注入灵力感应残余战意', desc: '损血 20%，获【符文·灼热附魔】、悟道 +35 与灵石', effect: { setFlag: 'chiyan_banner_1', hpPct: -0.20, items: [{ id: 'rune_burn', count: 1 }], insight: 35, stonesScale: 2.5, log: '炽烈战意涌入识海，旗杆中震落一枚古老符文！' } },
        { label: '肃立致敬后转身离去', desc: '稳获大量修为', effect: { setFlag: 'chiyan_banner_1', expScale: 2.2, log: '古旗无风自动，似在回应你的敬意。' } }
      ]
    },
    {
      id: 'ev_thunder_copper_tree',
      title: '引雷古铜树',
      zones: ['zone_thunder'],
      weight: 16,
      text: '雷泽深处矗立着一株通体泛着青铜光泽的枯树，枝桠间不断噼啪劈落紫色细雷。',
      choices: [
        { label: '盘坐树下引雷入体', desc: '悟性检定', check: { stat: 'ins', base: 0.44, perPoint: 0.02 }, success: { insight: 42, expScale: 2.2, log: '雷霆洗涤经脉，你对雷法的节奏豁然开朗！' }, fail: { hpPct: -0.38, mpPct: -0.35, grantDebuff: 'debuff_frail', isBad: true, log: '一道粗雷直劈天灵，劈得你皮开肉绽、护体受损！' } },
        { label: '斩落一截雷击铜枝', desc: '惊动精英紫电雷隼，胜获装备与寒髓晶', effect: { triggerCombatEnemy: 'en_thunder_bird', elite: true, onWin: { randomEquip: true, items: [{ id: 'mat_frost_crystal', count: 1 }], log: '击退雷隼，树洞中滚出一件宝物与寒髓晶！' }, onLose: { log: '雷隼俯冲迅疾，你被迫撤离。' } } }
      ]
    },
    {
      id: 'ev_thunder_jade_drum',
      title: '残破雷神鼓',
      zones: ['zone_thunder'],
      forbidFlag: 'thunder_drum_1',
      weight: 18,
      text: '半掩在雷泥中的巨大石鼓皮面已裂，却仍散发着令人心悸的古老威压。',
      choices: [
        { label: '运足灵力擂响古鼓！', desc: '引出精英狂雷妖蛟，胜获造化玉×1、玄灵丹×1、悟道+50', effect: { triggerCombatEnemy: 'en_storm_eel', elite: true, onWin: { setFlag: 'thunder_drum_1', items: [{ id: 'mat_divine_jade', count: 1 }, { id: 'pill_exp_l', count: 1 }], insight: 50, log: '妖蛟伏诛，古鼓震裂，露出藏于鼓腹的造化玉与玄灵丹！' }, onLose: { log: '鼓声引来的妖蛟过于凶猛，你暂且退走。' } } },
        { label: '拓印鼓面雷纹后离开', desc: '获悟道 +22', effect: { setFlag: 'thunder_drum_1', insight: 22, log: '雷纹虽残，却颇具启迪。' } }
      ]
    },
    {
      id: 'ev_qingqiu_tea_house',
      title: '雪原狐影茶肆',
      zones: ['zone_qingqiu'],
      weight: 16,
      text: '茫茫雪原中竟亮起一盏暖红灯笼，一间木屋茶肆飘出奇异茶香，掌柜是位摇着折扇的蒙面女子。',
      choices: [
        { label: '付 180 灵石点一壶“忘尘露”', desc: '回满气血灵力，精力 +25，悟道 +35', cost: { stones: 180 }, effect: { healPct: 1.0, energy: 25, insight: 35, log: '一盏温茶下肚，寒意尽散，神魂通透无比！' } },
        { label: '与掌柜对一局狐族灯谜', desc: '悟性检定', check: { stat: 'ins', base: 0.44, perPoint: 0.02 }, success: { items: [{ id: 'gift_wine', count: 1 }], stonesScale: 3.0, log: '掌柜掩口轻笑：“好巧的心思！”赠你灵酒与彩头。' }, fail: { stones: -180, energy: -8, grantDebuff: 'debuff_muddle', isBad: true, log: '灯谜刁钻诡谲，你不仅输掉大笔茶资，还被狐烟熏得晕头转向！' } },
        { label: '拱手谢绝，继续赶路', desc: '获少量修为', effect: { expScale: 1.4, log: '回头再看，红灯笼与木屋已消失在风雪中。' } }
      ]
    },
    {
      id: 'ev_qingqiu_ice_mirror_lake',
      title: '寒镜照影池',
      zones: ['zone_qingqiu'],
      forbidFlag: 'qingqiu_lake_1',
      weight: 18,
      text: '冰湖如镜，倒映出的却不是你的容貌，而是一道眼神冰冷、缠绕幻焰的妖狐虚影。',
      choices: [
        { label: '挥刃斩碎心魔幻影！', desc: '战精英幻月妖狐，胜获【悟道茶丸】×1 与悟道 +60', effect: { triggerCombatEnemy: 'en_phantom_fox', elite: true, onWin: { setFlag: 'qingqiu_lake_1', items: [{ id: 'pill_ins', count: 1 }], insight: 60, log: '幻影崩碎，湖心浮起一枚温润的【悟道茶丸】！' }, onLose: { log: '幻术迷人眼目，你急忙退离湖畔。' } } },
        { label: '闭目打坐稳固心神', desc: '获大量修为', effect: { setFlag: 'qingqiu_lake_1', expScale: 2.6, log: '心定则镜明，你的修为精进了一截。' } }
      ]
    },
    {
      id: 'ev_star_meteor_core',
      title: '坠落星核',
      zones: ['zone_star'],
      weight: 16,
      text: '一道银白流光轰然砸入废墟，坑底半埋着一块仍在微微震颤的暗银星核。',
      choices: [
        { label: '驱散噬星古魂，强挖星核', desc: '战精英碎星古魂，胜获寒髓晶×2与随机装备', effect: { triggerCombatEnemy: 'en_star_wraith', elite: true, onWin: { items: [{ id: 'mat_frost_crystal', count: 2 }], randomEquip: true, log: '古魂溃散，你从星核碎片中挖出寒髓晶与古器！' }, onLose: { log: '古魂星力狂暴，你暂避锋芒。' } } },
        { label: '趁余辉未散就地吐纳', desc: '获修为与悟道 +35', effect: { expScale: 2.5, insight: 35, log: '精纯星辉缓缓融入丹田。' } }
      ]
    },
    {
      id: 'ev_star_broken_compass',
      title: '残缺周天罗盘',
      zones: ['zone_star'],
      forbidFlag: 'star_compass_1',
      weight: 18,
      text: '断柱下压着一面布满星辰刻度的铜盘，指针疯狂旋转后突然稳稳指向你的眉心。',
      choices: [
        { label: '滴血拨动天机指针', desc: '福缘检定', cost: { hpPct: 0.15 }, check: { stat: 'luck', base: 0.40, perPoint: 0.02 }, success: { setFlag: 'star_compass_1', items: [{ id: 'mat_divine_jade', count: 1 }, { id: 'pill_luck', count: 1 }], log: '星盘亮起璀璨金芒，降下造化玉与【锦鲤福丹】！' }, fail: { setFlag: 'star_compass_1', hpPct: -0.28, insight: -20, grantDebuff: 'debuff_hex', isBad: true, log: '罗盘指针倒转崩裂，一股凶煞天机反噬眉心，令你心神大损！' } },
        { label: '拆解罗盘灵材', desc: '拆解灵材', effect: { setFlag: 'star_compass_1', stonesScale: 2.8, log: '拆下的星铜在坊市价值不菲。' } }
      ]
    },
    {
      id: 'ev_sky_cloud_whale',
      title: '太古云鲸掠空',
      zones: ['zone_sky'],
      weight: 16,
      text: '一声苍茫悠远的鲸鸣震彻云海！一头长达千丈的云雾巨鲸自你头顶缓缓游过，尾鳍洒落漫天灵雨。',
      choices: [
        { label: '御风追随尾流参悟大道', desc: '悟性检定', check: { stat: 'ins', base: 0.44, perPoint: 0.02 }, success: { expScale: 3.2, insight: 60, log: '云鲸之道浩瀚无垠，你恍然间摸到了九霄法则的边缘！' }, fail: { hpPct: -0.34, mpPct: -0.35, energy: -10, isBad: true, log: '尾流罡风过于猛烈，将你掀翻数十丈，经脉震痛难当！' } },
        { label: '抛出一袋灵石（300）结善缘', desc: '获寒髓晶×3与悟道清心丹×1', cost: { stones: 300 }, effect: { items: [{ id: 'mat_frost_crystal', count: 3 }, { id: 'pill_insight', count: 1 }], log: '云鲸欢快长鸣，回赠了三枚天外寒髓晶与灵丹！' } }
      ]
    },
    {
      id: 'ev_sky_immortal_chess',
      title: '云端仙人残局',
      zones: ['zone_sky'],
      forbidFlag: 'sky_chess_1',
      weight: 18,
      text: '孤峰玉台上摆着一盘未竟的黑白星棋，一位金甲虚影静静守护在棋枰之侧。',
      choices: [
        { label: '落子破局，迎战守棋金甲！', desc: '战精英天门金甲卫，胜获造化玉×2、九转金丹×1、悟道+90', effect: { triggerCombatEnemy: 'en_sky_guard', elite: true, onWin: { setFlag: 'sky_chess_1', items: [{ id: 'mat_divine_jade', count: 2 }, { id: 'pill_exp_xl', count: 1 }], insight: 90, log: '一子定乾坤！金甲虚影拱手消散，留下【造化玉】×2 与【九转金丹】！' }, onLose: { log: '金甲枪势如虹，你被震退下台。' } } },
        { label: '在台下静观棋势', desc: '获悟道 +45 与修为', effect: { setFlag: 'sky_chess_1', insight: 45, expScale: 2.4, log: '即便未能破局，旁观一二亦令心境豁然。' } }
      ]
    },

    // --- 5 个全局可重复抉择事件 ---
    {
      id: 'ev_global_wounded_disciple',
      title: '【红尘】重伤的落难修士',
      weight: 16,
      text: '草丛中蜷缩着一名气息奄奄的年轻散修，衣衫沾满血污，见你走近仍死死护住怀中布袋。',
      choices: [
        {
          label: '渡一缕真元助其止血',
          outcomes: [
            { weight: 58, hpPct: -0.10, insight: 22, items: [{ id: 'gift_tea', count: 1 }], stonesScale: 2.0, log: '散修感激涕零，奉上灵茶与半数盘缠作谢。' },
            { weight: 27, hpPct: -0.26, stonesScale: -1.6, grantDebuff: 'debuff_qi_chaos', isBad: true, log: '你刚俯身运功，那“重伤”散修眼中凶光暴涨，反手一掌拍开你，顺走你腰间一袋灵石遁入密林！' },
            { weight: 15, hpPct: -0.12, log: '散修喘过气后连声道谢，却囊中羞涩，道别后踉跄离去。' }
          ]
        },
        {
          label: '趁火打劫夺其布袋！',
          outcomes: [
            { weight: 55, randomEquip: true, triggerCombat: true, bonusMult: 1.5, log: '你刚夺下布袋，一道怒喝自林间炸响：“鼠辈休走！”' },
            { weight: 25, stonesScale: 2.2, grantDebuff: 'debuff_hex', log: '布袋里有些灵石，只是身后传来怨毒的诅咒声，令你心头沉甸甸的。' },
            { weight: 20, hpPct: -0.24, isBad: true, log: '刚扯开布袋，里面竟是一枚临死反扑的毒蒺藜，炸得你措手不及！' }
          ]
        },
        { label: '仙途各安天命，径直离去', desc: '径直离去', effect: { log: '你收起多余的怜悯，继续前行。' } }
      ]
    },
    {
      id: 'ev_global_black_market',
      title: '【鬼市】午夜封玉盲盒',
      minRealm: 3,
      weight: 14,
      text: '一名斗笠压得极低的神秘摊主拦住去路，面前摆着两只贴满禁制符箓的木匣：“不许用神识探查，买定离手！”',
      choices: [
        { label: '买下那只紫金封玉匣', desc: '福缘赌运', cost: { stones: 360 }, check: { stat: 'luck', base: 0.36, perPoint: 0.015 }, success: { items: [{ id: 'mat_divine_jade', count: 1 }], randomEquip: true, log: '启封金光四射！匣中竟躺着一枚【造化玉】与一件精良法器！' }, fail: { hpPct: -0.22, grantDebuff: 'debuff_hex', isBad: true, log: '掀开匣盖，里头只塞着一块涂了金粉的砖头，还喷出一口霉运黑烟！摊主早已溜之大吉。' } },
        { label: '买下那只青木封玉匣', desc: '开启青木匣', cost: { stones: 140 }, outcomes: [
          { weight: 50, items: [{ id: 'pill_insight', count: 1 }], log: '匣中静静躺着一枚【悟道清心丹】，倒也值回票价。' },
          { weight: 30, items: [{ id: 'mat_spirit_herb', count: 2 }], isBad: true, log: '里面只有两株蔫巴巴的青灵草，血亏一笔。' },
          { weight: 20, items: [{ id: 'pill_exp_m', count: 1 }], stones: 80, log: '青木匣底下竟藏着暗格，收获【聚灵丹】与 80 灵石！' }
        ] },
        { label: '不碰鬼市盲匣，转身离开', desc: '转身离开', effect: { log: '你冷哼一声，转身消失在夜色中。' } }
      ]
    },
    {
      id: 'ev_global_sword_rain',
      title: '【异象】天降剑雨',
      minRealm: 4,
      weight: 14,
      text: '苍穹骤然暗沉，不知何处大能斗法余波波及此地，漫天无主气剑如暴雨倾泻而下！',
      choices: [
        { label: '立于剑雨之中硬扛参悟！', desc: '损血 30%，获悟道 +38 与大量修为', effect: { hpPct: -0.30, insight: 38, expScale: 2.2, log: '虽遍体鳞伤，但你从剑雨轨迹中悟出了凌厉杀意！' } },
        { label: '躲入岩缝，待雨歇拾取残剑灵材', desc: '获灵石与妖兽内丹 ×1', effect: { stonesScale: 2.0, items: [{ id: 'mat_beast_core', count: 1 }], log: '雨过天晴，地上散落着不少被剑雨震碎的灵物。' } }
      ]
    },
    {
      id: 'ev_global_spirit_spring_fog',
      title: '【机缘】灵雾温泉',
      weight: 14,
      text: '山坳深处弥漫着乳白色灵雾，一汪温热泉眼正咕嘟嘟冒着带着灵气的气泡。',
      choices: [
        { label: '安心浸泡调息片刻', desc: '回满气血灵力，精力 +22，略增修为', effect: { healPct: 1.0, energy: 22, expScale: 1.2, log: '周身毛孔舒张，连日历战的疲惫一扫而空！' } },
        { label: '潜入泉底搜寻灵宝', desc: '触发精英遭遇战，胜获丰厚灵石与随机装备', effect: { triggerCombat: true, bonusMult: 1.6, randomEquip: true, log: '刚摸到泉底光点，一头盘踞此地的妖物扑了上来！' } }
      ]
    },
    {
      id: 'ev_global_ancient_pill_furnace',
      title: '【遗迹】废墟残炉 · 开丹赌运',
      minRealm: 5,
      weight: 14,
      text: '一座倒塌的丹房遗址中，半尊铜炉竟还微微发烫，炉盖缝隙里透出奇异丹香。',
      choices: [
        { label: '注入灵力强行温养开炉', desc: '悟性检定', check: { stat: 'ins', base: 0.42, perPoint: 0.018 }, success: { items: [{ id: 'pill_exp_l', count: 1 }, { id: 'pill_heal_s', count: 2 }], log: '炉盖轻启，丹香四溢！竟是一枚保存完好的【玄灵丹】！' }, fail: { hpPct: -0.38, mpPct: -0.40, grantDebuff: 'debuff_qi_chaos', isBad: true, log: '轰的一声巨响炸炉！滚烫炉渣炸得你浑身焦黑，气血翻涌，什么也没保住！' } },
        { label: '放弃开炉，刮取炉周残渣', outcomes: [
          { weight: 55, items: [{ id: 'mat_spirit_herb', count: 3 }], insight: 12, log: '你在炉周刮下几份可用的灵草残料，还记下些许火候痕迹。' },
          { weight: 45, hpPct: -0.18, isBad: true, log: '残渣里竟混着未散尽的燥毒丹烟，呛得你连咳数声！' }
        ] },
        { label: '趁丹炉未炸，直接退出遗址', effect: { log: '你暗觉炉内火气不稳，果断转身离开。' } }
      ]
    },

    // --- 三幕连环奇缘《残碑问剑》 ---
    {
      id: 'ev_chain_stele_1',
      title: '【奇缘·一】半截无字剑碑',
      zones: ['zone_qingyun', 'zone_canglan', 'zone_luoxia'],
      forbidFlag: 'chain_stele_1',
      weight: 16,
      text: '荒草丛中矗立着半截断裂的青石碑，碑身被一道惊天剑痕斜劈成两段。指尖刚触及石面，一缕微弱剑意便直指赤焰与黑风方向。',
      choices: [
        { label: '以灵力拓印剑痕（开启连环奇缘）', desc: '悟道 +20 与修为，线索指向【赤焰荒原/黑风古矿】', effect: { setFlag: 'chain_stele_1', insight: 20, expScale: 1.6, log: '剑痕化作虚影印入识海，似乎在【赤焰荒原】或【黑风古矿】还有另外半截残碑！' } }
      ]
    },
    {
      id: 'ev_chain_stele_2',
      title: '【奇缘·二】碑文再现 · 剑意试炼',
      zones: ['zone_chiyan', 'zone_mine'],
      requireFlag: 'chain_stele_1',
      forbidFlag: 'chain_stele_2',
      weight: 26,
      text: '识海中的剑痕骤然发烫！前方岩壁下赫然躺着另一截残碑，而一尊由剑意凝聚的玄铁傀儡缓缓睁开了双眼！',
      choices: [
        { label: '拔兵迎战守碑傀儡！', desc: '战精英玄铁傀儡，胜获造化玉×1、悟道茶丸×1、悟道+45', effect: { triggerCombatEnemy: 'en_golem', elite: true, onWin: { setFlag: 'chain_stele_2', items: [{ id: 'mat_divine_jade', count: 1 }, { id: 'pill_ins', count: 1 }], insight: 45, log: '两截碑文在虚空拼接！最终剑冢的坐标指向【玄霜灵谷/青丘雪原/星陨废墟】！' }, onLose: { log: '傀儡剑意凌厉，待实力更强后再来挑战。' } } },
        { label: '暂避锋芒，日后再来', desc: '保留奇缘进度', effect: { insight: 10, log: '你退回暗处，牢记此地方位。' } }
      ]
    },
    {
      id: 'ev_chain_stele_3',
      title: '【奇缘·终】剑碑归元 · 太古剑冢',
      zones: ['zone_frost', 'zone_qingqiu', 'zone_star'],
      minRealm: 9,
      requireFlag: 'chain_stele_2',
      forbidFlag: 'chain_stele_3',
      weight: 28,
      text: '顺着完整碑文的指引，你踏入一座尘封万年的冰火剑冢。祭坛中央悬浮着漫天剑影，一道苍老却极具压迫感的古灵虚影横剑而立！',
      choices: [
        { label: '接下太古剑灵终极一战！', desc: '战精英寒渊古灵', effect: { triggerCombatEnemy: 'en_frost_titan', elite: true, onWin: { setFlag: 'chain_stele_3', items: [{ id: 'mat_divine_jade', count: 2 }, { id: 'pill_exp_xl', count: 1 }], randomEquip: true, insight: 90, log: '【残碑问剑·终】古灵颔首化作漫天星屑，太古剑冢的最后遗赠尽归于你！' }, onLose: { log: '剑灵威压如岳，你被震出剑冢，日后仍可再来一战。' } } },
        { label: '整顿状态后再来应战', desc: '保留终章进度', effect: { insight: 15, log: '你收敛气息，默默退出剑冢之外。' } }
      ]
    },

    // ==================== 10 个险遇 / 诡局 / 模棱两可事件（含纯坏事件与高代价赌局） ====================
    {
      id: 'ev_bad_cursed_incense',
      title: '荒庙残香',
      weight: 16,
      text: '密林深处掩着一座无匾破庙，供桌上插着半截仍在缓缓燃烧的暗紫线香，烟气绕梁不散，庙中神像早已面目全非。',
      choices: [
        {
          label: '深吸一口残香，静坐借韵',
          outcomes: [
            { weight: 55, mpPct: -0.35, expScale: -0.55, grantDebuff: 'debuff_muddle', isBad: true, log: '紫烟入肺骤然化作冰冷浊气，你神魂恍惚许久，醒来时只觉修为散去一截。' },
            { weight: 30, expScale: 2.2, insight: 18, grantBuff: true, log: '竟是前人供奉的古安神香！清烟涤荡识海，令你心境通透。' },
            { weight: 15, hpPct: -0.25, grantDebuff: 'debuff_hex', isBad: true, log: '神像眼眶似乎闪过一点幽红，一股阴煞顺着香烟缠上了你的周身。' }
          ]
        },
        {
          label: '捻灭残香，翻找功德箱',
          outcomes: [
            { weight: 40, stonesScale: 2.0, log: '你在满是蛛网的箱底摸出几枚前人留下的旧灵石。' },
            { weight: 35, hpPct: -0.22, grantDebuff: 'debuff_hex', isBad: true, log: '刚撬开箱盖便被潜伏的毒蛛咬中手背，还惹得一股霉运萦绕不去。' },
            { weight: 25, log: '箱子里空空如也，只剩几片枯叶。' }
          ]
        },
        {
          label: '恭敬拱手，默不作声退出',
          outcomes: [
            { weight: 65, log: '你不敢久留，悄然退回山道。' },
            { weight: 35, insight: 10, log: '出门时山风拂面，你暗觉凡事敬而远之亦是修行。' }
          ]
        }
      ]
    },
    {
      id: 'ev_bad_fake_scroll',
      title: '地摊古卷',
      minRealm: 1,
      weight: 16,
      text: '路旁槐树下，一名眼神闪烁的瘦削散修压低声音摊开三卷泛黄兽皮：“刚从古修坟里刨出来的真迹，道友识货的话随便挑！”',
      choices: [
        {
          label: '买下墨迹最深的那一卷',
          cost: { stones: 110 },
          outcomes: [
            { weight: 55, insight: -10, isBad: true, log: '回去细看才发现是胡乱拼凑的赝品，害你白琢磨半天还乱了心神！' },
            { weight: 30, expScale: 2.6, insight: 22, log: '虽不是什么绝世秘籍，里面竟夹着几句颇有见地的古修批注！' },
            { weight: 15, randomManual: true, log: '擦去表层假墨，里面竟真藏着一份货真价实的残卷！' }
          ]
        },
        {
          label: '出高价买下那卷落满灰尘的破卷',
          cost: { stones: 240 },
          outcomes: [
            { weight: 45, isBad: true, stonesScale: -0.6, log: '不仅卷轴全是空白，等你回神时发现腰间又少了些散碎灵石，散修早已无影无踪！' },
            { weight: 35, randomManual: true, insight: 15, log: '破卷内页竟封存着一道完整灵纹，这一把赌赢了！' },
            { weight: 20, items: [{ id: 'pill_insight', count: 1 }], log: '卷轴虽无用，轴心里却滚出一枚被遗忘的【悟道清心丹】。' }
          ]
        },
        {
          label: '当场戳穿他的把戏',
          outcomes: [
            { weight: 45, stonesScale: 1.6, log: '瘦削散修脸色一变，慌忙丢下几块封口灵石卷起摊子就跑！' },
            { weight: 35, hpPct: -0.24, grantDebuff: 'debuff_qi_chaos', isBad: true, log: '对方恼羞成怒甩出一把迷烟暗器，你虽避开要害仍被震伤气血！' },
            { weight: 20, triggerCombat: true, bonusMult: 1.15, log: '散修冷笑一声吹响口哨，草丛里立刻窜出同伙拦住去路！' }
          ]
        },
        {
          label: '扫一眼便摆手离开',
          effect: { log: '你没理会他的吆喝，径直沿着官道前行。' }
        }
      ]
    },
    {
      id: 'ev_bad_blood_mist',
      title: '【险遇】腥风血瘴',
      minRealm: 2,
      weight: 15,
      text: '山谷间毫无征兆地涌起一片浓稠如墨的暗红瘴雾，所过之处草木瞬间枯萎，刺鼻腥气正迅速朝你席卷而来！',
      choices: [
        {
          label: '强催真元，迎风硬冲出去',
          outcomes: [
            { weight: 55, hpPct: -0.32, mpPct: -0.35, isBad: true, log: '血瘴腐蚀极烈，你拼尽灵力冲出重围时已遍体鳞伤、真元大损。' },
            { weight: 30, hpPct: -0.18, energy: -8, isBad: true, log: '你咬牙闯出瘴雾，虽受了些外伤，总算没被浊气入体。' },
            { weight: 15, hpPct: -0.20, items: [{ id: 'mat_beast_core', count: 1 }], log: '冲杀途中竟顺手从枯骨旁捞起一枚未腐的妖兽内丹！' }
          ]
        },
        {
          label: '就地屏息蜷缩，等瘴雾散去',
          outcomes: [
            { weight: 50, energy: -14, grantDebuff: 'debuff_inner_chill', isBad: true, log: '瘴雾滞留了整整半个时辰，寒毒渗入肌理，令你筋疲力尽。' },
            { weight: 35, hpPct: -0.22, grantDebuff: 'debuff_frail', isBad: true, log: '护体灵光在浓雾中寸寸消磨，待天色放晴时护体已然受损。' },
            { weight: 15, energy: -6, log: '恰好一阵山风将瘴雾吹偏，你只耗费了些许精力。' }
          ]
        },
        {
          label: '引灵力逆向震散身周瘴气',
          check: { stat: 'ins', base: 0.36, perPoint: 0.022 },
          success: { mpPct: -0.20, expScale: 1.5, log: '你以巧劲借风势撕开一道缺口，虽耗损不少灵力，反倒对御气多了几分心得。' },
          fail: { hpPct: -0.36, mpPct: -0.40, grantDebuff: 'debuff_qi_chaos', isBad: true, log: '灵力反而引爆了瘴气中的煞毒，你被震得连连呕血！' }
        }
      ]
    },
    {
      id: 'ev_bad_pickpocket',
      title: '暗巷摸金',
      weight: 15,
      text: '路过一处人影杂沓的荒野驿棚时，一名戴着斗笠的矮小身影与你擦肩而过。你忽然觉得腰间储物袋似乎轻了一分！',
      choices: [
        {
          label: '立刻回头追截斗笠客',
          outcomes: [
            { weight: 40, stonesScale: 1.8, log: '你身法更快一筹，当场揪住对方衣领，不仅保住灵石还顺手搜出他藏的赃款！' },
            { weight: 35, hpPct: -0.24, energy: -10, stonesScale: -1.4, isBad: true, log: '追入岔路才发现中了调虎离山，被几枚暗器逼退，灵石还是丢了！' },
            { weight: 25, energy: -8, triggerCombat: true, bonusMult: 1.1, log: '对方躲无可躲，竟召唤出驯养的妖兽回身扑来！' }
          ]
        },
        {
          label: '先停步仔细清点行囊',
          outcomes: [
            { weight: 60, stonesScale: -1.8, isBad: true, log: '袋口果然被划开一道细缝，少了整整一袋灵石，再抬头时人影早已不见。' },
            { weight: 25, log: '虚惊一场，只是挂绳松了半扣，灵石分毫未少。' },
            { weight: 15, stonesScale: -0.8, grantDebuff: 'debuff_hex', isBad: true, log: '不仅丢了些灵石，袋里还被塞进一张画着怪脸的晦气符。' }
          ]
        },
        {
          label: '大喝一声震慑四周',
          outcomes: [
            { weight: 45, log: '周围人群一哄而散，你顺手摁住袋口，好在没让他得手。' },
            { weight: 35, stonesScale: -1.2, insight: -6, isBad: true, log: '反而引来旁人哄笑，混乱中那贼人已拎着你的灵石溜走。' },
            { weight: 20, stonesScale: 1.0, log: '慌乱间矮小身影撞翻了木桌，丢下一小包灵石仓皇逃窜。' }
          ]
        }
      ]
    },
    {
      id: 'ev_bad_heart_demon',
      title: '【心劫】途中心魔骤起',
      minRealm: 3,
      weight: 14,
      text: '正行在僻静山道上，识海深处却毫无防备地响起无数低语——旧日执念与杀伐画面如潮水翻涌，你的呼吸骤然紊乱。',
      choices: [
        {
          label: '咬破舌尖，强行镇压杂念',
          outcomes: [
            { weight: 45, hpPct: -0.26, expScale: -0.7, isBad: true, log: '强压虽令低语暂歇，却伤了元气，刚炼化不久的修为也散去不少。' },
            { weight: 35, hpPct: -0.18, log: '一丝血腥气令你勉强回神，冷汗早已浸透衣背。' },
            { weight: 20, hpPct: -0.15, insight: 24, log: '在剧痛中斩断执念，你的道心竟比先前更澄澈了一分！' }
          ]
        },
        {
          label: '顺着低语去听，直面执念',
          check: { stat: 'ins', base: 0.34, perPoint: 0.022 },
          success: { insight: 32, expScale: 2.0, grantBuff: true, log: '你勘破虚妄，心魔化作一缕清明灵光反哺识海！' },
          fail: { expScale: -1.1, insight: -15, grantDebuff: 'debuff_muddle', isBad: true, log: '你险些沉沦在幻象之中，待惊醒时灵台蒙尘、修为大跌！' }
        },
        {
          label: '散去灵力，任由自己倦卧片刻',
          outcomes: [
            { weight: 55, mpPct: -0.50, energy: -10, isBad: true, log: '灵力尽散后低语才渐渐褪去，你浑身发虚，耗了不少精力才爬起身。' },
            { weight: 30, mpPct: -0.25, grantDebuff: 'debuff_inner_chill', isBad: true, log: '山风吹透单衣，心魔虽退，寒意却趁虚侵入了经脉。' },
            { weight: 15, mpPct: -0.20, log: '以退为进，竟出人意料地安然度过了这一劫。' }
          ]
        }
      ]
    },
    {
      id: 'ev_bad_poison_spring',
      title: '碧绿异泉',
      zones: ['zone_qingyun', 'zone_canglan', 'zone_luoxia', 'zone_chiyan'],
      weight: 15,
      text: '苔藓覆盖的岩窟里积着一汪澄澈得近乎诡异的碧绿泉水，水面蒸腾着甜腻幽香，四周却听不到半声虫鸣。',
      choices: [
        {
          label: '掬起一捧，试着浅尝一口',
          outcomes: [
            { weight: 60, hpPct: -0.34, grantDebuff: 'debuff_qi_chaos', isBad: true, log: '泉水刚一入喉便化作穿肠剧毒！你扶着岩壁剧烈呕吐，气血大乱。' },
            { weight: 25, healPct: 0.8, expScale: 2.4, boonChance: 0.30, log: '竟是稀世地乳灵泉！甘甜暖流洗髓伐毛，令你脱胎换骨！' },
            { weight: 15, hpPct: -0.20, expScale: 1.4, log: '泉水中灵毒各半，你强行炼化，忍着剧痛换来一截修为。' }
          ]
        },
        {
          label: '取来空瓶，盛些泉水带走',
          outcomes: [
            { weight: 40, hpPct: -0.20, isBad: true, log: '泉水刚沾到瓶口便滋滋腐蚀，溅出的毒雾灼伤了你的手指！' },
            { weight: 35, items: [{ id: 'pill_energy', count: 1 }], log: '虽不敢直饮，封存后却凝出一瓶堪用的【回神露】。' },
            { weight: 25, log: '装进瓶里没多久便成了浑浊臭水，你只得倒掉。' }
          ]
        },
        {
          label: '丢块石子试探，随即离去',
          outcomes: [
            { weight: 70, log: '石子落水竟冒起一阵青烟，你暗暗庆幸自己没有贸然靠近。' },
            { weight: 30, insight: 10, log: '见石子被迅速蚀穿，你又长了一分野外识毒的见识。' }
          ]
        }
      ]
    },
    {
      id: 'ev_bad_greedy_altar',
      title: '【赌局】血玉古坛',
      minRealm: 4,
      weight: 14,
      text: '断壁残垣中央立着一座暗红玉坛，坛面刻着一行小字：“凡欲求天外重宝者，先献灵财与精血。成则十倍奉还，败则吞噬殆尽。”',
      choices: [
        {
          label: '押上重金与精血，转动玉坛',
          cost: { stones: 420, hpPct: 0.25 },
          check: { stat: 'luck', base: 0.34, perPoint: 0.018 },
          success: { stones: 1100, randomEquip: true, items: [{ id: 'mat_divine_jade', count: 1 }], grantBoon: true, log: '血玉古坛轰然大亮！海量灵石、造化玉与异宝喷涌而出，一道古韵更融入你的神魂！' },
          fail: { hpPct: -0.25, mpPct: -0.45, grantDebuff: 'debuff_hex', isBad: true, log: '玉坛发出一声刺耳狂笑，将你的灵石与精血吞得干干净净，反手降下一道恶毒厄运！' }
        },
        {
          label: '仅投少量灵石试探机括',
          cost: { stones: 120 },
          outcomes: [
            { weight: 65, isBad: true, log: '灵石滚入缝隙石沉大海，玉坛纹丝不动，仿佛在嘲笑你的吝啬。' },
            { weight: 20, stones: 260, log: '玉坛轻轻一震，吐出两倍有余的灵石。' },
            { weight: 15, hpPct: -0.28, grantDebuff: 'debuff_frail', isBad: true, log: '机括骤然反咬，一道血光抽在你的胸口！' }
          ]
        },
        {
          label: '一剑劈向玉坛底座',
          outcomes: [
            { weight: 50, hpPct: -0.35, mpPct: -0.30, isBad: true, log: '玉坛纹丝未损，反震之力震得你虎口崩裂、气血翻腾！' },
            { weight: 30, triggerCombat: true, bonusMult: 1.4, log: '震动惊醒了沉睡在坛底的守坛凶灵！' },
            { weight: 20, stonesScale: 2.5, log: '竟意外震开了暗格，滚出几袋前人输掉的灵石！' }
          ]
        },
        {
          label: '转身远离这座邪门古坛',
          effect: { log: '你暗觉玉坛血气过重，没有留下半步。' }
        }
      ]
    },
    {
      id: 'ev_bad_stray_sword',
      title: '【险遇】天外流剑',
      minRealm: 2,
      weight: 15,
      text: '头顶云层忽传尖锐破空声！一柄失控翻滚的无主飞剑裹挟着凌厉剑罡，正斜斜朝你所在的位置坠落而来！',
      choices: [
        {
          label: '运功硬接，试图将其擒下',
          check: { stat: 'luck', base: 0.32, perPoint: 0.02 },
          success: { randomEquip: true, hpPct: -0.18, log: '你硬扛着剑罡反震将其死死攥住，虽震伤虎口，却白得一件不错的法器！' },
          fail: { hpPct: -0.40, grantDebuff: 'debuff_frail', isBad: true, log: '剑威远超预料！飞剑擦肩斩碎你的护体灵光，在肩头留下一道深可见骨的血痕后轰然崩碎！' }
        },
        {
          label: '急忙扑向一旁滚地闪避',
          outcomes: [
            { weight: 50, energy: -8, log: '你狼狈滚出数丈，飞剑轰然插在身旁炸出一个大坑，随即灵性尽失断成两截。' },
            { weight: 30, hpPct: -0.18, stonesScale: -0.8, isBad: true, log: '虽避开剑身，飞溅的碎石仍划伤了你，储物袋也被刮掉些许灵石。' },
            { weight: 20, energy: -6, insight: 16, log: '贴地翻滚间竟看清了那柄飞剑的发力轨迹，颇有所悟！' }
          ]
        },
        {
          label: '以术法偏折其落点',
          outcomes: [
            { weight: 45, mpPct: -0.30, stonesScale: 1.4, log: '你耗费灵力将飞剑引偏，事后从坑底捡起几块残余灵铁卖钱。' },
            { weight: 35, mpPct: -0.35, hpPct: -0.22, isBad: true, log: '灵力碰撞炸开漫天剑气，反将你震退数步。' },
            { weight: 20, mpPct: -0.20, log: '飞剑被弹向远处山林，没造成什么麻烦。' }
          ]
        }
      ]
    },
    {
      id: 'ev_bad_rotten_fruit',
      title: '幽谷朱果',
      zones: ['zone_qingyun', 'zone_luoxia', 'zone_canglan', 'zone_mine'],
      weight: 15,
      text: '一株扭曲枯藤上孤零零挂着三枚通体赤红的异果，表皮隐隐发黑，却散发着令人垂涎欲滴的浓烈异香。',
      choices: [
        {
          label: '摘下一枚最大最红的吞服',
          outcomes: [
            { weight: 55, hpPct: -0.30, grantDebuff: 'debuff_inner_chill', isBad: true, log: '咬开瞬间才知内里早已腐烂生蛆！一股阴毒寒气直冲丹田！' },
            { weight: 30, expScale: 2.5, healPct: 0.5, log: '果肉竟然甘甜无比，磅礴药力瞬间在体内化开！' },
            { weight: 15, hpPct: -0.20, expScale: -0.5, isBad: true, log: '果毒猛烈，你不得不耗费自身修为才将其逼出体外。' }
          ]
        },
        {
          label: '只摘那枚最小的青涩果子',
          outcomes: [
            { weight: 45, expScale: 1.1, log: '味道酸涩无比，倒也蕴含一丝微薄灵气。' },
            { weight: 35, hpPct: -0.14, isBad: true, log: '涩得你喉咙发紧，连吐几口酸水，气血略损。' },
            { weight: 20, items: [{ id: 'pill_heal_s', count: 1 }], log: '虽未熟透，倒可勉强充作药引，你顺手在藤下还拾到一枚【回气丹】。' }
          ]
        },
        {
          label: '连根挖起整株枯藤',
          outcomes: [
            { weight: 45, triggerCombat: true, bonusMult: 1.25, log: '枯藤下竟盘踞着护果妖兽，被你一锄头惊醒！' },
            { weight: 35, energy: -10, isBad: true, log: '挖了半天才发现根须早已朽烂成灰，白费力气。' },
            { weight: 20, items: [{ id: 'mat_spirit_herb', count: 4 }], log: '根部竟然缠绕着四株伴生的上等青灵草！' }
          ]
        },
        {
          label: '事出反常，不摘便走',
          effect: { log: '你暗觉果皮发黑蹊跷，头也不回地离开了山谷。' }
        }
      ]
    },
    {
      id: 'ev_bad_mirror_trap',
      title: '残镜窥命',
      minRealm: 6,
      weight: 14,
      text: '废墟石台上斜靠着半面裂纹遍布的古铜镜，镜面灰蒙蒙的，却仿佛随时能照出你未来的吉凶祸福。',
      choices: [
        {
          label: '凝视镜面，强窥一线天机',
          cost: { hpPct: 0.12 },
          check: { stat: 'luck', base: 0.36, perPoint: 0.02 },
          success: { insight: 55, expScale: 2.6, items: [{ id: 'pill_luck', count: 1 }], log: '镜面闪过一幅玄奥星图，你的神魂豁然开朗，台角还凝出一枚【锦鲤福丹】！' },
          fail: { hpPct: -0.32, insight: -25, grantDebuff: 'debuff_hex', isBad: true, log: '镜中裂纹骤然蔓延成一只血眼！天机反噬令你头晕目眩，晦气缠身！' }
        },
        {
          label: '抬手一掌震碎古镜',
          outcomes: [
            { weight: 45, stonesScale: 2.6, items: [{ id: 'mat_frost_crystal', count: 1 }], log: '古镜碎裂，镜框夹层中滚出灵石与一枚【寒髓晶】！' },
            { weight: 35, hpPct: -0.30, mpPct: -0.30, grantDebuff: 'debuff_muddle', isBad: true, log: '无数镜片携着迷魂残韵倒飞而出，割伤你的脸颊并震乱了识海！' },
            { weight: 20, triggerCombat: true, bonusMult: 1.5, log: '镜中封印被打破，一道凶悍魔影咆哮着冲了出来！' }
          ]
        },
        {
          label: '扯块布盖住镜面，转身离去',
          outcomes: [
            { weight: 65, log: '不窥天机，亦不受其累，你从容离去。' },
            { weight: 35, insight: 12, log: '遮镜的一瞬，你心中莫名生出一丝踏实。' }
          ]
        }
      ]
    }
  ];

  // 放宽 NPC 初遇区域至相邻灵域，避免因自动切区错过红尘故人
  const NPC_MEET_PATCH = {
    ev_meet_su: { zones: ['zone_qingyun', 'zone_canglan'] },
    ev_meet_lu: { zones: ['zone_qingyun', 'zone_canglan'] },
    ev_meet_shen: { zones: ['zone_luoxia', 'zone_chiyan'] },
    ev_meet_yun: { zones: ['zone_luoxia', 'zone_chiyan', 'zone_mine', 'zone_thunder'] },
    ev_meet_xiao: { zones: ['zone_chiyan', 'zone_luoxia', 'zone_mine'], minRealm: 3 },
    ev_meet_tie: { zones: ['zone_mine', 'zone_chiyan'] },
    ev_meet_bai: { zones: ['zone_mine', 'zone_frost', 'zone_qingqiu'] },
    ev_meet_gu: { zones: ['zone_mine', 'zone_frost', 'zone_thunder'], minRealm: 6 }
  };
  Data.EVENTS.forEach((ev) => {
    const patch = NPC_MEET_PATCH[ev.id];
    if (!patch) return;
    if (patch.zones) ev.zones = patch.zones;
    if (patch.minRealm !== undefined) ev.minRealm = patch.minRealm;
  });
})(typeof window !== 'undefined' ? window : globalThis);
