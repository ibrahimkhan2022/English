import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { THEORY, TheoryId } from '../data/narrative'

/** Optional postcolonial-theory notes, shown only when the visitor asks. */
export default function TheoryModal({ ids, onClose }: { ids: TheoryId[] | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (ids && !d.open) d.showModal()
    if (!ids && d.open) d.close()
  }, [ids])

  return (
    <dialog
      ref={ref}
      className="theory"
      aria-labelledby="theory-title"
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose() }}
      data-lenis-prevent
    >
      <div className="theory__inner">
        <p className="eyebrow" id="theory-title">Postcolonial lens</p>
        {(ids ?? []).map((id) => {
          const t = THEORY[id]
          return (
            <section key={id} className="theory__item">
              <h2 className="theory__term">{t.term}</h2>
              <p className="theory__body">{t.body}</p>
              <p className="theory__novel"><span className="eyebrow eyebrow--inline">In the novel</span>{t.inNovel}</p>
            </section>
          )
        })}
        <button type="button" className="icon-btn theory__close" onClick={onClose} aria-label="Close theory note" autoFocus>
          <X size={18} strokeWidth={1.4} />
        </button>
      </div>
    </dialog>
  )
}
