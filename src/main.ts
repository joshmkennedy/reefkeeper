import { water } from './water.ts'
import { mobileLandscape } from './landscape.ts'
import { frameClock } from './frameClock.ts'
import './style.css'
import './encounters.css'
import { createMenu } from './menu/menu.ts'
import { enabled, remember } from './menu/preferences.ts'
import { titleCamera, titleGarden } from './menu/backdrop.ts'
import * as T from 'three'
import { navigation } from './navigation.ts'
import { campaign, level, type Level, type Point } from './layout.ts'
import { createWorld } from './world.ts'
import { createTemple } from './temple.ts'
import { createGarden } from './garden.ts'
import { cast, portraits, project } from './actors.ts'
import { Game, species, type Target, type Kind } from './game.ts'
import { initHud, kinds } from './hud.ts'
import './ornaments.css'
import './victory.css'
import './landscape.css'

const canvas = document.querySelector('canvas')!
// The water pass resolves multisampling before the full-screen composite.
const context = canvas.getContext('webgl2', { antialias: false, alpha: true })
if (!context) {
  document.body.textContent =
    'Reefkeeper needs WebGL 2. Enable graphics acceleration or try another browser.'
  throw Error('WebGL 2 unavailable')
}
const renderer = new T.WebGLRenderer({ canvas, context, alpha: true })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
renderer.shadowMap.autoUpdate = false
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(35, 1, 0.1, 170)
const photos = portraits(renderer)
const hud = initHud(photos)
const nav = navigation(canvas, camera)
const updateWorld = createWorld(scene)
const updateTemple = createTemple(scene)
const garden = createGarden(scene)
const gameplay = new T.Group()
scene.add(gameplay)
const actors = cast(gameplay, camera)
const backdrop = titleCamera()
const victory = titleCamera(true)
const sanctuary = titleGarden()
scene.add(sanctuary.root)
const composite = water(renderer, scene, camera)
renderer.shadowMap.needsUpdate = true
let game = new Game(level, garden.onRock)
let kind: Kind | undefined
let selected = -1
let modal = 'menu'
let info: Kind | undefined
let speed = 1
let sound = enabled('sound')
let audio: AudioContext | undefined

function ensureAudio() {
  if (!sound || !window.AudioContext) {
    return
  }
  audio ??= new AudioContext()
  if (audio.state === 'suspended') {
    void audio.resume().catch(() => {
      // A later gesture can retry if the browser still blocks playback.
    })
  }
}

function chime(...notes: number[]) {
  if (!sound || !audio) {
    return
  }
  const ctx = audio
  notes.forEach((note, i) => {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain()
    const start = ctx.currentTime + i * 0.085
    osc.frequency.value = note
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(0.05, start + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.5)
    osc.connect(gain).connect(ctx.destination)
    osc.start(start)
    osc.stop(start + 0.51)
  })
}
function attackNote(kind: Kind) {
  if (!sound || !audio) {
    return
  }

  const ctx = audio
  const start = ctx.currentTime
  const tone = ctx.createOscillator()
  const gain = ctx.createGain()
  const hz = { coral: 740, anemone: 392, spore: 262 }[kind]
  tone.frequency.setValueAtTime(hz, start)
  tone.frequency.exponentialRampToValueAtTime(hz * 1.65, start + 0.075)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(0.014, start + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.17)
  tone.connect(gain).connect(ctx.destination)
  tone.start()
  tone.stop(start + 0.18)
}

// A reef owns its WebGL resources for the lifetime of this page. Changing
// maps starts a fresh scene, while Resume keeps the existing simulation.
function launch(map: Level) {
  if (map === level) {
    action('restart')
    return
  }

  const url = new URL(location.href)
  url.searchParams.set('level', map.id)
  url.hash = 'play'
  history.replaceState(history.state, '', url)
  location.reload()
}

const landscape = mobileLandscape()
const menu = createMenu(photos, {
  enter: action,
  launch,
  toggleSound: () => {
    action('sound')
    return sound
  },
})
const requested = new URLSearchParams(location.search).get('level')
if (requested !== null && requested !== level.id) {
  const url = new URL(location.href)
  url.searchParams.delete('level')
  url.hash = ''
  history.replaceState(history.state, '', url)
  menu.show(sound)
  menu.showMap()
} else if (location.hash === '#play') {
  void landscape.enter(true)
  modal = ''
  history.replaceState(history.state, '', location.pathname + location.search)
} else {
  menu.show(sound)
}

