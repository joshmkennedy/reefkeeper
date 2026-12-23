// Only the WebGL drawing buffer changes. Camera, pointer and HUD coordinates
// stay in CSS pixels. Keep the original pixel budget even on very large screens.
export function renderScale() {
  let normal = 1
  let ratio = normal
  let elapsed = 0
  let frames = 0
  let resting = 0

  function reset(width: number, height: number, deviceRatio: number) {
    normal = Math.min(1.5, deviceRatio, Math.sqrt(2_500_000 / (width * height)))
    ratio = normal
    elapsed = frames = resting = 0
    return ratio
  }

  function sample(dt: number, active: boolean) {
    if (normal <= 1) {
      return
    }

    // Restore detail after a lull. Avoid reallocating targets repeatedly
    // during the same wave if the lower resolution brings the rate back up.
    if (!active || dt === 0) {
      elapsed = frames = 0
      resting = active ? 0 : resting + dt
      if (ratio < normal && resting >= 3) {
        ratio = normal
        return ratio
      }
      return
    }

    resting = 0
    if (ratio < normal) {
      return
    }

    // Average over active frames. Bound the weight of a single shader hitch.
    elapsed += Math.min(dt, 0.05)
    frames++
    if (elapsed >= 1.5) {
      const slow = frames / elapsed < 45
      elapsed = frames = 0
      if (slow) {
        ratio = Math.max(1, normal * 0.8)
        return ratio
      }
    }
  }

  return { reset, sample }
}
