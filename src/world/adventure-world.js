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
const TW = TileWorld.TW, TH = TileWorld.TH, MW = TileWorld.MW, MH = TileWorld.MH;
const at = TileWorld.at, T = TileWorld.T, HEIGHT = TileWorld.HEIGHT;
const BUILDINGS = TileWorld.buildings;
const EMPTY_MAP = TileWorld.empty;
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
/* ★ 反射探针 CubeCamera（正交下正确：湿地面按法线取环境霓虹，不重影） */
const cubeRT = new THREE.WebGLCubeRenderTarget(128);
const cubeCam = new THREE.CubeCamera(0.5, 400, cubeRT);
cubeCam.position.set(36, 3.0, 34); scene.add(cubeCam);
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
const reflCam = new THREE.OrthographicCamera(-1,1,1,-1,100,520);
let reflRT = null;
const groundMeshes = []; let waterMesh = null;
const GROUND_UNI = { uRefl:{value:null}, uRes:{value:new THREE.Vector2(1,1)}, uReflAmt:{value:0.85} };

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
  reflCam.left = -hw; reflCam.right = hw; reflCam.top = vh; reflCam.bottom = -vh;
  reflCam.updateProjectionMatrix();
  const _dpr = renderer.getPixelRatio();
  if (!reflRT) reflRT = new THREE.WebGLRenderTarget(1,1,{ minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter });
  reflRT.setSize(W*_dpr, H*_dpr);
  GROUND_UNI.uRefl.value = reflRT.texture;
  GROUND_UNI.uRes.value.set(W*_dpr, H*_dpr);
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
   ★ 烘焙 GI（世界坐标）—— 移动不穿帮的关键
   对每个格子，从光源出发做遮挡步进，累加带颜色的辐照度。
   结果写进一张 MW×MH 的贴图，按世界坐标采样 → 永远钉在地上。
   ========================================================== */
/* ★ 光场高度层（世界 Y，低→高）。着色器在这些层之间【线性插值】→ 连续高度光照，
   不是台阶。只用普通 2D 贴图（已验证：three r128 不支持 sampler3D，这条路才稳）。 */
