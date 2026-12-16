'use strict';

// S1a 存档 v2 迁移对照测试：node tools/tests/s1a-save-migration.test.cjs
// 用 localStorage mock 跑真实 src/state/adventure-progress.js，不依赖浏览器。

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '../..');
const contentSource = fs.readFileSync(path.join(root, 'data/gameplay/adventure-content.js'), 'utf8');
const progressSource = fs.readFileSync(path.join(root, 'src/state/adventure-progress.js'), 'utf8');
const NEW_KEY = 'relics-of-death.adventure';
const OLD_KEY = 'relics-of-death.adventure.v1';

function openGame(store) {
  const localStorage = {
    getItem: key => (Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null),
    setItem: (key, value) => { store[key] = String(value); },
    removeItem: key => { delete store[key]; },
  };
  const sandbox = { localStorage, console };
  vm.createContext(sandbox);
  vm.runInContext(contentSource, sandbox);
  vm.runInContext(progressSource, sandbox);
  return sandbox.AdventureProgress;
}

const plain = value => JSON.parse(JSON.stringify(value));
const counts = items => items.reduce((map, item) => {
  map[item.def] = (map[item.def] ?? 0) + 1;
  return map;
}, {});
const uidOf = (progress, def) => progress.inventory.items.find(item => item.def === def)?.uid;

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('  ok  ' + name);
}

// ---------- 样本 1：全新玩家（无存档） ----------
console.log('样本 1 · 全新玩家（无存档）');
{
  const store = {};
  const progress = plain(openGame(store).load());
  check('默认给练习木剑 ×1 与小瓶疗伤药 ×1（防锁死）', () => {
    assert.deepEqual(counts(progress.inventory.items), { 'training-blade': 1, 'healing-potion': 1 });
    assert.equal(progress.inventory.slots.weapon, uidOf(progress, 'training-blade'));
    assert.equal(progress.inventory.slots.relic, null);
  });
  check('圣器、碎片、发现记录为空，flags 为默认值', () => {
    assert.deepEqual(progress.relics, { owned: [], discovered: [], fragments: { gather: 0, reach: 0 } });
    assert.deepEqual(progress.flags, {
      foldSpecialty: 'blade', firstEncounterCleared: false, keeperCleared: false, chapterCleared: false,
    });
    assert.equal(progress.version, 2);
    assert.deepEqual(progress.inventory.collected, []);
  });
  check('每件物品有唯一 uid，且不是由 def 推导的字符串', () => {
    const uids = progress.inventory.items.map(item => item.uid);
    assert.equal(new Set(uids).size, uids.length);
    for (const item of progress.inventory.items) {
      assert.match(item.uid, /^i\d+$/);
      assert.notEqual(item.uid, item.def);
      assert.deepEqual(item.affixes, []);
    }
  });
}

