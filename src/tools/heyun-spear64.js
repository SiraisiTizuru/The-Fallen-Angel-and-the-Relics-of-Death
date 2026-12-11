(() => {
  'use strict';

  const data = globalThis.HeyunSpear64;
  const prefix = '../assets/art/ch/topdown/heyun/spear64/';
  const get = id => document.getElementById(id);
  const canvas = get('spear-arena');
  const ctx = canvas.getContext('2d');
  const directionInput = get('direction');
  const frameInput = get('frame');
  const toggle = get('toggle');
  const error = get('error');
  const panel = get('keys');
  const [width, height] = data.cell;
  const [pivotX, pivotY] = data.origin;
  const centerX = canvas.width / 2;
  const groundY = 262;
  const zoom = 1.64;
  const wrap = index => (index + data.directionCount) % data.directionCount;
  const radians = index => index * (2 * Math.PI) / data.directionCount;
  const atlasCache = new Map();

  let clip = data.clips[0];
  let direction = 16;
  let aim = direction;
  let frame = 0;
  let playing = false;
  let anchorTime;
  let atlas;
  let loadRevision = 0;

  function atlasName() {
    return clip.pages[Math.floor(direction / data.directionsPerPage)];
  }

  function loadAtlas(name) {
    if (atlasCache.has(name)) {
      const cached = atlasCache.get(name);
      atlasCache.delete(name);
      atlasCache.set(name, cached);
      return cached;
    }
    const promise = new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error(name));
      image.src = prefix + name;
    });
    atlasCache.set(name, promise);
    if (atlasCache.size > 4) atlasCache.delete(atlasCache.keys().next().value);
    return promise;
  }

  function drawArena() {
    const angle = radians(direction);
    const [advance, lift] = clip.root[frame];
    const drift = advance * zoom * data.scalePixelsPerUnit;
    const shadowX = centerX + Math.sin(angle) * drift;
    const shadowY = groundY + Math.cos(angle) * data.depthScale * drift;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (const radius of [55, 108, 170, 233]) {
      ctx.strokeStyle = '#8aa79b38';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(centerX, groundY, radius, radius * data.depthScale, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let index = 0; index < data.directionCount; index++) {
      const angle = radians(index);
      const ux = Math.sin(angle);
      const uy = Math.cos(angle) * data.depthScale;
      const prominent = index % 8 === 0;
      ctx.strokeStyle = index === direction ? '#c9f5d9' : prominent ? '#78998b8f' : '#78998b55';
      ctx.lineWidth = index === direction ? 2.4 : 1;
      ctx.beginPath();
      ctx.moveTo(centerX + ux * (prominent ? 216 : 226), groundY + uy * (prominent ? 216 : 226));
      ctx.lineTo(centerX + ux * 237, groundY + uy * 237);
      ctx.stroke();
    }

    const flash = clip.hits.includes(frame);
    ctx.strokeStyle = flash ? '#f2c585de' : '#a7e6c687';
    ctx.fillStyle = flash ? '#f2c585' : '#b9e8cb';
    const dx = Math.sin(angle);
    const dy = Math.cos(angle) * data.depthScale;
    ctx.beginPath();
    ctx.moveTo(shadowX + dx * 29, shadowY + dy * 29);
    ctx.lineTo(centerX + dx * 210, groundY + dy * 210);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(centerX + dx * 210, groundY + dy * 210, 3.5, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0814139c';
    ctx.beginPath();
    ctx.ellipse(shadowX, shadowY + 1, 26 - lift * .08, 7 - lift * .035, 0, 0, Math.PI * 2);
    ctx.fill();
    if (atlas) {
      const offset = (direction % data.directionsPerPage) * clip.frames + frame;
      const x = (offset % data.columns) * width;
      const y = Math.floor(offset / data.columns) * height;
      ctx.drawImage(atlas, x, y, width, height, centerX - pivotX * zoom, groundY - pivotY * zoom,
        width * zoom, height * zoom);
    }
  }

  function showFrame(value) {
    frame = Math.max(0, Math.min(clip.frames - 1, value));
    frameInput.value = frame;
    const label = `F${String(frame).padStart(2, '0')}`;
    frameInput.setAttribute('aria-valuetext', `${label}，${(frame / data.fps).toFixed(3)} 秒`);
    get('counter').value = `${label} / ${String(clip.frames - 1).padStart(2, '0')}`;
    drawArena();
  }

  async function refreshAtlas() {
    const name = atlasName();
    const revision = ++loadRevision;
    const sameSheet = atlas?.src.endsWith(name);
    if (!sameSheet) {
      atlas = undefined;
      error.hidden = true;
    }
    get('atlas-link').href = prefix + name;
    showFrame(frame);
    try {
      const loaded = await loadAtlas(name);
      if (revision !== loadRevision) return;
      atlas = loaded;
      showFrame(frame);
    } catch (failure) {
      atlasCache.delete(name);
      if (revision !== loadRevision) return;
      error.textContent = `无法加载动作图集 ${failure.message}`;
      error.hidden = false;
      setPlaying(false);
    }
  }

  function updateBearing() {
    directionInput.value = aim;
    const label = aim === direction ? '方向' : '出枪方向';
    const current = `${String(direction).padStart(2, '0')} / 63 · ${Number((direction * data.angleStepDegrees).toFixed(3))}°`;
    get('bearing').value = `${label} ${current}`;
    directionInput.setAttribute('aria-valuetext', `方向 ${aim}，${(aim * data.angleStepDegrees).toFixed(3)} 度`);
  }

  function setAim(index) {
    aim = wrap(index);
    if (!playing && direction !== aim) {
      direction = aim;
      refreshAtlas();
    }
    updateBearing();
  }

  function setPlaying(value) {
    playing = value;
    anchorTime = undefined;
    toggle.textContent = value ? '暂停' : '播放';
  }

  function showAction(action, autoplay) {
    clip = action;
    frame = 0;
    direction = aim;
    updateBearing();
    get('action-name').textContent = action.name;
    get('action-description').textContent = action.description;
    for (const button of panel.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', button.value === clip.id);
    }
    frameInput.max = clip.frames - 1;
    get('hits').replaceChildren(...clip.hits.map(hit => {
      const tick = document.createElement('span');
      tick.style.left = `${100 * hit / (clip.frames - 1)}%`;
      tick.title = `F${hit} 生效`;
      return tick;
    }));
    setPlaying(autoplay);
    refreshAtlas();
  }

  const actionsByCode = new Map(data.clips.map(action => [`Key${action.key}`, action]));
  for (const letter of 'QWEASDZX') {
    const action = actionsByCode.get(`Key${letter}`);
    const button = document.createElement('button');
    const cap = document.createElement('kbd');
    button.type = 'button';
    button.value = action.id;
    button.dataset.basic = action.type.startsWith('普攻');
    button.setAttribute('aria-keyshortcuts', letter);
    cap.textContent = letter;
    button.append(cap, action.name);
    button.addEventListener('click', () => showAction(action, true));
    panel.append(button);
  }

  function pointAt(event) {
    const bounds = canvas.getBoundingClientRect();
    const scale = Math.min(bounds.width / canvas.width, bounds.height / canvas.height);
    if (!scale) return;
    const x = (event.clientX - bounds.left - bounds.width / 2) / scale + canvas.width / 2;
    const y = (event.clientY - bounds.top - bounds.height / 2) / scale + canvas.height / 2;
    const dx = x - centerX;
    const dy = (y - groundY) / data.depthScale;
    if (Math.hypot(dx, dy) < 18) return;
    setAim(Math.round(Math.atan2(dx, dy) * data.directionCount / (2 * Math.PI)));
  }

  canvas.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse') pointAt(event);
  });
  canvas.addEventListener('pointerdown', pointAt);
  directionInput.addEventListener('input', () => setAim(Number(directionInput.value)));

  addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented ||
        event.target?.closest?.('input:not([type="range"]):not([type="checkbox"]), textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
    const action = actionsByCode.get(event.code);
    if (action) {
      event.preventDefault();
      if (!event.repeat) showAction(action, true);
      return;
    }
    const turn = {ArrowLeft: -1, ArrowRight: 1, ArrowUp: 8, ArrowDown: -8}[event.code];
    if (turn && !event.target?.closest?.('input')) {
      event.preventDefault();
      setAim(aim + turn);
    }
  });

  toggle.addEventListener('click', () => {
    setPlaying(!playing);
    if (playing && frame === clip.frames - 1) showFrame(0);
  });
  get('previous').addEventListener('click', () => { setPlaying(false); showFrame(frame - 1); });
  get('next').addEventListener('click', () => { setPlaying(false); showFrame(frame + 1); });
  frameInput.addEventListener('input', () => { setPlaying(false); showFrame(Number(frameInput.value)); });

  function tick(now) {
    if (playing && atlas) {
      anchorTime ??= now - frame * 1000 / data.fps;
      const next = Math.floor((now - anchorTime) * data.fps / 1000);
      if (next >= clip.frames && !get('repeat').checked) {
        setPlaying(false);
        if (aim !== direction) {
          frame = 0;
          setAim(aim);
        } else {
          showFrame(clip.frames - 1);
        }
      } else {
        const slot = next % clip.frames;
        if (slot !== frame) showFrame(slot);
      }
    }
    requestAnimationFrame(tick);
  }

  showAction(clip, false);
  requestAnimationFrame(tick);
})();