const frames = frameClock()
function resize() {
  frames.reset()
  if (!innerWidth || !innerHeight || contextLost) {
    return
  }
  renderer.setPixelRatio(Math.min(1.5, devicePixelRatio, Math.sqrt(2500000 / (innerWidth * innerHeight))))
  renderer.setSize(innerWidth, innerHeight)
  nav.resize()
  backdrop.resize(innerWidth, innerHeight)
  victory.resize(innerWidth, innerHeight)
  composite.resize()
}
let contextLost = false
const graphicsNotice = document.createElement('div')
graphicsNotice.id = 'graphics-notice'
graphicsNotice.popover = 'manual'
graphicsNotice.setAttribute('role', 'status')
graphicsNotice.textContent = 'Graphics interrupted. Waiting for the browser to restore the reef…'
document.body.append(graphicsNotice)
canvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault()
  contextLost = true
  deselect()
  if (!modal && game.phase === 'wave') {
    modal = 'pause'
  }
  redraw()
  graphicsNotice.showPopover()
})
canvas.addEventListener('webglcontextrestored', () => {
  // Three restores the context and its internal caches first. Re-bake the
  // static shadow map and resume on a fresh clock without advancing the wave.
  contextLost = false
  renderer.shadowMap.needsUpdate = true
  resize()
  graphicsNotice.hidePopover()
})
window.addEventListener('resize', resize)
resize()

let cursor: { x: number; y: number } | undefined
let drag: { id: number; x: number; y: number; kind: Kind; moving: boolean } | undefined
let click: { x: number; y: number; id: number } | undefined

function deselect() {
  kind = undefined
  info = undefined
  selected = -1
  cursor = undefined
  drag = undefined
  hud.hidePreview()
}
function redraw() {
  hud.draw(game, selected, kind, speed, sound, modal, info)
}
function plant(p: Point | undefined, k: Kind, event: PointerEvent) {
  const reason = p ? game.placementError(p, k) : 'Choose a spot on the reef.'
  if (reason) {
    cursor = undefined
    hud.rejectPlacement(event.clientX, event.clientY, reason)
  } else if (p && game.plant(p, k)) {
    chime(440, 659, 880)
    hud.message('')
    deselect()
  }
  redraw()
}

function action(id: string) {
  if (modal === 'menu' && (id === 'restart' || id === 'resume')) {
    void landscape.enter()
  }
  const wasExploring = modal === 'explore'
  if (id !== 'sound') {
    ensureAudio()
  }
  hud.message('')
  if (id === 'menu' || (id === 'next' && game.phase === 'won')) {
    landscape.leave()
    modal = 'menu'
    deselect()
    redraw()
    menu.show(sound, game.phase === 'won' || game.phase === 'lost' ? undefined : game.wave)
    if (id === 'next') {
      menu.showMap()
    }
    return
  } else if (id === 'sound') {
    sound = !sound
    ensureAudio()
    remember('sound', sound)
    chime(587)
  } else if (id === 'explore') {
    modal = 'explore'
    deselect()
  } else if (id === 'back' || (id === 'cancel' && modal === 'explore')) {
    modal = game.phase === 'won' || game.phase === 'reward' ? '' : 'pause'
  } else if (id === 'resume') {
    modal = ''
  } else if (id === 'restart') {
    modal = ''
    game = new Game(level, garden.onRock)
    speed = 1
    deselect()
    nav.reset()
  } else if ((!modal || modal === 'explore') && (id === 'reset' || id === 'fit')) {
    nav.reset(id === 'fit')
  } else if ((!modal || modal === 'explore') && (id === 'in' || id === 'out')) {
    nav.zoom(id === 'in' ? 0.74 : 1 / 0.74)
  } else if (modal) {
    return
  } else if (id.startsWith('gift-')) {
    if (game.choose(Number(id.slice(5)))) {
      chime(523, 659, 784)
      hud.celebrate(game.blessings.at(-1)!)
    }
  } else if (game.phase === 'build' || game.phase === 'wave') {
    if (id === 'pause' || (id === 'start' && game.phase === 'wave')) {
      modal = 'pause'
      deselect()
    } else if (id === 'help' || id === 'scout' || id === 'collection') {
      modal = id
      deselect()
    } else if (id === 'seed') {
      nav.locateSeed()
    } else if (id.startsWith('gate-')) {
      nav.locateEntry(Number(id.slice(5)))
    } else if (id === 'speed') {
      speed = speed === 1 ? 2 : 1
    } else if (id === 'cancel') {
      deselect()
    } else if (id === 'start') {
      if (!game.towers.length) {
        hud.message('Plant a defense before starting the wave')
      } else {
        deselect()
        game.start()
        chime(294, 440, 587)
      }
    } else if (kinds.includes(id as Kind)) {
      const k = id as Kind
      if (game.pearls < species[k].cost) {
        hud.message('You need ' + species[k].cost + ' pearls')
      } else {
        const active = kind === k
        deselect()
        kind = active ? undefined : k
        chime(523)
      }
    } else if (id.startsWith('info-')) {
      const k = id.slice(5) as Kind
      const open = info === k
      deselect()
      info = open ? undefined : k
    } else if (id.startsWith('target-')) {
      game.setTarget(selected, id.slice(7) as Target)
    } else if (id === 'upgrade' && game.upgrade(selected)) {
      chime(523, 659, 784, 1046)
    } else if (id === 'sell' && game.sell(selected)) {
      deselect()
      chime(660, 440)
    }
  }
  redraw()
  if (wasExploring !== (modal === 'explore')) {
    nav.resize()
  }
}

