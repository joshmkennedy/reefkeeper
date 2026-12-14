import * as T from 'three'

export const { sin, cos, PI, pow, abs } = Math
export const tau = 2 * PI
export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export const rgb = (hex) => new T.Color(hex)
export const mix = (a, b, t) => rgb(a).lerp(rgb(b), T.MathUtils.clamp(t, 0, 1))
export const smooth = (t, a, b) => T.MathUtils.smoothstep(t, a, b)
export const pulse = (t, a, b, c, d) => smooth(t, a, b) * (1 - smooth(t, c, d))

export function add(parent, item, x = 0, y = 0, z = 0) {
  parent.add(item)
  item.position.set(x, y, z)
  return item
}

export function joint(parent, ...xyz) {
  return add(parent, new T.Group(), ...xyz)
}

export function tissue(color, glow = 0, vertexColors = false) {
  return new T.MeshStandardMaterial({
    color,
    vertexColors,
    side: T.DoubleSide,
    roughness: 0.38,
    metalness: 0.09,
    emissive: glow,
    emissiveIntensity: 1.2,
  })
}

// A net of quads follows the local growth direction. Each sample can tint
// the tissue independently, including veining and contrasting distal edges.
function inGame(parent) {
  while (parent.parent) {
    parent = parent.parent
  }
  return parent.userData.combat
}

function ringCount(rows) {
  return Math.max(3, Math.ceil(rows * 0.58))
}

export function sheet(parent, rows, cols, point, tint, glow = 0, emission) {
  const combat = inGame(parent)
  if (combat) {
    rows = ringCount(rows)
    cols = Math.max(4, Math.ceil(cols * 0.58))
  }
  // The combat baker packs this into the same fourth color channel used by
  // the original three. Keep the studio's own lighting model independent.
  const radiance = combat && emission ? new Float32Array((rows + 1) * (cols + 1)) : null
  const pos = [],
    colors = [],
    faces = []
  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j <= cols; j++) {
      const u = i / rows,
        w = j / cols
      pos.push(...point(u, w).toArray())
      colors.push(...tint(u, w).toArray())
      if (radiance) {
        radiance[i * (cols + 1) + j] = emission(u, w)
      }
      if (i && j) {
        const k = i * (cols + 1) + j
        faces.push(k - cols - 2, k - cols - 1, k, k - cols - 2, k, k - 1)
      }
    }
  }

  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  if (radiance) {
    geo.setAttribute('radiance', new T.BufferAttribute(radiance, 1))
  }
  geo.setIndex(faces)
  geo.computeVertexNormals()
  const normals = geo.attributes.normal
  // At collapsed petal tips the edge triangles share a point. Use the
  // neighboring ring's normal for any vertices without a nonzero face.
  const n = v()
  for (let k = 0; k < normals.count; k++) {
    if (n.fromBufferAttribute(normals, k).lengthSq() < 0.5) {
      const neighbor = k + (k < normals.count / 2 ? cols + 1 : -cols - 1)
      n.fromBufferAttribute(normals, neighbor).normalize()
      if (!n.lengthSq()) {
        n.set(0, 1, 0)
      }
      normals.setXYZ(k, n.x, n.y, n.z)
    }
  }
  return add(parent, new T.Mesh(geo, tissue(0xffffff, glow, true)))
}

export function stalk(parent, path, width, color, glow = 0, steps = 18, sides = 7, emission) {
  const points = path.map((p) => (Array.isArray(p) ? v(...p) : p))
  const curve = new T.CatmullRomCurve3(points)
  const samples = inGame(parent) ? ringCount(steps) : steps
  const frames = curve.computeFrenetFrames(samples, false)
  const rings = curve.getPoints(samples)
  return sheet(
    parent,
    steps,
    sides,
    (u, w) => {
      const i = Math.round(u * samples)
      const r = typeof width === 'function' ? width(u) : width
      return rings[i]
        .clone()
        .addScaledVector(frames.normals[i], r * cos(tau * w))
        .addScaledVector(frames.binormals[i], r * sin(tau * w))
    },
    (u, w) => (typeof color === 'function' ? color(u, w) : rgb(color)),
    glow,
    emission,
  )
}

