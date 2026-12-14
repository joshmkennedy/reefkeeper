import { modelFile } from './stages.js'
import { writeFile, mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { AnimationMixer, Box3 } from 'three'
import { createModel, species } from './models.js'
import { clipsFor } from './clips.js'

// GLTFExporter uses the browser FileReader to read binary chunks.
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend()
  }
}

await mkdir('glb', { recursive: true })
const stages = process.argv.includes('--growth-only') ? [1, 3] : [1, 2, 3]
for (const stage of stages) {
  for (let i = 0; i < species.length; i++) {
    await exportModel(i, stage)
  }
}

async function exportModel(i, stage) {
  const { root, pose, name } = createModel(i, false, stage)
  const animations = clipsFor(root, pose)
  const data = await new GLTFExporter().parseAsync(root, { binary: true, animations })
  const decoded = await new GLTFLoader().parseAsync(data, '')
  assert.deepEqual(
    decoded.animations.map((c) => c.name),
    ['Idle', 'Ability'],
  )
  let triangles = 0
  decoded.scene.traverse((mesh) => {
    if (mesh.geometry) {
      triangles += mesh.geometry.index.count / 3
      for (const attribute of Object.values(mesh.geometry.attributes)) {
        assert.ok(attribute.array.every(Number.isFinite))
      }
    }
  })
  const mixer = new AnimationMixer(decoded.scene)
  for (const clip of decoded.animations) {
    assert.ok(clip.validate() && clip.tracks.length > 0)
    for (const track of clip.tracks) {
      const stride = track.getValueSize()
      const end = track.values.length - stride
      assert.ok(decoded.scene.getObjectByName(track.name.split('.')[0]))
      for (let j = 0; j < stride; j++) {
        const a = track.values[j],
          b = track.values[end + j]
        assert.ok(
          Math.abs(a - b) < 0.0001 || (stride === 4 && Math.abs(a + b) < 0.0001),
          track.name + ' loop discontinuity',
        )
      }
    }
    mixer.clipAction(clip).play()
    for (let tick = 0; tick <= 60; tick++) {
      mixer.setTime((clip.duration * tick) / 60)
      const box = new Box3().setFromObject(decoded.scene, true)
      assert.ok(!box.isEmpty() && box.max.length() < 7 && box.min.length() < 7)
    }
    mixer.stopAllAction()
  }
  const file = 'glb/' + modelFile(name, stage)
  await writeFile(file, new Uint8Array(data))
  console.log(
    file,
    triangles,
    'triangles',
    data.byteLength,
    'bytes',
    decoded.animations.map((c) => c.tracks.length),
  )
}
