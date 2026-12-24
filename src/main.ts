import { tutorialStep } from './tutorial.ts'
import { showFeedback } from './feedbackPanel.ts'
import { escapeSummary, showEscapes } from './escapePanel.ts'
import { reportError } from './errors.ts'
import { attemptPlacement, type Cancellation, type PlacementMethod } from './placement.ts'
import { journal, local } from './playtest.ts'
import { practiceControls, practiceRun, practiceSeed, practiceVersion } from './practice.ts'
import { water } from './water.ts'
import { mobileLandscape } from './landscape.ts'
import { renderScale } from './renderScale.ts'
import { frameClock, shouldWakeOnPointerMove } from './frameClock.ts'
import { guardWaveInput, WaveTransition } from './waveTransition.ts'
import { chartVersionFor, currentCombatVersion, expeditionRoute, type ExpeditionSnapshot, type ReefId } from './expeditionTypes.ts'
import { Expedition } from './expedition.ts'
import { waveBounty } from './rewards.ts'
import { crossingSlow } from './rooted.ts'
import {
  tutorial, beginTutorial, advanceTutorial,
  arriving, practice, blocked, changingReef, checkpoint, discoverOffers, getLineage, notice,
  purchaseCatalyst, savedExpedition, verifyCurrent, saveArrival, onSaveReplaced, prepareScene, setPractice,
} from './session.ts'
import { createExpeditionPanels } from './expeditionPanels.ts'
import { createCombatReport } from './combatReport.ts'
import './encounters.css'
import { createMenu } from './menu/menu.ts'
import { warmAtlas } from './menu/atlas.ts'
import { enabled, remember } from './menu/preferences.ts'
import { titleCamera, titleGarden } from './menu/backdrop.ts'
import * as T from 'three'
import { navigation } from './navigation.ts'
import { battleMap, type Point, type Reef } from './layout.ts'
import { createScenery, releaseGraphics } from './scenery.ts'
import { sceneryPreparer } from './sceneryPrep.ts'
import { swimmerWarmup, type SwimmerWarmupScope } from './swimmerWarmup.ts'
import { cast, portraitReady, portraits, project } from './actors.ts'
import { species, type Target, type Species } from './game.ts'
import { initHud } from './hud.ts'
import { openers, speciesIds, supportsAttackPreview, type Opener } from './species.ts'
import './ornaments.css'
import './landscape.css'
import './tutorial.css'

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
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

// Keep one prospective seed through the picker, map preview and Defend.
let nextSeed = crypto.getRandomValues(new Uint32Array(1))[0]

function mapFor(snapshot?: ExpeditionSnapshot) {
  if (practice) {
    const options = new URLSearchParams(location.search)
    const version = practiceVersion(practice, options)
    return battleMap(practice, chartVersionFor(version, practice, practiceSeed(options)))
  }
  if (snapshot) {
    return battleMap(expeditionRoute[snapshot.index], snapshot.chartVersion ?? 1)
  }
  return battleMap('temple', chartVersionFor(currentCombatVersion, 'temple', nextSeed))
}

const saved = savedExpedition()
let active = !!saved
const initialMap = mapFor(saved)
const preparer = sceneryPreparer()
const photos = portraits(renderer, initialMap)
let scenery = createScenery(scene, initialMap)
const gameplay = new T.Group()
scene.add(gameplay)
let backdrop = titleCamera(false, initialMap)
let victory = titleCamera(true, initialMap)
let sanctuary = titleGarden(initialMap)
scene.add(sanctuary.root)
const composite = water(renderer, scene, camera, initialMap.bounds, 'compact')
const swimmers = swimmerWarmup({
  compile: (group) => composite.compile(group, camera),
})
renderer.shadowMap.needsUpdate = true

function loadExpedition(snapshot?: ExpeditionSnapshot) {
  const run = practice
    ? practiceRun(practice, scenery.onRock, new URLSearchParams(location.search))
    : new Expedition({ seed: nextSeed, saved: snapshot, onRock: scenery.onRock, catalysts: getLineage().catalysts })
  run.trackCombat()
  return run
}

const historyLog = journal()
let expedition = loadExpedition(saved)
if (arriving) {
  historyLog.begin(expedition, practice ? 'new' : 'arrival', practice ? [] : getLineage().catalysts)
}
let hud = initHud(photos, initialMap, () => expedition)
let nav = navigation(canvas, camera, initialMap, wakeCamera)
const actors = cast(gameplay, camera, () => nav.haze)
let game = expedition.game
const transition = new WaveTransition()
let dying: ReturnType<typeof actors>['dying'] | undefined
let reserveId: number | undefined
let aimingTide = false
let shopOpen = false
let nextSave = 0
let kind: Species | undefined
let selected = -1
let modal = 'menu'
let info: Species | undefined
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
  if (!sound || audio?.state !== 'running') {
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
function attackNote(kind: Species, charged = false) {
  if (!sound || audio?.state !== 'running') {
    return
  }

  const ctx = audio
  const start = ctx.currentTime
  const tone = ctx.createOscillator()
  const gain = ctx.createGain()
  const hz = {
    coral: 740, drum: charged ? 330 : 247, urchin: charged ? 1319 : 988,
    anemone: 392, spore: 262, sponge: 587, maw: 147, reed: 494, veil: 330, clam: 220, orchid: 659,
  }[kind]
  const drum = kind === 'drum'
  tone.frequency.setValueAtTime(hz, start)
  tone.frequency.exponentialRampToValueAtTime(hz * (drum ? 0.55 : 1.65), start + 0.075)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(drum ? 0.011 : 0.014, start + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + (drum ? 0.09 : 0.17))
  tone.connect(gain).connect(ctx.destination)
  tone.start()
  tone.stop(start + 0.18)
}

const landscape = mobileLandscape()
const report = createCombatReport(photos, local)
const panels = createExpeditionPanels(photos, action, offers => {
  historyLog.offers(offers.map(offer => offer.id), shopOpen)
  discoverOffers(expedition, offers.map(offer => offer.id))
  return getLineage()
})
const menu = createMenu(photos, {
  enter: action,
  previewSeed: () => nextSeed,
  onPrepareNew: () => {
    const startMap = mapFor()
    if (scenery.map !== startMap) {
      void preparer.prepare(startMap)
    }
  },
  getLineage,
  unlockCatalyst: purchaseCatalyst,
  getExpedition: () => active && !expedition.result ? expedition : null,
  toggleSound: () => {
    action('sound')
    return sound
  },
})

const frames = frameClock()
const resolution = renderScale()

function resize() {
  frames.reset()
  if (!innerWidth || !innerHeight || contextLost) {
    return
  }
  renderer.setPixelRatio(resolution.reset(innerWidth, innerHeight, devicePixelRatio))
  renderer.setSize(innerWidth, innerHeight)
  nav.resize()
  backdrop.resize(innerWidth, innerHeight)
  victory.resize(innerWidth, innerHeight)
  composite.resize()
}
let contextLost = false
guardWaveInput(transition, () => !blocked && !changingReef && !contextLost && !landscape.waiting)
const graphicsNotice = document.createElement('div')
graphicsNotice.id = 'graphics-notice'
graphicsNotice.popover = 'manual'
graphicsNotice.setAttribute('role', 'status')
graphicsNotice.textContent = 'Graphics interrupted. Waiting for the browser to restore the reef…'
document.body.append(graphicsNotice)
canvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault()
  contextLost = true
  resetWarmup()
  swimmers.reset()
  releaseGraphics(scene.children)
  composite.releaseTargets()
  deselect()
  if (!modal && game.phase === 'wave') {
    modal = 'pause'
    checkpoint(expedition)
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
  scheduleWarmup()
})
window.addEventListener('resize', resize)
resize()

