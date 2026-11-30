import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, ShaderMaterial, UniformsLib, UniformsUtils } from 'three'
import { LAKE, WATER_Y } from '../world/heightfield'
import { grade, globalUniforms } from '../animation/sceneTransitions'
import { COLORS } from '../data/palette'

/** The lake: fresnel blend between deep water and the sky, with soft moving glints. */
export default function Water() {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        fog: true,
        uniforms: UniformsUtils.merge([
          UniformsLib.fog,
          {
            uDeep: { value: new Color('#1d3236') },
            uSky: { value: new Color(COLORS.mist) },
            uSun: { value: new Color() },
            uSunDir: { value: [0, 0.3, -1] },
          },
        ]),
        vertexShader: /* glsl */ `
          #include <fog_pars_vertex>
          varying vec3 vW;
          void main(){
            vec4 w = modelMatrix * vec4(position, 1.0);
            vW = w.xyz;
            vec4 mvPosition = viewMatrix * w;
            gl_Position = projectionMatrix * mvPosition;
            #include <fog_vertex>
          }`,
        fragmentShader: /* glsl */ `
          #include <fog_pars_fragment>
          uniform vec3 uDeep, uSky, uSun;
          uniform vec3 uSunDir;
          uniform float uTime;
          varying vec3 vW;
          void main(){
            vec3 v = normalize(cameraPosition - vW);
            float r1 = sin(vW.x * 0.35 + uTime * 0.8) * sin(vW.z * 0.28 - uTime * 0.6);
            float r2 = sin(vW.x * 1.1 - uTime * 1.3 + vW.z * 0.7);
            vec3 n = normalize(vec3(r1 * 0.04 + r2 * 0.015, 1.0, r2 * 0.03));
            float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
            vec3 col = mix(uDeep, uSky, 0.25 + fres * 0.7);
            vec3 refl = reflect(-normalize(uSunDir), n);
            float spec = pow(max(dot(refl, v), 0.0), 160.0);
            col += uSun * spec * 1.6;
            gl_FragColor = vec4(col, 0.94);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
            #include <fog_fragment>
          }`,
      }),
    [],
  )
  material.uniforms.uTime = globalUniforms.uTime

  useFrame(() => {
    const u = material.uniforms
    u.uSky.value.copy(grade.skyHorizon).lerp(grade.skyTop, 0.35)
    u.uSun.value.copy(grade.sun).multiplyScalar(Math.min(1, grade.sunIntensity / 3))
    u.uSunDir.value = grade.sunDir
  })

  return (
    <mesh position={[LAKE.x, WATER_Y, LAKE.z]} rotation-x={-Math.PI / 2} material={material} receiveShadow>
      <circleGeometry args={[LAKE.r * 1.35, 64]} />
    </mesh>
  )
}
