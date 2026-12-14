// Review the real combat models with the gameplay camera, light, water and bases.
// Omit enemies, shells and garden clutter to make each silhouette easy to compare.
import * as T from 'three'
import { cast, project } from '../src/actors.ts'
import { expeditionRoute } from '../src/expeditionTypes.ts'
import { currentReef } from '../src/layout.ts'
import { practiceRun } from '../src/practice.ts'
import { crestSpeed, rootedAttacks } from '../src/rooted.ts'
import { species, speciesIds, isSpecies, rooted } from '../src/species.ts'
import { water } from '../src/water.ts'
import { createWorld } from '../src/world.ts'

const params = new URLSearchParams(location.search)
const level = Math.min(3, Math.max(1, Math.trunc(Number(params.get('stage'))) || 1))
const nav = document.querySelector('nav')!
const play = document.querySelector<HTMLButtonElement>('#play')!
const fire = document.querySelector<HTMLButtonElement>('#fire')!
const requested = params.get('kinds')?.split(',').filter(isSpecies)
const roster = requested?.length ? requested : speciesIds
const columns = Math.min(roster.length, 3)
const rows = Math.ceil(roster.length / columns)
const distance = Number(params.get('distance')) || (rows === 3 ? 19.1 : rows === 2 ? 13.2 : 10.8)
const angle = (Number(params.get('angle')) || 51) * Math.PI / 180
const renderer = new T.WebGLRenderer({ canvas: document.querySelector('canvas')!, alpha: true })
renderer.setPixelRatio(Math.min(1.5, devicePixelRatio))
renderer.shadowMap.enabled = true
renderer.shadowMap.autoUpdate = false
renderer.shadowMap.needsUpdate = true
const camera = new T.PerspectiveCamera(35, 1, 0.1, 170)
const scene = new T.Scene()
const world = createWorld(scene)
const composite = water(renderer, scene, camera)
const actors = cast(scene, camera)
const reef = expeditionRoute.find(id => id === currentReef.id) ?? 'temple'
const { game } = practiceRun(reef, () => false, params)
const labels = roster.map((kind, i) => {
  const node = document.createElement('span')
  node.className = 'label'
  node.textContent = species[kind].name
  document.body.append(node)
  const x = (i % columns - (columns - 1) / 2) * 4.12
  const z = (Math.floor(i / columns) - (rows - 1) / 2) * 4.24
  game.turrets.push({ kind, level, id: i + 1, x, z, hp: 100, maxHp: 100, target: 'first', exposed: false, disabledUntil: 0 })
  return node
})

for (let i = 1; i <= 3; i++) {
  const link = document.createElement('a')
  const url = new URL(location.href)
  url.searchParams.set('stage', String(i))
  link.href = url.href
  link.textContent = 'Lv ' + i
  if (i === level) {
    link.setAttribute('aria-current', 'page')
  }
  nav.insertBefore(link, fire)
}

let time = 3.25
function draw(t: number) {
  world(t, distance)
  actors(game, t, t, -1, false)
  composite.render(t, game.turrets)
}

function resize() {
  renderer.setSize(innerWidth, innerHeight)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  camera.position.set(0, 0.9 + distance * Math.sin(angle), 0.55 + distance * Math.cos(angle))
  camera.lookAt(0, 0.9, 0.55)
  camera.updateMatrixWorld()
  composite.resize()
  draw(time)
  for (const [i, node] of labels.entries()) {
    const { x, z } = game.turrets[i]
    const screen = project({ x, z: z + 1.13 }, 0, camera)
    node.hidden = !screen
    if (screen) {
      node.style.left = screen.x + 'px'
      node.style.top = screen.y + 'px'
    }
  }
}
window.addEventListener('resize', resize)
actors(game, 0, 0, -1, false)
composite.resize()
composite.render(0, game.turrets)
resize()

// A fixed bearing keeps the shots in the same frame for each comparison.
// The real cast handles both the attack motion and projectile rendering.
function volley() {
  for (const t of game.turrets) {
    const { kind, x, z, id } = t
    let duration = rooted(kind) ? rootedAttacks[kind].duration
      : kind === 'spore' ? 0.35 : kind === 'coral' ? 0.19 : 0.38
    const radius = game.range(kind, level)
    if (kind === 'reed') {
      duration += radius / crestSpeed
    }
    game.fired.push({
      id, kind, from: t, fromTower: true, fromId: id, duration, age: 0, radius,
      to: { x: x + 1.85, z: z + 0.91 }, toId: -1,
    })
  }
  draw(time)
}

function animate(seconds?: number) {
  const continuous = seconds === undefined
  const stop = continuous ? Infinity : time + seconds
  play.setAttribute('aria-pressed', String(continuous))
  play.textContent = continuous ? 'Pause' : 'Animate'
  let previous = performance.now()
  renderer.setAnimationLoop(now => {
    if (now - previous < 1000 / 30) {
      return
    }
    time += Math.min((now - previous) / 1000, 0.1)
    previous = now
    draw(time)
    if (time >= stop) {
      renderer.setAnimationLoop(null)
    }
  })
}

play.onclick = () => {
  if (play.getAttribute('aria-pressed') !== 'true') {
    animate()
    return
  }
  renderer.setAnimationLoop(null)
  play.setAttribute('aria-pressed', 'false')
  play.textContent = 'Animate'
}
fire.onclick = () => {
  volley()
  if (play.getAttribute('aria-pressed') !== 'true') {
    animate(1.35)
  }
}

const pose = Number(params.get('pose'))
if (params.has('pose') && Number.isFinite(pose) && pose >= 0) {
  volley()
  time += pose
  draw(time)
}
