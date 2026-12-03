(function (root) {
  'use strict';

  const size = 50;
  const cellSize = 2;
  const worldSize = size * cellSize;
  const designScale = 10;
  const lightRange = 8;
  const floorTile = 1, waterTile = 2, pitTile = 3, pillarTile = 4, carvedTile = 5;
  const passable = tile => tile === floorTile || tile === waterTile || tile === carvedTile;
  const indexOf = (x, z) => z * size + x;
  const center = (x, z) => ({ x: (x + 0.5) * cellSize, z: (z + 0.5) * cellSize });
  const neighbors = [[0, -1], [1, 0], [0, 1], [-1, 0]];

  function dungeonUrl(floor, returning = false) {
    if (!floor) return 'index.html?from=dungeon';
    return 'index.html?floor=' + floor + (returning ? '&from=below' : '');
  }

  function build(data, returning = false) {
    const { floor, terrain, name } = data;
    const last = data.exitX === null;
    const tiles = new Uint8Array(size * size);
    const protectedTiles = new Uint8Array(tiles.length);
    const shape = floor > 10 || terrain === 'rift' ? 4 : 2;
    const entry = { x: data.entryX / designScale, z: 6 };
    const exit = last ? null : { x: data.exitX / designScale, z: 94.5 };
    const entryCell = Math.floor(entry.x / cellSize);
    const exitCell = exit ? Math.floor(exit.x / cellSize) : 25;
    const north = [17 + (floor * 7) % 17, 10 + floor % 3];
    const middle = [19 + (floor * 11) % 13, 21 + (floor * 3) % 5];
    const south = [17 + (floor * 5) % 17, 33 + floor % 4];
    const west = [8 + floor % 4, last ? 17 : 17 + (floor * 4) % 10];
    const east = [39 + floor % 4, last ? 21 : 22 + (floor * 7) % 10];
    const end = last ? [25, 43] : [exitCell, 47];
    function tileAt(x, z) {
      return x >= 0 && x < size && z >= 0 && z < size ? tiles[indexOf(x, z)] : 0;
    }
    function paint(x, z, tile = floorTile, protect = false) {
      if (x < 1 || x >= size - 1 || z < 1 || z >= size - 1) return;
      const i = indexOf(x, z);
      if (protectedTiles[i] && !passable(tile)) return;
      tiles[i] = tile;
      if (protect) protectedTiles[i] = 1;
    }
    function room([x, z], rx, rz, bevel = shape) {
      for (let dz = -rz; dz <= rz; dz++) {
        for (let dx = -rx; dx <= rx; dx++) {
          if (Math.abs(dx) + Math.abs(dz) <= rx + rz - bevel) paint(x + dx, z + dz);
        }
      }
    }
    function corridor([x, z], [tx, tz], halfWidth) {
      function brush() {
        for (let dz = -halfWidth; dz <= halfWidth; dz++) {
          for (let dx = -halfWidth; dx <= halfWidth; dx++) paint(x + dx, z + dz, floorTile, true);
        }
      }
      brush();
      const horizontalFirst = (floor + z) % 2 === 0;
      function horizontal() { while (x !== tx) { x += Math.sign(tx - x); brush(); } }
      function vertical() { while (z !== tz) { z += Math.sign(tz - z); brush(); } }
      if (horizontalFirst) { horizontal(); vertical(); }
      else { vertical(); horizontal(); }
    }
    const rooms = [north, middle, south, west, east];
    rooms.forEach((p, i) => room(p, 5 + (floor + i) % 3, 4 + (floor * 3 + i) % 3));
    room([entryCell, 3], 3, 2, 1);
    room(end, last ? 9 : 3, last ? 5 : 2, last ? 3 : 1);
    const spine = [[entryCell, 3], north, middle, south, end];
    for (let i = 1; i < spine.length; i++) {
      corridor(spine[i - 1], spine[i], terrain === 'gate' || terrain === 'rift' ? 1 : 2);
    }
    corridor(north, west, 1);
    corridor(west, last ? middle : south, 1);
    corridor(middle, east, 1);
    if (floor % 4 !== 0 || last) corridor(east, south, 1);

    const groupCells = [west, east, floor === 3 ? south : last ? north : middle];
    for (const [x, z] of groupCells) {
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) paint(x + dx, z + dz, floorTile, true);
      }
    }
    if (floor === 3) {
      for (let dz = -3; dz <= 3; dz++) {
        for (let dx = -3; dx <= 3; dx++) paint(south[0] + dx, south[1] + dz, floorTile, true);
      }
    }
    // Distinct ground types share the same collision and minimap grid.
    for (const [x, z] of rooms) {
      for (let dz = -4; dz <= 4; dz++) {
        for (let dx = -5; dx <= 5; dx++) {
          const cell = indexOf(x + dx, z + dz);
          if (!passable(tileAt(x + dx, z + dz)) || protectedTiles[cell]) continue;
          if (terrain === 'water' && Math.abs(dz) >= 3) paint(x + dx, z + dz, waterTile);
          else if ((terrain === 'rift' && Math.abs(dx) === 3 && dz < 1)
              || (terrain === 'ring' && dx * dx + dz * dz < 10)) paint(x + dx, z + dz, pitTile);
          else if ((Math.abs(dx) === 4 && Math.abs(dz) === 2) ||
              (terrain === 'tombs' && Math.abs(dx) === 3 && Math.abs(dz) === 3)) paint(x + dx, z + dz, pillarTile);
          else if ((floor > 10 || terrain === 'altar') && (dz === -2 || (dx + dz + floor) % 7 === 0)) {
            paint(x + dx, z + dz, carvedTile);
          }
        }
      }
    }
    if (last) {
      for (let x = 18; x <= 32; x++) {
        if (x < 23 || x > 27) paint(x, 43, pitTile);
        paint(x, 41, carvedTile);
        paint(x, 45, carvedTile);
      }
    }

    const entrance = { ...entry, radius: 2, name: floor === 1 ? '返回破教堂' : '返回第 ' + (floor - 1) + ' 层' };
    const down = exit && { ...exit, radius: 2, name: '下到第 ' + (floor + 1) + ' 层' };
    const landing = returning && down ? { x: down.x, z: down.z - 2.8 } : { x: entrance.x, z: entrance.z + 2.8 };
    const storySpot = data.story && {
      ...center(...(last ? end : south)), radius: 2.7, label: data.story[0], text: data.story[1],
    };
    const encounterAnchors = data.groups.map((name, i) => {
      const [x, z] = groupCells[i];
      const lead = /精英/.test(name) ? 'elite' : /蝠|影/.test(name) ? 'slinger' :
        /傀/.test(name) ? 'guard' : /螭|鳞/.test(name) ? 'charger' : 'stalker';
      const special = i === 2 && {
        1: { name: '祭坛墓廊', rule: 'tutorial', roster: [['stalker', -1.15, 0.65], ['stalker', 1.15, -0.5]],
          secondWave: [['slinger', 1.65, 2.4], ['stalker', -0.75, 1.3]] },
        2: { name: '葬台守栏者', roster: [['guard', 0, 0], ['stalker', -1.35, 0.9], ['stalker', 1.35, 0.9]] },
        3: { name: '无声钟骸', rule: 'keeper', roster: [['keeper', 0, 0]], leash: 10 },
        4: { name: '断梯投矛者', roster: [['slinger', 0, 0]] },
        10: { name: '石槛倒碑轿', roster: [['elite', 0, 0], ['stalker', -1.2, 1.05], ['guard', 1.2, 0.3]] },
      }[floor];
      const wedge = floor === 2 && i === 0 && {
        name: '石棺倒碑轿', rule: 'wedge', roster: [['elite', 0, 0]],
      };
      return {
        id: 'b' + floor + '-' + (i + 1), name, ...center(x, z), wakeRange: 7.2, leash: last ? 6.3 : 11,
        roster: [[lead, 0, 0], ['stalker', -1.15, 0.9], ['stalker', 1.15, -0.9]],
        ...special, ...wedge,
      };
    });
    const layout = {
      id: 'ash-dungeon-' + floor, floor, terrain, title: '第 ' + floor + ' 层 · ' + name,
      bounds: { minX: 0, maxX: worldSize, minZ: 0, maxZ: worldSize },
      size: 1000, designScale, entrance, exit: down, spawn: landing, encounterAnchors, storySpot,
      backUrl: dungeonUrl(floor - 1, true), nextUrl: down && dungeonUrl(floor + 1),
    };

    function isBlocked(x, z, radius = 0.32) {
      for (let row = Math.floor((z - radius) / cellSize); row <= Math.floor((z + radius) / cellSize); row++) {
        for (let column = Math.floor((x - radius) / cellSize); column <= Math.floor((x + radius) / cellSize); column++) {
          if (!passable(tileAt(column, row))) return true;
        }
      }
      return false;
    }
    function canWalkSegment(a, b) {
      const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.27));
      for (let i = 0; i <= steps; i++) {
        if (isBlocked(a.x + (b.x - a.x) * i / steps, a.z + (b.z - a.z) * i / steps)) return false;
      }
      return true;
    }
    function move(x, z, dx, dz) {
      if (tileAt(Math.floor(x / cellSize), Math.floor(z / cellSize)) === waterTile) {
        dx *= 0.65;
        dz *= 0.65;
      }
      const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.27));
      for (let i = 0; i < steps; i++) {
        if (!isBlocked(x + dx / steps, z)) x += dx / steps;
        if (!isBlocked(x, z + dz / steps)) z += dz / steps;
      }
      return { x, z };
    }
    function findPath(x, z, targetX, targetZ) {
      const origin = { x, z };
      const target = { x: targetX, z: targetZ };
      const direct = canWalkSegment(origin, target);
      if (direct) return [target];
      const col = Math.floor(targetX / cellSize), row = Math.floor(targetZ / cellSize);
      let endCell = -1, nearest = Infinity;
      for (let dz = -2; dz <= 2; dz++) {
        for (let dx = -2; dx <= 2; dx++) {
          if (!passable(tileAt(col + dx, row + dz))) continue;
          const p = center(col + dx, row + dz);
          const distance = Math.hypot(p.x - targetX, p.z - targetZ);
          if (distance < nearest) { nearest = distance; endCell = indexOf(col + dx, row + dz); }
        }
      }
      if (endCell === -1) return [];
      const start = indexOf(Math.floor(x / cellSize), Math.floor(z / cellSize));
      const from = new Int16Array(tiles.length).fill(-1);
      const queue = new Uint16Array(tiles.length);
      let tail = 1;
      queue[0] = start;
      from[start] = start;
      for (let head = 0; head < tail && from[endCell] === -1; head++) {
        const current = queue[head], cx = current % size, cz = Math.floor(current / size);
        for (const [dx, dz] of neighbors) {
          const next = indexOf(cx + dx, cz + dz);
          if (from[next] !== -1 || !passable(tileAt(cx + dx, cz + dz))) continue;
          from[next] = current;
          queue[tail++] = next;
        }
      }
      if (from[endCell] === -1) return [];
      const path = [];
      for (let i = endCell; i !== start; i = from[i]) path.push(center(i % size, Math.floor(i / size)));
      path.push(center(start % size, Math.floor(start / size)));
      path.reverse();
      if (canWalkSegment(path[path.length - 1], target)) path.push(target);
      const result = [];
      let previous = origin, i = 0;
      while (i < path.length) {
        let next = i;
        while (next + 1 < path.length && canWalkSegment(previous, path[next + 1])) next++;
        previous = path[next];
        result.push(previous);
        i = next + 1;
      }
      return result;
    }
    const area = { name, hint: last ? '循横刻抵达山腹最深处' : 'E 使用楼梯 · M 查看路线和刷怪点' };
    const roomCenters = { west: center(...west), east: center(...east), middle: center(...middle) };
    return {
      layout, tileAt, isBlocked, move, canWalkSegment, findPath, areaAt: () => area,
      lightRange, create: (THREE, scene) => render(THREE, scene, layout, tileAt, roomCenters),
      drawPlan(ctx, mapX, mapZ, scale) {
        const colors = { [floorTile]: '#766951', [waterTile]: '#527174', [pitTile]: '#121418',
          [pillarTile]: '#b2a087', [carvedTile]: '#9c825e' };
        for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) {
          const color = colors[tileAt(x, z)];
          if (!color) continue;
          ctx.fillStyle = color;
          ctx.fillRect(mapX(x * cellSize), mapZ(z * cellSize), cellSize * scale + 0.2, cellSize * scale + 0.2);
        }
      },
    };
  }

  function render(THREE, scene, layout, tileAt, { west, east, middle }) {
    const group = new THREE.Group();
    scene.add(group);
    const light = new THREE.PointLight(0xffd5a0, 3.1, lightRange, 2);
    const white = new THREE.Color(0xfffaf0);
    light.castShadow = true;
    light.shadow.mapSize.set(512, 512);
    light.shadow.camera.near = 0.18;
    light.shadow.camera.far = lightRange;
    light.shadow.bias = -0.001;
    light.shadow.normalBias = 0.035;
    group.add(light);
    const deep = layout.floor > 10;
    const stone = deep ? 0x717575 : 0x817564;
    const colors = {
      floor: stone, alternate: deep ? 0x606768 : 0x6a6055, wall: deep ? 0x666d70 : 0x736b62,
      carving: deep ? 0x9b7657 : 0x9c8770, water: 0x3f6263, stonework: 0x888073,
      mark: 0xb08c5f, stairs: 0xa49879, cloth: 0x8e5345, bronze: 0x81694f,
    };
    const batches = new Map();
    function block(kind, x, y, z, width, height, depth, cast = false, angle = 0) {
      const key = kind + ':' + cast;
      if (!batches.has(key)) batches.set(key, { kind, cast, blocks: [] });
      batches.get(key).blocks.push({ x, y, z, width, height, depth, angle });
    }
    for (let z = 1; z < size - 1; z++) {
      for (let x = 1; x < size - 1; x++) {
        const tile = tileAt(x, z), p = center(x, z);
        if (passable(tile)) {
          const kind = tile === waterTile ? 'water' : (x + z * 7 + layout.floor) % 5 === 0 ? 'alternate' : 'floor';
          block(kind, p.x, -0.15, p.z, 2, 0.3, 2);
          if (tile === carvedTile) block('carving', p.x, 0.008, p.z, 1.94, 0.015, 0.08);
        } else if (tile === pillarTile || (tile === 0 && neighbors.some(([dx, dz]) => passable(tileAt(x + dx, z + dz))))) {
          const pillar = tile === pillarTile;
          const height = pillar ? 2.15 : 1.53 + ((x * 7 + z * 3) % 4) * 0.1;
          block(pillar ? 'stonework' : 'wall', p.x, height / 2, p.z, 2, height, 2, true);
          block(pillar ? 'carving' : 'alternate', p.x, height - 0.32, p.z, 2.005, 0.045, 2.005);
        } else if (tile === pitTile) {
          block('alternate', p.x, -1.35, p.z, 2, 0.25, 2);
        }
      }
    }
    function stairs(point, descending) {
      for (let i = 0; i < 5; i++) {
        const y = descending ? 0.13 - i * 0.022 : 0.04 + i * 0.025;
        block('stairs', point.x, y / 2, point.z + (i - 2) * 0.32, 2.45, y, 0.31);
      }
      for (const dx of [-1.42, 1.42]) block('stonework', point.x + dx, 0.57, point.z, 0.3, 1.14, 0.35, true);
    }
    stairs(layout.entrance, false);
    if (layout.exit) stairs(layout.exit, true);
    if (layout.floor === 1) {
      for (let i = -1; i <= 1; i++) block('stonework', west.x + 3.4, 0.2, west.z + i * 1.4, 1.9, 0.4, 0.4);
    } else if (layout.floor === 2 || layout.floor === 3) {
      const object = layout.floor === 2 ? 'bronze' : 'cloth';
      block(object, west.x - 2.5, 0.16, west.z - 1.2, 0.55, 0.32, 0.44, false, 0.25);
    }
    if (['sun', 'eye', 'stars', 'ring', 'bowls', 'scales', 'seal'].includes(layout.terrain)) {
      const focal = layout.terrain === 'seal' ? { x: 51, z: 84 } : middle;
      const marks = layout.terrain === 'stars' ? 11 : 20;
      for (let i = 0; i < marks; i++) {
        const angle = i * Math.PI * 2 / marks;
        const rx = layout.terrain === 'seal' ? 7 : 3.3;
        const rz = ['seal', 'eye'].includes(layout.terrain) ? 1.35 : 3.3;
        block('mark', focal.x + Math.cos(angle) * rx, 0.022, focal.z + Math.sin(angle) * rz,
          layout.terrain === 'stars' ? 0.17 : 0.62, 0.035, 0.13, false, -angle - Math.PI / 2);
      }
      if (['eye', 'seal'].includes(layout.terrain)) block('carving', focal.x, 0.023, focal.z, 8, 0.045, 0.1);
    }
    if (layout.floor === 33) block('mark', east.x + 2.3, 0.7, east.z, 0.7, 1.4, 0.28, true, 0.2);
    if (layout.floor === 40) {
      const p = layout.storySpot;
      block('stonework', p.x, 0.065, p.z, 5.5, 0.13, 4.15);
      block('cloth', p.x, 0.37, p.z + 0.4, 1.35, 0.56, 0.61, false, 0.38);
      block('stairs', p.x + 0.64, 0.44, p.z + 0.16, 0.39, 0.4, 0.38, false, 0.38);
    }
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const transform = new THREE.Object3D();
    for (const { kind, cast, blocks } of batches.values()) {
      const material = new THREE.MeshStandardMaterial({ color: colors[kind], roughness: kind === 'water' ? 0.33 : 0.95 });
      const mesh = new THREE.InstancedMesh(geometry, material, blocks.length);
      blocks.forEach(({ x, y, z, width, height, depth, angle }, index) => {
        transform.position.set(x, y, z);
        transform.scale.set(width,