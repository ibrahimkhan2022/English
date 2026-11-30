import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import {
  AdditiveBlending, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, InstancedMesh, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, Points, PointsMaterial, Texture, Vector3,
} from 'three'
import { PROTEST, heightAt } from '../world/heightfield'
import { mulberry32, range } from '../world/noise'
import { standingFigure } from '../world/figures'
import { documentTexture, glowTexture, mapTexture, newspaperTexture } from '../world/textures'
import { scene, ui } from '../animation/sceneState'
import { globalUniforms } from '../animation/sceneTransitions'
import { COLORS } from '../data/palette'

/** Word anchors above the gathering for the cursor-driven reveal (Phase 5). */
const WORD_OFFSETS: [number, number, number][] = [[-9, 6.5, 2], [-3, 8.5, -3], [4, 7.2, 3], [10, 8, -2]]

export default function ProtestEnvironment({ quality }: { quality: 'high' | 'low' }) {
  const high = quality === 'high'
  const crowdRef = useRef<InstancedMesh>(null)
  const paperRefs = useRef<(Mesh | null)[]>([])
  const motesRef = useRef<Points>(null)
  const last = useRef(-1)
  const { camera, size } = useThree()

  const built = useMemo(() => {
    const rand = mulberry32(314)
    const geo = standingFigure()
    const mat = new MeshStandardMaterial({ color: '#2a2e31', roughness: 0.8, emissive: COLORS.fadedGold, emissiveIntensity: 0 })
    const count = high ? 170 : 90
    const people: { x: number; y: number; z: number; ry: number; s: number; t: number; lean: number }[] = []
    const face = Math.atan2(-40 - PROTEST.x, 79 - PROTEST.z)
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2
      const r = Math.pow(rand(), 0.7)
      const x = PROTEST.x + Math.cos(a) * r * 15
      const z = PROTEST.z + Math.sin(a) * r * 9
      people.push({
        x, z, y: heightAt(x, z),
        ry: face + (rand() - 0.5) * 0.9,
        s: 0.88 + rand() * 0.22,
        t: r * 0.55 + rand() * 0.25,
        lean: (rand() - 0.5) * 0.08,
      })
    }
    const crowd = new InstancedMesh(geo, mat, count)
    crowd.castShadow = high
    crowd.frustumCulled = false

    // rising motes of light: the voices and presence of the gathering
    const moteCount = high ? 260 : 120
    const mp = new Float32Array(moteCount * 3)
    const seeds = new Float32Array(moteCount)
    for (let i = 0; i < moteCount; i++) {
      const a = rand() * Math.PI * 2, r = Math.sqrt(rand())
      mp[i * 3] = PROTEST.x + Math.cos(a) * r * 14
      mp[i * 3 + 1] = 0
      mp[i * 3 + 2] = PROTEST.z + Math.sin(a) * r * 8
      seeds[i] = rand()
    }
    const moteGeo = new BufferGeometry()
    moteGeo.setAttribute('position', new Float32BufferAttribute(mp, 3))
    const moteMat = new PointsMaterial({
      map: glowTexture(), color: COLORS.gold, size: 0.9, transparent: true, opacity: 0,
      depthWrite: false, blending: AdditiveBlending, sizeAttenuation: true,
    })
    const baseY = heightAt(PROTEST.x, PROTEST.z)

    // newspaper pages, maps and documents drifting through space (Phase 5)
    const texes: Texture[] = [newspaperTexture(), mapTexture(), documentTexture()]
    const paperGeo = new PlaneGeometry(2.6, 3.4)
    const papers = Array.from({ length: high ? 18 : 10 }, (_, i) => {
      const f = i / (high ? 18 : 10)
      const x = 24 - f * 74 + (rand() - 0.5) * 10
      const z = 50 + rand() * 26
      const y = heightAt(x, z) + 7 + rand() * 16
      const mat = new MeshBasicMaterial({ map: texes[i % 3], transparent: true, opacity: 0, side: DoubleSide, depthWrite: false })
      return { x, y, z, t: f * 0.62, rx: rand() * 6, ry: rand() * 6, spin: 0.6 + rand(), mat }
    })

    return { geo, mat, crowd, people, moteGeo, moteMat, seeds, baseY, paperGeo, papers }
  }, [high])

  useEffect(() => () => {
    built.geo.dispose(); built.mat.dispose(); built.crowd.dispose()
    built.moteGeo.dispose(); built.moteMat.dispose(); built.paperGeo.dispose()
    built.papers.forEach((p) => p.mat.dispose())
  }, [built])

  const dummy = useMemo(() => new Object3D(), [])
  const v = useMemo(() => new Vector3(), [])
  const dark = useMemo(() => new Color('#0f1112'), [])
  const base = useMemo(() => new Color('#2a2e31'), [])

  useFrame(() => {
    const t = globalUniforms.uTime.value
    const pv = scene.protest

    // the gathering forms, front to back
    if (crowdRef.current && (Math.abs(pv - last.current) > 0.0003 || pv > 0)) {
      last.current = pv
      built.people.forEach((p, i) => {
        const k = range(pv, p.t, p.t + 0.3)
        const e = 1 - Math.pow(1 - k, 2)
        dummy.position.set(p.x, p.y - 1.8 * (1 - e), p.z)
        dummy.rotation.set(p.lean + Math.sin(t * 0.8 + i) * 0.015, p.ry, 0)
        dummy.scale.setScalar(k < 0.001 ? 0.0001 : p.s)
        dummy.updateMatrix()
        crowdRef.current!.setMatrixAt(i, dummy.matrix)
      })
      crowdRef.current.instanceMatrix.needsUpdate = true
      crowdRef.current.visible = pv > 0.001
    }

    // pushed into the background by the bartender's words, then restored
    built.mat.color.copy(base).lerp(dark, scene.pushback)
    built.mat.emissiveIntensity = scene.voices * 0.07

    // voices rising
    const vo = scene.voices
    built.moteMat.opacity = vo * 0.85
    if (motesRef.current) {
      motesRef.current.visible = vo > 0.001
      if (vo > 0.001) {
        const pos = built.moteGeo.attributes.position as Float32BufferAttribute
        for (let i = 0; i < pos.count; i++) {
          const s = built.seeds[i]
          const life = (t * 0.06 + s) % 1
          pos.setY(i, built.baseY + 1.6 + life * 14 * (0.6 + s * 0.6))
        }
        pos.needsUpdate = true
      }
    }

    // drifting papers
    const pp = scene.papers
    built.papers.forEach((p, i) => {
      const m = paperRefs.current[i]
      if (!m) return
      const k = range(pp, p.t, p.t + 0.38)
      const vis = k > 0 && k < 1
      m.visible = vis
      if (!vis) return
      m.position.set(p.x - k * 16, p.y + Math.sin(k * 6 + i) * 1.5 + k * 4, p.z + Math.cos(k * 4 + i) * 2)
      m.rotation.set(p.rx + k * p.spin * 2, p.ry + k * p.spin * 3, Math.sin(t + i) * 0.2)
      p.mat.opacity = Math.sin(Math.PI * k) * 0.95
    })

    // project the word anchors so the DOM words sit above the crowd
    const cw = scene.cursorWords
    for (let i = 0; i < WORD_OFFSETS.length; i++) {
      const el = ui.wordEls[i]
      if (!el) continue
      if (cw <= 0.001) {
        if (el.style.opacity !== '0') el.style.opacity = '0'
        continue
      }
      const o = WORD_OFFSETS[i]
      v.set(PROTEST.x + o[0], built.baseY + o[1], PROTEST.z + o[2]).project(camera)
      const x = (v.x * 0.5 + 0.5) * size.width
      const y = (-v.y * 0.5 + 0.5) * size.height
      let prox: number
      if (ui.pointer.moved) {
        const d = Math.hypot(ui.pointer.x - x, ui.pointer.y - y)
        prox = 1 - range(d, 70, 260)
      } else {
        prox = 0.5 + 0.5 * Math.sin(t * 0.9 + i * 1.7)
      }
      const op = cw * (0.1 + 0.9 * prox)
      el.style.opacity = op.toFixed(3)
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${(0.94 + prox * 0.06).toFixed(3)})`
      el.style.letterSpacing = `${(0.5 - prox * 0.22).toFixed(3)}em`
      el.style.filter = `blur(${((1 - prox) * 3).toFixed(2)}px)`
    }
  })

  return (
    <group>
      <primitive ref={crowdRef} object={built.crowd} />
      <points ref={motesRef} geometry={built.moteGeo} material={built.moteMat} frustumCulled={false} visible={false} />
      {built.papers.map((p, i) => (
        <mesh key={i} ref={(m) => { paperRefs.current[i] = m }} geometry={built.paperGeo} material={p.mat} visible={false} />
      ))}
    </group>
  )
}
