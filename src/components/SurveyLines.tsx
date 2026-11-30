import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  BoxGeometry, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, LineBasicMaterial,
  LineSegments, Mesh, MeshStandardMaterial, Object3D, PlaneGeometry, ShaderMaterial, UniformsLib, UniformsUtils,
  MeshBasicMaterial,
} from 'three'
import { CELL, heightAt, inLake, WORLD } from '../world/heightfield'
import { mulberry32, range } from '../world/noise'
import { documentTexture } from '../world/textures'
import { scene, layer } from '../animation/sceneState'
import { COLORS } from '../data/palette'
import { grade } from '../animation/sceneTransitions'

/* ---------------- survey ribbons (drawn on, later broken into lines of text) ---------------- */

const ribbonVertex = /* glsl */ `
  #include <fog_pars_vertex>
  attribute float aAlong;
  attribute float aSide;
  varying float vAlong;
  varying float vSide;
  void main(){
    vAlong = aAlong;
    vSide = aSide;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`

const ribbonFragment = /* glsl */ `
  #include <fog_pars_fragment>
  uniform float uProgress, uTextify, uOpacity, uLen, uLight;
  uniform vec3 uColor, uTextColor;
  varying float vAlong;
  varying float vSide;
  float h1(float n){ return fract(sin(n * 91.7) * 43758.5453); }
  void main(){
    if (vAlong > uProgress) discard;
    float s = abs(vSide);
    float core = 1.0 - smoothstep(0.06, 0.2, s);
    float glow = pow(1.0 - s, 2.0) * 0.32;
    float a = max(core, glow);
    float tip = exp(-pow((uProgress - vAlong) * uLen / 2.5, 2.0)) * (1.0 - step(0.995, uProgress));
    // "lines of text": three rows of word-like dashes
    float pos = vAlong * uLen;
    float row = floor((vSide * 0.5 + 0.5) * 3.0);
    float rowMask = step(0.3, fract((vSide * 0.5 + 0.5) * 3.0)) * (1.0 - step(0.7, fract((vSide * 0.5 + 0.5) * 3.0)));
    float wsz = 2.6;
    float wp = pos + row * 1.37;
    float word = floor(wp / wsz);
    float inWord = step(fract(wp / wsz), 0.4 + 0.5 * h1(word + row * 17.0));
    float text = rowMask * inWord * 0.85;
    float alpha = mix(a, text, uTextify) + tip * 0.9;
    vec3 col = (mix(uColor, uTextColor, uTextify) + tip * 0.6) * uLight;
    gl_FragColor = vec4(col, alpha * uOpacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`

