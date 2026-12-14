import { biteAt, markAt, scale } from './attack-motion.js'
import * as T from 'three'
import { buildCrab, crabMotion } from '../../../../../src/enemies/crab.ts'
import { joint, stalk, sin, cos, tau, pulse, smooth, mix, v, vein } from './anatomy.js'
import { landing, hit } from './staghorn.js'

// The swimmer is a stage partner only. The game normally supplies its legs
// using the current path, so give it a short reversible sidestep for the loop.
export function stageCrab(scene, texture) {
  const stage = joint(scene)
  const body = buildCrab(1)
  const moveClaws = crabMotion(body, 1)
  stage.add(body)
  body.scale.setScalar(0.86)
  const legs = []
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const leg = joint(body, side * 0.24, -0.052, 0.097 - i * 0.072)
      const x = side * (0.53 - 0.017 * i * i)
      const z = 0.13 - 0.155 * i
      const knee = [x * 0.66, 0.154, z * 0.69]
      stalk(
        leg,
        [[0, 0, 0], [x * 0.33, 0.033, z * 0.42], knee],
        (u) => 0.046 + 0.013 * sin(u * Math.PI),
        (u) => mix(0x193652, 0xf08b45, u),
        0,
        6,
      )
      stalk(
        leg,
        [knee, [x * 0.91, 0.069, z * 0.87], [x, -0.084, z], [x * 0.97, -0.247, z * 1.02]],
        (u) => 0.053 * (1 - u ** 2),
        (u) => mix(0x24678a, 0xffb164, u ** 3),
        0,
        8,
      )
      legs.push({ leg, side, offset: i * 2.68 + side * 1.57 })
    }
  }
  const shade = new T.Mesh(
    new T.PlaneGeometry(2.3, 1.85),
    new T.MeshBasicMaterial({
      transparent: true,
      map: texture,
      depthWrite: false,
      color: 0x00070b,
    }),
  )
  shade.rotation.x = -Math.PI / 2
  shade.renderOrder = -1
  stage.add(shade)

  // These fissures stay fixed to the shell as the marked crab sidesteps.
  const mark = joint(body)
  for (let i = 0; i < 8; i++) {
    const spoke = joint(mark)
    spoke.rotation.y = (tau * i) / 8
    const line = (u) => v(0.43 * u, 0.212 - 0.18 * u ** 3, 0.036 * sin(u * 9 + i * 3) * sin(Math.PI * u))
    vein(spoke, line, (u) => 0.024 - 0.012 * u, 0xfffdbb, 0xffb20e)
    vein(
      spoke,
      (u) => line(0.52 + 0.31 * u).add(v(0, 0, 0.11 * u)),
      (u) => 0.014 - 0.012 * u,
      0xffdb40,
      0xff8111,
    )
    vein(
      spoke,
      (u) => v(0.4 + 0.31 * u, 0.19 + 0.22 * u, 0),
      (u) => 0.036 * sin(Math.PI * u),
      0xffffa6,
      0xff9e1a,
    )
  }

  return (t, enabled, index = 0) => {
    stage.visible = enabled
    if (!enabled) {
      return
    }

    const maw = index === 1
    const sun = index === 4
    body.scale.setScalar(maw ? 0.625 : sun ? 1.07 : 0.86)
    mark.visible = sun
    const caught = pulse(t, hit, hit + 0.07, 0.821, 0.89)
    const kick = pulse(t, hit, hit + 0.054, hit + 0.055, hit + 0.139)
    const struggle = sin(tau * 11 * t) * caught
    const approach = smooth(t, 0.037, hit) - smooth(t, 0.843, 0.994)
    const cycle = tau * (5 * approach + 2 * t)
    body.position.copy(landing)
    body.position.x += 0.64 * (1 - approach) + 0.033 * struggle + 0.08 * kick
    body.position.z -= 0.85 * (1 - approach)
    body.position.y = 0.258 + 0.018 * sin(2 * cycle) + 0.188 * caught + 0.33 * kick
    body.rotation.set(
      -0.23 * kick + 0.058 * struggle,
      -0.39 + 0.14 * struggle,
      -0.37 * kick + 0.095 * struggle,
    )
    let wrestle = caught
    if (maw) {
      const creep = pulse(t, 0.01, 0.327, 0.665, 0.989)
      const pounce = pulse(t, 0.326, biteAt, 0.622, 0.743)
      const hop = pulse(t, 0.68, 0.754, 0.788, 0.932)
      const kickback = sin(tau * t * 13) * pounce
      body.position.set(
        2.15 * (1 - creep),
        0.217 + creep * 0.401 + 0.23 * sin(Math.PI * creep) + 0.61 * pounce + 0.64 * hop + 0.034 * kickback,
        0.12 + 0.102 * pounce,
      )
      body.rotation.set(
        -0.69 * pounce - 0.37 * hop,
        -0.34 + 0.35 * creep + 0.18 * kickback,
        0.21 * sin(tau * creep) + 0.27 * kickback - 0.44 * hop,
      )
      wrestle = pounce
    }
    if (sun) {
      const flinch = pulse(t, markAt, 0.622, 0.633, 0.747)
      const marked = pulse(t, markAt, 0.64, 0.864, 0.984)
      mark.scale.setScalar(scale(marked * (1 + 0.094 * sin(tau * 7 * t))))
      body.position.set(
        2.54 - 0.39 * approach + 0.15 * flinch,
        0.326 + 0.015 * sin(cycle) + 0.13 * flinch,
        0.49 - 0.21 * approach,
      )
      body.rotation.set(0.09 - 0.41 * flinch, -0.58 + 0.12 * sin(tau * t), -0.21 * flinch)
      wrestle = flinch
    }
    moveClaws(2.2 * sin(tau * t) + 0.82 * sin(tau * t * 11) * wrestle, cycle, wrestle)
    for (const { leg, side, offset } of legs) {
      const step = cycle + offset
      leg.rotation.z = side * (0.21 * Math.max(0, sin(step)) + wrestle * (0.27 * cos(2 * step) - 0.16))
      leg.rotation.y = 0.18 * cos(step)
    }
    shade.position.copy(body.position)
    shade.position.y = 0.006
    shade.material.opacity = maw ? 0.94 * (1 - smooth(body.position.y, 0.23, 0.5)) : 0.95 - 0.44 * wrestle
  }
}
