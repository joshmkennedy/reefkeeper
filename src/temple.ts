import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

import { floorDrop, landmarkFor, currentReef as defaultReef } from './layout.ts'
import { seeded } from './random.ts'
import { radialTexture } from './textures.ts'

const tau = Math.PI * 2
const stone = 0x74928c
const edge = 0x91a99e
const inset = 0x385759
const algae = 0x456d55
const calcite = 0xb9af8a

function mergeAndRelease(shapes: THREE.BufferGeometry[]) {
  const geometry = mergeGeometries(shapes)
  for (const shape of shapes) {
    shape.dispose()
  }
  shapes.length = 0
  return geometry
}

type MasonryBatch = {
  position: Float32Array
  normal: Float32Array
  color: Float32Array
  uv: Float32Array
}

export type TempleData = {
  rock?: MasonryBatch
  luminous?: MasonryBatch
  shadows: {
    position: Float32Array
    normal: Float32Array
    uv: Float32Array
    index: Uint16Array | Uint32Array
  }
  portals: { x: number; y: number; z: number; tilt: number; turn: number }[]
  shrine: { x: number; y: number; z: number }
}

// Bake transforms and tints for the whole colonnade into one draw per finish.
function masonry(root: THREE.Group) {
  const rock = 'rock' as const
  const luminous = 'luminous' as const
  type Finish = typeof rock | typeof luminous
  const batches = new Map<Finish, THREE.BufferGeometry[]>()

  function add(
    parent: THREE.Object3D,
    shape: THREE.BufferGeometry,
    color: number,
    finish: Finish = rock,
  ) {
    const mesh = new THREE.Mesh(shape)
    mesh.userData.tint = color
    mesh.userData.finish = finish
    parent.add(mesh)
    return mesh
  }

  function finish() {
    const v = new THREE.Vector3()
    root.updateMatrixWorld(true)
    root.traverse((mesh) => {
      if (!(mesh instanceof THREE.Mesh)) {
        return
      }

      const kind = mesh.userData.finish as Finish
      let geo = mesh.geometry
      if (geo.index) {
        geo = mesh.geometry.toNonIndexed()
        mesh.geometry.dispose()
      }
      geo.applyMatrix4(mesh.matrixWorld)
      const positions = geo.getAttribute('position')
      const normals = geo.getAttribute('normal')
      const tint = new THREE.Color(mesh.userData.tint)
      const colors = new Float32Array(positions.count * 3)
      const uvs = new Float32Array(positions.count * 2)
      for (let i = 0; i < positions.count; i++) {
        const { x, y, z } = v.fromBufferAttribute(positions, i)
        if (kind === rock) {
          // Project each triangle onto its dominant plane before batching.
          const first = i - (i % 3)
          const nx = Math.abs(normals.getX(first))
          const ny = Math.abs(normals.getY(first))
          const nz = Math.abs(normals.getZ(first))
          uvs[2 * i] = (nx > Math.max(ny, nz) ? z : x) / 3
          uvs[2 * i + 1] = (ny >= Math.max(nx, nz) ? z : y) / 3
          const wear = 0.031 * Math.sin(7 * x + 3 * y - z) + 0.017 * Math.cos(17 * z + 10 * x + y)
          positions.setXYZ(i, x + wear, y + wear * Math.sin(8 * z + 3 * x), z + wear * Math.sin(12 * y))
          const stain = 0.89 + 0.17 * Math.sin(3.2 * x + y + z) - 0.43 * Math.max(0, 1 - y * 1.7)
          const moss = Math.max(0, normals.getY(i)) * (0.62 + 0.36 * Math.sin(5 * x + 4 * z))
          colors[i * 3] = tint.r * stain * (1 - moss * 0.5)
          colors[i * 3 + 1] = tint.g * stain
          colors[i * 3 + 2] = tint.b * stain * (1 - moss * 0.4)
        } else {
          tint.toArray(colors, i * 3)
        }
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))

      const group = batches.get(kind) ?? []
      group.push(geo)
      batches.set(kind, group)
    })
    root.clear()

    const pack = (kind: Finish): MasonryBatch | undefined => {
      const shapes = batches.get(kind)
      if (!shapes?.length) {
        return
      }
      const geometry = mergeAndRelease(shapes)
      return {
        position: geometry.getAttribute('position').array as Float32Array,
        normal: geometry.getAttribute('normal').array as Float32Array,
        color: geometry.getAttribute('color').array as Float32Array,
        uv: geometry.getAttribute('uv').array as Float32Array,
      }
    }

    return {
      rock: pack(rock),
      luminous: pack(luminous),
    }
  }

  return { add, finish, luminous }
}

