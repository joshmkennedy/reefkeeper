import {
  ambush,
  biteAt,
  veilSpray,
  pressureWave,
  sunPulse,
  bloom,
  beckon,
  drawBack,
  shut,
} from './attack-motion.js'
import { antler, lyre, mawBud, trumpetCrown, wings } from './growth.js'
import { staghorn } from './staghorn.js'
import * as T from 'three'
import {
  abs,
  cos,
  sin,
  PI,
  tau,
  pow,
  v,
  mix,
  rgb,
  pulse,
  smooth,
  joint,
  stalk,
  oval,
  vein,
  sheet,
  blade,
  holdfast,
} from './anatomy.js'

function sprig(parent, scale = 1) {
  const group = joint(parent)
  group.scale.setScalar(scale)
  const bough = (x, y, z, dx, dy, dz, w) => {
    stalk(
      group,
      [
        [x, y, z],
        [x + dx * 0.8, y + dy * 0.48, z + dz * 0.6],
        [x + dx, y + dy, z + dz],
      ],
      (u) => w * (1 - u * 0.52),
      (u) => mix(0x023657, 0x26ffaf, u ** 1.2),
      0x087045,
      8,
      7,
      (u) => 0.18 + 3.27 * u ** 1.85,
    )
    oval(group, [x + dx, y + dy, z + dz], [w * 0.88, w * 1.41, w * 0.88], 0xff9218, 0xff440a)
  }
  bough(0, 0, 0, 0.015, 0.66, 0, 0.057)
  for (const s of [-1, 1]) {
    bough(0, 0.15 + 0.06 * s, 0, s * 0.215, 0.31, 0.01, 0.04)
    bough(0.01, 0.38, 0, s * 0.12, 0.21, -0.045, 0.032)
    bough(s * 0.155, 0.29 + 0.06 * s, 0, s * 0.16, 0.13, 0.04, 0.025)
  }
  return group
}

