import * as T from 'three'
import { createEnemy, createTower, type Living } from './creatures.ts'
import { lightSwimmer, variantScale } from './marine.ts'
import {
  contactRadius,
  onRoute,
  speedBoosted,
  sporeRadius,
  surgeDuration,
  type Game,
  type Kind,
  type Shot,
  type Enemy,
} from './game.ts'
import { level, type Point } from './layout.ts'
import { shadow } from './world.ts'

const views = {
  dart: { y: 0.59, zoom: 1.33, yaw: 1.03, bar: 1.22 },
  crab: { y: 0.37, zoom: 1.33, yaw: 1.03, bar: 0.94 },
  jelly: { y: 0.9, zoom: 1.28, yaw: 1.03, bar: 1.87 },
  puffer: { y: 0.75, zoom: 1.32, yaw: 0.88, bar: 1.58 },
  eel: { y: 0.63, zoom: 0.97, yaw: 0.84, bar: 1.12 },
  manta: { y: 0.8, zoom: 0.87, yaw: 0.53, bar: 1.57 },
}

export function portraits(renderer: T.WebGLRenderer) {
  const stage = new T.Scene()
  const key = new T.DirectionalLight(0xfff4de, 2.5)
  key.position.set(-3, 5, 2)
  stage.add(new T.HemisphereLight(0xe5faff, 0x766797, 1.8), key)
  const cam = new T.OrthographicCamera(-1.08, 1.08, 1.08, -1.08, 0.1, 20)
  // Render all portraits before the single GPU readback. Downsampling the
  // sheet smooths silhouettes without multisampling the gameplay canvas.
  const cell = 256
  const columns = 4
  const side = cell * columns
  const names: string[] = []
  renderer.setSize(side, side, false)
  renderer.setClearColor(0, 0)
  renderer.setScissorTest(true)
  for (const kind of [
    'coral',
    'anemone',
    'spore',
    'dart',
    'crab',
    'jelly',
    'puffer',
    'eel',
    'manta',
  ] as const) {
    const plant = kind === 'coral' || kind === 'anemone' || kind === 'spore'
    const view = plant ? { y: 0.91, zoom: 0.97, yaw: 0.3 } : views[kind]
    for (const variant of ['standard', 'large'] as const) {
      if (plant && variant === 'large') {
        continue
      }
      const { root } = plant ? createTower(kind, 1) : createEnemy(kind, variant)
      const size = variantScale(variant)
      const y = view.y * size
      cam.position.set(0, y + (kind === 'manta' ? 5 : 2.1), kind === 'manta' ? 3.5 : 5)
      cam.lookAt(0, y, 0)
      cam.zoom = view.zoom / size
      cam.updateProjectionMatrix()
      root.rotation.y = view.yaw
      stage.add(root)
      const x = (names.length % columns) * cell
      const bottom = side - (Math.floor(names.length / columns) + 1) * cell
      renderer.setViewport(x, bottom, cell, cell)
      renderer.setScissor(x, bottom, cell, cell)
      renderer.render(stage, cam)
      names.push(variant === 'large' ? kind + '-large' : kind)
      stage.remove(root)
    }
  }
  renderer.setScissorTest(false)
  renderer.setViewport(0, 0, side, side)
  const sheet = document.createElement('canvas')
  const size = 192
  sheet.width = sheet.height = columns * size
  sheet
    .getContext('2d', { willReadFrequently: true })!
    .drawImage(renderer.domElement, 0, 0, sheet.width, sheet.height)
  const tile = document.createElement('canvas')
  tile.width = tile.height = size
  const ctx = tile.getContext('2d', { willReadFrequently: true })!
  const photos: Record<string, string> = {}
  names.forEach((name, index) => {
    // Most variants are only requested when Counters is opened.
    Object.defineProperty(photos, name, {
      configurable: true,
      get() {
        ctx.clearRect(0, 0, size, size)
        ctx.drawImage(sheet, -(index % columns) * size, -Math.floor(index / columns) * size)
        const src = tile.toDataURL()
        Object.defineProperty(photos, name, { value: src })
        return src
      },
    })
  })
  return photos
}

const projected = new T.Vector3()
export function project(p: Point, y: number, camera: T.Camera, out = { x: 0, y: 0 }) {
  const pos = projected.set(p.x, y, p.z).project(camera)
  if (!(pos.z >= -1 && pos.z <= 1)) {
    return
  }
  out.x = ((pos.x + 1) * innerWidth) / 2
  out.y = ((1 - pos.y) * innerHeight) / 2
  return out
}

