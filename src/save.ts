// This module is used before loading a reef. Its runtime dependencies must be scene-independent.
import type { Expedition } from './expedition.ts'
import {
  chartVersionFor, currentCombatVersion, expeditionRoute, hasOneOpener, hasShop, isCombatVersion, routeFor, shortRoute,
  type ExpeditionResult, type ExpeditionSnapshot, type Offer, type ReefId, type TurretRecord,
} from './expeditionTypes.ts'
import { expeditionEncounters, planWave, reefEncounters, startsShielded, swimmerStage, waveCountFor } from './encounters.ts'
import {
  advanceLineage, catalystEffects, discover, emptyLineage, includesProgress,
  unlockCatalyst, validLineage, type Lineage,
} from './lineage.ts'
import { mutationInfo, supportInfo } from './mutations.ts'
import { shellPrices, shopPrices, shopWave, validOffer, visitId } from './offers.ts'
import { rooted, rosterLimit, type Species } from './species.ts'
import { clamRegrowth, crossingDuration } from './rooted.ts'
import { blessingChoices, blessingsBefore, offersBlessingAfter, shellReward } from './rewards.ts'

export type Tutorial = { expeditionId: string, inspected: boolean }

type Save = {
  schema: 2
  rulesVersion: 1
  revision: number
  profile: { legacyDefended: number, lineage: Lineage, tutorial?: Tutorial }
  active: ExpeditionSnapshot | null
  lastResult: ExpeditionResult | null
}

type LegacySave = Omit<Save, 'schema' | 'profile'> & {
  schema: 1
  profile: { legacyDefended: number, discoveries: string[] }
}

export type ExpeditionSave = {
  readonly current: Save
  readonly temporary: boolean
  checkpoint(expedition: Expedition, lineage: Lineage, tutorial?: Tutorial): Promise<void>
  write(active: ExpeditionSnapshot | null, lastResult?: ExpeditionResult | null, lineage?: Lineage): Promise<void>
  unlock(id: string): Promise<boolean>
  check(): Promise<void>
  close(): void
}

export class StaleSaveError extends Error {
  constructor() {
    super('This expedition changed in another tab. Reload to continue with the latest progress.')
    this.name = 'StaleSaveError'
  }
}

function integer(value: number, min = 0, max = Number.MAX_SAFE_INTEGER) {
  return Number.isSafeInteger(value) && value >= min && value <= max
}

function initialSave(): Save {
  let defended = 0
  try {
    defended = Number(globalThis.localStorage?.getItem('reefkeeper.defended'))
  } catch {
    // A private browser session may only have the old in-tab history entry.
  }
  const inTab = globalThis.history?.state?.defended
  const legacyDefended = Math.max(integer(inTab, 0, 5) ? inTab : 0, integer(defended, 0, 5) ? defended : 0)
  return {
    schema: 2,
    rulesVersion: 1,
    revision: 0,
    profile: { legacyDefended, lineage: emptyLineage() },
    active: null,
    lastResult: null,
  }
}

const tabKey = 'reefkeeper.temporary.v1'
// Keep the v1 object store and snapshot keys readable across terminology changes.
const store = 'runs'
const key = 'current'

function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) {
      throw new Error('Your browser does not support persistent expeditions.')
    }
    const request = indexedDB.open('reefkeeper', 1)
    let blocked = false
    request.onblocked = () => {
      blocked = true
      reject(new Error('Close other Reefkeeper tabs to open your save.'))
    }
    request.onerror = () => reject(request.error)
    request.onupgradeneeded = () => request.result.createObjectStore(store)
    request.onsuccess = () => {
      const db = request.result
      if (blocked) {
        db.close()
        return
      }

      db.onversionchange = () => db.close()
      resolve(db)
    }
  })
}

// Check the revision and replace the record in the same transaction.
type Update = (stored: Save | LegacySave | undefined) => Save

function transact(db: IDBDatabase, update: Update, mode: 'readonly' | 'readwrite'): Promise<Save> {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(store, mode)
    const records = transaction.objectStore(store)
    const request = records.get(key)
    let result: Save
    let failure: unknown
    request.onsuccess = () => {
      try {
        const previous = request.result
        result = update(previous)
        if (result !== previous) {
          records.put(result, key)
        }
      } catch (error) {
        failure = error
        transaction.abort()
      }
    }
    transaction.oncomplete = () => resolve(result)
    transaction.onabort = () => reject(failure ?? transaction.error ?? new Error('Save interrupted.'))
  })
}

