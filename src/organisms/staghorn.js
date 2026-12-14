import { joint, v, mix, sin, cos, tau, PI, stalk, smooth, pulse } from './anatomy.js'

export const landing = v(2.44, 0, 0.32)
const launch = 0.245
export const hit = 0.495
const floor = 0.0001

// Track the leading tip. The trailing forks turn with the tangent on the dive.
function arc(u) {
  return v(
    0.23 + (landing.x - 0.23) * u,
    1 + 4.5 * u * (1 - u) - 0.72 * u,
    landing.z + 0.74 * (1 - u) + 0.34 * sin(PI * u),
  )
}

function branch(parent, path, width, bright = false) {
  stalk(
    parent,
    path,
    (u) => width * smooth(u, 0, 0.14) ** 0.5 * (1 - 0.48 * u) * (1 - smooth(u, 0.84, 1)),
    (u) => mix(bright ? 0x16cdae : 0x02516c, bright ? 0xffef9f : 0x4ffacf, u),
    bright ? 0xa9761d : 0x006454,
    10,
  )
}

function cutting(root) {
  const head = joint(root)
  head.name = 'StaghornCutting'
  branch(
    head,
    [
      [0, -0.63, 0],
      [0, -0.21, 0],
      [0, 0, 0],
    ],
    0.11,
    true,
  )
  for (let i = 0; i < 4; i++) {
    const fork = joint(head)
    fork.rotation.y = (i * PI) / 2
    branch(
      fork,
      [
        [0, -0.17, 0],
        [0.14, -0.31, 0.05],
        [0.2, -0.54, 0.02],
        [0.26, -0.63, 0],
      ],
      0.064,
    )
    branch(
      fork,
      [
        [0.11, -0.29, 0.04],
        [0.2, -0.32, 0],
        [0.25, -0.4, 0],
      ],
      0.043,
      true,
    )
  }
  return head
}

// Fixed sections of the same arc leave a tapered, braided wake. Shrinking
// only across each section lets the effect travel in standard glTF tracks.
function wake(root) {
  const sections = []
  for (const side of [-1, 0, 1]) {
    const count = 24
    function point(u) {
      const a = tau * u + side * 0.45
      const offset = 0.15 * side * sin(PI * u)
      return arc(u).add(v(0, offset * cos(a), offset * sin(a)))
    }
    for (let i = 0; i < count; i++) {
      const start = point(i / count)
      const delta = point((i + 1) / count).sub(start)
      const part = joint(root, ...start.toArray())
      part.quaternion.setFromUnitVectors(v(0, 1, 0), delta.clone().normalize())
      const length = delta.length()
      stalk(
        part,
        [
          [0, -0.01, 0],
          [0, length * 0.5, 0],
          [0, length + 0.01, 0],
        ],
        side ? 0.016 : 0.035,
        side ? 0x52ffc8 : 0xcaffed,
        side ? 0x087459 : 0x578979,
        3,
        5,
      )
      sections.push({ part, when: launch + ((hit - launch) * (i + 0.5)) / count })
    }
  }
  return (t) => {
    for (const { part, when } of sections) {
      const radius = floor + pulse(t - when, 0, 0.016, 0.043, 0.149)
      part.scale.set(radius, Math.min(1, radius * 24), radius)
    }
  }
}

