import { useEffect, useRef, useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { Ambience } from '../audio/ambience'
import { scene } from '../animation/sceneState'

/** Muted by default; ambience starts only after an explicit click. */
export default function SoundToggle() {
  const [on, setOn] = useState(false)
  const amb = useRef<Ambience | null>(null)

  useEffect(() => {
    if (!on) return
    const id = window.setInterval(() => amb.current?.setMood(scene.mood), 250)
    return () => window.clearInterval(id)
  }, [on])

  useEffect(() => () => amb.current?.dispose(), [])

  const toggle = () => {
    if (!amb.current) amb.current = new Ambience()
    if (on) amb.current.stop()
    else amb.current.start()
    setOn(!on)
  }

  return (
    <button type="button" className="icon-btn" onClick={toggle} aria-pressed={on} aria-label={on ? 'Mute ambient sound' : 'Play ambient sound'}>
      {on ? <Volume2 size={17} strokeWidth={1.3} /> : <VolumeX size={17} strokeWidth={1.3} />}
      <span className="icon-btn__label">{on ? 'Sound on' : 'Sound off'}</span>
    </button>
  )
}
