import { setTimeout as pause } from 'node:timers/promises'
import { variants } from './buildSearch.ts'
import { finalists } from './crossStudy.ts'
import { schoolSeeds } from '../experiments.ts'
import { lineups } from './slotStudy.ts'
import { catalog } from './speciesStudy.ts'
import { simulate, type Plan } from './strategyStudy.ts'

const orders: Record<string, Plan['targets']> = {
  first: {},
  strong: { reed: 'strong', maw: 'strong', coral: 'strong', spore: 'strong', veil: 'strong' },
  rear: { reed: 'last', veil: 'last', spore: 'last' },
  aim: { maw: 'strong', clam: 'strong', orchid: 'strong' },
  back: { coral: 'last', reed: 'last', spore: 'last', maw: 'last', veil: 'last', clam: 'last', orchid: 'last' },
  snipe: { reed: 'strong', coral: 'strong', spore: 'strong' },
}

if (import.meta.main) {
  const [, , directory, until] = process.argv
  const deadline = Date.parse(until)
  const layouts = [...finalists(directory).filter(p => p.source === 'faster').map(p => p.plan), ...catalog]
  async function play(plan: Plan, group: string, pearls: number, blastRadius?: number) {
    if (!(Date.now() < deadline)) {
      throw new Error('Supply a future ISO deadline.')
    }
    for (const seed of schoolSeeds) {
      const run = simulate(plan, seed, pearls, { ...variants.faster, blastRadius })
      console.log(JSON.stringify({ ...run, group, targets: plan.targets }))
    }
    await pause(650)
  }

  const pods = [...layouts, ...lineups()].filter(p => p.plants.some(([kind]) => kind === 'spore'))
  for (const radius of [3.8, 3.4, 3.1, 2.9, 2.6, 2.3]) {
    for (const plan of pods) {
      for (const budget of [170, 200]) {
        await play(plan, 'splash-' + radius, budget, radius)
      }
    }
    console.error(new Date().toISOString(), radius)
  }
  for (const [group, targets] of Object.entries(orders)) {
    for (const plan of layouts) {
      await play({ ...plan, targets }, group, 200)
    }
    console.error(new Date().toISOString(), group)
  }
}
