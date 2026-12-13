import type * as T from 'three'
import { Surface, scales, type Point } from '../marine.ts'
export function list<A>(n: number, fn: (t: number, i: number) => A) {
  return Array.from({ length: n }, (_, i) => fn(i / (n - 1), i))
}
type Samples = number | number[]
export function tube(
  m: Surface,
  path: Point[],
  r: Samples,
  c: Samples,
  glow: Samples = 0.1,
  segments = 9,
  flat = 1,
) {
  const pick = (x: Samples, i: number) => (Array.isArray(x) ? x[i] : x)
  m.sweep(
    path.map((p, i) => [p, pick(r, i), pick(c, i), pick(glow, i), pick(r, i) * flat]),
    segments,
  )
}
export function thorn(
  m: Surface,
  a: Point,
  b: Point,
  h: Point,
  r: number,
  c: number,
  tip: number,
  light = 0.41,
) {
  tube(m, [a, b, h], [r, r * 0.64, 0.0001], [c, c, tip], [0.1, 0.17, light], 8)
}

export function mesh(root: T.Group, key: string, surface: Surface, drift?: Parameters<Surface['mesh']>[1]) {
  const part = surface.mesh(scales, drift)
  part.name = key
  root.add(part)
  return part
}
