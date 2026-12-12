import * as T from 'three'
import { createEnemy, createTower, type Living } from './creatures.ts'
import {
  contactRadius,
  onRoute,
  speedBoosted,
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
  renderer.setSize(192, 192, false)
  renderer.setClearColor(0, 0)
  const photos: Record<string, string> = {}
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
      const size = variant === 'large' ? 1.22 : 1
      const y = view.y * size
      cam.position.set(0, y + (kind === 'manta' ? 5 : 2.1), kind === 'manta' ? 3.5 : 5)
      cam.lookAt(0, y, 0)
      cam.zoom = view.zoom / size
      cam.updateProjectionMatrix()
      root.rotation.y = view.yaw
      stage.add(root)
      renderer.render(stage, cam)
      photos[variant === 'large' ? kind + '-large' : kind] = renderer.domElement.toDataURL()
      stage.remove(root)
    }
  }
  return photos
}

export function project(p: Point, y: number, camera: T.Camera) {
  const pos = new T.Vector3(p.x, y, p.z).project(camera)
  return { x: ((pos.x + 1) * innerWidth) / 2, y: ((1 - pos.y) * innerHeight) / 2 }
}

const hitColors = { coral: 0xffeb98, anemone: 0xff89f2, spore: 0xa5ff66 }
const sphere = new T.SphereGeometry(1, 10, 8)
const circle = new T.RingGeometry(0.968, 1, 64).rotateX(-Math.PI / 2)

