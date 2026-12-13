import {
  areaModifier,
  counterBonus,
  counters,
  mantaBonus,
  mantaRadius,
  slowFraction,
  species,
  sporeRadius,
  stunTime,
  surgeDuration,
  waveCount,
  type EnemyKind,
  type Game,
  type Reward,
  type Kind,
  type Tower,
} from './game.ts'
import { level, levels } from './layout.ts'
import { blessing, bonus, medallion, trophies } from './blessings.ts'
import crest from './menu/crest.svg'
import { chart } from './menu/atlas.ts'
import { howToPlay, icon, menuIcon } from './ui.ts'

const pearl = '<i class="pearl"></i>'
export const kinds = Object.keys(species) as Kind[]
const slowPercent = Math.round(slowFraction * 100) + '%'
const roles = { coral: 'Chain damage', anemone: `${slowPercent} slow`, spore: 'Area damage' }
const details = {
  coral:
    'Lightning jumps to two more nearby enemies. Each jump deals 30% less damage. Best along crowded bends.',
  anemone: `Slows all enemies in range by ${slowPercent} for 1 second. Pair this low-damage pulse with a coral or pod.`,
  spore: `Spores burst after 0.35 seconds within ${sporeRadius} units of the target’s original position. Slow groups to keep them in the blast.`,
}
const enemyNames = {
  dart: 'Darts',
  crab: 'Crabs',
  jelly: 'Jellies',
  puffer: 'Puffers',
  eel: 'Eels',
  manta: 'Mantas',
}
const singular = {
  dart: 'Dart',
  crab: 'Crab',
  jelly: 'Jelly',
  puffer: 'Puffer',
  eel: 'Eel',
  manta: 'Manta',
}
const areaPercent = areaModifier * 100 + '%'
const traits = {
  dart: 'Plant beside Arc Coral to keep darts in lightning range longer.',
  crab: 'Set the coral to Strong. Each crab that slips through costs 2 seed health.',
  jelly: 'Jellies swim in tight groups. One blast can hit the whole pack.',
  puffer: `Puffers resist ${areaPercent} area damage. Their first hit triggers a ${surgeDuration}-second dash.`,
  eel: `Plant beside the route. Eels stun defenses they cross for ${stunTime} seconds.`,
  manta: `Mantas speed up other species within ${mantaRadius} units by ${Math.round(mantaBonus * 100)}%. Each manta costs 2 seed health.`,
}

function counterEffect(kind: Kind) {
  return kind === 'anemone' ? `${counterBonus * 100}% longer slow` : `+${counterBonus * 100}% damage`
}

function towerMatchups(tower: Kind, photos: Record<string, string>) {
  const targets = (Object.keys(counters) as EnemyKind[])
    .filter((kind) => counters[kind] === tower)
    .map((kind) => `<span><img alt="" src="${photos[kind]}">${enemyNames[kind]}</span>`)
    .join('')
  return `<div class="matchup"><strong>${counterEffect(tower)}</strong>${targets}</div>`
}

