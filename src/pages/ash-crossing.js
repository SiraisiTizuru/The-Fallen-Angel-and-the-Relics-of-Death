function mountAshCrossingHud(world, crossing) {
  'use strict';

  const { layout, areaAt } = crossing;
  const { hero } = world;
  const location = document.getElementById('ash-location');
  const hint = document.getElementById('ash-hint');
  const panel = document.getElementById('adventure-map');
  const chart = document.getElementById('adventure-map-chart');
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
  art.lineJoin = art.lineCap = 'round';
  layout.paths.forEach(({ points, width }, index) => {
    art.beginPath();
    points.forEach(([x, z], i) => i ? art.lineTo(mapX(x), mapZ(z)) : art.moveTo(mapX(x), mapZ(z)));
    art.strokeStyle = index === 0 ? '#9a8059' : '#74664e';
    art.lineWidth = width * 4;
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
  art.font = '22px Microsoft YaHei, sans-serif';
  art.fillText('礼拜堂', mapX(10), mapZ(23));
  art.fillText('沉碑园', mapX(43), mapZ(15));
  art.fillText('营地', mapX(58), mapZ(61.5));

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
      const x = mapX(hero.x), y = mapZ(hero.y);
      ctx.beginPath(); ctx.arc(x, y, 10, 0, 2 * Math.PI); ctx.fillStyle = '#2d251b'; ctx.fill();
      ctx.beginPath(); ctx.arc(x, y, 6, 0, 2 * Math.PI); ctx.fillStyle = '#f2c984'; ctx.fill();
      previousX = hero.x;
      previousZ = hero.y;
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}
