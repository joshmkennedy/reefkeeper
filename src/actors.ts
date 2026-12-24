import { dischargeView } from './dischargeView.ts'
import { isSpecies, speciesIds } from './species.ts'
import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { attackEffects } from './attackEffects.ts'
import { ImpactTiming } from './impactTiming.ts'
import type { HazeRange } from './cameraBounds.ts'
import { attackPreview } from './attackPreview.ts'
import { turretMotion } from './turretMotion.ts'
import { glowTime } from './openers/bioluminescence.ts'
import { openerRigs } from './openers/model.ts'
import { createEnemy, createTurret, type Living, type SwimmerModel } from './creatures.ts'
import { lightSwimmer, variantScale } from './marine.ts'
import { batteryRadius, contactRadius, onRoute, segment, solitudeRadius, speedBoosted, type Game, type Species, type Enemy, type Turret } from './game.ts'
import { currentReef, type Point, type Reef } from './layout.ts'
import { harvestRadius, markCharges } from './rooted.ts'
import { radialTexture } from './textures.ts'
import { stageFor, stormcoilStage, type Stage } from './enemies/progression.ts'
import { stormcoilVisit } from './encounters.ts'
import { shadow } from './world.ts'

// Frame each silhouette in the portrait sheet. The center shifts toward
// trailing fins and tentacles, while health bars stay over the body.
const views = {
  dart: [
    { x: 0, y: 0.63, zoom: 2.57, bar: 1.1 },
    { x: -0.09, y: 0.67, zoom: 1.69, bar: 1.14 },
    { x: -0.07, y: 0.65, zoom: 1.49, bar: 1.2 },
    { x: -0.07, y: 0.74, zoom: 1.63, bar: 1.41 },
    { x: -0.38, y: 0.66, zoom: 0.98, bar: 1.35 },
  ],
  crab: [
    { x: -0.06, y: 0.17, zoom: 1.43, bar: 0.79 },
    { x: -0.07, y: 0.24, zoom: 1.23, bar: 0.96 },
    { x: -0.06, y: 0.45, zoom: 1.16, bar: 1.37 },
    { x: -0.09, y: 0.52, zoom: 0.78, bar: 1.44 },
    { x: -0.07, y: 0.42, zoom: 0.8, bar: 1.52 },
  ],
  jelly: [
    { x: -0.08, y: 1.01, zoom: 2.14, bar: 1.8 },
    { x: -0.12, y: 1.19, zoom: 1.56, bar: 2.03 },
    { x: -0.23, y: 1.43, zoom: 1.51, bar: 2.48 },
    { x: -0.45, y: 1.65, zoom: 0.88, bar: 2.65 },
    { x: -0.6, y: 1.87, zoom: 0.72, bar: 3.12 },
  ],
  puffer: [
    { x: -0.02, y: 0.8, zoom: 2.12, bar: 1.54 },
    { x: -0.05, y: 0.86, zoom: 1.84, bar: 1.66 },
    { x: -0.01, y: 0.85, zoom: 1.81, bar: 1.8 },
    { x: -0.09, y: 1.02, zoom: 1.49, bar: 2.05 },
    { x: -0.01, y: 0.97, zoom: 1.45, bar: 2.13 },
  ],
  eel: [
    { x: -0.08, y: 0.83, zoom: 1.24, bar: 1.22 },
    { x: -0.01, y: 0.82, zoom: 0.98, bar: 1.32 },
    { x: -0.02, y: 0.88, zoom: 1.03, bar: 1.43 },
    { x: 0.01, y: 0.86, zoom: 0.99, bar: 1.4 },
    { x: -0.09, y: 0.97, zoom: 0.84, bar: 1.59 },
  ],
  manta: [
    { x: -0.07, y: 1.03, zoom: 1.32, bar: 1.57 },
    { x: -0.19, y: 1.22, zoom: 1.09, bar: 1.57 },
    { x: -0.12, y: 1.25, zoom: 1.1, bar: 1.57 },
    { x: -0.13, y: 1.26, zoom: 0.94, bar: 1.57 },
    { x: -0.53, y: 1.78, zoom: 0.63, bar: 1.72 },
  ],
}
const portraitYaw = { dart: 1.03, crab: 0.62, jelly: 0.64, puffer: 0.88, eel: 0.84, manta: 0.53 }

// Conservative horizontal reach and height at standard size for each species
// and stage, covering trailing fins, tentacles, claws and Stormcoil arcs so
// offscreen animation skips never clip large models or ground shadows.
const swimmerExtents = {
  dart: [
    { radius: 1.1, top: 1.15 },
    { radius: 1.3, top: 1.3 },
    { radius: 1.4, top: 1.4 },
    { radius: 1.4, top: 1.7 },
    { radius: 2.1, top: 1.65 },
  ],
  crab: [
    { radius: 0.9, top: 0.6 },
    { radius: 1.1, top: 0.9 },
    { radius: 1.2, top: 1.35 },
    { radius: 2.5, top: 1.15 },
    { radius: 2.2, top: 1.4 },
  ],
  jelly: [
    { radius: 1.2, top: 1.8 },
    { radius: 1.4, top: 2.05 },
    { radius: 2.0, top: 2.65 },
    { radius: 2.85, top: 2.8 },
    { radius: 3.35, top: 3.4 },
  ],
  puffer: [
    { radius: 1.0, top: 1.45 },
    { radius: 1.2, top: 1.6 },
    { radius: 1.25, top: 1.8 },
    { radius: 1.4, top: 2.1 },
    { radius: 1.4, top: 2.15 },
  ],
  eel: [
    { radius: 1.8, top: 1.4 },
    { radius: 2.0, top: 1.6 },
    { radius: 2.1, top: 1.6 },
    { radius: 2.1, top: 1.6 },
    { radius: 2.5, top: 2.1 },
  ],
  manta: [
    { radius: 1.4, top: 1.35 },
    { radius: 1.8, top: 1.45 },
    { radius: 1.7, top: 1.4 },
    { radius: 1.75, top: 1.5 },
    { radius: 3.1, top: 1.65 },
  ],
} as const

