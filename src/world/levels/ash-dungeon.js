(function (root) {
  'use strict';

  const roomColumns = 8, roomRows = 4, roomPitch = 25;
  const columns = roomColumns * roomPitch, rows = roomRows * roomPitch;
  const cellSize = 2;
  const designScale = 10;
  const lightRange = 8;
  const floorTile = 1, waterTile = 2, pitTile = 3, pillarTile = 4, carvedTile = 5;
  const passable = tile => tile === floorTile || tile === waterTile || tile === carvedTile;
  const indexOf = (x, z) => z * columns + x;
  const center = (x, z) => ({ x: (x + 0.5) * cellSize, z: (z + 0.5) * cellSize });
  const neighbors = [[0, -1], [1, 0], [0, 1], [-1, 0]];

  function dungeonUrl(floor, returning = false) {
    if (!floor) return 'index.html?from=dungeon';
    return 'index.html?floor=' + floor + (returning ? '&from=below' : '');
  }

  function build(data, returning = false) {
    const { floor, terrain, name } = data;
    const last = data.exitX === null;
    const tiles = new Uint8Array(columns * rows);
    let seed = 54017 + floor * 1151;
    function random(limit) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return Math.floor(seed / 4294967296 * limit);
    }
    function tileAt(x, z) {
      return x >= 0 && x < columns && z >= 0 && z < rows ? tiles[indexOf(x, z)] : 0;
    }
    function paint(x, z, tile = floorTile) {
      if (x > 0 && x < columns - 1 && z > 0 && z < rows - 1) tiles[indexOf(x, z)] = tile;
    }
    function chamber([x, z], rx, rz, bevel) {
      for (let dz = -rz; dz <= rz; dz++) for (let dx = -rx; dx <= rx; dx++) {
        if (Math.abs(dx) + Math.abs(dz) <= rx + rz - bevel) paint(x + dx, z + dz);
      }
    }
    function corridor([x, z], [tx, tz], halfWidth = 1) {
      function cross() {
        for (let j = -halfWidth; j <= halfWidth; j++)
          for (let i = -halfWidth; i <= halfWidth; i++) paint(x + i, z + j);
      }
      cross();
      const across = () => { while (x !== tx) { x += Math.sign(tx - x); cross(); } };
      const along = () => { while (z !== tz) { z += Math.sign(tz - z); cross(); } };
      if (random(2)) { across(); along(); } else { along(); across(); }
    }
    // Obstacles use the same tiles as movement and the route chart. Carve all
    // connecting passages afterwards so each landmark has a clear approach.
    function furnish([x, z], rx, rz, variant) {
      for (let j = 1-rz; j < rz; j++) for (let i = 1-rx; i < rx; i++) {
        if (tileAt(x+i,z+j) !== floorTile) continue;
        const a = Math.abs(i), b = Math.abs(j), ring = i*i + j*j;
        if (a < 2 && b < 2) continue;
        let tile;
        switch (terrain) {
          case 'water': tile = Math.abs(j - Math.round(Math.sin(i * 0.45 + variant) * 2)) < 3 && a > 1 ? waterTile : 0; break;
          case 'tombs': tile = a % 5 === 3 && b % 5 <= 1 ? pillarTile : 0; break;
          case 'rift': tile = Math.abs(i - Math.round(j / 3)) <= 1 && b > 1 ? pitTile : 0; break;
          case 'ring': case 'seal': tile = ring >= 18 && ring <= 35 && a > 1 && b > 0 ? pitTile : ring < 14 ? carvedTile : 0; break;
          case 'gate': tile = b % 5 === 3 && a >= 2 + (j > 0 ? 1 : 0) && a < rx-1 ? pillarTile : 0; break;
          case 'wind': tile = a % 6 === 3 && (i*j > 0 ? j > -2 : j < 2) && b < rz-2 ? pillarTile : 0; break;
          case 'scales': tile = (i + 2*j + variant) % 7 === 0 ? (a > 3 && b % 3 === 1 ? pillarTile : carvedTile) : 0; break;
          case 'bowls': tile = a % 5 === 2 && b % 5 === 2 ? pillarTile : ring % 12 === 0 ? carvedTile : 0; break;
          case 'eye': tile = Math.abs(i*i + 3*j*j - 30) < 12 || j === 0 ? carvedTile : 0; break;
          case 'sun': tile = Math.abs(ring-22) < 7 || a === b || j === 0 ? carvedTile : 0; break;
          case 'stars': tile = (i*i + 3*j + variant) % 11 === 0 ? carvedTile : 0; break;
          case 'altar': tile = b === rz-3 && a <= 3 ? pillarTile : b === 2 && a < 4 ? carvedTile : 0; break;
        }
        if (tile) paint(x+i,z+j,tile);
      }
    }
    const rooms = [];
    for (let row = 0; row < roomRows; row++) for (let col = 0; col < roomColumns; col++) {
      const p = [col * roomPitch + 10 + random(6), row * roomPitch + 10 + random(6)];
      const rx = 7 + random(4), rz = 7 + random(4);
      chamber(p, rx, rz, 1 + random(5));
      furnish(p, rx, rz, random(7));
      rooms.push(p);
    }
    // A spanning tree reaches every chamber; additional links form local loops.
    const linked = new Set();
    const links = i => [i % roomColumns ? i-1 : -1, i % roomColumns < roomColumns-1 ? i+1 : -1,
      i-roomColumns, i+roomColumns].filter(j => j >= 0 && j < rooms.length);
    const edgeKey = (a,b) => Math.min(a,b) * rooms.length + Math.max(a,b);
    const visited = new Set([0]), stack = [0];
    function connect(a,b) {
      linked.add(edgeKey(a,b));
      corridor(rooms[a],rooms[b], terrain === 'gate' || terrain === 'rift' || random(3) ? 1 : 2);
    }
    while (stack.length) {
      const a = stack[stack.length-1], choices = links(a).filter(b => !visited.has(b));
      if (!choices.length) { stack.pop(); continue; }
      const b = choices[random(choices.length)];
      visited.add(b); stack.push(b); connect(a,b);
    }
    rooms.forEach((_,a) => {
      for (const b of links(a)) if (b > a && !linked.has(edgeKey(a,b)) && random(4) !== 0) connect(a,b);
    });
    const entryCol = Math.floor(data.entryX * roomColumns / 1000);
    const exitCol = Math.floor((data.exitX ?? 500) * roomColumns / 1000);
    const north = rooms[entryCol], south = rooms[(roomRows-1)*roomColumns + exitCol];
    const portalColumn = x => Math.floor(x * columns / 1000);
    const end = [portalColumn(data.exitX ?? 500),rows-4];
    const entryCell = [portalColumn(data.entryX),3];
    chamber(entryCell, 4, 3, 1); chamber(end, last ? 8 : 4, 3, 1);
    corridor(entryCell,north); corridor(south,end);
    const entry = center(...entryCell), exit = last ? null : center(...end);
    const west = rooms[(1 + floor % 2) * roomColumns + 1];
    const east = rooms[(2 - floor % 2) * roomColumns + roomColumns - 2];
    const middle = floor === 1 ? north : rooms[2 * roomColumns + 3 + floor % 2];
    const groupCells = [west, east, floor === 3 ? south : last ? north : middle];
    const arena = groupCells[2];
    chamber(arena, floor === 3 ? 6 : 3, floor === 3 ? 6 : 3, 1);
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
        roster: [[lead, 0, 0, data.leadArt?.[i]], ['stalker', -1.15, 0.9], ['stalker', 1.15, -0.9]],
        ...special, ...wedge,
      };
    });
    if (floor === 1) {
      encounterAnchors.push({
        id: 'b1-entrance', name: '入口巡游者', x: entry.x + 1.2, z: entry.z + 8.4,
        wakeRange: 7.2, leash: 8, roster: [['stalker', 0, 0]],
      });
    }
    // Populate alternating side chambers with the local wing's regular enemies.
    // The three authored encounters keep their IDs and progression rules.
    rooms.forEach((p, i) => {
      if ((i + floor) % 3 || groupCells.includes(p) || p === north || p === south) return;
      const wing = i % roomColumns < roomColumns / 2 ? 0 : 1;
      const leadName = data.groups[wing];
      const lead = /蝠|影/.test(leadName) ? 'slinger' : /傀/.test(leadName) ? 'guard' :
        /螭|鳞/.test(leadName) ? 'charger' : 'stalker';
      encounterAnchors.push({ id: 'b' + floor + '-room-' + i, name: leadName, patrol: true,
        ...center(...p), wakeRange: 7, leash: 9,
        roster: [[lead, 0, 0, data.leadArt[wing]], ['stalker', 1.15, -0.9]] });
    });
    const layout = {
      id: 'ash-dungeon-' + floor, floor, terrain, title: '第 ' + floor + ' 层 · ' + name,
      bounds: { minX: 0, maxX: columns * cellSize, minZ: 0, maxZ: rows * cellSize },
      designScale, entrance, exit: down, spawn: landing, encounterAnchors, storySpot,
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
      const from = new Int32Array(tiles.length).fill(-1);
      const queue = new Uint32Array(tiles.length);
      let tail = 1;
      queue[0] = start;
      from[start] = start;
      for (let head = 0; head < tail && from[endCell] === -1; head++) {
        const current = queue[head], cx = current % columns, cz = Math.floor(current / columns);
        for (const [dx, dz] of neighbors) {
          const next = indexOf(cx + dx, cz + dz);
          if (from[next] !== -1 || !passable(tileAt(cx + dx, cz + dz))) continue;
          from[next] = current;
          queue[tail++] = next;
        }
      }
      if (from[endCell] === -1) return [];
      const path = [];
      for (let i = endCell; i !== start; i = from[i]) path.push(center(i % columns, Math.floor(i / columns)));
      path.push(center(start % columns, Math.floor(start / columns)));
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
        for (let z = 0; z < rows; z++) for (let x = 0; x < columns; x++) {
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
    const lanternColor = 0xffd7aa;
    const lanternIntensity = 3.35;
    // 照明逐渐淡出到战斗视野之外。敌人可见范围仍由 lightRange 控制。
    const light = new THREE.PointLight(lanternColor, lanternIntensity, lightRange + 3, 2);
    const white = new THREE.Color(0xfffaf0);
    light.castShadow = true;
    light.shadow.mapSize.set(512, 512);
    light.shadow.camera.near = 0.18;
    light.shadow.camera.far = light.distance;
    light.shadow.bias = -0.001;
    light.shadow.normalBias = 0.035;
    light.position.set(layout.spawn.x, 2.35, layout.spawn.z);
    group.add(light);
    const deep = layout.floor > 10;
    const stone = deep ? 0x717575 : 0x817564;
    const colors = {
      floor: stone, alternate: deep ? 0x606768 : 0x6a6055, wall: deep ? 0x666d70 : 0x736b62,
      carving: deep ? 0x9b7657 : 0x9c8770, water: 0x3f6263, stonework: 0x888073,
      mark: 0xb08c5f, stairs: 0xa49879, cloth: 0x8e5345, bronze: 0x81694f,
    };
    const stonePalette = {
      water: [0x626962, 0x53645f], wind: [0x676e73, 0x515a61], rift: [0x615e60, 0x47454b],
      tombs: [0x827667, 0x615d57], stars: [0x5e6575, 0x474f62], sun: [0x867557, 0x69604d],
      scales: [0x70786b, 0x555e54], seal: [0x605c65, 0x4b4c55],
    };
    if (stonePalette[layout.terrain]) [colors.floor, colors.alternate] = stonePalette[layout.terrain];
    const batches = new Map();
    function block(kind, x, y, z, width, height, depth, cast = false, angle = 0) {
      const key = kind + ':' + cast;
      if (!batches.has(key)) batches.set(key, { kind, cast, blocks: [] });
      batches.get(key).blocks.push({ x, y, z, width, height, depth, angle });
    }
    const chunkSize = 12;
    function terrainChunk(cx, cz) {
      for (let z = Math.max(0,cz*chunkSize); z < Math.min(rows,(cz+1)*chunkSize); z++) {
        for (let x = Math.max(0,cx*chunkSize); x < Math.min(columns,(cx+1)*chunkSize); x++) {
          const tile = tileAt(x, z), p = center(x, z);
          if (passable(tile)) {
            const kind = tile === waterTile ? 'water' : (x + z * 7 + layout.floor) % 5 === 0 ? 'alternate' : 'floor';
            block(kind, p.x, -0.15, p.z, 2, 0.3, 2);
            if (tile === carvedTile) block('carving', p.x, 0.008, p.z, 1.94, 0.015, 0.08);
          } else if (tile === pillarTile || (tile === 0 && neighbors.some(([dx, dz]) => passable(tileAt(x + dx, z + dz))))) {
            const pillar = tile === pillarTile;
            const tomb = pillar && layout.terrain === 'tombs';
            const height = tomb ? 0.93 : pillar ? 2.15 : 1.53 + ((x * 7 + z * 3) % 4) * 0.1;
            block(pillar ? 'stonework' : 'wall', p.x, height / 2, p.z, 2, height, 2, true);
            block(pillar ? 'carving' : 'alternate', p.x, height - 0.32, p.z, 2.005, 0.045, 2.005);
            if (tomb) {
              block('carving', p.x, 1.01, p.z, 1.83, 0.16, 1.92);
              block('mark', p.x, 1.1, p.z, 0.12, 0.045, 1.12);
            } else if (pillar && layout.terrain === 'wind') {
              block('alternate', p.x, height + 0.15, p.z, 0.55, 0.3, 1.5);
            } else if (pillar && layout.terrain === 'bowls') {
              for (const side of [-1, 1]) {
                block('bronze', p.x + side * 0.62, height + 0.1, p.z, 0.12, 0.2, 1.35);
                block('bronze', p.x, height + 0.1, p.z + side * 0.62, 1.35, 0.2, 0.12);
              }
            }
          } else if (tile === pitTile) {
            block('alternate', p.x, -1.35, p.z, 2, 0.25, 2);
          }
        }
      }
      const chunk = new THREE.Group();
      flush(chunk);
      return chunk;
    }
    function stairs(point, descending) {
      for (let i = 0; i < 5; i++) {
        const y = descending ? 0.13 - i * 0.022 : 0.04 + i * 0.025;
        block('stairs', point.x, y / 2, point.z + (i - 2) * 0.32, 2.45, y, 0.31);
      }
      for (const dx of [-1.42, 1.42]) block('stonework', point.x + dx, 0.57, point.z, 0.3, 1.14, 0.35, true);
      const marker = new THREE.PointLight(descending ? 0xe8b178 : 0xb9cecb, 0.7, 4.8, 2);
      marker.position.set(point.x, 1.45, point.z);
      group.add(marker);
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
      const focal = layout.terrain === 'seal' ? layout.storySpot : middle;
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
    const materials = Object.fromEntries(Object.entries(colors).map(([kind,color]) =>
      [kind,new THREE.MeshStandardMaterial({ color, roughness: kind === 'water' ? 0.33 : 0.95 })]));
    function flush(parent) {
      for (const { kind, cast, blocks } of batches.values()) {
        const material = materials[kind];
        const mesh = new THREE.InstancedMesh(geometry, material, blocks.length);
        blocks.forEach(({ x, y, z, width, height, depth, angle }, index) => {
          transform.position.set(x, y, z);
          transform.scale.set(width, height, depth);
          transform.rotation.y = angle;
          transform.updateMatrix();
          mesh.setMatrixAt(index, transform.matrix);
        });
        mesh.castShadow = cast;
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        parent.add(mesh);
      }
      batches.clear();
    }
    flush(group);
    const chunks = new Map();
    let currentX, currentZ;
    function showTerrain(x,z) {
      const cx = Math.floor(x / (chunkSize * cellSize)), cz = Math.floor(z / (chunkSize * cellSize));
      if (cx === currentX && cz === currentZ) return;
      currentX = cx; currentZ = cz;
      for (const chunk of chunks.values()) chunk.visible = false;
      for (let j = Math.max(0,cz-1); j <= Math.min(Math.ceil(rows/chunkSize)-1,cz+1); j++) {
        for (let i = Math.max(0,cx-1); i <= Math.min(Math.ceil(columns/chunkSize)-1,cx+1); i++) {
          const key = i + j * Math.ceil(columns/chunkSize);
          if (!chunks.has(key)) {
            const chunk = terrainChunk(i,j);
            chunks.set(key,chunk); group.add(chunk);
          }
          chunks.get(key).visible = true;
        }
      }
      for (const [key, chunk] of chunks) {
        if (chunk.visible) continue;
        group.remove(chunk);
        for (const mesh of chunk.children) mesh.dispose();
        chunks.delete(key);
      }
    }
    showTerrain(layout.spawn.x,layout.spawn.z);
    return {
      group, light,
      update(_dt, _camera, x, z, _height, seconds = 0) {
        showTerrain(x,z);
        light.position.set(x, 2.35, z);
        const seal = layout.floor === 40 && layout.storySpot;
        if (seal) {
          const proximity = Math.max(0, 1 - Math.hypot(x - seal.x, z - seal.z) / lightRange);
          const flare = Math.pow(Math.max(0, Math.sin(seconds * 1.55)), 5) * proximity;
          light.intensity = lanternIntensity + flare * 0.38;
          light.color.setHex(lanternColor).lerp(white, flare * 0.26);
        }
      },
    };
  }

  root.AshDungeon = {
    get(floor, returning) {
      const data = root.AshDungeonData[floor - 1];
      return data && build(data, returning);
    },
  };
})(globalThis);
