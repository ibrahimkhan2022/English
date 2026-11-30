import { useMemo, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { BufferAttribute, Color, MeshStandardMaterial, PlaneGeometry } from 'three'
import { WORLD, FIELD, heightAt, lakeDistance, LAKE, distTo, CAMP, PROTEST } from '../world/heightfield'
import { fbm, smoothstep } from '../world/noise'
import { scene, layer } from '../animation/sceneState'
import { grade, terrainUniforms } from '../animation/sceneTransitions'

/**
 * One terrain mesh for the whole story. The survey grid, parcel tints, dry
 * earth grading and the final light sweep are all painted on by the GPU in
 * this material's shader, so the land itself is what changes.
 */
export default function Terrain({ segments }: { segments: number }) {
  const geometry = useMemo(() => {
    const g = new PlaneGeometry(WORLD.size, WORLD.size, segments, segments)
    g.rotateX(-Math.PI / 2)
    const pos = g.attributes.position as BufferAttribute
    const colors = new Float32Array(pos.count * 3)
    const c = new Color()
    const forestFloor = new Color('#25392d')
    const moss = new Color('#536E4D')
    const barrens = new Color('#4d5e3e')
    const berryRed = new Color('#6b4a3c')
    const dryGrass = new Color('#87845a')
    const rock = new Color('#6b706c')
    const snowRock = new Color('#9aa09b')
    const sand = new Color('#9b8f72')
    const lakeBed = new Color('#34484a')
    const tmp = new Color()

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const z = pos.getZ(i)
      const y = heightAt(x, z)
      pos.setY(i, y)

      const fieldM = 1 - smoothstep(FIELD.r - 10, FIELD.r + 22, distTo(x, z, FIELD))
      const n = fbm(x * 0.05, z * 0.05, 3)
      const n2 = fbm(x * 0.13 + 5, z * 0.13, 2)
      c.copy(forestFloor).lerp(moss, 0.35 + n * 0.3)
      // berry barrens: green, red-tinged patches and dry grass
      tmp.copy(barrens).lerp(berryRed, smoothstep(0.05, 0.5, n2) * 0.7).lerp(dryGrass, smoothstep(0.15, 0.6, n) * 0.45)
      c.lerp(tmp, fieldM)
      // open meadows around camp and gathering ground
      const meadow = Math.max(1 - smoothstep(10, 22, distTo(x, z, CAMP)), 1 - smoothstep(14, 30, distTo(x, z, PROTEST)))
      c.lerp(tmp.copy(moss).lerp(dryGrass, 0.4 + n * 0.3), meadow * 0.8)
      // mountains: rock with pale tops
      const rockM = smoothstep(26, 48, y)
      c.lerp(rock, rockM * 0.85)
      c.lerp(snowRock, smoothstep(58, 78, y) * 0.8)
      // lake shore & bed
      const ld = lakeDistance(x, z)
      c.lerp(sand, (1 - smoothstep(LAKE.r * 0.85, LAKE.r * 1.12, ld)) * 0.75)
      c.lerp(lakeBed, 1 - smoothstep(LAKE.r * 0.55, LAKE.r * 0.9, ld))
      c.multiplyScalar(0.92 + n2 * 0.12)
      colors[i * 3] = c.r
      colors[i * 3 + 1] = c.g
      colors[i * 3 + 2] = c.b
    }
    g.setAttribute('color', new BufferAttribute(colors, 3))
    g.computeVertexNormals()
    return g
  }, [segments])

  const material = useMemo(() => {
    const m = new MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0 })
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, terrainUniforms)
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;')
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vWPos;
          uniform float uCell, uGrid, uGridR, uParcels, uDry, uSweepPos, uSweepAmt, uTime, uGridGlow;
          uniform vec3 uGold, uSweepColor;
          float hash2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
          float gridLine(vec2 p, float cell, float w){
            vec2 gv = abs(fract(p / cell + 0.5) - 0.5) * cell;
            float d = min(gv.x, gv.y);
            float aa = fwidth(d) * 1.2 + 0.02;
            return 1.0 - smoothstep(w, w + aa, d);
          }`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float rr = length(vWPos.xz);
          float reveal = 1.0 - smoothstep(uGridR - 40.0, uGridR, rr);
          // dry, commercial grading of the earth
          vec3 dried = diffuseColor.rgb * vec3(1.12, 1.0, 0.78) + vec3(0.035, 0.022, 0.0);
          diffuseColor.rgb = mix(diffuseColor.rgb, dried, uDry);
          // parcels: alternating tints, the land read as lots
          vec2 cellId = floor(vWPos.xz / uCell);
          float h = hash2(cellId);
          vec3 tint = mix(vec3(1.18, 1.06, 0.84), vec3(0.82, 0.84, 0.7), step(0.5, h));
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * tint, uParcels * reveal * 0.7);
          float lowland = 1.0 - smoothstep(14.0, 30.0, vWPos.y);
          float major = gridLine(vWPos.xz, uCell, 0.07) * reveal * uGrid * lowland;
          float minor = gridLine(vWPos.xz, uCell * 0.25, 0.025) * reveal * uGrid * uParcels * 0.22 * lowland;
          float gl = clamp(major + minor, 0.0, 1.0);
          diffuseColor.rgb = mix(diffuseColor.rgb, uGold, gl * 0.5);`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          totalEmissiveRadiance += uGold * gl * uGridGlow;
          float sp = vWPos.x * 0.8 + vWPos.z * 0.6;
          float band = exp(-pow((sp - uSweepPos) / 22.0, 2.0));
          totalEmissiveRadiance += uSweepColor * band * uSweepAmt;`,
        )
    }
    return m
  }, [])

  useEffect(() => () => { geometry.dispose(); material.dispose() }, [geometry, material])

  useFrame(() => {
    const u = terrainUniforms
    const grid = layer(scene.grid)
    u.uGrid.value = grid
    u.uGridR.value = 20 + grid * 300
    u.uParcels.value = layer(scene.parcels)
    u.uGridGlow.value = 0.04 + 0.1 * Math.min(1, grade.sunIntensity / 3)
    u.uSweepPos.value = -380 + scene.sweep * 760
    u.uSweepAmt.value = Math.sin(Math.PI * Math.min(1, scene.sweep)) * 0.45
  })

  return <mesh geometry={geometry} material={material} receiveShadow />
}
