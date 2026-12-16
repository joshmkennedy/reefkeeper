// Wall-clock time, independent of 1×/2× combat. Keep saving and settling
// synchronous so a reload during the pause restores the earned choice.
export class WaveTransition {
  private remaining = 0
  private readyAt = 0
  private pressed?: number

  get finishing() {
    return this.remaining > 0
  }

  get guarding() {
    return this.finishing || this.readyAt > 0
  }

  reset() {
    this.remaining = 0
    this.readyAt = 0
    this.pressed = undefined
  }

  begin() {
    this.reset()
    this.remaining = 1
  }

  advance(seconds: number) {
    if (!this.finishing) {
      return false
    }
    this.remaining = Math.max(0, this.remaining - seconds)
    return !this.finishing
  }

  reveal(now: number, choices: boolean) {
    // The third card finishes its staggered entrance at 490 ms.
    this.readyAt = now + (choices ? 500 : 250)
  }

  locked(now: number) {
    return this.finishing || now < this.readyAt
  }

  press(id: number, now: number) {
    if (this.locked(now)) {
      return false
    }
    if (this.readyAt) {
      this.pressed = id
    }
    return true
  }

  click(id: number | undefined, now: number, keyboard: boolean) {
    // Some browsers still dispatch clicks as MouseEvents without a pointer ID.
    const fresh = this.pressed !== undefined && (id === undefined || id === this.pressed)
    if (this.locked(now) || (this.readyAt && !keyboard && !fresh)) {
      return false
    }
    this.reset()
    return true
  }
}

export function guardWaveInput(transition: WaveTransition, available: () => boolean) {
  function block(event: Event) {
    event.preventDefault()
    event.stopImmediatePropagation()
  }

  // Capture before either HUD handles the event. A down during the entrance
  // must remain invalid even if the player releases after the cards settle.
  window.addEventListener('pointerdown', event => {
    if (transition.guarding && available() && !transition.press(event.pointerId, event.timeStamp)) {
      block(event)
    }
  }, true)
  window.addEventListener('click', event => {
    if (transition.guarding && available() && !transition.click(event.pointerId, event.timeStamp, event.detail === 0)) {
      block(event)
    }
  }, true)
  window.addEventListener('keydown', event => {
    if (transition.guarding && available() && (event.key === 'Enter' || event.key === ' ') &&
        (event.repeat || transition.locked(event.timeStamp))) {
      block(event)
    }
  }, true)
}