// Each arch stone is a separate wedge. Narrow gaps read as mortar at board scale.
function wedge(inner: number, outer: number, width: number, depth: number) {
  const shape = new THREE.Shape()
  const half = width / 2
  const c = Math.cos(half),
    s = Math.sin(half)
  shape.moveTo(inner * c, -inner * s)
  shape.lineTo(outer * c, -outer * s)
  shape.lineTo(outer * c, outer * s)
  shape.lineTo(inner * c, inner * s)
  shape.closePath()
  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: 0.024,
    bevelThickness: 0.03,
  }).translate(0, 0, -depth / 2)
}

function vortex() {
  const material = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv * 2. - 1.;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float time;
      void main() {
        float d = length(vUv);
        float a = atan(vUv.y, vUv.x);
        float curl = 3. * a + d * 9. - time * 1.3;
        float ripple = sin(curl + 1.7 * sin(a * 4. + d * 12. + time)) * .026;
        ripple += .012 * sin(17. * a + 13. * d + time * 1.9);
        float lip = 1. - smoothstep(.0,.072,abs(d + ripple - .897));
        float current = pow(.5 + .5 * sin(6. * a + d * 32. + ripple * 75. - time * 2.), 4.);
        float veil = smoothstep(.21,.93,d) * (.43 + .18 * sin(curl) + current * .3);
        vec3 color = vec3(.002,.022,.033) + vec3(.005,1.85,2.5) * veil;
        color += vec3(.04,5.3,4.9) * lip;
        gl_FragColor = vec4(color, .94 * (1. - smoothstep(.94,1.,d)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  return new THREE.Mesh(new THREE.CircleGeometry(1.59, 72), material)
}

let sharedLimestone: { map: THREE.DataTexture; bumpMap: THREE.DataTexture } | undefined

// Tileable mineral bands, hairline fractures and scattered algal colonies.
// Bake once per session into color and height maps so reef switches stay fast.
function limestone() {
  if (!sharedLimestone) {
    const size = 256
    const relief = new Uint8Array(size * size)
    const color = new Uint8Array(size * size * 4)
    const field = new Float32Array(size * size)
    const random = seeded(193347)

    for (let n = 4; n <= size; n *= 2) {
      const samples = Float32Array.from({ length: n * n }, random)
      const amplitude = (4 / n) ** 0.61
      for (let i = 0; i < field.length; i++) {
        const x = ((i % size) * n) / size,
          y = (Math.floor(i / size) * n) / size
        const a = Math.floor(x),
          b = Math.floor(y)
        const s = x - a,
          t = y - b
        const left = samples[a + n * b] * (1 - t) + samples[a + n * ((b + 1) % n)] * t
        const right =
          samples[((a + 1) % n) + n * b] * (1 - t) + samples[((a + 1) % n) + n * ((b + 1) % n)] * t
        field[i] += ((1 - s) * left + s * right - 0.5) * amplitude
      }
    }

    for (let i = 0; i < field.length; i++) {
      const v = field[i]
      const moss = THREE.MathUtils.smoothstep(v, 0.12, 0.44)
      const grain = random()
      const gap = Math.abs(v + 0.16) < 0.021 ? 0.46 : 0
      const shade = Math.max(0.08, 0.7 + grain * 0.23 + 0.26 * v - gap)
      relief[i] = Math.min(255, shade * 205)
      color[i * 4] = 210 * shade * (1 - 0.73 * moss)
      color[i * 4 + 1] = 226 * shade * (1 - 0.32 * moss)
      color[i * 4 + 2] = 206 * shade * (1 - 0.68 * moss)
      color[i * 4 + 3] = 255
    }

    const map = new THREE.DataTexture(color, size, size)
    const bumpMap = new THREE.DataTexture(relief, size, size, THREE.RedFormat)
    for (const texture of [map, bumpMap]) {
      texture.generateMipmaps = true
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping
      texture.magFilter = THREE.LinearFilter
      texture.minFilter = THREE.LinearMipmapLinearFilter
      texture.userData.shared = true
      texture.needsUpdate = true
    }

    sharedLimestone = { map, bumpMap }
  }

  return new THREE.MeshStandardMaterial({
    map: sharedLimestone.map,
    bumpMap: sharedLimestone.bumpMap,
    bumpScale: 0.032,
    roughness: 1,
    vertexColors: true,
  })
}

export function buildTempleData(currentReef = defaultReef): TempleData {
  const { bounds, seed } = currentReef
  const landmark = landmarkFor(currentReef)
  const ruins = new THREE.Group()
  const { add, finish, luminous } = masonry(ruins)
  const shadows: THREE.BufferGeometry[] = []
  const random = seeded(5995)

  function base(x: number, z: number, radius: number, turn = 0) {
    const group = new THREE.Group()
    const y = -floorDrop(x, z, bounds)
    group.position.set(x, y, z)
    group.rotation.y = turn
    ruins.add(group)
    if (radius > 0 && y === 0) {
      shadows.push(
        new THREE.PlaneGeometry(radius * 4, radius * 4).rotateX(-Math.PI / 2).translate(x, 0.035, z),
      )
    }
    return group
  }

  function drum(parent: THREE.Group, y: number, r: number, h: number, tint: number, top = r, sides = 16) {
    const item = add(parent, new THREE.CylinderGeometry(top, r, h, sides), tint)
    item.position.y = y
    return item
  }

  // Small shelves and calcareous tubes follow the broken edges of the stone.
  function colony(parent: THREE.Group, x: number, y: number, z: number, scale: number) {
    for (let i = 0; i < 6; i++) {
      const t = random() * tau
      const r = scale * (0.13 + random() * 0.3)
      const plate = add(parent, new THREE.IcosahedronGeometry(r), i % 4 ? algae : 0x967951)
      plate.position.set(
        x + 0.24 * scale * Math.cos(t),
        y + 0.16 * scale * random(),
        z + 0.28 * scale * Math.sin(t),
      )
      plate.scale.set(1.3, 0.2 + random() * 0.4, 1)
      plate.rotation.z = random() * 0.41
    }
    for (let i = 0; i < 4; i++) {
      const r = (0.057 + 0.06 * random()) * scale
      const tube = add(parent, new THREE.CylinderGeometry(r * 0.6, r, r * 2.4, 7, 1, true), calcite)
      tube.position.set(x + 0.25 * scale * random(), y + r * 1.4, z + 0.29 * scale * random())
      tube.rotation.z = random() * 0.74 - 0.37
    }
  }

  function arch(parent: THREE.Group, height: number, radius: number, count: number, portal = false) {
    const step = Math.PI / 15
    for (let i = 0; i < count; i++) {
      const angle = (i + 0.5) * step
      const depth = 0.76 + random() * 0.3
      const outer = radius + 0.44 + random() * 0.24 + (i === 7 ? 0.13 : 0)
      const block = add(parent, wedge(radius, outer, step - 0.033, depth), random() < 0.34 ? edge : stone)
      block.position.y = height + 0.054 * random()
      block.rotation.z = angle + (random() - 0.5) * 0.034
      block.rotation.x = (random() - 0.5) * 0.045

      if (portal) {
        // A damaged, raised archivolt catches the light along the inner edge.
        if (i !== 4 && i !== 6 && i !== 11) {
          const lip = add(parent, wedge(radius - 0.04, radius + 0.11, step - 0.038, depth + 0.18), edge)
          lip.position.y = height
          lip.rotation.z = angle
        }
        if (i % 3 === 0 || i === 7) {
          const ledge = add(parent, wedge(radius + 0.22, outer + 0.03, step - 0.054, depth + 0.17), inset)
          ledge.position.y = height
          ledge.rotation.z = angle
        }
      }

      if ((portal && i % 2 === 0) || random() < 0.28) {
        colony(
          parent,
          outer * Math.cos(angle),
          height + outer * Math.sin(angle),
          0.31,
          0.58 + random() * 0.45,
        )
      }
    }
  }

  function column(x: number, z: number, height: number, tilt: number) {
    const plinth = base(x, z, 1.26, random() * 0.34)
    plinth.rotation.z = tilt
    drum(plinth, 0.08, 1.19, 0.6, inset, 1.07, 8)
    drum(plinth, 0.43, 0.96, 0.19, edge, 0.84)
    drum(plinth, 0.59, 0.78, 0.18, inset, 0.73)
    const courses = Math.ceil(height / 1.65)
    for (let i = 0; i < courses; i++) {
      const h = (height - 0.6) / courses
      const segment = drum(plinth, 0.64 + (i + 0.5) * h, 0.72, h - 0.025, stone, 0.69, 32)
      // Wide flutes are visible at the distant edges of the arena.
      const p = segment.geometry.getAttribute('position')
      for (let j = 0; j < p.count; j++) {
        const x = p.getX(j),
          z = p.getZ(j)
        const depth = 0.94 + 0.06 * Math.cos(16 * Math.atan2(x, z))
        p.setXYZ(j, x * depth, p.getY(j), z * depth)
      }
      segment.geometry.computeVertexNormals()
      segment.rotation.y = 0.037 * random()
    }
    if (height > 3) {
      drum(plinth, height - 0.38, 0.75, 0.11, inset)
      drum(plinth, height - 0.18, 0.74, 0.25, stone, 1)
      drum(plinth, height, 1.07, 0.17, edge, 1.07, 8)
    }
    colony(plinth, 0.36, height, 0.11, 1)
    colony(plinth, -0.49, 0.47, 0.51, 0.85)
  }

  function perimeter() {
    // Preserve the span of each surviving arch as the plaza gets wider.
    const back = -bounds.z - 0.9
    for (const side of [-1, 1]) {
      const x = side * (bounds.x - 9)
      const height = 4.3 + random() * 1.6
      column(x - 3, back, height, 0)
      column(x + 3, back, height, 0)
      arch(base(x, back, 0), height, 2.68, 15)
      arch(base(x - side * 6, back, 0, side < 0 ? Math.PI : 0), height, 2.68, 4)

      for (let z = -bounds.z + 5; z < bounds.z; z += 9) {
        column(side * (bounds.x + 1), z, 2 + random() * 3, random() * 0.48 - 0.24)
      }
      for (let x = 5; x < bounds.x; x += 11) {
        column(side * x, bounds.z + 1, 1.3 + random(), random() * 0.7 - 0.35)
      }
    }
  }

  // One recognizable silhouette in the interior helps orient a player
  // panning between gates. The garden reserves this shelf for the ruins.
  function monument(x: number, z: number) {
    const root = base(x, z, 0, -0.28)
    drum(root, 0.45, 1.68, 0.82, inset, 1.44, 10)
    drum(root, 0.91, 1.55, 0.16, edge, 1.57, 10)
    const accent = new THREE.Color(currentReef.accent).getHex()

    if (currentReef.id === 'kelp') {
      // A half-buried, overgrown tide wheel.
      const wheel = new THREE.Group()
      wheel.position.y = 2.08
      wheel.rotation.x = -0.41
      root.add(wheel)
      add(wheel, new THREE.TorusGeometry(1.28, 0.18, 7, 32), stone)
      add(wheel, new THREE.TorusGeometry(1.1, 0.035, 5, 32), accent, luminous)
      for (let i = 0; i < 8; i++) {
        const a = (i * tau) / 8
        const spoke = add(wheel, new THREE.BoxGeometry(0.14, 1.22, 0.23), inset)
        spoke.position.set(-0.61 * Math.sin(a), 0.61 * Math.cos(a), 0)
        spoke.rotation.z = a
        colony(wheel, -1.28 * Math.sin(a), 1.28 * Math.cos(a), 0.11, 0.68)
      }
      add(wheel, new THREE.IcosahedronGeometry(0.33, 1), calcite)
    } else if (currentReef.id === 'ember') {
      // A chimney of hexagonal basalt with incandescent cracks.
      for (let i = 0; i <= 6; i++) {
        const vent = new THREE.Group()
        const a = (i * tau) / 6
        const h = i === 0 ? 2.62 : 0.6 + 1.38 * random()
        if (i > 0) {
          vent.position.set(Math.cos(a), 0, Math.sin(a))
        }
        root.add(vent)
        drum(vent, 0.91 + h / 2, 0.57, h, 0x443c51, 0.45, 6)
        add(vent, new THREE.CylinderGeometry(0.45, 0.43, 0.11, 6), accent, luminous).position.y = h + 0.96
        drum(vent, h + 1.12, 0.47, 0.24, 0x583e48, 0.39, 6)
        add(vent, new THREE.CircleGeometry(0.26, 6), 0xffbc59, luminous).rotateX(-Math.PI / 2).position.y =
          h + 1.3
      }
    } else if (currentReef.id === 'mirror') {
      // Two scalloped fans shelter an opalescent pearl.
      for (const side of [-1, 1]) {
        const fan = new THREE.Group()
        fan.position.set(0.39 * side, 1, 0)
        fan.rotation.set(-0.46, -side * 0.64, 0)
        root.add(fan)
        for (let i = 0; i <= 8; i++) {
          const rib = add(fan, new THREE.OctahedronGeometry(1), i % 2 ? edge : calcite)
          const a = (i - 2) * 0.23 * side
          const length = 1.22 - 0.03 * (i - 4) ** 2
          rib.position.set(length * Math.sin(a), length * Math.cos(a), 0)
          rib.scale.set(0.38, length, 0.25)
          rib.rotation.z = -a
        }
      }
      add(root, new THREE.IcosahedronGeometry(0.58, 2), accent, luminous).position.set(0, 1.49, 0.55)
    } else if (currentReef.id === 'crown') {
      // A ring of gilded spires, tallest on the northern side.
      drum(root, 1.25, 1.14, 0.72, stone, 1.43, 10)
      drum(root, 1.58, 1.49, 0.18, calcite, 1.49, 10)
      for (let i = 0; i < 10; i++) {
        const spire = new THREE.Group()
        const a = (i * tau) / 10
        const h = (i % 2 ? 1.21 : 1.81) - 0.61 * Math.cos(a)
        spire.position.set(1.18 * Math.sin(a), 1.61, 1.18 * Math.cos(a))
        spire.rotation.set(0.22, a, 0, 'YXZ')
        root.add(spire)
        drum(spire, h / 2, 0.34, h, calcite, 0.09, 5)
        const gem = add(spire, new THREE.OctahedronGeometry(0.16), accent, luminous)
        gem.position.y = h
        gem.scale.y = 1.6
      }
    }
  }

  if (currentReef.id === 'temple') {
    for (const [x, z, h, tilt] of [
      [-26, -17.3, 6.1, 0.02],
      [-20, -17.3, 6, -0.01],
      [-14, -17.3, 2.64, -0.16],
      [-8, -17.3, 4.62, 0.09],
      [-2, -17.3, 1.68, -0.28],
      [5, -17.3, 5.22, 0.02],
      [11, -17.3, 5.2, 0.01],
      [17, -17.3, 3.9, -0.22],
      [23, -17.3, 6.4, 0.09],
      [-28, -10, 4, 0.12],
      [-28, 0.4, 3.6, -0.08],
      [-28, 6, 1.72, 0.37],
      [28, 7, 3.57, -0.23],
      [28, -7, 5.8, 0.17],
      [-21, 17, 1.53, -0.28],
      [-8, 17, 2.33, 0.15],
      [14, 17, 1.96, 0.21],
      [20, 17, 2.67, -0.1],
      [-13.3, -9.38, 4.7, -0.1],
      [11.3, -10.44, 4.08, 0.19],
    ]) {
      column(x, z, h, tilt)
    }
    arch(base(-23, -17.3, 0), 6.05, 2.68, 15)
    arch(base(-17, -17.3, 0, Math.PI), 6, 2.68, 3)
    arch(base(8, -17.3, 0), 5.21, 2.68, 15)
    arch(base(14, -17.3, 0, Math.PI), 5.21, 2.68, 4)
    for (const [x, z, turn] of [
      [-15, 18.2, 0.6],
      [4, 20, 2.83],
      [28, -3, 1.33],
      [-30, 11, 1.98],
      [-7, -20, 0.04],
    ]) {
      const fallen = base(x, z, 1.6, turn)
      fallen.rotation.order = 'YXZ'
      fallen.rotation.x = 1.54
      fallen.position.y += 0.2
      arch(fallen, 0, 2.04, 6)
    }
  } else {
    perimeter()
  }
  if (landmark) {
    monument(landmark.x, landmark.z)
  }

  const portals: TempleData['portals'] = []
  for (const entry of currentReef.entries) {
    const path = currentReef.routes.find(([p]) => p?.x === entry.x && p.z === entry.z)
    const exit = path?.[12] ?? path?.at(-1) ?? entry
    // Follow the current but keep side entrances visible from the gate camera.
    const dx = exit.x - entry.x
    const dz = exit.z - entry.z
    const facing = Math.max(Math.abs(dz), 0.9 * Math.abs(dx))
    const turn = currentReef.id === 'temple' ? 0.94 : Math.atan2(dz < 0 ? -dx : dx, facing)
    const entrance = base(entry.x, entry.z, 2.24, turn)
    // On multi-gate maps the arches sit against the far edge. Tilt the
    // arch and vortex together from the tops of the upright columns.
    const tilt = currentReef.id === 'mirror' ? -0.62 : currentReef.id === 'crown' ? -0.34 : 0
    const lintel = new THREE.Group()
    lintel.position.y = 1.29
    lintel.rotation.x = tilt
    entrance.add(lintel)
    arch(lintel, 0, 1.42, 15, true)
    for (const side of [-1, 1]) {
      const foot = new THREE.Group()
      foot.position.x = side * 1.68
      entrance.add(foot)
      drum(foot, 0.13, 0.74, 0.49, inset, 0.65, 8)
      drum(foot, 0.72, 0.49, 0.83, stone, 0.43, 8)
      drum(foot, 1.06, 0.5, 0.12, inset)
      drum(foot, 1.22, 0.58, 0.22, edge, 0.59, 8)
      colony(foot, 0.13, 0.31, 0.44, 0.96)
      colony(foot, -0.3, 1.24, 0.39, 0.61)
    }
    // A low turquoise threshold remains legible in the overhead view.
    if (currentReef.id !== 'temple') {
      for (let i = 0; i < 9; i++) {
        const angle = ((i + 0.5) * Math.PI) / 9
        const step = add(entrance, wedge(1.12, 1.47, 0.29, 0.06), inset)
        step.rotation.set(Math.PI / 2, 0, angle)
        step.position.y = 0.04
        const inlay = add(entrance, wedge(1.21, 1.29, 0.25, 0.04), 0x4adbdf, luminous)
        inlay.rotation.copy(step.rotation)
        inlay.position.y = 0.11
      }
    }

    portals.push({
      x: entrance.position.x,
      y: entrance.position.y + 1.29,
      z: entrance.position.z,
      tilt,
      turn,
    })
  }

  const shrine = base(seed.x, seed.z, 1.95)
  drum(shrine, 0.08, 1.72, 0.3, inset, 1.62)
  drum(shrine, 0.31, 1.36, 0.29, stone, 1.21)
  drum(shrine, 0.52, 1.03, 0.24, inset, 1.07)
  for (let i = 0; i < 19; i++) {
    const a = (tau * i) / 19
    const slab = add(shrine, wedge(1.28, 1.63 + random() * 0.22, tau / 19 - 0.045, 0.26), edge)
    slab.rotation.order = 'YXZ'
    slab.rotation.set(-Math.PI / 2 + random() * 0.065, a, 0.04)
    slab.position.y = 0.24 + random() * 0.17
    if (i % 3 === 0) {
      colony(shrine, 1.44 * Math.cos(a), 0.42, -1.44 * Math.sin(a), 0.81)
    }
  }

  // Mineralized roots converge around the glowing embryo.
  const vertex = new THREE.Vector3()
  const center = new THREE.Vector3()
  for (let i = 0; i < 21; i++) {
    const a = (i * tau) / 21
    const height = 1.36 + random() * 0.86
    const path = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.39 * Math.cos(a), 0.29, 1.39 * Math.sin(a)),
      new THREE.Vector3(0.71 * Math.cos(a + 0.32), 0.67, 0.71 * Math.sin(a + 0.32)),
      new THREE.Vector3(0.83 * Math.cos(a + 0.53), height * 0.65, 0.83 * Math.sin(a + 0.53)),
      new THREE.Vector3(0.61 * Math.cos(a + 0.75), height, 0.61 * Math.sin(a + 0.75)),
    ])
    const tendril = new THREE.TubeGeometry(path, 12, 0.057 + random() * 0.056, 6)
    const p = tendril.getAttribute('position')
    // TubeGeometry stores a closed ring of seven vertices per path sample.
    for (let ring = 0; ring <= 12; ring++) {
      const t = ring / 12
      path.getPointAt(t, center)
      for (let j = ring * 7; j < (ring + 1) * 7; j++) {
        vertex.fromBufferAttribute(p, j).lerp(center, t * t * 0.93)
        p.setXYZ(j, vertex.x, vertex.y, vertex.z)
      }
    }
    add(shrine, tendril, i % 3 === 0 ? calcite : stone)
    if (i % 2 === 0) {
      add(shrine, new THREE.IcosahedronGeometry(0.047, 1), 0xffd493, luminous).position.copy(
        path.getPoint(1),
      )
    }
  }

  const baked = finish()
  const shadowGeo = mergeAndRelease(shadows)
  return {
    rock: baked.rock,
    luminous: baked.luminous,
    shadows: {
      position: shadowGeo.getAttribute('position').array as Float32Array,
      normal: shadowGeo.getAttribute('normal').array as Float32Array,
      uv: shadowGeo.getAttribute('uv').array as Float32Array,
      index: shadowGeo.getIndex()!.array as Uint16Array | Uint32Array,
    },
    portals,
    shrine: { x: shrine.position.x, y: shrine.position.y, z: shrine.position.z },
  }
}

