(() => {
  const data = globalThis.HeyunSideview;
  const assetPath = '../assets/art/ch/sideview/heyun/spear/';
  const directions = ['left', 'right'];
  const [width, height] = data.cell;
  const byId = id => document.getElementById(id);
  const ctx = Object.fromEntries(directions.map(side => [side, byId(side).getContext('2d')]));
  const navigation = byId('clips');
  const slider = byId('frame');
  const play = byId('play');
  const counter = byId('counter');
  const speed = byId('speed');
  const stage = byId('stage');
  const error = byId('error');
  const images = new Map();
  let clip;
  let atlases;
  let frame = 0;
  let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let startTime;

  function loadImage(file) {
    if (!images.has(file)) {
      const image = new Image();
      const loaded = new Promise((resolve, reject) => {
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error(file));
      });
      image.src = assetPath + file;
      images.set(file, loaded);
    }
    return images.get(file);
  }

  function drawStage(side) {
    const context = ctx[side];
    const [originX, originY] = data.origin[side];
    const [dx, dy] = clip.root[side][frame];
    context.clearRect(0, 0, width, height);
    context.strokeStyle = '#698b794d';
    context.beginPath();
    context.moveTo(0, originY);
    context.lineTo(width, originY);
    context.stroke();
    context.fillStyle = '#09151682';
    context.beginPath();
    context.ellipse(originX + dx, originY + 3, 29 + dy * .13, 5.5 + dy * .022, 0, 0, Math.PI * 2);
    context.fill();
    if (atlases) {
      context.drawImage(atlases[side], (frame % data.columns) * width,
        Math.floor(frame / data.columns) * height, width, height, 0, 0, width, height);
    }
  }

  function showFrame(value) {
    frame = (value + clip.frames) % clip.frames;
    slider.value = frame;
    const label = `F${String(frame).padStart(2, '0')}`;
    counter.value = `${label} / ${String(clip.frames - 1).padStart(2, '0')}`;
    slider.setAttribute('aria-valuetext', `${label}，${(frame / data.fps).toFixed(3)} 秒`);
    for (const side of directions) drawStage(side);
  }

  function setPlaying(value) {
    playing = value;
    startTime = undefined;
    play.textContent = playing ? '暂停' : '播放';
  }

  async function select(action) {
    clip = action;
    atlases = undefined;
    startTime = undefined;
    error.hidden = true;
    for (const button of navigation.children) {
      button.setAttribute('aria-pressed', button.value === clip.id);
    }
    byId('name').textContent = clip.name;
    byId('description').textContent = clip.description;
    byId('events').textContent = `${clip.frames} 帧 · ${(clip.frames / data.fps).toFixed(2)} 秒 · 生效帧 ${clip.hits.map(hit => `F${hit}`).join(' / ')}`;
    slider.max = clip.frames - 1;
    byId('hits').replaceChildren(...clip.hits.map(hit => {
      const tick = document.createElement('span');
      tick.style.left = `${100 * hit / (clip.frames - 1)}%`;
      tick.title = `F${hit} 生效`;
      return tick;
    }));
    for (const side of directions) {
      byId(`download-${side}`).href = assetPath + clip.atlases[side];
    }
    showFrame(0);
    try {
      const loaded = await Promise.all(directions.map(async side => [side, await loadImage(action.atlases[side])]));
      if (action !== clip) return;
      atlases = Object.fromEntries(loaded);
      showFrame(frame);
    } catch (failure) {
      if (action !== clip) return;
      error.textContent = `无法加载图集 ${failure.message}`;
      error.hidden = false;
    }
  }

  for (const action of data.clips) {
    const button = document.createElement('button');
    const tag = document.createElement('small');
    button.type = 'button';
    button.value = action.id;
    tag.textContent = action.type;
    button.append(tag, action.name);
    button.addEventListener('click', () => select(action));
    navigation.append(button);
  }

  const directionButtons = document.querySelectorAll('button[data-mode]');
  for (const button of directionButtons) {
    button.addEventListener('click', () => {
      stage.dataset.mode = button.dataset.mode;
      for (const option of directionButtons) {
        option.setAttribute('aria-pressed', option === button);
      }
    });
  }

  function step(delta) {
    setPlaying(false);
    showFrame(frame + delta);
  }
  byId('previous').addEventListener('click', () => step(-1));
  byId('next').addEventListener('click', () => step(1));
  play.addEventListener('click', () => setPlaying(!playing));
  slider.addEventListener('input', () => {
    setPlaying(false);
    showFrame(Number(slider.value));
  });
  speed.addEventListener('change', () => { startTime = undefined; });

  function tick(now) {
    if (playing && atlases) {
      const framesPerMs = data.fps * Number(speed.value) / 1000;
      startTime ??= now - frame / framesPerMs;
      const nextFrame = Math.floor((now - startTime) * framesPerMs) % clip.frames;
      if (nextFrame !== frame) showFrame(nextFrame);
    }
    requestAnimationFrame(tick);
  }

  setPlaying(playing);
  select(data.clips[0]);
  requestAnimationFrame(tick);
})();
