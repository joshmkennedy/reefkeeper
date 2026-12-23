import * as THREE from 'three'
import type { Variant } from './game.ts'
export { seeded } from './random.ts'

export type Living = {
  root: THREE.Group
  animate: (elapsedSeconds: number) => void
}

export type Point = [x: number, y: number, z: number]
export type Ring = [center: Point, radius: number, color: number, light?: number, depth?: number]
export type Finish = (position: THREE.Vector3, color: THREE.Color, angle: number, row: number) => void

export const tau = Math.PI * 2
const { sin, cos } = Math

export function radial(angle: number, radius: number, y: number): Point {
  return [cos(angle) * radius, y, sin(angle) * radius]
}

export function offset([x, y, z]: Point, angle: number, radius: number, dy: number): Point {
  return [x + radius * cos(angle), y + dy, z + radius * sin(angle)]
}

export function variantScale(variant: Variant) {
  return variant === 'large' ? 1.22 : 1
}

// At an MSAA silhouette the pixel center can fall outside a thin branch.
// Sample inside its covered area so pigment and emission cannot extrapolate
// far beyond the tip's color and feed a persistent flare into bloom.
export function samplePigment(shader: { vertexShader: string; fragmentShader: string }) {
  const pigment = 'centroid varying vec4 vColor;'
  shader.vertexShader = shader.vertexShader.replace('#include <color_pars_vertex>', pigment)
  shader.fragmentShader = shader.fragmentShader.replace('#include <color_pars_fragment>', pigment)
}

// Pigment is linear RGB. The fourth channel stores emission independently of shell opacity.
export function skin(opacity = 1, specular = 0x39383b, shininess = 44) {
  const material = new THREE.MeshPhongMaterial({
    vertexColors: true,
    shininess,
    specular,
    opacity,
    transparent: opacity < 1,
    depthWrite: opacity === 1,
  })

  material.onBeforeCompile = (shader) => {
    samplePigment(shader)
    shader.vertexShader =
      'varying vec3 skinPosition;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nskinPosition=position;',
      )
    if (material.defines?.LARGE_PIGMENT) {
      shader.vertexShader =
        'attribute vec3 largePigment;\n' +
        shader.vertexShader.replace(
          '#include <color_vertex>',
          '#include <color_vertex>\nvColor.rgb = largePigment;',
        )
    }

    shader.fragmentShader =
      'varying vec3 skinPosition;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        vec3 p = skinPosition;
        float grain = fract(sin(dot(floor(p*172.),vec3(11.37,37.51,14.43)))*2571.);
        float tide = sin(29.*p.y + sin(33.*p.x + 21.*p.z)) * cos(53.*p.z + 17.*p.x);
        diffuseColor.rgb *= vColor.rgb * (.89 + .21*grain + .115*tide);
        totalEmissiveRadiance += vColor.rgb * vColor.a;
      `,
      )
  }

  return material
}

// Give moving creatures a cool rim and brighter pigment in the game world.
// Templates and menu portraits keep their original shared materials.
const swimmerSkins = new Map<THREE.MeshPhongMaterial, THREE.MeshPhongMaterial>()

export function lightSwimmer(root: THREE.Group) {
  root.traverse(node => {
    if (!(node instanceof THREE.Mesh && node.material instanceof THREE.MeshPhongMaterial)) {
      return
    }

    const pigment = node.material
    let lit = swimmerSkins.get(pigment)
    if (!lit) {
      lit = pigment.clone()
      // Retain the individual large markings and custom bell or bone shaders.
      lit.defines = { ...pigment.defines }
      lit.customProgramCacheKey = () => 'swimmer:' + pigment.customProgramCacheKey()
      lit.onBeforeCompile = (shader, renderer) => {
        pigment.onBeforeCompile(shader, renderer)
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
          float swimmerRim = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 2.);
          outgoingLight += .54 * vColor.rgb + swimmerRim * vec3(.30, .58, .69);
          #include <opaque_fragment>
          // Reserve zero alpha in the water target for opaque swimmer bodies.
          // Translucent fins still use their normal blending.
          #ifdef OPAQUE
            gl_FragColor.a = 0.;
          #endif
          `,
        )
      }
      swimmerSkins.set(pigment, lit)
    }
    node.material = lit
  })
}

export const solid = skin()
export const scales = skin(1, 0x535953, 32)

export const membrane = skin(0.52, 0x7f93ac, 82)

function adultSkin(material: THREE.MeshPhongMaterial) {
  const adult = skin(material.opacity, material.specular.getHex(), material.shininess)
  adult.defines = { ...adult.defines, LARGE_PIGMENT: 1 }
  return adult
}
export const largeScales = adultSkin(scales)
export const largeSolid = adultSkin(solid)

// Tube profiles share a transported frame so that flattened fins and ridges follow a bend.
export class Surface {
  private positions: number[] = []
  private colors: number[] = []
  private indices: number[] = []
  private markings: number[] = []