const hitColors = { coral: 0xffeb98, anemone: 0xff89f2, spore: 0xa5ff66 }
// One shared soft starburst for the luminous head of each arc and spore.
function sparkTexture() {
  const size = 96
  const data = new Uint8Array(size * size * 4).fill(255)
  for (let i = 0; i < size * size; i++) {
    const x = ((i % size) + 0.5) / size * 2 - 1
    const y = (Math.floor(i / size) + 0.5) / size * 2 - 1
    const r = Math.hypot(x, y)
    const rays = Math.exp(-42 * Math.min(Math.abs(x), Math.abs(y)))
    const light = Math.exp(-6 * r) * 1.8 + rays * Math.max(0, 1 - r)
    data[i * 4 + 3] = 255 * Math.min(1, light)
  }

  const texture = new T.DataTexture(data, size, size)
  texture.magFilter = texture.minFilter = T.LinearFilter
  texture.needsUpdate = true
  return texture
}
const spark = sparkTexture()
const circle = new T.RingGeometry(0.968, 1, 64).rotateX(-Math.PI / 2)

function tracer(s: Shot) {
  const root = new T.Group()
  const material = new T.MeshBasicMaterial({
    color: hitColors[s.kind],
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const start = new T.Vector3(s.from.x, s.fromTower ? 1.49 : 0.68, s.from.z)
  const end = new T.Vector3(s.to.x, 0.67, s.to.z)
  const pulse = new T.Mesh(circle, material)
  const flash = new T.Sprite(new T.SpriteMaterial({
    map: spark,
    color: hitColors[s.kind],
    rotation: Math.random() * Math.PI,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  }))
  root.add(pulse, flash)
  pulse.position.copy(end)
  pulse.position.y = 0.16
  flash.position.copy(end)
  let beam: T.TubeGeometry | undefined
  let aura: T.Mesh<T.TubeGeometry, T.MeshBasicMaterial> | undefined
  if (s.kind !== 'spore') {
    const points = Array.from({ length: 11 }, (_, i) => {
      const p = start.clone().lerp(end, i / 10)
      if (i > 0 && i < 10) {
        p.y += s.kind === 'coral' ? Math.random() * 0.38 - 0.13 : 0.28 * Math.sin((Math.PI * i) / 10)
        p.z += Math.random() * 0.18 - 0.09
      }
      return p
    })
    beam = new T.TubeGeometry(
      new T.CatmullRomCurve3(points),
      20,
      s.kind === 'coral' ? 0.044 : 0.025,
      5,
      false,
    )
    // Taper the core along the arc. The outer tube is a dimmer halo.
    const halo = beam.clone()
    for (const [geometry, width] of [[beam, 1], [halo, 4]] as const) {
      const position = geometry.getAttribute('position')
      const normal = geometry.getAttribute('normal')
      const uv = geometry.getAttribute('uv')
      for (let i = 0; i < position.count; i++) {
        const t = uv.getX(i)
        const offset = beam.parameters.radius * (width * (1.18 - t * .84) - 1)
        position.setXYZ(i,
          position.getX(i) + normal.getX(i) * offset,
          position.getY(i) + normal.getY(i) * offset,
          position.getZ(i) + normal.getZ(i) * offset,
        )
      }
    }
    aura = new T.Mesh(halo, material.clone())
    material.color.lerp(new T.Color(0xffffff), 0.65)
    root.add(new T.Mesh(beam, material), aura)
  }

  return {
    root,
    update(age: number) {
      const t = age / s.duration
      if (s.kind === 'spore') {
        flash.position.lerpVectors(start, end, t)
        flash.position.y += Math.sin(Math.PI * t) * 0.89
        flash.scale.setScalar(1.5)
        pulse.scale.setScalar(Math.max(0, t - 0.72) * (sporeRadius / 0.28))
      } else {
        flash.scale.setScalar(1.65 - t * .95)
        flash.material.opacity = .83 * (1 - t * t)
        if (aura) {
          aura.material.opacity = 0.21 * (1 - t)
        }
        pulse.scale.setScalar(0.15 + t * 0.61)
        material.opacity = 1 - t * t
      }
    },
    dispose() {
      beam?.dispose()
      aura?.geometry.dispose()
      aura?.material.dispose()
      flash.material.dispose()
      material.dispose()
    },
  }
}

function healthBar(className: string) {
  const bar = document.createElement('div')
  bar.className = className
  const fill = document.createElement('i')
  bar.append(fill)
  document.querySelector('#bars')!.append(bar)
  let previous = 1
  const screen = { x: 0, y: 0 }
  function update(p: Point, height: number, camera: T.Camera, fraction: number, tower = false) {
    const visible =
      !(tower && fraction === 1) &&
      !!project(p, height, camera, screen) &&
      screen.x >= -24 &&
      screen.x <= innerWidth + 24 &&
      screen.y >= -20 &&
      screen.y <= innerHeight + 20
    if (bar.hidden !== !visible) {
      bar.hidden = !visible
    }
    if (!visible) {
      return
    }
    const x = Math.round(screen.x) - (tower ? 0 : 19)
    const y = Math.round(screen.y) + (tower ? 10 : -10)
    bar.style.transform = `translate(${x}px,${y}px)`
    if (fraction !== previous) {
      fill.style.transform = `scaleX(${fraction})`
      previous = fraction
    }
  }
  return { node: bar, update }
}

// One luminous whorl shared by player-grown organisms. Its inside edge
// follows the contact circle, with pearl tips around the outer leaves.
function rootCrest() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')!
  ctx.translate(128, 128)
  const pool = ctx.createRadialGradient(0, 0, 32, 0, 0, 122)
  pool.addColorStop(0, '#051622ed')
  pool.addColorStop(.52, '#053f49ed')
  pool.addColorStop(.73, '#38e5cb80')
  pool.addColorStop(1, '#39dcca00')
  ctx.fillStyle = pool
  ctx.fillRect(-128, -128, 256, 256)
  ctx.beginPath()
  ctx.arc(0, 0, 79, 0, Math.PI * 2)
  ctx.strokeStyle = '#85ffe6'
  ctx.lineWidth = 3
  ctx.stroke()
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4)
    ctx.beginPath()
    ctx.moveTo(83, 1)
    ctx.quadraticCurveTo(99, 15, 83, 45)
    ctx.quadraticCurveTo(83, 25, 83, 1)
    ctx.fillStyle = '#7dfce6'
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
const wake = new T.RingGeometry(0.705, 0.755, 48, 1, 0.65, Math.PI - 1.3).rotateX(-Math.PI / 2)
const wakeMaterial = new T.MeshBasicMaterial({
  color: 0xffac79, transparent: true, opacity: 0.65, depthWrite: false,
})

function swimmer(enemy: Enemy) {
  const actor = createEnemy(enemy.kind, enemy.variant)
  lightSwimmer(actor.root)
  const scale = enemy.kind === 'dart' ? 1.22 : 1.1
  actor.root.scale.setScalar(scale)
  const shade = shadow(2.2, 2.2)
  const marker = new T.Mesh(wake, wakeMaterial)
  const opposite = marker.clone()
  opposite.rotation.y = Math.PI
  marker.add(opposite)
  marker.scale.setScalar(variantScale(enemy.variant) / 2.2)
  marker.position.y = 0.01
  shade.add(marker)
  const bar = healthBar(enemy.variant === 'large' ? 'hp large' : 'hp')
  actor.root.add(shade)
  return { ...actor, bar, shade, marker, scale, lastTime: 0 }
}

export function cast(scene: T.Object3D, camera: T.Camera) {
  const bursts = pearlBursts(scene)
  const plants = new Map<
    number,
    Living & { level: number; born: number; bar: ReturnType<typeof healthBar> }
  >()
  const enemies = new Map<number, ReturnType<typeof swimmer>>()
  const shots = new Map<number, ReturnType<typeof tracer>>()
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
  scene.add(range)

  // Sample each lane once so shared approaches don't stack their range markers.
  const samples = level.lanes.flatMap((lane) => lane.filter((_, i) => i % 4 === 0))
  const covered = new T.BufferAttribute(new Float32Array(samples.length * 3), 3)
  const markers = new T.Points(
    new T.BufferGeometry().setAttribute('position', covered),
    new T.PointsMaterial({
      size: 0.16,
      color: 0xffb464,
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
  const previews = new Map<Kind, Living>()
  const baseShadow = shadow(2.7, 2.3)
  const foundation = rootCrest()
  baseShadow.position.y = 0.04
  const present = new Set<number>()
  let lastX = NaN,
    lastZ = NaN,
    lastRadius = NaN
  let exposed = false
  let count = 0
  return (game: Game, time: number, selected: number, showMarkers: boolean, kind?: Kind, point?: Point, upgrading = false) => {
    const tower = game.towers.find((t) => t.id === selected)
    const preview = tower?.kind ?? kind
    const location = tower ?? point
    range.visible = footprint.visible = !!location && !!preview
    for (const ghost of previews.values()) {
      ghost.root.visible = false
    }
    markers.visible = false
    const error = location && kind ? game.placementError(location, kind) : null
    if (location && preview) {
      const invalid = !!error
      const moved = location.x !== lastX || location.z !== lastZ
      if (moved) {
        lastX = location.x
        lastZ = location.z
        exposed = tower?.exposed ?? onRoute(location, game.map)
      }
      rim.material.color.set(invalid ? 0xff5634 : 0xa3f9ed)
      footprint.material.color.set(exposed && !invalid ? 0xff9e45 : rim.material.color)
      fill.material.color.set(invalid ? 0xff4530 : 0x51dbd2)
      range.scale.setScalar(game.range(preview, tower?.level ?? 1))
      range.position.set(location.x, 0.078, location.z)
      footprint.position.copy(range.position)
      projection.visible = !!tower && tower.level < 3 && upgrading
      let radius = invalid ? 0 : range.scale.x
      if (projection.visible && tower) {
        radius = game.range(tower.kind, tower.level + 1)
        projection.scale.setScalar(radius / range.scale.x)
      }
      if (moved || radius !== lastRadius) {
        lastRadius = radius
        count = 0
        for (const p of samples) {
          if (radius && (p.x - location.x) ** 2 + (p.z - location.z) ** 2 <= radius ** 2) {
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
        let ghost = previews.get(kind)
        if (!ghost) {
          ghost = createTower(kind, 1)
          scene.add(ghost.root)
          previews.set(kind, ghost)
        }
        ghost.root.position.set(location.x, 0.12, location.z)
        ghost.root.visible = true
        ghost.animate(time)
      }
    }
    present.clear()
    for (const t of game.towers) {
      present.add(t.id)
      let actor = plants.get(t.id)
      if (actor?.level !== t.level) {
        if (actor) {
          scene.remove(actor.root)
          actor.bar.node.remove()
        }
        actor = {
          ...createTower(t.kind, t.level),
          level: t.level,
          born: time,
          bar: healthBar('hp tower'),
        }
        actor.root.position.set(t.x, 0, t.z)
        actor.root.add(baseShadow.clone(), foundation.clone())
        scene.add(actor.root)
        plants.set(t.id, actor)
      }
      const f = Math.min(1, (time - actor.born) * 2.8)
      actor.root.scale.setScalar(0.06 + 0.94 * (1 - (1 - f) ** 3) + Math.sin(f * Math.PI) * 0.13)
      actor.animate(time)
      actor.bar.update(t, 0, camera, t.hp / t.maxHp, true)
      if (t.hp < t.maxHp) {
        actor.bar.node.classList.toggle('critical', t.hp <= t.maxHp * 0.3)
        actor.bar.node.classList.toggle('disabled', game.disabled(t))
      }
    }
    for (const [id, actor] of plants) {
      if (!present.has(id)) {
        scene.remove(actor.root)
        actor.bar.node.remove()
        plants.delete(id)
      }
    }
    for (const location of game.kills) {
      bursts.emit(location, time)
    }
    game.kills.length = 0
    bursts.animate(time)
    present.clear()
    for (const e of game.enemies) {
      present.add(e.id)
      let actor = enemies.get(e.id)
      if (!actor) {
        actor = swimmer(e)
        scene.add(actor.root)
        enemies.set(e.id, actor)
      }
      let rise = 0
      for (const tower of game.towers) {
        const d2 = (tower.x - e.x) ** 2 + (tower.z - e.z) ** 2
        if (d2 < 2.1 ** 2) {
          rise = Math.max(rise, 1.8 * (1 - T.MathUtils.smoothstep(Math.sqrt(d2), 0.5, 2.1)))
        }
      }
      // Ease back down if the plant below this swimmer was just destroyed.
      rise = Math.max(rise, actor.root.position.y - (time - actor.lastTime) * 6)
      actor.lastTime = time
      actor.root.position.set(e.x, rise, e.z)
      actor.shade.position.y = (0.09 - rise) / actor.scale
      actor.marker.visible = showMarkers
      actor.root.rotation.y = e.heading
      actor.animate(time, e.surge > surgeDuration)
      const height = views[e.kind].bar * variantScale(e.variant) * actor.scale
      actor.bar.update(e, rise + height, camera, e.hp / e.maxHp)
      actor.bar.node.classList.toggle('slow', e.slow > 0)
      actor.bar.node.classList.toggle('boosted', speedBoosted(e))
    }
    for (const [id, actor] of enemies) {
      if (!present.has(id)) {
        scene.remove(actor.root)
        actor.bar.node.remove()
        enemies.delete(id)
      }
    }
    present.clear()
    for (const s of game.shots) {
      present.add(s.id)
      let shot = shots.get(s.id)
      if (!shot) {
        shot = tracer(s)
        shots.set(s.id, shot)
        scene.add(shot.root)
      }
      shot.update(s.age)
    }
    for (const [id, shot] of shots) {
      if (!present.has(id)) {
        scene.remove(shot.root)
        shot.dispose()
        shots.delete(id)
      }
    }
    return { covers: markers.visible, exposed: range.visible && exposed, error }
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
  return { emit, animate }
}
