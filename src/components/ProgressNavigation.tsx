import { forwardRef } from 'react'
import { PHASES } from '../data/narrative'
import { ui } from '../animation/sceneState'

/**
 * Edge-mounted progress line with the seven stages. The active stage and the
 * fill are updated directly by the scroll timeline (no React re-render).
 */
const ProgressNavigation = forwardRef<HTMLElement>(function ProgressNavigation(_, ref) {
  return (
    <nav className="progress" aria-label="Story stages" ref={ref}>
      <div className="progress__track" aria-hidden="true">
        <div className="progress__fill" data-progress-fill />
      </div>
      <ol className="progress__list">
        {PHASES.map((p, i) => (
          <li key={p.id} style={{ ['--pos' as string]: `${(p.start / 100) * 100}%` }}>
            <button
              type="button"
              className="progress__item"
              data-phase-index={i}
              onClick={() => ui.scrollToProgress(p.start + (i === 0 ? 0 : 1.5))}
            >
              <span className="progress__label">{p.num} &mdash; {p.label}</span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  )
})

export default ProgressNavigation
