(function (root) {
  'use strict';

  const relics = {
    gather: { name: '余烬扣环', effect: '横扫同时命中至少 3 个敌人，返还本次消耗的 20 点余火。' },
    reach: { name: '裂钟碎片', effect: '专精解锁前，横扫变为穿过敌人的远斩。距离更长，覆盖范围更窄。' },
  };
  const starterWeapon = 'training-blade';
  const healingPotion = 'healing-potion';
  const items = {
    [starterWeapon]: { name: '练习木剑', kind: 'weapon', glyph: '木', attack: 15, stack: 1, color: 0xd6b584 },
    'iron-blade': { name: '渡口铁剑', kind: 'weapon', glyph: '铁', attack: 20, stack: 1, color: 0xadc8d8 },
    [healingPotion]: { name: '小瓶疗伤药', kind: 'potion', glyph: '药', heal: 44, stack: 9, color: 0xe89383 },
  };
  const memories = {
    barrel: {
      court: 'riverside-court', name: '倒扣的木桶', relic: 'gather',
      clue: '木桶在空院里滚了一圈。远处先传来敲门声，随后才是木桶落地的声音。',
      challenge: '冲锋者沿地面长条突进，余烬徘徊者从近处围上来。',
      roster: [['charger', 8, 9], ['charger', 14, 10], ['stalker', 11, 11], ['stalker', 10, 7]],
    },
    window: {
      court: 'street-court', name: '半开的窗', relic: 'reach',
      clue: '窗闩从里面拨开。窗内落着雨，院里的石板却是干的。',
      challenge: '两侧的投矛者轮流封住过道，贴近或沿窄线反击。',
      roster: [['slinger', 5, 9], ['slinger', 17, 9], ['stalker', 10, 9], ['slinger', 12, 5]],
    },
    fence: {
      court: 'slope-court', name: '断开的篱笆', relic: 'gather',
      clue: '断栏朝着井口倒下。三处院子里，只有这里的木头是湿的。',
      challenge: '守栏者护住前方。绕到侧面，或用横扫同时处理跟在它身边的怪群。',
      roster: [['guard', 11, 9], ['stalker', 9, 10], ['stalker', 13, 10], ['stalker', 11, 6]],
    },
  };
  root.AdventureContent = { relics, memories, fragmentsToUnlock: 2, items, starterWeapon, healingPotion };
})(globalThis);
