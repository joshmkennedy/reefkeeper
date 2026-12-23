import type { Expedition } from './expedition.ts'
import type { Tutorial } from './save.ts'
import { species, type Species } from './species.ts'

type Step = 'shrine' | 'gate' | 'pan' | 'card' | 'plant' | 'inspect' | 'upgrade' | 'start' | 'seed'

// Follow real commands. A second planting, early start or unaffordable
// upgrade must never leave the player waiting for a prescribed purchase.
export function tutorialStep(run: Expedition, guide: Tutorial | undefined, selected: number, kind?: Species): Step | undefined {
  const { game } = run
  if (!guide || guide.expeditionId !== run.id || run.index !== 0 || game.map.id !== 'temple' ||
      game.wave !== 1 || run.result) {
    return
  }
  if (game.phase === 'wave') {
    return game.waveSeconds < 6 ? 'seed' : undefined
  }
  if (game.phase !== 'build') {
    return
  }
  if (kind) {
    return 'plant'
  }
  const [first] = game.turrets
  if (!first) {
    return 'card'
  }
  if (game.turrets.length > 1 || first.level > 1) {
    return 'start'
  }
  if (selected === first.id && game.pearls >= game.upgradeCost(first)) {
    return 'upgrade'
  }
  return guide.inspected || selected >= 0 ? 'start' : 'inspect'
}

type ScreenPoint = { x: number, y: number }

export function firstWaveGuide(hud: HTMLElement, signal: AbortSignal) {
  const hint = hud.querySelector<HTMLElement>('.tutorial')!
  const skip = hud.querySelector<HTMLButtonElement>('[data-action="skip-tutorial"]')!
  const touch = matchMedia('(pointer: coarse)').matches
  const click = touch ? 'Tap' : 'Click'
  const copy = {
    shrine: 'Protect the seed',
    gate: 'Enemies enter here',
    pan: '',
    plant: click + ' the seabed',
    inspect: 'Select your turret',
    upgrade: 'Upgrade with pearls',
    start: '',
    seed: 'Protect the seed',
  }
  let step: Step | undefined
  let target: HTMLElement | undefined
  let width = 0
  let lastX: number | undefined
  let lastY: number | undefined
  let layoutChanged = false
  window.addEventListener('resize', () => {
    layoutChanged = true
  }, { signal })

  function pointAt(x: number, y: number, below: boolean) {
    x = Math.round(x)
    y = Math.round(y)
    if (lastX === x && lastY === y) {
      return
    }
    lastX = x
    lastY = y
    const besideMap = (step === 'seed' || step === 'gate') && (innerHeight <= 500 || innerWidth <= 974)
    const inset = besideMap ? 64 : 8
    const center = Math.max(width / 2 + inset, Math.min(innerWidth - width / 2 - 8, x))
    const left = Math.round(center - width / 2)
    const top = Math.round(below ? y + 15 : y - 15)
    const arrow = Math.round(Math.max(12, Math.min(width - 12, x - left)))
    hint.classList.toggle('below', below)
    hint.style.transform = `translate(${left}px, ${top}px) translateY(${below ? 0 : -100}%)`
    hint.style.setProperty('--arrow', arrow + 'px')
  }

  return function guide(next: Step | undefined, opener: Species, point?: ScreenPoint) {
    const onReef = next === 'inspect' || next === 'shrine' || next === 'gate'
    if (step !== next || (layoutChanged && next)) {
      layoutChanged = false
      target?.classList.remove('guided')
      target = undefined
      step = next
      skip.hidden = !step
      hint.hidden = !step || step === 'pan'
      lastX = undefined
      if (!step) {
        hint.textContent = ''
        delete hud.dataset.guide
        return
      }
      hud.dataset.guide = step
      hint.textContent = step === 'card' ? click + ' or drag ' + species[opener].name : copy[step]
      width = hint.offsetWidth
      if (!onReef && step !== 'pan') {
        const selector = step === 'card' || step === 'plant' ? '.specimen.' + opener + ' .card' : '[data-action="' + step + '"]'
        target = hud.querySelector<HTMLElement>(selector)!
        target.classList.add('guided')
        const rect = target.getBoundingClientRect()
        // Portrait stacks the forecast directly below the health bar.
        if (step === 'seed' && innerWidth <= 700 && innerHeight > 500) {
          const health = hud.querySelector('.identity')!.getBoundingClientRect()
          hint.style.transform = 'translate(' + (health.right + 16) + 'px, ' + (health.top + health.height / 2) + 'px) translateY(-50%)'
          return
        }
        const below = step === 'seed' || step === 'start'
        const edge = step === 'upgrade' ? hud.querySelector('#inspect')!.getBoundingClientRect().top
          : below ? rect.bottom : rect.top
        pointAt(rect.left + rect.width / 2, edge, below)
      }
    }

    if (onReef) {
      const visible = point && point.x >= 0 && point.x <= innerWidth && point.y >= 0 && point.y <= innerHeight
      if (hint.hidden === !!visible) {
        hint.hidden = !visible
      }
      if (visible) {
        const header = innerHeight <= 500 ? 160 : 202
        const below = point.y < (step === 'inspect' ? header : 125)
        const gap = step === 'inspect' ? 28 : Math.min(70, innerHeight * 0.12)
        pointAt(point.x, point.y + (below ? gap : -gap), below)
      }
    }
  }
}
