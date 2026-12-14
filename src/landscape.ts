// Some mobile browsers expose this API only in fullscreen. Others omit it
// entirely. An orientation change, not a resolved promise, dismisses the hint.
type LockableScreen = ScreenOrientation & { lock?: (mode: 'landscape') => Promise<void> }

export function mobileLandscape() {
  const mobile = matchMedia('(pointer: coarse) and (hover: none)')
  const portrait = matchMedia('(orientation: portrait)')
  const orientation = screen.orientation as LockableScreen | undefined
  const hint = document.createElement('dialog')
  hint.id = 'rotate'
  hint.setAttribute('aria-labelledby', 'rotate-title')
  hint.innerHTML = `<img src="/shell.svg" width="68" alt="">
    <h2 id="rotate-title">Turn your device</h2>
    <p>Rotate to landscape for a wider view of the reef.</p>
    <button class="primary" data-lock hidden>Enter landscape</button>
    <button data-skip>Continue in portrait</button>`
  document.body.append(hint)
  const lockButton = hint.querySelector<HTMLButtonElement>('[data-lock]')!
  let skipped = false
  let playing = false

  function update() {
    if (!playing || !mobile.matches || !portrait.matches || skipped) {
      hint.close()
    } else if (!hint.open) {
      hint.showModal()
    }
  }

  function skip() {
    skipped = true
    update()
  }
  hint.querySelector('[data-skip]')!.addEventListener('click', skip)
  lockButton.addEventListener('click', () => void enter())
  hint.addEventListener('cancel', skip)
  portrait.addEventListener('change', update)

  async function enter(afterNavigation = false) {
    playing = true
    if (!mobile.matches || skipped) {
      return
    }
    update()
    if (!orientation?.lock) {
      return
    }
    // Loading another reef replaces the page and consumes the Play gesture.
    // Fullscreen needs a new tap on that page.
    if (afterNavigation && !document.fullscreenElement && document.fullscreenEnabled) {
      lockButton.hidden = false
      document.addEventListener('click', retry, { once: true })
      return
    }

    lockButton.hidden = true
    try {
      if (!document.fullscreenElement && document.fullscreenEnabled) {
        await document.documentElement.requestFullscreen()
      }
      if (playing && !skipped) {
        await orientation.lock('landscape')
      }
    } catch {
      // Leave the gesture available if the platform denied either request.
      lockButton.hidden = false
    }
  }

  function retry(event: Event) {
    if (playing && !skipped && event.target !== lockButton) {
      void enter()
    }
  }

  return {
    enter,
    leave() {
      playing = false
      update()
    },
    get waiting() {
      return hint.open
    },
  }
}
