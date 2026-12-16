(function (root) {
  'use strict';

  const memoryId = new URLSearchParams(location.search).get('well');
  const memory = root.AdventureProgress.load().relics.discovered.includes(memoryId)
    ? root.AdventureContent.memories[memoryId] : null;
  if (!memory) return;

  const bounds = { minX: 2, maxX: 20, minZ: 2, maxZ: 19 };
  const spawn = { x: 11, z: 16.5 };
  const exit = { x: 11, z: 17.5, radius: 1.6, name: '井下绳梯' };
  const area = { name: '井下空腔', hint: memory.challenge };
  const layout = {
    id: 'well-depths', title: '井下空腔', bounds, spawn, exit,
    paths: [{ width: 2, points: [[11, 16.5], [11, 12], [11, 5]] }],
    walls: [
      { x: 11, z: 1.65, width: 19, depth: 0.7, height: 2.8 },
      { x: 1.65, z: 10.5, width: 0.7, depth: 18, height: 1.1 },
      { x: 20.35, z: 10.5, width: 0.7, depth: 18, height: 1.1 },
      { x: 11, z: 19.35, width: 19, depth: 0.7, height: 0.7 },
    ],
    fences: [], tents: [],
    mapLabels: [{ name: '回声', x: 8.5, z: 7 }, { name: '绳梯', x: 12.5, z: 17 }],
  };
  function inside(x, z, radius = 0.32) {
    return {
      x: Math.max(bounds.minX + radius, Math.min(bounds.maxX - radius, x)),
      z: Math.max(bounds.minZ + radius, Math.min(bounds.maxZ - radius, z)),
    };
  }

  function create(THREE, scene) {
    const group = new THREE.Group();
    scene.add(group);
    const stone = new THREE.MeshStandardMaterial({ color: 0x394848, roughness: 0.94 });
    const slate = new THREE.MeshStandardMaterial({ color: 0x53625b, roughness: 0.84 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x2b3937, roughness: 0.85 });
    const copper = new THREE.MeshStandardMaterial({ color: 0x876348, roughness: 0.6 });
    const flame = new THREE.MeshBasicMaterial({ color: 0x8ce1cf });
    function block(x, y, z, width, height, depth, material) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
      mesh.position.set(x, y, z);
      mesh.receiveShadow = true;
      group.add(mesh);
      return mesh;
    }
    block(11, -0.18, 10.5, 22, 0.35, 22, dark);
    for (let x = 2.7; x < 20; x += 1.17) {
      for (let z = 2.6; z < 19; z += 1.18) {
        const central = Math.abs(x - 11) < 2.1;
        const tile = block(x, -0.022, z, 1.14, 0.05, 1.15, central || Math.sin(x * 7 + z * 3) > 0.4 ? stone : dark);
        tile.rotation.y = Math.sin(x * 3 - z * 2) * 0.018;
      }
    }
    for (const wall of layout.walls) block(wall.x, wall.height / 2, wall.z, wall.width, wall.height, wall.depth, stone);
    for (const [x, z] of [[3, 3], [19, 3], [3, 12], [19, 12]]) {
      block(x, 0.84, z, 0.52, 1.68, 0.52, slate);
      block(x, 1.77, z, 0.22, 0.3, 0.22, flame).rotation.y = Math.PI / 4;
      const light = new THREE.PointLight(0x67bba9, 1.65, 7);
      light.position.set(x, 2, z);
      group.add(light);
    }
    for (const x of [10.5, 11.5]) block(x, 1.27, 19, 0.1, 2.55, 0.13, copper);
    for (let y = 0.28; y < 2.45; y += 0.32) block(11, y, 19, 1.05, 0.08, 0.1, copper);
    return { group, update() {} };
  }

  root.WellDepths = {
    layout, memory, memoryId, create,
    move: (x, z, dx, dz, radius) => inside(x + dx, z + dz, radius),
    findPath: (_x, _z, x, z) => [inside(x, z)],
    canWalkSegment: () => true,
    areaAt: () => area,
  };
})(globalThis);
