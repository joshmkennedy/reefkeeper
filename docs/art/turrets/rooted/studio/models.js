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
      (u) => w * (1 - u * 0.6),
      (u) => mix(0x009888, 0xaaffc8, u),
      0x087045,
      8,
    )
    oval(group, [x + dx, y + dy, z + dz], [w * 0.61, w * 0.89, w * 0.61], 0xbdffdc, 0x43ff94)
  }
  bough(0, 0, 0, 0.015, 0.66, 0, 0.057)
  for (const s of [-1, 1]) {
    bough(0, 0.15 + 0.06 * s, 0, s * 0.215, 0.31, 0.01, 0.04)
    bough(0.01, 0.38, 0, s * 0.12, 0.21, -0.045, 0.032)
    bough(s * 0.155, 0.29 + 0.06 * s, 0, s * 0.16, 0.13, 0.04, 0.025)
  }
  return group
}

function clam(root) {
  holdfast(root, 0x59345d, 0xe07a70, 1.02)
  const bed = joint(root, 0, 0.48, -0.65)
  const lid = joint(bed)
  lid.name = 'ShellLid'
  const nursery = joint(root, 0, 0.48, 0)
  const hinges = []
  const folds = []
  for (const sign of [1, -1]) {
    const parent = sign === 1 ? lid : bed
    function shell(u, w) {
      const a = (w - 0.5) * 2.48
      const ridge = cos(w * tau * 9)
      const r = u * (1.55 + 0.052 * ridge)
      return v(
        r * sin(a) * 0.87,
        sign * (0.34 * sin(PI * u * 0.91) + 0.071 * ridge * u + 0.08 * u),
        r * cos(a),
      )
    }
    sheet(parent, 40, 108, shell, (u, w) => {
      const fold = cos(w * tau * 9)
      const band = sin(90 * u + fold * 1.5)
      const shellColor = mix(0x632852, 0xff9472, 0.2 + u * 0.46 + 0.19 * fold + 0.08 * band)
      return shellColor.lerp(rgb(0xffdfbc), smooth(u, 0.9, 1))
    })
    vein(parent, (w) => shell(1, w), 0.031, 0xffab85, 0x42162a, 96)
    for (let i = 0; i <= 9; i++) {
      vein(
        parent,
        (u) => shell(u, i / 9),
        (u) => 0.004 + 0.012 * u,
        0xffc5a1,
        0x471524,
      )
    }
    for (let i = 0; i < 3; i++) {
      const point = (w) => shell(0.98 - i * 0.069, w).add(v(0, -sign * (0.05 + i * 0.022), 0))
      vein(
        parent,
        point,
        0.052 - i * 0.009,
        [0x22cab5, 0x71ffd8, 0x0f8b91][i],
        i === 1 ? 0x149569 : 0x074443,
        84,
      )
    }
    if (sign === 1) {
      sheet(
        lid,
        22,
        90,
        (u, w) => shell(u, w).add(v(0, -0.033, 0)),
        (u, w) => mix(0x07334e, 0x33e8cd, 0.11 + 0.8 * u * u + 0.08 * cos(w * tau * 9)),
        0x002522,
      )
      for (let i = 0; i < 19; i++) {
        vein(lid, (u) => shell(0.12 + 0.78 * u, i / 18).add(v(0, -0.042, 0)), 0.009, 0x65fadc, 0x087b60)
      }
    }
  }

  oval(root, [0, 0.387, -0.58], [0.58, 0.31, 0.35], 0x793e63)
  oval(root, [0, 0.4, 0.04], [0.91, 0.19, 0.71], 0x086b79, 0x003233)
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16
    const frill = oval(
      root,
      [0.76 * cos(a), 0.485, 0.56 * sin(a) + 0.05],
      [0.218, 0.145 + 0.04 * cos(i * 2), 0.19],
      0x159c95,
      0x00231d,
    )
    frill.rotation.y = -a
    folds.push(frill)
  }
  for (let i = 0; i < 10; i++) {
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
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      r = 0.73 * Math.sqrt(i / 9)
    const twig = sprig(nursery, 0.58 + 0.28 * cos(i * 4) ** 2)
    twig.position.set(r * cos(a), 0.59, 0.04 + 0.68 * r * sin(a))
    twig.rotation.y = 0.6 * sin(i)
    hinges.push(twig)
  }

  const fire = staghorn(root)
  return (t, active) => {
    const a = active ? t : 0
    const inhale = pulse(a, 0.03, 0.204, 0.213, 0.273)
    const clap = pulse(a, 0.213, 0.279, 0.318, 0.533)
    const rebound = pulse(a, 0.345, 0.53, 0.55, 0.74)
    const tuck = pulse(a, 0.181, 0.262, 0.37, 0.59)

    lid.rotation.x = -1.08 - 0.06 * sin(tau * t) - 0.45 * inhale + 1.23 * clap - 0.2 * rebound
    nursery.scale.set(1 - 0.32 * tuck, 1 - 0.83 * tuck, 1 - 0.36 * tuck)
    folds.forEach((frill, i) => {
      frill.scale.y = (0.145 + 0.04 * cos(i * 2)) * (1 - 0.58 * tuck)
      frill.position.y = 0.485 + 0.022 * sin(tau * t + i * 0.79) - 0.109 * tuck + 0.066 * inhale
    })
    hinges.forEach((twig, i) => {
      twig.rotation.z = 0.14 * sin(i + tau * t) - 0.32 * inhale - 0.23 * rebound * sin(i)
      twig.position.y = 0.11 + 0.032 * sin(i * 1.6 + tau * t) + 0.13 * inhale
    })
    fire(a)
  }
}

