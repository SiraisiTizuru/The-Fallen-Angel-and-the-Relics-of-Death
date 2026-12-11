'use strict';

const HEYUN_SPRITE_ROOT = 'assets/art/ch/topdown/heyun/';
const HEYUN_WALK_FRAMES = 8;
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
const heyunFileAtlasRequests = new Map();

globalThis.receiveHeyunCombatAtlas = (name, url) => heyunFileAtlasRequests.get(name)?.finish(url);

function loadHeyunCombatImage(name, image, onError, root = HEYUN_COMBAT_ATLASES) {
  if (location.protocol !== 'file:') {
    image(root + name + '.webp');
    return;
  }
  const previous = heyunFileAtlasRequests.get(name);
  if (previous) {
    previous.listeners.push({ image, onError });
    return;
  }
  const script = document.createElement('script');
  const listeners = [{ image, onError }];
  function finish(url) {
    heyunFileAtlasRequests.delete(name);
    script.remove();
    for (const listener of listeners) {
      if (url) listener.image(url);
      else listener.onError();
    }
  }
  heyunFileAtlasRequests.set(name, { finish, listeners });
  script.onerror = () => finish(null);
  script.src = root + name + '.js';
  document.head.append(script);
}

function heyunCombatColumn(clip, frame) {
  let key = clip.keys.length - 1;
  while (key > 0 && frame < clip.keys[key]) key--;
  return clip.column + key;
}