function waveDetails(game: Game, photos: Record<string, string>) {
  const preview = game.preview
  const rows = preview.map(({ kind, count, large }) => {
    const tower = counters[kind]
    const variants = (['standard', 'large'] as const).map((variant) => {
      const number = variant === 'large' ? large : count - large
      if (!number) {
        return ''
      }
      const { hp, speed, impact } = game.enemyStats(kind, variant)
      const label = (variant === 'large' ? 'Large ' : '') + singular[kind]
      const photo = photos[variant === 'large' ? kind + '-large' : kind]
      return `<div class="variant"><img src="${photo}" alt=""><b>${number} × ${label}</b>
        <span>${hp} HP</span><span>${speed.toFixed(1)} speed</span><span>${impact} hit</span></div>`
    }).join('')
    return `<section class="counter ${tower}">
      <div class="pair">
        <img src="${photos[kind]}" alt=""><b>${count} ${enemyNames[kind]}</b>
        <span class="versus"><i>vs</i></span>
        <img src="${photos[tower]}" alt=""><div><b>${species[tower].name}</b><strong>${counterEffect(tower)}</strong></div>
      </div>
      <p>${traits[kind]}</p>
      <details><summary>${menuIcon('guide')} Enemy stats</summary>${variants}
      <p>Speed is in units per second. Hit is damage per crossing. Large swimmers have pale markings.</p></details>
    </section>`
  }).join('')
  const boost = preview.some(({ kind }) => kind === 'puffer' || kind === 'manta')
    ? `<div class="boost"><strong>${icon('surge')} Boosted</strong><span>During a dash or speed boost, blue chevrons signal <b>+${areaPercent} area damage</b> from pods and anemones. This replaces resistance.</span></div>`
    : ''
  const counts = game.routeCounts
  const traffic =
    counts.length < 2
      ? ''
      : game.map.entries.length === 1
        ? `<p class="traffic">Fork on the minimap &nbsp; Upper · ${counts[0]} &nbsp; / &nbsp; Lower · ${counts[1]}</p>`
        : `<p class="traffic">${counts.map((count, i) => `Gate ${i + 1} · ${count}`).join(' &nbsp; / &nbsp; ')}</p>`
  return `<div class="roster" tabindex="0" aria-label="Enemy stats and counters">${traffic}${rows}${boost}</div>
    <button class="return" data-action="resume">${menuIcon('back')}Back to reef</button>`
}
const button = (id: string, title: string, body: string) =>
  `<button class="tool" data-action="${id}" aria-label="${title}" title="${title}">${body}</button>`

