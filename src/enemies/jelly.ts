import * as T from 'three'
import {
  Surface,
  samplePigment,
  scales,
  seeded,
  tau,
  type Point,
  type Ring,
  instance,
  variantScale,
  type Living,
} from '../marine.ts'
import type { Variant } from '../game.ts'
import { list, tube, thorn } from './geometry.ts'
import type { Stage } from './progression.ts'

const { cos, sin, PI, pow, abs, max } = Math
const smooth = T.MathUtils.smoothstep
const polar = (a: number, r: number, y: number): Point => [r * sin(a), y, r * cos(a)]
const colors = [
  // Body, canal, lit margin, oral arm, light organ, shadow.
  [0x557ee0, 0xbda3ff, 0x87faff, 0xc595ec, 0xff936f, 0x4741b0],
  [0x098978, 0x20b287, 0xbeff90, 0x078879, 0xffaa32, 0x14444f],
  [0xb71719, 0xff4c14, 0xffb137, 0xb22a16, 0xffdf5c, 0x2b091c],
  [0x486ae5, 0x78e1ff, 0xbbf8ff, 0x553dae, 0x44fff0, 0x140932],
  [0x270e37, 0xd33071, 0xfb566b, 0x852253, 0xff9926, 0x110621],
]

const membrane = new T.MeshPhongMaterial({
  vertexColors: true,
  transparent: true,
  depthWrite: false,
  shininess: 88,
  specular: 0x678fae,
})
membrane.onBeforeCompile = (shader) => {
  samplePigment(shader)
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <color_fragment>',
    `
    float rim = pow(1.0-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.),2.1);
    diffuseColor.rgb *= vColor.rgb;
    diffuseColor.a *= min(.97,vColor.a + .50 * rim);
    totalEmissiveRadiance += vColor.rgb*(.26 + 1.65*rim) + vec3(.065,.14,.2)*rim;
  `,
  )
}

// Mark the adult bell without replacing the translucent edge shader.
const adultBell = membrane.clone()
adultBell.defines = { LARGE_PIGMENT: 1 }
adultBell.onBeforeCompile = (shader, renderer) => {
  membrane.onBeforeCompile(shader, renderer)
  shader.vertexShader =
    'attribute vec3 largePigment;\n' +
    shader.vertexShader.replace(
      '#include <color_vertex>',
      '#include <color_vertex>\nvColor.rgb = largePigment;',
    )
}

