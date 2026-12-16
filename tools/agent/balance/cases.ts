import type { ReefId } from '../../../src/expeditionTypes.ts'
import type { Species, Target } from '../../../src/game.ts'
import type { CatalystId } from '../../../src/lineage.ts'
import type { MutationId, SupportId } from '../../../src/mutations.ts'
import type { Opener } from '../../../src/species.ts'
import type { Formation, Spending } from '../pace.ts'

type Conditions = {
  seed: number
  opener?: Opener
  layout: Formation
  // In an expedition these are preferences. Isolated reefs guarantee the rotation.
  plants: Species[]
}

export type ReefCase = Conditions & {
  reef: ReefId
  pearls?: number
  health?: number
  mutations?: MutationId[]
  supports?: SupportId[]
  skipBuying?: number[]
  spending?: Spending
  upgradeFirst?: { wave: number; plantId: number }
  target?: [Species, Target]
  opening?: [Species, number, number, (1 | 2 | 3)?][]
}

type ExpeditionCase = Conditions & {
  reef: 'expedition'
  catalysts?: CatalystId[]
  shop: 'save' | 'early' | 'skip'
  crownLayout?: Formation
}

export type Scenario = { id: string; question: string } & (ReefCase | ExpeditionCase)

const cases: Scenario[] = []

function add(id: string, question: string, setup: ReefCase | ExpeditionCase) {
  cases.push({ id, question, ...setup })
}

const temple: ReefCase = { reef: 'temple', seed: 106, layout: 'compact', plants: ['coral'] }
add('temple-coral', 'How much room does an ordinary Coral opening leave?', temple)
for (const opener of ['drum', 'urchin'] as const) {
  add('temple-' + opener, 'How does switching the opener change the same Temple defense?', {
    ...temple, opener, plants: [opener],
  })
}
add('temple-wait', 'Can the same board save through waves seven to nine?', { ...temple, skipBuying: [7, 8, 9] })
for (const spending of ['rush', 'even', 'wide'] as const) {
  add('temple-' + spending, 'Should the first Coral reach level three before buying another?', { ...temple, spending })
}

const teams: Record<string, Species[]> = {
  coral: ['coral'],
  original: ['coral', 'anemone', 'spore'],
  hold: ['coral', 'maw', 'clam'],
  pierce: ['coral', 'sponge', 'reed'],
  gather: ['coral', 'orchid', 'veil'],
}
const budgets = { kelp: 135, ember: 165, mirror: 196, crown: 223 }
for (const reef of ['kelp', 'ember', 'mirror', 'crown'] as const) {
  const base = { reef, seed: 106, pearls: budgets[reef], layout: 'compact' } as const
  for (const [name, plants] of Object.entries(teams)) {
    add(reef + '-' + name, 'Which teams survive the same budget, layout policy and draw?', { ...base, plants })
  }
  const hold = { ...base, plants: teams.hold }
  add(reef + '-spread', 'Does covering more lanes beat concentrating the hold team?', { ...hold, layout: 'spread' })
  add(reef + '-draw', 'Which leaks change on the opposite opening draw?', { ...hold, seed: 2147483754 })

  if (reef === 'ember' || reef === 'crown') {
    for (const spending of ['rush', 'even', 'wide'] as const) {
      add(reef + '-original-' + spending, 'Should the original trio concentrate upgrades or invest evenly?', {
        ...base, plants: teams.original, spending,
        ...(reef === 'crown' && { pearls: 294, layout: 'spread', seed: 2147483754 }),
      })
    }
    for (const layout of ['compact', 'spread', 'pairs', 'gate'] as const) {
      const pearls = reef === 'ember' ? 165 : 294
      add(reef + '-partners-' + layout, 'Should Coral and Sponge share a bend while Clam and Snapreed cover another?', {
        ...base, layout, pearls, plants: ['coral', 'sponge', 'clam', 'reed'],
      })
    }
  }
  if (reef === 'kelp' || reef === 'ember') {
    const specialist: ReefCase = { ...base, plants: ['veil', 'anemone'] }
    add(reef + '-veil', 'How far can Veil and Tide go without planting Coral?', specialist)
    add(reef + '-fan', 'Does Mirror Fan change the specialist’s stopping point?', { ...specialist, mutations: ['mirrorFan'] })
  }
  if (reef === 'kelp') {
    add('kelp-wait', 'What happens if the hold team saves through waves five and six?', { ...hold, skipBuying: [5, 6] })
  }
  if (reef === 'ember') {
    for (const layout of ['compact', 'spread', 'pairs', 'gate'] as const) {
      add('ember-false-start-' + layout, 'Which First-priority openings look safe and then leak on the southern rim?', {
        ...base, seed: 1, layout, plants: teams.original,
      })
    }
    for (const priority of ['strong', 'last'] as const) {
      add('ember-' + priority, 'Does changing only Pod priority from First matter?', {
        ...base, plants: teams.original, target: ['spore', priority],
      })
    }
    add('ember-bite', 'Can Giant Bite change the hold team’s leaks?', { ...hold, mutations: ['giantBite'] })
  }
  if (reef === 'mirror') {
    // Five successful sites reconstructed from the December 14 playtest.
    const opening: ReefCase = {
      ...base, pearls: 147, plants: ['coral', 'clam'], mutations: ['pearlFeast'],
      opening: [['coral', -2.69, 2.26], ['coral', 3.84, 2.4], ['coral', 3.26, 0.55],
        ['clam', -4.41, -3.17], ['clam', 3.38, -4.25]],
    }
    add('mirror-bend', 'Can a known five-plant bend still defend the shared approach?', opening)
    add('mirror-bend-draw', 'Does the same bend survive the other opening?', { ...opening, seed: 2147483754 })
  }
  if (reef === 'crown') {
    for (const layout of ['compact', 'pairs', 'gate'] as const) {
      add('crown-original-' + layout, 'Does the same 285-pearl opening cover three approaches?', {
        ...base, plants: teams.original, layout, pearls: 294,
      })
    }
    for (const layout of ['compact', 'spread'] as const) {
      add('crown-rich-' + layout, 'Does arriving with 294 pearls change which layout works?', { ...hold, layout, pearls: 294 })
    }
    for (const seed of [106, 2147483754]) {
      add('crown-original-' + seed, 'Does the original trio still reach the deep waves on the same purse?', {
        ...base, seed, plants: teams.original, layout: 'spread', pearls: 294,
      })
    }
  }
}

