# G1 死代码清理 · 前后对比记录

- **日期**：2026-12-15
- **分支**：`chore/remove-dead-code`（基于 `main` @ `f642c0b`）
- **提交**：`1519ad3`（第一批，−1905 行）+ `5a91466`（第二批，−1253 行）
- **累计规模**：12 个文件，**+28 / −3158**
- **截图产物**：`.workbuddy/artifacts/2026-12-15/`（本地，未入库）
- **上游 PR**：#4

---

## 1. 第一批 `1519ad3`：寒井村 + 屋台街（−1905 行）

| 文件 | 增删 | 内容 |
|---|---:|---|
| `src/world/levels/hollow-well-village.js` | −837 | 寒井村关卡（无入口） |
| `src/world/hollow-well-village-world.js` | −357 | 寒井村场景 |
| `data/levels/hollow-well-village.js` | −213 | 寒井村数据 |
| `src/world/levels/well-depths.js` | −75 | 井下空腔 |
| `styles/ui/hollow-well-village.css` | −43 | 该场景样式（此前**每个玩家都在加载**） |
| `index.html` | −58 | 第 10 行 CSS `<link>` + `scene-hollow-well-village` 模板 56 行 |
| `src/world/adventure-world.js` | −296 | 祭典/花火 189 + `updateFireworks` 23 + 屋台街 73 + 幌子/烟 9 + 循环调用 2 |
| `src/gameplay/adventure-combat.js` | +8 / −14 | 8 处 `well-depths` 判定改为非 well 分支 |
| `src/main.js` | −9 | 寒井村路由重定向块（已无对象可指） |
| `src/ui/ash-crossing-hud.js` | +1 / −1 | `layout.floor \|\| layout.id === 'well-depths'` → `layout.floor` |
| `styles/ui/adventure-hud.css` | +2 / −2 | `:is([data-map='ash-crossing'], [data-map='hollow-well-village'])` → `[data-map='ash-crossing']` |

**修正**：第一批提交说明把 `if (false && reflRT)` 反射 pass 列为已删除项，但该块实际仍留在 `src/world/adventure-world.js`（原 1206–1215 行）。已在第二批 `5a91466` 中真正删除，并把只被它和已删地面着色器使用的 `cubeRT` / `reflCam` / `reflRT` / `GROUND_UNI` 一并清掉。

---

## 2. 第二批 `5a91466`：tile-world 与旧瓦片地图残留（−1253 行）

| 文件 | 增删 | 内容 |
|---|---:|---|
| `src/world/tile-world.js` | −659（删除） | 旧「学院」瓦片地图引擎：瓦片绘制、地图、交互、屋顶淡出；游戏内已无入口 |
| `src/main.js` | −1 | 不再加载 `tile-world.js` |
| `src/world/adventure-world.js` | +17 / −593 | 见下 |

`adventure-world.js` 内改动（1303 → 727 行）：

- 顶部常量：`TileWorld.*` → 字面量（`TW=64, TH=32, MW=72, MH=72`），`EMPTY_MAP = true`
- `bakeGI`：删除旧地图发光体（`T.LAMP` / `T.FOUNTAIN` / `T.ALTAR` / `T.CAULDRON`、`BUILDINGS`、`__STREET` 暖光）的收集与遮挡烘焙循环，改为直接返回 1×1 全黑贴图（与移除前 `em=[]` 的烘焙结果逐像素等价）
- 删除仅服务旧瓦片地图的整块函数：`injectGround`（含地面着色器 `uRefl` / `uEnv` 注入）、`injectGI`（7 处调用全在 `buildBuildings` 里）、`buildGround`、`buildWater`（`WATER_CELLS` 恒为空 → 从未建出水面）、精灵表与公告板（`SPR_MAP` / `SPR_H` / `sprTex` / `propMat` / `addBillboard` / `decodeMesh`）、`placeTrees`、`buildProps`、`buildBuildings`、`buildLightPools`（`EMPTY_MAP` 直接 return）、`buildStreets`（`BUILDINGS` 为空直接 return）
- 主循环：删除建筑屋顶淡出、自动门（`window.__DOORS`）、`CubeCamera` 低频更新（`!EMPTY_MAP` 分支）、停用的 `if (false && reflRT)` 反射 pass
- `tryMove`：删除无 `ASH_MAP` 时的 `TileWorld.isSolid` 分支（当前唯一地图为 ash-crossing，该分支从未执行）
- 连带移除只被上述代码读取的全局：`GROUND_UNI`、`reflRT`、`reflCam`、`groundMeshes`、`waterMesh`、`cubeRT`、`cubeCam`、`window.__DOORS`、`window.__STREET`、`window.__cubeT`、`window.__realTrees`
- 明确保留：`MW` / `MH`（=72）仍被 `adventure-hud.js:35` 营地小地图网格（`world.MW` / `world.MH`）与输入层 `mapWidth` / `mapHeight` 读取；`TW` 仍用于相机缩放与 `window.__OCTO.TW` 导出

