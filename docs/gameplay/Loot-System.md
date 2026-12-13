# 掉落与词缀系统（首版设计）

首版只服务地牢前 5 层。目标不是做出暗黑 2，是让「打完一层有期待」这一件事成立。

## 一、这一版要解决什么

现在的循环：

```
进层 → 打三组怪 → 下楼
```

缺的是中间那一步，以及打完之后的收获：

```
进层 → 打三组怪 → 掉落 → 变强 → 下一层更难但也更值 → 回营地换装重跑
```

三个具体缺口，按修复顺序排列：

1. 击杀没有掉落，收益全靠剧情固定点
2. 装备只有武器一槽，且是硬编码三件，没有比较空间
3. 存档按 id 计数（`quantities`），装不下「同一把剑的不同词条」

第 3 条是地基。不先改它，前面两条做完也存不下来。

## 二、先改存档结构

现有 `src/state/adventure-progress.js`：

```js
quantities[id] = count;          // 按 id 堆叠
equippedWeapon = 'iron-blade';   // 只存 id
```

词缀装备是唯一实例，两把「铁剑」可能完全不同，不能用 id 计数。需要改成：

```js
inventory = {
  items: [
    { uid: 'it-0007', base: 'iron-blade', ilvl: 3,
      affixes: ['ember-a4', 'swift-b1'], roll: { attack: 21, speed: 0.11 } },
  ],
  equipped: { weapon: 'it-0007', armor: null, amulet: null, ring1: null, ring2: null },
};
```

要点：

- `uid` 单调递增，存在存档里，用于装备引用和去重
- `roll` 保存实际数值，**不要每次读档重新计算**，否则改一次词缀表所有存档的装备都变样
- 药水这类可堆叠物仍走 `quantities`，两套并存
- 存档 key 从 `relics-of-death.adventure.v1` 升到 `v2`，写一个单向迁移：旧存档的 `equippedWeapon` 转成一件无词缀装备实例

迁移代码不超过 30 行，但必须在做掉落之前完成。

## 三、三张表

### 3.1 基底

`slot` 决定占位，`attack` / `armor` 是未加成的基础值。

| id | 名称 | slot | 基础值 |
|---|---|---|---|
| training-blade | 练习木剑 | weapon | attack 15 |
| iron-blade | 渡口铁剑 | weapon | attack 20 |
| ash-cleaver | 灰烬劈刀 | weapon | attack 26 |
| bone-warden-mail | 骨卫轻甲 | armor | armor 6 |
| moor-cloak | 荒滩斗篷 | armor | armor 4 |
| ember-band | 余烬指环 | ring | — |
| bell-shard-amulet | 裂钟护符 | amulet | — |

首版 7 个基底，覆盖 5 个槽位。玩家第一次通关 5 层大约能见全。

### 3.2 词缀

分为前缀（纯数值）与后缀（改变行为）。**后缀是这一个系统里唯一有设计价值的部分**，优先做。

| id | 类型 | 名称 | 可挂槽位 | lvl | 效果 |
|---|---|---|---|---|---|
| ember | 前缀 | 余烬的 | weapon, ring | 1 | 近战伤害 +4～8 |
| vigor | 前缀 | 坚韧的 | armor, amulet | 1 | 生命上限 +8～15 |
| ward | 前缀 | 守御的 | armor | 2 | 受到伤害 -3%～6% |
| reach | 前缀 | 远及的 | weapon | 3 | 攻击距离 +8%～15% |
| pierce | 后缀 | 贯穿的 | weapon | 2 | 横扫改为贯通的远斩（取代现有圣器 `reach`） |
| gather | 后缀 | 聚敛的 | ring, amulet | 2 | 横扫命中 ≥3 目标返还余火（取代现有圣器 `gather`） |
| leech | 后缀 | 汲取的 | weapon, ring | 3 | 普攻命中回复 1～2 生命 |
| swift | 后缀 | 疾行的 | armor, ring | 1 | 移动速度 +6%～10% |
| echo | 后缀 | 回声的 | weapon | 4 | 普攻命中后 0.25 秒内再次命中额外造成 6 伤害 |
| thorns | 后缀 | 反刺的 | armor | 3 | 近身受击反弹 4 伤害 |
| greed | 后缀 | 贪求的 | ring, amulet | 1 | 碎片掉落上限 +1 |
| stillness | 后缀 | 静默的 | amulet | 5 | 站立不动 1 秒后下一次攻击 +30% 伤害 |

