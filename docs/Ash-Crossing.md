# 第一章 · 灰烬渡口

从有篝火和补给帐篷的渡口营地出发，沿泥路进入雾泥荒地。火把、断墙和翻倒的运货车标记主路。沉碑园的小路接回主路，断钟礼拜堂的钟楼是远处地标。穿过礼拜堂门拱和北门，即可抵达本图终点墓窖入口。

游戏首页 `index.html` 直接加载本关卡。鼠标指定朝向，按住 `W` 或 `↑` 朝该方向前进。纯键盘可用 WASD 或方向键，触屏可用左下角摇杆。`M` 开关路线图，`C` 切换斜俯视和透视视角。墓窖入口当前会显示抵达提示。荒地、墓园和礼拜堂各预留了一个遭遇生成点。

## 地图接入

按顺序加载 `data/ash-crossing.js` 和 `src/ash-crossing.js`。两者通过 `window.AshCrossing` 提供布局、碰撞和 Three.js 场景接口。场景几何使用项目的 Three.js r128，可先加载 `src/bake.js` 合并静态模型。围墙、帐篷、泥路和道具的坐标可以直接在布局文件里调整。

| 接口 | 含义 |
| --- | --- |
| `layout.spawn`、`layout.exit`、`layout.encounterAnchors` | 出生点、出口触发区、遭遇生成点 |
| `layout.bounds` | 地图可通行边界 |
| `colliders` | 可直接传入碰撞系统的 `{ id, box }` 数组。`box` 的顺序为 `[minX, minY, minZ, maxX, maxY, maxZ]`。以项目的世界单位计，Y 轴向上，地面在 X/Z 平面 |
| `isBlocked(x, z, radius)` | 检测角色圆形脚底和碰撞箱。默认半径为 `0.32` 世界单位 |
| `move(x, z, dx, dz, radius)` | 分步处理位移与沿墙滑动，返回 `{ x, z }` |
| `create(THREE, scene)` | 把地图加入场景，返回 `{ group, update }`。把 `group` 从场景移除即可从画面卸载地图 |

在每帧镜头定位后调用 `update(dt, camera, x, z, heroHeight, seconds)`。`dt` 和 `seconds` 以秒计。系统从镜头向角色的腿部、躯干和头部采样，遮挡的帐篷、墙段、门拱或屋顶会淡出，视线恢复后淡入。门洞、礼拜堂内部和北门均可通行，墙体与实体道具的碰撞箱在淡出期间继续生效。
