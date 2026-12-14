import { rooted } from './species.ts'
import { crestHalfWidth, crestSpeed, fanHalfAngle, rootedAttacks } from './rooted.ts'
import * as T from 'three'
import { burstRadius, relayLifetime, sporeRadius, sporeStrength, type Enemy, type Game, type Shot } from './game.ts'
import type { turretMotion } from './turretMotion.ts'
import { attackWake } from './attackWake.ts'

type Motion = ReturnType<typeof turretMotion>
type TurretActor = { motion: Motion }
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
const sides = [-1, 1] as const
const pink = new T.Color(0xff62de)
const gold = new T.Color(0xff9432)
const lime = new T.Color(0xadff33)
const cream = new T.Color(0xffed91)
const electric = new T.Color(0x9af9ff)
const violet = new T.Color(0xba8bff)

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
  const wake = attackWake(scene)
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
  const closingMarks: { start: number; x: number; y: number; z: number }[] = []
  const part = new T.Object3D()
  const prev = new T.Vector3(),
    next = new T.Vector3(),
    direction = new T.Vector3()
  const point = new T.Vector3(),
    first = new T.Vector3(),
    other = new T.Vector3()
  const path = new T.CatmullRomCurve3(Array.from({ length: 13 }, () => new T.Vector3()))
  let previousGame: Game | undefined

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

  function scatter(center: T.Vector3, t: number, spread = 0, falloff = false) {
    if (t <= 0 || t >= 1) {
      return
    }
    const spore = spread > 0
    const count = spore ? 112 : 12
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996,
        size = 0.5 + 0.5 * sin(i * 34.37)
      const u = Math.min(1, t / (0.63 + 0.37 * size))
      const extent = (1 - (1 - u) ** 3.7) * (0.66 + 0.34 * cos(8.203 * i))
      const h = 1 - (2 * (i + 0.5)) / count
      const d = extent * (spore ? spread : 0.56)
      const r = d * Math.sqrt(1 - h * h)
      point.copy(center)
      point.x += cos(a) * r
      point.z += sin(a) * r
      point.y = Math.max(0.1, point.y + h * extent * (spore ? 0.97 : 0.42) + u * (0.29 + 0.37 * size))
      const radius =
        (spore ? 0.033 : 0.024) * (0.6 + 0.5 * size) * smooth(u, 0, 0.1) * (1 - smooth(u, 0.29, 1))
      if (radius > 0.003) {
        const strength = falloff ? sporeStrength(r, spread) : 1
        mote(point, radius, spore ? (i % 4 ? lime : cream) : gold, (1.08 + 1.29 * size) * strength)
      }
    }
  }

  function flight(strike: Strike, u: number) {
    point.lerpVectors(strike.origin, strike.target, u)
    point.y += 2.6 * u * (1 - u)
    return point
  }

  function spore(strike: Strike, age: number, falloff: boolean) {
    const { shot, motion, tips, origin } = strike
    if (shot.burst) {
      scatter(strike.target, age / 0.48, shot.radius ?? burstRadius)
      glint(strike.target, lime, 2.4, 1 - age / 0.22)
      return
    }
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
      scatter(strike.target, (age - shot.duration) / 0.64, shot.radius ?? sporeRadius, falloff)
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

  // Match the visible wavefront to the simulated reach and launch times.
  const mint = new T.Color(0x64ffcd)
  const rose = new T.Color(0xff79be)
  const scarlet = new T.Color(0xff602a)
  function segment(a: T.Vector3, b: T.Vector3, color: T.Color, width: number) {
    direction.subVectors(b, a)
    part.position.lerpVectors(a, b, 0.5)
    part.scale.set(width, direction.length() + width, width)
    part.quaternion.setFromUnitVectors(up, direction.normalize())
    arcs.add(part, color, 1.6)
    part.scale.x = part.scale.z = 3 * width
    halos.add(part, color, 0.8)
  }

  // The Veil unfurls with the same bearing as the locked attack. A mirrored
  // sweep grows from the same crown and reaches the opposite bank on the same tick.
  function fan(strike: Strike, age: number, angle: number, rear: boolean) {
    const { shot, origin } = strike
    const u = smooth(age, 0.02, shot.duration)
    const fade = smooth(u, 0, 0.35) * (1 - smooth(age, shot.duration, shot.duration + 0.43))
    if (fade <= 0) {
      return
    }
    const radius = shot.radius! * u
    const x = T.MathUtils.lerp(origin.x, shot.from.x, u)
    const z = T.MathUtils.lerp(origin.z, shot.from.z, u)
    const y = T.MathUtils.lerp(origin.y, 0.74, u)
    const recede = smooth(age, shot.duration, shot.duration + 0.45)
    const base = radius * (0.08 + recede * 0.64)
    const color = rear ? violet : mint
    wake.begin()
    for (let i = 0; i <= 36; i++) {
      const f = i / 36
      const a = angle + (2 * f - 1) * fanHalfAngle
      const dx = cos(a), dz = sin(a)
      const rib = (1 - cos(f * 12 * PI)) / 2
      const length = radius * (0.94 + 0.06 * rib)
      const lift = 0.18 * sin(f * PI) + rib * 0.18 + recede * 0.36
      next.set(x + dx * length, y + lift, z + dz * length)
      point.set(x + dx * base, y + 0.41 + 0.13 * rib, z + dz * base)
      wake.edge(next, point, color, (0.68 - 0.39 * rib) * fade)
      if (i % 3 === 0) {
        mote(next, (i % 6 === 0 ? 0.045 : 0.077) * fade, lime, 1.65)
      }
      if (i % 6 === 0) {
        point.lerp(next, 0.58)
        mote(point, 0.05 * fade, rear ? cream : mint, 1.3)
      }
    }
  }

  function sunlight(strike: Strike, age: number) {
    const { shot, origin } = strike
    const u = smooth(age, 0.02, shot.duration)
    const fade = smooth(u, 0, 0.26) * (1 - smooth(age, shot.duration, shot.duration + 0.35))
    if (fade <= 0) {
      return
    }
    const radius = shot.radius! * u
    const x = T.MathUtils.lerp(origin.x, shot.from.x, u)
    const z = T.MathUtils.lerp(origin.z, shot.from.z, u)
    const y = T.MathUtils.lerp(origin.y, 0.55, u)
    wake.begin()
    for (let i = 0; i <= 60; i++) {
      const a = 2 * PI * i / 60
      const ray = 0.5 + 0.5 * cos(a * 10)
      const dx = cos(a), dz = sin(a)
      const inner = radius * (0.87 - 0.33 * ray)
      next.set(x + radius * dx, y + 0.16 * ray + 0.3 * (1 - fade), z + radius * dz)
      point.set(x + inner * dx, y - 0.12, z + inner * dz)
      wake.edge(next, point, gold, (0.19 + ray * 0.12) * fade)
      if (i % 2 === 0 && i < 60) {
        mote(next, (0.034 + 0.024 * ray) * fade, cream, 1.45)
      }
    }
  }

  function organism(strike: Strike, age: number, swimmers: Map<number, Swimmer>, version: Game['combatVersion']) {
    const { shot, origin, target } = strike
    const kind = shot.kind
    const angle = shot.to.x === shot.from.x && shot.to.z === shot.from.z
      ? PI / 2 : Math.atan2(shot.to.z - shot.from.z, shot.to.x - shot.from.x)
    const dx = cos(angle), dz = sin(angle)
    if (strike.motion && (kind !== 'clam' || age <= 0.1)) {
      strike.motion.tip(0, origin)
    }
    if (kind === 'reed') {
      const front = (age - rootedAttacks.reed.duration) * crestSpeed
      if (front < 0 || front > shot.radius!) {
        return
      }
      const y = T.MathUtils.lerp(origin.y, 0.78, smooth(front, 0, 2))
      const halfWidth = crestHalfWidth(version)
      const strength = shot.charged ? Math.min(4, shot.contacts!.length) : 0
      for (let i = 0; i <= 12; i++) {
        const u = (i - 6) / 6
        const r = u * halfWidth
        const d = front - 0.224 * u * u
        next.set(shot.from.x + dx * d - dz * r, y + 0.17 * cos(0.8 * u * PI), shot.from.z + dz * d + dx * r)
        if (i) {
          segment(prev, next, electric, 0.047 + 0.007 * strength)
        }
        prev.copy(next)
        point.set(next.x - dx * 0.52, next.y - 0.07, next.z - dz * 0.52)
        mote(point, 0.026 + 0.004 * strength, strength ? cream : mint, 1.5)
      }
    } else if (kind === 'sponge') {
      sunlight(strike, age)
    } else if (kind === 'veil') {
      fan(strike, age, angle, false)
      if (shot.charged) {
        fan(strike, age, angle + PI, true)
      }
    } else if (kind === 'clam' && age >= 0.1 && age <= shot.duration) {
      follow(target, swimmers.get(shot.toId))
      const u = (age - 0.1) / (shot.duration - 0.1)
      point.lerpVectors(origin, target, u)
      point.y += 1.3 * sin(PI * u)
      for (const side of sides) {
        next.set(point.x + dx * 0.26 - dz * side * 0.16, point.y + 0.09, point.z + dz * 0.26 + dx * side * 0.16)
        segment(point, next, mint, 0.066)
      }
      glint(point, shot.charged ? cream : mint, shot.charged ? 1.7 : 1.4, 0.7)
    } else if (kind === 'maw') {
      // A pair of hooked combs closes around the bite point, then folds back.
      const prey = swimmers.get(shot.toId)
      const release = prey ? shot.duration : 0.2
      const extend = smooth(age, 0, 0.09) * (1 - smooth(age, release, release + 0.18))
      if (!strike.motion || !extend) {
        return
      }
      follow(target, prey)
      const spread = 0.32 + 0.42 * (1 - smooth(age, 0.08, 0.18))
      for (const side of sides) {
        prev.copy(origin)
        for (let i = 1; i <= 9; i++) {
          const t = i / 9
          const width = side * extend * spread * sin(t * PI * 0.95)
          next.lerpVectors(origin, target, extend * t)
          next.x -= dz * width
          next.z += dx * width
          next.y += 0.25 * extend * sin(PI * t)
          const tip = i === 9 || (shot.charged && i > 5)
          segment(prev, next, tip ? cream : scarlet, (0.065 - 0.035 * t) * extend)
          prev.copy(next)
        }
      }
    } else if (kind === 'orchid') {
      const u = age / shot.duration
      if (u >= 1) {
        return
      }
      follow(target, swimmers.get(shot.toId))
      for (let i = 0; i < 15; i++) {
        const t = (u + i / 15) % 1
        point.lerpVectors(target, origin, t)
        point.y += 0.37 * sin(t * PI)
        point.z += 0.14 * sin(i * 2.4)
        const petal = shot.charged && i % 3 === 0
        mote(point, (petal ? 0.09 : 0.06) * (1 - u), petal ? cream : rose, 1.7)
      }
    }
  }

  function sunwell(x: number, y: number, z: number, time: number, closing = 0, rays = 5) {
    const size = 1 - closing
    const height = y - closing * 0.52
    for (let i = 0; i < rays; i++) {
      const a = time * 1.4 + i * 2 * PI / rays + closing * 0.96
      first.set(x + 0.53 * size * cos(a), height + 0.18, z + 0.53 * size * sin(a))
      other.set(x + 0.32 * size * cos(a + 0.2), height + 0.18 + 0.27 * size, z + 0.32 * size * sin(a + 0.2))
      segment(first, other, cream, 0.045 * size)
      mote(other, 0.066 * size, gold, 1.8)
    }
  }

  function status(enemy: Enemy, root: T.Group, time: number) {
    const center = root.position
    const y = center.y + 0.92 * root.scale.y
    if (enemy.mark) {
      sunwell(center.x, y, center.z, time, 0, enemy.mark.spentOnce ? 3 : 5)
    }
    if (enemy.poison) {
      const size = 0.052 + 0.045 * smooth(enemy.poison.next, 0.32, 0.5)
      for (let i = 0; i < 12; i++) {
        const a = time * 3 + i * PI / 3
        point.set(center.x + 0.55 * cos(a), y - 0.34 + i * 0.075, center.z + 0.55 * sin(a))
        mote(point, size, lime, 1.4)
      }
    }
    if (enemy.control && enemy.control.kind !== 'orchid') {
      const strength = smooth(enemy.control.left, 0, 0.18)
      const color = enemy.control.kind === 'maw' ? scarlet : mint
      for (let i = 0; i < 6; i++) {
        const a = i * PI / 3
        first.set(center.x + 0.33 * cos(a), 0.12, center.z + 0.33 * sin(a))
        other.set(center.x + 0.67 * cos(a), y * strength, center.z + 0.67 * sin(a))
        segment(first, other, color, 0.052)
        for (const side of sides) {
          point.set(center.x + 0.41 * cos(a + side * 0.44), (y + 0.35) * strength, center.z + 0.41 * sin(a + side * 0.44))
          segment(other, point, color, 0.034)
        }
      }
    }
  }

  function discharge(strike: Strike, age: number, swimmers: Map<number, Swimmer>, relay: Game['relay']) {
    const { shot, motion, origin, target, tips, hop } = strike
    const tide = shot.kind === 'anemone'
    const onset = tide ? 0.108 : 0.052 + hop * 0.038
    const u = (age - onset) / shot.duration
    const power = smooth(u, 0, 0.28) * (1 - smooth(u, 0.44, 1))
    follow(target, swimmers.get(shot.toId))
    if (!shot.fromTower && !shot.remote) {
      follow(origin, swimmers.get(shot.fromId))
    }
    if (power > 0) {
      const surge = shot.charged || shot.spark
      const color = tide ? pink : surge ? electric : gold
      const strength = power * (surge ? 3.2 : 1) / (1 + hop * 0.55)
      glint(target, tide ? pink : surge ? electric : cream, (surge ? 2.6 : 1.65) - u * 0.95, power * 0.83)
      // Borrowed Tide radiates from its remote patch, never across the entire board.
      const emitter = shot.remote ? undefined : motion
      for (let i = 0; i < (emitter ? tips.length : 1); i++) {
        const start = emitter ? emitter.tip(tips[i], first) : origin
        bolt(start, target, color, age, strength, i)
      }
      // The receiver can spend its spark in the very same simulation step.
      if (shot.charged && shot.fromTower && relay && relay.sender.id === shot.fromId) {
        other.set(relay.receiver.x, 2.15, relay.receiver.z)
        bolt(origin, other, electric, age, power, 0)
      }
    }
    if (!tide) {
      scatter(target, (age - onset - 0.055) / 0.27)
    }
  }

  function cues(
    game: Game,
    time: number,
    turrets: Map<number, TurretActor>,
    swimmers: Map<number, Swimmer>,
    relay: Game['relay'],
  ) {
    for (const turret of game.turrets) {
      if (!turret.charge) {
        continue
      }
      const motion = turrets.get(turret.id)?.motion
      if (motion) {
        for (let i = 0; i < Math.min(turret.charge, motion.chargeTips.length); i++) {
          motion.tip(motion.chargeTips[i], point)
          mote(point, 0.104, cream, 2)
          glint(point, cream, 1.1, 0.78)
        }
      }
    }
    if (relay && (game.phase === 'build' || relay.seconds > 0)) {
      const { sender, receiver, seconds } = relay
      first.set(sender.x, 2.15, sender.z)
      other.set(receiver.x, 2.15, receiver.z)
      const build = game.phase === 'build'
      point.lerpVectors(first, other, build ? time % 1 : 1)
      const size = build ? 0.16 : 0.08 + 0.1 * (seconds / relayLifetime)
      mote(point, size, electric, 1.7)
      glint(point, electric, 10 * size, 0.9)
    }
    for (const enemy of game.enemies) {
      const swimmer = swimmers.get(enemy.id)
      if (swimmer && (enemy.control || enemy.mark || enemy.poison)) {
        status(enemy, swimmer.root, time)
      }
      if (enemy.shelteredBy) {
        const guard = swimmers.get(enemy.shelteredBy)
        if (guard && swimmer) {
          const y = swimmer.root.position.y + 1.5
          for (let i = 0; i <= 8; i++) {
            const a = PI * i / 8
            next.set(enemy.x + 0.54 * cos(a), y + 0.24 * sin(a), enemy.z - 0.22 * sin(a))
            if (i) segment(prev, next, electric, 0.027)
            prev.copy(next)
          }
          first.copy(guard.root.position)
          first.y += 1.38
          other.set(enemy.x, y, enemy.z)
          point.lerpVectors(other, first, (time * 0.76 + enemy.id * 0.19) % 1)
          mote(point, 0.057, electric, 1.5)
        }
      }
      if (enemy.bud) {
        point.set(enemy.x, 0.7, enemy.z)
        follow(point, swimmers.get(enemy.id))
        point.y += 0.6
        mote(point, 0.19, lime, 1.5)
        glint(point, lime, 1.35, 0.9)
      }
    }
  }

  function launch(shot: Shot, time: number, turrets: Map<number, TurretActor>, hop: number) {
    const start = time - shot.age
    const motion = shot.fromTower ? turrets.get(shot.fromId)?.motion : undefined
    const tips = motion?.fire(start, shot.to, shot.charged, shot.duration) ?? []
    const from = shot.remote ?? shot.from
    const origin = new T.Vector3(from.x, shot.fromTower && !shot.remote ? 1.5 : 0.67, from.z)
    if (motion && shot.kind === 'clam') {
      motion.tip(0, origin)
    }
    strikes.push({
      shot,
      start,
      motion,
      tips,
      hop,
      origin,
      target: new T.Vector3(shot.to.x, 0.67, shot.to.z),
    })
  }

  return (game: Game, time: number, turrets: Map<number, TurretActor>, swimmers: Map<number, Swimmer>) => {
    if (game !== previousGame) {
      strikes.length = 0
      closingMarks.length = 0
      previousGame = game
      // Restored projectiles already have a simulation age, but no new launch event.
      for (const shot of game.shots) {
        if ((shot.kind === 'spore' || rooted(shot.kind)) && !game.fired.includes(shot)) {
          launch(shot, time, turrets, 0)
        }
      }
    }
    let hop = 0
    for (const shot of game.fired) {
      hop = shot.fromTower ? 0 : hop + 1
      launch(shot, time, turrets, hop)
    }
    game.fired.length = 0
    for (const turret of game.turrets) {
      const wait = turret.kind === 'clam' && game.combatVersion >= 2 ? game.cuttingWait(turret) : 0
      turrets.get(turret.id)?.motion.update(time, wait)
    }

    const previousFlashes = activeFlashes
    activeFlashes = 0
    arcs.mesh.count = particles.mesh.count = halos.mesh.count = 0
    const relay = game.relay
    cues(game, time, turrets, swimmers, relay)
    // A spent mark folds in at the impact point. Unused marks expire quietly.
    for (const { victim, x, z } of game.spentMarks) {
      const actor = swimmers.get(victim)?.root
      const y = actor ? actor.position.y + 0.92 * actor.scale.y : 1
      closingMarks.push({ start: time, x, y, z })
    }
    game.spentMarks.length = 0
    let closing = 0
    for (const mark of closingMarks) {
      const progress = smooth(time - mark.start, 0, 0.4)
      if (progress < 1) {
        sunwell(mark.x, mark.y, mark.z, time, progress)
        closingMarks[closing++] = mark
      }
    }
    closingMarks.length = closing

    let active = 0
    for (const strike of strikes) {
      const age = time - strike.start
      const { shot } = strike
      const linger = shot.kind === 'spore' ? 0.64 : shot.kind === 'veil' ? 0.43 : 0.35
      if (shot.cancelled || age > shot.duration + linger) {
        continue
      }
      // Beams need their original emitter. A launched seed survives a sale,
      // upgrade or destruction and still lands at the simulation's fixed point.
      if (shot.fromTower && (!strike.motion || strike.motion !== turrets.get(shot.fromId)?.motion)) {
        if (shot.kind !== 'spore' && !rooted(shot.kind)) continue
        strike.motion = undefined
      }
      strikes[active++] = strike
      if (shot.kind === 'spore') {
        spore(strike, age, game.combatVersion >= 2)
      } else if (rooted(shot.kind)) {
        organism(strike, age, swimmers, game.combatVersion)
      } else {
        discharge(strike, age, swimmers, relay)
      }
    }
    strikes.length = active
    for (let i = activeFlashes; i < previousFlashes; i++) {
      flashes[i].visible = false
    }
    halos.flush()
    arcs.flush()
    particles.flush()
    wake.flush()
  }
}
