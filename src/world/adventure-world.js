"use strict";
/* ==========================================================================
   HD-2D · 真 3D 环境版（iso3d）
   --------------------------------------------------------------------------
   与 iso.html 的区别：
     · 地面 = 真 3D 网格（连续 PBR 贴图，世界空间 UV → 天然无缝）
     · 光   = 真方向光 + ShadowMap（真阴影）+ 路灯点光
     · 建筑 = 真 3D 体块（投出真影子）
     · 道具 = 2D 立绘公告板（保留 HD-2D 招牌）+ 接地影
     · 角色 = 2D 立绘公告板（8 方向）
     · 后处理：泛光 Bloom + 移轴景深 Tilt-Shift + 调色
   相机 = 正交 + 45° 锁死，像素尺度与 2D iso 完全一致：
     +u(世界X) → (+32,+16) 像素 ／ +v(世界Z) → (-32,+16) 像素   (TW=64,TH=32)
   ========================================================================== */
const TW = 64, TH = 32, MW = 72, MH = 72;   // 原 TileWorld 常量（旧瓦片地图引擎已移除，仅保留数值）
const EMPTY_MAP = true;                     // 唯一场景为灰烬渡口 / 地牢；旧瓦片地图（学院）已随 tile-world.js 移除
const ASH_MAP = document.body.dataset.map === 'ash-crossing' ? (window.activeAshDungeon ?? window.AshCrossing) : null;
const dungeon = !!ASH_MAP?.layout.floor;
if (dungeon) document.body.dataset.lighting = 'dungeon';
const returningFromDungeon = ASH_MAP?.layout.id === 'ash-crossing' &&
  new URLSearchParams(location.search).get('from') === 'dungeon';
const spawn = returningFromDungeon
  ? { x: ASH_MAP.layout.exit.x, z: ASH_MAP.layout.exit.z + 1.9 }
  : ASH_MAP?.layout.spawn ?? { x: 36.5, z: 21.5 };

const cv = document.getElementById('cv'), hudLog = document.getElementById('log'), perf = document.getElementById('perf');
window.onerror = function(m, u, l, c){ try{ document.getElementById('log').textContent='❌ '+m+' @'+(l||'')+':'+(c||''); }catch(e){} };
addEventListener('unhandledrejection', e=>{ try{ document.getElementById('log').textContent='❌ '+e.reason; }catch(_){} });
const touchDisplay = matchMedia('(pointer: coarse)').matches;
const ULTRA = !touchDisplay && location.protocol === 'file:';
window.__ULTRA = ULTRA;
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: EMPTY_MAP && !ASH_MAP, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, touchDisplay ? 1.25 : ULTRA ? 2 : 1.5));
renderer.shadowMap.enabled = ULTRA || !!ASH_MAP;
renderer.shadowMap.type = ULTRA ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
if (THREE.sRGBEncoding) renderer.outputEncoding = THREE.sRGBEncoding;
if (THREE.ACESFilmicToneMapping) renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = dungeon ? 1.12 : ASH_MAP ? 0.89 : EMPTY_MAP ? 1.3 : 1.05;

const scene = new THREE.Scene();   // 不用距离雾（正交下会整片变黑）

/* ★ 灯光池：场景里只保留 3 个真点光源，~18 盏灯全部改"登记"
   → 光对象数恒定 ⇒ 不触发着色器重编译 ⇒ 手机帧率大增 */
window.__LPOOL = (typeof LightPool !== 'undefined') ? new LightPool(3) : null;   // ★ 兜底：bake.js 没加载也不崩
if (window.__LPOOL) window.__LPOOL.attach(scene);
scene.background = new THREE.Color(dungeon ? 0x111419 : ASH_MAP ? 0x1e2625 : EMPTY_MAP ? 0xc8e3f2 : 0x05070f);
// 注意：正交相机在 ~260 单位外，距离雾会把整个场景吃掉 → 不用距离雾

/* ---------------- 相机（正交 · 45° 锁死 · 像素级对齐 2D iso） ---------------- */
let W = 1, H = 1, hw = 1, vh = 1, UNIT_PX = 45.26, zoomH = 1, zoomW = 0;
const CAM_DIR = new THREE.Vector3(Math.cos(Math.PI / 6) * Math.cos(Math.PI / 4), Math.sin(Math.PI / 6), Math.cos(Math.PI / 6) * Math.sin(Math.PI / 4)); // 仰角30° 方位45°
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 100, 520);
/* ★ 视角切换：正交(HD-2D 原样) ↔ 透视(3D 自由视角) —— 正交路径一行不改 */
const camP = new THREE.PerspectiveCamera(70, 1, 0.1, 900);
let CAM_MODE = 'hd2d';
// ★ 透视专用（俯视玩家）
const camPS = { yaw: 0.9, pitch: -0.32, dist: 6.0 };   // ★ 之前那个透视版本（复用）
function CAM() { return CAM_MODE === 'persp' ? camP : cam; }
const camTarget = new THREE.Vector3(spawn.x, ASH_MAP ? 1.05 : 0, spawn.z);

function resize() {
  W = innerWidth; H = innerHeight;
  renderer.setSize(W, H, false);
  cv.style.width = W + 'px'; cv.style.height = H + 'px';
  // 关键：让 1 世界单位 X = TW/2 像素（与 2D 菱形完全同尺度）
  hw = 0.7071 * W / TW / zoomH;                    // ★ zoomH 越大 = 视野越小 = 放大
  vh = hw * H / W;
  if (ASH_MAP) {
    vh = Math.max(10.4, 7.4 * H / W) / zoomH;
    hw = vh * W / H;
  }
  if (zoomW > 0) hw = zoomW * 0.7071 * W / TW / 1; // ★ zoomW 独立控制宽度（0=自适应）
  cam.left = -hw; cam.right = hw; cam.top = vh; cam.bottom = -vh;
  cam.updateProjectionMatrix();
  camP.aspect = W / (H || 1); camP.updateProjectionMatrix();
  UNIT_PX = W / (2 * hw);
  if (typeof onResizeFx === 'function') onResizeFx();
}

