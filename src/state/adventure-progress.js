(function (root) {
  'use strict';

  const key = 'relics-of-death.adventure.v1';
  const { relics, memories, items, starterWeapon, healingPotion } = root.AdventureContent;

  function loadInventory(saved) {
    const quantities = Object.fromEntries(Object.entries(items).map(([id, item]) => {
      const count = saved?.quantities?.[id];
      return [id, Number.isFinite(count) ? Math.max(0, Math.min(item.stack, Math.trunc(count))) : 0];
    }));
    quantities[starterWeapon] = 1;
    if (!saved?.quantities) quantities[healingPotion] = 1;
    const weapon = saved?.equippedWeapon;
    return {
      quantities,
      equippedWeapon: quantities[weapon] > 0 && items[weapon]?.kind === 'weapon' ? weapon : starterWeapon,
      collected: Array.isArray(saved?.collected) ? [...new Set(saved.collected.filter(id => typeof id === 'string'))] : [],
    };
  }

  function load() {
    let saved;
    try { saved = JSON.parse(root.localStorage.getItem(key)); }
    catch { saved = null; }
    const owned = Object.keys(relics).filter(id => Array.isArray(saved?.owned) && saved.owned.includes(id));
    const discovered = Object.keys(memories).filter(id => Array.isArray(saved?.discovered) && saved.discovered.includes(id));
    const fragments = {};
    for (const id of Object.keys(relics)) {
      fragments[id] = Math.max(0, Math.min(root.AdventureContent.fragmentsToUnlock, Math.trunc(saved?.fragments?.[id]) || 0));
    }
    return {
      owned, discovered, fragments,
      inventory: loadInventory(saved?.inventory),
      equipped: owned.includes(saved?.equipped) ? saved.equipped : null,
      chapterCleared: saved?.chapterCleared === true,
      foldSpecialty: saved?.foldSpecialty === 'seam' ? 'seam' : 'blade',
      firstEncounterCleared: saved?.firstEncounterCleared === true,
      keeperCleared: saved?.keeperCleared === true,
      ironWedge: saved?.ironWedge === 'installed' ? 'installed' : saved?.ironWedge === 'owned' ? 'owned' : null,
    };
  }

  function save(progress) {
    try {
      root.localStorage.setItem(key, JSON.stringify(progress));
      return true;
    } catch { return false; }
  }

  root.AdventureProgress = { load, save };
})(globalThis);
