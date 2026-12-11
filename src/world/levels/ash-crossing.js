(function (root) {
  'use strict';

  const layout = root.AshCrossingLayout;
  const { bounds, playerRadius } = layout;
  const box = ({ x, z, width, depth, height }, bottom = 0) => [
    x - width / 2, bottom, z - depth / 2, x + width / 2, bottom + height, z + depth / 2,
  ];
  const colliders = [
    ...[...layout.walls, ...layout.fences, ...layout.tents, ...layout.landmarks].map(item => ({ id: item.id, box: box(item) })),
    ...layout.graves.map(([x, z], i) => ({ id: `grave-${i}`, box: box({ x, z, width: 0.7, depth: 1.15, height: 0.92 }) })),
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

  let activeTent = null;
  let homeObstacles = [];
  function setTent(tent, obstacles = []) {
    activeTent = tent;
    homeObstacles = obstacles;
    navigationCells.fill(undefined);
  }
  function tentDoor(tent) {
    return { x: tent.x, z: tent.z + tent.depth / 2 + 0.62 };
  }
  function isBlocked(x, z, radius = playerRadius) {
    if (activeTent) {
      return Math.abs(x - activeTent.x) + radius > activeTent.width / 2 ||
        Math.abs(z - activeTent.z) + radius > activeTent.depth / 2 ||
        homeObstacles.some(item => Math.hypot(x - item.x, z - item.z) < radius + item.radius);
    }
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
    const limits = activeTent ? { minX: activeTent.x - activeTent.width / 2, maxX: activeTent.x + activeTent.width / 2,
      minZ: activeTent.z - activeTent.depth / 2, maxZ: activeTent.z + activeTent.depth / 2 } : bounds;
    const target = {
      x: Math.max(limits.minX + playerRadius, Math.min(limits.maxX - playerRadius, targetX)),
      z: Math.max(limits.minZ + playerRadius, Math.min(limits.maxZ - playerRadius, targetZ)),
    };
    if (canWalkSegment(from, target)) return [target];
    const start = cellNear(from, true), end = cellNear(target, false);
    if (!start || !end) return [];

    const costs = new Map();
    const parents = new Map();
    function estimate(cell) {
      const dx = Math.abs(cell.x - end.x), dz = Math.abs(cell.z - end.z);
      return Math.max(dx,dz) + (Math.SQRT2 - 1) * Math.min(dx,dz);
    }
    const open = [];
    // Long trips span hundreds of fine-grid nodes. A binary heap also keeps
    // short click-to-walk queries independent of the total world dimensions.
    function enqueue(cell, cost) {
      const entry = { cell, cost, score: cost + 1.06 * estimate(cell) };
      let i = open.length;
      open.push(entry);
      while (i > 0) {
        const parent = (i - 1) >> 1;
        if (open[parent].score <= entry.score) break;
        open[i] = open[parent]; i = parent;
      }
      open[i] = entry;
    }
    function pop() {
      const first = open[0], last = open.pop();
      if (!open.length) return first;
      let i = 0;
      while (2*i+1 < open.length) {
        let child = 2*i+1;
        if (child+1 < open.length && open[child+1].score < open[child].score) child++;
        if (open[child].score >= last.score) break;
        open[i] = open[child]; i = child;
      }
      open[i] = last;
      return first;
    }
    costs.set(start.id, 0);
    enqueue(start, 0);
    let closest = start, closestGap = estimate(start);
    while (open.length) {
      const { cell, cost } = pop();
      if (cost > costs.get(cell.id)) continue;
      const gap = estimate(cell);
      if (gap < closestGap) { closest = cell; closestGap = gap; }
      if (cell === end) break;
      for (const [dx, dz] of steps) {
        const column = cell.column + dx, row = cell.row + dz;
        if (column < 0 || column >= columns || row < 0 || row >= rows) continue;
        const next = navigationCell(column, row);
        const nextCost = costs.get(cell.id) + cellSize * (dx && dz ? Math.SQRT2 : 1);
        if (next.blocked || nextCost >= (costs.get(next.id) ?? Infinity) || !canWalkSegment(cell, next)) continue;
        parents.set(next.id, cell.id);
        costs.set(next.id, nextCost);
        enqueue(next, nextCost);
      }
    }
    if (closest === start && start !== end) return [];

    const raw = [];
    for (let id = closest.id; id !== undefined; id = parents.get(id)) raw.push(navigationCells[id]);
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
    if (activeTent) return activeTent;
    if (Math.hypot(x - layout.exit.x, z - layout.exit.z) <= layout.exit.radius) return layout.exit;
    return layout.areas.find(area => area.id !== 'moor' && Math.abs(x - area.x) <= area.width / 2 && Math.abs(z - area.z) <= area.depth / 2)
      || layout.areas.find(area => area.id === 'moor');
  }

  function create(THREE, scene) {
    const group = new THREE.Group();
    const worldRoot = new THREE.Group();
    worldRoot.name = layout.id;
    group.name = 'crossing-outdoors';
    worldRoot.add(group);
    scene.add(worldRoot);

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
    const stone = [0x61605a, 0x777365, 0x4c504a, 0x555952, 0x69675c].map(color => material(color));
    const wood = material(0x57453b, fibers), darkWood = material(0x332f2b, fibers);
    const iron = material(0x383c3d, grit, { roughness: 0.7, metalness: 0.3 });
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
    const textures = new Map();
    function artTexture(key) {
      if (!textures.has(key)) {
        const texture = new THREE.TextureLoader().load(root.AshCrossingArt[key]);
        texture.encoding = THREE.sRGBEncoding;
        texture.anisotropy = 4;
        textures.set(key, texture);
      }
      return textures.get(key);
    }
    // Raycasting a painted plane also hits transparent sky between peaks.
    // Cache a small alpha mask per image, sampled only after a geometry hit.
    const coverage = new WeakMap();
    function coversPixel(hit) {
      const texture = hit.object.material.map, image = texture?.image;
      if (!hit.uv || !image || !hit.object.material.alphaTest) return true;
      if (!coverage.has(texture)) {
        const buffer = document.createElement('canvas');
        buffer.width = buffer.height = 192;
        const context = buffer.getContext('2d');
        context.drawImage(image, 0, 0, 192, 192);
        coverage.set(texture, context.getImageData(0, 0, 192, 192).data);
      }
      const u = clamp(Math.floor(hit.uv.x * 192), 0, 191);
      const v = clamp(Math.floor((1 - hit.uv.y) * 192), 0, 191);
      return coverage.get(texture)[(v * 192 + u) * 4 + 3] > 72;
    }
    const artMaterials = new Map();
    function artMaterial(key) {
      if (!artMaterials.has(key)) artMaterials.set(key, new THREE.MeshBasicMaterial({
        map: artTexture(key), alphaTest: 0.035, side: THREE.DoubleSide, toneMapped: false,
      }));
      return artMaterials.get(key);
    }
    const moor = artTexture('moor'), mud = artTexture('mud');
    mud.wrapS = mud.wrapT = THREE.MirroredRepeatWrapping;
    moor.wrapS = moor.wrapT = THREE.MirroredRepeatWrapping;
    const terrain = new THREE.PlaneGeometry(bounds.maxX - bounds.minX + 160, bounds.maxZ - bounds.minZ + 160, 320, 296);
    terrain.rotateX(-Math.PI / 2);
    terrain.translate((bounds.minX + bounds.maxX) / 2, 0, (bounds.minZ + bounds.maxZ) / 2);
    const pos = terrain.attributes.position;
    const uv = terrain.attributes.uv;
    const soil = paint(0xbabdb9), wet = paint(0x89989b), road = paint(0xb7aaa4);
    const edge = paint(0xa2acad), color = new THREE.Color();
    const colors = new Float32Array(pos.count * 3);
    const mudWeight = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const lichen = 0.48 + Math.sin(x * 0.29 - z * 0.42) * 0.24 + Math.cos(z * 0.77 + x * 0.31) * 0.21;
      const scuff = Math.sin(x * 2 + Math.sin(z * 0.8) * 1.9) * 0.29 + Math.cos(z * 1.43 + x) * 0.28;
      const distance = roadDistance(x, z) + scuff;
      const camp = 1 - smooth(4.5, 10, Math.hypot(x - 64, (z - 50) * 1.13));
      color.copy(soil).lerp(wet, clamp(lichen, 0, 1));
      mudWeight[i] = Math.max(camp * 0.73, 1 - smooth(-0.85, 0.86, distance));
      color.lerp(road, mudWeight[i]);
      const margin = Math.min(x - bounds.minX, bounds.maxX - x, z - bounds.minZ, bounds.maxZ - z);
      color.lerp(edge, 1 - smooth(-6, 2.5, margin));
      color.multiplyScalar(0.84 + random() * 0.25 + scuff * 0.17);
      color.toArray(colors, i * 3);
      uv.setXY(i, x / 7, z / 7);
    }
    terrain.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    terrain.setAttribute('mudWeight', new THREE.BufferAttribute(mudWeight, 1));
    const groundMaterial = material(0xffffff, moor, { vertexColors: true });
    groundMaterial.onBeforeCompile = shader => {
      shader.uniforms.mudMap = { value: mud };
      shader.vertexShader = 'attribute float mudWeight; varying float vMud;\n' + shader.vertexShader
        .replace('#include <uv_vertex>', '#include <uv_vertex>\n vMud = mudWeight;');
      shader.fragmentShader = 'uniform sampler2D mudMap; varying float vMud;\n' + shader.fragmentShader
        .replace('#include <map_fragment>', 'diffuseColor *= mix(mapTexelToLinear(texture2D(map, vUv)), mapTexelToLinear(texture2D(mudMap, vUv * 1.43)), vMud);');
    };
    mesh(group, terrain, groundMaterial, 0, 0, 0).castShadow = false;

    const occluders = [];
    function occluder(spec) {
      const object = makeGroup();
      object.name = spec.id;
      occluders.push({ object, meshes: [], opacity: 1 });
      return object;
    }
    const detail = makeGroup();
    const waterDetails = makeGroup();
    const pooledWater = material(0x657278, glow, { transparent: true, opacity: 0.34, depthWrite: false, roughness: 0.38 });
    const wetMud = material(0x202729, glow, { transparent: true, opacity: 0.4, depthWrite: false, roughness: 0.74 });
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
    const west = layout.walls.find(w => w.id === 'chapel-west').x;
    const east = layout.walls.find(w => w.id === 'chapel-east').x;
    const front = layout.walls.find(w => w.id === 'chapel-front-west').z;
    const back = layout.walls.find(w => w.id === 'crypt-front').z;
    const chapel = occluder({ id: 'chapel-exterior', x: (west + east) / 2, z: (front + back) / 2,
      width: east - west + 0.6, depth: front - back + 0.6, height: 9.2 });
    // Both paintings share a footprint. Fit their projected floor axes to the
    // entrance and rear wall, then lift wall pixels onto the relevant face.
    function chapelPainting(key, parent, isShell) {
      const width = isShell ? 924 : 850;
      const left = isShell ? 55 : 32, frontY = 773;
      const geo = new THREE.PlaneGeometry(1, 1, 68, 68);
      const pos = geo.attributes.position, uv = geo.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        const u = uv.getX(i) * width - left, v = (1 - uv.getY(i)) * 887 - frontY;
        const across = (0.70 * u + v) / (340 * 0.70 + 86);
        const along = (u - 340 * across) / 506;
        const x = west + across * (east - west), z = front - along * (front - back);
        const lift = isShell ? Math.max(0, Math.min(east + 0.16 - x, front + 0.16 - z)) : Math.max(0, west - x, back - z);
        pos.setXYZ(i, x + lift * 0.83, 0.06 + lift * Math.sqrt(2 / 3), z + lift * 1.17);
      }
      geo.computeVertexNormals();
      return mesh(parent, geo, artMaterial(key), 0, 0, 0);
    }
    const insideArt = chapelPainting('chapelOpen', group, false);
    insideArt.material = insideArt.material.clone();
    chapelPainting('chapelClosed', chapel, true);
    const wallFace = artMaterial('graveFace'), wallCap = artMaterial('graveCap');
    for (const wall of layout.walls.filter(w => w.id.startsWith('grave-'))) {
      const parent = occluder(wall);
      const across = wall.width > wall.depth;
      const length = Math.max(wall.width, wall.depth), count = Math.ceil(length / 2.8), step = length / count;
      for (let i = 0; i < count; i++) {
        const offset = step * (i + 0.5) - length / 2;
        const x = wall.x + (across ? offset : 0), z = wall.z + (across ? 0 : offset);
        block(parent, wallFace, x, wall.height / 2, z, across ? step : wall.width, wall.height, across ? wall.depth : step);
        block(parent, wallCap, x, wall.height, z, across ? step : wall.width + 0.12, 0.15, across ? wall.depth + 0.12 : step);
      }
    }
    function paintedProp(parent, key, x, z, width, height, frontOffset) {
      const prop = mesh(parent, new THREE.PlaneGeometry(width, height), artMaterial(key),
        x + frontOffset, height / 2 + 0.015, z + frontOffset);
      prop.rotation.y = Math.PI / 4;
      prop.castShadow = false;
      return prop;
    }
    // The room layer is a sibling of the outdoor map and is never drawn on it.
    const homeLayer = new THREE.Group();
    homeLayer.name = 'tent-interiors';
    worldRoot.add(homeLayer);
    const homes = root.createTentHomes(THREE, homeLayer, { artMaterial, paintedProp });
    const panelSamples = {
      tentAsh: [[109,78], [209,32], [271,150], [161,190]],
      tentMoss: [[100,101], [198,42], [265,176], [158,213]],
      tentRust: [[125,88], [207,39], [270,159], [151,221]],
    };
    function buildTent(tent) {
      const parent = occluder(tent), { x, z, width, depth, height } = tent;
      const cloth = material(0xe0e0db, artTexture(tent.art), { side: THREE.DoubleSide });
      const samples = panelSamples[tent.art];
      const point = (dx, y, dz) => [x + dx, y, z + dz];
      // Map only the stitched cloth in the painting onto a draped A-frame.
      // Each roof runs from its pegged hem on the ground to a sagging ridge.
      function sheet(columns, rows, vertex) {
        const geometry = new THREE.PlaneGeometry(1, 1, columns, rows);
        const pos = geometry.attributes.position, uv = geometry.attributes.uv;
        for (let i = 0; i < pos.count; i++) {
          const u = uv.getX(i), v = 1 - uv.getY(i);
          pos.setXYZ(i, ...vertex(u,v));
          const topX = mix(samples[0][0], samples[1][0], u), topY = mix(samples[0][1], samples[1][1], u);
          const hemX = mix(samples[3][0], samples[2][0], u), hemY = mix(samples[3][1], samples[2][1], u);
          uv.setXY(i, mix(topX, hemX, v) / 300, 1 - mix(topY, hemY, v) / 260);
        }
        geometry.computeVertexNormals();
        mesh(parent, geometry, cloth, 0, 0, 0);
      }
      for (const side of [-1, 1]) {
        sheet(14, 8, (u,v) => {
          const fold = Math.sin(Math.PI * v) * (0.07 * Math.cos(6 * Math.PI * u) - 0.12);
          const ridge = height - 0.29 * Math.sin(Math.PI * u);
          return point(side * (v * width / 2 + fold), ridge * (1 - v), depth * (0.5 - u));
        });
        for (const end of [-1, 1]) {
          sheet(6, 8, (u,v) => point(side * width / 2 * u * v, height * (1-v),
            end * (depth / 2 + 0.07 * Math.sin(Math.PI * u) * v)));
          const foot = point(side * width / 2, 0.035, end * depth / 2);
          const peg = point(side * (width / 2 + 0.28), 0.04, end * (depth / 2 + 0.22));
          beam(parent, darkWood, foot, peg, 0.035, cylinder);
          beam(parent, wood, peg, [peg[0] + side * 0.045, 0.3, peg[2]], 0.056, cylinder);
        }
      }
      for (const end of [-1, 1]) {
        const face = end * (depth / 2 + 0.045);
        beam(parent, darkWood, point(0, end > 0 ? height * 0.78 : 0, face),
          point(0, height + 0.18, face), 0.063, cylinder);
        for (const side of [-1,1]) beam(parent, wood, point(side * width / 2, 0.035, face),
          point(0, height + 0.08, face), 0.038, cylinder);
      }
      const flap = material(0xa9a29a, artTexture(tent.art), { side: THREE.DoubleSide });
      const drape = new THREE.PlaneGeometry(1, 1, 8, 8);
      const vertices = drape.attributes.position, texcoords = drape.attributes.uv;
      for (let i = 0; i < vertices.count; i++) {
        const u = texcoords.getX(i), v = texcoords.getY(i);
        vertices.setXYZ(i, x + (u - 0.5) * (1.7 - 1.15 * v), v * height * 0.66,
          z + depth / 2 + 0.11 + 0.04 * Math.cos(u * 4 * Math.PI) * (1 - v));
        texcoords.setXY(i, (samples[0][0] + 34 * u + 29 * (1-v)) / 300,
          1 - (samples[0][1] + 19 + 49 * (1-v)) / 260);
      }
      drape.computeVertexNormals();
      mesh(parent, drape, flap, 0, 0, 0);
      block(parent, darkWood, x, 0.045, z + depth / 2 + 0.16, 1.55, 0.09, 0.49);
      contact(x, z, width * 1.28, depth * 1.28);
    }
    for (const tent of layout.tents) {
      buildTent(tent);
    }
    for (const fence of layout.fences) {
      const { id, x, z, width: w, depth: d, height: h } = fence;
      const parent = occluder(fence);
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

    for (const item of layout.landmarks) {
      const { kind, x, z, width: w, depth: d } = item;
      const parent = occluder(item);
      contact(x, z, w + 1.2, d + 1.15);
      if (kind === 'crates' || kind === 'cart') {
        paintedProp(parent, kind, x, z, kind === 'cart' ? 3.8 : 2.35, kind === 'cart' ? 2.55 : 2.3, 0.3);
      } else if (kind === 'shrine') {
        block(parent, stone[2], x, 0.15, z, w, 0.3, d);
        block(parent, stone[0], x, 0.57, z, w * 0.74, 0.69, d * 0.69);
        block(parent, stone[1], x, 1, z, w * 0.93, 0.22, d * 0.87);
        block(parent, stone[2], x, 1.65, z - 0.34, 0.83, 1.14, 0.36);
        block(parent, stone[1], x, 2.22, z - 0.33, 0.50, 0.50, 0.38).rotation.z = Math.PI / 4;
        block(parent, iron, x, 1.69, z - 0.115, 0.13, 0.59, 0.1);
        block(parent, iron, x, 1.76, z - 0.11, 0.46, 0.095, 0.11);
      } else {
        paintedProp(parent, 'embers', x, z, 2.25, 1.04, 0.25);
      }
    }

    const graveArt = ['graveTall', 'graveLow', 'graveCross'];
    layout.graves.forEach(([x, z], index) => {
      const tall = index % 3 === 0;
      const grave = occluder({ id: 'grave-' + index, x, z, width: 1.8, depth: 1.3, height: tall ? 2.25 : 1.36 });
      paintedProp(grave, graveArt[index % 3], x, z, tall ? 1.7 : 1.2, tall ? 2.25 : 1.36, 0.24);
      contact(x, z, 1.55, 1.6);
    });

    const spirit = layout.spirit;
    paintedProp(occluder({ id: 'watcher', ...spirit, width: 1.6, depth: 0.8, height: 2.75 }),
      'spirit', spirit.x, spirit.z, 1.85, 3.05, 0);
    for (const area of layout.areas.filter(a => a.id === 'graves' || a.id === 'camp')) {
      const soilMat = new THREE.MeshBasicMaterial({ map: artTexture(area.id === 'camp' ? 'campSoil' : 'graveSoil'),
        transparent: true, opacity: 0.40, depthWrite: false, toneMapped: false });
      for (let i = 0; i < 48; i++) {
        const x = area.x + (random() - 0.5) * area.width, z = area.z + (random() - 0.5) * area.depth;
        const patch = mesh(group, shadow, soilMat, x, 0.009, z);
        patch.rotation.x = -Math.PI / 2;
        patch.rotation.z = -0.35 + random() * 0.7;
        patch.renderOrder = -4;
        patch.scale.set(4 + random() * 5, 3 + random() * 4, 1);
        patch.castShadow = false;
        if (roadDistance(x,z) > 1 && !isBlocked(x,z,0.1)) paintedProp(detail, 'sedge', x,z,1.2,0.65,0);
      }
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
      const patch = mesh(group, shadow, new THREE.MeshBasicMaterial({ color: paint(0xeaa059), opacity: large ? 0.21 : 0.15,
        map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), x, 0.075, z);
      patch.rotation.x = -Math.PI / 2;
      patch.scale.set(radius, radius, 1);
      patch.castShadow = false;
      patch.renderOrder = 3;
      const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: paint(0xf4ab67), opacity: large ? 0.34 : 0.22,
        depthWrite: false, blending: THREE.AdditiveBlending }));
      aura.position.set(x, y + 0.38, z);
      aura.scale.setScalar(large ? 3.2 : 2.05);
      group.add(aura);
      const count = large ? 7 : 3;
      for (let i = 0; i < count; i++) {
        const size = large ? mix(0.16, 0.49, random()) : mix(0.31, 0.62, random());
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
      const torch = occluder({ id: 'torch-' + x + '-' + z });
      if (x >= 50) {
        paintedProp(torch, 'witchLamp', x, z, 0.94, y + 1.1, 0);
        lights.push({ x, z, y, cold: true });
        continue;
      }
      beam(torch, darkWood, [x, 0, z], [x + 0.06, y, z], 0.089, cylinder);
      mesh(torch, new THREE.CylinderGeometry(0.25, 0.12, 0.2, 7), iron, x + 0.045, y, z);
      addFire(x + 0.045, z, y + 0.065, false);
    }
    const pointLights = Array.from({ length: 3 }, () => {
      const light = new THREE.PointLight(0xffb476, 0, 8, 2);
      group.add(light);
      return light;
    });
    const baked = root.Bake;
    for (const batch of [detail, contacts, waterDetails, ...occluders.map(item => item.object)]) baked?.bakeGroup(batch);
    for (const batch of [contacts, waterDetails]) for (const item of batch.children) item.castShadow = false;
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
    // Painted silhouettes need matching alpha masks in the directional shadow pass.
    group.traverse(object => {
      if (object.isMesh && object.material.alphaTest > 0 && object.material.map) {
        object.customDepthMaterial = new THREE.MeshDepthMaterial({
          depthPacking: THREE.RGBADepthPacking, map: object.material.map, alphaTest: object.material.alphaTest,
        });
      }
    });
    group.updateMatrixWorld(true);

    const chapelCover = occluders.find(item => item.object === chapel);
    for (const item of occluders) {
      const visual = new THREE.Box3().setFromObject(item.object);
      item.bounds = [...visual.min.toArray(), ...visual.max.toArray()];
      item.shadowOpacity = { value: 1 };
      for (const mesh of item.meshes) {
        const depth = mesh.customDepthMaterial ?? new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
        // Screen-door transparency in the shadow map lets soft shadows follow
        // the cover instead of snapping off at the first frame of its fade.
        depth.onBeforeCompile = shader => {
          shader.uniforms.coverOpacity = item.shadowOpacity;
          shader.fragmentShader = 'uniform float coverOpacity;\n' + shader.fragmentShader
            .replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n' +
              'if (fract(dot(floor(gl_FragCoord.xy), vec2(0.7548777, 0.5698403))) > coverOpacity) discard;');
        };
        mesh.customDepthMaterial = depth;
      }
    }
    const direction = new THREE.Vector3(), eye = new THREE.Vector3(), target = new THREE.Vector3(), origin = new THREE.Vector3();
    const ray = new THREE.Raycaster();
    const samples = [0.23, 0.53, 0.81].map(relativeHeight => ({ relativeHeight, from: [0, 0, 0], to: [0, 0, 0], direction: new THREE.Vector3(), length: 0 }));
    const hits = [];
    const nearestLights = [...lights];
    function update(dt, camera, x, z, heroHeight = 2.35, seconds = 0) {
      const inside = x > west && x < east && z > back && z <= front;
      group.visible = !activeTent;
      homeLayer.visible = !!activeTent;
      homes.update(dt, activeTent, x, z);
      if (camera.isOrthographicCamera) {
        const campView = Math.max(0, 1 - Math.hypot(x - 62, z - 50) / 22);
        const graveView = Math.max(0, 1 - Math.hypot(x - 45, z - 22) / 15);
        const targetZoom = activeTent ? 1.18 : 1 + 0.26 * Math.max(campView, graveView);
        const zoom = THREE.MathUtils.lerp(camera.zoom, targetZoom, 1 - Math.exp(-5 * dt));
        if (Math.abs(targetZoom - camera.zoom) > 0.0001) {
          camera.zoom = Math.abs(targetZoom - zoom) < 0.001 ? targetZoom : zoom;
          camera.updateProjectionMatrix();
        }
      }
      if (activeTent) return;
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
        const occupied = item.object === chapel && inside;
        const occluded = occupied || samples.some(sample => {
          if (!intersectsSegment(item.bounds, sample.from, sample.to)) return false;
          ray.set(origin.fromArray(sample.from), sample.direction);
          ray.far = Math.max(0, sample.length - 0.035);
          hits.length = 0;
          ray.intersectObjects(item.meshes, false, hits);
          return hits.some(coversPixel);
        });
        const opacity = root.AdventureOcclusion.nextOpacity(item.opacity, occluded, dt);
        if (opacity === item.opacity) continue;
        item.opacity = opacity;
        for (const mesh of item.meshes) mesh.renderOrder = occupied && opacity < 1 ? 3 : 0;
        root.AdventureOcclusion.applyOpacity(item.meshes, item.materials, opacity);
        item.shadowOpacity.value = opacity;
        for (const mesh of item.meshes) mesh.castShadow = true;
      }
      const shellOpacity = chapelCover.opacity;
      insideArt.visible = shellOpacity < 1;
      insideArt.material.opacity = Math.min(1, (1 - shellOpacity) / 0.72);
      insideArt.material.transparent = insideArt.material.opacity < 0.995;
      insideArt.castShadow = false;
      for (const f of flames) {
        const pulse = 0.85 + 0.14 * Math.sin(f.phase + seconds * 9) + 0.06 * Math.cos(f.phase * 3 + seconds * 15);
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
        light.color.setHex(source.cold ? 0x58d9d2 : 0xffb476);
        light.position.set(source.x, source.y, source.z);
        light.distance = source.large ? 10 : 6.5;
        light.intensity = (source.large ? 1.12 : 0.66) * (0.96 + 0.04 * Math.sin(seconds * 7 + source.x + source.z));
      });
    }

    return { group: worldRoot, update, homes };
  }

  root.AshCrossing = { layout, setTent, tentDoor, get activeTent() { return activeTent; }, colliders, isBlocked, move, findPath, canWalkSegment, areaAt, create };
})(globalThis);