/* ---------------- 材质 ---------------- */
const L = new THREE.TextureLoader();
const TEX_CACHE = {};
const DAYLIGHT_TEXTURE_COLORS = { albedo: '#535d72', normal: '#8080ff', rough: '#ffffff' };
const DAYLIGHT_TEXTURE_IMAGES = {};
function daylightTextureImage(kind) {
  if (!DAYLIGHT_TEXTURE_IMAGES[kind]) {
    const image = document.createElement('canvas');
    image.width = image.height = 1;
    const ctx = image.getContext('2d');
    ctx.fillStyle = DAYLIGHT_TEXTURE_COLORS[kind];
    ctx.fillRect(0, 0, 1, 1);
    DAYLIGHT_TEXTURE_IMAGES[kind] = image;
  }
  return DAYLIGHT_TEXTURE_IMAGES[kind];
}
function loadTex(name, kind) {
  const key = name + '|' + kind;
  if (TEX_CACHE[key]) return TEX_CACHE[key];
  const url = kind === 'albedo' ? ('assets/art/tex/' + name + '.jpg')
            : ('assets/art/tex/' + name + '_' + (kind === 'normal' ? 'n' : 'r') + '.jpg');
  const t = L.load(url);
  if (EMPTY_MAP && !t.image) {
    t.image = daylightTextureImage(kind);
    t.needsUpdate = true;
  }
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (kind === 'albedo' && THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding;
  t.anisotropy = Math.min(ULTRA ? 16 : 8, (renderer.capabilities && renderer.capabilities.getMaxAnisotropy) ? renderer.capabilities.getMaxAnisotropy() : 8);
  TEX_CACHE[key] = t; return t;
}
function pbrMat(name, opt) {
  opt = opt || {};
  const m = new THREE.MeshStandardMaterial({
    map: loadTex(name, 'albedo'),
    normalMap: loadTex(name, 'normal'),
    roughnessMap: loadTex(name, 'rough'),
    metalness: 0.0, roughness: 0.95,
  });
  Object.assign(m, opt);
  return m;
}


/* ==========================================================
   ★ 烘焙 GI（世界坐标）—— 旧瓦片地图移除后的空实现
   原先对瓦片地图上的静态发光体（路灯 / 喷泉 / 祭坛 / 大锅）做遮挡步进烘焙；
   旧地图与那些发光体已随 tile-world.js 移除 → 现场景无静态光源可烘。
   返回 1×1 全黑贴图：所有 GI 采样结果恒为 0，与移除前（空发光体列表）完全一致。
   ========================================================== */
/* ★ 光场高度层（世界 Y，低→高）。giSampleGLSL() 仍按此约定生成采样代码。 */
const GI_SLAB_Y = [0.0, 2.5, 5.0, 8.0];
const GI_SLABS = GI_SLAB_Y.length;
const GI_YMAX = GI_SLAB_Y[GI_SLABS - 1];
function bakeGI(){
  const data = new Uint8Array([0, 0, 0, 255]);
  const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
  tex.needsUpdate = true; tex.minFilter = THREE.LinearFilter; tex.magFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}
/* 生成"按高度采样光场"的 GLSL 片段（常量直接烘成字面量） */
function giSampleGLSL(){
  const GIH=MH*2, N=GIH*GI_SLABS;
  return [
    'vec3 giSample(vec2 wxz, float wy){',
    '  float hN = clamp(wy/' + GI_YMAX.toFixed(1) + ', 0.0, 1.0) * ' + (GI_SLABS-1).toFixed(1) + ';',
    '  float s0 = floor(hN), fr = hN - s0;',
    '  float s1 = min(s0 + 1.0, ' + (GI_SLABS-1) + '.0);',
    '  float gy = clamp(wxz.y/' + MH.toFixed(1) + ', 0.0, 1.0);',
    // 半像素内缩 → 避免跨层渗色
    '  float off = 0.5 + gy*' + (GIH-1).toFixed(1) + ';',
    '  float u = clamp(wxz.x/' + MW.toFixed(1) + ', 0.0, 1.0);',
    '  vec3 c0 = texture2D(uGI, vec2(u, (s0*' + GIH.toFixed(1) + '+off)/' + N.toFixed(1) + ')).rgb;',
    '  vec3 c1 = texture2D(uGI, vec2(u, (s1*' + GIH.toFixed(1) + '+off)/' + N.toFixed(1) + ')).rgb;',
    '  return mix(c0, c1, fr);',
    '}'
  ].join('\n');
}
const GI_TEX = bakeGI();
/* ---------------- 3D 角色 GI 注入（仅 __USE_3D_CHAR 模式使用） ---------------- */
function injectCharGI(root){                 // ★ 让 3D 角色也吃烘焙 GI（被霓虹染色）
  root.traverse(o=>{ if(o.isMesh && o.material){
    o.material.onBeforeCompile=(sh)=>{
      sh.uniforms.uGI={value:GI_TEX};
      sh.uniforms.uTime={value:0}; sh.uniforms.uSway={value:0};
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vWPx;\nvarying float vWY;\nuniform float uTime; uniform float uSway;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\n{ float low=max(0.0,(0.95-transformed.y)); float k=low*low*0.16*(0.5+uSway); transformed.x += sin(uTime*2.6 + position.y*3.0 + position.x*2.0)*k; transformed.z += cos(uTime*2.1 + position.y*2.6)*k*0.7; float sy=clamp(transformed.y/1.86,0.0,1.0); float sc=0.88+0.26*sy; transformed.x*=sc; transformed.z*=sc; }\n{vec4 _wp=modelMatrix*vec4(transformed,1.0);vWPx=_wp.xz;vWY=_wp.y;}')
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uGI;varying vec2 vWPx;varying float vWY;\n'+giSampleGLSL())
        .replace('#include <dithering_fragment>','#include <dithering_fragment>\n  vec3 gi=giSample(vWPx, vWY);\n  gl_FragColor.rgb += gi*1.7;');
      o.material.userData.sh=sh;
    };
    o.material.needsUpdate=true;
  }});
}
const ashWorld = ASH_MAP?.create(THREE, scene);

/* ---------------- 光照 ---------------- */
const hemi = EMPTY_MAP
  ? new THREE.HemisphereLight(0xf4faff, 0xb5bec9, 1.75)
  : new THREE.HemisphereLight(0xffd2b0, 0x2a2430, 1.05);
scene.add(hemi);
const sun = EMPTY_MAP
  ? new THREE.DirectionalLight(0xfff1d9, 3.2)
  : new THREE.DirectionalLight(0xffc79a, 1.65);
sun.position.set(-30, EMPTY_MAP ? 100 : 50, 26);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);   // ★ 4096 太重→2048（视觉几乎无差，帧率翻倍）
sun.shadow.camera.near = 1; sun.shadow.camera.far = 400;
const SH = 52;
sun.shadow.camera.left = -SH; sun.shadow.camera.right = SH;
sun.shadow.camera.top = SH; sun.shadow.camera.bottom = -SH;
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
sun.target.position.set(36, 0, 36);
scene.add(sun); scene.add(sun.target);
// 冷色补光（拉开冷暖对比，让 PBR 地面/木屋顶更有层次）
const fill = new THREE.DirectionalLight(0x6a7ab0, 0.22);
fill.position.set(30, 40, 30); scene.add(fill);
if (dungeon) {
  // 微弱的冷色环境光保留墙面和地面的层次，主要照明仍来自角色附近。
  scene.remove(sun, sun.target, fill);
  hemi.color.setHex(0xa6b3c5);
  hemi.groundColor.setHex(0x3d3a39);
  hemi.intensity = 0.32;
} else if (ASH_MAP) {
  hemi.color.setHex(0x99afbf);
  hemi.groundColor.setHex(0x42404a);
  hemi.intensity = 0.83;
  sun.color.setHex(0xb7c9d8);
  sun.intensity = 0.72;
  sun.position.set(4, 45, 14);
  sun.target.position.set(40, 0, 33);
  if (touchDisplay || matchMedia('(max-width: 620px)').matches) sun.shadow.mapSize.set(1024, 1024);
  fill.color.setHex(0x95a5b9);
  fill.intensity = 0.29;
}