async function inTab(update: Update): Promise<Save> {
  const raw = sessionStorage.getItem(tabKey)
  const stored = raw === null ? undefined : JSON.parse(raw)
  const next = update(stored)
  if (next !== stored) {
    const text = JSON.stringify(next)
    sessionStorage.setItem(tabKey, text)
    if (sessionStorage.getItem(tabKey) !== text) {
      throw new Error('This tab cannot keep your expedition across reefs.')
    }
  }
  return next
}

function usingTemporarySave() {
  try {
    return sessionStorage.getItem(tabKey) !== null
  } catch {
    return false
  }
}

// A tab-only expedition must keep using its own record even if durable storage becomes available again.
export async function openSave(temporary = false): Promise<ExpeditionSave> {
  const db = temporary || usingTemporarySave() ? null : await database()
  const access = (update: Update, mode: 'readonly' | 'readwrite') => db ? transact(db, update, mode) : inTab(update)
  let current: Save
  try {
    // Opening may initialize or migrate the record, even before the first command.
    current = await access(stored => stored === undefined ? initialSave() : validateSave(stored), 'readwrite')
  } catch (error) {
    db?.close()
    throw error
  }

  let pending = Promise.resolve()
  function enqueue(update?: (stored: Save) => Save) {
    const task = pending.then(async () => {
      current = await access(stored => {
        if (!stored || stored.schema !== current.schema || stored.revision !== current.revision ||
            stored.active?.id !== current.active?.id) {
          throw new StaleSaveError()
        }
        validateSave(stored)
        const next = update?.(stored)
        if (!next || next === stored) {
          return stored
        }
        return validateSave({ ...next, revision: stored.revision + 1 })
      }, update ? 'readwrite' : 'readonly')
    })
    // Keep the queue usable for an explicit retry. The caller still sees the original error.
    pending = task.catch(() => {})
    return task
  }

  function commit(checkpoint: Pick<Save, 'active' | 'lastResult'> & { lineage?: Lineage, tutorial?: Tutorial }) {
    return enqueue(stored => {
      if (stored.active && stored.active.id === checkpoint.active?.id) {
        usable(stored.active.colony.roster[0] === checkpoint.active.colony.roster[0])
      }
      const previous = stored.profile.lineage
      const next = checkpoint.lineage ?? previous
      // Only unlock() can spend Essence. A late checkpoint cannot undo a purchase or a milestone.
      usable(validLineage(next) && includesProgress(next, previous) &&
        next.catalysts.length === previous.catalysts.length && previous.catalysts.every(id => next.catalysts.includes(id)))
      const profile = { ...stored.profile, lineage: earned(next, checkpoint) }
      if (checkpoint.tutorial && checkpoint.active?.id === checkpoint.tutorial.expeditionId) {
        profile.tutorial = checkpoint.tutorial
      } else {
        delete profile.tutorial
      }
      return { ...stored, active: checkpoint.active, lastResult: checkpoint.lastResult, profile }
    })
  }

  return {
    get current() {
      return current
    },
    temporary: !db,
    async checkpoint(expedition, lineage, tutorial) {
      // snapshot() already detached every battle and colony object. Capture the
      // remaining state now, before the writer waits behind earlier commands.
      const active = expedition.snapshot()
      await commit({ active, ...structuredClone({ lastResult: expedition.result, lineage, tutorial }) })
    },
    async write(active, lastResult = null, lineage) {
      // A caller supplying its own snapshot may keep mutating it after write().
      await commit(structuredClone({ active, lastResult, lineage }))
    },
    async unlock(id) {
      let purchased = false
      await enqueue(stored => {
        if (stored.active) {
          return stored
        }
        const lineage = unlockCatalyst(stored.profile.lineage, id)
        if (lineage === stored.profile.lineage) {
          return stored
        }
        purchased = true
        return { ...stored, profile: { ...stored.profile, lineage } }
      })
      return purchased
    },
    check: () => enqueue(),
    close: () => db?.close(),
  }
}

function unique(values: unknown[]) {
  return Array.isArray(values) && new Set(values).size === values.length
}

function nonnegative(value: number) {
  return Number.isFinite(value) && value >= 0
}

function point(p: { x: number, z: number }) {
  return Number.isFinite(p.x) && Number.isFinite(p.z)
}

function usable(condition: boolean): asserts condition {
  if (!condition) {
    throw new Error('Incomplete expedition data')
  }
}

