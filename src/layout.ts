import { createCampaign } from './campaign.ts'
import { seeded32 } from './random.ts'

export type Point = { x: number; z: number }
type Shelf = Point & { radius: number }

export type Level = {
  id: 'temple' | 'kelp' | 'ember' | 'mirror' | 'crown'
  name: string
  description: string
  accent: string
  bounds: Point
  entries: Point[]
  seed: Point
  // Each route is a complete swim. Lanes contain each stretch of seabed once.
  routes: Point[][]
  lanes: Point[][]
  reefs: Shelf[]
}

// Sample the spline at roughly ten points per unit. Preserve the original
// sampling density at Sunken Temple so distances and targeting stay unchanged.
function lane(bends: [number, number][], subdivisions = 200): Point[] {
  const samples: Point[] = []
  const lengths = [0]
  let length = 0

  for (let i = 0; i < bends.length - 1; i++) {
    const a = bends[Math.max(0, i - 1)]
    const b = bends[i]
    const c = bends[i + 1]
    const d = bends[Math.min(bends.length - 1, i + 2)]

    for (let j = 0; j < subdivisions; j++) {
      const t = j / subdivisions
      const [x, z] = b.map(
        (v, k) =>
          v +
          0.5 *
            t *
            (c[k] - a[k] + t * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + t * (3 * (v - c[k]) + d[k] - a[k]))),
      )
      const prev = samples.at(-1)
      if (prev) {
        length += Math.hypot(x - prev.x, z - prev.z)
        lengths.push(length)
      }
      samples.push({ x, z })
    }
  }

  const steps = Math.round(length * 10)
  let next = 0
  const points = Array.from({ length: steps }, (_, index) => {
    while (lengths[next] < (length * index) / steps) {
      next++
    }
    return samples[next]
  })
  const [x, z] = bends.at(-1)!
  return [...points, { x, z }]
}

function join(...lanes: Point[][]) {
  return lanes.flatMap((points, i) => (i === 0 ? points : points.slice(1)))
}

// Place the landmark formations first. Fill gaps with a repeatable mix of
// smaller ledges, keeping open sand on either side of every swimmer.
function shelves(bounds: Point, lanes: Point[][], landmarks: [number, number, number][], seed: number) {
  const reefs: Shelf[] = []
  const shore = lanes.flatMap((points) => points.filter((_, i) => i % 4 === 0 || i === points.length - 1))

  function add(x: number, z: number, radius: number) {
    if (shore.some((p) => (x - p.x) ** 2 + (z - p.z) ** 2 < (radius + 2.2) ** 2)) {
      return
    }
    if (reefs.some((p) => (x - p.x) ** 2 + (z - p.z) ** 2 < (radius + p.radius + 0.5) ** 2)) {
      return
    }
    reefs.push({ x, z, radius })
  }

  const random = seeded32(seed)

  for (const [x, z, radius] of landmarks) {
    add(x, z, radius)
  }
  const count = Math.round((bounds.x * bounds.z) / 28) + 16
  for (let i = 0; i < 420 && reefs.length < count; i++) {
    const radius = 1.05 + random() * 1.65
    const x = (2 * random() - 1) * (bounds.x - radius)
    const z = (2 * random() - 1) * (bounds.z - radius)
    add(x, z, radius)
  }
  return reefs
}

type Course = Pick<Level, 'entries' | 'seed' | 'routes' | 'lanes'>
type LevelInfo = Omit<Level, keyof Course | 'reefs'>

// The menu and Next level use the metadata only. Atlas thumbnails need the
// course, but only a full survey or the active game needs the rock formations.
function defineLevel(
  info: LevelInfo,
  buildCourse: () => Course,
  formations: [number, number, number][],
  reefSeed?: number,
): Level {
  let course: Course | undefined
  let reefs: Shelf[] | undefined

  function chart() {
    return (course ??= buildCourse())
  }

  return {
    ...info,
    get entries() {
      return chart().entries
    },
    get seed() {
      return chart().seed
    },
    get routes() {
      return chart().routes
    },
    get lanes() {
      return chart().lanes
    },
    get reefs() {
      return (reefs ??=
        reefSeed === undefined
          ? formations.map(([x, z, radius]) => ({ x, z, radius }))
          : shelves(info.bounds, chart().lanes, formations, reefSeed))
    },
  }
}

