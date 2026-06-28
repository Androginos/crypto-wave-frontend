/** Terminal tarzı kısa crossover ping */
export function playCrossoverPing() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'sine'
    o.frequency.setValueAtTime(880, ctx.currentTime)
    o.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.12)
    g.gain.setValueAtTime(0.0001, ctx.currentTime)
    g.gain.exponentialRampToValueAtTime(0.15, ctx.currentTime + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.28)
    o.connect(g).connect(ctx.destination)
    o.start()
    o.stop(ctx.currentTime + 0.3)
    setTimeout(() => ctx.close().catch(() => {}), 500)
  } catch {
    /* ignore */
  }
}

/** Kritik confluence eşiği (≥7) — mekanik terminal klik */
export function playCriticalAlert() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    const t = ctx.currentTime

    const click = ctx.createOscillator()
    const clickGain = ctx.createGain()
    click.type = 'square'
    click.frequency.setValueAtTime(1200, t)
    click.frequency.exponentialRampToValueAtTime(400, t + 0.04)
    clickGain.gain.setValueAtTime(0.0001, t)
    clickGain.gain.exponentialRampToValueAtTime(0.22, t + 0.005)
    clickGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.06)
    click.connect(clickGain).connect(ctx.destination)
    click.start(t)
    click.stop(t + 0.07)

    const tone = ctx.createOscillator()
    const toneGain = ctx.createGain()
    tone.type = 'triangle'
    tone.frequency.setValueAtTime(660, t + 0.05)
    toneGain.gain.setValueAtTime(0.0001, t + 0.05)
    toneGain.gain.exponentialRampToValueAtTime(0.12, t + 0.07)
    toneGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.25)
    tone.connect(toneGain).connect(ctx.destination)
    tone.start(t + 0.05)
    tone.stop(t + 0.26)

    setTimeout(() => ctx.close().catch(() => {}), 400)
  } catch {
    /* ignore */
  }
}
