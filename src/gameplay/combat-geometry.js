'use strict';

const CombatGeometry = (() => {
  const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const dot = (a, b) => a.x * b.x + a.z * b.z;
  const offset = (p, dx, dz) => ({ x: p.x + dx, z: p.z + dz });
  const along = (p, facing, amount) => offset(p, facing.x * amount, facing.z * amount);
  function direction(a, b, fallback = { x: 0, z: 1 }) {
    const d = distance(a, b);
    return d > 0.001 ? { x: (b.x - a.x) / d, z: (b.z - a.z) / d } : fallback;
  }
  function rotate(facing, angle) {
    const c = Math.cos(angle), s = Math.sin(angle);
    return { x: facing.x * c - facing.z * s, z: facing.x * s + facing.z * c };
  }
  function segmentDistance(point, start, end) {
    const dx = end.x - start.x, dz = end.z - start.z;
    const length = dx * dx + dz * dz;
    const t = length ? Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.z - start.z) * dz) / length)) : 0;
    return distance(point, offset(start, t * dx, t * dz));
  }
  function overlaps(origin, facing, shape, victim, radius = 0) {
    const d = distance(origin, victim);
    if (shape.radius) return d - radius <= shape.radius && d + radius >= (shape.inner ?? 0);
    const dx = victim.x - origin.x, dz = victim.z - origin.z;
    const forward = dx * facing.x + dz * facing.z;
    const cross = Math.abs(dx * facing.z - dz * facing.x);
    if (shape.width) {
      const frontGap = Math.max(-forward, 0, forward - shape.range);
      return Math.hypot(frontGap, Math.max(0, cross - shape.width)) <= radius;
    }
    if (Math.atan2(cross, forward) <= shape.cone) return d <= shape.range + radius;
    return [shape.cone, -shape.cone].some(angle =>
      segmentDistance(victim, origin, along(origin, rotate(facing, angle), shape.range)) <= radius);
  }
  function trace(start, end, passable, interval = 0.2) {
    const steps = Math.ceil(distance(start, end) / interval);
    let last = start;
    for (let step = 1; step <= steps; step++) {
      const t = step / steps;
      const point = offset(start, (end.x - start.x) * t, (end.z - start.z) * t);
      if (!passable(point)) break;
      last = point;
    }
    return last;
  }
  return { distance, dot, offset, along, direction, rotate, segmentDistance, overlaps, trace };
})();
