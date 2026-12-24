import { escapeButton } from './escapePanel.ts'
import './expeditionPanels.css'
import './victory.css'
import crest from './menu/crest.svg'
import { highlightValues, trophies } from './blessings.ts'
import { recruitArt, recruitColors } from './relics.ts'
import { recruitNotes, species, type Game } from './game.ts'
import { stormcoilWarning } from './encounters.ts'
import { battleMap } from './layout.ts'
import {
  availableEssence, canUnlock, catalystIds, earnedEssence, entryIds, integrationReward,
  milestoneCount, milestones, type Lineage,
} from './lineage.ts'
import { originalNotes, rosterLimit } from './species.ts'
import { mutationInfo, mutations, type MutationId } from './mutations.ts'
import type { Expedition } from './expedition.ts'
import { reefReward, shellReward } from './rewards.ts'
import type { Evolution, Offer, ExpeditionResult, Visit, ShopCurrency } from './expeditionTypes.ts'
import { enemyNames, icon, menuIcon, mutationPortraits, offerArt } from './ui.ts'

type Photos = Record<string, string>

const pearl = '<i class="pearl" aria-hidden="true"></i>'
const shell = '<i class="shop-shell" aria-hidden="true"></i>'

function cost(amount: number, currency: ShopCurrency) {
  const name = amount === 1 ? currency.slice(0, -1) : currency
  return `<span class="shop-price" role="img" aria-label="${amount} ${name}">${currency === 'shells' ? shell : pearl} ${amount}</span>`
}

function rosterStatus(expedition: Expedition) {
  const count = expedition.colony.roster.length
  if (count > rosterLimit) {
    return `Roster full · ${count} species`
  }
  return `Roster${count === rosterLimit ? ' full' : ''} ${count}/${rosterLimit}`
}

function balance(expedition: Expedition) {
  const { pearls, shells, health, maxHealth } = expedition.colony
  const spending = shells === undefined ? `${pearl} <b>${pearls}</b> Pearls`
    : `${shell} <b>${shells}</b> ${shells === 1 ? 'Shell' : 'Shells'}`
  return `<div class="expedition-balance" aria-live="polite">
    <span>${shells === undefined ? `${icon('seed')} Seed ${health}/${maxHealth}` : `${pearl} ${pearls} pearls to plant`}</span>
    <span class="shop-wallet">${spending}</span>
  </div>`
}

function forecast(game: Game, photos: Photos) {
  const incoming = game.preview.map(({ kind, count }) =>
    `<span><img alt="" src="${photos[kind]}">${count} ${enemyNames[kind]}</span>`,
  ).join('')
  return `<div class="expedition-forecast">
    ${icon('current')}
    <strong>Wave ${game.wave} of ${game.waveCount}</strong>
    <div class="expedition-school">${incoming}</div>
  </div>`
}

function offerLabel(offer: Offer) {
  switch (offer.type) {
    case 'recruit':
      return offer.kind ? `Recruit · Plant ${cost(species[offer.kind].cost, 'pearls')}` : 'Recruit'
    case 'mutation':
      return 'Mutation'
    case 'support':
      return 'Support'
    case 'pearls':
      return 'Instant'
  }
}

function offerPicture(photos: Photos, offer: Offer, slot: number) {
  return offer.type === 'recruit' && offer.kind
    ? recruitArt(photos[offer.kind])
    : offerArt(offer.id, 'expedition-' + slot)
}

function effectText(offer: Offer, game: Game) {
  if (offer.type === 'recruit' && offer.kind) {
    const notes = game.combatVersion === 1 ? originalNotes : recruitNotes
    return highlightValues(notes[offer.kind])
  }
  const effect = primaryEffect(offer, game)
  const saving = game.newUpgradeSavings(offer.id)
  if (!saving) {
    return effect
  }
  const names = saving.kinds.map(kind => species[kind].name).join(' &amp; ')
  const amount = `−${saving.pearlsPerUpgrade}&nbsp;<i class="pearl" role="img" aria-label="pearls"></i>`
  return effect + `<span class="colony-bonus">${names} upgrades ${amount}</span>`
}

function primaryEffect(offer: Offer, game: Game) {
  // Keep the original description in serialized offers for existing expeditions.
  if (offer.id === 'stormRelay') {
    return highlightValues('Each charged strike by your first Coral adds +50% base damage to the second’s next direct hit within 6s.')
  }

  const bonus = offer.type === 'mutation' && mutationInfo(offer.id, game.combatVersion)?.colonyBonus
  if (bonus) {
    const primary = mutations[offer.id as MutationId].description
    return highlightValues(primary) + `<span class="colony-bonus">${highlightValues(bonus)}</span>`
  }
  return highlightValues(offer.description)
}

const menuButton = `<button class="expedition-menu" data-expedition="menu">${menuIcon('back')} Main menu</button>`
const exploreButton = `<button class="expedition-menu" data-expedition="explore">${icon('view')} View reef</button>`
const reportButton = `<button class="expedition-menu" data-expedition="report" aria-haspopup="dialog" title="Turret report (T)">${icon('report')} Turret report</button>`

