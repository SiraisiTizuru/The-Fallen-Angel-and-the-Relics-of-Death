(function (root) {
  'use strict';

  function nextOpacity(previous, occluded, dt) {
    const target = occluded ? 0.28 : 1;
    if (previous === target) return previous;
    const next = previous + (target - previous) * (1 - Math.exp(-dt * (occluded ? 4.6 : 3.5)));
    return Math.abs(target - next) < 0.003 ? target : next;
  }

  function applyOpacity(meshes, materials, opacity) {
    const opaque = opacity === 1;
    for (const mesh of meshes) mesh.castShadow = opaque;
    for (const material of materials) {
      material.opacity = opacity;
      material.transparent = !opaque;
      material.depthWrite = opaque;
    }
  }

  root.AdventureOcclusion = { nextOpacity, applyOpacity };
})(globalThis);