function checkRoster({ roster, mutations: owned }: ExpeditionSnapshot['colony'] | ExpeditionResult) {
  usable(unique(roster) && hasOneOpener(roster))
  usable(unique(owned) && owned.every(id => typeof id === 'string' &&
    mutationInfo(id)?.requires.every(kind => roster.includes(kind))))
}

function matchesRoster(offer: Offer, roster: Species[]) {
  if (offer.type !== 'mutation' && offer.type !== 'support') {
    return true
  }
  const ability = offer.type === 'mutation' ? mutationInfo(offer.id) : supportInfo(offer.id)
  return ability?.requires.every(kind => roster.includes(kind)) === true
}

function checkShells({ colony, index, growth, shop, freeRefreshShop, game }: ExpeditionSnapshot) {
  const version = game.combatVersion ?? 1
  if (colony.shells === undefined) {
    usable(version < 3)
    return
  }

  // Count every grant since the previous opportunity to spend. In particular,
  // Kelp's shell must reach the Mirror shop together with Ember's bounty.
  const cleared = index + (growth ? 1 : 0)
  let awarded = 0
  let unspent = 0
  for (let i = 0; i < cleared; i++) {
    if (hasShop(i, version)) {
      unspent = 0
    }
    const grant = shellReward(expeditionRoute[i], version)
    awarded += grant
    unspent += grant
  }
  usable(integer(colony.shells, 0, awarded))
  if (!shop) {
    if (growth || !hasShop(index, version)) {
      usable(colony.shells >= unspent)
    }
    return
  }

  // Stock carries receipts for this visit, including sold slots after a refresh.
  // Shells saved at previous stops can increase the opening balance.
  usable(index > 0 && !shop.lastReefPrices)
  const paidRolls = shop.roll - Number(freeRefreshShop === shop.id)
  const services = paidRolls * shellPrices.refresh + (shop.repaired ? shellPrices.repair : 0)
  const purchases = shop.offers.reduce((sum, card) => sum + (shop.sold.includes(card.id) ? card.price : 0), 0)
  usable(integer(colony.shells + services + purchases, unspent, awarded))
}

