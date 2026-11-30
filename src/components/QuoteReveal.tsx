import type { Quote } from '../data/narrative'

/** A line of text the scroll timeline fades in as one piece. */
export function SplitWords({ text, className = '' }: { text: string; className?: string }) {
  return <span className={`w ${className}`}>{text}</span>
}

/** Break a quotation into segments, marking emphasised phrases (wording unchanged). */
function segments(text: string, emphasis: string[] = []) {
  if (!emphasis.length) return [{ text, em: false }]
  const re = new RegExp(`(${emphasis.map((e) => e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi')
  return text.split(re).filter(Boolean).map((t) => ({ text: t, em: emphasis.some((e) => e.toLowerCase() === t.toLowerCase()) }))
}

interface Props {
  quote: Quote
  anim: string
  size?: 'md' | 'lg' | 'xl'
  className?: string
  showSpeaker?: boolean
}

/**
 * A literary quotation, typeset as a blockquote.
 */
export default function QuoteReveal({ quote, anim, size = 'md', className = '', showSpeaker = true }: Props) {
  const segs = segments(quote.text, quote.emphasis)
  return (
    <figure className={`quote quote--${size} ${className}`} data-anim={anim}>
      {quote.lead && <p className="quote__lead">{quote.lead}</p>}
      <blockquote className="quote__text">
        <span className="quote__mark" aria-hidden="true">&ldquo;</span>
        {segs.map((s, si) => (s.em ? <span key={si} className="quote__em">{s.text}</span> : s.text))}
        <span className="quote__mark" aria-hidden="true">&rdquo;</span>
      </blockquote>
      <figcaption className="quote__cite">
        &mdash; {showSpeaker && quote.speaker ? <>{quote.speaker}, </> : null}<cite>The Berry Pickers</cite>, p. {quote.page}
      </figcaption>
    </figure>
  )
}
