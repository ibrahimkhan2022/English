import { fbm, lerp, noise2, smoothstep } from './noise'

/**
 * The single continuous world. Every component asks this module where the
 * ground is, so the survey lines, crates, people and camera all sit on the
 * same landscape.
 */

export const WORLD = { size: 420, half: 210 }
export const WATER_Y = -2.4

export const FIELD = { x: 0, z: 0, r: 64 }
export const LAKE = { x: -82, z: -64, r: 46 }
export const CAMP = { x: 51, z: 21 }
export const FIRE = { x: 51, z: 22 }
export const TRUCK = { x: 29, z: 13 }
export const CRATES = { x: 24, z: 19 }
export const BASKET = { x: 43, z: 22 }
export const COVER = { x: 41.1, z: 24.7 }
export const PROTEST = { x: -62, z: 46 }

/** Survey grid cell size (world units). */
export const CELL = 24

/** The dirt road, as an XZ polyline from the south edge into the field. */
export const ROAD: [number, number][] = [
  [74, 160], [66, 110], [58, 70], [49, 42], [42, 30], [34, 19], [27, 11], [18, 5], [9, 1],
]

const dist = (x: number, z: number, p: { x: number; z: number }) => Math.hypot(x - p.x, z - p.z)

export function distToRoad(x: number, z: number): number {
  let best = Infinity
  for (let i = 0; i < ROAD.length - 1; i++) {
    const [ax, az] = ROAD[i]
    const [bx, bz] = ROAD[i + 1]
    const dx = bx - ax, dz = bz - az
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
    const d = Math.hypot(x - (ax + dx * t), z - (az + dz * t))
    if (d < best) best = d
  }
  return best
}

/** Lake distance with a noise-warped shoreline. */
export function lakeDistance(x: number, z: number): number {
  const d = dist(x, z, LAKE)
  const ang = Math.atan2(z - LAKE.z, x - LAKE.x)
  const warp = 1 + 0.22 * noise2(Math.cos(ang) * 1.3 + 4, Math.sin(ang) * 1.3 + 9)
  return d / warp
}

function rawHeight(x: number, z: number): number {
  let h = fbm(x * 0.0075, z * 0.0075, 4) * 10 + fbm(x * 0.03 + 11, z * 0.03 - 7, 2) * 1.7
  // berry barrens: gentle, open rolling ground
  const fieldMask = 1 - smoothstep(FIELD.r - 12, FIELD.r + 30, dist(x, z, FIELD))
  h = lerp(h, h * 0.38 + 1.2, fieldMask)
  // mountains rising toward the edge of the world (and framing the final diorama)
  const e = Math.max(Math.abs(x), Math.abs(z))
  const ridge = 1 - Math.abs(noise2(x * 0.011 + 3, z * 0.011 - 5))
  const mount = smoothstep(118, 196, e)
  h += mount * (9 + ridge * ridge * 34 + fbm(x * 0.03, z * 0.03, 3) * 5)
  // fall slightly at the very rim so the plinth edge reads cleanly
  h -= smoothstep(203, 210, e) * 6
  return h
}

const flatTargets = [
  { p: CAMP, r: 15, h: rawHeight(CAMP.x, CAMP.z) },
  { p: TRUCK, r: 9, h: rawHeight(TRUCK.x, TRUCK.z) },
  { p: CRATES, r: 8, h: rawHeight(CRATES.x, CRATES.z) },
  { p: PROTEST, r: 24, h: rawHeight(PROTEST.x, PROTEST.z) },
]

export function heightAt(x: number, z: number): number {
  let h = rawHeight(x, z)
  for (const f of flatTargets) {
    const m = 1 - smoothstep(f.r * 0.5, f.r, dist(x, z, f.p))
    h = lerp(h, f.h, m)
  }
  // the road is gently graded into the ground
  const rd = distToRoad(x, z)
  h -= (1 - smoothstep(1.5, 4, rd)) * 0.25
  // lake basin
  const ld = lakeDistance(x, z)
  const basin = 1 - smoothstep(LAKE.r * 0.45, LAKE.r * 1.05, ld)
  h = lerp(h, -8, basin)
  return h
}

export function inLake(x: number, z: number, margin = 0) {
  return lakeDistance(x, z) < LAKE.r * 0.95 + margin
}

export function distTo(x: number, z: number, p: { x: number; z: number }) {
  return dist(x, z, p)
}

/** Positions the camera passes close to the ground; trees are kept clear of them. */
export const CAMERA_CLEARINGS: { x: number; z: number; r: number }[] = [
  { x: -20, z: 36, r: 16 }, { x: 5, z: 32, r: 14 }, { x: 20, z: 34, r: 12 },
  { x: 34, z: 34, r: 12 }, { x: 30, z: 55, r: 14 }, { x: -40, z: 80, r: 18 },
  { x: -48, z: 70, r: 14 }, { x: -30, z: 86, r: 16 }, { x: 10, z: 70, r: 14 },
]