function clam(scene, stage, effects) {
  const root = stage === 2 ? scene : joint(scene)
  if (stage === 1) {
    root.scale.set(0.75, 0.87, 0.75)
  }
  holdfast(root, 0x59345d, 0xe07a70, 1.02)
  const bed = joint(root, 0, 0.48, -0.65)
  const lid = joint(bed)
  lid.name = 'ShellLid'
  const nursery = joint(root, 0, 0.48, 0)
  joint(nursery, 0, 0.69, 0.09).name = 'Emitter'
  const hinges = []
  const folds = []
  // The mantle folds under the lid as it closes. Its pleats connect the two
  // valves at the hinge even when the camera looks straight down at them.
  const mantle = joint(bed)
  for (const side of [-1, 1]) {
    sheet(
      mantle,
      16,
      28,
      (u, w) => {
        const arch = 0.27 + 0.63 * sin(PI * w) ** 0.63
        const r = 0.23 + u * (0.58 + 0.031 * cos(6 * tau * w))
        return v(side * r, (w - 0.3) * (0.57 + 0.34 * arch), 0.18 + 0.24 * arch - 0.57 * w)
      },
      (u, w) => mix(0x30153f, 0xee623b, u * 0.54 + 0.15 * cos(6 * tau * w)),
      0x47101e,
      (u) => 0.1 + 0.65 * u ** 2,
    )
  }
  for (const sign of [1, -1]) {
    const parent = sign === 1 ? lid : bed
    function shell(u, w) {
      const a = (w - 0.5) * 2.62
      const ridge = cos(w * tau * 8 + 0.35 * sin(19 * w))
      const r = u * (1.51 + 0.048 * ridge + 0.065 * sin(PI * w))
      return v(
        r * sin(a) * 0.87,
        sign * (0.38 * sin(PI * u * 0.91) + 0.061 * ridge * u + 0.085 * u),
        r * cos(a),
      )
    }
    sheet(parent, 32, 96, shell, (u, w) => {
      const fold = cos(w * tau * 8)
      const band = sin(68 * u + fold * 1.5)
      const shellColor = mix(0x32113c, 0xf34f42, 0.06 + u ** 1.54 * 0.75 + 0.18 * fold + 0.14 * band)
      return shellColor.lerp(rgb(0xff9d52), smooth(u, 0.85, 1))
    }, 0x350e13, (u) => 0.14 + 0.83 * u ** 3)
    vein(parent, (w) => shell(1, w), 0.037, 0xffb16e, 0x6d2517, 104)
    for (let i = 0; i <= 8; i++) {
      vein(
        parent,
        (u) => shell(u, i / 8),
        (u) => 0.008 + 0.018 * u,
        (u) => mix(0x6f2144, 0xff9955, u * u),
        0x7a1511,
      )
    }
    for (let i = 0; i < 3; i++) {
      const point = (w) => shell(0.98 - i * 0.069, w).add(v(0, -sign * (0.05 + i * 0.022), 0))
      vein(
        parent,
        point,
        0.052 - i * 0.009,
        [0x047576, 0x24ffbc, 0x041438][i],
        i === 1 ? 0x0cca8b : 0x06203b,
        108,
        (w) => i === 1 ? 2.35 + 1.22 * cos(w * tau * 8) : 0.23,
      )
    }
    if (sign === 1) {
      sheet(
        lid,
        22,
        90,
        (u, w) => shell(u, w).add(v(0, -0.033, 0)),
        (u, w) => mix(0x040e28, 0x008187, u * u + 0.19 * cos(w * tau * 8) + 0.07 * sin(u * 39)),
        0x00222c,
        (u) => 0.08 + 0.72 * u ** 3,
      )
      for (let i = 0; i <= 16; i++) {
        const w = i / 16
        const rib = (u) => shell(0.1 + 0.8 * u, w).add(v(0, -0.042, 0))
        vein(
          lid,
          rib,
          (u) => 0.006 + u * 0.011,
          (u) => mix(0x052256, 0x29f9c2, u ** 2),
          0x045250,
          16,
          (u) => 0.11 + 1.64 * u ** 2,
        )
        const p = rib(0.71 + 0.079 * sin(i * 4.3))
        oval(lid, p.toArray(), [0.036, 0.038, 0.061], 0x48fec2, 0x02da91)
      }
    }
  }

  oval(root, [0, 0.387, -0.58], [0.58, 0.31, 0.35], 0x793e63)
  oval(root, [0, 0.4, 0.04], [0.94, 0.18, 0.72], 0x032942, 0x001a2e)
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16
    const frill = joint(root, 0.75 * cos(a), 0.485, 0.55 * sin(a) + 0.05)
    sheet(
      frill,
      10,
      12,
      (u, w) => v(
        0.49 * (u - 0.44),
        sin(PI * u) ** 0.7 * (0.8 + 0.41 * cos(w * tau)) - 0.43 * u,
        0.151 * sin(tau * w),
      ),
      (u, w) => mix(0x030e38, 0x00b89e,
        0.08 + 0.39 * cos(w * tau) + u * 0.19 + 0.14 * cos(21 * u + i * 1.6)),
      0x024640,
      (u) => 0.21 + 0.35 * u,
    )
    oval(frill, [0.031, 0.98, 0], [0.047, 0.31, 0.048], 0x24ffbf, 0x08fc92)
    frill.rotation.y = -a
    folds.push(frill)
  }
  for (let i = 0; i < (stage === 1 ? 1 : 10); i++) {
    const a = i * 2.4,
      r = 0.43 * Math.sqrt(i / 10)
    const cup = joint(nursery, r * cos(a), 0.05, 0.05 + 0.77 * r * sin(a))
    sheet(
      cup,
      12,
      26,
      (u, w) => {
        const size = 0.115 + 0.045 * u + 0.01 * sin(w * 32)
        return v(size * cos(tau * w), 0.18 * u + 0.017 * sin(w * 38) * u, size * sin(tau * w))
      },
      (u) => mix(0x056556, 0x52e5bb, u),
      0x00392b,
    )
  }
  if (stage === 1) {
    hinges.push(antler(nursery, 0))
  } else if (stage === 3) {
    hinges.push(antler(nursery, -1), antler(nursery, 1))
  }
  for (let i = 0; i < (stage === 2 ? 9 : 0); i++) {
    const a = i * 2.4,
      r = 0.73 * Math.sqrt(i / 9)
    const twig = sprig(nursery, 0.58 + 0.28 * cos(i * 4) ** 2)
    twig.position.set(r * cos(a), 0.59, 0.04 + 0.68 * r * sin(a))
    twig.rotation.y = 0.6 * sin(i)
    hinges.push(twig)
  }

  const fire = effects?.staghorn(scene)
  return (t, active) => {
    const a = active ? t : 0
    const inhale = pulse(a, 0.03, 0.204, 0.213, 0.273)
    const clap = pulse(a, 0.213, 0.279, 0.318, 0.533)
    const rebound = pulse(a, 0.345, 0.53, 0.55, 0.74)
    const tuck = pulse(a, 0.181, 0.262, 0.37, 0.59)

    lid.rotation.x =
      (stage === 3 ? -1.42 : -1.25) -
      0.06 * sin(tau * t) -
      0.45 * inhale +
      (stage === 3 ? 1.52 : 1.37) * clap -
      0.2 * rebound
    nursery.scale.set(1 - 0.32 * tuck, 1 - 0.83 * tuck, 1 - 0.36 * tuck)
    mantle.scale.y = 1 - 0.86 * tuck + 0.22 * inhale
    mantle.scale.z = 1 - 0.65 * tuck
    folds.forEach((frill, i) => {
      frill.scale.y = (0.145 + 0.04 * cos(i * 2)) * (1 - 0.58 * tuck)
      frill.position.y = 0.485 + 0.022 * sin(tau * t + i * 0.79) - 0.109 * tuck + 0.066 * inhale
    })
    hinges.forEach((twig, i) => {
      twig.rotation.z =
        stage === 3
          ? (1 - 2 * i) * (0.19 + 0.06 * sin(tau * t) + 0.33 * inhale + 0.54 * tuck)
          : 0.14 * sin(i + tau * t) - 0.32 * inhale - 0.23 * rebound * sin(i)
      twig.position.y = 0.11 + 0.032 * sin(i * 1.6 + tau * t) + 0.13 * inhale
    })
    fire?.(a)
  }
}

