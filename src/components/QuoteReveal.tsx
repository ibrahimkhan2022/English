import { Fragment } from 'react'
import type { Quote } from '../data/narrative'

/** Split text into masked words for scroll-scrubbed reveals. */
export function SplitWords({ text, className = '' }: { text: string; className?: string }) {
  const words = text.split(' ')
  return (
    <>
      {words.map((w, i) => (
        <Fragment key={i}>
          <span className={`mask ${className}`}>
            <span className="w">{w}</span>
          </span>
          {i < words.length - 1 ? ' ' : ''}
        </Fragment>
      ))}
    </>
  )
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
 * A literary quotation, typeset as a blockquote. Each word is a span so the
 * timeline can "read" it in as the visitor scrolls.
 */
export default function QuoteReveal({ quote, anim, size = 'md', className = '', showSpeaker = true }: Props) {
  const segs = segments(quote.text, quote.emphasis)
  return (
    <figure className={`quote quote--${size} ${className}`} data-anim={anim}>
      {quote.lead && <p className="quote__lead">{quote.lead}</p>}
      <blockquote className="quote__text">
        <span className="quote__mark" aria-hidden="true">&ldquo;</span>
        {segs.map((s, si) => {
          const words = s.text.split(/(\s+)/)
          return (
            <span key={si} className={s.em ? 'quote__em' : undefined}>
              {words.map((w, wi) => (/^\s+$/.test(w) ? w : w ? <span key={wi} className="qw">{w}</span> : null))}
            </span>
          )
        })}
        <span className="quote__mark" aria-hidden="true">&rdquo;</span>
      </blockquote>
      <figcaption className="quote__cite">
        {showSpeaker && quote.speaker ? <span className="quote__speaker">{quote.speaker}</span> : null}
        <span>&mdash; <cite>The Berry Pickers</cite>, p. {quote.page}</span>
      </figcaption>
    </figure>
  )
}
