import type { EnemyKind, Variant } from './game.ts'
import { currentCombatVersion, type CombatVersion, type ReefId, type ShortReefId } from './expeditionTypes.ts'
import { school, schools, wavePlans, lateWaves } from './schools.ts'
import { isOpener, species, type Species } from './species.ts'
import { seeded32 } from './random.ts'
import { stageFor, stormcoilStage, type Stage } from './enemies/progression.ts'

// Preserve the original IDs for existing saves and stand-alone simulations.
export const expeditionEncounters: Record<ShortReefId, number[]> = {
  temple: [1, 2],
  kelp: [2, 3, 4],
  ember: [3, 4, 5],
}

const currents = { temple: 0, kelp: 0x72656566, ember: 0x72696d73, mirror: 0x73686f61, crown: 0x64656570 }

export const arcResistance = 0.9

export function stormcoilResistance(kind: Species, version: CombatVersion) {
  if (kind === 'coral') {
    return arcResistance
  }
  return version >= 14 && isOpener(kind) ? 0.8 : 0
}

export function swimmerStage(kind: EnemyKind, variant: Variant, reef: ReefId, version: CombatVersion, schoolId: number) {
  if (version >= 9 && kind === 'eel' && variant === 'large') {
    return schools[schoolId]?.largeEelStage ?? stageFor[reef]
  }
  return stageFor[reef]
}

export function startsShielded(kind: EnemyKind, stage: Stage, version: CombatVersion, wave: number) {
  if (kind !== 'eel' || stage !== stormcoilStage) {
    return false
  }
  // Only archived version 8 expeditions delayed the shield until wave six.
  return version === 8 ? wave >= 6 : version >= 9
}

function hasVisitingStormcoils(id: number) {
  return schools[id]?.largeEelStage === stormcoilStage
}

export function stormcoilVisit(reef: ReefId) {
  const opening = wavePlans[reef].findIndex(options => options.some(hasVisitingStormcoils))
  if (opening >= 0) {
    return opening + 1
  }
  const index = lateWaves[reef].findIndex(hasVisitingStormcoils)
  return index < 0 ? undefined : wavePlans[reef].length + index + 1
}

export function stormcoilWarning(reef: ReefId, version: CombatVersion, schoolId?: number, roster: readonly Species[] = ['coral']) {
  const starter = roster.find(isOpener)
  if (!starter || !stormcoilResistance(starter, version)) {
    return ''
  }
  const resistance = stormcoilResistance(starter, version)
  const effect = `resist ${resistance * 100}% of ${species[starter].name} damage until another species hits them.`
  if (stageFor[reef] === stormcoilStage && version >= 8) {
    return (version === 8 ? 'From wave 6, ' : '') + 'Stormcoil eels ' + effect
  }
  if (version >= 9) {
    if (schoolId !== undefined) {
      return hasVisitingStormcoils(schoolId) ? 'The large Stormcoils ' + effect : ''
    }
    const wave = stormcoilVisit(reef)
    if (wave) {
      return `Wave ${wave} · Large Stormcoils ${effect}`
    }
  }
  return ''
}

// A saved wave includes its remaining queue. Keep previous schedules for
// the entire voyage, including reefs the player has yet to visit.
const beforeVersion16: Record<number, number> = { 98: 93, 99: 94 }
const beforeVersion15: Record<number, number> = { ...beforeVersion16, 97: 81 }
const beforeVersion7: Record<number, number> = { ...beforeVersion15, 95: 72, 96: 77 }
const beforeVersion5: Record<number, number> = {
  ...beforeVersion7,
  85: 61, 86: 62, 87: 63, 88: 28, 89: 29, 90: 65, 91: 66, 92: 67, 98: 68, 99: 69,
}

export function waveCountFor(reef: ReefId, version: CombatVersion) {
  if (version < 3 && reef !== 'mirror' && reef !== 'crown') {
    return expeditionEncounters[reef].length
  }
  return wavePlans[reef].length + (version >= 4 ? lateWaves[reef].length : 0)
}

// Draw once per wave from a dedicated stream. Purchases and reloads cannot
// reroll the current or the remaining schools.
export function reefEncounters(reef: ReefId, seed: number, version = currentCombatVersion) {
  const random = seeded32(seed ^ currents[reef])
  if (version >= 3 || reef === 'mirror' || reef === 'crown') {
    const opening = wavePlans[reef].map(options => options[Math.floor(random() * options.length)])
    const plan = version >= 4 ? opening.concat(lateWaves[reef]) : opening
    if (version >= 16) {
      return plan
    }
    const previous = version < 5 ? beforeVersion5 : version < 7 ? beforeVersion7 :
      version < 15 ? beforeVersion15 : beforeVersion16
    return plan.map(id => previous[id] ?? id)
  }

  if (reef === 'temple') {
    return [1, 15]
  }

  const pairs = reef === 'kelp' ? [[2, 6], [3, 7], [4, 8]] : [[9, 10], [11, 12], [13, 14]]
  return pairs.map(([a, b]) => random() < 0.5 ? a : b)
}

export type Spawn = { at: number; kind: EnemyKind; variant: Variant; routeIndex: number }

