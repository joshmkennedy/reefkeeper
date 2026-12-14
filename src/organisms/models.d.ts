import type { Group } from 'three'

export function createModel(index: number, combat?: boolean, stage?: number): {
  root: Group
  pose: (phase: number, active: boolean) => void
  name: string
}

export function createCombatModel(index: number, stage: number): ReturnType<typeof createModel>
