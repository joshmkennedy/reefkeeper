import { isOpener } from './species.ts'
import { opener } from './openers/model.ts'
import { recruit } from './openers/recruits.ts'
import type { Stage as GrowthStage } from './openers/tissue.ts'
import * as THREE from 'three'
import type { Species, EnemyKind as Swimmer, Variant, Enemy } from './game.ts'

import {
  Surface,
  instance,
  variantScale,
  largeScales,
  largeSolid,
  seeded,
  solid,
  scales,
  type Ring,
  type Finish,
  type Living,
} from './marine.ts'
import { currentReef, type Reef } from './layout.ts'
import { enemyForm, type Stage } from './enemies/progression.ts'
import { createJelly } from './enemies/jelly.ts'
import { buildCrab, crabMotion } from './enemies/crab.ts'
import { heights, walkingRig } from './enemies/crabGait.ts'
import { buildDart, dartMotion } from './enemies/dart.ts'
import { buildRay, rayMotion } from './enemies/manta.ts'
import { createManta } from './manta.ts'
import { createEel } from './eel.ts'
import { createPuffer } from './puffer.ts'
export type { Living } from './marine.ts'

const { sin, cos } = Math

// Compressed fusiform body. Chromatophores run in narrow, offset bands
// along the lateral line, fading to pearl on the belly.
function dart() {
  const body = new Surface()
  const tail = new Surface()
  const random = seeded(292)
  const path: Ring[] = []
  const cobalt = 0x067aca
  const brass = 0xffb126
  const silver = 0xc7dacc
  const iris = 0xc18a45
  const charcoal = 0x101a21
  for (let i = 0; i <= 34; i++) {
    const t = i / 34
    const z = -0.46 + 1.02 * t
    const k = Math.max(0, sin(Math.PI * t)) ** 0.72 * (0.48 + 0.79 * t)
    const width = 0.142 * k + 0.032 * (1 - t)
    const depth = 0.238 * k + 0.047 * (1 - t)
    path.push([[0, 0.027 * sin(4 * t), z], width, cobalt, 0.128, depth])
  }
  body.sweep(path, 36, (p, c, theta, row) => {
    const latitude = sin(theta)
    const bar = latitude + 0.055 * sin(p.z * 7)
    const spine = latitude > 0.65
    if (latitude < -0.29) {
      c.setHex(silver)
    } else if (Math.abs(bar - 0.15) < 0.16) {
      c.setHex(0xf1b649)
    } else if (bar < 0) {
      c.setHex(0x1affea)
    } else if (spine) {
      c.setHex(0x205d76)
    } else {
      c.setHex(0x3ea2b0)
    }

    if (row < 4) {
      c.lerp(new THREE.Color(brass), 1 - row * 0.24)
    }
    if (row > 26) {
      c.lerp(new THREE.Color(0x619b9a), 0.56)
    }
    const scale = cos(row * Math.PI + theta * 18)
    c.multiplyScalar(0.77 + 0.14 * scale + 0.41 * random())
    p.x *= 1 + scale * 0.011
    p.y += 0.002 * scale
  })

  for (const sign of [-1, 1]) {
    body.oval([sign * 0.096, 0.047, 0.386], [0.018, 0.04, 0.039], iris, 0.16, 12)
    body.oval([sign * 0.106, 0.048, 0.392], [0.015, 0.029, 0.028], charcoal, 0.01, 10)

    // Gill cover and tapering pectoral fins.
    body.sweep(
      [
        [[0.086 * sign, 0.148, 0.235], 0.009, 0x406e77],
        [[0.132 * sign, 0.064, 0.205], 0.012, 0x215059],
        [[0.141 * sign, -0.057, 0.211], 0.011, 0x1a586e],
        [[0.1 * sign, -0.153, 0.24], 0.004, 0x99beb3],
      ],
      5,
    )
    body.sweep(
      [
        [[0.12 * sign, -0.008, 0.187], 0.013, 0x62877b, 0.1, 0.054],
        [[0.19 * sign, -0.023, 0.101], 0.016, 0xb99a52, 0.12, 0.07],
        [[0.284 * sign, -0.039, -0.05], 0.01, 0xd7af54, 0.12, 0.042],
        [[0.327 * sign, -0.055, -0.176], 0, 0xf5cf87],
      ],
      7,
    )

    const crest = sign > 0 ? 1 : 0.73
    body.sweep(
      [
        [[0, sign * 0.16, 0.227], 0.016, cobalt, 0.12, 0.044],
        [[0, sign * 0.21 * crest, 0.121], 0.018, 0x1f5362, 0.11, 0.081],
        [[0, sign * 0.244 * crest, -0.063], 0.013, 0x297782, 0.12, 0.083],
        [[0, sign * 0.213 * crest, -0.175], 0.008, brass, 0.19, 0.052],
        [[0, sign * 0.145 * crest, -0.336], 0, 0xffb34a],
      ],
      8,
    )
    for (let j = 0; j < 8; j++) {
      const t = j / 8
      body.sweep(
        [
          [[0, sign * crest * (0.192 - 0.05 * t), 0.151 - 0.33 * t], 0.009, 0x416972],
          [[0, sign * crest * (0.313 - 0.097 * t), 0.1 - 0.377 * t], 0.006, 0xd5913a],
          [[0, sign * crest * (0.356 - 0.14 * t), 0.057 - 0.367 * t], 0, 0xefad45],
        ],
        5,
      )
    }

    tail.sweep([
      [[0, 0, 0.05], 0.031, 0x8c8a5d, 0.12, 0.045],
      [[0, sign * 0.037, -0.072], 0.026, brass, 0.24, 0.054],
      [[0, sign * 0.124, -0.165], 0.018, 0xf3a02e, 0.22, 0.061],
      [[0, sign * 0.201, -0.216], 0.012, 0xf2b449, 0.23, 0.037],
      [[0, sign * 0.276, -0.287], 0, 0xffda71, 0.25],
    ])
  }

  const fin = tail.mesh()
  fin.position.z = -0.445
  return [body.mesh(scales), fin]
}

