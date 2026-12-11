(function (root) {
  'use strict';

  const catalog = {
    bed:   { name: '绗缝床', width: 1.95, height: 2.1, radius: 0.59 },
    table: { name: '茶桌', width: 1.4, height: 1.45, radius: 0.42 },
    shelf: { name: '书架', width: 1.45, height: 2.2, radius: 0.44 },
    chest: { name: '木箱', width: 1.22, height: 1.12, radius: 0.39 },
    herb:  { name: '盆栽', width: 0.86, height: 1.1, radius: 0.26 },
    lamp:  { name: '提灯', width: 0.56, height: 1.0, radius: 0.2 },
  };
  const defaults = {
    'supply-tent': ['bed', 'chest', 'lamp'],
    'ferryman-tent': ['bed', 'table', 'herb'],
    'watch-tent': ['shelf', 'bed', 'lamp'],
  };
  const key = id => 'relics-of-death.tent.v1.' + id;
  function read(tent) {
    try {
      const saved = JSON.parse(localStorage.getItem(key(tent.id)));
      if (Array.isArray(saved)) return saved.filter(p => p && Object.hasOwn(catalog, p.kind) &&
        Number.isFinite(p.x) && Number.isFinite(p.z) &&
        Math.abs(p.x) < tent.width / 2 && Math.abs(p.z) < tent.depth / 2);
    } catch { /* A new or unavailable save starts with the furnished room. */ }
    return defaults[tent.id].map((kind, i) => ({
      kind, x: [-4.3, 3.8, -3.2][i], z: [-2.5, -2.2, 3.1][i],
    }));
  }

  root.createTentHomes = function (T, parent, { artMaterial, paintedProp }) {
    const rooms = new Map();
    function roomFor(tent) {
      if (rooms.has(tent.id)) return rooms.get(tent.id);
      const group = new T.Group();
      parent.add(group);
      // Indoor navigation uses a reserved origin inside the navigation grid.
      // All three rooms have their own layout and independent scene group.
      const interior = { ...tent, x: 2, z: 66, width: 18, depth: 16 };
      group.name = tent.id + '-room';
      group.visible = false;
      const geo = new T.PlaneGeometry(1, 1, 44, 44);
      const uv = geo.attributes.uv, pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const u = (uv.getX(i) - 0.5) / 0.95, v = (0.295 - uv.getY(i)) / 0.50;
        const x = (v + u) * interior.width, z = (v - u) * interior.depth;
        const lift = Math.max(0, -interior.width / 2 - x, -interior.depth / 2 - z);
        pos.setXYZ(i, interior.x + x + lift, 0.032 + lift * 0.43, interior.z + z + lift);
      }
      geo.computeVertexNormals();
      const base = new T.Mesh(geo, artMaterial('tentRoom').clone());
      base.material.color.setRGB(0.60, 0.54, 0.49);
      group.add(base);
      const room = { tent, interior, group, base, items: read(interior), pieces: [] };
      rooms.set(tent.id, room);
      rebuild(room);
      return room;
    }
    function rebuild(room) {
      for (const mesh of room.pieces) {
        room.group.remove(mesh);
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      room.pieces = room.items.map((p, index) => {
        const f = catalog[p.kind];
        const mesh = paintedProp(room.group, p.kind, room.interior.x + p.x, room.interior.z + p.z,
          f.width, f.height, 0.12);
        mesh.material = mesh.material.clone();
        mesh.userData.piece = index;
        return mesh;
      });
    }
    function obstacles(room) {
      return room.items.map(p => ({ x: p.x + room.interior.x, z: p.z + room.interior.z, radius: catalog[p.kind].radius }));
    }
    function commit(room, items) {
      // Persist before replacing live furniture so a failed write can be retried.
      try { localStorage.setItem(key(room.tent.id), JSON.stringify(items)); }
      catch { return false; }
      room.items = items;
      rebuild(room);
      root.AshCrossing.setTent(room.interior, obstacles(room));
      return true;
    }
    function update(dt, tent, heroX, heroZ) {
      for (const room of rooms.values()) {
        room.group.visible = room.interior === tent;
        if (!room.group.visible) continue;
        for (const mesh of room.group.children) {
          let opacity = 1;
          if (mesh !== room.base) {
            const dx = mesh.position.x - heroX, dz = mesh.position.z - heroZ;
            const covers = dx + dz > 0 && dx + dz < 4.0 &&
              Math.abs(dx - dz) < mesh.geometry.parameters.width * 0.65;
            mesh.userData.cover = root.AdventureOcclusion.nextOpacity(mesh.userData.cover ?? 1, covers, dt);
            opacity *= mesh.userData.cover;
          }
          mesh.material.opacity = opacity;
          mesh.material.transparent = opacity < 1;
          mesh.material.depthWrite = opacity === 1;
          mesh.renderOrder = mesh === room.base ? -1 : 0;
        }
      }
    }
    return { catalog, roomFor, obstacles, commit, update };
  };
})(globalThis);