/* ---------------- 角色（鹤允 64 向，旧地图 8 向） ---------------- */
const DIRS = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'];
const CH_ANG = { S: 0, SE: 45, E: 90, NE: 135, N: 180, NW: 225, W: 270, SW: 315 };
const CH_BASE = EMPTY_MAP ? HEYUN_SPRITE_ROOT : 'assets/art/ch/';
const CH = {};
const CH_WALK = {};
const HEYUN_DIRECTIONS = 64;
const HEYUN_DIRECTIONS_PER_PAGE = 8;
const heyunAtlasPages = [];
const daggerAtlasPages = new Map();
function loadDaggerPage(form, page) {
  const name = HeyunDaggerForms[form].group + '-' + page;
  if (daggerAtlasPages.has(name)) return daggerAtlasPages.get(name);
  if (daggerAtlasPages.size >= 8) {
    const oldest = daggerAtlasPages.keys().next().value;
    daggerAtlasPages.get(oldest).dispose();
    daggerAtlasPages.delete(oldest);
  }
  const texture = new THREE.Texture();
  texture.encoding = THREE.sRGBEncoding;
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  daggerAtlasPages.set(name, texture);
  const onError = () => console.warn('无法读取鹤允短匕首图集', name);
  loadHeyunCombatImage(name, url => {
    new THREE.ImageLoader().load(url, image => {
      if (daggerAtlasPages.get(name) !== texture) return;
      texture.image = image;
      texture.needsUpdate = true;
    }, undefined, onError);
  }, onError);
  return texture;
}
function loadHeroTexture(file) {
  if (EMPTY_MAP) return loadHeyunSprite(file, L);
  const texture = L.load(CH_BASE + file + '.png');
  if (THREE.sRGBEncoding) texture.encoding = THREE.sRGBEncoding;
  return texture;
}
for (const dir of DIRS) {
  CH[dir] = loadHeroTexture((EMPTY_MAP ? 'idle/' : '') + 'dir_' + dir);
  if (EMPTY_MAP) {
    CH_WALK[dir] = Array.from({ length: HEYUN_WALK_FRAMES }, (_, i) => loadHeroTexture('walk/dir_' + dir + '_0' + (i + 1)));
  }
}
function dirFromAngle(a) { a = ((a % 360) + 360) % 360; let best = 'S', bd = 999; for (const d of DIRS) { const k = Math.abs(((CH_ANG[d] - a + 540) % 360) - 180); if (k < bd) { bd = k; best = d; } } return best; }

function loadHeyunAtlas(page) {
  if (heyunAtlasPages[page]) return heyunAtlasPages[page];

  const texture = new THREE.Texture();
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  if (THREE.sRGBEncoding) texture.encoding = THREE.sRGBEncoding;
  heyunAtlasPages[page] = texture;

  const base = CH_BASE + 'directions64/';
  const loadImage = url => {
    new THREE.ImageLoader().load(url, image => {
      texture.image = image;
      texture.needsUpdate = true;
    });
  };
  if (location.protocol === 'file:') {
    const script = document.createElement('script');
    script.src = base + 'file-atlas-' + page + '.js';
    script.onload = () => {
      const url = window.HEYUN_ATLAS_FILES?.[page];
      if (url) {
        delete window.HEYUN_ATLAS_FILES[page];
        loadImage(url);
      }
      script.remove();
    };
    script.onerror = () => script.remove();
    document.head.append(script);
  } else {
    loadImage(base + 'atlas-' + page + '.png');
  }
  return texture;
}

