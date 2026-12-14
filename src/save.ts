// This module is used before loading a reef. Its runtime dependencies must be scene-independent.
import type { Expedition } from './expedition.ts'
import { expeditionRoute, type ReefId, type TurretRecord, type ExpeditionResult, type ExpeditionSnapshot } from './expeditionTypes.ts'
import { expeditionEncounters, reefEncounters } from './encounters.ts'
import {
  advanceLineage, catalystEffects, discover, emptyLineage, includesProgress,
  unlockCatalyst, validLineage, type Lineage,
} from './lineage.ts'
import { mutationInfo, supportInfo } from './mutations.ts'
import { shellPrices, shopPrices, shopWave, validOffer, visitId } from './offers.ts'
import { rooted, species } from './species.ts'
import { clamRegrowth, crossingDuration } from './rooted.ts'
import { blessingOffers, shellBounties } from './rewards.ts'

type Save = {
  schema: 2
  rulesVersion: 1
  revision: number
  profile: { legacyDefended: number, lineage: Lineage }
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
  checkpoint(expedition: Expedition, lineage: Lineage): Promise<void>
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

  function commit(checkpoint: Pick<Save, 'active' | 'lastResult'> & { lineage?: Lineage }) {
    return enqueue(stored => {
      const previous = stored.profile.lineage
      const next = checkpoint.lineage ?? previous
      // Only unlock() can spend Essence. A late checkpoint cannot undo a purchase or a milestone.
      usable(validLineage(next) && includesProgress(next, previous) &&
        next.catalysts.length === previous.catalysts.length && previous.catalysts.every(id => next.catalysts.includes(id)))
      const profile = { ...stored.profile, lineage: earned(next, checkpoint) }
      return { ...stored, active: checkpoint.active, lastResult: checkpoint.lastResult, profile }
    })
  }

  return {
    get current() {
      return current
    },
    temporary: !db,
    async checkpoint(expedition, lineage) {
      // snapshot() already detached every battle and colony object. Capture the
      // remaining state now, before the writer waits behind earlier commands.
      const active = expedition.snapshot()
      await commit({ active, ...structuredClone({ lastResult: expedition.result, lineage }) })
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
  usable(unique(roster) && roster[0] === 'coral' && roster.every(kind => typeof kind === 'string' && Object.hasOwn(species, kind)))
  usable(unique(owned) && owned.every(id => typeof id === 'string' &&
    mutationInfo(id)?.requires.every(kind => roster.includes(kind))))
}

function checkShells({ colony, index, growth, shop, freeRefreshShop }: ExpeditionSnapshot) {
  if (colony.shells === undefined) {
    return
  }

  const cleared = index + (growth ? 1 : 0)
  let awarded = 0
  for (let i = 0; i < cleared; i++) {
    awarded += shellBounties[expeditionRoute[i]]
  }
  // At an evolution screen the latest bounty cannot have been spent yet.
  const pending = growth ? shellBounties[expeditionRoute[index]] : 0
  usable(integer(colony.shells, pending, awarded))
  if (!shop) {
    return
  }

  // Stock carries receipts for this visit, including sold slots after a refresh.
  // Shells saved at previous stops can increase the opening balance.
  usable(index > 0 && !shop.lastReefPrices)
  const paidRolls = shop.roll - Number(freeRefreshShop === shop.id)
  const services = paidRolls * shellPrices.refresh + (shop.repaired ? shellPrices.repair : 0)
  const purchases = shop.offers.reduce((sum, card) => sum + (shop.sold.includes(card.id) ? card.price : 0), 0)
  usable(integer(colony.shells + services + purchases, shellBounties[expeditionRoute[index - 1]], awarded))
}

function checkExpedition(expedition: ExpeditionSnapshot, effects: ReturnType<typeof catalystEffects>) {
  const { id, seed, index, colony, game, shop, growth: evolution, freeRefreshShop } = expedition
  usable(typeof id === 'string' && id.length > 0 && integer(seed, 0, 0xffffffff))
  usable(integer(index, 0, expeditionRoute.length - 1))
  const reef = expeditionRoute[index]
  usable(expedition.chartVersion === undefined || expedition.chartVersion === 2)
  const waves = expedition.chartVersion === 2 ? reefEncounters(reef, seed) : expeditionEncounters[reef]
  usable(integer(game.wave, 1, waves.length) && Array.isArray(game.encounters) &&
    game.encounters.length === waves.length && waves.every((wave, i) => game.encounters[i] === wave))
  if (game.combatVersion !== undefined) {
    usable(game.combatVersion === 1 || (game.combatVersion === 2 && expedition.chartVersion === 2))
  }
  usable(game.crossingDrag === undefined || (game.crossingDrag === true && game.combatVersion === 2))
  const opening = reef === 'ember' && game.combatVersion === 2
  const choosingFirst = opening && game.wave === 1 && game.phase === 'reward'
  if (opening) {
    // The first pick belongs to wave one, even before any swimmers arrive.
    const count = choosingFirst ? 0 : Math.max(1, game.wave - 1)
    usable(Array.isArray(game.blessings) && game.blessings.length === count)
    usable(game.blessings.every((id, i) => blessingOffers[i].some(gift => gift.id === id)))
    if (choosingFirst) {
      usable(!game.towers.length && !game.elapsed && !colony.destroyed.length && !colony.reserve.length)
    }
  } else if (game.blessings !== undefined) {
    // Older saves can start receiving blessings partway through a reef.
    usable(Array.isArray(game.blessings) && game.blessings.length < game.wave)
    const first = game.wave - 1 - game.blessings.length
    usable(game.blessings.every((id, i) => blessingOffers[first + i].some(gift => gift.id === id)))
  }
  usable(integer(colony.pearls) && colony.maxHealth === effects.maxHealth && integer(colony.health, 1, colony.maxHealth))
  checkRoster(colony)
  usable(unique(colony.supports) && colony.supports.every(id => typeof id === 'string' &&
    supportInfo(id)?.requires.every(kind => colony.roster.includes(kind))))

  if (evolution !== null) {
    usable(game.phase === 'won' && game.wave === waves.length && index < expeditionRoute.length - 1)
    usable(evolution.next === expeditionRoute[index + 1] && integer(evolution.bounty) &&
      integer(evolution.healed, 0, effects.recovery))
    usable(Array.isArray(evolution.offers) && integer(evolution.offers.length, 1, effects.evolutionChoices) &&
      unique(evolution.offers.map(offer => offer.id)) && evolution.offers.every(offer =>
        validOffer(offer, 'evolution') && (offer.type !== 'recruit' || !colony.roster.includes(offer.kind!))))
  } else {
    usable(game.phase === 'build' || game.phase === 'wave' || (game.phase === 'reward' && game.wave < waves.length))
  }

  if (shop !== null) {
    usable((opening ? choosingFirst : game.phase === 'build') && game.wave === shopWave(index) &&
      shop.id === visitId({ seed, index, wave: game.wave }))
    usable(integer(shop.roll) && typeof shop.repaired === 'boolean' && unique(shop.sold))
    usable(shop.lastReefPrices === undefined || (shop.lastReefPrices === true &&
      index === expeditionRoute.length - 1 && game.combatVersion === 2))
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
      usable(validOffer(offer, 'shop', prices))
      const sold = shop.sold.includes(offer.id)
      if (offer.type === 'recruit') {
        usable(index > 0 && colony.roster.includes(offer.kind!) === sold)
      } else if (sold) {
        usable(colony.mutations.includes(offer.id) || colony.supports.includes(offer.id))
      }
    }
    usable(!effects.freeRefresh || shop.roll === 0 || freeRefreshShop !== undefined)
  }

  // Tidal Shift records the successful visit even after the shop closes.
  if (freeRefreshShop !== undefined) {
    const visit = expeditionRoute.findIndex((_, i) => freeRefreshShop === visitId({ seed, index: i, wave: shopWave(i) }))
    usable(effects.freeRefresh && integer(visit, colony.shells === undefined ? 0 : 1, index))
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

// Both chart versions currently have the same route counts. Keep validation
// independent of layout.ts, which constructs the selected scene on import.
const routeCounts: Record<ReefId, number> = { temple: 1, kelp: 1, ember: 2 }

function checkBattle({ colony, game, index }: ExpeditionSnapshot) {
  usable(integer(game.nextId, 1) && nonnegative(game.elapsed) && nonnegative(game.sparkUntil))
  usable(nonnegative(game.remainder) && game.remainder < 1 / 60)
  usable([game.queue, game.enemies, game.shots, game.fireAt].every(Array.isArray))
  if (game.phase === 'wave') {
    usable(game.queue.length + game.enemies.length > 0)
  } else {
    usable(!game.queue.length && !game.enemies.length && !game.shots.length && game.remainder === 0)
  }
  const validId = (id: number) => integer(id, 1, game.nextId - 1)
  const ids = [...game.towers, ...game.enemies, ...game.shots].map(item => item.id)
  usable(unique(ids) && ids.every(validId))
  for (const turret of game.towers) {
    usable(point(turret) && integer(turret.hp, 1, turret.maxHp) && integer(turret.maxHp, 1))
    usable(nonnegative(turret.disabledUntil) && typeof turret.exposed === 'boolean')
    usable(turret.food === undefined || (turret.kind === 'clam' && integer(turret.food, 0, 2)))
    if (turret.regrowAt !== undefined) {
      usable(game.combatVersion === 2 && game.phase === 'wave' && turret.kind === 'clam' &&
        nonnegative(turret.regrowAt) && turret.regrowAt <= game.elapsed + clamRegrowth)
    }
    usable(turret.effectCount === undefined || integer(turret.effectCount))
    if (turret.mutationHits !== undefined) {
      usable(game.combatVersion === 2 && rooted(turret.kind) && integer(turret.mutationHits) &&
        colony.mutations.some(id => mutationInfo(id)?.kind === turret.kind))
    }
    usable(turret.charge === undefined || integer(turret.charge, 0, 2))
    usable(turret.primaryId === undefined || validId(turret.primaryId))
  }

  const lastRoute = routeCounts[expeditionRoute[index]] - 1
  for (const swimmer of [...game.queue, ...game.enemies]) {
    usable(['dart', 'jelly', 'puffer', 'crab', 'eel', 'manta'].includes(swimmer.kind))
    usable(['standard', 'large'].includes(swimmer.variant) && integer(swimmer.routeIndex, 0, lastRoute))
  }
  usable(game.queue.every((spawn, index) => nonnegative(spawn.at) &&
    (index === 0 || spawn.at >= game.queue[index - 1].at)))
  for (const enemy of game.enemies) {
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
    if (enemy.mark !== undefined) {
      usable(nonnegative(enemy.mark.bonus) && nonnegative(enemy.mark.left) && enemy.mark.left <= 2.4)
      usable(enemy.mark.fromId === undefined || validId(enemy.mark.fromId))
      usable(enemy.mark.spentOnce === undefined || (enemy.mark.spentOnce === true && colony.mutations.includes('twinSuns')))
    }
    if (enemy.poison !== undefined) {
      usable(nonnegative(enemy.poison.damage) && nonnegative(enemy.poison.left) && enemy.poison.left <= 3 &&
        nonnegative(enemy.poison.next) && enemy.poison.next <= 0.501)
      usable(enemy.poison.fromId === undefined || validId(enemy.poison.fromId))
    }
    if (enemy.control !== undefined) {
      const { kind, left, speed } = enemy.control
      usable(['maw', 'orchid', 'clam'].includes(kind) && nonnegative(left) && left <= 1.81 &&
        nonnegative(speed) && speed <= 7.34)
    }
    usable(enemy.immune === undefined || (nonnegative(enemy.immune) && enemy.immune <= 1))
    usable(enemy.lured === undefined || typeof enemy.lured === 'boolean')
    usable(enemy.bud === undefined || nonnegative(enemy.bud))
    usable(enemy.budFromId === undefined || (enemy.bud !== undefined && validId(enemy.budFromId)))
  }
  for (const shot of game.shots) {
    // A shot can outlive both the turret that fired it and its original target.
    usable(colony.roster.includes(shot.kind) && point(shot.from) && point(shot.to))
    usable(validId(shot.fromId) && validId(shot.toId) && typeof shot.fromTower === 'boolean')
    usable(nonnegative(shot.age) && nonnegative(shot.duration) && shot.age < shot.duration && nonnegative(shot.blast))
    usable(shot.radius === undefined || nonnegative(shot.radius))
    if (shot.kind === 'reed') {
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
    const effects = catalystEffects(lineage.catalysts)
    if (saved.active !== null) {
      checkExpedition(saved.active, effects)
    }
    const result = saved.lastResult
    if (result !== null) {
      usable(saved.active === null && integer(result.index, 0, expeditionRoute.length - 1))
      usable(integer(result.wave, 1, expeditionEncounters[expeditionRoute[result.index]].length))
      usable(integer(result.pearls) && integer(result.health, 0, effects.maxHealth))
      usable((result.outcome === 'won' && result.reason === 'victory') ||
        (result.outcome === 'lost' && ['seed', 'stranded'].includes(result.reason)))
      checkRoster(result)
    }
    usable(includesProgress(lineage, earned(lineage, saved)))
    return saved
  } catch (cause) {
    throw new Error('This expedition has incomplete data. Your previous save is preserved.', { cause })
  }
}
