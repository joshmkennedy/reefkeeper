import './expeditionPanels.css'
import './victory.css'
import crest from './menu/crest.svg'
import { highlightValues, trophies } from './blessings.ts'
import { recruitArt } from './relics.ts'
import { species, type Game } from './game.ts'
import { availableEssence, earnedEssence, entryIds, milestoneCount, milestones, type Lineage } from './lineage.ts'
import { rosterLimit, speciesNotes } from './species.ts'
import { mutationInfo } from './mutations.ts'
import type { Expedition } from './expedition.ts'
import { reefBounty } from './rewards.ts'
import type { Evolution, Offer, ExpeditionResult, Visit } from './expeditionTypes.ts'
import { enemyNames, icon, menuIcon, offerArt } from './ui.ts'

type Photos = Record<string, string>

const pearl = '<i class="pearl" aria-hidden="true"></i>'

function rosterStatus(expedition: Expedition) {
  const count = expedition.colony.roster.length
  if (count > rosterLimit) {
    return `Roster full · ${count} species`
  }
  return `Roster${count === rosterLimit ? ' full' : ''} ${count}/${rosterLimit}`
}

function balance(expedition: Expedition) {
  const { pearls, health, maxHealth } = expedition.colony
  return `<div class="expedition-balance" aria-live="polite">
    <span>${pearl} ${pearls} pearls</span>
    <span>${icon('seed')} Seed ${health}/${maxHealth}</span>
  </div>`
}

function forecast(game: Game, photos: Photos) {
  const incoming = game.preview.map(({ kind, count }) =>
    `<span><img alt="" src="${photos[kind]}">${count} ${enemyNames[kind]}</span>`,
  ).join('')
  return `<div class="expedition-forecast">
    ${icon('current')}
    <div>
      <strong>Incoming</strong>
      Wave ${game.wave} of ${game.waveCount}
    </div>
    <div class="expedition-school">${incoming}</div>
  </div>`
}

function offerLabel(offer: Offer) {
  switch (offer.type) {
    case 'recruit':
      return 'Recruitment'
    case 'mutation':
      return 'Mutation'
    case 'support':
      return offer.id === 'borrowedTide' ? 'Support · This reef' : 'Support · Next wave'
    case 'pearls':
      return 'Instant'
  }
}

function offerPicture(photos: Photos, offer: Offer, slot: number) {
  return offer.type === 'recruit' && offer.kind
    ? recruitArt(photos[offer.kind])
    : offerArt(offer.id, 'expedition-' + slot)
}

function effectText(offer: Offer) {
  if (offer.type === 'recruit' && offer.kind) {
    return highlightValues(speciesNotes[offer.kind])
  }
  // Keep the original description in serialized offers for existing expeditions.
  if (offer.id === 'stormRelay') {
    return highlightValues('Each charged strike by your first Coral adds +50% base damage to the second’s next direct hit within 6s.')
  }

  return highlightValues(offer.description)
}

function shopCard(photos: Photos, offer: Offer, slot: number, error: string | null, sold: boolean) {
  const { id, kind, name, price } = offer
  const planting = offer.type === 'recruit' && kind ? ` · Plant ${pearl} ${species[kind].cost}` : ''
  let label = `${error ? 'Cost' : 'Buy'} ${pearl} ${price}`
  if (offer.type === 'recruit' && kind) {
    label = sold ? 'Recruited' : 'Recruit ' + pearl + ' ' + price
  } else if (sold) {
    label = 'Purchased'
  }

  return `<button class="expedition-card" data-type="${offer.type}" data-expedition="buy-${id}"
      ${sold || error ? 'disabled' : ''} ${error && !sold ? `title="${error}"` : ''}>
    <span class="expedition-tag">${offerLabel(offer)}${planting}</span>
    <span class="expedition-art">${offerPicture(photos, offer, slot)}</span>
    <strong>${name}</strong>
    <span class="expedition-effect">${effectText(offer)}</span>
    <span class="expedition-cta">${label}</span>
  </button>`
}

const menuButton = `<button class="expedition-menu" data-expedition="menu">${menuIcon('back')} Main menu</button>`
const exploreButton = `<button class="expedition-menu" data-expedition="explore">${icon('view')} View reef</button>`

const recruitColors = {
  coral: '#ff986d', anemone: '#fa9bff', spore: '#abf479', sponge: '#ffd274', maw: '#ff937b',
  veil: '#94efa3', reed: '#7edfff', clam: '#92f5e9', orchid: '#e6a1ff',
}

