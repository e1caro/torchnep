// Reading the map files of assets/map (made by tools/map/build.py), and going between a level's metres and real latitude and longitude.
const RAD = Math.PI / 180, cache = new Map();

export async function loadMap(id) {
  if (!cache.has(id)) cache.set(id, fetch(new URL(`../assets/map/${id}.json`, import.meta.url)).then(r => { if (!r.ok) throw new Error(`map ${id}: ${r.status}`); return r.json(); }));
  try { return await cache.get(id); } catch (e) { cache.delete(id); throw e; }
}
/** A place in the level -> [lat, lon]. */
export function toReal(map, x, z) { const r = map.rot * RAD, c = Math.cos(r), s = Math.sin(r), X = x - map.at[0], Z = z - map.at[1], e = X * c - Z * s, k = X * s + Z * c; return [map.anchor[0] - k / 110950, map.anchor[1] + e / (111320 * Math.cos(map.anchor[0] * RAD))]; }
/** [lat, lon] -> a place in the level, { x, z }. */
export function fromReal(map, lat, lon) { const r = map.rot * RAD, c = Math.cos(r), s = Math.sin(r), e = (lon - map.anchor[1]) * 111320 * Math.cos(map.anchor[0] * RAD), k = (map.anchor[0] - lat) * 110950; return { x: e * c + k * s + map.at[0], z: -e * s + k * c + map.at[1] }; }
