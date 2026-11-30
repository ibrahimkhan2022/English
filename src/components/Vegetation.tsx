import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, DodecahedronGeometry,
  Float32BufferAttribute, InstancedMesh, MeshStandardMaterial, Object3D, DoubleSide,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {
  WORLD, FIELD, CAMP, PROTEST, TRUCK, CRATES, BASKET, CAMERA_CLEARINGS, heightAt, inLake, distToRoad, distTo,
} from '../world/heightfield'
import { fbm, mulberry32, smoothstep } from '../world/noise'
import { withWind } from '../world/materials'
import { grade } from '../animation/sceneTransitions'

/* ------------------------------------------------------------------ */
/* Geometry                                                            */
/* ------------------------------------------------------------------ */

function colorize(g: BufferGeometry, hex: string) {
  const c = new Color(hex)
  const n = g.attributes.position.count
  const arr = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b }
  g.setAttribute('color', new BufferAttribute(arr, 3))
  return g
}

/** A stylised pine: trunk and three stacked, slightly irregular cones (unit height ≈ 1). */
function pineGeometry() {
  const parts: BufferGeometry[] = []
  const trunk = new CylinderGeometry(0.025, 0.04, 0.22, 5).translate(0, 0.11, 0)
  parts.push(colorize(trunk.toNonIndexed(), '#3d2f25'))
  const tiers = [
    { r: 0.25, h: 0.42, y: 0.34, c: '#1d3429' },
    { r: 0.19, h: 0.36, y: 0.56, c: '#213b31' },
    { r: 0.12, h: 0.3, y: 0.78, c: '#294538' },
  ]
  for (const t of tiers) {
    const cone = new ConeGeometry(t.r, t.h, 7, 1).translate(0, t.y, 0).toNonIndexed()
    const p = cone.attributes.position
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i)
      if (y < t.y) {
        p.setX(i, p.getX(i) * (1 + Math.sin(i * 1.7) * 0.12))
        p.setZ(i, p.getZ(i) * (1 + Math.cos(i * 2.3) * 0.12))
        p.setY(i, y - 0.03)
      }
    }
    parts.push(colorize(cone, t.c))
  }
  const g = mergeGeometries(parts)!
  g.computeVertexNormals()
  return g
}