type ScreenPoint = { x: number; y: number }
let cursor: ScreenPoint | undefined
let drag: (ScreenPoint & {
  id: number
  kind: Species
  reserve?: number
  moving: boolean
  recovered?: boolean
  pending?: ScreenPoint
}) | undefined
let click: { x: number; y: number; id: number } | undefined

const practiceMenu = practice && practiceControls(practice, changePractice, leavePractice)
onSaveReplaced(returnToTitle)
// Every evolution reveals the next reef, even without a shop. Local replays
// can also arrive on a planted board or paused wave and should open directly.
const freshReef = game.phase === 'build' && game.wave === 1 && !game.turrets.length
let awaitingEntry = !practice && (!!expedition.shop || (expedition.index > 0 && freshReef))
if (arriving && !awaitingEntry) {
  void landscape.enter(true)
  modal = game.phase === 'wave' ? 'pause' : ''
  if (freshReef) {
    nav.arrive()
  }
  redraw()
} else {
  menu.show(sound)
  if (arriving) {
    menu.showMap(true)
  }
}
requestAnimationFrame(() => {
  if (modal === 'menu') {
    void warmAtlas(scenery.map, expedition.route.length < expeditionRoute.length)
  }
  scheduleWarmup()
})

function deselect(cancel: Cancellation = 'state') {
  if (drag?.moving) {
    historyLog.cancelled(drag.kind, cancel, drag.recovered)
  }
  reserveId = undefined
  aimingTide = false
  click = undefined
  kind = undefined
  info = undefined
  selected = -1
  cursor = undefined
  drag = undefined
  hud.hidePreview()
}
function redraw() {
  if (changingReef || transition.finishing) {
    return
  }
  hud.draw(game, selected, kind, speed, sound, modal, info, reserveId, aimingTide, dying)

  const step = !tutorial || modal || info || drag?.moving ? undefined
    : nav.touring ? nav.tourCue : tutorialStep(expedition, tutorial, selected, kind)
  const focus = step === 'shrine' ? game.map.seed : step === 'gate' ? game.map.entries[0]
    : step === 'inspect' ? game.turrets[0] : undefined
  hud.guide(step, expedition.colony.roster[0], focus && project(focus, 0.8, camera))

  if ((modal && !shopOpen) || landscape.waiting || (practice && (expedition.result || expedition.evolution))) {
    panels.close()
  } else {
    panels.draw(expedition, shopOpen, getLineage())
  }
}

function plant(event: PointerEvent, k: Species, method: PlacementMethod, recovered?: boolean) {
  const { clientX: x, clientY: y } = event
  const result = attemptPlacement(expedition, () => nav.unproject(x, y), k, reserveId)
  cursor = undefined
  if (result.outcome === 'rejected') {
    historyLog.rejected(k, result.point, result.reason, method, recovered)
    hud.rejectPlacement(x, y, result.reason)
  } else if (result.outcome === 'fault') {
    reportError('placement', result.error)
    historyLog.placementError(k, method, result.code, recovered)
    hud.rejectPlacement(x, y, 'Placement failed. Check the reef before retrying.')
  } else {
    historyLog.action(result.type, { kind: k, id: result.id, method, recovered })
    checkpoint(expedition)
    deselect()
    hud.message('')
    chime(440, 659, 880)
  }
  redraw()
  wakeCamera()
}

function coldMaterials() {
  return { scene: false, polyp: false, busy: false }
}

let materials = coldMaterials()
let bakedShadow = true
let warmupTimer = 0
let interactionRetry = 0
let launching = false

function resetWarmup() {
  cancelWarmup()
  materials = coldMaterials()
  bakedShadow = false
}

function cancelWarmup() {
  swimmers.cancel()
  window.clearTimeout(interactionRetry)
  interactionRetry = 0
  if (!warmupTimer) {
    return
  }

  const cancelIdle = window.cancelIdleCallback as ((handle: number) => void) | undefined
  if (cancelIdle) {
    cancelIdle(warmupTimer)
  } else {
    window.clearTimeout(warmupTimer)
  }
  warmupTimer = 0
}

function canPrepareSchool() {
  return game.phase === 'build' && !expedition.result && !expedition.evolution && !transition.finishing
}

