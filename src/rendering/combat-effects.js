'use strict';

function createCombatEffects(world, map) {
  const { along, rotate, offset, distance, trace } = CombatGeometry;
  const group = new THREE.Group();
  world.scene.add(group);
  const layer = document.getElementById('combat-floaters');
  const floating = [], transient = [];
  const screen = new THREE.Vector3();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const labelOffsets = [[0, 0], [-28, -25], [28, -25], [0, -49], [-52, -38], [52, -38], [0, -71]];
  const colors = { danger: 0xf17d60, slash: 0xffde9c, fold: 0x9cf6dc, guard: 0xe0ba7b, heal: 0xaad8a4 };

  function dispose(object) {
    object.parent?.remove(object);
    object.traverse(child => {
      if (!child.userData.sharedGeometry) child.geometry?.dispose();
      child.material?.dispose();
    });
  }

  function groundShape(origin, facing, shape, color, opacity) {
    const flat = [], outline = [];
    const clear = point => !map.isBlocked(point.x, point.z, 0.04);
    const line = (a, b) => outline.push(a.x, 0, a.z, b.x, 0, b.z);
    const triangle = (a, b, c) => flat.push(a.x, 0, a.z, b.x, 0, b.z, c.x, 0, c.z);
    let previous;
    const count = shape.width ? 12 : 48;
    for (let i = 0; i <= count; i++) {
      let near, far;
      if (shape.width) {
        const side = shape.width * (i * 2 / count - 1);
        near = offset(origin, -facing.z * side, facing.x * side);
        far = trace(near, along(near, facing, shape.range), clear);
        if (!clear(near)) far = near;
      } else {
        const halfAngle = shape.radius ? Math.PI : shape.cone;
        const ray = rotate(facing, halfAngle * (i * 2 / count - 1));
        far = trace(origin, along(origin, ray, shape.radius ?? shape.range), clear);
        near = along(origin, ray, Math.min(shape.inner ?? 0, distance(origin, far)));
      }
      if (previous && (distance(near, far) > 0.005 || distance(previous.near, previous.far) > 0.005)) {
        triangle(previous.near, previous.far, far);
        triangle(previous.near, far, near);
        line(previous.far, far);
        if (shape.width || shape.inner) line(previous.near, near);
        if (i === 1 && !shape.radius) line(previous.near, previous.far);
        if (i === count && !shape.radius) line(near, far);
      }
      previous = { near, far };
    }
    const mesh = new THREE.Group();
    const geometry = points => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    mesh.add(new THREE.Mesh(geometry(flat), new THREE.MeshBasicMaterial({ color, transparent: true,
      opacity, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1 })));
    mesh.add(new THREE.LineSegments(geometry(outline), new THREE.LineBasicMaterial({ color, transparent: true,
      opacity: Math.min(1, opacity * 2.2), depthWrite: false, toneMapped: false })));
    mesh.position.y = 0.08;
    group.add(mesh);
    return mesh;
  }

  function strength(object, value) {
    object.children[0].material.opacity = value;
    object.children[1].material.opacity = Math.min(1, value * 2.2);
  }

  function flash(origin, facing, shape, color = colors.slash) {
    const object = groundShape(origin, facing, shape, color, 0.56);
    transient.push({ object, age: 0, duration: 0.23, paint: t => strength(object, 0.58 * (1 - t)) });
  }

  function marker(at, kind = 'rift') {
    const object = new THREE.Group();
    const rift = kind === 'rift';
    const color = kind === 'heal' ? colors.heal : colors.fold;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.48, 32),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.075;
    const vertices = kind === 'landing' ? [-0.34, 0.085, 0, 0, 0.085, 0.34, 0.34, 0.085, 0, 0, 0.085, -0.34, -0.34, 0.085, 0]
      : rift ? [0, 0.09, 0, -0.32, 0.67, 0, 0, 1.35, 0, 0.32, 0.67, 0, 0, 0.09, 0]
      : [-0.56, 0.08, 0, -0.56, 1.65, 0, 0.56, 1.65, 0, 0.56, 0.08, 0, -0.56, 0.08, 0];
    const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    const rim = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color, transparent: true, toneMapped: false }));
    object.add(ring, rim);
    object.position.set(at.x, 0, at.z);
    object.rotation.y = Math.PI / 4;
    group.add(object);
    return object;
  }

  function burst(at, color = colors.fold, height = 0.8, count = 8) {
    const array = new Float32Array(count * 6);
    const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(array, 3));
    const object = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color, transparent: true, toneMapped: false, depthWrite: false }));
    object.frustumCulled = false;
    object.position.set(at.x, height, at.z);
    group.add(object);
    transient.push({ object, age: 0, duration: 0.38, paint(t) {
      for (let i = 0; i < count; i++) {
        const angle = (i + 0.37) * Math.PI * 2 / count;
        const speed = 0.64 + (i % 3) * 0.27;
        const x = Math.sin(angle), z = Math.cos(angle);
        const y = 0.22 + ((i * 3) % 5) * 0.16;
        const a = t * speed, b = a + (1 - t) * 0.3;
        array.set([a * x, a * y - t * t * 0.25, a * z, b * x, b * y - t * t * 0.25, b * z], i * 6);
      }
      geo.attributes.position.needsUpdate = true;
      object.material.opacity = 1 - t;
    } });
  }

  function pulse(at, color = colors.fold) {
    const object = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.32, 32), new THREE.MeshBasicMaterial({ color,
      transparent: true, toneMapped: false, side: THREE.DoubleSide, depthWrite: false }));
    object.rotation.x = -Math.PI / 2;
    object.position.set(at.x, 0.095, at.z);
    group.add(object);
    transient.push({ object, age: 0, duration: 0.35, paint(t) {
      object.scale.setScalar(1 + t * 5);
      object.material.opacity = 1 - t;
    } });
  }

  function floater(at, height, text, kind = 'hit') {
    if (floating.length >= 32) floating.shift().element.remove();
    const element = document.createElement('span');
    element.className = 'combat-number combat-number--' + kind;
    element.textContent = text;
    layer.append(element);
    const drift = (floating.length % 3 - 1) * 16;
    floating.push({ at: { ...at }, height, age: 0, drift, element,
      halfWidth: element.offsetWidth / 2 + 4, halfHeight: element.offsetHeight / 2 + 3 });
  }

  function update(dt) {
    const camera = world.getCamera();
    camera.updateMatrixWorld();
    const { width, height } = layer.getBoundingClientRect();
    const occupied = [];
    for (let i = floating.length - 1; i >= 0; i--) {
      const item = floating[i];
      item.age += dt;
      if (item.age >= 0.83) {
        item.element.remove();
        floating.splice(i, 1);
      }
    }
    for (const item of floating) {
      screen.set(item.at.x, item.height, item.at.z).project(camera);
      const visible = screen.z > -1 && screen.z < 1 && Math.abs(screen.x) < 1.1 && Math.abs(screen.y) < 1.1;
      item.element.hidden = !visible;
      if (!visible) continue;
      const t = item.age / 0.83;
      const lift = reducedMotion.matches ? 10 : 10 + 43 * (1 - (1 - t) ** 2);
      const baseX = (screen.x * 0.5 + 0.5) * width + (reducedMotion.matches ? 0 : item.drift * t);
      const baseY = (0.5 - screen.y * 0.5) * height - lift;
      const inView = (x, inset, full) => Math.max(inset, Math.min(full - inset, x));
      if (!item.labelOffset) {
        item.labelOffset = labelOffsets.find(([x, y]) => occupied.every(other =>
          Math.abs(inView(baseX + x, item.halfWidth, width) - other.x) > item.halfWidth + other.halfWidth ||
          Math.abs(inView(baseY + y, item.halfHeight, height) - other.y) > item.halfHeight + other.halfHeight)) ?? labelOffsets.at(-1);
      }
      const x = inView(baseX + item.labelOffset[0], item.halfWidth, width);
      const y = inView(baseY + item.labelOffset[1], item.halfHeight, height);
      occupied.push({ x, y, halfWidth: item.halfWidth, halfHeight: item.halfHeight });
      item.element.style.opacity = Math.min(1, (1 - t) * 3);
      item.element.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
    }
    for (let i = transient.length - 1; i >= 0; i--) {
      const fx = transient[i];
      fx.age += dt;
      if (fx.age >= fx.duration) {
        dispose(fx.object);
        transient.splice(i, 1);
      } else fx.paint(fx.age / fx.duration);
    }
  }

  function reset() {
    for (const object of [...group.children]) dispose(object);
    transient.length = floating.length = 0;
    layer.replaceChildren();
  }

  return { colors, group, groundShape, strength, flash, marker, burst, pulse, floater, dispose, reset, update };
}
