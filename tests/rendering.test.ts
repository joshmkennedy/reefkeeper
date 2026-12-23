import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { radialTexture } from '../src/textures.ts'
import { water } from '../src/water.ts'
import { shadow } from '../src/world.ts'
import { createTurret } from '../src/creatures.ts'
import { largeScales } from '../src/marine.ts'

test('upgraded Coral and adult markings sample emission inside MSAA silhouettes', () => {
  const materials = new Set<T.MeshPhongMaterial>([largeScales])
  createTurret('coral', 2).root.traverse(node => {
    if (node instanceof T.Mesh && node.material instanceof T.MeshPhongMaterial) {
      assert.equal(node.geometry.getAttribute('color').itemSize, 4)
      materials.add(node.material)
    }
  })
  assert.ok(materials.size > 1)

  for (const material of materials) {
    const shader = { ...T.ShaderLib.phong } as T.WebGLProgramParametersWithUniforms
    material.onBeforeCompile(shader, {} as T.WebGLRenderer)
    assert.match(shader.vertexShader, /centroid varying vec4 vColor;/)
    assert.match(shader.fragmentShader, /centroid varying vec4 vColor;/)
    assert.match(shader.fragmentShader, /totalEmissiveRadiance \+= vColor.rgb \* vColor.a/)
    if (material === largeScales) {
      assert.match(shader.vertexShader, /vColor.rgb = largePigment/)
    }
  }
})

test('contact shadows share geometry and a falloff map but retain independent footprints', () => {
  const enemy = shadow(1.52, 1.52)
  const turret = shadow(2.7, 2.3)

  assert.equal(enemy.geometry, turret.geometry)
  assert.equal(enemy.material, turret.material)
  assert.deepEqual(enemy.scale.toArray(), [1.52, 1, 1.52])
  assert.deepEqual(turret.scale.toArray(), [2.7, 1, 2.3])
})

test('radial falloff is symmetric about the center texel with transparent corners', () => {
  const { data } = radialTexture(5, (d) => (1 - d) ** 2).image
  assert.ok(data)
  const alpha = (x: number, y: number) => data[(5 * y + x) * 4 + 3]

  assert.equal(alpha(0, 0), 0)
  assert.equal(alpha(2, 2), 255)
  assert.equal(alpha(2, 1), alpha(3, 2))
  assert.ok(alpha(2, 1) > alpha(2, 0))
})

test('water handles a missing sample list and a collapsed viewport while retaining supported MSAA', () => {
  for (const [counts, samples] of [
    [null, 0],
    [new Int32Array(), 0],
    [new Int32Array([4, 2]), 2],
  ] as const) {
    const targets: T.WebGLRenderTarget[] = []
    const renderer = {
      extensions: { has: () => true },
      getContext: () => ({ getInternalformatParameter: () => counts }),
      getDrawingBufferSize: (size: T.Vector2) => size.set(0, 0),
      setRenderTarget(target: T.WebGLRenderTarget | null) {
        if (target) {
          targets.push(target)
        }
      },
      render() {},
    } as unknown as T.WebGLRenderer

    const pass = water(renderer, new T.Scene(), new T.PerspectiveCamera())
    pass.resize()
    pass.render(0, null)

    assert.equal(targets[0].samples, samples)
    assert.ok(targets.every((target) => target.width > 0 && target.height > 0))
  }
})

test('water compile binds its frame target and restores the previous target synchronously', async () => {
  const previous = new T.WebGLRenderTarget(8, 8)
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera()
  const group = new T.Group()
  let active: T.WebGLRenderTarget | null = previous
  let compiledTarget: T.WebGLRenderTarget | null = null
  let compiledArgs: unknown[] = []
  let resolveCompile!: (value: T.Object3D) => void

  const renderer = {
    extensions: { has: () => true },
    getContext: () => ({ getInternalformatParameter: () => new Int32Array([2]) }),
    getDrawingBufferSize: (size: T.Vector2) => size.set(64, 64),
    getRenderTarget: () => active,
    setRenderTarget(target: T.WebGLRenderTarget | null) {
      active = target
    },
    compileAsync(object: T.Object3D, view: T.Camera, targetScene?: T.Scene | null) {
      compiledTarget = active
      compiledArgs = [object, view, targetScene]
      return new Promise<T.Object3D>((resolve) => {
        resolveCompile = resolve
      })
    },
    render() {},
  } as unknown as T.WebGLRenderer

  const pass = water(renderer, scene, camera)
  const pending = pass.compile(group, camera)

  // The water frame target was active during compileAsync, and the caller's
  // render target is already restored before the promise settles.
  assert.ok(compiledTarget)
  assert.notEqual(compiledTarget, previous)
  assert.equal(active, previous)
  assert.deepEqual(compiledArgs, [group, camera, scene])

  resolveCompile(group)
  assert.equal(await pending, group)
  assert.equal(active, previous)

  const throwing = {
    ...renderer,
    compileAsync() {
      compiledTarget = active
      throw new Error('compile failed')
    },
  } as unknown as T.WebGLRenderer
  const broken = water(throwing, scene, camera)
  assert.throws(() => broken.compile(group, camera), /compile failed/)
  assert.equal(active, previous)
})

test('scenery replacement releases reef resources and keeps shared actors alive', async t => {
  const { createScenery } = await import('../src/scenery.ts')
  const { battleMap } = await import('../src/layout.ts')
  const ctx = new Proxy({}, {
    get: (_, property) => property === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {},
  })
  Object.assign(globalThis, { document: { createElement: () => ({ getContext: () => ctx }) } })
  t.after(() => { Reflect.deleteProperty(globalThis, 'document') })

  const scene = new T.Scene()
  const shared = new T.Mesh()
  let released = 0
  shared.geometry.addEventListener('dispose', () => released++)
  scene.add(shared)

  for (const id of ['temple', 'mirror'] as const) {
    const map = battleMap(id)
    const reef = createScenery(scene, map)
    const light = scene.children.find(child => child instanceof T.PointLight)
    assert.ok(light)
    assert.equal(light.position.x, map.seed.x)
    assert.equal(light.position.z, map.seed.z)
    const tile = scene.getObjectByName('Living reef')
    assert.ok(tile instanceof T.Mesh)
    tile.geometry.addEventListener('dispose', () => released++)
    tile.material.addEventListener('dispose', () => released++)
    const after = new T.Group()
    scene.add(after)
    reef.update(0.1, 20, 0)
    reef.dispose()
    assert.deepEqual(scene.children, [shared, after])
    scene.remove(after)
  }
  assert.equal(released, 4)
})