function templeCourse(): Course {
  const temple = lane(
    [
      [-23, -6],
      [-19, -5.4],
      [-15.5, -5.9],
      [-12.5, -4.8],
      [-11.9, -1.7],
      [-14, 2.5],
      [-13.5, 6],
      [-9, 8.3],
      [-5.2, 6.2],
      [-4.7, 2.6],
      [-6.4, -3.6],
      [-4.1, -8],
      [1, -8.9],
      [5, -6.1],
      [5.6, -2.6],
      [3.4, 2],
      [4.8, 6.1],
      [8.8, 7.2],
      [12.5, 4.3],
      [13.1, 0.2],
      [16, -1.8],
      [19.1, -0.1],
      [19.9, 3.5],
      [22, 5],
    ],
    80,
  )

  return {
    entries: [temple[0]],
    seed: temple.at(-1)!,
    routes: [temple],
    lanes: [temple],
  }
}

function kelpCourse(): Course {
  // The current doubles back between the two long kelp ridges.
  const chasm = lane([
    [-22, -25],
    [-26, -20],
    [-23, -14],
    [-17, -12],
    [-12, -7],
    [-14, -1],
    [-20, 2],
    [-23, 9],
    [-19, 14],
    [-12, 14],
    [-6, 8],
    [-4, -2],
    [-3, -12],
    [2, -19],
    [9, -18],
    [12, -13],
    [8, -7],
    [6, -1],
    [11, 4],
    [19, 4],
    [24, 9],
    [23, 15],
    [16, 18],
    [15, 22],
    [21, 25],
  ])

  return {
    entries: [chasm[0]],
    seed: chasm.at(-1)!,
    routes: [chasm],
    lanes: [chasm],
  }
}

function emberCourse(): Course {
  // Both routes share the inlet and outlet. Sample each once so that the
  // paths stay coincident all the way up to the fork and after the merge.
  const inlet = lane([
    [-32, 2],
    [-32, -6],
    [-28, -10],
    [-23, -7],
    [-24, -2],
    [-22, -0.2],
    [-20, 0],
  ])
  const northRim = lane([
    [-20, 0],
    [-18, -0.4],
    [-16, -4],
    [-15, -12],
    [-11, -18],
    [-4, -21],
    [2, -19],
    [4, -14],
    [9, -11],
    [15, -13],
    [20, -9],
    [19, -4],
    [15, -1],
    [14, 2],
    [16, 3.6],
    [18, 4],
  ])
  const southRim = lane([
    [-20, 0],
    [-18, 0.4],
    [-17, 6],
    [-20, 12],
    [-17, 18],
    [-11, 21],
    [-5, 18],
    [-3, 13],
    [3, 12],
    [10, 16],
    [15, 15],
    [14, 9],
    [16, 4.4],
    [18, 4],
  ])
  const outlet = lane([
    [18, 4],
    [20, 4],
    [23, 5],
    [26, 10],
    [31, 9],
    [32, 3],
    [29, -2],
    [30, -8],
  ])
  const emberLanes = [inlet, northRim, southRim, outlet]

  return {
    entries: [inlet[0]],
    seed: outlet.at(-1)!,
    routes: [join(inlet, northRim, outlet), join(inlet, southRim, outlet)],
    lanes: emberLanes,
  }
}