function metrics(game: Game, k: Kind, level: number, compare = false) {
  const stats = game.stats(k, level)
  const next = compare && level < 3 ? game.stats(k, level + 1) : undefined
  const values = [
    ['Damage', +stats.damage.toFixed(1), next && +next.damage.toFixed(1)],
    ['Interval', +stats.cooldown.toFixed(2) + 's', next && +next.cooldown.toFixed(2) + 's'],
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

function inspectTower(panel: HTMLElement, game: Game, tower: Tower, photo: string) {
  const { kind, level } = tower
  const cost = game.upgradeCost(tower)
  const targets =
    kind === 'anemone'
      ? `<span class="slow">All in range · ${slowPercent} slow</span>`
      : `<div class="targets" role="group" aria-label="Target priority"><span>${icon('reset')} Target</span>${['first', 'strong', 'last'].map((t, i) => `<button data-action="target-${t}" title="${['Nearest to seed', 'Most health', 'Nearest to gate'][i]}">${['First', 'Strong', 'Last'][i]}</button>`).join('')}</div>`
  panel.className = kind
  panel.innerHTML = `<div class="selected-photo"><img alt="" src="${photo}"><small>Lv ${level}</small></div><div class="summary"><b>${species[kind].name} <small class="compact-level">Lv ${level}</small></b>
    <div class="condition"><span></span><em></em></div>${targets}</div>
    <div class="projection"><b><span>Stats</span><span>Lv ${level}</span>${level < 3 ? '<span>Lv ' + (level + 1) + '</span>' : ''}</b>
      ${metrics(game, kind, level, true)}
    </div>
    <div class="actions"><button class="primary" data-action="upgrade">${level === 3 ? 'Max level' : 'Upgrade <span class="cost">' + pearl + cost + '</span>'}</button>
    <button data-action="sell">Sell ${pearl}<span></span></button></div>
    ${button('cancel', 'Close', icon('cross'))}`

  const hp = panel.querySelector('.condition span')!
  const condition = panel.querySelector('.condition em')!
  const upgrade = panel.querySelector<HTMLButtonElement>('[data-action="upgrade"]')!
  const sell = panel.querySelector('[data-action="sell"] span')!
  const buttons = panel.querySelectorAll<HTMLButtonElement>('.targets button')
  let health: number | undefined
  let stunned: boolean | undefined
  let target: Tower['target'] | undefined
  let pricePhase: Game['phase'] | undefined

  function update() {
    if (health !== tower.hp) {
      health = tower.hp
      panel.style.setProperty('--condition', (100 * health / tower.maxHp) + '%')
      hp.textContent = `${health} / ${tower.maxHp} HP`
    }
    const disabled = game.disabled(tower)
    if (stunned !== disabled) {
      stunned = disabled
      condition.textContent = stunned ? ' · Stunned' : tower.exposed ? ' · On route' : ''
    }
    if (target !== tower.target) {
      target = tower.target
      for (const button of buttons) {
        button.setAttribute('aria-pressed', String(button.dataset.action === 'target-' + target))
      }
    }
    const unavailable = level === 3 || game.pearls < cost
    if (upgrade.disabled !== unavailable) {
      upgrade.disabled = unavailable
    }
    if (pricePhase !== game.phase) {
      pricePhase = game.phase
      sell.textContent = '+' + game.sellValue(tower)
    }
  }
  return { tower, level, update, upgrade }
}

export function initHud(photos: Record<string, string>, map = level) {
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
        <button data-action="scout" title="Enemy counters and stats" aria-label="Enemy counters and stats" aria-haspopup="dialog">${icon('crab')}</button>
        <div class="count"><span></span> <small>/ ${String(waveCount).padStart(2, '0')}</small></div>
        <button data-action="speed" title="Toggle game speed" aria-label="Double game speed">1×</button>
      </div>
      <div class="surge" hidden><i></i></div>
      <div id="pips">${'<i></i>'.repeat(waveCount)}</div>
      <div id="incoming" role="img"></div>
      <button class="primary" aria-label="Start wave" title="Start wave (Space)" data-action="start">${icon('play')}<span>Start<span> wave</span></span></button>
    </div>
    <div class="utilities">
      ${button('help', 'How to play', icon('help'))}
      ${button('sound', 'Toggle sound', icon('sound'))}
      ${button('pause', 'Pause game', icon('pause'))}
    </div>
  </header>
  <button class="tool" data-chart aria-label="Toggle reef map" aria-expanded="false">${icon("chart")}</button>
  <div id="chart">
    ${map.entries.length > 1 ? `<div class="gates">Gates ${map.entries.map((_, i) => button('gate-' + i, 'Locate gate ' + (i + 1), String(i + 1))).join('')}</div>` : ''}
    <canvas id="map" aria-label="Reef minimap. Click or drag to move the camera."></canvas>
    <div class="mapTools">
      ${button('in', 'Zoom in', icon('in'))}
      ${button('out', 'Zoom out', icon('out'))}
      ${button('fit', 'View entire reef', icon('fit'))}
      ${button('reset', 'Reset camera to entrance (R)', icon('homeView'))}
    </div>
  </div>
  <section id="deck">
   <div id="tip" role="status"></div>
   <div id="intel" hidden></div>
   <div class="tutorial" hidden><b>Plant a defense</b><span> · </span>Drag or ${matchMedia('(pointer: coarse)').matches ? 'tap' : 'click'} a card</div>
   <div id="choices">${kinds
     .map(
       (k, i) => `
    <div class="specimen ${k}">
     <button class="card" data-action="${k}" aria-label="${species[k].name}, ${roles[k]}, ${species[k].cost} pearls">
       <span class="portrait"><img draggable="false" alt="" src="${photos[k]}"></span>
       <span class="copy"><b>${species[k].name}</b><small>${roles[k]}</small><strong>${pearl}${species[k].cost}</strong></span>
       <kbd>${i + 1}</kbd>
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
  <button id="back" data-action="back">Back to game</button>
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
    if ((!vertical && !lateral) || dialog.querySelector('.roster')) {
      return
    }

    event.preventDefault()
    const buttons = Array.from(dialog.querySelectorAll('button'))
    const index = buttons.findIndex((button) => button === document.activeElement)
    const delta = ['ArrowDown', 'ArrowRight'].includes(event.key) ? 1 : -1
    buttons[(index + delta + buttons.length) % buttons.length].focus()
  })

  const collection = el('[data-action=collection]')
  const health = el('#health')
  const healthTrack = el('#hpTrack')
  const damage = el('#damage')
  const pearls = el('#pearls')
  const waveLabel = el('.count span')
  const pips = hud.querySelectorAll('#pips i')
  const tutorial = el('.tutorial')
  const progress = el('.surge')
  const wavePips = el('#pips')
  const incoming = el('#incoming')
  const remaining = document.createTextNode('')
  const speedButton = el('[data-action="speed"]')
  const soundButton = el('[data-action="sound"]')
  const start = el('[data-action="start"]')
  const choices = el('#choices')
  const inspect = el('#inspect')
  new ResizeObserver(([entry]) => {
    const height = entry.borderBoxSize[0]?.blockSize
    if (height) {
      document.documentElement.style.setProperty('--inspector-height', height + 'px')
    }
  }).observe(inspect)
  const intel = el('#intel')
  const cards = kinds.map((kind) => ({
    kind,
    card: el(`[data-action="${kind}"]`) as HTMLButtonElement,
    about: el(`[data-action="info-${kind}"]`),
  }))
  const tip = el('#tip')
  const drop = el('#drop')
  let modalKey = ''
  let hp: number | undefined
  let maxHp: number | undefined
  let balance: number | undefined
  let wave: number | undefined
  let running: boolean | undefined
  let waveSize = 0
  let count: number | undefined
  let lastSpeed: number | undefined
  let lastSound: boolean | undefined
  let lastKind: Kind | undefined
  let lastInfo: Kind | undefined
  let inspector: ReturnType<typeof inspectTower> | undefined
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
    tip.classList.remove('received')
    if (tip.textContent !== text || tip.childElementCount) {
      tip.textContent = text
    }
    if (text) {
      timer = window.setTimeout(() => {
        tip.classList.remove('received')
        tip.textContent = ''
      }, 3500)
    }
  }

  function celebrate(gift: Reward) {
    message(gift.name)
    tip.classList.add('received')
    tip.innerHTML = `${medallion(gift, 'received')}<div><small>Blessing claimed</small><b>${gift.name}</b>${bonus(gift)}</div>`
  }

  function showPlacement(x: number, y: number, warning: string, invalid: boolean) {
    if (drop.hidden) {
      drop.textContent = warning
      drop.classList.toggle('error', invalid)
      drop.hidden = false
    }
    const left = Math.max(110, Math.min(innerWidth - 110, x))
    const top = y < 120 ? y + 38 : y - 76
    if (dropX !== left) {
      dropX = left
      drop.style.left = left + 'px'
    }
    if (dropY !== top) {
      dropY = top
      drop.style.top = top + 'px'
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
    kind: Kind | undefined,
    speed: number,
    sound: boolean,
    modal: string,
    info?: Kind,
  ) {
    if (hp !== game.health || maxHp !== game.maxHealth) {
      if (hp !== undefined && hp > game.health) {
        damage.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 550 })
      }
      hp = game.health
      maxHp = game.maxHealth
      healthTrack.classList.toggle('critical', hp <= maxHp * 0.3)
      health.textContent = hp + ' / ' + maxHp
      healthTrack.style.setProperty('--health', (100 * hp) / maxHp + '%')
    }

    const waveChanged = wave !== game.wave
    const active = game.phase === 'wave'
    if (waveChanged) {
      wave = game.wave
      collection.hidden = !game.blessings.length
      collection.innerHTML = trophies(game.blessings, 'earned-')
      collection.setAttribute('aria-label', 'Blessings · ' + game.blessings.map((gift) => gift.name).join(', '))
      collection.title = game.blessings.map((gift) => gift.name).join(' · ')
      waveLabel.textContent = 'Wave ' + String(wave).padStart(2, '0')
      pips.forEach((pip, i) => pip.classList.toggle('lit', i < game.wave))
    }
    if (running !== active) {
      progress.hidden = !active
      wavePips.hidden = active
      if (active) {
        waveSize = game.preview.reduce((sum, pack) => sum + pack.count, 0)
      }
      start.hidden = active
    }
    if (waveChanged || running !== active) {
      running = active
      const preview = game.preview
      incoming.classList.toggle('compact', !active && preview.length >= 3)
      incoming.replaceChildren(remaining)
      count = undefined
      if (!active) {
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
    if (active && count !== game.remaining) {
      count = game.remaining
      progress.style.setProperty('--left', (count / waveSize) * 100 + '%')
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

    const firstDraw = balance === undefined
    if (balance !== game.pearls) {
      balance = game.pearls
      pearls.textContent = String(balance)
      if (!firstDraw && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        pearls.animate([{ color: '#95ffe0', scale: '1.25' }, { scale: '1' }], { duration: 330 })
      }
      for (const { card, kind } of cards) {
        const disabled = balance < species[kind].cost
        if (card.disabled !== disabled) {
          card.disabled = disabled
        }
      }
    }
    if (firstDraw || lastKind !== kind || lastInfo !== info) {
      for (const { card, about, kind: k } of cards) {
        if (firstDraw || (lastKind === k) !== (kind === k)) {
          card.setAttribute('aria-pressed', String(kind === k))
        }
        if (firstDraw || (lastInfo === k) !== (info === k)) {
          about.setAttribute('aria-expanded', String(info === k))
        }
      }
      lastKind = kind
    }
    if (lastInfo !== info || (info && waveChanged)) {
      lastInfo = info
      intel.hidden = !info
      tip.hidden = !!info
      if (info) {
        intel.className = info
        intel.innerHTML = `<div class="intel-title"><img alt="" src="${photos[info]}"><b>${species[info].name}</b></div>${button('cancel', 'Close details', icon('cross'))}<p>${details[info]}</p>${towerMatchups(info, photos)}${metrics(game, info, 1)}`
      }
    }

    const instruct = !modal && game.wave === 1 && !game.towers.length && !info && !kind && !active
    if (tutorial.hidden === instruct) {
      tutorial.hidden = !instruct
    }

    const tower = selected < 0 ? undefined : game.towers.find((t) => t.id === selected)
    if (tower !== inspector?.tower) {
      choices.hidden = !!tower
      inspect.hidden = !tower
    }
    if (!tower) {
      inspector = undefined
    } else {
      if (inspector?.tower !== tower || inspector.level !== tower.level || waveChanged) {
        inspector = inspectTower(inspect, game, tower, photos[tower.kind])
      }
      inspector.update()
    }

    const explore = modal === 'explore'
    if (exploring !== explore) {
      el('#back').innerHTML = menuIcon('back') + (game.phase === 'reward' ? 'Back to blessings' : 'Back to game')
      exploring = explore
      hud.classList.toggle('exploring', explore)
    }
    const phase = game.phase
    const view =
      explore || modal === 'menu'
        ? ''
        : modal || (phase === 'lost' || phase === 'won' || phase === 'reward' ? phase : '')
    if (view === 'pause' && view === modalKey) {
      const audio = dialog.querySelector('[data-action=sound]')!
      if (audio.getAttribute('aria-pressed') !== String(sound)) {
        audio.setAttribute('aria-pressed', String(sound))
      }
    }
    if (view === modalKey) {
      return
    }
    modalKey = view
    if (!view) {
      dialog.close()
      return
    }
    const title: Record<string, string> = {
      scout: 'Wave counters',
      collection: 'Your blessings',
      help: 'How to play',
      pause: 'Game paused',
      reward: 'Choose a blessing',
      won: 'The reef flourishes',
      lost: 'The seed has faded',
    }
    let body = ''
    if (view === 'reward') {
      body =
        '<div id="blessings">' +
        game.rewards.map(blessing).join('') +
        `</div><button data-action="explore">${icon('view')} View reef</button>`
    } else if (view === 'collection') {
      const history = game.blessings.map((gift, i) =>
        `<div class="earned">${medallion(gift, 'history-' + i)}<div><small>${gift.id === 'restore' || gift.id === 'harvest' ? 'Instant' : 'Rest of run'}</small><b>${gift.name}</b><p>${bonus(gift)}</p></div></div>`
      ).join('')
      body = `<div class="blessing-list" tabindex="0" aria-label="Chosen blessings">${history}</div>
        <button class="return" data-action="resume">${menuIcon('back')} Back to reef</button>`
    } else if (view === 'scout') {
      body = waveDetails(game, photos)
    } else if (view === 'help') {
      body = howToPlay(photos, game.map) + `<button class="return" data-action="resume">${menuIcon('back')}Back to reef</button>`
    } else if (view === 'pause') {
      body = `<aside class="pause-map" style="--reef:${game.map.accent}">
          <div class="pause-chart">${chart(game.map)}</div>
          <strong>${game.map.name}</strong>
          <span>Wave ${game.wave} of ${waveCount}</span>
        </aside>
        <button class="primary" data-action="resume">${icon('play')} Resume</button>
        <button data-action="explore">${icon('chart')} Explore reef</button>
        <button data-action="sound" aria-pressed="${sound}">${icon('sound')} Sound effects</button>
        <button data-action="restart">${menuIcon('restart')} Restart run</button>`
    } else {
      const won = view === 'won'
      const next = won && levels[levels.indexOf(game.map) + 1]
      const recap = `<div class="run-summary">
        <span><b>${icon('current')}${game.wave} / ${waveCount}</b>${won ? 'Waves cleared' : 'Wave reached'}</span>
        <span><b>${icon('seed')}${game.health} / ${game.maxHealth}</b>Seed health</span>
        <span><b>${icon('flower')}${game.blessings.length}</b>${game.blessings.length === 1 ? 'Blessing' : 'Blessings'}</span>
      </div>`
      body = won
        ? recap + `<div class="trophies">${trophies(game.blessings, 'final-')}</div>`
        : recap + '<p>Try pairing a Tide Anemone with an Arc Coral near a bend to slow the next wave.</p>'
      if (next) {
        body += `<button class="primary" data-action="next">Next · ${next.name}</button>`
      }
      body += `<button class="${next ? '' : 'primary'}" data-action="restart">${menuIcon('restart')} Play again</button>`
      if (won) {
        body += `<button data-action="explore">${icon('chart')} Explore reef</button>`
      }
    }
    if (['pause', 'lost', 'won', 'reward'].includes(view)) {
      body += `<button data-action="menu">${menuIcon('back')} Main menu</button>`
    }
    dialog.dataset.view = view
    dialog.innerHTML = `<img class="crown" src="${crest}" alt=""><div class="eyebrow">${game.map.name} · ${view === 'won' ? 'Victory' : 'Wave ' + game.wave + (view === 'reward' ? ' cleared' : ' of ' + waveCount)}</div>${view === 'reward' ? `<div class="payout">${pearl} +20 Pearls</div>` : ''}<h1 id="dialogTitle">${title[view]}</h1>${body}`
    dialog.showModal()
    dialog.scrollTop = 0
  }
  function previewUpgrade() {
    const button = inspector?.upgrade
    return !!button && (button === document.activeElement || button.matches(':hover'))
  }

  return { draw, message, celebrate, placement, hidePreview, rejectPlacement, dialog, previewUpgrade }
}
