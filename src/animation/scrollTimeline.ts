import gsap from 'gsap'
import { scene } from './sceneState'

/**
 * The master timeline. Duration is exactly 100 units, scrubbed by one
 * ScrollTrigger across the story track. Every tween is reversible, so
 * scrolling backward un-builds the landscape.
 */
export function buildMasterTimeline(root: HTMLElement, reduced: boolean) {
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } })
  const $ = (id: string) => root.querySelector<HTMLElement>(`[data-anim="${id}"]`)
  const $$ = (id: string, sel: string) => root.querySelectorAll<HTMLElement>(`[data-anim="${id}"] ${sel}`)
  const DY = reduced ? 0 : 36

  /* ---------- helpers ---------- */
  const S = (vars: gsap.TweenVars, at: number, dur: number, ease = 'sine.inOut') =>
    tl.to(scene, { ...vars, duration: dur, ease }, at)

  const show = (id: string, at: number, dur = 0.8) => {
    const el = $(id)
    if (!el) return
    tl.fromTo(el, { autoAlpha: 0, y: DY * 0.5 }, { autoAlpha: 1, y: 0, duration: dur, ease: 'power2.out', immediateRender: true }, at)
  }
  const hide = (id: string, at: number, dur = 1.1) => {
    const el = $(id)
    if (!el) return
    tl.to(el, { autoAlpha: 0, y: -DY * 0.6, duration: dur, ease: 'power1.in' }, at)
  }
  /** masked word-by-word rise */
  const words = (id: string, at: number, dur = 1.4, stagger = 0.11) => {
    const ws = $$(id, '.w')
    if (!ws.length) return
    tl.fromTo(ws, { yPercent: reduced ? 0 : 108, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: dur, stagger, ease: 'power3.out', immediateRender: true }, at)
  }
  /** quotation "read" in, word by word */
  const read = (id: string, at: number, dur: number) => {
    const ws = $$(id, '.qw')
    if (!ws.length) return
    const each = dur / ws.length
    tl.fromTo(ws, { opacity: 0.08 }, { opacity: 1, duration: Math.max(0.25, each * 3), stagger: each, ease: 'none', immediateRender: true }, at)
  }
  const statement = (id: string, inAt: number, outAt: number) => {
    show(id, inAt, 0.01)
    words(id, inAt)
    hide(id, outAt)
  }

  /* ---------- master progress (camera path) ---------- */
  tl.fromTo(scene, { p: 0 }, { p: 100, duration: 100, ease: 'none', immediateRender: true }, 0)

  /* ---------- 01 LAND (0–14) ---------- */
  S({ dark: 0 }, 0, 3.4, 'power1.inOut')
  hide('intro', 0, 1.6)
  show('hero', 1.8, 0.01)
  words('hero-w1', 2.2, 1.5, 0.16)
  words('hero-w2', 3.9, 1.5, 0.16)
  words('hero-w3', 5.6, 1.5, 0.16)
  show('hero-sub', 7.0, 1.2)
  show('hero-phase', 7.7, 1.2)
  hide('cue', 9.5, 1.0)
  hide('hero', 11.6, 1.6)

  /* ---------- 02 OWNERSHIP (14–28) ---------- */
  S({ mood: 1 }, 14, 12)
  S({ survey: 1 }, 14.5, 6.5, 'power1.inOut')
  S({ grid: 1 }, 17, 6, 'power1.inOut')
  S({ markers: 1 }, 18.5, 4.5, 'none')
  S({ diagrams: 1 }, 19, 2.5)
  S({ parcels: 1 }, 19.5, 5.5)
  S({ docs: 1 }, 17.5, 10, 'none')
  S({ fences: 1 }, 21, 5, 'none')
  S({ diagrams: 0 }, 25.5, 2.5)
  show('own', 16, 0.01)
  words('own-h', 16, 1.8, 0.12)
  show('own-body', 18, 1.2)
  hide('own', 25.6, 1.6)

  /* ---------- 03 LABOUR (28–44) ---------- */
  S({ mood: 2 }, 28.5, 11.5)
  S({ lanes: 1 }, 29, 5, 'none')
  S({ farm: 1 }, 29.5, 5.5, 'power1.inOut')
  S({ workers: 1 }, 31, 5, 'none')
  S({ crates: 0.45 }, 34, 9, 'none')
  S({ fragment: 1 }, 36, 1.5, 'power2.out')
  S({ fragment: 2 }, 42.5, 1.5, 'power1.in')
  statement('lab-1', 30.5, 34.6)
  statement('lab-2', 35.6, 42.6)
  show('q51-wrap', 36.6, 1.0)
  read('q51', 36.8, 2.6)
  show('lab-body', 38.6, 1.2)
  hide('q51-wrap', 42.6, 1.2)

  /* ---------- 04 LOSS (44–60) ---------- */
  S({ mood: 3 }, 44.5, 6)
  S({ campLife: 1 }, 45, 4)
  S({ basket: 1 }, 47, 3.5)
  S({ emptyPlace: 1 }, 49.5, 3)
  S({ crates: 0.9 }, 48, 11, 'none')
  S({ cover: 1 }, 53.8, 3, 'none')
  show('q17-wrap', 48.2, 1.2)
  read('q17', 48.4, 3.2)
  hide('q17-wrap', 55.8, 1.2)
  show('loss', 57.2, 0.01)
  words('loss-1', 57.2, 1.4)
  words('loss-2', 58.7, 1.4)
  show('loss-body', 59.4, 1.1)
  hide('loss', 62.2, 1.2)

  /* ---------- 05 RESISTANCE (60–74) ---------- */
  S({ mood: 4 }, 61, 7)
  S({ campLife: 0.45 }, 62, 4)
  S({ papers: 1 }, 61, 12.5, 'none')
  S({ textify: 1 }, 62, 4.5)
  S({ protest: 1 }, 64, 5.5, 'none')
  S({ cursorWords: 1 }, 67, 1.5)
  S({ cursorWords: 0 }, 73.4, 1)
  statement('res-1', 64.4, 67.6)
  statement('res-2', 68.6, 73.2)
  show('res-body', 69.6, 1.1)
  show('q117-wrap', 66, 1.0)
  read('q117', 66.2, 1.6)
  hide('q117-wrap', 73.2, 1.0)
  show('res-hint', 67.2, 0.8)
  hide('res-hint', 72.6, 0.8)

  /* ---------- 06 PERCEPTION (74–86) ---------- */
  S({ mood: 5 }, 74.2, 2.8)
  S({ dim: 1 }, 74.2, 2.3)
  S({ pushback: 1 }, 75, 3)
  {
    const el = $('q103-wrap')
    if (el) {
      tl.fromTo(el, { autoAlpha: 0, scale: reduced ? 1 : 1.35, xPercent: reduced ? 0 : 8, filter: reduced ? 'none' : 'blur(14px)' },
        { autoAlpha: 1, scale: 1, xPercent: 0, filter: 'blur(0px)', duration: 2.4, ease: 'power3.out', immediateRender: true }, 75)
      read('q103', 75.4, 1.8)
      tl.to(el, { autoAlpha: 0, scale: reduced ? 1 : 0.94, filter: reduced ? 'none' : 'blur(10px)', duration: 1.6, ease: 'power2.in' }, 81)
    }
  }
  S({ dim: 0 }, 82, 3)
  S({ pushback: 0 }, 81.5, 3)
  S({ voices: 1 }, 82, 3.5)
  S({ mood: 4.5 }, 82, 4)
  show('per', 82.4, 0.01)
  words('per-reveal', 82.4, 1.6)
  show('per-body', 83.4, 1.2)
  hide('per', 86.2, 1.0)

  /* ---------- 07 CONSEQUENCES (86–100) ---------- */
  S({ mood: 6 }, 86.5, 6.5)
  S({ textify: 0 }, 86, 4)
  S({ crates: 1 }, 86, 4, 'none')
  S({ plinth: 1 }, 88, 6)
  S({ diagrams: 0.45 }, 89, 4)
  S({ sweep: 1 }, 93, 6.5, 'none')
  S({ final: 1 }, 94.5, 1)
  show('con', 90, 0.01)
  words('con-1', 90, 1.6)
  words('con-2', 91.6, 1.6, 0.07)

  // pad to exactly 100 units
  tl.set({}, {}, 100)
  return tl
}
