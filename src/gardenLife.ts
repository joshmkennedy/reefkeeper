import * as T from 'three'
import type { Reef } from './layout.ts'
import { radialTexture } from './textures.ts'

type Kind = 'fronds' | 'anemone' | 'rose' | 'fan' | 'coral' | 'clam' | 'pen' | 'sponge' | 'vent'

// Plain values travel with each tile through the scenery worker. Sponge
// and vent sites describe a mouth radius, other sites a rooted vertex span.
export type GardenSite = {
  kind: Kind
  x: number
  y: number
  z: number
  size: number
  angle: number
  first: number
  count: number
  germination: number
}

type Site = GardenSite & { geometry: T.BufferGeometry }
type Motion = (seconds: number, visible: boolean, camera?: T.PerspectiveCamera) => boolean
const { smoothstep: ease, clamp } = T.MathUtils
const { sin, cos, PI } = Math

// Match the end of the garden shader's growth curve.
function mature(site: Site, growth: number) {
  return growth >= site.germination + .2
}

// Keep the rest pose of just the moving colony. Upload only that interval
// of the batch and restore it exactly when the gesture finishes.
function animateColony(site: Site, direction: number): Motion {
  const { kind, x, y, z, size, angle, first, count, geometry } = site
  const pulse = kind === 'coral' || kind === 'fan'
  const attribute = geometry.getAttribute(pulse ? 'current' : 'position') as T.BufferAttribute
  const start = first * attribute.itemSize
  const rest = attribute.array.slice(start, start + count * attribute.itemSize)
  const positions = geometry.getAttribute('position')
  const duration = pulse ? 3.4 : kind === 'anemone' ? 4.6 : 5.2
  const a = cos(angle)
  const b = sin(angle)

  let dirty = false
  return (seconds, visible) => {
    const t = seconds / duration
    const done = t >= 1
    if (!done && !visible) {
      return false
    }
    if (done) {
      if (!dirty) {
        return true
      }
      attribute.array.set(rest, start)
    } else if (pulse) {
      for (let i = 0; i < count; i++) {
        const height = (positions.getY(i + first) - y) / size
        const wave = (t - .43 * clamp(height, 0, 1)) / .57
        const flash = sin(PI * clamp(wave, 0, 1))
        attribute.array[start + 2 * i + 1] = rest[2 * i + 1] * (1 + .58 * flash * flash)
      }
    } else {
      const swell = sin(PI * t) ** 2
      const tuck = ease(t, 0, .14) * (1 - ease(t, .31, 1))
      const open = ease(t, 0, .48) * (1 - ease(t, .69, .81))
      for (let i = 0; i < rest.length; i += 3) {
        const dx = rest[i] - x
        const dy = rest[i + 1] - y
        const dz = rest[i + 2] - z
        const h = clamp(dy / size, 0, 1)
        let scale = 1
        let lift = 0
        let side = 0
        if (kind === 'anemone') {
          scale -= .52 * tuck * h
          lift = -.53 * dy * tuck
        } else if (kind === 'clam') {
          // Spread the two lips perpendicular to the common hinge.
          side = (dz * a - dx * b) * (.88 * open - .22 * tuck) * h
        } else if (kind === 'pen') {
          const fold = sin(PI * clamp((t - .44 * h) / .56, 0, 1)) ** 2
          side = -.42 * (dx * a + dz * b) * fold
        } else if (kind === 'rose') {
          scale += .11 * swell
          lift = -.08 * dy * swell
        } else {
          // A single passing surge, with a delayed follow-through at the tips.
          side = direction * Math.min(size * .17, .42) * h * h * swell * sin(6 * t - h)
          lift = -.04 * h * Math.abs(side)
        }
        const along = kind === 'pen' || kind === 'fronds'
        attribute.setXYZ(first + i / 3, x + dx * scale + side * (along ? a : -b),
          y + dy + lift, z + dz * scale + side * (along ? b : a))
      }
    }
    // A culled tile may still have a pending restoration. Queue this span
    // once until Three uploads it, without dropping another colony's range.
    dirty = true
    if (!attribute.updateRanges.some(range => range.start === start && range.count === rest.length)) {
      attribute.addUpdateRange(start, rest.length)
    }
    attribute.needsUpdate = true
    return done
  }
}