const hero = { x: spawn.x, y: spawn.z, dir: 'S', facing: 0, t: 0, speed: 5.2, vx: 0, vy: 0, hp: 100, maxHp: 100 };
function setHeroFacing(angle) {
  hero.dir = dirFromAngle(angle);
  if (EMPTY_MAP) {
    const index = Math.round(angle * HEYUN_DIRECTIONS / 360);
    hero.facing = ((index % HEYUN_DIRECTIONS) + HEYUN_DIRECTIONS) % HEYUN_DIRECTIONS;
  }
}
if (EMPTY_MAP) loadHeyunAtlas(0);
let walkPhase = 0;
window.__hero = hero;
/* ★ 角色改为「吃光的公告板」：采样烘焙 GI + 方向光 + 边缘光 → 与场景交互 */
CH.S.anisotropy = 8; CH.S.minFilter = THREE.LinearMipmapLinearFilter;
const heroUni = {
  uSceneTint: { value: new THREE.Vector3(...(ASH_MAP && !dungeon ? [0.74, 0.79, 0.85] : [1, 1, 1])) },
  uMap: { value: CH.S }, uFrame: { value: new THREE.Vector4(0, 0, 1, 1) },
  uGI: { value: GI_TEX }, uGIk: { value: 0.55 },
  uRimK: { value: dungeon ? 0.22 : ASH_MAP ? 0.18 : 0.28 },
  uAmbK: { value: dungeon ? 0.18 : ASH_MAP ? 0.15 : EMPTY_MAP ? 0.12 : 0.06 },
};
const HERO_H = 118 / UNIT_PX, HERO_W = HERO_H * (EMPTY_MAP ? 186 / 300 : 0.56);
const heroMat = new THREE.ShaderMaterial({
  transparent:true, depthWrite:true, uniforms: heroUni,
  vertexShader:`varying vec2 vUv; varying vec3 vWP;
    void main(){ vUv=uv; vec4 wp=modelMatrix*vec4(position,1.0); vWP=wp.xyz;
      gl_Position=projectionMatrix*viewMatrix*wp; }`,
  fragmentShader:`
    uniform sampler2D uMap,uGI;
    uniform vec4 uFrame;
    uniform float uGIk,uRimK,uAmbK;
    uniform vec3 uSceneTint;
    varying vec2 vUv; varying vec3 vWP;
    float lumOf(vec3 c){ return dot(c, vec3(0.299,0.587,0.114)); }
    void main(){
      vec4 t = texture2D(uMap, uFrame.xy + vUv * uFrame.zw);
      if(t.a < 0.35) discard;
      float tl = lumOf(t.rgb);
      vec3 gi = texture2D(uGI, vWP.xz/vec2(${MW}.0,${MH}.0)).rgb;
      float adapt = pow(max(1.0 - tl, 0.0), 1.2);
      vec3 col = t.rgb + gi * uGIk * adapt;
      col *= (1.0 + uAmbK);
      float aEdge = length(vec2(dFdx(t.a), dFdy(t.a)));
      col += vec3(1.00,0.99,0.97) * uRimK * clamp(aEdge*1.6,0.0,1.0) * pow(max(1.0-tl,0.0),0.9);
      gl_FragColor = vec4(clamp(col * uSceneTint, 0.0, 1.0), t.a);
    }`
});
const heroGeo = new THREE.PlaneGeometry(HERO_W, HERO_H); heroGeo.translate(0, HERO_H/2, 0);  // 原点=脚底
const heroMesh = new THREE.Mesh(heroGeo, heroMat);
heroMesh.position.set(hero.x, 0, hero.y); scene.add(heroMesh);

/* ==========================================================
   ★ 真 3D 角色（混元：图生3D → 绑骨骼 → 动画；Y-up 直立）
   ========================================================== */
let charRoot=null, charReady=false, charPhase=0;
const BONES={};
const CHAR_YAW0 = 0;              // 模型朝向基准（0=面朝 -Z）
const _UNUSED_MAP = {
  'Pelvis':'Hips',
  'L_Hip':'LeftUpLeg','L_Knee':'LeftLeg','L_Ankle':'LeftFoot','L_Foot':'LeftToeBase',
  'R_Hip':'RightUpLeg','R_Knee':'RightLeg','R_Ankle':'RightFoot','R_Foot':'RightToeBase',
  'Spine1':'Spine','Spine2':'Spine1','Spine3':'Spine2','Neck':'Neck','Head':'Head',
  'L_Collar':'LeftShoulder','L_Shoulder':'LeftArm','L_Elbow':'LeftForeArm','L_Wrist':'LeftHand',
  'R_Collar':'RightShoulder','R_Shoulder':'RightArm','R_Elbow':'RightForeArm','R_Wrist':'RightHand'
};
(function loadChar(){ if(!window.__USE_3D_CHAR) return;   // 2D 八方向模式下不加载 3D 角色
  function b64buf(b64){ const bin=atob(b64); const n=bin.length,u=new Uint8Array(n); for(let i=0;i<n;i++)u[i]=bin.charCodeAt(i); return u.buffer; }
  const loader=new THREE.GLTFLoader();
  loader.parse(b64buf(window.RIGGED_B64||''), '', (g)=>{
    charRoot=g.scene;
    charRoot.scale.setScalar(1.62);                 // ★ 放大到与 2D 相称（≈3.0 世界单位）
    charRoot.traverse(o=>{ if(o.isMesh){ o.frustumCulled=false; if(o.material){ o.material.metalness=Math.min(o.material.metalness||0,0.1); o.material.side=THREE.FrontSide; } } });
    charRoot.rotation.order='YXZ'; charRoot.rotation.x=0.30;   // ★ 后仰 → 仰视感（脸朝相机）
    charRoot.position.set(hero.x, 0, hero.y); scene.add(charRoot);
    injectCharGI(charRoot); window.__charMats=[]; charRoot.traverse(o=>{ if(o.isMesh&&o.material) window.__charMats.push(o.material); });
    // 收集骨骼（用「程序化动画」，不用对不上的 AI 动画）
    charRoot.traverse(o=>{ if(o.isBone){ BONES[o.name]=o; if(!o.userData.rest){ o.userData.rest=o.rotation.clone(); o.userData.restY=o.position.y; } } });
    charReady=true; if(heroMesh) heroMesh.visible=false;
    say('✅ 真 3D 角色（'+Object.keys(BONES).length+' 骨骼，程序化动画）');
  }, ()=>{ say('⚠ 3D 角色加载失败'); });
})();

