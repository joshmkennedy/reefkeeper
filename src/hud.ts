import { escapeButton } from './escapePanel.ts'
import {
  areaModifier,
  batteryRadius,
  batteryRecovery,
  recruitChargeBonus,
  counterBonus,
  counters,
  canopyShare,
  killPearls,
  mantaRadius,
  solitudeRadius,
  slowFraction,
  species,
  sporeCore,
  sporeEdge,
  sporeRadius,
  stunTime,
  surgeDuration,
  urchinThreshold,
  type EnemyKind,
  type Enemy,
  type Game,
  type Species,
  type Turret,
} from './game.ts'
import { markBonus } from './rooted.ts'
import { stormcoilWarning } from './encounters.ts'
import { rosterResponse, routeLabel } from './waveGuide.ts'
import { blessing, medallion } from './blessings.ts'
import { waveBounty } from './rewards.ts'
import { inspectorControl, nextControl } from './focus.ts'
import { isOpener, rooted, speciesIds, tallyNames, type Rooted } from './species.ts'
import { enemyForm } from './enemies/progression.ts'
import type { Reef } from './layout.ts'
import { colonyStats, mutationInfo, supportInfo } from './mutations.ts'
import { recruitMutation } from './combatStats.ts'
import type { Expedition } from './expedition.ts'
import type { Colony, TurretRecord } from './expeditionTypes.ts'
import crest from './menu/crest.svg'
import { chart } from './menu/atlas.ts'
import { enemyNames, formatDamage, howToPlay, icon, menuIcon, offerArt } from './ui.ts'
import './expeditionHud.css'

const pearl = '<i class="pearl"></i>'
const dialogViews = new Set(['help', 'scout', 'collection', 'pause'])

function sameIds(a: readonly string[], b: readonly string[]) {
  if (a.length !== b.length) {
    return false
  }
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      return false
    }
  }
  return true
}

const slowPercent = Math.round(slowFraction * 100) + '%'
const roles = {
  sponge: 'Mark targets', maw: 'Bite & hold', veil: 'Poison fan',
  reed: 'Piercing wave', clam: 'Pin downstream', orchid: 'Pull back',
  coral: 'Chain damage', anemone: `${slowPercent} slow`, spore: 'Area damage',
  drum: 'Rapid fire', urchin: 'Long-range crits',
}
const details: Partial<Record<Species, string>> = {
  coral:
    'The first bolt hits directly. Lightning jumps to 3 more swimmers for 25%, 15% and 10% damage. Every third consecutive hit on the same primary target charges the chain.',
  anemone: `A pulse deals light damage and slows every swimmer in range by ${slowPercent} for 1s. Purple arrows show the slow. Further pulses refresh it without stacking.`,
  spore: `Spores burst after 0.35 seconds within ${sporeRadius} units of the target’s original position.`,
}

function turretDescription(game: Game, kind: Species) {
  const mutations = game.colony?.mutations
  if (kind === 'coral' && game.combatVersion >= 21) {
    return `Lightning jumps for 25%, 15% and 10% damage. Every third hit in a row on one swimmer deals +50% across the chain.\nLiving Battery · Any number of allies inside the dashed ring (${batteryRadius} units) can charge one extra +50% strike by attacking. Recruits supply ${recruitChargeBonus}% more charge than Corals over time. Refills pause for ${batteryRecovery}s after use.`
  }
  if (kind === 'drum') {
    return `Fires faster after 3 and 6 hits, even when switching targets. A gap over ${game.drumGap}s or a new wave resets the rhythm.`
  }
  if (kind === 'urchin') {
    const critical = mutations?.includes('prismStrike') ? 2.5 : 2
    const solitude = game.combatVersion >= 10
      ? ` Solitude makes shots stronger and faster. Keep other turrets more than ${solitudeRadius} units away.` : ''
    return `Every third hit in the blue band (${urchinThreshold}+ units) deals ${critical}× damage. Close hits keep the charge until the wave ends.${solitude}`
  }
  if (kind === 'veil' && game.combatVersion >= 18) {
    const fans = mutations?.includes('mirrorFan') ? 'ahead and behind' : 'ahead'
    const duration = mutations?.includes('longDrift') ? 4 : 3
    const renewal = mutations?.includes('deepSaturation')
      ? `\nDeep Saturation · This Veil can extend its poison by up to 1s. All turrets deal +${colonyStats(mutations).poison}% damage to poisoned swimmers.` : ''
    return `Sweeps a 100° fan ${fans}. A green drop marks poison, which deals damage every 0.5s for ${duration}s.${renewal}`
  }
  if (kind === 'veil' && mutations?.includes('mirrorFan')) {
    return 'Sweeps a 100° fan in both directions. Each dose ticks every 0.5s for 3s. Another dose refreshes it.'
  }
  if (kind === 'reed' && mutations?.includes('risingCrest')) {
    return 'Fires a straight wave 2.3 units wide. Each hit adds 25% of its starting damage, up to double damage on the fifth swimmer.'
  }
  if (kind === 'maw' && mutations?.includes('giantBite')) {
    return 'Bites from beside the route and holds survivors for 0.65s. Large swimmers take 50% more bite damage. A kill halves the wait.'
  }
  if (kind === 'spore' && game.combatVersion >= 2) {
    return `Bursts at the target’s original position after 0.35s. Full damage within ${sporeCore} units, fading to ${sporeEdge * 100}% at ${sporeRadius}.`
  }
  if (kind === 'sponge') {
    const bonus = markBonus(1, game.combatVersion)
    const suns = mutations?.includes('twinSuns') ? 'two golden suns' : 'one golden sun'
    return `Marks swimmers with ${suns} for 2.4s. Each direct hit spends one sun to deal 40% more damage plus ${bonus}. Blasts, pulses and poison leave the mark intact.`
  }
  if (kind === 'clam' && game.combatVersion >= 2) {
    if (mutations?.includes('pearlFeast')) {
      return 'Pins up to 2 swimmers on the dotted stretch for 1.4s. Kills inside the ring cut 2s from the 4s regrowth and double the next volley’s damage.'
    }
    return 'Amber dots show where the Clam can pin up to 2 swimmers for 1.4s. Cuttings regrow in 4s. Each kill inside the dashed ring saves 2s.'
  }
  if (kind === 'orchid' && game.combatVersion >= 2) {
    const solo = mutations?.includes('soloBloom') ? ' Solo hits deal 2.5× damage.' : ''
    const stem = mutations?.includes('longStem') ? ' Solo pulls reach 1.5 units farther.' : ''
    return `Pulls up to two swimmers together after they pass the Orchid. Amber dots show where it can strike. Pull distance is up to 2.8 units back along the route.${solo}${stem}`
  }
  return details[kind] ?? game.speciesNotes[kind]
}

