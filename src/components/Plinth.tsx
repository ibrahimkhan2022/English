import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { BufferGeometry, Float32BufferAttribute, LineBasicMaterial, LineLoop, Mesh, MeshStandardMaterial, MeshBasicMaterial, PlaneGeometry } from 'three'
import { WORLD, heightAt } from '../world/heightfield'
import { glowTexture } from '../world/textures'
import { scene } from '../animation/sceneState'
import { COLORS } from '../data/palette'

/**
 * The sides of the world, like a museum terrain model. Always present, but
 * hidden by fog and mountains until the final pullback reveals the exhibit.
 */
export default function Plinth() {
  const built = useMemo(() => {
    const H = WORLD.half
    const bottom = -34
    const border: [number, number][] = []
    const n = 120
    for (let i = 0; i < n; i++) border.push([-H + (2 * H * i) / n, -H])
    for (let i = 0; i < n; i++) border.push([H, -H + (2 * H * i) / n])
    for (let i = 0; i < n; i++) border.push([H - (2 * H * i) / n, H])
    for (let i = 0; i < n; i++) border.push([-H, H - (2 * H * i) / n])
    const pos: number[] = []
    const top: number[] = []
    for (let i = 0; i < border.length; i++) {
      const [ax, az] = border[i]
      const [bx, bz] = border[(i + 1) % border.length]
      const ay = heightAt(ax, az), by = heightAt(bx, bz)
      pos.push(ax, ay, az, ax, bottom, az, bx, by, bz, bx, by, bz, ax, bottom, az, bx, bottom, bz)
      top.push(ax, ay + 0.15, az)
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(pos, 3))
    g.computeVertexNormals()
    const mat = new MeshStandardMaterial({ color: '#1a1d20', roughness: 0.75, metalness: 0.1, side: 2 })
    const sides = new Mesh(g, mat)
    sides.frustumCulled = false
    const lg = new BufferGeometry()
    lg.setAttribute('position', new Float32BufferAttribute(top, 3))
    const lmat = new LineBasicMaterial({ color: COLORS.fadedGold, transparent: true, opacity: 0 })
    const edge = new LineLoop(lg, lmat)
    // bottom base and soft contact shadow under the model
    const baseGeo = new PlaneGeometry(WORLD.size, WORLD.size)
    const baseMat = new MeshStandardMaterial({ color: '#15171a', roughness: 0.9 })
    const shadowGeo = new PlaneGeometry(WORLD.size * 2.2, WORLD.size * 2.2)
    const shadowMat = new MeshBasicMaterial({ map: glowTexture(), color: '#000000', transparent: true, opacity: 0, depthWrite: false })
    return { g, mat, sides, lg, lmat, edge, baseGeo, baseMat, shadowGeo, shadowMat, bottom }
  }, [])

  useEffect(() => () => {
    const b = built
    b.g.dispose(); b.mat.dispose(); b.lg.dispose(); b.lmat.dispose(); b.baseGeo.dispose(); b.baseMat.dispose(); b.shadowGeo.dispose(); b.shadowMat.dispose()
  }, [built])

  useFrame(() => {
    built.lmat.opacity = scene.plinth * 0.8
    built.sides.visible = scene.plinth > 0.002
    built.edge.visible = scene.plinth > 0.002
    built.shadowMat.opacity = scene.plinth * 0.6
  })

  return (
    <group>
      <primitive object={built.sides} />
      <primitive object={built.edge} />
      <mesh geometry={built.baseGeo} material={built.baseMat} rotation-x={Math.PI / 2} position-y={built.bottom} />
      <mesh geometry={built.shadowGeo} material={built.shadowMat} rotation-x={-Math.PI / 2} position-y={built.bottom - 0.5} />
    </group>
  )
}
