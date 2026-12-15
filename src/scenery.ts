import * as T from 'three'
import type { Reef } from './layout.ts'
import { createWorld } from './world.ts'
import { createTemple } from './temple.ts'
import { createGarden } from './garden.ts'

// Keep the renderer, water pass and pooled actors alive across the expedition.
// Only these roots belong to the terrain. Actor geometry can be shared by
// portraits, the title garden and the next battle.
export function createScenery(scene: T.Scene, map: Reef) {
  const start = scene.children.length
  const world = createWorld(scene, map)
  const temple = createTemple(scene, map)
  const garden = createGarden(scene, map)
  const roots = scene.children.slice(start)

  function update(time: number, distance: number, growth: number) {
    world(time, distance)
    temple(time)
    garden.update(time, growth)
  }

  function dispose() {
    const materials = new Set<T.Material>()
    const textures = new Set<T.Texture>()
    const geometries = new Set<T.BufferGeometry>()

    for (const root of roots) {
      root.removeFromParent()
      root.traverse(object => {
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
      texture.dispose()
    }
    garden.dispose()
  }

  return { map, update, world, dispose, onRock: garden.onRock }
}
