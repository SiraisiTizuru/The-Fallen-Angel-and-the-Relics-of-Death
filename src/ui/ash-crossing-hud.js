function mountAshCrossingHud(world, crossing) {
  'use strict';

  const { layout, areaAt } = crossing;
  const { hero } = world;
  document.querySelector('.adventure-location h1').textContent = layout.title;
  document.getElementById('adventure-map-title').textContent = layout.title + '路线';
  const legend = document.getElementById('adventure-map-exit');
  legend.textContent = layout.exit?.name ?? '竹阳';
  if (layout.floor || layout.id === 'well-depths') {
    document.title = layout.title + ' · 堕落天使与死亡圣器';
    document.getElementById('cv').setAttribute('aria-label', layout.title + '战斗场景');
  }
  const location = document.getElementById('ash-location');
  const hint = document.getElementById('ash-hint');
  const panel = document.getElementById('adventure-map');
  const chart = document.getElementById('adventure-map-chart');
  chart.setAttribute('aria-label', layout.title + '路线和鹤允当前位置');
  const ctx = chart.getContext('2d');
  const base = document.createElement('canvas');
  base.width = chart.width;
  base.height = chart.height;
  const art = base.getContext('2d');
  const { minX, minZ, maxX, maxZ } = layout.bounds;
  const scale = Math.min((base.width - 39) / (maxX - minX), (base.height - 32) / (maxZ - minZ));
  const mapX = x => (base.width - (maxX - minX) * scale) / 2 + (x - minX) * scale;
  const mapZ = z => (base.height - (maxZ - minZ) * scale) / 2 + (z - minZ) * scale;

  art.fillStyle = '#23251f';
  art.fillRect(0, 0, base.width, base.height);
  art.strokeStyle = '#48463a';
  art.lineWidth = 1;
  for (let x = 20; x < base.width; x += 28) {
    art.beginPath(); art.moveTo(x, 0); art.lineTo(x, base.height); art.stroke();
  }
  for (let y = 18; y < base.height; y += 28) {
    art.beginPath(); art.moveTo(0, y); art.lineTo(base.width, y); art.stroke();
  }
  if (layout.floor) {
    crossing.drawPlan(art, mapX, mapZ, scale);
    const mark = (point, label, color) => {
      const x = mapX(point.x), z = mapZ(point.z);
      art.beginPath();
      art.arc(x, z, 8, 0, Math.PI * 2);
      art.fillStyle = color;
      art.fill();
      art.fillStyle = '#211c16';
      art.font = 'bold 10px sans-serif';
      art.textAlign = 'center';
      art.textBaseline = 'middle';
      art.fillText(label, x, z);
    };
    mark(layout.entrance, '↑', '#c2d2b0');
    mark(layout.exit ?? layout.storySpot, layout.exit ? '↓' : '◆', '#d39677');
    const points = document.createElement('ol');
    points.className = 'adventure-map-encounters';
    points.setAttribute('aria-label', '刷怪点和地图坐标');
    for (const anchor of layout.encounterAnchors.filter(anchor => anchor.patrol)) {
      art.fillStyle = '#b76e56';
      art.fillRect(mapX(anchor.x) - 1.5, mapZ(anchor.z) - 1.5, 3, 3);
    }
    for (const [i, anchor] of layout.encounterAnchors.filter(anchor => !anchor.patrol).entries()) {
      mark(anchor, String(i + 1), '#dd957c');
      const item = document.createElement('li');
      item.textContent = anchor.name + ' (' + anchor.x * layout.designScale + ', ' + anchor.z * layout.designScale + ')';
      points.append(item);
    }
    const upstairs = document.createElement('span');
    upstairs.textContent = '上行入口';
    legend.before(upstairs);
    const patrols = document.createElement('span');
    patrols.textContent = '小红点为支路怪群';
    legend.after(patrols);
    if (layout.encounterAnchors.length) legend.parentElement.after(points);
  } else {
    drawSurfacePlan();
  }

  function drawSurfacePlan() {
    art.lineJoin = art.lineCap = 'round';
    layout.paths.forEach(({ points, width }, index) => {
      art.beginPath();
      points.forEach(([x, z], i) => i ? art.lineTo(mapX(x), mapZ(z)) : art.moveTo(mapX(x), mapZ(z)));
      art.strokeStyle = index === 0 ? '#9a8059' : '#74664e';
      art.lineWidth = Math.max(1.5, width * scale * 2);
      art.stroke();
    });
    art.fillStyle = '#938d77';
    for (const { x, z, width, depth } of [...layout.walls, ...layout.fences, ...layout.tents]) {
      art.fillRect(mapX(x - width / 2), mapZ(z - depth / 2), Math.max(2, width * scale), Math.max(2, depth * scale));
    }
    art.fillStyle = '#c57d63';
    const gateX = mapX(layout.exit.x), gateZ = mapZ(layout.exit.z);
    art.beginPath(); art.moveTo(gateX, gateZ - 7); art.lineTo(gateX + 7, gateZ);
    art.lineTo(gateX, gateZ + 7); art.lineTo(gateX - 7, gateZ); art.closePath(); art.fill();
    art.fillStyle = '#e0d4b9';
    art.font = 'bold 16px Microsoft YaHei, sans-serif';
    for (const label of (layout.mapLabels ?? [
      { name: '暮钟墓堂', x: 10, z: 23 }, { name: '守夜墓园', x: 43, z: 15 }, { name: '营地', x: 58, z: 61.5 },
    ])) {
      art.fillText(label.name, mapX(label.x), mapZ(label.z));
    }
  }

  let current, previousX, previousZ;
  function draw() {
    const area = areaAt(hero.x, hero.y);
    if (area !== current) {
      current = area;
      location.textContent = area.name;
      hint.textContent = area.hint;
    }
    if (!panel.hidden && (hero.x !== previousX || hero.y !== previousZ)) {
      ctx.drawImage(base, 0, 0);
      const marker = crossing.activeTent ? layout.tents.find(t => t.id === crossing.activeTent.id) : null;
      const x = mapX(marker?.x ?? hero.x), y = mapZ(marker?.z ?? hero.y);
      ctx.beginPath(); ctx.arc(x, y, 10, 0, 2 * Math.PI); ctx.fillStyle = '#2d251b'; ctx.fill();
      ctx.beginPath(); ctx.arc(x, y, 6, 0, 2 * Math.PI); ctx.fillStyle = '#f2c984'; ctx.fill();
      previousX = hero.x;
      previousZ = hero.y;
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}