function evolutionCard(photos: Photos, offer: Offer, slot: number) {
  const recruit = offer.type === 'recruit' ? offer.kind : undefined
  const color = recruit ? recruitColors[recruit] : offer.type === 'pearls' ? '#87dfff' : '#ffb77d'
  const label = recruit ? `Recruit · Plant ${pearl}${species[recruit].cost}` : offer.type === 'pearls' ? 'Instant' : 'Mutation'
  return `<button data-expedition="choose-${offer.id}" style="--gem:${color}">
    <i class="finial"></i>${offerPicture(photos, offer, slot)}
    <span class="lifetime">${label}</span>
    <b>${offer.name}</b>
    <small>${effectText(offer)}</small>
  </button>`
}

function evolutionPanel(expedition: Expedition, evolution: Evolution, photos: Photos) {
  const heal = evolution.healed ? ` · +${evolution.healed} seed health` : ''
  return `<div class="expedition-tag">${expedition.game.map.name} reclaimed</div>
    <h2 id="expedition-title">Choose an evolution</h2>
    <div class="reward-choices" style="--choices:${evolution.offers.length}">
      ${evolution.offers.map((offer, index) => evolutionCard(photos, offer, index)).join('')}
    </div>
    <p class="evolution-summary">+${evolution.bounty} pearls${heal} · ${rosterStatus(expedition)}</p>
    ${menuButton}${exploreButton}`
}

function shopPanel(expedition: Expedition, visit: Visit, photos: Photos) {
  const repair = expedition.repairError()
  const refresh = expedition.refreshError()
  const repairLabel = visit.repaired ? 'Repair used' : !expedition.repairHP ? 'Seed full'
    : `Repair seed +${expedition.repairHP} ${pearl} ${expedition.repairPrice}`
  const alerts = new Set<string>()
  const cards = visit.offers.map((offer, index) => {
    const sold = visit.sold.includes(offer.id)
    const error = sold ? null : expedition.buyError(offer.id)
    if (error) {
      alerts.add(error)
    }
    return shopCard(photos, offer, index, error, sold)
  })
  if (repair && !visit.repaired && expedition.repairHP) {
    alerts.add(repair)
  }
  if (refresh) {
    alerts.add(refresh)
  }

  return `<div class="expedition-tag">${expedition.game.map.name} · ${rosterStatus(expedition)}</div>
    <h2 id="expedition-title">Reef shop</h2>
    ${balance(expedition)}
    <div class="expedition-offers">${cards.join('')}</div>
    ${forecast(expedition.game, photos)}
    <div class="expedition-buttons">
      <button data-expedition="repair" ${repair ? 'disabled' : ''}>
        ${icon('seed')} ${repairLabel}
      </button>
      <button data-expedition="refresh" ${refresh ? 'disabled' : ''}>
        ${menuIcon('restart')} Refresh ${expedition.refreshPrice ? pearl + ' ' + expedition.refreshPrice : '· Free'}
      </button>
      <button data-expedition="close">${icon('chart')} Back to map</button>
    </div>
    ${alerts.size ? `<div class="expedition-alert" role="status">${[...alerts].join(' ')}</div>` : ''}`
}

function recap(expedition: Expedition, result: ExpeditionResult, photos: Photos) {
  const won = result.outcome === 'won'
  const reason = {
    victory: `Every seed survived. Final reef bounty +${reefBounty} pearls.`,
    seed: 'Too many swimmers reached the seed. Its health fell to zero.',
    stranded: 'You have no turrets left and too few pearls to restore or plant one.',
  }[result.reason]
  const roster = result.roster.map(kind =>
    `<img src="${photos[kind]}" alt="${species[kind].name}" title="${species[kind].name}">`,
  ).join('')
  const mutations = result.mutations.map(id => mutationInfo(id)?.name).filter(Boolean)
  const title = won ? 'The reef flourishes' : result.reason === 'seed' ? 'The seed has faded' : 'The reef is undefended'
  const progress = won ? 'Victory' : `Wave ${result.wave} of ${expedition.game.waveCount}`
  return `<img class="crown" src="${crest}" alt="">
    <div class="expedition-tag">${expedition.game.map.name} · ${progress}</div>
    <h2 id="expedition-title">${title}</h2>
    <div class="expedition-summary">
      <span><b>${icon('flower')}${won ? expedition.route.length : result.index} / ${expedition.route.length}</b>Reefs reclaimed</span>
      <span><b>${icon('seed')}${result.health} / ${expedition.colony.maxHealth}</b>Seed health</span>
      <span><b>${pearl}${result.pearls}</b>Pearls</span>
    </div>
    <p>${reason}</p>
    ${won ? `<div class="trophies">${trophies(expedition.game.blessings, 'final-')}</div>
      <p>${result.roster.map(kind => species[kind].name).join(' · ')}</p>`
      : `<div class="expedition-team" aria-label="Roster">${roster}</div>`}
    ${mutations.length ? `<p>${mutations.join(' · ')}</p>` : ''}
    <p class="lineage-progress"></p>
    <button data-expedition="again" class="primary">${menuIcon('restart')} New expedition</button>
    <div class="ending-buttons">
      ${menuButton}
      <button data-expedition="lineage" class="expedition-menu">${icon('flower')} Lineage</button>
      ${won ? exploreButton : ''}
    </div>`
}

