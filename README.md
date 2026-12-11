# The Fallen Angel and the Relics of Death

《堕落天使与死亡圣器》的项目工作目录。网页游戏默认进入第一章「灰烬渡口」，使用从《天泪纪元》导入的 HD‑2D 运行框架。

## 目录

| 路径 | 内容 |
| --- | --- |
| `index.html` | 统一入口，由 `src/main.js` 加载灰烬渡口、地牢或技能预览 |
| `maps/`、`tools/*.html` | 地图直达页、技能预演和角色、怪物素材预览页 |
| `src/world/`、`src/world/levels/` | 地图运行、场景构建、碰撞和寻路 |
| `src/rendering/`、`src/input/` | 静态模型合批、遮挡淡出和输入控制 |
| `src/gameplay/`、`src/state/` | 战斗逻辑和本地进度 |
| `src/ui/`、`styles/ui/` | 游戏界面与样式 |
| `src/tools/`、`styles/tools/` | 技能预览脚本和样式 |
| `src/vendor/` | 第三方渲染库 |
| `assets/` | 游戏和预览读取的图集、模型、场景美术、音频和字体 |
| [art-source/characters/](art-source/characters/) | 鹤允匕首关键帧、星衡原稿与试验图集、其他角色候选图 |
| [art-source/monsters/](art-source/monsters/) | 40 种怪物按编号分别保存的原画、分视图和素材 |
| `data/levels/`、`data/gameplay/`、`data/routes.json` | 关卡布局、游戏内容与页面路由 |
| [docs/](docs/) | 按关卡、玩法、美术、剧情和参考资料分类。村庄概念图、平面图及怪物设计稿按用途归档 |
| [tools/asset-build/](tools/asset-build/)、[tools/android/](tools/android/) | 素材烘焙脚本、安卓构建源码和移动端测试脚本 |
| `build/android/`、`build/cache/` | 安装包、构建暂存、测试截图、测试浏览器资料和 Python 缓存 |
| `archive/legacy-code/`、`archive/unused-art/` | 停用的代码与封存的美术素材 |

## 本地启动

在仓库根目录运行：

```bash
python3 -m http.server 8000
```

打开 <http://localhost:8000/> 即可进入「灰烬渡口」。按住 `W` 朝光标移动，左键点击地面自动寻路，点击敌人靠近后普攻。触屏可直接点地面或敌人。`J` 普攻，`Q` 横扫或使用已选专精，`空格` 留隙与返程，`F` 错位，`G` 封界，`R` 喝药，`B` 打开背包，`I` 在安全区域设置圣器和专精，`E` 拾取或交互。`M` 开关路线图，`H` 显示受击圈。

渡口营地起点附近可拾取渡口铁剑和两瓶小瓶疗伤药。打开背包，点物品格可查看效果、使用药水或装备武器。木剑普攻伤害 15，铁剑为 20。小瓶疗伤药每瓶最多回复 44 点生命，和快捷键 `R` 共用数量。背包和所装备的武器随本地进度保存。

走到暮钟墓堂深处的墓窖入口，按 E 进入地牢第一层。地表没有敌人。每层按 E 使用楼梯，按 M 查看路线和刷怪点。40 种怪物的立体模型分布在地牢各层，按行进方向转身并播放四帧步态。第四十层抵达烛九阴的封印并与竹阳交互。调试时可用 `index.html?floor=1` 至 `index.html?floor=40` 直达。寒井村目前从游戏路线隐藏。详见 [灰烬渡口关卡说明](docs/levels/Ash-Crossing.md)和[怪物图鉴](docs/art/Monster-Design.md)。

直接测试用 `index.html?floor=2&practice=1&hitboxes=1`，练习模式提供五招、两种专精和圣器，记录仅用于当前页面。第 3 层可练无声钟骸，第 4 层可练投矛与错位。[64 向战斗图集](tools/heyun-combat-atlas.html)支持按动作、方向和帧浏览并下载图集。[技能预演](tools/heyun-ability-preview.html)可逐帧看五招的场景演示。

## 安卓构建与测试

运行 `pwsh -File tools/android/build.ps1` 构建安卓包。历史包和新构建都在 `build/android/releases/`，构建暂存放在 `build/android/staging/`。运行 `node tools/android/mobile-smoke.cjs` 检查移动端，截图和测试浏览器资料分别归入 `build/android/test-results/screenshots/` 和 `build/android/test-results/browser-profiles/`。

## 在线试玩与来源

- [上游在线试玩](https://sandmanklepfer-crypto.github.io/0.5B-AGI-Lab/boy/)
- [上游源码目录](https://github.com/sandmanklepfer-crypto/0.5B-AGI-Lab/tree/gh-pages/boy)
- 导入版本及精简记录见 [上游导入记录](docs/references/UPSTREAM.md)。

## 授权

代码与素材的授权范围分别见 [LICENSE](LICENSE) 和 [ASSET_LICENSES.md](ASSET_LICENSES.md)。目前未确认的第三方文件不能视作已获得再发布许可。