function maw(root, stage) {
  joint(root, 0, stage === 1 ? 0.94 : 0.77, 0).name = 'Emitter'
  if (stage === 1) {
    return mawBud(root)
  }
  const mature = stage === 3
  const star = []
  const leaves = mature ? 7 : 11
  holdfast(root, 0x174342, 0x78b344, 1.02)
  for (let i = 0; i < leaves; i++) {
    const outer = joint(root)
    outer.rotation.y = (i * tau) / leaves - (mature ? PI / 2 : 0)
    const length = mature ? 1.83 : 1.28 + 0.16 * cos(i * 4)
    const axis = (u) => v(length * u, 0.05 + 0.07 * sin(PI * u) + 0.28 * u ** 4, 0)
    const leaf = blade(outer, {
      axis,
      normal: v(0, 1, 0),
      width: (u) => (mature ? 0.42 : 0.26) * sin(PI * u) ** 0.69,
      base: 0x0b2633,
      tip: 0x079574,
      rim: 0x82cc66,
      curl: 0.56,
      midrib: !mature,
    })
    if (mature) {
      star.push(leaf)
      vein(
        leaf,
        axis,
        (u) => 0.025 - 0.02 * u,
        0x5dcc80,
        0x0a4434,
      )
    }
  }
  const halves = []
  for (const sign of [1, -1]) {
    const lobe = joint(root, 0, 0.48, 0)
    if (sign < 0) {
      lobe.rotation.y = PI
    }
    const hinge = joint(lobe)
    if (mature) {
      hinge.scale.set(1.09, 1.34, 1.07)
    }
    const hairs = []
    const shape = (u, w) => {
      const a = (w - 0.5) * PI
      const scallop = 1 + 0.035 * cos(37 * w + 3 * u) + 0.04 * sin(17 * w)
      return v(
        0.014 + u * 1.29 * cos(a) * scallop,
        0.014 + u * cos(a) * (0.55 * u + 0.063 * sin(27 * w)),
        u * 1.1 * sin(a) * scallop,
      )
    }
    sheet(
      hinge,
      30,
      72,
      shape,
      (u, w) => mix(0x220622, 0xf00722, u ** 2.4 + 0.05 * sin(75 * w + u * 9))
        .lerp(rgb(0xff4d0b), smooth(u, 0.82, 1)),
      0x6e0512,
      (u, w) => 0.14 + u ** 2 * (0.88 + 0.3 * cos(40 * w)),
    )
    sheet(
      hinge,
      21,
      66,
      (u, w) => shape(u, w).add(v(0, -0.06 - 0.18 * sin(u * PI), 0)),
      (u, w) => mix(0x300b34, 0xe20632, 0.12 + 0.64 * u + 0.16 * sin(75 * w + u * 9)),
      0x361022,
      (u) => 0.1 + u ** 2 * 0.65,
    )
    vein(hinge, (w) => shape(1, w), 0.044, 0xff4411, 0xfe220a, 64, () => 1.35)
    for (let i = 0; i < 21; i++) {
      const w = (i + 0.5) / 21
      const anchor = shape(0.85, w)
      const tuft = joint(hinge, ...anchor.toArray())
      tuft.rotation.y = -(w - 0.5) * PI
      const strand = joint(tuft)
      if (i % 2 === 0) {
        vein(hinge, (u) => shape(u, w).add(v(0, -0.06 - 0.18 * sin(u * PI), 0)), 0.014, 0xff1430, 0x810626)
        oval(hinge, shape(0.94, w).toArray(), [0.032, 0.025, 0.032], 0xff9310, 0xff7d01)
      }
      hairs.push(strand)
      const h = 0.19 + 0.33 * sin(PI * w) + 0.085 * sin(i * 15)
      vein(
        strand,
        (u) => v(0.09 * sin(PI * u) - 0.23 * u * u, h * u, 0.02 * u),
        (u) => 0.058 * (1 - u) ** 0.75 + 0.002,
        (u) => mix(0xe83212, 0xffce69, u ** 1.36),
        0xce3c0a,
        13,
        (u) => 0.27 + 2.55 * u ** 1.25,
      )
      vein(
        hinge,
        (u) => shape(u, w),
        (u) => 0.004 + 0.01 * u,
        (u) => mix(0x660e34, 0xff3811, u ** 2),
        0x790515,
      )
    }
    halves.push({ hinge, hairs })
  }

  const tendrils = ambush(root)
  return (t, active) => {
    const a = active ? t : 0
    const bite = pulse(a, 0.317, biteAt, 0.611, 0.831)
    const flare = pulse(a, 0.177, 0.297, 0.318, 0.37)
    const swallow = pulse(a, 0.386, 0.46, 0.548, 0.627)
    tendrils(a)
    star.forEach((leaf, i) => {
      leaf.rotation.z = 0.038 + 0.035 * sin(tau * t + i) - 0.07 * flare - 0.05 * bite
    })
    for (const { hinge, hairs } of halves) {
      hinge.rotation.z =
        0.25 +
        0.035 * cos(tau * t) -
        0.27 * flare +
        0.614 * bite +
        swallow * (0.036 + 0.021 * sin(14 * tau * t))
      hairs.forEach((strand, i) => {
        strand.rotation.z = 0.14 * sin(tau * t - i * 0.63) - 0.81 * flare + 0.57 * bite
        strand.scale.y = 1 + 0.31 * flare - 0.45 * bite
      })
    }
  }
}