export function createExpeditionPanels(
  photos: Photos,
  action: (id: string) => void,
  reveal: (offers: Offer[]) => Lineage,
) {
  const dialog = document.createElement('dialog')
  dialog.id = 'expedition-panel'
  dialog.setAttribute('aria-labelledby', 'expedition-title')
  document.body.append(dialog)
  let previous = ''
  let lastLineage: Lineage | undefined

  dialog.addEventListener('click', event => {
    const button = event.target instanceof Element && event.target.closest<HTMLButtonElement>('[data-expedition]')
    if (button && !button.disabled && button.dataset.expedition) {
      action(button.dataset.expedition === 'explore' ? 'explore' : 'expedition-' + button.dataset.expedition)
    }
  })
  dialog.addEventListener('cancel', event => {
    event.preventDefault()
    action(dialog.dataset.view === 'shop' ? 'expedition-close' : 'expedition-menu')
  })
  dialog.addEventListener('keydown', event => {
    event.stopPropagation()
    if (event.repeat && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault()
      return
    }

    const delta = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key]
    if (!delta) {
      return
    }

    event.preventDefault()
    const buttons = Array.from(dialog.querySelectorAll<HTMLButtonElement>('button:enabled'))
    const index = buttons.findIndex(button => button === document.activeElement)
    const next = index < 0 ? 0 : (index + delta + buttons.length) % buttons.length
    buttons[next].focus()
  })

  function close() {
    previous = ''
    if (dialog.open) {
      dialog.close()
    }
  }

  function draw(expedition: Expedition, shopOpen: boolean, lineage: Lineage) {
    const { result, evolution, shop, colony } = expedition
    const view = result?.outcome ?? (evolution ? 'evolution' : shop && shopOpen ? 'shop' : null)
    if (!view) {
      lastLineage = lineage
      close()
      return
    }

    // Leave focus and scroll alone on ordinary render frames.
    const key = [expedition.id, view, expedition.index, colony.pearls, colony.health, shop?.id, shop?.roll, shop?.sold, shop?.repaired].join('|')
    if (dialog.open && previous === key) {
      return
    }
    previous = key

    const focused = document.activeElement instanceof HTMLButtonElement ? document.activeElement.dataset.expedition : null
    dialog.dataset.view = view
    dialog.innerHTML = result ? recap(expedition, result, photos)
      : evolution ? evolutionPanel(expedition, evolution, photos)
      : shopPanel(expedition, shop!, photos)
    if (!dialog.open) {
      dialog.showModal()
    } else {
      const buttons = Array.from(dialog.querySelectorAll<HTMLButtonElement>('button:enabled'))
      const target = buttons.find(button => button.dataset.expedition === focused) ?? buttons[0]
      target.focus({ preventScroll: true })
    }

    // Only visible offers count toward discovery. Unopened shops already have stock.
    const offers = evolution?.offers ?? shop?.offers
    const current = offers ? reveal(offers) : lineage
    const gained = earnedEssence(current) - earnedEssence(lastLineage ?? lineage)
    const essence = availableEssence(current) + ' Essence' + (gained > 0 ? ' (+' + gained + ')' : '')
    lastLineage = current
    if (result) {
      const count = milestoneCount(current)
      const total = entryIds.length * milestones.length
      const progress = dialog.querySelector('.lineage-progress')!
      progress.textContent = `${count}/${total} milestones · ${essence}`
    } else if (view === 'shop') {
      const status = document.createElement('span')
      status.className = 'expedition-essence'
      status.innerHTML = icon('flower') + ' ' + essence
      dialog.querySelector('.expedition-balance')!.append(status)
    }
  }

  return { dialog, draw, close }
}