// A small feather crown, a pair of eyes and a flexible stalk. All parts
// share one sphere and one draw, and only appear during a visit.
function curiousPolyp() {
  const mesh = new T.InstancedMesh(new T.SphereGeometry(1, 12, 8), new T.MeshLambertMaterial(), 22)
  mesh.name = 'Curious polyp'
  mesh.visible = false
  // The whole visit is culled at its tube, including the extended crown.
  // A cached sphere from the first (tucked) instance pose would be too small.
  mesh.frustumCulled = false
  const part = new T.Object3D()
  const color = new T.Color()
  // Allocate instance colors before the renderer's idle shader warmup.
  mesh.setColorAt(0, color)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  let painted = false

  function start(site: Site, camera: T.PerspectiveCamera, direction: number): Motion {
    const { x, y, z, size } = site
    mesh.position.set(x, y, z)
    const distance = camera.position.distanceTo(mesh.position)
    const facing = Math.atan2(camera.position.x - x, camera.position.z - z)
    let retreat = 4.3

    return (t, visible, view) => {
      if (view && t > .85 && view.position.distanceTo(mesh.position) < distance * .86) {
        retreat = Math.min(retreat, t)
      }
      const rise = (.43 * ease(t, 0, .68) + .57 * ease(t, .94, 1.66)) * (1 - ease(t, retreat, retreat + .65))
      mesh.visible = visible && rise > 0
      if (!mesh.visible) {
        return rise <= 0
      }
      const turn = direction * (.52 * ease(t, 1.45, 2.2) - 1.04 * ease(t, 2.58, 3.38))
      mesh.rotation.y = facing + turn
      // Unfurl only after the head clears the lip. The tucked crown starts
      // below the tube's recessed floor even from directly overhead.
      const emerge = ease(rise, 0, .4)
      mesh.scale.setScalar(size * emerge)
      mesh.position.y = y - size * 3.7 * (1 - emerge)
      const lift = -1.04 + rise * (2.32 + .07 * sin(t * 4))
      const lean = .52 * rise * rise
      const spread = ease(rise, .37, 1)
      const blink = 1 - .86 * sin(PI * clamp((t - 2.31) / .21, 0, 1))
      let index = 0
      function bead(tint: number, x: number, y: number, z: number, w: number, h: number, depth: number, roll = 0) {
        part.position.set(x, y, z)
        part.scale.set(w, h, depth)
        part.rotation.z = roll
        part.updateMatrix()
        mesh.setMatrixAt(index, part.matrix)
        if (!painted) {
          mesh.setColorAt(index, color.setHex(tint))
        }
        index++
      }
      bead(0x168b89, 0, lift / 2 - .3, lean / 2, .34, .55 + lift / 2, .36)
      for (let i = -3; i <= 3; i++) {
        const a = i * .53 * spread + .07 * spread * sin(4 * t + i * .65)
        const reach = .43 + .57 * spread
        const u = reach * sin(a)
        const v = reach * cos(a)
        bead(0x43d5b7, u * .73, lift + v * .73, lean - .36, .14, .49 * reach, .16, -a)
        bead(0xffbd65, u * 1.18, lift + v * 1.18, lean - .36, .13, .16, .13)
      }
      const width = .52 + .3 * spread
      bead(0x36ceb8, 0, lift, lean, width, .64, width * .8)
      for (const s of [-1, 1]) {
        bead(0xffedb9, .34 * s, lift + .38, lean + .38, .27, .29 * blink, .25 * blink)
        bead(0x051a34, .34 * s, lift + .38 + .14 * blink, lean + .38 + .14 * blink, .18, .18 * blink, .17 * blink)
        bead(0xb7ffff, .34 * s - .04, lift + .38 + .25 * blink, lean + .38 + .22 * blink, .046, .046 * blink, .046 * blink)
      }
      mesh.count = index
      mesh.instanceMatrix.needsUpdate = true
      if (!painted) {
        mesh.instanceColor!.needsUpdate = true
        painted = true
      }
      return false
    }
  }
  return { mesh, start }
}

function exhale() {
  const group = new T.Group()
  group.name = 'Reef bubbles'
  group.visible = false
  const texture = radialTexture(64, (d, x, y) => {
    const glint = 1 - ease(Math.hypot(x + .36, y - .46), .08, .31)
    const rim = .04 + (.48 - y * .24) * ease(d, .68, .9)
    return Math.min(1, glint + rim) * (1 - ease(d, .9, 1))
  })
  const sizes = [.7, 1, .49, .63]
  const bubbles = sizes.map(() => {
    const bubble = new T.Sprite(new T.SpriteMaterial({ map: texture, color: 0xc8faff, depthWrite: false }))
    group.add(bubble)
    return bubble
  })
  function start(site: Site): Motion {
    group.position.set(site.x, site.y, site.z)
    const size = Math.min(.24, site.size)
    return (t, visible) => {
      group.visible = visible && t < 3.6
      if (!group.visible) {
        return t >= 3.6
      }
      for (const [i, bubble] of bubbles.entries()) {
        const age = clamp((t - i * .33) / 2.6, 0, 1)
        bubble.position.set(.14 * sin(8 * age + i) * age, age * (1.7 + .18 * i), .23 * age * cos(5 * age + i))
        const diameter = size * sizes[i] * (.55 + .45 * age)
        bubble.scale.set(diameter, diameter * (.94 + .06 * sin(age * 15)), 1)
        bubble.material.opacity = .83 * ease(age, 0, .12) * (1 - ease(age, .55, 1))
      }
      return false
    }
  }
  return { group, start }
}

