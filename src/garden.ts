import * as THREE from 'three'
import { rockFootprints } from './rockFootprints.ts'
import { gardenClearance } from './gardenClearance.ts'
import { floorDrop, landmarkFor, currentReef, type Point, type Reef as ReefMap } from './layout.ts'
import { gardenLife, type GardenSite } from './gardenLife.ts'
import { seeded32 } from './random.ts'

const { cos, sin, PI } = Math
const tau = 2 * PI
const { Color, Vector3 } = THREE
type V = THREE.Vector3
type Ring = number[]
const flexRange = 0.25

/** One indexed mesh per tile. Each new colony grows about its own root. */
class Reef {
  private positions: number[] = []
  private colors: number[] = []
  private currents: number[] = []
  private bends: number[] = []
  private roots?: number[]
  private indices: number[] = []

  readonly sites: GardenSite[] = []

  get vertexCount() {
    return this.positions.length / 3
  }

  // Record spans without extra random draws. The generator also lays out
  // the collision footprints.
  site(kind: GardenSite['kind'], p: V, size: number, first = this.vertexCount, angle = 0) {
    if (size < 0.6 && kind !== 'sponge' && kind !== 'vent') {
      return
    }
    const { x, y, z } = p
    this.sites.push({ kind, x, y, z, size, angle, first, count: this.vertexCount - first, germination: this.germination })
  }

  root = new Vector3()
  germination = -1

  vertex(p: V, tint: THREE.Color, sway = 0, glow = 0) {
    const index = this.positions.length / 3
    this.positions.push(p.x, p.y, p.z)
    this.colors.push(tint.r, tint.g, tint.b)
    this.currents.push(sway, glow)

    // Only mixed tiles need per-vertex roots. Earlier vertices in this tile
    // were fully grown at startup, indicated by a negative germination time.
    if (this.germination >= 0 || this.roots) {
      this.roots ??= new Array<number>(index * 4).fill(-1)
      this.roots.push(this.root.x, this.root.y, this.root.z, this.germination)
    }

    return index
  }

  // A second pose for soft parts. Keep the build list sparse, then pack
  // displacement and phase into four signed bytes for the vertex shader.
  flex(index: number, angle: number, reach: number, lift: number, phase: number) {
    const travel = THREE.MathUtils.clamp(reach / flexRange, -1, 1)
    const vertical = THREE.MathUtils.clamp(lift / flexRange, -1, 1)
    this.bends.push(index, cos(angle) * travel, vertical, sin(angle) * travel, (phase % tau) / tau)
    return index
  }

  join(a: Ring, b: Ring, close = true) {
    for (let i = 0; i < a.length - (close ? 0 : 1); i++) {
      const j = (i + 1) % a.length
      this.indices.push(a[i], b[i], a[j], a[j], b[i], b[j])
    }
  }

  cap(rim: Ring, center: number) {
    rim.forEach((v, i) => this.indices.push(v, center, rim[(i + 1) % rim.length]))
  }

  geometry() {
    const geo = new THREE.BufferGeometry()
    geo.setIndex(this.indices)
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3))
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3))
    geo.setAttribute('current', new THREE.Float32BufferAttribute(this.currents, 2))
    if (this.bends.length) {
      const flex = new THREE.BufferAttribute(new Int8Array(this.vertexCount * 4), 4, true)
      for (let i = 0; i < this.bends.length; i += 5) {
        flex.setXYZW(this.bends[i], this.bends[i + 1], this.bends[i + 2], this.bends[i + 3], this.bends[i + 4])
      }
      geo.setAttribute('flex', flex)
    }
    if (this.roots) {
      geo.setAttribute('colony', new THREE.Float32BufferAttribute(this.roots, 4))
    }
    geo.computeVertexNormals()

    return geo
  }
}

function offset(base: V, angle: number, radial: number, rise = 0) {
  return new Vector3(base.x + cos(angle) * radial, base.y + rise, base.z + sin(angle) * radial)
}

function ring(sides: number, vertex: (angle: number, index: number) => number) {
  return Array.from({ length: sides }, (_, i) => vertex((tau * i) / sides, i))
}

// One translucent mesh, fading from the footprint of each rock and plant.
class Contacts {
  private bounds: Point

  constructor(bounds: Point) {
    this.bounds = bounds
  }

  private positions: number[] = []
  private colors: number[] = []
  private indices: number[] = []

  add(p: V, radius: number) {
    const center = this.positions.length / 3
    this.positions.push(p.x, 0.019 - floorDrop(p.x, p.z, this.bounds), p.z)
    this.colors.push(0.003, 0.015, 0.032, 0.88)

    for (let i = 0; i < 10; i++) {
      const angle = (tau * i) / 10
      const x = p.x + radius * (cos(angle) + 0.06)
      const z = p.z + radius * (0.8 * sin(angle) + 0.1)
      this.positions.push(x, 0.019 - floorDrop(x, z, this.bounds), z)
      this.colors.push(0.003, 0.015, 0.032, 0)
      this.indices.push(center, center + 1 + ((i + 1) % 10), center + 1 + i)
    }
  }

  geometry() {
    const geo = new THREE.BufferGeometry()
    geo.setIndex(this.indices)
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3))
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 4))
    return geo
  }

  mesh() {
    return new THREE.Mesh(
      this.geometry(),
      new THREE.MeshBasicMaterial({
        transparent: true,
        vertexColors: true,
        depthWrite: false,
      }),
    )
  }
}

// Use the same generated ledges in headless playtests. Stop before dressing
// the seabed or building GPU buffers. Earlier plants share the rock RNG.
export function gardenCollision(map: ReefMap) {
  const rocks = rockFootprints()
  populate(map, null, rocks)
  return rocks.contains
}

