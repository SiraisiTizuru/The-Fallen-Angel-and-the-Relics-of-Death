# The Fallen Angel and the Relics of Death

《堕落天使与死亡圣器》的项目工作目录。网页游戏默认进入第一章「灰烬渡口」，使用从《天泪纪元》导入的 HD‑2D 运行框架。

## 目录

| 路径 | 内容 |
| --- | --- |
| `index.html` | 统一入口，由 `src/main.js` 加载灰烬渡口、地牢或技能预览 |
| `maps/`、`tools/` | 地图直达页和技能预览页，均跳转到主程序的对应场景 |
| `src/world/`、`src/world/levels/` | 地图运行、场景构建、碰撞和寻路 |
| `src/rendering/`、`src/input/` | 静态模型合批、遮挡淡出和输入控制 |
| `src/gameplay/`、`src/state/` | 战斗逻辑和本地进度 |
| `src/ui/`、`styles/ui/` | 游戏界面与样式 |
| `src/tools/`、`styles/tools/` | 技能预览脚本和样式 |
| `src/vendor/` | 第三方渲染库 |
| `assets/` | 美术、音频和字体 |
| `data/levels/`、`data/gameplay/`、`data/routes.json` | 关卡布局、游戏内容与页面路由 |
| `docs/` | 剧情、游戏设计与导入来源 |
| `archive/legacy-code/`、`archive/unused-art/` | 停用的代码与封存的美术素材 |

## 本地启动

在仓库根目录运行：

```bash
python3 -m http.server 8000
```

打开 <http://localhost:8000/> 即可进入「灰烬渡口」。点击地面移动，点击敌人靠近后普攻。WASD、方向键和触屏摇杆也可移动。J 普攻，Q 使用技能，R 喝药，I 打开圣器面板，E 拾取或交互。M 开关路线图。

走到断钟礼拜堂最里面的门，按 E 进入地牢第一层。地表没有敌人。每层按 E 使用楼梯，按 M 查看路线和刷怪点。第四十层抵达烛九阴的封印并与竹阳交互。调试时可用 `index.html?floor=1` 至 `index.html?floor=40` 直达。寒井村目前从游戏路线隐藏。详见 [灰烬渡口关卡说明](docs/Ash-Crossing.md)。

## 在线试玩与来源

- [上游在线试玩](https://sandmanklepfer-crypto.github.io/0.5B-AGI-Lab/boy/)
- [上游源码目录](https://github.com/sandmanklepfer-crypto/0.5B-AGI-Lab/tree/gh-pages/boy)
- 导入版本及精简记录见 [docs/UPSTREAM.md](docs/UPSTREAM.md)。

## 授权

代码与素材的授权范围分别见 [LICENSE](LICENSE) 和 [ASSET_LICENSES.md](ASSET_LICENSES.md)。目前未确认的第三方文件不能视作已获得再发布许可。