function build(k: Stage) {
  const glass = new Surface(),
    ribs = new Surface(),
    train = new Surface()
  let eye: T.Mesh | undefined
  const random = seeded(2410 + k)
  const [base, vein, lip, arm, light, shade] = colors[k]
  const radius = [0.47, 0.56, 0.43, 0.39, 0.57][k]
  const tall = [0.314, 0.31, 0.536, 0.656, 0.49][k]
  const lobes = [16, 12, 10, 4, 12][k]
  const moon = k === 0,
    kelp = k === 1,
    ember = k === 2,
    box = k === 3,
    abyss = k === 4

  function bell(a: number, t: number, extra = 0): Point {
    const c = cos(a * lobes),
      u = 1 - t
    let r = radius * cos(t * PI * 0.5)
    let y = tall * sin(t * PI * 0.5)
    if (box) {
      const corners = pow(pow(abs(sin(a)), 6) + pow(abs(cos(a)), 6), -1 / 6)
      r = radius * corners * (1 - 0.2 * t) * pow(max(0, 1 - t ** 7), 0.53)
      y = tall * t + 0.058 * c * u ** 4
    } else if (ember) {
      r *= 0.845 + 0.16 * sin(PI * t * 1.7 + 0.5) + 0.076 * c * u
      y += 0.067 * c * u ** 4
    } else {
      const waviness = moon ? 0.026 : kelp ? 0.1 : 0.061
      r *= 1 + waviness * c * u ** 2 + (abyss ? 0.073 * sin(PI * t * 2) : 0)
      y += (moon ? 0.021 : kelp ? 0.062 : 0.046) * c * u ** 4
      if (kelp) {
        r *= 1 - 0.11 * sin(1.75 * PI * t)
      }
    }
    return polar(a, r + extra, y)
  }
  const rows = box ? 32 : 24
  const edges = box ? 112 : lobes * 9
  const shell: Ring[] = list(rows + 1, (t) => [
    [0, t, 0],
    1,
    base,
    [0.33, 0.49, 0.51, 0.43, 0.81][k] + 0.12 * (1 - t) ** 7,
  ])
  const ivory = new T.Color(0xffe8b7)
  const adult = new T.Color()
  glass.sweep(
    shell,
    edges,
    (p, color, a, j) => {
      const t = j / rows
      const angle = PI / 2 + a
      p.set(...bell(angle, t))
      const spoke = 0.5 + 0.5 * cos(lobes * angle)
      const stripe = pow(spoke, kelp ? 3 : 7)
      const highlight = kelp ? 0xedc842 : vein
      color.lerp(new T.Color(highlight), stripe * (1 - t) * 0.78)
      color.lerp(new T.Color(lip), 0.78 * (1 - t) ** 14)
      color.lerp(new T.Color(shade), 0.35 * t * t)
      color.multiplyScalar(0.94 + random() * 0.12 + 0.05 * sin(33 * angle + j))
      // Six pale petals reach down from the top of the bell.
      const stripeWidth = 0.34 + 0.24 * sin(t * PI)
      const distance = abs(sin(angle * 3 + 0.28 * sin(t * tau)))
      const intensity = smooth(t, 0.08, 0.27) * (1 - smooth(distance, stripeWidth - 0.19, stripeWidth))
      glass.mark(adult.copy(color).lerp(ivory, intensity))
    },
    true,
  )
  // The canal network and the rim follow the exact scallops of the outer skin.
  const rim = list(edges + 1, (t) => bell(tau * t, 0))
  tube(ribs, rim, box ? 0.014 : 0.01, lip, 1.04, 7)
  for (let i = 0; i < lobes; i++) {
    const a = (tau * i) / lobes
    const b = a + PI / lobes
    const canal = list(21, (t) => bell(a, 0.016 + 0.97 * t, 0.002))
    tube(
      ribs,
      canal,
      list(21, (t) => (box ? 0.011 : moon ? 0.004 : 0.007) * (0.98 - 0.72 * t)),
      vein,
      moon ? 0.64 : 0.45,
      5,
    )
    const bead = bell(b, 0.048, 0.004)
    const s = moon ? 0.012 : box ? 0.026 : 0.019
    ribs.oval(bead, [s, s * 1.28, s], light, 1.72, 8)
    for (let j = 0; j < (moon ? 4 : 7); j++) {
      const a1 = b + (((random() - 0.5) * tau) / lobes) * 0.79
      const t = 0.08 + 0.36 * random() ** 2
      const rad = (0.004 + 0.009 * random()) * (1 - 0.72 * t)
      ribs.oval(bell(a1, t, 0.002), [rad, rad, rad], lip, 0.66, 6)
    }
    if (kelp || ember) {
      for (const s of [-1, 1]) {
        const fork = list(13, (t) => bell(a + s * (0.14 * sin(t * 2.1) + 0.049 * t), 0.41 - t * 0.369, 0.002))
        tube(ribs, fork, 0.004, kelp ? light : vein, 0.58, 5)
      }
    }
  }

  // Petals seen through the dome in the two shallow-water species.
  if (moon || kelp) {
    const n = moon ? 4 : 6
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n + 0.3
      const petal = list(28, (t) => {
        const b = 0.42 + t * (tau - 0.84)
        return polar(a + 0.42 * sin(b), 0.149 - 0.081 * cos(b), 0.212 + 0.033 * cos(b))
      })
      tube(
        ribs,
        petal,
        list(28, (t) => 0.012 + 0.011 * sin(PI * t)),
        light,
        0.52,
        9,
      )
      if (kelp) {
        tube(
          ribs,
          list(17, (t) => bell(a - 0.3, 0.42 + t * 0.53, 0.001)),
          list(17, (t) => 0.017 * sin(PI * t)),
          light,
          0.64,
          6,
          0.33,
        )
      }
    }
    ribs.oval([0, 0.092, 0], [0.109, 0.081, 0.109], moon ? 0xff7fb9 : 0xff8a26, 0.72, 16)
    ribs.oval([0, 0.094, 0], [0.164, 0.057, 0.164], shade, 0.11, 18)
  }

  // A crown of hot vents, with cooled plates around the mouth.
  if (ember) {
    for (let i = 0; i < 10; i++) {
      const a = ((i + 0.5) * tau) / 10
      const rise = 0.076 + 0.086 * (i % 2)
      const profile: Ring[] = [
        [bell(a, 0.038), 0.013, shade, 0.11],
        [bell(a, 0.21, 0.012), 0.072, 0x501927, 0.14, 0.043],
        [bell(a, 0.39, 0.025), 0.061, 0x712236, 0.18, 0.048],
        [bell(a, 0.52, 0.068), 0.048, 0xbd3219, 0.26],
        [polar(a, 0.302, 0.41 + rise * 0.65), 0.042, 0xf3440d, 0.66],
        [polar(a, 0.289, 0.45 + rise), 0.025, light, 1.28],
        [polar(a, 0.284, 0.469 + rise), 0.001, light, 1.42],
      ]
      ribs.sweep(profile, 9, (_p, c, a, j) => {
        c.multiplyScalar(0.72 + 0.24 * cos(3 * a) + 0.21 * random() + 0.055 * j)
      })
      const v = bell(a, 0.034, 0.024)
      ribs.oval(v, [0.046, 0.045, 0.046], shade, 0.18, 9)
      ribs.oval(bell(a, 0.034, 0.055), [0.022, 0.024, 0.022], light, 2.4, 10)
    }
    ribs.oval([0, 0.266, 0], [0.234, 0.235, 0.234], 0xff4211, 1.36, 18)
    for (let i = 0; i < 5; i++) {
      const a = (tau * i) / 5
      tube(
        ribs,
        list(18, (t) => polar(a + sin(t * PI) * 0.31, 0.138 + 0.06 * sin(PI * t), 0.54 - 0.47 * t)),
        0.014,
        light,
        1.16,
        7,
      )
    }
  }

  // Four suspended seams and a luminous, faceted inner organ.
  if (box) {
    const core: Ring[] = [
      [[0, -0.046, 0], 0, lip, 1.5],
      [[0, 0.26, 0], 0.161, 0x6358ef, 0.82],
      [[0, 0.34, 0], 0.117, 0x96ecff, 1.26],
      [[0, 0.579, 0], 0, 0xccfcff, 1.54],
    ]
    ribs.sweep(core, 5)
    for (let i = 0; i < 4; i++) {
      const a = ((i + 0.5) * PI) / 2
      const arc = list(21, (t) => bell(a, t * 0.974))
      tube(
        ribs,
        arc,
        list(21, (t) => 0.006 + 0.022 * (1 - t)),
        shade,
        0.18,
        7,
      )
      for (const s of [-1, 1]) {
        tube(
          ribs,
          list(18, (t) => bell(a + s * (0.055 + 0.28 * sin(PI * t)), t * 0.94, 0.002)),
          0.007,
          vein,
          0.88,
          5,
        )
      }
      const fin: Ring[] = [
        [polar(a, 0.627, -0.221), 0.001, lip, 1.2],
        [polar(a, 0.486, 0.013), 0.057, shade, 0.21, 0.038],
        [polar(a, 0.46, 0.169), 0.061, 0x392b69, 0.33, 0.058],
        [polar(a, 0.552, 0.407), 0.026, vein, 0.68, 0.034],
        [polar(a, 0.635, 0.519), 0, 0xffffff, 1.31],
      ]
      ribs.sweep(fin, 5)
      ribs.oval(polar(a, 0.484, 0.09), [0.036, 0.061, 0.036], light, 1.54, 8)
      tube(
        ribs,
        list(21, (t) => polar(a + tau * 0.25 * t, 0.092 + sin(t * PI) * 0.134, 0.5 - 0.46 * t)),
        0.006,
        lip,
        0.83,
        6,
      )
      const eye = i * PI * 0.5
      const v = polar(eye, 0.369, 0.193)
      ribs.oval(v, [i % 2 ? 0.036 : 0.074, 0.086, i % 2 ? 0.074 : 0.036], shade, 0.16, 12)
      ribs.oval(polar(eye, 0.392, 0.193), [0.018, 0.062, 0.018], light, 1.84, 10)
    }
  }

  if (abyss) {
    // A dark globe gives the iris depth from an oblique view.
    const socket = new Surface()
    socket.oval([0, 0.162, 0.453], [0.233, 0.211, 0.186], 0x170929, 0.17, 24)
    socket.oval([0, 0.163, 0.554], [0.169, 0.16, 0.102], 0xd5254c, 0.91, 24)
    socket.oval([0, 0.163, 0.592], [0.132, 0.137, 0.078], 0xff8e24, 1.32, 30, (_p, c, a, i) => {
      c.multiplyScalar(0.84 + 0.22 * sin(a * 15 + i) + random() * 0.24)
    })
    socket.oval([0, 0.16, 0.652], [0.037, 0.123, 0.028], 0x11051c, 0.04, 18)
    socket.oval([-0.051, 0.23, 0.658], [0.026, 0.022, 0.013], 0xffedcf, 2.1, 10)
    for (const s of [-1, 1]) {
      tube(
        socket,
        list(28, (t) => [
          (2 * t - 1) * 0.261,
          0.16 + s * 0.156 * sin(PI * t) ** 0.86 + 0.014 * cos(2 * PI * t),
          0.515 + 0.094 * sin(PI * t),
        ]),
        list(28, (t) => 0.009 + 0.032 * sin(PI * t)),
        0x45102d,
        0.22,
        8,
      )
    }
    for (let i = 0; i < 8; i++) {
      const a = (tau * i) / 8
      const pos = polar(a, 0.193, 0)
      const r = 0.022 + 0.011 * cos(3 * a)
      socket.oval([pos[0], 0.163 + pos[2] * 0.95, 0.585], [r, r, r], light, 1.2, 8)
    }
    eye = socket.mesh(scales)
    eye.name = 'socket'

    for (let i = 0; i < 12; i++) {
      const a = ((i + 0.5) * tau) / 12
      const high = i % 3 === 1
      const blade: Ring[] = [
        [bell(a, 0.13), 0.042, 0x420e34, 0.21],
        [bell(a, 0.302, 0.018), 0.084, shade, 0.1],
        [bell(a, 0.443, 0.071), 0.064, 0x511137, 0.19],
        [polar(a + 0.047, high ? 0.482 : 0.608, high ? 0.607 : 0.493), 0.033, 0xa6164c, 0.25],
        [polar(a + 0.106, high ? 0.422 : 0.699, high ? 0.855 : 0.602), 0.001, 0xff9276, 0.84],
      ]
      ribs.sweep(blade, 7, (_p, c, a) => {
        c.multiplyScalar(0.78 + 0.37 * cos(3 * a))
      })
      const from = polar(a, 0.515, 0.021)
      thorn(
        ribs,
        from,
        polar(a, 0.486, -0.14),
        polar(a, 0.39, -0.272 - (i % 2) * 0.047),
        0.059,
        0x79204c,
        0xffcab2,
        0.88,
      )
    }
    ribs.oval([0, 0.16, 0], [0.413, 0.259, 0.417], shade, 0.09, 24)
  }
  // Oral arms fold back on themselves. The current pulls the loose ends aft.
  const oral = box ? 0 : moon ? 4 : kelp ? 5 : ember ? 6 : 8
  for (let i = 0; i < oral; i++) {
    const a = (i * tau) / oral
    const length = (moon ? 0.565 : kelp ? 0.93 : ember ? 0.716 : 1.04) * (0.83 + 0.29 * random())
    const pleats = moon ? 5 : kelp ? 7 : ember ? 4 : 8
    const n = pleats * 8 + 1
    const rings: Ring[] = list(n, (t, j) => {
      const fold = sin(tau * t * pleats + a)
      const spin = a + t * (moon ? 2.8 : kelp ? 3.4 : ember ? 1.29 : 2.27)
      const r = (moon ? 0.094 : kelp ? 0.146 : ember ? 0.155 : 0.184) + 0.029 * fold + 0.05 * sin(PI * t)
      const p = polar(spin, r, 0.069 - t * length)
      p[2] -= 0.264 * t * t
      const w =
        (moon ? 0.046 : kelp ? 0.086 : ember ? 0.066 : 0.086) *
        (0.58 + 0.36 * sin(PI * t)) *
        (1 - t ** 3) *
        (0.94 + 0.2 * fold)
      return [p, w, j % 8 < 3 ? vein : arm, 0.27, w * 0.48]
    })
    train.sweep(rings, 7, (_p, c, b) => {
      if (sin(b) > 0.64) {
        c.lerp(new T.Color(kelp ? light : lip), 0.62)
      }
    })
  }

  // Each bell has a different set of trailing structures, from silk to hooks.
  const count = [24, 18, 15, 4, 24][k]
  for (let i = 0; i < count; i++) {
    const a = (tau * (i + (box ? 0.5 : 0))) / count
    const main = i % (abyss ? 4 : 3) === 0
    const len =
      (moon ? 0.63 : kelp ? 0.96 : ember ? 0.8 : box ? 1.21 : 1.14) *
      (0.62 + random() * 0.47 + (main ? 0.16 : 0))
    const range = bell(a, 0)
    const seed = random() * tau
    const n = box || abyss ? 43 : 32
    const path = list(n, (t) => {
      const swing = sin(t * 7 + seed) * t
      const flare = sin(PI * t)
      const radius = Math.hypot(range[0], range[2])
      const r = box
        ? radius + 0.118 * sin(7 * t) + 0.051 * swing
        : abyss && main
          ? radius + 0.274 * flare - 0.12 * t + 0.074 * sin(7 * t)
          : ember
            ? radius + 0.15 * flare - 0.056 * t + 0.1 * swing
            : radius * (1 - 0.57 * t) + 0.038 * swing + (kelp ? 0.141 : 0.064) * flare
      const p = polar(a + 0.19 * swing + 0.21 * t, r, range[1] - len * t)
      p[2] -= (moon ? 0.37 : box ? 0.54 : 0.414) * t * t
      p[0] += 0.084 * sin(8 * t + seed) * t
      if (abyss && main) {
        const hook = smooth(t, 0.72, 1)
        p[1] += 0.281 * hook ** 2
        p[0] -= sin(a + 0.1) * 0.299 * hook
        p[2] -= cos(a + 0.1) * 0.299 * hook
      }
      return p
    })
    if (box) {
      for (const s of [-1, 1]) {
        const streamer: Point[] = path.map(([x, y, z], j) => {
          const t = j / (n - 1),
            b = 11 * t + seed
          return [x + s * 0.054 * cos(b), y, z + s * 0.054 * sin(b)]
        })
        tube(
          train,
          streamer,
          list(n, (t) => 0.015 * (1 - 0.78 * t)),
          s === 1 ? vein : 0x9981ff,
          0.92,
          6,
        )
      }
      tube(
        train,
        path,
        list(n, (t) => 0.035 * (1 - t ** 3)),
        arm,
        0.25,
        6,
        0.45,
      )
      const p = path[n - 1]
      thorn(train, path[n - 5], p, [p[0], p[1] - 0.134, p[2] - 0.083], 0.049, vein, 0xffffff, 1.41)
    } else if (abyss && main) {
      train.sweep(
        path.map((p, j) => [p, 0.06 * (1 - (0.79 * j) / n), j % 5 === 0 ? arm : shade, 0.21]),
        9,
      )
      for (let j = 4; j < n - 2; j += 3) {
        const r = 0.031 * (1 - (j / n) * 0.76)
        const p = path[j]
        train.oval(
          [p[0] + sin(a) * r * 1.86, p[1], p[2] + cos(a) * r * 1.86],
          [r, r, r],
          j % 2 ? lip : light,
          1.36,
          7,
        )
      }
      const p = path[n - 1]
      thorn(
        train,
        path[n - 4],
        p,
        [p[0] - 0.047 * sin(a), p[1] + 0.129, p[2] - 0.052 * cos(a)],
        0.038,
        0xff485f,
        0xffd6bc,
        1.16,
      )
    } else {
      const w = (moon ? 0.008 : kelp ? 0.009 : ember ? 0.015 : 0.012) * (main ? 1.3 : 1)
      const c = moon
        ? main
          ? lip
          : 0xec9afa
        : kelp
          ? main
            ? light
            : lip
          : ember
            ? vein
            : i % 2
              ? 0xd82175
              : 0xf94c54
      tube(
        train,
        path,
        list(n, (t) => w * (1 - 0.83 * t)),
        c,
        main ? 1.38 : 0.83,
        5,
      )
      if (ember || (kelp && main) || abyss) {
        for (let j = 4; j < n; j += ember ? 4 : 7) {
          const r = (ember ? 0.024 : 0.013) * (0.56 + 0.52 * random()) * (1 - (0.35 * j) / n)
          train.oval(path[j], [r, r * 1.28, r], j % 3 ? c : light, 1.47, 6)
        }
      }
    }
  }

  // The innermost tentacles collect in loose bundles. Each has a common
  // current, a few coiled branches and long fishing threads with free ends.
  const firstThread = train.vertexCount
  const strands: { end: number; lag: number; flutter: number; group: number }[] = []
  const extra = [14, 30, 45, 72, 70][k]
  const longest = [1.05, 1.48, 1.83, 2.42, 2.81][k]
  const silk = seeded(7481 + k)
  const tones = [
    [0x76d8ff, 0xb095ff, 0xff9be0, 0x8fe2ff],
    [0xffae47, 0x27978e, 0x7ecf85, 0xffda75],
    [0xff8839, 0xa22b36, 0xff4d21, 0xffbe4d],
    [0x6c71fa, 0x8762f6, 0x2fbfdc, 0x86ffff],
    [0xe03e7a, 0x70204c, 0x983cb3, 0xff8543],
  ][k]
  const bundles = [5, 6, 8, 8, 10][k]
  for (let i = 0; i < extra; i++) {
    const cluster = i % bundles
    const rank = Math.floor(i / bundles)
    const u = (cluster + 0.38) / bundles
    const group = u * tau
    const a = group + (((silk() - 0.5) * tau) / bundles) * 0.79
    const from = bell(a, 0)
    const anchor = rank % 3 === 0 ? 0.99 : 0.62 + 0.34 * silk()
    const leader = rank === 0
    const coiled = rank === 1 || rank === 4
    const length =
      longest * (leader ? (cluster === 1 ? 1 : 0.77 + 0.21 * silk()) : 0.23 + 0.61 * silk() ** 1.22)
    const phase = tau * silk()
    const flutter = 0.67 + 0.61 * silk()
    const twist = coiled ? 21 + 11 * silk() : 7 + 5 * silk()
    const pitch = (0.013 + 0.016 * silk()) * (coiled ? 1.33 : 0.86)
    const w = (leader ? 0.0106 : coiled ? 0.0086 : 0.0058) * (0.83 + 0.27 * silk()) * (0.87 + 0.061 * k)
    const c = tones[leader ? (cluster % 2 === 1 ? 3 : 0) : 1 + (i % 3)]
    const n = Math.ceil(17 + length * 15 + (coiled ? 22 : 0))
    const sweepAngle = 0.18 * sin(group * 2 + 0.51) + 0.105 * (silk() - 0.5)
    const rings: Ring[] = list(n, (t) => {
      const d = t * length
      const slack = smooth(t, 0, 0.42)
      const b = phase + twist * t
      const corkscrew = pitch * slack * (1 + 0.47 * sin(4 * d + group))
      const flare = 1 + (anchor - 1) * smooth(d, 0, 0.44)
      const fan = flare * (1 - 0.56 * smooth(d, 0, 1.63)) + 0.077 * sin(5 * d + group) * slack
      const drag = 0.125 * d + (0.226 * d * d) / (1 + 0.14 * d)
      const x = from[0] * fan + d * sweepAngle + corkscrew * cos(b) + 0.064 * sin(5 * d + group) * slack
      const y = from[1] - d + slack * (0.049 * sin(3.8 * d + group) + corkscrew * sin(b))
      const z = from[2] * fan - drag + corkscrew * sin(b) + 0.059 * sin(5.2 * d + group) * slack
      const stings = leader ? max(0, cos(52 * d + phase)) ** 5 : 0
      const taper = (1 - 0.37 * t) * (1 - 0.9 * smooth(t, 0.84, 1))
      return [
        [x, y, z],
        w * taper * (1 + 0.71 * stings),
        c,
        (leader ? 0.91 : coiled ? 0.55 : 0.35) + 0.67 * stings,
      ]
    })
    train.sweep(rings, leader ? 5 : 4)
    strands.push({ end: train.vertexCount, lag: phase, flutter, group })
  }

  const body = new T.Group()
  // Skirt and strands use the same opaque material and six synchronized morphs.
  const tentacles = train.mesh(scales)
  const dome = glass.mesh(membrane)
  dome.name = 'bell'
  const flex = [0.287, 0.312, 0.244, 0.212, 0.184][k]

  for (const part of [ribs.mesh(scales), tentacles, dome, eye]) {
    if (!part) {
      continue
    }
    const trailing = part === tentacles
    const geometry = part.geometry
    const p = geometry.getAttribute('position')
    const targets = Array.from(
      { length: trailing ? 6 : 3 },
      () => new T.BufferAttribute(new Float32Array(3 * p.count), 3),
    )
    let thread = 0
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      const d = trailing ? max(0, -y - 0.063) : 0
      const base = 1 - smooth(y, 0, tall)
      const tip = (1 - smooth(y, 0, 0.38 * tall)) * (1 - smooth(d, 0, 0.57))
      const canopy = (0.135 + 0.865 * base) * (1 - smooth(d, 0, 0.86))
      // A short power stroke cups the dome. The flexible rim follows a
      // separate arc during recovery and trails the rest of the bell.
      const draw = flex * (canopy - 0.58 * tip)
      targets[0].setXYZ(i, -x * draw, 0.104 * max(y, 0) - 0.044 * canopy, -z * draw)
      targets[1].setXYZ(i, -x * 0.58 * tip * flex, -0.069 * tip, -z * 0.58 * tip * flex)
      targets[2].setXYZ(i, x * 0.069 * tip, 0.042 * tip, z * 0.069 * tip)
      if (!trailing) {
        continue
      }

      const silkThread = i >= firstThread
      if (silkThread && i >= strands[thread].end) {
        thread++
      }
      const strand = silkThread ? strands[thread] : null
      const fall = smooth(d, 0, 1.49)
      const span = Math.min(d, 1.94)
      const bend = span * (strand?.flutter ?? 0.85)
      const az = Math.atan2(x, z)
      const group = strand?.group ?? az
      const offset = strand ? sin(strand.lag) * 0.6 : 0
      // Water holds the tips back as the body moves off. This compensation
      // also stops a long strand from bobbing rigidly with every stroke.
      targets[3].setXYZ(i, 0, -0.16 * fall, -0.072 * fall)
      for (let j = 0; j < 2; j++) {
        const a = j * PI * 0.5
        const stream = a - 2.78 * d + 0.44 * sin(group) + offset
        const ripple = a - 5.1 * d + group + offset
        targets[j + 4].setXYZ(
          i,
          0.098 * span * sin(stream) + 0.042 * bend * sin(ripple),
          0.041 * bend * cos(stream - 0.3) + 0.012 * bend * sin(ripple),
          0.069 * span * cos(stream + 0.68) + 0.042 * bend * sin(ripple + group),
        )
      }
    }
    geometry.morphTargetsRelative = true
    geometry.morphAttributes.position = targets
    part.updateMorphTargets()
    body.add(part)
  }

  // Clone only after baking the eye so the sockets share their morph buffers.
  if (eye) {
    for (let i = 1; i < 4; i++) {
      const side = eye.clone()
      side.rotation.y = (i * PI) / 2
      side.scale.set(0.67, 0.67, 0.94)
      side.position.y = 0.034
      body.add(side)
    }
  }
  return body.children
}