function veil(root, stage, effects) {
  holdfast(root, 0x32154e, 0xd153c9)
  const pivot = joint(root, 0, 0.12, 0)
  joint(pivot, 0, stage === 1 ? 1.27 : 1.58, 0.16).name = 'Emitter'
  const fringe = []
  const layers = []
  for (let i = 0; i < 8; i++) {
    const stem = joint(root)
    stem.rotation.y = 2.4 * i
    const height = 0.26 + 0.16 * sin(i * 5) ** 2
    const span = 0.32 + 0.21 * sin(i * 4.4) ** 2
    vein(
      stem,
      (u) => v(span * u, height * (1 - u) + 0.07 * sin(PI * u) - 0.079, 0.07 * sin(tau * u)),
      (u) => 0.092 * (1 - u) + 0.016,
      (u) => mix(0x58257e, 0x301244, u),
      0x280e3a,
      13,
    )
  }
  function growFan(pivot, ribs, levels) {
    const fan = (u, w) => {
      const a = -1.1 + 1.92 * w + 0.21 * u
      const l = u * (1.86 + 0.33 * sin(PI * w) + 0.117 * cos(29 * w + 0.7 * u))
      return v(
        l * sin(a) * 0.82 - 0.19 * sin(u * PI),
        l * cos(a) + 0.07 * u,
        0.33 * sin(w * 11 + u * 3) * u + 0.14 * sin(w * 18) * u,
      )
    }

    // Taper the ribs from a few thick stems into an open lace. The shorter
    // cross branches sit back from the fringe so the tips break the outline.
    for (let i = 0; i <= ribs; i++) {
      const w = i / ribs
      const major = i % 3 === 0
      const stride = 0.9 + 0.1 * sin(i * 8.5) ** 2
      vein(
        pivot,
        (u) => fan(u * stride, w),
        (u) => (major ? 0.105 : 0.059) * (1 - 0.62 * u),
        (u) => mix(0x370668, 0x6c00ff, u + 0.09 * sin(14 * u + i))
          .lerp(rgb(0xbc31ff), smooth(u, 0.74, 1)),
        0x540a78,
        24,
        (u) => 0.23 + (major ? 2.83 : 1.82) * u ** 1.23,
      )
      if (major) {
        vein(
          pivot,
          (u) => fan(u * 0.82 + 0.08, w).add(v(0, 0, 0.046 * (1 - u) + 0.024)),
          (u) => 0.008 + 0.024 * sin(u * PI),
          (u) => mix(0x3f0d6c, 0xa2ee26, u ** 2),
          0x312a02,
        )
        for (let j = 0; j < 4; j++) {
          const bud = fan(0.56 + j * 0.091, w)
          bud.z += 0.052
          oval(pivot, bud.toArray(), [0.025, 0.04, 0.033], 0xb1ef1c, 0x8eb600)
        }
      }
      if (i % 2 && ribs > 12) {
        continue
      }
      const start = fan(stride, w)
      const branch = joint(pivot, ...start.toArray())
      const side = 2 * w - 1
      const length = 0.22 + 0.16 * sin(i * 4.3) ** 2
      const curve = (u) => v(
        (0.17 + 0.25 * side) * u,
        length * sin(PI * u * 0.78) - 0.09 * u,
        (0.18 + 0.12 * sin(12 * w)) * u,
      )
      vein(
        branch,
        curve,
        (u) => 0.044 - 0.027 * u,
        (u) => mix(0xbe35cc, 0xbff228, smooth(u, 0.11, 0.68)),
        0x638204,
        13,
        (u) => 0.37 + 1.54 * u,
      )
      const gland = joint(branch, ...curve(1).toArray())
      const swell = 0.071 + 0.022 * cos(4.27 * i)
      sheet(
        gland,
        12,
        11,
        (u, s) => {
          const r = swell * sin(PI * u) ** 0.6 * (0.5 + 0.87 * u)
          return v(r * cos(s * tau), -swell * 2.95 * u, r * sin(s * tau))
        },
        (u) => mix(0x129b08, 0xc4ff0c, u ** 1.6),
        0x6eb002,
        (u) => 0.31 + u ** 1.6 * 3.52,
      )
      fringe.push({ gland, branch })
    }
    for (let i = 0; i < levels; i++) {
      const height = i / (levels - 1)
      vein(
        pivot,
        (w) => fan(0.22 + 0.68 * height + 0.028 * sin(w * PI * ribs + i * PI), w),
        0.019 + 0.005 * sin(i),
        (w) => mix(0x330c85, 0x8712ff, height + 0.22 * cos(w * 31 + i)),
        0x540961,
        73,
        () => 0.15 + height * 1.16,
      )
    }
    for (let i = 0; i < 3; i++) {
      vein(
        pivot,
        (u) => fan(0.63 * u, 0.13 + i * 0.36),
        (u) => 0.147 * (1 - u) ** 1.2 + 0.02,
        (u, w) => mix(0x24083e, 0x7209eb, u + 0.14 * cos(w * 27)),
        0x37043a,
        18,
        (u) => 0.06 + 0.92 * u,
      )
    }
  }

  if (stage === 2) {
    growFan(pivot, 24, 10)
  } else if (stage === 1) {
    const tuft = joint(pivot)
    tuft.scale.set(0.68, 0.85, 0.95)
    tuft.rotation.z = -0.14
    growFan(tuft, 10, 6)
  } else {
    const high = joint(pivot)
    high.scale.set(0.92, 1.17, 0.91)
    const low = joint(pivot, 0, 0.16, 0.04)
    low.scale.set(0.73, 0.78, 0.86)
    growFan(high, 18, 10)
    growFan(low, 12, 7)
    layers.push(high, low)
  }
  const poison = effects?.veilSpray(root, fringe)
  return (t, active) => {
    const lash = active ? pulse(t, 0.26, 0.437, 0.485, 0.73) : 0
    const wind = active ? pulse(t, 0.035, 0.23, 0.26, 0.42) : 0
    pivot.rotation.z = 0.18 + 0.035 * sin(t * tau) + wind * 0.32 - lash * 0.42
    pivot.rotation.x = 0.74 * lash - 0.25 * wind
    pivot.rotation.y = -0.17 + 0.15 * lash + 0.061 * cos(t * tau)
    layers.forEach((layer, i) => {
      layer.rotation.z = (i ? -0.63 + 0.32 * lash : 0.15) + 0.045 * sin(t * tau - i)
      layer.rotation.x =
        (i ? 0.1 : -0.14) + 0.12 * pulse(active ? t : 0, 0.24 + i * 0.06, 0.43 + i * 0.06, 0.52, 0.72)
    })
    for (const [i, { gland, branch }] of fringe.entries()) {
      branch.rotation.z = 0.11 * sin(t * tau + i * 0.51) + 0.13 * lash
      gland.scale.setScalar(
        1 - (active ? 0.76 * pulse(t, 0.35 + i * 0.008, 0.46 + i * 0.008, 0.57, 0.84 + i * 0.015) : 0),
      )
    }
    poison?.(active ? t : 0)
  }
}

