import * as T from 'three'

const { sin, cos, floor, PI } = Math
const { smoothstep, lerp } = T.MathUtils
const maxLines = 256
const steps = 17
const vertexShader = `
attribute vec3 start;
attribute vec3 finish;
attribute vec2 power;
varying vec2 xy;
varying float extent;
varying float strength;
void main(){
  vec3 a=(modelViewMatrix*vec4(start,1.)).xyz;
  vec3 b=(modelViewMatrix*vec4(finish,1.)).xyz;
  float size=length(modelViewMatrix[0].xyz);
  vec2 d=b.xy-a.xy;
  float l=length(d);
  vec2 axis=l<.00001?vec2(1.,0.):d/l;
  // Below one pixel, keep the line smooth and scale its coverage with its width.
  float width=power.x*size;
  float radius=max(width,-a.z*.00085);
  extent=l/radius;
  strength=power.y*width/radius;
  xy=vec2(mix(-5.,extent+5.,position.x),5.*position.y);
  vec2 p=a.xy+radius*mat2(axis,vec2(-axis.y,axis.x))*xy;
  gl_Position=projectionMatrix*vec4(p,mix(a.z,b.z,position.x),1.);
}`
const fragmentShader = `
varying vec2 xy;
varying float extent;
varying float strength;
void main(){
  float end=xy.x-clamp(xy.x,0.,extent);
  float r=length(vec2(end,xy.y));
  float aa=clamp(fwidth(xy.y),.34,2.);
  float hot=1.-smoothstep(.72-aa*.46,.84+aa*.46,r);
  float sheath=exp(-r*r*.58);
  float haze=exp(-r*r*.138);
  vec3 color=hot*vec3(1.25,1.74,2.35)+sheath*vec3(.04,.89,1.66)+haze*vec3(.015,.14,.64);
  // Fade the overlapping caps so a join doesn't flare into a bead.
  gl_FragColor=vec4(color*strength*exp(-abs(end)*.95),1.);
}`
const material = new T.ShaderMaterial({
  vertexShader,
  fragmentShader,
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
  side: T.DoubleSide,
  forceSinglePass: true,
})
function hash(n: number) {
  const v = sin(n * 38.935 + 17.764) * 9758.423
  return v - floor(v)
}

// Pick a gauge once per discharge, then narrow continuously along the spine.
function taper(p: number) {
  return 1 - 0.79 * smoothstep(p, 0.035, 1)
}

