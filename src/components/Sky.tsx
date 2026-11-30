import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BackSide, Color, Mesh, ShaderMaterial, Vector3 } from 'three'
import { grade } from '../animation/sceneTransitions'

/** Gradient sky dome with a soft sun glow; follows the camera. */
export default function Sky() {
  const ref = useRef<Mesh>(null)
  const material = useMemo(
    () =>
      new ShaderMaterial({
        side: BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uTop: { value: new Color() },
          uHorizon: { value: new Color() },
          uBottom: { value: new Color() },
          uSun: { value: new Color() },
          uSunDir: { value: new Vector3(0, 0.2, -1) },
          uSunAmt: { value: 1 },
        },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main(){
            vDir = normalize(position);
            vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            gl_Position = p.xyww;
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uTop, uHorizon, uBottom, uSun, uSunDir;
          uniform float uSunAmt;
          varying vec3 vDir;
          void main(){
            vec3 d = normalize(vDir);
            float h = d.y;
            vec3 col = mix(uHorizon, uTop, smoothstep(0.08, 0.7, h));
            col = mix(uBottom, col, smoothstep(-0.02, 0.16, h));
            float s = max(dot(d, normalize(uSunDir)), 0.0);
            col += uSun * (pow(s, 900.0) * 1.4 + pow(s, 24.0) * 0.18 + pow(s, 4.0) * 0.06) * uSunAmt;
            gl_FragColor = vec4(col, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    [],
  )

  useFrame(({ camera }) => {
    const u = material.uniforms
    u.uTop.value.copy(grade.skyTop)
    u.uHorizon.value.copy(grade.skyHorizon)
    u.uBottom.value.copy(grade.fog)
    u.uSun.value.copy(grade.sun)
    u.uSunDir.value.set(grade.sunDir[0], grade.sunDir[1], grade.sunDir[2])
    u.uSunAmt.value = Math.min(1.2, grade.sunIntensity / 2.6)
    ref.current?.position.copy(camera.position)
  })

  return (
    <mesh ref={ref} material={material} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[1400, 32, 16]} />
    </mesh>
  )
}
