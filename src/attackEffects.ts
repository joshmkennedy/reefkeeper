import * as T from 'three'
import { sporeRadius, type Game, type Shot } from './game.ts'
import type { towerMotion } from './towerMotion.ts'

type Motion = ReturnType<typeof towerMotion>
type Plant = { motion: Motion }
type Swimmer = { root: T.Group }
type Strike = {
  shot: Shot
  start: number
  motion?: Motion
  tips: number[]
  origin: T.Vector3
  target: T.Vector3
  hop: number
}

const { sin, cos, PI } = Math
const smooth = T.MathUtils.smoothstep
const up = new T.Vector3(0, 1, 0)
const pink = new T.Color(0xff62de)
const gold = new T.Color(0xff9432)
const lime = new T.Color(0xadff33)
const cream = new T.Color(0xffed91)

// One shared soft starburst for the luminous head of each arc and spore.
function sparkTexture() {
  const size = 96
  const data = new Uint8Array(size * size * 4).fill(255)
  for (let i = 0; i < size * size; i++) {
    const x = (((i % size) + 0.5) / size) * 2 - 1
    const y = ((Math.floor(i / size) + 0.5) / size) * 2 - 1
    const r = Math.hypot(x, y)
    const rays = Math.exp(-42 * Math.min(Math.abs(x), Math.abs(y)))
    const light = Math.exp(-6 * r) * 1.8 + rays * Math.max(0, 1 - r)
    data[i * 4 + 3] = 255 * Math.min(1, light)
  }

  const texture = new T.DataTexture(data, size, size)
  texture.magFilter = texture.minFilter = T.LinearFilter
  texture.needsUpdate = true
  return texture
}
const spark = sparkTexture()

// Reuse a bounded batch across volleys. A crowded anemone pulse should not
// allocate separate geometries and materials for every target every frame.
function batch(scene: T.Object3D, geometry: T.BufferGeometry, capacity: number) {
  const mesh = new T.InstancedMesh(geometry, new T.MeshBasicMaterial(), capacity)
  mesh.frustumCulled = false
  mesh.count = 0
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
  const tint = new T.Color()
  function add(part: T.Object3D, color: T.Color, intensity: number) {
    if (mesh.count === capacity) {
      return
    }
    part.updateMatrix()
    mesh.setMatrixAt(mesh.count, part.matrix)
    mesh.setColorAt(mesh.count++, tint.copy(color).multiplyScalar(intensity))
  }
  function flush() {
    mesh.visible = mesh.count > 0
    if (mesh.visible) {
      for (const attribute of [mesh.instanceMatrix, mesh.instanceColor!]) {
        attribute.clearUpdateRanges()
        attribute.addUpdateRange(0, mesh.count * attribute.itemSize)
        attribute.needsUpdate = true
      }
    }
  }
  return { mesh, add, flush }
}

