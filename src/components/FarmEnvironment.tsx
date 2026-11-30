import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  AdditiveBlending, BoxGeometry, BufferGeometry, CatmullRomCurve3, CylinderGeometry, DoubleSide,
  ExtrudeGeometry, Float32BufferAttribute, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  Object3D, PlaneGeometry, PointLight, RingGeometry, Shape, ConeGeometry, Vector3,
} from 'three'
import {
  BASKET, COVER, CRATES, FIRE, ROAD, TRUCK, heightAt,
} from '../world/heightfield'
import { mulberry32, range } from '../world/noise'
import { bendingFigure, basketGeometry, crateTexture, standingFigure, wickerTexture } from '../world/figures'
import { documentTexture, glowTexture } from '../world/textures'
import { LANES } from './BerryField'
import { scene, layer } from '../animation/sceneState'
import { globalUniforms } from '../animation/sceneTransitions'
import { COLORS } from '../data/palette'

const CRATE = { w: 0.62, h: 0.32, d: 0.42 }

function roadGeometry() {
  const curve = new CatmullRomCurve3(ROAD.map(([x, z]) => new Vector3(x, 0, z)))
  const n = 260
  const pos: number[] = [], along: number[] = [], uv: number[] = [], idx: number[] = []
  const w = 3.2
  const p = new Vector3(), t = new Vector3()
  for (let i = 0; i <= n; i++) {
    const u = i / n
    curve.getPointAt(u, p)
    curve.getTangentAt(u, t)
    const nx = -t.z, nz = t.x
    for (const s of [-1, 1]) {
      const x = p.x + nx * s * w * 0.5, z = p.z + nz * s * w * 0.5
      pos.push(x, heightAt(x, z) + 0.06, z)
      along.push(u)
      uv.push(s * 0.5 + 0.5, u * 60)
    }
    if (i < n) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3) }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('aAlong', new Float32BufferAttribute(along, 1))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

function cabinGeometry() {
  const shape = new Shape()
  shape.moveTo(-1.8, 0); shape.lineTo(1.8, 0); shape.lineTo(0, 1.1); shape.lineTo(-1.8, 0)
  const roof = new ExtrudeGeometry(shape, { depth: 3.2, bevelEnabled: false }).translate(0, 2.1, -1.6)
  return roof
}