const GI_SLAB_Y = [0.0, 2.5, 5.0, 8.0];
const GI_SLABS = GI_SLAB_Y.length;
const GI_YMAX = GI_SLAB_Y[GI_SLABS - 1];
function bakeGI(){
  const em=[];   // [格X, 格Z, 世界Y, r, g, b, 强度]
  if (!EMPTY_MAP) {
    for(let v=0;v<MH;v++)for(let u=0;u<MW;u++){
      const t=at(u,v);
      if(t===T.LAMP) em.push([u+.5,v+.5, 4.5, 1.00,0.60,0.26, 1.0]);
      else if(t===T.FOUNTAIN) em.push([u+.5,v+.5, 0.6, 0.30,0.55,0.95, 0.7]);
      else if(t===T.ALTAR) em.push([u+.5,v+.5, 1.0, 0.55,0.35,1.00, 0.8]);
      else if(t===T.CAULDRON) em.push([u+.5,v+.5, 1.0, 1.00,0.42,0.14, 0.8]);
    }
    const NEO=[[1.0,0.28,0.62],[0.24,0.86,1.0],[1.0,0.72,0.24],[0.52,1.0,0.46]];
    BUILDINGS.forEach((b,i)=>{ const c=NEO[i%NEO.length]; em.push([b.x-0.6, b.y+b.h/2, 4.2, c[0],c[1],c[2], 1.2]); });
    /* 屋台灯笼与主路两侧暖光 */
    const _YZ = (window.__STREET && window.__STREET.z) || 62;
    for (let _i = 0; _i < 6; _i++) em.push([8 + _i * 6, _YZ + (_i % 2 ? 2.4 : -2.0), 2.0, 1.0, 0.70, 0.38, 1.1]);
    for (let _k = 0; _k <= 6; _k += 2) em.push([4 + _k * 6, _YZ + 2.2, 2.6, 1.0, 0.78, 0.48, 0.75]);
  }

  /* 2× 分辨率；4 个高度层竖排成一张图集 → 贴图尺寸 GIW × (GIH×GI_SLABS) */
  /* ★ 优化：遮挡检测只与水平方向有关 → 每盏灯只算一次，4 层共用（省 4× 时间） */
  const GIW = MW * 2, GIH = MH * 2, RANGE = 34, K = 6;
  const data=new Uint8Array(GIW*GIH*GI_SLABS*4);
  const NB = em.length;
  const du=new Float32Array(NB), dv=new Float32Array(NB), vis=new Float32Array(NB);
  const hl=new Float32Array(NB), LR=new Float32Array(NB), LG=new Float32Array(NB), LB=new Float32Array(NB), LI=new Float32Array(NB);
  for(let ei=0;ei<NB;ei++){ hl[ei]=em[ei][2]; LR[ei]=em[ei][3]; LG[ei]=em[ei][4]; LB[ei]=em[ei][5]; LI[ei]=em[ei][6]; }
  for(let v=0;v<GIH;v++)for(let u=0;u<GIW;u++){
    const wx=(u+0.5)*MW/GIW, wz=(v+0.5)*MH/GIH;
    // ① 一次性算好每盏灯的：水平偏移、可见性
    for(let ei=0;ei<NB;ei++){
      const e=em[ei];
      const ddx=e[0]-wx, ddz=e[1]-wz;
      const d2D=Math.sqrt(ddx*ddx+ddz*ddz);
      du[ei]=ddx; dv[ei]=ddz;
      if(d2D>RANGE){ vis[ei]=0; continue; }
      let V=1;
      for(let k=1;k<=K;k++){ const f=k/(K+1);
        const su=wx+ddx*f, sv=wz+ddz*f;
        const tx=Math.max(0,Math.min(MW-1,Math.floor(su))), ty=Math.max(0,Math.min(MH-1,Math.floor(sv)));
        if((HEIGHT[at(tx,ty)]||0)>14){ V=0; break; } }
      vis[ei]=V;
    }
    // ② 4 层共用上面结果，只算高度差
    for(let s=0;s<GI_SLABS;s++){
      const hy=GI_SLAB_Y[s];
      let r=0,g=0,b=0;
      for(let ei=0;ei<NB;ei++){
        if(!vis[ei]) continue;
        const dw=(hl[ei]-hy)*0.5;                     // 高度差 ×0.5：保留高度感，又不至于把地面压太暗
        const d2=du[ei]*du[ei]+dv[ei]*dv[ei]+dw*dw;
        const att=LI[ei]/(1+d2*0.09);
        r+=LR[ei]*att; g+=LG[ei]*att; b+=LB[ei]*att;
      }
      const i=(s*GIW*GIH)+(v*GIW+u)*4;
      data[i]=Math.min(255, r*165); data[i+1]=Math.min(255, g*165); data[i+2]=Math.min(255, b*165); data[i+3]=255;
    }
  }
  const tex=new THREE.DataTexture(data, GIW, GIH*GI_SLABS, THREE.RGBAFormat);
  tex.needsUpdate=true; tex.minFilter=THREE.LinearFilter; tex.magFilter=THREE.LinearFilter;
  tex.wrapS=tex.wrapT=THREE.ClampToEdgeWrapping;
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
function injectGround(mat){
  mat.onBeforeCompile=(sh)=>{
    sh.uniforms.uGI={value:GI_TEX};
    sh.uniforms.uRefl=GROUND_UNI.uRefl; sh.uniforms.uRes=GROUND_UNI.uRes; sh.uniforms.uReflAmt=GROUND_UNI.uReflAmt;
    sh.uniforms.uEnv={ value: cubeRT.texture };
    sh.vertexShader=sh.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec2 vWPx;varying float vWY;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\n{vec4 _wp=modelMatrix*vec4(transformed,1.0);vWPx=_wp.xz;vWY=_wp.y;}');
    sh.fragmentShader=sh.fragmentShader
      .replace('#include <common>','#include <common>\nuniform sampler2D uGI,uRefl;uniform samplerCube uEnv;uniform vec2 uRes;uniform float uReflAmt;varying vec2 vWPx;varying float vWY;\n'+giSampleGLSL())
      .replace('#include <dithering_fragment>',[
        '#include <dithering_fragment>',
        // 烘焙 GI（世界坐标 + 高度，移动不穿帮）
        '  vec3 gi=giSample(vWPx, vWY);',
        '  gl_FragColor.rgb += gi*1.15;',
        // ★ 湿地面真平面反射（水洼掩膜调制，避免整体塑料感）
        // ★ 反射探针：按法线扰动取环境色 → 湿地面霓虹反射（正交下正确）
        // 湿面反光：几乎平的法线（去掉波纹），只在积水处、很弱
        '  vec3 nrm=vec3(0.02, 1.0, 0.02);',   // 极平法线，杜绝摩尔纹
        '  vec3 env=textureCube(uEnv, reflect(vec3(-0.5,-0.72,-0.5), nrm)).rgb;',
        '  float pud=smoothstep(0.55,0.85, 0.5+0.5*sin(vWPx.x*0.17)*cos(vWPx.y*0.13));',   // 大尺度、低频积水
        '  gl_FragColor.rgb += env*pud*0.28;'
      ].join('\n'));
  };
  mat.needsUpdate=true;
}

/* ---------------- ★ 通用烘焙 GI 注入 ----------------
   把"烘好的光"贴到任意 MeshStandardMaterial 上（世界坐标采样）。
   烘焙 = 加载时算一次；运行时 = 一次 texture2D 采样 → 开销≈0。
   这就是"顶级光照固化"的正解：光源数量不再影响帧率。 */
function injectGI(mat, k) {
  if (!mat || mat.userData._gi) return mat;
  mat.userData._gi = 1;
  var mul = (k == null ? 1.0 : k);
  mat.onBeforeCompile = (function (prev) {
    return function (sh) {
      if (prev) prev(sh);
      sh.uniforms.uGI = { value: GI_TEX };
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vWGI;varying float vWY;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n{vec4 _wp=modelMatrix*vec4(transformed,1.0);vWGI=_wp.xz;vWY=_wp.y;}');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform sampler2D uGI;varying vec2 vWGI;varying float vWY;\n' + giSampleGLSL())
        .replace('#include <dithering_fragment>', [
          '#include <dithering_fragment>',
          '  vec3 gi=giSample(vWGI, vWY);',
          '  gl_FragColor.rgb += gi*' + mul.toFixed(2) + ';'
        ].join('\n'));
    };
  })(mat.onBeforeCompile);
  mat.needsUpdate = true;
  return mat;
}