export function swimmerBound(kind: Enemy['kind'], stage: Stage, variant: Enemy['variant']) {
  const scale = kind === 'dart' ? 1.22 : 1.1
  const size = variantScale(variant)
  const extent = swimmerExtents[kind][stage]
  const shadowRadius = 1.1 * scale * Math.SQRT2
  const horizontalRadius = Math.max(extent.radius * size, shadowRadius) + 0.5
  const height = views[kind][stage].bar * size * scale
  const topHeight = Math.max(extent.top * size + 0.35, height)
  const baseRadius = Math.hypot(horizontalRadius, topHeight * 0.5)

  return { horizontalRadius, topHeight, baseRadius }
}

const turretPortraits: Record<Species, { x: number; y: number; zoom: number }> = {
  coral: { x: 0.06, y: 0.7, zoom: 1.04 },
  drum: { x: -0.03, y: 0.35, zoom: 1.1 },
  urchin: { x: -0.2, y: 0.69, zoom: 1.12 },
  anemone: { x: -0.02, y: 0.81, zoom: 0.99 },
  spore: { x: 0.01, y: 0.77, zoom: 0.99 },
  sponge: { x: 0.09, y: 0.82, zoom: 0.94 },
  maw: { x: 0.04, y: 0.63, zoom: 1.05 },
  veil: { x: 0.14, y: 0.85, zoom: 0.95 },
  reed: { x: 0.04, y: 0.86, zoom: 0.94 },
  clam: { x: -0.08, y: 0.68, zoom: 1 },
  orchid: { x: 0.03, y: 0.86, zoom: 0.88 },
}

const portraitCell = 256

type PortraitStudio = {
  render: (
    portrait: Species | 'dart' | 'crab' | 'jelly' | 'puffer' | 'eel' | 'manta' | 'stormcoil',
    variant: 'standard' | 'large',
    map: Reef,
  ) => string
}

const studios = new WeakMap<T.WebGLRenderer, PortraitStudio>()

