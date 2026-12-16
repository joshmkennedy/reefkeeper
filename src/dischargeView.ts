import * as T from 'three'
import type { Game } from './game.ts'
import { dischargeRadius, pauseSeconds, warningSeconds } from './jellyDischarge.ts'

// Two bands per warning share one draw. The outer band marks the actual
// reach, the inner one arrives there on the simulation tick that disables.
export function dischargeView(scene: T.Object3D) {
  const segments = 48
  const geometry = new T.RingGeometry(.84, 1, segments, 2).rotateX(-Math.PI / 2)
  const positions = geometry.getAttribute('position')
  const colors = new T.BufferAttribute(new Float32Array(positions.count * 4), 4)
  for (let i = 0; i < positions.count; i++) {
    const radius = Math.hypot(positions.getX(i), positions.getZ(i))
    const alpha = radius < .9 ? 0 : radius < .98 ? .36 : 1
    const spoke = i % (segments + 1)
    colors.setXYZW(i, 1, 1, 1, alpha * (spoke % 4 === 0 ? .35 : 1))
  }
  geometry.setAttribute('color', colors)
  const material = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })
  const bands = new T.InstancedMesh(geometry, material, 32)
  bands.frustumCulled = false
  bands.name = 'Ember Crown discharge'
  const matrix = new T.Matrix4()
  const warning = new T.Color(0xff8949)
  const charge = new T.Color(0xffea88)
  const fired = new T.Color(0xff67ba)
  scene.add(bands)

  return (game: Game) => {
    bands.count = 0
    for (const pulse of game.discharge?.pulses ?? []) {
      const age = game.waveSeconds - pulse.at
      const sweep = pulse.fired ? 1 - age / pauseSeconds : 1 + age / warningSeconds
      for (const radius of [dischargeRadius, dischargeRadius * sweep]) {
        if (bands.count >= bands.instanceMatrix.count) {
          break
        }
        matrix.makeScale(radius, 1, radius).setPosition(pulse.x, .18, pulse.z)
        bands.setMatrixAt(bands.count, matrix)
        bands.setColorAt(bands.count, pulse.fired ? fired : radius === dischargeRadius ? warning : charge)
        bands.count++
      }
    }
    bands.visible = bands.count > 0
    if (bands.visible) {
      bands.instanceMatrix.needsUpdate = true
      bands.instanceColor!.needsUpdate = true
    }
  }
}
