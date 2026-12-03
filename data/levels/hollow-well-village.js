(function (root) {
  'use strict';

  const facilities = [
    { id: 'inn', name: '桥头旅店', x: 21.5, z: 139, width: 10, depth: 8.1, wall: 4.4, rise: 3.35, roof: 0x58473e, lit: true, description: '旅店 · 桥头窗灯还亮着。' },
    { id: 'stable', name: '马厩', x: 46, z: 142.7, width: 8.3, depth: 5.6, wall: 2.65, rise: 2.2, roof: 0x48433c, description: '马厩 · 槽里还留着干草。' },
    { id: 'hall', name: '集会厅', x: 125.5, z: 67.8, width: 11, depth: 7.5, wall: 4.25, rise: 3.4, roof: 0x424649, description: '集会厅 · 厅前的公告板已被雨打湿。' },
    { id: 'hospital', name: '医院', x: 149.5, z: 66.1, width: 11.4, depth: 7.2, wall: 3.5, rise: 2.45, roof: 0x51595c, description: '医院 · 门旁的红十字标出救护所。' },
    { id: 'smithy', name: '铁匠铺', x: 105, z: 81.4, width: 8, depth: 5.5, wall: 2.85, rise: 2.2, roof: 0x493b34, lit: true, description: '铁匠铺 · 最后一炉炭还未熄灭。' },
    { id: 'granary', name: '粮仓', x: 252, z: 107.5, width: 10.5, depth: 6.7, wall: 4.2, rise: 2.7, roof: 0x575044, description: '粮仓 · 粮袋已经垒到木门边。' },
    { id: 'mill', name: '水车磨坊', x: 274, z: 105, width: 10, depth: 7.4, wall: 4.15, rise: 3.1, roof: 0x45494a, description: '水车磨坊 · 水轮还在转，门前有没搬完的麻袋。' },
    { id: 'church', name: '山坡教堂', x: 312, z: 27.4, width: 10.8, depth: 13.4, wall: 5.25, rise: 4.25, roof: 0x44484f, lit: true, description: '山坡教堂 · 石阶上的风把门灯吹得忽明忽暗。' },
  ];
  const river = [[-15, 154], [60, 151], [138, 149], [195, 142], [234, 130], [272, 114], [306, 94], [353, 78]];
  const bridge = { x: 34, z: 151.7, width: 8, depth: 24 };
  const square = { x: 169.8, z: 82.3, radius: 13.5 };
  const well = { id: 'old-well', x: 15.5, z: 99, radius: 1.75, inspectRange: 4.7, nextMap: 'hollow-well-depths' };
  const streetWell = { id: 'street-well', x: 45, z: 102, radius: 1.38 };
  const cemetery = { x: 323, z: 15.5, width: 14, depth: 10 };
  const fields = [
    { x: 253, z: 76, width: 23, depth: 15 },
    { x: 278, z: 77, width: 17, depth: 14 },
    { x: 238, z: 99, width: 18, depth: 12 },
    { x: 293, z: 86, width: 11, depth: 10 },
  ];
  const paths = [
    { id: 'main', width: 3.1, points: [[34, 165], [34, 151.5], [34, 131], [34.8, 118], [38.2, 104], [41, 89], [47, 80], [74, 77], [103, 75], [131, 75], [150, 74], [169.8, 82.3]] },
    { id: 'mill', width: 2.35, points: [[169.8, 82.3], [198, 91], [224, 91], [244, 92], [260, 97], [271, 98.5], [277.5, 99.3]] },
    { id: 'church', width: 2.75, points: [[169.8, 82.3], [190, 74], [215, 68], [252, 65.3], [288, 66.3], [312, 61], [312, 51], [312, 38]] },
    { id: 'woods', width: 1.2, points: [[312, 38], [320, 34.5], [321, 25], [318.5, 19], [314, 14], [309, 10], [306, 7]] },
    { id: 'old-well', width: 1.38, points: [[38.2, 104], [29, 101.3], [22, 101.4], [18.8, 101.2]] },
    { width: 1.15, points: [[31, 63], [47, 52], [66, 40], [93, 29], [127, 32], [157, 25], [186, 33], [225, 25], [255, 31], [282, 26], [303, 33]] },
    { width: 1.05, points: [[41, 89], [55, 70], [80, 59], [106, 56], [133, 47], [161, 49], [187, 53], [223, 46], [252, 54], [281, 49], [312, 51]] },
    { width: 0.92, points: [[54, 52], [72, 39], [88, 19], [108, 17], [132, 19], [153, 12]] },
    { width: 0.85, points: [[117, 55], [114, 39], [120, 26], [137, 16]] },
    { width: 0.98, points: [[181, 80], [175, 60], [179, 39], [178, 24], [191, 15], [206, 18]] },
    { width: 0.88, points: [[212, 68], [205, 57], [207, 46], [219, 33], [223, 25]] },
    { width: 1.02, points: [[251, 65], [241, 54], [240, 40], [247, 30], [250, 15], [263, 11]] },
    { width: 0.83, points: [[288, 66], [285, 50], [290, 37], [285, 25], [296, 13]] },
    { width: 1.15, points: [[35, 127], [59, 130], [85, 132], [107, 124], [128, 125], [155, 129], [181, 126], [214, 116], [238, 109], [250, 101]] },
    { width: 1.10, points: [[37, 111], [54, 105], [74, 105], [94, 110], [116, 104], [138, 108], [162, 113], [182, 111], [203, 105], [224, 100]] },
    { width: 0.86, points: [[64, 78], [63, 92], [74, 105], [70, 120], [62, 132], [54, 140]] },
    { width: 0.82, points: [[98, 109], [91, 98], [92, 86], [74, 77]] },
    { width: 0.97, points: [[133, 75], [143, 91], [138, 108], [142, 123], [144, 135]] },
    { width: 0.96, points: [[184, 86.5], [184, 100], [182, 111], [192, 122], [191, 132]] },
    { width: 0.77, points: [[210, 91], [207, 78], [214, 69]] },
  ];
  const walls = [
    { id: 'church-stair-west', x: 308.6, z: 45.8, width: 0.6, depth: 13.4, height: 0.93 },
    { id: 'church-stair-east', x: 315.4, z: 45.8, width: 0.6, depth: 13.4, height: 0.93 },
    { id: 'cemetery-east', x: 329.5, z: 14.5, width: 0.55, depth: 9, height: 0.91 },
    { id: 'cemetery-north', x: 324.2, z: 10.5, width: 10.8, depth: 0.57, height: 0.83 },
    { id: 'farm-wall', x: 267, z: 86.7, width: 19, depth: 0.62, height: 0.7 },
    { id: 'riverwall', x: 104, z: 142.1, width: 58, depth: 0.6, height: 0.75 },
  ];
  const stalls = [[163.6, 89.2], [166.1, 93.3], [173.0, 75.5], [179.5, 74.2]].map(([x, z], i) => ({ id: 'market-stall-' + i, x, z, width: 3.6, depth: 2.6 }));
  const trees = [];
  for (let i = 0; i < 118; i++) {
    const x = 7 + (i * 79 % 326), z = 7 + (i * 31 % 168);
    const edge = x < 16 || x > 324 || z < 14 || z > 163 || (x < 72 && z < 77) || (x > 278 && z < 16);
    if (!edge || (x > 303 && x < 326 && z < 29) || Math.hypot(x - well.x, z - well.z) < 8 || Math.abs(x - bridge.x) < 9 && z > 142) continue;
    trees.push({ x, z, size: 4.8 + (i * 13 % 22) / 5, type: i % 8 === 0 ? 'orchard' : 'pine' });
  }
  trees.push({ x: 159, z: 82.5, size: 6.0, type: 'bare' }, { x: 319, z: 12.5, size: 5.1, type: 'bare' });

  const courts = [
    { id: 'riverside-court', name: '河岸小院', x: 87, z: 114.7, width: 10.2, depth: 8.4 },
    { id: 'street-court', name: '街后小院', x: 141, z: 37.6, width: 10.2, depth: 8.4 },
    { id: 'slope-court', name: '山脚小院', x: 255, z: 39.1, width: 10.2, depth: 8.4 },
  ];
  const lanterns = [[30.6, 138.6], [36.6, 135.9], [160.8, 76], [177.7, 88.5], [308.9, 39.1], [315.1, 38.6], [19.8, 99.6]];
  const rocks = [[25, 149, 2.2], [18, 143.5, 2.2], [12, 105, 2.5], [15, 93, 2.3], [286, 112, 2.1], [319, 43, 2.6]];

  function riverBank(x) {
    const i = river.findIndex(([next], j) => j > 0 && next >= x);
    const [a, b] = river[i - 1], [c, d] = river[i];
    return b + (d - b) * (x - a) / (c - a) - 5.3;
  }
  const streetSegments = paths.flatMap(path => path.points.slice(1).map(([x, z], i) => {
    const [ax, az] = path.points[i], dx = x - ax, dz = z - az;
    return { ax, az, dx, dz, width: path.width, length2: dx * dx + dz * dz };
  }));
  const keepClear = [...facilities, ...fields, ...courts, ...walls, ...stalls, cemetery].map(s => [s.x, s.z, s.width / 2, s.depth / 2]);
  const church = facilities.find(f => f.id === 'church');
  const clearings = [[square.x, square.z, 12.4], [well.x, well.z, 10.7], [streetWell.x, streetWell.z, 2.7], [church.x, church.z, 8.8],
    ...trees.map(t => [t.x, t.z, t.size * 0.17]), ...lanterns.map(([x, z]) => [x, z, 0.44]), ...rocks.map(([x, z, r]) => [x, z, r * 0.59])];

  function nearestStreet(x, z) {
    let distance = Infinity, angle = 0, side = 1;
    for (const s of streetSegments) {
      const t = Math.max(0, Math.min(1, ((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.length2));
      const dx = s.ax + s.dx * t - x, dz = s.az + s.dz * t - z;
      const edge = Math.hypot(dx, dz) - s.width;
      if (edge < distance) {
        distance = edge;
        angle = Math.atan2(s.dx, s.dz) - Math.PI / 2;
        side = (dx * Math.sin(angle) + dz * Math.cos(angle)) >= 0 ? 1 : -1;
      }
    }
    return { distance, angle: angle + (side < 0 ? Math.PI : 0) };
  }

  function overlaps(a, b) {
    const dx = b.x - a.x, dz = b.z - a.z;
    const c = Math.abs(a.cos * b.cos + a.sin * b.sin), s = Math.abs(a.cos * b.sin - a.sin * b.cos);
    return Math.abs(dx * a.cos - dz * a.sin) < a.halfX + b.halfX * c + b.halfZ * s
      && Math.abs(dx * a.sin + dz * a.cos) < a.halfZ + b.halfX * s + b.halfZ * c
      && Math.abs(dx * b.cos - dz * b.sin) < b.halfX + a.halfX * c + a.halfZ * s
      && Math.abs(dx * b.sin + dz * b.cos) < b.halfZ + a.halfX * s + a.halfZ * c;
  }

  function crossesStreet(home, street) {
    const { x, z, cos, sin } = home;
    const hx = home.halfX + street.width - 0.13, hz = home.halfZ + street.width - 0.13;
    const sx = street.ax + street.dx / 2 - x, sz = street.az + street.dz / 2 - z;
    const mx = sx * cos - sz * sin, mz = sx * sin + sz * cos;
    const dx = (street.dx * cos - street.dz * sin) / 2, dz = (street.dx * sin + street.dz * cos) / 2;
    return Math.abs(mx) <= hx + Math.abs(dx) && Math.abs(mz) <= hz + Math.abs(dz)
      && Math.abs(mx * dz - mz * dx) <= hx * Math.abs(dz) + hz * Math.abs(dx);
  }

  function buildHouses(count) {
    const homes = [], buckets = new Map(), bucketSize = 12;
    const cell = (x, z) => `${x},${z}`;
    let seed = 841963;
    function random() {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    for (let i = 0; i < count; i++) {
      const width = 3.65 + random() * 1.46, depth = 3 + random() * 1.23;
      const halfX = width / 2 + 0.49, halfZ = depth / 2 + 0.53;
      const margin = Math.hypot(halfX, halfZ);
      let best = null;
      for (let attempt = 0; attempt < 4800; attempt++) {
        if (best && attempt > 75) break;
        const x = 19.5 + random() * 299, z = 11 + random() * 132;
        const treeLine = 14.6 + Math.sin(x * 0.039) * 3.9 + Math.sin(x * 0.142) * 2.3;
        if (z < treeLine || (x > 301 && z < 25)) continue;
        const street = nearestStreet(x, z), bank = riverBank(x);
        if (street.distance < Math.min(halfX, halfZ) - 0.13 || z + halfZ >= bank) continue;
        const turn = street.angle + (random() - 0.5) * 0.55;
        const cos = Math.cos(turn), sin = Math.sin(turn);
        const site = { x, z, turn, cos, sin, halfX, halfZ };
        const extentX = Math.abs(cos) * halfX + Math.abs(sin) * halfZ;
        const extentZ = Math.abs(sin) * halfX + Math.abs(cos) * halfZ;
        // The circular setback by the bank also keeps a clear walk beside the water.
        if (z + extentZ + 0.7 >= bank) continue;
        if (keepClear.some(([cx, cz, w, d]) => Math.abs(x - cx) <= w + extentX + 0.33 && Math.abs(z - cz) <= d + extentZ + 0.33)) continue;
        if (clearings.some(([cx, cz, r]) => {
          const dx = cx - x, dz = cz - z;
          const ox = Math.max(0, Math.abs(dx * cos - dz * sin) - halfX);
          const oz = Math.max(0, Math.abs(dx * sin + dz * cos) - halfZ);
          return ox * ox + oz * oz < r * r;
        })) continue;
        if (street.distance < margin + 0.4 && streetSegments.some(seg => crossesStreet(site, seg))) continue;
        const bx = Math.floor(x / bucketSize), bz = Math.floor(z / bucketSize);
        let nearest = 25, occupied = false;
        for (let u = bx - 1; u <= bx + 1; u++) for (let v = bz - 1; v <= bz + 1; v++) {
          for (const home of buckets.get(cell(u, v)) || []) {
            const distance = Math.hypot(home.x - x, home.z - z);
            nearest = Math.min(nearest, distance);
            if (distance < home.margin + margin && overlaps(site, home)) occupied = true;
          }
        }
        if (occupied) continue;
        const score = Math.min(nearest, 11) - Math.min(14, Math.abs(street.distance - margin - 1.1)) * 0.25 + random() * 2.4;
        if (!best || score > best.score) best = { ...site, bx, bz, score };
      }
      if (!best) throw new Error(`寒井村住宅用地不足，已放置 ${homes.length} 栋。`);
      const { bx, bz, score, ...site } = best;
      const home = { id: `home-${i + 1}`, ...site, width, depth, margin,
        wall: 2.13 + random() * 1.08, rise: 1.48 + random() * 1.13, roof: Math.floor(random() * 12) };
      homes.push(home);
      const key = cell(bx, bz);
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(home);
    }
    for (const court of courts) {
      const home = homes.filter(h => !h.shutter).reduce((a, b) => Math.hypot(a.x - court.x, a.z - court.z) < Math.hypot(b.x - court.x, b.z - court.z) ? a : b);
      home.shutter = true;
      if ((court.x - home.x) * home.sin + (court.z - home.z) * home.cos < 0) home.turn += Math.PI;
    }
    return homes.map(({ margin, cos, sin, halfX, halfZ, ...home }) => home);
  }
  const houses = buildHouses(380);

  const points = [
    { name: '旧石桥', x: 34, z: 154, radius: 10, description: '西南旧石桥 · 沿主街进村。' },
    { name: '石井', x: streetWell.x, z: streetWell.z, radius: 5, description: '主街石井 · 湿石围栏上留着刚打过水的绳痕。' },
    { name: '集市广场', x: square.x, z: square.z, radius: 15.2, description: '集市广场 · 向东去磨坊，向北沿石阶去教堂。' },
    { name: '东岸农田', x: 265, z: 89.7, radius: 16, description: '东岸农田 · 河边的磨坊和粮仓还堆着没搬完的麻袋。' },
    { name: '墓园', x: cemetery.x, z: cemetery.z, radius: 8.3, description: '教堂后的墓园 · 杉树林在北边山路尽头。' },
    ...facilities.map(f => ({ ...f, z: f.z + (['smithy', 'mill'].includes(f.id) ? -1 : 1) * (f.depth / 2 + 1), radius: f.width * 0.5 + 2 })),
    ...courts.map(c => ({ ...c, radius: 5.8, description: '断栏、倒扣的木桶、半开的窗。仿佛已经在另一座院子见过。' })),
  ];
  const labels = [
    { name: '旧石桥', x: 34, z: 172 }, { name: '桥头旅店 · 马厩', x: 34, z: 134 },
    { name: '集市广场', x: 171, z: 86 },
    { name: '林边老井', x: 15.5, z: 110 }, { name: '石井', x: 46, z: 94.2 },
    { name: '集会厅 · 医院', x: 138, z: 72.1 }, { name: '铁匠铺', x: 106, z: 86.3 },
    { name: '粮仓 · 水车磨坊', x: 265, z: 111.7 }, { name: '东岸农田', x: 252, z: 81.5 },
    { name: '教堂 · 墓园', x: 314, z: 10.1 },
  ];

  root.HollowWellVillageLayout = {
    id: 'hollow-well-village', name: '寒井村', population: 800,
    bounds: { minX: 4, maxX: 335, minZ: 5.5, maxZ: 174 }, spawn: { x: 34, z: 164 },
    playerRadius: 0.32, river, riverWidth: 5.3, bridge, square, well, streetWell, houses, facilities, courts,
    cemetery, fields, paths, walls, stalls, trees, points, labels,
    lanterns, rocks,
  };
})(globalThis);