function populate(map: ReefMap, contacts: Contacts | null, rocks: ReturnType<typeof rockFootprints>) {
  const { bounds, reefs } = map
  const temple = map.id === 'temple'
  const landmark = landmarkFor(map)

  function ground(p: V, y = -0.1) {
    return p.setY(y - floorDrop(p.x, p.z, bounds))
  }

  // Even the largest colony needs at most its size plus a unit of open water.
  const maxColonySize = 3.3
  const laneDistance = gardenClearance(map, maxColonySize + 1)
  const palette = {
    temple: { stone: 0x24435c, algae: 0x508783, root: 0x0266cb, body: 0x36d4e0, tip: 0x6effaa },
    kelp: { stone: 0x163f4b, algae: 0x70ab59, root: 0x105442, body: 0x45ba68, tip: 0xc8f474 },
    ember: { stone: 0x291f36, algae: 0xb36946, root: 0x8a173c, body: 0xfe5021, tip: 0xffbc4a },
    mirror: { stone: 0x356686, algae: 0x9dc8c8, root: 0x2465a3, body: 0x68deda, tip: 0xfff8ec },
    crown: { stone: 0x201955, algae: 0x8462a1, root: 0x450f91, body: 0xa251ef, tip: 0xf799ff },
  }[map.id]

  // Keep complete plants in the same batch so a pan can cull most of the
  // marine life without splitting any branches or stipes at a tile seam.
  const tiles = new Map<string, Reef>()
  let reef: Reef
  function tile(x: number, z: number) {
    const key = Math.floor(x / 9) + ',' + Math.floor(z / 8)
    const batch = tiles.get(key) ?? new Reef()
    tiles.set(key, batch)
    return batch
  }

  const next = seeded32(37017)
  function random(lo = 0, hi = 1) {
    return lo + (hi - lo) * next()
  }

  // Pockets of cup coral and tiny pale shells follow the lip of each shelf.
  function crust(p: V, size: number, angle: number) {
    const amber = sin(p.x * 0.72 + p.z * 0.87) > 0
    const foot = new Color(amber ? 0x884132 : 0x46665d)
    const lip = new Color(amber ? 0xffac57 : 0xb4b69b)
    const pit = new Color(amber ? 0x7b2e1a : 0x303c39)
    for (let i = 0; i < 6; i++) {
      const r = size * (0.64 + 0.32 * cos(i * 3.4 + angle))
      const root = offset(p, angle + i * 2.4, size * 0.94 * Math.sqrt(i), -r * 1.18)
      const rim = offset(root, angle, r * 0.36, r * 2.24)
      const lower = ring(6, (a) => reef.vertex(offset(root, a, r), foot))
      const upper = ring(6, (a) =>
        reef.vertex(offset(rim, a, 0.81 * r, 0.13 * r * sin(3 * a + angle)), lip, 0, 0.13),
      )
      reef.join(lower, upper)
      reef.cap(upper, reef.vertex(offset(rim, angle, 0, -r * 0.72), pit))
    }
  }

  // A fractured limestone shelf. The same radial fissures continue through
  // successive layers, and fresh algae collect on the sunlit upper edges.
  function ledge(p: V, radius: number, height: number, foundation = false) {
    const sides = foundation ? 17 : radius > 0.65 ? 10 : 7
    const profile = foundation
      ? [
          [0, 1.06, 0.13],
          [0.24, 1.03, 0.38],
          [0.45, 0.87, 0.22],
          [0.56, 0.99, 0.55],
          [0.8, 0.89, 0.45],
          [0.9, 0.94, 0.87],
          [1, 0.69, 1],
          [1.03, 0.36, 0.91],
        ]
      : [
          [0, 0.83, 0.19],
          [0.58, 1, 0.4],
          [0.91, 0.88, 0.83],
          [1, 0.57, 0.91],
        ]
    const phase = random(0, tau)
    const slope = random(0.04, 0.16)
    const volcanic = map.id === 'ember'
    const base = new Color(palette.stone).lerp(new Color(volcanic ? 0x675267 : 0x497883), random())
    const encrustation = new Color(palette.algae).lerp(new Color(volcanic ? 0xe38359 : 0x94a384), random())
    const radii = Array.from({ length: sides }, () => random(0.84, 1.1))
    const stretch = foundation ? 1 : random(0.6, 0.94)
    let previous: Ring = []

    for (const [level, width, light] of profile) {
      const outline: Point[] | undefined = level === profile[1][0] ? [] : undefined
      const rim = ring(sides, (a, i) => {
        const r = radius * width * (radii[i] + random(-0.046, 0.046))
        const y = height * level * (1 + slope * cos(a) + 0.04 * sin(4 * a))
        const v = offset(p, a + phase, r, y)
        v.z = p.z + (v.z - p.z) * stretch
        outline?.push({ x: v.x, z: v.z })
        if (
          level === 1 &&
          radius > 0.5 &&
          (i + Math.ceil(phase)) % 7 === 0 &&
          Math.abs(p.x) < bounds.x + 1 &&
          Math.abs(p.z) < bounds.z + 1
        ) {
          crust(v, Math.min(0.104, radius * 0.125), a + phase)
        }
        const color = base.clone().lerp(encrustation, level ** 4 * random(0.14, 0.85))
        return reef.vertex(v, color.multiplyScalar(light * random(0.72, 1.14)), 0, -1)
      })
      if (outline) {
        rocks.add(outline)
      }
      reef.join(previous, rim)
      previous = rim
    }
    reef.cap(previous, reef.vertex(p.clone().setY(p.y + height), encrustation, 0, -1))
  }

  // Tiny shell-grit and eroded rubble need only a silhouette and contact shade.
  function stone(p: V, r: number) {
    const color = new Color(0x254659).lerp(new Color(0x8aa69a), random() ** 1.6)
    const h = random(0.32, 0.78) * r
    const rim = ring(6, (a) => {
      const edge = offset(p, a, r * random(0.74, 1.12))
      edge.z = p.z + (edge.z - p.z) * 0.7
      return reef.vertex(edge, color.clone().multiplyScalar(0.24), 0, -1)
    })
    const crown = ring(6, (a) => reef.vertex(offset(p, a, r * random(0.3, 0.52), h), color, 0, -1))
    reef.join(rim, crown)
    reef.cap(crown, reef.vertex(p.clone().setY(p.y + 1.15 * h), color, 0, -1))
  }

  // Broad leaves fold along their veins and twist into the flow at the tip.
  function leaves(p: V, size: number, count: number) {
    const first = reef.vertexCount
    if (reef.germination < 0 && p.y < 0.08 && size > 0.7) {
      contacts?.add(p, size * 0.42)
    }
    const start = new Color(0x092c46)
    const chasm = map.id === 'kelp'
    const mid = new Color(0x078772).lerp(new Color(chasm ? 0x52a03f : 0x008c9b), random())
    const end = new Color(chasm ? 0xb2ec55 : 0x18ffde).lerp(new Color(0x6bf6b5), random())
    const steps = size > 0.7 ? 8 : 3
    const section = size > 0.7 ? [-1, 0, 1] : [-1, 1]
    for (let i = 0; i < count; i++) {
      const angle = (tau * i) / count + random(-0.3, 0.3)
      const h = random(0.54, 1) * size
      const bend = random(0.13, 0.66)
      const twist = random(-1.7, 1.7)
      const breadth = random(0.029, 0.076)
      let last: Ring = []
      for (let j = 0; j <= steps; j++) {
        const t = j / steps
        const w = h * breadth * (0.46 + 0.54 * sin(t * PI)) * (1 - t ** 4)
        const center = offset(p, angle, h * (bend * t ** 1.6 + 0.062 * sin(7 * t + angle) * t), h * t)
        const tint =
          t < 0.56 ? start.clone().lerp(mid, t / 0.56) : mid.clone().lerp(end, ((t - 0.56) / 0.44) ** 1.5)
        const blade = section.map((k) => {
          const v = offset(center, angle + PI / 2 + t * twist, k * w)
          const fold = k === 0 ? 0.34 : 0
          return reef.vertex(
            offset(v, angle + t * twist, fold * w),
            tint.clone().multiplyScalar(0.86 + fold),
            0.11 * h * t * t,
            0.39 * t ** 4,
          )
        })
        reef.join(last, blade, false)
        last = blade
      }
    }
    reef.site('fronds', p, size, first)
  }

  // A curved branch in the local plane of the sea fan, with a round luminous bud.
  function branch(
    p: V,
    angle: number,
    length: number,
    reach: number,
    width: number,
    base: THREE.Color,
    tip: THREE.Color,
    soft: boolean,
  ) {
    const tilt = Math.atan2(reach, length)
    const steps = soft ? 5 : 3
    // Tendrils cup toward the centre in succession. The tip follows the
    // stalk, including the little cap that closes the last ring.
    const curl = (index: number, t: number) => {
      if (!soft || t === 0) {
        return index
      }
      const phase = p.x * 1.2 + p.z * 0.7 + angle - t * 1.6
      return reef.flex(index, angle, -0.105 * length * t ** 3, 0.033 * length * t * t, phase)
    }
    let last: Ring = []
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      const spine = offset(p, angle, reach * (t + 0.17 * sin(PI * t)), length * t)
      const radius = width * (soft ? 0.77 + 0.35 * sin(t * 8) : 1 - 0.5 * t)
      const tint = base.clone().lerp(tip, t ** 3)
      const edge = ring(5, (a) => {
        const v = offset(spine, angle, cos(tilt) * radius * cos(a), -sin(tilt) * radius * cos(a))
        const index = reef.vertex(
          offset(v, angle + PI / 2, radius * sin(a)),
          tint,
          soft ? t * t * length * 0.14 : 0,
          0.22 + (soft ? 1.58 : 1.42) * t ** 3,
        )
        return curl(index, t)
      })
      reef.join(last, edge)
      last = edge
    }

    const end = offset(p, angle, reach, length + width * 0.5)
    reef.cap(last, curl(reef.vertex(end, tip, soft ? length * 0.14 : 0, 1.75), 1))
  }

  function coral(p: V, size: number) {
    const first = reef.vertexCount
    const shade = new Color(0x930c39)
    const salmon = new Color(0xff1833).lerp(new Color(0xff591f), random())
    const tip = new Color(salmon.g < 0.118 ? 0xff6a48 : 0xff9824)
    const angle = random(-0.54, 0.54)

    for (const sign of [-1, 0, 1]) {
      const reach = size * sign * random(0.29, 0.52)
      const h = size * random(0.83, 1.03) * (1 - 0.32 * Math.abs(sign))
      const axis = angle + random(-0.21, 0.21)
      branch(p, axis, h, reach, 0.055 * size, shade, salmon, false)
      for (let i = 0; i < 5; i++) {
        const t = 0.21 + 0.16 * i
        const start = offset(p, axis, reach * (t + 0.17 * sin(PI * t)), h * t)
        const direction = axis + random(-0.93, 0.93)
        const side = i % 2 === 0 ? -1 : 1
        const run = side * random(0.1, 0.24) * size
        const rise = random(0.17, 0.32) * size
        branch(start, direction, rise, run, 0.035 * size, salmon, tip, false)
        if (i % 2 === 0) {
          const fork = offset(start, direction, 0.66 * run, 0.5 * rise)
          branch(fork, direction, 0.67 * rise, -0.33 * run, 0.022 * size, salmon, tip, false)
        }
      }
    }
    reef.site('coral', p, size, first)
  }

  function anemone(p: V, size: number) {
    const first = reef.vertexCount
    const base = new Color(0x4f1ecf)
    const tip = random() > 0.5 ? new Color(0xff2caf) : new Color(0x28e9f1)
    for (let i = 0; i < 15; i++) {
      const radius = Math.sqrt(i / 15)
      const angle = 2.4 * i
      const start = offset(p, angle, size * 0.14 * radius)
      branch(
        start,
        angle,
        (0.92 - 0.4 * radius) * size * random(0.86, 1.23),
        radius * size * 0.47,
        size * 0.067,
        base,
        tip,
        true,
      )
    }
    reef.site('anemone', p, size, first)
  }

  function sponges(p: V, size: number) {
    const deep = new Color(0x1c0a51)
    const violet = new Color(0x794095)
    const lip = new Color(0xea78f4)
    for (let i = 0; i < 6; i++) {
      const axis = 2.4 * i
      const h = size * (1 - 0.09 * i)
      const r = size * random(0.11, 0.17)
      if (i === 0 && size >= 0.8) {
        reef.site('sponge', offset(p, axis, 0, h), r)
      }
      const tilt = i === 0 ? 0 : random(0.2, 0.36) * size
      const start = offset(p, axis, tilt * 0.58)
      let last: Ring = []
      for (const [level, width, brightness] of [
        [0, 0.7, 0],
        [0.7, 0.92, 0.25],
        [0.96, 1.12, 0.45],
        [1, 1, 1],
        [0.97, 0.72, 0.57],
        [0.61, 0.6, 0],
      ]) {
        const center = offset(start, axis, level * tilt, h * level)
        const edge = ring(8, (a) => {
          const tint =
            brightness < 0.45
              ? deep.clone().lerp(violet, brightness / 0.45)
              : violet.clone().lerp(lip, (brightness - 0.45) / 0.55)
          const v = offset(
            center,
            a,
            r * width * (1 + 0.06 * sin(a * 4)),
            level * r * (0.09 * sin(a * 3) - 0.16 * cos(a - axis)),
          )
          return reef.vertex(v, tint, 0, brightness ** 3 * 1.95)
        })
        reef.join(last, edge)
        last = edge
      }
      reef.cap(last, reef.vertex(offset(start, axis, tilt * 0.61, h * 0.58), deep))
    }
  }

  // Scalloped table coral in overlapping shelves.
  function plates(p: V, size: number) {
    const basal = new Color(0x651b40)
    const color = new Color(0xb51a46)
    const rim = new Color(0xff7224)
    for (let i = 0; i < 4; i++) {
      const angle = 2.4 * i
      const spread = i * size * 0.079
      const lift = (0.6 - i * 0.085) * size
      const center = offset(p, angle, spread, lift)
      const r = size * random(0.28, 0.46)
      branch(p, angle, lift, spread, 0.09 * size, basal, color, false)
      let last: Ring = []
      for (const width of [1, 0.92, 0.52]) {
        const edge = ring(19, (a) => {
          const v = offset(
            center,
            a,
            r * width * (1 + 0.062 * sin(a * 6) + 0.14 * cos(a * 3)),
            r * width * (0.24 + 0.16 * sin(a * 4)),
          )
          const tint = color.clone().lerp(rim, width ** 9)
          return reef.vertex(v, tint, 0, width ** 9 * 1.22)
        })
        reef.join(last, edge)
        last = edge
      }
      reef.cap(last, reef.vertex(center, color))
    }
  }

  function star(p: V, r: number) {
    const angle = random(0, tau)
    // Lift the tip of each arm off the sand, keeping the disc planted.
    const arm = (index: number, a: number, i: number, amount: number) => {
      if (i % 2) {
        return index
      }
      return reef.flex(index, angle + a, -0.09 * r * amount, 0.25 * r * amount, angle + a)
    }
    const edge = ring(10, (a, i) => {
      const point = offset(p, angle + a, i % 2 ? 0.37 * r : r)
      return arm(reef.vertex(point, new Color(0xa1351f), 0, 0.28), a, i, 1)
    })
    const ridge = ring(10, (a, i) => {
      const point = offset(p, angle + a, i % 2 ? 0.22 * r : r * 0.84, 0.14 * r)
      return arm(reef.vertex(point, new Color(0xe58548), 0, 0.42), a, i, 0.76)
    })
    reef.join(edge, ridge)
    reef.cap(ridge, reef.vertex(p.clone().setY(p.y + r * 0.32), new Color(0xf5b790), 0, 0.55))
  }

  // Gorgonian fans spread across the current. Each vein forks into a
  // finer pair, with the whole fan flexing from one shared holdfast.
  function fan(p: V, size: number) {
    const first = reef.vertexCount
    const azimuth = random(-0.82, 0.82)
    const root = new Color(0x810570)
    const mauve = new Color(0xf33979).lerp(new Color(0xff3960), random(0.05, 0.46))
    function vein(base: V, angle: number, depth: number) {
      const length = size * (0.08 + 0.031 * depth) * random(0.84, 1.21)
      const end = offset(base, azimuth, length * sin(angle), length * cos(angle))
      end.z += length * random(-0.19, 0.19)
      const width = size * (0.006 + 0.004 * depth)
      const section = (center: V, radius: number) => {
        const f = 1 - depth / 6
        const tint = root.clone().lerp(mauve, f * f)
        const sway = (center.y - p.y) ** 2 * 0.053
        return ring(3, (a) => {
          const edge = offset(center, azimuth, cos(angle) * radius * cos(a), -sin(angle) * radius * cos(a))
          return reef.vertex(offset(edge, azimuth + PI / 2, radius * sin(a)), tint, sway, 0.13 + 1.5 * f ** 2)
        })
      }
      reef.join(section(base, width), section(end, width * 0.72))
      if (depth > 0) {
        vein(end, angle * 0.87 + random(0.15, 0.51), depth - 1)
        vein(end, angle * 0.87 - random(0.15, 0.51), depth - 1)
      }
    }
    vein(p, -0.44, 5)
    vein(p, 0.49, 5)
    reef.site('fan', p, size, first)
  }

  // Long stipes with staggered, rippling blades. Their motion is proportional
  // to height, keeping all the blade bases attached as the stem sways.
  function kelp(p: V, height: number) {
    const first = reef.vertexCount
    const angle = random(-0.64, 0.64)
    const color = new Color(0x078969).lerp(new Color(0x25a17f), random())
    const end = new Color(0x2ef9bc)
    const phase = random(0, tau)
    const stem = (t: number) => offset(p, angle, height * (0.09 * sin(t * 6 + phase) + 0.18) * t, height * t)
    const bend = (t: number) => 0.093 * t * t * height
    let last: Ring = []
    for (let i = 0; i <= 12; i++) {
      const t = i / 12
      const node = stem(t)
      const shaft = ring(3, (a) => reef.vertex(offset(node, a, 0.008 * height), color, bend(t)))
      reef.join(last, shaft)
      last = shaft
      if (i < 2) {
        continue
      }
      const length = random(0.14, 0.29) * height * (1.2 - 0.46 * t)
      const direction = angle + (i % 2 ? 0 : PI) + random(-0.9, 0.9)
      let edge: Ring = []
      for (let j = 0; j <= 5; j++) {
        const u = j / 5
        const v = offset(node, direction, length * u * 0.77, length * (0.68 * u + 0.13 * sin(u * 5)))
        const tint = color
          .clone()
          .lerp(end, u * u * 0.65)
          .multiplyScalar(0.47 + 0.64 * t)
        const blade = [-1, 1].map((k) =>
          reef.vertex(
            offset(v, direction + PI / 2, k * length * 0.15 * sin(PI * u), k * length * 0.058 * sin(u * tau)),
            tint,
            bend(t) + u * length * 0.12,
            0.35 * u ** 3,
          ),
        )
        reef.join(edge, blade, false)
        edge = blade
      }
    }
    reef.site('fronds', p, height, first)
  }

  const root = new Color(palette.root)
  const body = new Color(palette.body)
  const tip = new Color(palette.tip)

  // Colonies of stalked ascidians lean away from the centre. Each translucent
  // bell has a luminous folded lip and a recessed siphon.
  function bells(p: V, size: number) {
    const phase = random(0, tau)
    const tint = new Color(random() < 0.5 ? 0xff6484 : 0x168bf5).lerp(body, 0.39)
    const rim = new Color(0xffd989).lerp(tip, 0.31)
    const count = Math.floor(random(4, 8))
    for (let i = 0; i < count; i++) {
      const angle = phase + i * 2.4
      const h = size * (i === 0 ? 1.15 : random(0.44, 0.94))
      const lean = size * (i === 0 ? 0.08 : random(0.24, 0.44))
      const width = size * random(0.064, 0.122)
      let previous: Ring = []
      for (const [t, radius, light] of [
        [0, 0.38, 0],
        [0.42, 0.28, 0.09],
        [0.68, 0.68, 0.16],
        [0.85, 1, 0.37],
        [0.97, 0.64, 0.55],
        [1, 0.83, 1],
        [0.91, 0.47, 0.14],
      ]) {
        const center = offset(p, angle, lean * (0.1 + 0.9 * t ** 0.72), h * t)
        const color = root.clone().lerp(tint, t).lerp(rim, light ** 4)
        const edge = ring(7, (a) => {
          const v = offset(center, a, width * radius, width * light * 0.18 * cos(a * 3 + angle))
          const index = reef.vertex(v, color, h * t * t * 0.044, light * 1.17)
          // The siphon narrows as the belly fills, then relaxes.
          const squeeze = t >= 0.9 ? -0.34 : 0.1
          return reef.flex(index, a, width * radius * squeeze * t, -0.04 * h * t ** 3, angle)
        })
        reef.join(previous, edge)
        previous = edge
      }
      reef.cap(previous, reef.vertex(offset(p, angle, lean, h * 0.84), root, h * 0.034))
    }
  }

  // Tiered, scalloped plates grow out from one crooked stem. Alternate the
  // projecting side so they read as a staircase even when seen from above.
  function pagoda(p: V, size: number) {
    const phase = random(0, tau)
    const tissue = new Color(0xb12a56).lerp(body, 0.46)
    const lip = new Color(0xff9861).lerp(tip, 0.62)
    branch(p, phase, size, size * 0.23, size * 0.091, root, tissue, false)
    for (let i = 0; i < 5; i++) {
      const t = 0.2 + i * 0.2
      const a = phase + i * 2.4
      const base = offset(p, phase, size * 0.23 * (t + 0.17 * sin(PI * t)), t * size)
      const r = size * (0.38 - i * 0.038)
      const center = offset(base, a, r * 0.58)
      let last: Ring = []
      for (const [width, lift, glow] of [
        [0.12, -0.29, 0],
        [1, 0, 1],
        [0.82, -0.006, 0.23],
        [0.24, -0.15, 0.08],
      ]) {
        const color = tissue.clone().lerp(lip, glow ** 2)
        const edge = ring(15, (u) => {
          const fold = sin(u * 4 + a)
          const v = offset(
            center,
            u,
            width * r * (1 + 0.11 * fold),
            r * (lift + width * (0.29 * cos(u - a) + 0.11 * fold)),
          )
          return reef.vertex(v, color, 0, glow * 1.26)
        })
        reef.join(last, edge)
        last = edge
      }
      reef.cap(last, reef.vertex(offset(center, a, 0, -0.14 * r), tissue))
    }
  }

  // Giant kelp has a rippled margin either side of a pale midrib.
  function ribbons(p: V, size: number) {
    const first = reef.vertexCount
    const phase = random(0, tau)
    for (let i = 0; i < 7; i++) {
      const angle = phase + 2.4 * i
      const h = size * random(0.84, 1.18)
      let last: Ring = []
      for (let j = 0; j <= 10; j++) {
        const t = j / 10
        const w = h * (0.07 + 0.017 * sin(21 * t + angle)) * sin(PI * t)
        const point = offset(p, angle, h * t * (0.39 + 0.1 * sin(angle + 7 * t)), h * t)
        const tint = root
          .clone()
          .lerp(body, t)
          .lerp(tip, t ** 4 * 0.86)
        const blade = [-1, 0, 1].map((side) => {
          const edge = offset(point, angle + PI / 2 + 0.8 * sin(t * 5), w * side, w * side * sin(t * 13))
          if (side === 0) {
            return reef.vertex(
              offset(edge, angle, w * 0.39),
              tint.clone().lerp(tip, 0.13),
              t * t * h * 0.1,
              0.34,
            )
          }
          // Roll opposite edges about the midrib as a ripple travels up the blade.
          const index = reef.vertex(edge, tint, t * t * h * 0.1, 0.13 * t)
          return reef.flex(index, angle, side * w * 0.23, side * w * 0.43, angle - t * 7)
        })
        reef.join(last, blade, false)
        last = blade
      }
    }
    reef.site('fronds', p, size, first)
  }

  // Thin overlapping whorls of foliose coral curl upward at the growing edge.
  function rose(p: V, size: number) {
    const first = reef.vertexCount
    const phase = random(0, tau)
    for (let i = 0; i < 5; i++) {
      const radius = size * (0.59 - i * 0.095)
      const height = size * (0.49 + i * 0.09)
      let last: Ring = []
      for (const t of [0, 0.45, 0.87, 1]) {
        const tint = root
          .clone()
          .lerp(body, t * t)
          .lerp(tip, t ** 14 * 0.87)
        const edge = ring(20, (a) => {
          const fold = sin(a * 5 + phase + i * 0.9 + t) + 0.46 * sin(a * 7 - i * 2)
          const r = radius * (0.09 + 0.91 * t) * (1 + 0.14 * fold)
          const y = height * (t * 0.6 + t ** 4 * 0.4) + t * radius * (0.14 * fold + 0.16 * sin(a - i))
          return reef.vertex(offset(p, a, r, y), tint, 0, 0.18 + 0.96 * t ** 8)
        })
        reef.join(last, edge)
        last = edge
      }
    }
    reef.site('rose', p, size, first)
  }

  // Paired fluted valves share a hinge. Their folded lips frame the blue mantle.
  function clam(p: V, size: number) {
    const first = reef.vertexCount
    const axis = random(-0.84, 0.84)
    let previous: Ring = []
    for (const t of [0, 0.45, 0.89, 1, 0.75, 0.4]) {
      const inner = t === 0.75 || t === 0.4
      const tint = inner ? root.clone().lerp(body, t) : body.clone().lerp(tip, t * t)
      const edge = ring(32, (a) => {
        const ridge = 1 + 0.16 * cos(a * 10)
        const width = (inner ? 0.13 : 0.28 - 0.08 * t ** 3) * ridge
        const height = 0.62 + 0.09 * sin(a) + 0.07 * cos(10 * a)
        const point = offset(p, axis, size * (0.17 + 0.52 * t) * cos(a), size * t * height)
        return reef.vertex(
          offset(point, axis + PI / 2, size * width * sin(a) * (0.38 + 0.62 * t)),
          tint,
          0,
          t ** 5 * 0.61,
        )
      })
      reef.join(previous, edge)
      previous = edge
    }
    reef.cap(previous, reef.vertex(offset(p, axis, 0, 0.13 * size), root))
    reef.site('clam', p, size, first, axis)
  }

  // Opposite rows of polyps open along a sea pen's flexing spine.
  function seaPens(p: V, size: number) {
    const first = reef.vertexCount
    const angle = random(-0.72, 0.72)
    for (const side of [-1, 0, 1]) {
      const height = size * (side === 0 ? 1.17 : random(0.61, 0.9))
      const base = offset(p, angle, side * size * 0.09)
      let last: Ring = []
      for (let i = 0; i <= 14; i++) {
        const t = i / 14
        const node = offset(base, angle, height * side * t * 0.42, height * t)
        const sway = height * t * t * 0.06
        const section = ring(4, (a) => reef.vertex(offset(node, a, height * 0.018), body, sway, 0.4 * t))
        reef.join(last, section)
        last = section
        if (i < 3) {
          continue
        }
        for (const direction of [-1, 1]) {
          const width = height * (0.05 + 0.12 * sin(PI * t))
          const end = offset(node, angle, direction * width, 0.08 * height)
          end.z += height * 0.04 * sin(i + direction)
          const lobe = (v: V, color: THREE.Color, glow: number) =>
            [-1, 1].map((k) => reef.vertex(offset(v, angle, 0, k * height * 0.029), color, sway, glow))
          reef.join(lobe(node, root, 0), lobe(end, tip, 0.35 + 0.55 * t), false)
        }
      }
    }
    reef.site('pen', p, size, first, angle)
  }

  // Different patches favor different organisms. Reef ridges nearer the
  // route have a low profile so they don't conceal passing creatures.
  const species = {
    temple: [coral, fan, pagoda, bells, sponges, plates, anemone],
    kelp: [ribbons, kelp, ribbons, bells, fan, anemone, pagoda],
    ember: [rose, coral, pagoda, rose, bells, plates, fan],
    mirror: [clam, bells, pagoda, fan, clam, rose, seaPens, anemone],
    crown: [seaPens, sponges, pagoda, seaPens, bells, fan, coral],
  }[map.id]

  function allowableHeight(p: V, target: number, spread: number) {
    for (let h = 0.4; h < target; h += 0.27) {
      if (laneDistance({ x: p.x, z: p.z - h }) < 1 + spread) {
        return h
      }
    }
    return target
  }

  // Broken drums by the gate, west court and upper bend. The near side
  // has fallen away, revealing the colony growing inside the glazed stone.
  const drums = [
    { x: -18.5, z: -0.6 },
    { x: -11, z: 13.4 },
    { x: -3, z: -14 },
  ]

  function relief(p: V, r: number, h: number, phase: number) {
    const stone = new Color(0xa6b6a4)
    const worn = new Color(0x729586)
    const recess = new Color(0x284955)
    const glaze = new Color(0x46e3c3)
    const step = tau / 16
    for (let i = 0; i < 16; i++) {
      if (i === 4 || i === 5 || i === 11) {
        continue
      }
      const angle = i * step + 0.3 * sin(phase)
      const top = h * (0.58 - 0.26 * sin(angle) + 0.14 * sin(i * 3 + phase))
      const face = (a: number) => {
        const block = (radius: number, y: number, tint: THREE.Color, glow = -1) =>
          reef.vertex(offset(p, a, radius * r, y), tint, 0, glow)
        return [
          block(0.38, -0.91 * r, recess),
          block(0.38, top - 0.08 * r, worn),
          block(0.44, top, stone),
          block(0.61, top, i % 2 ? worn : stone),
          block(0.68, top - 0.06 * r, stone),
          block(0.64, top - 0.12 * r, recess, 0),
          block(0.64, top - 0.16 * r, glaze, 0.48),
          block(0.64, top - 0.19 * r, recess, 0),
          block(0.68, top - 0.22 * r, worn),
          block(0.67, -0.91 * r, recess),
        ]
      }
      // Separate end faces preserve the sharp corners of each broken block.
      for (const side of [-1, 1]) {
        const a = angle + side * 0.47 * step
        const end = face(a)
        reef.cap(end, reef.vertex(offset(p, a, 0.51 * r, top - 0.26 * r), recess))
      }
      reef.join(face(angle - 0.47 * step), face(angle + 0.47 * step))
    }
  }

  // Broad blades grow up through the lower fronds and roll over together in
  // the current. The central vein folds each blade into two rippling planes.
  function canopy(p: V, r: number, h: number, phase: number) {
    const first = reef.vertexCount
    const holdfast = new Color(0x073246)
    const green = new Color(0x23a86a)
    const gold = new Color(0xd4eb68)
    for (let i = 0; i < 9; i++) {
      const angle = phase + i * 2.4
      const height = h * (0.78 + 0.21 * sin(angle * 3))
      const base = offset(p, angle, r * 0.34, -0.43 * r)
      let last: Ring = []
      for (let j = 0; j <= 14; j++) {
        const t = j / 14
        const lift = height * (t + 0.21 * sin(PI * t) - 0.14 * t ** 8) + 0.4 * r * t
        const spine = offset(base, angle, r * t * (0.27 + 0.11 * sin(8 * t + phase)), lift)
        spine.x += 0.31 * r * t ** 3
        const width = r * (0.018 + 0.103 * sin(PI * t ** 1.4)) * (1 + 0.15 * sin(29 * t + i))
        const tint = holdfast.clone().lerp(green, t).lerp(gold, 0.8 * t ** 3)
        const fold = angle + 1.32 * t + 0.45 * sin(phase + 7 * t)
        const blade = [-1, 0, 1].map((side) => {
          const v = offset(spine, fold, side * width, side * width * sin(10 * t + angle))
          const vein = side === 0
          if (vein) {
            v.z += 0.38 * width
          }
          return reef.vertex(v, vein ? tint.clone().lerp(gold, 0.22 * t) : tint, 0.085 * h * t * t, 0.18 * t)
        })
        reef.join(last, blade, false)
        last = blade
      }
    }
    reef.site('fronds', p, h, first)
  }

  // Hexagonal basalt steps around the main chimney. A narrow hot seam
  // under the lip and a recessed throat let the basalt silhouette stay dark.
  function vents(p: V, r: number, h: number, phase: number) {
    const basalt = new Color(0x342439)
    const mineral = new Color(0x8f5c61)
    const cinder = new Color(0xff6222)
    const heart = new Color(0xffb24a)
    for (let i = 0; i < 5; i++) {
      const angle = phase + (i * tau) / 5
      const base = offset(p, angle, 0.46 * r)
      const height = h * (0.62 + 0.32 * sin(phase + 4 * i))
      const width = r * (0.2 + 0.042 * sin(3 * i + phase))
      const hot = height > 0.66 * h
      if (hot) {
        reef.site('vent', offset(base, angle, 0, height), width)
      }
      const course = (rise: number, size: number, tint: THREE.Color, glow = 0) =>
        ring(6, (a) => reef.vertex(offset(base, a + phase, size * width, rise), tint, 0, glow))
      const foot = course(-0.85 * r, 1, basalt)
      const shoulder = course(height - 0.48 * width, 0.96, mineral)
      const seam = course(height - 0.39 * width, 0.9, hot ? cinder : basalt, hot ? 0.84 : 0)
      const lip = course(height - 0.3 * width, 0.94, basalt)
      const rim = course(height, 0.86, mineral)
      const throat = course(height - 0.09 * width, 0.58, hot ? cinder : basalt, hot ? 0.65 : 0)
      reef.join(foot, shoulder)
      reef.join(shoulder, seam)
      reef.join(seam, lip)
      reef.join(lip, rim)
      reef.join(rim, throat)
      const core = offset(base, 0, 0, height - 0.28 * width)
      reef.cap(throat, reef.vertex(core, hot ? heart : basalt, 0, hot ? 1 : 0))
    }
  }

  for (const outcrop of reefs) {
    const { x, z, radius } = outcrop
    reef = tile(x, z)
    const p = ground(new Vector3(x, 0, z))
    const composition = Math.floor(random(0, species.length))
    const ridge = 0.5 + 0.5 * sin(x * 0.41 + z * 0.38)
    const height =
      outcrop === landmark
        ? 0.6
        : allowableHeight(p, radius * (random(0.32, 0.61) + ridge * 0.58), 0.68 * radius)
    const phase = random(0, tau)
    contacts?.add(p, radius * 1.92)
    ledge(p, radius, height + 0.1, true)

    // Ledges overlap in asymmetric tiers, each supporting its own colony.
    // The landmark's center supports temple ruins. Only dress its rim.
    const shelfCount = outcrop === landmark ? 0 : temple ? 9 : 7
    for (let i = 0; i < shelfCount; i++) {
      const a = phase + i * 2.4
      const arm = i === 0 ? 0.16 : random(0.58, 0.92)
      const shelf = offset(p, a, radius * arm)
      const r = radius * (i === 0 ? 0.56 : random(0.27, 0.43))
      if (!temple && laneDistance(shelf) < r * 1.2 + 1) {
        continue
      }
      const rise = height * (i === 0 ? 1.25 : random(0.39, 1.18))
      ledge(shelf, r, rise + 0.1)
      contacts?.add(shelf, r * 1.51)
      const bed = ground(shelf.clone(), rise * 0.86)
      // Dress the tops of existing foundations. Keep these independent of
      // the garden's random stream so no placement outline changes with art.
      if (i === 0) {
        const summit = p.clone().setY(rise)
        const available = allowableHeight(p, rise + 1.58 * radius, radius) - rise
        if (temple && available > 0.6 && drums.some((site) => x === site.x && z === site.z)) {
          relief(summit, radius, Math.min(available, radius * 0.86), phase)
        } else if (map.id === 'kelp' && radius >= 2.1 && available > 2) {
          canopy(summit, radius, available, phase)
        } else if (map.id === 'ember' && radius >= 2.2 && available > 0.75) {
          vents(summit, radius, Math.min(available, radius * 0.94), phase)
        }
      }
      const target = Math.min(maxColonySize, radius * (i === 0 ? random(0.89, 1.47) : random(0.45, 0.85)))
      const limit = allowableHeight(bed, rise + target * 1.26, target * 0.41)
      const size = Math.min(target, (limit - rise) / 1.26, Math.max(0.2, laneDistance(bed) - 0.98))
      if (size < 0.27) {
        continue
      }
      reef.root = bed
      reef.germination = i === 4 || i === 7 ? random(0.03, 0.78) : -1
      if (i % 2 === 0 || i === 3) {
        const index = (composition + i) % species.length
        species[index](bed, size)
        if (i === 0 && size > 1.35) {
          const companion = offset(bed, phase, r * 0.66, -r * 0.09)
          if (laneDistance(companion) > size * 0.5 + 1) {
            species[(composition + 1) % species.length](companion, size * 0.55)
          }
        }
      } else {
        leaves(bed, size, 6)
      }
      reef.germination = -1
    }

    for (let j = 0; j < (temple ? 16 : 11); j++) {
      const base = ground(offset(p, phase + j * 2.4, radius * random(0.87, 1.16)), -0.023)
      const scale = radius * random(0.08, 0.24)
      if (!temple && laneDistance(base) < 1 + scale) {
        continue
      }
      stone(base, scale)
      if (j % 3 === 0) {
        const h = Math.min(
          outcrop === landmark ? 0.95 : Infinity,
          allowableHeight(base, random(0.72, 1.6) * radius, 0.46),
          Math.max(0.2, laneDistance(base) - 0.9) * 1.6,
        )
        if (h > 1.43 && base.z < z && j % 2 === 0) {
          kelp(base, h)
        } else {
          leaves(base, h * 0.76, 5)
        }
      }
    }
  }

  // The shelf falls into blue water beyond each wall. Dense kelp forests
  // and taller escarpments alternate with gaps between the coral heads.
  function wall(x: number, z: number, axis: number, index: number) {
    reef = tile(x, z)
    const p = ground(new Vector3(x, 0, z), -1.24)
    const exposure = 0.5 + 0.5 * sin(x * 0.41 + z * 0.33)
    const radius = random(2.3, 3.37)
    const rise = random(1.56, 3.13) + exposure * 1.84
    contacts?.add(p, radius * 1.86)
    ledge(p, radius, rise + 1.24, true)
    const bench = ground(offset(p, axis, radius * 0.69), -0.46)
    const frontHeight = rise * random(0.37, 0.59)
    ledge(bench, radius * 0.63, frontHeight + 0.46)
    const base = ground(bench.clone(), frontHeight * 0.86)
    if (index % 3 === 0) {
      const colony = species[index % species.length]
      colony(base, random(1.38, 2.1))
    } else {
      leaves(base, random(1.38, 2.52), 7)
    }
    const top = ground(p.clone(), rise * 0.86)
    leaves(top, random(1.45, 2.84), 6)
    const stalks = temple || map.id === 'kelp' ? 4 : 2
    for (let i = 0; i < (exposure > 0.5 ? stalks : 1); i++) {
      const start = offset(top, random(0, tau), random(0.27, 1.27))
      kelp(start, random(1.69, 4.12))
    }
  }

  for (const sign of [-1, 1]) {
    const across = Math.ceil((2 * bounds.x + 2.8) / 3.01)
    for (let i = 0; i <= across; i++) {
      wall(-bounds.x - 1.4 + i * 3.01, sign * random(bounds.z + 2.8, bounds.z + 4), (-sign * PI) / 2, i)
    }
    for (let i = 0; i * 3.12 < 2 * bounds.z; i++) {
      wall(sign * random(bounds.x + 2.8, bounds.x + 4), -bounds.z + 0.4 + i * 3.12, sign > 0 ? PI : 0, i)
    }
  }

  if (!contacts) {
    return []
  }

  // Broken bands of eelgrass and washed-up shell grit along both sides
  // of the lane give way to lighter patches of open sand.
  const shore = map.lanes.flatMap((points) =>
    points.slice(1).map((next, i) => ({ here: points[i], next })),
  )
  const along = temple ? 610 : Math.round(shore.length * 0.46)
  const open = temple ? 850 : Math.round(bounds.x * bounds.z * 1.18)
  for (let i = 0; i < along + open; i++) {
    const p = new Vector3(random(-bounds.x, bounds.x), 0, random(-bounds.z, bounds.z))
    if (i < along) {
      const { here, next } = shore[Math.floor(random(0, shore.length))]
      const normal = Math.atan2(next.z - here.z, next.x - here.x) + PI / 2
      const distance = random(1.04, 2.66) * (i % 2 ? 1 : -1)
      p.set(here.x + distance * cos(normal), 0, here.z + distance * sin(normal))
    }
    if (laneDistance(p) < 1.07 || reefs.some((r) => Math.hypot(r.x - p.x, r.z - p.z) < r.radius)) {
      continue
    }
    const patch = sin(p.x * 1.85 + p.z) + 0.7 * sin(p.z * 2.33 - p.x)
    const size = random(0.062, 0.24)
    if (patch < -0.44) {
      continue
    }
    reef = tile(p.x, p.z)
    ground(p, -0.019)
    contacts?.add(p, size * 1.98)
    stone(p, size)
    if (i % 23 === 0 && laneDistance(p) > 1.48) {
      star(ground(offset(p, random(0, tau), 0.26), 0.018), random(0.16, 0.29))
    } else if (patch > 0.24) {
      leaves(p, random(0.18, 0.45), 5)
    } else {
      stone(offset(p, random(0, tau), size * 1.3), size * 0.54)
    }
  }

  // Small luminous colonies follow the sheltered side of each ledge.
  for (const { x, z, radius } of reefs) {
    reef = tile(x, z)
    const angle = random(0, tau)
    for (let i = 0; i < (temple ? 6 : 3); i++) {
      const p = ground(offset(new Vector3(x, 0, z), angle + i * 0.99, radius * random(0.96, 1.22)), 0.018)
      if (laneDistance(p) < 1.1) {
        continue
      }
      const size = random(0.105, 0.27)
      for (let j = 0; j < (temple ? 7 : 5); j++) {
        const a = j * 2.4
        const q = offset(p, a, size * random(0.08, 0.6))
        branch(
          q,
          a,
          size * random(0.4, 1.1),
          size * 0.25,
          size * 0.066,
          root,
          i % 4 === 0 ? tip : body,
          true,
        )
      }
    }
  }

  // Short eelgrass grows in broken drifts along the current. Keep the sand
  // under a defense flat and all the new growth below the base of its crown.
  const spine = new Color(0x20174c)
  const spineTip = new Color(0xcc96ff)
  function urchin(p: V, r: number) {
    const base = offset(p, 0, 0, r * 0.25)
    const rim = ring(8, (a) => reef.vertex(offset(base, a, r * 0.55), spine))
    reef.cap(rim, reef.vertex(offset(base, 0, 0, r * 0.6), spine))
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4
      const h = (i + 1) / 23
      const width = Math.sqrt(1 - h * h)
      const root = offset(base, a, r * width * 0.36, r * h * 0.4)
      const tip = offset(base, a, r * width, r * h)
      const foot = ring(3, (angle) => reef.vertex(offset(root, angle, r * 0.15), spine))
      const end = reef.vertex(tip, spineTip, 0, 0.22)
      reef.cap(foot, reef.flex(end, a + PI / 2, 0.15 * r, 0, p.x + p.z + a * 2))
    }
  }

  function drift(center: V, direction: number, size: number) {
    for (let i = -4; i <= 4; i++) {
      const base = offset(center, direction, i * 0.34 + random(-0.13, 0.13))
      const p = ground(offset(base, direction + PI / 2, random(-0.28, 0.28) + i * i * 0.034), -0.024)
      if (
        Math.abs(p.x) > bounds.x ||
        Math.abs(p.z) > bounds.z ||
        laneDistance(p) < 1.44 ||
        reefs.some((r) => (r.x - p.x) ** 2 + (r.z - p.z) ** 2 < r.radius ** 2)
      ) {
        continue
      }
      reef = tile(p.x, p.z)
      const h = size * (1 - Math.abs(i) * 0.12) * random(0.6, 1.05)
      contacts?.add(p, h * 1.45)
      if (i === 0 && random() < 0.36) {
        urchin(p, h * 0.56)
      } else if (i === 1 || i === -2) {
        stone(p, h * 0.72)
        crust(offset(p, direction, 0.07, h * 0.29), h * 0.14, direction)
      } else {
        leaves(p, h, 5)
      }
    }
  }

  for (const path of map.lanes) {
    for (let i = 8; i < path.length; i += Math.floor(random(22, 49))) {
      const p = path[i]
      const axis = Math.atan2(p.z - path[i - 1].z, p.x - path[i - 1].x)
      const side = random() < 0.5 ? -1 : 1
      const bank = offset(new Vector3(p.x, 0, p.z), axis + (side * PI) / 2, random(1.86, 3.2))
      drift(bank, axis + random(-0.55, 0.55), random(0.63, 0.98))
    }
  }
  for (let i = 0; i < bounds.x * bounds.z * 0.12; i++) {
    const p = new Vector3(random(-bounds.x, bounds.x), 0, random(-bounds.z, bounds.z))
    if (laneDistance(p) > 3.4) {
      drift(p, sin(p.x * 0.32 + p.z * 0.18), random(0.56, 1.06))
    }
  }

  // Continue the low growth past the shrine toward the outer wall. Use
  // the open side of the seed, leaving the last approach clear on forks.
  const shrine = new Vector3(map.seed.x, 0, map.seed.z)
  const seaward = Math.atan2(map.seed.z / bounds.z, map.seed.x / bounds.x)
  for (const side of [-1, 1]) {
    const angle = seaward + side * 0.63
    const base = offset(shrine, angle, side > 0 ? 4.6 : 3.7)
    drift(base, angle + PI / 2, 0.93)
    drift(offset(base, angle, 1.8), angle + 0.6 * side, 0.68)
  }

  return Array.from(tiles.values(), batch => {
    const geometry = batch.geometry()
    geometry.computeBoundingSphere()
    geometry.boundingSphere!.radius += temple ? 0.65 : 0.8
    return { geometry, sites: batch.sites }
  })
}