function crab() {
  const shell = new Surface()
  const claws = new Surface()
  const random = seeded(193)
  const rust = 0xbc472c
  const ochre = 0xec9253
  const bone = 0xf0c99d
  const edge = 0x4a2124
  const mottled: Finish = (p, c, a) => {
    const spot = sin(47 * p.x + sin(26 * p.y)) * cos(48 * p.z + 2 * sin(34 * p.x))
    if (spot > 0.65 && Math.hypot(p.x, p.z) > 0.093) {
      c.lerp(new THREE.Color(bone), 0.62)
    }
    c.multiplyScalar(0.77 + 0.36 * random() + 0.095 * cos(7 * a))
  }

  for (let i = 0; i < 45; i++) {
    const a = i * 2.399
    const t = 0.12 + 0.78 * random()
    const r = 0.009 + 0.015 * random()
    shell.oval(
      [0.333 * cos(a) * t, 0.184 - 0.061 * t * t, 0.244 * sin(a) * t - 0.024],
      [r, r * 0.64, 0.87 * r],
      i % 4 === 0 ? bone : 0x943620,
      0.116,
      6,
    )
  }
  shell.sweep(
    [
      [[0, -0.117, 0], 0, 0x663b30],
      [[0, -0.069, 0], 0.266, 0x985544, 0.1, 0.22],
      [[0, -0.017, 0], 0.405, 0x6b392f, 0.11, 0.277],
      [[0, 0.046, 0], 0.435, ochre, 0.17, 0.31],
      [[0, 0.066, 0], 0.417, 0x963821, 0.16, 0.304],
      [[0, 0.106, 0], 0.353, rust, 0.17, 0.259],
      [[0, 0.154, -0.019], 0.259, 0xc4502f, 0.18, 0.183],
      [[0, 0.171, -0.027], 0.128, 0xad482a, 0.13, 0.096],
      [[0, 0.184, -0.028], 0.077, 0x883929, 0.11],
      [[0, 0.191, -0.028], 0, 0xa04c2c, 0.13],
    ],
    48,
    (p, c, a, row) => {
      p.x *= 1 + p.z * 0.48
      p.y += 0.006 * cos(8 * a) * sin(row * 0.42) * Math.min(1, Math.hypot(p.x, p.z) * 7)
      mottled(p, c, a, row)
    },
  )

  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const a = -0.16 + i * 0.271
      const x = side * 0.4 * cos(a)
      const z = 0.286 * sin(a)
      shell.sweep(
        [
          [[x * 0.88, 0.058, z * 0.86], 0.051, rust],
          [[x, 0.064, z], 0.039, ochre],
          [[x * 1.25, 0.092, z * 1.18 - 0.051], 0, bone],
        ],
        6,
        mottled,
      )
    }

    shell.sweep(
      [
        [[side * 0.195, 0.039, 0.211], 0.045, rust],
        [[side * 0.218, 0.106, 0.271], 0.026, ochre],
        [[side * 0.23, 0.116, 0.313], 0.017, edge],
      ],
      6,
    )
    shell.oval([side * 0.23, 0.116, 0.313], [0.029, 0.027, 0.036], 0x171c1c, 0.015)
    shell.sweep(
      [
        [[side * 0.054, 0, 0.224], 0.016, edge],
        [[side * 0.083, 0.046, 0.33], 0.011, rust],
        [[side * 0.119, 0.079, 0.421], 0.007, ochre],
        [[side * 0.198, 0.113, 0.508], 0, bone],
      ],
      5,
    )

    claws.sweep(
      [
        [[side * 0.188, -0.026, 0.087], 0.064, edge],
        [[side * 0.339, -0.043, 0.189], 0.076, 0xb45028],
        [[side * 0.506, 0.003, 0.231], 0.069, ochre],
        [[side * 0.526, 0.039, 0.274], 0.062, edge],
        [[side * 0.485, 0.052, 0.344], 0.11, rust],
        [[side * 0.435, 0.066, 0.417], 0.122, 0xd95c33],
        [[side * 0.374, 0.079, 0.471], 0.089, 0xbf4223],
        [[side * 0.32, 0.086, 0.498], 0.052, 0xf29253],
        [[side * 0.212, 0.092, 0.56], 0.027, edge],
        [[side * 0.183, 0.093, 0.531], 0, 0x2d1b20],
      ],
      10,
      mottled,
    )

    claws.sweep(
      [
        [[side * 0.421, 0.075, 0.394], 0.067, rust],
        [[side * 0.352, 0.13, 0.413], 0.054, 0xda5e31],
        [[side * 0.292, 0.148, 0.411], 0.043, ochre],
        [[side * 0.209, 0.143, 0.452], 0.023, edge],
        [[side * 0.17, 0.113, 0.493], 0, 0x24141b],
      ],
      8,
      mottled,
    )
  }

  return [shell.mesh(), claws.mesh()]
}

