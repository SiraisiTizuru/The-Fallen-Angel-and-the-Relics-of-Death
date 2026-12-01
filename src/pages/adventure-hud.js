function mountAdventureHud(world) {
  'use strict';

  const { hero } = world;
  const map = document.getElementById('adventure-map');
  const mapButton = document.getElementById('adventure-map-button');
  const viewButton = document.getElementById('adventure-view');
  const viewLabel = document.getElementById('adventure-view-label');
  const life = document.getElementById('adventure-life');
  const lifeValue = document.getElementById('adventure-life-value');
  const inCamp = document.body.dataset.map === 'empty';

  function setMap(open) {
    map.hidden = !open;
    mapButton.setAttribute('aria-expanded', String(open));
  }

  function updateView() {
    const perspective = world.mode === 'persp';
    const label = perspective ? '透视' : '俯视';
    viewButton.setAttribute('aria-pressed', String(perspective));
    viewButton.setAttribute('aria-label', '切换视角，当前为' + label);
    viewLabel.textContent = label;
  }

  mapButton.addEventListener('click', () => setMap(map.hidden));
  viewButton.addEventListener('click', () => {
    world.setMode(world.mode === 'persp' ? 'hd2d' : 'persp');
    updateView();
  });
  addEventListener('keydown', event => {
    if (event.repeat || event.ctrlKey || event.altKey || event.metaKey ||
        event.target?.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
    const key = event.key.toLowerCase();
    if (key === 'm') mapButton.click();
    else if (key === 'c') viewButton.click();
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

    return () => {
      ctx.drawImage(base, 0, 0);
      ctx.fillStyle = '#f2c984';
      ctx.beginPath();
      ctx.arc(margin + hero.x / gridX * width, margin + hero.y / gridZ * height, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3b2818';
      ctx.stroke();
    };
  }

  const drawCamp = inCamp ? makeCampMap(document.getElementById('adventure-map-chart')) : null;
  let previousHp, previousMax, previousX, previousZ;
  function update() {
    if (hero.hp !== previousHp || hero.maxHp !== previousMax) {
      previousHp = hero.hp;
      previousMax = hero.maxHp;
      life.max = hero.maxHp;
      life.value = hero.hp;
      lifeValue.textContent = hero.hp + ' / ' + hero.maxHp;
    }
    if (drawCamp && !map.hidden && (hero.x !== previousX || hero.y !== previousZ)) {
      drawCamp();
      previousX = hero.x;
      previousZ = hero.y;
    }
    requestAnimationFrame(update);
  }

  updateView();
  update();
}
