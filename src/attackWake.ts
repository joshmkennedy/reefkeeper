import * as T from 'three'

// Moving sheets of water behind the attack fronts. Every strip shares one
// draw call. The leading and trailing edges can fade independently.
export function attackWake(scene: T.Object3D) {
  const capacity = 4096
  const positions = new T.BufferAttribute(new Float32Array(capacity * 3), 3)
  const colors = new T.BufferAttribute(new Float32Array(capacity * 4), 4)
  const triangles = new T.BufferAttribute(new Uint16Array(capacity * 3), 1)
  for (const attribute of [positions, colors, triangles]) {
    attribute.setUsage(T.DynamicDrawUsage)
  }

  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', positions)
  geometry.setAttribute('color', colors)
  geometry.setIndex(triangles)
  const material = new T.MeshBasicMaterial({
    vertexColors: true, transparent: true, side: T.DoubleSide,
    blending: T.AdditiveBlending, depthWrite: false,
  })
  material.forceSinglePass = true
  const mesh = new T.Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.visible = false
  scene.add(mesh)

  let vertices = 0
  let indices = 0
  let start = 0

  function begin() {
    start = vertices
  }

  function edge(lip: T.Vector3, tail: T.Vector3, color: T.Color, opacity: number, trailing = 0) {
    if (vertices >= capacity) {
      return
    }
    const i = vertices
    positions.setXYZ(i, lip.x, lip.y, lip.z)
    positions.setXYZ(i + 1, tail.x, tail.y, tail.z)
    colors.setXYZW(i, color.r, color.g, color.b, opacity)
    colors.setXYZW(i + 1, color.r, color.g, color.b, trailing)
    vertices += 2

    if (i !== start) {
      const index = triangles.array
      index[indices++] = i - 2
      index[indices++] = i - 1
      index[indices++] = i
      index[indices++] = i
      index[indices++] = i - 1
      index[indices++] = i + 1
    }
  }

  function upload(attribute: T.BufferAttribute, count: number) {
    attribute.clearUpdateRanges()
    attribute.addUpdateRange(0, count * attribute.itemSize)
    attribute.needsUpdate = true
  }

  function flush() {
    mesh.visible = indices > 0
    geometry.setDrawRange(0, indices)
    if (mesh.visible) {
      upload(positions, vertices)
      upload(colors, vertices)
      upload(triangles, indices)
    }
    vertices = indices = start = 0
  }

  return { begin, edge, flush }
}
