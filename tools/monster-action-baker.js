'use strict';

const ATLAS_CELL = 160;
const PAGE_DIRECTIONS = 8;
const DIRECTION_COUNT = 64;
const modelScene = new THREE.Scene();
const renderCam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 12);
const bakeRenderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
bakeRenderer.setClearColor(0x000000, 0);
bakeRenderer.outputEncoding = THREE.sRGBEncoding;
modelScene.add(new THREE.HemisphereLight(0xe2e8ea, 0x65544a, 1.15));
const keyLight = new THREE.DirectionalLight(0xffe9cf, 1.25);
keyLight.position.set(-3, 5, 4);
modelScene.add(keyLight);

function projectEffect(action, phase) {
  if (phase !== 3 && phase !== 4) return null;
  const follow = phase === 4;
  const effect = new THREE.Group();
  const opacity = follow ? .52 : .88;
  const color = action.color;
  function line(points, radius = .014) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    const geo = new THREE.TubeGeometry(curve, Math.max(points.length * 2, 8), radius, 5, false);
    effect.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, opacity, transparent: true, depthWrite: false })));
  }
  function arc(radius, start, end, y, z = 0, scale = 1) {
    line(Array.from({ length: 17 }, (_, j) => {
      const angle = start + (end - start) * j / 16;
      return [Math.sin(angle) * radius, y + Math.sin(angle * 2) * .055, z + Math.cos(angle) * radius * scale];
    }), follow ? .012 : .020);
  }
  function particles(count, y, forward, spread) {
    for (let i = 0; i < count; i++) {
      const heading = Math.PI * 2 * i / count + .35;
      const radius = spread * (.70 + .20 * (i % 4));
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(.024 + .005 * (i % 3)),
        new THREE.MeshBasicMaterial({ color, opacity, transparent: true }));
      shard.position.set(Math.sin(heading) * radius, y + .065 * (i % 3), forward + Math.cos(heading) * radius * .8);
      shard.rotation.z = heading;
      effect.add(shard);
    }
  }
  switch (action.effect) {
    case 'arc':
      arc(follow ? .86 : .69, -.85, 1.22, .47, .22);
      break;
    case 'sound':
      arc(follow ? .75 : .50, -1.18, 1.18, .7, .32, .42);
      break;
    case 'ring':
      arc(follow ? 1.03 : .72, 0, 6.26, .09);
      break;
    case 'ward':
      arc(.50, 0, 6.26, follow ? .81 : .65);
      particles(6, .58, .2, .48);
      break;
    case 'rope':
      line([[-.20,.49,.2],[-.11,.31,.6],[.10, .13, 1.12],[.03,.07,1.48]], .017);
      break;
    case 'sundial':
      line([[.26,.23,.29],[.27,.09,.74],[.28,.053,1.19],[.23,.042,1.57]], .024);
      break;
    case 'spear': {
      const z = follow ? 1.38 : .91;
      line([[.13,.66,z-.33],[.13,.63,z+.25]], .013);
      line([[.08,.62,z+.19],[.13,.63,z+.30],[.18,.62,z+.19]], .016);
      break;
    }
    case 'cross':
      line([[-.64,.34,.55],[-.13,.48,.87],[.51,.56,1.02]]);
      line([[.59,.32,.53],[.12,.47,.85],[-.54,.56,1.07]]);
      break;
    case 'triple':
      for (let i = -1; i <= 1; i++) line([[i*.21,.52,.46],
        [i*.32,.53,follow ? 1.24 : .83],[i*.42,.47,follow ? 1.45 : 1.04]]);
      break;
    case 'dust': particles(8, .04, .62, follow ? .70 : .48); break;
    case 'splash': particles(11, .18, .69, follow ? .72 : .44); break;
    case 'shards': particles(10, .24, .06, follow ? .74 : .54); break;
    default:
      line([[-.22,.15,.49],[-.36,.11,.88],[-.45,.09,1.13]]);
      line([[.26,.15,.5],[.38,.11,.86],[.47,.09,1.11]]);
      break;
  }
  return effect;
}

function disposeEffect(effect) {
  if (!effect) return;
  effect.parent?.remove(effect);
  effect.traverse(obj => {
    obj.geometry?.dispose();
    obj.material?.dispose();
  });
}

function optionalScript(path) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = '../' + path;
    script.onload = () => { script.remove(); resolve(); };
    script.onerror = () => { script.remove(); reject(new Error('Could not load ' + path)); };
    document.head.append(script);
  });
}