export function createTurret(kind: Species, level: number): Living {
  const stage = level as GrowthStage
  if (!isOpener(kind)) {
    return recruit(kind, stage)
  }
  const form = kind === 'coral' ? 'staghorn' : kind === 'urchin' ? 'comet' : 'drum'
  return opener(form, stage)
}

// Distance from an ivory stripe in units of its half-width.
type MarkedKind = 'dart' | 'crab' | 'manta'
function marking(kind: MarkedKind, x: number, y: number, z: number) {
  if (kind === 'dart') {
    // Three swept bars across the back, tapering down the flanks.
    const s = z + 0.39 * y - 0.06 * sin(9 * y)
    const distance = Math.min(Math.abs(s + 0.195), Math.abs(s - 0.03), Math.abs(s - 0.257))
    return distance / Math.max(0.01, 0.041 + 0.057 * y)
  }

  if (kind === 'crab') {
    // A pair of pale crescents follows the curve of the carapace.
    if (y < 0.064 || Math.abs(z) > 0.261) {
      return Infinity
    }
    return Math.abs(Math.abs(x) - 0.205 + 2.85 * (z + 0.018) ** 2) / 0.058
  }

  // Paired bands hug the leading edges of the adult's wings.
  return Math.abs(z - 0.338 + 0.51 * Math.abs(x) ** 1.37) / 0.049
}