/* ★ 接地影（软黑椭圆，锁在脚下 → 不飘） */
const contactTex = (function(){ const c=document.createElement('canvas'); c.width=c.height=128; const g=c.getContext('2d');
  const gr=g.createRadialGradient(64,64,0,64,64,64); gr.addColorStop(0,'rgba(255,255,255,1)'); gr.addColorStop(0.5,'rgba(255,255,255,0.5)'); gr.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=gr; g.fillRect(0,0,128,128); return new THREE.CanvasTexture(c); })();
function addContact(x,z,r,op){ const m=new THREE.Mesh(new THREE.PlaneGeometry(r,r),
  new THREE.MeshBasicMaterial({ map:contactTex, color:0x000000, transparent:true, opacity:op||0.5, depthWrite:false }));
  m.rotation.x=-Math.PI/2; m.position.set(x, 0.03, z); scene.add(m); return m; }


let adventureCombat;
const adventureInput = createAdventureInput({
  canvas: cv,
  hero, heroMesh, heroHeight: HERO_H, map: ASH_MAP, mapWidth: MW, mapHeight: MH,
  getCamera: CAM, isPerspective: () => CAM_MODE === 'persp', cameraSettings: camPS,
  clickEnemy: event => adventureCombat?.clickEnemy(event),
});
const {
  mouseFacing, mouseAim, readMouseAim, clickWalk, pointAt, walkTo,
  clearClickPath, stopClickWalk, updateClickDrag,
} = adventureInput;
const mouseCameraDirection = new THREE.Vector3();
const clickDestination = new THREE.Mesh(
  new THREE.RingGeometry(0.29, 0.37, 32),
  new THREE.MeshBasicMaterial({ color: 0xf2c984, opacity: 0.9, transparent: true, depthWrite: false }),
);
clickDestination.rotation.x = -Math.PI / 2;
clickDestination.visible = false;
scene.add(clickDestination);

function tryMove(nx, ny) {
  const start = { x: hero.x, z: hero.y };
  const proposed = ASH_MAP.move(hero.x, hero.y, nx - hero.x, ny - hero.y);
  const position = adventureCombat?.limitMovement(start, proposed) ?? proposed;
  hero.x = position.x;
  hero.y = position.z;
}
function say(t) { hudLog.innerHTML = t; }

/* ---------------- 后处理：Bloom + TiltShift + Grade ---------------- */
const fxOn = { v: !EMPTY_MAP };
let rtScene, rtBright, rtBlur, mBright, mBlurX, mBlurY, mComp, quad, quadScene, quadCam;
function initFX() {
  const opt = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  rtScene = new THREE.WebGLRenderTarget(1, 1, opt);
  rtBright = new THREE.WebGLRenderTarget(1, 1, opt);
  rtBlur = new THREE.WebGLRenderTarget(1, 1, opt);
  quadScene = new THREE.Scene();
  quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null); quadScene.add(quad);
  const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const BRIGHT = 'uniform sampler2D tDiffuse;uniform float uThr;varying vec2 vUv;void main(){vec3 c=texture2D(tDiffuse,vUv).rgb;float l=dot(c,vec3(0.299,0.587,0.114));float k=max(0.0,l-uThr)/max(0.001,1.0-uThr);gl_FragColor=vec4(c*k,1.0);}';
  const BLUR = 'uniform sampler2D tDiffuse;uniform vec2 uDir;varying vec2 vUv;void main(){vec3 s=vec3(0.0);float w[5];w[0]=0.227;w[1]=0.194;w[2]=0.121;w[3]=0.054;w[4]=0.016;s+=texture2D(tDiffuse,vUv).rgb*w[0];for(int i=1;i<5;i++){s+=texture2D(tDiffuse,vUv+uDir*float(i)).rgb*w[i];s+=texture2D(tDiffuse,vUv-uDir*float(i)).rgb*w[i];}gl_FragColor=vec4(s,1.0);}';
  const COMP = 'uniform sampler2D tScene,tBloom;uniform vec2 uTexel;uniform float uHaze;varying vec2 vUv;void main(){float d=abs(vUv.y-0.52);float r=clamp((d-0.20)/0.26,0.0,1.0);r=r*r*6.0;vec3 col=vec3(0.0);float tot=0.0;for(int i=-3;i<=3;i++){for(int j=-3;j<=3;j++){vec2 o=vec2(float(i),float(j))*uTexel*r;float w=1.0/(1.0+float(i*i+j*j));col+=texture2D(tScene,vUv+o).rgb*w;tot+=w;}}col/=tot;vec3 bl=texture2D(tBloom,vUv).rgb;col+=bl*0.5;float l=dot(col,vec3(0.299,0.587,0.114));col=mix(col*vec3(0.92,0.95,1.12),col*vec3(1.10,1.03,0.92),smoothstep(0.12,0.85,l));col=mix(vec3(l),col,1.16);col=mix(vec3(0.5),col,0.96);float hz=smoothstep(0.32,1.0, length((vUv-0.5)*vec2(1.15,1.0))*1.45);vec3 glow=vec3(0.44,0.30,0.24);col+=glow*hz*uHaze*0.40;col=mix(col,col*1.05+vec3(0.06,0.045,0.04),uHaze*hz*0.5);gl_FragColor=vec4(clamp(col,0.0,1.0),1.0);}';
  const mk = (fs, u) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false });
  mBright = mk(BRIGHT, { tDiffuse: { value: null }, uThr: { value: 0.70 } });
  mBlurX = mk(BLUR, { tDiffuse: { value: null }, uDir: { value: new THREE.Vector2() } });
  mBlurY = mk(BLUR, { tDiffuse: { value: null }, uDir: { value: new THREE.Vector2() } });
  mComp = mk(COMP, { tScene: { value: null }, tBloom: { value: null }, uTexel: { value: new THREE.Vector2() }, uHaze: { value: 0 } });
}
function onResizeFx() {
  const dpr = renderer.getPixelRatio();
  rtScene.setSize(W * dpr, H * dpr);
  const _bs = ULTRA ? 0.4 : 0.25;
  const bw = Math.max(2, (W * dpr * _bs) | 0), bh = Math.max(2, (H * dpr * _bs) | 0);
  rtBright.setSize(bw, bh); rtBlur.setSize(bw, bh);
  mBlurX.uniforms.uDir.value.set(1.6 / bw, 0);
  mBlurY.uniforms.uDir.value.set(0, 1.6 / bh);
  mComp.uniforms.uTexel.value.set(1 / (W * dpr), 1 / (H * dpr));
}
initFX();
function blit(mat) { quad.material = mat; renderer.render(quadScene, quadCam); }

