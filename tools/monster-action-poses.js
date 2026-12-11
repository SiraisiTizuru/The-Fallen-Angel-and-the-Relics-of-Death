'use strict';

// Creature-space axes are +Z forward, +Y up. Joint masks are evaluated on
// each monster's own mesh, so the weapon, shell and cloth keep their texture.
const MONSTER_ACTIONS = [
  // Name, movement family, active region, impact style, pitch, strike, lift, twist, recoil, color.
  ['拖臂横扑', 'sweep', 'right', 'arc', .30, .25, .12, .54, .37, 0xd59559],
  ['桨螯贴地横扫', 'sweep', 'frontRight', 'arc', .12, .18, .04, .72, .27, 0x72897a],
  ['收鳍窄线突刺', 'lunge', 'front', 'dash', .16, .52, .03, .05, .35, 0x82b3a5],
  ['举肘芦哨', 'cast', 'right', 'sound', -.24, .06, .26, .22, .42, 0xd29469],
  ['收翼低掠', 'flight', 'wings', 'dash', .32, .45, .18, .14, .46, 0xc88d60],
  ['滚身撒灰', 'roll', 'front', 'dust', .74, .37, .04, .16, .39, 0x9d8c70],
  ['断双桨回扫', 'sweep', 'high', 'arc', .18, .17, .19, .86, .23, 0xc5a076],
  ['船板下颌吞咬', 'bite', 'front', 'dash', .23, .28, .15, .03, .21, 0xcd9c63],
  ['斜碑短扑', 'lunge', 'high', 'dash', .37, .31, .16, .08, .32, 0xafaf89],
  ['压头板前砸', 'slam', 'front', 'dust', .46, .15, .21, .04, .25, 0xc1a992],
  ['翻牌护持', 'cast', 'high', 'ward', -.10, .06, .20, .45, .49, 0xd4bcaa],
  ['绞盘拉墓绳', 'sweep', 'right', 'rope', -.16, .14, .11, .50, .31, 0xb8ae95],
  ['抬凿掌掘击', 'slam', 'front', 'dust', .31, .27, .27, .10, .31, 0xb89886],
  ['烛芯收缩熄爆', 'cast', 'high', 'ring', .03, .03, .31, .07, .43, 0xfead61],
  ['四足压低砸轿', 'slam', 'high', 'dust', .31, .09, .32, .10, .21, 0xcda58c],
  ['开碑冠逐片下压', 'slam', 'high', 'ring', .22, .07, .30, .27, .17, 0xc0a286],
  ['钟舌过肩纵砸', 'slam', 'right', 'dash', .39, .20, .27, .18, .33, 0xccac90],
  ['抬管三重窄波', 'cast', 'high', 'triple', -.26, .06, .23, .11, .30, 0xd4ac71],
  ['翻唱经台吟唱', 'cast', 'left', 'ward', -.19, .10, .19, .29, .39, 0xd89b96],
  ['折彩窗喷碎光', 'flight', 'wings', 'triple', .29, .17, .20, .39, .45, 0xa19cc9],
  ['铭板前臂推出', 'lunge', 'right', 'dash', .18, .32, .07, .24, .23, 0xc09670],
  ['双烛座甩蜡', 'sweep', 'front', 'splash', .14, .12, .25, .39, .32, 0xecd4a1],
  ['八角肩钟倾扫', 'sweep', 'right', 'arc', .23, .16, .21, .68, .22, 0xd9af78],
  ['双拱臂抬起环震', 'slam', 'wings', 'ring', .24, .08, .30, .22, .17, 0xd5a66f],
  ['压桶箍冲撞', 'lunge', 'front', 'dash', .26, .52, .04, .06, .27, 0xbb9b82],
  ['高举窗闩投掷', 'cast', 'right', 'spear', .28, .17, .24, .26, .38, 0xc0d3ca],
  ['抬断栏拍击', 'slam', 'front', 'dust', .32, .17, .20, .11, .23, 0xb9b698],
  ['绷井绳拉拽', 'lunge', 'high', 'rope', -.25, .28, .16, .30, .44, 0x78bdb2],
  ['压腿后跃落击', 'lunge', 'front', 'splash', .21, .37, .37, .03, .37, 0x81c0b7],
  ['收蹼合轮冲压', 'roll', 'high', 'dash', .88, .44, .03, .03, .28, 0x92bfae],
  ['倾空桶泼影', 'sweep', 'right', 'splash', .24, .13, .18, .51, .29, 0x80bfb4],
  ['抬井环向外震荡', 'cast', 'rings', 'ring', -.06, .02, .36, .10, .21, 0x79b9bb],
  ['收单翼侧滑斩', 'sweep', 'right', 'arc', .27, .31, .13, .66, .42, 0xb097c3],
  ['张量钳咬合', 'bite', 'front', 'dash', .29, .36, .17, .04, .35, 0xc2becc],
  ['翻铅封抖落甲片', 'cast', 'high', 'shards', -.12, .08, .21, .33, .33, 0xc3b7c3],
  ['张断页交叉斩', 'flight', 'wings', 'cross', .18, .17, .22, .45, .47, 0xb9a0d9],
  ['压圣匣前顶', 'lunge', 'front', 'dash', .34, .29, .06, .10, .21, 0xb8a6c3],
  ['低晷针裂影', 'cast', 'high', 'sundial', .26, .09, .28, .27, .25, 0xbc9bce],
  ['双臂降倒冠', 'slam', 'high', 'ring', .16, .07, .29, .22, .29, 0xd5ba99],
  ['三联圣匣折合', 'fold', 'wings', 'cross', .16, .19, .14, .36, .18, 0xbb9acf],
].map(([name, family, region, effect, pitch, reach, lift, twist, recoil, color], index) => ({
  id: String(index + 1).padStart(2, '0'),
  name, family, region, effect, pitch, reach, lift, twist, recoil, color,
}));