  get vertexCount() {
    return this.positions.length / 3
  }

  // Call inside a sweep for vertices whose pigment differs in the large variant.
  mark(color: THREE.Color) {
    this.markings.push(this.positions.length / 3, color.r, color.g, color.b)
  }

  sweep(rings: Ring[], sides = 8, finish?: Finish, vertical = false) {
    const centers = rings.map(([p]) => new THREE.Vector3(...p))
    const axis = new THREE.Vector3(1, 0, 0)
    const tangent = new THREE.Vector3()
    const cross = new THREE.Vector3()
    const vertex = new THREE.Vector3()
    const color = new THREE.Color()

    rings.forEach(([, radius, hex, emission = 0.1, depth = radius], i) => {
      tangent.copy(centers[Math.min(i + 1, rings.length - 1)])
        .sub(centers[Math.max(0, i - 1)])
        .normalize()

      if (vertical) {
        tangent.set(0, 1, 0)
      }
      if (Math.abs(axis.dot(tangent)) > 0.995) {
        if (Math.abs(tangent.y) > 0.995) {
          axis.set(1, 0, 0)
        } else {
          axis.set(0, 1, 0)
        }
      }
      axis.projectOnPlane(tangent).normalize()
      cross.crossVectors(tangent, axis)
      const base = this.positions.length / 3

      for (let j = 0; j < sides; j++) {
        const angle = (tau * j) / sides
        vertex
          .copy(centers[i])
          .addScaledVector(axis, cos(angle) * radius)
          .addScaledVector(cross, sin(angle) * depth)
        color.setHex(hex)
        finish?.(vertex, color, angle, i)

        this.positions.push(vertex.x, vertex.y, vertex.z)
        this.colors.push(color.r, color.g, color.b, emission)

        if (i > 0) {
          const a = base + j
          const b = base + ((j + 1) % sides)
          this.indices.push(a - sides, b - sides, a, a, b - sides, b)
        }
      }
    })
  }

  oval([x, y, z]: Point, [rx, ry, rz]: Point, color: number, light = 0.1, sides = 9, finish?: Finish) {
    const rings: Ring[] = []
    for (let i = 0; i <= 6; i++) {
      const a = (Math.PI * i) / 6
      rings.push([[x, y - cos(a) * ry, z], rx * sin(a), color, light, rz * sin(a)])
    }
    this.sweep(rings, sides, finish)
  }

  mesh(material = solid, drift?: (x: number, y: number, z: number, phase: number) => Point) {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3))
    const base = new THREE.Float32BufferAttribute(this.colors, 4)
    geo.setAttribute('color', base)

    if (this.markings.length) {
      const pigment = new THREE.BufferAttribute(new Float32Array(this.positions.length), 3)
      for (let i = 0; i < pigment.count; i++) {
        pigment.copyAt(i, base, i)
      }
      const marks = this.markings
      for (let i = 0; i < marks.length; i += 4) {
        pigment.setXYZ(marks[i], marks[i + 1], marks[i + 2], marks[i + 3])
      }
      geo.setAttribute('largePigment', pigment)
    }

    geo.setIndex(this.indices)
    geo.computeVertexNormals()

    // A sine/cosine pair moves a continuous wave down the tentacles without CPU skinning.
    if (drift) {
      geo.morphTargetsRelative = true
      geo.morphAttributes.position = [0, Math.PI / 2].map((phase) => {
        const delta: number[] = []
        for (let i = 0; i < this.positions.length; i += 3) {
          delta.push(...drift(this.positions[i], this.positions[i + 1], this.positions[i + 2], phase))
        }
        return new THREE.Float32BufferAttribute(delta, 3)
      })
    }

    return new THREE.Mesh(geo, material)
  }
}

// Templates retain the GPU resources. Each instance owns only transforms and motion.
const templates = new Map<string, THREE.Group>()

export function instance(key: string, build: () => THREE.Object3D[]) {
  let model = templates.get(key)
  if (!model) {
    model = new THREE.Group()
    model.add(...build())
    templates.set(key, model)
  }

  const root = new THREE.Group()
  const actor = model.clone()
  root.add(actor)

  return { root, actor }
}

// Three caches morph textures by geometry identity. Select the alternate
// pigment in the material so both sizes also share the GPU morph texture.
export function scaledFish(key: string, variant: Variant, build: () => THREE.Mesh[]) {
  const { root, actor } = instance(key, build)
  const size = variantScale(variant)
  actor.scale.setScalar(size)
  if (variant === 'large') {
    const body = actor.children[0] as THREE.Mesh
    body.material = largeScales
  }
  return { root, actor, size }
}

export function wave(mesh: THREE.Object3D, phase: number) {
  const weights = (mesh as THREE.Mesh).morphTargetInfluences!
  weights[0] = cos(phase)
  weights[1] = sin(phase)
}
