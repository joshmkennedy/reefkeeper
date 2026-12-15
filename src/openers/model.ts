import * as T from 'three'
import { holdfast } from './holdfast.ts'
import { bioluminescent } from './bioluminescence.ts'
import { instance } from '../marine.ts'
import { comet } from './comet.ts'
import { staghorn } from './staghorn.ts'
import { tideDrum } from './tideDrum.ts'
import { sin, smooth, type Form, type Tint, type Stage } from './tissue.ts'

// Release times are in seconds. All animation is sampled from the clock,
// so paused frames, scrubbing and replay give the same pose.
export interface Strike {
  at: number
  beat: number
  charged?: boolean
}

// Cubic Bezier value with evenly spaced time controls. The strike holds
// tension until the last instant. Recovery spends its last half drifting.
function ease(t: number, a: number, b: number) {
  const s = 1 - t
  return 3 * s * s * t * a + 3 * s * t * t * b + t * t * t
}

const ramp = (t: number) => Math.max(0, Math.min(t, 1))

export function opener(form: Form, stage: Stage, tint: Tint = 'sapphire') {
  const key = form + stage + (form === 'comet' ? tint : '')
  const { root, actor } = instance('opener:' + key, () => {
    const parts = form === 'comet' ? comet(stage, tint) : form === 'drum' ? tideDrum(stage) : staghorn(stage)
    for (const mesh of parts) {
      mesh.material = bioluminescent(form, mesh.material as T.MeshPhongMaterial)
    }
    return [...parts, holdfast(form)]
  })
  const parts = actor.children as T.Mesh[]
  const size = 1 + 0.049 * (stage - 1)
  actor.scale.setScalar(size)
  const muzzle = new T.Vector3()
  const tips = [muzzle, new T.Vector3(), new T.Vector3()]
  const pole = new T.Vector3()
  const leaders = [1, 3, 5]

  // The three forms fire along local +X. Rotate the root to set aim.
  function pose(time: number, last?: Strike, next?: Strike) {
    const age = last ? time - last.at : Infinity
    const lead = next ? next.at - time : Infinity
    const idle = time * 2.25 + root.position.x
    if (form === 'staghorn') {
      for (let i = 0; i < 5; i++) {
        const weights = parts[i + 1].morphTargetInfluences!
        const drive = last?.charged ? 1 : 0.64
        const lag = i * 0.009
        const snap = drive * (1 - smooth(age - lag, 0.015, 0.26))
        const prep = (next?.charged ? 1 : 0.6) * (1 - smooth(lead, 0.055, 0.25))
        const reach = 1 - smooth(lead, 0, 0.055)
        weights[1] = snap + reach * (next?.charged ? 1 : 0.64)
        weights[0] = (0.03 + 0.029 * sin(idle + i) + prep * 0.91 * (1 - reach)) * (1 - weights[1])
      }
      for (const [i, j] of leaders.entries()) {
        const fan = parts[j]
        const [bottom, top] = fan.geometry.userData.bud
        fan.getVertexPosition(bottom, tips[i])
        fan.getVertexPosition(top, pole)
        tips[i].lerp(pole, 0.5).multiplyScalar(size)
      }
      return muzzle
    } else if (form === 'drum') {
      const hit = 1 - smooth(age, 0.01, 0.137)
      const lift = 1 - smooth(lead, 0.049, 0.139)
      const down = 1 - smooth(lead, 0, 0.049)
      parts[0].morphTargetInfluences![0] = (hit + down) * 0.96
      for (let i = 0; i < 6; i++) {
        const weights = parts[i + 1].morphTargetInfluences!
        const raised = next && next.beat % 6 === i ? lift * (1 - down) : 0
        weights[1] = last && last.beat % 6 === i ? hit : next && next.beat % 6 === i ? down : 0
        weights[0] = (0.038 + 0.031 * sin(idle + i)) * (1 - weights[1]) + raised * 0.92
      }
      muzzle.set(0.58, 0.34, 0)
    } else {
      const weights = parts[1].morphTargetInfluences!
      const wind = ease(ramp((0.75 - lead) / 0.59), 0.04, 0.94)
      const lash = ease(ramp(1 - lead / 0.047), 0.07, 0.56)
      const open = ease(ramp((age - 0.021) / 0.069), 0.77, 1)
      const drift = ease(ramp((age - 0.09) / 0.67), 0.09, 0.98)
      const rest = 0.045 + 0.041 * sin(idle * 0.71)
      weights[1] = lash * lash + (1 - open)
      weights[2] = open * (1 - drift) ** 2
      weights[3] = 2 * lash * (1 - lash) + 2 * drift * (1 - drift)
      weights[0] = (rest + (1 - rest) * wind) * Math.max(0, 1 - weights[1] - weights[2] - weights[3])
      muzzle.set(1.09, 0.89, 0)
    }
    muzzle.multiplyScalar(size)
    return muzzle
  }
  pose(0)
  return { root, pose, tips }
}
