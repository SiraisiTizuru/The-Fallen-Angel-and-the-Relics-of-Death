'use strict';

function createAdventureInput({
  canvas, hero, heroMesh, heroHeight, map, mapWidth, mapHeight,
  getCamera, isPerspective, cameraSettings, clickEnemy,
}) {
  let forwardHeld = false;
  function isForwardKey(e) {
    return e.code ? e.code === 'KeyW' : e.key?.toLowerCase() === 'w';
  }
  addEventListener('keydown', e => {
    if (!isForwardKey(e) || e.ctrlKey || e.altKey || e.metaKey ||
        e.target?.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
    forwardHeld = true;
    e.preventDefault();
  });
  addEventListener('keyup', e => {
    if (isForwardKey(e)) forwardHeld = false;
  });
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
    forwardHeld = false;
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
  const touchMove = new THREE.Vector2();
  const joystick = document.getElementById('adventure-move');
  let joystickPointer = null;
  let joystickBounds;

  if (joystick) {
    const thumb = joystick.firstElementChild;
    function moveJoystick(event) {
      if (event.pointerId !== joystickPointer) return;
      const dx = event.clientX - joystickBounds.x;
      const dy = event.clientY - joystickBounds.y;
      const distance = Math.hypot(dx, dy);
      const magnitude = Math.min(1, distance / joystickBounds.radius);
      const scale = distance ? magnitude / distance : 0;
      const x = dx * scale, y = dy * scale;
      thumb.style.transform = `translate(${x * joystickBounds.radius}px, ${y * joystickBounds.radius}px)`;
      touchMove.set(x, y).multiplyScalar(magnitude > 0.14 ? (magnitude - 0.14) / (0.86 * magnitude) : 0);
    }
    function releaseJoystick(event) {
      if (event?.pointerId !== undefined && event.pointerId !== joystickPointer) return;
      const previous = joystickPointer;
      joystickPointer = null;
      touchMove.set(0, 0);
      thumb.style.transform = '';
      if (previous !== null && joystick.hasPointerCapture(previous)) joystick.releasePointerCapture(previous);
    }
    joystick.addEventListener('pointerdown', event => {
      if (event.pointerType === 'mouse' || joystickPointer !== null) return;
      const rect = joystick.getBoundingClientRect();
      joystickBounds = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, radius: rect.width * 0.32 };
      joystickPointer = event.pointerId;
      joystick.setPointerCapture(joystickPointer);
      moveJoystick(event);
    });
    joystick.addEventListener('pointermove', moveJoystick);
    joystick.addEventListener('pointerup', releaseJoystick);
    joystick.addEventListener('pointercancel', releaseJoystick);
    joystick.addEventListener('lostpointercapture', releaseJoystick);
    addEventListener('blur', releaseJoystick);
    addEventListener('resize', releaseJoystick);
    document.addEventListener('visibilitychange', () => { if (document.hidden) releaseJoystick(); });
  }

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
    if (e.button !== 0 || !e.isPrimary || clickEnemy(e)) return;
    const mouse = e.pointerType === 'mouse';
    if (!mouse && isPerspective()) return;
    const target = pointAt(e.clientX, e.clientY);
    if (!target) {
      stopClickWalk();
      return;
    }
    groundPress = mouse ? {
      id: e.pointerId, x: e.clientX, y: e.clientY, pending: null,
      nextUpdate: performance.now() + dragUpdateInterval,
    } : null;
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
    get forwardHeld() { return forwardHeld; },
    touchMove, mouseFacing, mouseAim, readMouseAim,
    clickWalk, pointAt, walkTo, clearClickPath, stopClickWalk, updateClickDrag,
  };
}
