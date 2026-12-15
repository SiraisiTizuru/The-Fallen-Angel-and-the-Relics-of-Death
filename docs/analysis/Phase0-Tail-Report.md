# 阶段 0 收尾记录：T1 / S4 / S3（2026-12-15）

> 前置：`G1`（删死代码）已记录于 `G1-Cleanup-Report.md`。本文只记录阶段 0 剩余三项，均为 2026-12-15 同日完成，均基于上游 `main` 独立分支、独立 PR。

## 1. 总览

| 项 | PR | 分支 | 文件 | 增删 | 一句话 |
|---|---|---|---|---|---|
| **T1** 文案不一致 | #6 | `fix/copy-consistency` | `docs/gameplay/Combat-Design.md`、`data/gameplay/adventure-content.js` | +9 / −9 | 错技能名、少个 0、缺阶段限定，三类错一次清掉 |
| **S4** 图集 LRU | #7 | `perf/atlas-lru` | `src/world/adventure-world.js` | +15 / −3 | 8 页图集不再全进显存，上限 2 页 |
| **S3** UI 投影层 | #8 | `refactor/hud-projection` | `src/ui/adventure-hud.js` | +27 / −12 | HUD 字段不对就当场报错，不再静默 `undefined` |

三项均**不改玩法、数值、接口**；无相互依赖，可各自单独合入。

---

## 2. T1 · 三处文案不一致

| # | 位置 | 改前 | 改后 | 依据（实测） |
|---|---|---|---|---|
| 1 | `Combat-Design.md`（7 处） | 「折界」当技能名用：打出折界、检验折界、学会折界前/后、折界技能起手、一次折界、折界预演 | 折锋或合缝 / `Q` 的两套专精 / 专精解锁前 / 折锋与合缝 / 折锋 / 技能预演 | 技能表与 `adventure-combat.js` 中可施放的只有 `折锋`、`合缝`；「折界」仅作为能力体系总称出现在 `Heyun-Skills.md:3`，未在此次范围 |
| 2 | `adventure-content.js` 余烬扣环 | 返还本次消耗的 **2 点**余火 | 返还本次消耗的 **20 点**余火 | `adventure-combat.js:350`：`sweep` 消耗 20，命中 ≥3 返 20。原文案少写一个 0 |
| 3 | `adventure-content.js` 裂钟碎片 | 横扫变为穿过敌人的远斩…… | **专精解锁前，**横扫变为穿过敌人的远斩…… | `foldUnlocked()` 未成立时显示此文案，此时远斩是当前真实行为；补阶段限定，与 `Combat-Design.md`「圣器与专精」一节的阶段划分对齐 |

**验证**

- `grep -c 折界 docs/gameplay/Combat-Design.md` → `0`
- `node --check data/gameplay/adventure-content.js` → 通过
- 只改字符串常量与 Markdown 文本，无运行时回归必要

**口径说明**：`Combat-Design.md` 的「合缝返 15 / 折锋返 10」是对的——实现里 `seam && hits >= 3 → 15`、`blade && (backHits || hits >= 2) → 10`。错的只有代码里给「专精未解锁」阶段用的那句旧描述。

---

## 3. S4 · 角色 64 向图集 LRU

**问题**：`heyunAtlasPages` 原为只进不出的数组。8 页图集每页 1674×2400，RGBA 约 16 MB/页，原地转一圈 = **8 页全常驻 ≈ 128 MB 显存**，手机端直接见阎王。

**改动**（`src/world/adventure-world.js`）

- `heyunAtlasPages`：数组 → `Map`，命中时把该页挪到队尾（LRU）。
- `HEYUN_ATLAS_PAGE_LIMIT = 2`：`while (size >= 2)` 淘汰最久未用页并 `.dispose()`。
- 异步 `ImageLoader` 回调加一行在册校验 `heyunAtlasPages.get(page) !== texture` 即丢弃，防止快速旋转时图片晚到写进已淘汰纹理。
- 同文件 `loadDaggerPage()` 原本就是同样写法（上限 8），本次把主图集补齐到同一标准。

**验证**（`http://127.0.0.1:8000/`，无头 Chrome，`setHeroFacing` 每 15° 走完整圈、每步等 2 帧）

| 时刻 | `heyunAtlasPages.size` | 缓存键 |
|---|---|---|
| 初始 | 1 | `[0]` |
| 转完一整圈 | **2** | `[6, 7]` |
| 再转回 200° | 2 | `[5, 4]` |

异常 0、console error 0；转圈后截图角色贴图正常（`.workbuddy/artifacts/2026-12-15/10-after-lru-spin.png`）。

**上限取 2 的理由**：一页管 8 个方向 = 45° 视角，2 页覆盖 90°；来回抖动跨页时两张都在、不重下；整圈时每页只按需加载一次。

---

## 4. S3 · HUD 只读投影层

**问题**：`adventure-hud.js` 的 `update()` 直接读 `hero.hp / hero.maxHp / hero.x / hero.y`。字段一旦改名或某帧未初始化，DOM 只会静默显示 `undefined` / 血条悄悄不动，排查靠猜。

**改动**（`src/ui/adventure-hud.js`）

- 新增顶层 `toHudModel(hero)`：只取 `hp` / `maxHp` / `x` / `y`，逐个 `Number.isFinite` 校验，失败抛
  `TypeError: HUD 读取 hero.hp 失败：期望有限数字，实际为 undefined`
- `update()` 改用 `model = toHudModel(hero)`；血条、文字、营地小地图均消费 `model`。
- 营地小地图绘制闭包 `drawCamp()` → `drawCamp({ x, y })`，不再自己摸 `hero`。

**验证**

| 检查 | 结果 |
|---|---|
| 页面加载异常 | 0 |
| 血条 / 文本 | `max=100`、`value=100`、`100 / 100` |
| `toHudModel(window.__hero)` | `{"hp":100,"maxHp":100,"x":62,"y":49}` |
| 缺 `y` | 抛 `TypeError: HUD 读取 hero.y 失败：期望有限数字，实际为 undefined` |
| `hp:'oops'` | 抛 `TypeError: HUD 读取 hero.hp 失败：期望有限数字，实际为 oops` |
| 小地图开 / 关 | `open:true` → `closed:true`，异常 0 |

---

## 5. 阶段 0 账面

| 项 | 状态 | 位置 |
|---|---|---|
| G1 删死代码 | 已执行（PR #4） | `G1-Cleanup-Report.md` |
| T1 文案 | 已执行（PR #6） | 本文 §2 |
| S4 图集 LRU | 已执行（PR #7） | 本文 §3 |
| S3 HUD 投影 | 已执行（PR #8） | 本文 §4 |

**阶段 0 验收口径复核**：删前后截图一致（G1 报告）；文案 `grep 折界 = 0`；`0 console error`；原地转一圈常驻页数 ≤ 2；改 `hero` 字段 UI 立刻报错。四项全过。

**下一阶段（阶段 1 · 地基）第一刀**：`S1a` 存档实例化（背包从 `quantities{id:count}` 改成带实例 id 的结构 + `version` + 迁移），随后 `S2` 属性聚合层；同时把三个阻塞问题（40 层定位 / 种子意图 / 烛九阴来源）发给对应负责人。详见 `Remediation-Plan.md` 阶段 1 与 `Action-Plan.md` 第 4 节。

---

本内容为设计草稿参考，正式落地前需经团队评审与合规审核。
