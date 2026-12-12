import crest from './crest.svg'
import './menu.css'
import { level, levels, type Level } from '../layout.ts'
import { levelPicker, selectLevel } from './atlas.ts'
import { enabled, remember } from './preferences.ts'
import './atlas.css'

const icons = {
  play: '<path d="M5 3 20 12 5 21Z" fill="currentColor" stroke="none"/>',
  guide: '<path d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14"/>',
  settings:
    '<path d="M3 7h4m5 0h9M3 17h9m5 0h4"/><circle cx="9.5" cy="7" r="2.5"/><circle cx="14.5" cy="17" r="2.5"/>',
  restart: '<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',
  back: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  levels: '<path d="m2 6 6-3 8 3 6-3v15l-6 3-8-3-6 3zM8 3v15m8-12v15"/>',
}

function icon(name: keyof typeof icons) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round">${icons[name]}</svg>`
}

const guide = `
  <h2>How to play</h2>
  <p>Protect the orange seed for five waves. Follow the currents from the blue gates. Each creature that reaches the seed costs health.</p>
  <p><b>Plant</b> Drag a defense onto the seabed or select a card (1–3) and tap to plant. Orange dots show the route it covers.</p>
  <p><b>Defend</b> Start the wave when ready. Spend pearls from defeated creatures on new defenses or select one to upgrade. Choose a blessing after each of the first four waves.</p>
  <p><b>Navigate</b> Drag or use WASD to pan. Pinch or scroll to zoom. Tap the minimap to travel. Space starts or pauses a wave.</p>`

type MenuActions = {
  enter: (action: 'restart' | 'resume') => void
  launch: (map: Level) => void
  toggleSound: () => boolean
}

export function createMenu(actions: MenuActions) {
  const dialog = document.createElement('dialog')
  dialog.id = 'title-menu'
  dialog.setAttribute('closedby', 'none')
  dialog.setAttribute('aria-labelledby', 'game-title')
  dialog.innerHTML = `
    <div class="title-content">
      <div class="title-brand">
        <img src="${crest}" alt="">
        <h1 id="game-title">Reefkeeper</h1>
      </div>
      <div class="title-options">
        <button data-menu="play" autofocus>${icon('play')}<span></span></button>
        <button data-menu="new">${icon('restart')}New run</button>
        <button data-menu="levels">${icon('levels')}Choose level</button>
        <button data-menu="guide">${icon('guide')}How to play</button>
        <button data-menu="settings">${icon('settings')}Settings</button>
      </div>
      <section class="title-panel" hidden>
        <div></div>
        <button data-menu="back">${icon('back')}Back</button>
      </section>
    </div>`
  document.body.append(dialog)

  const options = dialog.querySelector<HTMLElement>('.title-options')!
  const panel = dialog.querySelector('section')!
  const content = panel.querySelector('div')!
  const play = options.querySelector('button')!
  const newRun = options.querySelector<HTMLButtonElement>('[data-menu="new"]')!
  let opener = play
  let canResume = false
  let sound = true
  let drift = enabled('drift') && !matchMedia('(prefers-reduced-motion: reduce)').matches
  let selected = level

  function show(soundEnabled: boolean, wave?: number) {
    sound = soundEnabled
    canResume = wave !== undefined
    newRun.hidden = !canResume
    play.querySelector('span')!.innerHTML = `${canResume ? 'Resume' : 'Play'}<small>${level.name}</small>`
    play.title = canResume ? `Resume wave ${wave}` : ''

    dialog.setAttribute('aria-labelledby', 'game-title')
    options.hidden = false
    panel.hidden = true
    dialog.showModal()
    play.focus()
  }

  function back() {
    if (content.querySelector('[data-menu="confirm"]') && opener.dataset.menu === 'levels') {
      chooseLevel(opener)
      return
    }
    panel.hidden = true
    options.hidden = false
    dialog.setAttribute('aria-labelledby', 'game-title')
    opener.focus()
  }

  function chooseLevel(button: HTMLButtonElement) {
    open(button, levelPicker())
    selectLevel(panel, selected)
    panel.querySelector<HTMLButtonElement>('[data-level][aria-pressed="true"]')!.focus()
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
    const button = (event.target as Element).closest('button')
    const id = button?.dataset.menu
    if (!button) {
      return
    }

    if (id === 'play') {
      dialog.close()
      actions.enter(canResume ? 'resume' : 'restart')
    } else if (id === 'levels') {
      selected = level
      chooseLevel(button)
    } else if (id === 'level') {
      selected = levels.find((map) => map.id === button.dataset.level)!
      selectLevel(panel, selected)
    } else if (id === 'confirm' || (id === 'launch' && !canResume)) {
      if (selected === level) {
        dialog.close()
      }
      actions.launch(selected)
    } else if (id === 'back') {
      back()
    } else if (id === 'guide') {
      open(button, guide)
    } else if (id === 'new' || id === 'launch') {
      if (id === 'new') {
        selected = level
      }
      open(
        id === 'new' ? button : opener,
        `<h2>Start a new run?</h2>
        <p>Starting ${selected.name} will replace your current run on ${level.name}.</p>
        <button data-menu="confirm">Start new run</button>`,
      )
    } else if (id === 'settings') {
      open(
        button,
        `<h2>Settings</h2>
        <button data-menu="sound" aria-pressed="${sound}">Sound effects</button>
        <button data-menu="drift" aria-pressed="${drift}">Menu camera drift</button>`,
      )
    } else if (id === 'sound') {
      sound = actions.toggleSound()
      button.setAttribute('aria-pressed', String(sound))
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
      !panel.hidden && content.querySelector('.atlas') && ['ArrowLeft', 'ArrowRight'].includes(event.key)
    if (!horizontal && event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
      return
    }
    event.preventDefault()
    const group = panel.hidden ? options : panel
    const buttons = Array.from(group.querySelectorAll<HTMLButtonElement>('button:not([hidden])'))
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement)
    const step = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : -1
    const next = buttons[(index + step + buttons.length) % buttons.length]
    next.focus()
    if (next.dataset.level) {
      next.click()
    }
  })

  return {
    show,
    get drift() {
      return drift
    },
  }
}
