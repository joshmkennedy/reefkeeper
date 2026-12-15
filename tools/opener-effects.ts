import * as T from 'three'
import type { Form, Tint } from '../src/openers/tissue.ts'

const axis = new T.Vector3(0, 1, 0)
const { sin, cos } = Math

// A transparent sleeve of water connects the spray. Its travelling ridges
// catch a thin white reflection while the center stays translucent.
function waterCore() {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { phase: { value: 0 } },
    vertexShader: `
      uniform float phase;
      varying vec2 tex;
      varying float glancing;
      void main(){
        tex = uv;
        vec3 p = position;
        float y = 27.*uv.y-17.*phase;
        p.xz *= 1.+.11*sin(y+12.56*uv.x)+.08*sin(.68*y);
        glancing = abs(dot(normalize(normalMatrix*normal), normalize(-(modelViewMatrix*vec4(p,1.)).xyz)));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
      }`,
    fragmentShader: `
      uniform float phase;
      varying vec2 tex;
      varying float glancing;
      void main(){
        float rib = .5+.5*sin(50.*tex.x+3.*sin(10.*tex.y-phase*9.)+phase*4.);
        float glint = pow(rib,5.)+.86*pow(1.-glancing,2.);
        vec3 pigment = vec3(.008,.52,.64) + glint*vec3(.32,1.46,1.42);
        gl_FragColor = vec4(pigment,.56+.35*glint);
      }`,
  })
  return new T.Mesh(new T.CylinderGeometry(0.38, 1, 1, 16, 26, true), material)
}

