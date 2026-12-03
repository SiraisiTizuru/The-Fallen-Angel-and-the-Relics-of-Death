# 第一章 · 灰烬渡口

从有篝火和补给帐篷的渡口营地出发，沿泥路进入雾泥荒地。火把、断墙和翻倒的运货车标记主路。沉碑园的小路接回主路，断钟礼拜堂的钟楼是远处地标。穿过礼拜堂门拱和北门，即可抵达本图终点墓窖入口。

游戏首页 `index.html` 通过 `src/main.js` 启动本关卡。左键点击地面后，角色会绕开障碍，走到地面圆环标出的落点。按住左键拖动可更新目标，松开后继续前往最后的落点。点击敌人会靠近并出招。WASD、方向键和触屏摇杆可接管移动。`J` 普攻，`Q` 使用消耗余火的技能，`R` 喝药，`I` 打开圣器，`E` 执行画面上的交互。`M` 开关路线图。镜头固定为斜俯视。

地表没有敌人。沉碑园可以捡到余烬扣环，礼拜堂内可以捡到裂钟碎片。走到礼拜堂最里面的门，按 `E` 进入地牢第一层。死亡后按 `E` 回本层起点重试，已拾取的圣器保存在当前浏览器。

## 地牢

每层的地图设计坐标为 1000 × 1000，运行坐标按 1:10 换算。前 39 层设上下楼梯，第四十层设上行楼梯与竹阳的剧情交互。每层的地图面板标出本层三组刷怪点及其设计坐标。怪群只在玩家靠近且路径无遮挡时激活。楼层布局由 [楼层数据](../data/levels/ash-dungeon.js) 和 [生成器](../src/world/levels/ash-dungeon.js) 确定，重复加载得到相同的地形和锚点。

## 地图接入

按顺序加载 `src/rendering/adventure-occlusion.js`、`data/levels/ash-crossing.js` 和 `src/world/levels/ash-crossing.js`。`window.AshCrossing` 提供布局、碰撞和 Three.js 场景接口。场景几何使用项目的 Three.js r128，可先加载 `src/rendering/bake.js` 合并静态模型。围墙、帐篷、泥路和道具的坐标可以直接在布局文件里调整。

| 接口 | 含义 |
| --- | --- |
| `layout.spawn`、`layout.exit`、`layout.encounterAnchors` | 出生点、出口触发区、遭遇生成点 |
| `layout.bounds` | 地图可通行边界 |
| `colliders` | 可直接传入碰撞系统的 `{ id, box }` 数组。`box` 的顺序为 `[minX, minY, minZ, maxX, maxY, maxZ]`。以项目的世界单位计，Y 轴向上，地面在 X/Z 平面 |
| `isBlocked(x, z, radius)` | 检测角色圆形脚底和碰撞箱。默认半径为 `0.32` 世界单位 |
| `move(x, z, dx, dz, radius)` | 分步处理位移与沿墙滑动，返回 `{ x, z }` |
| `findPath(x, z, targetX, targetZ)` | 计算点地移动路线，返回依次经过的 `{ x, z }` 坐标 |
| `canWalkSegment(from, to)` | 查询 X/Z 线段是否通行，供寻敌、攻击和拾取检查遮挡 |
| `create(THREE, scene)` | 把地图加入场景，返回 `{ group, update }`。把 `group` 从场景移除即可从画面卸载地图 |

在每帧镜头定位后调用 `update(dt, camera, x, z, heroHeight, seconds)`。`dt` 和 `seconds` 以秒计。系统从镜头向角色的腿部、躯干和头部采样。遮挡的帐篷、墙段、门拱或屋顶会渐淡至 28% 不透明度，视线恢复后回到完全不透明。门洞、礼拜堂内部和北门均可通行，实体碰撞在渐淡期间继续生效。