document.addEventListener('click', (e) => {
  const button = e.target instanceof Element ? e.target.closest('button') : null
  // Pointer cards are handled by the drag gesture. Enter / assistive clicks have detail zero.
  if (button?.dataset.action && (!button.classList.contains('card') || e.detail === 0)) {
    action(button.dataset.action)
  }
})
for (const card of document.querySelectorAll<HTMLButtonElement>('.card')) {
  card.addEventListener('pointerdown', (e) => {
    if (card.disabled || e.button !== 0 || drag) {
      return
    }
    ensureAudio()
    card.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, kind: card.dataset.action as Kind, moving: false }
  })
  card.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) {
      return
    }
    if (!drag.moving && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5) {
      drag.moving = true
      kind = drag.kind
      selected = -1
      info = undefined
      hud.message('')
      redraw()
    }
    if (drag.moving) {
      cursor =
        document.elementFromPoint(e.clientX, e.clientY) === canvas
          ? { x: e.clientX, y: e.clientY }
          : undefined
    }
  })
  card.addEventListener('pointerup', (e) => {
    if (!drag || drag.id !== e.pointerId) {
      return
    }
    const gesture = drag
    drag = undefined
    // Some quick flicks deliver the release before the first move event.
    if (!gesture.moving && Math.hypot(e.clientX - gesture.x, e.clientY - gesture.y) <= 5) {
      action(gesture.kind)
    } else {
      deselect()
      if (document.elementFromPoint(e.clientX, e.clientY) === canvas) {
        plant(nav.unproject(e.clientX, e.clientY), gesture.kind, e)
      } else {
        redraw()
      }
    }
  })
  card.addEventListener('lostpointercapture', (e) => {
    if (drag?.id === e.pointerId) {
      deselect()
      redraw()
    }
  })
}
canvas.addEventListener('pointerdown', (e) => {
  click = e.isPrimary && e.button === 0 ? { x: e.clientX, y: e.clientY, id: e.pointerId } : undefined
})
canvas.addEventListener('pointermove', (e) => {
  if (click && Math.hypot(e.clientX - click.x, e.clientY - click.y) > 5) {
    click = undefined
  }
  cursor = e.buttons === 0 ? { x: e.clientX, y: e.clientY } : undefined
})
canvas.addEventListener('pointerleave', () => {
  cursor = undefined
})
canvas.addEventListener('pointerup', (e) => {
  if (
    !click ||
    click.id !== e.pointerId ||
    modal ||
    Math.hypot(e.clientX - click.x, e.clientY - click.y) > 5
  ) {
    return
  }
  click = undefined
  const p = nav.unproject(e.clientX, e.clientY)
  if (kind) {
    plant(p, kind, e)
    return
  }
  if (!p) {
    return
  }
  // Use both the base and vertical silhouette, particularly at low camera angles.
  let closest = Infinity
  let id = -1
  for (const tower of game.towers) {
    const base = project(tower, 0, camera),
      top = project(tower, 1.7, camera)
    if (!base || !top) {
      continue
    }
    const error = Math.hypot(e.clientX - base.x, e.clientY - T.MathUtils.clamp(e.clientY, top.y, base.y))
    const ground = Math.hypot(p.x - tower.x, p.z - tower.z)
    if ((error < Math.max(15, (base.y - top.y) * 0.62) || ground < 1) && error < closest) {
      id = tower.id
      closest = error
    }
  }
  info = undefined
  selected = selected === id ? -1 : id
  if (selected >= 0) {
    chime(392)
  }
  redraw()
})
hud.dialog.addEventListener('cancel', (e) => {
  e.preventDefault()
  modal = ''
  redraw()
})
document.addEventListener('keydown', (e) => {
  if (landscape.waiting || modal === 'menu' || e.repeat || e.altKey || e.metaKey || e.ctrlKey) {
    return
  }
  if (hud.dialog.open) {
    if (e.key === 'Escape') {
      e.preventDefault()
      if (modal === 'pause' || modal === 'help' || modal === 'scout' || modal === 'collection') {
        action('resume')
      }
    }
    return
  }
  const key: Record<string, string> = {
    '1': 'coral',
    '2': 'anemone',
    '3': 'spore',
    ' ': 'start',
    Escape: !modal && !kind && !info && selected < 0 ? 'pause' : 'cancel',
    r: 'reset',
    m: 'fit',
    '+': 'in',
    '=': 'in',
    '-': 'out',
  }
  const binding = key[e.key.length === 1 ? e.key.toLowerCase() : e.key]
  if (binding) {
    e.preventDefault()
    action(binding)
  }
})
document.addEventListener('visibilitychange', () => {
  frames.reset()
  if (document.hidden && game.phase === 'wave' && !modal) {
    modal = 'pause'
    redraw()
  }
})

