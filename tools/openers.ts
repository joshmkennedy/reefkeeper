import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createWorld, shadow } from '../src/world.ts'
import { water } from '../src/water.ts'
import { radialTexture } from '../src/textures.ts'
import { originalRecruit } from './original-recruits.ts'
import { opener, type Strike } from '../src/openers/model.ts'
import type { Stage, Tint } from '../src/openers/tissue.ts'
import { colors, recruit, type Recruit } from '../src/openers/recruits.ts'
import { species } from '../src/species.ts'
import { turretMotion } from '../src/turretMotion.ts'
import { glowTime } from '../src/openers/bioluminescence.ts'
import { effects } from './opener-effects.ts'

const forms = ['staghorn', 'drum', 'comet'] as const
const names = ['Arc Coral', 'Drum Kelp', 'Glass Urchin']
const gestures = [
  'Staghorn   ·   Gather, spring, discharge',
  'Tide Drum   ·   Lift, tap, roll',
  'Comet   ·   Trail, bundle, sling',
]
const drum = [
  1.135, 1.38, 1.625, 1.82, 2.015, 2.21, 2.355, 2.5, 2.645, 2.79, 2.935, 3.08, 3.225, 3.37, 3.515, 3.66,
  3.805, 3.95,
]
const schedule: Strike[][] = [[1.15, 1.71, 2.27, 2.83, 3.39, 3.95], drum, [0.79, 2.37, 3.95]].map(
  (times, i) => times.map((at, beat) => ({ at, beat, charged: i !== 1 && beat % 3 === 2 })),
)
const params = new URLSearchParams(location.search)
const canvas = document.querySelector('canvas')!
const renderer = new T.WebGLRenderer({ canvas })
renderer.setPixelRatio(Math.min(1.75, Math.max(1.5, devicePixelRatio)))
const camera = new T.PerspectiveCamera(35, 1, 0.06, 170)
const scene = new T.Scene()
const world = createWorld(scene)
const composite = water(
  renderer,
  scene,
  camera,
  undefined,
  params.get('bloom') === 'wide' ? 'wide' : 'compact',
)
const orbit = new OrbitControls(camera, canvas)
orbit.enablePan = false
orbit.minDistance = 1.7
orbit.maxDistance = 23
orbit.maxPolarAngle = 1.5
const key = new T.DirectionalLight(0xffdbba, 0.38)
key.position.set(3, 5, 4)
scene.add(key)
scene.traverse((node) => {
  if (node instanceof T.DirectionalLight && node !== key) {
    // Focus the reef's shadow map on the specimens in the study area.
    Object.assign(node.shadow.camera, { left: -7, right: 7, bottom: -7, top: 7 })
    node.shadow.camera.updateProjectionMatrix()
    node.shadow.normalBias = 0.009
    node.shadow.bias = -0.000055
    node.shadow.radius = 4
  }
})
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap

const button = (id: string) => document.querySelector<HTMLButtonElement>('#' + id)!
const slider = document.querySelector('input')!
const play = button('play')
let stage = 2 as Stage
let tint: Tint = 'sapphire'
let selected = forms.findIndex((form) => form === params.get('view')) + 1
const choices = document.querySelector('select')!
const versions = document.querySelector('#versions') as HTMLElement
const recruits = Object.keys(colors) as Recruit[]
for (const kind of recruits) {
  choices.add(new Option(species[kind].name, kind))
}
let study = recruits.find((kind) => kind === params.get('view'))
let reef = params.get('view') === 'roster'
let comparison = params.has('compare')
let reference = false
let playing = !params.has('pose') && !matchMedia('(prefers-reduced-motion: reduce)').matches
let slow = false
let time = Number(params.get('pose')) || 0
const dust = radialTexture(128, (d) => (1 - d * d) ** 4)

function base(root: T.Group, color: number) {
  const shade = shadow(1.94, 1.86)
  shade.position.y = 0.006
  shade.renderOrder = 1
  const spill = new T.Mesh(
    new T.PlaneGeometry(3.1, 3.1).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      color,
      map: dust,
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      opacity: 0.07,
    }),
  )
  spill.position.y = 0.019
  root.add(shade, spill)
  scene.add(root)
}