export default function FarmEnvironment({ quality }: { quality: 'high' | 'low' }) {
  const high = quality === 'high'
  const truckRef = useRef<Group>(null)
  const fireLight = useRef<PointLight>(null)
  const basketLight = useRef<PointLight>(null)
  const flames = useRef<Group>(null)
  const workersRef = useRef<Group>(null)
  const fragmentRef = useRef<Mesh>(null)
  const last = useRef({ crates: -1, cover: -1, workers: -1 })

  const built = useMemo(() => {
    const rand = mulberry32(99)
    const wood = new MeshStandardMaterial({ color: COLORS.wood, roughness: 0.95 })
    const darkWood = new MeshStandardMaterial({ color: '#4a382c', roughness: 0.95 })
    const roofMat = new MeshStandardMaterial({ color: '#5b4c42', roughness: 0.9, side: DoubleSide })
    const windowMat = new MeshStandardMaterial({ color: '#1d1b19', emissive: '#e8a85e', emissiveIntensity: 0 })
    const figureMat = new MeshStandardMaterial({ color: '#1e2123', roughness: 0.85 })
    const crateMat = new MeshStandardMaterial({ map: crateTexture(), roughness: 0.9 })
    const berryTopMat = new MeshStandardMaterial({ color: '#27325c', roughness: 0.5 })
    const basketMat = new MeshStandardMaterial({ map: wickerTexture(), roughness: 0.9, side: DoubleSide })
    const truckMat = new MeshStandardMaterial({ color: '#7a4c3c', roughness: 0.65, metalness: 0.25 })
    const truckDark = new MeshStandardMaterial({ color: '#1b1c1d', roughness: 0.7 })
    const glassMat = new MeshStandardMaterial({ color: '#2c3a3f', roughness: 0.15, metalness: 0.4 })

    // road with a reveal along its length (from the field outward)
    const roadGeo = roadGeometry()
    const roadUniform = { value: 0 }
    const roadMat = new MeshStandardMaterial({ color: '#8b7356', roughness: 1, transparent: true })
    roadMat.onBeforeCompile = (s) => {
      s.uniforms.uReveal = roadUniform
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aAlong;\nvarying float vAlong;\nvarying vec2 vRoadUv;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlong = aAlong;\nvRoadUv = uv;')
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uReveal;\nvarying float vAlong;\nvarying vec2 vRoadUv;')
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float edge = smoothstep(0.0, 0.22, vRoadUv.x) * smoothstep(1.0, 0.78, vRoadUv.x);
          float rut = 1.0 - 0.18 * (smoothstep(0.24, 0.3, vRoadUv.x) * smoothstep(0.36, 0.3, vRoadUv.x) + smoothstep(0.64, 0.7, vRoadUv.x) * smoothstep(0.76, 0.7, vRoadUv.x));
          diffuseColor.rgb *= rut;
          float rev = smoothstep(1.0 - uReveal - 0.04, 1.0 - uReveal, vAlong);
          diffuseColor.a *= edge * rev;
          if (diffuseColor.a < 0.02) discard;`,
        )
    }

    // workers bent over the lanes, each with a basket
    const bendGeo = bendingFigure()
    const standGeo = standingFigure()
    const bGeo = basketGeometry()
    const workers: { x: number; z: number; y: number; rot: number; t: number; bend: boolean }[] = []
    for (let i = 0; i < 11; i++) {
      const lane = Math.floor(rand() * 15)
      const x = LANES.x0 + lane * LANES.spacing + LANES.spacing * 0.5
      const z = LANES.z0 + 4 + rand() * (LANES.z1 - LANES.z0 - 8)
      workers.push({ x, z, y: heightAt(x, z), rot: rand() * 0.6 - 0.3 + (rand() > 0.5 ? Math.PI : 0), t: i * 0.06, bend: i % 4 !== 0 })
    }

    // crates stacked by the truck (the harvest piling up)
    const crateGeo = new BoxGeometry(CRATE.w, CRATE.h, CRATE.d)
    const berryTopGeo = new BoxGeometry(CRATE.w * 0.86, 0.02, CRATE.d * 0.86)
    const crateSlots: { x: number; y: number; z: number; ry: number }[] = []
    const cols = 6, rows = 3, levels = 4
    const baseY = heightAt(CRATES.x, CRATES.z)
    for (let l = 0; l < levels; l++) {
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (l === 3 && (c + r) % 2 === 1) continue
          if (l === 2 && c === 5 && r === 2) continue
          crateSlots.push({
            x: CRATES.x + (c - cols / 2) * (CRATE.w + 0.05),
            z: CRATES.z + (r - rows / 2) * (CRATE.d + 0.06),
            y: baseY + CRATE.h * 0.5 + l * (CRATE.h + 0.01),
            ry: (rand() - 0.5) * 0.08,
          })
        }
      }
    }
    const crates = new InstancedMesh(crateGeo, crateMat, crateSlots.length)
    const crateTops = new InstancedMesh(berryTopGeo, berryTopMat, crateSlots.length)
    crates.castShadow = high
    crates.receiveShadow = true
    crates.frustumCulled = crateTops.frustumCulled = false

    // the stack that rises in front of the basket
    const dir = new Vector3(BASKET.x - 39.3, 0, BASKET.z - 27.6).normalize()
    const perp = new Vector3(-dir.z, 0, dir.x)
    const coverSlots: { x: number; y: number; z: number; ry: number; t: number }[] = []
    const coverBase = heightAt(COVER.x, COVER.z)
    for (let l = 0; l < 4; l++) {
      for (let c = 0; c < 4; c++) {
        if (l === 3 && c === 3) continue
        const off = (c - 1.5) * (CRATE.w + 0.04)
        coverSlots.push({
          x: COVER.x + perp.x * off,
          z: COVER.z + perp.z * off,
          y: coverBase + CRATE.h * 0.5 + l * (CRATE.h + 0.01),
          ry: Math.atan2(perp.x, perp.z) + Math.PI / 2 + (rand() - 0.5) * 0.08,
          t: l * 0.2 + c * 0.05,
        })
      }
    }
    const cover = new InstancedMesh(crateGeo, crateMat, coverSlots.length)
    const coverTops = new InstancedMesh(berryTopGeo, berryTopMat, coverSlots.length)
    cover.castShadow = high
    cover.frustumCulled = coverTops.frustumCulled = false

    // camp: small weathered cabins, a clothesline, a fire with seats
    const cabinBody = new BoxGeometry(3.2, 2.1, 3.0).translate(0, 1.05, 0)
    const cabinRoof = cabinGeometry()
    const doorGeo = new PlaneGeometry(0.8, 1.5)
    const winGeo = new PlaneGeometry(0.6, 0.5)
    const cabins = [
      { x: 47.5, z: 13.5, r: 0.55 }, { x: 57, z: 15.5, r: -0.25 }, { x: 58.5, z: 26.5, r: -1.2 }, { x: 52.5, z: 31, r: 2.6 },
    ].map((c) => ({ ...c, y: heightAt(c.x, c.z) }))

    const logGeo = new CylinderGeometry(0.09, 0.1, 1.1, 6).rotateZ(Math.PI / 2)
    const stoolGeo = new CylinderGeometry(0.26, 0.3, 0.45, 8).translate(0, 0.225, 0)
    const smallStoolGeo = new CylinderGeometry(0.15, 0.17, 0.24, 8).translate(0, 0.12, 0)
    const fireY = heightAt(FIRE.x, FIRE.z)
    const toCam = new Vector3(39.3 - FIRE.x, 0, 27.6 - FIRE.z).normalize()
    const baseAng = Math.atan2(toCam.z, toCam.x)
    const seats = [0.9, 2.2, 3.4, 4.6, 5.6].map((a, i) => {
      const ang = baseAng + a
      const r = 2.1
      const x = FIRE.x + Math.cos(ang) * r, z = FIRE.z + Math.sin(ang) * r
      return { x, z, y: heightAt(x, z), small: false, i }
    })
    const smallSeat = { x: FIRE.x + toCam.x * 2.0, z: FIRE.z + toCam.z * 2.0 }
    const smallY = heightAt(smallSeat.x, smallSeat.z)
    const flameGeo = new ConeGeometry(0.22, 0.8, 6).translate(0, 0.4, 0)
    const flameMat = new MeshBasicMaterial({ color: '#f0a24e', transparent: true, opacity: 0.9, blending: AdditiveBlending, depthWrite: false })
    const glowMat = new MeshBasicMaterial({ map: glowTexture(), color: '#f2b46a', transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false })
    const basketGlowMat = new MeshBasicMaterial({ map: glowTexture(), color: COLORS.gold, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false })
    const ringMat = new MeshBasicMaterial({ color: COLORS.gold, transparent: true, opacity: 0, side: DoubleSide, depthWrite: false })
    const ringGeo = new RingGeometry(0.34, 0.38, 40)
    const glowGeo = new PlaneGeometry(1, 1)

    // clothesline
    const lineA = new Vector3(54, heightAt(54, 27) , 27), lineB = new Vector3(60.5, heightAt(60.5, 21), 21)
    const clothMat = new MeshStandardMaterial({ color: '#cfc4ae', roughness: 1, side: DoubleSide })
    const clothGeo = new PlaneGeometry(0.6, 0.8)

    // a paper fragment lifting from the truck (carries the p.51 quotation)
    const fragMat = new MeshBasicMaterial({ map: documentTexture(), transparent: true, opacity: 0, side: DoubleSide, depthWrite: false })
    const fragGeo = new PlaneGeometry(0.9, 1.2)

    return {
      wood, darkWood, roofMat, windowMat, figureMat, crateMat, berryTopMat, basketMat, truckMat, truckDark, glassMat,
      roadGeo, roadMat, roadUniform, bendGeo, standGeo, bGeo, workers, crateGeo, berryTopGeo, crates, crateTops, crateSlots,
      cover, coverTops, coverSlots, cabinBody, cabinRoof, doorGeo, winGeo, cabins, logGeo, stoolGeo, smallStoolGeo,
      fireY, seats, smallSeat, smallY, flameGeo, flameMat, glowMat, basketGlowMat, ringMat, ringGeo, glowGeo,
      lineA, lineB, clothMat, clothGeo, fragMat, fragGeo,
    }
  }, [high])

  useEffect(() => () => {
    Object.values(built).forEach((v) => {
      if (v && typeof v === 'object' && 'dispose' in v && typeof (v as { dispose: unknown }).dispose === 'function') {
        ;(v as { dispose: () => void }).dispose()
      }
    })
  }, [built])

  const dummy = useMemo(() => new Object3D(), [])
  const truckY = heightAt(TRUCK.x, TRUCK.z)
  const truckRot = Math.atan2(ROAD[6][0] - ROAD[5][0], ROAD[6][1] - ROAD[5][1])
  const basketY = heightAt(BASKET.x, BASKET.z)

  useFrame((_, dt) => {
    const t = globalUniforms.uTime.value
    const farm = layer(scene.farm)
    built.roadUniform.value = farm
    if (truckRef.current) {
      const k = range(farm, 0.35, 1)
      truckRef.current.visible = k > 0.001
      truckRef.current.position.y = truckY - (1 - k) * 2.2
    }

    // crates accumulate one by one
    const cv = layer(scene.crates)
    if (Math.abs(cv - last.current.crates) > 0.0002) {
      last.current.crates = cv
      const n = built.crateSlots.length
      const f = cv * n
      built.crateSlots.forEach((s, i) => {
        const k = Math.max(0, Math.min(1, f - i))
        const drop = (1 - k) * 1.2
        dummy.position.set(s.x, s.y + drop, s.z)
        dummy.rotation.set(0, s.ry, 0)
        dummy.scale.setScalar(k < 0.001 ? 0.0001 : 0.6 + 0.4 * k)
        dummy.updateMatrix()
        built.crates.setMatrixAt(i, dummy.matrix)
        dummy.position.y += CRATE.h * 0.5
        dummy.updateMatrix()
        built.crateTops.setMatrixAt(i, dummy.matrix)
      })
      built.crates.instanceMatrix.needsUpdate = true
      built.crateTops.instanceMatrix.needsUpdate = true
      built.crates.visible = built.crateTops.visible = cv > 0.0005
    }

    // crates rise in front of the basket
    const cov = layer(scene.cover)
    if (Math.abs(cov - last.current.cover) > 0.0002) {
      last.current.cover = cov
      built.coverSlots.forEach((s, i) => {
        const k = range(cov, s.t, s.t + 0.35)
        const e = 1 - Math.pow(1 - k, 3)
        dummy.position.set(s.x, s.y + (1 - e) * 1.0, s.z)
        dummy.rotation.set(0, s.ry, 0)
        dummy.scale.setScalar(k < 0.001 ? 0.0001 : 1)
        dummy.updateMatrix()
        built.cover.setMatrixAt(i, dummy.matrix)
        dummy.position.y += CRATE.h * 0.5
        dummy.updateMatrix()
        built.coverTops.setMatrixAt(i, dummy.matrix)
      })
      built.cover.instanceMatrix.needsUpdate = true
      built.coverTops.instanceMatrix.needsUpdate = true
      built.cover.visible = built.coverTops.visible = cov > 0.0005
    }

    // workers appear in the lanes, with a slow picking motion
    const wv = scene.workers
    if (workersRef.current) {
      workersRef.current.children.forEach((child, i) => {
        const w = built.workers[i]
        const k = range(wv, w.t, w.t + 0.4)
        child.visible = k > 0.001
        child.scale.setScalar(Math.max(0.0001, k))
        child.position.y = w.y + Math.sin(t * 1.3 + i * 1.7) * 0.03
        child.rotation.x = w.bend ? Math.sin(t * 0.9 + i) * 0.05 : 0
      })
    }

    // camp life at dusk: fire, warm windows
    const life = scene.campLife
    const flicker = 0.82 + Math.sin(t * 11.3) * 0.08 + Math.sin(t * 17.9 + 1) * 0.06 + Math.sin(t * 5.1) * 0.05
    if (fireLight.current) fireLight.current.intensity = life * 7 * flicker
    built.windowMat.emissiveIntensity = life * 0.9
    built.flameMat.opacity = Math.min(1, life * 1.2) * 0.85
    built.glowMat.opacity = life * 0.5 * flicker
    if (flames.current) {
      flames.current.visible = life > 0.01
      flames.current.children.forEach((f, i) => {
        f.scale.set(1, (0.7 + 0.35 * Math.sin(t * 9 + i * 2.1)) * life, 1)
      })
    }

    // the lone basket and the empty seat
    const bv = scene.basket
    if (basketLight.current) basketLight.current.intensity = bv * 9
    built.basketGlowMat.opacity = bv * 0.35
    built.ringMat.opacity = scene.emptyPlace * 0.75 * (0.85 + 0.15 * Math.sin(t * 1.4))

    // the p.51 paper fragment
    const fr = scene.fragment
    if (fragmentRef.current) {
      const vis = fr > 0.001 && fr < 1.999
      fragmentRef.current.visible = vis
      if (vis) {
        const up = Math.min(fr, 1)
        const out = Math.max(0, fr - 1)
        fragmentRef.current.position.set(TRUCK.x - 1.2, truckY + 1.6 + up * 1.6 + out * 2.5, TRUCK.z + 1.4)
        fragmentRef.current.rotation.set(-0.2 + Math.sin(t * 0.7) * 0.1, 0.6 + t * 0.15, Math.sin(t * 0.9) * 0.1)
        built.fragMat.opacity = Math.min(1, up * 2) * (1 - out)
      }
    }
    void dt
  })

  const b = built
  const sw = b.smallSeat
  const clothPts = [0.25, 0.45, 0.7].map((f) => new Vector3().copy(b.lineA).lerp(b.lineB, f))

  return (
    <group>
      <mesh geometry={b.roadGeo} material={b.roadMat} receiveShadow />

      {/* truck */}
      <group ref={truckRef} position={[TRUCK.x, truckY, TRUCK.z]} rotation-y={truckRot}>
        <mesh material={b.truckDark} position={[0, 0.55, 0]} castShadow><boxGeometry args={[1.7, 0.25, 4.6]} /></mesh>
        <mesh material={b.truckMat} position={[0, 1.15, 1.05]} castShadow><boxGeometry args={[1.75, 1.0, 1.25]} /></mesh>
        <mesh material={b.glassMat} position={[0, 1.38, 1.69]}><boxGeometry args={[1.5, 0.42, 0.02]} /></mesh>
        <mesh material={b.truckMat} position={[0, 0.95, 2.05]} castShadow><boxGeometry args={[1.65, 0.62, 0.95]} /></mesh>
        <mesh material={b.wood} position={[0, 0.85, -1.1]} castShadow><boxGeometry args={[1.8, 0.12, 2.6]} /></mesh>
        <mesh material={b.wood} position={[0.86, 1.15, -1.1]}><boxGeometry args={[0.06, 0.5, 2.6]} /></mesh>
        <mesh material={b.wood} position={[-0.86, 1.15, -1.1]}><boxGeometry args={[0.06, 0.5, 2.6]} /></mesh>
        {[[-0.85, 1.75], [0.85, 1.75], [-0.85, -1.4], [0.85, -1.4]].map(([x, z], i) => (
          <mesh key={i} material={b.truckDark} position={[x, 0.4, z]} rotation-z={Math.PI / 2} castShadow>
            <cylinderGeometry args={[0.4, 0.4, 0.28, 12]} />
          </mesh>
        ))}
        {[[-0.45, -0.4], [0.3, -0.4], [-0.45, -1.0], [0.3, -1.6], [-0.1, -2.1]].map(([x, z], i) => (
          <group key={i} position={[x, 0.91 + CRATE.h / 2 + (i === 4 ? CRATE.h : 0), z]}>
            <mesh geometry={b.crateGeo} material={b.crateMat} castShadow />
            <mesh geometry={b.berryTopGeo} material={b.berryTopMat} position-y={CRATE.h / 2} />
          </group>
        ))}
      </group>

      <primitive object={b.crates} />
      <primitive object={b.crateTops} />
      <primitive object={b.cover} />
      <primitive object={b.coverTops} />

      {/* workers in the lanes */}
      <group ref={workersRef}>
        {b.workers.map((w, i) => (
          <group key={i} position={[w.x, w.y, w.z]} rotation-y={w.rot} visible={false}>
            <mesh geometry={w.bend ? b.bendGeo : b.standGeo} material={b.figureMat} castShadow />
            <mesh geometry={b.bGeo} material={b.basketMat} position={[0.45, 0, 0.55]} scale={0.9} castShadow />
          </group>
        ))}
      </group>

      {/* the workers' camp */}
      {b.cabins.map((c, i) => (
        <group key={i} position={[c.x, c.y - 0.05, c.z]} rotation-y={c.r}>
          <mesh geometry={b.cabinBody} material={b.wood} castShadow receiveShadow />
          <mesh geometry={b.cabinRoof} material={b.roofMat} castShadow />
          <mesh geometry={b.doorGeo} material={b.darkWood} position={[-0.6, 0.75, 1.51]} />
          <mesh geometry={b.winGeo} material={b.windowMat} position={[0.75, 1.25, 1.51]} />
        </group>
      ))}
      {[b.lineA, b.lineB].map((p, i) => (
        <mesh key={i} material={b.darkWood} position={[p.x, p.y + 0.9, p.z]} castShadow><boxGeometry args={[0.1, 1.8, 0.1]} /></mesh>
      ))}
      {clothPts.map((p, i) => (
        <mesh key={i} geometry={b.clothGeo} material={b.clothMat} position={[p.x, p.y + 1.35, p.z]} rotation-y={Math.atan2(b.lineB.x - b.lineA.x, b.lineB.z - b.lineA.z) + Math.PI / 2} />
      ))}

      {/* fire, seats and the empty child-sized place */}
      <group position={[FIRE.x, b.fireY, FIRE.z]}>
        {[0, 1.05, 2.1].map((r, i) => <mesh key={i} geometry={b.logGeo} material={b.darkWood} rotation-y={r} position-y={0.08} castShadow />)}
        <group ref={flames}>
          {[[0, 0], [0.15, 0.1], [-0.12, 0.08]].map(([x, z], i) => (
            <mesh key={i} geometry={b.flameGeo} material={b.flameMat} position={[x, 0.1, z]} scale={[1 - i * 0.25, 1, 1 - i * 0.25]} />
          ))}
        </group>
        <mesh geometry={b.glowGeo} material={b.glowMat} rotation-x={-Math.PI / 2} position-y={0.05} scale={7} />
        <pointLight ref={fireLight} color="#f0a050" intensity={0} distance={18} decay={1.6} position={[0, 1.0, 0]} />
      </group>
      {b.seats.map((s) => <mesh key={s.i} geometry={b.stoolGeo} material={b.darkWood} position={[s.x, s.y, s.z]} castShadow />)}
      <mesh geometry={b.smallStoolGeo} material={b.wood} position={[sw.x, b.smallY, sw.z]} castShadow />
      <mesh geometry={b.ringGeo} material={b.ringMat} position={[sw.x, b.smallY + 0.03, sw.z]} rotation-x={-Math.PI / 2} />

      {/* the lone basket */}
      <group position={[BASKET.x, basketY, BASKET.z]}>
        <mesh geometry={b.bGeo} material={b.basketMat} rotation-y={0.4} castShadow receiveShadow />
        <mesh geometry={b.glowGeo} material={b.basketGlowMat} rotation-x={-Math.PI / 2} position-y={0.03} scale={3.2} />
        <pointLight ref={basketLight} color={COLORS.gold} intensity={0} distance={9} decay={1.5} position={[-2.6, 1.8, 3.8]} />
      </group>

      <mesh ref={fragmentRef} geometry={b.fragGeo} material={b.fragMat} visible={false} />
    </group>
  )
}

