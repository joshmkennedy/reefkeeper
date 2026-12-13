import crest from './crest.svg'
import './menu.css'
import { campaign, level, type Level } from '../layout.ts'
import { howToPlay, icon as symbol, menuIcon as icon } from '../ui.ts'
import { reefMap, selectLevel } from './atlas.ts'
import { enabled, remember } from './preferences.ts'
import './atlas.css'

type MenuActions = {
  enter: (action: 'restart' | 'resume') => void
  launch: (map: Level) => void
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
        <button data-menu="new">${icon('restart')}New run</button>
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
  const newRun = options.querySelector<HTMLButtonElement>('[data-menu="new"]')!
  let opener = play
  let resumeWave: number | undefined
  let sound = true
  let drift = enabled('drift') && !matchMedia('(prefers-reduced-motion: reduce)').matches
  let markers = enabled('markers')
  let selected = level

  function show(soundEnabled: boolean, wave?: number) {
    sound = soundEnabled
    resumeWave = wave
    newRun.hidden = wave === undefined
    selected = wave === undefined ? campaign.current : level
    play.querySelector('span')!.innerHTML =
      `Continue<small>${selected.name}${wave === undefined ? '' : ' · Wave ' + wave}</small>`
    content.replaceChildren()

    dialog.setAttribute('aria-labelledby', 'game-title')
    options.hidden = false
    panel.hidden = true
    dialog.showModal()
    play.focus()
  }

  function back() {
    if (content.querySelector('[data-menu="confirm"]') && opener === play) {
      showMap()
      return
    }
    content.replaceChildren()
    panel.hidden = true
    options.hidden = false
    dialog.setAttribute('aria-labelledby', 'game-title')
    opener.focus()
  }

  function showMap() {
    open(play, reefMap(campaign.takeReveal()))
    selectLevel(panel, selected, resumeWave)
    panel.querySelector<HTMLButtonElement>('[data-menu="launch"]')!.focus({ preventScroll: true })
  }

  function open(button: HTMLButtonElement, html: string) {
    opener = button
    options.hidden = true
    content.innerHTML = html
    content.querySelector('h2')!.id = 'menu-heading'
    dialog.setAttribute('aria-labelledby', 'menu-heading')
    panel.hidden = false
    panel.querySelector('button')!.focus({ preventScroll: true })
    dialog.scrollTop = 0
  }

  dialog.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) {
      return
    }
    const button = event.target.closest('button')
    const id = button?.dataset.menu
    if (!button) {
      return
    }

    if (id === 'play') {
      selected = resumeWave === undefined ? campaign.current : level
      showMap()
    } else if (id === 'level') {
      const map = campaign.destination(button.dataset.level ?? null)
      if (map) {
        selected = map
        selectLevel(panel, selected, resumeWave)
      }
    } else if (id === 'launch' && resumeWave !== undefined && selected === level) {
      dialog.close()
      actions.enter('resume')
    } else if (id === 'confirm' || (id === 'launch' && resumeWave === undefined)) {
      if (selected === level) {
        dialog.close()
      }
      actions.launch(selected)
    } else if (id === 'back') {
      back()
    } else if (id === 'guide') {
      open(button, '<h2>How to play</h2>' + howToPlay(photos))
    } else if (id === 'new' || id === 'launch') {
      if (id === 'new') {
        selected = level
      }
      open(
        id === 'new' ? button : opener,
        `<h2>Start a new run?</h2>
        <p>Replace your run on ${level.name} with a new run on ${selected.name}?</p>
        <button class="primary" data-menu="confirm">Start new run</button>`,
      )
    } else if (id === 'settings') {
      open(
        button,
        `<h2>Settings</h2>
        <button data-menu="sound" aria-pressed="${sound}">${symbol('sound')}<span>Sound effects</span></button>
        <button data-menu="markers" aria-pressed="${markers}">${symbol('reset')}<span>Enemy markers</span></button>
        <button data-menu="drift" aria-pressed="${drift}">${symbol('fit')}<span>Menu camera drift</span></button>`,
      )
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
    if (!panel.hidden) {
      back()
    }
  }
  dialog.addEventListener('cancel', cancel)
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && event.repeat) {
      event.preventDefault()
      return
    }
    if (event.key === 'Escape') {
      cancel(event)
      return
    }
    const horizontal =
      !panel.hidden && content.querySelector('.campaign') && ['ArrowLeft', 'ArrowRight'].includes(event.key)
    if (!horizontal && event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
      return
    }
    event.preventDefault()
    const group = panel.hidden ? options : panel
    const buttons = Array.from(
      group.querySelectorAll<HTMLButtonElement>(
        horizontal ? '[data-level]:enabled' : 'button:enabled:not([hidden])',
      ),
    )
    const active = document.activeElement as HTMLButtonElement
    const index =
      horizontal && !active.dataset.level
        ? buttons.findIndex((button) => button.dataset.level === selected.id)
        : buttons.indexOf(active)
    const step = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : -1
    const next = buttons[(index + step + buttons.length) % buttons.length]
    next.focus()
    if (next.dataset.level) {
      next.click()
    }
  })

  return {
    show,
    showMap,
    get onMap() {
      return !panel.hidden && !!content.querySelector('.campaign')
    },
    get markers() {
      return markers
    },
    get drift() {
      return drift
    },
  }
}