function ribbonGeometry(ax: number, az: number, bx: number, bz: number, width: number) {
  const len = Math.hypot(bx - ax, bz - az)
  const steps = Math.ceil(len / 1.5)
  const nx = -(bz - az) / len, nz = (bx - ax) / len
  const pos: number[] = [], along: number[] = [], side: number[] = [], idx: number[] = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const x = ax + (bx - ax) * t, z = az + (bz - az) * t
    for (const sd of [-1, 1]) {
      const px = x + nx * sd * width * 0.5, pz = z + nz * sd * width * 0.5
      pos.push(px, heightAt(px, pz) + 0.22, pz)
      along.push(t)
      side.push(sd)
    }
    if (i < steps) {
      const k = i * 2
      idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('aAlong', new Float32BufferAttribute(along, 1))
  g.setAttribute('aSide', new Float32BufferAttribute(side, 1))
  g.setIndex(idx)
  return { g, len }
}

const E = WORLD.half - 6
const RIBBONS: [number, number, number, number][] = [
  [-E, -72, E, -72], [-E, -24, E, -24], [-E, 72, E, 72],
  [-96, -E, -96, E], [-24, -E, -24, E], [72, -E, 72, E],
]

/* ---------------- fences ---------------- */
const FENCES: [number, number, number, number][] = [
  [-48, -48, -48, 24], [-48, -48, 48, -48], [-24, 48, 24, 48], [72, -24, 72, 48], [-96, -24, -48, -24],
]

/* ---------------- floating property diagrams ---------------- */
const DIAGRAM_CELLS: [number, number][] = [[-48, -24], [0, -48], [24, 0], [-24, 24], [-72, 0], [48, -24]]

export default function SurveyLines({ quality }: { quality: 'high' | 'low' }) {
  const high = quality === 'high'
  const lastMarkers = useRef(-1)
  const lastFences = useRef(-1)
  const diagramGroup = useRef<Group>(null)
  const docRefs = useRef<(Mesh | null)[]>([])

  const ribbons = useMemo(() => {
    return RIBBONS.map(([ax, az, bx, bz]) => {
      const { g, len } = ribbonGeometry(ax, az, bx, bz, 1.3)
      const m = new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        fog: true,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        uniforms: UniformsUtils.merge([
          UniformsLib.fog,
          {
            uProgress: { value: 0 }, uTextify: { value: 0 }, uOpacity: { value: 1 }, uLen: { value: len }, uLight: { value: 1 },
            uColor: { value: new Color(COLORS.gold) }, uTextColor: { value: new Color(COLORS.parchment) },
          },
        ]),
        vertexShader: ribbonVertex,
        fragmentShader: ribbonFragment,
      })
      const mesh = new Mesh(g, m)
      mesh.renderOrder = 2
      mesh.frustumCulled = false
      return mesh
    })
  }, [])

  const markers = useMemo(() => {
    const pts: { x: number; z: number; y: number; t: number }[] = []
    for (let x = -96; x <= 96; x += CELL) {
      for (let z = -96; z <= 96; z += CELL) {
        const r = Math.hypot(x, z)
        if (r > 125 || inLake(x, z, 3)) continue
        pts.push({ x, z, y: heightAt(x, z), t: (r / 125) * 0.6 })
      }
    }
    const geo = new BoxGeometry(0.32, 1.7, 0.32).translate(0, 0.85, 0)
    const mat = new MeshStandardMaterial({ color: '#e9e2d2', roughness: 0.6, emissive: COLORS.gold, emissiveIntensity: 0.25 })
    const mesh = new InstancedMesh(geo, mat, pts.length)
    mesh.castShadow = high
    mesh.frustumCulled = false
    return { pts, mesh, geo, mat }
  }, [high])

  const fences = useMemo(() => {
    const posts: { x: number; z: number; y: number; t: number }[] = []
    const rails: { x: number; z: number; y: number; len: number; rot: number; t: number; h: number }[] = []
    FENCES.forEach(([ax, az, bx, bz], li) => {
      const len = Math.hypot(bx - ax, bz - az)
      const n = Math.floor(len / 3)
      const rot = Math.atan2(bz - az, bx - ax)
      for (let k = 0; k <= n; k++) {
        const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n
        if (inLake(x, z, 1)) continue
        const t = li * 0.09 + (k / n) * 0.45
        posts.push({ x, z, y: heightAt(x, z), t })
        if (k < n) {
          const x2 = ax + ((bx - ax) * (k + 0.5)) / n, z2 = az + ((bz - az) * (k + 0.5)) / n
          const y2 = heightAt(x2, z2)
          for (const h of [0.55, 1.05]) rails.push({ x: x2, z: z2, y: y2, len: len / n, rot, t: t + 0.04, h })
        }
      }
    })
    const postGeo = new BoxGeometry(0.18, 1.35, 0.18).translate(0, 0.675, 0)
    const railGeo = new BoxGeometry(1, 0.08, 0.06)
    const mat = new MeshStandardMaterial({ color: COLORS.wood, roughness: 0.95 })
    const postMesh = new InstancedMesh(postGeo, mat, posts.length)
    const railMesh = new InstancedMesh(railGeo, mat, rails.length)
    postMesh.castShadow = railMesh.castShadow = high
    postMesh.frustumCulled = railMesh.frustumCulled = false
    return { posts, rails, postMesh, railMesh, postGeo, railGeo, mat }
  }, [high])

  const diagrams = useMemo(() => {
    const v: number[] = []
    DIAGRAM_CELLS.forEach(([x0, z0], i) => {
      const y = 0
      const x1 = x0 + CELL, z1 = z0 + CELL
      const yy = y + i * 2.5
      // outline
      v.push(x0, yy, z0, x1, yy, z0, x1, yy, z0, x1, yy, z1, x1, yy, z1, x0, yy, z1, x0, yy, z1, x0, yy, z0)
      // hatching
      for (let k = 1; k < 6; k++) {
        const f = k / 6
        v.push(x0 + CELL * f, yy, z0, x0, yy, z0 + CELL * f)
        v.push(x1, yy, z0 + CELL * f, x0 + CELL * f, yy, z1)
      }
      // corner ticks dropping toward the land
      for (const [cx, cz] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) v.push(cx, yy, cz, cx, yy - 4, cz)
    })
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(v, 3))
    const m = new LineBasicMaterial({ color: COLORS.gold, transparent: true, opacity: 0, depthWrite: false })
    const lines = new LineSegments(g, m)
    lines.frustumCulled = false
    return { lines, g, m }
  }, [])

  const docs = useMemo(() => {
    const rand = mulberry32(5)
    const tex = documentTexture()
    const geo = new PlaneGeometry(9, 12)
    return Array.from({ length: 7 }, (_, i) => {
      const x = -60 + rand() * 120
      const z = -55 + rand() * 90
      const mat = new MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, side: DoubleSide, depthWrite: false })
      return { x, z, ground: heightAt(x, z), rx: rand() * 0.6 - 1.2, rz: rand() * 6, spin: (rand() - 0.5) * 2, t: i * 0.065, geo, mat }
    })
  }, [])

  useEffect(() => () => {
    ribbons.forEach((r) => { r.geometry.dispose(); (r.material as ShaderMaterial).dispose() })
    markers.geo.dispose(); markers.mat.dispose(); markers.mesh.dispose()
    fences.postGeo.dispose(); fences.railGeo.dispose(); fences.mat.dispose(); fences.postMesh.dispose(); fences.railMesh.dispose()
    diagrams.g.dispose(); diagrams.m.dispose()
    docs.forEach((d) => d.mat.dispose()); docs[0]?.geo.dispose()
  }, [ribbons, markers, fences, diagrams, docs])

  const dummy = useMemo(() => new Object3D(), [])

  useFrame(() => {
    // ribbons draw on, staggered
    const sv = layer(scene.survey)
    ribbons.forEach((r, i) => {
      const u = (r.material as ShaderMaterial).uniforms
      u.uProgress.value = range(sv, i * 0.07, i * 0.07 + 0.6)
      u.uTextify.value = scene.textify
      u.uOpacity.value = 0.9
      u.uLight.value = 0.38 + 0.62 * Math.min(1, grade.sunIntensity / 2.6)
      r.visible = u.uProgress.value > 0.0005
    })

    // boundary markers rise from the soil
    const mv = layer(scene.markers)
    if (Math.abs(mv - lastMarkers.current) > 0.0005) {
      lastMarkers.current = mv
      markers.pts.forEach((p, i) => {
        const k = range(mv, p.t, p.t + 0.4)
        const e = 1 - Math.pow(1 - k, 3)
        dummy.position.set(p.x, p.y - 1.8 * (1 - e), p.z)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(1, Math.max(0.0001, e), 1)
        dummy.updateMatrix()
        markers.mesh.setMatrixAt(i, dummy.matrix)
      })
      markers.mesh.instanceMatrix.needsUpdate = true
      markers.mesh.visible = mv > 0.001
    }

    // fences form out of the ground
    const fv = layer(scene.fences)
    if (Math.abs(fv - lastFences.current) > 0.0005) {
      lastFences.current = fv
      fences.posts.forEach((p, i) => {
        const k = range(fv, p.t, p.t + 0.25)
        dummy.position.set(p.x, p.y - 1.4 * (1 - k), p.z)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(1, Math.max(0.0001, k), 1)
        dummy.updateMatrix()
        fences.postMesh.setMatrixAt(i, dummy.matrix)
      })
      fences.rails.forEach((r, i) => {
        const k = range(fv, r.t, r.t + 0.25)
        dummy.position.set(r.x, r.y + r.h * k, r.z)
        dummy.rotation.set(0, -r.rot, 0)
        dummy.scale.set(Math.max(0.0001, r.len * k), 1, 1)
        dummy.updateMatrix()
        fences.railMesh.setMatrixAt(i, dummy.matrix)
      })
      fences.postMesh.instanceMatrix.needsUpdate = true
      fences.railMesh.instanceMatrix.needsUpdate = true
      fences.postMesh.visible = fences.railMesh.visible = fv > 0.001
    }

    // faint property diagrams hovering over the land
    const dv = layer(scene.diagrams)
    diagrams.m.opacity = dv * 0.55
    diagrams.lines.visible = dv > 0.001
    if (diagramGroup.current) diagramGroup.current.position.y = 20 + (1 - dv) * 8

    // land documents drift down and sink into the ground
    docs.forEach((d, i) => {
      const mesh = docRefs.current[i]
      if (!mesh) return
      const k = range(scene.docs, d.t, d.t + 0.55)
      const visible = k > 0 && k < 1
      mesh.visible = visible
      if (!visible) return
      const y = d.ground + 55 * Math.pow(1 - k, 1.6) - 1.5 * k
      mesh.position.set(d.x + Math.sin(k * 4 + i) * 4, y, d.z + Math.cos(k * 3 + i) * 3)
      mesh.rotation.set(d.rx * (1 - k) - Math.PI / 2 * k, d.rz + d.spin * k, 0)
      d.mat.opacity = Math.min(1, k * 6) * (1 - range(k, 0.82, 1)) * 0.92
    })
  })

  return (
    <group>
      {ribbons.map((r, i) => <primitive key={i} object={r} />)}
      <primitive object={markers.mesh} />
      <primitive object={fences.postMesh} />
      <primitive object={fences.railMesh} />
      <group ref={diagramGroup}><primitive object={diagrams.lines} /></group>
      {docs.map((d, i) => (
        <mesh key={i} ref={(m) => { docRefs.current[i] = m }} geometry={d.geo} material={d.mat} visible={false} />
      ))}
    </group>
  )
}
