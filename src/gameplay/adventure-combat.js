function mountAdventureCombat(world, map) {
  'use strict';

  const { layout } = map;
  const { hero, scene, canvas } = world;
  const { relics, fragmentsToUnlock } = AdventureContent;
  const progress = AdventureProgress.load();
  const well = layout.id === 'well-depths';
  const dungeon = !!layout.floor;
  const maxEmber = 6;
  const root = new THREE.Group();
  scene.add(root);
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const shapeColor = { danger: 0xef6745, normal: 0xffdc93, reach: 0xa9ede9 };
  const enemyTypes = {
    stalker: { hp: 24, speed: 2.9, color: 0xdbc096, cone: 0.78, range: 1.85, windup: 0.56, damage: 9 },
    slinger: { hp: 24, speed: 2.25, color: 0x99b3b5, width: 0.52, range: 7.5, windup: 0.79, damage: 13 },
    charger: { hp: 43, speed: 2.55, color: 0xc97b57, width: 0.84, range: 6.4, windup: 0.85, damage: 18, charge: true },
    guard: { hp: 50, speed: 2.05, color: 0x99aa8d, cone: 0.78, range: 2.25, windup: 0.76, damage: 15, shield: true },
    elite: { hp: 70, speed: 2.25, color: 0xbf7b9c, cone: 0.92, range: 2.45, windup: 0.7, damage: 17 },
    keeper: { hp: 124, speed: 2.15, color: 0xbd8f65, cone: 0.95, range: 2.7, windup: 0.72, damage: 20 },
  };
  const encounterData = well
    ? [{ id: 'well', x: 11, z: 9, roster: map.memory.roster }]
    : layout.encounterAnchors;
  const camp = well ? layout.spawn : { x: 61, z: 53.8 };
  const point = () => ({ x: hero.x, z: hero.y });
  const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  let packs, target, aim = null, lastFacing = { x: 0, z: -1 };
  let ember, salves, cooldown, attack, ended, notice, noticeTime, gameOver, readStory;
  const drops = [], effects = [];
  const dialog = document.getElementById('adventure-relics');
  const choices = document.getElementById('adventure-relic-choices');
  const objective = document.getElementById('combat-objective');
  const message = document.getElementById('combat-message');
  const resources = document.getElementById('combat-resources');
  const interactButton = document.getElementById('combat-interact');
  const healButton = document.getElementById('combat-heal');
  const skillButton = document.getElementById('combat-skill');
  const bossBar = document.getElementById('combat-boss');
  const bossMeter = bossBar.querySelector('meter');

  function tell(text) {
    notice = text;
    noticeTime = 4.8;
  }
  function persist() {
    if (!AdventureProgress.save(progress)) tell('本次进度已记录。浏览器无法保存，下次打开可能需要重来。');
  }
  function direction(from, to, fallback = lastFacing) {
    const length = distance(from, to);
    return length < 0.04 ? fallback : { x: (to.x - from.x) / length, z: (to.z - from.z) / length };
  }
  function place(pack, x, z) {
    const aim = well ? { x, z } : { x: pack.x + x, z: pack.z + z };
    return map.canWalkSegment(pack, aim) ? aim : map.move(pack.x, pack.z, aim.x - pack.x, aim.z - pack.z);
  }
  function dispose(object) {
    object.parent?.remove(object);
    object.traverse(child => {
      child.geometry?.dispose();
      child.material?.dispose();
    });
  }

  function spawnEnemy(pack, name, home) {
    const type = enemyTypes[name];
    const boss = name === 'keeper';
    const tall = boss || name === 'elite' || name === 'guard';
    const height = boss ? 2.9 : tall ? 2.35 : 1.72;
    const figure = new THREE.Group();
    const body = new THREE.Mesh(new THREE.IcosahedronGeometry(tall ? 0.53 : 0.39, 0),
      new THREE.MeshStandardMaterial({ color: type.color, roughness: 0.78, emissive: 0x341e16, emissiveIntensity: 0.27 }));
    body.position.y = height * 0.43;
    body.scale.set(1.18, height * 0.74, 0.73);
    const mask = new THREE.Mesh(new THREE.OctahedronGeometry(tall ? 0.28 : 0.21),
      new THREE.MeshStandardMaterial({ color: 0xe0d4b8, roughness: 0.55, emissive: 0x3e291c }));
    mask.position.set(0, height * 0.75, -0.1);
    const halo = new THREE.Mesh(new THREE.RingGeometry(tall ? 0.52 : 0.38, tall ? 0.6 : 0.45, 22),
      new THREE.MeshBasicMaterial({ color: boss ? 0xeaac61 : type.color, transparent: true, opacity: 0.5, side: THREE.DoubleSide }));
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.035;
    figure.add(body, mask, halo);
    if (type.shield) {
      const shield = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.88, 0.18), new THREE.MeshStandardMaterial({ color: 0x69857a }));
      shield.position.set(0, height * 0.4, -0.47);
      figure.add(shield);
    }
    const wait = 0.32 + (pack.enemies.length % 4) * 0.24;
    const enemy = { ...home, home, pack, name, type, hp: type.hp, wait, face: { x: 0, z: 1 }, figure, body, mask, halo, windup: null, flashes: 0, turns: 0 };
    body.userData.combatEnemy = mask.userData.combatEnemy = enemy;
    figure.position.set(home.x, 0, home.z);
    root.add(figure);
    pack.enemies.push(enemy);
  }
  const liveEnemies = () => packs.flatMap(pack => pack.enemies).filter(enemy => enemy.hp > 0);

  function indicator(origin, facing, shape, color, opacity) {
    const outline = new THREE.Shape();
    if (shape.radius) {
      outline.absarc(0, 0, shape.radius, 0, Math.PI * 2, false);
    } else if (shape.width) {
      outline.moveTo(0, -shape.width);
      outline.lineTo(shape.range, -shape.width);
      outline.lineTo(shape.range, shape.width);
      outline.lineTo(0, shape.width);
      outline.closePath();
    } else {
      outline.moveTo(0, 0);
      for (let i = 0; i <= 20; i++) {
        const angle = -shape.cone + 2 * shape.cone * i / 20;
        outline.lineTo(Math.cos(angle) * shape.range, Math.sin(angle) * shape.range);
      }
      outline.closePath();
    }
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(outline), new THREE.MeshBasicMaterial({
      color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    }));
    mesh.rotation.order = 'YXZ';
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.y = -Math.atan2(facing.z, facing.x);
    mesh.position.set(origin.x, 0.065, origin.z);
    root.add(mesh);
    return mesh;
  }
  function contains(origin, facing, shape, victim) {
    const dx = victim.x - origin.x, dz = victim.z - origin.z;
    const along = dx * facing.x + dz * facing.z;
    if (shape.radius) return Math.hypot(dx, dz) <= shape.radius;
    if (shape.width) return along >= 0 && along <= shape.range && Math.abs(dx * facing.z - dz * facing.x) <= shape.width;
    return Math.hypot(dx, dz) <= shape.range && Math.atan2(Math.abs(dx * facing.z - dz * facing.x), along) <= shape.cone;
  }
  function flash(origin, facing, shape, color) {
    effects.push({ mesh: indicator(origin, facing, shape, color, 0.72), time: 0.23, origin: { x: origin.x, z: origin.z } });
  }

  function addDrop(at, kind, id) {
    const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.32),
      new THREE.MeshBasicMaterial({ color: 0xb3e4d4, toneMapped: false }));
    mesh.position.set(at.x, 0.52, at.z);
    root.add(mesh);
    drops.push({ ...at, kind, id, mesh });
  }
  function finishPack(pack, at) {
    pack.done = true;
    if (pack.id === 'well') {
      ended = true;
      addDrop(at, 'fragment', map.memory.relic);
      tell('回声消散了。拾取碎片，沿绳梯返回寒井村。');
    } else {
      tell(pack.name + '已清理。');
    }
  }
  function defeat(enemy) {
    if (enemy.windup) dispose(enemy.windup.mesh);
    dispose(enemy.figure);
    if (target === enemy) target = null;
    if (enemy.pack.enemies.every(foe => foe.hp <= 0)) finishPack(enemy.pack, enemy);
  }
  function strike(skill, chosen) {
    if (gameOver || cooldown > 0 || dialog.open) return;
    if (skill && ember < 2) {
      tell('余火不足。普攻击中敌人可回复余火。');
      return;
    }
    const origin = point();
    const ranged = skill && progress.equipped === 'reach';
    const shape = ranged ? { width: 0.72, range: 6.5 } : skill ? { cone: 1.42, range: 3.55 } : { cone: 0.78, range: 2.3 };
    const nearest = liveEnemies().filter(enemy => distance(origin, enemy) <= (skill ? shape.range : 2.4)
      && map.canWalkSegment(origin, enemy)).sort((a, b) => distance(origin, a) - distance(origin, b))[0];
    const facing = direction(origin, chosen ?? (skill && aim ? aim : nearest) ?? aim ?? origin);
    lastFacing = facing;
    target = null;
    world.stopWalking();
    if (skill) ember -= 2;
    cooldown = skill ? 0.66 : 0.43;
    attack = { ...shape, facing, skill, ranged, refund: skill && progress.equipped === 'gather', time: skill ? 0.17 : 0.11 };
  }
  function resolveAttack() {
    const origin = point();
    const { facing, skill, ranged } = attack;
    flash(origin, facing, attack, ranged ? shapeColor.reach : shapeColor.normal);
    let hits = 0;
    for (const enemy of liveEnemies()) {
      if (!contains(origin, facing, attack, enemy) || !map.canWalkSegment(origin, enemy)) continue;
      const approach = direction(enemy, origin);
      const guarded = enemy.type.shield && approach.x * enemy.face.x + approach.z * enemy.face.z > 0.5;
      enemy.hp = Math.max(0, enemy.hp - (guarded ? 5 : skill ? 30 : 15));
      enemy.flashes = 0.15;
      hits++;
      if (!enemy.hp) defeat(enemy);
    }
    if (!skill && hits) ember = Math.min(maxEmber, ember + 1);
    if (attack.refund && hits >= 3) {
      ember = Math.min(maxEmber, ember + 2);
      tell('余烬扣环返还了 2 点余火。');
    }
    attack = null;
  }

  function inLantern(player, target) {
    return !dungeon || (distance(player, target) < map.lightRange && map.canWalkSegment(player, target));
  }
  function moveEnemy(enemy, dx, dz) {
    const position = map.move(enemy.x, enemy.z, dx, dz);
    if (!dungeon || distance(enemy.pack, position) <= enemy.pack.leash) Object.assign(enemy, position);
  }
  function updateEnemy(enemy, dt, player) {
    const { pack, type } = enemy;
    const d = distance(enemy, player);
    const engaged = distance(pack, player) < (pack.leash ?? 11);
    const lit = inLantern(player, enemy);
    const visible = engaged && (dungeon ? lit : map.canWalkSegment(enemy, player));
    enemy.figure.visible = lit;
    enemy.flashes = Math.max(0, enemy.flashes - dt);
    enemy.wait = Math.max(0, enemy.wait - dt);
    const pending = enemy.windup;
    if (pending) {
      pending.mesh.visible = lit;
      pending.time -= dt;
      pending.mesh.material.opacity = 0.27 + 0.29 * (1 - pending.time / pending.duration);
      if (pending.time <= 0) {
        dispose(pending.mesh);
        enemy.windup = null;
        flash(enemy, pending.facing, pending.shape, shapeColor.danger);
        if (contains(enemy, pending.facing, pending.shape, player) && map.canWalkSegment(enemy, player)) {
          hero.hp = Math.max(0, hero.hp - type.damage);
          if (!hero.hp) {
            gameOver = true;
            target = null;
            world.stopWalking();
            tell('鹤允倒下了。起身后会回到本区起点。');
          }
        }
        if (type.charge) {
          moveEnemy(enemy, pending.facing.x * 3.5, pending.facing.z * 3.5);
        }
        enemy.wait = type.width ? 1.37 : 1.08;
      }
    } else {
      const range = enemy.name === 'keeper' && enemy.turns % 2 === 1 ? 3.25 : type.range;
      if (visible && d <= range && enemy.wait === 0) {
        enemy.face = direction(enemy, player, enemy.face);
        const shape = enemy.name === 'keeper' && enemy.turns++ % 2 === 1 ? { radius: range } : type;
        const windup = shape.radius ? 0.97 : type.windup;
        enemy.windup = { facing: enemy.face, shape, time: windup, duration: windup,
          mesh: indicator(enemy, enemy.face, shape, shapeColor.danger, 0.27) };
      } else if ((engaged && d > (type.width ? type.range * 0.83 : type.range * 0.77))
          || (!engaged && distance(enemy, enemy.home) > 0.08)) {
        const destination = engaged ? player : enemy.home;
        enemy.face = direction(enemy, destination, enemy.face);
        let dx = enemy.face.x, dz = enemy.face.z;
        if (engaged) {
          for (const other of pack.enemies) {
            const gap = distance(enemy, other);
            if (other === enemy || other.hp <= 0 || gap < 0.001 || gap >= 0.83) continue;
            dx += (enemy.x - other.x) / gap * 0.68;
            dz += (enemy.z - other.z) / gap * 0.68;
          }
        }
        moveEnemy(enemy, dx * type.speed * dt, dz * type.speed * dt);
      }
    }
    enemy.figure.position.set(enemy.x, 0, enemy.z);
    enemy.figure.rotation.y = Math.atan2(-enemy.face.x, -enemy.face.z);
    enemy.body.material.emissiveIntensity = enemy.flashes ? 2 : enemy.windup ? 0.85 : 0.24;
    enemy.halo.material.opacity = target === enemy ? 1 : 0.45;
  }

  function reset(spawn = layout.spawn) {
    for (const child of [...root.children]) dispose(child);
    drops.length = effects.length = 0;
    packs = encounterData.map(entry => ({ ...entry, started: false, done: false, enemies: [] }));
    for (const pickup of layout.relicPickups ?? []) {
      if (!progress.owned.includes(pickup.id)) addDrop(pickup, 'relic', pickup.id);
    }
    target = attack = null;
    ember = 4;
    salves = 1;
    cooldown = 0;
    ended = gameOver = readStory = false;
    world.stopWalking();
    hero.x = spawn.x;
    hero.y = spawn.z;
    hero.hp = hero.maxHp;
    tell(dungeon ? layout.title : well ? map.memory.challenge :
      '守营人说，两个渡工进礼拜堂送货后失踪了。沿火把去找他们。');
  }
  function collect(drop) {
    dispose(drop.mesh);
    drops.splice(drops.indexOf(drop), 1);
    const { id } = drop;
    if (drop.kind === 'fragment') progress.fragments[id] = Math.min(fragmentsToUnlock, progress.fragments[id] + 1);
    const unlock = !progress.owned.includes(id) && (drop.kind === 'relic' || progress.fragments[id] >= fragmentsToUnlock);
    if (unlock) {
      progress.owned.push(id);
      tell('拾取了「' + relics[id].name + '」。打开圣器面板换装。');
    } else {
      tell('拾取了「' + relics[id].name + '」的记忆碎片。进度 ' + progress.fragments[id] + ' / ' + fragmentsToUnlock + '。');
    }
    persist();
  }
  function heal() {
    if (!gameOver && !dialog.open && salves > 0 && hero.hp < hero.maxHp) {
      salves--;
      hero.hp = Math.min(hero.maxHp, hero.hp + 44);
      tell('使用药剂，恢复生命。');
    }
  }
  function nearbyAction(player) {
    if (gameOver) return { label: '起身', run: reset };
    const near = spot => spot && distance(player, spot) <= spot.radius && map.canWalkSegment(player, spot);
    const drop = drops.filter(item => distance(player, item) <= 2.1 && map.canWalkSegment(player, item))
      .sort((a, b) => distance(player, a) - distance(player, b))[0];
    if (drop) {
      const label = '拾取' + relics[drop.id].name + (drop.kind === 'fragment' ? '的碎片' : '');
      return { label, run: () => collect(drop) };
    }
    if (dungeon) {
      if (near(layout.entrance)) return { label: layout.entrance.name, run: () => location.assign(layout.backUrl) };
      if (near(layout.exit)) return { label: layout.exit.name, run: () => location.assign(layout.nextUrl) };
      const story = layout.storySpot;
      if (near(story)) return { label: story.label, run() { readStory = true; tell(story.text); noticeTime = 12; } };
      return null;
    }
    if (near(layout.exit)) {
      return well
        ? { label: '离开井下', run: () => location.assign('index.html') }
        : { label: '进入地牢第 1 层', run: () => location.assign('index.html?floor=1') };
    }
    if (well) return null;
    if (distance(player, camp) <= 4.5 && !liveEnemies().some(enemy => distance(player, enemy) < 7)) {
      if (hero.hp < hero.maxHp || salves < 1 || ember < 4) {
        return { label: '补给', run() { hero.hp = hero.maxHp; salves = 1; ember = maxEmber; tell('营地补给已恢复。'); } };
      }
      if (packs.some(pack => pack.done)) return { label: '重整出发', run: reset };
    }
    return null;
  }
  function interact() {
    if (dialog.open) return;
    const action = nearbyAction(point());
    if (!action) return;
    target = null;
    world.stopWalking();
    action.run();
  }
  function renderRelics() {
    choices.replaceChildren();
    for (const id of [null, ...Object.keys(relics)]) {
      const button = document.createElement('button');
      const title = document.createElement('strong');
      const detail = document.createElement('span');
      const owned = id === null || progress.owned.includes(id);
      title.textContent = (id === null ? '默认横扫' : relics[id].name) + (progress.equipped === id ? '（已装备）' : '');
      detail.textContent = id === null ? '横扫近身扇形区域。' : relics[id].effect;
      if (!owned) detail.textContent += ' 尚未取得。记忆碎片 ' + progress.fragments[id] + ' / ' + fragmentsToUnlock + '。';
      button.disabled = !owned;
      button.type = 'button';
      button.setAttribute('aria-pressed', String(progress.equipped === id));
      button.append(title, detail);
      button.addEventListener('click', () => {
        progress.equipped = id;
        tell(id === null ? '已恢复默认横扫。' : '已装备「' + relics[id].name + '」。');
        persist();
        dialog.close();
      });
      choices.append(button);
    }
  }
  function showRelics() {
    if (gameOver || dialog.open) return;
    target = null;
    world.stopWalking();
    renderRelics();
    dialog.showModal();
  }

  function clickEnemy(event) {
    if (dialog.open || gameOver) return true;
    if (event.button !== 0) return false;
    const rect = canvas.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
    const camera = world.getCamera();
    camera.updateMatrixWorld();
    ray.setFromCamera(pointer, camera);
    root.updateMatrixWorld(true);
    const enemies = liveEnemies().filter(enemy => enemy.figure.visible);
    const hit = ray.intersectObjects(enemies.flatMap(enemy => [enemy.body, enemy.mask]))[0];
    const ground = world.pointAt(event.clientX, event.clientY);
    target = hit?.object.userData.combatEnemy ?? (ground && enemies.find(enemy => distance(ground, enemy) <= 0.65));
    if (target) world.stopWalking();
    return !!target;
  }
  canvas.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse') aim = world.pointAt(event.clientX, event.clientY);
  });
  canvas.addEventListener('pointerleave', () => { aim = null; });
  document.getElementById('combat-basic').addEventListener('click', () => strike(false, target));
  skillButton.addEventListener('click', () => strike(true, target));
  healButton.addEventListener('click', heal);
  interactButton.addEventListener('click', interact);
  document.getElementById('combat-open-relics').addEventListener('click', showRelics);
  addEventListener('keydown', event => {
    if (event.repeat || event.ctrlKey || event.altKey || event.metaKey || dialog.open) return;
    if (event.target?.closest?.('input, textarea, select, [contenteditable]')) return;
    const action = { KeyJ: () => strike(false, target), KeyQ: () => strike(true, target), KeyR: heal, KeyE: interact, KeyI: showRelics }[event.code];
    if (action) {
      event.preventDefault();
      action();
    }
  });

  function update(dt, seconds) {
    if (dialog.open) return;
    const player = point();
    cooldown = Math.max(0, cooldown - dt);
    noticeTime = Math.max(0, noticeTime - dt);
    if (!gameOver) {
      if (attack && (attack.time -= dt) <= 0) resolveAttack();
      for (const pack of packs) {
        const wakeRange = pack.wakeRange ?? 9.3;
        if (!pack.started && distance(player, pack) < wakeRange && map.canWalkSegment(player, pack)) {
          pack.started = true;
          for (const [name, x, z] of pack.roster) spawnEnemy(pack, name, place(pack, x, z));
        }
      }
      if (target) {
        if (distance(player, target) <= 2.22 && map.canWalkSegment(player, target)) {
          world.stopWalking();
          strike(false, target);
        } else {
          world.walkTo(target);
        }
      }
      for (const enemy of liveEnemies()) {
        if (gameOver) break;
        updateEnemy(enemy, dt, player);
      }
    }
    for (let i = effects.length - 1; i >= 0; i--) {
      const effect = effects[i];
      effect.mesh.visible = inLantern(player, effect.origin);
      effect.time -= dt;
      effect.mesh.material.opacity = Math.max(0, effect.time / 0.32);
      if (effect.time <= 0) {
        dispose(effect.mesh);
        effects.splice(i, 1);
      }
    }
    for (const drop of drops) {
      drop.mesh.rotation.y = seconds * 2;
      drop.mesh.position.y = 0.54 + Math.sin(seconds * 4) * 0.12;
    }
    const boss = liveEnemies().find(enemy => enemy.name === 'keeper' && distance(player, enemy) < 12);
    bossBar.hidden = !boss || gameOver;
    if (boss) {
      bossMeter.max = boss.type.hp;
      bossMeter.value = boss.hp;
    }
    let nextObjective = '循火把去断钟礼拜堂，从最里面的门下到地牢';
    if (dungeon) nextObjective = layout.exit ? '寻找下行楼梯' : readStory ? '已找到竹阳 · DEMO 结束' : '循封印找到竹阳';
    else if (well) nextObjective = ended ? '拾取碎片，返回绳梯' : '重演记忆 · ' + map.memory.name;
    if (gameOver) nextObjective = '在起点重新出发';
    if (objective.textContent !== nextObjective) objective.textContent = nextObjective;
    const nextMessage = noticeTime ? notice : '';
    if (message.textContent !== nextMessage) message.textContent = nextMessage;
    const nextResources = '余火 ' + ember + ' / ' + maxEmber + ' · 药剂 ' + salves;
    if (resources.textContent !== nextResources) resources.textContent = nextResources;
    const skillLabel = progress.equipped === 'reach' ? '远斩 ' : '横扫 ';
    if (skillButton.firstChild.textContent !== skillLabel) skillButton.firstChild.textContent = skillLabel;
    skillButton.disabled = gameOver || ember < 2;
    healButton.disabled = gameOver || !salves || hero.hp === hero.maxHp;
    const action = nearbyAction(player);
    interactButton.hidden = !action;
    if (action && interactButton.firstChild.textContent !== action.label) interactButton.firstChild.textContent = action.label;
  }

  reset(world.initialSpawn);
  return {
    update, clickEnemy,
    cancelTarget() { target = null; },
    get movementLocked() { return gameOver || dialog.open; },
  };
}
