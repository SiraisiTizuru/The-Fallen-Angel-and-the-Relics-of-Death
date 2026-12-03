(function (root) {
  'use strict';

  const key = 'relics-of-death.adventure.v1';
  const { relics, memories } = root.AdventureContent;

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
      equipped: owned.includes(saved?.equipped) ? saved.equipped : null,
      chapterCleared: saved?.chapterCleared === true,
      foldSpecialty: saved?.foldSpecialty === 'seam' ? 'seam' : 'blade',
      firstEncounterCleared: saved?.firstEncounterCleared === true,
      keeperCleared: saved?.keeperCleared === true,
      ironWedge: saved?.ironWedge 