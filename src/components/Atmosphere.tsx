import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  AdditiveBlending, BufferGeometry, Color, Float32BufferAttribute, Group, Points, PointsMaterial, Sprite, SpriteMaterial,
} from 'three'
import { LAKE, heightAt } from '../world/heightfield'
import { mulberry32 } from '../world/noise'
import { cloudTexture, glowTexture } from '../world/textures'
import { grade, globalUniforms } from '../animation/sceneTransitions'
import { scene } from '../animation/sceneState'

const WHITE = new Color(1, 1, 1)

/** Soft moving clouds, low valley fog banks and drifting motes of light. */
export default function Atmosphere({ quality }: { quality: 'high' | 'low' }) {
  const high = quality === 'high'
  const clouds = useRef<Group>(null)
  const banks = useRef<Group>(null)
  const dustRef = useRef<Points>(null)

  const built = useMemo(() => {
    const rand = mulberry32(8)
    const cloudMat = new SpriteMaterial({ map: cloudTexture(), transparent: true, opacity: 0.55, depthWrite: false, fog: true })
    const cloudList = Array.from({ length: high ? 22 : 12 }, () => ({
      x: (rand() - 0.5) * 640, y: 105 + rand() * 70, z: -260 + rand() * 420, s: 80 + rand() * 90, speed: 0.6 + rand() * 0.9,
    }))
    const bankMat = new SpriteMaterial({ map: glowTexture(), transparent: true, opacity: 0.2, depthWrite: false, fog: true, color: '#e8e1d0' })
    const bankSpots: [number, number][] = [
      [LAKE.x, LAKE.z], [LAKE.x + 30, LAKE.z + 10], [LAKE.x - 20, LAKE.z - 25], [-120, 20], [110, -60], [80, -110], [-40, -130], [0, -100], [130, 60],
      [-150, -40], [40, -150], [-90, 110],
    ]
    const bankList = bankSpots.map(([x, z]) => ({ x, z, y: Math.max(heightAt(x, z), -2) + 5 + rand() * 4, s: 50 + rand() * 40, ph: rand() * 6 }))

    const dustCount = high ? 900 : 300
    const dp = new Float32Array(dustCount * 3)
    for (let i = 0; i < dustCount; i++) {
      dp[i * 3] = -70 + rand() * 140
      dp[i * 3 + 1] = rand() * 30
      dp[i * 3 + 2] = -40 + rand() * 120
    }
    const dustGeo = new BufferGeometry()
    dustGeo.setAttribute('position', new Float32BufferAttribute(dp, 3))
    const dustMat = new PointsMaterial({ map: glowTexture(), size: 0.35, color: '#f4d9a6', transparent: true, opacity: 0.5, depthWrite: false, blending: AdditiveBlending })
    const cloudSprites = cloudList.map((c) => {
      const sp = new Sprite(cloudMat)
      sp.position.set(c.x, c.y, c.z)
      sp.scale.set(c.s, c.s * 0.45, 1)
      return sp
    })
    const bankSprites = bankList.map((b) => {
      const sp = new Sprite(bankMat)
      sp.position.set(b.x, b.y, b.z)
      sp.scale.set(b.s * 1.8, b.s * 0.35, 1)
      return sp
    })
    return { cloudMat, cloudList, bankMat, bankList, dustGeo, dustMat, cloudSprites, bankSprites }
  }, [high])

  useEffect(() => () => {
    built.cloudMat.dispose(); built.bankMat.dispose(); built.dustGeo.dispose(); built.dustMat.dispose()
  }, [built])

  const tint = useMemo(() => new Color(), [])

  useFrame((_, dt) => {
    const t = globalUniforms.uTime.value
    const fin = scene.plinth
    tint.copy(grade.skyHorizon).lerp(WHITE, 0.45).multiplyScalar(Math.min(1.05, 0.45 + grade.sunIntensity / 4))
    built.cloudMat.color.copy(tint)
    built.cloudMat.opacity = 0.55 * (1 - fin)
    if (clouds.current) {
      clouds.current.visible = fin < 0.99
      clouds.current.children.forEach((c, i) => {
        const d = built.cloudList[i]
        c.position.x += d.speed * dt * 2
        if (c.position.x > 340) c.position.x = -340
      })
    }
    built.bankMat.color.copy(grade.fog).lerp(grade.skyHorizon, 0.4)
    built.bankMat.opacity = 0.32 * (1 - fin) * (1 - scene.dim * 0.3)
    if (banks.current) {
      banks.current.visible = fin < 0.99
      banks.current.children.forEach((b, i) => {
        const d = built.bankList[i]
        b.position.x = d.x + Math.sin(t * 0.05 + d.ph) * 10
      })
    }
    // motes of light: strongest in the opening golden light
    const golden = Math.max(0, 1 - scene.mood * 0.7)
    built.dustMat.opacity = golden * 0.55 * (1 - scene.dark)
    if (dustRef.current) {
      dustRef.current.visible = built.dustMat.opacity > 0.01
      dustRef.current.position.y = Math.sin(t * 0.2) * 1.2
      dustRef.current.position.x = Math.sin(t * 0.07) * 4
    }
  })

  return (
    <group>
      <group ref={clouds}>
        {built.cloudSprites.map((sp, i) => <primitive key={i} object={sp} />)}
      </group>
      <group ref={banks}>
        {built.bankSprites.map((sp, i) => <primitive key={i} object={sp} />)}
      </group>
      <points ref={dustRef} geometry={built.dustGeo} material={built.dustMat} frustumCulled={false} />
    </group>
  )
}
