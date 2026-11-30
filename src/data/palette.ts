import { Color } from 'three'

/** Central colour tokens (sRGB hex). Mirrors the CSS custom properties in globals.css. */
export const COLORS = {
  // Beginning
  forest: '#213B32',
  moss: '#536E4D',
  gold: '#E4BA7A',
  mist: '#8FAFB0',
  ivory: '#F3EBDD',
  // Middle
  olive: '#72765C',
  earth: '#9B795A',
  wood: '#765A46',
  parchment: '#D7C7A5',
  rust: '#A75E43',
  // Ending
  charcoal: '#20252A',
  burgundy: '#692F34',
  storm: '#687177',
  fadedGold: '#BA9A65',
} as const

/**
 * A "mood" is the complete lighting / atmosphere grade for one narrative phase.
 * The scene blends continuously between moods (scene.mood is a float 0..6),
 * so colour never changes through an abrupt full-screen filter.
 */
export interface Mood {
  skyTop: string
  skyHorizon: string
  fog: string
  sun: string
  sunIntensity: number
  sunDir: [number, number, number]
  hemiSky: string
  hemiGround: string
  hemiIntensity: number
  fogDensity: number
  /** 0 = lush, 1 = dry / commercial earth grading on the terrain */
  dry: number
  /** multiplier tint for foliage materials */
  foliage: string
  exposure: number
}

export const MOODS: Mood[] = [
  // 0 — THE LAND: soft golden morning, misty blue air
  {
    skyTop: '#6f8f93', skyHorizon: '#e8c58f', fog: '#cdb98f',
    sun: '#ffd49a', sunIntensity: 3.4, sunDir: [0.42, 0.2, -0.88],
    hemiSky: '#cfdcd4', hemiGround: '#3b3a29', hemiIntensity: 1.15,
    fogDensity: 0.0047, dry: 0, foliage: '#ffffff', exposure: 1.02,
  },
  // 1 — OWNERSHIP: clearer, paler, parchment light
  {
    skyTop: '#7d9090', skyHorizon: '#dccaa5', fog: '#c6bb9f',
    sun: '#f6ddb0', sunIntensity: 2.7, sunDir: [0.3, 0.48, -0.82],
    hemiSky: '#d6d6c6', hemiGround: '#403b2e', hemiIntensity: 1.05,
    fogDensity: 0.004, dry: 0.18, foliage: '#efeddf', exposure: 1.0,
  },
  // 2 — LABOUR: muted olive, dry earth, less gold
  {
    skyTop: '#7b7f74', skyHorizon: '#c7b28d', fog: '#a59a80',
    sun: '#e9d2a9', sunIntensity: 2.25, sunDir: [-0.18, 0.58, -0.79],
    hemiSky: '#bdbaa4', hemiGround: '#463b2c', hemiIntensity: 1.0,
    fogDensity: 0.0052, dry: 0.55, foliage: '#d8d2b8', exposure: 0.98,
  },
  // 3 — LOSS: dusk, charcoal and burgundy
  {
    skyTop: '#22262c', skyHorizon: '#6a4442', fog: '#3f3537',
    sun: '#d08c68', sunIntensity: 1.35, sunDir: [-0.72, 0.14, -0.68],
    hemiSky: '#646b76', hemiGround: '#221d1c', hemiIntensity: 0.9,
    fogDensity: 0.0082, dry: 0.62, foliage: '#9a948a', exposure: 1.0,
  },
  // 4 — RESISTANCE: storm grey, faded gold light returning
  {
    skyTop: '#39424a', skyHorizon: '#a68e69', fog: '#6b6d6c',
    sun: '#e3c38f', sunIntensity: 1.9, sunDir: [0.62, 0.24, -0.74],
    hemiSky: '#8f989c', hemiGround: '#2a2725', hemiIntensity: 0.82,
    fogDensity: 0.0074, dry: 0.55, foliage: '#b3b0a3', exposure: 0.98,
  },
  // 5 — PERCEPTION: dimmed, the outsider's voice dominates
  {
    skyTop: '#191c20', skyHorizon: '#4a3c39', fog: '#2a2b2f',
    sun: '#9a8a78', sunIntensity: 0.9, sunDir: [0.55, 0.18, -0.8],
    hemiSky: '#5a6268', hemiGround: '#171717', hemiIntensity: 0.62,
    fogDensity: 0.0095, dry: 0.6, foliage: '#77746c', exposure: 0.9,
  },
  // 6 — CONSEQUENCES: an exhibition model in a dark gallery
  {
    skyTop: '#121417', skyHorizon: '#2a2d31', fog: '#1e2226',
    sun: '#e6c792', sunIntensity: 3.0, sunDir: [0.55, 0.68, 0.48],
    hemiSky: '#8c959a', hemiGround: '#2a2622', hemiIntensity: 1.0,
    fogDensity: 0.00035, dry: 0.45, foliage: '#c9c3b0', exposure: 1.0,
  },
]

/** The final comparison's "what we saw at first" grade: the opening light, seen as a whole model. */
export const FIRST_VIEW: Mood = {
  ...MOODS[0],
  skyTop: '#2b3734',
  skyHorizon: '#8c8466',
  fog: '#3c4038',
  sunDir: [0.5, 0.62, 0.6],
  sunIntensity: 3.0,
  fogDensity: 0.00035,
}

/** Pre-parsed linear colours for fast per-frame blending. */
export interface MoodLinear {
  skyTop: Color; skyHorizon: Color; fog: Color; sun: Color; hemiSky: Color; hemiGround: Color; foliage: Color
  sunIntensity: number; hemiIntensity: number; fogDensity: number; dry: number; exposure: number
  sunDir: [number, number, number]
}

export function toLinear(m: Mood): MoodLinear {
  return {
    skyTop: new Color(m.skyTop), skyHorizon: new Color(m.skyHorizon), fog: new Color(m.fog),
    sun: new Color(m.sun), hemiSky: new Color(m.hemiSky), hemiGround: new Color(m.hemiGround),
    foliage: new Color(m.foliage),
    sunIntensity: m.sunIntensity, hemiIntensity: m.hemiIntensity, fogDensity: m.fogDensity,
    dry: m.dry, exposure: m.exposure, sunDir: [...m.sunDir],
  }
}