/* ---------------- 主循环 ---------------- */
let last = null, frames = 0, lastF = performance.now(), fps = 0;
function loop(now) {
  const dt = Math.max(0, Math.min((now - (last ?? now)) / 1000, 0.05)); last = now;

  const activeCamera = CAM();
  const mouseAvailable = mouseFacing.active;
  const mouseAimReady = mouseAvailable && readMouseAim(activeCamera);
  const movementLocked = adventureCombat?.movementLocked;
  const keyboardMoving = !movementLocked && adventureInput.forwardHeld;
  const touchSpeed = movementLocked ? 0 : adventureInput.touchMove.length();
  if (movementLocked) {
    stopClickWalk();
    hero.vx = hero.vy = 0;
  } else if (keyboardMoving || touchSpeed) {
    adventureCombat?.cancelTarget();
    stopClickWalk();
  } else {
    updateClickDrag(now);
  }
  while (clickWalk.path.length && Math.hypot(clickWalk.path[0].x - hero.x, clickWalk.path[0].z - hero.y) < 0.002) {
    clickWalk.path.shift();
    if (!clickWalk.path.length) hero.vx = hero.vy = 0;
  }
  const waypoint = clickWalk.path[0];
  const cameraAngle = CAM_MODE === 'persp' ? camPS.yaw + Math.PI : Math.PI / 4;
  const cameraCos = Math.cos(cameraAngle), cameraSin = Math.sin(cameraAngle);
  let inX = 0, inY = 0;
  let waypointDistance = Infinity;
  if (touchSpeed) {
    // Compensate for the camera tilt so the hero follows the thumb on screen.
    const pitchScale = Math.max(0.2, Math.abs(activeCamera.getWorldDirection(mouseCameraDirection).y));
    inX = adventureInput.touchMove.x * pitchScale;
    inY = adventureInput.touchMove.y;
    const length = Math.hypot(inX, inY);
    inX /= length;
    inY /= length;
  } else if (keyboardMoving && mouseAimReady) {
    // 补偿俯视造成的纵向压缩，让世界移动方向对准屏幕上的鼠标。
    const pitchScale = Math.max(0.2, Math.abs(activeCamera.getWorldDirection(mouseCameraDirection).y));
    const forwardX = mouseAim.x * pitchScale;
    const forwardY = mouseAim.y;
    const length = Math.hypot(forwardX, forwardY);
    inX = forwardX / length;
    inY = forwardY / length;
  } else if (keyboardMoving) {
    inY = -1;
  } else if (waypoint) {
    const dx = waypoint.x - hero.x, dz = waypoint.z - hero.y;
    waypointDistance = Math.hypot(dx, dz);
    inX = (dx * cameraCos - dz * cameraSin) / waypointDistance;
    inY = (dx * cameraSin + dz * cameraCos) / waypointDistance;
  }
  const followMouse = !touchSpeed && !waypoint && mouseAvailable && !charReady;
  if (keyboardMoving || waypoint || touchSpeed) {
    // 平滑加速，转向时沿新的方向保持速度，避免转身后仍往旧方向滑。
    const previousSpeed = Math.hypot(hero.vx, hero.vy);
    const targetSpeed = hero.speed * (touchSpeed || 1);
    const speed = previousSpeed + (targetSpeed - previousSpeed) * Math.min(1, 9 * dt);
    hero.vx = inX * speed;
    hero.vy = inY * speed;
  } else {
    const remaining = 1 - Math.min(1, 14 * dt);
    hero.vx *= remaining;
    hero.vy *= remaining;
  }
  const sp = Math.hypot(hero.vx, hero.vy);
  const fromX = hero.x, fromZ = hero.y;
  if (sp > 0.02) {
    const wx = hero.vx * cameraCos + hero.vy * cameraSin;
    const wz = -hero.vx * cameraSin + hero.vy * cameraCos;
    const step = Math.min(dt, waypointDistance / sp);
    tryMove(hero.x + wx * step, hero.y + wz * step);
    if (waypoint && step > 0 && Math.hypot(hero.x - fromX, hero.y - fromZ) < 0.0001) clearClickPath();
    if (waypoint || touchSpeed) {
      const tilt = Math.abs(activeCamera.getWorldDirection(mouseCameraDirection).y);
      setHeroFacing(Math.atan2(inX, inY * tilt) * 180 / Math.PI);
    } else if (!followMouse) {
      if (CAM_MODE === 'persp' && !EMPTY_MAP) {
        // 旧地图透视模式按移动方向与相机朝向的夹角选图。
        const moveAng = Math.atan2(wx, wz) * 180 / Math.PI;
        const rel = moveAng - (camPS.yaw + Math.PI) * 180 / Math.PI;
        setHeroFacing(180 - rel);
      } else {
        setHeroFacing(Math.atan2(hero.vx, hero.vy) * 180 / Math.PI);
      }
    }
    hero.t += dt * (0.4 + 1.2 * Math.min(1, sp / hero.speed));
  }
  const bob = !EMPTY_MAP && sp > 0.12 ? Math.abs(Math.sin(hero.t * 9)) * 3.0 : 0;
  const breathe = EMPTY_MAP ? 0 : Math.sin(now/1000 * 2.2) * 0.018;
  heroMesh.position.set(hero.x, (bob/UNIT_PX), hero.y);
  if (charReady && charRoot) {
    charRoot.position.set(hero.x, 0, hero.y);
    const sp = Math.hypot(hero.vx, hero.vy);
    const moving = sp > 0.15;
    if (moving) {
      const wx2=(hero.vx*0.7071+hero.vy*0.7071), wz2=(-hero.vx*0.7071+hero.vy*0.7071);
      charRoot.rotation.y = Math.atan2(wx2, wz2) + CHAR_YAW0;
      charPhase += dt*9.0;
    } else { charPhase += dt*1.6; }
    const R=(n,x)=>{ const b=BONES[n]; if(b) b.rotation.x = b.userData.rest.x + x; };
    // 基础姿态：把举起的手臂放下（试 z 轴，两侧反向）
    if (BONES.LeftArm){  BONES.LeftArm.rotation.z  = BONES.LeftArm.userData.rest.z  + 1.15; }
    if (BONES.RightArm){ BONES.RightArm.rotation.z = BONES.RightArm.userData.rest.z - 1.15; }
    if (BONES.LeftForeArm){  BONES.LeftForeArm.rotation.z  = BONES.LeftForeArm.userData.rest.z  + 0.15; }
    if (BONES.RightForeArm){ BONES.RightForeArm.rotation.z = BONES.RightForeArm.userData.rest.z - 0.15; }
    if (moving) {
      const sw=Math.sin(charPhase);
      R('LeftUpLeg',  sw*0.75); R('RightUpLeg', -sw*0.75);
      R('LeftLeg',  Math.max(0,-sw)*1.0); R('RightLeg', Math.max(0,sw)*1.0);
      R('LeftArm', -sw*0.55); R('RightArm', sw*0.55);
      R('Spine',  Math.sin(charPhase*2)*0.05);
      if(BONES.Hips) BONES.Hips.position.y = BONES.Hips.userData.restY + Math.abs(Math.sin(charPhase))*0.03;
    } else {
      const br=Math.sin(charPhase)*0.04;
      R('Spine', br*0.6); R('LeftArm', br*0.5); R('RightArm', br*0.5);
      R('LeftUpLeg',0); R('RightUpLeg',0); R('LeftLeg',0); R('RightLeg',0);
    }
  }
  heroMesh.scale.set(1, 1 + breathe + (!EMPTY_MAP && sp > 0.12 ? 0.02 : 0), 1);
  if (!window.__heroContact) window.__heroContact = addContact(hero.x, hero.y, HERO_H*0.62, 0.5);
  window.__heroContact.position.set(hero.x, 0.03, hero.y);
  window.__heroContact.scale.setScalar(sp>0.12 ? 1.02 : 1.0);

  // 相机跟随（正交 + 45°）
  camTarget.lerp(new THREE.Vector3(hero.x, ASH_MAP ? 1.05 : 0, hero.y), Math.min(1, dt * 7));
  cam.position.copy(camTarget).addScaledVector(CAM_DIR, 260);
  cam.lookAt(camTarget);   // ★ 正交：octo 原样（固定 45°）
  if (CAM_MODE === 'persp') {                       // ★ 透视：自由视角
    const cp = Math.cos(camPS.pitch), sp2 = Math.sin(camPS.pitch);
    const fx = Math.sin(camPS.yaw) * cp, fy = sp2, fz = Math.cos(camPS.yaw) * cp;
    camP.position.set(hero.x - fx * camPS.dist, 1.5 - fy * camPS.dist, hero.y - fz * camPS.dist);
    camP.lookAt(hero.x, 1.5, hero.y);
  }
  // 同时对齐相机的朝向与上下轴，让立绘在屏幕上保持竖直。
  heroMesh.quaternion.copy(activeCamera.quaternion);
  if (ASH_MAP && !dungeon) {
    sun.target.position.set(hero.x, 0, hero.y);
    sun.position.set(hero.x - 36, 45, hero.y - 19);
  }
  ashWorld?.update(dt, activeCamera, hero.x, hero.y, HERO_H, now / 1000);
  adventureCombat?.update(dt, now / 1000);
  const destination = clickWalk.groundOrder ? clickWalk.path.at(-1) : null;
  clickDestination.visible = !!destination;
  if (destination) clickDestination.position.set(destination.x, 0.07, destination.z);
  if (followMouse && mouseAimReady) setHeroFacing(Math.atan2(mouseAim.x, mouseAim.y) * 180 / Math.PI);
  const combatFacing = adventureCombat?.combatFacing;
  if (combatFacing) faceWorld(combatFacing);
  let heroTexture = CH[hero.dir];
  const heroFrame = heroUni.uFrame.value;
  heroFrame.set(0, 0, 1, 1);
  if (EMPTY_MAP) {
    let column = 0;
    const distance = Math.hypot(hero.x - fromX, hero.y - fromZ);
    if (!combatFacing && distance > dt * 0.12) {
      column = Math.floor(walkPhase) + 1;
      const frame = CH_WALK[hero.dir][column - 1];
      if (frame.image) heroTexture = frame;
      walkPhase = (walkPhase + distance * 3.2) % HEYUN_WALK_FRAMES;
    } else {
      walkPhase = 0;
    }
    const page = Math.floor(hero.facing / HEYUN_DIRECTIONS_PER_PAGE);
    const atlas = loadHeyunAtlas(page);
    const row = hero.facing % HEYUN_DIRECTIONS_PER_PAGE;
    const dagger = adventureCombat && loadDaggerPage(adventureCombat.daggerForm, page);
    const attackFrame = adventureCombat?.basicAttackFrame;
    if (attackFrame != null) loadDaggerPage((adventureCombat.daggerForm + 1) % HeyunDaggerForms.length, page);
    if (attackFrame != null && dagger?.image) {
      const clip = HeyunActions.basic;
      const columns = clip.keys.length;
      heroFrame.set(heyunCombatColumn(clip, attackFrame) / columns, 1 - (row + 1) / HEYUN_DIRECTIONS_PER_PAGE,
        1 / columns, 1 / HEYUN_DIRECTIONS_PER_PAGE);
      heroTexture = dagger;
      heroMesh.scale.x = (192 / 240) / (186 / 300);
    } else if (atlas.image) {
      const columns = HEYUN_WALK_FRAMES + 1;
      heroFrame.set(column / columns, 1 - (row + 1) / HEYUN_DIRECTIONS_PER_PAGE,
        1 / columns, 1 / HEYUN_DIRECTIONS_PER_PAGE);
      heroTexture = atlas;
    }
  }
  heroMesh.position.x = hero.x;
  heroMesh.position.z = hero.y;
  heroUni.uMap.value = heroTexture;
  // ★ 太阳固定在世界，不跟随玩家 → 影子锁定世界

  if (fxOn.v) {
    renderer.setRenderTarget(rtScene); renderer.clear(); renderer.render(scene, activeCamera);
    mBright.uniforms.tDiffuse.value = rtScene.texture;
    renderer.setRenderTarget(rtBright); blit(mBright);
    mBlurX.uniforms.tDiffuse.value = rtBright.texture; renderer.setRenderTarget(rtBlur); blit(mBlurX);
    mBlurY.uniforms.tDiffuse.value = rtBlur.texture; renderer.setRenderTarget(rtBright); blit(mBlurY);
    mComp.uniforms.tScene.value = rtScene.texture; mComp.uniforms.tBloom.value = rtBright.texture;
    if (mComp.uniforms.uHaze) mComp.uniforms.uHaze.value = (window.__fogOn ? 1 : 0);
    renderer.setRenderTarget(null); blit(mComp);
  } else {
    renderer.setRenderTarget(null); renderer.render(scene, activeCamera);
  }

  frames++; if (now - lastF > 1000) {
    fps = frames * 1000 / (now - lastF); frames = 0; lastF = now;
    perf.textContent = W + 'x' + H + '  ' + fps.toFixed(0) + ' fps\n真3D地面 · ShadowMap · PBR · Bloom · TiltShift';
  }
  /* ★ 灯光池：只点亮离玩家最近的 3 盏（把 ~18 光压成恒定 3 光） */
  if (window.__LPOOL) { try { window.__LPOOL.update(hero.x, hero.y); } catch (e) { window.__lpErr = String((e && e.message) || e); } }
  requestAnimationFrame(loop);
}
addEventListener('resize', resize); resize();

