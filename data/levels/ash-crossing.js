(function (root) {
  'use strict';

  // World units on the X/Z ground plane. Width and depth are full extents.
  root.AshCrossingLayout = {
    id: 'ash-crossing',
    title: '灰烬渡口',
    seed: 94153,
    bounds: { minX: -13, maxX: 91, minZ: -12, maxZ: 80 },
    spawn: { x: 62, z: 49 },
    supplyPoint: { x: 61, z: 53.8 },
    playerRadius: 0.32,
    paths: [
      { width: 2.3, points: [[63.8, 55], [63.9, 51.1], [62, 49], [60.5, 46.8], [56, 45], [50, 40], [44, 35], [39, 29], [34, 25], [28, 26], [22, 25], [18, 21.7], [18, 8]] },
      { width: 1.35, points: [[50, 40], [47, 34], [49, 29], [50, 24], [47, 21], [42, 21], [37, 22], [34, 25]] },
      { width: 1.1, points: [[28, 26], [26.7, 27.5], [24.95, 28.4], [24.5, 30], [23.5, 31.8], [20, 32], [16, 30], [16, 27], [18, 21.7]] },
      { width: 1.05, points: [[62, 49], [66, 47], [69, 45], [71.65, 47], [71.65, 58], [67, 58], [63.8, 55]] },
    ],
    areas: [
      { id: 'camp', name: '渡口营地', hint: '沿火把照亮的泥路离开营地', x: 63, z: 51, width: 25, depth: 24 },
      { id: 'moor', name: '雾泥荒地', hint: '循泥路向墓堂前进', x: 42, z: 35, width: 27, depth: 28 },
      { id: 'graves', name: '守夜墓园', hint: '沿墓园小路可绕回主路', x: 45, z: 22.5, width: 19, depth: 15 },
      { id: 'chapel', name: '暮钟墓堂', hint: '走到墓堂深处，按 E 进入地牢', x: 18, z: 17, width: 18, depth: 21 },
    ],
    exit: { x: 18, z: 9.5, radius: 2.1, name: '地牢第 1 层入口', hint: '按 E 进入地牢第 1 层' },
    encounterAnchors: [],
    itemPickups: [
      { id: 'camp-iron-blade', item: 'iron-blade', x: 63.5, z: 49, count: 1 },
      { id: 'camp-healing-potions', item: 'healing-potion', x: 60.5, z: 46.8, count: 2 },
    ],
    relicPickups: [
      { id: 'gather', x: 46, z: 22 },
      { id: 'reach', x: 18, z: 13.5 },
    ],
    tents: [
      { id: 'supply-tent', name: '旅人的暖帐', hint: '点地面走动，或布置帐篷', x: 57.8, z: 50.3, width: 5.6, depth: 5.6, height: 4.1, art: 'tentAsh' },
      { id: 'ferryman-tent', name: '渡工的红帐', hint: '点地面走动，或布置帐篷', x: 68.0, z: 55.4, width: 6, depth: 5.6, height: 3.7, art: 'tentRust' },
      { id: 'watch-tent', name: '守夜人的青帐', hint: '点地面走动，或布置帐篷', x: 62.8, z: 43.5, width: 5.5, depth: 5.5, height: 3.9, art: 'tentMoss' },
    ],
    walls: [
      { id: 'chapel-west', x: 15.35, z: 14, width: 0.48, depth: 13.2, height: 4.4 },
      { id: 'chapel-east', x: 21.35, z: 14, width: 0.48, depth: 13.2, height: 0.85 },
      { id: 'chapel-front-west', x: 16.15, z: 20.5, width: 1.7, depth: 0.55, height: 4.6 },
      { id: 'chapel-front-east', x: 20.2, z: 20.5, width: 1.9, depth: 0.55, height: 4.6 },
      { id: 'crypt-front', x: 18.35, z: 7.6, width: 6.45, depth: 0.7, height: 4.4 },
      { id: 'grave-west', x: 41.5, z: 16.8, width: 8.6, depth: 0.8, height: 1.5 },
      { id: 'grave-east', x: 51.1, z: 18.4, width: 0.85, depth: 4.2, height: 1.7 },
    ],
    fences: [
      { id: 'camp-north', x: 64.6, z: 39.8, width: 11.9, depth: 0.35, height: 2.15 },
      { id: 'camp-east', x: 72.8, z: 49.6, width: 0.35, depth: 16, height: 2.0 },
      { id: 'camp-south', x: 63.8, z: 59.5, width: 16.8, depth: 0.35, height: 2.1 },
      { id: 'camp-west', x: 54.6, z: 54, width: 0.35, depth: 10.3, height: 1.85 },
      { id: 'gate-post', x: 58.1, z: 41.3, width: 0.75, depth: 0.75, height: 3.5 },
      { id: 'grave-fence', x: 48.4, z: 16.8, width: 4.8, depth: 0.4, height: 1.65 },
    ],
    spirit: { x: 47.8, z: 20.7 },
    landmarks: [
      { id: 'campfire', kind: 'fire', x: 62.3, z: 53, width: 1.9, depth: 1.9, height: 0.4 },
      { id: 'supply-cache', kind: 'crates', x: 55.9, z: 55.25, width: 2.3, depth: 1.5, height: 1.5 },
      { id: 'broken-cart', kind: 'cart', x: 48.3, z: 43.8, width: 3.1, depth: 2.5, height: 1.7 },
      { id: 'wayside-shrine', kind: 'shrine', x: 42.3, z: 30.3, width: 1.6, depth: 1.5, height: 2.55 },
    ],
    lights: [[58.15, 42.2, 2.1], [55, 47.1, 1.6], [50.3, 37.4, 1.5], [40.5, 26.1, 1.4], [31.2, 27.5, 1.7],
      [27, 21.4, 1.65], [16.9, 21.2, 2], [19.1, 21.2, 2]],
    puddles: [[61.3, 46.1, 1.9, 0.55], [58.6, 46.9, 1.15, 0.39], [53.7, 42.1, 2.2, 0.61], [49, 40, 1.7, 0.44],
      [46, 34.7, 2.8, 0.87], [43.3, 34.7, 2.1, 0.6], [39, 26.8, 1.9, 0.56], [35.9, 24.7, 1.25, 0.52],
      [31.2, 25.8, 1.7, 0.65], [23.55, 25.8, 2.1, 0.62], [19.85, 23.2, 1.75, 0.65], [48.35, 29.1, 2.1, 0.88]],
    graves: [[45, 19], [43.2, 19.5], [41.8, 20], [39.2, 19.5], [43.3, 24], [45.4, 24.4], [46.7, 25.8],
      [47.2, 27.7], [50.8, 20.8], [51.4, 23.5], [37.5, 18.1], [20.8, 29.1], [22.2, 30.4], [18.7, 28.2], [15.2, 28]],
  };
})(globalThis);