function checkExpedition(expedition: ExpeditionSnapshot, effects: ReturnType<typeof catalystEffects>) {
  const { id, seed, index, colony, game, shop, growth: evolution, freeRefreshShop } = expedition
  usable(typeof id === 'string' && id.length > 0 && integer(seed, 0, 0xffffffff))
  const version = game.combatVersion === undefined ? 1 : game.combatVersion
  usable(isCombatVersion(version))
  const route = routeFor(version)
  usable(integer(index, 0, route.length - 1))
  const reef = route[index]
  usable((expedition.chartVersion === undefined && version === 1) ||
    expedition.chartVersion === chartVersionFor(version, reef, seed))
  const waves = expedition.chartVersion === undefined && reef !== 'mirror' && reef !== 'crown'
    ? expeditionEncounters[reef] : reefEncounters(reef, seed, version)
  usable(integer(game.wave, 1, waves.length) && Array.isArray(game.encounters) &&
    game.encounters.length === waves.length && waves.every((wave, i) => game.encounters[i] === wave))
  usable(game.crossingDrag === undefined || (game.crossingDrag === true && version >= 2))
  const opening = reef === 'ember' && version === 2
  const choosingFirst = opening && game.wave === 1 && game.phase === 'reward'
  if (version >= 3) {
    usable(game.crossingDrag === true && colony.roster.length <= rosterLimit)
    usable(game.phase !== 'reward' || offersBlessingAfter(game.wave, version))
    usable(Array.isArray(game.blessings) && game.blessings.length === blessingsBefore(game.wave, version))
    usable(game.blessings.every((id, i) => blessingChoices(seed, reef, version, i).some(gift => gift.id === id)))
  } else if (opening) {
    // The first pick belongs to wave one, even before any swimmers arrive.
    const count = choosingFirst ? 0 : Math.max(1, game.wave - 1)
    usable(Array.isArray(game.blessings) && game.blessings.length === count)
    usable(game.blessings.every((id, i) => blessingChoices(seed, reef, version, i).some(gift => gift.id === id)))
    if (choosingFirst) {
      usable(!game.towers.length && !game.elapsed && !colony.destroyed.length && !colony.reserve.length)
    }
  } else if (game.blessings !== undefined) {
    // Older saves can start receiving blessings partway through a reef.
    usable(Array.isArray(game.blessings) && game.blessings.length < game.wave)
    const first = game.wave - 1 - game.blessings.length
    usable(game.blessings.every((id, i) => blessingChoices(seed, reef, version, first + i).some(gift => gift.id === id)))
  }
  usable(integer(colony.pearls) && colony.maxHealth === effects.maxHealth && integer(colony.health, 1, colony.maxHealth))
  checkRoster(colony)
  usable(colony.mutations.every(id => (mutationInfo(id)?.since ?? 1) <= version))
  for (const offer of [...(evolution?.offers ?? []), ...(shop?.offers ?? [])]) {
    usable((mutationInfo(offer.id)?.since ?? 1) <= version)
  }
  usable(unique(colony.supports) && colony.supports.every(id => typeof id === 'string' &&
    supportInfo(id)?.requires.every(kind => colony.roster.includes(kind))))

  if (evolution !== null) {
    usable(game.phase === 'won' && game.wave === waves.length && index < route.length - 1)
    usable(evolution.next === route[index + 1] && integer(evolution.bounty) &&
      integer(evolution.healed, 0, effects.recovery))
    usable(Array.isArray(evolution.offers) && integer(evolution.offers.length, 1, effects.evolutionChoices) &&
      unique(evolution.offers.map(offer => offer.id)) && evolution.offers.every(offer =>
        validOffer(offer, 'evolution', undefined, version) && matchesRoster(offer, colony.roster) &&
        (offer.type !== 'recruit' || !colony.roster.includes(offer.kind!))))
  } else {
    usable(game.phase === 'build' || game.phase === 'wave' || (game.phase === 'reward' && game.wave < waves.length))
  }

  if (shop !== null) {
    if (version >= 3) {
      usable(hasShop(index, version) && !game.elapsed && !game.towers.length &&
        !colony.destroyed.length && !colony.reserve.length)
    }
    usable((opening ? choosingFirst : game.phase === 'build') && game.wave === shopWave(index) &&
      shop.id === visitId({ seed, index, wave: game.wave }))
    usable(integer(shop.roll) && typeof shop.repaired === 'boolean' && unique(shop.sold))
    usable(shop.lastReefPrices === undefined || (shop.lastReefPrices === true &&
      index === route.length - 1 && version >= 2))
    usable(Array.isArray(shop.offers) && shop.offers.length === 3 && unique(shop.offers.map(offer => offer.id)))
    usable(shop.sold.every(id => shop.offers.some(offer => offer.id === id)))
    const prices = shopPrices(colony, shop.lastReefPrices)
    for (const offer of shop.offers) {
      // Early shell shops saved the former one-wave wording. Update only
      // that exact text, preserving the draw, receipts and quoted price.
      if (prices.currency === 'shells' && offer.type === 'support') {
        const previous = supportInfo(offer.id, 'pearls')
        if (previous && offer.description === previous.description) {
          offer.description = supportInfo(offer.id)!.description
        }
      }
      usable(validOffer(offer, 'shop', prices, version) && matchesRoster(offer, colony.roster))
      const sold = shop.sold.includes(offer.id)
      if (offer.type === 'recruit') {
        usable(index > 0 && colony.roster.includes(offer.kind!) === sold)
      } else if (sold || version >= 3) {
        // Current shops never draw an owned mutation and start with no
        // supports. Banked shells alone cannot identify a missing receipt.
        const owned = colony.mutations.includes(offer.id) || colony.supports.includes(offer.id)
        usable(owned === sold)
      }
    }
    usable(!effects.freeRefresh || shop.roll === 0 || freeRefreshShop !== undefined)
  }

  // Tidal Shift records the successful visit even after the shop closes.
  if (freeRefreshShop !== undefined) {
    const visit = route.findIndex((_, i) => freeRefreshShop === visitId({ seed, index: i, wave: shopWave(i) }))
    usable(effects.freeRefresh && integer(visit, colony.shells === undefined ? 0 : 1, index))
    usable(version < 3 || hasShop(visit, version))
    if (visit === index) {
      usable(game.wave >= shopWave(index) && (!shop || shop.roll > 0))
    }
  }

  checkShells(expedition)
  checkTurrets(expedition)
  checkBattle(expedition)
}

