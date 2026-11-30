import { forwardRef } from 'react'
import { PHASES, QUOTES, STATEMENTS, TITLE } from '../data/narrative'
import QuoteReveal, { SplitWords } from './QuoteReveal'

const desc = (i: number) => <p className="sr-only">{PHASES[i].sceneDescription}</p>

/**
 * All on-screen text: the title, one short statement per stage and the four
 * quotations. Every block starts hidden; the master scroll timeline reveals
 * and retires each one.
 */
const NarrativeOverlay = forwardRef<HTMLDivElement>(function NarrativeOverlay(_, ref) {
  const S = STATEMENTS
  return (
    <div className="stage" ref={ref}>
      {/* 01 — LAND */}
      <section className="phase" aria-labelledby="h-land">
        {desc(0)}
        <div className="block hero" data-anim="hero">
          <h1 id="h-land" className="hero__title" data-anim="hero-w1"><SplitWords text={TITLE.title} /></h1>
          <p className="hero__subtitle" data-anim="hero-sub">{TITLE.subtitle}</p>
        </div>
      </section>

      {/* 02 — OWNERSHIP */}
      <section className="phase" aria-labelledby="h-own">
        {desc(1)}
        <div className="block pos-left-low" data-anim="own">
          <h2 id="h-own" className="statement statement--xl" data-anim="own-h"><SplitWords text={S.ownership.headline} /></h2>
        </div>
      </section>

      {/* 03 — LABOUR */}
      <section className="phase" aria-labelledby="h-lab">
        {desc(2)}
        <div className="block pos-left-top" data-anim="lab-1">
          <h2 id="h-lab" className="statement statement--lg"><SplitWords text={S.labour.first} /></h2>
        </div>
        <div className="block pos-left-top" data-anim="lab-2">
          <h3 className="statement statement--lg"><SplitWords text={S.labour.second} /></h3>
        </div>
        <div className="block pos-right-low paper" data-anim="q51-wrap">
          <QuoteReveal quote={QUOTES.p51} anim="q51" />
        </div>
      </section>

      {/* 04 — LOSS */}
      <section className="phase" aria-labelledby="h-loss">
        {desc(3)}
        <div className="block pos-quote-top" data-anim="q17-wrap">
          <h2 id="h-loss" className="sr-only">Loss</h2>
          <QuoteReveal quote={QUOTES.p17} anim="q17" size="xl" className="quote--stark" />
        </div>
        <div className="block pos-left-low" data-anim="loss">
          <p className="statement statement--lg" data-anim="loss-1"><SplitWords text={S.loss.first} /></p>
          <p className="statement statement--lg statement--muted" data-anim="loss-2"><SplitWords text={S.loss.second} /></p>
        </div>
      </section>

      {/* 05 — RESISTANCE */}
      <section className="phase" aria-labelledby="h-res">
        {desc(4)}
        <div className="block pos-left-top" data-anim="res-1">
          <h2 id="h-res" className="statement statement--lg"><SplitWords text={S.resistance.first} /></h2>
        </div>
        <div className="block pos-left-top" data-anim="res-2">
          <h3 className="statement statement--lg"><SplitWords text={S.resistance.second} /></h3>
        </div>
        <div className="block pos-right-low" data-anim="q117-wrap">
          <QuoteReveal quote={QUOTES.p117} anim="q117" size="lg" />
        </div>
      </section>

      {/* 06 — PERCEPTION */}
      <section className="phase" aria-labelledby="h-per">
        {desc(5)}
        <h2 id="h-per" className="sr-only">Perception</h2>
        <div className="block pos-fill" data-anim="q103-wrap">
          <QuoteReveal quote={QUOTES.p103} anim="q103" size="xl" className="quote--loud" />
        </div>
        <div className="block pos-top-center" data-anim="per">
          <p className="statement statement--md statement--gold" data-anim="per-reveal"><SplitWords text={S.perception.reveal} /></p>
        </div>
      </section>

      {/* 07 — CONSEQUENCES */}
      <section className="phase" aria-labelledby="h-con">
        {desc(6)}
        <div className="block pos-final" data-anim="con">
          <h2 id="h-con" className="statement statement--lg" data-anim="con-1"><SplitWords text={S.consequences.first} /></h2>
          <p className="statement statement--sm statement--muted" data-anim="con-2"><SplitWords text={S.consequences.second} /></p>
        </div>
      </section>
    </div>
  )
})

export default NarrativeOverlay
