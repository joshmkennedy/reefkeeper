import type { Reef } from './layout.ts'
import { buildGardenData } from './garden.ts'
import { buildTempleData } from './temple.ts'
import type { PreparedScenery } from './scenery.ts'

type Request = {
  id: number
  map: Reef
}

type Response = {
  id: number
  prepared: PreparedScenery
}

function collectBuffers(prepared: PreparedScenery) {
  const buffers = new Set<ArrayBuffer>()
  const add = (view?: ArrayBufferView) => {
    if (view?.buffer instanceof ArrayBuffer) {
      buffers.add(view.buffer)
    }
  }

  for (const tile of prepared.garden.tiles) {
    add(tile.index)
    add(tile.position)
    add(tile.normal)
    add(tile.color)
    add(tile.current)
    add(tile.flex)
    add(tile.colony)
  }
  add(prepared.garden.contacts.index)
  add(prepared.garden.contacts.position)
  add(prepared.garden.contacts.color)

  for (const batch of [prepared.temple.rock, prepared.temple.luminous]) {
    if (!batch) {
      continue
    }
    add(batch.position)
    add(batch.normal)
    add(batch.color)
    add(batch.uv)
  }
  add(prepared.temple.shadows.position)
  add(prepared.temple.shadows.normal)
  add(prepared.temple.shadows.uv)
  add(prepared.temple.shadows.index)

  return Array.from(buffers)
}

self.addEventListener('message', (event: MessageEvent<Request>) => {
  const { id, map } = event.data
  const prepared: PreparedScenery = {
    temple: buildTempleData(map),
    garden: buildGardenData(map),
  }
  const response: Response = { id, prepared }
  self.postMessage(response, { transfer: collectBuffers(prepared) })
})
