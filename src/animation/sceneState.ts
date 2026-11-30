/**
 * The single shared scroll-driven state.
 *
 * The GSAP master timeline (scrollTimeline.ts) tweens these plain numbers,
 * and every 3D component reads them inside useFrame. Nothing here triggers a
 * React render, so scrolling never re-renders the component tree.
 */
export const scene = {
  /** master progress 0..100 (drives the camera path) */
  p: 0,
  /** opening blackout 1..0 */
  dark: 1,
  /** continuous palette index 0..6 (see MOODS) */
  mood: 0,
  // Phase 2 — ownership
  survey: 0,
  grid: 0,
  parcels: 0,
  markers: 0,
  fences: 0,
  diagrams: 0,
  docs: 0,
  // Phase 3 — labour
  lanes: 0,
  farm: 0,
  workers: 0,
  crates: 0,
  fragment: 0,
  // Phase 4 — loss
  campLife: 0,
  basket: 0,
  emptyPlace: 0,
  cover: 0,
  // Phase 5 — resistance
  papers: 0,
  textify: 0,
  protest: 0,
  cursorWords: 0,
  // Phase 6 — perception
  dim: 0,
  pushback: 0,
  voices: 0,
  // Phase 7 — consequences
  plinth: 0,
  sweep: 0,
  final: 0,
}

export type SceneState = typeof scene

export const ui = {
  /** Final comparison: 1 = what the story revealed, 0 = what we saw at first */
  compare: 1,
  pointer: { x: -9999, y: -9999, moved: false },
  wordEls: [] as (HTMLElement | null)[],
  reduced: false,
  mobile: false,
  /** set by App so navigation can scroll smoothly */
  scrollToProgress: (_p: number) => {},
}

/**
 * Effective strength of an "imposed system" layer. In the final comparison,
 * "what we saw at first" removes the layers laid over the land — but never the
 * people, their camp or their paths.
 */
export function layer(v: number): number {
  return v * (1 - scene.final * (1 - ui.compare))
}

/** 0..1 how strongly the "first" view is being shown. */
export function firstViewAmount(): number {
  return scene.final * (1 - ui.compare)
}
