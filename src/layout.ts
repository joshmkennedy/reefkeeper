export type Point = { x: number; z: number }

export const bounds = { x: 27, z: 16 }
export const entry = { x: -23, z: -6 }
export const seed = { x: 22, z: 5 }

const bends = [
  [entry.x, entry.z],
  [-19, -5.4],
  [-15.5, -5.9],
  [-12.5, -4.8],
  [-11.9, -1.7],
  [-14, 2.5],
  [-13.5, 6],
  [-9, 8.3],
  [-5.2, 6.2],
  [-4.7, 2.6],
  [-6.4, -3.6],
  [-4.1, -8],
  [1, -8.9],
  [5, -6.1],
  [5.6, -2.6],
  [3.4, 2],
  [4.8, 6.1],
  [8.8, 7.2],
  [12.5, 4.3],
  [13.1, 0.2],
  [16, -1.8],
  [19.1, -0.1],
  [19.9, 3.5],
  [seed.x, seed.z],
]

function samplePath(): Point[] {
  const samples: Point[] = []
  const lengths = [0]
  let length = 0

  for (let i = 0; i < bends.length - 1; i++) {
    const a = bends[Math.max(0, i - 1)]
    const b = bends[i]
    const c = bends[i + 1]
    const d = bends[Math.min(bends.length - 1, i + 2)]

    for (let j = 0; j < 80; j++) {
      const t = j / 80
      const [x, z] = b.map(
        (v, k) =>
          v +
          0.5 *
            t *
            (c[k] - a[k] + t * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + t * (3 * (v - c[k]) + d[k] - a[k]))),
      )
      const prev = samples.at(-1)
      if (prev) {
        length += Math.hypot(x - prev.x, z - prev.z)
        lengths.push(length)
      }
      samples.push({ x, z })
    }
  }

  const steps = Math.round(length * 10)
  let next = 0
  const points = Array.from({ length: steps }, (_, index) => {
    while (lengths[next] < (length * index) / steps) {
      next++
    }
    return samples[next]
  })
  return [...points, seed]
}

export const route = samplePath()

export const reefs = [
  [-25, -11, 2.6],
  [-21, -10, 1.4],
  [-17.5, -9.2, 1.3],
  [-13, -9, 2.3],
  [-9.2, -12.4, 2.6],
  [-24, -1.6, 2],
  [-22.3, 1.1, 1.55],
  [-18.5, -0.6, 1.55],
  [-16.7, -2.3, 0.95],
  [-9.1, 1.4, 1.15],
  [-19, 6.5, 2.5],
  [-24, 11.6, 2.3],
  [-16.3, 12.6, 2.45],
  [-7.5, 12.1, 1.55],
  [-2.7, 10.4, 1.4],
  [-1.3, 4.4, 1.45],
  [-1.1, -1.6, 2.35],
  [1.9, -3.4, 1.05],
  [0, -13, 1.65],
  [7.2, -12.4, 1.8],
  [11, -10, 2.3],
  [9.8, -5.8, 1.5],
  [8.1, 2, 1.25],
  [3.2, 11, 1.6],
  [11.8, 12, 2.55],
  [16.8, 8.2, 1.5],
  [23.6, 11, 2.1],
  [22.9, -3.4, 1.9],
  [17.5, -7, 2.2],
  [22, -11, 2.3],
  [15, -13, 1.35],
].map(([x, z, radius]) => ({ x, z, radius }))

export function terrainError(p: Point) {
  if (
    !Number.isFinite(p.x) ||
    !Number.isFinite(p.z) ||
    Math.abs(p.x) > bounds.x ||
    Math.abs(p.z) > bounds.z
  ) {
    return 'Outside the reef'
  }
  if (Math.hypot(p.x - entry.x, p.z - entry.z) < 1.9 || Math.hypot(p.x - seed.x, p.z - seed.z) < 2) {
    return 'Keep the gate and seed clear'
  }
  if (reefs.some((r) => Math.hypot(p.x - r.x, p.z - r.z) < r.radius + 0.33)) {
    return 'Move off the rocks'
  }
  return null
}

export function floorDrop(x: number, z: number) {
  return Math.max(0, Math.abs(x) - 28, Math.abs(z) - 17) ** 1.5 * 0.17
}