function snapreed(root, stage, effects) {
  holdfast(root, 0x123071, 0x54f9fb)
  const stem = joint(root)
  joint(stem, -0.1, 1.26, 0).name = 'Emitter'
  stalk(
    stem,
    [
      [0, 0, 0],
      [-0.3, 0.4, 0],
      [-0.55, 0.78, 0],
      [-0.54, 1.26, 0],
    ],
    (u) => 0.18 - 0.095 * u,
    (u, w) => mix(0x051649, 0x06d9ef, 0.28 + 0.25 * sin(w * 41 + u * 7)),
    0x00276b,
  )
  // A loose rosette at the foot grows up the back of the snapping valves.
  for (let i = 0; i < 6; i++) {
    const feather = joint(root, 0, 0.03, 0)
    feather.rotation.y = 0.32 + 2.4 * i
    const h = 0.39 + 0.46 * cos(7.2 * i) ** 2
    const span = 0.36 + 0.21 * sin(3.8 * i) ** 2
    blade(feather, {
      axis: (u) => v(span * u + 0.14 * sin(PI * u), h * u, 0.13 * sin(PI * u + 0.1)),
      width: (u) => 0.14 * sin(PI * u) ** 0.7,
      normal: v(0, 0, 1),
      base: 0x101549,
      tip: 0x175ffe,
      rim: 0x14cbee,
      emission: (u) => 0.12 + 0.75 * u ** 3,
      twist: 1.25,
      curl: 0.48,
    })
  }
  const fronds = stage === 3 ? lyre(stem) : []
  const fins = []
  const spread = stage === 1 ? 0 : 1
  for (const sign of [-1, 1]) {
    for (let i = -spread; i <= spread; i++) {
      const hinge = joint(stem, -0.54, 1.26, i * 0.055)
      const h = 1.63 - 0.32 * abs(i)
      const pad = joint(hinge)
      const line = (u) => v(h * u, sign * (0.13 * sin(PI * u) + 0.055 * u), i * 0.53 * u + 0.08 * sin(u * tau))
      const leaf = blade(pad, {
        axis: line,
        width: (u) => (0.305 - 0.09 * abs(i)) * sin(u * PI) ** 0.82,
        base: 0x090f54,
        tip: 0x0853f6,
        rim: 0x0bddff,
        curl: 0.52,
        ripple: 0.17,
        twist: 0.73 * i + 0.28 * sign,
        teeth: 0.19,
        glow: 0x00133f,
        emission: (u, w) => 0.08 + u ** 2 * 1.69 + abs(w * 2 - 1) ** 5 * 0.64,
        midrib: false,
        ribs: i === 0 ? 7 : 4,
      })
      vein(
        leaf,
        line,
        (u) => 0.033 - 0.024 * u,
        (u) => mix(0x1944ca, 0x4cfeff, u),
        0x01b5f1,
        26,
        (u) => 0.35 + 2.45 * u,
      )
      for (let j = 0; j < 6; j++) {
        const p = line(0.21 + 0.087 * j)
        p.z += 0.024
        p.y += sign * 0.037
        oval(leaf, p.toArray(), [0.035, 0.021, 0.033], 0x44efff, 0x00d7fc)
      }
      fins.push({ sign, i, hinge, pad })
    }
    if (stage === 1) {
      continue
    }
    const plume = blade(stem, {
      axis: (u) => v(-0.19 - 0.68 * u, 0.28 + 0.6 * u + 0.22 * sin(u * PI), sign * 0.27 * u),
      width: (u) => 0.2 * sin(PI * u) ** 0.74,
      base: 0x141453,
      tip: 0x076cca,
      rim: 0x3deafd,
      curl: 0.6,
    })
    plume.rotation.x = sign * 0.14
  }
  const fire = effects?.pressureWave(root)
  return (t, active) => {
    const prep = active ? pulse(t, 0.06, 0.27, 0.31, 0.39) : 0
    const snap = active ? pulse(t, 0.305, 0.39, 0.45, 0.67) : 0
    const back = active ? pulse(t, 0.45, 0.55, 0.56, 0.81) : 0
    stem.rotation.z = 0.03 * sin(t * tau) + 0.38 * prep + 0.16 * back - 0.042 * snap
    fronds.forEach((frond, j) => {
      frond.rotation.z = 0.045 * sin(tau * t + j) - 0.25 * prep - 0.24 * back + 0.16 * snap
      frond.rotation.y = 0.15 * sin(tau * t + j)
    })
    for (const { sign, i, hinge, pad } of fins) {
      hinge.rotation.z = sign * (0.458 + 0.032 * sin(t * tau + i) + 0.244 * prep - 0.492 * snap + 0.11 * back)
      pad.scale.y = 1 - 0.86 * snap
    }
    fire?.(active ? t : 0)
  }
}