export function createJelly(k: Stage, variant: Variant, formScale: number, id = 0): Living {
  const { root, actor } = instance('jelly' + k, () => build(k))
  const size = variantScale(variant)
  const pitch = 0.246 + 0.074 * k
  const height = (1.14 + 0.183 * k) * size
  actor.scale.setScalar(size * formScale)
  if (variant === 'large') {
    const bell = actor.getObjectByName('bell') as T.Mesh
    bell.material = adultBell
  }

  const driftSpeed = [1.54, 1.48, 1.71, 1.24, 1.07][k]
  const period = [1.61, 1.89, 1.52, 2.14, 2.48][k]
  const stroke = [0.233, 0.247, 0.216, 0.204, 0.255][k]
  const cycle = (phase: number) => phase - Math.floor(phase)
  function close(phase: number) {
    const u = cycle(phase)
    return smooth(u, 0, stroke) * (1 - smooth(u, stroke, 0.749))
  }

  function animate(t: number) {
    const drift = t * driftSpeed + id * 2.9
    const beat = t / period + id * 0.293 + 0.021 * sin(drift * 0.69)
    const squeeze = close(beat),
      rim = close(beat - 0.066)
    const refill = cycle(beat - 0.23)
    const flick = smooth(refill, 0, 0.24) * (1 - smooth(refill, 0.24, 0.56))
    const coast = cycle(beat - 0.071)
    const lift = smooth(coast, 0, 0.312) * (1 - smooth(coast, 0.312, 0.977))
    const thrust = lift - 0.41
    for (const child of actor.children) {
      const w = (child as T.Mesh).morphTargetInfluences!
      w[0] = squeeze
      w[1] = rim
      w[2] = flick
      if (w.length > 3) {
        w[3] = thrust
        w[4] = cos(drift)
        w[5] = sin(drift)
      }
    }
    actor.rotation.x = pitch + 0.135 + 0.052 * sin(drift * 0.77) + 0.054 * rim
    actor.rotation.z = 0.058 * cos(drift * 0.57) + 0.019 * (squeeze - rim)
    actor.rotation.y = 0.119 * sin(drift * 0.37)
    const bob = 0.173 * thrust + 0.021 * sin(drift * 0.68)
    actor.position.y = height + size * formScale * (bob * cos(pitch) - 0.082 * thrust * sin(pitch))
    actor.position.z = size * formScale * (bob * sin(pitch) + 0.082 * thrust * cos(pitch))
  }
  animate(0)
  return { root, animate }
}