function batchGeometry(batch: MasonryBatch) {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(batch.position, 3))
  geometry.setAttribute('normal', new THREE.BufferAttribute(batch.normal, 3))
  geometry.setAttribute('color', new THREE.BufferAttribute(batch.color, 3))
  geometry.setAttribute('uv', new THREE.BufferAttribute(batch.uv, 2))
  return geometry
}

export function createTemple(scene: THREE.Scene, currentReef = defaultReef, prebuilt?: TempleData) {
  const { seed } = currentReef
  const data = prebuilt ?? buildTempleData(currentReef)
  const gradient = radialTexture(64, (d) => (1 - d) ** 2)
  const gate = vortex()

  for (const entry of data.portals) {
    // Clones share geometry and the same animated material.
    const portal = gate.clone()
    portal.position.set(entry.x, entry.y, entry.z)
    portal.rotation.set(entry.tilt, entry.turn, 0, 'YXZ')
    portal.translateZ(0.28)
    scene.add(portal)
  }

  const ruins = new THREE.Group()
  if (data.rock) {
    const mesh = new THREE.Mesh(batchGeometry(data.rock), limestone())
    mesh.castShadow = true
    mesh.receiveShadow = true
    ruins.add(mesh)
  }
  if (data.luminous) {
    const mesh = new THREE.Mesh(batchGeometry(data.luminous), new THREE.MeshBasicMaterial({ vertexColors: true }))
    mesh.castShadow = false
    mesh.receiveShadow = false
    ruins.add(mesh)
  }
  scene.add(ruins)

  const shadowGeometry = new THREE.BufferGeometry()
  shadowGeometry.setAttribute('position', new THREE.BufferAttribute(data.shadows.position, 3))
  shadowGeometry.setAttribute('normal', new THREE.BufferAttribute(data.shadows.normal, 3))
  shadowGeometry.setAttribute('uv', new THREE.BufferAttribute(data.shadows.uv, 2))
  shadowGeometry.setIndex(new THREE.BufferAttribute(data.shadows.index, 1))
  scene.add(
    new THREE.Mesh(
      shadowGeometry,
      new THREE.MeshBasicMaterial({
        color: 0x001623,
        map: gradient,
        transparent: true,
        depthWrite: false,
        opacity: 0.88,
      }),
    ),
  )

  const organism = new THREE.Group()
  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.52, 5),
    new THREE.ShaderMaterial({
      uniforms: gate.material.uniforms,
      vertexShader: `
      varying vec3 vNormalView;
      varying vec3 vEye;
      varying vec3 vLocal;
      void main() {
        vNormalView = normalMatrix * normal;
        vLocal = position;
        vec4 viewPosition = modelViewMatrix * vec4(position, 1.);
        vEye = -viewPosition.xyz;
        gl_Position = projectionMatrix * viewPosition;
      }
    `,
      fragmentShader: `
      varying vec3 vNormalView;
      varying vec3 vEye;
      varying vec3 vLocal;
      uniform float time;
      void main() {
        float edge = max(0., dot(normalize(vNormalView), normalize(vEye)));
        float angle = atan(vLocal.z, vLocal.x);
        float rib = angle*9. + 2.*sin(3.*vLocal.y + .38*time) + .4 * sin(angle * 7. + vLocal.y * 19.);
        float veins = pow(.5 + .5 * sin(rib), 13.);
        float cells = sin(17.*vLocal.y + time + sin(9.*angle)) * sin(4.*rib + vLocal.y*39.);
        float flame = smoothstep(.16, .98, edge + .071 * cells + .19 * veins);
        vec3 aura = mix(vec3(.78,.225,.057), vec3(1.3,1.06,.65), flame);
        aura += (.56*veins + pow(1.-edge, 5.)) * vec3(.45,.7,.46);
        gl_FragColor = vec4(aura, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    }),
  )
  core.scale.y = 1.42
  organism.add(core)
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: gradient,
      color: 0xffae34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  )
  halo.position.y = 0.18
  halo.scale.setScalar(3.55)
  organism.add(halo)
  organism.position.set(seed.x, 2.04, seed.z)
  scene.add(organism)

  const positions = new THREE.BufferAttribute(new Float32Array(42 * 3), 3)
  const sparks = new THREE.Points(
    new THREE.BufferGeometry().setAttribute('position', positions),
    new THREE.PointsMaterial({
      color: 0xffdc74,
      size: 0.19,
      map: gradient,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  )
  sparks.position.set(data.shrine.x, data.shrine.y, data.shrine.z)
  // Keep the stock point size, gradient and fog. Only the spiral moves,
  // so the seed clock can drive it without streaming 42 positions per frame.
  sparks.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2.095, 0), 2.2)
  sparks.material.onBeforeCompile = shader => {
    shader.uniforms.seedTime = gate.material.uniforms.time
    shader.vertexShader = 'uniform float seedTime;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
        float i = float(gl_VertexID);
        float t = fract(i * .618 + seedTime * .2);
        float angle = seedTime * .85 + i * 3.72;
        float r = .67 + .39 * sin(i * 5.9 + 3. * t);
        vec3 transformed = vec3(r * cos(angle), t * 3.27 + .46, r * sin(angle));
      `,
    )
  }
  scene.add(sparks)

  return (time: number) => {
    gate.material.uniforms.time.value = time
    organism.position.y = 2.04 + 0.109 * Math.sin(time * 1.74)
    halo.material.opacity = 0.87 + 0.13 * Math.sin(time * 2.5)
  }
}
