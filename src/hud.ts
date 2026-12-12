import {
  areaModifier,
  counterBonus,
  counters,
  onRoute,
  species,
  type EnemyKind,
  type Game,
  type Kind,
} from './game.ts'
import { level, levels } from './layout.ts'

const icons = {
  pause: '<path d="M8 5v14M16 5v14" stroke-width="3"/>',
  play: '<path d="M6 4v16L20 12z" fill="currentColor"/>',
  sound: '<path d="M3 9v6h4l5 5V4L7 9zM16 8q4 4 0 8M19 5q7 7 0 14"/>',
  mute: '<path d="M3 9v6h4l5 5V4L7 9zM16 9l6 6m-6 0 6-6"/>',
  reset: '<circle cx="12" cy="12" r="7"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4m-10-2 2 2-2 2-2-2z"/>',
  seed: '<path d="M12 2Q1 14 6 19q6 6 12 0Q23 14 12 2Z"/><path d="M12 21v-9m0 6 4-4m-4 3-3-3"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9 9c0-4 6-4 6 0 0 3-3 2-3 5M12 17v.1"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.2" stroke-width="2.3"/>',
  fit: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
  in: '<path d="M5 12h14m-7-7v14"/>',
  out: '<path d="M5 12h14"/>',
  cross: '<path d="M6 6l12 12M18 6 6 18"/>',
}
function icon(name: keyof typeof icons) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    icons[name] +
    '</svg>'
  )
}
const pearl = '<i class="pearl"></i>'
export const kinds = Object.keys(species) as Kind[]
const roles = { coral: 'Chain damage', anemone: '52% slow · Low damage', spore: 'Area damage' }
const details = {
  coral:
    'Lightning jumps to two more nearby enemies. Each jump deals 30% less damage. Best along crowded bends.',
  anemone:
    'Slows all enemies in range by 52% for 1 second. Pair this low-damage pulse with a coral or pod.',
  spore:
    'Spores burst after 0.35 seconds within 3.8 units of the target’s original position. Slow groups to keep them in the blast.',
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
  puffer: `Puffers take ${areaPercent} less area damage unless boosted. They swell on the first hit, then dash for 1.2 seconds.`,
  eel: 'Plant beside the route. Eels stun defenses they cross for 1.6 seconds.',
  manta: 'Mantas speed up other species within 4.5 units by 30%. Each manta costs 2 seed health.',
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
  const rows = game.preview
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
  const boost = game.preview.some(({ kind }) => kind === 'puffer' || kind === 'manta')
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
export function initHud(photos: Record<string, string>) {
  const hud = document.querySelector('#hud')!
  hud.innerHTML = `
  ${level.entries.map((_, i) => `<span class="gate-pin" aria-hidden="true" hidden>${level.entries.length > 1 ? i + 1 : ''}</span>`).join('')}
  <div id="bars"></div>
  <header>
    <div class="identity">
      <div class="brand"><img src="/shell.svg" alt="">${level.name}</div>
      <div class="stats">
      <button data-action="seed" title="Locate seed" aria-label="Locate seed">${icon('seed')}<span id="health"></span><i id="hpTrack"></i></button>
      <div title="Pearls">${pearl}<span id="pearls"></span></div></div>
    </div>
    <div class="wave">
      <div class="count"></div><div id="pips"></div><button id="incoming" data-action="scout" aria-haspopup="dialog"></button>
    </div>
    <div class="utilities">
      ${button('help', 'How to play', icon('help'))}
      ${button('sound', 'Toggle sound', icon('sound'))}
      ${button('pause', 'Pause game', icon('pause'))}
    </div>
  </header>
  <div id="chart">
    ${level.entries.length > 1 ? `<div class="gates">Gates ${level.entries.map((_, i) => button('gate-' + i, 'Locate gate ' + (i + 1), String(i + 1))).join('')}</div>` : ''}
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
  <div id="drop" hidden></div>
  <button id="back" data-action="back">Back to game</button>
  <div id="damage"></div>
  <dialog aria-labelledby="dialogTitle"></dialog>`
  const el = (s: string) => hud.querySelector<HTMLElement>(s)!
  const dialog = hud.querySelector('dialog')!
  let last = ''
  let modalKey = ''
  let hp = 10
  let tip = ''
  let timer = 0
  const drop = el('#drop')
  let pendingWarning = ''
  let warningSince = 0
  function message(text: string) {
    tip = text
    clearTimeout(timer)
    timer = window.setTimeout(() => {
      tip = ''
    }, 2700)
  }
  function placement(x: number, y: number, warning: string, invalid: boolean) {
    // Keep the range ring responsive while crossing small obstacles.
    if (pendingWarning !== warning) {
      pendingWarning = warning
      warningSince = performance.now()
      drop.hidden = true
    }
    if (!warning || performance.now() - warningSince < 220) {
      return
    }
    if (drop.hidden) {
      drop.textContent = warning
      drop.classList.toggle('error', invalid)
      drop.hidden = false
    }
    drop.style.left = Math.max(102, Math.min(innerWidth - 102, x)) + 'px'
    drop.style.top = (y < 120 ? y + 42 : y - 92) + 'px'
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
    const key = JSON.stringify([
      game.phase,
      game.wave,
      game.health,
      game.pearls,
      game.towers,
      game.towers.some((t) => t.id === selected && game.disabled(t)),
      selected,
      kind,
      speed,
      sound,
      modal,
      tip,
      info,
      game.phase === 'wave' ? game.remaining : 0,
    ])
    if (key === last) {
      return
    }
    last = key
    if (hp > game.health) {
      el('#damage').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 550 })
    }
    hp = game.health
    el('#health').textContent = hp + ' / ' + game.maxHealth
    el('#hpTrack').style.setProperty('--health', (100 * hp) / game.maxHealth + '%')
    el('#pearls').textContent = String(game.pearls)
    el('.count').innerHTML = `Wave ${String(game.wave).padStart(2, '0')} <small>/ 05</small>`
    el('#pips').innerHTML = [1, 2, 3, 4, 5]
      .map((n) => `<i class="${n <= game.wave ? 'lit' : ''}"></i>`)
      .join('')
    const incoming = el('#incoming')
    incoming.classList.toggle('compact', game.preview.length > 3)
    incoming.innerHTML =
      (game.phase === 'wave'
        ? game.remaining + ' remaining'
        : game.preview
            .map(
              (p) =>
                `<span><img alt="" src="${photos[p.kind]}">${p.count} <b>${enemyNames[p.kind]}</b></span>`,
            )
            .join('')) + `<span class="guide">${icon('info')} Counters</span>`
    incoming.setAttribute(
      'aria-label',
      'Wave counters and stats · ' +
        (game.phase === 'wave'
          ? game.remaining + ' remaining'
          : game.preview.map((p) => p.count + ' ' + enemyNames[p.kind]).join(', ')),
    )
    el('[data-action="speed"]').textContent = speed + '×'
    el('[data-action="sound"]').innerHTML = icon(sound ? 'sound' : 'mute')
    el('[data-action="sound"]').setAttribute('aria-pressed', String(sound))
    const start = el('[data-action="start"]')
    start.innerHTML = game.phase === 'wave' ? `${icon('pause')} Pause` : `${icon('play')} Start wave`
    start.classList.toggle('running', game.phase === 'wave')
    const tower = game.towers.find((t) => t.id === selected)
    el('#choices').hidden = !!tower
    el('#inspect').hidden = !tower
    for (const k of kinds) {
      const b = el('[data-action="' + k + '"]') as HTMLButtonElement
      b.setAttribute('aria-pressed', String(k === kind))
      b.disabled = game.pearls < species[k].cost
      el('[data-action="info-' + k + '"]').setAttribute('aria-expanded', String(info === k))
    }
    if (tower) {
      const cost = game.upgradeCost(tower)
      const inspect = el('#inspect')
      const state = [
        tower.id,
        tower.kind,
        tower.level,
        game.range(tower.kind, tower.level),
        game.sellValue(tower),
        game.pearls >= cost,
        tower.target,
        game.wave,
      ].join('-')
      if (inspect.dataset.state !== state) {
        inspect.dataset.state = state
        const targets =
          tower.kind === 'anemone'
            ? '<span class="slow">All in range · 52% slow</span>'
            : `<div class="targets">${['first', 'strong', 'last'].map((t, i) => `<button aria-pressed="${tower.target === t}" data-action="target-${t}" title="${['Nearest to seed', 'Most health', 'Nearest to gate'][i]}">${['First', 'Strong', 'Last'][i]}</button>`).join('')}</div>`
        inspect.innerHTML = `<div class="summary"><b>${species[tower.kind].name} <small>Lv ${tower.level}</small></b>
        <div class="condition"><span></span><em></em></div>${targets}</div>${metrics(game, tower.kind, tower.level)}
        <div class="actions"><button data-action="upgrade" ${tower.level === 3 || game.pearls < cost ? 'disabled' : ''}>${tower.level === 3 ? 'Max level' : 'Upgrade ' + pearl + cost}</button>
        <button data-action="sell">Sell ${pearl}${game.sellValue(tower)}</button></div>
        ${button('cancel', 'Close', icon('cross'))}`
      }
      el('.condition span').textContent = `${tower.hp} / ${tower.maxHp} HP`
      el('.condition em').textContent = game.disabled(tower)
        ? ' · Stunned'
        : onRoute(tower)
          ? ' · On route'
          : ''
    }
    el('#intel').hidden = !info
    if (info) {
      el('#intel').innerHTML =
        `<b>${species[info].name}</b>${button('cancel', 'Close details', icon('cross'))}<p>${details[info]}</p>${towerMatchups(info, photos)}${metrics(game, info, 1)}`
    }
    el('#tip').textContent = info ? '' : tip
    const explore = modal === 'explore'
    hud.classList.toggle('exploring', explore)
    const view =
      explore || modal === 'menu'
        ? ''
        : modal || (['lost', 'won', 'reward'].includes(game.phase) ? game.phase : '')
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
      body = `<p>Protect the seed for five waves. ${level.description} Each enemy that reaches the seed costs health.</p>
      <p>Open Counters under the wave number to see which defense works best against each swimmer. An orange planting ring marks the route. Each swimmer crossing a defense damages it once. Defenses that survive recover between waves.</p>
      <p>Drag a card onto open seabed, or select a defense and click to plant it. Orange dots mark the stretch of the route it can reach. The info button shows attack stats. Select a planted defense to change its target, upgrade it or sell it. Use pearls from defeated enemies to plant or upgrade. Selling refunds the full cost between waves and 70% during combat.</p>
      <p>Drag or use WASD to pan, right-drag to orbit, and scroll or pinch to zoom. Click the minimap to travel or press M for an overview. Use 1–3 to pick a defense, Space to start or pause, and Esc to cancel.</p>
      <button class="primary" data-action="resume">Got it</button>`
    } else if (view === 'pause') {
      body =
        '<button class="primary" data-action="resume">' +
        icon('play') +
        ' Resume</button><button data-action="explore">Explore reef</button><button data-action="restart">Restart run</button>'
    } else {
      body = `<p>${view === 'won' ? 'Your seed survived all five waves with ' + hp + ' health.' : 'The invaders broke through on wave ' + game.wave + '. Try pairing a slowing anemone with a damage dealer near a bend.'}</p><button class="primary" data-action="restart">Play again</button>${view === 'won' ? '<button data-action="explore">Explore reef</button>' : ''}`
      const next = levels[levels.indexOf(level) + 1]
      if (view === 'won' && next) {
        body += `<button data-action="next">Next level · ${next.name}</button>`
      }
    }
    if (view !== 'help' && view !== 'scout') {
      body += '<button data-action="menu">Main menu</button>'
    }
    dialog.innerHTML = `<img src="/shell.svg" width="46" alt=""><div class="eyebrow">Wave ${game.wave} ${view === 'reward' ? 'cleared · +20 pearls' : 'of 5'}</div><h1 id="dialogTitle">${title[view]}</h1>${body}`
    dialog.showModal()
  }
  return { draw, message, placement, dialog }
}
