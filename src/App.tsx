import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import NarrativeOverlay from './components/NarrativeOverlay'
import ProgressNavigation from './components/ProgressNavigation'
import TheoryModal from './components/TheoryModal'
import SoundToggle from './components/SoundToggle'
import CursorWords from './components/CursorWords'
import { buildMasterTimeline } from './animation/scrollTimeline'
import { ui } from './animation/sceneState'
import { PHASES, STORY_LENGTH_VH, TITLE, TheoryId } from './data/narrative'

gsap.registerPlugin(ScrollTrigger)

const Experience = lazy(() => import('./components/Experience'))

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!c.getContext('webgl2')
  } catch {
    return false
  }
}

export default function App() {
  const env = useMemo(() => {
    const params = new URLSearchParams(window.location.search)
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches || params.has('reduced')
    const mobile = window.matchMedia('(max-width: 820px), (pointer: coarse)').matches
    const quality: 'high' | 'low' = params.get('quality') === 'low' || mobile ? 'low' : params.get('quality') === 'high' ? 'high' : 'high'
    return { reduced, mobile, quality, webgl: hasWebGL() }
  }, [])
  ui.reduced = env.reduced
  ui.mobile = env.mobile

  const appRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const navRef = useRef<HTMLElement>(null)
  const [theory, setTheory] = useState<TheoryId[] | null>(null)
  const [ready, setReady] = useState(false)

  // pointer for the cursor-driven words
  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      ui.pointer.x = e.clientX
      ui.pointer.y = e.clientY
      ui.pointer.moved = true
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [])

  // smooth scroll + master scroll timeline
  useLayoutEffect(() => {
    if (!env.webgl) return
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    window.scrollTo(0, 0)

    let lenis: Lenis | null = null
    const tick = (time: number) => lenis?.raf(time * 1000)
    if (!env.reduced) {
      lenis = new Lenis({ lerp: 0.075, wheelMultiplier: 0.85, smoothWheel: true })
      lenis.on('scroll', ScrollTrigger.update)
      gsap.ticker.add(tick)
      gsap.ticker.lagSmoothing(0)
    }

    const ctx = gsap.context(() => {
      const root = appRef.current!
      const tl = buildMasterTimeline(root, env.reduced)
      const blackout = root.querySelector('[data-anim="blackout"]')
      if (blackout) tl.fromTo(blackout, { autoAlpha: 1 }, { autoAlpha: 0, duration: 3.4, ease: 'power1.inOut', immediateRender: true }, 0)

      const items = Array.from(navRef.current?.querySelectorAll<HTMLButtonElement>('[data-phase-index]') ?? [])
      const fill = navRef.current?.querySelector<HTMLElement>('[data-progress-fill]')
      let active = -1
      ScrollTrigger.create({
        trigger: trackRef.current,
        start: 'top top',
        end: 'bottom bottom',
        scrub: env.reduced ? true : 0.9,
        animation: tl,
        onUpdate: (self) => {
          const p = self.progress * 100
          if (fill) fill.style.transform = `scaleY(${self.progress.toFixed(4)})`
          let idx = 0
          for (let i = 0; i < PHASES.length; i++) if (p >= PHASES[i].start - 0.5) idx = i
          if (idx !== active) {
            active = idx
            items.forEach((b, i) => {
              b.classList.toggle('is-active', i === idx)
              if (i === idx) b.setAttribute('aria-current', 'step')
              else b.removeAttribute('aria-current')
            })
          }
        },
      })
    }, appRef)

    ui.scrollToProgress = (p: number) => {
      const track = trackRef.current
      if (!track) return
      const y = track.offsetTop + (p / 100) * (track.offsetHeight - window.innerHeight)
      if (lenis) lenis.scrollTo(y, { duration: 2.4, easing: (t) => 1 - Math.pow(1 - t, 3) })
      else window.scrollTo({ top: y, behavior: 'auto' })
    }

    const onResize = () => ScrollTrigger.refresh()
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      ctx.revert()
      gsap.ticker.remove(tick)
      lenis?.destroy()
    }
  }, [env])

  if (!env.webgl) {
    return (
      <div className="app nogl">
        <p className="nogl__msg">{TITLE.title} needs a browser with 3D graphics (WebGL) turned on. Please open it in an up-to-date Chrome, Edge, Firefox or Safari.</p>
      </div>
    )
  }

  return (
    <div className={`app ${ready ? 'is-ready' : ''}`} ref={appRef}>
      <div className="canvas-wrap" role="img" aria-label="An animated 3D landscape that changes as you scroll. A text description of each stage is provided with the narration.">
        <Suspense fallback={null}>
          <Experience quality={env.quality} onReady={() => setReady(true)} />
        </Suspense>
      </div>
      <div className="vignette" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />

      <div className="blackout" data-anim="blackout" aria-hidden="true" />
      <div className="intro" data-anim="intro">
        <p className="eyebrow intro__line">{ready ? TITLE.support : 'Preparing the landscape'}</p>
      </div>
      <div className="cue" data-anim="cue" aria-hidden="true">
        <div className="cue__inner">
          <span>Scroll to explore</span>
          <span className="cue__line" />
        </div>
      </div>

      <header className="topbar">
        <p className="topbar__brand">The Land Changed First</p>
        <div className="topbar__tools">
          <SoundToggle />
        </div>
      </header>

      <ProgressNavigation ref={navRef} />
      <NarrativeOverlay onTheory={setTheory} />
      <CursorWords />

      <main>
        <div className="track" ref={trackRef} style={{ height: `${STORY_LENGTH_VH}vh` }} aria-hidden="true" />
      </main>

      <TheoryModal ids={theory} onClose={() => setTheory(null)} />
    </div>
  )
}
