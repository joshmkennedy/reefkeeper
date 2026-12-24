import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { chartImage, currentReef as defaultReef, sceneryBounds, type Reef, type Point } from './layout.ts'
import {
  cameraBounds,
  chartFrame,
  closestDistance,
  framedOverview,
  hazeRange,
  hazeStrength,
  openingPose,
  overheadTilt,
  overviewPose,
  reefIntro,
} from './cameraBounds.ts'
import type { Game } from './game.ts'

export function navigation(
  canvas: HTMLCanvasElement,
  camera: T.PerspectiveCamera,
  currentReef = defaultReef,
  onInteract?: () => void,
) {
  const { seed } = currentReef
  const events = new AbortController()
  const { signal } = events
  const controls = new OrbitControls(camera, canvas)
  controls.mouseButtons.LEFT = T.MOUSE.PAN
  controls.mouseButtons.RIGHT = T.MOUSE.ROTATE
  controls.touches.ONE = T.TOUCH.PAN
  controls.touches.TWO = T.TOUCH.DOLLY_ROTATE
  controls.screenSpacePanning = false
  controls.zoomToCursor = true
  controls.maxPolarAngle = 1.08
  controls.minPolarAngle = overheadTilt
  controls.minDistance = closestDistance
  controls.zoomSpeed = 1.35
  controls.rotateSpeed = 0.5
  const ray = new T.Raycaster()
  const pointer = new T.Vector2()
  const hit = new T.Vector3()
  const floor = new T.Plane(new T.Vector3(0, 1, 0), 0)
  const map = document.querySelector<HTMLCanvasElement>('#map')!
  const chartToggle = document.querySelector<HTMLButtonElement>('[data-chart]')!
  const compact = window.matchMedia?.('(max-width: 974px), (max-height: 500px)')
  const pins = document.querySelectorAll<HTMLElement>('.gate-pin')
  const overlay = document.querySelector<HTMLElement>('#overview')!
  const objective = overlay.querySelector('img')!
  const currents = overlay.querySelector('path')!
  const focusRoute = overlay.querySelector<SVGPathElement>('.focus-route')!
  let lastGate: number | undefined
  const { drawChart, pointAt, halfX, halfZ, gateRadius } = chart(map, currentReef)
  const edge = sceneryBounds(currentReef.bounds)

  function unproject(x: number, y: number, point: Point = { x: 0, z: 0 }): Point | undefined {
    if (!innerWidth || !innerHeight) {
      return
    }

    pointer.set((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight)
    ray.setFromCamera(pointer, camera)
    if (!ray.ray.intersectPlane(floor, hit) || !Number.isFinite(hit.x) || !Number.isFinite(hit.z)) {
      return
    }

    point.x = hit.x
    point.z = hit.z
    return point
  }

  let overview: ReturnType<typeof framedOverview> | undefined
  let intro: ReturnType<typeof reefIntro> | undefined
  let elapsed = 0
  const wavePanel = document.querySelector<HTMLElement>('#hud .wave')!
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')

  // Hand off at the current position, before a drag or card pick unprojects
  // the pointer. Merely moving the cursor across the reef keeps the tour going.
  function interrupt(event?: Event) {
    // Choosing a phone orientation is not a gesture on the reef.
    if (intro?.guided && event && document.querySelector('#rotate[open]')) {
      return
    }
    if (intro) {
      intro = undefined
      wavePanel.classList.remove('touring')
    }
  }
  window.addEventListener('pointerdown', interrupt, { capture: true, signal })
  window.addEventListener('click', interrupt, { capture: true, signal })
  window.addEventListener('keydown', interrupt, { capture: true, signal })
  window.addEventListener('wheel', interrupt, { capture: true, passive: true, signal })
  let ready = false
  let syncing = false
  function interact() {
    if (ready) {
      onInteract?.()
    }
  }
  function syncControls() {
    syncing = true
    try {
      controls.update()
    } finally {
      syncing = false
    }
  }
  const onControlStart = () => interact()
  const onControlChange = () => {
    if (!syncing) {
      // A drag and a trailing wheel event can land in the same frame.
      // Record the pan before zoom-to-cursor moves the target again.
      if (controls.target.distanceToSquared(boundedTarget) > 1e-12 && Math.abs(distanceDelta()) < 1e-5) {
        markPan()
      }
      interact()
    }
  }
  controls.addEventListener('start', onControlStart)
  controls.addEventListener('change', onControlChange)

  // Read the current controls only when framing a wide view. The forecast
  // may have one, two or three rows, and the inspector replaces the deck.
  function insets(padding: number) {
    const rect = (s: string) => document.querySelector(s)!.getBoundingClientRect()
    const back = rect('#back')
    const waveBottom = Math.max(rect('.wave').bottom, rect('[data-action="start"]').bottom)
    const top = back.height ? 0 : Math.min(0.34, (waveBottom + padding) / innerHeight)
    let floor = back.height ? back.top : rect('#deck').top
    const hint = document.querySelector('#hud:is([data-guide=card], [data-guide=plant]) .tutorial')?.getBoundingClientRect()
    if (!back.height && hint?.height) {
      floor = Math.min(floor, hint.top)
    }
    if (!back.height && camera.aspect < 1 && rect('#chart').top > innerHeight * 0.4) {
      floor = Math.min(floor, rect('.gates, #map').top, rect('[data-action="collection"]').top || innerHeight)
    }
    const bottom = Math.min(0.47, (innerHeight - floor + padding) / innerHeight)
    return { top, bottom }
  }

  // OrbitControls handles input immediately. With damping and auto-rotate
  // both off, idle frames need no extra orbit integration or bounds pass.
  const boundedPosition = new T.Vector3()
  const boundedTarget = new T.Vector3()
  let pullbackMode: 'free' | 'seed' | 'panned' = 'free'
  let openingDistance = openingPose(camera.aspect, camera.fov, currentReef).distance
  let haze = hazeRange(openingDistance)
  let hudSpace: ReturnType<typeof insets> | undefined

  function distanceDelta() {
    return controls.getDistance() - boundedPosition.distanceTo(boundedTarget)
  }

  // A wide pan overrides seed framing until the player zooms back
  // inside the range where the camera starts easing toward the seed.
  const easeFraction = 0.65
  function markPan() {
    if (!overview && controls.getDistance() > controls.maxDistance * easeFraction) {
      pullbackMode = 'panned'
    }
  }
  function center(p: Point, pullingBack = false) {
    const tilt = controls.getPolarAngle()
    const yaw = controls.getAzimuthalAngle()
    const limits = cameraBounds(camera.aspect, camera.fov, tilt, yaw, edge)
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
    let d = Math.min(distance, controls.maxDistance)
    // Use the same zoom limit on the way back in, even where the HUD
    // constrains the seed view before the camera reaches the map edge.
    const northUp = !overview && Math.abs(yaw) < 1e-5
    if (northUp && pullingBack) {
      hudSpace ??= insets(Math.min(54, innerHeight * 0.055))
    }
    const wide = northUp && hudSpace ? limits.seedView(seed, hudSpace.top, hudSpace.bottom) : undefined

    if (pullingBack && wide) {
      d = pullbackMode === 'seed' ? wide.distance : Math.min(d, wide.distance)
    }
    if (wide && d <= wide.distance) {
      controls.maxDistance = wide.distance
    }

    const target = overview?.target ?? limits.constrain(p, d)
    const easeStart = controls.maxDistance * easeFraction
    if (pullingBack && wide && pullbackMode !== 'panned') {
      const weight = T.MathUtils.smoothstep(d, easeStart, wide.distance)
      target.x = T.MathUtils.lerp(target.x, wide.target.x, weight)
      target.z = T.MathUtils.lerp(target.z, wide.target.z, weight)
      pullbackMode = d >= wide.distance - 1e-5 ? 'seed' : 'free'
    } else if (pullbackMode !== 'panned' || d <= easeStart) {
      pullbackMode = 'free'
    }

    const pullback = Math.min(haze.far, wide?.distance ?? limits.maxDistance)
    haze.strength = hazeStrength(d, openingDistance, pullback)
    camera.position.sub(controls.target).setLength(d)
    controls.target.set(target.x, 0, target.z)
    camera.position.add(controls.target)
    camera.updateMatrixWorld()
    boundedPosition.copy(camera.position)
    boundedTarget.copy(controls.target)
  }
  function move(dx: number, dz: number) {
    if (!dx && !dz) {
      return
    }
    interrupt()
    const a = controls.getAzimuthalAngle()
    markPan()
    center({
      x: controls.target.x + dx * Math.cos(a) + dz * Math.sin(a),
      z: controls.target.z + dz * Math.cos(a) - dx * Math.sin(a),
    })
    interact()
  }
  function zoom(factor: number) {
    interrupt()
    const d = T.MathUtils.clamp(controls.getDistance() * factor, controls.minDistance, controls.maxDistance)
    camera.position.sub(controls.target).setLength(d).add(controls.target)
    syncControls()
    center(controls.target, factor > 1)
    interact()
  }
  function frame(p: Point, distance: number, tilt: number, yaw = 0) {
    pullbackMode = 'free'
    controls.maxDistance = Infinity
    controls.target.set(p.x, 0, p.z)
    camera.position.setFromSphericalCoords(distance, tilt, yaw).add(controls.target)
    syncControls()
    center(controls.target)
  }
  function reset(all = false, interactive = true) {
    interrupt()
    if (all) {
      if (!innerWidth || !innerHeight) {
        return
      }
      const { top, bottom } = insets(20)
      overview = framedOverview(camera.aspect, camera.fov, top, bottom, currentReef)
      camera.far = overview.distance + 160
      camera.updateProjectionMatrix()
      frame(overview.target, overview.distance, overheadTilt, overview.yaw)
    } else {
      overview = undefined
      lastGate = undefined
      const { target, distance, tilt } = openingPose(camera.aspect, camera.fov, currentReef)
      frame(target, distance, tilt)
    }

    if (interactive) {
      interact()
    }
  }
  function arrive(guided = false) {
    if (reducedMotion?.matches) {
      reset()
      return
    }
    overview = undefined
    lastGate = undefined
    elapsed = 0
    intro = reefIntro(camera.aspect, camera.fov, currentReef, guided)
    // The forecast would cover Crown's middle gate during the sweep.
    wavePanel.classList.add('touring')
    frame(intro.at(0), intro.distance, intro.tilt)
  }
  function locate(p: Point) {
    interrupt()
    overview = undefined
    // The gates and seed can sit near the rim, outside a wide oblique view.
    frame(p, Math.min(controls.getDistance(), 17, 22 / camera.aspect), 0.56)
    interact()
  }
  function locateEntry(index: number) {
    const gate = currentReef.entries[index]
    if (gate) {
      lastGate = index
      locate(gate)
    }
  }
  function locateSeed() {
    lastGate = undefined
    locate(seed)
  }
  function resize() {
    if (!innerWidth || !innerHeight) {
      return
    }
    hudSpace = undefined
    camera.aspect = innerWidth / innerHeight
    openingDistance = openingPose(camera.aspect, camera.fov, currentReef).distance
    haze = hazeRange(openingDistance)
    camera.far = overviewPose(camera.aspect, camera.fov, currentReef.bounds).distance + 160
    camera.updateProjectionMatrix()
    if (overview) {
      reset(true, false)
    } else if (intro) {
      // Entering fullscreen can resize the viewport just after launch.
      const progress = elapsed / intro.duration
      intro = reefIntro(camera.aspect, camera.fov, currentReef, intro.guided)
      elapsed = progress * intro.duration
      frame(intro.at(elapsed), intro.distance, intro.tilt)
    } else {
      center(controls.target, pullbackMode === 'seed')
    }
  }
  function seek(e: PointerEvent) {
    if (!map.clientWidth || !map.clientHeight) {
      return
    }
    const r = map.getBoundingClientRect()
    const p = pointAt(
      (e.clientX - r.left - map.clientLeft) / map.clientWidth,
      (e.clientY - r.top - map.clientTop) / map.clientHeight,
    )
    if (e.type === 'pointerdown') {
      if (Math.abs(p.x) > halfX || Math.abs(p.z) > halfZ) {
        return
      }
      const gate = currentReef.entries.findIndex((g) => Math.hypot(g.x - p.x, g.z - p.z) <= gateRadius)
      if (gate >= 0) {
        locateEntry(gate)
        return
      }
    }
    if (overview) {
      overview = undefined
      const { distance, tilt } = openingPose(camera.aspect, camera.fov, currentReef)
      frame(p, distance, tilt)
    } else {
      markPan()
      center(p)
    }

    interact()
  }
  map.addEventListener('pointerdown', (e) => {
    map.setPointerCapture(e.pointerId)
    seek(e)
  }, { signal })
  map.addEventListener('pointermove', (e) => {
    if (map.hasPointerCapture(e.pointerId)) {
      seek(e)
    }
  }, { signal })
  map.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      zoom(Math.exp(e.deltaY * 0.0015))
    },
    { passive: false, signal },
  )
  resize()
  reset(false, false)
  ready = true

  // The forecast and deck can change size between waves without a window resize.
  let observer: ResizeObserver | undefined
  if (window.ResizeObserver) {
    observer = new ResizeObserver(() => {
      hudSpace = undefined
      if (pullbackMode === 'seed' || overview) {
        resize()
        interact()
      }
    })
    observer.observe(wavePanel)
    observer.observe(document.querySelector('#deck')!)
  }

  const keys = new Set<string>()
  const panKeys = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'])
  window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase()
    if (!panKeys.has(key) || e.ctrlKey || e.metaKey || e.altKey) {
      return
    }
    if (!document.querySelector('dialog[open]')) {
      keys.add(key)
      interact()
    }
  }, { signal })
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()), { signal })
  window.addEventListener('blur', () => keys.clear(), { signal })
  const pressed = (key: string, alt: string) => Number(keys.has(key) || keys.has(alt))
  const panning = () => keys.size > 0 && !document.querySelector('dialog[open]')

  const lastCamera = new T.Matrix4()
  const view = new T.Matrix4()
  const pinPosition = new T.Vector3()
  const corners = Array.from({ length: 4 }, () => ({ x: 0, z: 0 }))
  let lastCount = -1
  let lastDraw = 0
  let chartWasVisible = false
  function update(dt: number, game: Game, pan = panning(), showChart = true) {
    // Ignore tiny rounding differences from OrbitControls at the zoom limit.
    const changed = camera.position.distanceToSquared(boundedPosition) > 1e-12 ||
      controls.target.distanceToSquared(boundedTarget) > 1e-12
    if (intro && (changed || pan || game.phase !== 'build' || reducedMotion?.matches)) {
      interrupt()
    }
    if (intro) {
      elapsed += dt
      center(intro.at(elapsed))
      if (elapsed >= intro.settle && elapsed - dt < intro.settle) {
        wavePanel.classList.remove('touring')
      }
      if (elapsed >= intro.duration) {
        interrupt()
      }
    }
    // OrbitControls ignores wheel input during a drag and at the zoom limit.
    // Only a real increase in distance should pull the camera toward the seed.
    if (changed) {
      syncControls()
      center(controls.target, distanceDelta() > 1e-5)
    }
    if (pan) {
      const step = controls.getDistance() * 0.63 * dt
      move(
        (pressed('d', 'arrowright') - pressed('a', 'arrowleft')) * step,
        (pressed('s', 'arrowdown') - pressed('w', 'arrowup')) * step,
      )
    }
    const now = performance.now()
    view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    const moved = !lastCamera.equals(view)
    if (moved) {
      overlay.hidden = !overview
      if (overview) {
        // Reproject only when the camera moves. Use one path so shared lanes
        // keep the same luminance as the branches that feed them.
        const course = (lane: Point[]) => lane
          .filter((_, index) => index % 4 === 0 || index === lane.length - 1)
          .map(({ x, z }, index) => {
            const p = pinPosition.set(x, 0, z).applyMatrix4(view)
            const px = (1 + p.x) * innerWidth / 2
            const py = (1 - p.y) * innerHeight / 2
            return `${index ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`
          }).join('')
        currents.setAttribute('d', currentReef.lanes.map(course).join(' '))
        // On a multi-entry reef, trace the last visited gate all the way to the seed.
        const selected = lastGate !== undefined && currentReef.entries.length > 1
          ? currentReef.routes[lastGate]
          : undefined
        focusRoute.setAttribute('d', selected ? course(selected) : '')
        const target = pinPosition.set(seed.x, 0, seed.z).applyMatrix4(view)
        objective.style.left = `${(1 + target.x) * 50}%`
        objective.style.top = `${(1 - target.y) * 50}%`
      }

      // Looking straight down hides the portals behind their stone arches.
      pins.forEach((pin, index) => {
        pin.hidden = !overview
        if (overview) {
          pin.classList.toggle('visited', index === lastGate && currentReef.entries.length > 1)
          const gate = currentReef.entries[index]
          const point = pinPosition.set(gate.x, 0, gate.z).applyMatrix4(view)
          pin.style.left = `${(1 + point.x) * 50}%`
          pin.style.top = `${(1 - point.y) * 50}%`
        }
      })
    }
    if (moved) lastCamera.copy(view)
    const visible = showChart && (!compact?.matches || chartToggle.getAttribute('aria-expanded') === 'true')
    if (visible && (
      !chartWasVisible || moved || game.turrets.length !== lastCount ||
      now - lastDraw > (game.enemies.length ? 50 : 400)
    )) {
      const w = innerWidth,
        h = innerHeight
      const valid =
        unproject(0, 0, corners[0]) &&
        unproject(w, 0, corners[1]) &&
        unproject(w, h, corners[2]) &&
        unproject(0, h, corners[3])
      drawChart(game, valid ? corners : undefined)
      lastCount = game.turrets.length
      lastDraw = now
    }
    chartWasVisible = visible
    return controls.getDistance()
  }
  return {
    update, reset, arrive, resize, zoom, locate, locateSeed, locateEntry, move, unproject, panning,
    get haze() {
      return haze
    },
    dispose() {
      events.abort()
      observer?.disconnect()
      controls.removeEventListener('start', onControlStart)
      controls.removeEventListener('change', onControlChange)
      controls.dispose()
      keys.clear()
    },
    get tourCue() {
      return intro?.cue(elapsed)
    },
    get touring() {
      return !!intro
    },
  }
}

