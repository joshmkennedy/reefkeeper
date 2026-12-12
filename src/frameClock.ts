type Pace = 'still' | 'ambient' | 'active'

// Keep the display's refresh rate independent from the simulation clock.
// Skipped frames contribute elapsed time. Time spent paused or hidden does not.
export function frameClock() {
  let previous: number | undefined
  let next = 0
  let lastPace: Pace | undefined

  function reset() {
    previous = undefined
    lastPace = undefined
  }

  function tick(now: number, pace: Pace) {
    const changed = pace !== lastPace
    if (!changed && (pace === 'still' || now < next - 0.5)) {
      return
    }

    const dt =
      previous === undefined || lastPace === 'still' || pace === 'still'
        ? 0
        : Math.min(0.1, Math.max(0, now - previous) / 1000)
    const interval = 1000 / (pace === 'active' ? 60 : 30)
    // Carry the fractional deadline across refreshes (e.g. a 144 Hz display).
    next = (changed || now - next >= interval ? now : next) + interval
    lastPace = pace
    previous = now
    return dt
  }

  return { tick, reset }
}