/* ---------------- 地面：真 3D 网格（世界空间 UV → 无缝） ---------------- */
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
const REPEAT = 6;                      // 1 张贴图 = 6 格（越大越清楚）
function buildGround() {
  const groups = {};                   // name -> {pos,uv,idx,base}
  const waterCells = [];
  for (let v = 0; v < MH; v++) for (let u = 0; u < MW; u++) {
    const t = at(u, v);
    let name;
    if (t === T.WATER) { name = 'dirt'; waterCells.push([u, v]); }   // 水底铺泥，水面另画
    else {
      const gt = (TileWorld.GROUND_OF[t] !== undefined) ? TileWorld.GROUND_OF[t] : t;
      name = TileWorld.TEX2TILE[gt] || 'grass';
    }
    name='city';   // ★ 全部地面 = 王炸雨夜沥青
    let g = groups[name]; if (!g) g = groups[name] = { pos: [], uv: [], idx: [], base: 0 };
    const R = REPEAT, x0 = u, z0 = v, x1 = u + 1, z1 = v + 1;
    g.pos.push(x0, 0, z0, x1, 0, z0, x1, 0, z1, x0, 0, z1);
    g.uv.push(u / R, v / R, (u + 1) / R, v / R, (u + 1) / R, (v + 1) / R, u / R, (v + 1) / R);
    const b = g.base; g.idx.push(b, b + 1, b + 2, b, b + 2, b + 3); g.base += 4;
  }
  for (const name in groups) {
    const g = groups[name];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(g.uv, 2));
    geo.setIndex(g.idx);
    geo.computeVertexNormals();
    const mat = pbrMat(name);
    if (!EMPTY_MAP) injectGround(mat);
    mat.side = THREE.DoubleSide;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    scene.add(mesh); groundMeshes.push(mesh);
  }
  return waterCells;
}
const WATER_CELLS = ASH_MAP ? [] : buildGround();
const ashWorld = ASH_MAP?.create(THREE, scene);

/* ---------------- 水面：独立半透明高光面 ---------------- */
(function buildWater() {
  if (!WATER_CELLS.length) return;
  const pos = [], uv = [], idx = []; let base = 0;
  for (const [u, v] of WATER_CELLS) {
    pos.push(u, 0, v, u + 1, 0, v, u + 1, 0, v + 1, u, 0, v + 1);
    uv.push(u, v, u + 1, v, u + 1, v + 1, u, v + 1);
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3); base += 4;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({
    map: loadTex('water', 'albedo'), normalMap: loadTex('water', 'normal'),
    metalness: 0.55, roughness: 0.08, transparent: true, opacity: 0.9,
    color: 0x9fd4ff, side: THREE.DoubleSide,
  });
  const m = new THREE.Mesh(geo, mat); m.position.y = 0.06; m.receiveShadow = true; scene.add(m); waterMesh = m;
})();

/* ---------------- 精灵表（tile -> 图片 / 显示高） ---------------- */
const SPR_MAP = {
  [T.TREE]: 'tree_green', [T.SAKURA]: 'tree_sakura', [T.BUSH]: 'bush', [T.LAMP]: 'lamp',
  [T.FENCE]: 'fence', [T.CROP]: 'crop', [T.CRATE]: 'crate', [T.BARREL]: 'barrel',
  [T.ALTAR]: 'altar', [T.FOUNTAIN]: 'fountain', [T.BED]: 'desk',
  [T.STAIR_UP]: 'stairs_up', [T.STAIR_DN]: 'stairs_dn',
};
const SPR_H = { tree_green: 104, tree_sakura: 108, bush: 52, lamp2: 130, fence: 62, crop: 50,
  crate: 54, barrel: 54, altar: 64, fountain: 72, desk: 54, stairs_up: 56, stairs_dn: 56 };

const SPR_TEX = {};
function sprTex(name) { if (!SPR_TEX[name]) { const t = L.load('assets/art/tiles/' + name + '.png'); if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding; SPR_TEX[name] = t; } return SPR_TEX[name]; }

/* ---------------- 道具：★受光十字面片（带法线）+ 真阴影投影面 ----------------
   之前是 SpriteMaterial（不受光）→ 在 PBR 光照的场地里像"贴纸"。
   而 assets/art/tiles/*_n.png 法线图其实早就生成好了，只是没接上。
   现在：十字交叉的两片受光面 → 任何角度都有体积感、跟地面/墙体吃同一套光。 */
const SHADOW_YAWS = -2.15;   // 投影面朝向（大致垂直于主光）
const HAS_N = 'altar barrel bush crate crop desk fence flowerbed fountain lamp shelf stairs_dn stairs_up statue table tree_dead tree_green tree_sakura wall_stone wall_wood well'.split(' ');
const PROP_NTEX = {};
function propNrm(name) { if (!PROP_NTEX[name]) { const t = L.load('assets/art/tiles/' + name + '_n.png'); t.anisotropy = 4; PROP_NTEX[name] = t; } return PROP_NTEX[name]; }
function propMat(name, tex) {
  const m = new THREE.MeshStandardMaterial({ map: tex, transparent: false, alphaTest: 0.4, depthWrite: true, side: THREE.DoubleSide, roughness: 0.85, metalness: 0.0 });
  if (HAS_N.indexOf(name) >= 0) { m.normalMap = propNrm(name); m.normalScale = new THREE.Vector2(0.9, 0.9); }
  return m;
}
function addBillboard(tex, x, z, hPx, faceCam, castShadow, name) {
  const hU = hPx / UNIT_PX;
  const img = tex.image;
  const aspect = (img && img.width) ? img.width / img.height : 1;
  const wU = hU * aspect;
  const mat = propMat(name || '', tex);
  const g = new THREE.PlaneGeometry(wU, hU);
  const s = new THREE.Group();                            // ★ 十字面片
  const pa = new THREE.Mesh(g, mat); pa.position.y = hU / 2; s.add(pa);
  const pb = new THREE.Mesh(g, mat); pb.position.y = hU / 2; pb.rotation.y = Math.PI / 2; s.add(pb);
  s.position.set(x, 0, z);
  scene.add(s);
  if (castShadow) {
    // 竖直投影面（朝向固定，与公告板解耦）→ 用 alpha 抠出轮廓投真影
    const g2 = new THREE.PlaneGeometry(wU, hU);
    const mm = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.45, colorWrite: false, depthWrite: false });
    const mp = new THREE.Mesh(g2, mm);
    mp.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.45 });
    mp.castShadow = true;
    mp.position.set(x, hU / 2, z);
    mp.rotation.y = SHADOW_YAWS;
    scene.add(mp);
  }
  return s;
}

