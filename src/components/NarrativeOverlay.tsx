import { forwardRef } from 'react'
import { PHASES, QUOTES, STATEMENTS, TITLE, TheoryId } from '../data/narrative'
import QuoteReveal, { SplitWords } from './QuoteReveal'

interface Props {
  onTheory: (ids: TheoryId[]) => void
}

function TheoryMarker({ ids, onTheory, label }: { ids: TheoryId[]; onTheory: Props['onTheory']; label: string }) {
  return (
    <button type="button" className="theory-marker" onClick={() => onTheory(ids)} aria-haspopup="dialog">
      <span className="theory-marker__dot" aria-hidden="true" />
      <span className="theory-marker__label">Theory</span>
      <span className="sr-only">: {label}</span>
    </button>
  )
}

const desc = (i: number) => <p className="sr-only">{PHASES[i].sceneDescription}</p>

/**
 * All narrative text, as semantic HTML layered over the 3D world. Every block
 * starts hidden; the master scroll timeline reveals and retires each one.
 */
const NarrativeOverlay = forwardRef<HTMLDivElement, Props>(function NarrativeOverlay({ onTheory }, ref) {
  const S = STATEMENTS
  return (
    <div className="stage" ref={ref}>
      {/* 01 — LAND */}
      <section className="phase" aria-labelledby="h-land">
        {desc(0)}
        <div className="block hero" data-anim="hero">
          <h1 id="h-land" className="hero__title">
            <span className="hero__line" data-anim="hero-w1"><SplitWords text="The Land" /></span>
            <span className="hero__line hero__line--mid" data-anim="hero-w2"><SplitWords text="Changed" /></span>
            <span className="hero__line" data-anim="hero-w3"><SplitWords text="First." /></span>
          </h1>
          <p className="hero__subtitle" data-anim="hero-sub">{TITLE.subtitle}</p>
          <p className="eyebrow hero__eyebrow" data-anim="hero-phase">{TITLE.phaseSubtitle}</p>
        </div>
      </section>

      {/* 02 — OWNERSHIP */}
      <section className="phase" aria-labelledby="h-own">
        {desc(1)}
        <div className="block pos-left-low" data-anim="own">
          <p className="eyebrow">02 &mdash; Ownership</p>
          <h2 id="h-own" className="statement statement--xl" data-anim="own-h"><SplitWords text={S.ownership.headline} /></h2>
          <p className="body" data-anim="own-body">{S.ownership.body}</p>
          <TheoryMarker ids={['control', 'dispossession']} onTheory={onTheory} label="Colonial control and land dispossession" />
        </div>
      </section>

      {/* 03 — LABOUR */}
      <section className="phase" aria-labelledby="h-lab">
        {desc(2)}
        <div className="block pos-left-top" data-anim="lab-1">
          <p className="eyebrow">03 &mdash; Labour</p>
          <h2 id="h-lab" className="statement statement--lg"><SplitWords text={S.labour.first} /></h2>
        </div>
        <div className="block pos-left-top" data-anim="lab-2">
          <p className="eyebrow">03 &mdash; Labour</p>
          <h3 className="statement statement--lg"><SplitWords text={S.labour.second} /></h3>
        </div>
        <div className="block pos-right-low paper" data-anim="q51-wrap">
          <QuoteReveal quote={QUOTES.p51} anim="q51" />
          <p className="body body--small" data-anim="lab-body">{S.labour.body}</p>
          <TheoryMarker ids={['exploitation']} onTheory={onTheory} label="Economic exploitation" />
        </div>
      </section>

      {/* 04 — LOSS */}
      <section className="phase" aria-labelledby="h-loss">
        {desc(3)}
        <div className="block pos-quote-top" data-anim="q17-wrap">
          <h2 id="h-loss" className="sr-only">04 &mdash; Loss</h2>
          <QuoteReveal quote={QUOTES.p17} anim="q17" size="xl" className="quote--stark" />
        </div>
        <div className="block pos-left-low" data-anim="loss">
          <p className="eyebrow">04 &mdash; Loss</p>
          <p className="statement statement--lg" data-anim="loss-1"><SplitWords text={S.loss.first} /></p>
          <p className="statement statement--lg statement--muted" data-anim="loss-2"><SplitWords text={S.loss.second} /></p>
          <p className="body body--small" data-anim="loss-body">{S.loss.body}</p>
          <TheoryMarker ids={['exploitation', 'othering']} onTheory={onTheory} label="Economic exploitation and othering" />
        </div>
      </section>

      {/* 05 — RESISTANCE */}
      <section className="phase" aria-labelledby="h-res">
        {desc(4)}
        <div className="block pos-left-top" data-anim="res-1">
          <p className="eyebrow">05 &mdash; Resistance</p>
          <h2 id="h-res" className="statement statement--lg"><SplitWords text={S.resistance.first} /></h2>
        </div>
        <div className="block pos-left-top" data-anim="res-2">
          <p className="eyebrow">05 &mdash; Resistance</p>
          <h3 className="statement statement--lg"><SplitWords text={S.resistance.second} /></h3>
          <p className="body body--small" data-anim="res-body">{S.resistance.body}</p>
          <TheoryMarker ids={['resistance']} onTheory={onTheory} label="Indigenous resistance" />
        </div>
        <div className="block pos-right-low" data-anim="q117-wrap">
          <QuoteReveal quote={QUOTES.p117} anim="q117" size="lg" />
        </div>
        <p className="block hint" data-anim="res-hint" aria-hidden="true">
          <span className="hint__line" />{S.resistance.hint}
        </p>
      </section>

      {/* 06 — PERCEPTION */}
      <section className="phase" aria-labelledby="h-per">
        {desc(5)}
        <h2 id="h-per" className="sr-only">06 &mdash; Perception</h2>
        <div className="block pos-fill" data-anim="q103-wrap">
          <QuoteReveal quote={QUOTES.p103} anim="q103" size="xl" className="quote--loud" />
        </div>
        <div className="block pos-top-center" data-anim="per">
          <p className="eyebrow">06 &mdash; Perception</p>
          <p className="statement statement--md statement--gold" data-anim="per-reveal"><SplitWords text={STATEMENTS.perception.reveal} /></p>
          <p className="body body--small body--center" data-anim="per-body">{STATEMENTS.perception.body}</p>
          <TheoryMarker ids={['othering']} onTheory={onTheory} label="Othering" />
        </div>
      </section>

      {/* 07 — CONSEQUENCES */}
      <section className="phase" aria-labelledby="h-con">
        {desc(6)}
        <div className="block pos-final" data-anim="con">
          <p className="eyebrow">07 &mdash; Consequences</p>
          <h2 id="h-con" className="statement statement--lg" data-anim="con-1"><SplitWords text={S.consequences.first} /></h2>
          <p className="statement statement--sm statement--muted" data-anim="con-2"><SplitWords text={S.consequences.second} /></p>
        </div>
      </section>
    </div>
  )
})

export default NarrativeOverlay
