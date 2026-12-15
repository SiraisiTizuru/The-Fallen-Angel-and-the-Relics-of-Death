// HUD 只读投影：UI 用到的 hero 字段统一在这里取，字段缺失或不是数字立刻抛错，
// 不再让 undefined 悄悄流进 DOM / canvas 变成静默空白。
function toHudModel(hero) {
  const model = {};
  for (const field of ['hp', 'maxHp', 'x', 'y']) {
    const value = hero?.[field];
    if (!Number.isFinite(value)) {
      throw new TypeError('HUD 读取 hero.' + field + ' 失败：期望有限数字，实际为 ' + String(value));
    }
    model[field] = value;
  }
  return model;
}

function mountAdventureHud(world, onMapChange) {
  'use strict';

  const { hero } = world;
  const map = document.getElementById('adventure-map');
  const mapButton = document.getElementById('adventure-map-button');
  const life = document.getElementById('adventure-life');
  const lifeValue = document.getElementById('adventure-life-value');
  const inCamp = document.body.dataset.map === 'empty';

  function setMap(open) {
    map.hidden = !open;
    mapButton.setAttribute('aria-expanded', String(open));
    onMapChange?.(open);
  }

  mapButton.addEventListener('click', () => setMap(map.hidden));
  addEventListener('keydown', event => {
    if (event.repeat || event.ctrlKey || event.altKey || event.metaKey || document.querySelector('dialog[open]') ||
        event.target?.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
    const key = event.key.toLowerCase();
    if (key === 'm') mapButton.click();
    else if (key === 'escape' && !map.hidden) setMap(false);
  });

  function makeCampMap(chart) {
    const base = document.createElement('canvas');
    base.width = chart.width;
    base.height = chart.height;
    const art = base.getContext('2d');
    const ctx = chart.getContext('2d');
    const margin = 14;
    const width = chart.width - margin * 2;
    const height = chart.height - margin * 2;
    const gridX = world.MW, gridZ = world.MH;

    art.fillStyle = '#24241d';
    art.fillRect(0, 0, chart.width, chart.height);
    art.strokeStyle = '#494134';
    art.lineWidth = 1;
    art.beginPath();
    for (let u = 12; u < gridX; u += 12) {
      const x = margin + u / gridX * width;
      art.moveTo(x, margin);
      art.lineTo(x, margin + height);
    }
    for (let v = 12; v < gridZ; v += 12) {
      const z = margin + v / gridZ * height;
      art.moveTo(margin, z);
      art.lineTo(margin + width, z);
    }
    art.stroke();
    art.strokeStyle = '#837355';
    art.strokeRect(margin, margin, width, height);

    return ({ x, y }) => {
      ctx.drawImage(base, 0, 0);
      ctx.fillStyle = '#f2c984';
      ctx.beginPath();
      ctx.arc(margin + x / gridX * width, margin + y / gridZ * height, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3b2818';
      ctx.stroke();
    };
  }

  const drawCamp = inCamp ? makeCampMap(document.getElementById('adventure-map-chart')) : null;
  let previousHp, previousMax, previousX, previousZ;
  function update() {
    const model = toHudModel(hero);
    if (model.hp !== previousHp || model.maxHp !== previousMax) {
      previousHp = model.hp;
      previousMax = model.maxHp;
      life.max = model.maxHp;
      life.value = model.hp;
      lifeValue.textContent = model.hp + ' / ' + model.maxHp;
    }
    if (drawCamp && !map.hidden && (model.x !== previousX || model.y !== previousZ)) {
      drawCamp(model);
      previousX = model.x;
      previousZ = model.y;
    }
    requestAnimationFrame(update);
  }

  update();
  return { setMap };
}
