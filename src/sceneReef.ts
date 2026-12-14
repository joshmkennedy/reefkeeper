import type { ReefId } from './expeditionTypes.ts'

export let sceneReef: ReefId | undefined

export let previousChart = false

export function selectScene(reef: ReefId, previous = false) {
  previousChart = previous
  sceneReef = reef
}