// ---------- 样本 2：常规中盘存档（v1 旧 key） ----------
console.log('样本 2 · 常规中盘存档（v1 旧 key）');
{
  const v1 = {
    owned: ['gather'],
    discovered: ['barrel'],
    fragments: { gather: 2, reach: 1 },
    inventory: {
      quantities: { 'training-blade': 1, 'iron-blade': 1, 'healing-potion': 3 },
      equippedWeapon: 'iron-blade',
      collected: ['camp-iron-blade', 'camp-healing-potions'],
    },
    equipped: 'gather',
    chapterCleared: false,
    foldSpecialty: 'seam',
    firstEncounterCleared: true,
    keeperCleared: false,
    ironWedge: 'owned',
  };
  const store = { [OLD_KEY]: JSON.stringify(v1) };
  const progress = plain(openGame(store).load());

  check('物品数量按 v1 计数逐件展开，一件一行', () => {
    assert.deepEqual(counts(progress.inventory.items), {
      'training-blade': 1, 'iron-blade': 1, 'healing-potion': 3,
    });
    assert.equal(progress.inventory.items.length, 5);
  });
  check('武器槽与圣器槽指向正确', () => {
    assert.equal(progress.inventory.slots.weapon, uidOf(progress, 'iron-blade'));
    assert.equal(progress.inventory.slots.relic, 'gather');
  });
  check('圣器 / 碎片 / 发现记录完全等价', () => {
    assert.deepEqual(progress.relics, {
      owned: ['gather'], discovered: ['barrel'], fragments: { gather: 2, reach: 1 },
    });
  });
  check('扁平布尔与枚举全部进入 flags，顶层不再有旧字段', () => {
    assert.deepEqual(progress.flags, {
      foldSpecialty: 'seam', firstEncounterCleared: true, keeperCleared: false,
      chapterCleared: false, ironWedge: 'owned',
    });
    for (const legacyField of ['owned', 'discovered', 'fragments', 'equipped', 'chapterCleared',
      'firstEncounterCleared', 'keeperCleared', 'ironWedge', 'foldSpecialty']) {
      assert.equal(Object.prototype.hasOwnProperty.call(progress, legacyField), false, legacyField);
    }
    assert.deepEqual(Object.keys(progress).sort(), ['flags', 'inventory', 'relics', 'version']);
  });
  check('collected 拾取记录与 v1 一致（S1b 前暂存于 inventory）', () => {
    assert.deepEqual(progress.inventory.collected, ['camp-iron-blade', 'camp-healing-potions']);
  });
  check('迁移结果写入新 key，旧 key 原样保留作备份', () => {
    assert.ok(store[NEW_KEY], '新 key 应已写入');
    assert.equal(JSON.parse(store[NEW_KEY]).version, 2);
    assert.equal(store[OLD_KEY], JSON.stringify(v1));
  });
  check('再次 load 走 v2 分支，结果稳定（幂等）', () => {
    assert.deepEqual(plain(openGame(store).load()), progress);
  });
}

// ---------- 样本 3：后期满配存档（v1） ----------
console.log('样本 3 · 后期满配存档（v1）');
{
  const v1 = {
    owned: ['gather', 'reach'],
    discovered: ['barrel', 'window', 'fence'],
    fragments: { gather: 2, reach: 2 },
    inventory: {
      quantities: { 'training-blade': 1, 'iron-blade': 1, 'healing-potion': 9 },
      equippedWeapon: 'training-blade',
      collected: ['camp-iron-blade', 'camp-healing-potions'],
    },
    equipped: 'reach',
    chapterCleared: true,
    foldSpecialty: 'blade',
    firstEncounterCleared: true,
    keeperCleared: true,
    ironWedge: 'installed',
  };
  const store = { [OLD_KEY]: JSON.stringify(v1) };
  const progress = plain(openGame(store).load());

  check('9 瓶药展开为 9 个独立实例，总件数正确', () => {
    assert.deepEqual(counts(progress.inventory.items), {
      'training-blade': 1, 'iron-blade': 1, 'healing-potion': 9,
    });
    assert.equal(progress.inventory.items.length, 11);
    assert.equal(new Set(progress.inventory.items.map(item => item.uid)).size, 11);
  });
  check('装备位、圣器槽、圣器数据一致', () => {
    assert.equal(progress.inventory.slots.weapon, uidOf(progress, 'training-blade'));
    assert.equal(progress.inventory.slots.relic, 'reach');
    assert.deepEqual(progress.relics.owned, ['gather', 'reach']);
    assert.deepEqual(progress.relics.fragments, { gather: 2, reach: 2 });
    assert.deepEqual(progress.relics.discovered, ['barrel', 'window', 'fence']);
  });
  check('flags 值类型全部为 boolean | string | number', () => {
    assert.deepEqual(progress.flags, {
      foldSpecialty: 'blade', firstEncounterCleared: true, keeperCleared: true,
      chapterCleared: true, ironWedge: 'installed',
    });
    for (const value of Object.values(progress.flags)) {
      assert.ok(['boolean', 'string', 'number'].includes(typeof value));
    }
  });
}