// A single reusable stream of luminous segments per study. All coordinates
// are local to the model, including the first point on the moving anatomy.
export function effects(root: T.Group, form: Form, tint: Tint) {
  const spray = form === 'drum'
  const water = spray ? waterCore() : undefined
  if (water) {
    root.add(water)
  }
  const material = new T.MeshBasicMaterial()
  if (spray) {
    material.transparent = true
    material.depthWrite = false
    material.blending = T.AdditiveBlending
    material.opacity = 0.39
  }
  const mesh = new T.InstancedMesh(
    spray ? new T.SphereGeometry(1, 8, 6).scale(1, 0.5, 1) : new T.CylinderGeometry(1, 1, 1, 6),
    material,
    128,
  )
  mesh.frustumCulled = false
  root.add(mesh)
  const part = new T.Object3D()
  const diff = new T.Vector3()
  const start = new T.Vector3()
  const end = new T.Vector3()
  const offset = new T.Vector3()
  const bubble = new T.Vector3()
  const junction = new T.Vector3()
  const color = new T.Color()
  const ink =
    form === 'staghorn' ? 0xffa02a : form === 'drum' ? 0x27ffdc : tint === 'violet' ? 0xc58fff : 0x579dff

  function segment(p: T.Vector3, q: T.Vector3, width: number, intensity: number, white = false) {
    diff.subVectors(q, p)
    const length = diff.length()
    if (length < 0.0001) {
      return
    }
    part.position.lerpVectors(p, q, 0.5)
    part.quaternion.setFromUnitVectors(axis, diff.normalize())
    part.scale.set(width, length + width * 0.6, width)
    part.updateMatrix()
    mesh.setColorAt(mesh.count, color.setHex(white ? 0xdbffff : ink).multiplyScalar(intensity))
    mesh.setMatrixAt(mesh.count++, part.matrix)
  }

  return (from: T.Vector3, target: T.Vector3, age: number, charged: boolean, tips: T.Vector3[]) => {
    const duration = form === 'drum' ? 0.14 : form === 'comet' ? 0.195 : 0.19
    mesh.visible = age >= 0 && age < duration
    if (water) {
      water.visible = mesh.visible && age > 0
    }
    if (!mesh.visible) {
      return
    }
    mesh.count = 0
    const u = age / duration
    const fade = 1 - u ** 3
    if (form === 'staghorn') {
      junction.lerpVectors(from, target, 0.36)
      junction.y += 0.052 * sin(u * 10)
      const arc = (a: T.Vector3, b: T.Vector3, seed: number, width: number) => {
        start.copy(a)
        for (let j = 1; j <= 18; j++) {
          const f = j / 18
          const r = sin(Math.PI * f) * (0.048 + 0.042 * cos(7 * f + seed))
          end.lerpVectors(a, b, f)
          end.y += r * sin(seed + j * 4.8 + u * 6 + sin(j * 8) * 2)
          end.z += r * cos(seed + j * 2.36 - u * 7)
          segment(start, end, width * fade * (1 - 0.34 * f), 4.5 + 1.7 * sin(9 * f + 7 * u))
          if (width > 0.009 && j % 6 === 4) {
            offset.copy(end)
            for (let k = 0; k < 3; k++) {
              bubble.copy(offset)
              bubble.x += 0.041
              bubble.y += 0.074 * sin(j + seed + 0.7 * k + 4 * u)
              bubble.z += 0.038 * cos(j + k)
              segment(offset, bubble, 0.0048 * fade * (1 - k * 0.3), 2.5)
              offset.copy(bubble)
            }
          }
          start.copy(end)
        }
      }
      if (charged) {
        for (let i = 0; i < 3; i++) {
          arc(tips[i], junction, 5.2 * i, 0.009)
        }
      }
      arc(charged ? junction : from, target, 1.7, charged ? 0.016 : 0.01)
    } else if (water) {
      // A continuous, thinning jet, followed by drops of different sizes.
      const head = Math.min(1, u * 1.89)
      const tail = Math.max(0, (u - 0.48) * 1.92)
      water.position.lerpVectors(from, target, (head + tail) / 2)
      const width = 0.055 * fade
      water.scale.set(width, from.distanceTo(target) * (head - tail), width)
      water.quaternion.setFromUnitVectors(axis, diff.subVectors(target, from).normalize())
      water.material.uniforms.phase.value = u
      for (let i = 0; i < 104; i++) {
        const t = (i % 26) / 26
        const f = tail + (head - tail) * t
        const phase = i * 2.4 + u * 12
        const foam = i >= 26
        const spread = foam ? (0.055 + 0.109 * t) * sin(phase * 2.2) : 0.012
        const radius = fade * (foam ? 0.011 + 0.008 * cos(phase) : 0.014 - 0.009 * t)
        const length = foam ? radius * (1 + 0.51 * cos(i)) : 0.061
        start.lerpVectors(from, target, f)
        start.y += 0.022 * sin(f * Math.PI) + spread * sin(phase)
        start.z += spread * cos(phase)
        end.copy(start)
        end.x += length
        end.y += length * (0.31 + 0.1 * sin(phase))
        segment(start, end, radius, foam ? 2.1 : 0.95, foam && i % 4 === 0)
      }
    } else {
      // A hard, faceted needle with a fine white ridge.
      const head = Math.min(1, u * 1.68)
      const length = charged ? 0.43 : 0.34
      for (let i = 0; i < 24; i++) {
        const t = i / 24
        const f = Math.max(0, head - (1 - t) * length)
        start.lerpVectors(from, target, f)
        end.lerpVectors(from, target, Math.max(0, head - (1 - t - 1 / 24) * length))
        const w = (charged ? 0.021 : 0.014) * Math.min(1, t * 6) * (1 - t) * fade
        segment(start, end, w, 2.35)
        start.y += w * 0.82
        end.y += w * 0.79
        segment(start, end, 0.0037 * fade, 2, true)
      }
    }
    // A small crown of droplets spreads only at the impact, never around the base.
    const burst = form === 'staghorn' ? u : (u - 0.57) / 0.43
    if (burst > 0) {
      for (let j = 0; j < 16; j++) {
        offset.set(sin(j * 3.18), cos(j * 3.76), sin(j * 2.4)).multiplyScalar((charged ? 0.36 : 0.21) * burst)
        start.copy(target).add(offset)
        end.copy(start).addScaledVector(offset, 0.18)
        segment(start, end, 0.015 * (1 - burst), 2.4)
      }
    }
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true
    }
  }
}
