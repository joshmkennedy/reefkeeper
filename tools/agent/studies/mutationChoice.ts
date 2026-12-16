// Sample actual competing picks. Do not filter on a win, a trigger or a
// particular wallet. Include failed approaches to the draft in the output.
import { parseArgs } from 'node:util'
import { currentCombatVersion, isCombatVersion } from '../../../src/expeditionTypes.ts'
import type { Opener } from '../../../src/species.ts'
import { check } from '../play.ts'
import { branch, purchasePlan, screen, type Matchup } from './bloomStudy.ts'

export const matchups: (Matchup & { opener: Opener })[] = [
  { opener: 'coral', recruits: ['anemone', 'spore'], cards: ['pressureBloom', 'giantBloom'] },
  { opener: 'drum', recruits: ['clam', 'reed'], cards: ['pearlGuide', 'risingCrest'] },
  { opener: 'urchin', recruits: ['sponge', 'maw'], cards: ['brittleShell', 'giantBite'] },
  { opener: 'coral', recruits: ['orchid', 'veil'], cards: ['reefPerfume', 'mirrorFan'] },
  { opener: 'drum', recruits: ['clam', 'spore'], cards: ['shellRhythm', 'overdrive'] },
  { opener: 'urchin', recruits: ['sponge', 'reed'], cards: ['refraction', 'prismStrike'] },
  { opener: 'coral', recruits: ['anemone', 'maw'], cards: ['riptide', 'deepHold'] },
  { opener: 'drum', recruits: ['veil', 'reed'], cards: ['afterbeat', 'counterpoint'] },
  { opener: 'urchin', recruits: ['orchid', 'reed'], cards: ['wideWake', 'undertow'] },
]

if (import.meta.main) {
  const string = { type: 'string' } as const
  const flag = { type: 'boolean', default: false } as const
  const { values } = parseArgs({ options: {
    group: string, count: string, version: string, reinforce: string, mute: flag, swap: flag,
  } })
  const group = values.group ?? 'pilot'
  const version = Number(values.version ?? currentCombatVersion)
  const count = Number(values.count ?? 8)
  check(isCombatVersion(version) && version >= 19, 'Use combat version 19 or later')
  check(Number.isSafeInteger(count) && count > 0, 'Choose a positive count per matchup')
  const plan = purchasePlan(false, values.reinforce ?? '5')

  for (const pair of matchups) {
    const { seeds } = screen(pair.opener, 70000, count, group, pair, version)
    check(seeds.length === count, 'Too few matching draws for ' + pair.cards[0])
    for (const [i, seed] of seeds.entries()) {
      const spread = (i % 2 === 1) !== values.swap
      const result = branch(pair.opener, seed, spread ? 'spread' : 'compact', i % 4 < 2 ? 'mixed' : 'even',
        plan, pair, version, values.mute)
      console.log(JSON.stringify({ group, version, muted: values.mute, cards: pair.cards, recruits: pair.recruits, ...result }))
    }
  }
}