互斥组：`pierce` / `gather` 互斥（都在改造横扫），同一件装备不能同时出现。

现有两个圣器直接迁成 `pierce` 与 `gather` 两条后缀，机制代码不用重写——`adventure-combat.js:233` 里那段 `progress.equipped === 'reach'` 的逻辑原样搬进词缀判定即可。这一步能反过来证明系统设计是对的。

### 3.3 掉落组

每层一张表，按层数决定品质概率与可选词缀池：

| 层 | 普通 | 魔法 | 稀有 | 词缀池上限 lvl |
|---|---|---|---|---|
| 1 | 80% | 18% | 2% | 2 |
| 2 | 72% | 24% | 4% | 3 |
| 3 | 64% | 30% | 6% | 4 |
| 4 | 55% | 36% | 9% | 5 |
| 5 | 45% | 40% | 15% | 5 |

品质决定词缀条数：普通 0 条，魔法 1～2 条，稀有 3 条。

掉落触发：

- 普通怪：3% 概率，且每层最多触发 2 次（防刷）
- 每层的精英组：必掉 1 件，ilvl = 当前层 + 1
- 首领（第 5 层）：必掉 2 件 + 1 个固定圣器碎片

一次 5 层约产出 8～12 件，其中 1～2 件可用。密度对齐暗黑 2 早期一次 run。

## 四、属性聚合层（关键）

战斗代码现在直接读物品：

```js
// adventure-combat.js:340
const normal = { basic: items[inventory.equippedWeapon].attack, ... }[name];
```

加词缀后必须改成「先聚合，再读」：

```js
function deriveStats(equipped, inventory) {
  const s = {
    attack: 0, attackMul: 1, rangeMul: 1, maxHp: 100,
    moveSpeed: 1, damageReduce: 0, onHitHeal: 0,
    sweepPierce: false, sweepGather: false, thorns: 0, greed: 0,
  };
  for (const uid of Object.values(equipped)) {
    const it = inventory.items.find(i => i.uid === uid);
    if (!it) continue;
    const base = BASES[it.base];
    s.attack += base.attack || 0;
    for (const aid of it.affixes) AFFIX_BY_ID[aid].apply(s, it.roll);
  }
  return s;
}
```

战斗、UI、移动全部只读这份 `stats`，不再碰 `items`。这样以后加词缀**不用改战斗代码**，只需要在表里加一行。这是整个改动里回报最高的部分：把「加内容要改逻辑」变成「加内容只加数据」。

`stats` 在装备变化时重算一次并缓存，不要每帧算。

## 五、与现有代码的接点

| 文件 | 改动 |
|---|---|
| `data/gameplay/adventure-content.js` | 从 36 行扩到约 200 行：BASES / AFFIXES / DROP_TABLES |
| `src/state/adventure-progress.js` | 存档结构 v2 + 迁移 + uid 生成 |
| `src/gameplay/adventure-combat.js:340` | 伤害改读 `deriveStats()` |
| `src/gameplay/adventure-combat.js:233` | 范围判定改读 `stats.rangeMul` / `sweepPierce` |
| `src/gameplay/adventure-combat.js:123` | `addDrop()` 扩展为可接收随机生成的物品实例 |
| `src/ui/adventure-inventory.js` | 背包从「物品格」改为「装备列表 + 属性对比」 |
| `data/levels/ash-dungeon.js` | 每层追加 `dropTable` 字段，前 5 层填写，其余留空 |

`src/ui/adventure-inventory.js` 只有 96 行，但装备对比（悬停显示「+6 攻击 / -2 生命」）是这个系统的一半价值，别省。

## 六、验收

1. 连打前 5 层，稳定获得 8 件以上装备，其中至少 1 件能明显改变打法（带 `pierce` 或 `gather`）
2. 同一件基底的两件装备，词缀不同，伤害与手感可区分
3. 存档刷新后，装备实例的 `uid` 与 `roll` 全部保留，洗不出新数值
4. 换上 `pierce` 武器后，横扫确实变远斩；卸下恢复扇形
5. 旧存档（v1）能无损迁移，原有铁剑和圣器仍在

## 七、明确不做

首版不做：套装、暗金、镶孔、符文之语、商人、金币经济、装备耐久、属性需求。

这些在暗黑 2 里都成立，但都建立在「掉落本身好玩」之上。掉落不好玩，加再多系统也只是给空房间挂吊灯。