function checkTurrets({ colony, game }: ExpeditionSnapshot) {
  // Separate permanent turret identity from encounter-local shot and actor IDs.
  const paidTurrets = new Set<number>()
  usable(integer(colony.nextPlantId, 1))
  function checkTurret(turret: Partial<TurretRecord>) {
    const { plantId, kind, target, paid, level } = turret
    usable(plantId !== undefined && integer(plantId, 1, colony.nextPlantId - 1) && !paidTurrets.has(plantId))
    usable(kind !== undefined && colony.roster.includes(kind) && level !== undefined && integer(level, 1, 3))
    usable(paid !== undefined && integer(paid, 1) && target !== undefined && ['first', 'strong', 'last'].includes(target))
    paidTurrets.add(plantId)
  }
  usable(Array.isArray(colony.reserve) && Array.isArray(colony.destroyed) && Array.isArray(game.towers))
  colony.reserve.forEach(checkTurret)
  colony.destroyed.forEach(checkTurret)
  game.towers.forEach(checkTurret)
}

// Keep validation independent of layout.ts, which constructs the selected
// scene on import. Only current Kelp has the shortcut.
const routeCounts: Record<ReefId, number> = { temple: 1, kelp: 2, ember: 2, mirror: 2, crown: 3 }

// A simultaneous release can span several gates. The save must contain the
// whole unspawned suffix of that wave, including the instant before tick one.
function checkQueue(game: ExpeditionSnapshot['game'], routes: number) {
  const plan = planWave(game.encounters[game.wave - 1], routes)
  let queued = 0
  for (const spawn of plan) {
    if (game.elapsed > 0 && spawn.at <= game.elapsed) {
      continue
    }
    const next = game.queue[queued++]
    usable(!!next && next.at === spawn.at && next.kind === spawn.kind &&
      next.variant === spawn.variant && next.routeIndex === spawn.routeIndex)
  }
  usable(queued === game.queue.length)
}

