import { STATEMENTS } from '../data/narrative'
import { ui } from '../animation/sceneState'

/**
 * Fragments that become legible as the cursor moves across the gathering.
 * Their screen positions are projected from 3D anchors every frame inside
 * ProtestEnvironment; this component only provides the elements.
 */
export default function CursorWords() {
  return (
    <div className="cursor-words" aria-hidden="true">
      {STATEMENTS.resistance.words.map((w, i) => (
        <span key={w} className="cursor-word" ref={(el) => { ui.wordEls[i] = el }} style={{ opacity: 0 }}>
          {w}
        </span>
      ))}
    </div>
  )
}
