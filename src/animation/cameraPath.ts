import { Vector3 } from 'three'
import { BASKET, COVER, CAMP, PROTEST, TRUCK, CRATES, heightAt } from '../world/heightfield'

/**
 * Cinematic camera keyframes on the master 0..100 timeline.
 * `pos`/`look` y values are relative to the ground when `rel` is set, so low
 * shots hug the terrain. Positions are blended with a Catmull-Rom spline so
 * the path never has corners, and each segment is gently eased so the camera
 * "settles" where text needs to be read.
 */
interface Key {
  at: number
  pos: [number, number, number]
  look: [number, number, number]
  rel?: boolean
  fov?: number
}

const K: Key[] = [
  // 01 LAND — high, dark aerial; slow descent and forward drift
  { at: 0, pos: [10, 150, 190], look: [0, 10, -60], fov: 42 },
  { at: 5, pos: [6, 92, 140], look: [-8, 6, -60], fov: 42 },
  { at: 10, pos: [-6, 44, 96], look: [-16, 4, -40], fov: 44 },
  { at: 14, pos: [-10, 34, 76], look: [-10, 2, -30], fov: 44 },
  // 02 OWNERSHIP — rising into a rigid, near-axis-aligned overhead view
  { at: 19, pos: [-4, 62, 70], look: [0, 0, -12], fov: 44 },
  { at: 24, pos: [0, 118, 44], look: [0, 0, -6], fov: 42 },
  { at: 27.5, pos: [2, 122, 40], look: [2, 0, -4], fov: 42 },
  // 03 LABOUR — descend to the field, then a slow lateral track toward the truck
  { at: 31.5, pos: [-22, 13, 36], look: [-4, 1.5, 4], rel: true, fov: 46 },
  { at: 36, pos: [-4, 8.5, 30], look: [14, 1.5, 6], rel: true, fov: 46 },
  { at: 41, pos: [12, 7, 30], look: [TRUCK.x, 1.4, TRUCK.z], rel: true, fov: 46 },
  { at: 45, pos: [26, 6, 35], look: [CAMP.x - 4, 1.2, CAMP.z], rel: true, fov: 46 },
  // 04 LOSS — toward the camp, down to the lone basket, crates obscure it, pull away
  { at: 49, pos: [35, 3.2, 31], look: [BASKET.x, 0.5, BASKET.z], rel: true, fov: 42 },
  { at: 52.5, pos: [39.6, 1.7, 27.2], look: [BASKET.x - 0.3, 1.05, BASKET.z + 0.4], rel: true, fov: 38 },
  { at: 55.5, pos: [38.9, 1.75, 28.2], look: [COVER.x - 0.2, 1.0, COVER.z + 0.2], rel: true, fov: 40 },
  { at: 58, pos: [35, 4.5, 32], look: [CRATES.x + 5, 1.2, CRATES.z + 1], rel: true, fov: 42 },
  { at: 61.5, pos: [30, 17, 56], look: [CAMP.x - 2, 1, CAMP.z], rel: true, fov: 44 },
  // 05 RESISTANCE — travel away from the farm, rise and rotate toward the gathering
  { at: 65, pos: [8, 30, 74], look: [-30, 3, 44], rel: true, fov: 44 },
  { at: 69, pos: [-34, 15, 80], look: [PROTEST.x - 6, 3, PROTEST.z + 4], rel: true, fov: 42 },
  { at: 73.5, pos: [-47, 8.5, 69], look: [PROTEST.x - 6, 3.2, PROTEST.z + 3], rel: true, fov: 40 },
  // 06 PERCEPTION — the crowd is pushed back, then returns to the foreground
  { at: 77, pos: [-38, 22, 98], look: [PROTEST.x, 1, PROTEST.z - 2], rel: true, fov: 40 },
  { at: 81, pos: [-36, 25, 104], look: [PROTEST.x, 1, PROTEST.z - 2], rel: true, fov: 40 },
  { at: 85, pos: [-46, 9, 72], look: [PROTEST.x - 2, 6.5, PROTEST.z], rel: true, fov: 42 },
  // 07 CONSEQUENCES — a slow dramatic pullback until the world is a miniature exhibit
  { at: 88.5, pos: [-24, 52, 132], look: [-20, 4, 30], fov: 42 },
  { at: 93, pos: [20, 420, 470], look: [0, -14, 10], fov: 38 },
  { at: 100, pos: [120, 720, 760], look: [0, -46, 46], fov: 34 },
]

const pts: Vector3[] = []
const looks: Vector3[] = []
for (const k of K) {
  const p = new Vector3(...k.pos)
  const l = new Vector3(...k.look)
  if (k.rel) {
    p.y += heightAt(p.x, p.z)
    l.y += heightAt(l.x, l.z)
  }
  pts.push(p)
  looks.push(l)
}

function catmull(p0: Vector3, p1: Vector3, p2: Vector3, p3: Vector3, t: number, out: Vector3) {
  const t2 = t * t, t3 = t2 * t
  out.set(
    0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
    0.5 * (2 * p1.z + (-p0.z + p2.z) * t + (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * t2 + (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * t3),
  )
  return out
}

/** Sample camera position, look target and fov at master progress p (0..100). */
export function sampleCamera(p: number, outPos: Vector3, outLook: Vector3): number {
  const n = K.length
  if (p <= K[0].at) { outPos.copy(pts[0]); outLook.copy(looks[0]); return K[0].fov ?? 42 }
  if (p >= K[n - 1].at) { outPos.copy(pts[n - 1]); outLook.copy(looks[n - 1]); return K[n - 1].fov ?? 42 }
  let i = 0
  while (i < n - 2 && p > K[i + 1].at) i++
  const u = (p - K[i].at) / (K[i + 1].at - K[i].at)
  // half linear, half smoothstep: continuous motion that still settles
  const s = u * u * (3 - 2 * u)
  const e = u * 0.45 + s * 0.55
  const i0 = Math.max(0, i - 1), i3 = Math.min(n - 1, i + 2)
  catmull(pts[i0], pts[i], pts[i + 1], pts[i3], e, outPos)
  catmull(looks[i0], looks[i], looks[i + 1], looks[i3], e, outLook)
  // never dip under the hills between keyframes
  const g = heightAt(outPos.x, outPos.z) + 0.9
  if (outPos.y < g) outPos.y = g
  const f0 = K[i].fov ?? 42, f1 = K[i + 1].fov ?? 42
  return f0 + (f1 - f0) * e
}