function canWarm() {
  if (document.hidden || contextLost || blocked || changingReef || report.dialog.open) {
    return false
  }

  if (modal === 'menu' || (modal === 'pause' && game.phase === 'wave' && needsPolypWarmup())) {
    return true
  }

  return canPrepareSchool()
}

function isInteracting() {
  return modal !== 'menu' && (!!drag?.moving || nav.panning() || frames.active)
}

function warmNextSwimmer(scope: SwimmerWarmupScope) {
  if (scenery.map !== game.map || !canPrepareSchool()) {
    return false
  }

  return swimmers.step(game, scope, () => {
    scheduleWarmup(48)
  })
}

function nextPortraitToWarm() {
  const offered = [...(expedition.evolution?.offers ?? []), ...(expedition.shop?.offers ?? [])]
    .flatMap((offer) => (offer.kind ? [offer.kind] : []))
  const candidates = new Set<string>([
    ...openers,
    'crab',
    ...game.preview.map((pack) => pack.kind),
    ...expedition.colony.roster,
    ...offered,
  ])
  for (const name of candidates) {
    if (Object.hasOwn(photos, name) && !portraitReady(photos, name)) {
      return name
    }
  }
  return undefined
}

function needsPolypWarmup() {
  return !!scenery.polyp && !materials.polyp && !reducedMotion.matches
}

// Menu compilation includes the hidden polyp. Direct practice, restored
// boards and fast reef changes can reach play before that idle job runs.
async function warmMaterials(target: 'scene' | 'polyp') {
  // Record attempts on this reef only. A failed scene compile still allows
  // one targeted attempt when play begins.
  const current = materials
  current.busy = true
  current[target] = true
  try {
    await composite.compile(target === 'scene' ? scene : scenery.polyp)
    current.polyp = true
  } catch {
    // Fall back to on-demand compilation, without retrying every idle frame.
  } finally {
    current.busy = false
    if (current === materials) {
      scheduleWarmup(48)
    }
  }
}

function scheduleWarmup(delay = 60) {
  if (warmupTimer || interactionRetry || materials.busy || swimmers.busy || !canWarm()) {
    return
  }

  const run = () => {
    warmupTimer = 0
    if (launching || materials.busy || swimmers.busy || !canWarm()) {
      return
    }

    if (isInteracting()) {
      // An idle callback timeout is a deadline, so defer the retry separately.
      interactionRetry = window.setTimeout(() => {
        interactionRetry = 0
        scheduleWarmup()
      }, 120)
      return
    }

    if (modal === 'menu') {
      void warmAtlas(scenery.map, expedition.route.length < expeditionRoute.length)
    }

    if (!materials.scene && modal === 'menu') {
      actors(game, time, combatTime, -1, menu.markers)
      void warmMaterials('scene')
      return
    }

    // Bake the new reef's static shadow map and upload its tile buffers while
    // still on the opaque Reef Map, so Defend reef starts without a GPU stall.
    if (!bakedShadow && modal === 'menu' && menu.onMap) {
      bakedShadow = true
      gameplay.visible = false
      sanctuary.root.visible = true
      scenery.update(time, backdrop.update(0), 1)
      composite.render(time, null, backdrop.camera)
      scheduleWarmup(64)
      return
    }

    if (modal !== 'menu') {
      // Prioritize the next school, then the visitor, then later schools.
      // Never wait for a compile on the input or wave-start path.
      if (!needsPolypWarmup()) {
        warmNextSwimmer('reef')
      } else if (!warmNextSwimmer('upcoming')) {
        void warmMaterials('polyp')
      }
      return
    }

    if (menu.onMap && warmNextSwimmer('reef')) {
      return
    }

    const portrait = nextPortraitToWarm()
    if (portrait) {
      void photos[portrait]
      scheduleWarmup(80)
      return
    }

    if (!menu.onMap) {
      warmNextSwimmer('upcoming')
    }
  }

  const requestIdle = window.requestIdleCallback as
    | ((cb: () => void, options?: { timeout?: number }) => number)
    | undefined
  if (requestIdle) {
    warmupTimer = requestIdle(run, { timeout: Math.max(120, delay) })
  } else {
    warmupTimer = window.setTimeout(run, delay)
  }
}

function switchScenery(map: Reef) {
  if (scenery.map === map) {
    return
  }

  resetWarmup()

  const data = preparer.take(map)

  // Keep the HUD root, canvas, audio and animation loop for the whole session.
  nav.dispose()
  hud.dispose()
  sanctuary.root.removeFromParent()
  scenery.dispose()
  scenery = createScenery(scene, map, data)
  backdrop = titleCamera(false, map)
  victory = titleCamera(true, map)
  sanctuary = titleGarden(map)
  scene.add(sanctuary.root)
  composite.setBounds(map.bounds)
  portraits(renderer, map, photos)
  hud = initHud(photos, map, () => expedition)
  nav = navigation(canvas, camera, map, wakeCamera)
  renderer.shadowMap.needsUpdate = true
  if (innerWidth && innerHeight && !contextLost) {
    backdrop.resize(innerWidth, innerHeight)
    victory.resize(innerWidth, innerHeight)
  }
  frames.reset()
}

function openBoard(snapshot?: ExpeditionSnapshot) {
  deselect()
  panels.close()
  switchScenery(mapFor(snapshot))
  expedition = loadExpedition(snapshot)
  active = !!snapshot
  resetBattle()
}

function resetBattle() {
  cancelWarmup()
  game = expedition.game
  shopOpen = false
  modal = 'menu'
  combatTime = 0
  lastNote = 0
  transition.reset()
  dying = undefined
  nextSave = 0
  awaitingEntry = active && game.phase === 'build' && game.wave === 1 && !game.turrets.length
  frames.reset()
}