function getPortraitStudio(renderer: T.WebGLRenderer): PortraitStudio {
  const existing = studios.get(renderer)
  if (existing) {
    return existing
  }

  const stage = new T.Scene()
  const key = new T.DirectionalLight(0xfff4de, 2.5)
  key.position.set(-3, 5, 2)
  stage.add(new T.HemisphereLight(0xe5faff, 0x766797, 1.8), key)
  const cam = new T.OrthographicCamera(-1.08, 1.08, 1.08, -1.08, 0.1, 20)

  const hdr = renderer.extensions.has('EXT_color_buffer_float')
  const rtLinear = new T.WebGLRenderTarget(portraitCell, portraitCell, {
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
  })
  const rtSrgb = new T.WebGLRenderTarget(portraitCell, portraitCell, {
    depthBuffer: false,
  })
  const copyMaterial = new T.ShaderMaterial({
    uniforms: { source: { value: rtLinear.texture } },
    depthTest: false,
    depthWrite: false,
    blending: T.NoBlending,
    vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D source;
      void main() {
        vec4 c = texture2D(source, vec2(vUv.x, 1.0 - vUv.y));
        vec3 rgb = c.a > 0.0001 ? clamp(c.rgb / c.a, 0.0, 1.0) : vec3(0.0);
        gl_FragColor = sRGBTransferOETF(vec4(rgb, clamp(c.a, 0.0, 1.0)));
      }
    `,
  })
  const quad = new FullScreenQuad(copyMaterial)
  const pixels = new Uint8Array(portraitCell * portraitCell * 4)
  const tile = document.createElement('canvas')
  tile.width = tile.height = portraitCell
  const ctx = tile.getContext('2d')!
  const imageData = ctx.createImageData(portraitCell, portraitCell)
  const savedClear = new T.Color()

  const studio: PortraitStudio = {
    render(portrait, variant, map) {
      const visiting = portrait === 'stormcoil'
      const kind = visiting ? 'eel' : portrait
      const formStage = visiting ? stormcoilStage : stageFor[map.id]
      const isTurret = isSpecies(kind)
      const view = isTurret ? turretPortraits[kind] : views[kind][formStage]

      const model: SwimmerModel = isTurret
        ? createTurret(kind, 1)
        : createEnemy(kind, variant, map, undefined, formStage)
      const { root } = model
      const size = variantScale(variant)
      const centerX = view.x * size
      const y = view.y * size
      cam.position.set(centerX, y + (kind === 'manta' ? 5 : 2.1), kind === 'manta' ? 3.5 : 5)
      cam.lookAt(centerX, y, 0)
      cam.zoom = view.zoom / size
      cam.updateProjectionMatrix()
      root.rotation.y = isTurret ? 0.3 : portraitYaw[kind]
      stage.add(root)

      const prevTarget = renderer.getRenderTarget()
      const prevScissor = renderer.getScissorTest()
      const prevShadows = renderer.shadowMap.enabled
      const prevAutoClear = renderer.autoClear
      renderer.getClearColor(savedClear)
      const prevAlpha = renderer.getClearAlpha()

      renderer.shadowMap.enabled = false
      renderer.setScissorTest(false)
      renderer.setClearColor(0, 0)
      renderer.autoClear = true
      renderer.setRenderTarget(rtLinear)
      renderer.clear()
      renderer.render(stage, cam)
      renderer.setRenderTarget(rtSrgb)
      quad.render(renderer)
      renderer.readRenderTargetPixels(rtSrgb, 0, 0, portraitCell, portraitCell, pixels)

      renderer.setRenderTarget(prevTarget)
      renderer.setClearColor(savedClear, prevAlpha)
      renderer.setScissorTest(prevScissor)
      renderer.shadowMap.enabled = prevShadows
      renderer.autoClear = prevAutoClear

      stage.remove(root)
      model.dispose?.()

      imageData.data.set(pixels)
      ctx.putImageData(imageData, 0, 0)
      return tile.toDataURL('image/webp', 0.92)
    },
  }
  studios.set(renderer, studio)
  return studio
}

export function portraitReady(photos: Record<string, string>, name: string) {
  return typeof Object.getOwnPropertyDescriptor(photos, name)?.value === 'string'
}

export function portraits(renderer: T.WebGLRenderer, map = currentReef, photos: Record<string, string> = {}) {
  const studio = getPortraitStudio(renderer)
  for (const portrait of [
    ...speciesIds,
    'dart',
    'crab',
    'jelly',
    'puffer',
    'eel',
    'manta',
    'stormcoil',
  ] as const) {
    const visiting = portrait === 'stormcoil'
    if (visiting && !stormcoilVisit(map.id)) {
      delete photos[portrait + '-large']
      continue
    }
    const kind = visiting ? 'eel' : portrait
    const isTurret = isSpecies(kind)
    // Only the swimmers change form between reefs.
    if (isTurret && Object.hasOwn(photos, kind)) {
      continue
    }
    for (const variant of ['standard', 'large'] as const) {
      if ((isTurret && variant === 'large') || (visiting && variant === 'standard')) {
        continue
      }
      const name = variant === 'large' ? portrait + '-large' : portrait
      Object.defineProperty(photos, name, {
        configurable: true,
        enumerable: true,
        get() {
          const src = studio.render(portrait, variant, map)
          Object.defineProperty(photos, name, { value: src, configurable: true, enumerable: true })
          return src
        },
      })
    }
  }
  return photos
}

const projected = new T.Vector3()

function screenPoint(pos: T.Vector3, width: number, height: number, out: { x: number; y: number }) {
  if (!(pos.z >= -1 && pos.z <= 1)) {
    return
  }
  out.x = ((pos.x + 1) * width) / 2
  out.y = ((1 - pos.y) * height) / 2
  return out
}

export function project(p: Point, y: number, camera: T.Camera, out = { x: 0, y: 0 }) {
  const pos = projected.set(p.x, y, p.z).project(camera)
  return screenPoint(pos, innerWidth, innerHeight, out)
}

type BarView = { projection: T.Matrix4; width: number; height: number }

const circle = new T.RingGeometry(0.968, 1, 64).rotateX(-Math.PI / 2)

const statusSlowed = 1
const statusPoisoned = 2
const statusLured = 4
const statusMarked = 8
const statusTwin = 16
const statusBoosted = 32
const statusDisabled = 64

function healthBar(kind: Enemy['variant'] | 'turret', getLayer: () => Element) {
  const size = kind === 'standard' ? '' : ' ' + kind
  let bar: HTMLDivElement | undefined
  let fill: HTMLElement | undefined
  let status: HTMLDivElement | undefined
  let barHidden = true
  let statusHidden = true
  let lastSlowed = false
  let lastCritical = false
  let statusMask = 0
  let lastOpacity = 1
  let lastStatusOpacity = 1
  let previous = 1
  let lastX = NaN
  let lastY = NaN
  let lastTransform = ''
  let statusX = NaN
  let statusY = NaN
  const screen = { x: 0, y: 0 }

  function update(
    p: Enemy | Turret,
    height: number,
    view: BarView,
    fraction: number,
    cue?: 'disabled' | 'orchid',
    suns = 0,
    opacity = 1,
  ) {
    const turret = !('variant' in p)
    const disabled = cue === 'disabled'
    const visible =
      opacity > 0 &&
      !(turret && fraction === 1 && !disabled) &&
      screenPoint(projected.set(p.x, height, p.z).applyMatrix4(view.projection), view.width, view.height, screen) &&
      screen.x >= -24 &&
      screen.x <= view.width + 24 &&
      screen.y >= -20 &&
      screen.y <= view.height + 20

    if (!visible) {
      if (bar && !barHidden) {
        bar.hidden = true
        barHidden = true
      }
      if (status && !statusHidden) {
        status.hidden = true
        statusHidden = true
      }
      return
    }

    let createdBar = false
    if (!bar) {
      bar = document.createElement('div')
      bar.className = 'hp' + size
      fill = document.createElement('i')
      bar.append(fill)
      barHidden = false
      createdBar = true
    } else if (barHidden) {
      bar.hidden = false
      barHidden = false
    }

    // A transformed bar forms its own stacking context. Keep glyphs as
    // siblings so every track wins even when another swimmer passes behind it.
    const slowed = !turret && p.slow > 0
    const poisoned = !turret && !!p.poison
    const lured = !turret && cue === 'orchid' && !!p.lured && p.hp > 0
    const boosted = !turret && speedBoosted(p)
    const nextMask =
      (slowed ? statusSlowed : 0) |
      (poisoned ? statusPoisoned : 0) |
      (lured ? statusLured : 0) |
      (suns > 0 ? statusMarked : 0) |
      (suns === 2 ? statusTwin : 0) |
      (boosted ? statusBoosted : 0) |
      (disabled ? statusDisabled : 0)

    if (turret) {
      const critical = p.hp <= p.maxHp * 0.3
      if (critical !== lastCritical) {
        bar.classList.toggle('critical', critical)
        lastCritical = critical
      }
    } else if (slowed !== lastSlowed) {
      bar.classList.toggle('slow', slowed)
      lastSlowed = slowed
    }

    const x = Math.round(screen.x) - (turret ? 0 : 19)
    const y = Math.round(screen.y) + (turret ? 10 : -10)
    if (x !== lastX || y !== lastY) {
      lastTransform = `translate(${x}px,${y}px)`
      bar.style.transform = lastTransform
      lastX = x
      lastY = y
    }

    if (fraction !== previous) {
      fill!.style.transform = `scaleX(${fraction})`
      previous = fraction
    }

    if (opacity !== lastOpacity) {
      if ((opacity < 1) !== (lastOpacity < 1)) {
        bar.classList.toggle('submerged', opacity < 1)
      }
      bar.style.opacity = String(opacity)
      lastOpacity = opacity
    }
    if (createdBar) {
      getLayer().append(bar)
    }

    if (nextMask) {
      let createdStatus = false
      if (!status) {
        status = document.createElement('div')
        status.className = 'hp-status' + size
        if (!turret) {
          for (const effect of ['slow', 'poison', 'pull', 'sun']) {
            const icon = document.createElement('span')
            icon.className = 'effect-icon ' + effect
            status.append(icon)
          }
        }
        statusHidden = false
        createdStatus = true
      } else if (statusHidden) {
        status.hidden = false
        statusHidden = false
      }

      if (statusX !== lastX || statusY !== lastY) {
        status.style.transform = lastTransform
        statusX = lastX
        statusY = lastY
      }

      const changed = nextMask ^ statusMask
      if (changed) {
        if (changed & statusSlowed) {
          status.classList.toggle('slowed', slowed)
        }
        if (changed & statusPoisoned) {
          status.classList.toggle('poisoned', poisoned)
        }
        if (changed & statusLured) {
          status.classList.toggle('lured', lured)
        }
        if (changed & statusMarked) {
          status.classList.toggle('marked', suns > 0)
        }
        if (changed & statusTwin) {
          status.classList.toggle('twin', suns === 2)
        }
        if (changed & statusBoosted) {
          status.classList.toggle('boosted', boosted)
        }
        if (changed & statusDisabled) {
          status.classList.toggle('disabled', disabled)
        }
        statusMask = nextMask
      }

      if (opacity !== lastStatusOpacity) {
        status.style.opacity = String(opacity)
        lastStatusOpacity = opacity
      }
      if (createdStatus) {
        getLayer().append(status)
      }
    } else if (status && !statusHidden) {
      status.hidden = true
      statusHidden = true
    }
  }

  function remove() {
    status?.remove()
    bar?.remove()
  }

  return { update, remove }
}

// One luminous whorl shared by player-grown organisms. Its inside edge
// follows the contact circle, with pearl tips around the outer leaves.
function rootCrest(exposed = false) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')!
  ctx.translate(128, 128)
  const pool = ctx.createRadialGradient(0, 0, 32, 0, 0, 122)
  pool.addColorStop(0, '#051622ed')
  pool.addColorStop(.52, exposed ? '#632d1aed' : '#053f49ed')
  pool.addColorStop(.73, exposed ? '#ff671493' : '#38e5cb80')
  pool.addColorStop(1, exposed ? '#ff671400' : '#39dcca00')
  ctx.fillStyle = pool
  ctx.fillRect(-128, -128, 256, 256)
  ctx.beginPath()
  ctx.arc(0, 0, 79, 0, Math.PI * 2)
  ctx.strokeStyle = exposed ? '#ffae54' : '#85ffe6'
  ctx.lineWidth = 3
  ctx.stroke()
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4)
    ctx.beginPath()
    ctx.moveTo(83, 1)
    ctx.quadraticCurveTo(99, 15, 83, 45)
    ctx.quadraticCurveTo(83, 25, 83, 1)
    ctx.fillStyle = exposed ? '#ff8839' : '#7dfce6'
    ctx.fill()
    if (i % 2) {
      ctx.beginPath()
      ctx.moveTo(82, 0)
      ctx.lineTo(98, -8)
      ctx.lineTo(113, 0)
      ctx.lineTo(98, 8)
      ctx.closePath()
      ctx.fillStyle = '#fff2ac'
      ctx.fill()
    }
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const crest = new T.Mesh(
    new T.PlaneGeometry(2.9, 2.9).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
  crest.position.y = 0.09
  crest.renderOrder = 1
  return crest
}

// A paired arc under each swimmer separates its silhouette from bright sand.
function pairedWake() {
  const arc = new T.RingGeometry(0.705, 0.755, 48, 1, 0.65, Math.PI - 1.3).rotateX(-Math.PI / 2)
  return mergeGeometries([arc, arc.clone().rotateY(Math.PI)])
}

const wake = pairedWake()
const wakeMaterial = new T.MeshBasicMaterial({
  color: 0xffac79, transparent: true, opacity: 0.65, depthWrite: false,
})

function swimmer(enemy: Enemy, game: Game, getLayer: () => Element) {
  const stage = game.stageOf(enemy.kind, enemy.variant)
  const actor = createEnemy(enemy.kind, enemy.variant, game.map, enemy, stage)
  lightSwimmer(actor.root)
  const scale = enemy.kind === 'dart' ? 1.22 : 1.1
  actor.root.scale.setScalar(scale)
  const shade = shadow(2.2, 2.2)
  const marker = new T.Mesh(wake, wakeMaterial)
  marker.scale.setScalar(variantScale(enemy.variant) / 2.2)
  marker.position.y = 0.01
  shade.add(marker)
  const bar = healthBar(enemy.variant, getLayer)
  const height = views[enemy.kind][stage].bar * variantScale(enemy.variant) * scale
  const { horizontalRadius, topHeight, baseRadius } = swimmerBound(enemy.kind, stage, enemy.variant)
  actor.root.add(shade)
  return { ...actor, bar, shade, marker, scale, height, horizontalRadius, topHeight, baseRadius, lastTime: 0 }
}

// A lane can serve several routes. A single dot should light if a swimmer
// on any one of them is far enough downstream to be targeted here.
export function laneMarkers(map: Reef) {
  const points = new Map<Point, number[]>()
  for (const lane of map.lanes) {
    for (let i = 0; i < lane.length; i += 4) {
      points.set(lane[i], [])
    }
  }
  for (const [index, route] of map.routes.entries()) {
    for (let i = 0; i < route.length; i++) {
      const distances = points.get(route[i])
      if (distances) {
        distances[index] = i * segment
      }
    }
  }
  return Array.from(points, ([point, distances]) => ({ ...point, distances }))
}

export function cast(scene: T.Object3D, camera: T.Camera, getHaze?: () => HazeRange) {
  let discharge: ReturnType<typeof dischargeView> | undefined
  const bursts = pearlBursts(scene)
  const impacts = new ImpactTiming()
  const turrets = new Map<
    number,
    Living & {
      turret: Turret
      motion: ReturnType<typeof turretMotion>
      crest: ReturnType<typeof rootCrest>
      level: number
      born: number
      bar: ReturnType<typeof healthBar>
    }
  >()
  const sinking: { root: T.Group; start: number; size: number }[] = []
  const enemies = new Map<number, ReturnType<typeof swimmer>>()
  const attacks = attackEffects(scene)
  const range = new T.Group()
  // Concentrate the light at the limit of the attack, keeping the lane legible.
  const disk = new T.RingGeometry(0, 1, 128, 16).rotateX(-Math.PI / 2)
  const positions = disk.getAttribute('position')
  const tint = new T.BufferAttribute(new Float32Array(positions.count * 4), 4)
  for (let i = 0; i < positions.count; i++) {
    const radius = Math.hypot(positions.getX(i), positions.getZ(i))
    tint.setXYZW(i, 1, 1, 1, 0.08 + 0.46 * radius ** 14)
  }
  disk.setAttribute('color', tint)
  const fill = new T.Mesh(
    disk,
    new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }),
  )
  const rim = new T.Mesh(
    new T.RingGeometry(0.991, 1, 128).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0x81fffb, transparent: true, opacity: 0.84, depthWrite: false }),
  )
  // The dashed projection keeps the current solid boundary visible for comparison.
  const dashes = new T.RingGeometry(0.992, 1, 288).rotateX(-Math.PI / 2)
  // Leave every third segment open. A mesh keeps the dashes visible on high-DPI screens.
  const indices = dashes.getIndex()!.array
  dashes.setIndex(Array.from(indices).filter((_, i) => i % 18 < 12))
  const projection = new T.Mesh(
    dashes,
    new T.MeshBasicMaterial({ color: 0x86ffba, transparent: true, opacity: 0.95, depthWrite: false }),
  )
  range.add(fill, rim, projection)
  const harvest = new T.Mesh(dashes, projection.material.clone())
  harvest.material.color.set(0x71ffbd)
  harvest.material.opacity = 0.6
  const links = new T.RingGeometry(0.983, 1, 144).rotateX(-Math.PI / 2)
  links.setIndex(Array.from(links.getIndex()!.array).filter((_, i) => i % 18 < 12))
  const battery = new T.Mesh(links, projection.material.clone())
  battery.material.color.set(0xffca77)
  range.add(harvest, battery)
  scene.add(range)

  // Keep the diverted pulse legible next to the selected model's home range.
  const tide = new T.Group()
  const patch = new T.Mesh(disk, fill.material.clone())
  patch.material.color.set(0xff77cc)
  const boundary = new T.Mesh(dashes, projection.material.clone())
  boundary.material.color.set(0xffacd9)
  const center = new T.Mesh(circle, boundary.material)
  center.scale.setScalar(0.1)
  tide.add(patch, boundary, center)
  scene.add(tide)

  // Sample each lane once so shared approaches don't stack their range markers.
  let samples: ReturnType<typeof laneMarkers> = []
  const previewShot = attackPreview(scene)
  const markers = new T.Points(
    new T.BufferGeometry(),
    new T.PointsMaterial({
      map: radialTexture(16, d => 1 - T.MathUtils.smoothstep(d, 0.65, 1)),
      sizeAttenuation: false,
      size: 6,
      color: 0xffc06a,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
    }),
  )
  markers.frustumCulled = false
  scene.add(markers)

  const footprint = new T.Mesh(circle, rim.material.clone())
  footprint.scale.setScalar(contactRadius)
  scene.add(footprint)
  const previews = new Map<string, Living>()
  const baseShadow = shadow(2.7, 2.3)
  const foundation = rootCrest()
  const exposedBase = rootCrest(true)
  const warning = exposedBase.clone()
  scene.add(warning)
  baseShadow.position.y = 0.04
  const present = new Set<number>()
  const view = { projection: new T.Matrix4(), width: 0, height: 0 }
  const frustum = new T.Frustum()
  const swimmerSphere = new T.Sphere()
  // Include the base, growth overshoot and fully extended attacking crown.
  const turretSphere = new T.Sphere(new T.Vector3(), 3.5)
  let barsLayer: Element | null = null
  let lastX = NaN,
    lastZ = NaN,
    lastRadius = NaN
  let exposed = false
  let count = 0
  let lastPreview: Species | undefined
  let current: Game | undefined

  function getBarsLayer() {
    if (!barsLayer || barsLayer.isConnected === false) {
      barsLayer = document.querySelector('#bars')
    }
    return barsLayer!
  }

  function remove(actor: SwimmerModel & { bar: ReturnType<typeof healthBar> }) {
    scene.remove(actor.root)
    actor.bar.remove()
    actor.dispose?.()
  }

  return (
    game: Game,
    time: number,
    combatTime: number,
    selected: number,
    showMarkers: boolean,
    kind?: Species,
    point?: Point,
    upgrading = false,
    reserveId?: number,
    tideAim?: { point: Point; radius: number },
    probe?: Point,
  ) => {
    glowTime.value = time
    if (current !== game) {
      if (current?.map !== game.map) {
        samples = laneMarkers(game.map)
        markers.geometry.dispose()
        markers.geometry = new T.BufferGeometry().setAttribute(
          'position', new T.BufferAttribute(new Float32Array(samples.length * 3), 3),
        )
      }
      // An attempt can restart on the same reef and reuse the old simulation IDs.
      turrets.forEach(remove)
      enemies.forEach(remove)
      for (const plant of sinking) {
        scene.remove(plant.root)
      }
      sinking.length = 0
      turrets.clear()
      enemies.clear()
      bursts.clear()
      impacts.reset()
      barsLayer = null
      current = game
      lastX = lastZ = lastRadius = NaN
    }

    // Reading the viewport between bar writes can force mobile browsers to
    // recalculate styles once per swimmer. Snapshot it before any bar updates.
    view.width = innerWidth
    view.height = innerHeight
    view.projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(view.projection)
    const haze = getHaze?.()
    const eye = camera.matrixWorldInverse.elements

    const covered = markers.geometry.getAttribute('position')
    const order = game.tideOrder
    const source = order && game.turrets.find((t) => t.id === order.towerId)
    const aim = tideAim?.point ?? order?.point
    const reach = tideAim?.radius ?? (source && game.range('anemone', source.level))
    tide.visible = !!aim && !!reach
    if (aim && reach) {
      tide.position.set(aim.x, 0.105, aim.z)
      tide.scale.setScalar(reach)
    }

    const turret = game.turrets.find((t) => t.id === selected)
    const owned = reserveId === undefined ? undefined : game.colony?.reserve.find((p) => p.plantId === reserveId)
    const previewLevel = turret?.level ?? owned?.level ?? 1
    const preview = turret?.kind ?? kind
    const location = turret ?? point
    range.visible = !!location && !!preview
    footprint.visible = warning.visible = false
    for (const ghost of previews.values()) {
      ghost.root.visible = false
    }
    markers.visible = false
    const error = location && kind ? game.placementError(location, kind, reserveId) : null
    const linking = game.hasLivingBattery && !error && (preview === 'coral' || !!kind)
    if (location && preview) {
      const invalid = !!error
      const moved = location.x !== lastX || location.z !== lastZ
      if (moved) {
        lastX = location.x
        lastZ = location.z
        exposed = turret?.exposed ?? onRoute(location, game.map)
      }
      rim.material.color.set(invalid ? 0xff5634 : 0xa3f9ed)
      // The amber base is the same size and color before and after dropping.
      // Show the risk on the first frame, even during a very quick drag.
      warning.visible = !turret && exposed && !invalid
      footprint.visible = !exposed || invalid
      footprint.material.color.copy(rim.material.color)
      warning.position.set(location.x, 0.09, location.z)
      fill.material.color.set(invalid ? 0xff4530 : 0x51dbd2)
      range.scale.setScalar(game.range(preview, previewLevel))
      range.position.set(location.x, 0.078, location.z)
      battery.visible = linking && preview === 'coral'
      if (battery.visible) {
        battery.scale.setScalar(batteryRadius / range.scale.x)
      }
      harvest.visible = preview === 'clam' && !invalid
      if (harvest.visible) {
        harvest.scale.setScalar(harvestRadius(game.combatVersion) / range.scale.x)
      }
      footprint.position.copy(range.position)
      projection.visible = !!turret && turret.level < 3 && upgrading
      let radius = invalid ? 0 : range.scale.x
      if (projection.visible && turret) {
        radius = game.range(turret.kind, turret.level + 1)
        projection.scale.setScalar(radius / range.scale.x)
      }
      if (moved || radius !== lastRadius || preview !== lastPreview) {
        lastRadius = radius
        lastPreview = preview
        count = 0
        const starts = radius ? game.downstreamStarts(preview, location) : undefined
        for (const p of samples) {
          if (radius && (p.x - location.x) ** 2 + (p.z - location.z) ** 2 <= radius ** 2 &&
              (!starts || p.distances.some((distance, i) => distance >= starts[i]))) {
            covered.setXYZ(count++, p.x, 0.12, p.z)
          }
        }
        markers.geometry.setDrawRange(0, count)
        if (count) {
          covered.needsUpdate = true
        }
      }
      markers.visible = count > 0
      if (kind) {
        const key = kind + previewLevel
        let ghost = previews.get(key)
        if (!ghost) {
          ghost = createTurret(kind, previewLevel)
          scene.add(ghost.root)
          previews.set(key, ghost)
        }
        ghost.root.position.set(location.x, 0.12, location.z)
        ghost.root.visible = true
        if (kind === 'urchin') {
          openerRigs.get(ghost.root)?.solitude?.(!invalid && game.solitude(location) === true)
        }
        ghost.animate(time)
      }
    }
    const urchinGhost = !error && !turret && preview === 'urchin' ? location : undefined
    previewShot(game, turret, upgrading ? undefined : probe, count, covered, urchinGhost, previewLevel)
    let breaksSolitude = false
    present.clear()
    for (const t of game.turrets) {
      present.add(t.id)
      let actor = turrets.get(t.id)
      if (actor?.level !== t.level) {
        if (actor) {
          remove(actor)
        }
        const model = createTurret(t.kind, t.level)
        actor = {
          ...model,
          turret: t,
          motion: turretMotion(t.kind, model.root),
          crest: (t.exposed ? exposedBase : foundation).clone(),
          level: t.level,
          born: time,
          bar: healthBar('turret', getBarsLayer),
        }
        actor.root.position.set(t.x, 0, t.z)
        actor.root.add(baseShadow.clone(), actor.crest)
        scene.add(actor.root)
        turrets.set(t.id, actor)
      }
      turretSphere.center.set(t.x, 1, t.z)
      // Victory renders through the shrine camera, independent of the last pan.
      actor.root.visible = game.phase === 'won' || frustum.intersectsSphere(turretSphere)
      // Reuse the base lights for potential links. The travelling sparks
      // still show actual contributions, which require an attack.
      actor.crest.visible = !!t.exposed || selected === t.id ||
        !!(linking && location && preview && game.batteryNeighbor(location, preview, t))
      if (t.kind === 'urchin') {
        const isolated = game.solitude(t) === true
        const crowdedByGhost = !!(isolated && !error && kind && point && !turret &&
          (point.x - t.x) ** 2 + (point.z - t.z) ** 2 <= solitudeRadius ** 2)
        breaksSolitude ||= crowdedByGhost
        openerRigs.get(actor.root)?.solitude?.(isolated && !crowdedByGhost)
      }
      const f = Math.min(1, (time - actor.born) * 2.8)
      if (f < 1 || actor.root.scale.x !== 1) {
        actor.root.scale.setScalar(0.06 + 0.94 * (1 - (1 - f) ** 3) + Math.sin(f * Math.PI) * 0.13)
      }
      // Even a hidden recruit can be the source of a visible attack.
      if (actor.root.visible || game.phase === 'wave') {
        actor.animate(time)
      }
      if (t.charge && f < 1) {
        // On a restored board the crown can already hold charge before its first shot.
        actor.root.updateMatrixWorld()
      }
      const disabled = game.disabled(t)
      // Damaged turrets remain findable through the haze, but their bars
      // should recede with the colony when the camera pulls away.
      const depth = -(eye[2] * t.x + eye[10] * t.z + eye[14])
      const mist = haze ? haze.strength * T.MathUtils.smoothstep(depth, haze.near, haze.far) : 0
      actor.bar.update(
        t,
        0,
        view,
        t.hp / t.maxHp,
        disabled ? 'disabled' : undefined,
        0,
        1 - Math.round(8 * mist) / 16,
      )
    }
    for (const [id, actor] of turrets) {
      if (!present.has(id)) {
        if (actor.turret.hp === 0) {
          actor.bar.remove()
          actor.root.visible = true
          sinking.push({ root: actor.root, start: combatTime, size: actor.root.scale.x })
        } else {
          remove(actor)
        }
        turrets.delete(id)
      }
    }
    // A crushed plant immediately leaves targeting and collision. Let the
    // visible crown fold back into the sand as the swimmer clears it.
    let falling = 0
    for (const plant of sinking) {
      const u = T.MathUtils.smoothstep(combatTime - plant.start, 0, 0.54)
      if (u >= 1) {
        scene.remove(plant.root)
        continue
      }
      const width = plant.size * (1 - u * u)
      plant.root.scale.set(width, plant.size * (1 - u), width)
      plant.root.position.y = -0.17 * u
      plant.root.children[0].rotation.z = u * 0.68
      sinking[falling++] = plant
    }
    sinking.length = falling
    if (game.discharge && !discharge) {
      discharge = dischargeView(scene)
    }
    discharge?.(game)
    impacts.update(game, combatTime, enemy => bursts.emit(enemy, time))
    bursts.animate(time)
    present.clear()
    const twinSuns = game.colony?.mutations.includes('twinSuns') ?? false
    function drawSwimmer(e: Enemy) {
      present.add(e.id)
      let actor = enemies.get(e.id)
      if (!actor) {
        actor = swimmer(e, game, getBarsLayer)
        scene.add(actor.root)
        enemies.set(e.id, actor)
      }

      let rise = 0
      for (const turret of game.turrets) {
        const d2 = (turret.x - e.x) ** 2 + (turret.z - e.z) ** 2
        if (d2 < 2.1 ** 2) {
          rise = Math.max(rise, 1.8 * (1 - T.MathUtils.smoothstep(Math.sqrt(d2), 0.5, 2.1)))
        }
      }

      // Ease back down if the model below this swimmer was just destroyed.
      rise = Math.max(rise, actor.root.position.y - (time - actor.lastTime) * 6)
      actor.lastTime = time
      actor.root.position.set(e.x, rise, e.z)

      const midY = (rise + actor.topHeight) * 0.5
      swimmerSphere.center.set(e.x, midY, e.z)
      swimmerSphere.radius = rise > 0 ? Math.hypot(actor.horizontalRadius, midY) : actor.baseRadius
      const inView = frustum.intersectsSphere(swimmerSphere)
      actor.root.visible = inView

      // Match the water pass's eye-space depth at the body, including when
      // orbiting. Quantize the fade to avoid style writes on every swim step.
      const depth = -(eye[2] * e.x + eye[6] * rise + eye[10] * e.z + eye[14])
      const mist = haze ? haze.strength * T.MathUtils.smoothstep(depth, haze.near, haze.far) : 0
      const opacity = Math.round(16 * (1 - T.MathUtils.smoothstep(mist, 0, 0.58))) / 16
      if (inView) {
        actor.shade.position.y = (0.09 - rise) / actor.scale
        actor.marker.visible = showMarkers && mist < 0.64
        actor.root.rotation.y = e.heading
        actor.animate(time)
      }

      const suns = e.hp > 0 ? markCharges(e.mark, twinSuns) : 0
      actor.bar.update(
        e,
        rise + actor.height,
        view,
        impacts.health(e) / e.maxHp,
        preview === 'orchid' ? 'orchid' : undefined,
        suns,
        opacity,
      )
    }
    game.enemies.forEach(drawSwimmer)
    impacts.dying.forEach(drawSwimmer)
    for (const [id, actor] of enemies) {
      if (!present.has(id)) {
        remove(actor)
        enemies.delete(id)
      }
    }
    attacks(game, combatTime, turrets, enemies)
    return { covers: markers.visible, exposed: range.visible && exposed, error, breaksSolitude, dying: impacts.dying }
  }
}

// A bounded set of glints reuses one draw call even on a chain kill.
function pearlBursts(scene: T.Object3D) {
  const capacity = 24
  const count = 9
  const origins: { x: number; z: number; start: number }[] = []
  const geometry = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(capacity * count * 3), 3)
  geometry.setAttribute('position', positions)
  const points = new T.Points(
    geometry,
    new T.PointsMaterial({
      color: 0xffefbc,
      transparent: true,
      size: 0.072,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  points.frustumCulled = false
  scene.add(points)

  function emit(origin: Point, time: number) {
    if (origins.length === capacity) {
      origins.shift()
    }
    origins.push({ x: origin.x, z: origin.z, start: time })
  }

  function animate(time: number) {
    let index = 0
    while (origins.length && time - origins[0].start > 0.44) {
      origins.shift()
    }
    for (const { x, z, start } of origins) {
      const f = (time - start) / 0.44
      for (let j = 0; j < count; j++) {
        const r = (0.35 + j * 0.045) * Math.sqrt(0.06 + f)
        positions.setXYZ(
          index++,
          x + Math.cos(j * 2.4) * r,
          0.6 + f * (1.3 + j * 0.11) - f * f * 2.8,
          z + Math.sin(j * 2.4) * r,
        )
      }
    }
    points.visible = index > 0
    geometry.setDrawRange(0, index)
    positions.needsUpdate = index > 0
  }
  function clear() {
    origins.length = 0
  }
  return { emit, animate, clear }
}