const cast = new Map<string, ReturnType<typeof build>>()
function build(i: number) {
  const type = forms[i]
  const model = opener(type, stage, tint)
  model.root.traverse((node) => {
    if (node instanceof T.Mesh) {
      node.castShadow = true
      node.receiveShadow = true
    }
  })
  base(model.root, [0xff7611, 0x00efa0, tint === 'violet' ? 0xa146fa : 0x2167ff][i])
  const paint = effects(model.root, type, tint)
  const target = new T.Vector3(2.5, 0.87, -0.42)
  function sample(t: number) {
    const sequence = schedule[i]
    const next = sequence.findIndex((s) => s.at > t)
    const last = sequence[(next === -1 ? sequence.length : next) - 1]
    const muzzle = model.pose(t, last, sequence[next])
    paint(muzzle, target, last ? t - last.at : -1, !!last?.charged, model.tips)
  }
  return { root: model.root, sample }
}

// Use the same camera, light and pose clock for the old and revised models.
const lineup = new Map<string, ReturnType<typeof buildRecruit>>()
function buildRecruit(kind: Recruit, current: boolean) {
  const model = current ? originalRecruit(kind, stage) : recruit(kind, stage)
  model.root.traverse((node) => {
    if (node instanceof T.Mesh) {
      node.castShadow = true
      node.receiveShadow = true
    }
  })
  // The live rigs use world position to vary the idle phase and facing.
  // Translate the display stand instead to keep comparisons synchronized.
  const stand = new T.Group()
  stand.add(model.root)
  base(stand, colors[kind][2])
  const motion = turretMotion(kind, model.root)
  const forward = kind === 'reed' || kind === 'orchid' ? Math.PI / 2 : 0
  const yaw = model.root.children[0].rotation.y + forward
  const aim =
    kind === 'anemone' || kind === 'spore' ? { x: 1.8, z: 0.72 } : { x: Math.sin(yaw), z: Math.cos(yaw) }
  function sample(t: number) {
    model.animate(t + 3)
    const age = (t + 1.77) % 2.7
    motion.fire(0, aim)
    motion.update(age)
  }
  return { root: stand, sample }
}

function place(kind: Recruit, current: boolean, x: number, z: number) {
  const key = kind + stage + current
  const item = lineup.get(key) ?? buildRecruit(kind, current)
  lineup.set(key, item)
  item.root.position.set(x, 0, z)
  item.root.visible = true
}

const anchor = new T.Vector3()
function draw() {
  const t = 3 + time
  glowTime.value = time
  world(t, camera.position.distanceTo(orbit.target))
  for (const item of cast.values()) {
    if (item.root.visible) {
      item.sample(time)
    }
  }
  for (const item of lineup.values()) {
    if (item.root.visible) {
      item.sample(time)
    }
  }
  if (!versions.hidden) {
    camera.updateMatrixWorld()
    versions.querySelectorAll('span').forEach((node, i) => {
      anchor.set(i ? 1.58 : -1.58, 0, 0).project(camera)
      node.style.left = (anchor.x + 1) * 50 + '%'
    })
  }
  composite.render(t, null)
}

function frame() {
  const d = reef ? 17.4 : study ? (comparison ? 7.54 : 5.7) : selected ? 5.42 : 9.36
  const angle = ((reef ? 53 : study ? 33 : selected === 2 ? 42 : selected ? 31 : 32) * Math.PI) / 180
  orbit.target.set(
    selected && !reef ? (selected === 3 ? 0 : 0.34) : 0,
    reef ? 0.72 : study ? 0.86 : selected === 2 ? 0.55 : 0.91,
    reef ? -0.13 : 0,
  )
  camera.position.copy(orbit.target).add(new T.Vector3(0, d * Math.sin(angle), d * Math.cos(angle)))
  orbit.update()
}