async function arriveAtMap(next: Expedition) {
  deselect()
  panels.close()
  resetBattle()
  historyLog.begin(next, 'arrival', getLineage().catalysts)
  menu.show(sound)
  menu.showMap(true)

  // Hold interaction briefly for the arrival save, then build the next reef's
  // terrain in the background worker so the map reveal and shop stay responsive.
  menu.setBusy(true)
  let stored = false
  try {
    stored = await saveArrival(next)
  } finally {
    menu.setBusy(false)
  }
  if (!stored || next !== expedition) {
    return
  }

  const targetMap = game.map
  await preparer.prepare(targetMap)
  if (next !== expedition || game.map !== targetMap || scenery.map === targetMap) {
    return
  }
  switchScenery(targetMap)
  redraw()
  if (modal === 'menu') {
    scheduleWarmup(32)
  }
}

function returnToTitle() {
  landscape.leave()
  report.dismiss()
  openBoard(savedExpedition())
  menu.show(sound)
  redraw()
  scheduleWarmup(80)
}

function changePractice(reef: ReefId) {
  historyLog.flush()
  setPractice(reef)
  void startNewExpedition()
}

async function leavePractice() {
  historyLog.flush()
  practiceMenu?.remove()
  modal = 'menu'
  deselect()
  setPractice(undefined)
  await prepareScene()
  returnToTitle()
}

function finishNewExpedition(starter: Opener) {
  menu.close()
  openBoard()
  if (!practice) {
    nextSeed = crypto.getRandomValues(new Uint32Array(1))[0]
    expedition.chooseOpener(starter)
    beginTutorial(expedition)
  }
  historyLog.begin(expedition, 'new', practice ? [] : getLineage().catalysts, practice ? undefined : openers)
  active = true
  speed = 1
  modal = ''
  nav.arrive(!!tutorial)
  checkpoint(expedition, openers)
  redraw()
  scheduleWarmup()
}

async function startNewExpedition(starter: Opener = 'coral') {
  if (launching) {
    return
  }
  const targetMap = mapFor()
  if (scenery.map === targetMap || practice) {
    finishNewExpedition(starter)
    return
  }

  launching = true
  cancelWarmup()
  menu.setBusy(true)
  try {
    await preparer.prepare(targetMap)
    if (blocked || changingReef) {
      return
    }
    finishNewExpedition(starter)
  } finally {
    launching = false
    menu.setBusy(false)
  }
}

function finishContinueExpedition() {
  menu.close()
  if (expedition.shop) {
    expedition.enterReef()
    checkpoint(expedition)
  }
  if (awaitingEntry && game.phase === 'build') {
    nav.arrive()
  }
  awaitingEntry = false
  historyLog.begin(expedition, 'resume', practice ? [] : getLineage().catalysts)
  modal = game.phase === 'wave' ? 'pause' : ''
  frames.reset()
  redraw()
  scheduleWarmup()
}

async function continueExpedition() {
  if (launching) {
    return
  }
  const targetMap = game.map
  if (scenery.map === targetMap) {
    finishContinueExpedition()
    return
  }

  launching = true
  cancelWarmup()
  menu.setBusy(true)
  try {
    await preparer.prepare(targetMap)
    if (blocked || changingReef || game.map !== targetMap) {
      return
    }
    switchScenery(targetMap)
    finishContinueExpedition()
  } finally {
    launching = false
    menu.setBusy(false)
  }
}

async function restart() {
  const message = practice ? `Restart practice on ${game.map.name}?`
    : 'Return to Sunken Temple with a fresh roster and budget. Your Lineage and Catalysts carry over.'
  const answer = await notice('Start over?', message, ['Start over', 'Keep playing'])
  if (answer === 0 && !blocked) {
    action('expedition-again')
  }
}

function shopAction(id: string) {
  if (id === 'expedition-close') {
    shopOpen = false
    panels.close()
    menu.leaveShop()
    return
  }
  const refresh = id === 'expedition-refresh'
  const freeRefresh = refresh && expedition.refreshPrice === 0
  const success = id === 'expedition-repair' ? expedition.repair()
    : refresh ? expedition.refresh()
    : id.startsWith('expedition-buy-') && expedition.buy(id.slice('expedition-buy-'.length))
  if (success) {
    if (id.startsWith('expedition-buy-')) {
      historyLog.action('buy', { choice: id.slice('expedition-buy-'.length) })
    } else if (refresh) {
      historyLog.action('refresh', { freeRefresh })
    } else {
      historyLog.action('repair')
    }
    checkpoint(expedition)
    chime(523, 659, 784)
  }
}

async function showReport() {
  if (report.dialog.open || drag || blocked || changingReef || landscape.waiting) {
    return
  }
  click = undefined
  // Match Pause so continuing after a refresh restores the fight shown
  // in the report, even when the last timed save was a few hits earlier.
  if (!modal && game.phase === 'wave') {
    checkpoint(expedition)
  }

  const canLocate = (!modal || modal === 'pause') && game.canBuild && !expedition.result
  const id = await report.show(expedition, selected, canLocate)
  frames.reset()
  if (blocked || changingReef || contextLost) {
    return
  }
  const turret = game.turrets.find(t => t.id === id)
  if (turret) {
    // Locating a turret from Pause must not silently restart a wave.
    if (modal === 'pause') {
      action('explore')
    } else {
      deselect()
    }
    selected = turret.id
    nav.locate(turret)
    redraw()
  }
  scheduleWarmup()
}

async function practiceResult() {
  const title = expedition.result?.outcome === 'lost' ? 'Seed lost' : 'Reef defended'
  const text = game.lastDamage
    ? 'Last escapes · Wave ' + game.lastDamage.wave + ' · ' + escapeSummary(game.lastDamage)
    : 'Practice complete · ' + game.health + ' seed health left.'
  while (true) {
    const choice = await notice(title, text, ['Try again', 'Turret report', 'Exit practice'])
    if (choice === 1) {
      await showReport()
      continue
    }
    if (choice === 0) {
      void startNewExpedition()
    } else {
      void leavePractice()
    }
    return
  }
}