// Use an independent visual clock. Only search for a visible colony when
// an event is due, never on every frame or once per plant per frame.
export function gardenLife(scene: T.Scene, reef: Reef['id'], random = Math.random) {
  const polyp = curiousPolyp()
  const bubbles = exhale()
  scene.add(polyp.mesh, bubbles.group)
  const sites: Site[] = []
  const projected = new T.Vector3()
  const projection = new T.Matrix4()
  const frustum = new T.Frustum()
  const bounds = new T.Sphere()
  let elapsed = 0
  let next = 15 + random() * 15
  let peek = 40 + random() * 50
  let puff = 30 + random() * 48
  let active: Motion | undefined
  let started = 0
  let last: Site | undefined

  function register(geometry: T.BufferGeometry, locations: GardenSite[]) {
    for (const site of locations) {
      sites.push({ ...site, geometry })
    }
  }

  function choose(camera: T.PerspectiveCamera, growth: number) {
    let best: Site | undefined
    let priority = -1
    let total = 0
    for (const site of sites) {
      if (!mature(site, growth)) {
        continue
      }
      const { x, y, z, size, kind } = site
      const mouth = kind === 'sponge' || kind === 'vent'
      const curious = kind === 'sponge' && elapsed >= peek
      if (mouth && !curious && elapsed < puff) {
        continue
      }
      projected.set(x, y + (mouth ? 0 : size * .6), z).project(camera)
      if (Math.abs(projected.x) > .84 || Math.abs(projected.y) > .64 || Math.abs(projected.z) > 1) {
        continue
      }

      // Prefer the reef's characteristic growth without synchronizing patches.
      const local = (reef === 'kelp' && kind === 'fronds') || (reef === 'mirror' && kind === 'clam')
        || (reef === 'crown' && kind === 'pen') || (reef === 'ember' && kind === 'rose')
      // A weighted draw prevents abundant ground cover from monopolizing
      // the view. Give an overdue visitor its own turn when a tube is visible.
      const tier = curious ? 2 : mouth ? 1 : 0
      if (tier < priority) {
        continue
      }
      if (tier > priority) {
        priority = tier
        total = 0
      }
      const weight = (local ? 3 : 1) * (kind === 'fronds' ? .12 : 1) * size * size * (site === last ? .05 : 1)
      total += weight
      if (random() * total < weight) {
        best = site
      }
    }
    return best
  }

  function update(dt: number, growth: number, camera?: T.PerspectiveCamera) {
    // Losing or selling a turret can shrink a tube during a visit.
    if (!camera || (active && last && !mature(last, growth))) {
      if (active) {
        active(Infinity, false)
        active = undefined
      }
      return
    }
    if (dt <= 0) {
      return
    }
    elapsed += dt
    if (active) {
      // Only the single active gesture needs a visibility check. Its clock
      // keeps running while hidden so returning never replays missed motion.
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      frustum.setFromProjectionMatrix(projection)
      if (active(elapsed - started, frustum.intersectsSphere(bounds), camera)) {
        active = undefined
      }
      return
    }
    if (elapsed < next) {
      return
    }
    const site = choose(camera, growth)
    if (!site) {
      next = elapsed + 4
      return
    }

    const direction = random() < .5 ? -1 : 1
    started = elapsed
    next = elapsed + 15 + 15 * random()
    last = site
    bounds.center.set(site.x, site.y, site.z)
    if (site.kind === 'sponge' && elapsed >= peek) {
      bounds.center.y += site.size
      bounds.radius = 3.5 * site.size
      active = polyp.start(site, camera, direction)
      peek = elapsed + 110 + 100 * random()
    } else if (site.kind === 'sponge' || site.kind === 'vent') {
      bounds.center.y += 1.2
      bounds.radius = 1.6
      active = bubbles.start(site)
      puff = elapsed + (site.kind === 'vent' ? 46 : 96) + 70 * random()
    } else {
      bounds.center.y += site.size * .5
      bounds.radius = site.size * 1.5
      active = animateColony(site, direction)
    }
  }

  return {
    register, update,
    get polyp() {
      return sites.some(site => site.kind === 'sponge') ? polyp.mesh : undefined
    },
  }
}