/** A single tapered grass blade, height 1. */
function bladeGeometry() {
  const g = new BufferGeometry()
  const w = 0.05
  const verts = [
    -w, 0, 0, w, 0, 0, -w * 0.7, 0.45, 0.02, w * 0.7, 0.45, 0.02, -w * 0.3, 0.8, 0.06, w * 0.3, 0.8, 0.06, 0, 1, 0.12,
  ]
  const idx = [0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6]
  const cols: number[] = []
  const base = new Color('#3e5436'), tip = new Color('#b9b07a')
  for (let i = 0; i < verts.length / 3; i++) {
    const t = verts[i * 3 + 1]
    const c = base.clone().lerp(tip, t)
    cols.push(c.r, c.g, c.b)
  }
  g.setAttribute('position', new Float32BufferAttribute(verts, 3))
  g.setAttribute('color', new Float32BufferAttribute(cols, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/* ------------------------------------------------------------------ */
/* Placement                                                           */
/* ------------------------------------------------------------------ */

function treeAllowed(x: number, z: number, r: () => number) {
  const e = Math.max(Math.abs(x), Math.abs(z))
  if (e > WORLD.half - 4) return false
  const y = heightAt(x, z)
  if (y > 62) return false
  if (inLake(x, z, 4)) return false
  const df = distTo(x, z, FIELD)
  if (df < FIELD.r - 4) return false
  if (df < FIELD.r + 14 && r() > smoothstep(FIELD.r - 4, FIELD.r + 14, df)) return false
  if (distTo(x, z, CAMP) < 19 || distTo(x, z, PROTEST) < 26) return false
  if (distTo(x, z, TRUCK) < 10 || distTo(x, z, CRATES) < 9) return false
  if (distToRoad(x, z) < 6) return false
  for (const c of CAMERA_CLEARINGS) if (distTo(x, z, c) < c.r) return false
  // forest density from noise, thinner on high rock
  const dens = smoothstep(-0.25, 0.35, fbm(x * 0.012 + 40, z * 0.012 - 13, 3)) * (1 - smoothstep(38, 60, y))
  return r() < 0.25 + dens * 0.75
}

interface Props { quality: 'high' | 'low' }

export default function Vegetation({ quality }: Props) {
  const high = quality === 'high'

  const { nearTrees, farTrees, grass, rocks, mats, geos } = useMemo(() => {
    const rand = mulberry32(2024)
    const dummy = new Object3D()
    const treeGeo = pineGeometry()
    const treeMat = withWind(
      new MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: true }),
      0.03, 1,
    )

    // --- trees ---
    const target = high ? 3200 : 1300
    const near: number[][] = []
    const far: number[][] = []
    let tries = 0
    while (near.length + far.length < target && tries < target * 12) {
      tries++
      const x = (rand() - 0.5) * WORLD.size
      const z = (rand() - 0.5) * WORLD.size
      if (!treeAllowed(x, z, rand)) continue
      const s = 7 + rand() * 9 + (Math.max(Math.abs(x), Math.abs(z)) > 150 ? -2 : 0)
      const rec = [x, heightAt(x, z) - 0.2, z, s, rand() * Math.PI * 2, 0.85 + rand() * 0.3]
      if (Math.hypot(x, z) < 135) near.push(rec)
      else far.push(rec)
    }
    const makeTrees = (list: number[][], cast: boolean) => {
      const m = new InstancedMesh(treeGeo, treeMat, list.length)
      const col = new Color()
      list.forEach((t, i) => {
        dummy.position.set(t[0], t[1], t[2])
        dummy.rotation.set(0, t[4], 0)
        dummy.scale.set(t[3] * t[5], t[3], t[3] * t[5])
        dummy.updateMatrix()
        m.setMatrixAt(i, dummy.matrix)
        col.setHSL(0.36 + rand() * 0.06, 0.25 + rand() * 0.15, 0.82 + rand() * 0.3)
        m.setColorAt(i, col)
      })
      m.castShadow = cast
      m.receiveShadow = true
      m.instanceMatrix.needsUpdate = true
      return m
    }
    const nearTrees = makeTrees(near, high)
    const farTrees = makeTrees(far, false)

    // --- grass: concentrated where the camera comes close to the ground ---
    const bladeGeo = bladeGeometry()
    const grassMat = withWind(
      new MeshStandardMaterial({ vertexColors: true, roughness: 1, side: DoubleSide }),
      0.32, 1,
    )
    const gCount = high ? 64000 : 15000
    const zones = [
      { x0: -48, x1: 66, z0: -8, z1: 50, w: 0.55 },
      { x0: 30, x1: 66, z0: 4, z1: 40, w: 0.2 },
      { x0: -88, x1: -30, z0: 26, z1: 92, w: 0.25 },
    ]
    const grass = new InstancedMesh(bladeGeo, grassMat, gCount)
    const gc = new Color()
    let placed = 0
    tries = 0
    while (placed < gCount && tries < gCount * 6) {
      tries++
      const zr = rand()
      const zone = zr < zones[0].w ? zones[0] : zr < zones[0].w + zones[1].w ? zones[1] : zones[2]
      const x = zone.x0 + rand() * (zone.x1 - zone.x0)
      const z = zone.z0 + rand() * (zone.z1 - zone.z0)
      if (inLake(x, z, 1)) continue
      if (distToRoad(x, z) < 2.2) continue
      if (distTo(x, z, CRATES) < 4 || distTo(x, z, TRUCK) < 4.5) continue
      const n = fbm(x * 0.08, z * 0.08, 2)
      if (rand() > 0.55 + n * 0.6) continue
      const nearCamp = Math.min(distTo(x, z, BASKET), distTo(x, z, CAMP))
      const s = (0.26 + rand() * 0.38) * (nearCamp < 14 ? 0.32 + 0.68 * smoothstep(5, 14, nearCamp) : 1)
      dummy.position.set(x, heightAt(x, z) - 0.05, z)
      dummy.rotation.set((rand() - 0.5) * 0.4, rand() * Math.PI, (rand() - 0.5) * 0.4)
      dummy.scale.set(s * 1.6, s, s * 1.6)
      dummy.updateMatrix()
      grass.setMatrixAt(placed, dummy.matrix)
      gc.setHSL(0.15 + rand() * 0.09, 0.28, 0.85 + rand() * 0.3)
      grass.setColorAt(placed, gc)
      placed++
    }
    grass.count = placed
    grass.receiveShadow = true
    grass.instanceMatrix.needsUpdate = true

    // --- rocks ---
    const rockGeo = new DodecahedronGeometry(1, 0)
    const rockMat = new MeshStandardMaterial({ color: '#77796f', roughness: 0.95, flatShading: true })
    const rCount = high ? 260 : 120
    const rocks = new InstancedMesh(rockGeo, rockMat, rCount)
    for (let i = 0; i < rCount; i++) {
      let x = 0, z = 0
      for (let k = 0; k < 20; k++) {
        x = (rand() - 0.5) * WORLD.size * 0.9
        z = (rand() - 0.5) * WORLD.size * 0.9
        if (!inLake(x, z, -6) && distToRoad(x, z) > 4 && distTo(x, z, CAMP) > 14 && distTo(x, z, PROTEST) > 20) break
      }
      const s = 0.4 + rand() * rand() * 3
      dummy.position.set(x, heightAt(x, z) - s * 0.3, z)
      dummy.rotation.set(rand() * 3, rand() * 3, rand() * 3)
      dummy.scale.set(s * (1 + rand()), s * 0.7, s)
      dummy.updateMatrix()
      rocks.setMatrixAt(i, dummy.matrix)
    }
    rocks.castShadow = high
    rocks.receiveShadow = true

    return {
      nearTrees, farTrees, grass, rocks,
      mats: [treeMat, grassMat, rockMat],
      geos: [treeGeo, bladeGeo, rockGeo],
    }
  }, [high])

  useEffect(() => () => {
    mats.forEach((m) => m.dispose())
    geos.forEach((g) => g.dispose())
    ;[nearTrees, farTrees, grass, rocks].forEach((m) => m.dispose())
  }, [mats, geos, nearTrees, farTrees, grass, rocks])

  useFrame(() => {
    ;(mats[0] as MeshStandardMaterial).color.copy(grade.foliage)
    ;(mats[1] as MeshStandardMaterial).color.copy(grade.foliage)
  })

  return (
    <group>
      <primitive object={nearTrees} />
      <primitive object={farTrees} />
      <primitive object={grass} />
      <primitive object={rocks} />
    </group>
  )
}