// IDs are stored in checkpoints. Keep the original five schools intact.
export const allEncounters = [1, 2, 3, 4, 5] as const
const encounters: Record<number, ReturnType<typeof school>> = {
  1: school(1.25,
    ['dart', 5, 0.9],
    ['dart', 5, 0.75, 2],
  ),
  2: school(1.9,
    ['jelly', 6, 0.48],
    ['puffer', 5, 0.85, 1],
    ['jelly', 6, 0.46, 2],
  ),
  3: school(3.1,
    ['crab', 2, 1.9],
    ['eel', 6, 0.7, 2],
    ['jelly', 7, 0.48],
    ['crab', 2, 1.65, 1],
  ),
  4: school(4.7,
    ['dart', 8, 0.65, 2],
    ['manta', 3, 1.1, 1],
    ['jelly', 9, 0.4, 3],
    ['eel', 7, 0.56, 2],
  ),
  5: school(7,
    ['crab', 4, 1.4, 1],
    ['manta', 2, 1.05, 1],
    ['jelly', 8, 0.36, 2],
    ['puffer', 6, 0.65, 2],
    ['eel', 7, 0.6, 2],
    ['dart', 6, 0.5, 2],
  ),
  // Kelp. A slow front can be overtaken on the return, while fast openers
  // can outrun the following school. Counts are visible before planting.
  6: school(1.9,
    ['puffer', 4, 0.84, 1],
    ['dart', 7, 0.48, 2],
    ['jelly', 6, 0.46, 2],
  ),
  7: school(3.1,
    ['crab', 3, 1.5, 1],
    ['dart', 7, 0.56, 2],
    ['puffer', 4, 0.72, 1],
    ['eel', 3, 0.6],
  ),
  8: school(4.7,
    ['dart', 8, 0.65, 2],
    ['manta', 3, 1.1, 1],
    ['puffer', 9, 0.4, 3],
    ['eel', 7, 0.56, 2],
  ),
  // Ember. Commit whole packs to opposing rims. Unassigned packs still
  // split at the fork. The route mix changes even on the same expedition.
  9: school(2.25,
    ['crab', 5, 0.88, 2, 'north'],
    ['manta', 2, 0.72, 1, 'south'],
    ['eel', 8, 0.47, 2, 'south'],
    ['jelly', 6, 0.34, 2, 'north'],
  ),
  10: school(2.25,
    ['eel', 6, 0.36, 2, 'north'],
    ['crab', 6, 0.7, 2, 'south'],
    ['puffer', 5, 0.45, 2, 'north'],
    ['dart', 4, 0.28, 1, 'south'],
  ),
  11: school(3.15,
    ['manta', 4, 0.8, 1, 'south'],
    ['jelly', 9, 0.4, 2, 'south'],
    ['eel', 8, 0.46, 3, 'north'],
    ['dart', 5, 0.44, 2],
    ['puffer', 5, 0.65, 1, 'north'],
  ),
  12: school(3.15,
    ['crab', 4, 0.95, 1, 'south'],
    ['manta', 2, 1, 1, 'north'],
    ['dart', 7, 0.41, 2],
    ['jelly', 9, 0.39, 2, 'north'],
    ['eel', 9, 0.53, 2, 'south'],
  ),
  13: school(4.45,
    ['crab', 8, 0.93, 3, 'north'],
    ['manta', 3, 0.83, 1, 'south'],
    ['jelly', 8, 0.38, 3, 'south'],
    ['puffer', 6, 0.58, 2, 'north'],
    ['eel', 6, 0.48, 2, 'north'],
    ['dart', 6, 0.43, 2],
  ),
  14: school(4.45,
    ['puffer', 6, 0.58, 2, 'south'],
    ['crab', 8, 0.93, 3, 'south'],
    ['eel', 6, 0.48, 2, 'north'],
    ['manta', 3, 0.83, 1, 'south'],
    ['jelly', 8, 0.38, 3, 'north'],
    ['dart', 6, 0.43, 2],
  ),
  // Temple's second school ends with a sprint past the puffers.
  15: school(2.05,
    ['jelly', 7, 0.46, 2],
    ['puffer', 5, 0.85, 1],
    ['dart', 5, 0.62, 1],
  ),
}

export function encounter(id: number) {
  const definition = schools[id] ?? encounters[id]
  if (!definition) {
    throw new RangeError('Unknown encounter')
  }

  return definition
}

// Kelp shares schools 3 and 4 with the original five-wave game. Both
// alternatives on the new reef use the same fresh-planting budget.
export function schoolHealth(id: number, kelp: boolean) {
  if (kelp && (id === 3 || id === 7)) {
    return 2.85
  }
  if (kelp && (id === 4 || id === 8)) {
    return 4.15
  }
  return encounter(id).hpScale
}

export function previewEncounter(id: number) {
  const { packs } = encounter(id)
  const counts = new Map<EnemyKind, { kind: EnemyKind; count: number; large: number }>()
  for (const [kind, count, , large = 0] of packs) {
    const pack = counts.get(kind) ?? { kind, count: 0, large: 0 }
    pack.count += count
    pack.large += large
    counts.set(kind, pack)
  }
  return [...counts.values()]
}

export function planWave(id: number, routes: number) {
  const { packs } = encounter(id)
  const spawns: Spawn[] = []
  let at = 0
  for (const [kind, count, gap, large = 0, lane, start] of packs) {
    at = start ?? at
    const fixed = lane === 'north' ? 0 : lane === 'south' ? 1 : lane
    for (let i = 0; i < count; i++) {
      const routeIndex = fixed !== undefined && fixed < routes ? fixed : spawns.length % routes
      spawns.push({ at, kind, routeIndex, variant: i >= count - large ? 'large' : 'standard' })
      at += gap
    }
    at += 1.25
  }
  return spawns.sort((a, b) => a.at - b.at)
}