function maw(root) {
  holdfast(root, 0x174342, 0x78b344, 1.02)
  for (let i = 0; i < 11; i++) {
    const outer = joint(root)
    outer.rotation.y = (i * tau) / 11
    blade(outer, {
      axis: (u) => v((1.08 + 0.23 * cos(i * 4)) * u, 0.14 + 0.19 * sin(PI * u) + u * u * 0.07, 0),
      normal: v(0, 1, 0),
      width: (u) => 0.26 * sin(PI * u) ** 0.69,
      base: 0x064540,
      tip: 0x13a987,
      rim: 0xa8e852,
      curl: 0.56,
    })
  }
  const halves = []
  for (const sign of [1, -1]) {
    const lobe = joint(root, 0, 0.34, 0)
    if (sign < 0) {
      lobe.rotation.y = PI
    }
    const hinge = joint(lobe)
    const hairs = []
    const shape = (u, w) => {
      const a = (w - 0.5) * PI
      return v(
        0.028 + u * 1.32 * cos(a),
        0.012 + u * cos(a) * (0.56 * u + 0.037 * sin(27 * w)),
        u * 1.11 * sin(a),
      )
    }
    sheet(
      hinge,
      34,
      76,
      shape,
      (u, w) =>
        mix(0xff9e22, 0x008e76, smooth(u, 0.18, 1)).lerp(
          rgb(0xffed84),
          (0.18 + 0.19 * sin(75 * w + u * 9)) * u,
        ),
      0x382301,
    )
    sheet(
      hinge,
      27,
      76,
      (u, w) => shape(u, w).add(v(0, -0.06 - 0.18 * sin(u * PI), 0)),
      (u, w) => mix(0x084432, 0x17be94, 0.3 + 0.47 * u + 0.18 * sin(75 * w + u * 9)),
    )
    vein(hinge, (w) => shape(1, w), 0.045, 0x7fffd9, 0x0d8463, 64)
    for (let i = 0; i < 21; i++) {
      const w = (i + 0.5) / 21
      const anchor = shape(0.85, w)
      const tuft = joint(hinge, ...anchor.toArray())
      tuft.rotation.y = -(w - 0.5) * PI
      const strand = joint(tuft)
      if (i % 2 === 0) {
        vein(hinge, (u) => shape(u, w).add(v(0, -0.06 - 0.18 * sin(u * PI), 0)), 0.008, 0x42dd9b, 0x096439)
      }
      hairs.push(strand)
      const h = 0.22 + 0.29 * sin(PI * w) + 0.038 * sin(i * 15)
      vein(
        strand,
        (u) => v(0.08 * sin(PI * u) - 0.17 * u * u, h * u, 0.02 * u),
        (u) => 0.041 * (1 - u) ** 0.75 + 0.002,
        0xffdf88,
        0xb66108,
      )
      vein(
        hinge,
        (u) => shape(u, w),
        (u) => 0.004 + 0.01 * u,
        0xd9ee63,
        0x735300,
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
    for (const { hinge, hairs } of halves) {
      hinge.rotation.z =
        0.07 +
        0.035 * cos(tau * t) -
        0.27 * flare +
        0.794 * bite +
        swallow * (0.036 + 0.021 * sin(14 * tau * t))
      hairs.forEach((strand, i) => {
        strand.rotation.z = 0.14 * sin(tau * t - i * 0.63) - 0.81 * flare + 0.57 * bite
        strand.scale.y = 1 + 0.31 * flare - 0.45 * bite
      })
    }
  }
}

function veil(root) {
  holdfast(root, 0x32154e, 0xd153c9)
  const pivot = joint(root, 0, 0.12, 0)
  const fringe = []
  const fan = (u, w) => {
    const a = -0.97 + 1.68 * w + 0.245 * u
    const l = u * (1.96 + 0.23 * sin(PI * w) + 0.064 * cos(29 * w))
    return v(
      l * sin(a) * 0.83 - 0.28 * sin(u * PI),
      l * cos(a) + 0.16 * u,
      0.28 * sin(w * 11 + u * 3) * u + 0.12 * sin(w * 18) * u,
    )
  }
  // A reticulated fan has actual openings between the branching ribs.
  for (let i = 0; i <= 36; i++) {
    const w = i / 36
    const major = i % 4 === 0
    vein(
      pivot,
      (u) => fan(u, w),
      (u) => (major ? 0.042 : 0.023) * (1 - 0.67 * u),
      major ? 0x93339a : 0xab46d1,
      major ? 0x390a49 : 0x3b0646,
      22,
    )
    if (major) {
      vein(pivot, (u) => fan(u, w).add(v(0, 0, 0.018)), 0.01, 0xd5ff66, 0x68ab12)
      const start = fan(1, w)
      const branch = joint(pivot, ...start.toArray())
      const length = 0.22 + 0.29 * w
      const curve = (u) => v(length * u, 0.12 * sin(PI * u) - 0.14 * u, 0.07 * sin(w * 8) * u)
      vein(branch, curve, (u) => 0.017 - 0.009 * u, 0xccfa3a, 0x6d9904)
      const gland = joint(branch, ...curve(1).toArray())
      sheet(
        gland,
        15,
        12,
        (u, s) => {
          const r = 0.065 * sin(PI * u) ** 0.6 * (0.5 + 0.85 * u)
          return v(r * cos(s * tau), -0.185 * u, r * sin(s * tau))
        },
        (u) => mix(0x5ba900, 0xefff58, u),
        0x79ba06,
      )
      fringe.push({ gland, branch })
    }
  }
  for (let i = 0; i < 15; i++) {
    vein(
      pivot,
      (w) => fan(0.21 + i * 0.056 + 0.017 * sin(w * PI * 36 + i * PI), w),
      0.009 + 0.003 * sin(i),
      0xc844db,
      0x470855,
      76,
    )
  }
  stalk(
    pivot,
    [
      [0, 0, 0],
      [-0.14, 0.33, 0],
      [-0.11, 0.71, 0],
      [0.03, 1.05, 0],
    ],
    (u) => 0.114 * (1 - u) + 0.02,
    0x81248d,
    0x330933,
  )
  const poison = veilSpray(root, fringe)
  return (t, active) => {
    const lash = active ? pulse(t, 0.26, 0.437, 0.485, 0.73) : 0
    const wind = active ? pulse(t, 0.035, 0.23, 0.26, 0.42) : 0
    pivot.rotation.z = 0.18 + 0.035 * sin(t * tau) + wind * 0.32 - lash * 0.42
    pivot.rotation.x = 0.74 * lash - 0.25 * wind
    pivot.rotation.y = -0.17 + 0.15 * lash + 0.061 * cos(t * tau)
    for (const [i, { gland, branch }] of fringe.entries()) {
      branch.rotation.z = 0.11 * sin(t * tau + i * 0.51) + 0.13 * lash
      gland.scale.setScalar(
        1 - (active ? 0.76 * pulse(t, 0.35 + i * 0.008, 0.46 + i * 0.008, 0.57, 0.84 + i * 0.015) : 0),
      )
    }
    poison(active ? t : 0)
  }
}

function snapreed(root) {
  holdfast(root, 0x123071, 0x54f9fb)
  const stem = joint(root)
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
  )
  const fins = []
  for (const sign of [-1, 1]) {
    for (let i = -1; i <= 1; i++) {
      const hinge = joint(stem, -0.54, 1.26, i * 0.055)
      const h = 1.63 - 0.32 * abs(i)
      const pad = joint(hinge)
      const line = (u) => v(h * u, sign * (0.13 * sin(PI * u) + 0.055 * u), i * 0.43 * u)
      const leaf = blade(pad, {
        axis: line,
        width: (u) => (0.315 - 0.09 * abs(i)) * sin(u * PI) ** 0.79,
        base: 0x10285c,
        tip: 0x006dfa,
        rim: 0x5fffff,
        curl: 0.52,
        ripple: 0.17,
        twist: 0.63 * i,
        glow: 0x00133f,
      })
      vein(leaf, line, (u) => 0.027 - 0.022 * u, 0xb5ffff, 0x01e8fb)
      fins.push({ sign, i, hinge, pad })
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
  const fire = pressureWave(root)
  return (t, active) => {
    const prep = active ? pulse(t, 0.06, 0.27, 0.31, 0.39) : 0
    const snap = active ? pulse(t, 0.305, 0.39, 0.45, 0.67) : 0
    const back = active ? pulse(t, 0.45, 0.55, 0.56, 0.81) : 0
    stem.rotation.z = 0.03 * sin(t * tau) + 0.38 * prep + 0.16 * back - 0.042 * snap
    for (const { sign, i, hinge, pad } of fins) {
      hinge.rotation.z = sign * (0.458 + 0.032 * sin(t * tau + i) + 0.244 * prep - 0.492 * snap + 0.11 * back)
      pad.scale.y = 1 - 0.86 * snap
    }
    fire(active ? t : 0)
  }
}

function sunwell(root) {
  holdfast(root, 0x090e49, 0xf5a342)
  const ribs = []
  for (let i = 0; i < 8; i++) {
    const sector = joint(root, 0, 0.07, 0)
    sector.rotation.y = (i * tau) / 8
    const gill = joint(sector)
    ribs.push(gill)
    function lobe(u, w) {
      const a = (w - 0.5) * 0.78
      const r = 0.205 + 0.6 * pow(sin(PI * u), 1.7) + 0.052 * cos(u * tau * 2)
      const theta = a + 0.43 * sin(PI * u) + 0.22 * u
      return v(r * cos(theta), u * (1.86 + 0.31 * sin(w * PI) + 0.07 * cos(i * 11)), r * sin(theta))
    }
    sheet(
      gill,
      42,
      22,
      lobe,
      (u, w) => {
        const accent = pow(abs(w * 2 - 1), 5)
        const shade = mix(0x080c32, 0x3b55a0, 0.47 + 0.24 * cos(w * 27) + 0.19 * sin(u * 40 + w * 7))
        return shade.lerp(rgb(0x9bc2ff), 0.45 * accent)
      },
      0x020628,
    )
    for (let k = 0; k < 5; k++) {
      const w = 0.04 + 0.23 * k
      vein(
        gill,
        (u) => lobe(u, w).multiply(v(0.91, 1, 0.91)),
        (u) => 0.01 + 0.047 * sin(u * PI),
        0xffb630,
        0xfa5c02,
        26,
      )
    }
    vein(gill, (u) => lobe(u, 0), 0.014, 0xffda59, 0xff5501, 26)
    for (let j = 0; j < 8; j++) {
      const u = 0.29 + j * 0.076
      const pt = lobe(u, 0.43 + 0.19 * sin(i + j * 23))
      const pore = oval(gill, pt.toArray(), [0.023, 0.059, 0.033], 0x070818, 0x05011a)
      pore.rotation.y = -Math.atan2(pt.z, pt.x)
    }
  }
  const pulseWater = sunPulse(root)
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
    pulseWater(a)
  }
}

function orchid(root) {
  holdfast(root, 0x66184c, 0xf54a8b)
  const petals = []
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4
    const holder = joint(root, 0, 0.135, 0)
    holder.rotation.y = a
    const h = i < 9 ? 1.12 : 0.73
    const petal = blade(holder, {
      axis: (u) => v(h * u, 0.12 * u + 0.32 * sin(PI * u) + 0.095 * u * u, 0.13 * sin(u * PI)),
      normal: v(0, 1, 0),
      width: (u) => h * 0.42 * pow(sin(u * PI), 0.64),
      base: 0xff593b,
      tip: 0x921250,
      rim: 0xff89ba,
      glow: 0x4d051d,
      curl: 0.55,
      ripple: 0.23,
      twist: 0.21 * sin(a),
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
    const p = curve.getPoint(u),
      a = curve.getTangent(u)
    const s = w * 2 - 1,
      size = 0.34 * pow(sin(PI * u), 0.75) + 0.015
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
    (u, w) => mix(0x70104b, 0xf32b71, 0.44 + 0.19 * sin(w * 32 + u * 6) + 0.24 * cos(u * 32 + w * 4)),
    0x39021c,
  )
  for (const w of [0, 0.23, 0.5, 0.77, 1]) {
    vein(
      bend,
      (u) => shape(u, w),
      (u) => 0.006 + 0.008 * sin(PI * u),
      0xff759b,
      0x9a092b,
      40,
    )
  }
  const lure = joint(bend, 0.85, 1.39, 0)
  vein(bend, (u) => v(0.85, 1.45 - 0.2 * u, 0), 0.014, 0xff7299, 0x912353)
  sheet(
    lure,
    22,
    16,
    (u, w) => {
      const r = 0.139 * pow(sin(PI * u), 0.62) * u * 1.4
      return v(r * cos(w * tau), -0.39 * u, r * sin(w * tau))
    },
    (u) => mix(0x00ebdb, 0xfaffd3, u),
    0x1cdec4,
  )
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16
    vein(
      root,
      (u) => v(0.27 * cos(a) * u, 0.16 + 0.44 * u, 0.27 * sin(a) * u),
      (u) => 0.022 - 0.012 * u,
      0xffdd98,
      0xff6322,
    )
  }
  const open = bloom(lure)
  return (t, active) => {
    const a = active ? t : 0
    const reach = beckon(a)
    const pull = drawBack(a)
    const close = shut(a)
    bend.rotation.z = 0.033 * sin(tau * t) - 0.459 * reach + 0.5 * pull
    bend.rotation.y = 0.09 * cos(tau * t) - 0.18 * reach
    bend.scale.y = 1 + 0.085 * reach - 0.214 * pull
    lure.rotation.z = -bend.rotation.z + 0.15 * sin(2 * tau * t)
    lure.scale.y = 1 + 0.16 * reach
    open(a)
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

export function createModel(index) {
  const root = new T.Group()
  const [name, role, description, build, height] = species[index]
  root.name = name.replaceAll(' ', '')
  const pose = build(root)
  pose(0, false)
  return { root, pose, height, name, role, description }
}
