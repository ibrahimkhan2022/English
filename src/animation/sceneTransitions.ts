import { Color } from 'three'
import { COLORS, FIRST_VIEW, MOODS, MoodLinear, toLinear } from '../data/palette'
import { CELL } from '../world/heightfield'
import { scene, firstViewAmount } from './sceneState'

/** Shared GPU uniforms (one object per uniform, so every material sees updates). */
export const globalUniforms = {
  uTime: { value: 0 },
  uWind: { value: 1 },
}

export const terrainUniforms = {
  uTime: globalUniforms.uTime,
  uCell: { value: CELL },
  uGrid: { value: 0 },
  uGridR: { value: 0 },
  uParcels: { value: 0 },
  uDry: { value: 0 },
  uSweepPos: { value: -400 },
  uSweepAmt: { value: 0 },
  uGridGlow: { value: 0.1 },
  uGold: { value: new Color(COLORS.gold) },
  uSweepColor: { value: new Color(COLORS.fadedGold) },
}

const LIN = MOODS.map(toLinear)
const FIRST = toLinear(FIRST_VIEW)

/** The current blended grade. Mutated in place every frame (no allocation). */
export const grade: MoodLinear = toLinear(MOODS[0])

function blend(a: MoodLinear, b: MoodLinear, t: number, out: MoodLinear) {
  out.skyTop.copy(a.skyTop).lerp(b.skyTop, t)
  out.skyHorizon.copy(a.skyHorizon).lerp(b.skyHorizon, t)
  out.fog.copy(a.fog).lerp(b.fog, t)
  out.sun.copy(a.sun).lerp(b.sun, t)
  out.hemiSky.copy(a.hemiSky).lerp(b.hemiSky, t)
  out.hemiGround.copy(a.hemiGround).lerp(b.hemiGround, t)
  out.foliage.copy(a.foliage).lerp(b.foliage, t)
  out.sunIntensity = a.sunIntensity + (b.sunIntensity - a.sunIntensity) * t
  out.hemiIntensity = a.hemiIntensity + (b.hemiIntensity - a.hemiIntensity) * t
  out.fogDensity = a.fogDensity + (b.fogDensity - a.fogDensity) * t
  out.dry = a.dry + (b.dry - a.dry) * t
  out.exposure = a.exposure + (b.exposure - a.exposure) * t
  for (let i = 0; i < 3; i++) out.sunDir[i] = a.sunDir[i] + (b.sunDir[i] - a.sunDir[i]) * t
}

const tmp: MoodLinear = toLinear(MOODS[0])

/** Compute the frame's grade from scene.mood, the phase-6 dimming and the final comparison. */
export function updateGrade() {
  const m = Math.max(0, Math.min(MOODS.length - 1, scene.mood))
  const i = Math.min(MOODS.length - 2, Math.floor(m))
  blend(LIN[i], LIN[i + 1], m - i, grade)
  // phase 6: the outsider's words dim the world
  const d = scene.dim
  if (d > 0) {
    grade.sunIntensity *= 1 - 0.5 * d
    grade.hemiIntensity *= 1 - 0.35 * d
    grade.fogDensity *= 1 + 0.35 * d
  }
  // final comparison toward "what we saw at first"
  const f = firstViewAmount()
  if (f > 0) {
    blend(grade, FIRST, f, tmp)
    blend(tmp, tmp, 0, grade)
  }
  terrainUniforms.uDry.value = grade.dry * (1 - f)
}
