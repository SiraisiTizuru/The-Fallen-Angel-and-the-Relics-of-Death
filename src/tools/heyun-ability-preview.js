(() => {
  'use strict';

  const clips = [
    {
      id: 'blink', name: '留隙', role: '双段位移', summary: '在起点留一道裂口，再按空格回去。留意角色在哪一帧换位。',
      frames: 96, beats: [[0, '压肩 · 起手'], [6, '去程换位 · 留下裂口'], [17, '去程恢复'], [53, '再次按键 · 收肩'], [57, '返回起点 · 裂口关闭'], [67, '返程恢复']],
      draw: blink,
    },
    {
      id: 'seam', name: '合缝', role: '线形群攻', summary: '把自己与裂口之间的距离折成一刀。线内两敌同时受击，线外敌人保持待机。',
      frames: 64, beats: [[0, '拧肩 · 导线显形'], [12, '刀线生效 · 裂口关闭'], [28, '收势完成']], draw: seam,
    },
    {
      id: 'blade', name: '折锋', role: '远端出刀', summary: '鹤允留在原地，刀弧从裂口扫出。裂口位于盾卫背侧，出刀后仍可回去。',
      frames: 68, beats: [[0, '贴腰起刀 · 锁定方向'], [14, '裂口远端出刀'], [32, '收势完成 · 裂口仍在']], draw: blade,
    },
    {
      id: 'swap', name: '错位', role: '弹道换位', summary: '与一枚来箭交换位置。箭从鹤允的旧位置继续沿原方向飞行。',
      frames: 64, beats: [[0, '跟弹 · 成对标记'], [9, '同时交换位置'], [25, '落地恢复']], draw: swap,
    },
    {
      id: 'seal', name: '封界', role: '单体隔离', summary: '暂时隔离普通敌人。夹层关闭后只留门印，倒计时结束时目标归来。',
      frames: 174, beats: [[0, '抬手 · 门框张开'], [24, '关门 · 目标隔离'], [48, '鹤允恢复'], [144, '开门 · 目标归位'], [163, '门框退场']], draw: seal,
    },
  ];

  const fps = 60;
  const stage = document.getElementById('stage');
  const ctx = stage.getContext('2d');
  const base = document.createElement('canvas');
  base.width = stage.width;
  base.height = stage.height;
  const atlasFolder = new URL('../../assets/art/ch/topdown/heyun/idle/', document.currentScript.src);
  const sprites = {};
  const battleSheets = new Map();
  const cold = '#a6f5e0';
  const light = '#edfff3';
  const warm = '#ebae73';
  const directions = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'];
  const skillList = document.getElementById('skills');
  const beatsList = document.getElementById('beats');
  const playButton = document.getElementById('play');
  const scrubber = document.getElementById('scrubber');
  const counter = document.getElementById('counter');
  const speed = document.getElementById('speed');
  let clip;
  let frame = 0;
  let playFrame = 0;
  let lastTick = 0;
  let raf = 0;
  let playing = false;
  let beatButtons = [];

  function clamp(n) { return Math.min(1, Math.max(0, n)); }
  function phase(f, from, to) { return clamp((f - from) / (to - from)); }
  function tail(f, from, to) { return f < from ? 0 : 1 - phase(f, from, to); }
  function between(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
  function shift([x, y], dx, dy) { return [x + dx, y + dy]; }
  function angle(a, b) { return Math.atan2(b[1] - a[1], b[0] - a[0]); }
  function polar([x, y], r, theta) { return [x + r * Math.cos(theta), y + r * Math.sin(theta)]; }
  function facing(a, b) {
    const step = Math.round(Math.atan2(b[0] - a[0], b[1] - a[1]) * 32 / Math.PI);
    return (step + 64) % 64;
  }

  function combatSheet(name) {
    if (!battleSheets.has(name)) {
      const sheet = new Image();
      battleSheets.set(name, sheet);
      sheet.onload = render;
      sheet.onerror = () => { document.getElementById('load-error').hidden = false; };
      loadHeyunCombatImage(name, url => { sheet.src = url; }, sheet.onerror);
    }
    return battleSheets.get(name);
  }

  function path(points, color, width = 1, alpha = 1, fill = false, dash = []) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    points.forEach(([x, y], i) => i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
    if (fill) {
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    } else {
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.setLineDash(dash);
      ctx.strokeStyle = color;
      ctx.stroke();
    }
    ctx.restore();
  }

  function ellipse([x, y], rx, ry, color, alpha = 1, width = 0) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    if (width) {
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke();
    } else {
      ctx.fillStyle = color;
      ctx.fill();
    }
    ctx.restore();
  }

  function lightPool([x, y], radius, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.52);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    glow.addColorStop(0, color);
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    ctx.restore();
  }

  function floorMark(p, color, alpha = 1, radius = 21) {
    ellipse(p, radius, radius * 0.42, color, alpha * 0.64, 1.5);
    ellipse(p, 2.1, 1.5, color, alpha);
  }

  function gems(p, size, color, alpha) {
    path([[p[0], p[1] - size], [p[0] + size * 0.74, p[1]], [p[0], p[1] + size], [p[0] - size * 0.74, p[1]], [p[0], p[1] - size]], color, 1.5, alpha);
  }

  function rift(p, aperture, alpha = 1) {
    if (aperture <= 0 || alpha <= 0) return;
    const [x, y] = p;
    const w = 10 * aperture;
    const h = 33 * aperture;
    const rim = [[x, y - 4 - h * 2], [x - w, y - 4 - h], [x + 1, y - 4], [x + w, y - 7 - h], [x, y - 4 - h * 2]];
    lightPool(p, 59, `rgba(117, 246, 212, ${0.23 * alpha})`);
    floorMark(p, cold, alpha * aperture, 22);
    path(rim, '#102622', 1, alpha * 0.92, true);
    path(rim, '#6debbf', 5.5, alpha * 0.19);
    path(rim, cold, 1.75, alpha);
    path([[x - w * 0.7, y - 5 - h], [x + w * 0.65, y - 6 - h]], light, 1.6, alpha * 0.82);
  }

  function groundPulse(p, f, start, end, color = cold) {
    if (f < start || f >= end) return;
    const t = phase(f, start, end);
    floorMark(p, color, 1 - t, 13 + 55 * t);
    for (let i = 0; i < 6; i++) {
      const theta = (i + 0.23) * Math.PI / 3;
      const dot = [p[0] + Math.cos(theta) * (10 + 53 * t), p[1] + Math.sin(theta) * (6 + 27 * t) - 16 * t];
      ellipse(dot, 2 - t, 1.2, color, 1 - t);
    }
  }

  function titleAt(p, text, color = '#dae3d8') {
    ctx.save();
    ctx.font = '500 16px "Microsoft YaHei", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#121718';
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.strokeText(text, p[0], p[1]);
    ctx.fillStyle = color;
    ctx.fillText(text, p[0], p[1]);
    ctx.restore();
  }

  function hero([x, y], dir, { lean = 0, crouch = 0, alpha = 1, ghost = false } = {}) {
    if (alpha <= 0) return;
    const h = 128 + (330 - y) * -0.16;
    const w = h * 186 / 300;
    if (!ghost) ellipse([x, y + 1], 23, 8, '#0a1011', 0.72 * alpha);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    if (!ghost) {
      const name = clip.id === 'blink' && frame >= 53 ? 'return' : clip.id;
      const actionFrame = name === 'return' ? frame - 53 : frame;
      const action = HeyunActions[name];
      if (actionFrame < action.end) {
        const sheet = combatSheet(action.group + '-' + Math.floor(dir / 8));
        if (sheet.naturalWidth) {
          const col = heyunCombatColumn(action, actionFrame);
          const battleWidth = h * 192 / 240;
          ctx.drawImage(sheet, col * 192, (dir % 8) * 240, 192, 240, -battleWidth / 2, -h * 229 / 240, battleWidth, h);
          ctx.restore();
          return;
        }
      }
    }
    ctx.rotate(lean);
    ctx.scale(1 + crouch * 0.28, 1 - crouch);
    if (ghost) ctx.filter = 'brightness(1.7) sepia(1) hue-rotate(92deg)';
    const idle = sprites[directions[Math.round(dir / 8) % 8]];
    if (idle?.naturalWidth) {
      ctx.drawImage(idle, -w / 2, -h * 0.96, w, h);
    } else {
      ctx.fillStyle = '#a8c8b6';
      ctx.beginPath();
      ctx.moveTo(-14, -2);
      ctx.lineTo(-17, -66);
      ctx.lineTo(-7, -87);
      ctx.lineTo(7, -87);
      ctx.lineTo(17, -68);
      ctx.lineTo(14, -2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -99, 11, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function foe(p, { flash = 0, alpha = 1, fold = 0, shield = 0 } = {}) {
    if (alpha <= 0) return;
    ellipse(p, 25, 8, '#0c1113', alpha * 0.65 * (1 - fold));
    ctx.save();
    ctx.translate(...p);
    ctx.scale(1 - fold * 0.84, 1 - fold * 0.55);
    const suit = flash > 0.58 ? '#d2b98d' : '#6d716e';
    path([[-15, -5], [-7, -26], [8, -27], [16, -4], [8, -3], [1, -15], [-6, -4]], '#323a3a', 1, alpha, true);
    path([[-22, -47], [-10, -62], [11, -62], [22, -48], [14, -24], [-13, -24]], suit, 1, alpha, true);
    path([[-22, -46], [-11, -57], [11, -57], [21, -46]], '#a4a195', 2, alpha * 0.8);
    path([[-9, -61], [-9, -76], [0, -83], [10, -75], [10, -61]], '#505853', 1, alpha, true);
    path([[-6, -70], [7, -70]], flash > 0.58 ? light : warm, 1.65, alpha);
    if (shield) {
      path([[shield - 10, -50], [shield + 10, -50], [shield + 10, -32], [shield, -23], [shield - 10, -32], [shield - 10, -50]], '#3c4945', 1, alpha, true);
      path([[shield - 10, -50], [shield + 10, -50], [shield + 10, -32], [shield, -23], [shield - 10, -32], [shield - 10, -50]], '#aa9a7e', 1.4, alpha);
    }
    ctx.restore();
  }

  function impact(p, f, start, duration = 13) {
    const t = phase(f, start, start + duration);
    if (f < start || t >= 1) return;
    const center = shift(p, 0, -40);
    for (let i = 0; i < 7; i++) {
      const theta = i * 0.91 + 0.4;
      path([polar(center, 5 + t * 28, theta), polar(center, 14 + t * 42, theta)], i % 2 ? light : warm, 2.6 - t, 1 - t);
    }
  }

  function heroAndFoes(p, dir, pose, enemies) {
    const layers = enemies.map(enemy => [enemy.p[1], () => foe(enemy.p, enemy.style)]);
    layers.push([p[1], () => hero(p, dir, pose)]);
    layers.sort(([a], [b]) => a - b).forEach(([, draw]) => draw());
  }

  function blink(f) {
    const start = [295, 350];
    const land = [662, 254];
    const out = f >= 6;
    const returned = f >= 57;
    const away = out && !returned;
    const position = away ? land : start;
    const direction = facing(position, away ? start : land);
    floorMark(start, cold, out ? 0.6 : 0.29);
    floorMark(land, cold, away ? 0.86 : 0.42);
    if (f < 6 || (f >= 53 && f < 57)) path([start, land], cold, 1, 0.33, false, [2, 8]);
    if (away) rift(start, 0.25 + 0.75 * phase(f, 6, 14));
    if (returned) rift(start, tail(f, 57, 64));
    hero(start, facing(start, land), { alpha: tail(f, 6, 15) * 0.34, ghost: true });
    hero(land, facing(land, start), { alpha: tail(f, 57, 65) * 0.34, ghost: true });
    const pressure = f < 6 ? phase(f, -1, 6) : f < 57 && f >= 53 ? phase(f, 52, 57) : 0;
    const landing = Math.max(tail(f, 6, 17), tail(f, 57, 67));
    heroAndFoes(position, direction, { lean: 0.11 * (pressure - landing), crouch: 0.16 * Math.max(pressure, landing) }, [{ p: [470, 300], style: { shield: -15 } }]);
    groundPulse(land, f, 6, 23);
    groundPulse(start, f, 57, 74);
    titleAt(shift(start, 0, 36), away ? '裂口 · 可返程' : '起点', cold);
    titleAt(shift(land, 0, 35), '落点', cold);
  }

  function seam(f) {
    const start = [262, 345];
    const end = [687, 255];
    const onLine = [[406, 315], [555, 283]];
    const outside = [500, 390];
    const flash = tail(f, 12, 24);
    const enemies = onLine.map(p => ({ p, style: { flash } }));
    enemies.push({ p: outside, style: { shield: -16 } });
    const spread = 17;
    path([shift(start, 0, -spread), shift(end, 0, -spread), shift(end, 0, spread), shift(start, 0, spread)], cold, 1, f < 12 ? 0.1 : 0.19 * flash, true);
    if (f < 12) path([start, end], cold, 1.6, 0.68, false, [4, 7]);
    floorMark(outside, '#ccb698', 0.36, 17);
    rift(start, f < 12 ? 1 : tail(f, 12, 18));
    heroAndFoes(end, facing(end, start), { lean: f < 12 ? -0.10 * phase(f, 0, 12) : 0.13 * tail(f, 12, 28), crouch: f < 12 ? 0.12 * phase(f, 0, 12) : 0 }, enemies);
    const edge = tail(f, 12, 28);
    path([start, end], '#66e9bb', 18, edge * 0.2);
    path([start, end], light, 3.5, edge);
    onLine.forEach(p => impact(p, f, 12));
    groundPulse(start, f, 12, 29);
    titleAt(shift(outside, 0, 33), '线外', '#d2c4a9');
  }

  function blade(f) {
    const p = [305, 350];
    const aperture = [600, 315];
    const target = [691, 296];
    const theta = angle(aperture, target);
    const flash = tail(f, 14, 27);
    const edge = tail(f, 14, 32);
    const radius = 115;
    const arc = Array.from({ length: 17 }, (_, i) => polar(aperture, radius, theta - 0.698 + 1.396 * i / 16));
    rift(aperture, 1);
    if (f < 14) {
      path([aperture, ...arc, aperture], cold, 1.25, 0.5, false, [3, 5]);
      path([shift(aperture, -2, -40), shift(polar(aperture, 24, theta), 0, -42)], cold, 2, 0.7 * phase(f, 0, 14));
    }
    heroAndFoes(p, facing(p, target), { lean: 0.1 * Math.max(phase(f, 0, 14) * (f < 14), edge), crouch: 0.06 * edge }, [{ p: target, style: { flash, shield: 17 } }]);
    path([aperture, ...arc], cold, 1, edge * 0.17, true);
    path(arc.map(q => shift(q, 0, -20)), '#6debbf', 11, edge * 0.31);
    path(arc.map(q => shift(q, 0, -20)), light, 2.8, edge);
    impact(target, f, 14);
    titleAt(shift(aperture, -12, 42), '出刀点 · 裂口保留', cold);
    titleAt(shift(p, 0, 31), '鹤允原地', '#c9d4c9');
  }

  function swap(f) {
    const old = [302, 349];
    const end = [628, 257];
    const ray = [-10, 0.8];
    const after = f >= 9;
    const position = after ? end : old;
    const arrow = shift(after ? old : end, (f - 9) * ray[0], (f - 9) * ray[1]);
    const rayAngle = Math.atan2(ray[1], ray[0]);
    const marked = after ? tail(f, 9, 21) : 0.52 + 0.4 * phase(f, 0, 9);
    const tip = shift(arrow, 0, -36);
    floorMark(old, cold, 0.63);
    floorMark(end, cold, 0.48);
    path([shift(arrow, 110, -8), shift(arrow, -110, 9)], warm, 1, 0.44, false, [5, 7]);
    path([polar(tip, -42, rayAngle), tip], warm, 2.3, 1);
    path([polar(tip, 9, rayAngle), polar(tip, -4, rayAngle + 0.62), polar(tip, -4, rayAngle - 0.62)], light, 1, 1, true);
    gems(shift(old, 0, -17), 15 + 7 * marked, cold, marked);
    gems(shift(after ? end : arrow, 0, -36), 15 + 7 * marked, cold, marked);
    const hue = tail(f, 9, 17);
    hero(old, facing(old, end), { alpha: hue * 0.42, ghost: true });
    heroAndFoes(position, facing(old, end), { lean: 0.14 * (after ? hue : phase(f, 0, 9)), crouch: 0.15 * (after ? tail(f, 9, 25) : phase(f, 0, 9)) }, [{ p: [792, 243], style: { shield: 0 } }]);
    groundPulse(old, f, 9, 25);
    groundPulse(end, f, 9, 25);
    titleAt(shift(old, 5, 36), '旧人位', cold);
    titleAt(shift(end, 0, 36), '换位落点', cold);
  }

  function seal(f) {
    const p = [306, 350];
    const target = [631, 284];
    const dormant = f >= 24 && f < 144;
    const closing = phase(f, 19, 27);
    const opening = phase(f, 136, 144);
    const openingTail = tail(f, 144, 163);
    const aperture = f < 27 ? phase(f, -4, 12) * (1 - closing) : f < 144 ? opening : openingTail;
    const [x, y] = target;
    const corners = [[x - 68, y - 1], [x - 57, y - 110], [x + 57, y - 110], [x + 68, y - 1]];
    const door = corners.map(corner => between(shift(target, 0, -45), corner, aperture));
    const strain = f < 24 ? phase(f, 0, 24) : tail(f, 24, 48);
    if (dormant) {
      floorMark(target, cold, 0.9, 29);
      const amount = 1 - phase(f, 24, 144);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, 0.5);
      ctx.beginPath();
      ctx.arc(0, 0, 38, -Math.PI / 2, -Math.PI / 2 + amount * 2 * Math.PI);
      ctx.strokeStyle = cold;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }
    if (aperture > 0) {
      lightPool(target, 89, `rgba(118, 227, 204, ${0.19 * aperture})`);
      path(door, '#23473e', 1, aperture * 0.78, true);
      path([...door, door[0]], '#69bfad', 8, aperture * 0.21);
      path([...door, door[0]], cold, 2.5, aperture);
    }
    heroAndFoes(p, facing(p, target), { lean: -0.08 * strain, crouch: 0.12 * strain }, [
      { p: target, style: { alpha: dormant ? 0 : f < 24 ? 1 - closing * 0.64 : 0.68 + 0.32 * phase(f, 144, 151), fold: f < 24 ? closing : 1 - phase(f, 139, 151) } },
      { p: [730, 352], style: { shield: 14 } },
    ]);
    if (strain > 0) gems(shift(p, 27, -65), 6 + 7 * strain, cold, strain);
    groundPulse(target, f, 24, 50);
    groundPulse(target, f, 144, 163);
    titleAt(shift(target, 0, 33), dormant ? `隔离中 · ${((144 - f) / 60).toFixed(1)} 秒` : '目标原位', cold);
  }

  function drawChapel() {
    const bg = base.getContext('2d');
    const { width, height } = base;
    const floor = bg.createLinearGradient(0, 50, 0, height);
    floor.addColorStop(0, '#121b1d');
    floor.addColorStop(0.44, '#303c3a');
    floor.addColorStop(1, '#242b2b');
    bg.fillStyle = floor;
    bg.fillRect(0, 0, width, height);
    bg.fillStyle = '#172223';
    bg.fillRect(0, 0, width, 108);
    bg.fillStyle = '#263434';
    bg.fillRect(0, 102, width, 19);
    for (let i = 0; i < 6; i++) {
      const x = 70 + i * 164;
      bg.fillStyle = '#253232';
      bg.beginPath();
      bg.roundRect(x - 44, 18, 88, 100, [44, 44, 2, 2]);
      bg.fill();
      bg.fillStyle = '#142021';
      bg.beginPath();
      bg.roundRect(x - 36, 28, 72, 88, [38, 38, 1, 1]);
      bg.fill();
      bg.fillStyle = '#263738';
      bg.fillRect(x - 2, 36, 4, 70);
    }
    bg.lineWidth = 1.5;
    for (let row = 0; row < 9; row++) {
      const y = 126 + row * 27 + row * row * 3.4;
      const h = 27 + (2 * row + 1) * 3.4;
      const w = 58 + row * 15;
      for (let i = -1; i <= width / w; i++) {
        const x = (i - (row % 2) * 0.5) * w;
        bg.fillStyle = ['#626b53', '#333f3e', '#768075', '#171f20'][(i + row * 3 + 5) % 4];
        bg.globalAlpha = 0.12;
        bg.fillRect(x + 2, y + 2, w - 4, h - 4);
        bg.globalAlpha = 1;
        bg.strokeStyle = '#172122';
        bg.strokeRect(x, y, w, h);
      }
    }
    const torch = (x, y) => {
      const halo = bg.createRadialGradient(x, y, 0, x, y, 145);
      halo.addColorStop(0, '#df9d5152');
      halo.addColorStop(1, '#df9d5100');
      bg.fillStyle = halo;
      bg.fillRect(x - 145, y - 145, 290, 290);
      bg.fillStyle = '#dab073';
      bg.fillRect(x - 3, y - 5, 6, 12);
      bg.fillStyle = '#302823';
      bg.fillRect(x - 11, y + 7, 22, 7);
    };
    torch(152, 96);
    torch(806, 96);
    const edge = bg.createRadialGradient(width / 2, height * 0.56, 195, width / 2, height * 0.56, 570);
    edge.addColorStop(0, '#0a111200');
    edge.addColorStop(1, '#0a1112b0');
    bg.fillStyle = edge;
    bg.fillRect(0, 0, width, height);
  }

  function frameLabel(n) { return `F${String(n).padStart(3, '0')}`; }

  function render() {
    ctx.drawImage(base, 0, 0);
    clip.draw(frame);
    counter.textContent = `${frameLabel(frame)} / ${frameLabel(clip.frames - 1)}`;
    scrubber.value = frame;
    const active = clip.beats.findLastIndex(([at]) => at <= frame);
    beatButtons.forEach((button, i) => {
      if (i === active) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
  }

  function stop() {
    playing = false;
    cancelAnimationFrame(raf);
    playButton.textContent = '播放';
  }

  function seek(f) {
    stop();
    frame = f;
    render();
  }

  function tick(now) {
    if (!lastTick) lastTick = now;
    playFrame += (now - lastTick) / 1000 * fps * Number(speed.value);
    lastTick = now;
    frame = Math.min(Math.floor(playFrame), clip.frames - 1);
    render();
    if (frame === clip.frames - 1) stop();
    else raf = requestAnimationFrame(tick);
  }

  function selectClip(next) {
    clip = next;
    document.getElementById('skill-name').textContent = clip.name;
    document.getElementById('skill-role').textContent = clip.role;
    document.getElementById('skill-summary').textContent = clip.summary;
    stage.setAttribute('aria-label', `${clip.name}。${clip.summary}`);
    for (const button of skillList.children) button.setAttribute('aria-pressed', String(button.dataset.clip === clip.id));
    scrubber.max = clip.frames - 1;
    beatsList.replaceChildren();
    beatButtons = clip.beats.map(([at, label]) => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      const time = document.createElement('time');
      const text = document.createElement('span');
      button.type = 'button';
      time.dateTime = `PT${(at / fps).toFixed(3)}S`;
      time.textContent = frameLabel(at);
      text.textContent = label;
      button.append(time, text);
      button.addEventListener('click', () => seek(at));
      item.append(button);
      beatsList.append(item);
      return button;
    });
    seek(0);
  }

  for (const next of clips) {
    const button = document.createElement('button');
    const name = document.createElement('strong');
    const role = document.createElement('small');
    button.type = 'button';
    button.dataset.clip = next.id;
    name.textContent = next.name;
    role.textContent = next.role;
    button.append(name, role);
    button.addEventListener('click', () => { location.hash = next.id; });
    skillList.append(button);
  }
  const fromHash = () => clips.find(({ id }) => `#${id}` === location.hash) ?? clips[0];
  addEventListener('hashchange', () => selectClip(fromHash()));
  scrubber.addEventListener('input', () => seek(Number(scrubber.value)));
  document.getElementById('restart').addEventListener('click', () => seek(0));
  playButton.addEventListener('click', () => {
    if (playing) {
      stop();
      return;
    }
    if (frame === clip.frames - 1) seek(0);
    playing = true;
    playFrame = frame;
    lastTick = 0;
    playButton.textContent = '暂停';
    raf = requestAnimationFrame(tick);
  });
  drawChapel();
  selectClip(fromHash());
  for (const dir of directions) {
    const image = new Image();
    sprites[dir] = image;
    image.onload = render;
    image.onerror = () => { document.getElementById('load-error').hidden = false; };
    image.src = new URL(`dir_${dir}.png`, atlasFolder);
  }
})();