let time = 0
let combatTime = 0
let lastNote = 0
let interactiveUntil = 0
let finishEffectUntil = 0
function wakeCamera() {
  interactiveUntil = performance.now() + 300
}
window.addEventListener('wheel', wakeCamera, { passive: true })
window.addEventListener('keydown', wakeCamera)
window.addEventListener('pointermove', (event) => {
  if (event.buttons || kind) {
    wakeCamera()
  }
})

renderer.setAnimationLoop((ms) => {
  if (document.hidden || contextLost || !innerWidth || !innerHeight) {
    return
  }

  const active =
    (!modal && game.phase === 'wave') ||
    ms < interactiveUntil ||
    ((!modal || modal === 'explore') && (nav.panning() || drag?.moving))
  // Let the final volley finish behind the reward dialog before suspending rendering.
  const still =
    (modal === 'menu' && menu.onMap) ||
    landscape.waiting ||
    (hud.dialog.open && (modal !== '' || ms >= finishEffectUntil))
  const dt = frames.tick(ms, still ? 'still' : active ? 'active' : 'ambient')
  if (dt === undefined) {
    return
  }

  gameplay.visible = modal !== 'menu'
  sanctuary.root.visible = !gameplay.visible
  if (modal === 'menu') {
    time += dt
    sanctuary.update(time)
    updateWorld(time, backdrop.update(menu.drift ? dt : 0))
    updateTemple(time)
    garden.update(time, 1)
    composite.render(time, null, backdrop.camera)
    return
  }

  if (!modal || modal === 'explore') {
    time += dt
  }
  if (!modal && !landscape.waiting) {
    const phase = game.phase
    const health = game.health
    const towerCount = game.towers.length
    combatTime += dt * speed
    game.update(dt * speed)
    if (game.towers.length < towerCount) {
      if (selected >= 0 && !game.towers.some((tower) => tower.id === selected)) {
        deselect()
      }
      hud.message('Defense destroyed on the route')
    }
    const fired = game.fired.at(-1)
    if (fired && time - lastNote > 0.15) {
      attackNote(fired.kind)
      lastNote = time
    }
    if (game.health < health) {
      chime(196, 147)
    }
    if (phase !== game.phase) {
      deselect()
      if (game.phase === 'won') {
        campaign.win(game.map)
      }
      if (game.phase === 'lost') {
        chime(330, 294, 220, 147)
      } else {
        finishEffectUntil = ms + 1000 / speed
        chime(523, 659, 784, 1047)
      }
    }
  }
  if (drag?.moving && cursor) {
    const edge = (v: number, limit: number) =>
      T.MathUtils.clamp((v - limit + 40) / 40, 0, 1) - T.MathUtils.clamp((40 - v) / 40, 0, 1)
    nav.move(edge(cursor.x, innerWidth) * dt * 11, edge(cursor.y, innerHeight) * dt * 11)
  }
  const distance = nav.update(dt, game)
  updateWorld(time, distance)
  updateTemple(time)
  garden.update(
    time,
    game.phase === 'won' ? 1 : Math.min(1, (game.wave - 1) * 0.16 + game.towers.length * 0.06),
  )
  const point = kind && cursor ? nav.unproject(cursor.x, cursor.y) : undefined
  const { covers, exposed, error } = actors(
    game, time, combatTime, selected, menu.markers, kind, point, !modal && hud.previewUpgrade(),
  )
  if (point && cursor && kind) {
    const warning = exposed
      ? 'On route · Enemies will damage this defense'
      : covers
        ? ''
        : 'Route out of range'
    hud.placement(cursor.x, cursor.y, error ?? warning, !!error)
  } else {
    hud.hidePreview()
  }
  redraw()
  // Use the shrine camera for the closing scene without moving the player's
  // view. Exploring the completed reef returns to the last combat position.
  if (!modal && (game.phase === 'won' || game.phase === 'lost')) {
    sanctuary.root.visible = game.phase === 'won'
    sanctuary.update(time)
    const ending = game.phase === 'won' ? victory : backdrop
    updateWorld(time, ending.update(0))
    composite.render(time, game.towers, ending.camera)
  } else {
    composite.render(time, game.towers)
  }
})
