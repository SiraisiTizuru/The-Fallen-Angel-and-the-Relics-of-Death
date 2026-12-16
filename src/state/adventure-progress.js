(function (root) {
  'use strict';

  const key = 'relics-of-death.adventure';
  const legacyKey = 'relics-of-death.adventure.v1';
  const version = 2;
  const { relics, memories, items, starterWeapon, healingPotion } = root.AdventureContent;

  function read(storageKey) {
    try {
      const value = JSON.parse(root.localStorage.getItem(storageKey));
      return value && typeof value === 'object' ? value : null;
    } catch { return null; }
  }

  function nextUid(list) {
    const used = new Set(list.map(item => item.uid));
    let max = 0;
    for (const uid of used) {
      const match = /^i(\d+)$/.exec(uid);
      if (match) max = Math.max(max, Number(match[1]));
    }
    let next = max + 1;
    while (used.has('i' + next)) next++;
    return 'i' + next;
  }

  function makeItem(list, def) {
    const item = { uid: nextUid(list), def, affixes: [] };
    list.push(item);
    return item;
  }

  // flags 是开放键的事件表，值只收 boolean / string / 有限数字；已知键在这里收口。
  function normalizeFlags(saved) {
    const flags = {};
    for (const [flag, value] of Object.entries(saved && typeof saved === 'object' ? saved : {})) {
      if (typeof value === 'boolean' || typeof value === 'string' || Number.isFinite(value)) flags[flag] = value;
    }
    flags.foldSpecialty = flags.foldSpecialty === 'seam' ? 'seam' : 'blade';
    flags.firstEncounterCleared = flags.firstEncounterCleared === true;
    flags.keeperCleared = flags.keeperCleared === true;
    flags.chapterCleared = flags.chapterCleared === true;
    if (flags.ironWedge !== 'installed' && flags.ironWedge !== 'owned') delete flags.ironWedge;
    return flags;
  }

  function normalizeRelics(saved) {
    const owned = Object.keys(relics).filter(id => Array.isArray(saved?.owned) && saved.owned.includes(id));
    const discovered = Object.keys(memories).filter(id => Array.isArray(saved?.discovered) && saved.discovered.includes(id));
    const fragments = {};
    for (const id of Object.keys(relics)) {
      const count = saved?.fragments?.[id];
      fragments[id] = Number.isFinite(count)
        ? Math.max(0, Math.min(root.AdventureContent.fragmentsToUnlock, Math.trunc(count))) : 0;
    }
    return { owned, fragments, discovered };
  }

  function normalizeItems(savedItems) {
    const list = [];
    const counts = {};
    for (const saved of Array.isArray(savedItems) ? savedItems : []) {
      if (!saved || typeof saved !== 'object' || !items[saved.def]) continue;
      const count = counts[saved.def] ?? 0;
      if (count >= items[saved.def].stack) continue;
      counts[saved.def] = count + 1;
      let uid = typeof saved.uid === 'string' && saved.uid ? saved.uid : null;
      if (!uid || list.some(item => item.uid === uid)) uid = nextUid(list);
      const affixes = Array.isArray(saved.affixes)
        ? [...new Set(saved.affixes.filter(affix => typeof affix === 'string'))] : [];
      list.push({ uid, def: saved.def, affixes });
    }
    return list;
  }

  // v1 存档（计数式库存 + 扁平布尔 + 版本写在 key 上）→ v2 结构。
  function migrateV1(saved) {
    const inventory = saved?.inventory && typeof saved.inventory === 'object' ? saved.inventory : {};
    const list = [];
    const quantities = inventory.quantities && typeof inventory.quantities === 'object' ? inventory.quantities : null;
    if (quantities) {
      for (const [def, item] of Object.entries(items)) {
        const raw = quantities[def];
        const count = Number.isFinite(raw) ? Math.max(0, Math.min(item.stack, Math.trunc(raw))) : 0;
        for (let i = 0; i < count; i++) makeItem(list, def);
      }
    }
    if (!list.some(item => item.def === starterWeapon)) makeItem(list, starterWeapon);
    if (!quantities && !list.some(item => item.def === healingPotion)) makeItem(list, healingPotion);

    const weapon = list.find(item => item.def === inventory.equippedWeapon && items[item.def]?.kind === 'weapon')
      ?? list.find(item => item.def === starterWeapon);
    const relicState = normalizeRelics(saved);

    return {
      version,
      flags: normalizeFlags({
        foldSpecialty: saved?.foldSpecialty,
        firstEncounterCleared: saved?.firstEncounterCleared,
        keeperCleared: saved?.keeperCleared,
        chapterCleared: saved?.chapterCleared,
        ironWedge: saved?.ironWedge,
      }),
      inventory: {
        items: list,
        slots: { weapon: weapon.uid, relic: relicState.owned.includes(saved?.equipped) ? saved.equipped : null },
        collected: Array.isArray(inventory.collected) ? [...new Set(inventory.collected.filter(id => typeof id === 'string'))] : [],
      },
      relics: relicState,
    };
  }

  function normalize(saved) {
    const relicState = normalizeRelics(saved?.relics);
    const list = normalizeItems(saved?.inventory?.items);
    if (!list.some(item => item.def === starterWeapon)) makeItem(list, starterWeapon);
    const slots = saved?.inventory?.slots ?? {};
    const weapon = list.find(item => item.uid === slots.weapon && items[item.def]?.kind === 'weapon')
      ?? list.find(item => item.def === starterWeapon)
      ?? list.find(item => items[item.def]?.kind === 'weapon');
    return {
      version,
      flags: normalizeFlags(saved?.flags),
      inventory: {
        items: list,
        slots: { weapon: weapon.uid, relic: relicState.owned.includes(slots.relic) ? slots.relic : null },
        collected: Array.isArray(saved?.inventory?.collected)
          ? [...new Set(saved.inventory.collected.filter(id => typeof id === 'string'))] : [],
      },
      relics: relicState,
    };
  }

  function load() {
    const current = read(key);
    if (current && current.version === version) return normalize(current);
    if (current && current.inventory?.items === undefined) {
      // 旧结构被写到了新 key 里，同样按 v1 迁移。
      const migrated = migrateV1(current);
      save(migrated);
      return migrated;
    }
    if (current) return normalize(current);
    const legacy = read(legacyKey);
    if (legacy) {
      const migrated = migrateV1(legacy);
      save(migrated);
      return migrated;
    }
    return migrateV1(null);
  }

  function save(progress) {
    try {
      root.localStorage.setItem(key, JSON.stringify(progress));
      return true;
    } catch { return false; }
  }

  function countItem(inventory, def) {
    return inventory.items.reduce((count, item) => count + (item.def === def ? 1 : 0), 0);
  }

  function addItem(inventory, def, count = 1) {
    const item = items[def];
    if (!item || !Number.isFinite(count) || count <= 0) return 0;
    const added = Math.min(Math.trunc(count), Math.max(0, item.stack - countItem(inventory, def)));
    for (let i = 0; i < added; i++) makeItem(inventory.items, def);
    return added;
  }

  function removeItem(inventory, def, count = 1) {
    let removed = 0;
    while (removed < count) {
      const index = inventory.items.findIndex(item => item.def === def && item.uid !== inventory.slots?.weapon);
      if (index < 0) break;
      inventory.items.splice(index, 1);
      removed++;
    }
    return removed;
  }

  root.AdventureProgress = { load, save, countItem, addItem, removeItem };
})(globalThis);