// A sponge grows satellite tubes off the main well. A rolled rim and a
// recessed throat keep the openings legible from the overhead camera.
function chimney(parent, angle, length, width, reach) {
  const tube = joint(parent, 0, 0.09, 0)
  tube.rotation.y = angle
  const point = (u, w) => {
    const a = tau * w
    const lip = smooth(u, 0.75, 1)
    const r = width * (0.67 + 0.27 * sin(u * PI) + 0.46 * lip + 0.09 * cos(5 * a + u))
    const tilt = 0.56 * u
    return v(
      0.19 + reach * (u + 0.12 * sin(PI * u)) + r * cos(a) * cos(tilt),
      length * u - r * cos(a) * sin(tilt) + lip * 0.023 * sin(5 * a),
      r * sin(a),
    )
  }
  sheet(
    tube,
    18,
    24,
    point,
    (u, w) => mix(0x761538, 0xff5012, u + 0.13 * cos(w * tau * 5))
      .lerp(rgb(0xffbf20), smooth(u, 0.47, 1)),
    0x571204,
    (u) => 0.13 + 1.75 * u ** 2,
  )
  sheet(
    tube,
    8,
    24,
    (u, w) => {
      const h = 0.46 + u * 0.54
      return point(h, w).lerp(point(h, (w + 0.5) % 1), 0.09)
    },
    (u) => mix(0x3f051d, 0xc53208, u ** 4),
    0x240802,
    (u) => 0.15 + 0.92 * u ** 4,
  )
  vein(tube, (w) => point(1, w), width * 0.14, 0xffbe3c, 0xff8004, 28, () => 3.1)
  return tube
}

function sunwell(root, stage, effects) {
  holdfast(root, 0x561839, 0xf5a342)
  const crown = stage === 3 ? trumpetCrown(root) : null
  const ribs = []
  const small = stage === 1
  joint(root, 0, small ? 1.39 : 1.98, 0).name = 'Emitter'
  const count = small ? 5 : 8
  const tubes = []
  for (let i = 0; i < (small ? 3 : 5); i++) {
    const length = (small ? 0.71 : 1.02) + 0.18 * cos(4.35 * i)
    tubes.push(chimney(root, 2.43 * i - 0.97, length, 0.11 + 0.024 * sin(i * 7), small ? 0.51 : 0.71))
  }

  for (let i = 0; i < count; i++) {
    const sector = joint(root, 0, 0.07, 0)
    sector.rotation.y = (i * tau) / count
    const gill = joint(sector)
    ribs.push(gill)
    function lobe(u, w) {
      const angle = (w - 0.5) * (tau / count)
      const flute = 0.047 * sin(PI * w) + 0.015 * sin(3 * PI * w + 3 * u)
      const lip = smooth(u, 0.74, 1)
      const swell = small ? 0.25 : 0.41
      const r = 0.24 + swell * sin(PI * u) ** 1.4 + 0.18 * lip + flute
      const theta = angle + 0.42 * sin(PI * u) + 0.27 * u
      const height = (small ? 1.34 : 1.91) + 0.135 * sin(w * PI) + 0.075 * cos(i * 11)
      return v(r * cos(theta), height * u, r * sin(theta))
    }
    sheet(
      gill,
      35,
      22,
      lobe,
      (u, w) => {
        const fold = 0.11 * cos(w * 21 - u * 7) + 0.08 * sin(32 * u + w * 16)
        const shade = mix(0x45122e, 0xec4110, u * 1.4 - 0.1 + fold)
        return shade.lerp(rgb(0xff9d08), smooth(u + fold * 0.43, 0.47, 1))
      },
      0x501002,
      (u, w) => 0.12 + u ** 1.5 * (1.05 + 0.27 * cos(w * 21 + u)),
    )
    sheet(
      gill,
      13,
      20,
      (u, w) => lobe(0.52 + 0.48 * u, w).multiply(v(0.86, 1, 0.86)),
      (u, w) => mix(0x370618, 0xd53f03, u ** 5 + 0.045 * sin(19 * w)),
      0x340602,
      (u) => 0.06 + 0.71 * u ** 2,
    )
    vein(gill, (w) => lobe(1, w), 0.03, 0xffc638, 0xff8205, 22, () => 3.2)
    vein(
      gill,
      (u) => lobe(u, 0),
      (u) => 0.013 + 0.012 * sin(u * PI),
      (u) => mix(0x942730, 0xff9d0b, u),
      0xa93e03,
      24,
      (u) => 0.21 + 1.7 * u ** 2,
    )
    for (let j = 0; j < 13; j++) {
      const u = 0.19 + j * 0.059
      const pt = lobe(u, 0.49 + 0.35 * sin(i + j * 23))
      const r = 0.024 + 0.012 * cos(i + 4.5 * j)
      const lit = (i + j) % 3 === 0
      const pore = oval(gill, pt.toArray(), [r * 0.78, r * 1.25, r],
        lit ? 0xffd320 : 0x661424, lit ? 0xff9208 : 0x200600)
      pore.rotation.y = -Math.atan2(pt.z, pt.x)
    }
  }
  const pulseWater = effects?.sunPulse(root)
  return (t, active) => {
    const a = active ? t : 0
    const compress = pulse(a, 0.033, 0.274, 0.315, 0.424)
    const release = pulse(a, 0.315, 0.421, 0.48, 0.773)
    ribs.forEach((gill, i) => {
      const delay = 0.009 * ((i + 2) % 8)
      gill.rotation.z =
        -0.021 - 0.018 * sin(t * tau + i * 0.85) - 0.5 * pulse(a, 0.296 + delay, 0.389 + delay, 0.522, 0.823)
      gill.scale.set(1 + 0.13 * compress, 1 - 0.37 * compress + 0.09 * release, 1 + 0.13 * compress)
    })
    tubes.forEach((tube, i) => {
      tube.rotation.z = 0.039 * sin(tau * t - i) - 0.21 * release
      tube.scale.y = 1 - 0.23 * compress
    })
    if (crown) {
      crown.trunk.scale.y = 1 - 0.37 * compress + 0.06 * release
      crown.pipes.forEach((pipe, i) => {
        pipe.rotation.z = i === 6 ? 0 : 0.035 * sin(t * tau + i) + 0.29 * compress - 0.37 * release
        pipe.scale.y = 1 + 0.14 * compress - 0.14 * release
      })
    }
    pulseWater?.(a)
  }
}

