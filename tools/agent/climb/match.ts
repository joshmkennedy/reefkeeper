// Isolate the effect of a card swap from whether a player could find it.
import { parseArgs } from 'node:util'
import { keyedRandom } from '../../../src/random.ts'
import { type CombatVersion, type ReefId } from '../../../src/expeditionTypes.ts'
import { mutationInfo } from '../../../src/mutations.ts'
import type { Species } from '../../../src/species.ts'
import { invest, type Formation } from '../pace.ts'
import { Trial, check } from '../play.ts'
import { plans, type Plan } from './plans.ts'

// Legal alternative choices for the same species and budget. A control
// can win. Never choose it by looking at how well it did on that draw.
export const alternative = [
  ['patientHunter', 'breakingWave'], ['forkedDischarge', 'tidePool'],
  ['downbeat', 'needlepoint'], ['echoBeat', 'counterpoint'],
  ['patientAim', 'ambush'], ['prismStrike', 'twinSuns'],
  ['patientHunter', 'soloBloom'], ['downbeat', 'longStem'],
  ['splinter', 'mirrorFan'], ['forkedDischarge', 'breakingWave'],
  ['overdrive', 'downbeat'], ['patientAim', 'needlepoint'],
  ['forkedDischarge', 'longArc', 'breakingWave'], ['forkedDischarge', 'patientHunter', 'seedBank'],
  ['counterpoint', 'downbeat', 'splitShell'], ['downbeat', 'overdrive', 'mirrorFan'],
  ['fracture', 'afterglow', 'patientAim'], ['splinter', 'fracture', 'prismStrike'],
]

export function scenario(plan: Plan, seed: number, reef: ReefId, pearls: number, cards: string[], layout: Formation, combatVersion?: CombatVersion) {
  const team: Species[] = [plan.opener, ...plan.partners]
  const rotation = team.flatMap((k, i) => i && k !== 'reed' && k !== 'spore' ? [k, plan.opener] : [k])
  check(cards.every(id => mutationInfo(id)?.requires.every(k => team.includes(k))), 'Ineligible card on ' + plan.id)
  const trial = new Trial({ reef, seed, combatVersion, pearls, roster: team, mutations: cards, catalysts: [] })
  const { game } = trial.run
  const triggers: Record<string, number> = {}
  trial.onEvent = (event, fields) => {
    if (event === 'trigger') {
      const id = String(fields.ability)
      triggers[id] = (triggers[id] ?? 0) + 1
    }
  }
  const purchases: string[][] = []
  while (trial.phase === 'build' || trial.phase === 'reward') {
    if (trial.phase === 'reward') {
      const gift = ['haste', 'power', 'reach'].find(id => game.rewards.some(r => r.id === id))
      trial.act('bless ' + gift)
    }
    const start = trial.actions.length
    invest(trial, layout, rotation, 'mixed', (p, kind) => {
      if (kind === 'urchin') {
        return !!game.solitude(p)
      }
      return layout === 'compact' && reef === 'crown' && Math.hypot(p.x - 1, p.z - 21) < 6
    })
    if (plan.id === 3 || plan.id === 15) {
      for (const turret of game.turrets) {
        if (turret.kind === 'drum' && turret.target !== 'strong') {
          trial.act('target ' + turret.id + ' strong')
        }
      }
    }
    purchases.push(trial.actions.slice(start).map(action => action.replace(/^(upgrade|target) (\d+)/, (_, verb, id) =>
      verb + ' ' + game.turrets.find(t => t.id === +id)?.plantId)))
    trial.act('go')
  }
  return { won: trial.phase === 'won', waves: trial.waves.length, hp: trial.waves.at(-1)!.hpAfter, triggers, purchases }
}

if (import.meta.main) {
  const { values } = parseArgs({ options: { count: { type: 'string', default: '2' }, reef: { type: 'string', default: 'crown' },
    pearls: { type: 'string' }, group: { type: 'string', default: 'train' } } })
  const reef = values.reef
  check(reef === 'mirror' || reef === 'crown' || reef === 'ember', 'Choose ember, mirror or crown')
  const count = Number(values.count)
  check(Number.isSafeInteger(count) && count > 0, 'Invalid count')
  for (let i = 0; i < count; i++) {
    const seed = Math.floor(keyedRandom('matched|' + values.group + '|' + i)() * 2 ** 32)
    for (const p of plans) {
      const pearls = Number(values.pearls ?? (reef === 'crown' ? 380 : 300))
      const layout = i % 2 ? 'compact' : p.layout
      const selected = scenario(p, seed, reef, pearls, p.cards, layout)
      const control = scenario(p, seed, reef, pearls, alternative[p.id - 1], layout)
      const common = Math.min(selected.waves, control.waves)
      const firstChanged = selected.purchases.slice(0, common).findIndex((a, j) => a.join() !== control.purchases[j].join())
      const { purchases: left, ...main } = selected
      const { purchases: right, ...other } = control
      console.log(JSON.stringify({ plan: p.id, seed, reef, layout, pearls, firstChanged: firstChanged + 1, main, other }))
    }
  }
}
