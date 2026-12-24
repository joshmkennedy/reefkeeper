import * as T from 'three'
import { holdfast } from './holdfast.ts'
import { bioluminescent, glowTime, solitaryGlass } from './bioluminescence.ts'
import { instance } from '../marine.ts'
import { comet } from './comet.ts'
import { staghorn } from './staghorn.ts'
import { tideDrum } from './tideDrum.ts'
import { cos, sin, smooth, type Form, type Tint, type Stage } from './tissue.ts'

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
type Rig = {
  update: (time: number, last?: Strike, next?: Strike, angle?: number) => void
  tip: (index: number) => T.Vector3
  driven: boolean
  solitude?: (active: boolean) => void
}
export const openerRigs = new WeakMap<T.Group, Rig>()

export function opener(form: Form, stage: Stage, tint: Tint = 'sapphire') {
  const key = form + stage + (form === 'comet' ? tint : '')
  const { root, actor } = instance('opener:' + key, () => {
    const parts = form === 'comet' ? comet(stage, tint) : form === 'drum' ? tideDrum(stage) : staghorn(stage)
    for (const mesh of parts) {
      mesh.material = bioluminescent(form, mesh.material as T.MeshPhongMaterial)
    }
    return parts
  })
  const parts = actor.children as T.Mesh[]
  const size = 1 + 0.049 * (stage - 1)
  actor.scale.setScalar(size)
  // Only the drum turns as a unit. Its substrate stays planted, and is
  // shared across growth stages as well as between neighboring plants.
  const bed = instance('holdfast:' + form, () => [holdfast(form)]).actor
  bed.scale.setScalar(size)
  root.add(bed)
  const muzzle = new T.Vector3()
  const tips = [muzzle, new T.Vector3(), new T.Vector3()]
  const pole = new T.Vector3()
  const leaders = [1, 3, 5]
  let sampled = 0

  // Combat needs a branch tip only when an effect is attached. Several
  // sparks can share the same sample until the next change of pose.
  function tip(index: number) {
    const point = tips[index]
    if (form === 'staghorn' && !(sampled & (1 << index))) {
      const fan = parts[leaders[index]]
      const [bottom, top] = fan.geometry.userData.bud
      fan.getVertexPosition(bottom, point)
      fan.getVertexPosition(top, pole)
      point.lerp(pole, 0.5).multiplyScalar(size)
      sampled |= 1 << index
    }
    return point
  }

  // The study uses local +X. On the reef the angle follows the swimmer.
  function update(time: number, last?: Strike, next?: Strike, angle = 0) {
    const age = last ? time - last.at : Infinity
    const lead = next ? next.at - time : Infinity
    const idle = time * 2.25 + root.position.x
    if (form === 'staghorn') {
      const x = cos(angle), z = sin(angle)
      const sum = Math.abs(x) + Math.abs(z)
      for (let i = 0; i < 5; i++) {
        const branch = parts[i + 1]
        const weights = branch.morphTargetInfluences!
        const axis = branch.geometry.userData.axis
        // Only the branches facing the prey fire until the crown charges.
        const facing = !rig.driven || x * axis[0] + z * axis[2] >= -0.15
        const drive = last?.charged ? 1 : facing ? 0.64 : 0
        const lag = i * 0.009
        const snap = drive * (1 - smooth(age - lag, 0.015, 0.26))
        const prep = (next?.charged ? 1 : facing ? 0.6 : 0) * (1 - smooth(lead, 0.055, 0.25))
        const reach = next?.charged || facing ? 1 - smooth(lead, 0, 0.055) : 0
        const strike = Math.min(1, snap + reach * (next?.charged ? 1 : 0.64))
        weights[0] = (0.03 + 0.029 * sin(idle + i) + prep * 0.91 * (1 - reach)) * (1 - strike)
        weights[1] = strike * Math.max(x, 0) / sum
        weights[2] = strike * Math.max(z, 0) / sum
        weights[3] = strike * Math.max(-x, 0) / sum
        weights[4] = strike * Math.max(-z, 0) / sum
      }
      leaders[0] = Math.abs(x) >= Math.abs(z) ? (x > 0 ? 1 : 2) : (z > 0 ? 5 : 4)
      leaders[2] = leaders[0] === 5 ? 4 : 5
      sampled = 0
      return
    } else if (form === 'drum') {
      actor.rotation.y = -angle
      const hit = 1 - smooth(age, 0.01, 0.137)
      const lift = 1 - smooth(lead, 0.049, 0.139)
      const down = 1 - smooth(lead, 0, 0.049)
      parts[0].morphTargetInfluences![0] = Math.min(1, hit + down) * 0.96
      for (let i = 0; i < 6; i++) {
        const weights = parts[i + 1].morphTargetInfluences!
        const raised = next && next.beat % 6 === i ? lift * (1 - down) : 0
        weights[1] = last && last.beat % 6 === i ? hit : next && next.beat % 6 === i ? down : 0
        weights[0] = (0.038 + 0.031 * sin(idle + i)) * (1 - weights[1]) + raised * 0.92
      }
      muzzle.set(0.58, 0.34, 0)
    } else {
      parts[1].rotation.y = -angle
      const weights = parts[1].morphTargetInfluences!
      const wind = ease(ramp((0.75 - lead) / 0.59), 0.04, 0.94)
      const lash = ease(ramp(1 - lead / 0.047), 0.07, 0.56)
      const open = ease(ramp((age - 0.021) / 0.069), 0.77, 1)
      const drift = ease(ramp((age - 0.09) / 0.67), 0.09, 0.98)
      const rest = 0.045 + 0.041 * sin(idle * 0.71)
      // Haste can bring the next windup inside the previous recovery.
      const recovery = 1 - wind
      weights[1] = lash * lash + (1 - open) * recovery
      weights[2] = open * (1 - drift) ** 2 * recovery
      weights[3] = 2 * lash * (1 - lash) + 2 * drift * (1 - drift) * recovery
      weights[0] = (rest + (1 - rest) * wind) * Math.max(0, 1 - weights[1] - weights[2] - weights[3])
      muzzle.set(1.09, 0.89, 0)
    }
    muzzle.multiplyScalar(size).applyQuaternion(form === 'drum' ? actor.quaternion : parts[1].quaternion)
  }

  // The standalone model viewer reads the full tips array after posing.
  function pose(time: number, last?: Strike, next?: Strike, angle = 0) {
    update(time, last, next, angle)
    if (form === 'staghorn') {
      for (let i = 0; i < leaders.length; i++) {
        tip(i)
      }
    }
    return muzzle
  }
  const rig: Rig = { update, tip, driven: false }
  pose(0)
  if (form === 'comet') {
    const ordinary = parts.map(part => part.material as T.Material)
    const isolated = ordinary.map(solitaryGlass)
    let lit = false
    rig.solitude = active => {
      if (lit !== active) {
        lit = active
        const materials = lit ? isolated : ordinary
        for (let i = 0; i < parts.length; i++) {
          parts[i].material = materials[i]
        }
      }
    }
    const shell = parts[0]
    const indices = shell.geometry.userData.chargeSpines
    shell.getVertexPosition(indices[0], tips[1]).multiplyScalar(size)
    shell.getVertexPosition(indices[1], tips[2]).multiplyScalar(size)
  }
  openerRigs.set(root, rig)
  function animate(time: number) {
    // Portraits, placement ghosts and the title garden have no combat clock.
    if (!rig.driven) {
      glowTime.value = time
      update(time)
    }
  }
  return { root, pose, tips, animate }
}
