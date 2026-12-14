import { setTimeout as pause } from 'node:timers/promises'
import { finalists } from './crossStudy.ts'
import { variants } from './buildSearch.ts'
import { schoolSeeds } from '../experiments.ts'
import { catalog } from './speciesStudy.ts'
import { simulate } from './strategyStudy.ts'
import type { Treatment } from './studyReef.ts'

const pulse = (radius: number, duration: number) => ({ discharge: { radius, duration } })
export const formations: Record<string, Partial<Treatment>> = {
  control: {},
  local: pulse(3, 1.6),
  medium: pulse(4.5, 1.6),
  wide: pulse(6, 1.6),
  long: pulse(4.5, 2.5),
  danger: pulse(6, 2.5),
  junction: { intercept: 12 },
  middle: { intercept: 60 },
  end: { intercept: 108 },
  junctionPulse: { intercept: 12, ...pulse(4.5, 1.6) },
  middlePulse: { intercept: 60, ...pulse(4.5, 1.6) },
  endPulse: { intercept: 108, ...pulse(4.5, 1.6) },
  endWide: { intercept: 108, ...pulse(6, 1.6) },
  reserve: { reinforcementDelay: 12 },
}

if (import.meta.main) {
  const [, , directory, until] = process.argv
  const deadline = Date.parse(until)
  const runs = [...finalists(directory).filter(p => p.source === 'faster'), ...catalog.map(plan => ({ plan, source: 'manual' }))]
  for (const [group, settings] of Object.entries(formations)) {
    for (const { plan, source } of runs) {
      if (!(Date.now() < deadline)) {
        throw new Error('Supply a future ISO deadline.')
      }
      for (const seed of schoolSeeds) {
        const result = simulate(plan, seed, 200, { ...variants.faster, ...settings })
        console.log(JSON.stringify({ ...result, source, group }))
      }
      await pause(850)
    }
    console.error(new Date().toISOString(), group)
  }
}