// ---------- 样本 4：脏档（手改 / 旧版边界值） ----------
console.log('样本 4 · 脏档容错（手改 / 边界值）');
{
  const v1 = {
    owned: ['gather', 'gather', 'not-a-relic', 7],
    discovered: ['barrel', 'barrel', null],
    fragments: { gather: 99, reach: -3 },
    inventory: {
      quantities: { 'training-blade': 0, 'iron-blade': 5, 'healing-potion': '3', 'not-an-item': 9 },
      equippedWeapon: 'healing-potion',
      collected: ['a', 'a', 5],
    },
    equipped: 'reach',
    chapterCleared: 'yes',
    foldSpecialty: 'nope',
    firstEncounterCleared: 1,
    keeperCleared: true,
    ironWedge: 'lost',
  };
  const store = { [OLD_KEY]: JSON.stringify(v1) };
  const progress = plain(openGame(store).load());

  check('数量被 clamp 到 stack，非数字按 0，木剑强制补回 1', () => {
    assert.deepEqual(counts(progress.inventory.items), { 'training-blade': 1, 'iron-blade': 1 });
    assert.equal(progress.inventory.items.some(item => item.def === 'healing-potion'), false);
  });
  check('无效装备 / 无效圣器槽回落为合法值', () => {
    assert.equal(progress.inventory.slots.weapon, uidOf(progress, 'training-blade'));
    assert.equal(progress.inventory.slots.relic, null);
    assert.deepEqual(progress.relics.owned, ['gather']);
    assert.deepEqual(progress.relics.fragments, { gather: 2, reach: 0 });
    assert.deepEqual(progress.relics.discovered, ['barrel']);
  });
  check('非布尔 / 非法枚举回落默认值，非法值不进 flags', () => {
    assert.deepEqual(progress.flags, {
      foldSpecialty: 'blade', firstEncounterCleared: false, keeperCleared: true, chapterCleared: false,
    });
    assert.equal('ironWedge' in progress.flags, false);
  });
  check('collected 去重并过滤非字符串', () => {
    assert.deepEqual(progress.inventory.collected, ['a']);
  });
}

// ---------- v2 自身读写 & 物品操作 ----------
console.log('附加 · v2 存档读写与背包操作');
{
  const store = {};
  const api = openGame(store);
  const progress = plain(api.load());

  check('addItem 按 stack 上限发放实例，countItem 统计正确', () => {
    assert.equal(api.countItem(progress.inventory, 'healing-potion'), 1);
    assert.equal(api.addItem(progress.inventory, 'healing-potion', 20), 8);
    assert.equal(api.countItem(progress.inventory, 'healing-potion'), 9);
    assert.equal(api.addItem(progress.inventory, 'healing-potion', 1), 0);
  });
  check('removeItem 不能移除已装备武器；药水可正常消耗', () => {
    assert.equal(api.removeItem(progress.inventory, 'training-blade', 1), 0);
    assert.equal(api.countItem(progress.inventory, 'training-blade'), 1);
    assert.equal(api.removeItem(progress.inventory, 'healing-potion', 2), 2);
    assert.equal(api.countItem(progress.inventory, 'healing-potion'), 7);
  });
  check('v2 存档写入后再读，实例 uid、词缀数组、未知 flag 都保留', () => {
    progress.flags['story.seenEnding'] = 'true-flag';
    assert.equal(api.save(progress), true);
    const loaded = plain(openGame(store).load());
    assert.equal(loaded.inventory.items.length, progress.inventory.items.length);
    assert.deepEqual(loaded.inventory.slots, progress.inventory.slots);
    assert.equal(loaded.flags['story.seenEnding'], 'true-flag');
    assert.deepEqual(loaded.relics, progress.relics);
  });
  check('v2 槽位/uid 损坏时自动修复（重复 uid 重发、错槽回落）', () => {
    const broken = plain(progress);
    broken.inventory.items[1].uid = broken.inventory.items[0].uid;
    broken.inventory.slots.weapon = 'ghost';
    broken.inventory.slots.relic = 'not-owned';
    broken.inventory.items.push({ uid: 'x', def: 'not-an-item', affixes: 'oops' });
    const repaired = plain(openGame({ [NEW_KEY]: JSON.stringify(broken) }).load());
    const uids = repaired.inventory.items.map(item => item.uid);
    assert.equal(new Set(uids).size, uids.length);
    assert.equal(repaired.inventory.items.some(item => item.def === 'not-an-item'), false);
    assert.equal(repaired.inventory.slots.weapon, uidOf(repaired, 'training-blade'));
    assert.equal(repaired.inventory.slots.relic, null);
  });
}

console.log('\n全部通过：' + passed + ' 项断言组');