/* ==========================================================
   ★ 真 3D 模型：解码混元生成的网格 → InstancedMesh
   ========================================================== */
function decodeMesh(name){
  const b64=(window.MESHES||{})[name]; if(!b64) return null;
  const bin=atob(b64), n=bin.length, buf=new Uint8Array(n);
  for(let i=0;i<n;i++) buf[i]=bin.charCodeAt(i);
  const dv=new DataView(buf.buffer);
  if(dv.getUint32(0,false)!==0x54334431){ console.warn('mesh magic bad',name); return null; }
  const nv=dv.getUint32(4,true), nf=dv.getUint32(8,true);
  let o=12;
  const pos=new Float32Array(buf.buffer,o,nv*3); o+=nv*12;
  const nrm=new Float32Array(buf.buffer,o,nv*3); o+=nv*12;
  const uv =new Float32Array(buf.buffer,o,nv*2); o+=nv*8;
  const idx=new Uint32Array(buf.buffer,o,nf*3);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  g.setAttribute('normal',new THREE.BufferAttribute(nrm,3));
  g.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  g.setIndex(new THREE.BufferAttribute(idx,1));
  g.computeBoundingSphere();
  return g;
}
function placeTrees(){
  const layers=[ {t:T.TREE, name:'tree_green', h:4.6}, {t:T.SAKURA, name:'tree_sakura', h:4.8} ];
  let total=0;
  for(const ly of layers){
    const geo=decodeMesh(ly.name); if(!geo){ console.warn('缺少网格',ly.name); continue; }
    const t2=L.load('assets/art/3d/'+ly.name+'_tex.jpg'); if(THREE.sRGBEncoding) t2.encoding=THREE.sRGBEncoding;
    t2.anisotropy=4;
    // ★ 补法线 + 粗糙度：树之前只有 map → 塑料平光；现在吃同一套 PBR 光照
    const nrm=L.load('assets/art/3d/'+ly.name+'_n.png'); nrm.anisotropy=4;
    const rgh=L.load('assets/art/3d/'+ly.name+'_r.png'); rgh.anisotropy=4;
    const mat=new THREE.MeshStandardMaterial({ map:t2, normalMap:nrm, normalScale:new THREE.Vector2(1.15,1.15), roughnessMap:rgh, roughness:0.9, metalness:0.0 });
    const cells=[];
    for(let v=0;v<MH;v++)for(let u=0;u<MW;u++) if(at(u,v)===ly.t) cells.push([u+0.5,v+0.5]);
    if(!cells.length) continue;
    const inst=new THREE.InstancedMesh(geo, mat, cells.length);
    inst.castShadow=true; inst.receiveShadow=true;
    const m=new THREE.Matrix4(), q=new THREE.Quaternion(), sc=new THREE.Vector3(ly.h,ly.h,ly.h), pv=new THREE.Vector3();
    cells.forEach((c,i)=>{ pv.set(c[0],0,c[1]); m.compose(pv,q,sc); inst.setMatrixAt(i,m); });
    inst.instanceMatrix.needsUpdate=true;
    scene.add(inst); total+=cells.length;
  }
  window.__realTrees=total; return total;
}

function buildProps() {
  let n = 0;
  for (let v = 0; v < MH; v++) for (let u = 0; u < MW; u++) {
    const t = at(u, v);
    if (t === T.WALL_S || t === T.WALL_W) continue;
    if (t === T.TREE || t === T.SAKURA) continue;          // ★ 树改由真 3D 网格处理
    if (!HEIGHT[t]) continue;
    const name = SPR_MAP[t]; if (!name) continue;
    addBillboard(sprTex(name), u + 0.5, v + 0.5, SPR_H[name] || 96, true, true, name);
    n++;
  }
  return n;
}