function checkBattle({ colony, game, index }: ExpeditionSnapshot) {
  const version = game.combatVersion ?? 1
  const reef = expeditionRoute[index]
  const routes = version < 3 && reef === 'kelp' ? 1 : routeCounts[reef]
  usable(integer(game.nextId, 1) && nonnegative(game.elapsed) && nonnegative(game.sparkUntil))
  usable(nonnegative(game.remainder) && game.remainder < 1 / 60)
  usable([game.queue, game.enemies, game.shots, game.fireAt].every(Array.isArray))
  if (game.phase === 'wave') {
    usable(game.queue.length + game.enemies.length > 0)
  } else {
    usable(!game.queue.length && !game.enemies.length && !game.shots.length && game.remainder === 0)
  }
  if (version >= 3 && game.phase !== 'build') {
    // A reward or evolution requires every scheduled pack to have arrived.
    checkQueue(game, routes)
  }
  const validId = (id: number) => integer(id, 1, game.nextId - 1)
  const ids = [...game.towers, ...game.enemies, ...game.shots].map(item => item.id)
  usable(unique(ids) && ids.every(validId))
  const owns = (id: string) => colony.mutations.includes(id)
  const time = (end: number, limit = 0) => nonnegative(end) && end <= game.elapsed + limit + 1e-9
  for (const turret of game.towers) {
    usable(point(turret) && integer(turret.hp, 1, turret.maxHp) && integer(turret.maxHp, 1))
    usable(nonnegative(turret.disabledUntil) && typeof turret.exposed === 'boolean')
    usable(turret.food === undefined || (turret.kind === 'clam' && integer(turret.food, 0, 2)))
    if (turret.regrowAt !== undefined) {
      usable(version >= 2 && game.phase === 'wave' && turret.kind === 'clam' &&
        nonnegative(turret.regrowAt) && turret.regrowAt <= game.elapsed + clamRegrowth)
    }
    usable(turret.effectCount === undefined || integer(turret.effectCount))
    if (turret.mutationHits !== undefined) {
      usable(version >= 2 && rooted(turret.kind) && integer(turret.mutationHits) &&
        colony.mutations.some(id => mutationInfo(id)?.kind === turret.kind))
    }
    if (turret.overchargedAt !== undefined) {
      usable(version >= 18 && game.phase === 'wave' && turret.kind === 'coral' && owns('overcharge') && time(turret.overchargedAt))
    }
    if (turret.battery !== undefined || turret.dischargedAt !== undefined) {
      usable(version >= 21 && game.phase === 'wave' && turret.kind === 'coral' &&
        turret.battery !== undefined && nonnegative(turret.battery) && turret.battery <= 1 &&
        (turret.dischargedAt === undefined || time(turret.dischargedAt)))
    }
    if (turret.charge !== undefined) {
      usable(integer(turret.charge, 0, 2) && (turret.kind === 'coral' ||
        (turret.kind === 'urchin' && (game.phase === 'wave' || turret.charge === 0))))
    }
    if (turret.beats !== undefined || turret.lastBeat !== undefined) {
      usable(turret.kind === 'drum' && game.phase === 'wave' &&
        turret.beats !== undefined && integer(turret.beats, 1, 6) &&
        turret.lastBeat !== undefined && nonnegative(turret.lastBeat) && turret.lastBeat <= game.elapsed)
    }
    if (turret.lastBite !== undefined) {
      usable(turret.kind === 'maw' && owns('ambush') && time(turret.lastBite))
    }
    if (turret.taps !== undefined) {
      usable(turret.kind === 'drum' && owns('counterpoint') && integer(turret.taps, 0, 5))
    }
    if (turret.restart !== undefined) {
      usable(turret.kind === 'drum' && owns('downbeat') && turret.restart === true)
    }
    if (turret.quietSince !== undefined) {
      usable(turret.kind === 'urchin' && owns('patientAim') && time(turret.quietSince))
    }
    if (turret.trap !== undefined) {
      const trap = turret.trap
      usable(point(trap) && integer(trap.except) && time(trap.until, 3) && nonnegative(trap.damage))
      usable(trap.damage ? turret.kind === 'spore' && owns('seedBank') : turret.kind === 'anemone' && owns('tidePool'))
    }
    if (turret.spare !== undefined) {
      const spare = turret.spare
      usable(turret.kind === 'clam' && owns('sparePearl') && time(spare.until, 2) && validId(spare.except) &&
        nonnegative(spare.damage) && integer(spare.level, 1, 3) && typeof spare.charged === 'boolean')
    }
    if (turret.volley !== undefined) {
      const { at, route, reduced } = turret.volley
      usable(turret.kind === 'clam' && (owns('splitShell') || owns('amberPearl')) && time(at) &&
        (route === undefined || integer(route, 0, routes - 1)) && (reduced === undefined || reduced === true))
    }
    if (turret.streak !== undefined) {
      usable(turret.kind === 'drum' && turret.beats === 6 && colony.mutations.includes('overdrive') &&
        validId(turret.streak.target) && integer(turret.streak.count, 1, 6))
    }
    usable(turret.primaryId === undefined || (turret.kind === 'coral' && validId(turret.primaryId)))
  }

  for (const swimmer of [...game.queue, ...game.enemies]) {
    usable(['dart', 'jelly', 'puffer', 'crab', 'eel', 'manta'].includes(swimmer.kind))
    usable(['standard', 'large'].includes(swimmer.variant) && integer(swimmer.routeIndex, 0, routes - 1))
  }
  usable(game.queue.every((spawn, index) => nonnegative(spawn.at) &&
    (index === 0 || spawn.at >= game.queue[index - 1].at)))
  for (const enemy of game.enemies) {
    const stage = swimmerStage(enemy.kind, enemy.variant, reef, version, game.encounters[game.wave - 1])
    const shield = startsShielded(enemy.kind, stage, version, game.wave)
    usable(shield ? typeof enemy.arcShield === 'boolean' : enemy.arcShield === undefined)
    usable(point(enemy) && Number.isFinite(enemy.heading) && nonnegative(enemy.distance))
    usable(Number.isFinite(enemy.speed) && enemy.speed > 0)
    usable(integer(enemy.maxHp, 1) && Number.isFinite(enemy.hp) && enemy.hp > 0 && enemy.hp <= enemy.maxHp)
    usable(nonnegative(enemy.slow) && nonnegative(enemy.surge) && (enemy.boosted === undefined || typeof enemy.boosted === 'boolean')
      && (enemy.shelteredBy === undefined || validId(enemy.shelteredBy)))
    usable(unique(enemy.crossed) && enemy.crossed.every(validId))
    if (enemy.crossingLeft !== undefined) {
      usable(game.crossingDrag === true && enemy.crossed.length > 0 &&
        nonnegative(enemy.crossingLeft) && enemy.crossingLeft > 0 && enemy.crossingLeft <= crossingDuration)
    }
    usable(enemy.pinnedBy === undefined || (owns('pearlGuide') && validId(enemy.pinnedBy)))
    usable(enemy.slowSource === undefined || ((owns('riptide') || owns('tidePool')) && validId(enemy.slowSource)))
    usable(enemy.brokenWave === undefined || (owns('breakingWave') && enemy.brokenWave === true))
    usable(enemy.afterbeat === undefined || (owns('afterbeat') && enemy.afterbeat === true))
    if (enemy.meeting !== undefined) {
      usable((owns('reefPerfume') || owns('crossPollination')) && validId(enemy.meeting.source) && validId(enemy.meeting.id))
    }
    if (enemy.fissure !== undefined) {
      usable(owns('fracture') && time(enemy.fissure.until, 2) && nonnegative(enemy.fissure.amount) && validId(enemy.fissure.source))
    }
    if (enemy.pollinated !== undefined) {
      usable(owns('crossPollination') && time(enemy.pollinated.until, 1.5) && validId(enemy.pollinated.source))
    }
    if (enemy.bite !== undefined) {
      usable(owns('sharedFeast') && validId(enemy.bite.id) && time(enemy.bite.ready, 2))
    }
    if (enemy.mark !== undefined) {
      usable(enemy.mark.passed === undefined || (enemy.mark.passed === true && owns('afterglow')))
      usable(nonnegative(enemy.mark.bonus) && nonnegative(enemy.mark.left) && enemy.mark.left <= 2.4)
      usable(enemy.mark.fromId === undefined || validId(enemy.mark.fromId))
      usable(enemy.mark.spentOnce === undefined || (enemy.mark.spentOnce === true && colony.mutations.includes('twinSuns')))
    }
    if (enemy.poison !== undefined) {
      const { stacks, extended, copied, drift } = enemy.poison
      usable(stacks === undefined || (owns('deepSaturation') && integer(stacks, 1, 2)))
      usable(extended === undefined || (owns('afterbeat') && extended === true))
      usable(copied === undefined || ((owns('reefPerfume') || owns('feverTide')) && copied === true))
      usable(drift === undefined || (owns('longDrift') && drift === true))
      const duration = (drift ? 4 : 3) + (extended ? 0.5 : 0) + (version >= 18 ? (stacks ?? 0) * 0.5 : 0)
      usable(nonnegative(enemy.poison.damage) && nonnegative(enemy.poison.left) && enemy.poison.left <= duration + 1e-9 &&
        nonnegative(enemy.poison.next) && enemy.poison.next <= 0.501)
      usable(enemy.poison.fromId === undefined || validId(enemy.poison.fromId))
    }
    if (enemy.control !== undefined) {
      const { kind, left, speed, used } = enemy.control
      usable(used === undefined || (kind === 'clam' && owns('shellRhythm') && used === true))
      usable(['maw', 'orchid', 'clam'].includes(kind) && nonnegative(left) && left <= 1.81 &&
        nonnegative(speed) && speed <= (kind === 'orchid' && owns('longStem') ? 9.84 : 7.34))
    }
    usable(enemy.immune === undefined || (nonnegative(enemy.immune) && enemy.immune <= 1))
    usable(enemy.lured === undefined || typeof enemy.lured === 'boolean')
    usable(enemy.bud === undefined || nonnegative(enemy.bud))
    usable(enemy.budFromId === undefined || (enemy.bud !== undefined && validId(enemy.budFromId)))
  }
  if (game.burns !== undefined) {
    usable(version >= 18 && owns('burningSpore') && game.phase === 'wave' && Array.isArray(game.burns))
    for (const burn of game.burns) {
      usable(point(burn) && validId(burn.fromId) && nonnegative(burn.damage) && integer(burn.ticks, 1, 4) &&
        time(burn.next, 0.5) && burn.next > game.elapsed)
    }
  }
  for (const shot of game.shots) {
    // A shot can outlive both the turret that fired it and its original target.
    usable(colony.roster.includes(shot.kind) && point(shot.from) && point(shot.to))
    usable(validId(shot.fromId) && validId(shot.toId) && typeof shot.fromTower === 'boolean')
    usable(nonnegative(shot.age) && nonnegative(shot.duration) && shot.age < shot.duration && nonnegative(shot.blast))
    usable(shot.radius === undefined || nonnegative(shot.radius))
    usable(shot.spare === undefined || (shot.spare === true && shot.kind === 'clam' && owns('sparePearl')))
    if (shot.tracked !== undefined || shot.origin !== undefined) {
      usable(shot.kind === 'spore' && owns('driftingSeed') && shot.tracked !== undefined &&
        nonnegative(shot.tracked) && shot.origin !== undefined && point(shot.origin))
    }
    if (shot.kind === 'reed') {
      usable(shot.guide === undefined || (owns('pearlGuide') && validId(shot.guide)))
      usable(shot.reached === undefined || (shot.guide !== undefined && shot.reached === true))
      usable(shot.wide === undefined || (owns('wideWake') && shot.wide === true))
      usable(shot.needle === undefined || (owns('needlepoint') && shot.needle === true))
      usable(shot.returning === undefined || (owns('undertow') && shot.returning === true))
      usable(Array.isArray(shot.contacts) && shot.contacts.length <= 5 &&
        unique(shot.contacts) && shot.contacts.every(validId))
      usable(!!shot.charged === colony.mutations.includes('risingCrest'))
    }
    if (shot.kind === 'veil') {
      usable(!!shot.charged === colony.mutations.includes('mirrorFan'))
    }
    if (shot.kind === 'sponge' || shot.kind === 'veil' || shot.kind === 'reed') {
      usable(shot.radius !== undefined && nonnegative(shot.radius))
    }
    if (shot.kind === 'clam') {
      usable(shot.level !== undefined && integer(shot.level, 1, 3))
      usable(!shot.charged || colony.mutations.includes('pearlFeast'))
    }
    usable(shot.remote === undefined || point(shot.remote))
    usable([shot.charged, shot.spark, shot.burst].every(flag => flag === undefined || typeof flag === 'boolean'))
  }
  usable(unique(game.fireAt.map(entry => entry[0])) &&
    game.fireAt.every(entry => Array.isArray(entry) && entry.length === 2 && validId(entry[0]) && nonnegative(entry[1])))
  if (game.tideOrder !== null) {
    const { towerId, point: target } = game.tideOrder
    usable(colony.supports.includes('borrowedTide') && point(target))
    usable(game.towers.some(turret => turret.id === towerId && turret.kind === 'anemone'))
  }
}