const areaPercent = areaModifier * 100 + '%'
const traits = {
  dart: 'Darts swim quickly. Large darts trade some speed for health.',
  crab: 'Each crab that slips through costs 2 seed health.',
  jelly: 'Jellies swim in tight groups. One blast can hit the whole pack.',
  puffer: `Puffers resist ${areaPercent} area damage. Their first hit triggers a ${surgeDuration}-second dash.`,
  eel: `Eels stun turrets they cross for ${stunTime} seconds.`,
  manta: `Mantas absorb ${canopyShare * 100}% of damage to other swimmers within ${mantaRadius} units. Protection never stacks. Each manta costs 2 seed health.`,
}

function counterEffect(kind: Species) {
  return kind === 'anemone' ? `${counterBonus * 100}% longer slow` : `+${counterBonus * 100}% damage`
}

function turretMatchups(turret: Species, photos: Record<string, string>) {
  const targets = (Object.keys(counters) as EnemyKind[])
    .filter((kind) => counters[kind] === turret)
    .map((kind) => `<span><img alt="" src="${photos[kind]}">${enemyNames[kind]}</span>`)
    .join('')
  if (!targets) {
    return ''
  }
  return `<div class="matchup"><strong>${counterEffect(turret)}</strong>${targets}</div>`
}

function routeForecast(game: Game, photos: Record<string, string>) {
  return game.routePreview.map((route, i) => {
    const label = routeLabel(game.map, i)
    const swimmers = [...route].map(([kind, count]) => {
      const group = `${count} ${enemyNames[kind]}`
      return `<span title="${group}" role="img" aria-label="${group}"><img src="${photos[kind]}" alt="">${count}</span>`
    }).join('')
    return `<div class="traffic"><b>${label}</b>${swimmers}</div>`
  }).join('')
}

function waveDetails(game: Game, photos: Record<string, string>, roster: Species[]) {
  const preview = game.preview
  const rows = preview.map(({ kind, count, large }) => {
    const counter = counters[kind]
    const response = rosterResponse(kind, roster, game.combatVersion)
    const turret = response?.kind ?? counter
    const effect = response?.effect ?? (roster.includes(counter) ? counterEffect(counter) : 'Not recruited')
    const bonus = response && !isOpener(counter) ? `<p>${species[counter].name} · ${counterEffect(counter)} (not recruited)</p>` : ''
    const variants = (['standard', 'large'] as const).map((variant) => {
      const number = variant === 'large' ? large : count - large
      if (!number) {
        return ''
      }
      const { hp, speed, impact } = game.enemyStats(kind, variant)
      const stage = game.stageOf(kind, variant)
      const name = enemyForm(kind, game.map, stage).name
      const label = variant === 'large' ? 'Large ' + name.replace(/^The /, '') : name
      const visiting = stage !== game.stageOf(kind, 'standard')
      const photo = photos[visiting ? 'stormcoil-large' : variant === 'large' ? kind + '-large' : kind]
      return `<div class="variant"><img src="${photo}" alt=""><b>${number} × ${label}</b>
        <span>${hp} HP</span><span>${speed.toFixed(1)} speed</span><span>${impact} hit</span></div>`
    }).join('')
    return `<section class="counter ${turret}">
      <div class="pair">
        <img src="${photos[kind]}" alt=""><b>${count} ${enemyNames[kind]}</b>
        <span class="versus"><i>vs</i></span>
        <img src="${photos[turret]}" alt=""><div><b>${species[turret].name}</b><strong>${effect}</strong></div>
      </div>
      <p>${traits[kind]}${kind === 'jelly' && game.discharge ? ' Large Ember Crowns leave a warning on death. After 1.6 s, turrets within 3.2 units pause for 0.65 s, then resist pulses for 4 s.' : ''}${kind === 'eel' ? ' ' + stormcoilWarning(game.map.id, game.combatVersion, game.encounterId, roster) : ''}</p>
      <details><summary>${menuIcon('guide')} Enemy stats</summary>${variants}${bonus}
      <p>Speed is in units per second. Hit is damage per crossing. Standard swimmers drop ${killPearls.standard} pearl. Large swimmers have pale markings and drop ${killPearls.large} pearls.</p></details>
    </section>`
  }).join('')
  const boost = preview.some(({ kind }) => kind === 'puffer')
    ? `<div class="boost"><strong>${icon('surge')} Boosted</strong><span>During a dash, blue chevrons signal <b>+${areaPercent} area damage</b> from blasts, pulses, poison and pressure waves. This replaces resistance.</span></div>`
    : ''
  const traffic = game.map.routes.length < 2 ? '' : routeForecast(game, photos)
  return `<div class="roster" tabindex="0" aria-label="Enemy stats and counters">${traffic}${rows}${boost}</div>
    <button class="return" data-action="resume">${menuIcon('back')}Back to reef</button>`
}
const button = (id: string, title: string, body: string) =>
  `<button class="tool" data-action="${id}" aria-label="${title}" title="${title}">${body}</button>`

function abilities(colony: Colony, game: Game) {
  const currency = colony.shells === undefined ? 'pearls' : 'shells'
  const duration = currency === 'shells' ? 'this reef' : 'this wave'
  return [
    ...colony.mutations.map((id) => ({ id, ...mutationInfo(id, game.combatVersion)!, scope: 'Mutation · this expedition' })),
    ...colony.supports.map((id) => ({
      id,
      ...supportInfo(id, currency)!,
      scope: id === 'borrowedTide' ? 'Support · once this reef' : 'Support · ' + duration,
    })),
  ]
}

function collectionDetails(colony: Colony, game: Game) {
  const entries = abilities(colony, game).map(({ id, name, description, scope }) =>
    `<div class="earned" data-type="${colony.supports.includes(id) ? 'support' : 'mutation'}">
      <span class="relic">${offerArt(id, 'earned-' + id)}</span>
      <div><small>${scope}</small><b>${name}</b><p>${description.replace('next wave', 'this wave')}</p></div>
    </div>`
  )
  const gifts = game.blessings.map((gift, i) =>
    `<div class="earned">${medallion(gift, 'blessing-' + i)}
      <div><small>Blessing · ${gift.id === 'restore' || gift.id === 'harvest' ? 'Instant' : 'This reef'}</small>
        <b>${gift.name}</b><p>${gift.description}</p></div></div>`)
  return `<div class="blessing-list" tabindex="0" aria-label="Blessings, mutations and support">${[...gifts, ...entries].join('')}</div>
    <button class="return" data-action="resume">${menuIcon('back')} Back to reef</button>`
}

