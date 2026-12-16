import { rooted } from './species.ts'
import { crossingDuration } from './rooted.ts'
import { rootedEffects } from './rootedEffects.ts'
import { openerEffects } from './openerEffects.ts'
import * as T from 'three'
import { burnRadius, burstRadius, relayLifetime, sporeRadius, sporeStrength, type Enemy, type Game, type Shot } from './game.ts'
import type { turretMotion } from './turretMotion.ts'
import { attackWake } from './attackWake.ts'
import { contactAge, dischargeStart, needleContact } from './impactTiming.ts'

type Motion = ReturnType<typeof turretMotion>
type TurretActor = { motion: Motion }
type Swimmer = { root: T.Group; height: number }
type Strike = {
  shot: Shot
  start: number
  motion?: Motion
  tips: number[]
  origin: T.Vector3
  target: T.Vector3
  hop: number
  contact: number
  releasedAt?: number
}

const { sin, cos, PI } = Math
const smooth = T.MathUtils.smoothstep
const up = new T.Vector3(0, 1, 0)
const pink = new T.Color(0xff62de)
const gold = new T.Color(0xff9432)
const lime = new T.Color(0xadff33)
const cream = new T.Color(0xffed91)
const electric = new T.Color(0x9af9ff)
const ripple = new T.Color(0x52d5f0)
const sides = [-1, 1] as const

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
  // A rapid volley can contain hundreds of sub-pixel drops. Reserve the
  // smoother particle geometry for larger effects like the Spore seed.
  const drops = batch(scene, new T.IcosahedronGeometry(1), 2048)
  const flashes = batch(scene, new T.PlaneGeometry(), 512)
  Object.assign(flashes.mesh.material, {
    map: spark, transparent: true, blending: T.AdditiveBlending, depthWrite: false,
  })
  // Apply the sprite's size and rotation in camera space. Only its center
  // travels with the reef, so a single draw covers all camera-facing glints.
  flashes.mesh.material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
      vec4 mvPosition = modelViewMatrix * instanceMatrix[3];
      mvPosition.xy += (mat3(instanceMatrix) * position).xy;
      gl_Position = projectionMatrix * mvPosition;
    `)
  }

  function glint(p: T.Vector3, color: T.Color, size: number, opacity: number) {
    if (opacity <= 0 || size <= 0) {
      return
    }
    part.position.copy(p)
    part.scale.setScalar(size)
    part.rotation.set(0, 0, flashes.mesh.count * 2.39996)
    flashes.add(part, color, opacity)
  }
  const strikes: Strike[] = []
  const closingMarks: { start: number; x: number; y: number; z: number; use?: 1 | 2 }[] = []
  const food: { start: number; origin: T.Vector3; clam: number; empowered: boolean }[] = []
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

  function segment(a: T.Vector3, b: T.Vector3, color: T.Color, width: number) {
    direction.subVectors(b, a)
    part.position.lerpVectors(a, b, 0.5)
    part.scale.set(width, direction.length() + width, width)
    part.quaternion.setFromUnitVectors(up, direction.normalize())
    arcs.add(part, color, 1.6)
    part.scale.x = part.scale.z = 3 * width
    halos.add(part, color, 0.8)
  }

  const recruits = rootedEffects(wake, segment, mote)
  const openers = openerEffects(wake, segment, (p, radius, color, gain) => {
    part.position.copy(p)
    part.scale.setScalar(radius)
    drops.add(part, color, gain)
  })

  function projectile(strike: Strike, age: number, swimmers: Map<number, Swimmer>) {
    const { shot, origin, target, motion, tips } = strike
    const u = age / shot.duration
    const drum = shot.kind === 'drum'
    // Freeze the launch point after release, even if the next paddle has
    // already turned toward another swimmer or the plume is in recoil.
    if (motion && strike.releasedAt === undefined) {
      motion.tip(tips[0], origin)
      strike.releasedAt = age
    }
    follow(target, swimmers.get(shot.toId))
    if (u <= 0 || u >= 1) {
      return
    }
    if (drum) {
      openers.spray(origin, target, u, !!shot.charged)
      if (shot.spark) {
        glint(target, cream, 0.85, Math.sin(Math.PI * u))
      }
    } else {
      openers.needle(origin, target, u, !!shot.charged)
      if (shot.charged && u > needleContact) {
        glint(target, electric, 1.8, (1 - u) * 2)
      }
    }
  }

  function organism(strike: Strike, age: number, swimmers: Map<number, Swimmer>, version: Game['combatVersion']) {
    const { shot, origin, target, motion } = strike
    const kind = shot.kind
    if (motion && (kind !== 'clam' || age <= 0.1)) {
      motion.tip(0, origin)
    }

    if (kind === 'sponge') {
      recruits.sunlight(shot, origin, age)
    } else if (kind === 'reed' || kind === 'veil') {
      const angle = shot.to.x === shot.from.x && shot.to.z === shot.from.z
        ? PI / 2 : Math.atan2(shot.to.z - shot.from.z, shot.to.x - shot.from.x)
      if (kind === 'reed') {
        recruits.crest(shot, origin, angle, age, version)
      } else {
        recruits.fan(shot, origin, age, angle, false)
        if (shot.charged) {
          recruits.fan(shot, origin, age, angle + PI, true)
        }
      }
    } else {
      const prey = swimmers.get(shot.toId)
      follow(target, prey)
      if (kind === 'clam') {
        recruits.cutting(shot, origin, target, age)
      } else if (kind === 'maw') {
        if (!prey && strike.releasedAt === undefined) {
          strike.releasedAt = Math.min(shot.duration, Math.max(0.2, age))
        }
        recruits.bite(origin, target, age, strike.releasedAt ?? shot.duration, !!shot.charged, !!motion)
      } else if (kind === 'orchid') {
        recruits.pull(origin, target, age / shot.duration, !!shot.charged)
      }
    }
  }

  // A bow wave parts at the swimmer's shoulders, rolls back and disperses
  // as it regains speed. Tide keeps its own pink slow cue.
  function crossing(enemy: Enemy, center: T.Vector3, left: number) {
    const u = 1 - left / crossingDuration
    const gain = smooth(u, 0, 0.13) * (1 - smooth(u, 0.42, 1))
    const dx = sin(enemy.heading), dz = cos(enemy.heading)
    const size = enemy.variant === 'large' ? 1.19 : 1
    for (const side of sides) {
      wake.begin()
      for (let i = 0; i <= 12; i++) {
        const f = i / 12
        const ahead = (0.63 - 1.35 * f - u * u) * size
        const width = side * (0.43 + 0.52 * sin(2.17 * f) + 0.39 * u) * size
        const height = 0.24 + 0.4 * center.y + 0.29 * sin(f * PI)
        next.set(center.x + ahead * dx - width * dz, height, center.z + ahead * dz + width * dx)
        other.set(next.x + dz * width * 0.52, height - 0.12, next.z - dx * width * 0.52)
        const foam = sin(PI * f) * gain
        wake.edge(next, other, ripple, 0.45 * foam)
        if (i % 3 === 1) {
          next.y += 0.14 * u
          mote(next, 0.055 * foam, electric, 1.12)
        }
      }
    }
  }

  function status(enemy: Enemy, { root, height }: Swimmer, time: number, twins: boolean) {
    const center = root.position
    if (enemy.crossingLeft) {
      crossing(enemy, center, enemy.crossingLeft)
    }
    if (enemy.mark) {
      const y = center.y + height
      if (twins && !enemy.mark.spentOnce) {
        recruits.sun(center.x, y, center.z, time, 1)
      }
      recruits.sun(center.x, y, center.z, time, twins ? 2 : undefined)
    }
    if (enemy.poison) {
      const y = center.y + 0.92 * root.scale.y
      const size = 0.052 + 0.045 * smooth(enemy.poison.next, 0.32, 0.5)
      for (let i = 0; i < 12; i++) {
        const a = time * 3 + i * PI / 3
        point.set(center.x + 0.55 * cos(a), y - 0.34 + i * 0.075, center.z + 0.55 * sin(a))
        mote(point, size, lime, 1.4)
      }
    }
    if (enemy.control?.kind === 'clam') {
      const strength = smooth(enemy.control.left, 0, 0.18)
      recruits.pin(center, height, strength, enemy.variant === 'large')
    }
  }

  function discharge(strike: Strike, age: number, swimmers: Map<number, Swimmer>, relay: Game['relay']) {
    const { shot, motion, origin, target, tips, hop } = strike
    const tide = shot.kind === 'anemone'
    const onset = dischargeStart(shot, hop)
    const u = (age - onset) / shot.duration
    const power = smooth(u, 0, 0.28) * (1 - smooth(u, 0.44, 1))
    follow(target, swimmers.get(shot.toId))
    if (!shot.fromTower && !shot.remote) {
      follow(origin, swimmers.get(shot.fromId))
    }
    if (power > 0) {
      const surge = shot.charged || shot.spark
      const color = tide ? pink : shot.spark ? electric : gold
      const strength = power * (surge ? 1.6 : 1) / (1 + hop * 0.55)
      glint(target, tide ? pink : surge ? electric : cream, (surge ? 2.6 : 1.65) - u * 0.95, power * 0.83)
      // Borrowed Tide radiates from its remote patch, never across the entire board.
      const emitter = shot.remote ? undefined : motion
      if (emitter && !tide && shot.charged) {
        // Gather the current from three live buds into one discharge.
        emitter.tip(tips[0], origin)
        other.lerpVectors(origin, target, 0.36)
        for (let i = 0; i < tips.length; i++) {
          bolt(emitter.tip(tips[i], first), other, color, age, strength, i + 1)
        }
        bolt(other, target, color, age, strength, 0)
      } else {
        for (let i = 0; i < (emitter ? tips.length : 1); i++) {
          const start = emitter ? emitter.tip(tips[i], first) : origin
          bolt(start, target, color, age, strength, i)
        }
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

  const lit = new Map<number, number>()
  const pulses = new Map<number, { source: number; start: number }>()

  function cues(
    game: Game,
    time: number,
    turrets: Map<number, TurretActor>,
    swimmers: Map<number, Swimmer>,
    relay: Game['relay'],
  ) {
    // A single travelling spark per receiving Coral at each quarter charge.
    // Follow the actual moving branches without adding a light or a draw call.
    for (const [receiver, source] of game.batteryPulses) {
      pulses.set(receiver.id, { source: source.id, start: time })
    }
    game.batteryPulses.clear()
    for (const [id, pulse] of pulses) {
      const u = (time - pulse.start) / 0.32
      const from = turrets.get(pulse.source)
      const to = turrets.get(id)
      if (u < 0 || u >= 1 || !from || !to || game.phase !== 'wave') {
        pulses.delete(id)
        continue
      }
      from.motion.tip(0, first)
      to.motion.tip(0, other)
      for (let j = 0; j < 4; j++) {
        const f = u - j * 0.055
        if (f <= 0) {
          break
        }
        point.lerpVectors(first, other, f)
        point.y += 0.48 * sin(PI * f)
        const fade = sin(PI * u) * (1 - j / 4)
        mote(point, 0.085 * fade, j ? gold : cream, 1.7)
      }
    }

    // Use the existing water and ember batches. Keep the edge fixed at
    // the damage radius as the heat lifts away from the seabed.
    for (const burn of game.burns) {
      const left = burn.next - game.waveSeconds + (burn.ticks - 1) * 0.5
      const fade = smooth(left, 0, 0.3) * smooth(2 - left, 0, 0.18)
      wake.begin()
      for (let j = 0; j <= 32; j++) {
        const angle = j * PI / 16
        const x = cos(angle) * burnRadius
        const z = sin(angle) * burnRadius
        first.set(burn.x + x, 0.12, burn.z + z)
        other.set(burn.x, 0.11, burn.z)
        wake.edge(first, other, gold, 0.32 * fade, 0.055 * fade)
        if (j % 2) {
          const rise = (time + j * 0.618) % 1
          point.set(burn.x + x * (1 - 0.35 * rise), 0.15 + rise * 0.52, burn.z + z * (1 - 0.35 * rise))
          mote(point, 0.052 * fade * sin(PI * rise), gold, 1.45)
        }
      }
    }
    const twins = game.colony?.mutations.includes('twinSuns') ?? false
    const feast = game.colony?.mutations.includes('pearlFeast') ?? false
    for (const turret of game.turrets) {
      const motion = turrets.get(turret.id)?.motion
      if (!motion) {
        continue
      }
      if (game.mutationCues.has(turret.id) && !lit.has(turret.id)) {
        lit.set(turret.id, time)
      }
      const start = lit.get(turret.id)
      if (start !== undefined) {
        const age = (time - start) / 0.65
        if (age >= 1 || age < 0) {
          lit.delete(turret.id)
        } else {
          const color = turret.kind === 'veil' || turret.kind === 'spore' ? lime :
            turret.kind === 'orchid' || turret.kind === 'anemone' ? pink :
              turret.kind === 'urchin' || turret.kind === 'reed' ? electric : cream
          motion.tip(0, point)
          point.y += 0.4 * age
          mote(point, 0.09 * sin(PI * age), color, 1.5)
          glint(point, color, 0.74, 0.45 * sin(PI * age))
        }
      }
      if (turret.trap) {
        const trap = turret.trap
        const color = trap.damage ? lime : ripple
        const fade = Math.min(1, Math.max(0, trap.until - game.waveSeconds))
        point.set(trap.x, 0.2, trap.z)
        mote(point, 0.085 * fade, color, 1.8)
        for (let i = 0; i < 6; i++) {
          const angle = i * PI / 3 + time
          point.set(trap.x + 1.5 * cos(angle), 0.13, trap.z + 1.5 * sin(angle))
          mote(point, 0.033 * fade, color, 1.25)
        }
      }
      const clam = turret.kind === 'clam' && game.combatVersion >= 2
      const wait = clam ? game.cuttingWait(turret) : 0
      motion.update(time, wait, game, turret)
      if (turret.battery) {
        motion.tip(0, point)
        mote(point, 0.045 + 0.085 * turret.battery, cream, 1.65)
      }
      if (clam && wait <= 1e-9 && !game.disabled(turret)) {
        recruits.ready(motion.tip(0, point), feast && !!turret.food)
      }
      if (turret.charge) {
        const color = turret.kind === 'urchin' ? electric : cream
        for (let i = 0; i < Math.min(turret.charge, motion.chargeTips.length); i++) {
          motion.tip(motion.chargeTips[i], point)
          mote(point, 0.104, color, 2)
          glint(point, color, 1.1, 0.78)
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
      if (swimmer && (enemy.control || enemy.mark || enemy.poison || enemy.crossingLeft)) {
        status(enemy, swimmer, time, twins)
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
      contact: contactAge(shot, hop),
      origin,
      target: new T.Vector3(shot.to.x, 0.67, shot.to.z),
    })
  }

  return (game: Game, time: number, turrets: Map<number, TurretActor>, swimmers: Map<number, Swimmer>) => {
    if (game !== previousGame) {
      strikes.length = 0
      closingMarks.length = 0
      food.length = 0
      lit.clear()
      pulses.clear()
      previousGame = game
      // Restored projectiles already have a simulation age, but no new launch event.
      for (const shot of game.shots) {
        if (shot.kind !== 'coral' && shot.kind !== 'anemone' && !game.fired.includes(shot)) {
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

    flashes.mesh.count = drops.mesh.count = 0
    arcs.mesh.count = particles.mesh.count = halos.mesh.count = 0
    const relay = game.relay
    cues(game, time, turrets, swimmers, relay)
    game.mutationCues.clear()

    for (const { x, z, clam, empowered } of game.feedings) {
      food.push({ start: time, origin: new T.Vector3(x, 0.78, z), clam, empowered })
    }
    game.feedings.length = 0
    let returning = 0
    for (const cutting of food) {
      const motion = turrets.get(cutting.clam)?.motion
      const u = (time - cutting.start) / 0.46
      if (motion && u < 1) {
        recruits.pearlArc(cutting.origin, motion.tip(0, point), u, cutting.empowered, true)
        food[returning++] = cutting
      }
    }
    food.length = returning

    // A spent mark folds in at the impact point. Unused marks expire quietly.
    for (const { victim, x, z, use } of game.spentMarks) {
      const actor = swimmers.get(victim)
      const y = actor ? actor.root.position.y + actor.height : 1
      closingMarks.push({ start: time, x, y, z, use })
    }
    game.spentMarks.length = 0
    let closing = 0
    for (const mark of closingMarks) {
      const progress = smooth(time - mark.start, 0, 0.4)
      if (progress < 1) {
        recruits.sun(mark.x, mark.y, mark.z, time, mark.use, progress)
        closingMarks[closing++] = mark
      }
    }
    closingMarks.length = closing

    let active = 0
    for (const strike of strikes) {
      let age = time - strike.start
      const { shot } = strike
      // At double speed a long frame can jump past the entire hit.
      // Sample contact at least once before dropping the effect.
      if (strike.contact && age >= strike.contact) {
        age = Math.min(age, strike.contact + 0.025)
        strike.contact = 0
      }
      if (shot.kind === 'drum' || shot.kind === 'urchin') {
        if (!shot.cancelled && age < shot.duration) {
          projectile(strike, age, swimmers)
          strikes[active++] = strike
        }
        continue
      }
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
    flashes.flush()
    drops.flush()
    halos.flush()
    arcs.flush()
    particles.flush()
    wake.flush()
  }
}
