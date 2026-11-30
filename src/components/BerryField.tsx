import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BoxGeometry, Color, IcosahedronGeometry, InstancedMesh, MeshStandardMaterial, Object3D, SphereGeometry, Vector3 } from 'three'
import { FIELD, CAMP, TRUCK, CRATES, heightAt, inLake, distToRoad, distTo } from '../world/heightfield'
import { fbm, mulberry32, smoothstep, range } from '../world/noise'
import { withWind } from '../world/materials'
import { grade } from '../animation/sceneTransitions'
import { scene, layer } from '../animation/sceneState'

/** Picking lanes: the field divided by string lines on stakes (Phase 3). */
export const LANES = { x0: -30, x1: 20, z0: -24, z1: 20, spacing: 3.2, seg: 8.8 }

export default function BerryField({ quality }: { quality: 'high' | 'low' }) {
  const high = quality === 'high'
  const lastLanes = useRef(-1)

  const built = useMemo(() => {
    const rand = mulberry32(77)
    const dummy = new Object3D()

    // wild lowbush blueberries: low, spreading clumps
    const bushGeo = new IcosahedronGeometry(1, 1)
    const p = bushGeo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const v = new Vector3(p.getX(i), p.getY(i), p.getZ(i))
      const k = 1 + Math.sin(v.x * 5.1 + v.z * 3.3) * 0.13 + Math.cos(v.y * 6.2) * 0.08
      p.setXYZ(i, v.x * k, Math.max(-0.1, v.y * k * 0.55), v.z * k)
    }
    bushGeo.computeVertexNormals()
    const bushMat = withWind(new MeshStandardMaterial({ color: '#ffffff', roughness: 0.85, flatShading: true }), 0.06, 0.6)
    const bCount = high ? 9000 : 3000
    const bushes = new InstancedMesh(bushGeo, bushMat, bCount)
    const berryGeo = new SphereGeometry(1, 6, 4)
    const berryMat = new MeshStandardMaterial({ color: '#2d3a6e', roughness: 0.35, metalness: 0.05 })
    const perBush = 3
    const berries = new InstancedMesh(berryGeo, berryMat, bCount * perBush)
    const palette = ['#2f4a33', '#3a5638', '#44583a', '#4d5c3b', '#57493a', '#5e4336', '#344a3a']
    const c = new Color()
    let n = 0, bn = 0, tries = 0
    while (n < bCount && tries < bCount * 8) {
      tries++
      const ang = rand() * Math.PI * 2
      const rad = Math.sqrt(rand()) * (FIELD.r + 8)
      const x = FIELD.x + Math.cos(ang) * rad
      const z = FIELD.z + Math.sin(ang) * rad
      if (inLake(x, z, 2) || distToRoad(x, z) < 2.4) continue
      if (distTo(x, z, CAMP) < 13 || distTo(x, z, TRUCK) < 5 || distTo(x, z, CRATES) < 5) continue
      const patch = fbm(x * 0.06, z * 0.06, 2)
      if (rand() > 0.55 + patch * 0.7) continue
      const s = 0.22 + rand() * 0.3
      const y = heightAt(x, z)
      dummy.position.set(x, y, z)
      dummy.rotation.set(0, rand() * Math.PI, 0)
      dummy.scale.set(s * (1.3 + rand() * 0.9), s * 0.85, s * (1.3 + rand() * 0.9))
      dummy.updateMatrix()
      bushes.setMatrixAt(n, dummy.matrix)
      c.set(palette[Math.floor(smoothstep(-0.6, 0.6, patch + (rand() - 0.5) * 0.6) * (palette.length - 0.01))])
      bushes.setColorAt(n, c)
      n++
      for (let k = 0; k < perBush; k++) {
        const a = rand() * Math.PI * 2
        const rr = s * (0.5 + rand() * 0.5)
        dummy.position.set(x + Math.cos(a) * rr, y + s * 0.42 + rand() * s * 0.12, z + Math.sin(a) * rr)
        dummy.scale.setScalar(0.045 + rand() * 0.025)
        dummy.updateMatrix()
        berries.setMatrixAt(bn++, dummy.matrix)
      }
    }
    bushes.count = n
    berries.count = bn
    bushes.receiveShadow = true
    bushes.castShadow = high

    // picking lanes: stakes and string segments
    const stakeGeo = new BoxGeometry(0.07, 1, 0.07).translate(0, 0.5, 0)
    const stakeMat = new MeshStandardMaterial({ color: '#7a6450', roughness: 0.9 })
    const stringGeo = new BoxGeometry(1, 0.018, 0.018)
    const stringMat = new MeshStandardMaterial({ color: '#e9e1cf', emissive: '#e4ba7a', emissiveIntensity: 0.18, roughness: 0.7 })
    const stakes: { x: number; z: number; y: number; t: number }[] = []
    const strings: { a: Vector3; b: Vector3; t: number }[] = []
    let lane = 0
    for (let x = LANES.x0; x <= LANES.x1 + 0.01; x += LANES.spacing, lane++) {
      let prev: Vector3 | null = null
      let k = 0
      for (let z = LANES.z0; z <= LANES.z1 + 0.01; z += LANES.seg, k++) {
        const y = heightAt(x, z)
        const t = lane * 0.04 + k * 0.015
        stakes.push({ x, z, y, t })
        const top = new Vector3(x, y + 0.5, z)
        if (prev) strings.push({ a: prev, b: top, t })
        prev = top
      }
    }
    const stakeMesh = new InstancedMesh(stakeGeo, stakeMat, stakes.length)
    const stringMesh = new InstancedMesh(stringGeo, stringMat, strings.length)
    stakeMesh.castShadow = high
    stakeMesh.frustumCulled = false
    stringMesh.frustumCulled = false
    return { bushes, berries, stakeMesh, stringMesh, stakes, strings, mats: [bushMat, berryMat, stakeMat, stringMat], geos: [bushGeo, berryGeo, stakeGeo, stringGeo] }
  }, [high])

  useEffect(() => () => {
    built.mats.forEach((m) => m.dispose())
    built.geos.forEach((g) => g.dispose())
    ;[built.bushes, built.berries, built.stakeMesh, built.stringMesh].forEach((m) => m.dispose())
  }, [built])

  const dummy = useMemo(() => new Object3D(), [])
  const mid = useMemo(() => new Vector3(), [])

  useFrame(() => {
    ;(built.mats[0] as MeshStandardMaterial).color.copy(grade.foliage)
    const v = layer(scene.lanes)
    if (Math.abs(v - lastLanes.current) < 0.0005) return
    lastLanes.current = v
    const span = 0.5
    built.stakes.forEach((s, i) => {
      const k = range(v, s.t, s.t + span * 0.6)
      dummy.position.set(s.x, s.y - (1 - k) * 1.0, s.z)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.set(1, Math.max(0.0001, k), 1)
      dummy.updateMatrix()
      built.stakeMesh.setMatrixAt(i, dummy.matrix)
    })
    built.strings.forEach((s, i) => {
      const k = range(v, s.t + 0.05, s.t + span)
      const len = s.a.distanceTo(s.b)
      mid.copy(s.a).lerp(s.b, k * 0.5)
      dummy.position.copy(mid)
      dummy.lookAt(s.b)
      dummy.rotateY(Math.PI / 2)
      dummy.scale.set(Math.max(0.0001, len * k), 1, 1)
      dummy.updateMatrix()
      built.stringMesh.setMatrixAt(i, dummy.matrix)
    })
    built.stakeMesh.instanceMatrix.needsUpdate = true
    built.stringMesh.instanceMatrix.needsUpdate = true
    built.stakeMesh.visible = v > 0.001
    built.stringMesh.visible = v > 0.001
  })

  return (
    <group>
      <primitive object={built.bushes} />
      <primitive object={built.berries} />
      <primitive object={built.stakeMesh} />
      <primitive object={built.stringMesh} />
    </group>
  )
}
