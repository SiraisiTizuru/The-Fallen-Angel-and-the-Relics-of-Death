(function () {
  'use strict';

  const world = window.__OCTO;
  if (!world) return;

  mountAdventureHud(world);
  if (document.body.dataset.map === 'ash-crossing' && window.AshCrossing) {
    mountAshCrossingHud(world, window.AshCrossing);
  }
  world.start();
})();