export function attackEffects(scene: T.Object3D) {
  const arcs = batch(scene, new T.CylinderGeometry(1, 1, 1, 5, 1, true), 4096)
  const particles = batch(scene, new T.IcosahedronGeometry(1, 1), 2048)
  const halos = batch(scene, new T.CylinderGeometry(1, 1, 1, 5, 1, true), 2048)
  halos.mesh.material.transparent = true
  halos.mesh.material.blending = T.AdditiveBlending
  halos.mesh.material.depthWrite = false
  halos.mesh.material.opacity = 0.15
  const flashes: T.Sprite[] = []
  let activeFlashes = 0
  function glint(p: T.Vector3, color: T.Color, size: number, opacity: number) {
    if (opacity <= 0 || size <= 0) {
      return
    }
    let sprite = flashes[activeFlashes++]
    if (!sprite) {
      sprite = new T.Sprite(
        new T.SpriteMaterial({
          map: spark,
          rotation: Math.random() * PI,
          transparent: true,
          blending: T.AdditiveBlending,
          depthWrite: false,
        }),
      )
      flashes.push(sprite)
      scene.add(sprite)
    }
    sprite.position.copy(p)
    sprite.scale.setScalar(size)
    sprite.material.color.copy(color)
    sprite.material.opacity = opacity
    sprite.visible = true
  }
  const strikes: Strike[] = []
  const part = new T.Object3D()
  const prev = new T.Vector3(),
    next = new T.Vector3(),
    direction = new T.Vector3()
  const point = new T.Vector3(),
    first = new T.Vector3(),
    other = new T.Vector3()
  const path = new T.CatmullRomCurve3(Array.from({ length: 13 }, () => new T.Vector3()))
  let run: Game | undefined

  function bolt(a: T.Vector3, b: T.Vector3, color: T.Color, age: number, power: number, strand: number) {
    const length = a.distanceTo(b)
    if (length < 0.01 || power < 0.01) {
      return
    }
    const width = (strand ? 0.012 : 0.024) * Math.sqrt(power)
    const amplitude = Math.min(0.16, length * 0.064) * (strand ? 1.35 : 1)
    const bearing = Math.atan2(b.z - a.z, b.x - a.x)
    for (let j = 0; j <= 12; j++) {
      const u = j / 12
      const envelope = amplitude * sin(u * PI)
      const side = envelope * cos(strand * 2 + 2.8 * j + age * 14)
      const p = path.points[j].lerpVectors(a, b, u)
      p.x -= sin(bearing) * side
      p.z += cos(bearing) * side
      p.y += envelope * (0.56 + 0.64 * sin(17.3 * j + strand * 2 + 23 * age) + 0.4 * sin(5 * j + 8 * age))
    }
    prev.copy(a)
    for (let j = 1; j <= 24; j++) {
      path.getPoint(j / 24, next)
      direction.subVectors(next, prev)
      part.position.lerpVectors(prev, next, 0.5)
      const radius = width * (1.18 - (0.84 * j) / 24)
      part.scale.set(radius, direction.length() + radius, radius)
      part.quaternion.setFromUnitVectors(up, direction.normalize())
      arcs.add(part, color, power * (strand ? 1.95 : 3.8))
      if (!strand) {
        part.scale.x = part.scale.z = radius * 4
        halos.add(part, color, power)
      }
      prev.copy(next)
    }
  }

  function mote(p: T.Vector3, radius: number, color: T.Color, gain: number) {
    part.position.copy(p)
    part.scale.setScalar(radius)
    particles.add(part, color, gain)
  }

  function scatter(center: T.Vector3, t: number, spore: boolean) {
    if (t <= 0 || t >= 1) {
      return
    }
    const count = spore ? 112 : 12
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996,
        size = 0.5 + 0.5 * sin(i * 34.37)
      const u = Math.min(1, t / (0.63 + 0.37 * size))
      const extent = (1 - (1 - u) ** 3.7) * (0.66 + 0.34 * cos(8.203 * i))
      const h = 1 - (2 * (i + 0.5)) / count
      const d = extent * (spore ? sporeRadius : 0.56)
      const r = d * Math.sqrt(1 - h * h)
      point.copy(center)
      point.x += cos(a) * r
      point.z += sin(a) * r
      point.y = Math.max(0.1, point.y + h * extent * (spore ? 0.97 : 0.42) + u * (0.29 + 0.37 * size))
      const radius =
        (spore ? 0.033 : 0.024) * (0.6 + 0.5 * size) * smooth(u, 0, 0.1) * (1 - smooth(u, 0.29, 1))
      if (radius > 0.003) {
        mote(point, radius, spore ? (i % 4 ? lime : cream) : gold, 1.08 + 1.29 * size)
      }
    }
  }

  function flight(strike: Strike, u: number) {
    point.lerpVectors(strike.origin, strike.target, u)
    point.y += 2.6 * u * (1 - u)
    return point
  }

  function spore(strike: Strike, age: number) {
    const { shot, motion, tips, origin } = strike
    const launch = 0.14
    const travel = shot.duration - launch
    const u = Math.max(0, (age - launch) / travel)
    if (motion && age <= launch) {
      motion.tip(tips[0], origin).lerp(motion.tip(tips[1], other), 0.5)
    }
    if (u < 1) {
      first.copy(flight(strike, u))
      first.y -= 0.09 * (1 - smooth(age, 0.09, launch))
      const radius = 0.165 * smooth(age, 0.055, 0.135)
      part.position.copy(first)
      part.rotation.set(0, age * 5, -u * 2.46)
      part.scale.set(radius, radius * 1.2, radius)
      particles.add(part, lime, 1.55)
      glint(first, lime, 9 * radius, 0.72)
      for (let j = 0; j < 20; j++) {
        const y = 1 - (2 * (j + 0.5)) / 20
        const d = Math.sqrt(1 - y * y) * radius,
          a = j * 2.39996 + age * 5
        point.set(cos(a) * d, y * radius, sin(a) * d).add(first)
        mote(point, radius * 0.16, j % 3 ? lime : cream, j % 3 ? 0.67 : 2.3)
      }
    } else {
      scatter(strike.target, (age - shot.duration) / 0.64, true)
    }
    for (let j = 1; j <= 16; j++) {
      const v = u - j * 0.028
      if (v > 0 && v < 1) {
        const pos = flight(strike, v)
        pos.y += 0.006 * j * sin(j * 2.4)
        pos.z += 0.006 * j * cos(j * 2.4)
        mote(pos, 0.042 * (1 - j / 17), j % 4 ? lime : cream, 1.7)
      }
    }
  }

  function follow(out: T.Vector3, enemy?: Swimmer) {
    if (enemy) {
      const root = enemy.root
      out.copy(root.position)
      out.y += root.children[0].position.y * root.scale.y
    }
  }

  function discharge(strike: Strike, age: number, swimmers: Map<number, Swimmer>) {
    const { shot, motion, origin, target, tips, hop } = strike
    const tide = shot.kind === 'anemone'
    const onset = tide ? 0.108 : 0.052 + hop * 0.038
    const u = (age - onset) / shot.duration
    const power = smooth(u, 0, 0.28) * (1 - smooth(u, 0.44, 1))
    follow(target, swimmers.get(shot.toId))
    if (!shot.fromTower) {
      follow(origin, swimmers.get(shot.fromId))
    }
    if (power > 0) {
      glint(target, tide ? pink : cream, 1.65 - u * 0.95, power * 0.83)
      for (let i = 0; i < (motion ? tips.length : 1); i++) {
        const start = motion ? motion.tip(tips[i], first) : origin
        bolt(start, target, tide ? pink : gold, age, power, i)
      }
    }
    if (!tide) {
      scatter(target, (age - onset - 0.055) / 0.27, false)
    }
  }

  return (game: Game, time: number, plants: Map<number, Plant>, swimmers: Map<number, Swimmer>) => {
    if (game !== run) {
      strikes.length = 0
      run = game
    }
    let hop = 0
    for (const shot of game.fired) {
      const start = time - shot.age
      const motion = shot.fromTower ? plants.get(shot.fromId)?.motion : undefined
      const tips = motion?.fire(start, shot.to) ?? []
      hop = shot.fromTower ? 0 : hop + 1
      strikes.push({
        shot,
        start,
        motion,
        tips,
        hop,
        origin: new T.Vector3(shot.from.x, shot.fromTower ? 1.5 : 0.67, shot.from.z),
        target: new T.Vector3(shot.to.x, 0.67, shot.to.z),
      })
    }
    game.fired.length = 0
    for (const plant of plants.values()) plant.motion.update(time)

    activeFlashes = 0
    arcs.mesh.count = particles.mesh.count = halos.mesh.count = 0
    let active = 0
    for (const strike of strikes) {
      const age = time - strike.start
      const { shot } = strike
      if (age > shot.duration + (shot.kind === 'spore' ? 0.64 : 0.29)) continue
      // Beams need their original emitter. A launched seed survives a sale,
      // upgrade or destruction and still lands at the simulation's fixed point.
      if (shot.fromTower && (!strike.motion || strike.motion !== plants.get(shot.fromId)?.motion)) {
        if (shot.kind !== 'spore') continue
        strike.motion = undefined
      }
      strikes[active++] = strike
      if (shot.kind === 'spore') {
        spore(strike, age)
      } else {
        discharge(strike, age, swimmers)
      }
    }
    strikes.length = active
    for (let i = activeFlashes; i < flashes.length; i++) {
      flashes[i].visible = false
    }
    halos.flush()
    arcs.flush()
    particles.flush()
  }
}