// Each form shares geometry across sizes. Only the large material reads this pigment.
function markAdult(kind: MarkedKind, body: THREE.Mesh) {
  const original = body.geometry
  body.material = body.material === solid ? largeSolid : largeScales
  if (original.hasAttribute('largePigment')) {
    return
  }
  const position = original.getAttribute('position')
  const base = original.getAttribute('color')
  const pigment = new THREE.BufferAttribute(new Float32Array(position.count * 3), 3)
  const ivory = new THREE.Color(0xffe8b7)
  const outline = new THREE.Color(0x38293f)
  const color = new THREE.Color()

  for (let i = 0; i < position.count; i++) {
    pigment.setXYZ(i, base.getX(i), base.getY(i), base.getZ(i))
    const d = marking(kind, position.getX(i), position.getY(i), position.getZ(i))
    if (d >= 1.64) {
      continue
    }
    color
      .fromBufferAttribute(pigment, i)
      .lerp(outline, 0.84 * (1 - THREE.MathUtils.smoothstep(d, 1.16, 1.64)))
      .lerp(ivory, 1 - THREE.MathUtils.smoothstep(d, 0.69, 1.11))
    pigment.setXYZ(i, color.r, color.g, color.b)
  }

  original.setAttribute('largePigment', pigment)
}

export type SwimmerModel = Living & { dispose?: () => void }

export function createEnemy(
  kind: Swimmer,
  variant: Variant = 'standard',
  map: Reef = currentReef,
  enemy?: Enemy,
  formStage?: Stage,
): SwimmerModel {
  const { stage, size: formScale } = enemyForm(kind, map, formStage)
  const size = formScale * variantScale(variant)
  if (kind === 'eel') {
    return createEel(stage, variant, formScale, enemy)
  }
  if (kind === 'puffer') {
    return createPuffer(stage, variant, formScale, enemy)
  }
  if (kind === 'jelly') {
    return createJelly(stage, variant, formScale, enemy?.id)
  }
  if (kind === 'manta' && stage === 0) {
    return createManta(variant, formScale, enemy?.id)
  }
  const { root, actor } = instance(kind + stage, () => {
    if (kind === 'crab') {
      const shell = stage === 0 ? new THREE.Group().add(...crab()) : buildCrab(stage)
      return [shell]
    }
    if (kind === 'dart') {
      return stage === 0 ? dart() : buildDart(stage).children
    }
    return buildRay(stage).children
  })
  actor.scale.setScalar(size)
  const start = enemy?.id ?? 0
  const body = actor.children[0]
  if (variant === 'large') {
    const surface =
      kind === 'crab'
        ? (body.getObjectByName('carapace') ?? body.children[0])
        : kind === 'manta'
          ? actor.getObjectByName('wings')
          : body
    markAdult(kind, surface as THREE.Mesh)
  }

  if (kind === 'crab') {
    actor.position.y = heights[stage] * size
    const legs = walkingRig(actor, stage, map.routes[enemy?.routeIndex ?? 0], enemy)
    const move = stage === 0 ? undefined : crabMotion(body as THREE.Group, stage)
    const animate = (time: number) => {
      const t = time + start * 1.873
      const cycle = legs.walk(body)
      if (move) {
        move(t, cycle, Math.max(0, cos(t * 1.57)) ** 8)
      } else {
        body.children[1].rotation.x = 0.063 * sin(t * 3.61)
      }
    }
    animate(0)
    return { root, animate, dispose: legs.dispose }
  }

  if (kind === 'manta' || (kind === 'dart' && stage > 0)) {
    const move = kind === 'manta' ? rayMotion(actor, stage) : dartMotion(actor, stage)
    const animate = (time: number) => {
      const t = time + start * 1.873
      move(t, Math.max(0, cos(t * 1.57)) ** 8)
      if (kind === 'manta') {
        actor.position.y = 0.86 * variantScale(variant) + 0.044 * sin(t * (3.21 - 0.17 * stage) + 0.51)
      } else {
        actor.position.y = 0.6 * variantScale(variant) + 0.045 * sin(3 * t)
      }
    }
    animate(0)
    return { root, animate }
  }

  const appendage = actor.children[1]
  const animate = (elapsedSeconds: number) => {
    const t = elapsedSeconds + start * 0.43
    actor.position.y = variantScale(variant) * (0.54 + 0.067 * sin(t * 3.08))
    actor.rotation.x = 0.055 * cos(t * 3.08)
    actor.rotation.y = 0.079 * sin(t * 13)
    actor.rotation.z = 0.119 * sin(t * 4.1)
    appendage.rotation.y = 0.712 * sin(t * 13 - 1.2)
    appendage.rotation.z = 0.16 * cos(t * 13 - 1.2)
  }
  animate(0)
  return { root, animate }
}
