'use strict';

function createMonsterSprites(renderer) {
  const classic = MONSTER_MOVEMENT_ATLASES;
  const extended = MONSTER_MOVEMENT_16_ATLASES;
  const root = 'assets/art/monsters/movement/';
  const classicEntries = new Map(classic.monsters.map(monster => [monster.id, monster]));
  const extendedEntries = new Map(extended.monsters.map(monster => [monster.id, monster]));
  const atlases = new Map();
  const loader = new THREE.ImageLoader();
  const canUseExtended = renderer.capabilities.maxTextureSize >= extended.frameWidth *
    extended.framesPerDirection * extended.directionsPerRow;

  function getAtlas(id) {
    if (atlases.has(id)) return atlases.get(id);
    const texture = new THREE.Texture();
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
    texture.encoding = THREE.sRGBEncoding;
    const state = { texture, grid: new THREE.Vector2(), layout: classic };
    atlases.set(id, state);

    function load(entry, layout, fallback) {
      const perRow = layout.directionsPerRow ?? 1;
      const columns = layout.framesPerDirection * perRow;
      const rows = layout.directions.length / perRow;
      loader.load(root + entry.atlas, image => {
        if (image.width !== columns * layout.frameWidth || image.height !== rows * layout.frameHeight) {
          fallback?.();
          return;
        }
        state.layout = layout;
        state.grid.set(columns, rows);
        texture.image = image;
        texture.needsUpdate = true;
      }, undefined, fallback);
    }

    if (location.protocol !== 'file:') {
      const loadClassic = () => load(classicEntries.get(id), classic);
      if (canUseExtended) load(extendedEntries.get(id), extended, loadClassic);
      else loadClassic();
    }
    return state;
  }

  function create(id, height) {
    const atlas = getAtlas(id);
    const { frameWidth, frameHeight, origin } = extended;
    const unit = height / origin.y;
    const geometry = new THREE.PlaneGeometry(frameWidth * unit, frameHeight * unit);
    geometry.translate((frameWidth / 2 - origin.x) * unit, (origin.y - frameHeight / 2) * unit, 0);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        atlas: { value: atlas.texture },
        grid: { value: atlas.grid },
        frame: { value: new THREE.Vector2() },
        cellPixels: { value: new THREE.Vector2(frameWidth, frameHeight) },
        flash: { value: 0 },
      },
      vertexShader: `varying vec2 tex;
        void main() {
          tex = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }`,
      fragmentShader: `uniform sampler2D atlas;
        uniform vec2 grid, frame, cellPixels;
        uniform float flash;
        varying vec2 tex;
        void main() {
          vec2 withinCell = (vec2(.5) + tex * (cellPixels - vec2(1.))) / cellPixels;
          vec4 color = texture2D(atlas, (frame + withinCell) / grid);
          if (color.a < .45) discard;
          gl_FragColor = vec4(mix(color.rgb, vec3(1., .72, .53), flash), color.a);
        }`,
    });
    const mesh = new THREE.Mesh(geometry, material);
    return { mesh, atlas, frameMs: extendedEntries.get(id).frameMs, direction: null, phase: 0 };
  }

  function draw(sprite, camera, angle, phase, flash) {
    const { atlas, mesh } = sprite;
    mesh.visible = !!atlas.texture.image;
    if (!mesh.visible) return false;
    mesh.quaternion.copy(camera.quaternion);
    const { directions, directionsPerRow = 1, framesPerDirection } = atlas.layout;
    const count = directions.length;
    const index = ((Math.round(angle * count / 360) % count) + count) % count;
    const column = index % directionsPerRow * framesPerDirection + phase;
    const row = count / directionsPerRow - 1 - Math.floor(index / directionsPerRow);
    mesh.material.uniforms.frame.value.set(column, row);
    mesh.material.uniforms.flash.value = flash;
    sprite.direction = directions[index];
    sprite.phase = phase;
    return true;
  }

  return { create, draw };
}
