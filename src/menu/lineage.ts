import {
  availableEssence, canUnlock, catalystIds, catalysts, earnedEssence, entryIds,
  milestoneCount, milestoneRewards, milestones,
  type CatalystId, type EntryId, type Lineage, type Milestone,
} from '../lineage.ts'
import { mutationInfo } from '../mutations.ts'
import { relicArt } from '../relics.ts'
import { recruitNotes, species, type Species } from '../game.ts'
import { icon, offerArt } from '../ui.ts'
import './lineage.css'

const milestoneHints = {
  discovered: 'See it',
  integrated: 'Recruit or acquire it',
  flourished: 'Win with it',
}

const emblems: Record<CatalystId, Parameters<typeof relicArt>[0]> = {
  tidalShift: 'whirlpool',
  nutrientUpwelling: 'upwelling',
  resilience: 'carapace',
  regenerativeBloom: 'rebirth',
  adaptiveRadiation: 'prism',
}

function entry(id: EntryId, step: Milestone | undefined, photos: Record<string, string>) {
  const mutation = mutationInfo(id)
  if (!step) {
    return `<div class="lineage-unknown">${icon(mutation ? 'flower' : 'seed')} Undiscovered ${mutation ? 'mutation' : 'species'}</div>`
  }

  const kind = mutation?.kind ?? (id as Species)
  const art = mutation ? offerArt(id, 'lineage-' + id, photos) : `<img alt="" src="${photos[kind]}">`
  const progress = milestones.map((stage, index) =>
    `<i data-reached="${index <= milestones.indexOf(step)}" title="${stage}"></i>`,
  ).join('')
  return `<div class="lineage-entry" data-step="${step}">
    <div class="lineage-record">
      ${art}
      <div>
        <strong>${mutation?.name ?? species[kind].name}</strong>
        <span class="lineage-step">${progress} ${step}</span>
      </div>
    </div>
    <div>${mutation?.description ?? recruitNotes[kind]}</div>
  </div>`
}

function catalyst(id: CatalystId, lineage: Lineage, active: boolean) {
  const { name, description, cost } = catalysts[id]
  const owned = lineage.catalysts.includes(id)
  const enabled = !active && canUnlock(lineage, id)
  const remaining = availableEssence(lineage) - cost
  const label = owned ? 'Active' : enabled ? 'Unlock' : remaining < 0 ? `${-remaining} short` : 'Locked'
  const hint = enabled ? `${remaining} Essence left after unlocking` : 'Spend Essence between expeditions'
  const details = owned ? 'Active' : `${label} · ${cost} Essence · ${hint}`
  return `<div class="lineage-catalyst" data-owned="${owned}">
    ${relicArt(emblems[id], 'catalyst-' + id)}
    <div><strong>${name}</strong>${description}</div>
    <button data-catalyst="${id}" ${enabled ? '' : 'disabled'} ${owned ? '' : `title="${hint}"`}
      aria-label="${name} · ${details}">
      ${label}${owned ? '' : `<small>${cost} Essence</small>`}
    </button>
  </div>`
}

export function lineageView(lineage: Lineage, photos: Record<string, string>, active: boolean) {
  const complete = entryIds.filter(id => lineage.entries[id] === 'flourished').length
  const total = entryIds.length * milestones.length
  const legend = milestones.map(stage =>
    `<div><b>${stage} +${milestoneRewards[stage]}</b>${milestoneHints[stage]}</div>`,
  ).join('')
  return `<div class="lineage" data-page="entries">
    <div class="lineage-head">
      <div><strong>${milestoneCount(lineage)} / ${total} milestones</strong>${complete} of ${entryIds.length} entries complete</div>
      <h2 id="menu-heading">Lineage</h2>
      <div><strong>${icon('flower')} ${availableEssence(lineage)} Essence</strong>${earnedEssence(lineage)} earned in total</div>
    </div>
    <div class="lineage-tabs">
      <button data-menu="entries" aria-current="page">Entries</button>
      <button data-menu="catalysts">Catalysts</button>
    </div>
    <div class="lineage-scroll" tabindex="0" role="region" aria-label="Lineage history and rewards">
      <div class="lineage-history">
        <h3>Species &amp; mutations</h3>
        <div>Earn Essence once per milestone. Skipped offers count as discoveries.</div>
        <div class="lineage-legend">${legend}</div>
        <div class="lineage-entries">${entryIds.map(id => entry(id, lineage.entries[id], photos)).join('')}</div>
      </div>
      <div class="lineage-catalysts">
        <h3>Catalysts <small>${lineage.catalysts.length} / ${catalystIds.length} active</small></h3>
        ${active
          ? '<div class="lineage-locked">Spend Essence after this expedition ends.</div>'
          : '<div>Unlock permanent effects for future expeditions.</div>'}
        ${catalystIds.map(id => catalyst(id, lineage, active)).join('')}
      </div>
    </div>
    <div class="lineage-scroll-cue" aria-hidden="true">Scroll to explore more discoveries <span>↓</span></div>
    <div role="status"></div>
  </div>`
}

export function selectLineagePage(view: HTMLElement, page: string) {
  view.dataset.page = page
  for (const button of view.querySelectorAll<HTMLButtonElement>('[data-menu]')) {
    if (button.dataset.menu === page) {
      button.setAttribute('aria-current', 'page')
    } else {
      button.removeAttribute('aria-current')
    }
  }
  view.querySelector('.lineage-scroll')!.scrollTop = 0
}

// The scroll region and compact page switcher share the title menu's arrow keys.
export function navigateLineage(view: HTMLElement, event: KeyboardEvent) {
  const pages = view.querySelector<HTMLElement>('.lineage-tabs')!
  if (pages.offsetWidth && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
    const page = view.dataset.page === 'entries' ? 'catalysts' : 'entries'
    selectLineagePage(view, page)
    pages.querySelector<HTMLButtonElement>('[aria-current]')!.focus()
    event.preventDefault()
    return
  }

  const scroll = view.querySelector<HTMLElement>('.lineage-scroll')!
  const scrolling = document.activeElement === scroll && (
    (event.key === 'ArrowUp' && scroll.scrollTop > 0) ||
    (event.key === 'ArrowDown' && scroll.scrollTop + scroll.clientHeight < scroll.scrollHeight - 1)
  )
  if (scrolling || event.key === 'PageUp' || event.key === 'PageDown') {
    const distance = event.key.startsWith('Page') ? scroll.clientHeight * 0.85 : 52
    scroll.scrollBy(0, event.key.endsWith('Down') ? distance : -distance)
    event.preventDefault()
  }
}
