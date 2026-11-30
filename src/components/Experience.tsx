import { useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { DirectionalLight, FogExp2, HemisphereLight, PerspectiveCamera, Vector3 } from 'three'
import Sky from './Sky'
import Terrain from './Terrain'
import Water from './Water'
import Vegetation from './Vegetation'
import BerryField from './BerryField'
import SurveyLines from './SurveyLines'
import FarmEnvironment from './FarmEnvironment'
import ProtestEnvironment from './ProtestEnvironment'
import Atmosphere from './Atmosphere'
import Plinth from './Plinth'
import { sampleCamera } from '../animation/cameraPath'
import { grade, globalUniforms, updateGrade } from '../animation/sceneTransitions'
import { scene, ui } from '../animation/sceneState'

type Quality = 'high' | 'low'

/** Drives camera, light, fog and exposure from the shared scroll state. */
function Director({ onReady }: { onReady?: () => void }) {
  const { camera, gl, scene: threeScene } = useThree()
  const sun = useRef<DirectionalLight>(null)
  const hemi = useRef<HemisphereLight>(null)
  const pos = useRef(new Vector3())
  const look = useRef(new Vector3())
  const curLook = useRef(new Vector3())
  const first = useRef(true)
  const frames = useRef(0)

  useFrame((state, dt) => {
    const d = Math.min(dt, 0.1)
    if (frames.current < 4 && ++frames.current === 4) onReady?.()
    globalUniforms.uTime.value += d
    globalUniforms.uWind.value = ui.reduced ? 0.3 : 1

    updateGrade()

    // camera along the cinematic path
    const fov = sampleCamera(scene.p, pos.current, look.current)
    const cam = camera as PerspectiveCamera
    const k = first.current || ui.reduced ? 1 : 1 - Math.exp(-d * 4.5)
    first.current = false
    cam.position.lerp(pos.current, k)
    curLook.current.lerp(look.current, k)
    if (!ui.reduced) {
      // a barely-there handheld breath
      const t = state.clock.elapsedTime
      cam.position.x += Math.sin(t * 0.31) * 0.04
      cam.position.y += Math.sin(t * 0.23 + 1) * 0.03
    }
    cam.lookAt(curLook.current)
    const aspect = state.size.width / state.size.height
    const portrait = aspect < 1 ? 1 + (1 - aspect) * 0.75 : 1
    const targetFov = Math.min(78, fov * portrait)
    if (Math.abs(cam.fov - targetFov) > 0.01) {
      cam.fov = targetFov
      cam.updateProjectionMatrix()
    }

    // light and atmosphere
    if (sun.current) {
      const [x, y, z] = grade.sunDir
      sun.current.position.set(x * 260, Math.max(20, y * 260), z * 260 + 10)
      sun.current.target.position.set(0, 0, 10)
      sun.current.target.updateMatrixWorld()
      sun.current.color.copy(grade.sun)
      sun.current.intensity = grade.sunIntensity
    }
    if (hemi.current) {
      hemi.current.color.copy(grade.hemiSky)
      hemi.current.groundColor.copy(grade.hemiGround)
      hemi.current.intensity = grade.hemiIntensity
    }
    const fog = threeScene.fog as FogExp2 | null
    if (fog) {
      fog.color.copy(grade.fog)
      fog.density = grade.fogDensity
    }
    gl.toneMappingExposure = grade.exposure
  })

  return (
    <>
      <fogExp2 attach="fog" args={['#c2b896', 0.006]} />
      <hemisphereLight ref={hemi} args={['#cfdcd4', '#3b3a29', 1.1]} />
      <directionalLight
        ref={sun}
        castShadow
        intensity={3}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.4}
        shadow-camera-left={-130}
        shadow-camera-right={130}
        shadow-camera-top={130}
        shadow-camera-bottom={-130}
        shadow-camera-near={1}
        shadow-camera-far={700}
      />
    </>
  )
}

export default function Experience({ quality, onReady }: { quality: Quality; onReady?: () => void }) {
  const high = quality === 'high'
  const [dpr, setDpr] = useState<number>(high ? Math.min(window.devicePixelRatio, 1.75) : Math.min(window.devicePixelRatio, 1.25))

  return (
    <Canvas
      className="webgl"
      dpr={dpr}
      shadows={high}
      gl={{ antialias: true, powerPreference: 'high-performance', stencil: false }}
      camera={{ fov: 42, near: 0.3, far: 3200, position: [10, 150, 190] }}
      onCreated={(state) => {
        if (import.meta.env.DEV) (window as unknown as { __three: unknown }).__three = state
      }}
      aria-hidden="true"
    >
      <PerformanceMonitor onDecline={() => setDpr((d) => Math.max(1, d - 0.25))} />
      <Director onReady={onReady} />
      <Sky />
      <Terrain segments={high ? 300 : 170} />
      <Water />
      <Vegetation quality={quality} />
      <BerryField quality={quality} />
      <SurveyLines quality={quality} />
      <FarmEnvironment quality={quality} />
      <ProtestEnvironment quality={quality} />
      <Atmosphere quality={quality} />
      <Plinth />
    </Canvas>
  )
}
