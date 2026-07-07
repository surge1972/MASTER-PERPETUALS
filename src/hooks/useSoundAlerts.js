/**
 * useSoundAlerts — plays subtle audio on fill events
 * Uses Web Audio API — no external files needed
 */
import { useRef, useCallback } from 'react'

function createFillSound(ctx, type) {
  const osc  = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.connect(gain)
  gain.connect(ctx.destination)

  if (type === 'buy') {
    osc.frequency.setValueAtTime(880, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(1100, ctx.currentTime + 0.1)
  } else if (type === 'sell') {
    osc.frequency.setValueAtTime(660, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.1)
  } else {
    osc.frequency.setValueAtTime(440, ctx.currentTime)
  }

  gain.gain.setValueAtTime(0.15, ctx.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15)

  osc.type = 'sine'
  osc.start(ctx.currentTime)
  osc.stop(ctx.currentTime + 0.15)
}

export function useSoundAlerts(enabled = true) {
  const ctxRef = useRef(null)

  function getCtx() {
    if (!ctxRef.current) {
      ctxRef.current = new (window.AudioContext || window.webkitAudioContext)()
    }
    return ctxRef.current
  }

  const playFill = useCallback((side) => {
    if (!enabled) return
    try {
      const ctx = getCtx()
      if (ctx.state === 'suspended') ctx.resume()
      createFillSound(ctx, side)
    } catch(e) {}
  }, [enabled])

  const playError = useCallback(() => {
    if (!enabled) return
    try {
      const ctx = getCtx()
      const osc  = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.frequency.setValueAtTime(220, ctx.currentTime)
      gain.gain.setValueAtTime(0.1, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3)
      osc.type = 'square'
      osc.start(ctx.currentTime)
      osc.stop(ctx.currentTime + 0.3)
    } catch(e) {}
  }, [enabled])

  return { playFill, playError }
}