function mirrorCourse(): Course {
  // The two shoals have different loop lengths. Survivors from either side
  // rise through the open channel between them.
  const westShoal = lane([
    [-32, -13],
    [-28, -18],
    [-20, -17],
    [-17, -10],
    [-22, -4],
    [-29, 0],
    [-31, 8],
    [-27, 16],
    [-20, 17],
    [-16, 10],
    [-15, 2],
    [-11, -3],
    [-7, -1],
    [-6, 6],
    [-10, 12],
    [-8, 17],
    [-3, 20],
    [-0.4, 18],
    [0, 16],
  ])
  const eastShoal = lane([
    [32, -13],
    [27, -18],
    [20, -16],
    [18, -10],
    [22, -5],
    [30, 1],
    [32, 9],
    [26, 15],
    [20, 14],
    [16, 8],
    [16, 1],
    [11, -5],
    [6, -2],
    [7, 5],
    [10, 10],
    [10, 17],
    [4, 20],
    [0.4, 18],
    [0, 16],
  ])
  const narrows = lane([
    [0, 16],
    [0, 10],
    [1, 3],
    [0, -5],
    [2, -12],
    [0, -19],
  ])
  const mirrorLanes = [westShoal, eastShoal, narrows]

  return {
    entries: [westShoal[0], eastShoal[0]],
    seed: narrows.at(-1)!,
    routes: [join(westShoal, narrows), join(eastShoal, narrows)],
    lanes: mirrorLanes,
  }
}

function crownCourse(): Course {
  // Three approaches, no common lane. The crown tips meet only at the seed.
  const westTrench = lane([
    [-36, -23],
    [-32, -17],
    [-35, -10],
    [-36, -3],
    [-31, 2],
    [-24, -1],
    [-22, -8],
    [-18, -13],
    [-13, -11],
    [-12, -5],
    [-16, 2],
    [-24, 8],
    [-26, 16],
    [-20, 21],
    [-12, 19],
    [-8, 15],
    [-4, 17],
    [0, 23],
  ])
  const heartTrench = lane([
    [0, -27],
    [6, -26],
    [10, -22],
    [6, -17],
    [0, -17],
    [-6, -22],
    [-10, -18],
    [-7, -11],
    [1, -7],
    [6, -2],
    [4, 4],
    [-2, 5],
    [-6, 2],
    [-8, 6],
    [-4, 10],
    [3, 11],
    [5, 16],
    [1, 19],
    [0, 23],
  ])
  const eastTrench = lane([
    [36, -23],
    [29, -21],
    [24, -16],
    [18, -18],
    [14, -13],
    [18, -8],
    [26, -11],
    [33, -9],
    [35, -2],
    [31, 4],
    [24, 5],
    [18, 1],
    [12, 4],
    [12, 10],
    [19, 12],
    [23, 17],
    [20, 23],
    [12, 26],
    [5, 24],
    [0, 23],
  ])
  const crownLanes = [westTrench, heartTrench, eastTrench]

  return {
    entries: crownLanes.map((lane) => lane[0]),
    seed: heartTrench.at(-1)!,
    routes: crownLanes,
    lanes: crownLanes,
  }
}