---

## 3. 刻意未删

| 留着的东西 | 原因 |
|---|---|
| `window.__` 调试/通信全局（`__OCTO` / `__LPOOL` / `__ULTRA` / `__hero` 等） | `__OCTO` 是当前唯一的模块间通信入口（`main.js:75` 取 `window.__OCTO` 后挂 HUD 与战斗），删之前必须先做显式注入，对应 S3 / G2 |
| `.workbuddy/artifacts/2026-12-15/*.before-g1b.js` | 本地备份，`docs/analysis/` 与 `.workbuddy/` 均未入库 |

---

## 4. 验证结果

### 静态检查

| 项 | 结果 |
|---|---|
| `node --check`（`main.js`、`adventure-world.js`） | 通过 |
| `grep tile-world / TileWorld`（`src` / `data` / `styles` / `index.html`） | 代码引用 0 处（仅剩 2 行注释说明） |
| 已删符号残留（`at(` / `T.` / `HEIGHT` / `BUILDINGS` / `WATER_CELLS` / `GROUND_UNI` / `reflRT` / `cubeRT` …） | **0**（`at(` 仅剩 `Array.prototype.at(-1)` 一处） |

### 运行时（本地 `http://127.0.0.1:8000`）

| 场景 | 标题 | HTTP≥400 | 加载失败 | 异常 | console error |
|---|---|---:|---:|---:|---:|
| 地表 `/` | 灰烬渡口 · 堕落天使与死亡圣器 | 0 | 0 | 0 | 0 |
| 地牢 `/?floor=3` | 第 3 层 · 避雨间 · 堕落天使与死亡圣器 | 0 | 0 | 0 | 0 |
| 地牢 `/?floor=1` | 第 1 层 · 祭坛背后 · 堕落天使与死亡圣器 | 0 | 0 | 0 | 0 |

（第二批额外验证了 `/?map=hollow-well-village` 旧链接：不再重定向，正常进入灰烬渡口，0 报错。）

### 截图对比（基线 = 第一批结束后的 `1519ad3` 画面）

| 场景 | 改前 | 改后 | 判定 |
|---|---|---|---|
| 地牢第 3 层 | 215,903 B | 215,903 B | **MD5 完全一致**（`847b80cb…`，逐字节相同） |
| 地表营地 | 1,164,555 B | 1,164,670 B | PSNR 52.12 dB / SSIM 0.999754；差异图仅角色旁火星粒子 + 两枚圆环标记（逐帧动画相位） |

- 截图清单：
  - 第一批：`01-before-camp.png` / `02-after-camp.png` / `03-before-floor3.png` / `04-after-floor3.png` / `05-diff-camp-x30.png`
  - 第二批：`06-g1b-after-camp.png` / `07-g1b-after-floor3.png` / `08-g1b-diff-camp-x30.png` / `09-g1b-after-floor1.png`
  - 改动前源码备份：`adventure-world.before-g1b.js` / `main.before-g1b.js` / `tile-world.before-g1b.js`

---

## 5. 复现方法

```bash
# 1. 本地服务
python -m http.server 8000 --bind 127.0.0.1

# 2. 无头 Chrome 开调试端口
chrome --headless=new --remote-debugging-port=9222 --disable-gpu --window-size=1280,800 about:blank

# 3. 截图（脚本在 D:/tmp/shot.mjs，CDP 抓取，等待 14s）
node D:/tmp/shot.mjs "http://127.0.0.1:8000/" "D:/tmp/g1b-camp.png" 14000
node D:/tmp/shot.mjs "http://127.0.0.1:8000/?floor=3" "D:/tmp/g1b-floor3.png" 14000

# 4. 对比
ffmpeg -i before.png -i after.png -lavfi psnr -f null -
ffmpeg -i before.png -i after.png -lavfi ssim -f null -
md5sum before.png after.png
```

---

## 6. 结论

- **安全**：两批合计 −3158 行（12 文件），运行时 0 报错、0 资源失败；地牢画面与改前逐字节一致，地表差异仅为逐帧动画相位。
- **修正**：第一批清单误标已删的 `if (false && reflRT)` 反射块，已在第二批补齐，并连根清掉了它的依赖链（`cubeRT` / `reflRT` / `reflCam` / `GROUND_UNI`）。
- **下一刀**：阶段 0 其余三项（`T1` PR #6、`S4` PR #7、`S3` PR #8）已于 2026-12-15 收尾，记录见 `docs/analysis/Phase0-Tail-Report.md`。

本内容为设计草稿参考，正式落地前需经团队评审与合规审核。