function orchid(root, stage, effects) {
  holdfast(root, 0x66184c, 0xf54a8b)
  const petals = []
  const count = stage === 1 ? 7 : 15
  for (let i = 0; i < count; i++) {
    const a = stage === 1 ? (i * tau) / count : i * 2.4
    const holder = joint(root, 0, 0.135, 0)
    holder.rotation.y = a
    const h = (stage === 1 ? 0.84 : i < 9 ? 1.08 : 0.71) * (1 + 0.124 * cos(7.63 * i))
    const petal = blade(holder, {
      axis: (u) => v(h * u, 0.14 * u + 0.32 * sin(PI * u) + (0.22 + 0.13 * cos(i)) * u ** 4, 0.13 * sin(u * PI)),
      normal: v(0, 1, 0),
      width: (u) => h * 0.39 * pow(sin(u * PI), 0.68),
      base: 0x670535,
      tip: 0xfc0053,
      rim: 0xff3660,
      glow: 0x660217,
      emission: (u, w) => 0.12 + 0.75 * u ** 2 + abs(w * 2 - 1) ** 4 * 0.78,
      curl: 0.64,
      ripple: 0.26,
      twist: 0.52 * sin(a),
      midrib: false,
      ribs: stage === 1 ? 4 : 2,
    })
    petals.push(petal)
  }

  const bend = joint(root, 0, 0.13, 0)
  const curve = new T.CatmullRomCurve3([
    v(),
    v(-0.35, 0.74, 0),
    v(-0.48, 1.42, 0),
    v(-0.16, 2.09, 0),
    v(0.51, 2.13, 0),
    v(0.89, 1.73, 0),
    v(0.85, 1.39, 0),
  ])
  const shape = (u, w) => {
    const p = curve.getPoint(u)
    const a = curve.getTangent(u)
    const s = w * 2 - 1,
      size = (0.33 + 0.038 * sin(24 * u)) * pow(sin(PI * u), 0.75) + 0.015
    return p
      .addScaledVector(v(-a.y, a.x, 0), size * (0.56 * s * s + 0.1 * sin(21 * u + s * 5)))
      .add(v(0, 0, size * s))
      .applyAxisAngle(v(0, 1, 0), 0.13 * sin(PI * u))
  }
  sheet(
    bend,
    68,
    24,
    shape,
    (u, w) => mix(0x67022b, 0xff0068, u + 0.14 * sin(w * 32 + u * 6) + 0.18 * cos(u * 32 + w * 4)),
    0x610129,
    (u, w) => 0.18 + 1.03 * u ** 1.4 + 0.32 * abs(2 * w - 1) ** 3,
  )
  for (const w of [0, 0.23, 0.5, 0.77, 1]) {
    vein(
      bend,
      (u) => shape(u, w),
      (u) => 0.008 + 0.011 * sin(PI * u),
      (u) => mix(0x8c0a2f, 0xff4436, u),
      0x860823,
      40,
      (u) => 0.19 + 1.46 * u ** 2,
    )
  }
  for (let i = 0; i < 25; i++) {
    const u = 0.33 + 0.022 * i
    const w = i % 2 ? 0.1 : 0.9
    const p = shape(u, w)
    const r = 0.019 + 0.016 * cos(13 * i) ** 2
    oval(bend, p.toArray(), [r, r, r], 0xff8032, 0xff520f)
  }
  const sepals = stage === 3 ? wings(bend) : []
  const lure = joint(bend, 0.85, 1.39, 0)
  joint(lure, 0, -0.34, 0).name = 'Emitter'
  vein(bend, (u) => v(0.85, 1.45 - 0.2 * u, 0), 0.023, 0xff2944, 0xba0431)
  sheet(
    lure,
    22,
    16,
    (u, w) => {
      const r = 0.185 * pow(sin(PI * u), 0.62) * u * 1.38
      return v(r * cos(w * tau), -0.45 * u, r * sin(w * tau))
    },
    (u) => mix(0xf8172d, 0xffc935, u ** 2),
    0xe53a07,
    (u) => 0.41 + 3.28 * u,
  )
  // Thin stamens curl back over the glowing lure. The lure leads both the
  // outward reach and the return stroke, independent of the basal petals.
  for (let i = 0; i < 7; i++) {
    const a = (i * tau) / 7
    const length = 0.24 + 0.12 * cos(i * 6.97)
    const tendril = (u) => v(length * cos(a) * u, -0.21 * sin(PI * u), length * sin(a) * u)
    vein(lure, tendril, (u) => 0.022 - 0.011 * u, 0xff1951, 0xe00e43, 12)
    oval(lure, tendril(1).toArray(), [0.028, 0.038, 0.028], 0xff9d3a, 0xff6308)
  }
  for (let i = 0; i < 13; i++) {
    const a = (i * tau) / 13
    const rise = 0.54 + 0.13 * sin(a * 4)
    const filament = (u) => v(0.28 * cos(a) * u, 0.16 + rise * u, 0.28 * sin(a) * u)
    vein(
      root,
      filament,
      (u) => 0.027 - 0.014 * u,
      (u) => mix(0x97092e, 0xff9e1f, u),
      0xff240d,
      11,
      (u) => 0.42 + 1.57 * u ** 2,
    )
    oval(root, filament(1).toArray(), [0.036, 0.048, 0.036], 0xffb72f, 0xff840d)
  }
  const open = effects?.bloom(lure)
  return (t, active) => {
    const a = active ? t : 0
    const reach = beckon(a)
    const pull = drawBack(a)
    const close = shut(a)
    bend.rotation.z = 0.033 * sin(tau * t) - 0.459 * reach + 0.5 * pull
    bend.rotation.y = 0.09 * cos(tau * t) - 0.18 * reach
    const growth = stage === 1 ? 0.78 : stage === 3 ? 1.15 : 1
    bend.scale.set(growth, growth * (1 + 0.085 * reach - 0.214 * pull), growth)
    sepals.forEach((wing, i) => {
      wing.rotation.z = 0.035 * sin(tau * t + i) + 0.39 * reach - 0.52 * pull
      wing.rotation.x = 0.21 * sin(tau * t + i) + 0.46 * pull
    })
    lure.rotation.z = -bend.rotation.z + 0.15 * sin(2 * tau * t)
    lure.scale.y = 1 + 0.16 * reach
    open?.(a)
    petals.forEach((p, i) => {
      const front = Math.max(0, -sin(2.4 * i))
      const fold = i < 9 ? 1.09 + 0.17 * sin(i * 2) - 0.41 * front : 0.66 - 0.37 * front
      p.rotation.z = (i < 9 ? 0.02 : 0.38) + 0.085 * sin(tau * t + 0.7 * i) + fold * close
    })
  }
}

