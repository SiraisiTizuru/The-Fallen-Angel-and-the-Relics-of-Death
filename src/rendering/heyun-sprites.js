'use strict';

const HEYUN_SPRITE_ROOT = 'assets/art/ch/topdown/heyun/';
let embeddedHeyunFrames;

function loadHeyunSprite(frame, textureLoader) {
  if (location.protocol !== 'file:') {
    const texture = textureLoader.load(HEYUN_SPRITE_ROOT + frame + '.png');
    texture.encoding = THREE.sRGBEncoding;
    return texture;
  }

  // 直接打开页面时，从内嵌图集取数据，避免 WebGL 读取 file:// 图片。
  embeddedHeyunFrames ??= new Promise(resolve => {
    const script = document.createElement('script');
    script.src = HEYUN_SPRITE_ROOT + 'file-frames.js';
    function finish(frames) {
      script.remove();
      resolve(frames);
    }
    script.onload = () => finish(window.HEYUN_FILE_FRAMES);
    script.onerror = () => finish(null);
    document.head.append(script);
  });

  const texture = new THREE.Texture();
  texture.encoding = THREE.sRGBEncoding;
  embeddedHeyunFrames.then(frames => {
    const source = frames?.[frame];
    if (source) {
      new THREE.ImageLoader().load(source, image => {
        texture.image = image;
        texture.needsUpdate = true;
      });
    }
  });
  return texture;
}

const HEYUN_COMBAT_ATLASES = 'assets/art/ch/topdown/heyun/combat64/';
const HEYUN_COMBAT_COLUMNS = { blade: 16, fold: 11, cast: 14 };
const heyunCombatTextures = new Map();
const heyunFileAtlasRequests = new Map();

globalThis.receiveHeyunCombatAtlas = (name, url) => heyunFileAtlasRequests.get(name)?.(url);

function loadHeyunCombatImage(name, image, onError, root = HEYUN_COMBAT_ATLASES) {
  if (location.protocol !== 'file:') {
    image(root + name + '.webp');
    return;
  }
  const script = document.createElement('script');
  function finish(url) {
    heyunFileAtlasRequests.delete(name);
    script.remove();
    if (url) image(url);
    else onError();
  }
  heyunFileAtlasRequests.set(name, finish);
  script.onerror = () => finish(null);
  script.src = root + name + '.js';
  document.head.append(script);
}

function getHeyunCombatTexture(group, direction) {
  const name = group + '-' + Math.floor(direction / 8);
  const existing = heyunCombatTextures.get(name);
  if (existing) {
    heyunCombatTextures.delete(name);
    heyunCombatTextures.set(name, existing);
    return existing;
  }
  const texture = new THREE.Texture();
  texture.encoding = THREE.sRGBEncoding;
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  heyunCombatTextures.set(name, texture);
  if (heyunCombatTextures.size > 8) {
    const [key, unused] = heyunCombatTextures.entries().next().value;
    heyunCombatTextures.delete(key);
    unused.dispose();
  }
  const fail = () => {
    if (heyunCombatTextures.get(name) === texture) heyunCombatTextures.delete(name);
  };
  loadHeyunCombatImage(name, url => new THREE.ImageLoader().load(url, frame => {
    if (heyunCombatTextures.get(name) !== texture) return;
    texture.image = frame;
    texture.needsUpdate = true;
  }, undefined, fail), fail);
  return texture;
}

function heyunCombatColumn(clip, frame) {
  let key = clip.keys.length - 1;
  while (key > 0 && frame < clip.keys[key]) key--;
  return clip.column + key;
}
