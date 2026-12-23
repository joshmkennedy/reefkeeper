import { local, sharingControl } from '../playtest.ts'
import { nextControl } from '../focus.ts'
import crest from './crest.svg'
import './menu.css'
import type { Expedition } from '../expedition.ts'
import type { Lineage } from '../lineage.ts'
import { howToPlay, icon as symbol, menuIcon as icon } from '../ui.ts'
import type { Reef } from '../layout.ts'
import { reefMap, route, stopBriefing } from './atlas.ts'
import { lineageView, navigateLineage, selectLineagePage } from './lineage.ts'
import { enabled, remember } from './preferences.ts'
import { openers, type Opener } from '../species.ts'
import { openingChoice } from './opening.ts'
import './atlas.css'

type MenuActions = {
  enter: (action: 'new-expedition' | 'continue-expedition' | 'visit-shop', starter?: Opener) => void
  previewSeed: () => number
  onPrepareNew?: () => void
  getExpedition: () => Expedition | null
  getLineage: () => Lineage
  unlockCatalyst: (id: string) => Promise<boolean>
  toggleSound: () => boolean
}

export function createMenu(photos: Record<string, string>, actions: MenuActions) {
  const dialog = document.createElement('dialog')
  dialog.id = 'title-menu'
  dialog.setAttribute('closedby', 'none')
  dialog.setAttribute('aria-labelledby', 'game-title')
  dialog.innerHTML = `
    <div class="title-frame" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    <div class="title-content">
      <div class="title-brand">
        <img src="${crest}" alt="">
        <h1 id="game-title">Reef<span>keeper</span></h1>
        <div class="subtitle">Tower Defense</div>
      </div>
      <div class="title-options">
        <button class="primary" data-menu="play" autofocus>${icon('play')}<span></span></button>
        <button data-menu="new">${icon('restart')}New expedition</button>
        <button data-menu="lineage">${symbol('flower')}Lineage</button>
        <button data-menu="guide">${icon('guide')}How to play</button>
        <button data-menu="settings">${icon('settings')}Settings</button>
      </div>
      <section class="title-panel" hidden>
        <div></div>
        <button class="return" data-menu="back">${icon('back')}Back</button>
      </section>
    </div>`
  document.body.append(dialog)

  const options = dialog.querySelector<HTMLElement>('.title-options')!
  const panel = dialog.querySelector('section')!
  const content = panel.querySelector('div')!
  const play = options.querySelector('button')!
  const newExpedition = options.querySelector<HTMLButtonElement>('[data-menu="new"]')!
  options.append(sharingControl())
  const settingsShare = sharingControl()

  let opener = play
  let map: { expedition: Expedition | null, starter?: Opener } | undefined
  let purchasing = false
  let sound = true
  let drift = enabled('drift') && !matchMedia('(prefers-reduced-motion: reduce)').matches
  let markers = enabled('markers')

  function show(soundEnabled: boolean) {
    const expedition = actions.getExpedition()
    sound = soundEnabled
    newExpedition.hidden = !expedition
    const label = play.querySelector('span')!
    if (expedition) {
      const status = expedition.evolution ? 'Evolution'
        : expedition.shop && expedition.index > 0 ? 'Reef map'
        : expedition.game.phase === 'reward' ? 'Blessing' : `Wave ${expedition.game.wave}`
      label.innerHTML = `Continue<small>${route[expedition.index].name} · ${status}</small>`
    } else {
      label.textContent = 'New expedition'
    }
    map = undefined
    content.replaceChildren()

    dialog.setAttribute('aria-labelledby', 'game-title')
    options.hidden = false
    panel.hidden = true
    if (!dialog.open) {
      dialog.showModal()
    }
    play.focus()
  }

  function back() {
    if (map?.starter) {
      showPicker(map.starter)
      return
    }

    map = undefined
    content.replaceChildren()
    panel.hidden = true
    options.hidden = false
    dialog.setAttribute('aria-labelledby', 'game-title')
    opener.focus()
  }

  function selectStop(stop: Reef | 'shop', expedition: Expedition | null) {
    for (const button of panel.querySelectorAll<HTMLButtonElement>('.waypoint:enabled')) {
      const selected = stop === 'shop' ? button.dataset.menu === 'shop' : button.dataset.reef === stop.id
      button.setAttribute('aria-pressed', String(selected))
    }
    panel.querySelector<HTMLElement>('.briefing')!.innerHTML = stopBriefing(stop, expedition, actions.previewSeed())
  }

  function selectCurrent(expedition: Expedition | null, firstStop = false) {
    const shop = firstStop && expedition?.shop && expedition.index > 0
    selectStop(shop ? 'shop' : route[expedition?.index ?? 0], expedition)
    panel.querySelector<HTMLButtonElement>('.briefing .primary')!.focus({ preventScroll: true })
  }

  function showPicker(previous?: Opener) {
    actions.onPrepareNew?.()
    open(actions.getExpedition() ? newExpedition : play, openingChoice(photos))
    if (previous) {
      panel.querySelector<HTMLButtonElement>(`[data-starter="${previous}"]`)?.focus()
    }
  }

  // A fresh route is a preview until Defend reef. Back can still return
  // to an existing save without replacing it or starting the camera tour.
  function showMap(arrival = false, starter?: Opener) {
    const expedition = starter ? null : actions.getExpedition()
    if (!expedition && !starter) {
      showPicker()
      return
    }

    open(play, reefMap(expedition, arrival))
    map = { expedition, starter }
    selectCurrent(expedition, true)
  }

  function selectWaypoint(button: HTMLButtonElement) {
    if (button.getAttribute('aria-pressed') === 'true') {
      return
    }
    const stop = button.dataset.menu === 'shop' ? 'shop' : route.find(reef => reef.id === button.dataset.reef)
    if (stop && map) {
      selectStop(stop, map.expedition)
    }
  }

  panel.addEventListener('focusin', event => {
    if (event.target instanceof HTMLButtonElement && event.target.matches('.waypoint')) {
      selectWaypoint(event.target)
    }
  })

  function onMap() {
    return !!map
  }

  function showLineage() {
    const button = options.querySelector<HTMLButtonElement>('[data-menu="lineage"]')!
    open(button, lineageView(actions.getLineage(), photos, !!actions.getExpedition()))
  }

  async function unlock(button: HTMLButtonElement, id: string) {
    if (button.disabled || actions.getExpedition()) {
      return
    }

    purchasing = true
    panel.setAttribute('aria-busy', 'true')
    button.textContent = 'Saving…'
    try {
      const success = await actions.unlockCatalyst(id).catch(() => false)
      if (!button.isConnected) {
        return
      }
      const scrollTop = content.querySelector('.lineage-scroll')!.scrollTop
      content.innerHTML = lineageView(actions.getLineage(), photos, !!actions.getExpedition())
      selectLineagePage(content.querySelector('.lineage')!, 'catalysts')
      const next = content.querySelector<HTMLElement>('.lineage-scroll')!
      next.scrollTop = scrollTop
      next.focus({ preventScroll: true })
      if (!success) {
        content.querySelector('[role="status"]')!.textContent = 'Could not unlock this Catalyst.'
      }
    } finally {
      purchasing = false
      panel.removeAttribute('aria-busy')
    }
  }

  function open(button: HTMLButtonElement, html: string) {
    map = undefined
    opener = button
    options.hidden = true
    content.innerHTML = html
    content.querySelector('h2')!.id = 'menu-heading'
    dialog.setAttribute('aria-labelledby', 'menu-heading')
    panel.hidden = false
    // The map focuses its primary action after selecting the next stop.
    // Focusing Temple first would briefly announce the wrong reef.
    if (!content.querySelector('.campaign')) {
      const focus = panel.querySelector<HTMLElement>('.lineage-scroll') ?? panel.querySelector('button')!
      focus.focus({ preventScroll: true })
    }
    dialog.scrollTop = 0
  }

  dialog.addEventListener('click', (event) => {
    if (dialog.inert || purchasing || !(event.target instanceof Element)) {
      return
    }
    const button = event.target.closest('button')
    const id = button?.dataset.menu
    if (!button) {
      return
    }

    if (id === 'play') {
      showMap()
    } else if (id === 'visit-shop') {
      actions.enter('visit-shop')
    } else if (id === 'reef' || id === 'shop') {
      selectWaypoint(button)
    } else if (id === 'current' && map) {
      selectCurrent(map.expedition)
    } else if (id === 'confirm') {
      showPicker()
    } else if (id === 'choose') {
      const starter = openers.find(kind => kind === button.dataset.starter)
      if (starter) {
        showMap(false, starter)
      }
    } else if (id === 'launch' && map) {
      actions.enter(map.expedition ? 'continue-expedition' : 'new-expedition', map.starter)
    } else if (id === 'back') {
      back()
    } else if (id === 'lineage') {
      showLineage()
    } else if (id === 'entries' || id === 'catalysts') {
      selectLineagePage(content.querySelector('.lineage')!, id)
    } else if (button.dataset.catalyst) {
      void unlock(button, button.dataset.catalyst)
    } else if (id === 'guide') {
      const expedition = actions.getExpedition()
      open(button, '<h2>How to play</h2>' + howToPlay(photos, {
        version: expedition?.game.combatVersion, shopCurrency: expedition?.shopCurrency, roster: expedition?.colony.roster,
      }))
    } else if (id === 'new') {
      open(
        button,
        `<h2>Abandon expedition?</h2>
        <p>Start again at ${route[0].name} with a fresh roster and budget. Your Lineage and Catalysts carry over.</p>
        <button class="primary" data-menu="confirm">New expedition</button>`,
      )
      panel.querySelector<HTMLButtonElement>('[data-menu="back"]')!.focus()
    } else if (id === 'settings') {
      open(
        button,
        `<h2>Settings</h2>
        <button data-menu="sound" aria-pressed="${sound}">${symbol('sound')}<span>Sound effects</span></button>
        <button data-menu="markers" aria-pressed="${markers}">${symbol('reset')}<span>Enemy markers</span></button>
        <button data-menu="drift" aria-pressed="${drift}">${symbol('fit')}<span>Menu camera drift</span></button>
        ${local ? '<p class="playtest-link"><a href="./?history" target="_blank" rel="noopener">Open local play history ↗</a><br>Press F on the reef to flag a moment.</p>' : ''}`,
      )
      content.append(settingsShare)
    } else if (id === 'sound') {
      sound = actions.toggleSound()
      button.setAttribute('aria-pressed', String(sound))
    } else if (id === 'markers') {
      markers = !markers
      remember('markers', markers)
      button.setAttribute('aria-pressed', String(markers))
    } else if (id === 'drift') {
      drift = !drift
      remember('drift', drift)
      button.setAttribute('aria-pressed', String(drift))
    }
  })

  function cancel(event: Event) {
    event.preventDefault()
    if (!dialog.inert && !purchasing && !panel.hidden) {
      back()
    }
  }
  dialog.addEventListener('cancel', cancel)
  dialog.addEventListener('keydown', (event) => {
    if (purchasing || (event.key === 'Enter' && event.repeat)) {
      event.preventDefault()
      return
    }
    if (event.key === 'Escape') {
      cancel(event)
      return
    }
    const lineage = content.querySelector<HTMLElement>('.lineage')
    if (lineage) {
      navigateLineage(lineage, event)
      if (event.defaultPrevented) {
        return
      }
    }
    const manual = content.querySelector('.manual')
    if (manual && ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown'].includes(event.key)) {
      event.preventDefault()
      const step = event.key.startsWith('Page') ? manual.clientHeight * 0.85 : 50
      manual.scrollBy(0, event.key.endsWith('Down') ? step : -step)
      return
    }
    const horizontal = (onMap() || content.querySelector('.openers')) &&
      (event.key === 'ArrowLeft' || event.key === 'ArrowRight')
    if (!horizontal && event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
      return
    }
    event.preventDefault()
    const group = panel.hidden ? options : panel
    const buttons = Array.from(
      group.querySelectorAll<HTMLElement>(
        horizontal ? '.waypoint:enabled, [data-starter]' : 'button:enabled:not([hidden]), .share-campaign input, .lineage-scroll',
      ),
    ).filter(button => button.offsetWidth)
    const active = document.activeElement
    const index =
      horizontal && !(active instanceof HTMLElement && active.matches('.waypoint, [data-starter]'))
        ? buttons.findIndex(button => button.getAttribute('aria-pressed') === 'true')
        : buttons.findIndex(button => button === active)
    const step = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : -1
    const next = nextControl(buttons, index, step)
    if (!next) {
      return
    }
    next.focus({ preventScroll: onMap() })
  })

  return {
    show,
    close() {
      if (dialog.open) {
        dialog.close()
      }
    },
    showMap,
    showPicker,
    setBusy(busy: boolean) {
      dialog.inert = busy
      if (!busy && dialog.open && onMap()) {
        panel.querySelector<HTMLButtonElement>('.briefing .primary')?.focus({ preventScroll: true })
      }
    },
    leaveShop() {
      if (map) {
        selectCurrent(map.expedition)
      }
    },
    showLineage,
    get onMap() {
      return onMap()
    },
    get markers() {
      return markers
    },
    get drift() {
      return drift
    },
  }
}