// Hold the opening purse, shop supports and draw fixed within each comparison.
const crown = { reef: 'crown', seed: 2868241835, layout: 'compact' } as const
for (const [id, plants] of Object.entries({ alone: ['coral'], mixed: ['coral', 'coral', 'anemone'] } satisfies Record<string, Species[]>)) {
  add('crown-stormcoil-' + id, 'Can the original four Coral mutations handle the electric eels with or without a partner?', {
    ...crown, plants, pearls: 363, supports: ['power', 'reach', 'haste'],
    mutations: ['patientHunter', 'longArc', 'forkedDischarge', 'stormRelay'],
  })
  for (const layout of ['compact', 'spread'] as const) {
    add('crown-overcharge-' + id + '-' + layout, 'Does adding Overcharge let Coral bypass the Stormcoil shield without a recruit?', {
      ...crown, layout, plants, pearls: 363, supports: ['power', 'reach', 'haste'],
      mutations: ['patientHunter', 'longArc', 'forkedDischarge', 'stormRelay', 'overcharge'],
    })
  }
}

// The same school, purse and formation let the two new chance effects
// compete with existing cards. One schedule is a regression check only.
for (const [id, cards] of [
  ['refresh', ['deepSaturation']], ['spread', ['feverTide']], ['share', ['reefPerfume']],
] as const) {
  add('crown-venom-' + id, 'Which poison effect reaches swimmers in a second lane?', {
    ...crown, pearls: 380, plants: ['coral', 'orchid', 'veil'], mutations: [...cards],
  })
}

for (const card of ['seedBank', 'burningSpore'] as const) {
  add('crown-spore-' + card, 'Does lingering damage change the result when slowed schools cross the blast?', {
    ...crown, pearls: 380, plants: ['coral', 'anemone', 'spore'], mutations: [card],
  })
}

for (const [id, plants, pair] of [
  ['pierce', ['coral', 'clam', 'reed'], ['pearlFeast', 'risingCrest']],
  ['blast', ['coral', 'anemone', 'spore'], ['pressureBloom', 'deepHold']],
] as const) {
  const team: ReefCase = { ...crown, plants: [...plants], pearls: 380, supports: ['reach', 'power'] }
  const question = 'What changes when the same team invests in its recruits instead of Coral?'
  add('crown-' + id + '-base', question, team)
  add('crown-' + id + '-arc', question, { ...team, mutations: ['patientHunter', 'stormRelay'] })
  add('crown-' + id + '-pair', question, { ...team, mutations: [...pair] })
}

for (const seed of [80, 313, 2147483754]) {
  for (const shop of ['early', 'save', 'skip'] as const) {
    add('voyage-' + seed + '-' + shop, 'What does buying early, saving for later, or skipping shops change on this draw?', {
      reef: 'expedition', seed, layout: 'compact', plants: teams.hold, shop,
    })
  }
}

// Keep the same purchases through Mirror, then vary coverage on the three approaches.
for (const crownLayout of ['compact', 'spread'] as const) {
  add('voyage-stormcoil-' + crownLayout, 'Can a team seeking Tide and Spore cover every Stormcoil when a recruit misses?', {
    reef: 'expedition', seed: 2147483754, layout: 'compact', plants: teams.original, shop: 'early', crownLayout,
  })
}

// Preserve the older draw above even when one of its recruits misses.
for (const crownLayout of ['compact', 'spread'] as const) {
  add('voyage-trio-' + crownLayout, 'Does Crown formation matter with Tide and Spore both recruited before Kelp?', {
    reef: 'expedition', seed: 17, layout: 'compact', plants: teams.original, shop: 'early', crownLayout,
  })
}

export const scenarios: readonly Scenario[] = cases