export const levels: Level[] = [
  defineLevel(
    {
      id: 'temple',
      name: 'Sunken Temple',
      accent: '#ff9b55',
      description: 'Follow one winding channel through the ruins.',
      bounds: { x: 27, z: 16 },
    },
    templeCourse,
    [
      [-25, -11, 2.6],
      [-21, -10, 1.4],
      [-17.5, -9.2, 1.3],
      [-13, -9, 2.3],
      [-9.2, -12.4, 2.6],
      [-24, -1.6, 2],
      [-22.3, 1.1, 1.55],
      [-18.5, -0.6, 1.55],
      [-16.7, -2.3, 0.95],
      [-9.1, 1.4, 1.15],
      [-19, 6.5, 2.5],
      [-24, 11.6, 2.3],
      [-16.3, 12.6, 2.45],
      [-7.5, 12.1, 1.55],
      [-2.7, 10.4, 1.4],
      [-1.3, 4.4, 1.45],
      [-1.1, -1.6, 2.35],
      [1.9, -3.4, 1.05],
      [0, -13, 1.65],
      [7.2, -12.4, 1.8],
      [11, -10, 2.3],
      [9.8, -5.8, 1.5],
      [8.1, 2, 1.25],
      [3.2, 11, 1.6],
      [11.8, 12, 2.55],
      [16.8, 8.2, 1.5],
      [23.6, 11, 2.1],
      [22.9, -3.4, 1.9],
      [17.5, -7, 2.2],
      [22, -11, 2.3],
      [15, -13, 1.35],
    ],
  ),
  defineLevel(
    {
      id: 'kelp',
      name: 'Kelp Chasm',
      accent: '#7ae4b2',
      description: 'Trace long switchbacks between two kelp ridges.',
      bounds: { x: 32, z: 31 },
    },
    kelpCourse,
    [
      [-10, -21, 3.1],
      [-9, -15, 2.2],
      [-9, 2, 2.1],
      [-15, 8, 2.5],
      [17, -18, 2.6],
      [19, -12, 3],
      [15, -7, 2],
      [1, 8, 2.7],
      [7, 13, 3.2],
      [8, 20, 2.6],
      [1, 25, 2.5],
    ],
    7301,
  ),
  defineLevel(
    {
      id: 'ember',
      name: 'Ember Atoll',
      accent: '#ff875d',
      description: 'One current forks around the caldera and rejoins beyond it.',
      bounds: { x: 38, z: 29 },
    },
    emberCourse,
    [
      [-10, 0, 3.2],
      [-7, -6, 2.6],
      [-1, -8, 2.9],
      [5, -6, 2.5],
      [9, -1, 2.9],
      [7, 5, 2.2],
      [1, 7, 2.6],
      [-6, 6, 3.1],
      [-28, 10, 2.5],
      [27, -17, 3.1],
      [-7, -14, 1.9],
      [12, 21, 2.2],
    ],
    3059,
  ),
  defineLevel(
    {
      id: 'mirror',
      name: 'Mirror Shoals',
      accent: '#87d8ff',
      description: 'Two gates feed twin loops and a single return channel.',
      bounds: { x: 38, z: 28 },
    },
    mirrorCourse,
    [
      [-23, 7, 3.2],
      [24, 6, 3],
      [-9, -13, 3.3],
      [10, -13, 3],
      [-25, -11, 2.5],
      [25, -11, 2.3],
      [-13, 17, 1.8],
      [15, 18, 2.2],
      [-31, 22, 2.1],
      [29, 21, 2.5],
    ],
    4199,
  ),
  defineLevel(
    {
      id: 'crown',
      name: 'Crown Trench',
      accent: '#c8a5ff',
      description: 'Three winding currents meet only at the seed.',
      bounds: { x: 42, z: 33 },
    },
    crownCourse,
    [
      [-29, -12, 2.1],
      [-17, 12, 2.7],
      [-33, 14, 3.1],
      [12, -5, 2.2],
      [28, -3, 3.1],
      [18, 7, 2.1],
      [15, 19, 2.7],
      [32, 19, 3.2],
    ],
    8091,
  ),
]

export const campaign = createCampaign(levels)
const selected = new URLSearchParams(globalThis.location?.search).get('level')
export const level = campaign.destination(selected) ?? levels[0]
export const { bounds, seed, reefs } = level
export const entry = level.entries[0]
export const route = level.routes[0]
export const landmark =
  level.id === 'temple'
    ? undefined
    : reefs.reduce((largest, reef) => (reef.radius > largest.radius ? reef : largest))

export function terrainError(p: Point, map: Level = level, onRock?: (point: Point) => boolean) {
  if (
    !Number.isFinite(p.x) ||
    !Number.isFinite(p.z) ||
    Math.abs(p.x) > map.bounds.x ||
    Math.abs(p.z) > map.bounds.z
  ) {
    return 'Outside the reef'
  }
  const nearGate = map.entries.some((e) => Math.hypot(p.x - e.x, p.z - e.z) < 1.9)
  if (nearGate || Math.hypot(p.x - map.seed.x, p.z - map.seed.z) < 2) {
    return 'Keep the gate and seed clear'
  }
  // The browser supplies the irregular ledge outlines. Simulations without
  // a garden use the unpadded map radii.
  if (onRock ? onRock(p) : map.reefs.some((r) => (p.x - r.x) ** 2 + (p.z - r.z) ** 2 < r.radius ** 2)) {
    return 'Move off the rocks'
  }
  return null
}

export function floorDrop(x: number, z: number) {
  return Math.max(0, Math.abs(x) - bounds.x - 1, Math.abs(z) - bounds.z - 1) ** 1.5 * 0.17
}