function action(id: string, starter?: Opener) {
  if (blocked || changingReef || transition.locked(performance.now())) {
    return
  }
  if (id === 'expedition-feedback') {
    showFeedback(expedition)
    return
  }
  if (id === 'escapes' || id === 'expedition-escapes') {
    if (game.lastDamage) {
      showEscapes(game.lastDamage)
    }
    return
  }
  if (id === 'report' || id === 'expedition-report') {
    void showReport()
    return
  }
  if (modal === 'menu' && (id === 'new-expedition' || id === 'continue-expedition')) {
    void landscape.enter()
  }
  const wasExploring = modal === 'explore'
  if (id !== 'sound') {
    ensureAudio()
  }
  hud.message('')
  if (practice && (id === 'menu' || id === 'restart')) {
    if (id === 'menu') {
      void leavePractice()
    } else {
      void startNewExpedition()
    }
    return
  }
  if (id === 'menu' || id === 'expedition-menu' || id === 'expedition-lineage' || id === 'expedition-again') {
    const alreadyPaused = modal === 'pause'
    historyLog.action('menu')
    if (active && !expedition.result && !alreadyPaused) {
      checkpoint(expedition)
    }
    landscape.leave()
    modal = 'menu'
    shopOpen = false
    deselect()
    redraw()
    menu.show(sound)
    if (id === 'expedition-again') {
      menu.showPicker()
    } else if (id === 'expedition-lineage') {
      menu.showLineage()
    }
    scheduleWarmup(80)
    return
  } else if (id === 'new-expedition') {
    void startNewExpedition(starter)
    return
  } else if (id === 'continue-expedition' && active) {
    void continueExpedition()
    return
  } else if (id.startsWith('gift-') && !modal && game.phase === 'reward') {
    const index = Number(id.slice(5))
    const gift = game.rewards[index]
    if (gift && expedition.chooseBlessing(index)) {
      historyLog.blessing(gift.id)
      checkpoint(expedition)
      chime(523, 659, 784)
      scheduleWarmup()
    }
  } else if (id.startsWith('expedition-choose-') && expedition.evolution) {
    // The new board will query the next garden only after its map has opened.
    if (expedition.choose(id.slice('expedition-choose-'.length), point => scenery.onRock(point))) {
      historyLog.action('choose', { choice: id.slice('expedition-choose-'.length) })
      if (expedition.result) {
        checkpoint(expedition)
        redraw()
      } else {
        void arriveAtMap(expedition)
      }
    }
    return
  } else if (id === 'visit-shop' && modal === 'menu' && menu.onMap && expedition.shop) {
    historyLog.begin(expedition, 'shop', getLineage().catalysts)
    shopOpen = true
  } else if (shopOpen) {
    shopAction(id)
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
    historyLog.action('unpause')
    modal = ''
    scheduleWarmup()
  } else if (id === 'restart') {
    void restart()
    return
  } else if ((!modal || modal === 'explore') && (id === 'reset' || id === 'fit')) {
    nav.reset(id === 'fit')
  } else if ((!modal || modal === 'explore') && (id === 'in' || id === 'out')) {
    nav.zoom(id === 'in' ? 0.74 : 1 / 0.74)
  } else if (modal) {
    return
  } else if (!expedition.result && !expedition.evolution && (game.phase === 'build' || game.phase === 'wave')) {
    if (id === 'pause' || (id === 'start' && game.phase === 'wave')) {
      historyLog.action('pause')
      modal = 'pause'
      deselect()
      checkpoint(expedition)
    } else if (id === 'skip-tutorial') {
      advanceTutorial(expedition, 'skip')
    } else if (id === 'help' || id === 'scout' || id === 'collection') {
      modal = id
      deselect()
    } else if (id.startsWith('restore-')) {
      const idToRestore = Number(id.slice(8))
      if (expedition.restore(idToRestore)) {
        historyLog.action('restore', { id: idToRestore })
        checkpoint(expedition)
        action('deploy-' + idToRestore)
        return
      }
    } else if (id.startsWith('sell-reserve-')) {
      if (expedition.sellReserve(Number(id.slice(13)))) {
        historyLog.action('sell-reserve', { id: Number(id.slice(13)) })
        deselect()
        checkpoint(expedition)
      }
    } else if (id.startsWith('deploy-') && game.phase === 'build') {
      const turret = expedition.colony.reserve.find(p => p.plantId === Number(id.slice(7)))
      const same = turret && reserveId === turret.plantId
      deselect()
      if (turret && !same) {
        reserveId = turret.plantId
        kind = turret.kind
      }
    } else if (id === 'aim-tide') {
      aimingTide = !aimingTide
      if (aimingTide) {
        hud.message('Choose a spot on a swim route for the borrowed pulse')
      }
    } else if (id === 'cancel-tide') {
      game.cancelTide()
      historyLog.action('cancel-tide')
      aimingTide = false
      checkpoint(expedition)
    } else if (id === 'seed') {
      nav.locateSeed()
    } else if (id.startsWith('gate-')) {
      nav.locateEntry(Number(id.slice(5)))
    } else if (id === 'speed') {
      speed = speed === 1 ? 2 : 1
      historyLog.action('speed', { speed })
    } else if (id === 'cancel') {
      deselect()
    } else if (id === 'start') {
      if (!game.turrets.length) {
        if (tutorial) {
          info = undefined
        } else {
          hud.message('Plant a turret before starting the wave')
        }
      } else {
        deselect()
        if (expedition.start()) {
          cancelWarmup()
          transition.reset()
          historyLog.start()
          checkpoint(expedition)
        }
        chime(294, 440, 587)
      }
    } else if (speciesIds.includes(id as Species)) {
      const k = id as Species
      if (!expedition.colony.roster.includes(k)) {
        return
      }
      if (game.pearls < species[k].cost) {
        hud.message('You need ' + species[k].cost + ' pearls')
      } else {
        const active = kind === k && reserveId === undefined
        deselect()
        kind = active ? undefined : k
        chime(523)
      }
    } else if (id.startsWith('info-')) {
      const k = id.slice(5) as Species
      const open = info === k
      deselect()
      info = open ? undefined : k
    } else if (id.startsWith('target-')) {
      if (game.setTarget(selected, id.slice(7) as Target)) {
        historyLog.action('target', { id: selected, choice: id.slice(7) })
        checkpoint(expedition)
      }
    } else if (id === 'upgrade' && game.upgrade(selected)) {
      historyLog.action('upgrade', { id: selected })
      checkpoint(expedition)
      chime(523, 659, 784, 1046)
    } else if (id === 'sell' && expedition.sell(selected)) {
      historyLog.action('sell', { id: selected })
      checkpoint(expedition)
      deselect()
      chime(660, 440)
    }
  }
  redraw()
  wakeCamera()
  if (modal === 'pause') {
    scheduleWarmup()
  }
  if (wasExploring !== (modal === 'explore')) {
    nav.resize()
  }
}

