import './expeditionPanels.css'
import { species, type Game } from './game.ts'
import { availableEssence, earnedEssence, entryIds, milestoneCount, milestones, type Lineage } from './lineage.ts'
import { rosterLimit, speciesNotes } from './species.ts'
import { mutationInfo } from './mutations.ts'
import { reefBounty, type Expedition } from './expedition.ts'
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
      return 'Recruitment · Expedition'
    case 'mutation':
      return 'Mutation · Expedition'
    case 'support':
      return offer.id === 'borrowedTide' ? 'Support · This reef' : 'Support · Next wave'
    case 'pearls':
      return 'Instant'
  }
}

function offerCard(photos: Photos, offer: Offer, slot: number, error: string | null, sold = false) {
  const { id, kind, name, description, price } = offer
  const picture = offer.type === 'recruit' && kind
    ? `<img src="${photos[kind]}" alt="">`
    : offerArt(id, 'expedition-' + slot)

  let label = price ? `${error ? 'Cost' : 'Buy'} ${pearl} ${price}` : 'Choose'
  if (offer.type === 'recruit' && kind) {
    const fee = price ? `${pearl} ${price}` : 'free'
    label = `<span>${sold ? 'Recruited' : 'Recruit ' + fee}</span><span>Plant ${pearl} ${species[kind].cost}</span>`
  } else if (sold) {
    label = 'Purchased'
  }

  return `<button class="expedition-card" data-type="${offer.type}" data-expedition="${price ? 'buy' : 'choose'}-${id}"
      ${sold || error ? 'disabled' : ''} ${error && !sold ? `title="${error}"` : ''}>
    <span class="expedition-tag">${offerLabel(offer)}</span>
    <span class="expedition-art">${picture}</span>
    <strong>${name}</strong>
    <span class="expedition-effect">${offer.type === 'recruit' && kind ? speciesNotes[kind] : description}</span>
    <span class="expedition-cta">${label}</span>
  </button>`
}

const menuButton = `<button class="expedition-menu" data-expedition="menu">${menuIcon('back')} Main menu</button>`
const exploreButton = `<button class="expedition-menu" data-expedition="explore">${icon('view')} Explore reef</button>`

function evolutionPanel(expedition: Expedition, evolution: Evolution, photos: Photos) {
  const heal = evolution.healed ? ` · +${evolution.healed} seed health` : ''
  const survivors = expedition.game.turrets.length + expedition.colony.reserve.length
  const carry = survivors === 1 ? '1 turret redeploys free' : `${survivors} turrets redeploy free`
  return `<div class="expedition-tag">${expedition.game.map.name} reclaimed · ${rosterStatus(expedition)}</div>
    <h2 id="expedition-title">Choose a free evolution</h2>
    <div class="expedition-ledger">
      <strong>Reef bounty +${evolution.bounty} pearls${heal}</strong>
      ${balance(expedition)}
    </div>
    <div class="expedition-offers">
      ${evolution.offers.map((offer, index) => offerCard(photos, offer, index, null)).join('')}
    </div>
    <div class="expedition-links">
      ${menuButton}
      ${survivors ? `<span>${carry}</span>` : ''}
      ${exploreButton}
    </div>`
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
    return offerCard(photos, offer, index, error, sold)
  })
  if (repair && !visit.repaired && expedition.repairHP) {
    alerts.add(repair)
  }
  if (refresh) {
    alerts.add(refresh)
  }

  return `<div class="expedition-tag">${expedition.game.map.name} · Reef ${expedition.index + 1} of ${expedition.route.length} · ${rosterStatus(expedition)}</div>
    <h2 id="expedition-title">Reef shop</h2>
    <div class="expedition-ledger">
      <strong>Open until you start the wave</strong>
      ${balance(expedition)}
    </div>
    <div class="expedition-offers">${cards.join('')}</div>
    ${forecast(expedition.game, photos)}
    <div class="expedition-buttons">
      <button data-expedition="repair" ${repair ? 'disabled' : ''}>
        ${icon('seed')} ${repairLabel}
      </button>
      <button data-expedition="refresh" ${refresh ? 'disabled' : ''}>
        ${menuIcon('restart')} Refresh ${expedition.refreshPrice ? pearl + ' ' + expedition.refreshPrice : '· Free'}
      </button>
      <button data-expedition="close" class="primary">Back to reef</button>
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
    `<span><img src="${photos[kind]}" alt="">${species[kind].name}</span>`,
  ).join('')
  const mutations = result.mutations.map(id => mutationInfo(id)?.name).filter(Boolean)
  return `<div class="expedition-crown"></div>
    <div class="expedition-tag">${expedition.game.map.name} · Wave ${result.wave} of ${expedition.game.waveCount}</div>
    <h2 id="expedition-title">${won ? 'Victory' : 'Expedition ended'}</h2>
    <p>${reason}</p>
    <div class="expedition-ledger">
      <strong>${won ? expedition.route.length : result.index} of ${expedition.route.length} reefs reclaimed</strong>
      ${balance(expedition)}
    </div>
    <button class="expedition-menu" data-expedition="lineage">View Lineage</button>
    <div class="expedition-team">${roster}</div>
    ${mutations.length ? `<p>${mutations.join(' · ')}</p>` : ''}
    <div class="expedition-buttons">
      ${menuButton}
      ${won ? exploreButton : ''}
      <button data-expedition="again" class="primary">${menuIcon('restart')} New expedition</button>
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
      const link = dialog.querySelector<HTMLButtonElement>('[data-expedition="lineage"]')!
      link.textContent = `View Lineage · ${count}/${total} milestones · ${essence}`
    } else {
      const status = document.createElement('span')
      status.className = 'expedition-essence'
      status.innerHTML = icon('flower') + ' ' + essence
      dialog.querySelector('.expedition-balance')!.append(status)
    }
  }

  return { dialog, draw, close }
}