export const species = [
  [
    'Cradle Clam',
    'Staghorn snare',
    'The shell snaps shut and fires a fork of living coral. It strikes a swimmer downstream, then grows around it to hold it in place.',
    clam,
    0.87,
  ],
  [
    'Reef Maw',
    'Catch a straggler',
    'A crab crosses the resting leaves. The feelers flare, the jaws snap shut and the crab struggles until the trap reopens.',
    maw,
    0.8,
  ],
  [
    'Venom Veil',
    'Poison a school',
    'A sweeping fan coats three darts in venom. Watch their glowing stripes flare a second time after the fan pulls away.',
    veil,
    1.05,
  ],
  [
    'Snapreed',
    'Pierce a line',
    'The leaves bend back and clap together. One pressure wave cuts through three darts in a row.',
    snapreed,
    1.18,
  ],
  [
    'Sunwell Sponge',
    'Prime the next hit',
    'The sponge draws water in and opens its golden gills. A pulse reveals weak points on the crab for the next allied strike.',
    sunwell,
    1.05,
  ],
  [
    'Mirage Orchid',
    'Draw swimmers closer',
    'A lure blooms just ahead of a dart. The fish follows it back into the petals and gets pulled off course.',
    orchid,
    1.1,
  ],
]

// Combat supplies its own projectile effects. Only the studio entry point
// references the demonstration effects so the game bundle can omit them.
export function createCombatModel(index, stage) {
  return buildModel(index, stage)
}

export function createModel(index, combat = false, stage = 2) {
  const effects = combat ? undefined : { staghorn, veilSpray, pressureWave, sunPulse, bloom }
  return buildModel(index, stage, effects)
}

function buildModel(index, stage, effects) {
  if (![1, 2, 3].includes(stage)) {
    throw new RangeError('Unknown growth stage')
  }
  const root = new T.Group()
  const [name, role, description, build, height] = species[index]
  root.name = name.replaceAll(' ', '')
  root.userData.combat = !effects
  const pose = build(root, stage, effects)
  pose(0, false)
  return { root, pose, height, name, role, description }
}