function preparation(tray: HTMLElement, photos: Record<string, string>, signal: AbortSignal) {
  const stock = tray.querySelector<HTMLElement>('.stock')!
  const scroll = tray.querySelector<HTMLButtonElement>('.more-stock')!
  const list = stock.querySelector<HTMLElement>('.turrets')!

  function turretCard(turret: TurretRecord, price?: number) {
    const { plantId, kind, level, target, paid } = turret
    const label = `${species[kind].name}, level ${level}`
    const photo = `<img src="${photos[kind]}" draggable="false" alt="">`
    const priority = kind === 'anemone' || kind === 'sponge' ? 'All' : target
    if (price !== undefined) {
      return `<button class="restore ${kind}" data-action="restore-${plantId}" data-cost="${price}"
        title="Restore ${label} before starting this wave" aria-label="Restore ${label} for ${price} pearls before starting this wave">
        ${photo}<span>Restore · Lv ${level}<small>Before start</small></span><strong>${pearl}${price}</strong>
      </button>`
    }

    return `<div class="owned ${kind}">
      <button class="deploy" data-action="deploy-${plantId}" data-reserve="${plantId}" data-kind="${kind}"
        title="Deploy ${label}" aria-label="Deploy ${label}, target ${priority}">
        ${photo}<span>Deploy · Lv ${level}<small>${priority}</small></span>
      </button>
      <button class="sell-reserve" data-action="sell-reserve-${plantId}" data-turret="${plantId}" aria-label="Sell ${label} for ${paid} pearls">
        Sell<strong>${pearl}+${paid}</strong>
      </button>
    </div>`
  }

  function checkOverflow() {
    scroll.hidden = list.offsetWidth <= stock.clientWidth + (scroll.hidden ? 0 : scroll.offsetWidth)
  }
  const observer = new ResizeObserver(checkOverflow)
  signal.addEventListener('abort', () => observer.disconnect())
  observer.observe(stock)
  observer.observe(list)
  scroll.addEventListener('click', () => {
    const right = stock.getBoundingClientRect().right
    const next = Array.from(list.children).find((turret) => turret.getBoundingClientRect().right > right + 1)
    stock.scrollLeft = next instanceof HTMLElement ? next.offsetLeft : 0
  })

  let inventory = ''
  let previousExpedition: Expedition | undefined
  let previousBalance: number | undefined
  let previousTurrets = -1
  let selected: number | undefined
  return (expedition: Expedition, reserveId?: number) => {
    const { reserve, destroyed, pearls } = expedition.colony
    const available = expedition.game.phase === 'build' && !expedition.result && !expedition.evolution
    const visible = available && !!(reserve.length || destroyed.length)
    if (tray.hidden === visible) {
      tray.hidden = !visible
    }
    if (!visible) {
      inventory = ''
      return
    }

    // Keep the deployment button mounted during pointer capture, even as selection changes.
    const replacements = destroyed.map(p => `${p.plantId}:${expedition.game.restoreCost(p)}`)
    const key = `${replacements}|${reserve.map(p => p.plantId)}`
    const changed = key !== inventory || expedition !== previousExpedition
    if (changed) {
      previousExpedition = expedition
      inventory = key
      const focus = document.activeElement
      const hadFocus = list.contains(focus)
      list.innerHTML = destroyed.map(p => turretCard(p, expedition.game.restoreCost(p))).join('') +
        reserve.map(p => turretCard(p)).join('')
      stock.hidden = !list.childElementCount
      if (hadFocus) {
        const next = list.querySelector<HTMLButtonElement>(`[data-reserve="${reserveId}"]`)
          ?? list.querySelector<HTMLButtonElement>('button:enabled')
        next?.focus()
      }
    }
    if (changed || previousBalance !== pearls || previousTurrets !== expedition.game.turrets.length) {
      previousBalance = pearls
      previousTurrets = expedition.game.turrets.length
      for (const restore of list.querySelectorAll<HTMLButtonElement>('.restore')) {
        restore.disabled = pearls < Number(restore.dataset.cost)
      }
      for (const sale of list.querySelectorAll<HTMLButtonElement>('.sell-reserve')) {
        sale.disabled = !expedition.canSellReserve(Number(sale.dataset.turret))
        sale.title = sale.disabled ? 'Keep your last affordable turret' : ''
      }
    }
    if (changed || selected !== reserveId) {
      selected = reserveId
      for (const deploy of list.querySelectorAll<HTMLButtonElement>('.deploy')) {
        deploy.setAttribute('aria-pressed', String(Number(deploy.dataset.reserve) === selected))
      }
    }
  }
}

function damageLabel(game: Game, kind: Species) {
  if (kind === 'veil') {
    return 'Per tick'
  }
  if (game.combatVersion === 1) {
    return 'Damage'
  }
  if (kind === 'spore') {
    return 'Center hit'
  }
  return kind === 'anemone' ? 'Pulse' : 'Direct hit'
}

function metrics(game: Game, k: Species, level: number, turret?: Turret) {
  const stats = game.stats(k, level, 0, turret)
  const next = turret && level < 3 ? game.stats(k, level + 1, 0, turret) : undefined
  const precision = k === 'drum' ? 3 : 2
  const values = [
    k === 'sponge' ? ['Mark', '+' + markBonus(level, game.combatVersion), next && '+' + markBonus(level + 1, game.combatVersion)]
      : [damageLabel(game, k), +stats.damage.toFixed(1), next && +next.damage.toFixed(1)],
    [k === 'drum' ? 'Base delay' : k === 'clam' && game.combatVersion >= 2 ? 'Min interval' : 'Interval',
      +stats.cooldown.toFixed(precision) + 's', next && +next.cooldown.toFixed(precision) + 's'],
    ['Range', +stats.range.toFixed(2), next && +next.range.toFixed(2)],
  ]
  return (
    '<dl>' +
    values.map(([label, value, upgraded], index) => {
      const glyph = (['damage', 'interval', 'range'] as const)[index]
      let delta = ''
      if (upgraded !== undefined) {
        delta = upgraded === value
          ? '<small class="unchanged" title="Unchanged" aria-label="Unchanged">—</small>'
          : `<small title="At level ${level + 1}"><i>→</i>${upgraded}</small>`
      }
      return `<div><dt>${icon(glyph)}${label}</dt><dd>${value}${delta}</dd></div>`
    }).join('') +
    '</dl>'
  )
}

// Keep the ordinary count visible beside the payoff from this plant's mutation.
const mutationTallies = {
  veil: 'Rear', reed: 'Boosted', sponge: 'Second hits',
  maw: 'Giant', orchid: 'Solo hits', clam: '2× hits',
} satisfies Record<Rooted, string>

const shotHints: Partial<Record<Species, string>> = {
  coral: 'Hover dots for jump range',
  spore: 'Hover dots for blast area',
  veil: 'Hover dots for fan angle',
  reed: 'Hover dots for wave path',
}

