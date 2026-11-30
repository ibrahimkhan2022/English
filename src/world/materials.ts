import { Material, MeshStandardMaterial, MeshStandardMaterialParameters } from 'three'
import { globalUniforms } from '../animation/sceneTransitions'

/**
 * Adds GPU wind sway to an instanced material. `amount` scales the bend and
 * `heightScale` is the local geometry height that counts as "the tip".
 */
export function withWind(m: MeshStandardMaterial, amount: number, heightScale: number) {
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = globalUniforms.uTime
    shader.uniforms.uWind = globalUniforms.uWind
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uWind;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 ip = instanceMatrix[3].xyz;
        #else
          vec3 ip = vec3(0.0);
        #endif
        float hk = clamp(position.y / ${heightScale.toFixed(2)}, 0.0, 1.0);
        hk *= hk;
        float gust = 0.6 + 0.4 * sin(uTime * 0.35 + ip.x * 0.02);
        float sway = sin(uTime * 1.6 + ip.x * 0.31 + ip.z * 0.23) * 0.6 + sin(uTime * 2.9 + ip.x * 0.9) * 0.25;
        transformed.x += sway * hk * uWind * gust * ${amount.toFixed(3)};
        transformed.z += cos(uTime * 1.2 + ip.z * 0.37) * hk * uWind * gust * ${(amount * 0.5).toFixed(3)};`,
      )
  }
  return m
}

export function standard(params: MeshStandardMaterialParameters) {
  return new MeshStandardMaterial({ roughness: 0.9, metalness: 0, ...params })
}

export function disposeAll(list: (Material | { dispose(): void })[]) {
  list.forEach((m) => m.dispose())
}