function refresh() {
  for (const item of cast.values()) {
    item.root.visible = false
  }
  for (const item of lineup.values()) {
    item.root.visible = false
  }
  if (reef) {
    recruits.forEach((kind, i) => place(kind, reference, ((i % 4) - 1.5) * 2.85, i < 4 ? -2.94 : 0.02))
  } else if (study) {
    if (comparison) {
      place(study, true, -1.58, 0)
    }
    place(study, false, comparison ? 1.58 : 0, 0)
  }
  document.getElementById('tint')!.hidden = !!study || reef
  button('compare').hidden = !study && !reef
  button('compare').textContent = reef ? 'Original recruits' : 'Compare'
  button('compare').setAttribute('aria-pressed', String(reef ? reference : comparison))
  versions.hidden = !(study && comparison && !reef)
  choices.value = reef ? 'roster' : (study ?? '')
  for (let i = 0; i < 3; i++) {
    if (!reef && (study || (selected && selected !== i + 1))) {
      continue
    }
    const id = forms[i] + stage + (i === 2 ? tint : '')
    const item = cast.get(id) ?? build(i)
    cast.set(id, item)
    item.root.visible = true
    item.root.position.set(selected && !reef ? 0 : (i - 1) * (reef ? 3.28 : 2.82), 0, reef ? 2.96 : 0)
    item.root.rotation.y = selected && !reef ? 0 : 0.59
  }
  const heading = reef ? '' : study ? species[study].name : selected ? names[selected - 1] : ''
  document.querySelector('h2')!.textContent = heading
  document.querySelector('p')!.textContent = reef || study ? '' : selected ? gestures[selected - 1] : ''
  for (const [id, value] of [
    ['which', study || reef ? -1 : selected],
    ['level', stage - 1],
    ['tint', Number(tint === 'violet')],
  ] as const) {
    document
      .querySelectorAll('#' + id + ' button')
      .forEach((b, i) => b.setAttribute('aria-pressed', String(i === value)))
  }
  button('reef').setAttribute('aria-pressed', String(reef))
  button('slow').setAttribute('aria-pressed', String(slow))
  play.textContent = playing ? 'Pause' : 'Play'
  slider.value = String(time)
  document.querySelector('output')!.textContent = time.toFixed(2) + 's'
  draw()
}

function choose(id: string, change: (i: number) => void) {
  document.querySelectorAll<HTMLButtonElement>('#' + id + ' button').forEach((b, i) => {
    b.onclick = () => {
      change(i)
      refresh()
    }
  })
}
choices.onchange = () => {
  selected = 0
  study = recruits.find((kind) => kind === choices.value)
  reef = choices.value === 'roster'
  reference = false
  frame()
  refresh()
}
button('compare').onclick = () => {
  if (reef) {
    reference = !reference
  } else {
    comparison = !comparison
    frame()
  }
  refresh()
}
choose('which', (i) => {
  study = undefined
  reference = false
  selected = i
  reef = false
  frame()
})
choose('level', (i) => {
  stage = (i + 1) as Stage
})
choose('tint', (i) => {
  tint = i ? 'violet' : 'sapphire'
})
play.onclick = () => {
  playing = !playing
  refresh()
}
button('volley').onclick = () => {
  time = 0
  playing = true
  refresh()
}
button('slow').onclick = () => {
  slow = !slow
  refresh()
}
button('reef').onclick = () => {
  reef = !reef
  frame()
  refresh()
}
button('reset').onclick = () => {
  frame()
  refresh()
}
slider.oninput = () => {
  playing = false
  time = slider.valueAsNumber
  refresh()
}
function resize() {
  renderer.setSize(innerWidth, innerHeight)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  composite.resize()
  draw()
}

function sample(view: number, t: number, level: Stage = 2, palette: Tint = 'sapphire', inReef = false) {
  playing = false
  time = t
  stage = level
  tint = palette
  study = undefined
  reference = false
  selected = view
  reef = inReef
  frame()
  refresh()
}
Object.assign(window, { sampleOpener: sample })
frame()
resize()
refresh()
window.addEventListener('resize', resize)
orbit.addEventListener('change', draw)
let previous = performance.now()
renderer.setAnimationLoop((now) => {
  if (!playing || document.hidden) {
    previous = now
    return
  }
  if (now - previous < 1000 / 62) {
    return
  }
  time = (time + Math.min(0.1, (now - previous) * 0.001) * (slow ? 0.5 : 1)) % 5.4
  previous = now
  slider.value = String(time)
  document.querySelector('output')!.textContent = time.toFixed(2) + 's'
  draw()
})
