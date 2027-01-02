export const clamp = (n, low, high) => Math.max(low, Math.min(n, high));
export const bearing = yaw => ((yaw % 360) + 360) % 360;

export function pose({ x, z, h = 35, yaw = 0, pitch = -20 }) {
  if (![x, z, h, yaw, pitch].every(n => (typeof n === 'number' || typeof n === 'string' && n.trim()) && Number.isFinite(+n))) return null;
  return { x: +x, z: +z, h: clamp(+h, 1.5, 10000), yaw: bearing(+yaw), pitch: clamp(+pitch, -90, 90) };
}

// Bearings are clockwise from north (-Z), independent of the vertical viewing angle.
export function move(pos, keys, yaw, distance) {
  const f = keys.has('KeyW') - keys.has('KeyS'), r = keys.has('KeyD') - keys.has('KeyA'), u = keys.has('Space') - keys.has('KeyC');
  const a = yaw * Math.PI / 180, d = distance / (Math.hypot(f, r, u) || 1);
  pos.x += (f * Math.sin(a) + r * Math.cos(a)) * d;
  pos.z += (r * Math.sin(a) - f * Math.cos(a)) * d;
  pos.y += u * d;
}