const cardSelector = '.card[data-kind], .deploy[data-reserve]'
document.addEventListener('click', (e) => {
  const button = e.target instanceof Element ? e.target.closest('button') : null
  if (button?.hasAttribute('data-chart')) {
    wakeCamera()
  }
  // Pointer cards use the drag gesture. Assistive and keyboard clicks have detail zero.
  if (button?.dataset.action && (!button.matches(cardSelector) || e.detail === 0)) {
    action(button.dataset.action)
  }
})

// Capture keeps the card gesture independent of HUD redraws. Track the same
// pointer at window level too, so a release retargeted to the reef still lands.
const deck = document.querySelector<HTMLElement>('#hud')!
function cancelDrag(reason: Cancellation) {
  if (drag) {
    deselect(reason)
    redraw()
    wakeCamera()
  }
}

window.addEventListener('pointerdown', e => {
  if (drag?.id === e.pointerId) {
    cancelDrag('interrupted')
  }
}, true)
deck.addEventListener('pointerdown', (e) => {
  const card = e.target instanceof Element ? e.target.closest<HTMLButtonElement>(cardSelector) : null
  if (!card || card.disabled || e.button !== 0 || drag || modal || blocked || changingReef) {
    return
  }
  ensureAudio()
  click = undefined
  drag = {
    id: e.pointerId, x: e.clientX, y: e.clientY, kind: card.dataset.kind as Species,
    reserve: card.dataset.reserve ? Number(card.dataset.reserve) : undefined,
    moving: false,
  }
  try {
    deck.setPointerCapture(e.pointerId)
  } catch (error) {
    drag.recovered = true
    reportError('placement', error)
  }
})
deck.addEventListener('lostpointercapture', e => {
  if (drag?.id === e.pointerId) {
    drag.recovered = true
  }
})

function beginDrag(e: PointerEvent) {
  if (!drag || drag.moving || Math.hypot(e.clientX - drag.x, e.clientY - drag.y) <= 5) {
    return
  }
  drag.moving = true
  kind = drag.kind
  reserveId = drag.reserve
  aimingTide = false
  selected = -1
  info = undefined
  hud.message('')
  redraw()
  wakeCamera()
}

window.addEventListener('pointermove', (e) => {
  if (!drag || drag.id !== e.pointerId) {
    return
  }
  if (e.pointerType !== 'touch' && !e.buttons) {
    cancelDrag('interrupted')
    return
  }
  beginDrag(e)
  if (drag.moving) {
    drag.pending = { x: e.clientX, y: e.clientY }
  }
}, true)
window.addEventListener('pointerup', (e) => {
  if (!drag || drag.id !== e.pointerId) {
    return
  }
  if (blocked || changingReef || modal || shopOpen || expedition.evolution || expedition.result || !game.canBuild) {
    cancelDrag('state')
    return
  }
  beginDrag(e)
  const gesture = drag
  drag = undefined
  if (!gesture.moving) {
    action(gesture.reserve === undefined ? gesture.kind : 'deploy-' + gesture.reserve)
    return
  }
  const surface = document.elementFromPoint(e.clientX, e.clientY)
  if (surface !== canvas) {
    historyLog.cancelled(gesture.kind, surface ? 'hud' : 'outside', gesture.recovered)
    deselect()
    redraw()
    wakeCamera()
    return
  }
  plant(e, gesture.kind, 'drag', gesture.recovered)
}, true)
window.addEventListener('pointercancel', e => {
  if (click?.id === e.pointerId) {
    click = undefined
  }
  if (drag?.id === e.pointerId) {
    cancelDrag('pointercancel')
  }
}, true)
window.addEventListener('blur', () => {
  click = undefined
  cancelDrag('blur')
})

function nearestRoute(point: Point) {
  let best = game.map.routes[0][0]
  let distance = Infinity
  for (const route of game.map.routes) {
    for (const p of route) {
      const d = (point.x - p.x) ** 2 + (point.z - p.z) ** 2
      if (d < distance) {
        best = p
        distance = d
      }
    }
  }
  return best
}

