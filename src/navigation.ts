import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { entry, seed, reefs, route, type Point } from './layout.ts'
import { cameraBounds, overheadTilt, overviewPose } from './cameraBounds.ts'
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
  const drawChart = chart(map)
  function unproject(x: number, y: number): Point {
    ray.setFromCamera(new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight), camera)
    const v = ray.ray.intersectPlane(floor, new T.Vector3())!
    return { x: v.x, z: v.z }
  }
  let overview = false
  function center(p: Point) {
    const tilt = controls.getPolarAngle()
    const yaw = controls.getAzimuthalAngle()
    const limits = cameraBounds(camera.aspect, camera.fov, tilt, yaw)
    const distance = controls.getDistance()
    // Only the explicit whole-reef view may letterbox. Keep it centered.
    if (overview) {
      const pose = overviewPose(camera.aspect, camera.fov)
      overview =
        Math.abs(tilt - overheadTilt) < 1e-5 &&
        Math.abs(yaw - pose.yaw) < 1e-5 &&
        distance >= pose.distance - 1e-5
    }
    controls.maxDistance = overview ? distance : Math.max(controls.minDistance, limits.maxDistance)
    const d = Math.min(distance, controls.maxDistance)
    const target = overview ? { x: 0, z: 0 } : limits.constrain(p, d)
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
    overview = all
    if (all) {
      const pose = overviewPose(camera.aspect, camera.fov)
      frame({ x: 0, z: 0 }, pose.distance, overheadTilt, pose.yaw)
    } else {
      frame({ x: -12.7, z: 0.35 }, T.MathUtils.clamp(37 / camera.aspect, 23.5, 36), 0.72)
    }
  }
  function locateSeed() {
    overview = false
    // The seed sits near the rim, so a wide oblique view can clip it even at the pan limit.
    frame(seed, Math.min(controls.getDistance(), 17, 22 / camera.aspect), 0.56)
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
    center({
      x: ((e.clientX - r.left) / r.width - 0.5) * 56,
      z: ((e.clientY - r.top) / r.height - 0.5) * 34,
    })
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
    if (
      !lastCamera.equals(view) ||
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
  return { update, reset, resize, zoom, locateSeed, move, unproject }
}

function chart(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  const base = document.createElement('canvas')
  base.width = canvas.width = 560
  base.height = canvas.height = 340
  const bg = base.getContext('2d')!
  bg.translate(280, 170)
  bg.scale(10, 10)
  const gradient = bg.createLinearGradient(0, -17, 0, 17)
  gradient.addColorStop(0, '#092335')
  gradient.addColorStop(0.6, '#164651')
  gradient.addColorStop(1, '#092531')
  bg.fillStyle = gradient
  bg.fillRect(-28, -17, 56, 34)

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
  bg.lineWidth = 0.075
  for (let i = -28; i <= 28; i += 7) {
    bg.beginPath()
    bg.moveTo(i, -17)
    bg.lineTo(i, 17)
    bg.moveTo(-28, i)
    bg.lineTo(28, i)
    bg.stroke()
  }
  line(bg, route)
  bg.lineWidth = 0.55
  bg.strokeStyle = '#82d5d5'
  bg.stroke()
  dot(bg, entry, 1.16, '#032337')
  dot(bg, entry, 0.8, '#93f4ff')
  dot(bg, seed, 1.55, '#ff892154')
  dot(bg, seed, 0.98, '#ffae4e')
  dot(bg, seed, 0.48, '#fff8c9')
  ctx.translate(280, 170)
  ctx.scale(10, 10)
  return (game: Game, corners: Point[]) => {
    ctx.drawImage(base, -28, -17, 56, 34)
    line(ctx, corners)
    ctx.closePath()
    ctx.fillStyle = 'rgba(160,233,251,.13)'
    ctx.fill()
    ctx.lineWidth = 0.29
    ctx.strokeStyle = '#e0f4f6'
    ctx.stroke()
    for (const t of game.towers) {
      dot(ctx, t, 0.95, '#011118')
      dot(ctx, t, 0.68, '#8cffbe')
    }
    for (const e of game.enemies) {
      dot(ctx, e, 0.57, '#ff613f')
    }
  }
}
