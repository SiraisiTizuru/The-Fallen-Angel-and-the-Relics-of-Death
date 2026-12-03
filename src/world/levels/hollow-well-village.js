(function (root) {
  'use strict';

  const layout = root.HollowWellVillageLayout;
  const { bounds, well, bridge, playerRadius } = layout;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  function riverAt(x) {
    const points = layout.river;
    for (let i = 1; i < points.length; i++) {
      const [bx, bz] = points[i], [ax, az] = points[i - 1];
      if (x <= bx) return az + (bz - az) * clamp((x - ax) / (bx - ax), 0, 1);
    }
    return points.at(-1)[1];
  }
  function hillAt(x, z) {
    return 4.7 * clamp((x - 266) / 45, 0, 1) * clamp((69 - z) / 43, 0, 1);
  }
  function bridgeAt(x, z, r = 0) {
    return Math.abs(x - bridge.x) + r < bridge.width / 2 && Math.abs(z - bridge.z) < bridge.depth / 2;
  }
  function heightAt(x, z) {
    const overlap = Math.abs(z - bridge.z) / (bridge.depth / 2);
    return bridgeAt(x, z) ? 1.4 * (1 - overlap ** 2) : hillAt(x, z);
  }
  const collider = (id, x, z, w, h, d, radius, turn = 0) => {
    const low = heightAt(x, z);
    const cos = Math.cos(turn), sin = Math.sin(turn), halfX = w / 2, halfZ = d / 2;
    const extentX = Math.abs(cos) * halfX + Math.abs(sin) * halfZ;
    const extentZ = Math.abs(sin) * halfX + Math.abs(cos) * halfZ;
    const box = [x - extentX, low, z - extentZ, x + extentX, low + h, z + extentZ];
    return { id, box, radius, oriented: turn === 0 ? undefined : { x, z, halfX, halfZ, cos, sin } };
  };
  const circle = (id, x, z, r, h) => collider(id, x, z, r * 2, h, r * 2, r);
  const colliders = [
    ...[...layout.houses, ...layout.facilities].map(h => collider(h.id, h.x, h.z, h.width + 0.24, h.wall + h.rise, h.depth + 0.22, undefined, h.turn)),
    ...layout.walls.map(w => collider(w.id, w.x, w.z, w.width, w.height, w.depth)),
    ...layout.trees.map((t, i) => circle(`tree-${i}`, t.x, t.z, t.size * 0.074, t.size)),
    ...layout.rocks.map(([x, z, r], i) => circle(`rock-${i}`, x, z, r * 0.49, r * 0.82)),
    ...layout.lanterns.map(([x, z], i) => circle(`lamp-${i}`, x, z, 0.14, 2.15)),
    ...[-1, 1].flatMap((side, a) => [-1, 1].map((sign, b) => circle(`well-support-${a}-${b}`, well.x + side * 2.06, well.z + sign * 0.82, 0.17, 3.85))),
    ...layout.stalls.map(s => collider(s.id, s.x, s.z, s.width, 2.82, s.depth)),
    ...layout.courts.flatMap((c, i) => [collider(`court-${i}-rail`, c.x - 2, c.z + 2.2, 2.9, 0.55, 0.19), circle(`court-${i}-barrel`, c.x + 1.32, c.z + 0.46, 0.47, 0.84)]),
    ...Array.from({ length: 20 }, (_, i) => collider('grave-' + i, layout.cemetery.x + (i % 5 - 2) * 2.1, layout.cemetery.z + (Math.floor(i / 5) - 1.7) * 1.38, 0.66, 0.74, 0.34)),
    ...[-1, 1].map(side => collider('bridge-parapet-' + side, bridge.x + side * (bridge.width / 2 - 0.22), bridge.z, 0.42, 2.2, bridge.depth)),
    circle(well.id, well.x, well.z, well.radius, 1.08),
    circle(layout.streetWell.id, layout.streetWell.x, layout.streetWell.z, layout.streetWell.radius, 1.05),
  ];

  function isBlocked(x, z, r = playerRadius) {
    if (x - r < bounds.minX || x + r > bounds.maxX || z - r < bounds.minZ || z + r > bounds.maxZ) return true;
    if (Math.abs(z - riverAt(x)) < layout.riverWidth + r && !bridgeAt(x, z, r)) return true;
    return colliders.some(({ box, radius, oriented }) => {
      if (x < box[0] - r || x > box[3] + r || z < box[2] - r || z > box[5] + r) return false;
      if (radius) return Math.hypot(x - box[0] - radius, z - box[2] - radius) <= r + radius;
      if (oriented) {
        const { x: cx, z: cz, cos, sin, halfX, halfZ } = oriented;
        const ox = x - cx, oz = z - cz;
        const dx = Math.max(Math.abs(ox * cos - oz * sin) - halfX, 0);
        const dz = Math.max(Math.abs(ox * sin + oz * cos) - halfZ, 0);
        return dx * dx + dz * dz <= r * r;
      }
      const dx = Math.max(box[0] - x, 0, x - box[3]);
      const dz = Math.max(box[2] - z, 0, z - box[5]);
      return dx * dx + dz * dz <= r * r;
    });
  }

  function move(x, z, dx, dz) {
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.18));
    for (let i = 0; i < steps; i++) {
      const nx = x + dx / steps, nz = z + dz / steps;
      if (!isBlocked(nx, z)) x = nx;
      if (!isBlocked(x, nz)) z = nz;
    }
    return { x, z };
  }

  const nearWell = (x, z) => Math.hypot(x - well.x, z - well.z) <= well.inspectRange;
  function walkableSegment(a, b) {
    const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.28));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      if (isBlocked(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)) return false;
    }
    return true;
  }

  function bendAlley(path) {
    const strands = [];
    let points = [];
    function add(point) {
      const previous = points.at(-1);
      if (!previous || Math.hypot(previous[0] - point[0], previous[1] - point[1]) > 0.02) points.push(point);
    }
    function end() {
      if (points.length > 1) strands.push({ width: path.width, points });
      points = [];
    }
    for (const [i, a] of path.points.slice(0, -1).entries()) {
      const b = path.points[i + 1];
      if (walkableSegment(a, b)) {
        if (points.length && !walkableSegment(points.at(-1), a)) end();
        add(a);
        add(b);
        continue;
      }
      const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
      if (length < 0.02) continue;
      const steps = Math.ceil(length / 1.35);
      for (let j = 0; j <= steps; j++) {
        const t = j / steps;
        const x = a[0] + dx * t, z = a[1] + dz * t;
        const previous = points.at(-1);
        const candidates = [0, 0.45, -0.45, 0.86, -0.86, 1.23, -1.23].map(k => [x - k * dz / length, z + k * dx / length]);
        const next = candidates.find(p => previous ? walkableSegment(previous, p) : !isBlocked(p[0], p[1]));
        if (next) add(next);
        else end();
      }
    }
    end();
    return strands;
  }

  const routes = layout.paths.flatMap(path => path.id ? [path] : bendAlley(path));
  const paths = routes.flatMap(path => path.points.slice(1).map(([x, z], i) => {
    const [ax, az] = path.points[i];
    return { ax, az, dx: x - ax, dz: z - az, length2: (x - ax) ** 2 + (z - az) ** 2, width: path.width };
  }));

  function roadDistance(x, z) {
    let nearest = Infinity;
    for (const p of paths) {
      const t = Math.max(0, Math.min(1, ((x - p.ax) * p.dx + (z - p.az) * p.dz) / p.length2));
      nearest = Math.min(nearest, Math.hypot(x - p.ax - p.dx * t, z - p.az - p.dz * t) - p.width);
    }
    return nearest;
  }

  function create(THREE, scene) {
    const group = new THREE.Group();
    group.name = layout.id;
    scene.add(group);
    const layer = () => { const g = new THREE.Group(); group.add(g); return g; };
    const rigid = layer(), foliage = layer(), groundDetail = layer();
    const buildings = [];
    let seed = 541708;
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    const between = (a, b) => a + (b - a) * random();
    const choose = list => list[Math.floor(random() * list.length)];
    const TAU = Math.PI * 2;
    const smooth = (a, b, value) => {
      const t = Math.min(1, Math.max(0, (value - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    const paint = c => new THREE.Color(c).convertSRGBToLinear();
    const textures = new Map();
    function tex(name) {
      if (textures.has(name)) return textures.get(name);
      const side = 128, canvas = document.createElement('canvas');
      canvas.width = canvas.height = side;
      const ctx = canvas.getContext('2d');
      const image = ctx.createImageData(side, side);
      const wood = ['wood', 'planks'].includes(name);
      const contrast = { dirt: 39, stone: 43, plaster: 28, foliage: 48, fabric: 16, water: 13, rustmetal: 39, roof: 37, wood: 22, planks: 26 }[name];
      for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
        const wave = Math.cos(x * TAU / 32 + Math.sin(y * TAU / 64) * 1.24) * Math.sin(y * TAU / 32 - Math.sin(x * TAU / 64)) * (name === 'dirt' ? 8.5 : 16);
        const fiber = wood ? Math.cos(x * TAU / 5.82 + Math.sin(y * TAU / 64) * 1.6 + Math.sin(y * TAU / 32) / 3) * 19 : 0;
        const weave = name === 'fabric' ? ((x % 4) + (y % 4) - 3) * 3 : 0;
        const value = 189 + wave + fiber + weave + (random() - 0.5) * contrast;
        const offset = (y * side + x) * 4;
        image.data[offset] = image.data[offset + 1] = image.data[offset + 2] = value;
        image.data[offset + 3] = 255;
      }
      ctx.putImageData(image, 0, 0);
      for (let i = 0; i < 440; i++) {
        const g = random() > 0.54 ? 244 : 82;
        ctx.fillStyle = `rgba(${g}, ${g}, ${g}, ${between(0.04, 0.24)})`;
        ctx.fillRect(random() * side, random() * side, between(0.6, wood ? 1.4 : 5), between(0.6, wood ? 18 : 3.7));
      }
      const t = new THREE.CanvasTexture(canvas);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.encoding = THREE.sRGBEncoding;
      t.anisotropy = 4;
      textures.set(name, t);
      return t;
    }
    const matte = (color, texture, extra) => new THREE.MeshStandardMaterial({ color: paint(color), map: texture ? tex(texture) : null, roughness: 0.96, ...extra });
    const stone = [0xadaba0, 0x7f8780, 0x9a9a85, 0xa6a294, 0x797970].map(c => matte(c, 'stone'));
    const plaster = [0xb7a891, 0xa69881, 0xc0b298].map(c => matte(c, 'plaster'));
    const timber = matte(0x8a6c59, 'wood'), plank = matte(0xab8b69, 'planks');
    const charcoal = matte(0x524f46, 'wood'), soil = paint(0x9a8b71), grass = paint(0x6c795e), moss = paint(0x53665b);
    const iron = matte(0x544b42, 'rustmetal'), windowGlow = matte(0xffbc68, null, { emissive: paint(0xea9439), emissiveIntensity: 0.65 });
    const matteWindow = matte(0x625549, 'wood');
    const shadow = new THREE.MeshBasicMaterial({ color: 0x060908 });
    const cube = new THREE.BoxGeometry(1, 1, 1), cylinder = new THREE.CylinderGeometry(1, 1, 1, 10);
    const rock = new THREE.DodecahedronGeometry(0.6, 0), needle = new THREE.ConeGeometry(1, 1, 11);
    const branch = new THREE.CylinderGeometry(0.62, 1, 1, 7), up = new THREE.Vector3(0, 1, 0);
    function mesh(parent, geometry, material, x, y, z) {
      const m = new THREE.Mesh(geometry, material);
      m.position.set(x, y, z);
      m.castShadow = m.receiveShadow = true;
      parent.add(m);
      return m;
    }
    function block(parent, mat, x, y, z, w, h, d) {
      const m = mesh(parent, cube, mat, x, y, z);
      m.scale.set(w, h, d);
      return m;
    }
    function beam(parent, mat, a, b, width, geometry = branch) {
      const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const m = mesh(parent, geometry, mat, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
      m.scale.set(width, dir.length(), width);
      m.quaternion.setFromUnitVectors(up, dir.normalize());
      return m;
    }

    const terrain = new THREE.PlaneGeometry(540, 330, 286, 192);
    terrain.rotateX(-Math.PI / 2);
    terrain.translate(169, 0, 89);
    const pos = terrain.attributes.position, uv = terrain.attributes.uv;
    const tint = new THREE.Color(), colors = new Float32Array(pos.count * 3);
    const wellPaving = paint(0x878170), edge = paint(0x34433d);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      pos.setY(i, Math.abs(z - riverAt(x)) < layout.riverWidth + 0.2 ? -1.6 : hillAt(x, z));
      const cloud = 0.52 + 0.2 * Math.sin(x * 0.39 + z * 0.42) + 0.21 * Math.cos(x * 0.72 - z * 0.32);
      const drift = 0.24 * Math.sin(x * 2.25 + Math.sin(z * 0.7)) + 0.28 * Math.cos(z * 1.47 + x);
      const road = 1 - smooth(-0.65, 0.85, roadDistance(x, z) + drift);
      tint.copy(grass).lerp(moss, cloud).lerp(soil, road * 0.94);
      const plaza = Math.hypot(x - layout.square.x, z - layout.square.z);
      const court = Math.hypot(x - well.x, z - well.z);
      tint.lerp(wellPaving, Math.max(1 - smooth(2.0, 5.4, court), (1 - smooth(2, 6.8, plaza)) * 0.62));
      const margin = Math.min(x - bounds.minX, bounds.maxX - x, z - bounds.minZ, bounds.maxZ - z);
      tint.lerp(edge, 1 - smooth(-6, 2, margin));
      tint.multiplyScalar(0.92 + random() * 0.14 + drift * 0.12).toArray(colors, i * 3);
      uv.setXY(i, x * 0.23, z * 0.23);
    }
    terrain.computeVertexNormals();
    terrain.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const earth = matte(0xffffff, 'dirt', { vertexColors: true });
    mesh(group, terrain, earth, 0, 0, 0).castShadow = false;

    function stoneWall(parent, x, z, width, depth, height) {
      const alongX = width >= depth, length = Math.max(width, depth), thick = Math.min(width, depth);
      const rows = Math.ceil(height / 0.39);
      for (let row = 0; row < rows; row++) {
        const h = height / rows;
        let offset = -length / 2;
        while (offset < length / 2 - 0.03) {
          const part = Math.min(between(0.46, 1.14), length / 2 - offset);
          const center = offset + part / 2;
          const w = part * 0.975, d = thick * between(0.89, 1.07);
          const piece = block(parent, choose(stone), x + (alongX ? center : 0), (row + 0.5) * h, z + (alongX ? 0 : center), alongX ? w : d, h * between(0.92, 1.04), alongX ? d : w);
          piece.rotation.y = between(-0.07, 0.07);
          offset += part;
        }
      }
    }

    function facadeWindow(parent, x, y, z, angle = 0, bright = true) {
      const alongSide = angle !== 0;
      const pieces = [
        [0, 0, 0.67, 0.84, 0.128, charcoal], [0, 0, 0.49, 0.64, 0.145, bright ? windowGlow : matteWindow],
        [0, 0, 0.055, 0.68, 0.164, timber], [0, -0.015, 0.52, 0.06, 0.164, timber],
        [0, -0.39, 0.83, 0.1, 0.24, plank],
      ];
      for (const [u, v, w, h, d, mat] of pieces) {
        const part = block(parent, mat, x + (alongSide ? 0.03 : u), y + v, z + (alongSide ? -u : 0.03), w, h, d);
        part.rotation.y = angle;
      }
    }

    function cottage(house, index) {
      const { id, x, z, width: w, depth: d, wall: h, rise } = house;
      const parent = layer();
      parent.name = id;
      parent.position.y = hillAt(x, z);
      const left = x - w / 2, right = x + w / 2, face = z + d / 2, back = z - d / 2;
      const stoneH = 0.56, frame = 0.14;
      block(parent, plaster[index % plaster.length], x, (h + stoneH) / 2, z, w, h - stoneH, d);
      block(parent, stone[2], x, stoneH / 2, z, w + 0.2, stoneH, d + 0.19);
      stoneWall(parent, x, face, w + 0.22, 0.25, stoneH);
      stoneWall(parent, right, z, 0.26, d + 0.12, stoneH);
      for (const fx of [left, right]) for (const fz of [back, face]) block(parent, timber, fx, h / 2, fz, frame * 1.25, h, frame * 1.25);
      for (const y of [0.62, h - 0.18]) {
        block(parent, timber, x, y, face + 0.04, w, frame, 0.18);
        block(parent, timber, right + 0.04, y, z, 0.18, frame, d);
      }
      for (const s of [-1, 1]) {
        const px = x + s * w * 0.265;
        const brace = block(parent, timber, px, h * 0.64, face + 0.08, 0.14, h * 0.72, 0.14);
        brace.rotation.z = s * 0.69;
        facadeWindow(parent, x + s * w * 0.32, h * 0.61, face + 0.035, 0, house.lit);
      }
      block(parent, timber, right + 0.045, h / 2, z, 0.19, h, frame);
      facadeWindow(parent, right + 0.035, h * 0.65, z + d * 0.24, Math.PI / 2, house.lit);
      facadeWindow(parent, right + 0.035, h * 0.65, z - d * 0.26, Math.PI / 2, house.lit);
      block(parent, charcoal, x + 0.12, 1.08, face + 0.061, 1.21, 2.08, 0.17);
      block(parent, plank, x + 0.12, 1.06, face + 0.112, 0.93, 1.86, 0.075);
      block(parent, iron, x + 0.3, 1.1, face + 0.16, 0.12, 0.085, 0.055);
      block(parent, stone[0], x + 0.12, 0.1, face + 0.27, 1.45, 0.2, 0.59);
      for (const gz of [back, face]) {
        const tri = new THREE.Shape();
        tri.moveTo(-w / 2, 0);
        tri.lineTo(w / 2, 0);
        tri.lineTo(0, rise);
        tri.closePath();
        const gable = mesh(parent, new THREE.ShapeGeometry(tri), plaster[index % plaster.length], x, h, gz);
        if (gz === back) gable.rotation.y = Math.PI;
        block(parent, timber, x, h + rise * 0.45, gz, frame, rise * 0.92, frame);
      }

      const half = w / 2 + 0.47, ridge = h + rise, eaves = h - 0.13;
      const angle = Math.atan2(ridge - eaves, half), slope = Math.hypot(half, ridge - eaves);
      const roofPalette = [0.8, 0.97, 1.14, 1.27].map(k => {
        const material = matte(house.roof, 'roof');
        material.color.multiplyScalar(k * 1.65);
        return material;
      });
      for (const s of [-1, 1]) {
        block(parent, roofPalette[0], x + s * half / 2, (ridge + eaves) / 2, z, slope, 0.16, d + 0.99).rotation.z = -s * angle;
        const rows = Math.ceil(slope / 0.52), cols = Math.ceil((d + 0.9) / 0.72);
        for (let j = 0; j < rows; j++) for (let k = 0; k < cols; k++) {
          const t = (j + 0.5) / rows;
          const tile = block(parent, choose(roofPalette), x + s * t * half, ridge - t * (ridge - eaves) + 0.11,
            z + ((k + 0.5) / cols - 0.5) * (d + 0.91) + (j % 2 ? 0.085 : -0.058), slope / rows + 0.09,
            between(0.055, 0.11), (d + 0.9) / cols * between(0.79, 0.99));
          tile.rotation.z = -s * angle + between(-0.029, 0.029);
        }
        for (const end of [-1, 1]) beam(parent, charcoal, [x, ridge + 0.12, z + end * (d + 1.07) / 2],
          [x + s * half, eaves - 0.02, z + end * (d + 1.07) / 2], 0.11, cube);
      }
      beam(parent, roofPalette[1], [x, ridge + 0.13, back - 0.48], [x, ridge + 0.13, face + 0.5], 0.22, branch);
      const chimneyX = x - w * 0.23, chimneyZ = z - d * 0.22;
      block(parent, stone[1], chimneyX, ridge - 0.3, chimneyZ, 0.74, 1.57, 0.72);
      block(parent, stone[0], chimneyX, ridge + 0.51, chimneyZ, 0.94, 0.19, 0.9);
      block(parent, charcoal, chimneyX, ridge + 0.62, chimneyZ, 0.55, 0.04, 0.52);
      buildings.push({ parent, opacity: 1 });
    }

    layout.facilities.forEach(cottage);
    for (const wall of layout.walls) {
      const wallPart = layer();
      for (let offset = -Math.max(wall.width, wall.depth) / 2 + 0.45; offset < Math.max(wall.width, wall.depth) / 2; offset += 0.9) {
        const along = wall.width > wall.depth;
        const x = wall.x + (along ? offset : 0), z = wall.z + (along ? 0 : offset);
        const y = hillAt(x, z);
        block(wallPart, choose(stone), x, y + wall.height * 0.27, z, along ? 0.89 : wall.width, wall.height * 0.54, along ? wall.depth : 0.89);
        block(wallPart, choose(stone), x, y + wall.height * 0.75, z, along ? 0.86 : wall.width, wall.height * 0.45, along ? wall.depth : 0.86);
      }
      root.Bake?.bakeGroup(wallPart);
    }

    const roofSlate = [0x474c50, 0x515147, 0x515357, 0x5a4c44, 0x4d4b4b, 0x56514a].map(c => matte(c, 'roof'));
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-0.5, 0); gableShape.lineTo(0.5, 0); gableShape.lineTo(0, 1); gableShape.closePath();
    const gableGeometry = new THREE.ShapeGeometry(gableShape);
    const batches = new Map(), houseInstances = [];
    const transform = new THREE.Object3D();
    function piece(home, geometry, material, x, y, z, w, h, d, yaw = 0, roll = 0) {
      const key = geometry.uuid + material.uuid;
      if (!batches.has(key)) batches.set(key, { geometry, material, matrices: [] });
      const batch = batches.get(key);
      const ox = x - home.x, oz = z - home.z;
      transform.position.set(home.x + home.cos * ox + home.sin * oz, y, home.z - home.sin * ox + home.cos * oz);
      transform.scale.set(w, h, d);
      transform.rotation.set(0, yaw + home.turn, roll);
      transform.updateMatrix();
      home.instances.push({ batch, i: batch.matrices.length });
      batch.matrices.push(transform.matrix.clone());
    }
    for (const h of layout.houses) {
      const { x, z, width: w, depth: d, wall, rise, turn } = h, y = hillAt(x, z);
      const { box } = collider(h.id, x, z, w + 0.7, wall + rise + 0.3, d + 0.8, undefined, turn);
      const home = { id: h.id, x, z, turn, cos: Math.cos(turn), sin: Math.sin(turn), instances: [], opacity: 1,
        bounds: new THREE.Box3(new THREE.Vector3(box[0], box[1], box[2]), new THREE.Vector3(box[3], box[4], box[5])) };
      houseInstances.push(home);
      const p = (mat, gx, gy, gz, a, b, c, yaw, roll) => piece(home, cube, mat, x + gx, y + gy, z + gz, a, b, c, yaw, roll);
      const fx = w / 2, fz = d / 2;
      const white = plaster[h.roof % 3];
      p(stone[h.roof % 5], 0, 0.38, 0, w + 0.12, 0.76, d + 0.11);
      p(white, 0, (wall + 0.76) / 2, 0, w, wall - 0.76, d);
      p(timber, 0, 0.8, fz, w, 0.13, 0.13);
      p(timber, 0, wall - 0.18, fz, w, 0.13, 0.13);
      p(timber, fx, wall - 0.18, 0, 0.14, 0.14, d);
      p(charcoal, -0.2, 0.98, fz + 0.055, 0.87, 1.68, 0.13);
      p(stone[0], -0.2, 0.105, fz + 0.2, 1.08, 0.18, 0.32);
      for (const s of [-1, 1]) {
        p(timber, s * fx, wall / 2, fz, 0.15, wall, 0.17);
        p(timber, s * w * 0.27, wall * 0.65, fz + 0.051, 0.13, wall * 0.63, 0.13, 0, s * 0.71);
        const windowMaterial = matteWindow;
        p(windowMaterial, s * w * 0.29, wall * 0.65, fz + 0.072, 0.45, 0.50, 0.105);
        p(charcoal, s * w * 0.29, wall * 0.65, fz + 0.136, 0.055, 0.50, 0.05);
        piece(home, gableGeometry, white, x, y + wall, z + s * fz, w, rise, 1, s < 0 ? Math.PI : 0);
        const half = fx + 0.31, length = Math.hypot(half, rise + 0.08), angle = Math.atan2(rise + 0.08, half);
        p(roofSlate[h.roof % roofSlate.length], s * half / 2, wall + rise / 2, 0, length, 0.16, d + 0.67, 0, -s * angle);
        p(charcoal, s * half / 2, wall + rise / 2, fz + .37, length, 0.16, 0.13, 0, -s * angle);
        if (h.shutter && s > 0) p(timber, s * w * 0.29 + 0.24, wall * 0.65, fz + 0.25, 0.23, 0.55, 0.09, 0.85);
      }
      p(roofSlate[h.roof % roofSlate.length], 0, wall + rise + 0.085, 0, 0.26, 0.16, d + 0.81);
      p(stone[h.roof % 5], -w * 0.24, wall + rise * 0.79, -d * 0.22, 0.49, 1.07 + rise * 0.25, 0.47);
    }
    for (const batch of batches.values()) {
      const m = batch.mesh = new THREE.InstancedMesh(batch.geometry, batch.material, batch.matrices.length);
      m.frustumCulled = false;
      m.castShadow = m.receiveShadow = true;
      batch.matrices.forEach((matrix, i) => m.setMatrixAt(i, matrix));
      group.add(m);
    }

    const lights = [], glowPlane = new THREE.PlaneGeometry(1, 1);
    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = glowCanvas.height = 64;
    const glowContext = glowCanvas.getContext('2d');
    const gradient = glowContext.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255,255,255,0.9)');
    gradient.addColorStop(0.35, 'rgba(255,255,255,0.3)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    glowContext.fillStyle = gradient;
    glowContext.fillRect(0, 0, 64, 64);
    const glowTex = new THREE.CanvasTexture(glowCanvas);
    const lamplight = new THREE.MeshBasicMaterial({ map: glowTex, color: paint(0xed944f), opacity: 0.5, transparent: true,
      depthWrite: false, blending: THREE.AdditiveBlending });
    const groundContact = new THREE.MeshBasicMaterial({ map: glowTex, color: 0x050904, opacity: 0.63, transparent: true, depthWrite: false });
    function groundGlow(x, z, size, mat, y = 0.03) {
      const m = mesh(group, glowPlane, mat, x, y, z);
      m.rotation.x = -Math.PI / 2;
      m.scale.set(size, size, 1);
      m.castShadow = false;
      m.renderOrder = 1;
      return m;
    }
    function lantern(x, y, z, parent = rigid) {
      block(parent, windowGlow, x, y, z, 0.24, 0.34, 0.24);
      block(parent, iron, x, y - 0.19, z, 0.32, 0.09, 0.32);
      mesh(parent, needle, iron, x, y + 0.23, z).scale.set(0.22, 0.16, 0.22);
      for (const a of [-1, 1]) for (const b of [-1, 1]) block(parent, iron, x + a * 0.12, y, z + b * 0.12, 0.027, 0.35, 0.027);
      if (parent === rigid) {
        const light = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: paint(0xffb55a), opacity: 0.54,
          depthWrite: false, blending: THREE.AdditiveBlending }));
        light.position.set(x, y, z);
        light.scale.setScalar(1.45);
        group.add(light);
      }
      groundGlow(x, z, 5.4, lamplight, hillAt(x, z) + 0.065);
      lights.push({ x, y, z });
    }
    for (const [i, [x, z]] of layout.lanterns.entries()) {
      const tall = i < 2 ? 3.3 : 2.35, base = hillAt(x, z);
      const side = i === 0 ? 1 : -1;
      block(rigid, timber, x, base + tall * 0.5, z, i < 2 ? 0.47 : 0.24, tall, i < 2 ? 0.47 : 0.24);
      block(rigid, charcoal, x + side * 0.22, base + tall - 0.34, z, 0.85, 0.16, 0.17);
      lantern(x + side * 0.58, base + tall - 0.69, z);
    }
    layout.facilities.forEach((house, i) => {
      if (!house.lit) return;
      const z = house.z + house.depth / 2 + 0.26;
      lantern(house.x + 0.97, 1.65, z, buildings[i].parent);
      const light = lights.at(-1);
      light.y += hillAt(house.x, house.z);
    });

    const canvas = matte(0x995f54, 'fabric'), barrel = matte(0xa38567, 'planks');
    function cask(x, z) {
      const base = hillAt(x, z);
      const m = mesh(rigid, cylinder, barrel, x, base + 0.46, z);
      m.scale.set(0.42, 0.87, 0.42);
      for (const y of [0.2, 0.68]) mesh(rigid, cylinder, iron, x, base + y, z).scale.set(0.438, 0.065, 0.438);
    }
    const wares = [matte(0xa37a49, null), matte(0x858151, null), matte(0x763e2d, null)];
    for (const stall of layout.stalls) {
      for (const u of [-1, 1]) for (const v of [-1, 1]) block(rigid, timber, stall.x + u * 1.65, 1.3, stall.z + v * 1.12, 0.17, 2.6, 0.17);
      block(rigid, plank, stall.x, 1.1, stall.z + 0.3, 3.2, 0.18, 1.3);
      block(rigid, canvas, stall.x, 2.62, stall.z, 3.7, 0.12, 2.71).rotation.x = 0.18;
      block(rigid, canvas, stall.x, 2.2, stall.z + 1.27, 3.64, 0.37, 0.08);
      cask(stall.x + 1.35, stall.z + 0.69);
      for (let i = 0; i < 12; i++) mesh(rigid, rock, choose(wares), stall.x + between(-1.3, 1.3), 1.25, stall.z + between(-0.18, 0.75)).scale.setScalar(between(0.14, 0.26));
    }

    const bridgeSide = new THREE.Shape();
    bridgeSide.moveTo(-12, -1.7); bridgeSide.lineTo(12, -1.7); bridgeSide.lineTo(12, 0.33);
    bridgeSide.quadraticCurveTo(0, 2.42, -12, 0.33); bridgeSide.closePath();
    for (const x of [-5.1, 5.1]) {
      const archHole = new THREE.Path();
      archHole.moveTo(x - 3.8, -1.62); archHole.quadraticCurveTo(x, 2.0, x + 3.8, -1.62); archHole.closePath();
      bridgeSide.holes.push(archHole);
    }
    const archStone = matte(0x9e9b93, 'stone', { side: THREE.DoubleSide });
    for (const s of [-1, 1]) mesh(rigid, new THREE.ShapeGeometry(bridgeSide, 18), archStone, bridge.x + s * 3.68, 0, bridge.z).rotation.y = Math.PI / 2;
    for (let dz = -11.8; dz < 12; dz += 0.52) {
      const z = bridge.z + dz, y = heightAt(bridge.x, z);
      block(rigid, stone[2], bridge.x, y - 0.2, z, 7.7, 0.18, 0.57);
      const stagger = Math.round((dz + 11.8) / 0.52) % 2;
      for (let offset = -3.83; offset < 3.83 - 0.01;) {
        const length = Math.min(3.83 - offset, (offset < -3.8 && stagger ? 0.52 : between(0.82, 1.27)));
        block(rigid, choose(stone), bridge.x + offset + length / 2, y - 0.075, z, length - 0.025, 0.17, 0.505);
        offset += length;
      }
      for (const s of [-1, 1]) block(rigid, choose(stone), bridge.x + s * 3.72, y + 0.46, z, 0.48, 0.68, 0.52);
    }
    const church = layout.facilities.find(f => f.id === 'church');
    const churchModel = buildings.find(b => b.parent.name === church.id).parent;
    const towerZ = church.z + 4.9;
    block(churchModel, stone[1], church.x, 5.6, towerZ, 3.65, 10.7, 3.35);
    const spire = new THREE.ConeGeometry(1, 1, 4);
    const steeple = mesh(churchModel, spire, roofSlate[0], church.x, 12.55, towerZ);
    steeple.scale.set(2.92, 4.6, 2.78); steeple.rotation.y = Math.PI / 4;
    block(churchModel, iron, church.x, 15.44, towerZ, 0.10, 0.93, 0.11);
    block(churchModel, iron, church.x, 15.58, towerZ, 0.65, 0.11, 0.1);
    const archDoor = new THREE.Shape();
    archDoor.moveTo(-0.86, 0); archDoor.lineTo(0.86, 0); archDoor.lineTo(0.86, 1.78);
    archDoor.quadraticCurveTo(0.69, 2.21, 0, 2.73); archDoor.quadraticCurveTo(-0.69, 2.21, -0.86, 1.78); archDoor.closePath();
    const doorFace = church.z + church.depth / 2 + 0.19, doorShape = new THREE.ShapeGeometry(archDoor);
    mesh(churchModel, doorShape, stone[1], church.x, 0.18, doorFace);
    mesh(churchModel, doorShape, charcoal, church.x, 0.22, doorFace + 0.055).scale.set(0.76, 0.87, 1);
    block(churchModel, timber, church.x, 1.18, doorFace + 0.075, 0.11, 1.85, 0.11);
    facadeWindow(churchModel, church.x, 7.92, towerZ + 1.71);
    for (let i = 0; i < 23; i++) {
      const z = 38.65 + i * 0.54;
      const y = hillAt(church.x, z) + 0.07;
      for (let j = 0; j < 6; j++) block(rigid, stone[(i + j * 3) % stone.length], church.x + (j - 2.5) * 0.92, y, z, 0.913, 0.19, 0.546);
    }
    const hospital = layout.facilities.find(f => f.id === 'hospital');
    const hospitalModel = buildings.find(b => b.parent.name === 'hospital').parent;
    const badgeZ = hospital.z + hospital.depth / 2 + 0.15;
    const signRed = matte(0xb24e45, 'wood');
    block(hospitalModel, plaster[2], hospital.x, 2.65, badgeZ, 1.08, 1.05, 0.13);
    block(hospitalModel, signRed, hospital.x, 2.65, badgeZ + 0.078, 0.18, 0.76, 0.044);
    block(hospitalModel, signRed, hospital.x, 2.65, badgeZ + 0.08, 0.74, 0.18, 0.044);
    const hall = layout.facilities.find(f => f.id === 'hall');
    const hallModel = buildings.find(b => b.parent.name === 'hall').parent;
    for (const side of [-1, 1]) {
      const x = hall.x + side * 1.86, z = hall.z + hall.depth / 2 + 0.19;
      block(hallModel, timber, x, hall.wall - 0.32, z, 1.41, 0.11, 0.16);
      block(hallModel, canvas, x, hall.wall - 1.15, z, 1.05, 1.55, 0.05);
    }
    const stable = layout.facilities.find(f => f.id === 'stable');
    const stableModel = buildings.find(b => b.parent.name === 'stable').parent;
    const stableFront = stable.z + stable.depth / 2 + 0.21;
    block(stableModel, charcoal, stable.x + 1.06, 1.21, stableFront, 2.58, 2.26, 0.19);
    block(stableModel, timber, stable.x + 1.06, 0.75, stableFront + 0.14, 2.65, 0.14, 0.13);
    block(stableModel, matte(0xa18756, 'foliage'), stable.x + 1.6, 0.29, stableFront + 0.125, 1.12, 0.51, 0.23);
    const smith = layout.facilities.find(f => f.id === 'smithy');
    const forgeZ = smith.z - smith.depth / 2 - 0.28;
    block(rigid, stone[3], smith.x, 0.66, forgeZ, 1.66, 1.25, 0.74);
    block(rigid, windowGlow, smith.x, 0.91, forgeZ - 0.39, 1.02, 0.6, 0.06);
    lantern(smith.x + 0.86, 1.28, forgeZ - 0.32);
    const mill = layout.facilities.find(f => f.id === 'mill');
    const wheel = layer();
    wheel.position.set(mill.x, 1.78, mill.z + mill.depth / 2 + 0.63);
    const wheelRim = new THREE.TorusGeometry(3.16, 0.22, 7, 34);
    for (const z of [-0.48, 0.48]) mesh(wheel, wheelRim, timber, 0, 0, z);
    for (let i = 0; i < 12; i++) {
      const a = i * TAU / 12;
      const x = Math.cos(a), y = Math.sin(a);
      beam(wheel, plank, [0, 0, 0.47], [x * 3.12, y * 3.12, 0.47], 0.16, cube);
      block(wheel, timber, x * 3.18, y * 3.18, 0, 0.38, 0.27, 1.33).rotation.z = a;
    }
    beam(rigid, iron, [mill.x, 1.78, mill.z + 2.5], [mill.x, 1.78, wheel.position.z + 0.63], 0.22, cylinder);
    const burlap = matte(0xb6a47f, 'fabric');
    for (let i = 0; i < 11; i++) mesh(rigid, rock, burlap, mill.x + 2.8 + (i % 4) * 0.72, 0.31 + Math.floor(i / 4) * 0.38, mill.z - 3.92).scale.set(0.76, 0.63, 0.62);

    const cropSoil = matte(0x5f4e3f, 'dirt'), straw = matte(0x937957, 'foliage');
    for (const field of layout.fields) {
      block(groundDetail, cropSoil, field.x, 0.02, field.z, field.width, 0.052, field.depth);
      for (let x = field.x - field.width / 2 + 0.45; x < field.x + field.width / 2; x += 0.91) {
        block(groundDetail, straw, x, 0.051, field.z, 0.19, 0.06, field.depth - 0.4);
        for (let z = field.z - field.depth / 2 + 0.8; z < field.z + field.depth / 2 - 0.5; z += 2.3) {
          const cut = mesh(groundDetail, needle, straw, x + between(-0.15, 0.15), 0.27, z + between(-0.2, 0.2));
          cut.scale.set(0.15, 0.54, 0.13);
        }
      }
    }
    for (const court of layout.courts) {
      const y = hillAt(court.x, court.z);
      for (const dx of [-3.4, -0.65, 1.3]) block(rigid, timber, court.x + dx, y + 0.49, court.z + 2.2, 0.17, 0.98, 0.19);
      block(rigid, charcoal, court.x - 2, y + 0.45, court.z + 2.2, 2.78, 0.12, 0.13).rotation.z = -0.14;
      block(rigid, timber, court.x + 0.54, y + 0.19, court.z + 2.2, 1.45, 0.14, 0.13).rotation.z = 0.22;
      const tipped = mesh(rigid, cylinder, barrel, court.x + 1.32, y + 0.42, court.z + 0.46);
      tipped.scale.set(0.42, 0.81, 0.42); tipped.rotation.z = Math.PI / 2;
    }
    for (let i = 0; i < 20; i++) {
      const x = layout.cemetery.x + (i % 5 - 2) * 2.1, z = layout.cemetery.z + (Math.floor(i / 5) - 1.7) * 1.38;
      const y = hillAt(x, z);
      block(rigid, stone[i % stone.length], x, y + 0.35, z, 0.54, 0.71, 0.27).rotation.z = between(-0.13, 0.13);
      if (i % 3 === 0) block(rigid, stone[2], x, y + 0.69, z, 0.82, 0.19, 0.28);
    }

    // A single dark disc and the short inner rim describe the mouth of the well.
    const stoneInner = matte(0x514b46, 'stone', { side: THREE.DoubleSide });
    const hole = mesh(rigid, new THREE.CircleGeometry(1.38, 36), shadow, well.x, 0.038, well.z);
    hole.rotation.x = -Math.PI / 2;
    mesh(rigid, new THREE.CylinderGeometry(1.33, 1.34, 0.98, 36, 1, true), stoneInner, well.x, 0.505, well.z);
    for (let row = 0; row < 3; row++) for (let i = 0; i < 19; i++) {
      const angle = (i + row * 0.52) * TAU / 19;
      const r = row === 2 ? 1.54 : 1.52;
      const stoneBlock = block(rigid, choose(stone), well.x + Math.cos(angle) * r, 0.18 + row * 0.34,
        well.z + Math.sin(angle) * r, row === 2 ? 0.51 : 0.41, between(0.325, 0.365), 0.51);
      stoneBlock.rotation.y = -angle;
    }
    for (const side of [-1, 1]) {
      const x = well.x + side * 2.06;
      for (const s of [-1, 1]) beam(rigid, timber, [x, 0.06, well.z + s * 0.82], [well.x + side * 1.74, 3.85, well.z + s * 0.17], 0.19, cube);
      block(rigid, plank, x, 1.43, well.z, 0.2, 0.22, 1.56);
    }
    block(rigid, timber, well.x, 3.82, well.z, 4.62, 0.32, 0.35);
    const spindle = mesh(rigid, cylinder, plank, well.x, 3.37, well.z);
    spindle.rotation.z = Math.PI / 2;
    spindle.scale.set(0.27, 0.76, 0.28);
    const rope = matte(0x6b5941, 'wood');
    const chain = layer();
    chain.position.set(well.x, 3.44, well.z + 0.24);
    beam(chain, rope, [0, 0, 0], [0.02, -2.39, -0.02], 0.036, branch);
    beam(chain, iron, [0.02, -2.39, -0.02], [0.04, -3.35, -0.07], 0.034, branch);
    const streetWell = layout.streetWell;
    const streetHole = mesh(rigid, new THREE.CircleGeometry(1.03, 28), shadow, streetWell.x, 0.042, streetWell.z);
    streetHole.rotation.x = -Math.PI / 2;
    mesh(rigid, new THREE.CylinderGeometry(1.12, 1.12, 0.87, 28, 1, true), stoneInner, streetWell.x, 0.45, streetWell.z);
    for (let row = 0; row < 2; row++) for (let i = 0; i < 15; i++) {
      const a = (i + row * 0.5) * TAU / 15;
      block(rigid, choose(stone), streetWell.x + Math.cos(a) * 1.19, 0.23 + row * 0.43, streetWell.z + Math.sin(a) * 1.19, 0.39, 0.42, 0.49).rotation.y = -a;
    }

    const puddle = matte(0x48575b, null, { roughness: 0.66, metalness: 0.03 });
    const pathStone = [0x898477, 0x989179, 0x737470, 0x777b6b].map(c => matte(c, 'stone'));
    for (let i = 0; i < 440; i++) {
      const center = i < 370 ? layout.square : well;
      const span = i < 370 ? 13.4 : 4.3;
      const x = center.x + between(-span, span), z = center.z + between(-span, span);
      const d = Math.hypot(x - center.x, z - center.z);
      if (isBlocked(x, z, 0.16) || d > span) continue;
      block(groundDetail, choose(pathStone), x, 0.018, z, between(0.29, 0.84), between(0.045, 0.084), between(0.27, 0.75)).rotation.y = between(-0.82, 0.82);
    }
    for (let i = 0; i < 165; i++) {
      const p = paths[Math.floor(random() * 27)], t = random();
      const x = p.ax + t * p.dx + between(-1, 1), z = p.az + t * p.dz + between(-1, 1);
      if (isBlocked(x, z, 0.2) || Math.hypot(x - well.x, z - well.z) < 2.4) continue;
      const m = mesh(groundDetail, new THREE.CircleGeometry(1, 9), puddle, x, heightAt(x, z) + 0.013 + i * 0.00006, z);
      m.rotation.set(-Math.PI / 2, 0, between(0, TAU));
      m.scale.set(between(0.22, 0.85), between(0.11, 0.4), 1);
    }

    const trees = [0x415548, 0x4c6353, 0x5e6650, 0x646e53, 0x40554d].map(c => matte(c, 'foliage'));
    const fruit = matte(0x985237, null);
    function tree({ x, z, size: h, type }) {
      const start = foliage.children.length;
      const lean = between(-0.2, 0.2) * h;
      const mid = [x + lean * 0.38, h * 0.48, z - 0.09];
      const top = [x + lean, h, z + 0.12];
      const bark = type === 'pine' ? charcoal : timber;
      beam(foliage, bark, [x, 0, z], mid, h * 0.067);
      beam(foliage, bark, mid, top, h * 0.036);
      for (let j = 0; j < 4; j++) {
        const a = j * TAU / 4 + 0.34;
        beam(foliage, bark, [x, 0.28, z], [x + Math.cos(a) * h * 0.21, 0.015, z + Math.sin(a) * h * 0.19], h * 0.031);
      }
      if (type === 'pine') {
        for (let i = 0; i < 5; i++) {
          const part = mesh(foliage, needle, trees[i], x + lean * i * 0.17 + between(-0.12, 0.12), h * (0.40 + 0.12 * i), z + between(-0.19, 0.19));
          part.scale.set(h * (0.24 - i * 0.031) * between(0.9, 1.13), h * (0.4 - i * 0.018), h * (0.23 - i * 0.027));
          part.rotation.set(between(-0.075, 0.075), between(0, TAU), between(-0.075, 0.075));
        }
      } else {
        for (let i = 0; i < 6; i++) {
          const a = i * TAU / 6 + between(-0.34, 0.34), l = h * between(0.27, 0.45);
          const elbow = [mid[0] + Math.cos(a) * l * 0.55, mid[1] + l * 0.42, mid[2] + Math.sin(a) * l * 0.55];
          const tip = [mid[0] + Math.cos(a) * l, mid[1] + l * 0.8, mid[2] + Math.sin(a) * l];
          beam(foliage, timber, mid, elbow, h * 0.035);
          beam(foliage, timber, elbow, tip, h * 0.023);
          beam(foliage, charcoal, elbow, [elbow[0] - Math.sin(a) * l * 0.4, elbow[1] + l * 0.65, elbow[2] + Math.cos(a) * l * 0.4], h * 0.015);
          if (type === 'orchard') {
            const crown = mesh(foliage, rock, choose(trees), tip[0], tip[1] + 0.31, tip[2]);
            crown.scale.set(h * 0.56, h * 0.38, h * 0.44);
            crown.rotation.y = a;
            for (let f = 0; f < 3; f++) mesh(foliage, rock, fruit, tip[0] + between(-0.5, 0.5), tip[1] + between(-0.32, 0.2), tip[2] + between(-0.45, 0.45)).scale.setScalar(0.16);
          }
        }
      }
      const lift = hillAt(x, z);
      for (let i = start; i < foliage.children.length; i++) foliage.children[i].position.y += lift;
    }
    layout.trees.forEach(tree);
    for (let i = 0; i < 145; i++) {
      const north = i < 106;
      tree({ x: north ? between(-25, 360) : (i % 2 ? between(-21, 1) : between(340, 359)), z: north ? between(-32, 2.2) : between(6, 195), size: between(4.7, 10.2), type: 'pine' });
    }
    for (const [x, z, s] of layout.rocks) {
      const floor = Math.abs(z - riverAt(x)) < layout.riverWidth + 0.2 ? -1.42 : heightAt(x, z);
      const boulder = mesh(rigid, rock, choose(stone), x, floor + s * 0.21, z);
      boulder.scale.set(s, s * 0.76, s * 0.85);
      boulder.rotation.set(between(-0.4, 0.4), between(0, TAU), between(-0.3, 0.35));
    }
    const tuft = new THREE.BufferGeometry();
    tuft.setAttribute('position', new THREE.Float32BufferAttribute([
      -0.08, 0, 0, 0.04, 0, 0, 0.22, 0.59, 0.06,
      0.04, 0, 0, -0.08, 0, 0, 0.22, 0.59, 0.06,
      -0.01, 0, -0.07, 0.03, 0, 0.07, -0.19, 0.39, 0.08,
      0.03, 0, 0.07, -0.01, 0, -0.07, -0.19, 0.39, 0.08,
    ], 3));
    tuft.computeVertexNormals();
    const grassMat = matte(0x6d7451, null);
    for (let i = 0; i < 3300; i++) {
      const x = between(1, 335), z = between(5.5, 172), road = roadDistance(x, z);
      if (isBlocked(x, z, 0.2) || road < 0.15 || Math.hypot(x - well.x, z - well.z) < 3.7) continue;
      const shoot = mesh(groundDetail, tuft, grassMat, x, hillAt(x, z) + 0.02, z);
      shoot.scale.set(between(0.48, 0.89), between(0.49, 0.95), between(0.49, 0.92));
      shoot.rotation.y = between(0, TAU);
    }

    const riverMat = matte(0x405d63, 'water', { roughness: 0.45, metalness: 0.16, side: THREE.DoubleSide });
    const riverGeometry = new THREE.BufferGeometry(), riverVerts = [], riverUVs = [], riverIndices = [];
    for (let x = -103, i = 0; x <= 441; x += 1.5, i++) {
      const rz = riverAt(x), w = layout.riverWidth + Math.sin(x * 0.24) * 0.32 + 0.4;
      riverVerts.push(x, -0.91, rz - w, x, -0.91, rz + w);
      riverUVs.push(x * 0.078, 0, x * 0.078, 1);
      if (i > 0) riverIndices.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
    }
    riverGeometry.setIndex(riverIndices);
    riverGeometry.setAttribute('position', new THREE.Float32BufferAttribute(riverVerts, 3));
    riverGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(riverUVs, 2));
    riverGeometry.computeVertexNormals();
    mesh(groundDetail, riverGeometry, riverMat, 0, 0, 0);

    for (const h of layout.facilities) groundGlow(h.x, h.z, Math.max(h.width, h.depth) * 1.4, groundContact, hillAt(h.x, h.z) + 0.03);
    groundGlow(well.x, well.z, 6.0, groundContact);
    const fogMat = new THREE.MeshBasicMaterial({ map: glowTex, color: paint(0x8faeb6), opacity: 0.38, transparent: true, depthWrite: false });
    const fog = [[19, 68, 61], [36, 13, 74], [111, 8, 55], [195, 0, 60], [278, 4, 43], [338, 9, 42], [329, 142, 76], [202, 175, 83], [103, 170, 66]].map(([x, z, r]) => ({ x, z, y: hillAt(x, z) + 0.17, m: groundGlow(x, z, r, fogMat, hillAt(x, z) + 0.17) }));

    const pointLights = [0, 1, 2].map(() => {
      const p = new THREE.PointLight(paint(0xffa75b), 1.2, 8.0, 2);
      group.add(p);
      return p;
    });
    for (const batch of [rigid, foliage, groundDetail, ...buildings.map(b => b.parent)]) root.Bake?.bakeGroup(batch);
    for (const child of groundDetail.children) child.castShadow = false;
    for (const b of buildings) {
      b.parts = b.parent.children;
      b.materials = [];
      for (const m of b.parts) {
        m.material = m.material.clone();
        b.materials.push(m.material);
      }
      b.bounds = new THREE.Box3().setFromObject(b.parent);
    }
    group.updateMatrixWorld(true);

    const ray = new THREE.Raycaster(), look = new THREE.Vector3(), to = new THREE.Vector3(), from = new THREE.Vector3(), result = [];
    const levels = [0.55, 1.30, 1.92];
    const ranked = [...lights];
    const emptyInstance = new THREE.Matrix4().makeScale(0, 0, 0);
    const homeRay = new THREE.Ray(), homeHit = new THREE.Vector3();
    const { nextOpacity, applyOpacity } = root.AdventureOcclusion;

    // Only homes currently fading need separate transparent meshes. The opaque village stays instanced.
    function setHomeOpacity(home, opacity) {
      if (opacity === home.opacity) return;
      home.opacity = opacity;
      if (opacity === 1) {
        for (const { batch, i } of home.instances) {
          batch.mesh.setMatrixAt(i, batch.matrices[i]);
          batch.mesh.instanceMatrix.needsUpdate = true;
        }
        group.remove(home.fade.parent);
        for (const material of home.fade.materials.values()) material.dispose();
        home.fade = null;
        return;
      }

      if (!home.fade) {
        const parent = layer(), materials = new Map();
        parent.name = `${home.id}-occlusion`;
        home.fade = { parent, materials };
        for (const { batch, i } of home.instances) {
          if (!materials.has(batch.material)) {
            const material = batch.material.clone();
            material.transparent = true;
            material.depthWrite = false;
            materials.set(batch.material, material);
          }
          const piece = new THREE.Mesh(batch.geometry, materials.get(batch.material));
          piece.matrixAutoUpdate = false;
          piece.matrix.copy(batch.matrices[i]);
          piece.receiveShadow = true;
          parent.add(piece);
          batch.mesh.setMatrixAt(i, emptyInstance);
          batch.mesh.instanceMatrix.needsUpdate = true;
        }
      }
      for (const material of home.fade.materials.values()) material.opacity = opacity;
    }

    function update(dt, camera, x, z, seconds, overview) {
      camera.getWorldDirection(look);
      chain.rotation.z = Math.sin(seconds * 1.14) * 0.019;
      wheel.rotation.z = seconds * 0.31;
      const floor = heightAt(x, z);
      for (const home of houseInstances) {
        const occluded = !overview && Math.abs(x - home.x) < 21 && Math.abs(z - home.z) < 21 && levels.some(y => {
          to.set(x, floor + y, z);
          homeRay.set(from.copy(to).addScaledVector(look, -23), look);
          return homeRay.intersectBox(home.bounds, homeHit) && from.distanceToSquared(homeHit) < 22.97 ** 2;
        });
        setHomeOpacity(home, nextOpacity(home.opacity, occluded, dt));
      }
      for (const b of buildings) {
        const blocked = !overview && levels.some(y => {
          to.set(x, floor + y, z);
          from.copy(to).addScaledVector(look, -22);
          ray.set(from, look);
          ray.far = 21.97;
          if (!ray.ray.intersectsBox(b.bounds)) return false;
          result.length = 0;
          ray.intersectObjects(b.parts, false, result);
          return result.length > 0;
        });
        const opacity = nextOpacity(b.opacity, blocked, dt);
        if (opacity === b.opacity) continue;
        b.opacity = opacity;
        applyOpacity(b.parts, b.materials, opacity);
      }
      for (const p of lights) p.distance = (p.x - x) ** 2 + (p.z - z) ** 2;
      ranked.sort((a, b) => a.distance - b.distance);
      pointLights.forEach((p, i) => {
        p.position.set(ranked[i].x, ranked[i].y, ranked[i].z);
        p.intensity = 2.8 + 0.24 * Math.sin(seconds * 5.1 + i * 8);
      });
      fog.forEach(({ m, x: fx, z: fz, y }, i) => m.position.set(fx + Math.sin(seconds * 0.17 + i) * 1.3, y, fz + Math.cos(seconds * 0.14 + i) * 0.64));
    }
    return { group, update };
  }

  root.HollowWellVillage = { layout, routes, colliders, isBlocked, move, heightAt, nearWell, create };
})(globalThis);