let sharedMinerals: THREE.DataTexture | undefined

// Seamless mineral deposits, fissures and fine pitting. Generate once per
// session, then sample with mipmaps so distant rock faces stay stable.
function limestone() {
  if (sharedMinerals) {
    return sharedMinerals
  }

  const side = 256
  const pixels = new Uint8Array(side * side * 4)
  const grid = new Float32Array(side * side)
  const random = seeded32(261)
  for (let i = 0; i < grid.length; i++) {
    grid[i] = random()
  }

  function noise(x: number, z: number, period: number) {
    const u = Math.floor(x / period)
    const v = Math.floor(z / period)
    const mask = side / period - 1
    const s = THREE.MathUtils.smoothstep(x / period - u, 0, 1)
    const t = THREE.MathUtils.smoothstep(z / period - v, 0, 1)
    const a = u & mask
    const b = (u + 1) & mask
    const c = (v & mask) * side
    const d = ((v + 1) & mask) * side
    return (grid[a + c] * (1 - s) + grid[b + c] * s) * (1 - t) + (grid[a + d] * (1 - s) + grid[b + d] * s) * t
  }

  for (let z = 0; z < side; z++) {
    for (let x = 0; x < side; x++) {
      const i = z * side + x
      const grain = grid[i]
      const pores = noise(x, z, 2)
      const mottling =
        0.48 * noise(x, z, 32) + 0.26 * noise(x, z, 16) + 0.16 * noise(x, z, 8) + 0.1 * noise(x, z, 4)
      const seam = Math.abs(mottling + 0.07 * pores - 0.54)
      pixels[4 * i] = 255 * mottling
      pixels[4 * i + 1] = 255 * THREE.MathUtils.smoothstep(seam, 0.01, 0.095)
      pixels[4 * i + 2] = 255 * (0.7 * pores + 0.3 * grain)
      pixels[4 * i + 3] = 255
    }
  }

  const map = new THREE.DataTexture(pixels, side, side)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.magFilter = THREE.LinearFilter
  map.userData.shared = true
  map.needsUpdate = true
  sharedMinerals = map
  return map
}