type Purchase = { sold: boolean; error: string | null; currency: ShopCurrency }

function offerCard(photos: Photos, offer: Offer, slot: number, lineage: Lineage, game: Game, purchase?: Purchase) {
  const recruit = offer.type === 'recruit' && offer.kind
  const color = recruit ? recruitColors[recruit] : offer.type === 'pearls' ? '#87dfff'
    : offer.type === 'support' ? '#cab4ff' : '#ffb77d'
  const action = purchase ? 'buy' : 'choose'
  const disabled = purchase?.sold || purchase?.error
  const reward = purchase?.sold ? 0 : integrationReward(lineage, offer.id)
  const bonus = reward ? `<span class="lineage-bonus" role="img" title="First acquisition earns ${reward} Essence"
    aria-label="Earn ${reward} Essence">${icon('flower')} +${reward}</span>` : ''
  let price = ''
  if (purchase) {
    const label = purchase.sold ? (recruit ? 'Recruited' : 'Purchased')
      : `${recruit ? 'Recruit' : 'Buy'} ${cost(offer.price, purchase.currency)}`
    price = `<span class="expedition-cta">${label}</span>`
  }

  return `<button data-expedition="${action}-${offer.id}" style="--gem:${color}"
      ${disabled ? 'disabled' : ''} ${purchase?.error ? `title="${purchase.error}"` : ''}>
    <i class="finial">${mutationPortraits(offer.id, photos)}</i>
    ${offerPicture(photos, offer, slot)}
    <span class="lifetime">${offerLabel(offer)}${bonus}</span>
    <b>${offer.name}</b>
    <small>${effectText(offer, game)}</small>
    ${price}
  </button>`
}

function evolutionPanel(expedition: Expedition, evolution: Evolution, photos: Photos, lineage: Lineage) {
  const warning = stormcoilWarning(evolution.next, expedition.game.combatVersion, undefined, expedition.colony.roster)
  const heal = evolution.healed ? ` · +${evolution.healed} seed health` : ''
  const payout = shellReward(expedition.route[expedition.index], expedition.game.combatVersion)
  const shells = expedition.colony.shells === undefined ? ''
    : ` · +${payout} ${payout === 1 ? 'shell' : 'shells'} for the shop`
  return `<div class="expedition-tag">${expedition.game.map.name} reclaimed</div>
    <h2 id="expedition-title">Choose a free evolution</h2>
    ${warning ? `<div class="shop-saving">${battleMap(evolution.next).name} · ${warning}</div>` : ''}
    <div class="reward-choices" style="--choices:${evolution.offers.length}">
      ${evolution.offers.map((offer, index) => offerCard(photos, offer, index, lineage, expedition.game)).join('')}
    </div>
    <p class="evolution-summary">${expedition.colony.pearls - evolution.bounty} saved + ${evolution.bounty} bounty = ${expedition.colony.pearls} pearls${shells}${heal} · ${rosterStatus(expedition)}</p>
    ${menuButton}${reportButton}${exploreButton}`
}

function shopNotice(expedition: Expedition, alerts: Set<string>, canRefresh: boolean) {
  const { shells } = expedition.colony
  if (shells === undefined) {
    return alerts.size ? `<div class="expedition-alert" role="status">${[...alerts].join(' ')}</div>` : ''
  }

  const payout = shellReward(expedition.route[expedition.index], expedition.game.combatVersion)
  const warning = stormcoilWarning(expedition.game.map.id, expedition.game.combatVersion, undefined, expedition.colony.roster)
  let message = warning || 'Last shop of this expedition'
  if (expedition.game.combatVersion >= 3 && expedition.game.map.id === 'kelp') {
    message = `Next shop after Ember Atoll · ${shells} saved + 3 to earn`
  } else if (payout) {
    const reef = expedition.game.map.name
    message = shells ? `After ${reef} · ${shells} saved + ${payout} earned = ${shells + payout} shells`
      : `Reclaim ${reef} for ${payout} shells`
  } else if (shells && !expedition.shopHasOptions) {
    message = 'Last shop · No affordable offers left'
  } else if (canRefresh && expedition.refreshPrice && shells - expedition.refreshPrice === 1) {
    message = 'Last shop · A refresh leaves 1 shell'
  }
  return `<div class="shop-saving">${message}</div>`
}