const ATTACK_POSES = [
  // Body lean, reach, lift, lateral swing, compression.
  [0, 0, 0, 0, 0],
  [-.52, -.13, .42, -.50, .08],
  [-1, -.26, .95, -.90, .15],
  [1, 1, -.28, .88, .02],
  [.63, .69, -.48, 1.20, .075],
  [.19, .19, -.10, .38, .05],
];
const RECOIL_POSES = [
  // Backward travel, torso recoil, rise, outward flail and brace.
  [.04, .37, .07, -.30, .04],
  [.49, 1, .31, .82, -.04],
  [.86, .59, .23, -.59, .13],
  [1, -.28, .04, .34, .18],
  [1, .04, 0, 0, .01],
];

const ramp = (value, low, high) => {
  const t = THREE.MathUtils.clamp((value - low) / (high - low), 0, 1);
  return t * t * (3 - 2 * t);
};

function deformMonster(source, destination, bounds, action, mode, frame) {
  const attack = mode === 'attack';
  const [lean, travel, lift, swing, crush] = (attack ? ATTACK_POSES : RECOIL_POSES)[frame];
  const root = attack
    ? { z: travel * action.reach, y: 0 }
    : { z: -lean * action.recoil, y: action.recoil * lift * .58 };
  const thrust = attack ? lean : -travel;
  const airborne = ['flight', 'fold'].includes(action.family) || action.region === 'rings' || ['11','24'].includes(action.id);
  const pitch = thrust * (attack ? action.pitch : .38 + action.recoil * .35);
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const extentX = Math.max(.10, Math.abs(bounds.min.x), bounds.max.x);
  const rangeZ = Math.max(.12, bounds.max.z - bounds.min.z);
  for (let i = 0; i < source.length; i += 3) {
    const x = source[i], y = source[i+1], z = source[i+2];
    const lateral = x / extentX;
    const forward = (z - bounds.min.z) / rangeZ;
    const high = ramp(y, .12, .87);
    const front = ramp(forward, .44, .88);
    const side = ramp(Math.abs(lateral), .24, .90);
    const shoulder = ramp(y, .25, .70);
    let region;
    switch (action.region) {
      case 'right': region = ramp(-lateral, .06, .78) * (.4 + .6 * shoulder); break;
      case 'left': region = ramp(lateral, .06, .78) * (.4 + .6 * shoulder); break;
      case 'frontRight': region = ramp(-lateral, .06, .78) * (.22 + .78 * front); break;
      case 'front': region = front; break;
      case 'wings': region = side; break;
      case 'rings': region = .35 + high * .65; break;
      default: region = high;
    }
    const anchor = airborne ? 1 : ramp(y, .01, .43);
    const sign = action.region === 'left' ? -1 : 1;
    const twist = swing * (attack ? action.twist : .26) * (attack ? region : .60 * high);
    const c = Math.cos(twist), s = Math.sin(twist);
    const px = x * c + z * s * sign;
    const pz = z * c - x * s * sign;
    let dx = x + (px - x) * anchor, dz = z + (pz - z) * anchor;
    let dy = y + (y * (cp - 1) - pz * sp) * anchor - y * crush;
    dz += (y * sp + pz * (cp - 1)) * anchor;
    if (attack) {
      const amplitude = action.lift * lift * region;
      dy += amplitude;
      if (action.family === 'flight' || action.family === 'fold') {
        dx -= x * region * (.38 * Math.max(0, lean));
        dy += lift * .10 + region * swing * .12;
      }
      if (action.family === 'roll') {
        const turn = (frame === 3 ? .55 : frame === 4 ? .85 : 0);
        dy += (Math.cos(turn) - 1) * (y - .44) - Math.sin(turn) * pz;
        dz += Math.sin(turn) * (y - .44);
      }
      if (action.family === 'bite') {
        const jaw = y < .41 ? -1 : 1;
        dy += jaw * region * Math.max(0, lift) * .14;
        dz += region * travel * .16;
      }
      if (action.family === 'lunge') dz += region * travel * .15;
      if (action.family === 'sweep') dz += region * travel * .14;
      if (action.region === 'rings') dy += (y - .48) * .36 * lift;
    } else {
      dx += lateral * side * swing * action.recoil * .19;
      dz -= high * travel * .10;
      dy += side * swing * .085 + high * lift * .08;
    }
    destination[i] = dx;
    destination[i+1] = Math.max(0, dy + root.y + (attack && action.id === '29' ? .28 * Math.max(0, travel) : 0));
    destination[i+2] = dz + root.z;
  }
}
