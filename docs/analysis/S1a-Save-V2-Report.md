# S1a 执行记录：存档 v2（2026-12-16）

> 前置：阶段 0 已收尾（`Phase0-Tail-Report.md`）。本文记录阶段 1 第一刀 `S1a` 的落地结构、迁移规则与验证。
> PR：[#9](https://github.com/SiraisiTizuru/The-Fallen-Angel-and-the-Relics-of-Death/pull/9)，分支 `refactor/save-v2`（基于 `main`，6 文件 +501 / −89，其中新增测试 268 行）。

## 1. 为什么先动这一刀

存档是后续所有系统的地基：
- 现在的 `inventory.quantities{id:count}` 只能记数量，**装不下"两把铁剑词条不同"**——D1 掉落 / 词缀的硬阻塞；
- 存档版本写在 key 上（`...adventure.v1`），升版只能换 key，旧档归零；
- 5 个叙事/装备标志是顶层扁平字段，每加一个事件改三处（schema + load + save）。

## 2. v2 存档结构（与 `Design-Audit.md` 22.2 对齐）

```js
{
  version: 2,
  flags: { foldSpecialty:'blade', firstEncounterCleared:false, keeperCleared:false, chapterCleared:false },
  inventory: {
    items: [{ uid:'i1', def:'training-blade', affixes:[] }, ...], // 一件一行
    slots: { weapon:'i1', relic:'gather' },                      // 槽位 → 实例 uid / 圣器 id
    collected: ['camp-iron-blade']                               // 暂存，S1b 搬进 floors
  },
  relics: { owned:[], fragments:{gather:0,reach:0}, discovered:[] }
}
```

四条约束逐条对过：
1. `flags` 是开放键事件表（只收 `boolean | string | 有限数字`），四布尔 / 枚举全部收进去了；
2. `items` 一件一行，`uid` 由 `nextUid()` 递增发放（`i1…`），不由 `def` 推导；
3. `slots.weapon` 存实例 `uid`，不是 `def`；
4. `relics` 保留独立段，圣器不占物品实例。

细节：
- **存储 key** 改为 `relics-of-death.adventure`（不带版本号），版本写进数据；
- 读旧 key `relics-of-death.adventure.v1` → `migrateV1()` → 写新 key；**旧 key 保留不删**，当迁移备份；
- 加载时自动修复：重复 `uid` 重发、未知 `def` 丢弃、`affixes` 过滤非字符串并去重、`stack` 上限 clamp、`slots.weapon` 指向不合法时回落练习木剑、`slots.relic` 未拥有则 `null`；
- 新增三个背包操作：`countItem` / `addItem`（吃 `stack` 上限）/ `removeItem`（不删已装备武器）。

## 3. v1 → v2 字段映射

| v1 | v2 | 规则 |
|---|---|---|
| `inventory.quantities{id:n}` | `inventory.items[]` | 按数量展开为 n 个独立实例，`affixes: []` |
| `inventory.equippedWeapon` | `inventory.slots.weapon` | 指向对应实例 `uid`；非法 → 练习木剑 |
| `progress.equipped` | `inventory.slots.relic` | 必须在 `owned` 内，否则 `null` |
| `owned` / `fragments` / `discovered` | `relics.*` | 结构不变；`fragments` clamp 到 `fragmentsToUnlock` |
| `chapterCleared` / `firstEncounterCleared` / `keeperCleared` / `ironWedge` / `foldSpecialty` | `flags.*` | 布尔 / 枚举收口，非法值丢回默认 |
| `inventory.collected` | `inventory.collected`（暂留） | S1b 再迁 `floors[*].taken` |

## 4. 调用方适配

| 文件 | 改动 |
|---|---|
| `src/state/adventure-progress.js` | 核心重写：新 key、`version`、`migrateV1`、`normalize`、背包三操作 |
| `src/gameplay/adventure-combat.js` | 字段访问迁到 `flags.*` / `relicState.*` / `inventory.slots.relic`；装备写 `slots.weapon = uid`；治疗 / 拾取 / 补给走 `countItem/addItem/removeItem`；普攻攻击力取 `weaponDef()` |
| `src/ui/adventure-inventory.js` | 按 `def` 聚合展示实例数量；当前武器由 `slots.weapon` 反查 |
| `src/world/hollow-well-village-world.js`、`src/world/levels/well-depths.js` | 仅 `.discovered` → `.relics.discovered`；这两文件已被 PR #4（G1）删除，先合 #4 则 rebase 自动丢弃这两处 |

## 5. 验证

### 5.1 迁移对照测试（新增 `tools/tests/s1a-save-migration.test.cjs`）

`node tools/tests/s1a-save-migration.test.cjs` → **21 组断言全过**：

| 样本 | 结果 |
|---|---|
| 1 全新玩家（无档） | 默认木剑 ×1 + 药 ×1；空圣器；flags 默认；`uid` 唯一且 ≠ `def` |
| 2 常规中盘 v1 | 1/1/3 展开为 5 实例；武器槽 `iron-blade`；`gather`、碎片 2/1、`seam`、`ironWedge:'owned'` 全等；顶层仅剩 `version/flags/inventory/relics`；写新 key、旧 key 不变；再次 load 幂等 |
| 3 后期满配 v1 | 9 瓶药 = 9 个 uid 实例；双圣器 / 全记忆 / `chapterCleared` / `keeperCleared` / `installed` 等价；flags 值类型合规 |
| 4 脏档 | 数量 clamp、非法装备与圣器回落、非布尔与非法枚举归默认、`collected` 去重过滤 |
| 附加 | `addItem` 吃上限、`removeItem` 不动已装备武器、v2 写读保留未知 flag、重复 uid / 幽灵槽位自动修复 |

### 5.2 浏览器运行时（无头 Chrome，`http://127.0.0.1:8000/`）

预置样本 2 的 v1 存档到旧 key，强制 reload：

| 检查 | 结果 |
|---|---|
| 新 key 生成、`version: 2`、顶层键 `flags/inventory/relics/version` | 通过 |
| 实例数量 `training-blade:1, iron-blade:1, healing-potion:3`；槽位 `training-blade` / `gather` | 通过 |
| HUD 资源文本 | `余火 30 / 60 · 药剂 3` |
| 背包面板 | 练习木剑（已装备）、渡口铁剑、小瓶疗伤药 ×3 |
| 点渡口铁剑 → 装备 | 面板变 `当前武器 渡口铁剑 · 普攻伤害 20`；新 key `slots.weapon` 指向 `i2`（`iron-blade`） |
| 旧 key 保留 | 是，仍为 v1 `quantities` 结构 |
| 异常 / console error / 404 | 全部 0 |
| 地牢第 3 层 `?floor=3` | 0 异常 / 0 console error / 0 404 |

## 6. 不涉及与后续

- 不改玩法数值：初始木剑 / 药、掉落、圣器效果、专精行为与 v1 一致；
- `affixes` 已预留恒为 `[]`，词缀由 D1 接入；`quality` 未加；
- `collected` 暂留 `inventory`，S1b 迁 `floors[*].taken`；
- `run: { seed, floor }` 归 M3，本次未建；
- 背包 UI 仍按 `def` 聚合（当前武器 `stack:1`，同 `def` 至多一个实例）；D1 出现同 `def` 不同词缀后需改为按 `uid` 列格。

**下一刀**：`S2` 属性聚合层 `deriveStats()`——新增 `src/gameplay/derive-stats.js`，把 `items[weaponDef()].attack` 这类直接读表改成"数据表 → 聚合 → 战斗读生效值"，加一条词缀只改数据不改 `combat.js`。

---

本内容为设计草稿参考，正式落地前需经团队评审与合规审核。