// An unopened shop can already have stock. Record discoveries when the UI shows the cards.
function earned(lineage: Lineage, { active, lastResult }: Pick<Save, 'active' | 'lastResult'>) {
  const owned = active?.colony ?? lastResult
  return owned ? advanceLineage(lineage, owned, lastResult?.outcome === 'won') : lineage
}

function migrate(stored: LegacySave): Save {
  // Return a new record so the storage transaction commits this upgrade once.
  // Keep the same encounter plan, stock, battle and terminal result.
  const { legacyDefended, discoveries } = stored.profile
  usable(integer(stored.revision) && unique(discoveries) && discoveries.every(id => typeof id === 'string'))
  const offers = stored.active?.shop?.offers
  if (Array.isArray(offers)) {
    for (const offer of offers) {
      if (offer?.type === 'support' && typeof offer.description === 'string') {
        offer.description = offer.description.replace(/^All defenses /, 'All turrets ')
      }
    }
  }
  const lineage = earned(discover(emptyLineage(), discoveries), stored)
  return {
    ...stored, schema: 2, revision: stored.revision + 1, profile: { legacyDefended, lineage },
  }
}

// Inspect the complete record before constructing a scene or replacing a stored value.
function validateSave(input: Save | LegacySave): Save {
  if ((input?.schema !== 1 && input?.schema !== 2) || input.rulesVersion !== 1) {
    throw new Error('This save needs another version of Reefkeeper.')
  }
  try {
    const saved = input.schema === 1 ? migrate(input) : input
    usable(integer(saved.revision) && integer(saved.profile.legacyDefended, 0, 5))
    const { lineage } = saved.profile
    usable(validLineage(lineage))
    const effects = catalystEffects(lineage.catalysts, saved.active?.game.combatVersion ?? 1)
    if (saved.active !== null) {
      checkExpedition(saved.active, effects)
    }
    const result = saved.lastResult
    if (result !== null) {
      usable(saved.active === null && integer(result.index, 0, expeditionRoute.length - 1))
      const waves = waveCountFor(expeditionRoute[result.index], currentCombatVersion)
      usable(integer(result.wave, 1, waves))
      usable(integer(result.pearls) && integer(result.health, 0, effects.maxHealth))
      usable((result.outcome === 'won' && result.reason === 'victory') ||
        (result.outcome === 'lost' && ['seed', 'stranded'].includes(result.reason)))
      if (result.outcome === 'won') {
        // Completed runs predate chart versions. Recognize every historical finish.
        usable((result.index === shortRoute.length - 1 && result.wave === expeditionEncounters.ember.length) ||
          (result.index === expeditionRoute.length - 1 && (result.wave === waveCountFor('crown', 3) || result.wave === waves)))
      }
      checkRoster(result)
    }
    usable(includesProgress(lineage, earned(lineage, saved)))
    return saved
  } catch (cause) {
    throw new Error('This expedition has incomplete data. Your previous save is preserved.', { cause })
  }
}