/* ---------------- 建筑：真 3D 体块（投真阴影） ---------------- */
function buildBuildings() {
  /* ★★★ 和风木构町屋 v3：可进入 + 室内 + 楼梯 + 2 楼 + 周边街坊 ★★★ */
  function warm(m, hex, k, color) { m.emissive.setHex(hex); m.emissiveIntensity = k; if (color) m.color.setHex(color); return m; }
  const stone = warm(pbrMat('stone'),  0x2a1f16, 0.5, 0xc9b49a); stone.roughness = 0.93; stone.metalness = 0.03;
  const wood  = warm(pbrMat('planks'), 0x3d2614, 0.8, 0xd9ba8d); wood.roughness = 0.80;
  const beam  = warm(pbrMat('wood'),   0x50300f, 1.0, 0xe6c79a); beam.roughness = 0.82;
  const tile  = warm(pbrMat('roof'),   0x3f3760, 1.0, 0xb3a9d2); tile.roughness = 0.62;   // ★ 屋顶提亮（深蓝紫，不是黑）
  /* ★ 楼也吃烘焙 GI（霓虹染色），运行时零开销 */
  injectGI(stone, 1.0); injectGI(wood, 1.15); injectGI(beam, 1.2); injectGI(tile, 1.35);
  const dark  = new THREE.MeshStandardMaterial({ color: 0x2a2233, roughness: 0.85, metalness: 0.05, emissive: 0x231b33, emissiveIntensity: 0.8 });
  injectGI(dark, 1.1);
  const win   = new THREE.MeshBasicMaterial({ color: 0xffcf8c });
  const lant  = new THREE.MeshStandardMaterial({ color: 0xffd39a, emissive: 0xff8f2e, emissiveIntensity: 3.2, roughness: 0.5 });
  const lantP = new THREE.MeshStandardMaterial({ color: 0xffe0b0, emissive: 0xffb45a, emissiveIntensity: 3.8, roughness: 0.5 });
  const cloth = new THREE.MeshStandardMaterial({ color: 0x5b3b8f, roughness: 0.92, side: THREE.DoubleSide, emissive: 0x2a1a48, emissiveIntensity: 0.7 });
  const doorM = warm(pbrMat('planks'), 0x3a2410, 0.9, 0xbf9a6c); doorM.roughness = 0.8; injectGI(doorM, 1.0);
  const signTex = (function () {
    var c = document.createElement('canvas'); c.width = 64; c.height = 256; var g = c.getContext('2d');
    g.fillStyle = '#c9433a'; g.fillRect(0, 0, 64, 256);
    g.fillStyle = '#f7e9c8'; g.font = 'bold 40px serif'; g.textAlign = 'center';
    ['湯', '茶', '宿'].forEach(function (t, k) { g.fillText(t, 32, 62 + k * 74); });
    var t = new THREE.CanvasTexture(c); if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding; return t;
  })();
  const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.8, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.35 });
  /* 室内房间图（原版 assets/in） */
  const ROOM1 = L.load('assets/art/in/main_1f.png'); if (THREE.sRGBEncoding) ROOM1.encoding = THREE.sRGBEncoding;
  const ROOM2 = L.load('assets/art/in/main_2f.png'); if (THREE.sRGBEncoding) ROOM2.encoding = THREE.sRGBEncoding;
  ROOM1.wrapS = ROOM1.wrapT = ROOM2.wrapS = ROOM2.wrapT = THREE.ClampToEdgeWrapping;

  const DOORS = [];   // ★ 可开门板（靠近自动开）
  let li = 0;
  for (const b of BUILDINGS) {
    const cx = b.x + b.w / 2, cz = b.y + b.h / 2, W = b.w, D = b.h;
    const H1 = 3.0, H2 = 2.6, B1 = 0.9, B2 = B1 + H1 + 0.25, TH = 0.34;
    const g = new THREE.Group(); g.position.set(cx, 0, cz); scene.add(g);
    const box = (w, h, d, y, mat, x, z, rz) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x || 0, y, z || 0); if (rz) m.rotation.z = rz;
      m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
    };
    const plane = (w, h, mat, x, y, z, rx, ry) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      m.position.set(x || 0, y || 0, z || 0); if (rx) m.rotation.x = rx; if (ry) m.rotation.y = ry; g.add(m); return m;
    };
    /* ★ 可淡出的「屋顶+二层」组（进入建筑时淡出 → HD-2D 也能看见室内；非半透明，避免穿帮） */
    const rg = new THREE.Group(); g.add(rg);
    const RT = tile.clone(); RT.transparent = true; RT.opacity = 1; injectGI(RT, 1.35);
    const RDK = dark.clone(); RDK.transparent = true; RDK.opacity = 1; injectGI(RDK, 1.1);
    const RWD = wood.clone(); RWD.transparent = true; RWD.opacity = 1; injectGI(RWD, 1.15);
    const boxR = (w, h, d, y, mat, x, z, rz) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x || 0, y, z || 0); if (rz) m.rotation.z = rz;
      m.castShadow = true; m.receiveShadow = true; rg.add(m); return m;
    };

    /* ① 石基座（整体） */
    box(W, B1, D, B1 / 2, stone);
    /* ② 一层外墙（4 面薄墙，正面留 2 格门洞）—— 内部因此是空的、走得进去 */
    const DHW = 2.4;                                   // 门洞宽
    const dw = (b.door.x - b.x) + 0.5;                 // 门在建筑内的局部 x
    box(W, H1, TH, B1 + H1 / 2, wood, 0, D / 2 - TH / 2);                       // 南墙
    // 南墙开口：把南墙做成两段（门洞左右）
    g.children[g.children.length - 1].visible = false;                         // 撤掉整条南墙
    const lw = (dw - DHW / 2) - (-W / 2), rw = (W / 2) - (dw + DHW / 2);
    if (lw > 0.1) box(lw, H1, TH, B1 + H1 / 2, wood, -W / 2 + lw / 2, D / 2 - TH / 2);
    if (rw > 0.1) box(rw, H1, TH, B1 + H1 / 2, wood, W / 2 - rw / 2, D / 2 - TH / 2);
    box(W, 0.5, TH, B1 + H1 - 0.25, wood, 0, D / 2 - TH / 2);                  // 门楣
    box(W, H1, TH, B1 + H1 / 2, wood, 0, -D / 2 + TH / 2);                     // 北墙
    box(TH, H1, D - TH * 2, B1 + H1 / 2, wood, -W / 2 + TH / 2, 0);            // 西墙
    box(TH, H1, D - TH * 2, B1 + H1 / 2, wood, W / 2 - TH / 2, 0);             // 东墙
    /* ③ 室内地板（原版 1F 房间图）+ 二层楼板 + 2F 房间图 */
    const ix = W - TH * 2 - 0.1, iz = D - TH * 2 - 0.1;
    plane(ix, iz, new THREE.MeshStandardMaterial({ map: ROOM1, emissive: 0x3a2a1a, emissiveIntensity: 0.85, roughness: 0.9 }), 0, B1 + 0.012, 0, -Math.PI / 2);
    plane(ix, iz, new THREE.MeshStandardMaterial({ map: ROOM2, emissive: 0x322848, emissiveIntensity: 0.8, roughness: 0.9 }), 0, B2 - 0.02, 0, -Math.PI / 2);
    /* ④ 楼梯（贴西墙，1F→2F） */
    for (let st = 0; st < 7; st++) box(1.1, 0.18, 0.42, B1 + 0.1 + st * (H1 / 7), beam, -W / 2 + 0.9, D / 2 - 1.0 - st * 0.42);
    /* ⑤ 二层墙 + 木阳台栏杆 */
    const RW = W * 0.93, RD = D * 0.93;
    boxR(RW, H2, TH, B2 + H2 / 2, RWD, 0, RD / 2 - TH / 2);
    boxR(RW, H2, TH, B2 + H2 / 2, RWD, 0, -RD / 2 + TH / 2);
    boxR(TH, H2, RD, B2 + H2 / 2, RWD, -RW / 2 + TH / 2, 0);
    boxR(TH, H2, RD, B2 + H2 / 2, RWD, RW / 2 - TH / 2, 0);
    const bz = D / 2 + 0.62;
    boxR(W * 0.86, 0.10, 1.2, B2 + 0.06, RWD, 0, bz);
    boxR(W * 0.86, 0.07, 0.07, B2 + 0.50, RWD, 0, bz + 0.55);
    for (let k = 0; k <= 8; k++) boxR(0.06, 0.46, 0.06, B2 + 0.27, RWD, (k - 4) * (W * 0.86 / 8), bz + 0.55);
    /* ⑥ 大屋顶（提亮 + 瓦垄 + 檐下椽子 + 正脊 + 鸱吻） */
    const EY = B1 + H1 + 0.06;
    boxR(W + 1.5, 0.20, D + 1.5, EY, RT);
    for (let k = 0; k < 9; k++) boxR(0.14, 0.16, D + 1.4, EY - 0.17, RDK, (k - 4) * (W + 1.2) / 8, 0);
    const RY = B2 + H2 + 0.36;
    boxR(W + 1.9, 0.24, D + 1.9, RY, RT);
    const SL = Math.hypot(D * 0.55, 1.15);
    [-1, 1].forEach(function (sg) {
      const sl = new THREE.Mesh(new THREE.BoxGeometry(W + 1.3, 0.95, SL), RT);
      sl.position.set(0, RY - 0.10, sg * D * 0.30); sl.rotation.x = sg * 0.52; sl.castShadow = true; rg.add(sl);
      for (let k = 0; k < 14; k++) {
        const rid = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, SL), RDK);
        rid.position.set((k - 6.5) * (W + 1.1) / 13, RY + 0.40, sg * D * 0.30); rid.rotation.x = sg * 0.52; rg.add(rid);
      }
    });
    boxR(W + 1.35, 0.26, 0.36, RY + 0.90, RT);
    [[-(W + 1.2) / 2, 1], [(W + 1.2) / 2, 1]].forEach(function (p) { boxR(0.34, 0.5, 0.5, RY + 1.10, RT, p[0], 0); });
    /* ⑦ 格子窗 */
    [[0, 1.75, D / 2 + 0.03, W], [1, B2 + 1.35, RD / 2 + 0.03, RW]].forEach(function (row) {
      const lv = row[0], yy = row[1], zz = row[2], ww = row[3];
      for (let k = -1; k <= 1; k++) {
        plane(Math.min(1.05, ww / 3.6), lv ? 1.3 : 1.55, win, k * (ww / 3.3), yy, zz);
        for (let q = -1; q <= 1; q++) box(0.045, lv ? 1.3 : 1.55, 0.05, yy, beam, k * (ww / 3.3) + q * 0.3);
      }
    });
    /* ⑧ 灯笼串 + 暖帘 + 招牌 + 石阶 + 石灯笼 + 盆栽 */
    const dx = b.door.x + 0.5 - cx, dz = D / 2 + 0.04, lz = D / 2 + 0.82;
    for (let k = -1; k <= 1; k++) {
      const lx = k * (W / 3.1), big = (k === 0);
      const lan = new THREE.Mesh(new THREE.CylinderGeometry(big ? 0.26 : 0.20, big ? 0.26 : 0.20, big ? 0.60 : 0.46, 12), big ? lantP : lant);
      lan.position.set(lx, B1 + H1 - (big ? 0.42 : 0.32), lz); g.add(lan);
      box(0.05, 0.42, 0.05, B1 + H1 + 0.02, beam, lx, lz);
    }
    plane(2.4, 0.75, cloth, dx, B1 + H1 - 0.45, dz); box(2.6, 0.08, 0.08, B1 + H1 - 0.05, beam, dx, dz);
    plane(0.52, 2.0, signMat, dx - 1.9, B1 + 2.2, dz + 0.12); box(0.08, 2.2, 0.08, B1 + 2.2, beam, dx - 1.9, dz + 0.06);
    box(2.6, 0.22, 1.1, 0.11, stone, dx, dz + 0.5); box(3.0, 0.22, 1.6, -0.05, stone, dx, dz + 0.85);
    [-1.5, 1.5].forEach(function (sx) {
      box(0.5, 0.5, 0.5, 0.25, stone, dx + sx, dz + 0.9);
      box(0.26, 0.42, 0.26, 0.72, stone, dx + sx, dz + 0.9);
      const lb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), lant);
      lb.position.set(dx + sx, 1.12, dz + 0.9); g.add(lb);
    });
    [-2.4, 2.4].forEach(function (px) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.5, 10), stone);
      pot.position.set(dx + px, 0.25, dz + 0.6); g.add(pot);
      const bush = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), new THREE.MeshStandardMaterial({ map: L.load('assets/art/tex/foliage.jpg'), roughness: 0.9, side: THREE.DoubleSide }));
      bush.position.set(dx + px, 0.78, dz + 0.6); g.add(bush);
    });
    /* ⑨ 可开的门板（两扇，靠近自动开） */
    const gd = new THREE.Group(); gd.position.set(dx, 0, D / 2 - 0.05); g.add(gd);
    gd.userData.noBake = true;                              // ★ 门要开合，别合并
    [-1, 1].forEach(function (sg) {
      const hg = new THREE.Group(); hg.position.x = sg * DHW / 2; gd.add(hg);
      const dm = new THREE.Mesh(new THREE.BoxGeometry(DHW / 2 - 0.04, 2.3, 0.09), doorM);
      dm.position.x = -sg * (DHW / 4); dm.position.y = B1 + 1.15; dm.castShadow = true; hg.add(dm);
      hg.userData = { sg: sg, open: 0 };
      DOORS.push({ hinge: hg, wx: cx + dx, wz: cz + D / 2 - 0.05 });
    });
    b._rg = rg; b._mats = [RT, RDK, RWD]; b._ra = 1;
    if (li < 4 && window.__LPOOL) { window.__LPOOL.add(cx + 0, cz + D / 2 + 0.8, 0xffb060, 0.9, 13); }
    if (window.__LPOOL) { window.__LPOOL.add(cx, cz, 0xffd8a0, 0.55, 8); }   // 室内灯（登记，不进场景）
    li++;
    /* ★ 固化：把这一栋 ~87 个 Mesh 按材质合并（rg 单独合并，仍能淡出） */
    if (window.Bake) { Bake.bakeGroup(rg); Bake.bakeGroup(g); }
  }
  window.__DOORS = DOORS;
  return BUILDINGS.length;
}





