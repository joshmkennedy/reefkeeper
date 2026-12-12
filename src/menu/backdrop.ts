import { PerspectiveCamera, Vector3 } from 'three'
import { seed } from '../layout.ts'

const shrine = new Vector3(seed.x, 2.04, seed.z)

// Shift the frustum instead of turning away from the seed. This leaves space
// for the wordmark without changing the player's orbit or minimap.
export function titleCamera() {
  const camera = new PerspectiveCamera(35, 1, 0.1, 170)
  let distance = 12.8
  let time = 0

  function resize(width: number, height: number) {
    const portrait = width <= height
    distance = portrait ? 15.5 : 12.8
    const x = portrait ? 0.5 : 0.728
    const y = portrait ? 0.39 : 0.435
    camera.setViewOffset(width, height, width * (0.5 - x), height * (0.5 - y), width, height)
  }

  function update(dt: number) {
    time += dt
    const yaw = 2.69 + 0.085 * Math.sin(time * 0.12)
    camera.position.setFromSphericalCoords(distance, 1.06, yaw).add(shrine)
    camera.lookAt(shrine)
    return distance
  }

  return { camera, resize, update }
}
