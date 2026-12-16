'use strict';

async function mountAdventureCombat(world, map, loadScripts) {
  const { layout } = map;
  const { hero, scene, canvas } = world;
  const { relics, fragmentsToUnlock, items, healingPotion, starterWeapon } = AdventureContent;
  const { distance, dot, offset, along, direction, segmentDistance, overlaps, trace } = CombatGeometry;
  const progress = AdventureProgress.load();
  const { inventory, flags, relics: relicState } = progress;
  const query = new URLSearchParams(location.search);
  const floor = layout.floor ?? 0;
  const well = layout.id === 'well-depths';
  const practice = !!floor && query.get('practice') === '1';
  const touchControls = matchMedia('(pointer: coarse)').matches;
  const maxEmber = 60;
  const frameTime = 1 / 60;
  const heroRadius = 0.32;
  const camp = layout.supplyPoint ?? layout.spawn;
  const actors = new THREE.Group();
  const fx = createCombatEffects(world, map);
  scene.add(actors);
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const enemyTypes = {
    stalker: { art: '01', hp: 24, speed: 2.9, body: 0.42, height: 1.46, cone: 0.78, range: 1.85, windup: 34, recover: 36, damage: 9 },
    slinger: { art: '26', hp: 24, speed: 2.25, body: 0.43, height: 1.95, width: 0.52, range: 7.5, windup: 47, recover: 48, damage: 13 },
    charger: { art: '25', hp: 43, speed: 2.55, body: 0.54, height: 1.42, width: 0.84, range: 6.4, windup: 51, recover: 60, damage: 18 },
    guard: { art: '27', hp: 50, speed: 2.05, body: 0.62, height: 1.69, cone: 0.78, range: 2.25, windup: 46, recover: 48, damage: 15 },
    elite: { art: '15', hp: 70, speed: 2.25, body: 0.69, height: 2.15, cone: 0.92, range: 2.45, windup: 42, recover: 57, damage: 17 },
    keeper: { art: '24', hp: 285, speed: 2.15, body: 0.92, height: 2.75, cone: 0.95, range: 2.7, windup: 43, recover: 48, damage: 16 },
  };
  const encounterData = well ? [{ id: 'well', x: 11, z: 9, roster: map.memory.roster }] : layout.encounterAnchors;
  const modelIds = encounterData.flatMap(pack =>
    [...pack.roster, ...(pack.secondWave ?? [])].map(([role, , , art]) => art ?? enemyTypes[role].art));
  if (encounterData.some(pack => pack.rule === 'keeper')) modelIds.push(enemyTypes.stalker.art);
  const models = await loadMonsterModels(modelIds, loadScripts);
  const moveCooldown = { blink: 360, swap: 480, seal: 1440 };
  const cooldowns = {};
  const projectiles = [], drops = [];
  const point = () => ({ x: hero.x, z: hero.y });
  const pick = id => document.getElementById(id);
  const dialog = pick('adventure-relics');
  const choices = pick('adventure-relic-choices');
  const objective = pick('combat-objective');
  const message = pick('combat-message');
  const resources = pick('combat-resources');
  const interactButton = pick('combat-interact');
  const skillButton = pick('combat-skill');
  const blinkButton = pick('combat-blink');
  const swapButton = pick('combat-swap');
  const sealButton = pick('combat-seal');
  const healButton = pick('combat-heal');
  const bossBar = pick('combat-boss');
  const bossMeter = bossBar.querySelector('meter');
  let packs, target, selected, aim, action, queued, deferredClick, reaction, rift, sealed;
  let ember, protection, tick, accumulator, gameOver, readStory, ended;
  let notice, noticeTime, hitboxes = query.get('hitboxes') === '1';
  let nextDaggerForm = 0;

  const foldUnlocked = () => practice || floor > 1 || flags.firstEncounterCleared;
  const swapUnlocked = practice || floor >= 4;
  const sealUnlocked = practice || floor >= 10;
  const liveEnemies = () => packs.flatMap(pack => pack.enemies).filter(enemy => enemy.hp > 0 && !enemy.sealed);
  const activePacks = () => packs.filter(pack => pack.started && !pack.done);
  const clearSight = (a, b) => map.canWalkSegment(a, b);
  const lit = (player, at) => !floor || (distance(player, at) < map.lightRange && clearSight(player, at));
  const gameActiveNear = player => activePacks().some(pack => distance(player, pack) <= (pack.leash ?? 11) + 2);
  const canHeal = () => AdventureProgress.countItem(inventory, healingPotion) > 0 && hero.hp < hero.maxHp;
  const canEquip = () => !gameActiveNear(point());
  const weaponDef = () => {
    const item = inventory.items.find(entry => entry.uid === inventory.slots.weapon);
    return items[item?.def]?.kind === 'weapon' ? item.def : starterWeapon;
  };
  const bag = mountAdventureInventory(inventory, {
    canEquip, canUse: canHeal,
    equip(id) {
      const weapon = inventory.items.find(item => item.def === id);
      if (!canEquip() || items[id]?.kind !== 'weapon' || !weapon) return;
      inventory.slots.weapon = weapon.uid;
      tell('装备了「' + items[id].name + '」。');
      persist();
    },
    use: () => request('heal'),
  });
  const modalOpen = () => dialog.open || bag.open;

  function tell(text) {
    notice = text;
    noticeTime = 4.8;
  }
  function persist() {
    if (!practice && !AdventureProgress.save(progress)) tell('浏览器无法保存这次进度。');
  }
  function addEmber(amount) { ember = Math.min(maxEmber, ember + amount); }
  function setPosition(p) { hero.x = p.x; hero.y = p.z; }

  function radiusRing(radius, color, altitude = 0.045) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(radius - 0.025, radius + 0.025, 32),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = altitude;
    return ring;
  }

  function spawn(pack, [name, x, z, artOverride]) {
    const type = enemyTypes[name];
    const art = artOverride ?? type.art;
    const desired = well ? { x, z } : offset(pack, x, z);
    const home = clearSight(pack, desired) ? desired : trace(pack, desired, p => !map.isBlocked(p.x, p.z));
    const figure = new THREE.Group();
    const model = models.create(art, type.height);
    const selection = radiusRing(type.body + 0.11, 0xffcc91);
    const hitbox = radiusRing(type.body, 0xeaaafa);
    const pickBody = new THREE.Mesh(new THREE.CylinderGeometry(type.body + 0.15, type.body + 0.15, type.height, 10),
      new THREE.MeshBasicMaterial({ visible: false }));
    pickBody.position.y = type.height / 2;
    figure.add(model.mesh, selection, hitbox, pickBody);
    const enemy = { ...home, home, pack, name, type, art, hp: type.hp, figure, model, selection, hitbox, pickBody,
      face: { x: 0, z: 1 }, wait: 22 + pack.enemies.length * 13, walkMs: 0, turns: 0, flash: 0, exposed: 0 };
    figure.position.set(home.x, 0, home.z);
    figure.visible = false;
    pickBody.userData.enemy = enemy;
    actors.add(figure);
    pack.enemies.push(enemy);
    return enemy;
  }

  function addDrop(at, kind, id) {
    const color = kind === 'item' ? items[at.item].color : kind === 'wedge' ? 0xebbe7d : 0xb3e4d4;
    const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.31),
      new THREE.MeshBasicMaterial({ color, toneMapped: false }));
    mesh.position.set(at.x, 0.52, at.z);
    actors.add(mesh);
    drops.push({ x: at.x, z: at.z, kind, id, item: at.item, count: at.count, mesh });
  }

  function finishPack(pack, at) {
    if (pack.secondWave && !pack.reinforcement) {
      pack.reinforcement = tick + 38;
      tell('投矛者来了。看到预警线就向侧面移动。');
      return;
    }
    pack.done = true;
    if (pack.rule === 'tutorial') {
      flags.firstEncounterCleared = true;
      persist();
      tell(touchControls ? '学会了留隙。点「留隙」留下裂口，再点「返回裂口」返回。可在「圣器」选择专精。' :
        '学会了留隙。按空格留下裂口，再按可返回。按 I 选择折锋或合缝。');
    } else if (pack.rule === 'keeper') {
      flags.keeperCleared = true;
      persist();
      tell('无声钟骸已倒下。下行楼梯已开放。');
    } else if (pack.rule === 'wedge' && !flags.ironWedge) {
      addDrop(at, 'wedge');
      tell(touchControls ? '倒碑轿掉落了铁楔。靠近后点「拾取铁楔」。' : '倒碑轿掉落了铁楔。靠近后按 E 拾取。');
    } else if (well) {
      ended = true;
      addDrop(at, 'fragment', map.memory.relic);
      tell('回声消散了。拾取碎片后，从绳梯离开。');
    } else tell(pack.name + '已清理。');
  }

  function clearWindup(enemy) {
    if (!enemy.windup) return;
    for (const beat of enemy.windup.beats) if (!beat.done) fx.dispose(beat.preview);
    enemy.windup = null;
  }

  function defeat(enemy) {
    clearWindup(enemy);
    enemy.charge = null;
    enemy.fall = 0;
    if (target === enemy) target = null;
    if (selected === enemy) selected = null;
    if (enemy.pack.enemies.every(foe => foe.hp <= 0)) finishPack(enemy.pack, enemy);
  }

  function nearestEnemy(origin, range, reference) {
    const aim = reference ?? origin;
    return liveEnemies().filter(enemy => distance(origin, enemy) <= range && lit(origin, enemy))
      .sort((a, b) => distance(aim, a) - distance(aim, b))[0];
  }

  function spaceFree(at, ignored = null) {
    return !map.isBlocked(at.x, at.z, heroRadius) && liveEnemies().every(enemy =>
      enemy === ignored || distance(at, enemy) > heroRadius + enemy.type.body * 0.82);
  }

  function limitMovement(start, end) {
    let position = end;
    for (const enemy of liveEnemies()) {
      const radius = heroRadius + enemy.type.body * 0.82;
      if (distance(start, enemy) < radius && distance(position, enemy) > distance(start, enemy)) continue;
      if (segmentDistance(enemy, start, position) < radius) {
        position = trace(start, position, at => distance(at, enemy) >= radius, 0.045);
      }
    }
    return position;
  }

  function teleportLimit(start, forward, length) {
    const arena = activePacks().find(pack => distance(start, pack) <= (pack.leash ?? 11));
    const packetBoundary = at => !arena || distance(at, arena) <= (arena.leash ?? 11) + 0.3;
    let free = null;
    const end = along(start, forward, Math.min(6, length));
    trace(start, end, at => {
      if (map.isBlocked(at.x, at.z, heroRadius) || !packetBoundary(at)) return false;
      if (spaceFree(at)) free = at;
      return true;
    }, 0.16);
    return free && distance(start, free) >= 0.25 ? free : null;
  }

  function dismissRift() {
    if (!rift) return;
    fx.dispose(rift.marker);
    fx.pulse(rift);
    rift = null;
  }

  function cancelAction() {
    if (action?.guide) fx.dispose(action.guide);
    action = null;
  }

  function begin(name, forward, data = {}) {
    target = null;
    world.stopWalking();
    action = { name, facing: forward, frame: 0, ...data };
    if (name === 'basic') {
      action.form = nextDaggerForm;
      nextDaggerForm = (nextDaggerForm + 1) % HeyunDaggerForms.length;
    }
  }

  function attackShape(name, at, riftAt) {
    if (name === 'basic') return { cone: 0.78, range: 2.3 };
    if (name === 'sweep') return inventory.slots.relic === 'reach' ? { width: 0.72, range: 6.5 } : { cone: 1.42, range: 3.55 };
    if (name === 'blade') return { cone: 40 * Math.PI / 180, range: inventory.slots.relic === 'reach' ? 2.3 : 1.8 };
    return { width: 0.45, range: distance(at, riftAt) + (inventory.slots.relic === 'reach' ? 1 : 0) };
  }

  function projectileChoice(origin, reference) {
    return projectiles.filter(spear => distance(spear, origin) <= 7 && lit(origin, spear) &&
      (!reference || distance(spear, reference) <= 2.5))
      .sort((a, b) => distance(reference ?? origin, a) - distance(reference ?? origin, b))[0];
  }

  function request(name, reference, chosen) {
    if (gameOver || modalOpen() || map.activeTent) return;
    if (action) {
      if (name === 'blink' && action.name === 'basic' && action.frame >= 18 && foldUnlocked()) cancelAction();
      else {
        if (HeyunActions[action.name].end - action.frame <= 6) {
          queued = { name, reference, chosen };
          deferredClick = null;
        }
        return;
      }
    }
    const at = point();
    const forward = direction(at, reference ?? chosen ?? at, world.facingWorld);
    if (name === 'basic' || name === 'skill') {
      const move = name === 'basic' ? 'basic' : foldUnlocked() ? flags.foldSpecialty : 'sweep';
      const special = move === 'blade' || move === 'seam';
      const cost = move === 'basic' ? 0 : move === 'seam' ? 30 : 20;
      if (special && (!rift || distance(at, rift) > 8 || (move === 'blade' && rift.used))) {
        tell('先用留隙留下一个可用的裂口。');
        return;
      }
      if (ember < cost) { tell('余火不足。普攻击中敌人可回复余火。'); return; }
      const center = move === 'blade' ? rift : at;
      const chosenVisible = chosen?.hp > 0 && !chosen.sealed;
      const nearby = chosenVisible ? chosen : nearestEnemy(at, 6.5);
      const aimAt = move === 'seam' ? rift : name === 'basic' && chosenVisible ? chosen : reference ?? nearby ?? along(center, forward, 1);
      const attackFacing = direction(center, aimAt, forward);
      begin(move, move === 'blade' ? direction(at, aimAt, forward) : attackFacing, {
        attackFacing, anchor: special ? rift : null, cost,
      });
      if (move === 'seam') action.guide = fx.groundShape(at, attackFacing, attackShape(move, at, rift), fx.colors.fold, 0.18);
      return;
    }
    if (name === 'blink') {
      if (!foldUnlocked()) return;
      if (rift) {
        if (distance(at, rift) > 6 || !clearSight(at, rift) || !spaceFree(rift)) {
          tell('裂口太远，或回程落点被挡住。');
          return;
        }
        begin('return', direction(at, rift, forward), { anchor: rift });
        action.guide = fx.marker(rift, 'landing');
      } else if (tick >= cooldowns.blink) {
        const length = reference ? distance(at, reference) : 6;
        const destination = teleportLimit(at, forward, length);
        if (!destination) { tell('前方没有可以站立的落点。'); return; }
        begin('blink', forward, { length });
        action.guide = fx.marker(destination, 'landing');
      }
      return;
    }
    if (name === 'swap' && swapUnlocked && tick >= cooldowns.swap && ember >= 15) {
      const spear = projectileChoice(at, reference);
      if (!spear) { tell('光标附近没有可交换的敌矛。'); return; }
      begin('swap', direction(at, spear, forward), { spear });
      fx.pulse(spear);
    } else if (name === 'seal' && sealUnlocked && !sealed && tick >= cooldowns.seal && ember >= 40) {
      const enemy = chosen?.hp > 0 && !chosen.sealed ? chosen : nearestEnemy(at, 6, reference);
      if (!enemy || enemy.name === 'keeper' || distance(at, enemy) > 6 || !lit(at, enemy)) {
        tell('封界需要 6 单位内可见的普通敌人或精英。');
        return;
      }
      begin('seal', direction(at, enemy, forward), { enemy });
      action.guide = fx.marker(enemy, 'seal');
    } else if (name === 'heal' && canHeal()) begin('heal', forward);
  }

  function strikeEnemy(enemy, damage, kind, at = enemy) {
    const dealt = Math.min(enemy.hp, damage);
    enemy.hp -= dealt;
    enemy.flash = 9;
    fx.floater(at, enemy.type.height + 0.12, kind === 'guard' ? '格挡 ' + dealt : dealt, kind);
    fx.burst(at, kind === 'guard' ? fx.colors.guard : kind === 'critical' ? fx.colors.fold : fx.colors.slash,
      enemy.type.height * 0.55, kind === 'critical' ? 12 : 7);
    if (enemy.hp <= 0) defeat(enemy);
  }

  function dealAttack(move, at) {
    const { name, anchor, cost } = move;
    if (anchor && (rift !== anchor || distance(at, anchor) > 8)) { tell('裂口已关闭或超出距离。'); return; }
    const origin = name === 'blade' ? anchor : at;
    const forward = name === 'seam' ? direction(at, anchor, move.attackFacing) : move.attackFacing;
    const shape = attackShape(name, at, anchor);
    const folded = name === 'blade' || name === 'seam';
    const color = folded || inventory.slots.relic === 'reach' && name === 'sweep' ? fx.colors.fold : fx.colors.slash;
    if (name !== 'basic') fx.flash(origin, forward, shape, color);
    ember -= cost;
    let hits = 0, backHits = 0;
    for (const enemy of liveEnemies()) {
      const weak = enemy.name === 'keeper' && enemy.exposed > 0 && along(enemy, enemy.face, 0.95);
      const hitsWeak = weak && overlaps(origin, forward, shape, weak, 0.31) && clearSight(origin, weak);
      if (!hitsWeak && (!overlaps(origin, forward, shape, enemy, enemy.type.body) || !clearSight(origin, enemy))) continue;
      const side = dot(direction(enemy, origin), enemy.face);
      const guarded = enemy.name === 'guard' && enemy.exposed === 0 && side > 0.5;
      const back = name === 'blade' && side <= -0.5;
      const normal = { basic: items[weaponDef()].attack, sweep: 30, blade: back ? 27 : 22, seam: 27 }[name];
      const damage = guarded ? 5 : hitsWeak ? Math.round(normal * 1.4) : normal;
      strikeEnemy(enemy, damage, guarded ? 'guard' : hitsWeak || back ? 'critical' : 'hit', hitsWeak ? weak : enemy);
      if (guarded) continue;
      hits++;
      if (back) backHits++;
      if (enemy.name === 'stalker' && enemy.hp > 0 && !enemy.staggered &&
        (!enemy.windup || enemy.windup.beats[0].time - enemy.windup.frame > 6)) {
        clearWindup(enemy);
        enemy.wait = Math.max(enemy.wait, 8);
        enemy.staggered = true;
      }
    }
    if (name === 'basic' && hits) addEmber(10);
    if (inventory.slots.relic === 'gather') {
      const refund = name === 'sweep' && hits >= 3 ? 20 : name === 'seam' && hits >= 3 ? 15
        : name === 'blade' && (backHits || hits >= 2) ? 10 : 0;
      if (refund) {
        addEmber(refund);
        fx.floater(at, world.heroHeight * 0.75, '+' + refund + ' 余火', 'critical');
      }
    }
    if (name === 'blade') rift.used = true;
    if (name === 'seam') dismissRift();
  }

  function perform(move) {
    if (move.guide) { fx.dispose(move.guide); move.guide = null; }
    const at = point();
    if (move.cost !== undefined) { dealAttack(move, at); return; }
    if (move.name === 'heal') {
      if (!canHeal()) return;
      const healed = Math.min(items[healingPotion].heal, hero.maxHp - hero.hp);
      AdventureProgress.removeItem(inventory, healingPotion, 1);
      hero.hp += healed;
      persist();
      fx.floater(at, world.heroHeight, '+' + healed, 'heal');
      fx.pulse(at, fx.colors.heal);
      return;
    }
    if (move.name === 'blink' || move.name === 'return') {
      const returning = move.name === 'return';
      const dest = returning ? rift === move.anchor && distance(at, rift) <= 6 && clearSight(at, rift) && spaceFree(rift) && rift
        : teleportLimit(at, move.facing, move.length);
      if (!dest) { tell('位移落点已失效。'); return; }
      setPosition(dest);
      fx.burst(at, fx.colors.fold);
      fx.pulse(at);
      fx.pulse(dest);
      if (returning) dismissRift();
      else {
        rift = { ...at, until: tick + 240, marker: fx.marker(at), used: false };
        cooldowns.blink = tick + moveCooldown.blink;
      }
      return;
    }
    if (move.name === 'swap') {
      const spear = move.spear;
      if (!projectiles.includes(spear) || distance(at, spear) > 7 || !lit(at, spear) || !spaceFree(spear)) {
        tell('敌矛已离开可交换范围。');
        return;
      }
      setPosition(spear);
      spear.x = at.x; spear.z = at.z;
      spear.mesh.position.set(at.x, spear.height, at.z);
      ember -= 15;
      cooldowns.swap = tick + moveCooldown.swap;
      fx.burst(at); fx.burst(point()); fx.pulse(at); fx.pulse(point());
      return;
    }
    const enemy = move.enemy;
    if (!enemy?.hp || enemy.sealed || distance(at, enemy) > 6 || !lit(at, enemy)) {
      tell('封界目标已离开范围。');
      return;
    }
    clearWindup(enemy);
    enemy.charge = null;
    enemy.sealed = true;
    enemy.figure.visible = false;
    fx.burst(enemy);
    sealed = { enemy, marker: fx.marker(enemy, 'seal'), until: tick + (enemy.name === 'elite' ? 60 : 120) };
    ember -= 40;
    cooldowns.seal = tick + moveCooldown.seal;
  }

  function takeDamage(amount, source) {
    if (protection > tick || gameOver) return;
    const damage = Math.min(hero.hp, amount);
    hero.hp -= damage;
    protection = tick + 21;
    const at = point();
    fx.floater(at, world.heroHeight + 0.08, '−' + damage, 'hurt');
    fx.burst(at, fx.colors.danger, 0.95);
    const bodyFacing = action?.facing ?? direction(at, source, world.facingWorld);
    reaction = { name: hero.hp ? 'hurt' : 'fall', frame: 0, facing: bodyFacing };
    if (hero.hp > 0) return;
    cancelAction();
    gameOver = true;
    target = queued = deferredClick = null;
    world.stopWalking();
    tell(touchControls ? '鹤允倒下了。点「起身」回本层起点。' : '鹤允倒下了。按 E 回本层起点。');
  }

  function throwSpear(enemy, pending) {
    const { facing } = pending;
    const mesh = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.77, 5),
      new THREE.MeshBasicMaterial({ color: 0xfbbc82, toneMapped: false }));
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(facing.x, 0, facing.z));
    const start = along(enemy, facing, 0.38);
    const height = 0.8;
    mesh.position.set(start.x, height, start.z);
    actors.add(mesh);
    projectiles.push({ ...start, facing, height, mesh, left: 37, damage: enemy.type.damage });
    fx.burst(start, fx.colors.danger, height, 4);
  }

  function updateProjectiles(player) {
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const spear = projectiles[i];
      const end = along(spear, spear.facing, 0.2);
      const clear = !map.isBlocked(end.x, end.z, 0.1);
      const hit = clear && segmentDistance(player, spear, end) <= heroRadius + 0.12 && clearSight(spear, player);
      spear.left--;
      if (hit) takeDamage(spear.damage, spear);
      if (!clear || hit || spear.left <= 0) {
        if (!clear) fx.burst(spear, fx.colors.danger, spear.height, 4);
        fx.dispose(spear.mesh);
        projectiles.splice(i, 1);
      } else {
        spear.x = end.x; spear.z = end.z;
        spear.mesh.position.set(end.x, spear.height, end.z);
        spear.mesh.visible = lit(player, spear);
      }
    }
  }

  function nextEnemyMove(enemy) {
    const { type } = enemy;
    if (enemy.name !== 'keeper') return { kind: enemy.name, recover: type.recover,
      beats: [{ time: type.windup, shape: type, damage: type.damage }] };
    const secondPhase = enemy.hp <= type.hp / 2;
    if (secondPhase && (!enemy.secondPhase || enemy.phaseStep % 3 === 2)) {
      return { kind: 'double', recover: 75, beats: [
        { time: 56, shape: { radius: 2.6 }, damage: 18 }, { time: 89, shape: { radius: 4.6, inner: 2.2 }, damage: 18 },
      ] };
    }
    if (secondPhase ? enemy.phaseStep % 3 === 1 : enemy.turns % 2 === 1) {
      return { kind: 'ring', recover: 72, beats: [{ time: 58, shape: { radius: 3.25 }, damage: 20 }] };
    }
    return { kind: 'keeper', recover: 48, beats: [{ time: 43, shape: type, damage: 16 }] };
  }

  function mayAttack(enemy, move) {
    const { pack } = enemy;
    const pending = pack.enemies.filter(foe => foe.windup || foe.charge);
    if (enemy.name === 'stalker') {
      if (tick - pack.lastLight < 12 || pending.some(foe => foe.name === 'keeper')) return false;
      return true;
    }
    const major = pending.filter(foe => foe.name !== 'stalker');
    if (major.length >= 2) return false;
    return major.every(foe => !foe.charge && foe.windup.beats.every(other => other.done ||
      move.beats.every(beat => Math.abs(beat.time - (other.time - foe.windup.frame)) >= 21)));
  }

  function startEnemyMove(enemy, move, player) {
    const facing = direction(enemy, player, enemy.face);
    enemy.face = facing;
    enemy.turns++;
    if (enemy.secondPhase) enemy.phaseStep++;
    if (enemy.name === 'stalker') enemy.pack.lastLight = tick;
    const origin = { x: enemy.x, z: enemy.z };
    enemy.windup = { ...move, origin, facing, frame: 0, beats: move.beats.map(beat => ({ ...beat,
      preview: fx.groundShape(origin, facing, beat.shape, fx.colors.danger, 0.14), done: false,
    })) };
  }

  function resolveEnemyMove(enemy, pending, beat, player) {
    fx.dispose(beat.preview);
    fx.flash(pending.origin, pending.facing, beat.shape, fx.colors.danger);
    if (pending.kind === 'slinger') { throwSpear(enemy, pending); return; }
    if (pending.kind === 'charger') { enemy.charge = { frames: 12, hit: false }; return; }
    if (overlaps(pending.origin, pending.facing, beat.shape, player, heroRadius) && clearSight(pending.origin, player)) {
      takeDamage(beat.damage, pending.origin);
    }
  }

  function finishEnemyMove(enemy, pending) {
    enemy.windup = null;
    enemy.wait = pending.recover;
    if (enemy.name === 'guard' || pending.kind === 'ring' || pending.kind === 'double') enemy.exposed = pending.recover;
    if (pending.kind === 'double' && !enemy.secondPhase && enemy.hp) {
      enemy.secondPhase = true;
      enemy.phaseStep = 0;
      if (flags.ironWedge === 'installed') tell('铁楔卡住了钟绳。');
      else {
        spawn(enemy.pack, ['stalker', -3.2, 2.35]);
        spawn(enemy.pack, ['stalker', 3.2, 2.35]);
        tell('钟声引来了两名余烬徘徊者。');
      }
    }
  }

  function updateEnemy(enemy, player) {
    const { pack, type } = enemy;
    const d = distance(enemy, player);
    const engaged = distance(pack, player) < (pack.leash ?? 11);
    const visible = lit(player, enemy);
    enemy.wait = Math.max(0, enemy.wait - 1);
    enemy.exposed = Math.max(0, enemy.exposed - 1);
    enemy.flash = Math.max(0, enemy.flash - 1);
    if (enemy.windup) {
      const pending = enemy.windup;
      pending.frame++;
      for (const beat of pending.beats) {
        if (beat.done) continue;
        beat.preview.visible = visible || lit(player, pending.origin);
        fx.strength(beat.preview, 0.13 + 0.38 * (pending.frame / beat.time) ** 2);
        if (pending.frame < beat.time) continue;
        beat.done = true;
        resolveEnemyMove(enemy, pending, beat, player);
      }
      if (pending.beats.every(beat => beat.done)) finishEnemyMove(enemy, pending);
      return;
    }
    if (enemy.charge) {
      const charge = enemy.charge;
      const speed = type.range / 12;
      const end = along(enemy, enemy.face, speed);
      const previous = { x: enemy.x, z: enemy.z };
      const next = trace(previous, end, p => !map.isBlocked(p.x, p.z, 0.3) && distance(pack, p) <= (pack.leash ?? 11), 0.13);
      enemy.x = next.x; enemy.z = next.z;
      if (!charge.hit && segmentDistance(player, previous, next) <= type.width + heroRadius && clearSight(previous, player)) {
        charge.hit = true;
        takeDamage(type.damage, previous);
      }
      if (--charge.frames === 0 || distance(next, end) > 0.001) enemy.charge = null;
      if (!enemy.charge) enemy.wait = type.recover;
      return;
    }
    const move = nextEnemyMove(enemy);
    const range = move.beats[0].shape.radius ?? type.range;
    if (engaged && visible && d <= range && enemy.wait === 0 && mayAttack(enemy, move)) {
      startEnemyMove(enemy, move, player);
      return;
    }
    if (enemy.wait > 0 && enemy.turns > 0 && engaged || engaged && d <= range * 0.76) return;
    const destination = engaged ? player : enemy.home;
    const remaining = distance(enemy, destination);
    if (remaining < 0.07) return;
    enemy.face = direction(enemy, destination, enemy.face);
    const steer = { ...enemy.face };
    if (engaged) for (const other of pack.enemies) {
      const gap = distance(enemy, other);
      const combined = (type.body + other.type.body) * 1.08;
      if (other !== enemy && other.hp > 0 && !other.sealed && gap < combined && gap > 0.01) {
        const away = direction(other, enemy);
        const weight = (1 - gap / combined) * 1.5;
        steer.x += away.x * weight;
        steer.z += away.z * weight;
      }
    }
    const scale = type.speed * frameTime / Math.max(1, Math.hypot(steer.x, steer.z));
    const position = map.move(enemy.x, enemy.z, steer.x * scale, steer.z * scale);
    if (distance(position, player) < heroRadius + type.body * 0.82 && distance(position, player) < d) return;
    if (distance(pack, position) <= (pack.leash ?? 11)) {
      enemy.x = position.x; enemy.z = position.z;
    }
  }

  const heroBox = radiusRing(heroRadius, 0x93f0da);
  const core = radiusRing(0.31, 0xffe0a0, 0.105);
  const cameraDirection = new THREE.Vector3();
  scene.add(heroBox, core);

  function renderActors(player, dt) {
    heroBox.visible = hitboxes;
    heroBox.position.x = player.x; heroBox.position.z = player.z;
    core.visible = false;
    world.getCamera().getWorldDirection(cameraDirection);
    const cameraYaw = Math.atan2(-cameraDirection.x, -cameraDirection.z);
    for (const pack of packs) for (const enemy of pack.enemies) {
      const { figure, model } = enemy;
      if (!figure.parent || enemy.sealed) continue;
      if (!enemy.hp) {
        enemy.fall += dt;
        if (enemy.fall > 0.34) { fx.dispose(figure); continue; }
        figure.scale.setScalar(Math.max(0.03, 1 - enemy.fall * 2.7));
      }
      figure.visible = lit(player, enemy);
      figure.position.set(enemy.x, 0, enemy.z);
      const windup = enemy.windup;
      const facing = windup ? enemy.face : enemy.moveFacing ?? enemy.face;
      const angle = world.screenAngle(facing);
      const t = windup ? windup.frame / windup.beats.at(-1).time : 0;
      const frame = windup ? Math.min(3, Math.floor(t * 4)) : Math.floor(enemy.walkMs / model.frameMs) % 4;
      const flash = enemy.flash ? 0.39 * enemy.flash / 9 : windup ? 0.19 * t : 0;
      const preCompress = windup ? (enemy.name === 'keeper' && windup.kind !== 'keeper' ? -0.14 : 0.12) * Math.sin(t * 2.7) : 0;
      models.draw(model, facing, cameraYaw, angle, frame, preCompress, flash);
      enemy.selection.visible = selected === enemy;
      enemy.hitbox.visible = hitboxes;
      if (enemy.name === 'keeper' && enemy.exposed > 0 && figure.visible) {
        const weak = along(enemy, enemy.face, 0.95);
        core.visible = true;
        core.position.x = weak.x; core.position.z = weak.z;
        core.material.opacity = 0.5 + 0.35 * Math.sin(tick / 5) ** 2;
      }
    }
  }

  function returnSealed(player) {
    const { enemy, marker } = sealed;
    const place = at => !map.isBlocked(at.x, at.z, 0.32) && clearSight(enemy, at) &&
      distance(at, player) > heroRadius + enemy.type.body && spaceFree(at, enemy);
    let landing = place(enemy) ? { x: enemy.x, z: enemy.z } : null;
    for (let i = 1; i <= 8 && !landing; i++) for (let angle = 0; angle < 12 && !landing; angle++) {
      const rad = angle * Math.PI / 6;
      const at = offset(enemy, Math.cos(rad) * i * 0.34, Math.sin(rad) * i * 0.34);
      if (place(at)) landing = at;
    }
    if (!landing) return;
    Object.assign(enemy, landing);
    enemy.sealed = false;
    enemy.wait = 33;
    fx.dispose(marker);
    fx.burst(enemy); fx.pulse(enemy);
    sealed = null;
  }

  function tickCombat() {
    tick++;
    if (reaction) {
      reaction.frame = Math.min(reaction.frame + 1, HeyunActions[reaction.name].end - 1);
      if (!gameOver && reaction.frame >= HeyunActions.hurt.end - 1) reaction = null;
    }
    if (gameOver) return;
    if (rift && tick >= rift.until) dismissRift();
    if (action) {
      action.frame++;
      const clip = HeyunActions[action.name];
      if (action.frame === clip.effect) perform(action);
      if (action.frame >= clip.end) {
        cancelAction();
        const next = queued;
        queued = null;
        if (next) request(next.name, next.reference, next.chosen);
        else if (deferredClick) {
          const click = deferredClick;
          deferredClick = null;
          if (click.enemy?.hp > 0 && !click.enemy.sealed) target = selected = click.enemy;
          else if (click.at) world.walkTo(click.at, true);
        }
      }
    }
    const player = point();
    if (sealed && tick >= sealed.until) returnSealed(player);
    for (const pack of packs) {
      if (!pack.started && distance(player, pack) < (pack.wakeRange ?? 9.3) && clearSight(player, pack)) {
        pack.started = true;
        for (const entry of pack.roster) spawn(pack, entry);
      } else if (pack.reinforcement && !pack.secondStarted && tick >= pack.reinforcement) {
        pack.secondStarted = true;
        for (const entry of pack.secondWave) spawn(pack, entry);
      }
    }
    if (target && !action) {
      if (target.sealed || !target.hp) target = null;
      else if (distance(player, target) <= 2.22 + target.type.body && clearSight(player, target)) request('basic', null, target);
      else world.walkTo(target);
    }
    for (const enemy of liveEnemies()) {
      if (gameOver) break;
      const { x, z, charge } = enemy;
      updateEnemy(enemy, player);
      const dx = enemy.x - x, dz = enemy.z - z;
      if (Math.hypot(dx, dz) > 0.0001) {
        enemy.moveFacing = { x: dx, z: dz };
        enemy.walkMs = (enemy.walkMs + frameTime * (charge ? 1800 : 1000)) % (enemy.model.frameMs * 4);
      } else {
        enemy.moveFacing = null;
        enemy.walkMs = 0;
      }
    }
    if (!gameOver) updateProjectiles(player);
  }

  function reset(start = layout.spawn) {
    for (const child of [...actors.children]) fx.dispose(child);
    fx.reset();
    drops.length = projectiles.length = 0;
    packs = encounterData.map(entry => ({ ...entry, started: false, done: false, lastLight: -12, enemies: [] }));
    for (const pickup of layout.relicPickups ?? []) {
      if (!relicState.owned.includes(pickup.id)) addDrop(pickup, 'relic', pickup.id);
    }
    for (const pickup of layout.itemPickups ?? []) {
      if (!inventory.collected.includes(pickup.id)) addDrop(pickup, 'item', pickup.id);
    }
    if (rope && flags.ironWedge === 'owned') rope.marker = fx.marker(rope, 'seal');
    target = selected = aim = action = queued = deferredClick = reaction = rift = sealed = null;
    nextDaggerForm = 0;
    ember = practice ? 60 : 30;
    tick = accumulator = protection = 0;
    cooldowns.blink = cooldowns.swap = cooldowns.seal = 0;
    if (practice && !AdventureProgress.countItem(inventory, healingPotion)) AdventureProgress.addItem(inventory, healingPotion, 1);
    ended = gameOver = readStory = false;
    world.stopWalking();
    setPosition(start);
    hero.hp = hero.maxHp;
    tell(practice ? (touchControls ? '战斗练习 · 打开「圣器」选择专精' : '战斗练习 · H 显示碰撞圈 · I 选择专精') :
      floor ? layout.title : well ? map.memory.challenge :
      '守营人说，两个渡工进墓堂送货后失踪了。沿火把去找他们。');
  }

  function collect(drop) {
    if (drop.kind === 'item') {
      const item = items[drop.item];
      const total = AdventureProgress.countItem(inventory, drop.item) + drop.count;
      if (total > item.stack) { tell('「' + item.name + '」已达到携带上限。'); return; }
      AdventureProgress.addItem(inventory, drop.item, drop.count);
      inventory.collected.push(drop.id);
      tell('拾取了「' + item.name + '」×' + drop.count + (touchControls ? '。打开「背包」查看。' : '。按 B 查看背包。'));
    }
    fx.dispose(drop.mesh);
    drops.splice(drops.indexOf(drop), 1);
    if (drop.kind === 'wedge') {
      flags.ironWedge = 'owned';
      tell('取得铁楔。在无声钟骸房间外的钟绳处使用。');
    } else if (drop.kind !== 'item') {
      const { id } = drop;
      if (drop.kind === 'fragment') relicState.fragments[id] = Math.min(fragmentsToUnlock, relicState.fragments[id] + 1);
      const unlock = !relicState.owned.includes(id) && (drop.kind === 'relic' || relicState.fragments[id] >= fragmentsToUnlock);
      if (unlock) {
        relicState.owned.push(id);
        tell('拾取了「' + relics[id].name + (touchControls ? '」。打开「圣器」换装。' : '」。按 I 换装。'));
      } else tell('拾取了「' + relics[id].name + '」的记忆碎片 ' + relicState.fragments[id] + ' / ' + fragmentsToUnlock + '。');
    }
    fx.burst(drop); fx.pulse(drop); persist();
  }

  const keeperAnchor = encounterData.find(pack => pack.rule === 'keeper');
  const rope = keeperAnchor && [offset(keeperAnchor, 0, -8), offset(keeperAnchor, -8, 0),
    offset(keeperAnchor, 8, 0), offset(keeperAnchor, 0, 8)].find(at => !map.isBlocked(at.x, at.z));
  let checkpoint = layout.spawn;
  if (practice) {
    const arena = encounterData[2];
    const candidates = [offset(arena, 0, -8), offset(arena, -8, 0), offset(arena, 8, 0), offset(arena, 0, 8), offset(arena, 0, -6.3)];
    checkpoint = candidates.find(p => !map.isBlocked(p.x, p.z) && clearSight(p, arena)) ?? layout.spawn;
  }

  function pickupLabel(drop) {
    if (drop.kind === 'item') return '拾取' + items[drop.item].name;
    if (drop.kind === 'wedge') return '拾取铁楔';
    return '拾取' + relics[drop.id].name + (drop.kind === 'fragment' ? '的碎片' : '');
  }

  const homes = world.ashWorld?.homes ? mountTentHomes(world, map) : null;
  function nearbyAction(player) {
    if (gameOver) return { label: '起身', run: () => reset(checkpoint) };
    if (map.activeTent) return homes.leaveAction;
    const near = spot => spot && distance(player, spot) <= spot.radius && clearSight(player, spot);
    // The tent collider stops the player at the canvas. Accept E along the
    // reachable perimeter as well as directly on the front step.
    const tent = homes && layout.tents.find(t => {
      const dx = Math.max(0, Math.abs(player.x - t.x) - t.width / 2);
      const dz = Math.max(0, Math.abs(player.z - t.z) - t.depth / 2);
      return Math.hypot(dx, dz) <= 1.55;
    });
    const enter = tent && { label: '进入' + tent.name, run: () => homes.enter(tent) };
    if (tent && distance(player, map.tentDoor(tent)) <= 1.55) return enter;
    const drop = drops.filter(item => distance(player, item) <= 2.1 && clearSight(player, item))
      .sort((a, b) => distance(player, a) - distance(player, b))[0];
    if (drop) return { label: pickupLabel(drop), run: () => collect(drop) };
    if (enter) return enter;
    if (floor) {
      if (near(layout.entrance)) return { label: layout.entrance.name, run: () => location.assign(layout.backUrl) };
      if (near(layout.exit)) {
        const gate = floor === 1 ? flags.firstEncounterCleared : floor === 3 ? flags.keeperCleared : true;
        if (!gate) return { label: '楼梯封闭', run: () => tell(floor === 1 ? '清理祭坛墓廊后开放楼梯。' : '击败无声钟骸后开放楼梯。') };
        return { label: layout.exit.name, run: () => location.assign(layout.nextUrl) };
      }
      if (rope && flags.ironWedge === 'owned' && near({ ...rope, radius: 2.8 })) {
        return { label: '把铁楔卡进钟绳', run() {
          flags.ironWedge = 'installed';
          persist();
          if (rope.marker) fx.dispose(rope.marker);
          fx.pulse(rope);
          tell('钟绳被铁楔卡住了。');
        } };
      }
      const story = layout.storySpot;
      if (near(story)) return { label: story.label, run() {
        readStory = true;
        if (floor === 40) { flags.chapterCleared = true; persist(); }
        tell(story.text);
        noticeTime = 12;
      } };
      return null;
    }
    if (near(layout.spirit && { ...layout.spirit, radius: 2.05 })) return {
      label: '与守夜人交谈', run: () => tell('守夜人轻声问：“你也听见钟声了吗？”'),
    };
    if (near(layout.exit)) {
      return well ? { label: '离开井下', run: () => location.assign('index.html') } :
        { label: '进入地牢第 1 层', run: () => location.assign('index.html?floor=1') };
    }
    if (!well && distance(player, camp) <= 4.5 &&
        (hero.hp < hero.maxHp || !AdventureProgress.countItem(inventory, healingPotion) || ember < maxEmber)) {
      return { label: '补给', run() {
        hero.hp = hero.maxHp;
        if (!AdventureProgress.countItem(inventory, healingPotion)) {
          AdventureProgress.addItem(inventory, healingPotion, 1);
          persist();
        }
        ember = maxEmber;
        fx.pulse(player, fx.colors.heal);
        tell('营地补给已恢复。');
      } };
    }
    return null;
  }

  function interact() {
    if (modalOpen() || action) return;
    const interaction = nearbyAction(point());
    if (!interaction) return;
    target = null;
    world.stopWalking();
    interaction.run();
  }

  function choice(title, detail, enabled, equipped, select) {
    const button = document.createElement('button');
    const label = document.createElement('strong');
    const description = document.createElement('span');
    label.textContent = title;
    description.textContent = detail;
    button.type = 'button';
    button.disabled = !enabled;
    button.setAttribute('aria-pressed', String(equipped));
    button.append(label, description);
    button.addEventListener('click', () => { select(); persist(); dialog.close(); });
    choices.append(button);
  }

  function showRelics() {
    if (gameOver || modalOpen() || action) return;
    if (gameActiveNear(point())) { tell('离开敌人附近后可以换装。'); return; }
    target = null;
    world.stopWalking();
    choices.replaceChildren();
    if (foldUnlocked()) {
      choice('折锋', '从裂口出刀。命中敌人背侧时伤害提高。', true, flags.foldSpecialty === 'blade', () => { flags.foldSpecialty = 'blade'; });
      choice('合缝', '沿鹤允与裂口形成的直线出刀，生效后关闭裂口。', true, flags.foldSpecialty === 'seam', () => { flags.foldSpecialty = 'seam'; });
    }
    for (const id of [null, ...Object.keys(relics)]) {
      const owned = practice || id === null || relicState.owned.includes(id);
      const effects = { gather: '合缝打中三个敌人返 15 余火。折锋打背或同时打中两个敌人返 10。',
        reach: '合缝越过裂口延伸 1 单位。折锋刀弧扩至 2.3 单位。' };
      const detail = id === null ? '保留当前招式的基础效果。' : foldUnlocked() ? effects[id] : relics[id].effect;
      choice(id === null ? '空圣器槽' : relics[id].name,
        owned ? detail : detail + ` 尚未取得 ${relicState.fragments[id]} / ${fragmentsToUnlock}`,
        owned, inventory.slots.relic === id, () => { inventory.slots.relic = id; });
    }
    dialog.showModal();
  }

  function toggleInventory() {
    if (bag.open) { bag.close(); return; }
    if (gameOver || modalOpen() || action) return;
    target = null;
    world.stopWalking();
    bag.show();
  }

  function clickEnemy(event) {
    if (gameOver || modalOpen()) return true;
    if (event.button !== 0) return false;
    const rect = canvas.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
    const camera = world.getCamera();
    camera.updateMatrixWorld();
    actors.updateMatrixWorld(true);
    ray.setFromCamera(pointer, camera);
    const enemies = liveEnemies().filter(enemy => enemy.figure.visible);
    const picked = ray.intersectObjects(enemies.map(enemy => enemy.pickBody))[0]?.object.userData.enemy;
    const at = world.pointAt(event.clientX, event.clientY);
    const enemy = picked ?? (at && enemies.find(enemy => distance(at, enemy) <= enemy.type.body + 0.19));
    if (action) {
      deferredClick = { enemy, at };
      queued = null;
      return true;
    }
    target = selected = enemy;
    if (target) world.stopWalking();
    return !!target;
  }

  canvas.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse') aim = world.pointAt(event.clientX, event.clientY);
  });
  canvas.addEventListener('pointerleave', () => { aim = null; });
  function bindControl(button, name, aimed = false) {
    let pointerStart;
    function activate(reference) {
      const chosen = name === 'blink' || name === 'swap' || name === 'seal' && reference ? null : selected;
      request(name, reference, chosen);
    }
    button.addEventListener('pointerdown', event => {
      if (!event.pointerType || event.pointerType === 'mouse' || pointerStart) return;
      pointerStart = { x: event.clientX, y: event.clientY, id: event.pointerId };
      button.setPointerCapture(event.pointerId);
    });
    function release(event) {
      if (pointerStart?.id === event.pointerId) pointerStart = null;
    }
    button.addEventListener('pointercancel', release);
    button.addEventListener('lostpointercapture', release);
    button.addEventListener('pointerup', event => {
      if (!pointerStart || pointerStart.id !== event.pointerId) return;
      const dragged = Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y) > 10;
      release(event);
      if (!aimed && !button.contains(document.elementFromPoint(event.clientX, event.clientY))) return;
      const reference = aimed && dragged
        ? world.pointAt(event.clientX, event.clientY) : null;
      activate(reference);
    });
    button.addEventListener('click', event => {
      if (event.pointerType === 'touch' || event.pointerType === 'pen' || event.sourceCapabilities?.firesTouchEvents) return;
      activate(null);
    });
  }
  bindControl(pick('combat-basic'), 'basic');
  bindControl(skillButton, 'skill', true);
  bindControl(blinkButton, 'blink', true);
  bindControl(swapButton, 'swap', true);
  bindControl(sealButton, 'seal', true);
  bindControl(healButton, 'heal');
  interactButton.addEventListener('click', interact);
  pick('combat-open-relics').addEventListener('click', showRelics);
  pick('combat-open-inventory').addEventListener('click', toggleInventory);
  addEventListener('keydown', event => {
    if (event.repeat || event.ctrlKey || event.altKey || event.metaKey || dialog.open) return;
    if (event.target?.closest?.('input, textarea, select, [contenteditable]')) return;
    if (event.code === 'KeyB') {
      event.preventDefault();
      toggleInventory();
      return;
    }
    if (bag.open) return;
    const operations = {
      KeyJ: () => request('basic', aim, selected), KeyQ: () => request('skill', aim, selected),
      Space: () => request('blink', aim, null), KeyF: () => request('swap', aim, null),
      KeyG: () => request('seal', aim, aim ? null : selected), KeyR: () => request('heal'),
      KeyE: interact, KeyI: showRelics, KeyH: () => { hitboxes = !hitboxes; },
    };
    const operation = operations[event.code];
    if (!operation || event.code === 'Space' && event.target?.matches?.('button')) return;
    event.preventDefault();
    operation();
  });

  function text(node, value) { if (node.textContent !== value) node.textContent = value; }
  function label(button, value) { text(button.firstChild, value + ' '); }
  function cooldownLabel(button, name, base, enabled) {
    const remaining = Math.max(0, cooldowns[name] - tick);
    button.disabled = gameOver || !enabled || remaining > 0;
    label(button, remaining ? `${base} ${Math.ceil(remaining / 60)}s` : base);
  }

  function updateHud(player) {
    const boss = liveEnemies().find(enemy => enemy.name === 'keeper' && distance(player, enemy) < 12);
    bossBar.hidden = !boss || gameOver;
    if (boss) bossMeter.value = boss.hp;
    text(objective, gameOver ? '在起点重新出发' : well ? ended ? '拾取碎片，返回绳梯' : '重演记忆 · ' + map.memory.name :
      floor === 1 && !flags.firstEncounterCleared ? '清理祭坛墓廊，学会留隙' :
        floor === 3 && !flags.keeperCleared ? '击败无声钟骸，打开下行楼梯' : floor ? layout.exit ? '寻找下行楼梯' :
          readStory ? '已找到竹阳 · DEMO 结束' : '循封印找到竹阳' : '循火把去暮钟墓堂，从墓堂深处下到地牢');
    text(message, noticeTime ? notice : '');
    text(resources, `余火 ${ember} / ${maxEmber} · 药剂 ${AdventureProgress.countItem(inventory, healingPotion)}`);
    const fold = foldUnlocked();
    label(skillButton, fold ? flags.foldSpecialty === 'seam' ? '合缝' : '折锋' : inventory.slots.relic === 'reach' ? '远斩' : '横扫');
    skillButton.disabled = gameOver || ember < (fold && flags.foldSpecialty === 'seam' ? 30 : 20);
    skillButton.dataset.ready = String(fold && !!rift && !skillButton.disabled && (!rift.used || flags.foldSpecialty === 'seam'));
    blinkButton.hidden = !fold;
    swapButton.hidden = !swapUnlocked;
    sealButton.hidden = !sealUnlocked;
    document.body.classList.toggle('combat-expanded', fold || swapUnlocked || sealUnlocked);
    if (rift) { blinkButton.disabled = gameOver; label(blinkButton, '返回裂口'); }
    else cooldownLabel(blinkButton, 'blink', '留隙', fold);
    cooldownLabel(swapButton, 'swap', '错位', ember >= 15);
    cooldownLabel(sealButton, 'seal', '封界', ember >= 40 && !sealed);
    healButton.disabled = gameOver || !canHeal();
    const next = nearbyAction(player);
    interactButton.hidden = !next;
    if (next) text(interactButton.firstChild, next.label);
  }

  function update(dt, seconds) {
    actors.visible = !map.activeTent;
    if (modalOpen()) return;
    accumulator += dt;
    while (accumulator + 1e-9 >= frameTime) {
      accumulator -= frameTime;
      tickCombat();
    }
    const player = point();
    if (rift) {
      const left = rift.until - tick;
      rift.marker.scale.x = left < 30 ? 0.4 + left / 50 : 1;
      rift.marker.children[1].material.opacity = left < 30 ? 0.4 + left / 50 : rift.used ? 0.52 : 1;
    }
    renderActors(player, dt);
    for (const drop of drops) {
      drop.mesh.rotation.y = seconds * 2;
      drop.mesh.position.y = 0.54 + Math.sin(seconds * 4) * 0.12;
    }
    noticeTime = Math.max(0, noticeTime - dt);
    fx.update(dt);
    updateHud(player);
  }

  reset(practice ? checkpoint : world.initialSpawn);
  return {
    update, clickEnemy, limitMovement,
    cancelTarget() { target = null; },
    get combatFacing() { return (action ?? reaction)?.facing; },
    get basicAttackFrame() { return action?.name === 'basic' ? action.frame : null; },
    get daggerForm() { return action?.name === 'basic' ? action.form : nextDaggerForm; },
    get movementLocked() { return gameOver || !!action || modalOpen() || !!homes?.editing; },
    ...(practice && { inspect() { return { tick, ember, rift: rift && { x: rift.x, z: rift.z }, sealed: !!sealed,
      spears: projectiles.map(spear => ({ x: spear.x, z: spear.z })), action: action?.name,
      enemies: liveEnemies().map(enemy => ({ x: enemy.x, z: enemy.z, hp: enemy.hp, name: enemy.name,
        facing: enemy.face, windup: enemy.windup?.kind, exposed: enemy.exposed, art: enemy.art,
        direction: enemy.model.direction, frame: enemy.model.phase, moving: !!enemy.moveFacing })) }; } }),
  };
}
