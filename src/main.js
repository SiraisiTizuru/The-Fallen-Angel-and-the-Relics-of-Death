(async function () {
  'use strict';

  async function loadScripts(paths) {
    for (const path of paths) {
      await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = path;
        script.onload = resolve;
        script.onerror = () => reject(new Error('无法加载 ' + path));
        document.head.append(script);
      });
    }
  }

  const url = new URL(location.href);
  const query = url.searchParams;
  // The well route is temporarily parked while the chapel leads to the DEMO.
  if (query.get('map') === 'hollow-well-village' || query.has('well')) {
    query.delete('map');
    query.delete('well');
    query.delete('at');
    if (query.get('view') === 'plan') query.delete('view');
    location.replace(url.href);
    return;
  }
  const preview = query.get('view') === 'skills';
  const scene = preview ? 'skills' : 'ash-crossing';
  const sceneContent = document.getElementById('scene-' + scene).content.cloneNode(true);
  const app = document.getElementById('app');

  if (preview) {
    document.body.classList.remove('adventure');
    document.getElementById('adventure-styles').media = 'not all';
    document.getElementById('preview-styles').media = 'all';
    document.title = '鹤允 · 折界动画预演';
    app.append(sceneContent);
    await loadScripts(['data/gameplay/heyun-actions.js', 'src/rendering/heyun-sprites.js', 'src/tools/heyun-ability-preview.js']);
    return;
  }

  document.body.dataset.map = scene;
  app.append(document.getElementById('game-shell').content.cloneNode(true), sceneContent);
  const title = '灰烬渡口';
  document.getElementById('cv').setAttribute('aria-label', title + '游戏场景');
  document.title = title + ' · 堕落天使与死亡圣器';

  await loadScripts([
    'src/vendor/three.min.js',
    'src/rendering/bake.js',
    'src/rendering/adventure-occlusion.js',
    'data/gameplay/heyun-actions.js',
    'src/rendering/heyun-sprites.js',
    'data/gameplay/adventure-content.js',
    'src/state/adventure-progress.js',
    'src/ui/adventure-hud.js',
    'src/ui/adventure-inventory.js',
  ]);

  const floor = Number(query.get('floor'));
  if (Number.isInteger(floor) && floor >= 1 && floor <= 40) {
    await loadScripts([
      'data/levels/ash-dungeon.js',
      'src/world/levels/ash-dungeon.js',
    ]);
    window.activeAshDungeon = AshDungeon.get(floor, query.get('from') === 'below');
  } else {
    await loadScripts(['assets/art/maps/ash-crossing/scenery.js', 'src/world/levels/tent-homes.js', 'src/ui/tent-homes.js']);
  }

  await loadScripts([
    'src/world/tile-world.js',
    'data/levels/ash-crossing.js',
    'src/world/levels/ash-crossing.js',
    'src/input/adventure-input.js',
    'src/world/adventure-world.js',
    'src/ui/ash-crossing-hud.js',
    'src/gameplay/combat-geometry.js',
    'src/rendering/combat-effects.js',
    'assets/art/monsters/movement/manifest.js',
    'src/rendering/monster-models.js',
    'src/gameplay/adventure-combat.js',
  ]);
  const world = window.__OCTO;
  mountAdventureHud(world);
  mountAshCrossingHud(world, world.adventureMap);
  world.setCombat(await mountAdventureCombat(world, world.adventureMap, loadScripts));
  world.start();
})().catch(error => {
  const notice = document.getElementById('log') ?? document.getElementById('startup-message');
  notice.textContent = '游戏启动失败。请刷新页面重试。';
  notice.hidden = false;
  console.error(error);
});
