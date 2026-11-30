import { forwardRef } from 'react'
import { PHASES } from '../data/narrative'
import { ui } from '../animation/sceneState'

/**
 * The seven stages as a column of small dots on the right edge. The active
 * stage is updated directly by the scroll timeline (no React re-render).
 */
const ProgressNavigation = forwardRef<HTMLElement>(function ProgressNavigation(_, ref) {
  return (
    <nav className="progress" aria-label="Story stages" ref={ref}>
      <ol className="progress__list">
        {PHASES.map((p, i) => (
          <li key={p.id}>
            <button
              type="button"
              className="progress__item"
              data-phase-index={i}
              onClick={() => ui.scrollToProgress(p.start + (i === 0 ? 0 : 1.5))}
            >
              <span className="progress__label">{p.label}</span>
              <span className="progress__dot" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ol>
    </nav>
  )
})

export default ProgressNavigation
