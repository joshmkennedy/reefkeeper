import type { ReefId } from './expeditionTypes.ts'

export let sceneReef: ReefId | undefined

export let sceneChart: 1 | 2 | 3 = 3

export function selectScene(reef: ReefId, chart: 1 | 2 | 3 = 3) {
  sceneChart = chart
  sceneReef = reef
}
