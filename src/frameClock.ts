export type Pace = 'still' | 'ambient' | 'active'

export interface PointerWakeState {
  buttons: number
  pointerType?: string
  dragging: boolean
  placing: boolean
  aimingTide: boolean
  attackPreview: boolean
  onCanvas: boolean
}

export function shouldWakeOnPointerMove(state: PointerWakeState) {
  if (state.buttons !== 0 || state.pointerType === 'touch' || state.dragging) {
    return true
  }

  return state.onCanvas && (state.placing || state.aimingTide || state.attackPreview)
}

// Keep the display's refresh rate independent from the simulation clock.
// Skipped frames contribute elapsed time. Time spent paused or hidden does not.
export function frameClock(interactiveMs = 300) {
  let previous: number | undefined
  let next = 0
  let lastPace: Pace | undefined
  let interactiveUntil = 0
  let wakePending = false

  function reset() {
    previous = undefined
    lastPace = undefined
    interactiveUntil = 0
    wakePending = false
  }

  function wake() {
    wakePending = true
  }

  function tick(now: number, pace: Pace) {
    if (pace === 'still') {
      wakePending = false
      interactiveUntil = 0
    } else if (wakePending) {
      wakePending = false
      interactiveUntil = Math.max(interactiveUntil, now + interactiveMs)
    }

    const effective: Pace =
      pace === 'still'
        ? 'still'
        : pace === 'active' || now < interactiveUntil
          ? 'active'
          : 'ambient'

    const changed = effective !== lastPace
    const cooling = lastPace === 'active' && effective === 'ambient'
    const deadline = cooling && previous !== undefined ? previous + 1000 / 30 : next
    if ((!changed || cooling) && (effective === 'still' || now < deadline - 0.5)) {
      return
    }

    const dt =
      previous === undefined || lastPace === 'still' || effective === 'still'
        ? 0
        : Math.min(0.1, Math.max(0, now - previous) / 1000)
    const interval = 1000 / (effective === 'active' ? 60 : 30)
    // Carry the fractional deadline across refreshes (e.g. a 144 Hz display).
    next = (changed || now - next >= interval ? now : next) + interval
    lastPace = effective
    previous = now
    return dt
  }

  return {
    tick, wake, reset,
    // Share the same activity window with idle preparation and render scaling.
    get active() {
      return wakePending || lastPace === 'active'
    },
  }
}