// Each channel lasts for a fraction of a second. Its leader grows out from
// one spine, forks in open water, then discharges into the next contact.
export function stormcoilArcs(bones: T.Bone[], hinge: number, span: number) {
  const geo = new T.InstancedBufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0], 3))
  geo.setIndex([0, 1, 2, 2, 1, 3])
  function stream(name: string, width: number) {
    const attr = new T.InstancedBufferAttribute(new Float32Array(width * maxLines), width).setUsage(
      T.DynamicDrawUsage,
    )
    geo.setAttribute(name, attr)
    return attr
  }
  const start = stream('start', 3),
    finish = stream('finish', 3),
    power = stream('power', 2)
  const streams = [start, finish, power]
  const mesh = new T.Mesh(geo, material)
  mesh.name = 'discharge'
  mesh.frustumCulled = false
  let n = 0
  function line(a: T.Vector3, b: T.Vector3, r: number, light: number) {
    if (light < 0.006 || n >= maxLines) {
      return
    }
    start.setXYZ(n, a.x, a.y, a.z)
    finish.setXYZ(n, b.x, b.y, b.z)
    power.setXY(n, r, light)
    n++
  }
  const v = new T.Vector3()
  function anchor(out: T.Vector3, u: number, x: number, y: number) {
    const offset = Math.max(0, Math.min(1, u)) * (bones.length - 1)
    const lo = Math.min(bones.length - 2, floor(offset))
    const a = bones[lo],
      b = bones[lo + 1]
    const z = hinge - span * u
    out
      .set(x, y, z - hinge + (lo * span) / (bones.length - 1))
      .applyQuaternion(a.quaternion)
      .add(a.position)
    v.set(x, y, z - hinge + ((lo + 1) * span) / (bones.length - 1))
      .applyQuaternion(b.quaternion)
      .add(b.position)
    return out.lerp(v, offset - lo)
  }
  const points = Array.from({ length: steps + 1 }, () => new T.Vector3())
  const pa = new T.Vector3(),
    pb = new T.Vector3(),
    q = new T.Vector3(),
    r = new T.Vector3(),
    outward = new T.Vector3()
  function bolt(t: number, index: number, side: number, high: boolean) {
    const speed = high ? 0.935 : 1.205
    const lane = t * speed + (side < 0 ? 0 : 0.49) + (high ? 0.23 : 0) - index * 0.25
    const age = lane - floor(lane)
    const life = high ? 0.49 : 0.46
    if (age >= life) {
      return
    }
    const f = age / life
    const key = 27 * floor(lane) + index * 101 + side * 13 + (high ? 141 : 0)
    const from = index * 0.242 - 0.029 + 0.044 * hash(key)
    const to = Math.min(0.993, from + 0.243 + 0.111 * hash(key + 5))
    const a = high ? 1.18 + 0.23 * hash(key + 3) : 0.18 + 0.32 * hash(key + 3)
    const lean = 0.32 * sin(key + age * 5.8)
    const reach = (high ? 0.405 : 0.331) + 0.161 * hash(key + 7)
    const force = sin(PI * f) ** 0.68
    const head = smoothstep(f, 0, 0.32)
    const tail = smoothstep(f, 0.59, 1)
    const amount = (high ? 0.78 : 0.93) * smoothstep(f, 0, 0.14) * (1 - smoothstep(f, 0.56, 1))
    const phase = t * 17 + key
    const gauge = 0.55 + 1.33 * hash(key + 72) ** 1.3
    for (let j = 0; j <= steps; j++) {
      const u = j / steps
      const b = sin(u * PI) ** 0.65
      const jitter = hash(key + j * 13)
      const bend = a + lean * sin(4 * u) + 0.23 * sin(phase * 0.34 + 7 * u) + 0.235 * (jitter - 0.5)
      const p = lerp(from, to, u)
      const strength = 1 - 0.42 * p
      const h = (0.2 + 0.25 * Number(high)) * (1 - Math.max(0, p) ** 1.6)
      const arc =
        b *
        (reach * (0.29 + 0.71 * force) + 0.141 * (hash(key + j * 31) - 0.5) + 0.059 * sin(phase + j * 2.53))
      const radius = h + strength * arc
      const drift = b * (0.008 * sin(phase + j * 7.25) + 0.019 * (hash(j * 11 + key) - 0.5))
      anchor(points[j], p + drift, side * radius * cos(bend), radius * sin(bend) + 0.029 * sin(7 * p))
      if (!j) {
        continue
      }
      const light = amount * smoothstep(head - u, -0.115, 0.014) * (1 - smoothstep(tail - u, -0.1, 0.14))
      const pulse = 1 - 0.42 * smoothstep(Math.abs(u - f), 0.02, 0.48)
      const radiusAtJoint = (0.007 + 0.003 * pulse) * gauge * taper(p)
      line(points[j - 1], points[j], radiusAtJoint, light * pulse)
    }
    for (let l = 0; l < 3; l++) {
      const k = key + l * 78.1
      const joint = 3 + 4 * l + floor(3 * hash(k))
      const u = joint / steps
      const light = amount * smoothstep(head - u, -0.04, 0.17) * (1 - smoothstep(tail - u, -0.12, 0.09))
      const scale = taper(lerp(from, to, u))
      const forkWidth = scale * (0.39 + 0.46 * hash(k + 23)) * Math.sqrt(gauge)
      const angle = a + (l === 1 ? -1 : 1) * (0.36 + 0.94 * hash(k + 7))
      outward
        .set(side * cos(angle), sin(angle), -0.4 + 0.7 * hash(k + 11))
        .applyQuaternion(bones[floor(lerp(from, to, u) * (bones.length - 1))].quaternion)
      const len = (0.179 + 0.236 * hash(k + 3)) * force
      pa.copy(points[joint])
      for (let j = 1; j <= 5; j++) {
        const d = j / 5
        pb.copy(points[joint]).addScaledVector(outward, d * len)
        pb.x += 0.029 * sin(j * 2.46 + phase)
        pb.y += 0.033 * sin(k + phase - j * 3.6)
        pb.z += 0.041 * sin(k + j * 2.4 + phase * 0.48) - 0.088 * d
        line(pa, pb, (0.0105 - 0.007 * d) * forkWidth, light * (1.08 - 0.88 * d))
        pa.copy(pb)
      }
      // Tiny trailing ions drift out of the collapsing channel.
      const drift = smoothstep(f, 0.38, 1)
      q.copy(points[joint]).addScaledVector(outward, drift * (0.19 + 0.22 * hash(k + 6)))
      r.copy(q).addScaledVector(outward, 0.032 * drift)
      line(q, r, 0.014 * scale, drift * (1 - drift) * 2.1)
    }
  }
  function animate(t: number) {
    n = 0
    for (let i = 0; i < 4; i++) {
      bolt(t, i, -1, false)
      bolt(t, i, 1, false)
      bolt(t, i, i % 2 ? 1 : -1, true)
    }
    geo.instanceCount = n
    if (!n) {
      return
    }

    for (const attr of streams) {
      // An offscreen frame may still have a pending range. All active lines
      // are regenerated from the current pose, so replace the old range.
      attr.clearUpdateRanges()
      attr.addUpdateRange(0, n * attr.itemSize)
      attr.needsUpdate = true
    }
  }
  return { mesh, animate }
}
