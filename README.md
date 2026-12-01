# The Fallen Angel and the Relics of Death

《堕落天使与死亡圣器》的项目工作目录。网页游戏默认进入第一章「灰烬渡口」，使用从《天泪纪元》导入的 HD‑2D 运行框架。

## 目录

| 路径 | 内容 |
| --- | --- |
| `index.html` | 网页游戏入口 |
| `src/` | 游戏脚本；`src/pages/` 是从页面内提取的脚本，`src/vendor/` 是第三方库 |
| `styles/` | 页面样式，主页面使用 `styles/main.css` |
| `assets/art/` | 角色、地图、图标、贴图和 3D 模型 |
| `assets/audio/` | 音频 |
| `assets/fonts/` | 字体 |
| `data/` | 游戏读取的 JSON 配置 |
| `docs/` | 剧情与导入来源 |

## 本地启动

在仓库根目录运行：

```bash
python3 -m http.server 8000
```

打开 <http://localhost:8000/> 即可进入「灰烬渡口」。桌面端用鼠标指定朝向，按住 W 或 ↑ 朝该方向前进，也可以用 WASD 或方向键移动。触屏用左下角摇杆。关卡坐标、碰撞箱和接入方法见 [灰烬渡口关卡说明](docs/Ash-Crossing.md)。

## 在线试玩与来源

- [上游在线试玩](https://sandmanklepfer-crypto.github.io/0.5B-AGI-Lab/boy/)
- [上游源码目录](https://github.com/sandmanklepfer-crypto/0.5B-AGI-Lab/tree/gh-pages/boy)
- 导入版本及精简记录见 [docs/UPSTREAM.md](docs/UPSTREAM.md)。

## 授权

代码与素材的授权范围分别见 [LICENSE](LICENSE) 和 [ASSET_LICENSES.md](ASSET_LICENSES.md)。目前未确认的第三方文件不能视作已获得再发布许可。
