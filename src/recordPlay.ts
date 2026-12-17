import type { ErrorReport } from './errorSchema.ts'
import type { Expedition } from './expedition.ts'
import type { Game } from './game.ts'
import type { CombatVersion } from './expeditionTypes.ts'
import { recordsDecision } from './remoteSchema.ts'
import { rejectionCode, type PlacementMethod, type Cancellation } from './placement.ts'
import type { Point } from './layout.ts'
import { species, isSpecies, type Opener } from './species.ts'

const round = (n: number) => Math.round(n * 100) / 100
type Fields = Record<string, unknown>

// Each batch is tied to the expedition that produced it, including across
// changes of reef and manual refreshes. Never send account, input or browser identifiers.
export type Batch = { id: string; run: string; seed: number; events: Fields[] }

export function recorder(write: (batch: Batch, version: CombatVersion) => void, detail: 'replay' | 'summary' = 'replay') {
  const summary = detail === 'summary'
  let events: Fields[] = []
  let run: Expedition | undefined
  let game: Game
  let wave = 0
  let elapsed = 0
  let bytes = 0
  let lastFrame = -1
  let lastOffers = ''
  let resumedWave = false
  const observed = new Set<unknown>()

  function stop() {
    if (run) game.observe = undefined
    run = undefined
    events = []
    bytes = 0
  }

  function flush() {
    if (!events.length || !run) {
      return
    }
    write({ id: crypto.randomUUID(), run: run.id, seed: run.seed, events }, game.combatVersion)
    events = []
    bytes = 0
  }

  function log(type: string, fields: Fields = {}) {
    if (!run) {
      return
    }
    const event = { type, at: summary ? undefined : Date.now(), reef: game.map.id, wave, t: round(elapsed), ...fields }
    events.push(event)
    bytes += JSON.stringify(event).length
    if (bytes > 12000) flush()
  }

  function board() {
    return game.turrets.map(t => ({ id: t.id, plant: t.plantId, kind: t.kind, level: t.level,
      target: t.target, hp: t.hp, x: round(t.x), z: round(t.z) }))
  }

  function swimmers() {
    return game.enemies.map(e => [e.id, e.kind, round(e.x), round(e.z), round(e.hp), e.routeIndex])
  }

  function action(type: string, fields: Fields = {}) {
    if (!run || (summary && !recordsDecision(type))) {
      return
    }
    const { roster, pearls, shells, health, mutations, supports } = run.colony
    log(type, {
      roster: [...roster], reserve: run.colony.reserve.map(t => t.kind), pearls, shells, health,
      mutations: [...mutations], supports: [...supports], board: board(), swimmers: summary ? undefined : swimmers(), ...fields,
      ...(summary && type === 'choose' && { result: run.result?.reason }),
    })
    flush()
  }

  function begin(expedition: Expedition, type: string, catalysts: readonly string[] = [], openingChoices?: readonly Opener[]) {
    if (type === 'shop' && run === expedition && game === expedition.game) {
      action(type)
      return
    }

    if (run && run.id !== expedition.id && !run.result) action('restart')
    if (run) game.observe = undefined
    flush()
    // Never label practice-only experimental actions as a combat 21 replay.
    if (expedition.game.discharge) {
      run = undefined
      return
    }
    run = expedition
    game = expedition.game
    elapsed = game.phase === 'build' ? 0 : game.waveSeconds
    wave = game.wave
    resumedWave = game.phase === 'wave'
    lastFrame = -1
    lastOffers = ''
    observed.clear()
    game.observe = (event, fields) => {
      if (summary) {
        // No replay stream. Keep first use per species or mutation, plus
        // individual escapes and losses. Full counters arrive at settlement.
        if (event === 'fire' || event === 'trigger') {
          const key = event === 'fire' ? fields.kind : fields.ability
          if (observed.has(key)) {
            return
          }
          observed.add(key)
          fields = event === 'fire' ? { kind: key } : { ability: key }
        } else if (event === 'leak') {
          const { enemy, route, harm, hp, variant, lost } = fields
          fields = { enemy, route, harm, hp, variant, lost }
        } else if (event !== 'destroyed') {
          return
        }
      }
      elapsed = game.waveSeconds
      log(event, fields)
    }
    action(type, {
      catalysts, openingChoices, phase: game.phase,
      ...(!summary && {
        encounters: game.encounters, combatVersion: game.combatVersion,
        routes: game.map.routes.map(route => route.filter((_, i) => i % 5 === 0 || i === route.length - 1)
          .map(p => [round(p.x), round(p.z)])),
      }),
    })
  }

  function start() {
    if (!run) {
      return
    }
    wave = game.wave
    resumedWave = false
    elapsed = 0
    lastFrame = -1
    observed.clear()
    action('start', { encounter: game.encounterId, ...(!summary && {
      combatVersion: game.combatVersion, forecast: game.routePreview.map(pack => Object.fromEntries(pack)),
    }) })
  }

  function tick(settled: boolean) {
    if (!run) {
      return
    }
    if (!settled && game.phase !== 'wave') {
      return
    }
    elapsed = game.waveSeconds
    if (!summary && (elapsed - lastFrame >= 0.5 || settled)) {
      lastFrame = elapsed
      log('frame', { health: game.health, pearls: game.pearls, board: board(),
        swimmers: swimmers() })
    }
    if (settled) {
      // Capture one settled wave, before the next build phase can retire a
      // placement. The local history stays useful after the save is cleared.
      // A restored wave can include counters earned on an older page or
      // before opt-in. Never attribute the combined totals to this build.
      const combat = summary && resumedWave ? undefined : game.report?.waves.at(-1)
      const report = combat && combat.reef === game.map.id && combat.wave === wave ? structuredClone(combat) : undefined
      if (summary && report) {
        for (const plant of report.plants) {
          plant.x = round(plant.x)
          plant.z = round(plant.z)
          plant.damage = round(plant.damage)
        }
      }
      action('end', {
        result: run.result?.reason ?? (run.evolution ? 'reclaimed' : 'cleared'),
        ...(game.phase === 'reward' && { blessingOffers: game.rewards.map(card => card.id) }),
        ...(report && { combat: report }),
      })
      wave = game.wave
      if (game.phase === 'build') elapsed = 0
    }
  }

  function offers(ids: string[], shop: boolean) {
    if (!run) {
      return
    }
    const key = [game.map.id, shop, run.shop?.roll, ...(run.shop?.sold ?? []), run.colony.pearls, run.colony.shells, ...ids].join(',')
    if (lastOffers === key) {
      return
    }
    lastOffers = key
    const cards = shop ? run.shop?.offers : run.evolution?.offers
    action('offers', { shop, freshBoard: !shop, cards: cards?.filter(c => !run?.shop?.sold.includes(c.id)).map(c => ({
      id: c.id, type: c.type, cost: c.price, plant: isSpecies(c.id) ? species[c.id].cost : 0,
    })) })
  }

  function blessing(choice: string) {
    if (!run) {
      return
    }
    action('blessing', { choice, result: run.result?.reason })
    wave = game.wave
    elapsed = 0
  }

  function rejected(kind: string, p: Point | undefined, reason: string, method?: PlacementMethod, recovered?: boolean) {
    const code = rejectionCode(reason)
    if (!summary) {
      action('rejected', { kind, method, recovered, code, reason, x: p && round(p.x), z: p && round(p.z) })
    } else if (method) {
      log('rejected', { kind, method, recovered, code })
    }
  }

  function cancelled(kind: string, code: Cancellation, recovered?: boolean) {
    log('drop-cancelled', { kind, method: 'drag', recovered, code })
  }

  function softwareError({ source, code, bundle, line, col }: ErrorReport) {
    if (!summary) {
      log('software-error', { source, code, bundle, line, col })
      flush()
    }
  }

  function placementError(kind: string, method: PlacementMethod, code: 'exception' | 'refused', recovered?: boolean) {
    log('placement-error', { kind, method, recovered, code })
    flush()
  }

  return { begin, action, offers, blessing, rejected, cancelled, placementError, softwareError, tick, start, flush, stop }
}