function tracer(s: Shot, game: Game) {
  const root = new T.Group()
  const material = new T.MeshBasicMaterial({
    color: hitColors[s.kind],
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const start = new T.Vector3(
    s.from.x,
    game.towers.some((p) => p.x === s.from.x && p.z === s.from.z) ? 1.49 : 0.68,
    s.from.z,
  )
  const end = new T.Vector3(s.to.x, 0.67, s.to.z)
  const pulse = new T.Mesh(circle, material)
  const flash = new T.Mesh(sphere, material)
  root.add(pulse, flash)
  pulse.position.copy(end)
  pulse.position.y = 0.16
  flash.position.copy(end)
  let beam: T.TubeGeometry | undefined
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
    root.add(new T.Mesh(beam, material))
  }

  return {
    root,
    update(age: number) {
      const t = age / s.duration
      if (s.kind === 'spore') {
        flash.position.lerpVectors(start, end, t)
        flash.position.y += Math.sin(Math.PI * t) * 0.89
        flash.scale.setScalar(0.17)
        pulse.scale.setScalar(Math.max(0, t - 0.72) * (3.8 / 0.28))
      } else {
        flash.scale.setScalar(0.28 - t * 0.18)
        pulse.scale.setScalar(0.15 + t * 0.61)
        material.opacity = 1 - t * t
      }
    },
    dispose() {
      beam?.dispose()
      material.dispose()
    },
  }
}

function healthBar(className: string) {
  const bar = document.createElement('div')
  bar.className = className
  bar.innerHTML = '<i></i>'
  document.querySelector('#bars')!.append(bar)
  return bar
}

function swimmer(enemy: Enemy) {
  const actor = createEnemy(enemy.kind, enemy.variant)
  const shade = shadow(1.52, 1.52)
  shade.position.y = 0.12
  const bar = healthBar(enemy.variant === 'large' ? 'hp large' : 'hp')
  actor.root.add(shade)
  return { ...actor, bar, shade, lastTime: 0 }
}

export function cast(scene: T.Object3D, camera: T.Camera) {
  const bursts = pearlBursts(scene)
  const plants = new Map<number, Living & { key: string; born: number; bar: HTMLElement }>()
  const enemies = new Map<number, ReturnType<typeof swimmer>>()
  const shots = new Map<number, ReturnType<typeof tracer>>()
  const range = new T.Group()
  const fill = new T.Mesh(
    new T.CircleGeometry(1, 80).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      color: 0x48eadc,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    }),
  )
  const rim = new T.Mesh(
    new T.RingGeometry(0.993, 1, 80).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0x81fffb, transparent: true, opacity: 0.84, depthWrite: false }),
  )
  range.add(fill, rim)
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
  baseShadow.position.y = 0.04
  return (game: Game, time: number, selected: number, kind?: Kind, point?: Point) => {
    const tower = game.towers.find((t) => t.id === selected)
    const preview = tower?.kind ?? kind
    const location = tower ?? point
    const exposed = !!location && onRoute(location, game.map)
    range.visible = footprint.visible = !!location && !!preview
    for (const ghost of previews.values()) {
      ghost.root.visible = false
    }
    markers.visible = false
    let count = 0
    if (location && preview) {
      const invalid = !!kind && game.placementError(location, kind)
      rim.material.color.set(invalid ? 0xff5634 : 0xa3f9ed)
      footprint.material.color.set(exposed && !invalid ? 0xff9e45 : rim.material.color)
      fill.material.color.set(invalid ? 0xff4530 : 0x51dbd2)
      range.scale.setScalar(game.range(preview, tower?.level ?? 1))
      range.position.set(location.x, 0.078, location.z)
      footprint.position.copy(range.position)
      if (!invalid) {
        const radius = range.scale.x
        for (const p of samples) {
          if ((p.x - location.x) ** 2 + (p.z - location.z) ** 2 <= radius ** 2) {
            covered.setXYZ(count++, p.x, 0.12, p.z)
          }
        }
        markers.geometry.setDrawRange(0, count)
        covered.needsUpdate = true
        markers.visible = count > 0
      }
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
    for (const [id, plant] of plants) {
      const found = game.towers.find((t) => t.id === id)
      if (!found || found.kind + found.level !== plant.key) {
        scene.remove(plant.root)
        plant.bar.remove()
        plants.delete(id)
      }
    }
    for (const t of game.towers) {
      let actor = plants.get(t.id)
      if (!actor) {
        actor = {
          ...createTower(t.kind, t.level),
          key: t.kind + t.level,
          born: time,
          bar: healthBar('hp tower'),
        }
        actor.root.position.set(t.x, 0, t.z)
        actor.root.add(baseShadow.clone())
        scene.add(actor.root)
        plants.set(t.id, actor)
      }
      const f = Math.min(1, (time - actor.born) * 2.8)
      actor.root.scale.setScalar(0.06 + 0.94 * (1 - (1 - f) ** 3) + Math.sin(f * Math.PI) * 0.13)
      actor.animate(time)
      actor.bar.hidden = t.hp === t.maxHp
      if (!actor.bar.hidden) {
        const base = project(t, 0, camera)
        actor.bar.style.transform = `translate(${Math.round(base.x)}px,${Math.round(base.y + 10)}px)`
        actor.bar.classList.toggle('critical', t.hp <= t.maxHp * 0.3)
        actor.bar.classList.toggle('disabled', game.disabled(t))
        actor.bar.firstElementChild!.setAttribute('style', 'width:' + (100 * t.hp) / t.maxHp + '%')
      }
    }

    for (const [id, actor] of enemies) {
      if (!game.enemies.some((e) => e.id === id)) {
        if (
          game.phase === 'wave' &&
          Math.hypot(actor.root.position.x - game.map.seed.x, actor.root.position.z - game.map.seed.z) > 1
        ) {
          bursts.emit(actor.root.position, time)
        }
        scene.remove(actor.root)
        actor.shade.material.dispose()
        actor.bar.remove()
        enemies.delete(id)
      }
    }
    bursts.animate(time)
    for (const e of game.enemies) {
      let actor = enemies.get(e.id)
      if (!actor) {
        actor = swimmer(e)
        scene.add(actor.root)
        enemies.set(e.id, actor)
      }
      let rise = 0
      for (const tower of game.towers) {
        const d = Math.hypot(tower.x - e.x, tower.z - e.z)
        rise = Math.max(rise, 1.8 * (1 - T.MathUtils.smoothstep(d, 0.5, 2.1)))
      }
      // Ease back down if the plant below this swimmer was just destroyed.
      rise = Math.max(rise, actor.root.position.y - (time - actor.lastTime) * 6)
      actor.lastTime = time
      actor.root.position.set(e.x, rise, e.z)
      actor.shade.position.y = 0.09 - rise
      actor.root.rotation.y = e.heading
      actor.animate(time, e.surge > surgeDuration)
      const height = views[e.kind].bar * (e.variant === 'large' ? 1.22 : 1)
      const screen = project(e, rise + height, camera)
      actor.bar.style.transform =
        'translate(' + Math.round(screen.x - 15) + 'px,' + Math.round(screen.y - 5) + 'px)'
      actor.bar.classList.toggle('slow', e.slow > 0)
      actor.bar.classList.toggle('boosted', speedBoosted(e))
      actor.bar.firstElementChild!.setAttribute('style', 'width:' + (100 * e.hp) / e.maxHp + '%')
    }
    for (const [id, shot] of shots) {
      if (!game.shots.some((s) => s.id === id)) {
        scene.remove(shot.root)
        shot.dispose()
        shots.delete(id)
      }
    }
    for (const s of game.shots) {
      let shot = shots.get(s.id)
      if (!shot) {
        shot = tracer(s, game)
        shots.set(s.id, shot)
        scene.add(shot.root)
      }
      shot.update(s.age)
    }
    return { covers: count > 0, exposed }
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
        const r = (0.35 + j * 0.045) * Math.sqrt(f)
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
