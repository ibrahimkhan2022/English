/**
 * Generated ambience (Web Audio): wind, a low forest bed and occasional soft
 * birdsong in the early phases, with a darker tone as the story progresses.
 * No audio files, no music, nothing plays until the visitor clicks.
 */
export class Ambience {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private windFilter: BiquadFilterNode | null = null
  private windGain: GainNode | null = null
  private bedFilter: BiquadFilterNode | null = null
  private droneGain: GainNode | null = null
  private birdTimer = 0
  private mood = 0
  running = false

  private noiseBuffer(ctx: AudioContext, seconds = 4) {
    const b = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate)
    const d = b.getChannelData(0)
    let last = 0
    for (let i = 0; i < d.length; i++) {
      const white = Math.random() * 2 - 1
      last = (last + 0.02 * white) / 1.02 // brown-ish
      d[i] = last * 3.5
    }
    return b
  }

  start() {
    if (this.running) return
    if (!this.ctx) this.build()
    const ctx = this.ctx!
    ctx.resume()
    this.master!.gain.cancelScheduledValues(ctx.currentTime)
    this.master!.gain.setTargetAtTime(0.55, ctx.currentTime, 1.2)
    this.running = true
    this.scheduleBird()
  }

  stop() {
    if (!this.ctx || !this.running) return
    this.master!.gain.setTargetAtTime(0, this.ctx.currentTime, 0.4)
    this.running = false
    window.clearTimeout(this.birdTimer)
  }

  private build() {
    const ctx = new AudioContext()
    this.ctx = ctx
    const master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)
    this.master = master

    // wind: filtered noise with slow gusts
    const wind = ctx.createBufferSource()
    wind.buffer = this.noiseBuffer(ctx, 6)
    wind.loop = true
    const wf = ctx.createBiquadFilter()
    wf.type = 'bandpass'
    wf.frequency.value = 520
    wf.Q.value = 0.6
    const wg = ctx.createGain()
    wg.gain.value = 0.25
    const lfo = ctx.createOscillator()
    lfo.frequency.value = 0.07
    const lfoGain = ctx.createGain()
    lfoGain.gain.value = 0.12
    lfo.connect(lfoGain).connect(wg.gain)
    const lfo2 = ctx.createOscillator()
    lfo2.frequency.value = 0.045
    const lfo2Gain = ctx.createGain()
    lfo2Gain.gain.value = 220
    lfo2.connect(lfo2Gain).connect(wf.frequency)
    wind.connect(wf).connect(wg).connect(master)
    wind.start(); lfo.start(); lfo2.start()
    this.windFilter = wf
    this.windGain = wg

    // low forest bed
    const bed = ctx.createBufferSource()
    bed.buffer = this.noiseBuffer(ctx, 5)
    bed.loop = true
    const bf = ctx.createBiquadFilter()
    bf.type = 'lowpass'
    bf.frequency.value = 260
    const bg = ctx.createGain()
    bg.gain.value = 0.18
    bed.connect(bf).connect(bg).connect(master)
    bed.start()
    this.bedFilter = bf

    // a quiet low drone that rises as the story darkens
    const dg = ctx.createGain()
    dg.gain.value = 0
    const dfil = ctx.createBiquadFilter()
    dfil.type = 'lowpass'
    dfil.frequency.value = 400
    ;[55, 82.4, 110.3].forEach((f, i) => {
      const o = ctx.createOscillator()
      o.type = i === 1 ? 'triangle' : 'sine'
      o.frequency.value = f
      o.detune.value = (i - 1) * 4
      o.connect(dfil)
      o.start()
    })
    dfil.connect(dg).connect(master)
    this.droneGain = dg
  }

  private scheduleBird() {
    window.clearTimeout(this.birdTimer)
    if (!this.running) return
    this.birdTimer = window.setTimeout(() => {
      if (this.mood < 1.6) this.chirp()
      this.scheduleBird()
    }, 2600 + Math.random() * 5200)
  }

  private chirp() {
    const ctx = this.ctx
    if (!ctx || !this.master) return
    const t0 = ctx.currentTime
    const notes = 2 + Math.floor(Math.random() * 3)
    const base = 2600 + Math.random() * 1400
    const pan = ctx.createStereoPanner()
    pan.pan.value = Math.random() * 1.6 - 0.8
    pan.connect(this.master)
    for (let i = 0; i < notes; i++) {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      const t = t0 + i * 0.13
      o.type = 'sine'
      o.frequency.setValueAtTime(base, t)
      o.frequency.exponentialRampToValueAtTime(base * (1.25 + Math.random() * 0.3), t + 0.07)
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(0.022, t + 0.015)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11)
      o.connect(g).connect(pan)
      o.start(t)
      o.stop(t + 0.14)
    }
  }

  /** Follow the story's mood (0..6). */
  setMood(m: number) {
    this.mood = m
    const ctx = this.ctx
    if (!ctx || !this.running) return
    const now = ctx.currentTime
    const dark = Math.min(1, Math.max(0, (m - 2) / 3))
    this.windFilter!.Q.setTargetAtTime(0.6 + dark * 1.4, now, 0.8)
    this.windGain!.gain.setTargetAtTime(0.25 + dark * 0.08, now, 0.8)
    this.bedFilter!.frequency.setTargetAtTime(260 - dark * 120, now, 0.8)
    this.droneGain!.gain.setTargetAtTime(0.012 + dark * 0.05, now, 1.5)
  }

  dispose() {
    this.stop()
    this.ctx?.close()
    this.ctx = null
  }
}
