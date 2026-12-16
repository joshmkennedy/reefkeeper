import type { Expedition } from '../src/expedition.ts'
import { openShop } from '../src/offers.ts'

// Old checkpoints can still be on a Temple shopping visit. Generate the
// original seeded stock to exercise migration, purchases and sold slots.
export function legacyShop(run: Expedition) {
  delete run.colony.shells
  const { roster, mutations } = run.colony
  run.shop = openShop({ seed: run.seed, index: 0, wave: 2, roster, mutations, combatVersion: 2 })
}
