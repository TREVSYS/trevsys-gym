// Web Audio beeps: no audio files, works offline. The context is unlocked on the
// first user gesture so the timer can play without autoplay blocking.
let ctx: AudioContext | null = null
let scheduled: OscillatorNode[] = []

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return null
    ctx = new AC()
  }
  return ctx
}

export function unlockAudio() {
  const c = getCtx()
  if (!c) return
  if (c.state === 'suspended') void c.resume()
  // A silent blip fully unlocks iOS Safari.
  const o = c.createOscillator(); const g = c.createGain()
  g.gain.value = 0; o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + 0.01)
}

export function installAudioUnlock() {
  const h = () => { unlockAudio(); window.removeEventListener('pointerdown', h); window.removeEventListener('keydown', h) }
  window.addEventListener('pointerdown', h)
  window.addEventListener('keydown', h)
}

function tone(c: AudioContext, at: number, freq: number, dur: number): OscillatorNode {
  const o = c.createOscillator(); const g = c.createGain()
  o.type = 'sine'; o.frequency.value = freq
  g.gain.setValueAtTime(0.0001, at)
  g.gain.exponentialRampToValueAtTime(0.5, at + 0.02)
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  o.connect(g).connect(c.destination)
  o.start(at); o.stop(at + dur + 0.05)
  return o
}

/** Schedules the end-of-rest alarm on the audio clock, so it fires on time even if the tab is throttled. */
export function scheduleAlarm(secondsFromNow: number) {
  cancelAlarm()
  const c = getCtx()
  if (!c) return
  if (c.state === 'suspended') void c.resume()
  const t0 = c.currentTime + Math.max(0, secondsFromNow)
  scheduled = [tone(c, t0, 880, 0.18), tone(c, t0 + 0.25, 880, 0.18), tone(c, t0 + 0.5, 1320, 0.4)]
}

export function cancelAlarm() {
  for (const o of scheduled) { try { o.stop() } catch { /* already stopped */ } }
  scheduled = []
}

export function beepNow() {
  const c = getCtx()
  if (!c) return
  tone(c, c.currentTime, 1046, 0.15)
}

export function celebrate() {
  const c = getCtx()
  if (!c) return
  const t = c.currentTime
  ;[523, 659, 784, 1046].forEach((f, i) => tone(c, t + i * 0.09, f, 0.2))
}
