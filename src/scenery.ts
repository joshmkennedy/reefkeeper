import * as T from 'three'
import type { Reef } from './layout.ts'
import { createWorld } from './world.ts'
import { createTemple, type TempleData } from './temple.ts'
import { createGarden, type GardenData } from './garden.ts'

export type PreparedScenery = {
  garden: GardenData
  temple: TempleData
}

// Keep the renderer, water pass and pooled actors alive across the expedition.
// Only these roots belong to the terrain. Actor geometry can be shared by
// portraits, the title garden and the next battle.
export function createScenery(scene: T.Scene, map: Reef, prepared?: PreparedScenery) {
  const start = scene.children.length
  const world = createWorld(scene, map)
  const temple = createTemple(scene, map, prepared?.temple)
  const garden = createGarden(scene, map, prepared?.garden)
  const roots = scene.children.slice(start)

  function update(time: number, distance: number, growth: number, camera?: T.PerspectiveCamera) {
    world(time, distance)
    temple(time)
    garden.update(time, growth, camera)
  }

  function dispose() {
    scene.remove(...roots)
    releaseGraphics(roots)
  }

  return { map, update, world, dispose, onRock: garden.onRock, polyp: garden.polyp }
}

// During context loss, detach Three's GPU cleanup handlers while their
// context is still current. The same scene data can be uploaded on restore.
export function releaseGraphics(roots: T.Object3D[]) {
  const materials = new Set<T.Material>()
  const textures = new Set<T.Texture>()
  const geometries = new Set<T.BufferGeometry>()

  for (const root of roots) {
    root.traverse(object => {
      if (object instanceof T.InstancedMesh) {
        object.dispose()
      }
      if (object instanceof T.DirectionalLight) {
        object.shadow.dispose()
      }
      if (object instanceof T.Mesh || object instanceof T.Points || object instanceof T.Sprite) {
        if (!(object instanceof T.Sprite)) {
          geometries.add(object.geometry)
        }
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
          materials.add(material)
        }
        if (object.customDepthMaterial) {
          materials.add(object.customDepthMaterial)
        }
      }
    })
  }
  for (const material of materials) {
    for (const value of Object.values(material)) {
      if (value instanceof T.Texture) {
        textures.add(value)
      }
    }
    material.dispose()
  }
  for (const geometry of geometries) {
    geometry.dispose()
  }
  for (const texture of textures) {
    if (!texture.userData?.shared) {
      texture.dispose()
    }
  }
}
