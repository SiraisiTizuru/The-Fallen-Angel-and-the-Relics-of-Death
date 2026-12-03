'use strict';

function createAdventureInput({
  canvas, joystick, hero, heroMesh, heroHeight, map, mapWidth, mapHeight,
  getCamera, isPerspective, cameraSettings, clickEnemy,
}) {
  const movementCodes = new Set(['keyw', 'keya', 'keys', 'keyd', 'arrowup', 'arrowleft', 'arrowdown', 'arrowright']);
  const movementKeys = new Set();
  function getMovementKey(e) {
    const key = (e.code || e.key || '').toLowerCase();
    const code = key.length === 1 ? 'key' + key : key;
    return movementCodes.has(code) ? code : null;
  }
  addEventListener('keydown', e => {
    const key = getMovementKey(e);
    if (!key || e.ctrlKey || e.altKey || e.metaKey ||
        e.target?.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
    movementKeys.add(key);
    e.preventDefault();
  });
  addEventListener('keyup', e => movementKeys.delete(getMovementKey(e)));
  const mouseFacing = { active: false, x: 0, y: 0 };
  const heroScreenPosition = new THREE.Vector3();
  const mouseAim = new THREE.Vector2();
  function trackMouseFacing(e) {
    mouseFacing.active = e.pointerType === 'mouse';
    if (!mouseFacing.active) return;
    mouseFacing.x = e.clientX;
    mouseFacing.y = e.clientY;
  }
  addEventListener('pointermove', trackMouseFacing);
  addEventListener('pointerdown', trackMouseFacing);
  addEventListener('pointerout', e => {
    if (e.pointerType === 'mouse' && !e.relatedTarget) {
      mouseFacing.active = false;
      groundPress = null;
    }
  });
  addEventListener('blur', () => {
    mouseFacing.active = false;
    movementKeys.clear();
    stopClickWalk();
  });
  function readMouseAim(camera) {
    const rect = canvas.getBoundingClientRect();
    camera.updateMatrixWorld();
    heroMesh.updateMatrixWorld();
    heroMesh.localToWorld(heroScreenPosition.set(0, heroHeight / 2, 0)).project(camera);
    const dx = mouseFacing.x - (rect.left + (heroScreenPosition.x + 1) * rect.width / 2);
    const dy = mouseFacing.y - (rect.top + (1 - heroScreenPosition.y) * rect.height / 2);
    if (!Number.isFinite(dx) || !Number.isFinite(dy) || Math.hypot(dx, dy) < 12) return false;
    mouseAim.set(dx, dy);
    return true;
  }

  const clickWalk = { target: null, path: [], groundOrder: false };
  let groundPress = null;
  const dragUpdateInterval = 140;
  const dragThreshold = 4;
  const groundRay = new THREE.Raycaster();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const groundPointer = new THREE.Vector2();
  const groundHit = new THREE.Vector3();

  function clearClickPath() {
    if (clickWalk.path.length) hero.vx = hero.vy = 0;
    clickWalk.target = null;
    clickWalk.path = [];
    clickWalk.groundOrder = false;
  }

  function stopClickWalk() {
    groundPress = null;
    clearClickPath();
  }

  function pointAt(clientX, clientY, camera = getCamera()) {
    const rect = canvas.getBoundingClientRect();
    const x = (clientX - rect.left) / rect.width, y = (clientY - rect.top) / rect.height;
    if (!(x >= 0 && x <= 1 && y >= 0 && y <= 1)) return null;
    groundPointer.set(x * 2 - 1, 1 - y * 2);
    camera.updateMatrixWorld();
    groundRay.setFromCamera(groundPointer, camera);
    return groundRay.ray.intersectPlane(groundPlane, groundHit) ? { x: groundHit.x, z: groundHit.z } : null;
  }

  function walkTo(point, groundOrder = false) {
    const target = { x: point.x, z: point.z };
    if (!map) {
      target.x = Math.max(0.5, Math.min(mapWidth - 0.5, target.x));
      target.z = Math.max(0.5, Math.min(mapHeight - 0.5, target.z));
    }
    if (!groundOrder && !clickWalk.groundOrder && clickWalk.target &&
        Math.hypot(target.x - clickWalk.target.x, target.z - clickWalk.target.z) < 0.65) return;
    clickWalk.target = target;
    const path = map ? map.findPath(hero.x, hero.y, target.x, target.z) : [target];
    if (!path.length) hero.vx = hero.vy = 0;
    clickWalk.path = path;
    clickWalk.groundOrder = groundOrder;
  }

  function updateClickDrag(now) {
    if (!groundPress?.pending || now < groundPress.nextUpdate) return;
    const { x, y, target } = groundPress.pending;
    groundPress.pending = null;
    if (Math.hypot(x - groundPress.x, y - groundPress.y) < dragThreshold) return;
    groundPress.x = x;
    groundPress.y = y;
    groundPress.nextUpdate = now + dragUpdateInterval;
    walkTo(target, true);
  }

  canvas.addEventListener('pointerdown', e => {
    if (e.button === 0 && clickEnemy(e)) return;
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const target = pointAt(e.clientX, e.clientY);
    if (!target) {
      stopClickWalk();
      return;
    }
    groundPress = {
      id: e.pointerId, x: e.clientX, y: e.clientY, pending: null,
      nextUpdate: performance.now() + dragUpdateInterval,
    };
    walkTo(target, true);
  });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerId !== groundPress?.id || !(e.buttons & 1)) return;
    const target = pointAt(e.clientX, e.clientY);
    if (target) groundPress.pending = { x: e.clientX, y: e.clientY, target };
  });
  addEventListener('pointerup', e => {
    if (e.button !== 0 || e.pointerId !== groundPress?.id) return;
    groundPress.nextUpdate = 0;
    updateClickDrag(performance.now());
    groundPress = null;
  });
  addEventListener('pointercancel', e => {
    if (e.pointerId === groundPress?.id) stopClickWalk();
  });

  const jo = { x: 0, y: 0, on: false, id: null };
  const isTouch = matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && !matchMedia('(pointer: fine)').matches);
  if (isTouch) joystick.style.display = 'block';
  function joyMove(t) {
    const r = joystick.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = t.clientX - cx, dy = t.clientY - cy; const L2 = Math.hypot(dx, dy) || 1, m = Math.min(L2, 44);
    dx = dx / L2 * m; dy = dy / L2 * m; jo.x = dx / 44; jo.y = dy / 44;
    joystick.querySelector('.k').style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
  }
  joystick.addEventListener('touchstart', e => { jo.on = true; jo.id = e.changedTouches[0].identifier; joyMove(e.changedTouches[0]); e.preventDefault(); }, { passive: false });
  joystick.addEventListener('touchmove', e => { if (!jo.on) return; const t = [...e.changedTouches].find(x => x.identifier === jo.id); if (t) { joyMove(t); e.preventDefault(); } }, { passive: false });
  function stopJoystick() { jo.on = false; jo.x = jo.y = 0; joystick.querySelector('.k').style.transform = ''; }
  joystick.addEventListener('touchend', stopJoystick);
  joystick.addEventListener('touchcancel', stopJoystick);

  // 透视视角下，鼠标右键或触屏拖动可以调整镜头。
  let drag = null, lx = 0, ly = 0;
  canvas.addEventListener('pointerdown', function (e) {
    if (!isPerspective() || (e.pointerType === 'mouse' && e.button !== 2)) return;
    drag = e.pointerId;
    lx = e.clientX; ly = e.clientY;
  });
  canvas.addEventListener('contextmenu', e => { if (isPerspective()) e.preventDefault(); });
  function endDrag(e) { if (e.pointerId === drag) drag = null; }
  addEventListener('pointerup', endDrag);
  addEventListener('pointercancel', endDrag);
  addEventListener('blur', () => { drag = null; });
  addEventListener('pointermove', function (e) {
    if (e.pointerId !== drag || !isPerspective()) return;
    cameraSettings.yaw -= (e.clientX - lx) * 0.005; cameraSettings.pitch -= (e.clientY - ly) * 0.005;
    cameraSettings.pitch = Math.max(-1.2, Math.min(0.6, cameraSettings.pitch)); lx = e.clientX; ly = e.clientY;
  });

  return {
    movementKeys, mouseFacing, mouseAim, readMouseAim, joystickState: jo, isTouch,
    clickWalk, pointAt, walkTo, clearClickPath, stopClickWalk, updateClickDrag,
  };
}