function shopPanel(expedition: Expedition, visit: Visit, photos: Photos, lineage: Lineage) {
  const repair = expedition.repairError()
  const refresh = expedition.refreshError()
  const currency = expedition.shopCurrency
  const { health, maxHealth } = expedition.colony
  const life = `Seed ${health}/${maxHealth}`
  const repairLabel = visit.repaired ? `${life} · Repaired` : !expedition.repairHP ? life
    : `Repair ${health}/${maxHealth} +${expedition.repairHP} ${cost(expedition.repairPrice, currency)}`
  const alerts = new Set<string>()
  const cards = visit.offers.map((offer, index) => {
    const sold = visit.sold.includes(offer.id)
    const error = sold ? null : expedition.buyError(offer.id)
    if (error) {
      alerts.add(error)
    }
    return offerCard(photos, offer, index, lineage, expedition.game, { sold, error, currency })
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
    ${shopNotice(expedition, alerts, !refresh)}
    <div class="reward-choices" style="--choices:${cards.length}">${cards.join('')}</div>
    ${forecast(expedition.game, photos)}
    <div class="expedition-buttons">
      <button data-expedition="repair" ${repair ? `disabled title="${repair}"` : ''}>
        ${icon('seed')} ${repairLabel}
      </button>
      <button data-expedition="refresh" ${refresh ? `disabled title="${refresh}"` : ''}>
        ${menuIcon('restart')} Refresh ${expedition.refreshPrice ? cost(expedition.refreshPrice, currency) : '· Free'}
      </button>
      <button data-expedition="close">${icon('chart')} Back to map</button>
    </div>`
}

function recapTeam(result: ExpeditionResult, photos: Photos) {
  const roster = result.roster.map(kind => {
    if (!photos[kind] || !Object.hasOwn(species, kind)) {
      return ''
    }
    const name = species[kind].name
    return `<img src="${photos[kind]}" alt="${name}" title="${name}">`
  }).join('')

  const mutations = result.mutations.map((id, index) => {
    const mutation = mutationInfo(id)
    if (!mutation) {
      return ''
    }
    return `<span role="group" aria-label="${mutation.name}" title="${mutation.name}">${offerArt(id, 'recap-' + index, photos)}</span>`
  }).join('')

  return `<div class="expedition-team">
    ${roster ? `<span role="group" aria-label="Roster">${roster}</span>` : ''}
    ${mutations ? `<span role="group" aria-label="Mutations">${mutations}</span>` : ''}
  </div>`
}

function recap(expedition: Expedition, result: ExpeditionResult, photos: Photos) {
  const won = result.outcome === 'won'
  const bounty = won ? reefReward(expedition.route[result.index], expedition.game.combatVersion, expedition.shopCurrency) : 0
  const title = won ? 'The reef flourishes' : result.reason === 'seed' ? 'The seed has faded' : 'The reef is undefended'
  const progress = won ? 'Victory' : `Wave ${result.wave} of ${expedition.game.waveCount}`
  return `<img class="crown" src="${crest}" alt="">
    <div class="expedition-tag">${expedition.game.map.name} · ${progress}</div>
    <h2 id="expedition-title">${title}</h2>
    <div class="expedition-summary">
      <span><b>${icon('flower')}${won ? expedition.route.length : result.index} / ${expedition.route.length}</b>Reefs reclaimed</span>
      <span><b>${icon('seed')}${result.health} / ${expedition.colony.maxHealth}</b>Seed health</span>
      <span><b>${pearl}${result.pearls}</b>Pearls${bounty ? ` <small title="Final reef bounty included">(+${bounty})</small>` : ''}</span>
    </div>
    ${result.reason === 'stranded' ? '<p>You have no turrets left and too few pearls to restore or plant one.</p>' : ''}
    ${result.reason === 'seed' ? escapeButton(result.lastDamage, 'data-expedition') : ''}
    ${won ? `<div class="trophies">${trophies(expedition.game.blessings, 'final-')}</div>` : ''}
    ${recapTeam(result, photos)}
    ${won ? '' : '<p class="lineage-progress"></p>'}
    <button data-expedition="again" class="primary">${menuIcon('restart')} New expedition</button>
    <div class="ending-buttons">
      ${menuButton}
      ${reportButton}
      <button data-expedition="feedback" class="expedition-menu" aria-haspopup="dialog">Feedback</button>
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
    if (!event.repeat && !event.altKey && !event.ctrlKey && !event.metaKey &&
        event.key.toLowerCase() === 't' && dialog.dataset.view !== 'shop') {
      event.preventDefault()
      action('expedition-report')
      return
    }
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
    const key = [
      expedition.id, view, expedition.index, colony.pearls, colony.shells, colony.health,
      shop?.id, shop?.roll, shop?.sold, shop?.repaired,
    ].join('|')
    if (dialog.open && previous === key) {
      return
    }
    previous = key

    const focused = document.activeElement instanceof HTMLButtonElement ? document.activeElement.dataset.expedition : null
    dialog.dataset.view = view
    dialog.innerHTML = result ? recap(expedition, result, photos)
      : evolution ? evolutionPanel(expedition, evolution, photos, lineage)
      : shopPanel(expedition, shop!, photos, lineage)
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
    const progress = dialog.querySelector('.lineage-progress')
    if (progress) {
      const count = milestoneCount(current)
      const total = entryIds.length * milestones.length
      const ready = catalystIds.some(id => canUnlock(current, id))
      progress.textContent = `${count}/${total} milestones · ${essence}` + (ready ? ' · Catalyst available' : '')
    } else if (view === 'shop') {
      const status = document.createElement('span')
      status.className = 'expedition-essence'
      status.title = 'Spend Essence on Catalysts between expeditions.'
      status.innerHTML = icon('flower') + ' ' + essence
      dialog.querySelector('.expedition-balance')!.append(status)
    }
  }

  return { dialog, draw, close }
}