function inspectTurret(panel: HTMLElement, expedition: Expedition, turret: Turret, photo: string, aimingTide: boolean) {
  const { game } = expedition
  const { kind, level } = turret
  const isolated = kind === 'urchin' ? game.solitude(turret) : undefined
  const cost = game.upgradeCost(turret)
  const extra = game.upgradeSurcharge(turret)
  const discount = game.upgradeDiscount(kind)
  const price = `Upgrade <span class="cost">${pearl}${cost}</span>`
  const details = [extra && `+${extra} after two`, discount && `−${discount} mutation`].filter(Boolean).join(' · ')
  const upgradeLabel = level === 3 ? 'Max level'
    : details ? `<span>${price}</span><small>${details}</small>` : price
  const showTally = game.combatVersion >= 2 || kind === 'coral' || kind === 'clam'
  const tally = rooted(kind) && game.colony?.mutations.includes(recruitMutation[kind]) ? kind : undefined
  const hint = matchMedia('(any-hover: hover)').matches &&
    (tally === 'veil' ? 'Hover dots for both fans' : shotHints[kind])
  const contribution = game.report?.placement(turret.id)
  const readout = contribution
    ? `<button class="live-report" data-action="report" aria-haspopup="dialog" title="Since planting · Open turret report (T)">
        ${icon('report')}<span><strong></strong> dmg</span><span><strong></strong> <span class="kill-label"></span></span>
      </button>`
    : ''
  const targets =
    kind === 'sponge' ? `<span class="slow">${tally ? 'Next 2 direct hits' : 'Next direct hit'} · +40%</span>`
    : kind === 'anemone'
      ? `<span class="slow">All in range · ${slowPercent} slow</span>${tideControl(game, turret, aimingTide)}`
      : `<div class="targets" role="group" aria-label="Target priority"><span>${icon('reset')} Target</span>${['first', 'strong', 'last'].map((t, i) => `<button data-action="target-${t}" title="${['Nearest to seed', 'Most health', 'Nearest to gate'][i]}">${['First', 'Strong', 'Last'][i]}</button>`).join('')}</div>`
  panel.className = kind
  panel.innerHTML = `<div class="selected-photo"><img alt="" src="${photo}"><small>Lv ${level}</small></div><div class="summary"><b>${species[kind].name} <small class="compact-level">Lv ${level}</small></b>
    <div class="condition"><span></span><em></em></div>${showTally ? '<div class="charge"></div>' : ''}${targets}</div>
    <div class="projection"><b><span>Stats</span><span>Lv ${level}</span>${level < 3 ? '<span>Lv ' + (level + 1) + '</span>' : ''}</b>
      ${metrics(game, kind, level, turret)}
    </div>
    <div class="actions">${readout}
    <button class="primary" data-action="upgrade">${upgradeLabel}</button>
    <button data-action="sell"></button></div>
    ${button('cancel', 'Close', icon('cross'))}`

  const hp = panel.querySelector('.condition span')!
  const condition = panel.querySelector('.condition em')!
  const charge = panel.querySelector<HTMLElement>('.charge')
  const [damage, kills] = panel.querySelectorAll('.live-report strong')
  const killLabel = panel.querySelector('.kill-label')
  if (charge && tally) {
    const ability = mutationInfo(recruitMutation[tally], game.combatVersion)!
    charge.title = `${ability.name} · ${ability.description}`
  } else if (charge && isOpener(kind)) {
    charge.title = turretDescription(game, kind)
  }
  const upgrade = panel.querySelector<HTMLButtonElement>('[data-action="upgrade"]')!
  if (extra) {
    upgrade.title = `Two or more ${species[kind].name} turrets have reached level ${level + 1}. Each additional one costs ${extra} extra pearls to reach this level.`
  }
  const sell = panel.querySelector<HTMLButtonElement>('[data-action="sell"]')!
  const buttons = panel.querySelectorAll<HTMLButtonElement>('.targets button')
  let health: number | undefined
  let stunned: boolean | undefined
  let target: Turret['target'] | undefined
  let pricePhase: Game['phase'] | undefined
  let lastCharge: number | undefined
  let lastHits: number | undefined
  let lastFed = false
  let lastWait: number | undefined
  let lastStatus = ''
  const battery = kind === 'coral' && game.hasLivingBattery
  let lastDamage: number | undefined
  let lastKills: number | undefined

  function update() {
    if (contribution && contribution.damage !== lastDamage) {
      lastDamage = contribution.damage
      damage.textContent = formatDamage(lastDamage)
    }
    if (contribution && contribution.kills !== lastKills) {
      lastKills = contribution.kills
      kills.textContent = String(lastKills)
      killLabel!.textContent = lastKills === 1 ? 'kill' : 'kills'
    }
    if (charge && hint && !battery && game.phase === 'build' && !turret.effectCount && !turret.charge &&
        (kind !== 'coral' || !game.relay)) {
      if (pricePhase !== game.phase) {
        charge.textContent = hint
        lastCharge = undefined
        lastStatus = ''
      }
    } else if (charge && kind === 'drum') {
      const beats = turret.beats ?? 0
      if (beats !== lastCharge) {
        lastCharge = beats
        const interval = +game.stats(kind, level, beats).cooldown.toFixed(3)
        charge.textContent = beats === 6 ? `Top speed · ${interval}s` : `Rhythm ${beats}/6 · ${interval}s`
      }
    } else if (charge && kind === 'urchin') {
      const count = turret.charge ?? 0
      if (count !== lastCharge) {
        lastCharge = count
        const state = isolated ? 'Solitude' : 'Crowded'
        charge.textContent = isolated === undefined
          ? count === 2 ? 'Next far hit is critical' : `Far hits ${count}/3 · ${urchinThreshold}+ units`
          : `${state} · ${count === 2 ? 'Crit ready' : 'Far hits ' + count + '/3'}`
      }
    } else if (charge && kind !== 'coral' && game.combatVersion >= 2) {
      const count = turret.effectCount ?? 0
      const hits = turret.mutationHits ?? 0
      const fed = tally === 'clam' && !!turret.food
      const wait = kind === 'clam' ? Math.ceil(game.cuttingWait(turret) * 2) / 2 : undefined
      if (count !== lastCharge || hits !== lastHits || fed !== lastFed || wait !== lastWait) {
        lastCharge = count
        lastHits = hits
        lastFed = fed
        lastWait = wait
        const label = tally === 'sponge' ? 'Hits' : tallyNames[kind]
        const bonus = tally ? ` · ${mutationTallies[tally]} ${hits}` : ''
        const ready = fed ? '2× ready' : 'Ready'
        const status = wait === undefined ? '' : wait ? ` · ${tally ? '' : 'Regrowing '}${wait}s` : ` · ${ready}`
        charge.textContent = `${label} ${count}${bonus}${status}`
      }
    } else if (charge) {
      const count = (kind === 'clam' ? turret.food : turret.charge) ?? 0
      const relay = kind === 'coral' ? game.relay : null
      const role = game.overcharged(turret) ? ' · Overcharged' : relay?.sender === turret ? ' · Sender'
        : relay?.receiver === turret ? (relay.seconds > 0 ? ' · +50%' : ' · Receiver') : ''
      let status = kind === 'clam' ? `Food ${count}/2` : `Charge ${count}/3`
      if (battery) {
        if (game.phase === 'build') {
          status = `${game.batteryLinks(turret, kind)} linked · +50% at full charge`
        } else {
          const wait = Math.ceil(game.batteryWait(turret) * 2) / 2
          const power = Math.floor(100 * (turret.battery ?? 0))
          const state = wait ? `Resting ${wait}s` : power === 100 ? '+50% ready' : `Battery ${power}%`
          status = `${count}/3 · ${state}`
        }
      }
      if (lastStatus !== status + role) {
        lastStatus = status + role
        charge.textContent = lastStatus
      }
    }
    if (health !== turret.hp) {
      health = turret.hp
      panel.style.setProperty('--condition', (100 * health / turret.maxHp) + '%')
      hp.textContent = `${health} / ${turret.maxHp} HP`
    }
    const disabled = game.disabled(turret)
    if (stunned !== disabled) {
      stunned = disabled
      condition.textContent = stunned ? ' · Stunned' : turret.exposed ? ' · On route' : ''
    }
    if (target !== turret.target) {
      target = turret.target
      for (const button of buttons) {
        button.setAttribute('aria-pressed', String(button.dataset.action === 'target-' + target))
      }
    }
    const unavailable = level === 3 || game.pearls < cost
    if (upgrade.disabled !== unavailable) {
      upgrade.disabled = unavailable
    }
    const cannotSell = !expedition.canSell(turret.id)
    if (pricePhase !== game.phase || sell.disabled !== cannotSell) {
      pricePhase = game.phase
      sell.disabled = cannotSell
      if (game.salesLocked) {
        sell.textContent = 'Sales locked'
        sell.title = 'Cannot sell during the final wave'
      } else {
        const refund = game.sellValue(turret)
        sell.innerHTML = `Sell ${pearl}<span>+${refund}</span>`
        sell.title = cannotSell ? 'Keep your last affordable turret'
          : turret.paid === undefined ? '' : `Returns ${refund} of ${turret.paid} pearls spent`
      }
    }
  }
  return { turret, level, extra, isolated, update, upgrade }
}

