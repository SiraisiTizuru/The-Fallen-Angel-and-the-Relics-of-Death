function mountHollowWellVillage(query) {
  'use strict';

  const village = window.HollowWellVillage;
  const { layout } = village;
  const keys = new Set();
  const moveCodes = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight']);
  const plan = document.getElementById('adventure-map');
  const overviewButton = document.getElementById('village-overview');
  const locationLabel = document.getElementById('village-location');
  const hint = document.getElementById('village-hint');
  const inspect = document.getElementById('village-inspect');
  const memoryDialog = document.getElementById('village-memories');
  const memoryHint = document.getElementById('village-memory-hint');
  const memoryChoices = document.getElementById('village-memory-choices');
  const { memories, relics } = AdventureContent;
  const progress = AdventureProgress.load();
  const chart = document.getElementById('village-chart');
  const ctx = chart.getContext('2d');
  const tilt = Math.PI / 6;
  const player = { ...layout.spawn, hp: 100, maxHp: 100 };
  if (query.get('at') === 'well') {
    Object.assign(player, { x: layout.well.x + 3.3, z: layout.well.z + 1.8 });
  }
  const pointer = { id: null, x: 0, y: 0 };
  let overview = false, zoom = 1, ready = false;

  const base = document.createElement('canvas');
  base.width = chart.width;
  base.height = chart.height;
  const art = base.getContext('2d');
  const scale = 3.43;
  const mapX = x => 63 + (x - layout.bounds.minX) * scale;
  const mapZ = z => 61 + (z - layout.bounds.minZ) * scale;
  document.getElementById('village-population').textContent = `${layout.houses.length} 栋民居 · 约 ${layout.population} 人`;

  function mark(x, z, r, fill, stroke) {
    art.beginPath();
    art.arc(mapX(x), mapZ(z), r * scale, 0, Math.PI * 2);
    art.fillStyle = fill;
    art.fill();
    if (stroke) { art.strokeStyle = stroke; art.stroke(); }
  }

  function drawBase() {
    art.fillStyle = '#202a25';
    art.fillRect(0, 0, base.width, base.height);
    art.strokeStyle = '#34423a';
    art.lineWidth = 1;
    for (let x = 0; x < base.width; x += 34) {
      art.beginPath(); art.moveTo(x, 0); art.lineTo(x, base.height); art.stroke();
    }
    for (let z = 0; z < base.height; z += 34) {
      art.beginPath(); art.moveTo(0, z); art.lineTo(base.width, z); art.stroke();
    }
    const { bounds, square, well, bridge } = layout;
    art.strokeStyle = '#74684d';
    art.lineWidth = 2;
    art.setLineDash([7, 8]);
    art.strokeRect(mapX(bounds.minX), mapZ(bounds.minZ), (bounds.maxX - bounds.minX) * scale, (bounds.maxZ - bounds.minZ) * scale);
    art.setLineDash([]);
    mark(square.x, square.z, square.radius, '#4f4c3c', '#71684c');
    mark(well.x, well.z, 5.9, '#494b3d', '#75674d');
    for (const site of [...layout.fields, layout.cemetery, ...layout.courts]) {
      art.fillStyle = site === layout.cemetery ? '#6c70606b' : '#7e69484e';
      art.fillRect(mapX(site.x - site.width / 2), mapZ(site.z - site.depth / 2), site.width * scale, site.depth * scale);
    }
    art.beginPath();
    layout.river.forEach(([x, z], i) => i ? art.lineTo(mapX(x), mapZ(z)) : art.moveTo(mapX(x), mapZ(z)));
    art.strokeStyle = '#3a5551'; art.lineWidth = layout.riverWidth * scale * 2; art.stroke();
    art.lineJoin = art.lineCap = 'round';
    village.routes.forEach(({ points, width }, i) => {
      art.beginPath();
      points.forEach(([x, z], j) => j ? art.lineTo(mapX(x), mapZ(z)) : art.moveTo(mapX(x), mapZ(z)));
      art.strokeStyle = i === 0 ? '#9e7d50' : i < 5 ? '#806b4a' : '#4e4c38';
      art.lineWidth = width * scale * 2;
      art.stroke();
      if (i >= 5) return;
      art.setLineDash([8, 9]);
      art.strokeStyle = i === 1 ? '#d7b47d' : '#ac9164';
      art.lineWidth = 2;
      art.stroke();
      art.setLineDash([]);
    });
    const shapes = [...layout.houses.map(h => ({ ...h, fill: '#7e8574', line: '#aaa68d', ridge: true })),
      ...layout.facilities.map(f => ({ ...f, fill: '#bd9360', line: '#ddba85', ridge: false })),
      ...layout.walls.map(w => ({ ...w, fill: '#5c6155', line: '#919482' })),
      ...layout.stalls.map(s => ({ ...s, fill: '#966052', line: '#bb9c70' })), { ...bridge, fill: '#a69b80', line: '#c8baa0' }];
    for (const shape of shapes) {
      const w = shape.width * scale, d = shape.depth * scale;
      const x = -w / 2, z = -d / 2;
      art.save();
      art.translate(mapX(shape.x), mapZ(shape.z));
      art.rotate(-(shape.turn || 0));
      art.fillStyle = shape.fill; art.fillRect(x, z, w, d);
      art.strokeStyle = shape.line; art.lineWidth = 1.05; art.strokeRect(x, z, w, d);
      if (shape.ridge) {
        art.fillStyle = '#555d50'; art.fillRect(x + w / 2, z + 1, w / 2 - 1, d - 2);
        art.beginPath(); art.moveTo(x + w / 2, z); art.lineTo(x + w / 2, z + d); art.stroke();
      }
      art.restore();
    }
    layout.trees.forEach(t => mark(t.x, t.z, t.size * 0.23, '#405749', '#6e8166'));
    for (const water of [well, layout.streetWell]) {
      mark(water.x, water.z, water.radius * 1.28, '#c59a69', '#efd5a5');
      mark(water.x, water.z, water.radius * 0.55, '#201d18', '#594a38');
    }
    art.font = '600 19px Microsoft YaHei, system-ui, sans-serif';
    art.textAlign = 'center';
    for (const label of layout.labels) {
      art.lineWidth = 4.5; art.strokeStyle = '#202a23'; art.strokeText(label.name, mapX(label.x), mapZ(label.z));
      art.fillStyle = '#fae8c1'; art.fillText(label.name, mapX(label.x), mapZ(label.z));
    }
    art.textAlign = 'right';
    art.font = '600 19px Microsoft YaHei, system-ui, sans-serif';
    art.fillStyle = '#d1b084'; art.fillText('↑ 北', base.width - 71, 40);
    art.strokeStyle = '#d2b489'; art.lineWidth = 2;
    art.beginPath(); art.moveTo(63, 671); art.lineTo(63 + 30 * scale, 671); art.moveTo(63, 665); art.lineTo(63, 677); art.moveTo(63 + 30 * scale, 665); art.lineTo(63 + 30 * scale, 677); art.stroke();
    art.textAlign = 'left'; art.fillText('30 世界单位', 63, 700);
  }
  drawBase();

  function drawPlan() {
    ctx.drawImage(base, 0, 0);
    for (const [id, memory] of Object.entries(memories)) {
      const court = layout.courts.find(site => site.id === memory.court);
      ctx.beginPath();
      ctx.arc(mapX(court.x), mapZ(court.z), 6, 0, Math.PI * 2);
      ctx.fillStyle = progress.relics.discovered.includes(id) ? '#88c9b7' : '#e5aa72';
      ctx.fill();
      ctx.strokeStyle = '#202621';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(mapX(player.x), mapZ(player.z), 10, 0, Math.PI * 2);
    ctx.fillStyle = '#2d271c'; ctx.fill();
    ctx.beginPath(); ctx.arc(mapX(player.x), mapZ(player.z), 6, 0, Math.PI * 2);
    ctx.fillStyle = '#f8d698'; ctx.fill();
  }

  const joystick = document.getElementById('joy');
  function releasePointer() {
    pointer.id = null; pointer.x = pointer.y = 0;
    joystick.firstElementChild.style.transform = '';
  }
  function drag(event) {
    if (event.pointerId !== pointer.id) return;
    const r = joystick.getBoundingClientRect();
    const x = event.clientX - r.x - r.width / 2, y = event.clientY - r.y - r.height / 2;
    const length = Math.max(34, Math.hypot(x, y));
    pointer.x = x / length; pointer.y = y / length;
    joystick.firstElementChild.style.transform = `translate(${pointer.x * 31}px, ${pointer.y * 31}px)`;
  }
  joystick.addEventListener('pointerdown', event => {
    if (pointer.id !== null) return;
    pointer.id = event.pointerId;
    joystick.setPointerCapture(pointer.id);
    drag(event);
  });
  joystick.addEventListener('pointermove', drag);
  joystick.addEventListener('lostpointercapture', releasePointer);

  function onMapChange(show) {
    document.body.classList.toggle('plan-open', show);
    keys.clear(); releasePointer();
    if (show) drawPlan();
    else if (!ready) start();
  }
  function toggleOverview() {
    overview = !overview;
    overviewButton.setAttribute('aria-pressed', String(overview));
    if (!plan.hidden) hud.setMap(false);
  }
  function nearCourt() {
    return layout.courts.find(court => Math.hypot(court.x - player.x, court.z - player.z) <= 5.8);
  }
  function openMemories() {
    keys.clear();
    releasePointer();
    memoryChoices.replaceChildren();
    memoryHint.textContent = progress.relics.discovered.length
      ? '选择一段记忆再下井。井下的敌人和战利品会随记忆改变。'
      : '链条碰到井壁，远处才传回一声回响。先到小院调查，井下才会有记忆可重演。';
    for (const [id, memory] of Object.entries(memories)) {
      const card = document.createElement('button');
      const title = document.createElement('strong');
      const detail = document.createElement('span');
      const found = progress.relics.discovered.includes(id);
      const court = layout.courts.find(site => site.id === memory.court);
      title.textContent = memory.name;
      detail.textContent = found ? memory.challenge + ' 奖励「' + relics[memory.relic].name + '」的碎片。'
        : '先调查' + court.name + '。';
      card.disabled = !found;
      card.type = 'button';
      card.append(title, detail);
      card.addEventListener('click', () => location.assign('index.html?well=' + id));
      memoryChoices.append(card);
    }
    memoryDialog.showModal();
  }
  function inspectNearby() {
    if (!plan.hidden || memoryDialog.open) return;
    if (village.nearWell(player.x, player.z)) {
      openMemories();
      return;
    }
    const court = nearCourt();
    if (!court) return;
    const [id, memory] = Object.entries(memories).find(([, entry]) => entry.court === court.id);
    if (progress.relics.discovered.includes(id)) {
      hint.textContent = memory.clue + ' 可到林边老井重演。';
      return;
    }
    progress.relics.discovered.push(id);
    if (!AdventureProgress.save(progress)) {
      progress.relics.discovered.pop();
      hint.textContent = memory.clue + ' 浏览器暂时无法保存这段记忆。';
      return;
    }
    hint.textContent = memory.clue + ' 可到林边老井重演。';
  }
  overviewButton.addEventListener('click', toggleOverview);
  inspect.addEventListener('click', inspectNearby);
  addEventListener('keydown', event => {
    if (event.ctrlKey || event.altKey || event.metaKey || memoryDialog.open) return;
    if (moveCodes.has(event.code) && plan.hidden) { event.preventDefault(); keys.add(event.code); }
    if (event.repeat) return;
    if (event.code === 'KeyV') toggleOverview();
    if (event.code === 'KeyE') inspectNearby();
  });
  addEventListener('keyup', event => keys.delete(event.code));
  addEventListener('blur', () => { keys.clear(); releasePointer(); });
  const canvas = document.getElementById('cv');
  canvas.addEventListener('wheel', event => {
    if (!plan.hidden || overview) return;
    event.preventDefault();
    zoom = Math.max(0.72, Math.min(1.4, zoom * Math.exp(-event.deltaY * 0.001)));
  }, { passive: false });

  let currentArea;
  function updateHint() {
    const { x, z } = player;
    const atWell = village.nearWell(x, z);
    const court = nearCourt();
    inspect.hidden = !atWell && !court;
    const action = atWell ? '查看老井' : '调查小院';
    if (inspect.firstChild.textContent !== action) inspect.firstChild.textContent = action;
    const nearby = layout.points.filter(p => Math.hypot(p.x - x, p.z - z) <= p.radius).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
    const area = atWell ? '林边老井' : court?.name || nearby?.name || (z > 150 ? '西南桥头' : '村中街巷');
    if (currentArea === area) return;
    currentArea = area;
    locationLabel.textContent = area;
    hint.textContent = atWell ? '风从井口向上吹，悬链微微晃动。' : nearby?.description || (z > 150 ? '过西南旧石桥，沿灯光走上主街。' : '沿主街找集市。东侧磨坊靠河，教堂立在北坡。');
  }

  function start() {
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); }
    catch {
      const message = document.getElementById('log');
      message.textContent = '当前浏览器无法打开 3D 场景，可以用地图按钮查看平面图。';
      return;
    }
    ready = true;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x202b29);
    const ambient = new THREE.HemisphereLight(0xa8b9cb, 0x544634, 1.13);
    scene.add(ambient);
    const moon = new THREE.DirectionalLight(0xdae6f3, 1.6);
    moon.castShadow = true;
    moon.shadow.mapSize.setScalar(window.innerWidth < 720 ? 1024 : 2048);
    Object.assign(moon.shadow.camera, { top: 40, bottom: -40, left: -40, right: 40, near: 1, far: 145 });
    moon.shadow.normalBias = 0.028;
    moon.shadow.bias = -0.00035;
    scene.add(moon, moon.target);
    const volume = village.create(THREE, scene);

    const loader = new THREE.TextureLoader(), still = new Map(), walk = new Map();
    const directions = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'];
    for (const dir of directions) {
      still.set(dir, loadHeyunSprite('idle/dir_' + dir, loader));
      walk.set(dir, Array.from({ length: HEYUN_WALK_FRAMES }, (_, i) => loadHeyunSprite('walk/dir_' + dir + '_0' + (i + 1), loader)));
    }
    const height = 2.47, geom = new THREE.PlaneGeometry(height * 0.62, height);
    geom.translate(0, height / 2, 0);
    const heroMat = new THREE.MeshBasicMaterial({ map: still.get('N'), color: 0xd7d9d5, transparent: true, alphaTest: 0.3, toneMapped: false });
    const hero = new THREE.Mesh(geom, heroMat);
    scene.add(hero);
    const contact = new THREE.Mesh(new THREE.CircleGeometry(0.42, 16), new THREE.MeshBasicMaterial({ color: 0x131711, transparent: true, opacity: 0.34, depthWrite: false }));
    contact.rotation.x = -Math.PI / 2;
    contact.scale.set(1, 0.66, 1);
    scene.add(contact);

    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 10, 200);
    const heading = new THREE.Vector3(Math.cos(tilt) * Math.SQRT1_2, Math.sin(tilt), Math.cos(tilt) * Math.SQRT1_2);
    const focus = new THREE.Vector3(player.x, 1.18, player.z), goal = new THREE.Vector3();
    let half = 14.7, sizeX = 1, sizeY = 1, previous = null, phase = 0, direction = 'N';
    function resize() { sizeX = canvas.clientWidth; sizeY = Math.max(canvas.clientHeight, 1); renderer.setSize(sizeX, sizeY, false); }
    resize(); window.addEventListener('resize', resize);
    function frame(time) {
      const dt = Math.min(0.055, Math.max(0, (time - (previous ?? time)) / 1000));
      previous = time;
      if (!plan.hidden || memoryDialog.open) { requestAnimationFrame(frame); return; }
      const right = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft'));
      const back = Number(keys.has('KeyS') || keys.has('ArrowDown')) - Number(keys.has('KeyW') || keys.has('ArrowUp'));
      const mx = pointer.id !== null ? pointer.x : right, my = pointer.id !== null ? pointer.y : back;
      const length = Math.max(1, Math.hypot(mx, my));
      const speed = 9.2 * dt / length;
      const position = village.move(player.x, player.z, (mx + my) * speed * Math.SQRT1_2, (my - mx) * speed * Math.SQRT1_2);
      const stride = Math.hypot(position.x - player.x, position.z - player.z);
      if (mx || my) direction = directions[(Math.round(Math.atan2(mx, my) / (Math.PI / 4)) + 8) % 8];
      Object.assign(player, position);
      phase = stride > 0.003 ? (phase + stride * 3.14) % HEYUN_WALK_FRAMES : 0;
      const animated = walk.get(direction)[Math.floor(phase)];
      const idle = still.get(direction);
      const texture = stride > 0.003 && animated.image ? animated : idle.image ? idle : heroMat.map;
      hero.visible = Boolean(texture.image);
      heroMat.map = texture;
      const floor = village.heightAt(player.x, player.z);
      hero.position.set(player.x, floor + 0.015, player.z);
      contact.position.set(player.x, floor + 0.024, player.z);
      const aspect = sizeX / sizeY;
      const want = overview ? Math.max(116, 185 / aspect) : Math.max(14.7, 8.8 / aspect) / zoom;
      const slide = 1 - Math.exp(-dt * 8);
      half += (want - half) * slide;
      focus.lerp(overview ? goal.set(172, 1.0, 88) : goal.set(player.x, floor + 1.18, player.z), slide);
      camera.left = -half * aspect;
      camera.right = half * aspect;
      camera.top = half;
      camera.bottom = -half;
      camera.position.copy(focus).addScaledVector(heading, overview ? 380 : 89);
      camera.far = overview ? 850 : 230;
      camera.lookAt(focus);
      camera.updateProjectionMatrix();
      hero.quaternion.copy(camera.quaternion);
      moon.position.set(player.x - 21, 55, player.z - 25);
      moon.target.position.set(player.x, floor, player.z);
      renderer.shadowMap.enabled = !overview;
      volume.update(dt, camera, overview ? layout.square.x : player.x, overview ? layout.square.z : player.z, time / 1000, overview);
      updateHint();
      renderer.render(scene, camera);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  const hud = mountAdventureHud({ hero: player }, onMapChange);
  if (matchMedia('(pointer: coarse)').matches) document.getElementById('tipTxt').textContent = '拖动左下角摇杆移动';
  if (query.get('view') === 'plan') hud.setMap(true);
  else start();
}
