function mountTentHomes(world, map) {
  'use strict';
  const { homes } = world.ashWorld;
  const panel = document.createElement('section');
  panel.className = 'home-tools';
  panel.setAttribute('aria-label', '帐篷布置');
  panel.hidden = true;
  panel.innerHTML = '<div class="home-tools-bar"><strong></strong><button type="button" class="home-edit">布置帐篷</button><button type="button" class="home-leave">出帐篷 <kbd>E</kbd></button></div>' +
    '<div class="home-editor" hidden><div class="home-catalog"></div><div class="home-edit-actions"><span role="status"></span><button type="button" class="home-remove" disabled>收起</button></div></div>';
  document.body.append(panel);
  const editButton = panel.querySelector('.home-edit');
  const editor = panel.querySelector('.home-editor');
  const tray = panel.querySelector('.home-catalog');
  const status = panel.querySelector('[role=status]');
  const removeButton = panel.querySelector('.home-remove');
  let room = null, kind = null, selected = null, returnPoint = null;
  const buttons = new Map();
  function selection(next, piece = null) {
    kind = next;
    selected = piece;
    for (const [key, button] of buttons) button.setAttribute('aria-pressed', String(key === kind));
    removeButton.disabled = selected === null;
    status.textContent = selected !== null ? '点地板移动，或收起这件家具' :
      kind ? '点帐篷地板放置' + homes.catalog[kind].name : '点家具移动，或从上方选一件';
  }
  for (const [key, f] of Object.entries(homes.catalog)) {
    const button = document.createElement('button');
    button.type = 'button';
    const icon = new Image();
    icon.src = AshCrossingArt[key];
    icon.alt = '';
    button.append(icon, document.createTextNode(f.name));
    button.onclick = () => selection(kind === key ? null : key);
    tray.append(button);
    buttons.set(key, button);
  }
  function edit(open) {
    editor.hidden = !open;
    editButton.textContent = open ? '完成布置' : '布置帐篷';
    editButton.setAttribute('aria-expanded', String(open));
    selection(null);
    world.stopWalking();
  }
  editButton.onclick = () => edit(editor.hidden);
  function enter(tent) {
    returnPoint = { x: world.hero.x, z: world.hero.y };
    room = homes.roomFor(tent);
    map.setTent(room.interior, homes.obstacles(room));
    world.stopWalking();
    world.transitionTo(room.interior.x - 0.55, room.interior.z + room.interior.depth / 2 - 0.65);
    panel.querySelector('strong').textContent = tent.name;
    panel.hidden = false;
    document.body.classList.add('in-tent');
    edit(false);
  }
  function leave() {
    if (!room) return;
    const door = returnPoint;
    edit(false);
    map.setTent(null);
    room = null;
    world.transitionTo(door.x, door.z);
    returnPoint = null;
    panel.hidden = true;
    document.body.classList.remove('in-tent');
    world.canvas.focus({ preventScroll: true });
  }
  panel.querySelector('.home-leave').onclick = leave;
  function save(items) {
    if (homes.commit(room, items)) return true;
    status.textContent = '浏览器未能保存，请重试。';
    return false;
  }
  removeButton.onclick = () => {
    if (selected !== null && save(room.items.filter((_, index) => index !== selected))) selection(null);
  };
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  world.canvas.addEventListener('pointerdown', e => {
    if (!room || editor.hidden || !e.isPrimary || e.button !== 0) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!kind && selected === null) {
      const rect = world.canvas.getBoundingClientRect();
      mouse.set((e.clientX - rect.left) / rect.width * 2 - 1, 1 - (e.clientY - rect.top) / rect.height * 2);
      ray.setFromCamera(mouse, world.getCamera());
      const hit = ray.intersectObjects(room.pieces, false)[0];
      if (hit) selection(null, hit.object.userData.piece);
      return;
    }
    const at = world.pointAt(e.clientX, e.clientY);
    if (!at) return;
    const tent = room.interior, type = kind ?? room.items[selected].kind, f = homes.catalog[type];
    const x = Math.round((at.x - tent.x) * 20) / 20, z = Math.round((at.z - tent.z) * 20) / 20;
    if (Math.abs(x) + f.radius > tent.width / 2 || Math.abs(z) + f.radius > tent.depth / 2) {
      status.textContent = '请选择帐篷地板上的位置'; return;
    }
    const spawnZ = tent.depth / 2 - 0.65;
    const blocked = Math.hypot(x + 0.55, z - spawnZ) < f.radius + 0.55 ||
      Math.hypot(tent.x + x - world.hero.x, tent.z + z - world.hero.y) < f.radius + 0.36 ||
      room.items.some((p, i) => i !== selected && Math.hypot(p.x - x, p.z - z) < homes.catalog[p.kind].radius + f.radius);
    if (blocked) { status.textContent = '这里需要留出空间，请换个位置'; return; }
    const items = room.items.slice();
    if (selected !== null) items[selected] = { kind: type, x, z };
    else items.push({ kind: type, x, z });
    if (save(items)) { selection(null); status.textContent = '已摆放' + f.name + '，布置已保存'; }
  }, true);
  return { enter, leaveAction: { label: '出帐篷', run: leave }, get editing() { return !!room && !editor.hidden; } };
}