globalThis.bakeMonster = async (id, publish) => {
  const action = MONSTER_ACTIONS[Number(id) - 1];
  if (!action || action.id !== id) throw new Error('Unknown monster ' + id);
  const models = await loadMonsterModels([id], optionalScript);
  const model = models.create(id, 1);
  const mesh = model.mesh;
  const base = mesh.geometry;
  const work = base.clone();
  const rest = base.getAttribute('position').array;
  const positions = work.getAttribute('position');
  work.setAttribute('restPosition', base.getAttribute('position'));
  work.computeBoundingBox();
  const bounds = work.boundingBox.clone();
  const originalShader = mesh.material.onBeforeCompile;
  mesh.material.onBeforeCompile = shader => {
    originalShader(shader);
    shader.vertexShader = 'attribute vec3 restPosition;\n' +
      shader.vertexShader.replace('vec3 p = position *', 'vec3 p = restPosition *');
  };
  const group = new THREE.Group();
  group.add(mesh);
  modelScene.add(group);
  mesh.frustumCulled = false;
  const creatureSpan = Math.max(bounds.max.x - bounds.min.x, bounds.max.z - bounds.min.z);
  const half = Math.max(1.26, creatureSpan * .53 + .52, action.reach + .71);
  renderCam.left = -half;
  renderCam.right = half;
  renderCam.top = half;
  renderCam.bottom = -half;
  renderCam.updateProjectionMatrix();

  try {
    for (const [mode, phases] of [['attack', ATTACK_POSES], ['knockback', RECOIL_POSES]]) {
      bakeRenderer.setSize(phases.length * ATLAS_CELL, PAGE_DIRECTIONS * ATLAS_CELL, false);
      bakeRenderer.autoClear = false;
      for (let page = 0; page < DIRECTION_COUNT / PAGE_DIRECTIONS; page++) {
        bakeRenderer.setScissorTest(false);
        bakeRenderer.setViewport(0, 0, phases.length * ATLAS_CELL, PAGE_DIRECTIONS * ATLAS_CELL);
        bakeRenderer.clear();
        bakeRenderer.setScissorTest(true);
        for (let frame = 0; frame < phases.length; frame++) {
          deformMonster(rest, positions.array, bounds, action, mode, frame);
          positions.needsUpdate = true;
          work.computeVertexNormals();
          const effect = mode === 'attack' ? projectEffect(action, frame) : null;
          if (effect) group.add(effect);
          for (let row = 0; row < PAGE_DIRECTIONS; row++) {
            const bearing = (page * PAGE_DIRECTIONS + row) * Math.PI * 2 / DIRECTION_COUNT;
            group.rotation.y = bearing;
            renderCam.position.set(0, 2.10, 4.75);
            renderCam.lookAt(0, .46, 0);
            models.draw(model, { x: 0, z: 1 }, -bearing, bearing * 180 / Math.PI, 0, 0,
              mode === 'knockback' ? [0.11, 0.15, 0.04, 0, 0][frame] : 0);
            mesh.geometry = work;
            const x = frame * ATLAS_CELL, y = (PAGE_DIRECTIONS - row - 1) * ATLAS_CELL;
            bakeRenderer.setViewport(x, y, ATLAS_CELL, ATLAS_CELL);
            bakeRenderer.setScissor(x, y, ATLAS_CELL, ATLAS_CELL);
            bakeRenderer.render(modelScene, renderCam);
          }
          disposeEffect(effect);
        }
        const sprite = bakeRenderer.domElement.toDataURL('image/png');
        await publish(mode, page, sprite);
      }
    }
  } finally {
    modelScene.remove(group);
    work.dispose();
    model.frames.forEach(geometry => geometry.dispose());
    mesh.material.map.dispose();
    mesh.material.dispose();
  }
  return { id, attack: action.name, cell: ATLAS_CELL, rowsPerPage: PAGE_DIRECTIONS,
    directionCount: DIRECTION_COUNT, angleStep: 360 / DIRECTION_COUNT,
    attackFrames: ATTACK_POSES.length, attackImpactFrame: 3, knockbackFrames: RECOIL_POSES.length };
};

globalThis.runMonsterBake = id => bakeMonster(id, async (mode, page, data) => {
  const response = await fetch('/bake-output/' + id + '/' + mode + '/' + page, {
    method: 'POST', body: data,
  });
  if (!response.ok) throw new Error('Could not write ' + mode + ' page ' + page + ': ' + await response.text());
});
