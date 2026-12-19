(function (global) {
  'use strict';
  const { Data, Engine, Utils } = global.XianTu;

  /**
   * 根据主角大境界返回江湖尊称
   */
  Engine.getHonorific = function (state) {
    const realm = Data.getRealm(state.player.realmIndex);
    const map = ['小友', '道友', '真人', '老祖', '尊者'];
    return map[realm.majorIndex] || '道友';
  };

  /**
   * 按主角境界动态生成常规装备底材 ID（用于随机奖励）
   */
  Engine.pickRandomEquipTemplate = function (realmIndex) {
    const r = Math.max(0, Number(realmIndex) || 0);
    let poolRarities = ['common'];
    if (r >= 1 && r <= 3) poolRarities = ['common', 'spirit'];
    else if (r >= 4 && r <= 7) poolRarities = ['spirit', 'mystic'];
    else if (r >= 8 && r <= 11) poolRarities = ['mystic', 'earth'];
    else if (r >= 12) poolRarities = ['mystic', 'earth', 'earth'];
    const chosenRarity = Utils.pick(poolRarities);
    const candidates = Data.ITEM_LIST.filter((it) => it.type === 'equip' && !it.uniqueEffect && it.rarity === chosenRarity);
    const picked = Utils.pick(candidates) || Data.ITEMS.eq_wood_sword;
    return picked.id;
  };

  /**
   * 按主角当前境界动态生成“罐头”敌人数值
   */
  Engine.buildScaledEnemy = function (state, name, mult) {
    const k = mult || 1.0;
    const realm = Data.getRealm(state.player.realmIndex);
    const b = realm.baseStats;
    const tierScale = [1.05, 1.55, 2.3, 3.2, 4.2][realm.majorIndex] || 1;
    const s = Math.max(15, Math.round((state.player.realmIndex + 1) * 24 * k * (1 + realm.majorIndex * 0.6)));
    return {
      name,
      hp: Math.round(b.maxHp * 1.45 * k * tierScale),
      atk: Math.round(b.atk * 1.15 * k * tierScale),
      def: Math.round(b.def * 1.05 * k * tierScale),
      spd: Math.round(b.spd * 1.0),
      exp: Math.round(Math.max(35, realm.cultivationRate * 75) * k * (1 + realm.majorIndex * 0.45)),
      stones: [Math.round(s * 0.8), Math.round(s * 1.4)],
      drops: [{ id: Engine.pickRandomEquipTemplate(state.player.realmIndex), chance: Utils.clamp(0.24 * k, 0.16, 0.55) }]
    };
  };

  const WORDS = {
    rogueAdj: ['黑袍', '独眼', '醉酒', '狂妄的', '阴鸷的', '落魄的', '赤发', '蒙面', '疤脸', '白衣'],
    rogueRole: ['刀修', '剑奴', '符师', '毒修', '散修', '邪徒', '猎妖人', '阵法师'],
    herbs: ['月露花', '赤炎果', '凝霜草', '紫云芝', '龙血藤', '七星莲', '青冥叶', '金缕芝', '寒玉笋'],
    chests: ['青铜丹匣', '玄铁剑盒', '褪色储物袋', '冰封玉棺', '刻纹木箱', '古铜百宝囊', '残破石柜'],
    merchants: ['鬼市老妪', '云游妖商', '西域胡僧', '落魄丹童', '神秘斗笠客', '百宝阁货郎'],
    scenes: ['流星划空', '古松听涛', '瀑布飞虹', '云海翻涌', '雷云聚散', '残阳映雪', '双月同辉'],
    beastAdj: ['狂暴的', '变异的', '赤瞳的', '玄甲', '嗜血的', '寒霜', '幽影', '古血'],
    bounties: ['血煞余孽', '盗矿妖贼', '劫道恶修', '叛宗逆徒', '炼尸邪道', '幽林恶煞'],
    ores: ['墨玉毛料', '火纹废石', '冰裂灵璞', '紫晶原矿', '星砂顽石']
  };

  /**
   * 10 大程序化“罐头”随机事件模板（每次随机换名 + 随主角境界缩放数值）
   */
  const templates = [
    function tplRogueDuel(state, zone) {
      const realm = Data.getRealm(state.player.realmIndex);
      const foeName = `${Utils.pick(WORDS.rogueAdj)}${Utils.pick(WORDS.rogueRole)}`;
      const bribe = Math.max(15, Math.round((state.player.realmIndex + 1) * 14));
      const enemy = Engine.buildScaledEnemy(state, foeName, 1.05);
      const canIntimidate = realm.majorIndex >= 2;
      const choices = [
        {
          label: `拔兵迎战【${foeName}】！`,
          desc: '胜则获灵石、修为与随机装备掉落',
          effect: { customEnemy: enemy, bonusMult: 1.35 }
        },
        {
          label: `释放${realm.name}威压震慑对方`,
          desc: canIntimidate ? '金丹以上威压极强，成功率大增' : '悟性/福缘检定',
          check: { stat: 'ins', base: canIntimidate ? 0.72 : 0.40, perPoint: 0.025 },
          success: { stones: bribe, expScale: 1.1, log: `【${foeName}】被你的威压骇得脸色惨白，丢下 ${bribe} 灵石落荒而逃！` },
          fail: { customEnemy: enemy, log: `对方冷笑一声并不买账，挥兵攻了上来！` }
        },
        {
          label: `丢下 ${bribe} 灵石绕道避战`,
          desc: '破财消灾',
          cost: { stones: bribe },
          effect: { log: `你不愿节外生枝，丢下灵石拂袖而去。` }
        }
      ];
      return {
        id: 'proc_rogue',
        isProcedural: true,
        title: `【见闻】狭路遇${foeName}`,
        text: `你在【${zone.name}】一处隘口前行，一名气息浮躁的【${foeName}】横身拦住去路，冷笑道：“此路乃我先占，留下买路财！”`,
        choices
      };
    },

    function tplHerbGather(state, zone) {
      const herb = Utils.pick(WORDS.herbs);
      const insGain = Math.max(6, Math.round(6 + state.player.realmIndex * 1.6));
      return {
        id: 'proc_herb',
        isProcedural: true,
        title: `【见闻】偶遇${herb}`,
        text: `在【${zone.name}】的背阴岩缝中，数株灵气盎然的【${herb}】正悄然绽放，香气扑鼻。`,
        choices: [
          {
            label: `小心采摘${herb}并当场炼化`,
            desc: '稳获修为与悟道点',
            effect: { expScale: 1.6, insight: insGain, log: `你将【${herb}】尽数炼化，只觉经脉温润通透！` }
          },
          {
            label: '布下简易聚灵阵催熟片刻',
            desc: '悟性检定',
            check: { stat: 'ins', base: 0.44, perPoint: 0.024 },
            success: { expScale: 2.6, insight: insGain * 2, healPct: 0.5, grantBuff: true, log: `聚灵阵运转如飞，【${herb}】药力暴涨，灵气洗髓令你收获颇丰！` },
            fail: { mpPct: -0.30, hpPct: -0.16, isBad: true, log: `阵纹骤然紊乱反噬，【${herb}】当场枯萎成灰，你还被灵气震伤！` }
          }
        ]
      };
    },

    function tplRuinChest(state, zone) {
      const chest = Utils.pick(WORDS.chests);
      return {
        id: 'proc_chest',
        isProcedural: true,
        title: `【见闻】无主${chest}`,
        text: `【${zone.name}】的废墟乱石下露出半截【${chest}】，表面铭刻着摇摇欲坠的古老禁制。`,
        choices: [
          {
            label: '强行以灵力破开禁制',
            desc: '福缘检定',
            check: { stat: 'luck', base: 0.42, perPoint: 0.022 },
            success: { randomEquip: true, stonesScale: 1.6, log: `禁制应声碎裂！你从【${chest}】中取出一件灵光闪烁的装备与灵石！` },
            fail: { hpPct: -0.32, mpPct: -0.25, grantDebuff: 'debuff_frail', isBad: true, log: `禁制轰然炸裂，连同【${chest}】一并毁去，你被余波震得护体受损！` }
          },
          {
            label: '循着阵纹慢慢拆解',
            desc: '安全稳妥获灵石与悟道',
            effect: { stonesScale: 1.6, insight: Math.max(5, 5 + state.player.realmIndex), log: `你安稳拆解了【${chest}】，取走灵石并记下残余阵理。` }
          }
        ]
      };
    },

    function tplTradeStall(state, zone) {
      const merchant = Utils.pick(WORDS.merchants);
      const honor = Engine.getHonorific(state);
      const fullPrice = Math.max(40, Math.round((state.player.realmIndex + 2) * 36));
      const halfPrice = Math.max(20, Math.round(fullPrice * 0.55));
      return {
        id: 'proc_trade',
        isProcedural: true,
        title: `【见闻】偶遇${merchant}`,
        text: `你在【${zone.name}】路边遇到一位神神秘秘的【${merchant}】。他冲你拱手道：“这位${honor}，我刚收了一件带随机词条的货色，只需 ${fullPrice} 灵石！”`,
        choices: [
          {
            label: `爽快支付 ${fullPrice} 灵石买下`,
            desc: '必得 1 件匹配当前境界的随机前后缀装备',
            cost: { stones: fullPrice },
            effect: { randomEquip: true, log: `【${merchant}】眉开眼笑地收下灵石，递给你一件精良法器！` }
          },
          {
            label: `试图砍价至 ${halfPrice} 灵石`,
            desc: '悟性检定',
            cost: { stones: halfPrice },
            check: { stat: 'ins', base: 0.40, perPoint: 0.024 },
            success: { randomEquip: true, log: `被你三言两语指出破绽，【${merchant}】肉痛地半价成交！` },
            fail: { hpPct: -0.18, isBad: true, log: `【${merchant}】冷笑一声收下定金，塞给你一只空布袋转身就消失在雾中，还顺手甩出一缕迷烟！` }
          },
          {
            label: '婉言谢绝，继续赶路',
            desc: '无消耗',
            effect: { log: `你向【${merchant}】摆了摆手，继续前行。` }
          }
        ]
      };
    },

    function tplJuniorHelp(state, zone) {
      const realm = Data.getRealm(state.player.realmIndex);
      const honor = Engine.getHonorific(state);
      const isHigh = realm.majorIndex >= 2;
      const who = isHigh ? '几名仰慕你的小宗门弟子' : '一名负伤的落单散修';
      const insGain = Math.max(8, Math.round(8 + state.player.realmIndex * 2));
      return {
        id: 'proc_help',
        isProcedural: true,
        title: isHigh ? '【见闻】后辈拜见求援' : '【见闻】同道受困',
        text: isHigh
          ? `【${zone.name}】中，${who}见到你的遁光顿时大喜，齐声叩拜：“拜见${realm.name}${honor}！晚辈等人误入妖阵，恳请${honor}施以援手！”`
          : `你在【${zone.name}】遇见${who}，正靠在树下艰难包扎伤口，望见你后勉强拱手求助。`,
        choices: [
          {
            label: '出手相助，护送脱险',
            desc: '损少许气血，获丰厚灵石谢礼与悟道',
            effect: { hpPct: -0.08, stonesScale: isHigh ? 2.8 : 1.9, insight: insGain, log: `${who}千恩万谢，奉上一袋丰厚灵石作为报答！` }
          },
          {
            label: '随口指点几句修行法门便离去',
            desc: '教人亦是自省，获大量悟道与修为',
            effect: { expScale: 1.5, insight: insGain + 6, log: '你在指点他人时反而印证了自身所学，道心更明。' }
          }
        ]
      };
    },

    function tplEpiphanyScene(state, zone) {
      const scene = Utils.pick(WORDS.scenes);
      const insGain = Math.max(10, Math.round(10 + state.player.realmIndex * 2.4));
      return {
        id: 'proc_scene',
        isProcedural: true,
        title: `【见闻】观${scene}有感`,
        text: `行至【${zone.name}】高处，天地间忽现【${scene}】的壮阔奇景。万籁俱寂，仿佛大道就在眼前流转。`,
        choices: [
          {
            label: '盘膝静坐，全心体悟奇景',
            desc: `获大量修为、悟道 +${insGain}，并随机领悟临时灵佑或道痕`,
            effect: { expScale: 2.1, insight: insGain, healPct: 0.35, grantBuff: true, boonChance: 0.28, log: `一炷香后你缓缓睁眼，【${scene}】之韵已铭刻识海！` }
          }
        ]
      };
    },

    function tplBeastNest(state, zone) {
      const baseEnemy = Data.ENEMIES[Utils.pick(zone.enemies)] || Data.ENEMIES.en_boar;
      const eliteName = `${Utils.pick(WORDS.beastAdj)}${baseEnemy.name}`;
      const enemy = Engine.buildScaledEnemy(state, eliteName, 1.32);
      return {
        id: 'proc_nest',
        isProcedural: true,
        title: `【见闻】精英巢穴 · ${eliteName}`,
        text: `你误入【${zone.name}】一处隐蔽兽穴，一头体型远超同类的【${eliteName}】正守着一堆亮晶晶的灵石与残宝！`,
        choices: [
          {
            label: `硬闯斩杀【${eliteName}】！`,
            desc: '高难度精英战，胜则获双倍奖励与随机装备',
            effect: { customEnemy: enemy, bonusMult: 1.75 }
          },
          {
            label: '趁其打盹潜行摸走外围灵石',
            desc: '福缘检定',
            check: { stat: 'luck', base: 0.55, perPoint: 0.025 },
            success: { stonesScale: 2.0, log: '你屏息凝神顺走一大把灵石，神不知鬼不觉地溜了出来！' },
            fail: { customEnemy: enemy, log: '脚下枯枝咔嚓一响，惊醒了暴怒的妖兽！' }
          }
        ]
      };
    },

    function tplSectBounty(state, zone) {
      const target = `${Utils.pick(WORDS.rogueAdj)}${Utils.pick(WORDS.bounties)}`;
      const enemy = Engine.buildScaledEnemy(state, target, 1.18);
      const bountyStones = Math.max(40, Math.round((state.player.realmIndex + 1) * 42));
      return {
        id: 'proc_bounty',
        isProcedural: true,
        title: `【悬赏】缉拿${target}`,
        text: `【${zone.name}】驿站木桩上贴着一张宗门悬赏令：通缉流窜至此的【${target}】，赏金 ${bountyStones} 灵石！你恰好在不远处嗅到了他的气息。`,
        choices: [
          {
            label: '接下悬赏，就地伏诛！',
            desc: `胜则额外领取 ${bountyStones} 灵石赏金`,
            effect: {
              customEnemy: enemy,
              onWin: { stones: bountyStones, insight: Math.max(8, 6 + state.player.realmIndex), log: `你携令牌领回赏金 ${bountyStones} 灵石，名声大振！` }
            }
          },
          {
            label: '多一事不如少一事，转身离开',
            desc: '无消耗',
            effect: { log: '你揭下赏令扫了一眼便随手放回，继续自己的修行。' }
          }
        ]
      };
    },

    function tplGambleStone(state, zone) {
      const ore = Utils.pick(WORDS.ores);
      const cost = Math.max(45, Math.round((state.player.realmIndex + 1) * 42));
      const bigCost = Math.round(cost * 2.2);
      return {
        id: 'proc_gamble',
        isProcedural: true,
        title: `【见闻】解石赌运 · ${ore}`,
        text: `路边矿摊摆着一块沉甸甸的【${ore}】，摊主拍胸脯保证里面必出灵宝，还神秘兮兮地从桌底摸出一块裹着红布的压箱原石。`,
        choices: [
          {
            label: `买下【${ore}】当场切开`,
            desc: '福缘赌运',
            cost: { stones: cost },
            check: { stat: 'luck', base: 0.36, perPoint: 0.024 },
            success: { stones: cost * 3, randomEquip: true, log: `咔嚓一声——【${ore}】中竟切出刺目灵光！赚得盆满钵满！` },
            fail: { grantDebuff: 'debuff_hex', isBad: true, log: '切开后只是一块死沉的普通废石，摊主嘿嘿一笑，你血本无归！' }
          },
          {
            label: `豪赌桌底那块红布压箱原石`,
            cost: { stones: bigCost },
            check: { stat: 'luck', base: 0.28, perPoint: 0.02 },
            success: { stones: bigCost * 4, randomEquip: true, items: [{ id: 'pill_insight', count: 1 }], log: '红布原石一刀见绿！满堂惊呼，你连灵石带宝物大赚特赚！' },
            fail: { hpPct: -0.22, grantDebuff: 'debuff_hex', isBad: true, log: '一刀下去炸出一团刺鼻矿毒，里头全是空心烂泥，赔得底朝天！' }
          },
          {
            label: '摇摇头不碰赌石',
            desc: '保住灵石',
            effect: { log: '你心如止水，转身离去。' }
          }
        ]
      };
    },

    function tplRealmAwe(state, zone) {
      const realm = Data.getRealm(state.player.realmIndex);
      const honor = Engine.getHonorific(state);
      if (realm.majorIndex === 0) {
        return {
          id: 'proc_awe_0',
          isProcedural: true,
          title: '【见闻】仰望飞舟',
          text: `一艘雕梁画栋的宗门灵舟自【${zone.name}】上空呼啸而过，逸散的尾流灵气如细雨洒落。你握紧拳头，暗暗发誓终有一日也要御空九霄！`,
          choices: [{ label: '趁机吸纳散落灵气', desc: '获修为与悟道', effect: { expScale: 1.5, insight: 8, log: '精纯灵气入体，你的求道之心更加炽热！' } }]
        };
      }
      if (realm.majorIndex === 1) {
        return {
          id: 'proc_awe_1',
          isProcedural: true,
          title: '【见闻】山村敬仙',
          text: `你路过【${zone.name}】山脚的凡人村落，顺手驱散了盘踞村口的低阶妖雾。村长率众跪拜相谢，敬献上一只祖传的旧锦盒。`,
          choices: [{ label: '微笑收下，留下一道平安符', desc: '获灵石与悟道', effect: { stonesScale: 2.2, insight: 12, log: '凡人香火念力虽微，却令你心境格外宁和。' } }]
        };
      }
      if (realm.majorIndex === 2) {
        return {
          id: 'proc_awe_2',
          isProcedural: true,
          title: '【见闻】小派奉茶',
          text: `方圆百里的一个小宗门探知你这尊【${realm.name}${honor}】驾临【${zone.name}】，掌门亲自出迎十里，恭敬奉上灵石与珍藏灵果，只求结个善缘。`,
          choices: [{ label: '欣然收礼，勉励其门下弟子', desc: '获大量灵石、悟道与修为', effect: { stonesScale: 3.2, expScale: 2.0, insight: 18, log: '掌门受宠若惊，目送你御风远去。金丹之威，可见一斑！' } }]
        };
      }
      return {
        id: 'proc_awe_3',
        isProcedural: true,
        title: `【见闻】${honor}出行 · 万妖避退`,
        text: `你仅是在【${zone.name}】随步漫行，周身无意流露的【${realm.name}】威压便令方圆数十里的妖兽伏地战栗、仓皇遁逃，留下满地无主宝物与灵晶！`,
        choices: [{ label: '袖袍一挥，尽数收囊', desc: '获海量灵石、悟道与随机高阶装备', effect: { stonesScale: 4.0, insight: 28, randomEquip: true, log: `挥袖间万物俯首，这便是${honor}的从容气度！` } }]
      };
    },

    function tplSectBrawl(state, zone) {
      const foeName = `${Utils.pick(WORDS.rogueAdj)}${Utils.pick(WORDS.rogueRole)}`;
      const enemy = Engine.buildScaledEnemy(state, foeName, 1.15);
      return {
        id: 'proc_brawl',
        isProcedural: true,
        title: '【偶遇】林间夺宝混战',
        text: `你在【${zone.name}】撞见两伙修士正为一株刚成熟的【${Utils.pick(WORDS.herbs)}】大打出手，其中【${foeName}】正逼得另一人节节败退。`,
        choices: [
          { label: `出手相助，迎战【${foeName}】`, desc: '胜则获随机装备、悟道与谢礼', effect: { customEnemy: enemy, bonusMult: 1.4, onWin: { randomEquip: true, insight: 18, log: '受助修士拱手致谢，留下一件随身宝物后迅速离去。' } } },
          { label: '隐匿身形，伺机捡漏', desc: '福缘检定', check: { stat: 'luck', base: 0.42, perPoint: 0.018 }, success: { stonesScale: 2.6, insight: 10, log: '待双方两败俱伤，你顺手牵羊收走不少灵石！' }, fail: { hpPct: -0.32, stonesScale: -1.0, isBad: true, log: '藏身处被双方同时识破，两道剑气齐齐斩来，你挨了重击还掉了些灵石！' } },
          { label: '事不关己，绕道前行', desc: '获少量修为', effect: { expScale: 1.0, log: '你避开是非之地，继续赶路。' } }
        ]
      };
    },

    function tplAlchemistTrade(state, zone) {
      const realm = Data.getRealm(state.player.realmIndex);
      const price = Math.max(60, 75 + realm.majorIndex * 35);
      return {
        id: 'proc_alch_trade',
        isProcedural: true,
        title: '【偶遇】云游丹师小摊',
        text: `【${zone.name}】的凉亭下，一名背负药篓的云游丹师正摆弄着几只白玉丹瓶，见你经过热情招手：“刚炼好的热丹，${Engine.getHonorific(state)}要不要看看？”`,
        choices: [
          { label: `买下一瓶丹师力荐的白玉热丹`, desc: '购丹', cost: { stones: price }, outcomes: [
            { weight: 65, items: [{ id: 'pill_insight', count: 1 }], log: '丹师爽快递上玉瓶，果然是一枚上好的【悟道清心丹】。' },
            { weight: 20, items: [{ id: 'pill_exp_s', count: 1 }], isBad: true, log: '回去一瞧药性远不如他吹嘘的那般，只是一枚寻常【凝神丹】。' },
            { weight: 15, items: [{ id: 'pill_insight', count: 1 }, { id: 'pill_heal_s', count: 2 }], log: '丹师心情大好，买一还多送了两枚【回气丹】！' }
          ] },
          { label: '与他切磋半盏茶丹理', desc: '悟性检定', check: { stat: 'ins', base: 0.44, perPoint: 0.02 }, success: { insight: 22, items: [{ id: 'pill_energy', count: 1 }], log: '丹师抚掌称妙，赠你一瓶【回神露】！' }, fail: { insight: -8, energy: -6, isBad: true, log: '丹师几句似是而非的偏门丹理反而把你绕晕了，耗神不少。' } },
          { label: '微笑谢绝', desc: '无消耗', effect: { expScale: 0.8, log: '你与丹师挥手作别。' } }
        ]
      };
    },

    function tplFallenCave(state, zone) {
      const honor = Engine.getHonorific(state);
      return {
        id: 'proc_fallen_cave',
        isProcedural: true,
        title: '【秘地】无名坐化洞府',
        text: `拨开【${zone.name}】一处藤蔓，你发现了一座被残阵笼罩的简陋石室。石床上端坐着一具不知何时的坐化骸骨，案前摆着一只【${Utils.pick(WORDS.chests)}】。`,
        choices: [
          { label: '以灵力强行破开残阵', desc: '悟性检定', check: { stat: 'ins', base: 0.42, perPoint: 0.018 }, success: { randomEquip: true, stonesScale: 2.4, insight: 16, boonChance: 0.45, grantBuff: true, log: '残阵应声而解，你恭敬取走了前辈遗泽，残碑灵纹亦融入识海！' }, fail: { hpPct: -0.38, mpPct: -0.35, grantDebuff: 'debuff_qi_chaos', isBad: true, log: '禁制剧烈反噬震伤经脉，石室轰然坍塌，你狼狈逃生！' } },
          { label: '在阵外三叩首后只取散落灵石', desc: '稳获灵石与悟道', effect: { stonesScale: 1.8, insight: 14, log: `敬畏前人，${honor}道心愈发沉稳。` } }
        ]
      };
    },

    function tplBeastHorde(state, zone) {
      const beast = `${Utils.pick(WORDS.beastAdj)}妖王幼崽`;
      const enemy = Engine.buildScaledEnemy(state, beast, 1.25);
      return {
        id: 'proc_beast_horde',
        isProcedural: true,
        title: '【险遇】妖兽迁徙潮',
        text: `大地微微震颤，一股妖兽群正从【${zone.name}】边缘隆隆掠过。队伍末尾，一头体型壮硕的【${beast}】似乎落单了。`,
        choices: [
          { label: `截杀【${beast}】！`, desc: '较高难度，胜获丰厚修为与随机装备', effect: { customEnemy: enemy, bonusMult: 1.5, onWin: { expScale: 2.4, randomEquip: true, log: '一战斩获颇丰，你迅速撤离以免惊动兽群主力！' } } },
          { label: '收敛气息躲在树冠观摩', desc: '稳获悟道与修为', effect: { insight: 16, expScale: 1.3, grantBuff: 'buff_battle_fervor', log: '百兽奔腾的凶煞之气竟让你悟出几分发力之道，战意大涨！' } }
        ]
      };
    },

    function tplAncientStele(state, zone) {
      const insGain = Math.max(10, Math.round(10 + state.player.realmIndex * 2));
      return {
        id: 'proc_stele',
        isProcedural: true,
        title: '【道痕】无字残碑感悟',
        text: `在【${zone.name}】一处幽僻山坳里，矗立着半截布满剑痕与雷纹的上古无字石碑。指尖轻触碑面，缕缕沧桑道韵顺着经脉涌入识海！`,
        choices: [
          {
            label: '以神识铭刻碑上残韵',
            desc: '大概率觉醒 1 条永久【本世道痕】（隐藏被动词条）',
            check: { stat: 'ins', base: 0.50, perPoint: 0.022 },
            success: { grantBoon: true, insight: insGain, log: '残碑金光骤亮，一道玄奥道痕就此烙印在你的神魂深处！' },
            fail: { hpPct: -0.26, mpPct: -0.35, grantDebuff: 'debuff_muddle', isBad: true, log: '碑上残韵过于霸道，反将你的神识震得一阵眩晕、灵台蒙尘！' }
          },
          {
            label: '仅拓印碑文换取稳妥增益',
            desc: '必得 1 个强力【奇遇灵佑】与悟道',
            effect: { grantBuff: true, insight: insGain + 8, expScale: 1.2, log: '你细细记下碑文走势，只觉灵台通明、灵气沛然！' }
          }
        ]
      };
    },

    function tplSpiritSpring(state, zone) {
      const honor = Engine.getHonorific(state);
      return {
        id: 'proc_spring',
        isProcedural: true,
        title: '【灵泉】无名洗髓寒泉',
        text: `循着淡淡兰香，你在【${zone.name}】峭壁下发现一汪乳白色的灵气泉眼。泉水微温，水面氤氲着令经脉舒张的霞光。`,
        choices: [
          {
            label: '入泉洗髓伐毛',
            desc: '回满气血灵力，必得【奇遇灵佑】且有较高几率觉醒【本世道痕】',
            effect: { healPct: 1.0, grantBuff: true, boonChance: 0.42, expScale: 1.6, log: `泉水涤荡经脉，${honor}只觉身轻如燕、气血如虹！` }
          },
          {
            label: '装取泉水凝练灵丹',
            desc: '获【回神露】×1、修为与灵石',
            effect: { items: [{ id: 'pill_energy', count: 1 }], expScale: 1.3, stonesScale: 1.4, log: '你小心盛满一瓶灵泉，收获【回神露】并略有所得。' }
          }
        ]
      };
    },

    function tplScripturePavilion(state, zone) {
      const insGain = Math.max(8, Math.round(8 + state.player.realmIndex * 1.6));
      return {
        id: 'proc_scripture',
        isProcedural: true,
        title: '【藏经】古修残破经阁',
        text: `你在【${zone.name}】断崖下发现半座被藤蔓遮掩的古修藏经阁，残架上仍有几枚灵光微弱的玉简未曾腐朽。`,
        choices: [
          {
            label: '以神识参破禁制取出功法玉简',
            desc: '悟性检定：成功必得未习得【功法秘籍】×1，失败亦得悟道与辅助符文',
            check: { stat: 'ins', base: 0.52, perPoint: 0.022 },
            success: { randomBook: true, insight: insGain, log: '禁制应声散开，你恭敬收起一枚保存完好的功法玉简！' },
            fail: { hpPct: -0.28, mpPct: -0.35, isBad: true, log: '禁制触发自毁，玉简连同周围架台尽数化作飞灰，气浪将你震伤！' }
          },
          {
            label: '只拓印外围散落的符文残页',
            desc: '稳获未解锁【辅助符文】×1 与悟道',
            effect: { randomRune: true, insight: insGain + 6, log: '你细心拓下符文纹路，此行收获颇丰。' }
          }
        ]
      };
    },

    function tplRuneArray(state, zone) {
      const insGain = Math.max(8, Math.round(8 + state.player.realmIndex * 1.5));
      return {
        id: 'proc_rune_array',
        isProcedural: true,
        title: '【符阵】上古残缺符坛',
        text: `【${zone.name}】林间空地上静静躺着一座古朴石坛，坛心嵌着一枚仍在缓缓旋转的淡金色灵符。`,
        choices: [
          {
            label: '小心剥离坛心灵符',
            desc: '剥离灵符',
            effect: { randomRune: true, insight: insGain, log: '你以灵力稳住阵眼，顺利将那枚珍稀辅助符文收入囊中！' }
          },
          {
            label: '盘坐坛心借阵韵淬炼神魂',
            desc: '淬炼神魂',
            effect: { grantBuff: true, boonChance: 0.32, insight: insGain + 6, expScale: 1.3, log: '符坛微光尽数没入你体内，令你周身气机为之一振！' }
          }
        ]
      };
    },

    function tplMiasmaFog(state, zone) {
      return {
        id: 'proc_miasma',
        isProcedural: true,
        title: '【险遇】阴风鬼雾',
        text: `【${zone.name}】骤然刮起一阵刺骨阴风，灰白怪雾迅速吞没了前后山道，隐约传来似哭似笑的回音。`,
        choices: [
          {
            label: '催动灵力疾步冲出迷雾',
            outcomes: [
              { weight: 55, mpPct: -0.30, hpPct: -0.22, isBad: true, log: '雾中暗藏风刃，你虽冲出重围，却被割得衣衫褴褛、灵力大损。' },
              { weight: 30, energy: -10, isBad: true, log: '你凭着直觉狂奔半晌，总算甩开了怪雾，只是气喘吁吁。' },
              { weight: 15, stonesScale: 1.8, log: '竟意外撞见一处避风石洼，还顺手拾到几块灵石！' }
            ]
          },
          {
            label: '原地屏息凝神，静待雾散',
            outcomes: [
              { weight: 50, grantDebuff: 'debuff_inner_chill', energy: -8, isBad: true, log: '阴寒之气悄然渗入经脉，待怪雾散去时你已浑身发冷。' },
              { weight: 35, hpPct: -0.18, isBad: true, log: '雾中似有怪影掠过抓了你一把，转瞬不见踪影。' },
              { weight: 15, insight: 12, log: '于怪音中守住灵台清明，反倒得了些许定力。' }
            ]
          }
        ]
      };
    },

    function tplShadyCoffer(state, zone) {
      const chest = Utils.pick(WORDS.chests);
      const wager = Math.max(40, Math.round((state.player.realmIndex + 1) * 35));
      return {
        id: 'proc_shady_coffer',
        isProcedural: true,
        title: `【见闻】路边无主${chest}`,
        text: `【${zone.name}】岔路口赫然摆着一只未曾上锁的【${chest}】，盒盖上用朱砂歪歪扭扭写着“投灵石者自取”六个字，四周安静得有些反常。`,
        choices: [
          {
            label: `按字投下 ${wager} 灵石再掀盖`,
            cost: { stones: wager },
            outcomes: [
              { weight: 45, isBad: true, log: '灵石刚落进去，盒底便弹开一道小传送纹将灵石吞没，里面空空如也！' },
              { weight: 30, stones: Math.round(wager * 2.5), randomEquip: true, log: '竟然真有高人设下的小玩笑！盒中蹦出一件法器与厚厚一摞灵石！' },
              { weight: 25, hpPct: -0.26, grantDebuff: 'debuff_hex', isBad: true, log: '不仅吞了你的灵石，盒子里还喷出一股恶臭黑烟！' }
            ]
          },
          {
            label: '不投灵石，直接强行掀开',
            outcomes: [
              { weight: 60, hpPct: -0.30, mpPct: -0.25, isBad: true, log: '盒内早就埋好了一张爆裂禁符，炸得你灰头土脸！' },
              { weight: 25, stonesScale: 2.0, log: '虚张声势而已！你直接顺走了盒里留作诱饵的灵石。' },
              { weight: 15, triggerCombat: true, bonusMult: 1.2, log: '草丛里立刻跳出设局的妖物与你拼命！' }
            ]
          },
          {
            label: '多半是陷阱，绕道走开',
            effect: { log: '你撇了撇嘴，头也不回地绕过了那只古怪盒子。' }
          }
        ]
      };
    }
  ];

  Engine.PROCEDURAL_COUNT = templates.length;

  Engine.generateProceduralEvent = function (state, zone) {
    const fn = Utils.pick(templates);
    return fn(state, zone || Data.getZone(state.idle.zoneId));
  };
})(typeof window !== 'undefined' ? window : globalThis);