export type GardenTileData = {
  sites: GardenSite[]
  index: Uint16Array | Uint32Array
  position: Float32Array
  normal: Float32Array
  color: Float32Array
  current: Float32Array
  flex?: Int8Array
  colony?: Float32Array
  sphereCenter: [number, number, number]
  sphereRadius: number
}

export type GardenData = {
  tiles: GardenTileData[]
  contacts: {
    index: Uint16Array | Uint32Array
    position: Float32Array
    color: Float32Array
  }
  rockRims: Point[][]
}

export function buildGardenData(map = currentReef): GardenData {
  const contacts = new Contacts(map.bounds)
  const rocks = rockFootprints()
  const tiles = populate(map, contacts, rocks).map(({ geometry, sites }) => {
    const sphere = geometry.boundingSphere!
    const tile: GardenTileData = {
      sites,
      index: geometry.getIndex()!.array as Uint16Array | Uint32Array,
      position: geometry.getAttribute('position').array as Float32Array,
      normal: geometry.getAttribute('normal').array as Float32Array,
      color: geometry.getAttribute('color').array as Float32Array,
      current: geometry.getAttribute('current').array as Float32Array,
      flex: geometry.getAttribute('flex')?.array as Int8Array | undefined,
      sphereCenter: [sphere.center.x, sphere.center.y, sphere.center.z],
      sphereRadius: sphere.radius,
    }
    const colony = geometry.getAttribute('colony')
    if (colony) {
      tile.colony = colony.array as Float32Array
    }
    return tile
  })
  const contactGeo = contacts.geometry()
  return {
    tiles,
    contacts: {
      index: contactGeo.getIndex()!.array as Uint16Array | Uint32Array,
      position: contactGeo.getAttribute('position').array as Float32Array,
      color: contactGeo.getAttribute('color').array as Float32Array,
    },
    rockRims: rocks.exportRims(),
  }
}

