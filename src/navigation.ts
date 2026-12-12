import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { level, seed, reefs, type Point } from './layout.ts'
import {
  cameraBounds,
  chartFrame,
  framedOverview,
  openingPose,
  overheadTilt,
  overviewPose,
} from './cameraBounds.ts'
import type { Game } from './game.ts'

export function navigation(canvas: HTMLCanvasElement, camera: T.PerspectiveCamera) {
  const controls = new OrbitControls(camera, canvas)
  controls.mouseButtons.LEFT = T.MOUSE.PAN
  controls.mouseButtons.RIGHT = T.MOUSE.ROTATE
  controls.touches.ONE = T.TOUCH.PAN
  controls.touches.TWO = T.TOUCH.DOLLY_ROTATE
  controls.screenSpacePanning = false
  controls.zoomToCursor = true
  controls.maxPolarAngle = 1.08
  controls.minPolarAngle = overheadTilt
  controls.minDistance = 7
  controls.zoomSpeed = 1.35
  controls.rotateSpeed = 0.5
  const ray = new T.Raycaster()
  const floor = new T.Plane(new T.Vector3(0, 1, 0), 0)
  const map = document.querySelector<HTMLCanvasElement>('#map')!
  const pins = document.querySelectorAll<HTMLElement>('.gate-pin')
  const { drawChart, pointAt, halfX, halfZ, gateRadius } = chart(map)
  function unproject(x: number, y: number): Point {
    ray.setFromCamera(new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight), camera)
    const v = ray.ray.intersectPlane(floor, new T.Vector3())!
    return { x: v.x, z: v.z }
  }
  let overview: ReturnType<typeof framedOverview> | undefined
  function center(p: Point) {
    const tilt = controls.getPolarAngle()
    const yaw = controls.getAzimuthalAngle()
    const limits = cameraBounds(camera.aspect, camera.fov, tilt, yaw)
    const distance = controls.getDistance()
    // Only the explicit whole-reef view may letterbox.
    if (
      overview &&
      (Math.abs(tilt - overheadTilt) > 1e-5 ||
        Math.abs(yaw - overview.yaw) > 1e-5 ||
        distance < overview.distance - 1e-5)
    ) {
      overview = undefined
    }
    controls.maxDistance = overview ? distance : Math.max(controls.minDistance, limits.maxDistance)
    const d = Math.min(distance, controls.maxDistance)
    const target = overview?.target ?? limits.constrain(p, d)
    camera.position.sub(controls.target).setLength(d)
    controls.target.set(target.x, 0, target.z)
    camera.position.add(controls.target)
    camera.updateMatrixWorld()
  }
  function move(dx: number, dz: number) {
    const a = controls.getAzimuthalAngle()
    center({
      x: controls.target.x + dx * Math.cos(a) + dz * Math.sin(a),
      z: controls.target.z + dz * Math.cos(a) - dx * Math.sin(a),
    })
  }
  function zoom(factor: number) {
    const d = T.MathUtils.clamp(controls.getDistance() * factor, controls.minDistance, controls.maxDistance)
    camera.position.sub(controls.target).setLength(d).add(controls.target)
    controls.update()
    center(controls.target)
  }
  function frame(p: Point, distance: number, tilt: number, yaw = 0) {
    controls.maxDistance = Infinity
    controls.target.set(p.x, 0, p.z)
    camera.position.setFromSphericalCoords(distance, tilt, yaw).add(controls.target)
    controls.update()
    center(controls.target)
  }
  function reset(all = false) {
    if (all) {
      // Measure only on fit and resize. On phones the chart sits above the deck.
      const rect = (s: string) => document.querySelector(s)!.getBoundingClientRect()
      const top = Math.min(0.3, (rect('.wave').bottom + 6) / innerHeight)
      let edge = rect('#deck').top
      if (camera.aspect < 1 && rect('#chart').top > innerHeight * 0.4) {
        edge = Math.min(edge, rect('.gates, #map').top, rect('#transport').top)
      }
      const bottom = Math.min(0.47, (innerHeight - edge + 6) / innerHeight)
      overview = framedOverview(camera.aspect, camera.fov, top, bottom)
      camera.far = overview.distance + 160
      camera.updateProjectionMatrix()
      frame(overview.target, overview.distance, overheadTilt, overview.yaw)
    } else {
      overview = undefined
      const { target, distance, tilt } = openingPose(camera.aspect)
      frame(target, distance, tilt)
    }
  }
  function locate(p: Point) {
    overview = undefined
    // The gates and seed can sit near the rim, outside a wide oblique view.
    frame(p, Math.min(controls.getDistance(), 17, 22 / camera.aspect), 0.56)
  }
  function locateEntry(index: number) {
    const gate = level.entries[index]
    if (gate) {
      locate(gate)
    }
  }
  function locateSeed() {
    locate(seed)
  }
  function resize() {
    camera.aspect = innerWidth / innerHeight
    camera.far = overviewPose(camera.aspect, camera.fov).distance + 160
    camera.updateProjectionMatrix()
    if (overview) {
      reset(true)
    } else {
      center(controls.target)
    }
  }
  function seek(e: PointerEvent) {
    const r = map.getBoundingClientRect()
    const p = pointAt(
      (e.clientX - r.left - map.clientLeft) / map.clientWidth,
      (e.clientY - r.top - map.clientTop) / map.clientHeight,
    )
    if (e.type === 'pointerdown') {
      if (Math.abs(p.x) > halfX || Math.abs(p.z) > halfZ) {
        return
      }
      const gate = level.entries.findIndex((g) => Math.hypot(g.x - p.x, g.z - p.z) <= gateRadius)
      if (gate >= 0) {
        locateEntry(gate)
        return
      }
    }
    if (overview) {
      overview = undefined
      const { distance, tilt } = openingPose(camera.aspect)
      frame(p, distance, tilt)
    } else {
      center(p)
    }
  }
  map.addEventListener('pointerdown', (e) => {
    map.setPointerCapture(e.pointerId)
    seek(e)
  })
  map.addEventListener('pointermove', (e) => {
    if (map.hasPointerCapture(e.pointerId)) {
      seek(e)
    }
  })
  map.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      zoom(Math.exp(e.deltaY * 0.0015))
    },
    { passive: false },
  )
  resize()
  reset()

  const keys = new Set<string>()
  window.addEventListener('keydown', (e) => {
    if (!e.ctrlKey && !e.metaKey && !e.altKey && !document.querySelector('dialog[open]')) {
      keys.add(e.key.toLowerCase())
    }
  })
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()))
  window.addEventListener('blur', () => keys.clear())
  const pressed = (key: string, alt: string) => Number(keys.has(key) || keys.has(alt))
  const lastCamera = new T.Matrix4()
  let lastCount = -1
  let lastDraw = 0
  function update(dt: number, game: Game) {
    controls.update()
    if (!document.querySelector('dialog[open]') && keys.size) {
      const step = controls.getDistance() * 0.63 * dt
      move(
        (pressed('d', 'arrowright') - pressed('a', 'arrowleft')) * step,
        (pressed('s', 'arrowdown') - pressed('w', 'arrowup')) * step,
      )
    }
    center(controls.target)
    const now = performance.now()
    const view = new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    const moved = !lastCamera.equals(view)
    if (moved) {
      // Looking straight down hides the portals behind their stone arches.
      pins.forEach((pin, index) => {
        pin.hidden = !overview
        if (overview) {
          const gate = level.entries[index]
          const point = new T.Vector3(gate.x, 0, gate.z).applyMatrix4(view)
          pin.style.left = `${(1 + point.x) * 50}%`
          pin.style.top = `${(1 - point.y) * 50}%`
        }
      })
    }
    if (
      moved ||
      game.towers.length !== lastCount ||
      now - lastDraw > (game.enemies.length ? 50 : 400)
    ) {
      const w = innerWidth,
        h = innerHeight
      drawChart(game, [unproject(0, 0), unproject(w, 0), unproject(w, h), unproject(0, h)])
      lastCamera.copy(view)
      lastCount = game.towers.length
      lastDraw = now
    }
    return controls.getDistance()
  }
  return { update, reset, resize, zoom, locateSeed, locateEntry, move, unproject }
}

