(function (root) {
  'use strict';

  const layout = root.AshCrossingLayout;
  const { bounds, playerRadius } = layout;
  const box = ({ x, z, width, depth, height }, bottom = 0) => [
    x - width / 2, bottom, z - depth / 2, x + width / 2, bottom + height, z + depth / 2,
  ];
  const colliders = [
    ...[...layout.walls, ...layout.fences, ...layout.tents, ...layout.landmarks].map(item => ({ id: item.id, box: box(item) })),
    ...layout.boulders.map(([x, z, size], i) => ({ id: `boulder-${i}`, box: box({ x, z, width: size * 0.88, depth: size * 0.7, height: size * 0.76 }) })),
    ...layout.graves.map(([x, z], i) => ({ id: `grave-${i}`, box: box({ x, z, width: 0.7, depth: 1.15, height: 0.92 }) })),
    ...layout.trees.map(([x, z, height], i) => ({ id: `tree-${i}`, box: box({ x, z, width: height * 0.15, depth: height * 0.15, height }) })),
    ...layout.lights.map(([x, z, height], i) => ({ id: `torch-${i}`, box: box({ x: x + 0.03, z, width: 0.18, depth: 0.18, height }) })),
  ];

  const bucketSize = 4;
  const bucketColumns = Math.ceil((bounds.maxX - bounds.minX) / bucketSize);
  const bucketRows = Math.ceil((bounds.maxZ - bounds.minZ) / bucketSize);
  const collisionBuckets = Array.from({ length: bucketColumns * bucketRows }, () => []);
  const bucketColumn = x => Math.max(0, Math.min(bucketColumns - 1, Math.floor((x - bounds.minX) / bucketSize)));
  const bucketRow = z => Math.max(0, Math.min(bucketRows - 1, Math.floor((z - bounds.minZ) / bucketSize)));
  for (const collider of colliders) {
    const b = collider.box;
    const endColumn = bucketColumn(b[3] + playerRadius), endRow = bucketRow(b[5] + playerRadius);
    for (let row = bucketRow(b[2] - playerRadius); row <= endRow; row++) {
      for (let column = bucketColumn(b[0] - playerRadius); column <= endColumn; column++) {
        collisionBuckets[row * bucketColumns + column].push(collider);
      }
    }
  }

  function isBlocked(x, z, radius = playerRadius) {
    if (x - radius < bounds.minX || x + radius > bounds.maxX || z - radius < bounds.minZ || z + radius > bounds.maxZ) return true;
    const nearby = radius <= playerRadius ? collisionBuckets[bucketRow(z) * bucketColumns + bucketColumn(x)] : colliders;
    for (const { box: b } of nearby) {
      const dx = Math.max(b[0] - x, x - b[3], 0);
      const dz = Math.max(b[2] - z, z - b[5], 0);
      if (dx * dx + dz * dz <= radius * radius) return true;
    }
    return false;
  }

  function move(x, z, dx, dz, radius = playerRadius) {
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.16));
    for (let step = 0; step < steps; step++) {
      const nx = x + dx / steps, nz = z + dz / steps;
      if (!isBlocked(nx, z, radius)) x = nx;
      if (!isBlocked(x, nz, radius)) z = nz;
    }
    return { x, z };
  }

  function canWalkSegment(from, to) {
    const dx = to.x - from.x, dz = to.z - from.z;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.12));
    for (let i = 1; i <= steps; i++) {
      const x = from.x + dx * i / steps;
      const z = from.z + dz * i / steps;
      // 实际移动逐轴处理，拐角也要用同样的碰撞顺序检查。
      if (isBlocked(x, from.z + dz * (i - 1) / steps) || isBlocked(x, z)) return false;
    }
    return true;
  }

  const cellSize = 0.5;
  const columns = Math.floor((bounds.maxX - bounds.minX) / cellSize) + 1;
  const rows = Math.floor((bounds.maxZ - bounds.minZ) / cellSize) + 1;
  const navigationCells = new Array(columns * rows);
  const steps = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

  function navigationCell(column, row) {
    const id = row * columns + column;
    if (!navigationCells[id]) {
      const x = bounds.minX + column * cellSize, z = bounds.minZ + row * cellSize;
      navigationCells[id] = { id, column, row, x, z, blocked: isBlocked(x, z) };
    }
    return navigationCells[id];
  }

  function cellNear(point, requireClearSegment) {
    const column = Math.round((point.x - bounds.minX) / cellSize);
    const row = Math.round((point.z - bounds.minZ) / cellSize);
    let nearest = null, distance = Infinity;
    for (let j = Math.max(0, row - 4); j <= Math.min(rows - 1, row + 4); j++) {
      for (let i = Math.max(0, column - 4); i <= Math.min(columns - 1, column + 4); i++) {
        const cell = navigationCell(i, j);
        const gap = Math.hypot(cell.x - point.x, cell.z - point.z);
        if (cell.blocked || gap >= distance || (requireClearSegment && !canWalkSegment(point, cell))) continue;
        nearest = cell;
        distance = gap;
      }
    }
    return nearest;
  }

  function findPath(x, z, targetX, targetZ) {
    const from = { x, z };
    const target = {
      x: Math.max(bounds.minX + playerRadius, Math.min(bounds.maxX - playerRadius, targetX)),
      z: Math.max(bounds.minZ + playerRadius, Math.min(bounds.maxZ - playerRadius, targetZ)),
    };
    if (canWalkSegment(from, target)) return [target];
    const start = cellNear(from, true), end = cellNear(target, false);
    if (!start || !end) return [];

    const cost = new Float64Array(navigationCells.length).fill(Infinity);
    const parent = new Int32Array(navigationCells.length).fill(-1);
    const queued = new Uint8Array(navigationCells.length);
    const estimate = cell => Math.hypot(cell.x - end.x, cell.z - end.z);
    const open = [start];
    const score = new Float64Array(navigationCells.length);
    cost[start.id] = 0;
    score[start.id] = estimate(start);
    queued[start.id] = 1;
    let closest = start, closestGap = score[start.id];
    while (open.length) {
      let index = 0;
      for (let i = 1; i < open.length; i++) if (score[open[i].id] < score[open[index].id]) index = i;
      const cell = open[index];
      open[index] = open[open.length - 1];
      open.pop();
      queued[cell.id] = 0;
      const gap = estimate(cell);
      if (gap < closestGap) { closest = cell; closestGap = gap; }
      if (cell === end) break;
      for (const [dx, dz] of steps) {
        const column = cell.column + dx, row = cell.row + dz;
        if (column < 0 || column >= columns || row < 0 || row >= rows) continue;
        const next = navigationCell(column, row);
        const nextCost = cost[cell.id] + cellSize * (dx && dz ? Math.SQRT2 : 1);
        if (next.blocked || nextCost >= cost[next.id] || !canWalkSegment(cell, next)) continue;
        parent[next.id] = cell.id;
        cost[next.id] = nextCost;
        score[next.id] = nextCost + estimate(next);
        if (!queued[next.id]) { queued[next.id] = 1; open.push(next); }
      }
    }
    if (closest === start && start !== end) return [];

    const raw = [];
    for (let id = closest.id; id >= 0; id = parent[id]) raw.push(navigationCells[id]);
    raw.reverse();
    if (closest === end && canWalkSegment(end, target)) raw.push(target);
    const path = [];
    let origin = from;
    for (let i = 0; i < raw.length; i++) {
      while (i + 1 < raw.length && canWalkSegment(origin, raw[i + 1])) i++;
      const point = raw[i];
      path.push({ x: point.x, z: point.z });
      origin = point;
    }
    return path;
  }

  // Sight tests use visual bounds. Movement always uses the independent colliders above.
  function intersectsSegment(b, from, to) {
    let enter = 0, leave = 1;
    for (let axis = 0; axis < 3; axis++) {
      const delta = to[axis] - from[axis];
      if (Math.abs(delta) < 1e-6) {
        if (from[axis] < b[axis] || from[axis] > b[axis + 3]) return false;
        continue;
      }
      const a = (b[axis] - from[axis]) / delta, c = (b[axis + 3] - from[axis]) / delta;
      enter = Math.max(enter, Math.min(a, c));
      leave = Math.min(leave, Math.max(a, c));
      if (enter > leave) return false;
    }
    return leave > 0.0001 && enter < 1;
  }

  function areaAt(x, z) {
    if (Math.hypot(x - layout.exit.x, z - layout.exit.z) <= layout.exit.radius) return layout.exit;
    return layout.areas.find(area => area.id !== 'moor' && Math.abs(x - area.x) <= area.width / 2 && Math.abs(z - area.z) <= area.depth / 2)
      || layout.areas.find(area => area.id === 'moor');
  }

  function create(THREE, scene) {
    const group = new THREE.Group();
    group.name = layout.id;
    scene.add(group);

    let seed = layout.seed;
    function random() {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
    const mix = (a, b, t) => a + (b - a) * t;
    const smooth = (lo, hi, v) => {
      const t = clamp((v - lo) / (hi - lo), 0, 1);
      return t * t * (3 - 2 * t);
    };
    const makeGroup = (parent = group) => {
      const child = new THREE.Group();
      parent.add(child);
      return child;
    };
    function mesh(parent, geometry, material, x, y, z) {
      const object = new THREE.Mesh(geometry, material);
      object.position.set(x, y, z);
      object.castShadow = object.receiveShadow = true;
      parent.add(object);
      return object;
    }
    const cube = new THREE.BoxGeometry(1, 1, 1);
    function block(parent, mat, x, y, z, w, h, d) {
      const object = mesh(parent, cube, mat, x, y, z);
      object.scale.set(w, h, d);
      return object;
    }
    const cylinder = new THREE.CylinderGeometry(1, 1, 1, 7);
    const branch = new THREE.CylinderGeometry(0.6, 1, 1, 6);
    const up = new THREE.Vector3(0, 1, 0);
    function beam(parent, mat, a, b, radius, geometry = branch) {
      const direction = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const object = mesh(parent, geometry, mat, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
      object.scale.set(radius, direction.length(), radius);
      object.quaternion.setFromUnitVectors(up, direction.normalize());
      return object;
    }

    // Grayscale textures carry fine grain. World-space colors provide the larger terrain patches.
    function grain(contrast, streaks = false) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 256;
      const ctx = canvas.getContext('2d');
      const pixels = ctx.createImageData(256, 256);
      for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
        const value = 211 + contrast * (random() - 0.5)
          + 11 * Math.sin(x * Math.PI / 16 + 1.8 * Math.sin(y * Math.PI / 64)) + 9 * Math.cos(y * Math.PI / 8 + x * Math.PI / 32);
        const i = (y * 256 + x) * 4;
        pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = value;
        pixels.data[i + 3] = 255;
      }
      ctx.putImageData(pixels, 0, 0);
      for (let i = 0; i < 3200; i++) {
        const g = random() > 0.61 ? 250 : 48;
        ctx.fillStyle = `rgba(${g},${g},${g},${random() * 0.42})`;
        ctx.fillRect(random() * 256, random() * 256, 0.5 + random() * 3, 0.5 + random() * (streaks ? 14 : 2));
      }
      const texture = new THREE.CanvasTexture(canvas);
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.anisotropy = 8;
      return texture;
    }
    const grit = grain(48), fibers = grain(40, true);
    const paint = hex => new THREE.Color(hex).convertSRGBToLinear();
    const material = (color, map = grit, extra = {}) => new THREE.MeshStandardMaterial({
      color: paint(color), map, roughness: 0.95, ...extra,
    });
    const mortar = material(0x343533), stone = [0x61605a, 0x777365, 0x4c504a, 0x555952, 0x69675c].map(color => material(color));
    const wood = material(0x57453b, fibers), darkWood = material(0x332f2b, fibers);
    const iron = material(0x383c3d, grit, { roughness: 0.7, metalness: 0.3 });
    const moss = material(0x54563a), bark = material(0x494039, fibers);
    const crevice = material(0x151617, null), slate = material(0x3a4546);
    const rubble = new THREE.DodecahedronGeometry(0.62, 0);
    const boulder = new THREE.IcosahedronGeometry(0.68, 0);
    const shadow = new THREE.PlaneGeometry(1, 1);
    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = glowCanvas.height = 96;
    const glowContext = glowCanvas.getContext('2d');
    const gradient = glowContext.createRadialGradient(48, 48, 0, 48, 48, 48);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.42, 'rgba(255,255,255,.38)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    glowContext.fillStyle = gradient;
    glowContext.fillRect(0, 0, 96, 96);
    const glow = new THREE.CanvasTexture(glowCanvas);
    const contactMat = new THREE.MeshBasicMaterial({ color: paint(0x111514), map: glow, transparent: true, opacity: 0.52, depthWrite: false });
    const contacts = makeGroup();
    function contact(x, z, width, depth) {
      const patch = mesh(contacts, shadow, contactMat, x, 0.014, z);
      patch.rotation.x = -Math.PI / 2;
      patch.scale.set(width, depth, 1);
      patch.renderOrder = 1;
    }

    const segments = layout.paths.flatMap(path => path.points.slice(1).map(([x, z], i) => {
      const [ax, az] = path.points[i];
      return { ax, az, dx: x - ax, dz: z - az, length2: (x - ax) ** 2 + (z - az) ** 2, width: path.width };
    }));
    function roadDistance(x, z) {
      let min = Infinity;
      for (const s of segments) {
        const t = clamp(((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.length2, 0, 1);
        min = Math.min(min, Math.hypot(x - s.ax - s.dx * t, z - s.az - s.dz * t) - s.width);
      }
      return min;
    }
    const terrain = new THREE.PlaneGeometry(124, 116, 204, 190);
    terrain.rotateX(-Math.PI / 2);
    terrain.translate(39, 0, 33);
    const pos = terrain.attributes.position;
    const uv = terrain.attributes.uv;
    const soil = paint(0x4c5140), wet = paint(0x34423c), road = paint(0x74604a);
    const edge = paint(0x26312e), color = new THREE.Color();
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const lichen = 0.48 + Math.sin(x * 0.29 - z * 0.42) * 0.24 + Math.cos(z * 0.77 + x * 0.31) * 0.21;
      const scuff = Math.sin(x * 2 + Math.sin(z * 0.8) * 1.9) * 0.29 + Math.cos(z * 1.43 + x) * 0.28;
      const distance = roadDistance(x, z) + scuff;
      const camp = 1 - smooth(4.5, 10, Math.hypot(x - 64, (z - 50) * 1.13));
      color.copy(soil).lerp(wet, clamp(lichen, 0, 1));
      color.lerp(road, Math.max(camp * 0.65, 1 - smooth(-0.85, 0.86, distance)));
      const margin = Math.min(x - bounds.minX, bounds.maxX - x, z - bounds.minZ, bounds.maxZ - z);
      color.lerp(edge, 1 - smooth(-6, 2.5, margin));
      color.multiplyScalar(0.84 + random() * 0.25 + scuff * 0.17);
      color.toArray(colors, i * 3);
      uv.setXY(i, x / 4.8, z / 4.8);
    }
    terrain.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    mesh(group, terrain, material(0xffffff, grit, { vertexColors: true, bumpMap: grit, bumpScale: 0.07 }), 0, 0, 0).castShadow = false;

    const occluders = [];
    function occluder(spec, parts, bottom = 0) {
      const object = makeGroup();
      object.name = spec.id;
      occluders.push({ object, parts: parts || [box(spec, bottom)], meshes: [], opacity: 1 });
      return object;
    }
    function masonry(parent, x, z, w, d, h) {
      block(parent, mortar, x, (h - 0.32) / 2, z, w - 0.12, h - 0.32, d - 0.1);
      const alongX = w >= d, length = alongX ? w : d;
      const rows = Math.ceil(h / 0.66), layer = h / rows;
      for (let row = 0; row < rows; row++) {
        let cursor = -length / 2;
        while (cursor < length / 2 - 0.025) {
          const size = Math.min(length / 2 - cursor, mix(0.48, 1.5, random()));
          const offset = cursor + size / 2;
          const top = row === rows - 1;
          const blockHeight = top ? layer * mix(0.45, 0.97, random()) : layer * mix(0.88, 0.97, random());
          const thickness = (alongX ? d : w) * mix(0.9, 1.1, random());
          const mat = stone[Math.floor(random() * stone.length)];
          const rock = block(parent, mat, x + (alongX ? offset : 0), row * layer + blockHeight / 2, z + (alongX ? 0 : offset),
            alongX ? size * 0.98 : thickness, blockHeight, alongX ? thickness : size * 0.98);
          if (top) rock.rotation.y = (random() - 0.5) * 0.18;
          cursor += size;
        }
      }
    }
    function arch(parent, x, z, spring, radius, thickness, depth, from = 0, to = Math.PI) {
      const wedges = 13;
      for (let i = 0; i < wedges; i++) {
        const angle = mix(from, to, (i + 0.5) / wedges);
        const r = radius + thickness / 2;
        const voussoir = block(parent, stone[i % stone.length], x + Math.cos(angle) * r, spring + Math.sin(angle) * r, z,
          thickness, 2 * r * Math.sin((to - from) / (2 * wedges)) * 0.99, depth);
        voussoir.rotation.z = angle;
      }
    }
    const detail = makeGroup();
    const waterDetails = makeGroup();
    const pooledWater = material(0x414c46, null, { roughness: 0.24, metalness: 0.08 });
    const wetMud = material(0x443e33, grit, { roughness: 0.67 });
    for (const [x, z, w, d] of layout.puddles) {
      const shape = new THREE.Shape();
      for (let i = 0; i < 19; i++) {
        const angle = i * Math.PI * 2 / 19;
        const r = 0.82 + random() * 0.3;
        const px = Math.cos(angle) * w * r / 2, pz = Math.sin(angle) * d * r / 2;
        if (i === 0) shape.moveTo(px, pz); else shape.lineTo(px, pz);
      }
      const puddle = new THREE.ShapeGeometry(shape);
      const angle = -0.53 + random() * 0.56;
      const bank = mesh(waterDetails, puddle, wetMud, x, 0.012, z);
      bank.rotation.set(-Math.PI / 2, 0, angle);
      bank.scale.set(1.13, 1.52, 1);
      const surface = mesh(waterDetails, puddle, pooledWater, x, 0.02, z);
      surface.rotation.copy(bank.rotation);
    }
    for (const wall of layout.walls) {
      const { id, x, z, width: w, depth: d, height: h } = wall;
      const wallTop = id === 'tower' ? 5.5 : h;
      const parts = [box({ ...wall, height: wallTop })];
      if (id === 'tower') parts.push(box({ ...wall, height: 3, width: 3.45, depth: 3.55 }, wallTop));
      const parent = h > 2 ? occluder(wall, parts) : detail;
      masonry(parent, x, z, w, d, wallTop);
      contact(x, z, w + 1.8, d + 1.6);
      if (id === 'tower') {
        block(parent, stone[1], x, 5.5, z, 4.55, 0.24, 4.8);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          const pier = block(parent, stone[sx === sz ? 0 : 2], x + sx * 1.57, 6.63, z + sz * 1.65, 0.72, 2.75, 0.8);
          pier.rotation.z = sx * (sz === 1 ? 0.045 : -0.025);
        }
        block(parent, stone[1], x, 7.93, z + 1.65, 3.88, 0.48, 0.82);
        block(parent, stone[2], x + 1.52, 8.23, z - 0.42, 0.8, 0.83, 2.8);
        beam(parent, darkWood, [x - 1.6, 7.65, z], [x + 1.6, 7.65, z], 0.16, cylinder);
        mesh(parent, new THREE.CylinderGeometry(0.31, 0.62, 0.8, 10), material(0x796040, grit, { metalness: 0.32 }), x, 7.06, z);
        mesh(parent, rubble, iron, x, 6.57, z).scale.setScalar(0.28);
        block(parent, crevice, x + w / 2 + 0.045, 3.3, z + 0.14, 0.045, 1.45, 0.45);
      }
      if (id === 'crypt-front') {
        const face = z + d / 2 + 0.19;
        block(parent, stone[2], x, 0.11, face + 0.25, 3.4, 0.22, 0.95);
        block(parent, crevice, x, 1.09, face, 2.02, 1.97, 0.11);
        mesh(parent, new THREE.CylinderGeometry(1.02, 1.02, 0.11, 24), crevice, x, 2.0, face).rotation.x = Math.PI / 2;
        arch(parent, x, face, 2, 1.03, 0.37, 0.43);
        for (const side of [-1, 1]) block(parent, stone[1], x + side * 1.21, 1.05, face, 0.37, 1.99, 0.43);
        for (let i = -3; i <= 3; i++) {
          const dx = i * 0.27;
          const height = 1.88 + Math.sqrt(1 - dx * dx);
          block(parent, iron, x + dx, height / 2, face + 0.07, 0.09, height, 0.09);
        }
        block(parent, iron, x, 1.28, face + 0.12, 1.98, 0.12, 0.1);
      }
      if (id.startsWith('chapel-')) {
        const alongX = w > d;
        for (const side of [-1, 1]) {
          block(parent, stone[2], x + (alongX ? side * (w / 2 - 0.19) : 0), 1.64,
            z + (alongX ? 0 : side * (d / 2 - 0.29)), alongX ? 0.42 : w + 0.43, 3.3, alongX ? d + 0.44 : 0.55);
        }
      }
    }
    const archParts = Array.from({ length: 7 }, (_, i) => {
      const angle = (i + 0.5) * Math.PI / 7;
      return box({ x: 18 + Math.cos(angle) * 2.0, z: 20.5, width: 0.79, depth: 1.16, height: 0.86 }, 2.93 + Math.sin(angle) * 2.0);
    });
    arch(occluder({ id: 'chapel-arch' }, archParts), 18, 20.5, 3.35, 1.79, 0.43, 1.16);

    // Walkable flagstones leave the nave, doorway and north stair on the same collision plane.
    for (let x = 12.6; x < 24; x += 1.15) for (let z = 10.8; z < 20.6; z += 0.87) {
      if (random() < 0.18) continue;
      const tile = block(detail, stone[Math.floor(random() * stone.length)], x + (random() - 0.5) * 0.18, 0.005, z, 1.05, 0.048, 0.79);
      tile.rotation.y = (random() - 0.5) * 0.12;
    }
    for (const z of [20.9, 21.28, 21.66]) block(detail, stone[0], 18, 0.045, z, 3.63, 0.11, 0.34);

    function tentCloth(parent, mat, x, z, w, d, h) {
      const roof = new THREE.BufferGeometry();
      const vertices = [];
      const floor = 0.45, eaves = h * 0.61;
      for (const side of [-1, 1]) {
        const a = [x, h, z - d * 0.55], b = [x, h * 0.94, z + d * 0.55];
        const c = [x + side * w / 2, eaves, z - d * 0.52], e = [x + side * w / 2, eaves * 0.9, z + d * 0.52];
        vertices.push(...a, ...c, ...b, ...c, ...e, ...b);
        const f = [c[0], floor, c[2]], g = [e[0], floor, e[2]];
        vertices.push(...c, ...f, ...e, ...f, ...g, ...e);
        vertices.push(...a, ...f, ...c, ...b, ...e, ...g);
        vertices.push(...b, ...g, ...[x + side * 0.37, floor, z + d / 2]);
        vertices.push(...a, ...[x, floor, z - d / 2], ...f);
        beam(parent, wood, a, c, 0.038);
        beam(parent, wood, b, e, 0.041);
        beam(parent, iron, e, [e[0] + side * 0.95, 0.04, e[2] + 0.45], 0.021);
        beam(parent, iron, c, [c[0] + side * 0.85, 0.04, c[2] - 0.38], 0.021);
      }
      roof.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      const texcoords = [];
      for (let i = 0; i < vertices.length; i += 3) texcoords.push((vertices[i] - x + vertices[i + 2] - z) / w, (vertices[i + 1] + vertices[i + 2] - z) / d);
      roof.setAttribute('uv', new THREE.Float32BufferAttribute(texcoords, 2));
      roof.computeVertexNormals();
      mesh(parent, roof, mat, 0, 0, 0);
      block(parent, darkWood, x, 0.2, z, w, 0.35, d);
      block(parent, crevice, x, h * 0.33, z + d * 0.45, w * 0.68, h * 0.64, 0.22);
      beam(parent, wood, [x, 0, z + d * 0.55], [x, h + 0.23, z + d * 0.55], 0.075);
      beam(parent, wood, [x, h + 0.18, z - d * 0.57], [x, h - 0.05, z + d * 0.65], 0.075);
    }
    for (const tent of layout.tents) {
      const { x, z, height, width, depth } = tent;
      tentCloth(occluder(tent), material(tent.color, fibers, { side: THREE.DoubleSide }), x, z, width, depth, height);
      contact(x, z, width + 1.9, depth + 1.8);
    }
    for (const fence of layout.fences) {
      const { id, x, z, width: w, depth: d, height: h } = fence;
      const parent = h > 1.8 ? occluder(fence) : detail;
      const across = w > d, length = across ? w : d;
      const count = Math.max(1, Math.ceil(length / 0.58));
      for (let i = 0; i < count; i++) {
        const pos = (i + 0.5) / count * length - length / 2;
        const postH = h * mix(0.79, 1, random());
        const px = x + (across ? pos : 0), pz = z + (across ? 0 : pos);
        const radius = Math.min(length / count * 0.44, id === 'gate-post' ? 0.36 : 0.19);
        const post = beam(parent, i % 3 === 0 ? darkWood : wood, [px, 0, pz], [px + (random() - 0.5) * 0.21, postH, pz + (random() - 0.5) * 0.2], radius);
        mesh(parent, new THREE.ConeGeometry(radius * 0.76, 0.31, 5), wood, post.position.x, postH + 0.105, post.position.z);
      }
      if (count > 1) for (const y of [h * 0.36, h * 0.71]) block(parent, darkWood, x, y, z, across ? w : 0.54, 0.16, across ? 0.54 : d);
      contact(x, z, w + 1.1, d + 1.1);
    }

    const brokenRoof = occluder({ id: 'chapel-roof', x: 22.9, z: 15, width: 3.25, depth: 5.8, height: 1.25 }, null, 4.0);
    for (let i = 0; i < 13; i++) {
      const z = 12.3 + i * 0.43;
      if (i > 8 && random() < 0.38) continue;
      const length = mix(1.8, 3.1, random());
      const slat = block(brokenRoof, i % 3 ? slate : darkWood, 24.25 - length / 2, 4.27 + length * 0.14, z, length, 0.13, 0.46);
      slat.rotation.z = -0.32;
      if (i % 4 === 0) beam(brokenRoof, wood, [24.32, 4.18, z], [24.32 - length - 0.32, 4.28 + length * 0.29, z], 0.087);
    }
    const cloth = material(0x56362c, fibers, { side: THREE.DoubleSide });
    const banner = new THREE.BufferGeometry();
    banner.setAttribute('position', new THREE.Float32BufferAttribute([
      -0.48, 0, 0, -0.48, -1.2, 0.07, 0, -1.64, 0.09, -0.48, 0, 0, 0, -1.64, 0.09, 0.46, 0, 0,
      0, -1.64, 0.09, 0.46, -1.28, 0.04, 0.46, 0, 0,
    ], 3));
    banner.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 0, 0.3, 0.5, 0, 0, 1, 0.5, 0, 1, 1, 0.5, 0, 1, 0.3, 1, 1], 2));
    banner.computeVertexNormals();
    const eastFacade = occluders.find(item => item.object.name === 'chapel-front-east').object;
    beam(eastFacade, iron, [21.1, 3.7, 21.2], [22.6, 3.7, 21.2], 0.052, cylinder);
    mesh(eastFacade, banner, cloth, 21.85, 3.68, 21.22);
    block(eastFacade, material(0x9b784e, fibers), 21.85, 3.07, 21.36, 0.12, 0.54, 0.025);
    block(eastFacade, material(0x9b784e, fibers), 21.85, 3.17, 21.36, 0.47, 0.09, 0.025);

    for (const item of layout.landmarks) {
      const { kind, x, z, width: w, depth: d } = item;
      const parent = item.height > 2 ? occluder(item) : detail;
      contact(x, z, w + 1.2, d + 1.15);
      if (kind === 'crates') {
        for (const [dx, dz, y, size] of [[-0.46, 0, 0, 0.96], [0.56, -0.18, 0, 0.99], [-0.46, -0.14, 0.93, 0.61]]) {
          block(parent, wood, x + dx, y + size / 2, z + dz, size, size, size);
          for (const side of [-1, 1]) block(parent, darkWood, x + dx + side * size * 0.37, y + size / 2, z + dz + size * 0.5, 0.11, size, 0.065);
        }
      } else if (kind === 'cart') {
        block(parent, darkWood, x, 0.62, z, w, 0.19, d - 0.42).rotation.z = 0.12;
        for (const side of [-1, 1]) {
          block(parent, wood, x, 0.93, z + side * 0.89, 2.8, 0.48, 0.13).rotation.z = 0.12;
          const wz = z + side * 1.09;
          mesh(parent, new THREE.TorusGeometry(0.69, 0.084, 7, 14), iron, x - 0.15, 0.69, wz);
          for (let i = 0; i < 3; i++) {
            const spoke = block(parent, wood, x - 0.15, 0.69, wz, 1.29, 0.10, 0.13);
            spoke.rotation.z = i * Math.PI / 3 + side * 0.18;
          }
        }
      } else if (kind === 'altar' || kind === 'shrine') {
        block(parent, stone[2], x, 0.15, z, w, 0.3, d);
        block(parent, kind === 'shrine' ? stone[0] : mortar, x, 0.57, z, w * 0.74, 0.69, d * 0.69);
        block(parent, stone[1], x, 1, z, w * 0.93, 0.22, d * 0.87);
        if (kind === 'shrine') {
          block(parent, stone[2], x, 1.65, z - 0.34, 0.83, 1.14, 0.36);
          block(parent, stone[1], x, 2.22, z - 0.33, 0.50, 0.50, 0.38).rotation.z = Math.PI / 4;
          block(parent, iron, x, 1.69, z - 0.115, 0.13, 0.59, 0.1);
          block(parent, iron, x, 1.76, z - 0.11, 0.46, 0.095, 0.11);
        }
      } else {
        for (let i = 0; i < 11; i++) {
          const a = i * Math.PI * 2 / 11;
          mesh(parent, rubble, stone[i % stone.length], x + Math.cos(a) * 0.83, 0.13, z + Math.sin(a) * 0.83).scale.set(0.41, 0.31, 0.42);
        }
        for (const a of [0.1, 1.1, 2.1]) beam(parent, darkWood, [x - Math.cos(a) * 0.57, 0.12, z - Math.sin(a) * 0.57], [x + Math.cos(a) * 0.57, 0.32, z + Math.sin(a) * 0.57], 0.13, cylinder);
      }
    }

    for (const [x, z, size] of layout.boulders) {
      const rock = mesh(detail, boulder, stone[Math.floor(random() * stone.length)], x, size * 0.31, z);
      rock.scale.set(size * 0.76, size * 0.69, size * 0.65);
      rock.rotation.set(random() * 0.4, random() * 6.28, random() * 0.24);
      contact(x, z, size * 2.15, size * 1.7);
    }
    for (const [x, z] of layout.graves) {
      const tall = 0.62 + random() * 0.44;
      const mat = stone[Math.floor(random() * stone.length)];
      block(detail, mortar, x, 0.07, z + 0.22, 0.7, 0.12, 1.07).rotation.y = (random() - 0.5) * 0.22;
      const headstone = block(detail, mat, x, tall / 2, z - 0.21, 0.54, tall, 0.24);
      headstone.rotation.z = (random() - 0.5) * 0.35;
      mesh(detail, rubble, mat, x - headstone.rotation.z * tall * 0.48, tall - 0.08, z - 0.21).scale.set(0.47, 0.35, 0.22);
      block(detail, slate, x, tall * 0.62, z - 0.075, 0.23, 0.042, 0.025);
      contact(x, z, 1.41, 1.65);
    }

    function tree(parent, x, z, h) {
      const lean = (random() - 0.5) * h * 0.37;
      const joints = [[x, 0, z], [x + lean * 0.55, h * 0.43, z + 0.1], [x + lean, h * 0.75, z - h * 0.07],
        [x + lean * 1.25, h, z - h * 0.12]];
      for (let i = 1; i < joints.length; i++) beam(parent, bark, joints[i - 1], joints[i], h * [0.074, 0.051, 0.028][i - 1]);
      for (let i = 0; i < 5; i++) {
        const a = i * 2.36 + random() * 0.8, c = Math.cos(a), s = Math.sin(a);
        const start = i === 0 ? joints[2] : i < 3 ? joints[1] : [joints[2][0], h * 0.59, z];
        const length = mix(0.23, 0.48, random()) * h;
        const elbow = [start[0] + c * length * 0.57, start[1] + length * 0.3, start[2] + s * length * 0.62];
        const tip = [start[0] + c * length, start[1] + length * 0.85, start[2] + s * length];
        beam(parent, bark, start, elbow, h * 0.034);
        beam(parent, bark, elbow, tip, h * 0.018);
        beam(parent, darkWood, elbow, [elbow[0] - s * length * 0.42, elbow[1] + length * 0.66, elbow[2] + c * length * 0.44], h * 0.014);
        if (i < 4) beam(parent, bark, [x, h * 0.1, z], [x + c * h * 0.21, 0.02, z + s * h * 0.21], h * 0.041);
      }
    }
    const plants = makeGroup();
    for (const [x, z, h] of layout.trees) {
      tree(detail, x, z, h);
      contact(x, z, h * 0.73, h * 0.69);
    }
    for (let i = 0; i < 59; i++) {
      const side = i % 4, spread = random();
      const x = side < 2 ? (side ? bounds.maxX + 2.9 : bounds.minX - 2.9) + (random() - 0.5) * 0.55 : mix(1, 77, spread);
      const z = side < 2 ? mix(3, 65, spread) : (side === 2 ? bounds.minZ - 2.9 : bounds.maxZ + 2.9) + (random() - 0.5) * 0.55;
      // The peripheral rocks sit outside the player boundary and close off the distant silhouette.
      const scale = mix(0.8, 2.3, random());
      const rock = mesh(detail, boulder, stone[i % stone.length], x, scale * 0.26, z);
      rock.scale.set(scale * 1.5, scale, scale * 1.4);
      rock.rotation.y = random() * 6.3;
      if (i % 3 === 0) tree(detail, x, z, mix(3.0, 6.1, random()));
    }
    const grassMat = [material(0x5f6141), material(0x6d6746), material(0x3b4638)];
    const grass = new THREE.BufferGeometry();
    const blades = [0, 0, 0, 0.085, 0, 0.044, 0.19, 0.59, 0.08, -0.07, 0, -0.03, 0, 0, 0, -0.13, 0.39, 0.1,
      0, 0, 0, 0.036, 0, -0.07, 0.025, 0.48, -0.18];
    const twoSided = [...blades];
    for (let i = 0; i < blades.length; i += 9) twoSided.push(...blades.slice(i + 6, i + 9), ...blades.slice(i + 3, i + 6), ...blades.slice(i, i + 3));
    grass.setAttribute('position', new THREE.Float32BufferAttribute(twoSided, 3));
    grass.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: twoSided.length / 3 }, (_, i) => [i % 2, i % 3 === 2 ? 1 : 0]).flat(), 2));
    grass.computeVertexNormals();
    for (let i = 0; i < 4550; i++) {
      const x = random() * 78, z = random() * 67;
      const distance = roadDistance(x, z);
      if (isBlocked(x, z, 0.16) || (x > 12 && x < 24 && z > 10 && z < 21)) continue;
      if (distance < -0.55) {
        if (random() < 0.16) {
          const chip = mesh(plants, rubble, stone[i % stone.length], x, 0.025, z);
          chip.scale.set(mix(0.04, 0.23, random()), 0.035, mix(0.06, 0.18, random()));
        }
        continue;
      }
      if (random() > 0.17 + 0.43 * Math.sin(x * 0.34 + z * 0.4) ** 2 && distance > 1.6) continue;
      const clump = mesh(plants, grass, grassMat[i % grassMat.length], x, 0, z);
      clump.scale.setScalar(mix(0.48, 1.23, random()));
      clump.rotation.y = random() * 6.3;
      if (i % 11 === 0) mesh(plants, rubble, moss, x, 0.045, z).scale.set(0.29, 0.13, 0.25);
    }

    const fireGeometry = new THREE.ConeGeometry(0.29, 1, 7);
    const ember = new THREE.MeshBasicMaterial({ color: paint(0xffd181), toneMapped: false });
    const orange = new THREE.MeshBasicMaterial({ color: paint(0xff8f39), toneMapped: false });
    const flames = [];
    const lights = [];
    const mist = [];
    for (const [x, z, w, d, opacity] of [[35, 22, 23, 11, 0.16], [50, 30, 30, 12, 0.17], [19, 34, 27, 11, 0.15],
      [1, 12, 27, 23, 0.43], [44, 4, 41, 15, 0.31], [78, 41, 23, 30, 0.36], [36, 62, 45, 20, 0.37], [71, 63, 30, 16, 0.38]]) {
      const mat = new THREE.MeshBasicMaterial({ color: paint(0x606f70), map: glow, transparent: true, opacity, depthWrite: false });
      const patch = mesh(group, shadow, mat, x, 0.067, z);
      patch.rotation.x = -Math.PI / 2;
      patch.scale.set(w, d, 1);
      patch.castShadow = false;
      patch.renderOrder = 2;
      mist.push({ patch, x, z, opacity });
    }
    function addFire(x, z, y, large) {
      const radius = large ? 5.4 : 3.3;
      const patch = mesh(group, shadow, new THREE.MeshBasicMaterial({ color: paint(0xf38b43), opacity: large ? 0.52 : 0.34,
        map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), x, 0.075, z);
      patch.rotation.x = -Math.PI / 2;
      patch.scale.set(radius, radius, 1);
      patch.castShadow = false;
      patch.renderOrder = 3;
      const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: paint(0xffa34c), opacity: large ? 0.46 : 0.31,
        depthWrite: false, blending: THREE.AdditiveBlending }));
      aura.position.set(x, y + 0.38, z);
      aura.scale.setScalar(large ? 3.2 : 2.05);
      group.add(aura);
      const count = large ? 7 : 3;
      for (let i = 0; i < count; i++) {
        const size = large ? mix(0.5, 1.24, random()) : mix(0.31, 0.62, random());
        const px = x + (random() - 0.5) * (large ? 0.89 : 0.25), pz = z + (random() - 0.5) * (large ? 0.86 : 0.25);
        const fire = mesh(group, fireGeometry, i % 3 === 0 ? ember : orange, px, y, pz);
        fire.castShadow = false;
        flames.push({ mesh: fire, y, size, phase: random() * TAU });
      }
      lights.push({ x, z, y: y + 0.33, large });
    }
    const TAU = 2 * Math.PI;
    const campfire = layout.landmarks.find(item => item.kind === 'fire');
    addFire(campfire.x, campfire.z, 0.22, true);
    const sparks = Array.from({ length: 18 }, () => {
      const spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: paint(0xffaa57), depthWrite: false, blending: THREE.AdditiveBlending }));
      group.add(spark);
      return { spark, phase: random(), drift: (random() - 0.5) * 1.4, scale: 0.05 + random() * 0.17 };
    });
    for (const [x, z, y] of layout.lights) {
      beam(detail, darkWood, [x, 0, z], [x + 0.06, y, z], 0.089, cylinder);
      mesh(detail, new THREE.CylinderGeometry(0.25, 0.12, 0.2, 7), iron, x + 0.045, y, z);
      addFire(x + 0.045, z, y + 0.065, false);
    }
    const pointLights = Array.from({ length: 3 }, () => {
      const light = new THREE.PointLight(0xffa35a, 0, 8, 2);
      group.add(light);
      return light;
    });
    const baked = root.Bake;
    for (const batch of [detail, plants, contacts, waterDetails, ...occluders.map(item => item.object)]) baked?.bakeGroup(batch);
    for (const batch of [plants, contacts, waterDetails]) for (const item of batch.children) item.castShadow = false;
    for (const item of contacts.children) item.renderOrder = 1;
    for (const item of occluders) {
      item.meshes = item.object.children.filter(child => child.isMesh);
      const materials = new Map();
      for (const child of item.meshes) {
        if (!materials.has(child.material)) materials.set(child.material, child.material.clone());
        child.material = materials.get(child.material);
      }
      item.materials = [...materials.values()];
    }
    group.updateMatrixWorld(true);

    const direction = new THREE.Vector3(), eye = new THREE.Vector3(), target = new THREE.Vector3(), origin = new THREE.Vector3();
    const ray = new THREE.Raycaster();
    const samples = [0.23, 0.53, 0.81].map(relativeHeight => ({ relativeHeight, from: [0, 0, 0], to: [0, 0, 0], direction: new THREE.Vector3(), length: 0 }));
    const hits = [];
    const nearestLights = [...lights];
    function update(dt, camera, x, z, heroHeight = 2.35, seconds = 0) {
      camera.getWorldPosition(eye);
      camera.getWorldDirection(direction);
      for (const sample of samples) {
        target.set(x, heroHeight * sample.relativeHeight, z);
        if (camera.isOrthographicCamera) {
          sample.length = clamp(origin.copy(target).sub(eye).dot(direction) - camera.near, 0, 24);
          origin.copy(target).addScaledVector(direction, -sample.length);
        } else {
          origin.copy(eye);
          sample.length = target.distanceTo(origin);
        }
        sample.direction.copy(target).sub(origin).normalize();
        origin.toArray(sample.from);
        target.toArray(sample.to);
      }
      for (const { spark, phase, drift, scale } of sparks) {
        const rise = (seconds * 0.53 + phase) % 1;
        spark.position.set(campfire.x + drift * rise, 0.38 + rise * 2.6, campfire.z + Math.sin(phase * 68 + rise * 3) * rise * 0.58);
        spark.material.opacity = (1 - rise) * 0.83;
        spark.scale.setScalar(scale);
      }
      for (const item of occluders) {
        const occluded = samples.some(sample => {
          if (!item.parts.some(bounds => intersectsSegment(bounds, sample.from, sample.to))) return false;
          ray.set(origin.fromArray(sample.from), sample.direction);
          ray.far = Math.max(0, sample.length - 0.035);
          hits.length = 0;
          ray.intersectObjects(item.meshes, false, hits);
          return hits.length > 0;
        });
        const opacity = root.AdventureOcclusion.nextOpacity(item.opacity, occluded, dt);
        if (opacity === item.opacity) continue;
        item.opacity = opacity;
        root.AdventureOcclusion.applyOpacity(item.meshes, item.materials, opacity);
      }
      for (const f of flames) {
        const pulse = 0.82 + 0.21 * Math.sin(f.phase + seconds * 13) + 0.12 * Math.cos(f.phase * 3 + seconds * 21);
        f.mesh.scale.set(f.size * 0.77, f.size * pulse, f.size * 0.77);
        f.mesh.position.y = f.y + f.size * pulse * 0.34;
        f.mesh.rotation.z = 0.17 * Math.sin(f.phase + seconds * 7.7);
      }
      mist.forEach(({ patch, x: px, z: pz, opacity }, i) => {
        patch.position.set(px + Math.sin(seconds * 0.17 + i) * 1.45, 0.067, pz + Math.cos(seconds * 0.13 + i) * 0.8);
        patch.material.opacity = opacity * (0.93 + 0.07 * Math.sin(seconds * 0.28 + i));
      });
      for (const light of lights) light.distance = (light.x - x) ** 2 + (light.z - z) ** 2;
      nearestLights.sort((a, b) => a.distance - b.distance);
      pointLights.forEach((light, i) => {
        const source = nearestLights[i];
        light.position.set(source.x, source.y, source.z);
        light.distance = source.large ? 10 : 6.5;
        light.intensity = (source.large ? 2.9 : 1.35) * (0.91 + 0.09 * Math.sin(seconds * 12 + i * 3));
      });
    }

    return { group, update };
  }

  root.AshCrossing = { layout, colliders, isBlocked, move, findPath, canWalkSegment, areaAt, create };
})(globalThis);
