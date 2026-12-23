import { combat23Charts } from './combat23Charts.ts'
import { alternateCharts } from './alternateCharts.ts'
import { previousCharts } from './previousCharts.ts'
import type { AlternateChart, ChartVersion, ReefId } from './expeditionTypes.ts'
import { seeded32 } from './random.ts'

export type Point = { x: number; z: number }
type Shelf = Point & { radius: number }

export type Reef = {
  id: 'temple' | 'kelp' | 'ember' | 'mirror' | 'crown'
  name: string
  description: string
  accent: string
  previous?: boolean
  alternate?: AlternateChart
  bounds: Point
  entries: Point[]
  seed: Point
  // Each route is a complete swim. Lanes contain each stretch of seabed once.
  routes: Point[][]
  lanes: Point[][]
  reefs: Shelf[]
}

// Sample the spline at roughly ten points per unit. Shared stretches are
// sampled once, so swimmers on different routes follow the same channel.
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

type Course = Pick<Reef, 'entries' | 'seed' | 'routes' | 'lanes'>
type ReefInfo = Omit<Reef, keyof Course | 'reefs'>

// The menu and Next reef use the metadata only. Atlas thumbnails need the
// course, but only a full survey or the active game needs the rock formations.
function defineReef(
  info: ReefInfo,
  buildCourse: () => Course,
  formations: [number, number, number][],
  reefSeed?: number,
): Reef {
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
  // The western court holds a swimmer in view through a whole turn.
  // In the east it passes the same bank twice, with a long sweep between.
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
      [1, -9],
      [5, -6.1],
      [5.6, -2.6],
      [3.4, 2],
      [3.7, 6.1],
      [8, 8.7],
      [13.2, 7.4],
      [14.7, 3.6],
      [11.4, -1.8],
      [12.4, -5.3],
      [16.6, -6.3],
      [20.1, -3.8],
      [20.6, 1.9],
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

// Retain the original bends for the short voyage's saved swimming distances.
const approach: [number, number][] = [
  [-25, -25],
  [-26, -18],
  [-23, -13],
]
const basin: [number, number][] = [
  [-17, -11],
  [-12, -8],
  [-13, -3],
  [-20, 1],
  [-23, 7],
  [-20, 13],
  [-13, 15],
  [-6, 10],
  [-5, 2],
  [-6, -7],
  [-4, -15],
]
const hook: [number, number][] = [
  [3, -18],
  [9, -14],
  [9, -7],
  [6, 1],
  [8, 8],
  [14, 9],
  [20, 3],
  [25, 4],
  [25, 10],
  [18, 17],
  [17, 21],
  [20, 25],
]

function singleKelpCourse(): Course {
  const chasm = lane([...approach, ...basin, ...hook])
  return { entries: [chasm[0]], seed: chasm.at(-1)!, routes: [chasm], lanes: [chasm] }
}

function kelpCourse(): Course {
  // A few swimmers cut above the tide wheel. Both schools share the
  // eastern hook so a missed shortcut still leaves room for a recovery.
  const split: [number, number] = [-21, -12]
  const merge: [number, number] = [-2, -16.5]
  const inlet = lane([...approach, split])
  const main = lane([split, [-19, -11.3], ...basin, merge])
  const cut = lane([
    split,
    [-19.6, -11.45],
    [-17, -12.5],
    [-14.6, -17.5],
    [-11.5, -19.1],
    [-8, -17.5],
    [-5, -15.8],
    [-3.4, -15.8],
    merge,
  ])
  const outlet = lane([merge, [0, -17.5], ...hook])
  return {
    entries: [inlet[0]],
    seed: outlet.at(-1)!,
    routes: [join(inlet, main, outlet), join(inlet, cut, outlet)],
    lanes: [inlet, main, cut, outlet],
  }
}

function emberCourse(): Course {
  // The rims run close together at the saddle between two calderas. A shot
  // can reach across the gap, but swimmers only rejoin near the seed.
  const inlet = lane([
    [-32, 2],
    [-31, 2],
    [-30, 2],
  ])
  const northRim = lane([
    [-30, 2],
    [-28.5, 1.52],
    [-27.6, 0.2],
    [-26.7, -3],
    [-24, -12],
    [-19, -18],
    [-13, -17],
    [-11, -11],
    [-10, -4],
    [-5, -1.7],
    [1, -2.9],
    [5, -9],
    [5, -16],
    [10, -21],
    [17, -19],
    [19, -11],
    [17, -5],
    [20, -2.5],
    [25, -2.5],
    [29.35, -4.1],
    [29.9, -5.6],
  ])
  const southRim = lane([
    [-30, 2],
    [-28.5, 2.48],
    [-28, 3.8],
    [-28.1, 7],
    [-28, 14],
    [-25, 21],
    [-17, 22],
    [-13, 17],
    [-14, 9],
    [-11, 4],
    [-5, 2.7],
    [2, 5],
    [8, 10],
    [14, 17],
    [25, 19],
    [33, 15],
    [33.3, 7],
    [34, 0],
    [30.25, -4.1],
    [29.9, -5.6],
  ])
  const outlet = lane([
    [29.9, -5.6],
    [30, -6.7],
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

function crownCourse(original = false): Course {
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
    // Keep the old swimming distances and collision shelves for saved runs.
    original ? [12, 26] : [12, 25.5],
    original ? [5, 24] : [5.75, 23],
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

const kelpInfo: ReefInfo = {
  id: 'kelp',
  name: 'Kelp Chasm',
  accent: '#7ae4b2',
  description: 'Wind past a sunken tide wheel and towering kelp.',
  bounds: { x: 32, z: 31 },
}
const kelpShelves: [number, number, number][] = [
  [-15, 6, 3.3],
  [-10, 3, 1.8],
  [-13, 11, 1.4],
  [-17, -18, 2.3],
  [-11, -16, 2],
  [-9, -22, 2.5],
  [2, -11, 2.65],
  [0, -5, 1.6],
  [13, 2, 2.25],
  [15, -4, 2.4],
  [18, -10, 2.7],
  [22, -15, 2.25],
  [26, -20, 2.9],
  [10, 17, 2.8],
  [5, 20, 2.2],
  [1, 24, 2.1],
]
const singleKelp = defineReef(kelpInfo, singleKelpCourse, kelpShelves, 7304)

function crownMap(original: boolean) {
  return defineReef(
    {
      id: 'crown',
      name: 'Crown Trench',
      accent: '#c8a5ff',
      description: 'Three winding currents meet only at the seed.',
      bounds: { x: 42, z: 33 },
    },
    () => crownCourse(original),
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
  )
}

const originalCrown = crownMap(true)
const crown = crownMap(false)

export const reefMaps: Reef[] = [
  defineReef(
    {
      id: 'temple',
      name: 'Sunken Temple',
      accent: '#ff9b55',
      description: 'A single current winds through two sunken courtyards.',
      bounds: { x: 27, z: 16 },
    },
    templeCourse,
    [
      [-25, -11, 2.6],
      [-21, -10, 1.4],
      [-17.5, -9.2, 1.3],
      [-13.3, -9.5, 1.92],
      [-9.6, -12.6, 2.1],
      [-24, -1.6, 2],
      [-22.3, 1.1, 1.55],
      [-18.5, -0.6, 1.55],
      [-16.7, -2.3, 0.95],
      [-9.1, 1.5, 1],
      [-20.8, 7.4, 2.4],
      [-24, 11.6, 2.3],
      [-16.4, 13.1, 2.05],
      [-11, 13.4, 1.7],
      [-4.2, 11.8, 2.4],
      [-0.8, 5.4, 1.65],
      [-1.1, -2.1, 1.6],
      [1, -5.4, 1.2],
      [-3, -14, 1.65],
      [4.5, -14, 1.9],
      [11.3, -10.44, 2.3],
      [8.5, -8, 1.15],
      [8.5, 3.8, 1.35],
      [1.1, 12.6, 1.7],
      [8.1, 13.8, 2.1],
      [17.3, 10.3, 2.35],
      [18.5, 6.7, 0.95],
      [16.4, -1.6, 1.25],
      [25.2, -0.6, 1.5],
      [23, -8.3, 2.2],
      [16, -13, 1.8],
      [-20.8, 3.4, 1.25],
      [19, -11, 1.6],
      [22.7, 11.5, 2.25],
    ],
  ),
  defineReef(kelpInfo, kelpCourse, kelpShelves, 7304),
  defineReef(
    {
      id: 'ember',
      name: 'Ember Atoll',
      accent: '#ff875d',
      description: 'A split current winds around volcanic basins.',
      bounds: { x: 38, z: 29 },
    },
    emberCourse,
    [
      [11, -2, 3.6],
      [-17, 2, 3.1],
      [-19, -6, 2.6],
      [-20, 11, 2.2],
      [-4, -12, 2.5],
      [12, -12, 2.8],
      [14, 6, 2.2],
      [4, 19, 3],
      [-31, -12, 2.3],
      [29, -17, 2.4],
      [25, 25, 2.3],
      [-1, 23, 2.4],
    ],
    3062,
  ),
  defineReef(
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
  crown,
]

const archived = new Map<ReefId, Reef>()

function alternateMap({ id, name, description, accent, bounds }: Reef, alternate: AlternateChart) {
  const chart = alternate <= 6 ? combat23Charts[id][alternate - 5] : alternateCharts[id][alternate - 7]
  return defineReef({ id, name, description, accent, bounds, alternate }, () => {
    const lanes = chart.lanes.map(points => lane(points))
    const [first, second, third, outlet] = lanes
    const routes = id === 'kelp' || id === 'ember'
      ? [join(first, second, outlet), join(first, third, outlet)]
      : id === 'mirror' ? [join(first, third), join(second, third)] : lanes
    const entries = [...new Set(routes.map(route => route[0]))]
    return { entries, seed: routes[0].at(-1)!, routes, lanes }
  }, chart.formations, chart.seed)
}

// Only the metadata is eager. Keep stable identities for the scenery worker and collision cache.
const alternates = reefMaps.map(map => {
  const third = alternateMap(map, 6)
  return {
    5: alternateMap(map, 5),
    6: third,
    7: alternateMap(map, 7),
    8: map.id === 'mirror' ? third : alternateMap(map, 8),
  }
})

export function battleMap(id: ReefId, chartVersion: ChartVersion = 4) {
  if (chartVersion === 5 || chartVersion === 6 || chartVersion === 7 || chartVersion === 8) {
    return alternates[reefMaps.findIndex(map => map.id === id)][chartVersion]
  }
  if (id === 'crown') {
    return chartVersion < 4 ? originalCrown : crown
  }
  const map = reefMaps.find(reef => reef.id === id)!
  if (chartVersion === 2 && id === 'kelp') {
    return singleKelp
  }
  if (chartVersion !== 1 || id === 'mirror') {
    return map
  }

  const cached = archived.get(id)
  if (cached) {
    return cached
  }

  const { name, description, accent, bounds } = map
  const chart = previousCharts[id]
  const original = defineReef({ id, name, description, accent, bounds, previous: true }, () => {
    const lanes = chart.lanes.map(points => lane(points, id === 'temple' ? 80 : 200))
    const [inlet, north, south, outlet] = lanes
    const routes = id === 'ember' ? [join(inlet, north, outlet), join(inlet, south, outlet)] : lanes
    return { entries: [inlet[0]], seed: routes[0].at(-1)!, routes, lanes }
  }, chart.formations, chart.seed)
  archived.set(id, original)
  return original
}

export function chartImage(map: Reef) {
  if (map.alternate) {
    return `/charts/${map.id}-${map.alternate}.webp`
  }
  if (map === crown) {
    return '/charts/crown-east.webp'
  }
  if (map.id === 'kelp' && map.routes.length > 1) {
    return '/charts/kelp-fork.webp'
  }
  return `/charts/${map.previous ? 'previous/' : ''}${map.id}.webp`
}

// Default for standalone studies and tests. The running game passes its map explicitly.
const selected = new URLSearchParams(globalThis.location?.search).get('level')
export const currentReef = reefMaps.find((map) => map.id === selected) ?? reefMaps[0]
export const { bounds, seed, reefs } = currentReef
export const entry = currentReef.entries[0]
export const route = currentReef.routes[0]

// The outer shelves frame the arena. They stay outside the planting bounds
// so revealing them never moves a lane or changes saved tower positions.
export function sceneryBounds(extent: Point) {
  return { x: extent.x + 4, z: extent.z + 4 }
}

export function landmarkFor(map: Reef) {
  return map.id === 'temple'
    ? undefined
    : map.reefs.reduce((largest, reef) => (reef.radius > largest.radius ? reef : largest))
}

export const landmark = landmarkFor(currentReef)

export function terrainError(p: Point, map: Reef = currentReef, onRock?: (point: Point) => boolean) {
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

export function floorDrop(x: number, z: number, extent = bounds) {
  return Math.max(0, Math.abs(x) - extent.x - 1, Math.abs(z) - extent.z - 1) ** 1.5 * 0.17
}