function chart(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  const base = document.createElement('canvas')
  base.width = canvas.width = 560
  base.height = canvas.height = 340
  const bg = base.getContext('2d')!
  const frame = chartFrame(canvas.width, canvas.height)
  const { halfX, halfZ, scale } = frame
  const unit = 10 / scale
  const numbered = level.entries.length > 1
  const gateRadius = (numbered ? 2.3 : 1.16) * unit
  bg.fillStyle = '#04131c'
  bg.fillRect(0, 0, base.width, base.height)
  bg.translate(base.width / 2, base.height / 2)
  bg.scale(scale, scale)
  bg.beginPath()
  bg.rect(-halfX, -halfZ, 2 * halfX, 2 * halfZ)
  bg.clip()
  const gradient = bg.createLinearGradient(0, -halfZ, 0, halfZ)
  gradient.addColorStop(0, '#092335')
  gradient.addColorStop(0.6, '#164651')
  gradient.addColorStop(1, '#092531')
  bg.fillStyle = gradient
  bg.fillRect(-halfX, -halfZ, 2 * halfX, 2 * halfZ)

  function line(c: CanvasRenderingContext2D, pts: Point[]) {
    c.beginPath()
    for (const p of pts) {
      c.lineTo(p.x, p.z)
    }
  }
  function dot(c: CanvasRenderingContext2D, p: Point, r: number, color: string) {
    c.fillStyle = color
    c.beginPath()
    c.arc(p.x, p.z, r, 0, Math.PI * 2)
    c.fill()
  }

  for (const r of reefs) {
    for (let i = 3; i >= 0; i--) {
      bg.beginPath()
      for (let j = 0; j < 45; j++) {
        const a = (j * Math.PI * 2) / 44
        const size =
          (r.radius + 0.44 * i) * (1 + 0.13 * Math.sin(4 * a + r.x) + 0.1 * Math.cos(7 * a + r.z))
        bg.lineTo(r.x + size * Math.cos(a), r.z + size * Math.sin(a))
      }
      bg.fillStyle = i === 0 ? '#061722' : '#051c2438'
      bg.fill()
      bg.lineWidth = 0.09
      bg.strokeStyle = '#73bdc552'
      bg.stroke()
    }
  }
  bg.strokeStyle = '#c0eaff29'
  bg.lineWidth = 0.075 * unit
  const span = Math.max(halfX, halfZ)
  for (let i = -Math.floor(span / 7) * 7; i <= span; i += 7) {
    bg.beginPath()
    bg.moveTo(i, -halfZ)
    bg.lineTo(i, halfZ)
    bg.moveTo(-halfX, i)
    bg.lineTo(halfX, i)
    bg.stroke()
  }
  bg.lineWidth = 0.55 * unit
  bg.strokeStyle = '#82d5d5'
  bg.lineCap = 'round'
  for (const lane of level.lanes) {
    line(bg, lane)
    bg.stroke()
  }
  dot(bg, seed, 1.55 * unit, '#ff892154')
  dot(bg, seed, 0.98 * unit, '#ffae4e')
  dot(bg, seed, 0.48 * unit, '#fff8c9')

  ctx.font = `bold ${3.1 * unit}px sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  function drawChart(game: Game, corners: Point[]) {
    ctx.drawImage(base, 0, 0)
    ctx.save()
    ctx.translate(canvas.width / 2, canvas.height / 2)
    ctx.scale(scale, scale)
    ctx.beginPath()
    ctx.rect(-halfX, -halfZ, 2 * halfX, 2 * halfZ)
    ctx.clip()
    line(ctx, corners)
    ctx.closePath()
    ctx.fillStyle = 'rgba(160,233,251,.13)'
    ctx.fill()
    ctx.lineWidth = 0.29 * unit
    ctx.strokeStyle = '#e0f4f6'
    ctx.stroke()
    for (const t of game.towers) {
      dot(ctx, t, 0.95 * unit, '#011118')
      dot(ctx, t, 0.68 * unit, '#8cffbe')
    }
    for (const e of game.enemies) {
      dot(ctx, e, 0.57 * unit, '#ff613f')
    }
    level.entries.forEach((gate, index) => {
      dot(ctx, gate, gateRadius, '#032337')
      dot(ctx, gate, gateRadius - 0.36 * unit, '#93f4ff')
      if (numbered) {
        ctx.fillStyle = '#032337'
        ctx.fillText(String(index + 1), gate.x, gate.z + 0.15 * unit)
      }
    })
    ctx.restore()
  }
  return { drawChart, gateRadius, ...frame }
}