canvas.addEventListener('pointerdown', (e) => {
  click = !drag && e.isPrimary && e.button === 0 ? { x: e.clientX, y: e.clientY, id: e.pointerId } : undefined
})
canvas.addEventListener('pointermove', (e) => {
  if (click && Math.hypot(e.clientX - click.x, e.clientY - click.y) > 5) {
    click = undefined
  }
  cursor = e.pointerType !== 'touch' && e.buttons === 0 ? { x: e.clientX, y: e.clientY } : undefined
})
canvas.addEventListener('pointerleave', () => {
  const hadPreview = !!cursor && (!!kind || aimingTide || hasAttackPreview())
  cursor = undefined
  if (hadPreview) {
    wakeCamera()
  }
})
canvas.addEventListener('pointerup', (e) => {
  if (
    blocked || changingReef || shopOpen || expedition.evolution || expedition.result ||
    !click ||
    click.id !== e.pointerId ||
    modal ||
    Math.hypot(e.clientX - click.x, e.clientY - click.y) > 5
  ) {
    return
  }
  click = undefined
  if (kind && !aimingTide) {
    plant(e, kind, 'click')
    return
  }
  const p = nav.unproject(e.clientX, e.clientY)
  if (aimingTide && p) {
    if (game.armTide(selected, nearestRoute(p))) {
      historyLog.action('arm-tide', { order: game.tideOrder })
      checkpoint(expedition)
      aimingTide = false
      hud.message('Borrowed Tide armed')
      redraw()
      wakeCamera()
    }
    return
  }
  if (!p) {
    return
  }
  // Use both the base and vertical silhouette, particularly at low camera angles.
  let closest = Infinity
  let id = -1
  for (const turret of game.turrets) {
    const base = project(turret, 0, camera),
      top = project(turret, 1.7, camera)
    if (!base || !top) {
      continue
    }
    const error = Math.hypot(e.clientX - base.x, e.clientY - T.MathUtils.clamp(e.clientY, top.y, base.y))
    const ground = Math.hypot(p.x - turret.x, p.z - turret.z)
    if ((error < Math.max(15, (base.y - top.y) * 0.62) || ground < 1) && error < closest) {
      id = turret.id
      closest = error
    }
  }
  info = undefined
  selected = selected === id ? -1 : id
  if (selected >= 0) {
    if (tutorial && game.phase === 'build') {
      advanceTutorial(expedition, 'inspect')
    }
    chime(392)
  }
  redraw()
  wakeCamera()
})
deck.addEventListener('cancel', (e) => {
  e.preventDefault()
  if (blocked || changingReef) {
    return
  }
  modal = ''
  redraw()
  scheduleWarmup()
}, true)
document.addEventListener('keydown', (e) => {
  if (transition.locked(performance.now()) || blocked || changingReef || report.dialog.open || landscape.waiting || modal === 'menu' || e.repeat || e.altKey || e.metaKey || e.ctrlKey) {
    return
  }
  if (e.key.toLowerCase() === 't' && (!modal || modal === 'pause')) {
    e.preventDefault()
    void showReport()
    return
  }
  if (panels.dialog.open) {
    return
  }
  if (local && e.key.toLowerCase() === 'f' && !modal) {
    historyLog.action('flag')
    hud.message('Moment flagged in playtest history')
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
  if (e.key === ' ' && document.activeElement?.matches('button:focus-visible')) {
    return
  }
  const key: Record<string, string> = {
    ...Object.fromEntries(expedition.colony.roster.map((species, i) => [i + 1, species])),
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
function suspend() {
  cancelDrag('blur')
  frames.reset()
  if (game.phase === 'wave' && !modal) {
    if (!report.dialog.open) {
      modal = 'pause'
      deselect()
      redraw()
    }
    checkpoint(expedition)
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    cancelWarmup()
    suspend()
  } else {
    frames.reset()
    void verifyCurrent()
    scheduleWarmup(120)
  }
})
window.addEventListener('pagehide', suspend)
window.addEventListener('pageshow', event => {
  if (event.persisted) {
    void verifyCurrent()
  }
})

let time = 0
let combatTime = 0
let lastNote = 0

function hasAttackPreview() {
  if (selected < 0 || modal || aimingTide || kind || game.phase !== 'build') {
    return false
  }

  const turret = game.turrets.find((t) => t.id === selected)
  return supportsAttackPreview(turret?.kind)
}

function wakeCamera() {
  if (modal === 'menu') {
    return
  }

  frames.wake()
}

function wakeOnUpgradePreview(event: Event) {
  if (selected < 0 || modal) {
    return
  }

  const target = event.target instanceof Element ? event.target.closest('[data-action="upgrade"]') : null
  if (target) {
    wakeCamera()
  }
}

window.addEventListener('wheel', wakeCamera, { passive: true })
window.addEventListener('keydown', wakeCamera)
window.addEventListener('pointermove', (event) => {
  if (shouldWakeOnPointerMove({
    buttons: event.buttons,
    pointerType: event.pointerType,
    dragging: !!drag?.moving,
    placing: !!kind,
    aimingTide,
    attackPreview: hasAttackPreview(),
    onCanvas: event.target === canvas,
  })) {
    wakeCamera()
  }
})
deck.addEventListener('pointerover', wakeOnUpgradePreview)
deck.addEventListener('pointerout', wakeOnUpgradePreview)
deck.addEventListener('focusin', wakeOnUpgradePreview)
deck.addEventListener('focusout', wakeOnUpgradePreview)

renderer.setAnimationLoop((ms) => {
  if (blocked || changingReef || report.dialog.open || document.hidden || contextLost || !innerWidth || !innerHeight) {
    return
  }

  const panning = (!modal || modal === 'explore') && nav.panning()
  const active =
    (!modal && (game.phase === 'wave' || transition.finishing)) ||
    nav.touring || panning || !!drag?.moving
  const still =
    (modal === 'menu' && menu.onMap) ||
    landscape.waiting ||
    hud.dialog.open || panels.dialog.open
  const dt = frames.tick(ms, still ? 'still' : active ? 'active' : 'ambient')
  if (dt === undefined) {
    return
  }

  const ratio = resolution.sample(dt, frames.active && modal !== 'menu')
  if (ratio !== undefined) {
    renderer.setPixelRatio(ratio)
    composite.resize()
  }

  // Only the latest drag position can be drawn. The release handler still
  // tests its own coordinates, even if it arrives before this frame.
  if (drag?.pending) {
    const { x, y } = drag.pending
    cursor = document.elementFromPoint(x, y) === canvas ? drag.pending : undefined
    drag.pending = undefined
  }

  gameplay.visible = modal !== 'menu'
  sanctuary.root.visible = !gameplay.visible
  if (modal === 'menu') {
    // The Reef Map completely covers the viewport; avoid an extra WebGL frame on entry.
    if (menu.onMap) {
      return
    }
    time += dt
    sanctuary.update(time)
    scenery.update(time, backdrop.update(menu.drift ? dt : 0), 1)
    composite.render(time, null, backdrop.camera)
    return
  }

  if (!modal || modal === 'explore') {
    time += dt
  }
  if (!modal && !landscape.waiting) {
    combatTime += dt * speed
    if (transition.finishing) {
      expedition.update(0)
    }
  }
  // Hold the battlefield and the current camera until the last swimmer's
  // impact frame and a full second of visible, unscaled time have passed.
  const reveal = !modal && !landscape.waiting && !dying?.size && transition.advance(dt)
  if (reveal) {
    if (game.phase === 'build') {
      hud.message(`Wave ${game.wave - 1} cleared · +${waveBounty} pearls`)
      scheduleWarmup()
    }
    if (practice && (expedition.result || expedition.evolution)) {
      void practiceResult()
    }
  }
  let settledThisFrame = false
  if (!modal && !landscape.waiting && game.phase === 'wave') {
    const health = game.health
    const previousDamage = game.lastDamage
    const previousCount = previousDamage?.escapes.length
    const turretCount = game.turrets.length
    const settled = expedition.update(dt * speed)
    historyLog.tick(settled)
    if (settled || ms >= nextSave) {
      checkpoint(expedition)
      nextSave = ms + 1000
    }
    if (game.turrets.length < turretCount) {
      if (selected >= 0 && !game.turrets.some((turret) => turret.id === selected)) {
        deselect()
      }
      const count = turretCount - game.turrets.length
      const wreck = expedition.colony.destroyed.at(-1)
      if (count === 1 && wreck) {
        const restore = game.wave < game.waveCount
          ? ` · Restore for ${game.restoreCost(wreck)} pearls after this wave`
          : ' on the route'
        hud.message(`${species[wreck.kind].name} lost${restore}`)
      } else {
        hud.message(count === 1 ? 'Turret lost on the route' : `${count} turrets lost on the route`)
      }
    }
    const fired = game.fired.at(-1)
    if (fired && time - lastNote > (fired.kind === 'drum' ? 0.085 : 0.15)) {
      attackNote(fired.kind, fired.charged)
      lastNote = time
    }
    if (game.lastDamage && (game.lastDamage !== previousDamage || game.lastDamage.escapes.length !== previousCount)) {
      const start = game.lastDamage === previousDamage ? previousCount : 0
      hud.message(escapeSummary({ ...game.lastDamage, escapes: game.lastDamage.escapes.slice(start) }))
    }
    if (game.health < health) {
      chime(196, 147)
    }
    if (settled) {
      settledThisFrame = true
      deselect()
      transition.begin()
      if (expedition.result?.outcome === 'lost') {
        chime(330, 294, 220, 147)
      }
    }
  }
  if (drag?.moving && cursor) {
    const edge = (v: number, limit: number) =>
      T.MathUtils.clamp((v - limit + 40) / 40, 0, 1) - T.MathUtils.clamp((40 - v) / 40, 0, 1)
    nav.move(edge(cursor.x, innerWidth) * dt * 11, edge(cursor.y, innerHeight) * dt * 11)
  }
  const distance = nav.update(dt, game, panning, modal !== 'explore')
  scenery.update(
    time, distance,
    game.phase === 'won' ? 1 : Math.min(1, (game.wave - 1) * 0.16 + game.turrets.length * 0.06),
    reducedMotion.matches || nav.touring || expedition.result || game.phase === 'won' ? undefined : camera,
  )
  const point = kind && cursor ? nav.unproject(cursor.x, cursor.y) : undefined
  const aim = aimingTide && cursor ? nav.unproject(cursor.x, cursor.y) : undefined
  const source = aim && game.turrets.find(turret => turret.id === selected)
  const tideAim = aim && source ? { point: nearestRoute(aim), radius: game.range('anemone', source.level) } : undefined
  const probe = selected >= 0 && !modal && !aimingTide && !kind && game.phase === 'build' && cursor
    ? nav.unproject(cursor.x, cursor.y) : undefined
  const lastKills = dying?.size
  const drawn = actors(
    game, time, combatTime, selected, menu.markers, kind, point, !modal && hud.previewUpgrade(), reserveId, tideAim, probe,
  )
  const { covers, exposed, error, breaksSolitude } = drawn
  dying = drawn.dying
  if (transition.finishing && !dying.size && (lastKills || settledThisFrame)) {
    hud.finishWave(expedition.result?.reason === 'seed')
    if (expedition.result?.outcome !== 'lost') {
      chime(523, 659, 784, 1047)
    }
  }
  if (point && cursor && kind) {
    const warning = exposed
      ? game.crossingDrag
        ? `Turret takes damage and slows swimmers by ${Math.round(100 * crossingSlow)}%`
        : 'On route · Enemies will damage this turret'
      : covers
        ? ''
        : 'Route out of range'
    const solitude = breaksSolitude ? 'Breaks Solitude · Weaker shots' : kind === 'urchin' && game.solitude(point) === false
      ? 'Crowded · Slower, weaker shots' : ''
    const links = game.batteryLinks(point, kind)
    const battery = kind === 'coral' && game.hasLivingBattery
      ? `Living Battery · ${links} linked in dashed ring`
      : links ? `Powers ${links} Arc Coral` : ''
    hud.placement(cursor.x, cursor.y, error ?? (warning || solitude || battery), !!error)
  } else {
    hud.hidePreview()
  }
  redraw()
  if (reveal) {
    transition.reveal(performance.now(), game.phase !== 'build')
  }
  // Use the shrine camera for the closing scene without moving the player's
  // view. Exploring the completed reef returns to the last combat position.
  if (!modal && !transition.finishing && (game.phase === 'won' || expedition.result)) {
    gameplay.visible = !expedition.result
    sanctuary.root.visible = game.phase === 'won'
    sanctuary.update(time)
    const ending = game.phase === 'won' ? victory : backdrop
    scenery.world(time, ending.update(0))
    composite.render(time, game.turrets, ending.camera)
  } else {
    composite.render(time, game.turrets, camera, nav.haze)
  }
})
