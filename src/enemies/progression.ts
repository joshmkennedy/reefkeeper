import type { EnemyKind } from '../game.ts'
import type { Reef } from '../layout.ts'

// Default forms. Individual schools can bring a visiting form.
export const stageFor = {
  temple: 0,
  kelp: 1,
  ember: 2,
  mirror: 3,
  crown: 4,
} as const satisfies Record<Reef['id'], number>

export type Stage = (typeof stageFor)[Reef['id']]
export const stormcoilStage = 4

const forms = {
  dart: [
    ['Reef Dart', 0.79],
    ['Needlefin', 0.88],
    ['Rakejaw', 0.95],
    ['Cindermaw', 1],
    ['Veilfang', 1.035],
  ],
  jelly: [
    ['Moon Jelly', 0.81],
    ['Sun Nettle', 0.85],
    ['Ember Crown', 0.93],
    ['Glass Widow', 0.96],
    ['The Watcher', 1],
  ],
  puffer: [
    ['Reef Puffer', 0.84],
    ['Tiger Burr', 0.89],
    ['Blastcap', 0.935],
    ['Shardback', 0.96],
    ['Blight Maw', 1],
  ],
  eel: [
    ['Reef Eel', 0.84 * 0.64],
    ['Ribbon Eel', 0.89 * 0.64],
    ['Emberjaw', 0.935 * 0.64],
    ['Bone Eel', 0.96 * 0.64],
    ['Stormcoil', 0.64],
  ],
  crab: [
    ['Reef Crab', 0.84],
    ['Sunclaw', 0.9],
    ['Bell Thief', 0.95],
    ['Thornback', 1.07],
    ['Caldera King', 1.19],
  ],
  manta: [
    ['Reef Manta', 0.76],
    ['Moonveil', 0.79],
    ['Basilisk Ray', 0.81],
    ['Omenwing', 0.84],
    ['Night Choir', 0.87],
  ],
} as const

export function enemyForm(kind: EnemyKind, map: Reef, stage: Stage = stageFor[map.id]) {
  const [name, size] = forms[kind][stage]
  return { stage, name, size }
}