const sphere = new T.SphereGeometry(1, 16, 12)
const pearl = new T.SphereGeometry(1, 7, 5)
const pore = new T.SphereGeometry(1, 5, 4)
export function oval(parent, point, size, color, glow = 0) {
  const geometry = !inGame(parent) ? sphere : Math.max(...size) < 0.09 ? pore : pearl
  const mesh = add(parent, new T.Mesh(geometry, tissue(color, glow)), ...point)
  mesh.scale.set(...size)
  return mesh
}

export function vein(parent, point, radius, color, glow = 0, n = 16, emission) {
  return stalk(
    parent,
    Array.from({ length: n + 1 }, (_, i) => point(i / n)),
    radius,
    color,
    glow,
    n,
    5,
    emission,
  )
}

export function holdfast(parent, dark, light, radius = 0.74) {
  // In the reef a stationary rocky colony already covers the attachment.
  // Keep the studio roots out of the moving crown and its morph textures.
  if (inGame(parent)) {
    return
  }
  oval(parent, [0, 0.075, 0], [0.36, 0.16, 0.34], dark)
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4,
      r = radius * (0.64 + 0.36 * sin(4 * i) ** 2)
    const root = joint(parent)
    root.rotation.y = a
    stalk(
      root,
      [
        [0.03, 0.29, 0],
        [0.25, 0.11, 0.04],
        [0.65 * r, 0.06, -0.045],
        [r, 0.01, 0.035],
      ],
      (u) => 0.007 + 0.086 * (1 - u) ** 1.3,
      (u, w) => mix(dark, light, 0.15 + 0.6 * w * (1 - u)),
      0,
      10,
    )
  }
}

// Bend a blade around a curved midrib. Depth corrugation and turned edges
// give it a different silhouette in side and overhead views.
export function blade(
  parent,
  {
    axis,
    width,
    normal = v(0, 0, 1),
    curl = 0.1,
    ripple = 0.03,
    base,
    tip,
    rim,
    glow = 0,
    emission,
    twist = 0,
    midrib = true,
    teeth = 0,
    ribs = 0,
  },
) {
  const group = joint(parent)
  let row = -1
  const center = v(), side = v(), face = v()
  function point(u, w) {
    const s = 2 * w - 1
    if (row !== u) {
      row = u
      center.copy(axis(u))
      const t = axis(Math.min(u + 0.001, 1))
        .sub(axis(Math.max(0, u - 0.001)))
        .normalize()
      side.crossVectors(t, normal).normalize().applyAxisAngle(t, twist * u)
      face.crossVectors(side, t)
    }
    const dist = width(u)
    return center.clone()
      .addScaledVector(side, s * dist * (1 + teeth * (0.5 + 0.5 * cos(u * tau * 10))))
      .addScaledVector(
        face,
        dist * (curl * s * s + ripple * sin(u * 21 + s * 5) * s * s + 0.055 * cos(s * 14)),
      )
  }
  sheet(
    group,
    40,
    14,
    point,
    (u, w) => {
      const edge = abs(w * 2 - 1)
      const tissue = mix(base, tip, 0.13 + 0.74 * u + 0.11 * cos(22 * u + edge * 10))
      return tissue.lerp(rgb(rim), edge ** 7 * 0.89 + 0.08 * abs(sin(u * 32 + edge * 9)))
    },
    glow,
    emission,
  )
  if (midrib) {
    vein(
      group,
      (u) => point(u, 0.5),
      (u) => 0.005 + 0.014 * (1 - u),
      rim,
      glow,
      20,
    )
  }
  // Let fine ribs follow the actual curled tissue, including its ripple.
  // The tips tuck into the edge so no separate wire hangs in open water.
  for (let i = 0; i < ribs; i++) {
    const start = 0.12 + 0.61 * i / ribs
    for (const sign of [-1, 1]) {
      vein(
        group,
        (u) => point(start + 0.21 * u, 0.5 + sign * 0.48 * u ** 0.82),
        (u) => 0.012 - u * 0.006,
        (u) => mix(tip, rim, 0.27 + 0.67 * u),
        glow,
        9,
        (u) => 0.42 + u * 1.08,
      )
    }
  }
  return group
}