export function createGarden(scene: THREE.Scene, map = currentReef, prebuilt?: GardenData) {
  const time = { value: 0 }
  const growth = { value: 0 }
  const flex = { value: 0 }
  const minerals = limestone()
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
  material.onBeforeCompile = (shader) => {
    // Thin branches can cover a multisample without covering the pixel center.
    // Interpolate inside the triangle so tint and emission cannot extrapolate
    // into a one-frame HDR spike as the camera or foliage moves.
    const reefVaryings = `
      centroid varying vec4 vColor;
      centroid varying float glow;
      centroid varying vec3 reefPosition;
    `
    shader.uniforms.reefTime = time
    shader.uniforms.reefGrowth = growth
    shader.uniforms.reefFlex = flex
    shader.uniforms.minerals = { value: minerals }
    shader.vertexShader =
      `
      uniform float reefTime;
      uniform float reefFlex;
      attribute vec2 current;
      attribute vec4 flex;
      #ifdef REEF_GROWTH
        uniform float reefGrowth;
        attribute vec4 colony;
      #endif
    ` +
      shader.vertexShader.replace('#include <color_pars_vertex>', reefVaryings).replace(
        '#include <begin_vertex>',
        `
      #ifdef REEF_GROWTH
        float age = smoothstep(colony.w, colony.w + 0.20, reefGrowth);
        vec3 transformed = mix(colony.xyz, position, age);
      #else
        float age = 1.;
        vec3 transformed = position;
      #endif
      float flow = reefTime * 1.09 + position.x * 0.67 + position.z * .85;
      transformed.xz += age * current.x * vec2(sin(flow) + .22 * sin(2.1 * flow), .54 * cos(flow * .73));
      if (reefFlex > 0. && dot(flex.xyz, flex.xyz) > 0.) {
        float phase = flex.w * 6.2831853;
        float bend = .5 + .33 * sin(.86 * reefTime + phase) + .17 * sin(1.53 * reefTime + 2. * phase);
        transformed += flex.xyz * (age * reefFlex * bend);
      }
      reefPosition = position;
      glow = current.y * (0.97 + 0.16 * sin(flow));
    `,
      )
    shader.fragmentShader =
      `
      uniform sampler2D minerals;
      uniform float reefTime;
    ` +
      shader.fragmentShader
        .replace('#include <color_pars_fragment>', reefVaryings)
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      vec3 p = reefPosition;
      vec2 uvRock = (p.xz + p.y * vec2(.44, .85)) * .34;
      vec3 coarse = texture2D(minerals, uvRock).rgb;
      vec3 fine = texture2D(minerals, (p.xy - p.z * vec2(.83, .42)) * .83).rgb;
      float stone = step(glow, -.5);
      float relief = .46 * coarse.r + .23 * coarse.g + .18 * fine.g + .13 * coarse.b;
      float band = sin(p.y * 36. + 13. * coarse.r + 3. * fine.r);
      float turf = smoothstep(.51, .74, coarse.r + .12 * fine.g);
      vec3 patina = mix(vec3(.37, .58, 1.09), vec3(.48,.95,.94), turf);
      vec3 shelf = patina * (.26 + 1.22 * relief + .15 * band + .43 * (coarse.b - .5));
      vec3 tissue = vec3(.71 + .39 * coarse.r + .23 * fine.g);
      float sun = sin(dot(p.xz, vec2(2.2, 1.5)) + 8. * coarse.r + .24 * reefTime);
      diffuseColor.rgb *= mix(tissue, shelf, stone) * (.95 + .10 * pow(.5 + .5 * sun, 3.));
    `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
      #include <normal_fragment_maps>
      // Perturb the view-space normal with the relief gradient on the stone.
      vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
      vec3 tx = cross(dy, normal), ty = cross(normal, dx);
      float det = dot(dx, tx);
      vec3 slope = tx * dFdx(relief) + ty * dFdy(relief);
      normal = normalize(normal - stone * .052 * sign(det) * slope / max(abs(det), .000001));
    `,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `totalEmissiveRadiance += max(0., glow) * diffuseColor.rgb;
          float speckles=smoothstep(.72,.81,fine.b)*smoothstep(.54,.69,coarse.g);
          totalEmissiveRadiance += stone * speckles * vec3(.01,1.8,1.65) * (.68+.12*sin(p.y*3.+p.x+reefTime*.85));`,
        )
  }

  // Both variants retain the current, glow, mineral tint and shadow reception.
  const growing = material.clone()
  growing.onBeforeCompile = material.onBeforeCompile
  growing.defines = { ...material.defines, REEF_GROWTH: 1 }
  // Three binds a constant for missing attributes. Rigid tiles need neither
  // an all-zero buffer nor another pair of shader variants.
  for (const variant of [material, growing]) {
    Object.assign(variant, { defaultAttributeValues: { flex: [0, 0, 0, 0] } })
  }

  // The sun's static shadow map is baked on startup. Exclude future growth.
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })
  depth.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec4 colony;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        'vec3 transformed = colony.w < 0. ? position : colony.xyz;',
      )
  }
  const life = gardenLife(scene, map.id)
  const rocks = rockFootprints(prebuilt?.rockRims)

  function addTile(geometry: THREE.BufferGeometry, sites: GardenSite[]) {
    life.register(geometry, sites)
    const grows = geometry.hasAttribute('colony')
    const garden = new THREE.Mesh(geometry, grows ? growing : material)
    garden.name = 'Living reef'
    garden.receiveShadow = true
    garden.castShadow = true
    if (grows) {
      garden.customDepthMaterial = depth
    }
    scene.add(garden)
  }

  if (prebuilt) {
    for (const tile of prebuilt.tiles) {
      const geometry = new THREE.BufferGeometry()
      geometry.setIndex(new THREE.BufferAttribute(tile.index, 1))
      geometry.setAttribute('position', new THREE.BufferAttribute(tile.position, 3))
      geometry.setAttribute('normal', new THREE.BufferAttribute(tile.normal, 3))
      geometry.setAttribute('color', new THREE.BufferAttribute(tile.color, 3))
      geometry.setAttribute('current', new THREE.BufferAttribute(tile.current, 2))
      if (tile.flex) {
        geometry.setAttribute('flex', new THREE.BufferAttribute(tile.flex, 4, true))
      }
      if (tile.colony) {
        geometry.setAttribute('colony', new THREE.BufferAttribute(tile.colony, 4))
      }
      geometry.boundingSphere = new THREE.Sphere(
        new THREE.Vector3(...tile.sphereCenter),
        tile.sphereRadius,
      )
      addTile(geometry, tile.sites)
    }

    const contactGeo = new THREE.BufferGeometry()
    contactGeo.setIndex(new THREE.BufferAttribute(prebuilt.contacts.index, 1))
    contactGeo.setAttribute('position', new THREE.BufferAttribute(prebuilt.contacts.position, 3))
    contactGeo.setAttribute('color', new THREE.BufferAttribute(prebuilt.contacts.color, 4))
    scene.add(
      new THREE.Mesh(
        contactGeo,
        new THREE.MeshBasicMaterial({
          transparent: true,
          vertexColors: true,
          depthWrite: false,
        }),
      ),
    )
  } else {
    const contacts = new Contacts(map.bounds)
    for (const { geometry, sites } of populate(map, contacts, rocks)) {
      addTile(geometry, sites)
    }
    scene.add(contacts.mesh())
  }

  let firstFrame = true
  function update(timeSeconds: number, progress: number, camera?: THREE.PerspectiveCamera) {
    const dt = Math.max(0, timeSeconds - time.value)
    time.value = timeSeconds
    growth.value = THREE.MathUtils.damp(growth.value, progress, 2.3, dt)
    flex.value = camera ? flexRange : 0
    // The shader clock spans the whole expedition. A new reef starts quiet.
    life.update(firstFrame ? 0 : dt, growth.value, camera)
    firstFrame = false
  }
  return { update, onRock: rocks.contains, polyp: life.polyp }
}
