import './style.css'
import './session.css'
import { arriving, notice, prepareScene, savedExpedition } from './session.ts'
import { routeFor } from './expeditionTypes.ts'

async function boot() {
  if (new URLSearchParams(location.search).has('history')) {
    const { showHistory } = await import('./history.ts')
    await showHistory()
    return
  }
  await prepareScene()
  const opening = document.querySelector('#opening')!
  const saved = savedExpedition()
  if (arriving && saved) {
    opening.querySelector('span')!.textContent = `Entering reef ${saved.index + 1} of ${routeFor(saved.game.combatVersion ?? 1).length}…`
  }

  try {
    await import('./main.ts')
    opening.remove()
  } catch (error) {
    console.error(error)
    const message = error instanceof Error ? error.message : 'The reef could not load.'
    opening.querySelector('span')!.textContent = 'Could not open the reef.'
    await notice('Could not open the reef', message, ['Close'])
  }
}

void boot()
