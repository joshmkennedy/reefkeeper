import { JellyDischarge } from './jellyDischarge.ts'
import { reefEncounters } from './encounters.ts'
import { Expedition } from './expedition.ts'
import { chartVersionFor, combatVersions, routeFor, type ReefId, expeditionRoute } from './expeditionTypes.ts'
import { currentCombatVersion, Game } from './game.ts'
import { battleMap, type Point } from './layout.ts'
import { mutationInfo, supportInfo } from './mutations.ts'
import { isOpener, isSpecies, recruits, rosterLimit, species, type Species } from './species.ts'

// Compare the opening purchase without changing expedition drafts or Lineage.
const openings: Species[][] = [
  ['coral'], ['drum'], ['urchin'], ['spore'], ['reed'],
  ['coral', 'reed'], ['coral', 'spore'], ['coral', 'maw'],
]

function templeOpening(reef: ReefId, options: URLSearchParams) {
  if (reef === 'temple' && !options.has('combat')) {
    return openings.find(team => team.join(',') === options.get('opening'))
  }
}

function numberOption(value: string | null, fallback: number, min: number, max: number) {
  if (!value || !/^\d+$/.test(value)) {
    return fallback
  }
  const n = Number(value)
  return Number.isSafeInteger(n) && n >= min && n <= max ? n : fallback
}

function practiceRoster(value: string | null) {
  const ids = value?.split(',')
  if (ids && ids.length <= rosterLimit && new Set(ids).size === ids.length && ids.every(isSpecies)
    && isOpener(ids[0]) && !ids.slice(1).some(isOpener)) {
    return ids
  }
  return ['coral' as const, ...recruits]
}

// Internal replay links skip the campaign save and keep the same school on retry.
export function practiceVersion(reef: ReefId, options: URLSearchParams) {
  return combatVersions.find(v => String(v) === options.get('combat') && routeFor(v).includes(reef)) ?? currentCombatVersion
}

function dischargeTest(reef: ReefId, options: URLSearchParams) {
  return options.get('experiment') === 'discharge' && practiceVersion(reef, options) >= 21 && reef === 'ember'
}

export function practiceSeed(options: URLSearchParams) {
  return numberOption(options.get('seed'), 80, 0, 0xffffffff)
}

export function practiceRun(reef: ReefId, onRock: (point: Point) => boolean, options = new URLSearchParams()) {
  const seed = practiceSeed(options)
  const combatVersion = practiceVersion(reef, options)
  const run = new Expedition({ seed, combatVersion })
  run.index = expeditionRoute.indexOf(reef)
  const colony = run.colony
  const opening = templeOpening(reef, options)
  colony.roster = opening ? [...opening] : practiceRoster(options.get('roster'))
  const cheapest = Math.min(...colony.roster.map(k => species[k].cost))
  const budget = opening ? colony.pearls : [120, 210, 330, 390, 450][run.index]
  colony.pearls = numberOption(options.get('pearls'), budget, cheapest, Number.MAX_SAFE_INTEGER)
  colony.health = numberOption(options.get('health'), colony.maxHealth, 1, colony.maxHealth)
  const mutations = options.get('mutations')?.split(',') ?? []
  const eligible = mutations.every(id => {
    const card = mutationInfo(id)
    return card && (card.since ?? 1) <= combatVersion && card.requires.every(kind => colony.roster.includes(kind))
  })
  if (eligible) {
    colony.mutations = [...new Set(mutations)]
  }
  const supports = options.get('supports')?.split(',') ?? []
  if (supports.every(id => supportInfo(id)?.requires.every(kind => colony.roster.includes(kind)))) {
    colony.supports = [...new Set(supports)]
  }
  run.game = new Game(battleMap(reef, chartVersionFor(combatVersion, reef, seed)), onRock, {
    seed, colony, encounters: reefEncounters(reef, run.seed, combatVersion), combatVersion,
  })
  if (dischargeTest(reef, options)) {
    run.game.discharge = new JellyDischarge()
  }
  return run
}

export function practiceControls(reef: ReefId, reset: (reef: ReefId) => void, exit: () => void) {
  const controls = document.createElement('nav')
  controls.id = 'practice'
  controls.setAttribute('aria-label', 'Practice')
  const opening = templeOpening(reef, new URLSearchParams(location.search))
  const choices = opening
    ? openings.map(team => `<option value="${team.join(',')}">${team.map(id => species[id].name).join(' + ')}</option>`)
    : expeditionRoute.map(id => `<option value="${id}">${battleMap(id).name}</option>`)
  controls.innerHTML = `<span>${opening ? 'Opening' : 'Practice'}</span>
    <select aria-label="${opening ? 'Practice opening' : 'Practice reef'}">${choices.join('')}</select>
    <button>Reset</button><button>Exit</button>`
  const label = controls.querySelector('span')!
  const select = controls.querySelector('select')!
  select.value = opening ? opening.join(',') : reef
  function showMode() {
    if (!opening) {
      const params = new URLSearchParams(location.search)
      label.textContent = dischargeTest(select.value as ReefId, params) ? 'Practice · Discharge test' : 'Practice'
    }
  }
  showMode()
  select.onchange = () => {
    showMode()
    if (opening) {
      const url = new URL(location.href)
      url.searchParams.set('opening', select.value)
      history.replaceState(history.state, '', url)
    }
    reset(opening ? reef : select.value as ReefId)
  }
  const [retry, leave] = controls.querySelectorAll('button')
  retry.onclick = () => reset(opening ? reef : select.value as ReefId)
  leave.onclick = exit
  document.body.append(controls)
  return controls
}