function thicket(root) {
  const crown = joint(root, ...landing.toArray())
  crown.name = 'StaghornSnare'
  const boughs = []
  for (let i = 0; i < 9; i++) {
    const a = (tau * (i + 0.25)) / 9
    const socket = joint(crown)
    socket.rotation.y = -a
    const front = Math.max(0, sin(a))
    const height = (1.04 + 0.14 * cos(i * 5)) * (1 - 0.57 * front)
    const arm = joint(socket, 0.31, 0, 0)
    branch(
      arm,
      [
        [-0.26, 0, 0],
        [0.12, 0.15, 0.05],
        [0.32, 0.52, 0.06],
        [0.29, 0.83, 0],
        [0.13, 1, -0.04],
      ],
      0.117,
    )
    branch(
      arm,
      [
        [0.31, 0.48, 0.04],
        [0.44, 0.61, -0.07],
        [0.46, 0.82, -0.14],
      ],
      0.065,
    )
    branch(
      arm,
      [
        [0.29, 0.71, 0.02],
        [0.25, 0.89, 0.14],
        [0.16, 0.97, 0.18],
      ],
      0.052,
      true,
    )
    branch(
      arm,
      [
        [0.38, 0.56, -0.055],
        [0.49, 0.61, 0],
        [0.55, 0.7, 0],
      ],
      0.041,
      true,
    )
    branch(
      arm,
      [
        [0.12, 0.16, 0],
        [0.27, 0.22, 0.15],
        [0.37, 0.45, 0.2],
      ],
      0.059,
    )
    boughs.push({ arm, height, delay: 0.012 * (1 + cos(i * 2)) })
  }

  const spray = []
  for (let i = 0; i < 19; i++) {
    const a = (tau * i) / 19
    const fleck = joint(crown)
    branch(
      fleck,
      [
        [0, -0.16, 0],
        [0.015, 0, 0],
        [0, 0.08, 0],
      ],
      0.033,
      i % 3 === 0,
    )
    const reach = 0.63 + 0.49 * sin(4 * i) ** 2
    const rise = 0.44 + 0.89 * cos(5 * i) ** 2
    spray.push({ fleck, range: v(reach * cos(a), 0, reach * sin(a)), rise })
  }

  return (t) => {
    const age = t - hit
    crown.scale.setScalar(floor + pulse(age, -0.008, 0.026, 0.365, 0.458))
    boughs.forEach(({ arm, height, delay }) => {
      const life = age - delay
      const grow = smooth(life, 0, 0.085)
      const clutch = pulse(life, 0.048, 0.103, 0.302, 0.398)
      arm.scale.set(1, floor + height * grow * (1 + 0.14 * pulse(life, 0.03, 0.067, 0.072, 0.117)), 1)
      arm.rotation.z = -0.48 * grow + 0.64 * clutch
    })
    spray.forEach(({ fleck, range, rise }, i) => {
      const u = Math.min(1, Math.max(0, age / (0.13 + 0.056 * sin(i) ** 2)))
      fleck.position.copy(range).multiplyScalar(1 - (1 - u) ** 2)
      fleck.position.y = 4 * rise * u * (1 - u)
      fleck.rotation.set(i + u * 5, i * 3, 4 * u)
      fleck.scale.setScalar(floor + 1.4 * pulse(u, 0, 0.2, 0.4, 1))
    })
  }
}

export function staghorn(root) {
  const head = cutting(root)
  const trail = wake(root)
  const snare = thicket(root)
  return (phase) => {
    // Reset hidden parts before the loop ends so every baked track closes.
    const t = phase > 0.96 ? 0 : phase
    const u = Math.max(0, Math.min(1, (t - launch) / (hit - launch)))
    const ready = smooth(t, 0.09, launch)
    const size = pulse(t, 0.068, 0.22, hit, hit + 0.044)
    head.position.copy(arc(u))
    head.position.y -= 0.4 * (1 - ready)
    head.position.z -= 0.8 * (1 - smooth(t, 0.17, launch))
    head.rotation.order = 'ZYX'
    head.rotation.z = -Math.atan2(landing.x - 0.23, 3.78 - 9 * u) * ready
    head.rotation.x =
      Math.atan2(0.34 * PI * cos(PI * u) - 0.74, Math.hypot(landing.x - 0.23, 3.78 - 9 * u)) * ready
    head.rotation.y = tau * u
    head.scale.setScalar(floor + size)
    trail(t)
    snare(t)
  }
}
