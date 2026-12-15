import * as T from 'three'
import { Surface, skin, type Point } from '../marine.ts'

export type Stage = 1 | 2 | 3
export type Form = 'staghorn' | 'drum' | 'comet'
export type Tint = 'sapphire' | 'violet'

export const { sin, cos, PI, pow } = Math
export const smooth = (x: number, start: number, end: number) => T.MathUtils.smoothstep(x, start, end)

export function line(a: Point, b: Point, t: number): Point {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
}

// Keep the game's four-channel pigment and add a thin backlit edge.
// Broad highlight lobes avoid single-pixel glints in the water pass.
export const tissue = skin(1, 0x35446c, 62)
const applySkin = tissue.onBeforeCompile
tissue.onBeforeCompile = (shader, renderer) => {
  applySkin.call(tissue, shader, renderer)
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `
    // Local rest coordinates keep the ridges attached through flexion.
    vec3 q = skinPosition * vec3(35., 25., 42.);
    float cell = sin(q.x+.8*sin(q.y))+cos(q.y+sin(q.z))+sin(q.z+cos(q.x));
    float ridge = exp(-5.*abs(cell));
    float fibre = sin(2.6*q.y+q.x+q.z+sin(q.z*1.7));
    float detail = 1. - smoothstep(.22,1.4,length(fwidth(q)));
    float fleck = smoothstep(1.91,2.5,cell) * detail;
    float gloss = max(0., dot(normal, normalize(vec3(.16,.64,.76))));
    outgoingLight *= (.58 + detail*(.074*fibre + .37*ridge) - .31*fleck);
    outgoingLight += vec3(.6,.83,.95)*.52*pow(gloss,80.);
    float edge = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)),0.,1.), 2.);
    float gleam = max(0.,dot(normal,normalize(vec3(-.32,.58,.76))));
    outgoingLight += (.026 + .52 * edge) * vColor.rgb + vec3(.35,.66,.79) *
      (.034 * edge + .066 * pow(gleam, 26.));
    #include <opaque_fragment>
  `,
  )
}

// Each anatomical pose is built once. GPU morphing carries normals and
// pigment with the skin. Instances share geometry but have independent weights.
export function poses(draw: (pose: number) => Surface, count: number) {
  const mesh = draw(0).mesh(tissue)
  const geo = mesh.geometry
  for (let i = 1; i <= count; i++) {
    const target = draw(i).mesh(tissue).geometry
    if (target.attributes.position.count !== geo.attributes.position.count) {
      throw Error('Mismatched opener poses')
    }
    for (const key of ['position', 'normal', 'color'] as const) {
      const morphs = (geo.morphAttributes[key] ??= [])
      morphs.push(target.getAttribute(key))
    }
  }
  mesh.updateMorphTargets()
  return mesh
}
