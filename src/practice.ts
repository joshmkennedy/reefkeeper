import { reefEncounters } from './encounters.ts'
import { Expedition } from './expedition.ts'
import { combatVersions, routeFor, type ReefId, expeditionRoute } from './expeditionTypes.ts'
import { currentCombatVersion, Game } from './game.ts'
import { battleMap, type Point } from './layout.ts'
import { mutationInfo } from './mutations.ts'
import { isSpecies, rosterLimit, species, speciesIds } from './species.ts'

function numberOption(value: string | null, fallback: number, min: number, max: number) {
  if (!value || !/^\d+$/.test(value)) {
    return fallback
  }
  const n = Number(value)
  return Number.isSafeInteger(n) && n >= min && n <= max ? n : fallback
}

function practiceRoster(value: string | null) {
  const ids = value?.split(',')
  if (ids && ids[0] === 'coral' && ids.length <= rosterLimit &&
      new Set(ids).size === ids.length && ids.every(isSpecies)) {
    return ids
  }
  return [...speciesIds]
}

// Internal replay links skip the campaign save and keep the same school on retry.
export function practiceVersion(reef: ReefId, options: URLSearchParams) {
  return combatVersions.find(v => String(v) === options.get('combat') && routeFor(v).includes(reef)) ?? currentCombatVersion
}

export function practiceRun(reef: ReefId, onRock: (point: Point) => boolean, options = new URLSearchParams()) {
  const seed = numberOption(options.get('seed'), 80, 0, 0xffffffff)
  const combatVersion = practiceVersion(reef, options)
  const run = new Expedition({ seed, combatVersion })
  run.index = expeditionRoute.indexOf(reef)
  const colony = run.colony
  colony.roster = practiceRoster(options.get('roster'))
  const cheapest = Math.min(...colony.roster.map(k => species[k].cost))
  colony.pearls = numberOption(options.get('pearls'), [120, 210, 330, 390, 450][run.index], cheapest, Number.MAX_SAFE_INTEGER)
  colony.health = numberOption(options.get('health'), colony.maxHealth, 1, colony.maxHealth)
  const mutations = options.get('mutations')?.split(',') ?? []
  if (mutations.every(id => mutationInfo(id)?.requires.every(kind => colony.roster.includes(kind)))) {
    colony.mutations = [...new Set(mutations)]
  }
  run.game = new Game(battleMap(reef, combatVersion >= 3 ? 3 : 2), onRock, {
    seed, colony, encounters: reefEncounters(reef, run.seed, combatVersion), combatVersion,
  })
  return run
}

export function practiceControls(reef: ReefId, reset: (reef: ReefId) => void, exit: () => void) {
  const controls = document.createElement('nav')
  controls.id = 'practice'
  controls.setAttribute('aria-label', 'Practice')
  controls.innerHTML = `<span>Practice</span>
    <select aria-label="Practice reef">${expeditionRoute.map(id =>
      `<option value="${id}">${battleMap(id).name}</option>`).join('')}</select>
    <button>Reset</button><button>Exit</button>`
  const select = controls.querySelector('select')!
  select.value = reef
  select.onchange = () => reset(select.value as ReefId)
  const [retry, leave] = controls.querySelectorAll('button')
  retry.onclick = () => reset(select.value as ReefId)
  leave.onclick = exit
  document.body.append(controls)
  return controls
}
