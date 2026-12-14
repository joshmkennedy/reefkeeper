import * as T from 'three'
import { Surface, wave, scales, membrane, seeded, type Ring, type Point } from '../marine.ts'
import { tube as sweep } from './geometry.ts'

const { sin, cos, PI, abs, pow } = Math
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = T.MathUtils.smoothstep
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
const palettes = [
  null,
  {
    ink: 0x0d253a,
    back: 0x165670,
    plate: 0x388898,
    side: 0x438d9f,
    belly: 0xa0c1b8,
    fin: 0x254f68,
    edge: 0xfbb546,
    light: 0xffcf54,
    hot: 0xffda72,
    iris: 0xffb936,
    mouth: 0x501b29,
  },
  {
    ink: 0x071321,
    back: 0x182c46,
    plate: 0x375067,
    side: 0x315268,
    belly: 0x75959c,
    fin: 0x142036,
    edge: 0xa52c39,
    light: 0xff2c22,
    hot: 0xff6e38,
    iris: 0xff391b,
    mouth: 0x681326,
  },
  {
    ink: 0x150f20,
    back: 0x322137,
    plate: 0x6d4141,
    side: 0x83443a,
    belly: 0x916851,
    fin: 0x351829,
    edge: 0xce4927,
    light: 0xff5116,
    hot: 0xffb62e,
    iris: 0xff831c,
    mouth: 0x8c211a,
  },
  {
    ink: 0x08091a,
    back: 0x171032,
    plate: 0x413365,
    side: 0x392558,
    belly: 0x66527c,
    fin: 0x231438,
    edge: 0x9858d6,
    light: 0xb677ff,
    hot: 0x91edff,
    iris: 0xc4faff,
    mouth: 0x721046,
  },
]
const ice = 0xe5edc9
const bone = 0xae9874
const black = 0x02020c
const specs = [
  null,
  [0.6, 0.156, 0.215, 0.12, 0.022, 0.007, 0.185, 0.21],
  [0.68, 0.174, 0.224, 0.185, 0.06, 0.051, 0.22, 0.265],
  [0.54, 0.239, 0.305, 0.24, 0.092, 0.079, 0.136, 0.19],
  [0.66, 0.207, 0.267, 0.205, 0.136, 0.11, 0.098, 0.213],
]