/* ---------------- 地面柔光池（灯/霓虹在湿地上的柔光，不立光柱）---------------- */
(function buildLightPools(){
  if (EMPTY_MAP) return;
  const c=document.createElement('canvas'); c.width=c.height=128; const g2=c.getContext('2d');
  const gr=g2.createRadialGradient(64,64,0,64,64,64);
  gr.addColorStop(0,'rgba(255,255,255,0.55)'); gr.addColorStop(0.35,'rgba(255,255,255,0.20)'); gr.addColorStop(1,'rgba(255,255,255,0)');
  g2.fillStyle=gr; g2.fillRect(0,0,128,128);
  const tex=new THREE.CanvasTexture(c);
  function pool(x,z,color,r){
    const m=new THREE.Mesh(new THREE.PlaneGeometry(r,r),
      new THREE.MeshBasicMaterial({ map:tex, color:color, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false }));
    m.rotation.x=-Math.PI/2; m.position.set(x,0.025,z); scene.add(m);
  }
  for(let v=0;v<MH;v++)for(let u=0;u<MW;u++){
    if(at(u,v)===T.LAMP) pool(u+0.5,v+0.5,0xcc8a3a, 4.0);
    else if(at(u,v)===T.FOUNTAIN) pool(u+0.5,v+0.5,0x4488bb, 3.0);
  }
  // 建筑霓虹在门前地面的光池
  const NEO=[0xff3d8b,0x36e0ff,0xffb43d,0x7cff6a];
  BUILDINGS.forEach((b,i)=>pool(b.x-1.2, b.y+b.h/2, NEO[i%4], 5.0));
})();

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
  if (ASH_MAP) {
    const start = { x: hero.x, z: hero.y };
    const proposed = ASH_MAP.move(hero.x, hero.y, nx - hero.x, ny - hero.y);
    const position = adventureCombat?.limitMovement(start, proposed) ?? proposed;
    hero.x = position.x;
    hero.y = position.z;
  } else {
    if (!TileWorld.isSolid(nx, hero.y)) hero.x = nx;
    if (!TileWorld.isSolid(hero.x, ny)) hero.y = ny;
  }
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