let started = false;
const directionProbe = new THREE.Vector3();
const directionOrigin = new THREE.Vector3();
function screenAngle(facing) {
  const camera = CAM();
  camera.updateMatrixWorld();
  directionOrigin.set(hero.x, 0, hero.y).project(camera);
  directionProbe.set(hero.x + facing.x, 0, hero.y + facing.z).project(camera);
  return Math.atan2((directionProbe.x - directionOrigin.x) * W, (directionOrigin.y - directionProbe.y) * H) * 180 / Math.PI;
}
function faceWorld(facing) { setHeroFacing(screenAngle(facing)); }
/* 供冒险界面与关卡地图读取世界状态。 */
window.__OCTO = {
  scene: scene, renderer: renderer, cam: cam, camP: camP, CAM_DIR: CAM_DIR, hero: hero,
  ashWorld, adventureMap: ASH_MAP, initialSpawn: spawn, canvas: cv, getCamera: CAM, pointAt, walkTo,
  screenAngle, heroHeight: HERO_H,
  transitionTo(x, z) {
    this.stopWalking();
    hero.x = x;
    hero.y = z;
    camTarget.set(x, 1.05, z);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      cv.animate([{ filter: 'brightness(0.22)' }, { filter: 'brightness(1)' }], { duration: 280 });
    }
  },
  get facingWorld() {
    const cameraAngle = CAM_MODE === 'persp' ? camPS.yaw + Math.PI : Math.PI / 4;
    const angle = hero.facing * Math.PI / 32;
    const x = Math.sin(angle), y = Math.cos(angle) / Math.max(0.2, Math.abs(CAM().getWorldDirection(mouseCameraDirection).y));
    const magnitude = Math.hypot(x, y);
    return { x: (x * Math.cos(cameraAngle) + y * Math.sin(cameraAngle)) / magnitude,
      z: (-x * Math.sin(cameraAngle) + y * Math.cos(cameraAngle)) / magnitude };
  },
  stopWalking() {
    stopClickWalk();
    hero.vx = hero.vy = 0;
  },
  setCombat(combat) {
    adventureCombat = combat;
    if (combat.inspect) this.inspectCombat = combat.inspect;
  },
  resize: resize, blit: blit, initFX: initFX, TW: TW, MW: MW, MH: MH,
  start() {
    if (started) return;
    started = true;
    requestAnimationFrame(loop);
  },
  get mode() { return CAM_MODE; },
  setMode: function (mode) {
    if (ASH_MAP) return;
    if (mode === 'persp' && (camPS.pitch > -0.06 || camPS.dist < 2)) {
      camPS.pitch = -0.32;
      camPS.dist = 6.0;
    }
    CAM_MODE = mode === 'persp' ? 'persp' : 'hd2d';
  },
  camPS: camPS,
  look: function (dyaw, dpitch) { camPS.yaw -= dyaw; camPS.pitch = Math.max(-1.25, Math.min(-0.06, camPS.pitch + dpitch)); },   // ★ 只允许俯视（不钻地）
  getFx: function () { return fxOn.v; },
  setFx: function (v) { fxOn.v = !!v; },
  getFog: function () { return !!window.__fogOn; },
  setFog: function (v) { window.__fogOn = !!v; if (window.__fogOn && !fxOn.v) fxOn.v = true; },
  zoomH: 1, zoomW: 0,
  setZoom: function (h, w) { zoomH = Math.max(0.25, Math.min(20, h || 1)); zoomW = (w && w > 0) ? Math.max(0.25, Math.min(60, w)) : 0; resize(); },
};