export function buildDart(rank: number) {
  const c = palettes[rank]!,
    random = seeded(284 + rank)
  const [nose, width, depth, chin, gap, fLength, hinge, eyeBase] = specs[rank]!
  const heavy = rank === 3,
    abyss = rank === 4,
    mild = rank === 1
  const body = new Surface(),
    jaw = new Surface(),
    fins = new Surface()
  const snout = nose - hinge
  const eyeZ = eyeBase + 0.115
  const jawY = -0.076
  function section(z: number) {
    const t = (z + 0.52) / (nose + 0.52)
    const profile = Math.max(0.0001, sin(PI * mix(0, 0.985, t))) ** (heavy ? 0.6 : 0.83)
    const shoulder = 0.22 + 0.92 * smooth(t, 0.03, 0.62)
    const bulk = profile * shoulder + 0.145 * (1 - t)
    const head = smooth(z, hinge - 0.17, nose)
    const w = width * bulk + 0.032 * head
    const high = depth * bulk + 0.022 + 0.021 * head
    const low = -depth * bulk * 0.88 - 0.025
    const u = (z - hinge) / snout
    const lip = jawY + 0.067 * sat(u) - 0.02 * sin(PI * sat(u)) + (mild ? 0.01 : 0)
    const base = mix(low, lip, smooth(z, hinge - 0.052, hinge + 0.035))
    return { w, high, low, base, lip, u }
  }
  function sat(x: number) {
    return Math.min(1, Math.max(0, x))
  }
  function flank(s: number, z: number, y: number, off = 0): Point {
    const { w, high, base } = section(z)
    const k = (y - base) / (high - base)
    const a = 2 * sat(k) - 1
    const flat = smooth(z, hinge - 0.09, hinge + 0.08)
    const f = Math.sqrt(Math.max(0.002, 1 - a * a))
    return [s * (w * mix(f, pow(f, 0.49), flat) + off), y, z]
  }
  function blade(
    surface: Surface,
    a: Point,
    b: Point,
    d: Point,
    r: number,
    base: number,
    edge: number,
    glow = 0.12,
    ratio = 0.5,
  ) {
    sweep(surface, [a, b, d], [r, r * 0.59, 0.0002], [base, base, edge], [0.04, 0.16, glow], 7, ratio)
  }
  // The palate, cheek and back share a continuous surface. Flatten the
  // ventral half of the snout where the lower mandible separates.
  const rings: Ring[] = []
  for (let j = 0; j <= 76; j++) {
    const z = mix(-0.52, nose, j / 76)
    const { w, high, base } = section(z)
    rings.push([[0, (high + base) * 0.5, z], w, c.side, 0.09, (high - base) * 0.5])
  }
  rings.push([[0, 0.014, nose + 0.012], 0, c.ink])
  body.sweep(rings, 52, (p, color, a, row) => {
    const z = p.z,
      t = sin(a),
      h = smooth(z, hinge - 0.09, hinge + 0.08)
    if (row < 77) {
      p.x *= mix(1, pow(Math.max(0.001, abs(cos(a))), -0.51), h)
    }
    const border = 0.025 * sin(26 * z + sin(7 * t))
    const stripe = t + border + 0.075 * sin(z * 6)
    if (t < -0.33) color.setHex(h > 0.6 ? c.ink : c.belly)
    if (t > 0.23 + border) color.setHex(c.back)
    if (t > 0.66 + border) color.setHex(c.ink)
    if (abs(stripe - 0.01) < 0.123 && z < hinge - 0.055) color.setHex(mild ? 0xffb73c : c.ink)
    if (z > hinge - 0.06 && t < 0.1) color.setHex(c.back)
    if (z > hinge && t < -0.68) color.setHex(black)
    const chevron = cos((z + 0.075 * t) * 50)
    if (z < hinge && t > 0.12 && chevron > 0.25) color.lerp(new T.Color(c.plate), 0.4)
    const grain = cos(a * 26 + PI * row)
    p.x *= 1 + 0.012 * grain
    color.multiplyScalar(0.84 + 0.32 * random() + 0.075 * grain)
  })
  // Connect the arched tooth rows to the underside of the snout.
  const palate: Ring[] = []
  for (let j = 0; j <= 26; j++) {
    const z = hinge + (snout * j) / 26
    const { w, lip } = section(z)
    palate.push([[0, lip + 0.029, z], w * 0.91, c.ink, 0.048, 0.032])
  }
  body.sweep(palate, 24)
  const jawPath: Ring[] = []
  for (let j = 0; j <= 29; j++) {
    const t = j / 29
    const z = hinge - 0.052 + t * (snout + 0.062)
    const { w, lip, u } = section(Math.min(nose, z))
    const y = lip - gap * sat(u) ** 0.75
    const thick = mix(chin * 0.54, chin * 0.21, t)
    jawPath.push([[0, y - thick * 0.81, z], w * (0.9 + 0.16 * t), c.plate, 0.09, thick])
  }
  jawPath.push([[0, jawPath.at(-1)![0][1], nose + 0.025], 0, c.back])
  jaw.sweep(jawPath, 32, (_p, color, a) => {
    if (sin(a) > 0.25) color.setHex(sin(a) > 0.56 ? c.mouth : c.ink)
    if (sin(a) < -0.34) color.setHex(c.belly)
    color.multiplyScalar(0.75 + random() * 0.36)
  })
  for (const s of [-1, 1]) {
    // Two ridged gum lines and inward-curving tooth rows follow the arch.
    const upper: Point[] = [],
      lower: Point[] = []
    for (let j = 0; j < 15; j++) {
      const t = j / 14
      const z = hinge + t * snout
      const { w, lip } = section(z)
      upper.push([s * w * 0.87, lip + 0.012, z])
      lower.push([s * w * 0.86, lip - gap * t ** 0.75 - 0.012, z])
    }
    const rs = upper.map((_, j) => 0.009 + sin((PI * j) / 14) * 0.006)
    sweep(body, upper, rs, mild ? c.ink : c.mouth, 0.11)
    sweep(jaw, lower, rs, c.ink, 0.06)
    for (const bottom of [false, true]) {
      const n = heavy ? 8 : abyss ? 14 : 10
      for (let i = 0; i < n; i++) {
        const t = 0.091 + 0.881 * ((i + (bottom ? 0.39 : 0)) / n)
        const z = hinge + t * snout
        const { w, lip } = section(z)
        const fang = i === n - 2 || (abyss && i % 4 === 1)
        const y = lip - (bottom ? gap * t ** 0.75 + 0.008 : -0.008)
        const len =
          fLength * (0.41 + 0.56 * t) * (0.74 + 0.33 * random()) * (fang ? 1.68 : 1) * (bottom ? 0.83 : 1)
        const r = mild ? 0.003 : heavy ? 0.021 : fang ? 0.015 : 0.011
        const d = bottom ? 1 : -1
        const x = w * s * (bottom ? 0.81 : 0.88)
        sweep(
          bottom ? jaw : body,
          [
            [x, y, z],
            [x * 1.025, y + d * len * 0.47, z - 0.002],
            [x * 0.93, y + d * len, z - len * 0.29],
          ],
          [r, 0.61 * r, 0],
          [bone, ice, 0xfff9d8],
          [0.18, 0.22, 0.42],
          6,
          heavy ? 1.1 : 0.77,
        )
      }
    }
    // Socket and brow run against the line of the jaw.
    const eyeY = depth * 0.4
    function eyeLine(z: number) {
      return eyeY + (eyeZ - z) * (mild ? 0.14 : 0.32)
    }
    const almond = (
      surface: Surface,
      length: number,
      r: number,
      offset: number,
      col: number,
      gain: number,
    ) => {
      const arr: Point[] = [],
        radii = []
      for (let i = 0; i <= 10; i++) {
        const u = i / 10,
          z = eyeZ + (u - 0.5) * length
        arr.push(flank(s, z, eyeLine(z), offset))
        radii.push(r * sin(PI * u) ** 0.65)
      }
      sweep(surface, arr, radii, col, gain, 9, 0.84)
    }
    almond(body, mild ? 0.166 : 0.213, 0.057, 0.001, black, 0.01)
    almond(body, mild ? 0.112 : 0.144, mild ? 0.046 : 0.023, 0.041, c.iris, mild ? 0.71 : 3.5)
    almond(
      body,
      mild ? 0.066 : 0.071,
      mild ? 0.027 : 0.011,
      mild ? 0.077 : 0.06,
      mild ? black : c.hot,
      mild ? 0.02 : 5.4,
    )
    const brow: Point[] = [],
      radii = []
    for (let i = 0; i <= 13; i++) {
      const u = i / 13,
        z = eyeZ - 0.187 + 0.298 * u
      brow.push(flank(s, z, eyeLine(z) + 0.05, 0.023 + 0.02 * (1 - u) ** 4))
      radii.push((0.017 + 0.023 * sin(u * PI)) * (1 - u ** 7) * (mild ? 0.65 : 1))
    }
    sweep(body, brow, radii, c.plate, 0.14, 9, 0.87)
    // Iridescent gill slits cut through the collar.
    const gills = mild ? 2 : 3
    for (let j = 0; j < gills; j++) {
      const base = hinge - 0.045 - 0.052 * j
      const arr: Point[] = [],
        edge: Point[] = [],
        radii = []
      for (let k = 0; k <= 10; k++) {
        const u = k / 10,
          z = base - 0.034 * sin(u * PI) + 0.072 * u
        const y = depth * mix(0.95, -0.55, u)
        arr.push(flank(s, z, y, 0.006))
        edge.push(flank(s, z - 0.018, y, 0.006))
        radii.push((0.012 + 0.003 * j) * sin(PI * u) ** 0.68)
      }
      sweep(body, arr, radii, c.light, mild ? 0.36 : 1.9, 7)
      sweep(
        body,
        edge,
        radii.map((x) => x * 1.27),
        c.ink,
        0.05,
        6,
      )
    }
    if (abyss) {
      for (let i = 0; i < 2; i++) {
        const z = eyeZ - 0.088 - i * 0.065,
          y = eyeLine(z) - 0.059
        body.oval(flank(s, z, y, 0.014), [0.013, 0.013, 0.023], c.hot, 3.8)
      }
    }
    // Staggered shield scales with broken luminous tips.
    const count = heavy ? 8 : 10
    for (let i = 0; i < count; i++) {
      const u = i / count,
        z = hinge - 0.18 - u * (hinge + 0.255)
      const { w, high } = section(z)
      const k = 1 - 0.57 * u
      const ax = flank(s, z, 0.25 * high, 0.004)
      const bx = flank(s, z - 0.044, 0.13 * high, 0.01)
      const cx = flank(s, z - 0.13, high * 0.12, (heavy ? 0.053 : 0.021) * k)
      blade(body, ax, bx, cx, (heavy ? 0.055 : 0.027) * k, c.plate, c.back, 0.08, 1.21)
      if (!mild) {
        const spot = flank(s, z, -0.017, 0.008)
        body.oval(spot, [0.007, 0.007 * k, 0.019 * k], i % 3 === 0 ? c.hot : c.light, abyss ? 2 : 1.18, 6)
      }
      if (heavy && i < 6) {
        blade(
          body,
          flank(s, z, 0.55 * high),
          [s * (w + 0.022), high * 0.82, z - 0.061],
          [s * (w + 0.082), high * 1.12, z - 0.153],
          0.05 * k,
          0x613536,
          0xe79b56,
          0.28,
          0.96,
        )
      }
    }
  }
  // A webbed fin is a sequence of tapered ray profiles with darker folds.
  function sail(
    root: (u: number) => Point,
    edge: (u: number) => Point,
    n: number,
    base: number,
    tip: number,
    brightness = 0.28,
  ) {
    for (let i = 0; i < n; i++) {
      const a = root(i / n),
        b = edge(i / n),
        e = root((i + 1) / n),
        f = edge((i + 1) / n)
      const vertices: Ring[] = []
      for (let j = 0; j <= 10; j++) {
        const t = j / 10
        const x = a.map((r, k) => mix(r, b[k], t)),
          y = e.map((r, k) => mix(r, f[k], t))
        const p = x.map((r, k) => (r + y[k]) * 0.5) as Point
        const turn = new T.Vector3().fromArray(y).sub(new T.Vector3().fromArray(x))
        const span = turn.length() * 0.51
        const stripe = j >= 9 ? tip : j >= 7 ? c.plate : base
        vertices.push([p, Math.max(0.001, span), stripe, j >= 9 ? brightness : 0.1, 0.004])
      }
      // Orient adjacent cross-sections across the fin membrane.
      fins.sweep(vertices, 8, (p, col, a, j) => {
        const t = j / 10
        const x = b.map((r, k) => mix(root(i / n)[k], r, t)),
          y = f.map((r, k) => mix(root((i + 1) / n)[k], r, t))
        const ax = new T.Vector3().fromArray(y).sub(new T.Vector3().fromArray(x)).normalize()
        const normal = v(...b)
          .sub(v(...root(i / n)))
          .cross(ax)
          .normalize()
        p.set(...vertices[j][0])
          .addScaledVector(ax, vertices[j][1] * cos(a))
          .addScaledVector(normal, 0.003 * sin(a))
        col.multiplyScalar(0.72 + 0.18 * cos(2 * a) + 0.2 * random())
      })
    }
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        a = root(u),
        b = edge(u)
      const mid = a.map((r, k) => mix(r, b[k], 0.76)) as Point
      blade(body, a, mid, b, i === 0 ? 0.012 : 0.005, base, tip, brightness, 1)
    }
  }
  const end = heavy ? -0.815 : abyss ? -1.02 : -0.91
  for (const s of [-1, 1]) {
    // Lobes sweep out from a narrow caudal peduncle.
    const tailHeight = heavy ? 0.29 : abyss ? 0.34 : 0.258
    const tailEdge = (u: number): Point => [
      0.015 * sin(PI * u),
      s * tailHeight * ((1 - u) ** 1.05 + 0.01),
      mix(end, -0.674, u ** 0.72) + 0.023 * sin(u * PI),
    ]
    sail(
      (u) => [0, s * (0.047 - 0.046 * u), -0.433 - 0.133 * u],
      tailEdge,
      10,
      c.fin,
      c.edge,
      mild ? 0.47 : 0.37,
    )
    blade(body, [0, s * 0.026, -0.437], [0, s * 0.129, -0.66], tailEdge(0), 0.04, c.back, c.edge, 0.36, 0.86)
    const span = heavy ? 0.47 : abyss ? 0.48 : 0.365
    const wing = (u: number): Point => [
      s * (width * 0.7 + 0.045),
      -0.015 - 0.038 * u,
      hinge - 0.06 - 0.134 * u,
    ]
    const edge = (u: number): Point => [
      s * mix(span, width * 0.85, u),
      -0.067 - 0.089 * sin(PI * u),
      mix(-0.34, -0.236, u) + 0.028 * sin(PI * u),
    ]
    sail(wing, edge, 8, c.fin, c.edge, 0.36)
    blade(body, wing(0), [s * (width + 0.113), -0.025, -0.05], edge(0), 0.028, c.plate, c.edge, 0.39, 0.55)
    if (abyss) {
      for (let j = 0; j < 2; j++) {
        const path: Point[] = [],
          radii = []
        for (let i = 0; i <= 26; i++) {
          const u = i / 26
          const a = j ? edge(0.08) : tailEdge(0.03)
          path.push([
            a[0] + s * (0.1 * u + 0.06 * sin(7 * u) * u),
            a[1] + (j ? -0.08 : 0.05 * s) * sin(u * 4),
            a[2] - (j ? 0.78 : 0.44) * u,
          ])
          radii.push(0.022 * (1 - u) ** 0.83)
        }
        sweep(fins, path, radii, c.edge, 0.46, 7, 0.52)
      }
    }
  }
  const dorsalHeight = heavy ? 0.245 : abyss ? 0.18 : 0.145
  const dorsal = (u: number): Point => [0, section(0.149 - 0.537 * u).high * 0.88, 0.149 - 0.537 * u]
  const comb = (u: number): Point => {
    const p = dorsal(u)
    return [0, p[1] + dorsalHeight * (1 - 0.71 * u), p[2] - (0.16 + 0.038 * sin(PI * u))]
  }
  sail(dorsal, comb, 11, c.fin, c.edge, 0.49)
  for (let j = 0; j < 9; j++) {
    const u = j / 9,
      a = dorsal(u),
      b = comb(u)
    const h =
      (heavy ? 0.112 : abyss ? 0.118 : mild ? 0.021 : 0.061) * (1 - u * 0.6) * (0.86 + 0.31 * random())
    blade(
      body,
      a,
      [0, b[1] - 0.035, b[2] + 0.036],
      [0, b[1] + h, b[2] - h * 0.76],
      heavy ? 0.044 : 0.026,
      heavy ? 0x794038 : c.plate,
      heavy ? 0xfbb372 : c.edge,
      0.41,
      0.61,
    )
  }
  if (abyss) {
    const arr: Point[] = [],
      rs = []
    for (let i = 0; i <= 26; i++) {
      const u = i / 26
      arr.push([0, 0.22 + 0.27 * sin(PI * u * 0.87), 0.21 + 0.43 * u - 0.064 * sin(u * PI * 2)])
      rs.push(0.017 - 0.011 * u)
    }
    sweep(body, arr, rs, c.plate, 0.28)
    body.oval(arr.at(-1)!, [0.043, 0.059, 0.043], 0xffb960, 2.1, 13)
    body.oval([0, arr.at(-1)![1] - 0.034, 0.643], [0.029, 0.032, 0.029], 0xffefce, 3.4, 9)
  }
  const undulate = (x: number, _y: number, z: number, phase: number): Point => {
    const u = Math.max(0, 0.22 - z)
    const swing = 0.008 + u * u * (heavy ? 0.095 : 0.126)
    return [
      swing * sin(phase - 6.8 * u),
      0.021 * u * sin(phase * 0.999 - u * 5.2) + 0.014 * abs(x) * cos(phase + z * 4),
      0.023 * u * u * cos(phase - 6.8 * u),
    ]
  }
  const fish = new T.Group()
  const top = body.mesh(scales, undulate)
  const web = fins.mesh(membrane, undulate)
  web.material = membrane.clone()
  web.material.onBeforeCompile = membrane.onBeforeCompile
  web.material.side = T.DoubleSide
  web.material.opacity = 0.8
  const mandible = jaw.mesh(scales)
  mandible.geometry.translate(0, -jawY, -hinge)
  mandible.position.set(0, jawY, hinge)
  fish.add(top, web, mandible)
  return fish
}

export function dartMotion(fish: T.Group, rank: number) {
  const [skin, web, mandible] = fish.children
  const gape = [0, 0.012, 0.145, 0.234, 0.293][rank]
  return (t: number, attack: number) => {
    const phase = t * (rank === 3 ? 9.2 : rank === 4 ? 8.4 : 13.1) + attack * 1.5
    wave(skin, phase)
    wave(web, phase)
    mandible.rotation.x = 0.025 + 0.023 * sin(t * 3.8) + gape * attack
    fish.rotation.y = 0.052 * sin(phase + 1.3)
    fish.rotation.x = 0.038 * cos(t * 3) - 0.072 * attack
    fish.rotation.z = 0.049 * sin(t * 4.5) + 0.039 * sin(phase)
  }
}
