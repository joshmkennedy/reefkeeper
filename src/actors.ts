import * as T from 'three'
import { createEnemy, createTower, type Living } from './creatures.ts'
import type { Game, Kind, Shot, EnemyKind } from './game.ts'
import { seed, route, type Point } from './layout.ts'
import { shadow } from './world.ts'

export function portraits(renderer: T.WebGLRenderer) {
  const stage = new T.Scene()
  const key = new T.DirectionalLight(0xfff4de, 2.5)
  key.position.set(-3, 5, 2)
  stage.add(new T.HemisphereLight(0xe5faff, 0x766797, 1.8), key)
  const cam = new T.OrthographicCamera(-1.08, 1.08, 1.08, -1.08, 0.1, 20)
  renderer.setSize(192, 192, false)
  renderer.setClearColor(0, 0)
  const photos: Record<string, string> = {}
  for (const kind of ['coral', 'anemone', 'spore', 'dart', 'crab', 'jelly'] as const) {
    const plant = kind === 'coral' || kind === 'anemone' || kind === 'spore'
    const { root } = plant ? createTower(kind, 1) : createEnemy(kind)
    root.rotation.y = plant ? 0.3 : 1.03
    stage.add(root)
    const y = plant ? 0.91 : kind === 'jelly' ? 0.9 : kind === 'crab' ? 0.37 : 0.59
    cam.position.set(0, 2.1 + y, 5)
    cam.lookAt(0, y, 0)
    cam.zoom = plant ? 0.97 : 1.33
    cam.updateProjectionMatrix()
    renderer.render(stage, cam)
    photos[kind] = renderer.domElement.toDataURL()
    stage.remove(root)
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

function swimmer(kind: EnemyKind) {
  const actor = createEnemy(kind)
  const shade = shadow(1.52, 1.52)
  shade.position.y = 0.12
  const bar = document.createElement('div')
  bar.className = 'hp'
  bar.innerHTML = '<i></i>'
  document.querySelector('#bars')!.append(bar)
  actor.root.add(shade)
  return { ...actor, bar, shade }
}

export function cast(scene: T.Object3D, camera: T.Camera) {
  const bursts = pearlBursts(scene)
  const plants = new Map<number, Living & { key: string; born: number }>()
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

  // Sample the lane separately so players can compare coverage around bends.
  const covered = new T.BufferAttribute(new Float32Array(route.length * 3), 3)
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

  const footprint = new T.Mesh(circle, rim.material)
  scene.add(footprint)
  const previews = new Map<Kind, Living>()
  const baseShadow = shadow(2.7, 2.3)
  baseShadow.position.y = 0.04
  return (game: Game, time: number, selected: number, kind?: Kind, point?: Point) => {
    const tower = game.towers.find((t) => t.id === selected)
    const preview = tower?.kind ?? kind
    const location = tower ?? point
    range.visible = footprint.visible = !!location && !!preview
    for (const ghost of previews.values()) {
      ghost.root.visible = false
    }
    markers.visible = false
    let count = 0
    if (location && preview) {
      const invalid = !!kind && game.placementError(location, kind)
      rim.material.color.set(invalid ? 0xff5634 : 0xa3f9ed)
      fill.material.color.set(invalid ? 0xff4530 : 0x51dbd2)
      range.scale.setScalar(game.range(preview, tower?.level ?? 1))
      range.position.set(location.x, 0.078, location.z)
      footprint.position.copy(range.position)
      if (!invalid) {
        const radius = range.scale.x
        for (let i = 0; i < route.length; i += 4) {
          const p = route[i]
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
        plants.delete(id)
      }
    }
    for (const t of game.towers) {
      let actor = plants.get(t.id)
      if (!actor) {
        actor = { ...createTower(t.kind, t.level), key: t.kind + t.level, born: time }
        actor.root.position.set(t.x, 0, t.z)
        actor.root.add(baseShadow.clone())
        scene.add(actor.root)
        plants.set(t.id, actor)
      }
      const f = Math.min(1, (time - actor.born) * 2.8)
      actor.root.scale.setScalar(0.06 + 0.94 * (1 - (1 - f) ** 3) + Math.sin(f * Math.PI) * 0.13)
      actor.animate(time)
    }

    for (const [id, actor] of enemies) {
      if (!game.enemies.some((e) => e.id === id)) {
        if (
          game.phase === 'wave' &&
          Math.hypot(actor.root.position.x - seed.x, actor.root.position.z - seed.z) > 1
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
        actor = swimmer(e.kind)
        scene.add(actor.root)
        enemies.set(e.id, actor)
      }
      let rise = 0
      for (const tower of game.towers) {
        const d = Math.hypot(tower.x - e.x, tower.z - e.z)
        rise = Math.max(rise, 1.8 * (1 - T.MathUtils.smoothstep(d, 0.5, 2.1)))
      }
      actor.root.position.set(e.x, rise, e.z)
      actor.shade.position.y = 0.09 - rise
      actor.root.rotation.y = e.heading
      actor.animate(time)
      const screen = project(e, rise + { crab: 0.94, dart: 1.22, jelly: 1.87 }[e.kind], camera)
      actor.bar.style.transform =
        'translate(' + Math.round(screen.x - 15) + 'px,' + Math.round(screen.y - 5) + 'px)'
      actor.bar.classList.toggle('slow', e.slow > 0)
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
    return count > 0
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