/* ---------------- 构建场景 ---------------- */
const nRealTrees = EMPTY_MAP ? 0 : placeTrees();
const nProps = EMPTY_MAP ? 0 : buildProps();
const nBld = EMPTY_MAP ? 0 : buildBuildings();

/* ★★ 周边街坊配套：石板路 / 路灯 / 栅栏 / 盆栽 / 招牌（对齐 AI 概念图的街景） ★★ */
(function buildStreets() {
  const R = BUILDINGS;
  if (!R.length) return;
  const stoneP = pbrMat('stone'); stoneP.roughness = 0.9; stoneP.metalness = 0.04;
  const beamM = new THREE.MeshStandardMaterial({ color: 0x8a6a44, roughness: 0.85, emissive: 0x2a1a0a, emissiveIntensity: 0.6 });
  const lampM = new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffb45a, emissiveIntensity: 3.4, roughness: 0.5 });
  const potM  = pbrMat('stone'); potM.roughness = 0.95;
  const folM  = new THREE.MeshStandardMaterial({ map: L.load('assets/art/tex/foliage.jpg'), roughness: 0.9, side: THREE.DoubleSide });
  // 沿所有建筑南侧铺一条石板路（横向贯通）
  let minx = 1e9, maxx = -1e9, zz = -1e9;
  R.forEach(function (b) { minx = Math.min(minx, b.x); maxx = Math.max(maxx, b.x + b.w); zz = Math.max(zz, b.y + b.h); });
  zz += 2.6;
  const road = new THREE.Mesh(new THREE.PlaneGeometry(maxx - minx + 8, 3.4), stoneP);
  road.rotation.x = -Math.PI / 2; road.position.set((minx + maxx) / 2, 0.04, zz); road.receiveShadow = true; scene.add(road);
  // 路面石板缝
  for (let k = 0; k < 40; k++) {
    const j = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 3.4), new THREE.MeshStandardMaterial({ color: 0x2a2520, roughness: 0.95 }));
    j.rotation.x = -Math.PI / 2; j.position.set(minx - 4 + k * ((maxx - minx + 8) / 39), 0.05, zz); scene.add(j);
  }
  // 路灯（沿路每个一段）+ 栅栏 + 盆栽
  for (let k = 0; k <= 6; k++) {
    const lx = minx - 3 + k * ((maxx - minx + 6) / 6);
    // 路灯
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 4.6, 8), new THREE.MeshStandardMaterial({ color: 0x2a2e38, roughness: 0.4, metalness: 0.8 }));
    pole.position.set(lx, 2.3, zz + 2.2); pole.castShadow = true; scene.add(pole);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.42), lampM);
    head.position.set(lx, 4.62, zz + 2.2); scene.add(head);
    if (k % 2 === 0 && window.__LPOOL) { window.__LPOOL.add(lx, zz + 2.2, 0xffc07a, 0.7, 12); }
    // 栏杆（木栅栏：立柱 + 横杆）
    const fx = lx + (maxx - minx + 6) / 12;
    for (let q = 0; q < 3; q++) { const po = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.0, 0.1), beamM); po.position.set(fx, 0.5, zz - 1.9 - q * 1.1); scene.add(po); }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 3.4), beamM); rail.position.set(fx, 0.86, zz - 2.45); scene.add(rail);
    // 盆栽
    if (k % 2 === 1) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.46, 10), potM); pot.position.set(lx + 1.2, 0.23, zz + 1.6); scene.add(pot);
      const bh = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 6), folM); bh.position.set(lx + 1.2, 0.72, zz + 1.6); scene.add(bh);
    }
  }
  window.__STREET = { z: zz };
  say('🌍 街景：石板路 + 路灯 + 木栅栏 + 盆栽 已就位');
})();




