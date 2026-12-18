(function (global) {
  'use strict';
  const Data = global.XianTu.Data;

  /**
   * 境界表：按索引递增，后续可直接向后追加新大境界（如炼虚、合体、大乘、渡劫）
   * - isMajorBreak: 突破到“下一境界”是否为大境界渡劫
   */
  const majorDefs = [
    { name: '炼气', stages: ['一层', '二层', '三层', '圆满'], baseExp: 520, hp: 115, mp: 60, atk: 15, def: 5, spd: 10, lifespan: 100, rate: 1.0, pillId: 'pill_qi_break' },
    { name: '筑基', stages: ['初期', '中期', '后期', '圆满'], baseExp: 10500, hp: 240, mp: 150, atk: 28, def: 11, spd: 18, lifespan: 220, rate: 2.2, pillId: 'pill_zhuji_break' },
    { name: '金丹', stages: ['初期', '中期', '后期', '圆满'], baseExp: 130000, hp: 520, mp: 360, atk: 56, def: 24, spd: 30, lifespan: 500, rate: 4.8, pillId: 'pill_jindan_break' },
    { name: '元婴', stages: ['初期', '中期', '后期', '圆满'], baseExp: 1100000, hp: 1150, mp: 860, atk: 115, def: 50, spd: 48, lifespan: 1200, rate: 10.5, pillId: 'pill_huashen_break' },
    { name: '化神', stages: ['初期', '中期', '后期', '圆满'], baseExp: 7500000, hp: 2500, mp: 1900, atk: 240, def: 105, spd: 72, lifespan: 3000, rate: 22.0, pillId: null }
  ];

  const realms = [];
  majorDefs.forEach((major, mIdx) => {
    major.stages.forEach((stage, sIdx) => {
      const idx = realms.length;
      // 压平裸装境界自带战力涨幅，让装备、词条、功法、符文、天赋与道统成为中后期核心战力
      const mult = Math.pow(1.16, sIdx);
      const isLastStage = sIdx === major.stages.length - 1;
      const isTop = mIdx === majorDefs.length - 1 && isLastStage;
      realms.push({
        id: `realm_${idx}`,
        index: idx,
        majorIndex: mIdx,
        majorName: major.name,
        stageName: stage,
        name: `${major.name}${stage}`,
        expRequired: isTop ? 0 : Math.round(major.baseExp * Math.pow(1.85, sIdx)),
        baseStats: {
          maxHp: Math.round(major.hp * mult),
          maxMp: Math.round(major.mp * mult),
          atk: Math.round(major.atk * mult),
          def: Math.round(major.def * mult),
          spd: Math.round(major.spd * (1 + sIdx * 0.14))
        },
        maxLifespan: major.lifespan + sIdx * 10,
        cultivationRate: Number((major.rate * Math.pow(1.22, sIdx)).toFixed(2)),
        isMajorBreak: isLastStage && !isTop,
        breakBaseChance: isTop ? 0 : (isLastStage ? Math.max(0.45, 0.65 - mIdx * 0.05) : 0.92),
        breakPillId: isLastStage && !isTop ? major.pillId : null,
        isTop
      });
    });
  });

  Data.REALMS = realms;
  // 大境界渡劫前置：必须先叩关击败对应区域的镇守，防止靠低阶图纯挂机硬熬跨大境界
  Data.MAJOR_BREAK_GATES = {
    0: 'zone_canglan', // 炼气圆满 → 筑基初期
    1: 'zone_mine',    // 筑基圆满 → 金丹初期
    2: 'zone_frost',   // 金丹圆满 → 元婴初期
    3: 'zone_star'     // 元婴圆满 → 化神初期
  };
  Data.getBreakGateZoneId = function (realm) {
    if (!realm || !realm.isMajorBreak) return null;
    return Data.MAJOR_BREAK_GATES[realm.majorIndex] || null;
  };
  Data.getRealm = function (index) {
    return realms[Math.max(0, Math.min(realms.length - 1, index || 0))];
  };
})(typeof window !== 'undefined' ? window : globalThis);
