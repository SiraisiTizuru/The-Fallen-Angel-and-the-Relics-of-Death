'use strict';

// Only the species used on the active floor register a packed asset.
globalThis.MonsterModelData = Object.create(null);

async function loadMonsterModels(ids, loadScripts) {
  const catalog = new Map(MONSTER_MOVEMENT_ATLASES.monsters.map(entry => [entry.id, entry]));
  const assets = new Map();

  async function geometryFor(frame, bottom, top) {
    const bytes = Uint8Array.from(atob(frame), ch => ch.charCodeAt(0));
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'));
    const buffer = await new Response(stream).arrayBuffer();
    const count = new DataView(buffer).getUint32(0, true);
    const packed = new Int16Array(buffer, 4, count * 3);
    const height = top - bottom;
    const position = Float32Array.from(packed, (value, i) => (value / 8 - (i % 3 === 1 ? bottom : 0)) / height);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
    geometry.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(buffer, 4 + count * 6, count * 2), 2, true));
    geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(buffer, 4 + count * 10), 1));
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    return geometry;
  }

  await Promise.all([...new Set(ids)].map(async id => {
    await loadScripts(['assets/art/monsters/models/monster-' + id + '.js']);
    const data = MonsterModelData[id];
    const [texture, frames] = await Promise.all([
      new THREE.TextureLoader().loadAsync('data:image/webp;base64,' + data.texture),
      Promise.all(data.frames.map(frame => geometryFor(frame, data.bottom, data.top))),
    ]);
    texture.encoding = THREE.sRGBEncoding;
    assets.set(id, { texture, frames, bottom: data.bottom, extent: data.top - data.bottom, entry: catalog.get(id) });
    delete MonsterModelData[id];
  }));

  return {
    create(id, height) {
      const { texture, frames, entry, bottom, extent } = assets.get(id);
      const view = new THREE.Vector4(1, 0, 0, 0);
      const material = new THREE.MeshStandardMaterial({
        map: texture, roughness: 0.9, emissiveMap: texture, emissive: 0xffffff, emissiveIntensity: 0.52,
      });
      // The nearest painted view keeps fine details on the visible surface.
      // Seam UVs supply pigment for limbs outside its painted silhouette.
      material.onBeforeCompile = shader => {
        shader.uniforms.modelViewFrame = { value: view };
        shader.uniforms.modelHeight = { value: new THREE.Vector2(bottom, extent) };
        shader.vertexShader = 'uniform vec4 modelViewFrame; uniform vec2 modelHeight; varying vec2 poseUV;\n' +
          shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
            vec3 p = position * modelHeight.y + vec3(0., modelHeight.x, 0.);
            float across = dot(p.xz, modelViewFrame.xy);
            float depth = dot(p.xz, vec2(-modelViewFrame.y, modelViewFrame.x));
            vec2 px = clamp(vec2(128. + across, 204. - .94552*p.y + .32557*depth), 1., 254.);
            poseUV = vec2((modelViewFrame.w + px.x/256.)/4., 1. - (modelViewFrame.z + px.y/256.)/8.);`);
        shader.fragmentShader = 'varying vec2 poseUV;\n' + shader.fragmentShader
          .replace('#include <map_fragment>', `vec4 faceInk = texture2D(map, poseUV);
            vec3 ink = mix(texture2D(map, vUv).rgb, faceInk.rgb, smoothstep(.25, .8, faceInk.a));
            vec3 pigment = mapTexelToLinear(vec4(ink, 1.)).rgb;
            diffuseColor.rgb *= pigment;`)
          .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= pigment;');
      };
      const mesh = new THREE.Mesh(frames[0], material);
      mesh.name = entry.name;
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.userData.sharedGeometry = true;
      mesh.rotation.order = 'YXZ';
      mesh.scale.setScalar(height);
      return { mesh, height, frames, view, frameMs: entry.frameMs, phase: 0, direction: 'S' };
    },
    draw(model, facing, cameraYaw, screenAngle, phase, lean, flash) {
      const { mesh, height } = model;
      mesh.geometry = model.frames[phase];
      mesh.rotation.y = Math.atan2(facing.x, facing.z);
      const view = (Math.round((mesh.rotation.y - cameraYaw) * 4 / Math.PI) + 8) % 8;
      const angle = view * Math.PI / 4;
      model.view.set(Math.cos(angle), Math.sin(angle), view, phase);
      mesh.rotation.x = lean;
      mesh.scale.set(height * (1 + lean * 0.25), height * (1 - lean), height);
      mesh.material.emissiveIntensity = 0.52 + flash * 2;
      model.phase = phase;
      const directions = MONSTER_MOVEMENT_16_ATLASES.directions;
      model.direction = directions[(Math.round(screenAngle / 360 * directions.length) + directions.length) % directions.length];
    },
  };
}
