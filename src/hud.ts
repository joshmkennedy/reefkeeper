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
  type Kind,
  type Tower,
} from './game.ts'
import { level, levels } from './layout.ts'
import { howToPlay, icon } from './ui.ts'

const pearl = '<i class="pearl"></i>'
export const kinds = Object.keys(species) as Kind[]
const slowPercent = Math.round(slowFraction * 100) + '%'
const roles = { coral: 'Chain damage', anemone: `${slowPercent} slow · Low damage`, spore: 'Area damage' }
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
  puffer: `Puffers take ${areaPercent} less area damage unless boosted. They swell on the first hit, then dash for ${surgeDuration} seconds.`,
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
  const rows = preview
    .map(({ kind, count, large }) => {
      const variants = (['standard', 'large'] as const)
        .map((variant) => {
          const number = variant === 'large' ? large : count - large
          if (!number) {
            return ''
          }
          const { hp, speed, impact } = game.enemyStats(kind, variant)
          const label = (variant === 'large' ? 'Large ' : '') + singular[kind]
          const portrait = photos[variant === 'large' ? kind + '-large' : kind]
          return `<tr><th scope="row"><img alt="" src="${portrait}">${label}</th>
        <td>${number}</td><td>${hp}</td><td>${speed.toFixed(1)}</td><td>${impact}</td></tr>`
        })
        .join('')
      const tower = counters[kind]
      return `<tbody>${variants}<tr class="trait"><td colspan="5">
        <div class="matchup"><span><img alt="" src="${photos[tower]}">${species[tower].name}</span>
        <strong>${counterEffect(tower)}</strong></div>${traits[kind]}</td></tr></tbody>`
    })
    .join('')
  const boost = preview.some(({ kind }) => kind === 'puffer' || kind === 'manta')
    ? `<p class="boost"><strong>» Speed boost</strong> Swimmers with blue chevrons take ${areaPercent} more damage from Spore Pods and Tide Anemones. This replaces other area damage bonuses and resistance.</p>`
    : ''
  const counts = game.routeCounts
  const traffic =
    counts.length < 2
      ? ''
      : game.map.entries.length === 1
        ? `<p class="traffic">Fork on the minimap &nbsp; Upper · ${counts[0]} &nbsp; / &nbsp; Lower · ${counts[1]}</p>`
        : `<p class="traffic">${counts.map((count, i) => `Gate ${i + 1} · ${count}`).join(' &nbsp; / &nbsp; ')}</p>`
  return `<div class="roster" tabindex="0" aria-label="Enemy stats and counters">${traffic}${boost}<table class="scout">
    <thead><tr><th>Enemy</th><th>Count</th><th>HP</th><th>Speed</th><th>Hit</th></tr></thead>
    ${rows}</table>
    <p>Speed is in units per second. Hit is damage to a defense per crossing. Large swimmers have pale markings.</p></div>
    <button class="primary" data-action="resume">Back to reef</button>`
}
const button = (id: string, title: string, body: string) =>
  `<button class="tool" data-action="${id}" aria-label="${title}" title="${title}">${body}</button>`

function metrics(game: Game, k: Kind, level: number) {
  const stats = game.stats(k, level)
  const values = [
    ['Damage', +stats.damage.toFixed(1)],
    ['Interval', +stats.cooldown.toFixed(2) + 's'],
    ['Range', +stats.range.toFixed(2)],
  ]
  return (
    '<dl>' +
    values.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('') +
    '</dl>'
  )
}

