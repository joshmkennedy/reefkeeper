import { openSave, StaleSaveError, type ExpeditionSave, type Tutorial } from './save.ts'
import { emptyLineage, advanceLineage, discover, type Lineage } from './lineage.ts'
import type { Expedition } from './expedition.ts'
import { expeditionRoute } from './expeditionTypes.ts'

// Read the durable record before building the first reef.
let saves: ExpeditionSave
let lineage: Lineage
let firstExpedition = false
export let tutorial: Tutorial | undefined

// Claim the first visit on Defend reef, before the first checkpoint. A
// restart can happen while that checkpoint is still waiting on storage.
export function beginTutorial(expedition: Expedition) {
  tutorial = firstExpedition && !practice ? { expeditionId: expedition.id, inspected: false } : undefined
  firstExpedition = false
}

export function advanceTutorial(expedition: Expedition, action: 'inspect' | 'skip') {
  if (!tutorial || tutorial.expeditionId !== expedition.id || (action === 'inspect' && tutorial.inspected)) {
    return
  }
  tutorial = action === 'skip' ? undefined : { ...tutorial, inspected: true }
  checkpoint(expedition)
}

export let practice = expeditionRoute.find(id => new URLSearchParams(location.search).get('practice') === id)
export let arriving = false
export let blocked = false
export let changingReef = false

export function savedExpedition() {
  return saves?.current.active ?? undefined
}

export function getLineage() {
  return lineage
}

export function notice(title: string, message: string, choices: string[]) {
  const dialog = document.createElement('dialog')
  dialog.className = 'expedition-notice'
  const heading = document.createElement('h2')
  heading.textContent = title
  const body = document.createElement('p')
  body.textContent = message
  dialog.append(heading, body)
  dialog.setAttribute('aria-label', title)
  dialog.oncancel = (event) => event.preventDefault()
  dialog.onkeydown = (event) => event.stopPropagation()

  return new Promise<number>((resolve) => {
    choices.forEach((choice, index) => {
      const button = document.createElement('button')
      button.textContent = choice
      if (index === 0) {
        button.className = 'primary'
      }
      button.onclick = () => {
        dialog.close()
        dialog.remove()
        resolve(index)
      }
      dialog.append(button)
    })
    document.body.append(dialog)
    dialog.showModal()
  })
}

export async function prepareScene() {
  if (practice) {
    tutorial = undefined
    firstExpedition = false
    lineage = emptyLineage()
    arriving = true
    return
  }
  let temporary = false
  while (true) {
    try {
      saves = await openSave(temporary)
      break
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'Your browser could not read the save.'
      const guidance = temporary
        ? ' Neither browser storage nor temporary storage is available. Allow site storage, then retry.'
        : ' You can retry or play in this tab only. A temporary expedition ends when you close this tab.'
      const choice = await notice('Cannot open your expedition', reason + guidance,
        temporary ? ['Retry'] : ['Retry', 'Play in this tab'])
      temporary = choice === 1
    }
  }
  lineage = saves.current.profile.lineage
  const active = savedExpedition()
  const { revision, profile, lastResult } = saves.current
  firstExpedition = revision === 0 && !profile.legacyDefended && !active && !lastResult
  tutorial = active && profile.tutorial?.expeditionId === active.id ? profile.tutorial : undefined
  const url = new URL(location.href)
  url.searchParams.delete('level')
  url.hash = ''
  const state = { ...history.state }
  arriving = !!active && state.reefArrival === active.id && state.reefRevision === saves.current.revision
  delete state.reefArrival
  delete state.reefRevision
  history.replaceState(state, '', url)
  if (saves.temporary && !document.querySelector('#temporary-expedition')) {
    const banner = document.createElement('div')
    banner.id = 'temporary-expedition'
    banner.textContent = 'Temporary expedition · Saved in this tab only'
    document.body.append(banner)
  }
}

export function setPractice(next: typeof practice) {
  practice = next
  const url = next ? new URL(location.href) : new URL('./', location.href)
  if (next) {
    url.searchParams.set('practice', next)
  }
  history.replaceState(history.state, '', url)
}

let restoreLatest: () => void
export function onSaveReplaced(restore: () => void) {
  restoreLatest = restore
}

async function recover(error: unknown) {
  if (error instanceof StaleSaveError) {
    await notice('Another tab updated this expedition', 'Reopen the latest save to continue.', ['Open latest save'])
    pending = undefined
    saves.close()
    await prepareScene()
    restoreLatest()
    blocked = false
    return false
  }
  await notice('Expedition paused', 'The browser could not save your progress. Retry before leaving the reef.', ['Retry save'])
  return true
}

// Only one writer touches storage. If it falls behind, the latest snapshot
// already includes all earlier commands, including paid orders and sale receipts.
let pending: Expedition | undefined
let writing: Promise<void> | undefined
async function flush() {
  while (pending) {
    const expedition = pending
    pending = undefined
    try {
      await saves.checkpoint(expedition, lineage, tutorial)
      blocked = false
    } catch (error) {
      blocked = true
      if (!(await recover(error))) {
        return
      }
      pending ??= expedition
    }
  }
}

export function checkpoint(expedition: Expedition, seen?: readonly string[]) {
  if (practice || changingReef || blocked) {
    return
  }
  const { game } = expedition
  if (expedition.index !== 0 || game.wave !== 1 || (game.phase !== 'build' && game.phase !== 'wave') || expedition.result) {
    tutorial = undefined
  }
  if (seen) {
    lineage = discover(lineage, seen)
  }
  // Apply progress before coalescing writes. A quick restart can replace a
  // winning snapshot, but it must never replace the milestones it earned.
  // Recruitment and mutation choices happen during preparation or between reefs.
  if (expedition.game.phase !== 'wave') {
    lineage = advanceLineage(lineage, expedition.colony, expedition.result?.outcome === 'won')
  }
  pending = expedition
  writing ??= flush().finally(() => {
    writing = undefined
  })
}

export async function saveArrival(expedition: Expedition) {
  checkpoint(expedition)
  changingReef = true
  try {
    await writing
    const saved = savedExpedition()
    return !blocked && saved?.id === expedition.id && saved.index === expedition.index
  } finally {
    changingReef = false
  }
}

export function discoverOffers(expedition: Expedition, ids: string[]) {
  const next = discover(lineage, ids)
  if (next !== lineage) {
    lineage = next
    checkpoint(expedition)
  }
}

export async function purchaseCatalyst(id: string): Promise<boolean> {
  // The recap can open before the final battle checkpoint is durable.
  await writing
  if (practice || blocked || changingReef || savedExpedition()) {
    return false
  }
  blocked = true
  try {
    while (true) {
      try {
        const purchased = await saves.unlock(id)
        lineage = saves.current.profile.lineage
        return purchased
      } catch (error) {
        if (!(await recover(error))) {
          return false
        }
      }
    }
  } finally {
    blocked = false
  }
}

export async function verifyCurrent() {
  if (practice || !saves) {
    return
  }
  while (!changingReef && !blocked) {
    try {
      await saves.check()
      return
    } catch (error) {
      if (blocked || changingReef) {
        return
      }
      blocked = true
      if (!(await recover(error))) {
        return
      }
      blocked = false
    }
  }
}