if (!EMPTY_MAP) say('🌍 3D 世界：真 3D 树 ' + nRealTrees + ' · 道具 ' + nProps + ' · 建筑 ' + nBld);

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
  /* ★ 进入建筑 → 屋顶+二层淡出（HD-2D 也能看见室内；走出即恢复） */
  if (BUILDINGS && BUILDINGS.length) {
    for (var _bi = 0; _bi < BUILDINGS.length; _bi++) {
      var _B = BUILDINGS[_bi]; if (!_B._rg) continue;
      var _in = hero.x > _B.x + 0.6 && hero.x < _B.x + _B.w - 0.6 && hero.y > _B.y + 0.6 && hero.y < _B.y + _B.h - 0.6;
      var _aim = _in ? 0 : 1, _cur = (_B._ra == null ? 1 : _B._ra);
      _B._ra = _cur + (_aim - _cur) * Math.min(1, dt * 7);
      var _op = _B._ra < 0.05 ? 0 : _B._ra;
      for (var _mi = 0; _mi < _B._mats.length; _mi++) _B._mats[_mi].opacity = _op;
      _B._rg.visible = _op > 0.03;
    }
  }
  /* ★ 门：靠近自动开、走远自动关 */
  if (window.__DOORS) {
    for (var _di = 0; _di < window.__DOORS.length; _di++) {
      var _D0 = window.__DOORS[_di];
      var _dd = Math.hypot(hero.x - _D0.wx, hero.y - _D0.wz);
      var _tgt = _dd < 3.2 ? 1 : 0;
      _D0.hinge.userData.open += (_tgt - _D0.hinge.userData.open) * Math.min(1, dt * 7);
      _D0.hinge.rotation.y = _D0.hinge.userData.sg * _D0.hinge.userData.open * 1.4;
    }
  }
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

  // ★ 反射探针：低频更新（跟主角）
  if (!EMPTY_MAP && Math.floor(now/250) !== window.__cubeT) {
    window.__cubeT = Math.floor(now/250);
    cubeCam.position.set(Math.round(hero.x), 3.0, Math.round(hero.y));
    cubeCam.update(renderer, scene);
  }
  // ★ 湿地面平面反射 pass（已停用）
  if (false && reflRT) {
    reflCam.position.set(cam.position.x, -cam.position.y, cam.position.z);
    reflCam.up.set(0, -1, 0);
    reflCam.lookAt(camTarget.x, -camTarget.y, camTarget.z);
    const _saved = [];
    for (const g of groundMeshes) { _saved.push([g, g.visible]); g.visible = false; }
    if (waterMesh) { _saved.push([waterMesh, waterMesh.visible]); waterMesh.visible = false; }
    renderer.setRenderTarget(reflRT); renderer.clear(); renderer.render(scene, reflCam);
    for (const [o, v] of _saved) o.visible = v;
  }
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
