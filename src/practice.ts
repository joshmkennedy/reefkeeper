import { reefEncounters } from './encounters.ts'
import { Expedition } from './expedition.ts'
import { type ReefId, expeditionRoute } from './expeditionTypes.ts'
import { Game } from './game.ts'
import { battleMap, type Point } from './layout.ts'
import { speciesIds } from './species.ts'

// Internal replay links skip the campaign save and keep the same school on retry.
export function practiceRun(reef: ReefId, onRock: (point: Point) => boolean) {
  const run = new Expedition({ seed: 80 })
  run.index = expeditionRoute.indexOf(reef)
  run.colony.roster = [...speciesIds]
  run.colony.pearls = [120, 210, 330][run.index]
  run.game = new Game(battleMap(reef), onRock, {
    colony: run.colony, encounters: reefEncounters(reef, run.seed),
  })
  return run
}

export function practiceControls(reef: ReefId, reset: () => void) {
  const controls = document.createElement('nav')
  controls.id = 'practice'
  controls.setAttribute('aria-label', 'Practice')
  controls.innerHTML = `<span>Practice</span>
    <select aria-label="Practice reef">${expeditionRoute.map(id =>
      `<option value="${id}">${battleMap(id).name}</option>`).join('')}</select>
    <button>Reset</button><a href="./">Exit</a>`
  const select = controls.querySelector('select')!
  select.value = reef
  select.onchange = () => {
    const url = new URL(location.href)
    url.searchParams.set('practice', select.value)
    location.assign(url)
  }
  controls.querySelector('button')!.onclick = reset
  document.body.append(controls)
  return controls
}