function chart(canvas: HTMLCanvasElement, currentReef: Reef) {
  const { seed } = currentReef
  const ctx = canvas.getContext('2d')!
  const base = document.createElement('canvas')
  base.width = canvas.width = 560
  base.height = canvas.height = 340
  const bg = base.getContext('2d')!
  const frame = chartFrame(canvas.width, canvas.height, currentReef.bounds)
  const { halfX, halfZ, scale } = frame
  const unit = 10 / scale
  const numbered = currentReef.entries.length > 1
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

  // Match the atlas render's two-unit margin. Cache the seabed and route,
  // leaving camera and unit markers as the only work per frame.
  const seabed = document.createElement('img')
  function paintTerrain() {
    bg.save()
    if (seabed.naturalWidth) {
      const w = currentReef.bounds.x + 2
      const h = currentReef.bounds.z + 2
      bg.imageSmoothingQuality = 'high'
      bg.drawImage(seabed, -w, -h, 2 * w, 2 * h)
      bg.fillStyle = '#00101e4d'
      bg.fillRect(-w, -h, 2 * w, 2 * h)
    }
    bg.lineCap = 'round'
    bg.lineJoin = 'round'
    for (const lane of currentReef.lanes) {
      line(bg, lane)
      bg.lineWidth = 1.1 * unit
      bg.strokeStyle = '#002033df'
      bg.stroke()
      bg.lineWidth = 0.51 * unit
      bg.shadowColor = '#0af9ed'
      bg.shadowBlur = 9
      bg.strokeStyle = '#8dfff4'
      bg.stroke()
      bg.shadowBlur = 0
    }
    bg.shadowColor = '#ff9234'
    bg.shadowBlur = 17
    dot(bg, seed, 1.72 * unit, '#512d1c')
    dot(bg, seed, 1.34 * unit, '#ff9e3a')
    dot(bg, seed, 0.77 * unit, '#fffdc0')
    bg.restore()
  }
  paintTerrain()
  seabed.onload = paintTerrain
  seabed.src = chartImage(currentReef)

  ctx.font = `bold ${3.1 * unit}px sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  function drawChart(game: Game, corners?: Point[]) {
    ctx.drawImage(base, 0, 0)
    ctx.save()
    ctx.translate(canvas.width / 2, canvas.height / 2)
    ctx.scale(scale, scale)
    ctx.beginPath()
    ctx.rect(-halfX, -halfZ, 2 * halfX, 2 * halfZ)
    ctx.clip()
    if (corners) {
      line(ctx, corners)
      ctx.closePath()
      ctx.fillStyle = '#fff3af14'
      ctx.fill()
      ctx.lineWidth = 0.86 * unit
      ctx.strokeStyle = '#1f160bcc'
      ctx.stroke()
      ctx.lineWidth = 0.44 * unit
      ctx.strokeStyle = '#ffe2a1'
      ctx.stroke()
      for (const p of corners) {
        dot(ctx, p, 0.8 * unit, '#5b381a')
        dot(ctx, p, 0.54 * unit, '#fff3bc')
      }
    }
    for (const t of game.turrets) {
      dot(ctx, t, 0.95 * unit, '#011118')
      dot(ctx, t, 0.68 * unit, t.exposed ? '#ffca68' : '#8cffbe')
    }
    for (const e of game.enemies) {
      dot(ctx, e, 1.02 * unit, '#510b19')
      dot(ctx, e, 0.75 * unit, '#ff654e')
    }
    currentReef.entries.forEach((gate, index) => {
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
