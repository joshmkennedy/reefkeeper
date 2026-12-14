import './style.css'
import './session.css'
import { arriving, notice, prepareScene, savedExpedition } from './session.ts'
import { expeditionRoute } from './expeditionTypes.ts'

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
    opening.querySelector('span')!.textContent = `Entering reef ${saved.index + 1} of ${expeditionRoute.length}…`
  }

  try {
    await import('./main.ts')
    opening.remove()
  } catch (error) {
    console.error(error)
    const message = error instanceof Error ? error.message : 'The reef could not load.'
    await notice('Could not open the reef', message, ['Reload'])
    location.reload()
  }
}

void boot()