function inspectTower(panel: HTMLElement, game: Game, tower: Tower) {
  const { kind, level } = tower
  const cost = game.upgradeCost(tower)
  const targets =
    kind === 'anemone'
      ? `<span class="slow">All in range · ${slowPercent} slow</span>`
      : `<div class="targets">${['first', 'strong', 'last'].map((t, i) => `<button data-action="target-${t}" title="${['Nearest to seed', 'Most health', 'Nearest to gate'][i]}">${['First', 'Strong', 'Last'][i]}</button>`).join('')}</div>`
  panel.innerHTML = `<div class="summary"><b>${species[kind].name} <small>Lv ${level}</small></b>
    <div class="condition"><span></span><em></em></div>${targets}</div>${metrics(game, kind, level)}
    <div class="actions"><button data-action="upgrade">${level === 3 ? 'Max level' : 'Upgrade ' + pearl + cost}</button>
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
      sell.textContent = String(game.sellValue(tower))
    }
  }
  return { tower, level, update }
}

export function initHud(photos: Record<string, string>, map = level) {
  const hud = document.querySelector('#hud')!
  hud.innerHTML = `
  ${map.entries.map((_, i) => `<span class="gate-pin" aria-hidden="true" hidden>${map.entries.length > 1 ? i + 1 : ''}</span>`).join('')}
  <div id="bars"></div>
  <header>
    <div class="identity">
      <div class="brand"><img src="/shell.svg" alt="">${map.name}</div>
      <div class="stats">
      <button data-action="seed" title="Locate seed" aria-label="Locate seed">${icon('seed')}<span id="health"></span><i id="hpTrack"></i></button>
      <div title="Pearls">${pearl}<span id="pearls"></span></div></div>
    </div>
    <div class="wave">
      <div class="count"><span></span> <small>/ ${String(waveCount).padStart(2, '0')}</small></div>
      <div id="pips">${'<i></i>'.repeat(waveCount)}</div>
      <button id="incoming" data-action="scout" aria-haspopup="dialog"><span class="guide">${icon('info')} Counters</span></button>
    </div>
    <div class="utilities">
      ${button('help', 'How to play', icon('help'))}
      ${button('sound', 'Toggle sound', icon('sound'))}
      ${button('pause', 'Pause game', icon('pause'))}
    </div>
  </header>
  <div id="chart">
    ${map.entries.length > 1 ? `<div class="gates">Gates ${map.entries.map((_, i) => button('gate-' + i, 'Locate gate ' + (i + 1), String(i + 1))).join('')}</div>` : ''}
    <canvas id="map" aria-label="Reef minimap. Click or drag to move the camera."></canvas>
    <div class="mapTools">
      ${button('in', 'Zoom in', icon('in'))}
      ${button('out', 'Zoom out', icon('out'))}
      ${button('fit', 'View entire reef', icon('fit'))}
      ${button('reset', 'Return to entrance', icon('reset'))}
    </div>
  </div>
  <section id="deck">
   <div id="tip" role="status"></div>
   <div id="intel" hidden></div>
   <div id="choices">${kinds
     .map(
       (k, i) => `
    <div class="specimen ${k}">
     <button class="card" data-action="${k}" aria-label="${species[k].name}, ${roles[k]}, ${species[k].cost} pearls">
       <img draggable="false" alt="" src="${photos[k]}">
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
  <div id="transport">${button('speed', 'Toggle game speed', '1×')}<button class="primary" data-action="start"></button></div>
  <div id="drop" role="status" hidden></div>
  <button id="back" data-action="back">Back to game</button>
  <div id="damage"></div>
  <dialog aria-labelledby="dialogTitle"></dialog>`
  const el = (s: string) => hud.querySelector<HTMLElement>(s)!
  const dialog = hud.querySelector('dialog')!
  const health = el('#health')
  const healthTrack = el('#hpTrack')
  const damage = el('#damage')
  const pearls = el('#pearls')
  const waveLabel = el('.count span')
  const pips = hud.querySelectorAll('#pips i')
  const incoming = el('#incoming')
  const guide = el('#incoming .guide')
  const remaining = document.createTextNode('')
  const speedButton = el('[data-action="speed"]')
  const soundButton = el('[data-action="sound"]')
  const start = el('[data-action="start"]')
  const choices = el('#choices')
  const inspect = el('#inspect')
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
    if (tip.textContent !== text) {
      tip.textContent = text
    }
    if (text) {
      timer = window.setTimeout(() => {
        tip.textContent = ''
      }, 2700)
    }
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
      health.textContent = hp + ' / ' + maxHp
      healthTrack.style.setProperty('--health', (100 * hp) / maxHp + '%')
    }

    const waveChanged = wave !== game.wave
    const active = game.phase === 'wave'
    if (waveChanged) {
      wave = game.wave
      waveLabel.textContent = 'Wave ' + String(wave).padStart(2, '0')
      pips.forEach((pip, i) => pip.classList.toggle('lit', i < game.wave))
    }
    if (running !== active) {
      start.innerHTML = active ? `${icon('pause')} Pause` : `${icon('play')} Start wave`
      start.classList.toggle('running', active)
    }
    if (waveChanged || running !== active) {
      running = active
      const preview = game.preview
      incoming.classList.toggle('compact', preview.length > 3)
      incoming.replaceChildren(remaining, guide)
      count = undefined
      if (!active) {
        remaining.data = ''
        incoming.insertAdjacentHTML(
          'afterbegin',
          preview
            .map(
              (p) =>
                `<span><img alt="" src="${photos[p.kind]}">${p.count} <b>${enemyNames[p.kind]}</b></span>`,
            )
            .join(''),
        )
        incoming.setAttribute(
          'aria-label',
          'Wave counters and stats · ' + preview.map((p) => p.count + ' ' + enemyNames[p.kind]).join(', '),
        )
      }
    }
    if (active && count !== game.remaining) {
      count = game.remaining
      remaining.data = count + ' remaining'
      incoming.setAttribute('aria-label', 'Wave counters and stats · ' + remaining.data)
    }

    if (lastSpeed !== speed) {
      lastSpeed = speed
      speedButton.textContent = speed + '×'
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
        intel.innerHTML = `<b>${species[info].name}</b>${button('cancel', 'Close details', icon('cross'))}<p>${details[info]}</p>${towerMatchups(info, photos)}${metrics(game, info, 1)}`
      }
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
        inspector = inspectTower(inspect, game, tower)
      }
      inspector.update()
    }

    const explore = modal === 'explore'
    if (exploring !== explore) {
      exploring = explore
      hud.classList.toggle('exploring', explore)
    }
    const phase = game.phase
    const view =
      explore || modal === 'menu'
        ? ''
        : modal || (phase === 'lost' || phase === 'won' || phase === 'reward' ? phase : '')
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
        game.rewards
          .map(
            (r, i) =>
              `<button data-action="gift-${i}"><b>${r.name}</b><small>${r.description}</small></button>`,
          )
          .join('') +
        '</div>'
    } else if (view === 'scout') {
      body = waveDetails(game, photos)
    } else if (view === 'help') {
      body = howToPlay(game.map) + '<button class="primary" data-action="resume">Got it</button>'
    } else if (view === 'pause') {
      body =
        '<button class="primary" data-action="resume">' +
        icon('play') +
        ' Resume</button><button data-action="explore">Explore reef</button><button data-action="restart">Restart run</button>'
    } else {
      body = `<p>${view === 'won' ? `Your seed survived all ${waveCount} waves with ${game.health} health.` : 'The invaders broke through on wave ' + game.wave + '. Try pairing a slowing anemone with a damage dealer near a bend.'}</p><button class="primary" data-action="restart">Play again</button>${view === 'won' ? '<button data-action="explore">Explore reef</button>' : ''}`
      const next = levels[levels.indexOf(game.map) + 1]
      if (view === 'won' && next) {
        body += `<button data-action="next">Next level · ${next.name}</button>`
      }
    }
    if (view !== 'help' && view !== 'scout') {
      body += '<button data-action="menu">Main menu</button>'
    }
    dialog.innerHTML = `<img src="/shell.svg" width="46" alt=""><div class="eyebrow">Wave ${game.wave} ${view === 'reward' ? 'cleared · +20 pearls' : 'of ' + waveCount}</div><h1 id="dialogTitle">${title[view]}</h1>${body}`
    dialog.showModal()
  }
  return { draw, message, placement, hidePreview, rejectPlacement, dialog }
}