function tideControl(game: Game, turret: Turret, aiming: boolean) {
  if (!game.colony?.supports.includes('borrowedTide')) {
    return ''
  }
  if (aiming || game.tideOrder?.towerId === turret.id) {
    return `<button class="tide-control" data-action="cancel-tide">${icon('cross')} Cancel tide</button>`
  }
  if (game.phase !== 'build') {
    return ''
  }
  return `<button class="tide-control" data-action="aim-tide" title="Divert one pulse to a spot on the route">${icon('current')} Aim tide</button>`
}

export function initHud(photos: Record<string, string>, map: Reef, getExpedition: () => Expedition) {
  const hud = document.querySelector('#hud')!
  hud.innerHTML = `
  <div id="overview" aria-hidden="true" hidden>
    <svg width="100%" height="100%" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <defs><path id="currents"/></defs>
      <use href="#currents" stroke="#032239" stroke-width="5"/>
      <use href="#currents" stroke="#57dbe6" stroke-width="2.5"/>
      <use href="#currents" stroke="#eaffed" stroke-width="1.5" stroke-dasharray="2 7"/>
      <path class="focus-route" stroke="#ffdf83" stroke-width="3.5"/>
    </svg>
    <img class="objective" src="/shell.svg" alt="">
  </div>
  ${map.entries.map((_, i) => `<span class="gate-pin" aria-hidden="true" hidden>${map.entries.length > 1 ? i + 1 : ''}</span>`).join('')}
  <div id="bars"></div>
  <header>
    <div class="identity">
      <button data-action="seed" title="Locate seed" aria-label="Locate seed">
        <img src="/shell.svg" alt="">
        <span class="vitals"><b class="brand">${map.name}</b><span class="stats"><i id="hpTrack"></i><span id="health"></span></span></span>
      </button>
      <div class="balance" title="Pearls">${pearl}<span id="pearls"></span></div>
    </div>
    <div class="wave">
      <div class="wave-controls">
        <button data-action="scout" title="Enemy counters and stats" aria-label="Enemy counters and stats" aria-haspopup="dialog"><img alt="" draggable="false"></button>
        <div class="count"><span></span> <small></small></div>
        <button data-action="speed" title="Toggle game speed" aria-label="Double game speed">1×</button>
      </div>
      <div class="surge" hidden><i></i></div>
      <div id="pips"></div>
      <div id="incoming" role="img"></div>
      <button class="primary" aria-label="Start wave" title="Start wave (Space)" data-action="start">${icon('play')}<span>Start<span> wave</span></span></button>
    </div>
    <div class="utilities">
      ${button('help', 'How to play', icon('help'))}
      ${button('report', 'Turret report (T)', icon('report'))}
      ${button('sound', 'Toggle sound', icon('sound'))}
      ${button('pause', 'Pause expedition', icon('pause'))}
    </div>
  </header>
  <button class="tool" data-chart aria-label="Toggle reef map" aria-expanded="false">${icon("chart")}</button>
  <div id="chart">
    ${map.entries.length > 1 ? `<div class="gates">Gates ${map.entries.map((_, i) => button('gate-' + i, 'Locate gate ' + routeLabel(map, i), String(i + 1))).join('')}</div>` : ''}
    <canvas id="map" aria-label="Reef minimap. Click or drag to move the camera."></canvas>
    <div class="mapTools">
      ${button('in', 'Zoom in', icon('in'))}
      ${button('out', 'Zoom out', icon('out'))}
      ${button('fit', 'View entire reef', icon('fit'))}
      ${button('reset', 'Center camera (R)', icon('homeView'))}
    </div>
  </div>
  <output id="discharge-cue" hidden></output>
  <section id="deck">
   <div id="tip" role="status"></div>
   <div id="intel" hidden></div>
   <div class="tutorial" hidden><b>Plant a turret</b><span> · </span>Drag or ${matchMedia('(pointer: coarse)').matches ? 'tap' : 'click'} a card</div>
   <div id="preparation" hidden>
     <div class="stock"><div class="turrets" role="group" aria-label="Restore or deploy turrets"></div></div>
     <button class="more-stock" aria-label="More turrets" hidden>${icon('surge')}</button>
   </div>
   <div id="choices">${speciesIds
     .map(
       (k) => `
    <div class="specimen ${k}">
     <button class="card" data-action="${k}" data-kind="${k}" aria-label="Plant ${species[k].name}, ${roles[k]}, ${species[k].cost} pearls">
       <span class="portrait"><img draggable="false" alt=""></span>
       <span class="copy"><b>${species[k].name}</b><small>${roles[k]}</small><strong>${pearl}${species[k].cost}</strong></span>
     </button>
     ${button('info-' + k, 'About ' + species[k].name, icon('info'))}
    </div>`,
     )
     .join('')}
   </div>
   <div id="inspect" hidden></div>
  </section>
  <button data-action="collection" aria-haspopup="dialog" hidden></button>
  <div id="drop" role="status" hidden></div>
  <button id="back" data-action="back">Back to expedition</button>
  <div id="damage"></div>
  <dialog aria-labelledby="dialogTitle"></dialog>`
  const el = (s: string) => hud.querySelector<HTMLElement>(s)!
  const chartToggle = el('[data-chart]')
  chartToggle.addEventListener('click', () => {
    const show = chartToggle.getAttribute('aria-expanded') !== 'true'
    chartToggle.setAttribute('aria-expanded', String(show))
  })
  const dialog = hud.querySelector('dialog')!
  dialog.addEventListener('keydown', (event) => {
    const vertical = ['ArrowDown', 'ArrowUp'].includes(event.key)
    const lateral = ['ArrowLeft', 'ArrowRight'].includes(event.key)
    if ((!vertical && !lateral) || dialog.querySelector('.roster, .blessing-list, .manual')) {
      return
    }

    event.preventDefault()
    const buttons = Array.from(dialog.querySelectorAll<HTMLButtonElement>('button:enabled:not([hidden])'))
      .filter(button => button.getClientRects().length)
    const index = buttons.findIndex((button) => button === document.activeElement)
    const delta = ['ArrowDown', 'ArrowRight'].includes(event.key) ? 1 : -1
    nextControl(buttons, index, delta)?.focus()
  })

  const collection = el('[data-action=collection]')
  const health = el('#health')
  const healthTrack = el('#hpTrack')
  const damage = el('#damage')
  const pearls = el('#pearls')
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  let pearlPulse: Animation | undefined
  const waveLabel = el('.count span')
  const totalLabel = el('.count small')
  const lifetime = new AbortController()
  const drawPreparation = preparation(el('#preparation'), photos, lifetime.signal)
  const tutorial = el('.tutorial')
  const progress = el('.surge')
  const progressFill = el('.surge i')
  const wavePips = el('#pips')
  const incoming = el('#incoming')
  const remaining = document.createTextNode('')
  const speedButton = el('[data-action="speed"]')
  const soundButton = el('[data-action="sound"]')
  const start = el('[data-action="start"]')
  const choices = el('#choices')
  const inspect = el('#inspect')
  const inspectorSize = new ResizeObserver(([entry]) => {
    const height = entry.borderBoxSize[0]?.blockSize
    if (height) {
      document.documentElement.style.setProperty('--inspector-height', height + 'px')
    }
  })
  inspectorSize.observe(inspect)
  const intel = el('#intel')
  const scoutImg = el('[data-action="scout"] img') as HTMLImageElement
  const cards = speciesIds.map((kind) => ({
    kind,
    item: el(`.specimen.${kind}`),
    card: el(`[data-action="${kind}"]`) as HTMLButtonElement,
    img: el(`.specimen.${kind} .portrait img`) as HTMLImageElement,
    about: el(`[data-action="info-${kind}"]`),
  }))
  const dischargeCue = el('#discharge-cue')
  const tip = el('#tip')
  const drop = el('#drop')
  let incomingKey = ''
  let modalKey = ''
  let hp: number | undefined
  let maxHp: number | undefined
  let balance: number | undefined
  let wave: number | undefined
  let previousGame: Game | undefined
  let lastRoster: Species[] = []
  let lastMutations: string[] = []
  let lastSupports: string[] = []
  let lastBlessings = 0
  let lastTide: number | undefined
  let lastAiming = false
  let running: boolean | undefined
  let waveSize = 0
  let count: number | undefined
  let lastSpeed: number | undefined
  let lastSound: boolean | undefined
  let lastKind: Species | undefined
  let lastInfo: Species | undefined
  let inspector: ReturnType<typeof inspectTurret> | undefined
  let exploring = false
  let timer = 0
  let pendingWarning = ''
  let warningSince = 0
  let dropX = 0
  let dropY = 0
  let rejectionTimer = 0

  function clearRejection() {
    if (rejectionTimer) {
      window.clearTimeout(rejectionTimer)
      rejectionTimer = 0
      drop.hidden = true
      pendingWarning = ''
    }
  }

  function message(text: string) {
    clearRejection()
    window.clearTimeout(timer)
    if (tip.textContent !== text || tip.childElementCount) {
      tip.textContent = text
    }
    if (text) {
      timer = window.setTimeout(() => {
        tip.textContent = ''
      }, 3500)
    }
  }

  function showPlacement(x: number, y: number, warning: string, invalid: boolean) {
    if (drop.hidden) {
      drop.textContent = warning
      drop.classList.toggle('error', invalid)
      drop.hidden = false
    }
    const left = Math.max(110, Math.min(innerWidth - 110, x))
    const top = y < 165 ? y + 58 : y - 126
    if (dropX !== left || dropY !== top) {
      dropX = left
      dropY = top
      drop.style.transform = `translate(${left}px, ${top}px) translateX(-50%)`
    }
  }

  function rejectPlacement(x: number, y: number, reason: string) {
    // A fast drop can end before the first preview frame. Keep the reason
    // anchored to the attempted spot even after the drag has ended.
    clearRejection()
    drop.hidden = true
    showPlacement(x, y, reason, true)
    rejectionTimer = window.setTimeout(clearRejection, 2300)
  }

  function hidePreview() {
    if (pendingWarning && !rejectionTimer) {
      pendingWarning = ''
      drop.hidden = true
    }
  }

  function placement(x: number, y: number, warning: string, invalid: boolean) {
    clearRejection()
    if (pendingWarning !== warning) {
      pendingWarning = warning
      warningSince = performance.now()
      drop.hidden = true
    }
    // Route and range hints wait for the pointer to settle. Blocked spots
    // need an immediate explanation, including on short landscape screens.
    if (warning && (invalid || performance.now() - warningSince >= 220)) {
      showPlacement(x, y, warning, invalid)
    }
  }

  function draw(
    game: Game,
    selected: number,
    kind: Species | undefined,
    speed: number,
    sound: boolean,
    modal: string,
    info?: Species,
    reserveId?: number,
    aimingTide = false,
    dying?: ReadonlySet<Enemy>,
  ) {
    const expedition = getExpedition()
    const { colony } = expedition
    const fresh = previousGame !== game
    previousGame = game
    if (game.discharge || fresh) {
      const pulses = game.discharge?.pulses
      const cue = !pulses?.length ? '' : pulses.some(p => !p.fired)
        ? 'Ember Crown · Turrets inside amber rings will pause'
        : 'Discharge · Check for paused turrets'
      if (dischargeCue.textContent !== cue) {
        dischargeCue.textContent = cue
        dischargeCue.hidden = !cue
      }
    }
    const rosterChanged = fresh || !sameIds(lastRoster, colony.roster)
    if (rosterChanged) {
      lastRoster = colony.roster.slice()
      choices.dataset.count = String(colony.roster.length)
      for (const { kind, item, card } of cards) {
        const index = colony.roster.indexOf(kind)
        item.hidden = index < 0
        if (item.hidden) {
          card.removeAttribute('aria-keyshortcuts')
        } else {
          card.setAttribute('aria-keyshortcuts', String(index + 1))
        }
      }
      for (const kind of colony.roster) {
        choices.append(cards.find((card) => card.kind === kind)!.item)
      }
    }
    if (modal !== 'menu') {
      if (!scoutImg.getAttribute('src')) {
        scoutImg.src = photos.crab
      }
      for (const kind of colony.roster) {
        const entry = cards.find((card) => card.kind === kind)
        if (entry && !entry.img.getAttribute('src')) {
          entry.img.src = photos[kind]
        }
      }
    }
    drawPreparation(expedition, reserveId)

    const effectsChanged = fresh || lastBlessings !== game.blessings.length ||
      !sameIds(lastMutations, colony.mutations) || !sameIds(lastSupports, colony.supports)
    if (effectsChanged) {
      lastBlessings = game.blessings.length
      lastMutations = colony.mutations.slice()
      lastSupports = colony.supports.slice()
      const active = [...game.blessings, ...abilities(colony, game)]
      collection.hidden = !active.length
      collection.innerHTML = icon('flower') + `<b>${active.length}</b>`
      collection.title = active.map((ability) => ability.name).join(' · ')
      collection.setAttribute('aria-label', 'Blessings, mutations and support · ' + collection.title)
    }

    if (hp !== game.health || maxHp !== game.maxHealth) {
      if (hp !== undefined && hp > game.health) {
        damage.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 550 })
      }
      hp = game.health
      maxHp = game.maxHealth
      healthTrack.classList.toggle('critical', hp <= maxHp * 0.3)
      health.textContent = hp + ' / ' + maxHp
      health.closest('button')!.setAttribute('aria-label', `Locate seed · ${hp} of ${maxHp} health`)
      healthTrack.style.setProperty('--health', (100 * hp) / maxHp + '%')
    }

    const waveChanged = fresh || wave !== game.wave
    const active = game.phase === 'wave'
    if (waveChanged) {
      wave = game.wave
      waveLabel.textContent = 'Wave ' + String(wave).padStart(2, '0')
      totalLabel.textContent = '/ ' + String(game.waveCount).padStart(2, '0')
      wavePips.innerHTML = '<i class="lit"></i>'.repeat(wave) + '<i></i>'.repeat(game.waveCount - wave)
    }
    const phaseChanged = fresh || running !== active
    if (phaseChanged) {
      progress.hidden = !active
      wavePips.hidden = active
      if (active) {
        waveSize = game.preview.reduce((sum, pack) => sum + pack.count, 0)
      }
      start.hidden = active
      start.closest('.wave')?.classList.toggle('preparing', !active)
    }
    const nextIncomingKey = `${game.map.id}:${game.wave}:${active}`
    if (waveChanged || phaseChanged || (modal !== 'menu' && incomingKey !== nextIncomingKey)) {
      running = active
      if (modal !== 'menu') {
        incomingKey = nextIncomingKey
        const preview = game.preview
        incoming.classList.toggle('compact', !active && preview.length >= 3)
        incoming.replaceChildren(remaining)
        count = undefined
        const split = !active && game.map.routes.length > 1
        incoming.classList.toggle('split', split)
        if (split) {
          incoming.removeAttribute('role')
          incoming.removeAttribute('aria-label')
          incoming.innerHTML = routeForecast(game, photos)
        } else if (!active) {
          incoming.setAttribute('role', 'img')
          remaining.data = ''
          incoming.insertAdjacentHTML(
            'afterbegin',
            preview
              .map(
                (p) =>
                  `<span title="${p.count} ${enemyNames[p.kind]}"><img alt="" src="${photos[p.kind]}">${p.count} <b>${enemyNames[p.kind]}</b></span>`,
              )
              .join(''),
          )
          incoming.setAttribute(
            'aria-label',
            'Incoming · ' + preview.map((p) => p.count + ' ' + enemyNames[p.kind]).join(', '),
          )
        }
      }
    }
    const visibleRemaining = game.remaining + (dying?.size ?? 0)
    if (active && count !== visibleRemaining) {
      count = visibleRemaining
      incoming.setAttribute('role', 'img')
      progressFill.style.transform = `scaleX(${count / waveSize})`
      remaining.data = count + ' remaining'
      incoming.setAttribute('aria-label', remaining.data)
    }

    if (lastSpeed !== speed) {
      lastSpeed = speed
      speedButton.textContent = speed === 2 ? '2×' : '1×'
      speedButton.setAttribute('aria-pressed', String(speed === 2))
    }
    if (lastSound !== sound) {
      lastSound = sound
      soundButton.innerHTML = icon(sound ? 'sound' : 'mute')
      soundButton.setAttribute('aria-pressed', String(sound))
    }

    let visiblePearls = game.pearls
    if (dying?.size) {
      for (const enemy of dying) {
        visiblePearls -= killPearls[enemy.variant]
      }
    }
    if (rosterChanged || balance !== visiblePearls) {
      balance = visiblePearls
      pearls.textContent = String(balance)
      if (fresh || reducedMotion.matches) {
        pearlPulse?.cancel()
      } else if (pearlPulse) {
        pearlPulse.currentTime = 0
        pearlPulse.play()
      } else {
        pearlPulse = pearls.animate([{ color: '#95ffe0', scale: '1.25' }, { scale: '1' }], { duration: 330 })
      }
      for (const { card, kind } of cards) {
        const disabled = balance < species[kind].cost
        if (card.disabled !== disabled) {
          card.disabled = disabled
        }
      }
    }
    const purchase = reserveId === undefined ? kind : undefined
    if (rosterChanged || lastKind !== purchase || lastInfo !== info) {
      for (const { card, about, kind: k } of cards) {
        card.setAttribute('aria-pressed', String(purchase === k))
        about.setAttribute('aria-expanded', String(info === k))
      }
      lastKind = purchase
    }
    if (lastInfo !== info || (info && (waveChanged || effectsChanged))) {
      lastInfo = info
      intel.hidden = !info
      tip.hidden = !!info
      if (info) {
        intel.className = info
        const lines = turretDescription(game, info).split('\n')
        const effect = info === 'anemone' ? 'slow' : info === 'veil' ? 'poison'
          : info === 'orchid' ? 'pull' : info === 'sponge' ? 'sun' : ''
        if (effect === 'pull') {
          lines.push('Select an Orchid to see pink petals on swimmers already pulled. No Orchid can pull them again.')
        }
        if (effect) {
          const index = effect === 'pull' ? lines.length - 1 : 0
          lines[index] = `<span class="effect-icon ${effect}" aria-hidden="true"></span>${lines[index]}`
        }
        const description = lines.map(line => `<p>${line}</p>`).join('')
        intel.innerHTML = `<div class="intel-title"><img alt="" src="${photos[info]}"><b>${species[info].name}</b></div>${button('cancel', 'Close details', icon('cross'))}${description}${turretMatchups(info, photos)}${metrics(game, info, 1)}`
      }
    }

    const instruct = !modal && expedition.index === 0 && game.wave === 1 && !game.turrets.length && !info && !kind && !active
    if (tutorial.hidden === instruct) {
      tutorial.hidden = !instruct
    }

    const turret = selected < 0 ? undefined : game.turrets.find((t) => t.id === selected)
    if (turret !== inspector?.turret) {
      choices.hidden = !!turret
      inspect.hidden = !turret
    }
    if (!turret) {
      inspector = undefined
    } else {
      const tide = game.tideOrder?.towerId
      const tideChanged = lastTide !== tide || lastAiming !== aimingTide
      let action: string | undefined
      if (inspector?.turret !== turret || inspector.level !== turret.level || inspector.extra !== game.upgradeSurcharge(turret) ||
          (turret.kind === 'urchin' && inspector.isolated !== game.solitude(turret)) ||
          waveChanged || effectsChanged || phaseChanged || tideChanged) {
        lastTide = tide
        lastAiming = aimingTide
        const focus = document.activeElement
        if (inspector?.turret === turret && focus instanceof HTMLButtonElement && inspect.contains(focus)) {
          action = focus.dataset.action
        }
        inspector = inspectTurret(inspect, expedition, turret, photos[turret.kind], aimingTide)
      }
      inspector.update()
      if (action) {
        inspectorControl(Array.from(inspect.querySelectorAll('button')), action)?.focus({ preventScroll: true })
      }
    }

    const explore = modal === 'explore'
    if (exploring !== explore) {
      el('#back').innerHTML = menuIcon('back') + (expedition.evolution ? 'Back to evolution'
        : game.phase === 'reward' ? 'Back to blessings' : 'Back to expedition')
      exploring = explore
      hud.classList.toggle('exploring', explore)
    }

    const view = !modal && game.phase === 'reward' ? 'reward' : dialogViews.has(modal) ? modal : ''
    if (view === 'pause' && view === modalKey) {
      const audio = dialog.querySelector('[data-action=sound]')!
      if (audio.getAttribute('aria-pressed') !== String(sound)) {
        audio.setAttribute('aria-pressed', String(sound))
      }
    }
    if (view === modalKey && !effectsChanged && !waveChanged && !rosterChanged) {
      return
    }
    modalKey = view
    if (!view) {
      dialog.close()
      return
    }
    const title: Record<string, string> = {
      scout: 'Wave matchups',
      collection: 'Colony effects',
      reward: 'Choose a blessing',
      help: 'How to play',
      pause: 'Expedition paused',
    }
    let body = ''
    const report = `<button data-action="report" aria-haspopup="dialog" title="Turret report (T)">${icon('report')} Turret report</button>`
    if (view === 'reward') {
      const forecast = game.openingBlessing
        ? `<div class="opening-school" role="group" aria-label="Incoming swimmers">${routeForecast(game, photos)}</div>`
        : ''
      body = `<div id="blessings" class="reward-choices">${game.rewards.map(blessing).join('')}</div>
        ${forecast}
        ${escapeButton(game.lastDamage)}
        ${game.openingBlessing ? '' : report}
        <button data-action="explore">${icon('view')} View reef</button>
        <button data-action="menu">${menuIcon('back')} Main menu</button>`
    } else if (view === 'collection') {
      body = collectionDetails(colony, game)
    } else if (view === 'scout') {
      body = waveDetails(game, photos, colony.roster)
    } else if (view === 'help') {
      body = howToPlay(photos, {
        map: game.map, version: game.combatVersion, crossingDrag: game.crossingDrag,
        shopCurrency: expedition.shopCurrency, roster: colony.roster,
      })
        + `<button class="return" data-action="resume">${menuIcon('back')}Back to reef</button>`
    } else if (view === 'pause') {
      body = `<aside class="pause-map" style="--reef:${game.map.accent}">
          <div class="pause-chart">${chart(game.map)}</div>
          <strong>${game.map.name}</strong>
          <span>Wave ${game.wave} of ${game.waveCount}</span>
          ${escapeButton(game.lastDamage)}
        </aside>
        <button class="primary" data-action="resume" autofocus>${icon('play')} Resume</button>
        ${report}
        <button data-action="explore">${icon('chart')} Explore reef</button>
        <button data-action="sound" aria-pressed="${sound}">${icon('sound')} Sound effects</button>
        <button data-action="restart">${menuIcon('restart')} Restart expedition</button>
        <button data-action="menu">${menuIcon('back')} Main menu</button>`
    }
    dialog.dataset.view = view
    const amount = game.openingBlessing ? game.pearls : '+' + waveBounty
    const payout = view === 'reward' ? `<div class="payout">${pearl} ${amount} Pearls</div>` : ''
    dialog.innerHTML = `<img class="crown" src="${crest}" alt=""><div class="eyebrow">Reef ${expedition.index + 1} of ${expedition.route.length} · ${game.map.name} · Wave ${game.wave} of ${game.waveCount}</div>${payout}<h1 id="dialogTitle">${title[view]}</h1>${body}`
    if (!dialog.open) {
      dialog.showModal()
    } else {
      dialog.querySelector<HTMLButtonElement>('button:enabled')?.focus({ preventScroll: true })
    }
    dialog.scrollTop = 0
  }
  function finishWave(lost: boolean) {
    progressFill.style.transform = 'scaleX(0)'
    remaining.data = lost ? 'Seed lost' : 'Wave cleared'
    incoming.setAttribute('aria-label', remaining.data)
  }

  function previewUpgrade() {
    const button = inspector?.upgrade
    return !!button && (button === document.activeElement || button.matches(':hover'))
  }

  function dispose() {
    hud.classList.remove('exploring')
    pearlPulse?.cancel()
    lifetime.abort()
    inspectorSize.disconnect()
    message('')
    dialog.close()
  }

  return { draw, message, placement, hidePreview, rejectPlacement, dialog, previewUpgrade, finishWave, dispose }
}
