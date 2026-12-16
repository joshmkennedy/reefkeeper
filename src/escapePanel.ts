import { enemyForm } from './enemies/progression.ts'
import { groupEscapes, type DamageWave, type Escape } from './escapes.ts'
import { battleMap, chartImage } from './layout.ts'
import { formatDamage, menuIcon } from './ui.ts'
import { routeLabel } from './waveGuide.ts'
import './runDetails.css'

function loss(events: Escape[]) {
  return events.reduce((sum, e) => sum + e.lost, 0)
}

function swimmer(event: Escape, wave: DamageWave) {
  const map = battleMap(wave.reef, wave.chart)
  return (event.variant === 'large' ? 'Large ' : '') + enemyForm(event.kind, map, event.stage).name
}

export function escapeSummary(wave: DamageWave) {
  const map = battleMap(wave.reef, wave.chart)
  const last = wave.escapes.at(-1)!
  const others = wave.escapes.length - 1
  return `${routeLabel(map, last.route)} · ${swimmer(last, wave)}${others ? ' + ' + others + ' more' : ''} · −${loss(wave.escapes)} seed health`
}

export function escapeButton(wave: DamageWave | undefined, action = 'data-action') {
  if (!wave) {
    return ''
  }
  return `<button class="escape-link" ${action}="escapes" aria-haspopup="dialog">
    <span>${battleMap(wave.reef, wave.chart).name} · Wave ${wave.wave} · Escapes${wave.partial ? ' since resume' : ''}</span> ${escapeSummary(wave)} <i aria-hidden="true">›</i></button>`
}

export function showEscapes(wave: DamageWave) {
  const map = battleMap(wave.reef, wave.chart)
  const groups = groupEscapes(wave)
  const routes = [...new Set(groups.map(([first]) => first.route))]
  const x = map.bounds.x + 2
  const z = map.bounds.z + 2
  const paths = routes.map(route => {
    const points = map.routes[route].filter((_, i, all) => i % 5 === 0 || i === all.length - 1)
    return `<polyline data-path="${route}" points="${points.map(p => p.x + ',' + p.z).join(' ')}"/>`
  })
  const rows = groups.map(group => {
    const hp = group.map(e => formatDamage(e.hp).replace('<', '&lt;')).join(', ')
    const excess = group.reduce((n, e) => n + e.harm - e.lost, 0)
    return `<section data-lane="${group[0].route}">
      <strong>${swimmer(group[0], wave)} × ${group.length}</strong>
      <b>−${loss(group)} seed health</b><small>HP at escape · ${hp}${excess ? ' · ' + excess + ' excess damage' : ''}</small>
    </section>`
  })
  const dialog = document.createElement('dialog')
  dialog.className = 'run-details'
  dialog.setAttribute('aria-labelledby', 'escape-heading')
  dialog.innerHTML = `<div>${map.name} · Wave ${wave.wave}${wave.partial ? ' · Since resume' : ''}</div>
    <h2 id="escape-heading">Seed health lost · ${loss(wave.escapes)}</h2>
    <div class="escape-routes">${routes.map(i => `<button data-route="${i}">${routeLabel(map, i)}</button>`).join('')}</div>
    <div class="escape-log">
      <svg viewBox="${-x} ${-z} ${2 * x} ${2 * z}" role="img">
        <image x="${-x}" y="${-z}" width="${2 * x}" height="${2 * z}" href="${chartImage(map)}" preserveAspectRatio="none"/>
        ${paths.join('')}<circle cx="${map.seed.x}" cy="${map.seed.z}" r="1.2" fill="#fff4cb"/>
      </svg>
      <div aria-live="polite">${rows.join('')}</div>
    </div>
    <button autofocus data-close>${menuIcon('back')} Back</button>`
  function locate(route: number) {
    dialog.querySelector('svg')!.setAttribute('aria-label', routeLabel(map, route) + ' to the seed')
    for (const item of dialog.querySelectorAll<HTMLElement>('[data-lane], [data-path]')) {
      item.toggleAttribute('hidden', Number(item.dataset.lane ?? item.dataset.path) !== route)
    }
    for (const button of dialog.querySelectorAll<HTMLButtonElement>('[data-route]')) {
      button.setAttribute('aria-pressed', String(Number(button.dataset.route) === route))
    }
  }

  for (const button of dialog.querySelectorAll<HTMLButtonElement>('[data-route]')) {
    button.onclick = () => locate(Number(button.dataset.route))
  }
  locate(wave.escapes.at(-1)!.route)
  dialog.onkeydown = event => event.stopPropagation()
  dialog.querySelector('button[data-close]')!.addEventListener('click', () => dialog.close())
  dialog.onclose = () => dialog.remove()
  document.body.append(dialog)
  dialog.showModal()
}
