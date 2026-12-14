import { buildDart, dartMotion } from '../../../../../src/enemies/dart.ts'
import { joint, v, vein, sin, cos, PI, tau, pulse, smooth } from './anatomy.js'
import { sweepAt, sliceAt, drawBack, beckon, shut, scale } from './attack-motion.js'

function stripes(fish) {
  const bands = []
  for (let i = 0; i < 4; i++) {
    const band = joint(fish, 0, 0.012, 0.247 - 0.139 * i)
    for (const s of [-1, 1]) {
      vein(
        band,
        (u) => v(s * (0.211 - 0.019 * i) * sin(PI * u), 0.259 * cos(PI * u), 0.052 * sin(tau * u)),
        (u) => 0.009 + 0.023 * sin(PI * u),
        0xcfff39,
        0xa2ff09,
      )
    }
    bands.push(band)
  }
  const wisps = []
  for (let i = 0; i < 7; i++) {
    const wisp = joint(fish)
    vein(
      wisp,
      (u) => v(0.016 * sin(PI * u), 0.13 * u, -0.15 * u),
      (u) => 0.032 * sin(PI * u),
      0xcdff42,
      0x9fcc0a,
    )
    wisps.push(wisp)
  }
  return (age) => {
    bands.forEach((band, i) => {
      const u = age - i * 0.017
      band.scale.setScalar(
        scale(pulse(u, 0, 0.047, 0.316, 0.422) * (1 + 0.19 * pulse(age, 0.196, 0.235, 0.24, 0.304))),
      )
    })
    wisps.forEach((wisp, i) => {
      const elapsed = (age - 0.034 * i) / 0.256
      const u = elapsed > 0 && elapsed < 1 ? elapsed : 0
      wisp.position.set(0.23 * sin(8 * i), 0.08 + u * (0.27 + 0.18 * cos(i)), 0.1 - u * (0.48 + 0.12 * i))
      wisp.scale.setScalar(scale(1.42 * sin(PI * u)))
    })
  }
}

function impact(parent) {
  const flash = joint(parent)
  for (let j = 0; j < 10; j++) {
    const spoke = joint(flash)
    spoke.rotation.z = (tau * j) / 10
    vein(
      spoke,
      (u) => v(0.21 + (0.41 + 0.22 * sin(j * 4) ** 2) * u, 0.03 * sin(PI * u), 0.21),
      (u) => 0.041 * sin(PI * u),
      0xeaffff,
      0x36daff,
    )
  }
  return (age) => {
    flash.scale.setScalar(scale(pulse(age, -0.016, 0.021, 0.028, 0.086)))
    flash.rotation.z = 0.57 * smooth(age, 0, 0.13)
  }
}

export function stageDarts(scene) {
  const school = joint(scene)
  const darts = [1, 2, 1].map((rank) => {
    const carrier = joint(school)
    carrier.rotation.order = 'YXZ'
    const fish = buildDart(rank)
    carrier.add(fish)
    const original = fish.children[0].material
    const skin = original.clone()
    skin.onBeforeCompile = original.onBeforeCompile
    fish.children[0].material = skin
    const swim = dartMotion(fish, rank)
    const dose = stripes(fish)
    const hit = impact(carrier)
    return { carrier, swim, dose, hit, skin }
  })
  return (t, index, active) => {
    school.visible = active && [2, 3, 5].includes(index)
    if (!school.visible) {
      return
    }
    darts.forEach(({ carrier, swim, dose, hit, skin }, i) => {
      carrier.visible = index !== 5 || i === 1
      if (!carrier.visible) {
        return
      }
      const stroke = tau * t + i * 2.3
      const drift = 0.043 * sin(stroke * 2)
      const poisoned = index === 2
      const age = t - (poisoned ? sweepAt(i) : sliceAt(i))
      const strike = pulse(age, 0, 0.045, 0.049, 0.15)
      dose(poisoned ? age : -1)
      hit(index === 3 ? age : -1)
      skin.emissive.setHex(0)
      let flinch = strike
      if (poisoned) {
        const sting = pulse(age, 0.198, 0.236, 0.241, 0.316)
        flinch += sting
        skin.emissive
          .setHex(0x82ed09)
          .multiplyScalar(0.46 * flinch + 0.071 * pulse(age, 0, 0.05, 0.301, 0.38))
        const cross = 0.87 * cos(PI * 2 * (t - 0.19))
        carrier.scale.setScalar(0.76)
        carrier.position.set(
          -0.71 + 1.14 * i + cross + 0.059 * strike,
          0.9 + 0.31 * (i % 2) + 0.15 * flinch + drift,
          1.54 + 0.15 * sin(stroke),
        )
        carrier.rotation.set(-0.22 * flinch, -1.19 + 0.11 * sin(stroke), -0.56 * flinch)
      } else if (index === 3) {
        skin.emissive.setHex(0x67eaff).multiplyScalar(0.84 * pulse(age, -0.005, 0.016, 0.038, 0.1))
        carrier.scale.setScalar(0.645)
        const driftX = 0.3 * (cos(tau * t) - cos(tau * sliceAt(i)))
        carrier.position.set(
          1.794 + 1.0395 * i + driftX + 0.18 * strike,
          1.22 + 0.45 * strike + drift,
          0.11 * cos(stroke),
        )
        carrier.rotation.set(0.45 * strike, -1.26 + 0.2 * strike, (i % 2 ? 1 : -1) * 1.04 * strike)
      } else {
        const reach = beckon(t)
        const pull = drawBack(t)
        const clasp = shut(t)
        const exit = pulse(t, 0.731, 0.845, 0.858, 1)
        const turn = smooth(t, 0.749, 0.85) - smooth(t, 0.894, 1)
        const squirm = clasp * sin(tau * t * 11)
        carrier.scale.setScalar(0.78)
        carrier.position.set(
          2.63 - 0.72 * reach - 2.47 * pull + 0.05 * squirm,
          1.02 + drift - 0.22 * reach - 0.124 * pull + 0.51 * exit,
          0.36 + 0.18 * reach + 0.18 * exit - 0.25 * pull,
        )
        carrier.rotation.set(
          0.201 * reach + 0.12 * squirm,
          -1.23 + 2.53 * turn - 0.23 * pull,
          0.32 * squirm - 0.14 * pull,
        )
        flinch = clasp
      }
      swim(0.48 * sin(stroke * 2) + 0.25 * sin(stroke * 4) + i, flinch)
    })
  }
}
