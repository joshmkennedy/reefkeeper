import { Group, PerspectiveCamera, Vector3 } from 'three'
import { currentReef } from '../layout.ts'
import { createEnemy, createTurret } from '../creatures.ts'

const angle = 2.69

// The title and victory scenes share the same garden. Local +Z points toward the camera.
export function titleGarden(map = currentReef) {
  const root = new Group()
  root.position.set(map.seed.x, 2.04, map.seed.z)
  root.rotation.y = angle
  const garden = ([
    ['coral', 3.3, 2.2, 1.15],
    ['anemone', 2.3, 3, 0.84],
    ['spore', -2.7, 2.7, 0.85],
    ['coral', -3.4, 1.6, 1.3],
  ] as const).map(([kind, x, z, scale]) => {
    const turret = createTurret(kind, 1)
    turret.root.position.set(x, -2.12, z)
    turret.root.scale.setScalar(scale)
    root.add(turret.root)
    return turret
  })

  const school = Array.from({ length: 6 }, (_, i) => {
    const fish = createEnemy('dart', 'standard', map)
    fish.root.scale.setScalar(0.24 + (i % 3) * 0.065)
    root.add(fish.root)
    return fish
  })

  function update(time: number) {
    for (const turret of garden) {
      turret.animate(time)
    }

    school.forEach((fish, i) => {
      const t = time * 0.24 - i * 0.19 + 0.74
      const x = 3.45 * Math.cos(t)
      const z = -1.95 + 0.78 * Math.sin(t)
      fish.root.position.set(x, 1.13 + Math.sin(2 * t + i * 3.7) * 0.42, z)
      fish.root.rotation.y = Math.atan2(-3.45 * Math.sin(t), 0.78 * Math.cos(t))
      fish.animate(time)
    })
  }

  return { root, update }
}

// Shift the frustum instead of turning away from the seed. This leaves space
// for the wordmark without changing the player's orbit or minimap.
export function titleCamera(victory = false, { seed } = currentReef) {
  const shrine = new Vector3(seed.x, 2.04, seed.z)
  const camera = new PerspectiveCamera(35, 1, 0.1, 170)
  let distance = 12.8
  let time = 0

  function resize(width: number, height: number) {
    const portrait = width <= height
    distance = portrait ? 15.5 : 12.8
    const centered = victory && width >= 850 && height >= 560
    const x = centered || portrait ? 0.5 : 0.728
    const y = centered ? 0.224 : portrait ? 0.39 : 0.435
    camera.setViewOffset(width, height, width * (0.5 - x), height * (0.5 - y), width, height)
  }

  function update(dt: number) {
    time += dt
    const yaw = angle + 0.085 * Math.sin(time * 0.12)
    camera.position.setFromSphericalCoords(distance, 1.06, yaw).add(shrine)
    camera.lookAt(shrine)
    return distance
  }

  return { camera, resize, update }
}
