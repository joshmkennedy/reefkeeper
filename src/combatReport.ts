import { showFeedback } from './feedbackPanel.ts'
import { escapeButton, showEscapes } from './escapePanel.ts'
import { combatCsv, effectNames, outcomes, summarizeCombat, type PlantSummary, type SpeciesSummary, type Totals, type WaveReport } from './combatStats.ts'
import type { Expedition } from './expedition.ts'
import { expeditionRoute, type ReefId } from './expeditionTypes.ts'
import { battleMap, chartImage } from './layout.ts'
import { mutationInfo, type MutationId } from './mutations.ts'
import { species, type Species } from './species.ts'
import { formatDamage, icon, menuIcon } from './ui.ts'
import './combatReport.css'

const colors: Record<Species, string> = {
  drum: '#62f6d0', urchin: '#8eafff',
  coral: '#ff955d', anemone: '#fb90eb', spore: '#c0ee5b',
  sponge: '#ffd366', maw: '#ff766e', veil: '#ce92ff',
  reed: '#79e0ff', clam: '#61efc6', orchid: '#ff93b8',
}

const explanations: Record<Species, string> = {
  drum: 'Fast hits count shots after the third hit in a streak. Top speed counts shots after the sixth.',
  urchin: 'Far hits land in the blue band. Every third far hit is critical. Close hits preserve the charge.',
  coral: 'Jumps hit additional swimmers. Every third strike on the same primary target is charged.',
  anemone: 'Slows count swimmers hit. Refreshes count those already slowed when the pulse landed.',
  spore: 'Blast hits count swimmers caught. A miss is a blast that landed on empty water.',
  sponge: 'Marks set includes reapplications. Boosted hits count direct strikes that used a mark.',
  maw: 'Survivors are held. A killing bite halves the wait for the next bite.',
  veil: 'Doses count applications. Refreshes are doses that renewed existing poison.',
  reed: 'Crest hits count swimmers struck. A full crest pierced all five.',
  clam: 'Pins stop survivors. Feedings are nearby kills that sped regrowth or empowered a volley.',
  orchid: 'Pulls count swimmers moved. Pairs count casts that pulled two survivors together.',
}

// Count what the mutation changed, including cases that do not deal damage.
const mutationNotes: Record<MutationId, string> = {
  overcharge: 'Charged strikes that started a burst of speed.',
  feverTide: 'Healthy swimmers infected by a neighbor.',
  burningSpore: 'Blasts that left a burning patch.',
  sunrise: 'First hits on mature marks.',
  afterglow: 'Transferred marks spent before expiry.',
  sharedFeast: 'Assists that shortened recovery.',
  ambush: 'Bites that needed the extra reach.',
  brittleShell: 'Fragments that hit a trailing swimmer.',
  riptide: 'Nonlethal bites that recovered sooner.',
  counterpoint: 'Extra taps that struck another swimmer.',
  downbeat: 'Restarts that skipped two beats.',
  shellRhythm: 'Pins that accelerated a Drum.',
  patientAim: 'Shots that spent a stored bonus.',
  fracture: 'Fissures consumed by follow-up hits.',
  refraction: 'Additional charges granted.',
  tidePool: 'Swimmers slowed by leftover pools.',
  breakingWave: 'Dashing puffers intercepted.',
  driftingSeed: 'Moving shots that tracked a swimmer.',
  seedBank: 'Lingering seeds that hit new prey.',
  amberPearl: 'Marked pins that shortened regrowth.',
  splitShell: 'Two-route pins that sped regrowth.',
  sparePearl: 'Stored cuttings that hit a second swimmer.',
  longStem: 'Solo pulls that reached farther.',
  crossPollination: 'Follow-up hits on paired swimmers.',
  reefPerfume: 'Pairs that shared a dose.',
  longDrift: 'Reduced ticks delivered past three seconds.',
  deepSaturation: 'Ticks from renewed doses.',
  afterbeat: 'Extra ticks that landed before a refresh or death.',
  pearlGuide: 'Crests that hit beyond their original reach.',
  undertow: 'New swimmers hit on the return.',
  needlepoint: 'Distant hits that gained extra damage.',
  wideWake: 'Swimmers outside the normal crest width.',
  overdrive: 'Consecutive top-speed shots that earned bonus damage.',
  splinter: 'Critical shards that struck a second swimmer.',
  echoBeat: 'Hits that kept the rhythm after a gap that would normally break it.',
  prismStrike: 'Critical hits that dealt 2.5× damage instead of 2×.',
  mirrorFan: 'Doses delivered by the rear fan. The forward fan can hit even when this count is zero.',
  giantBite: 'Bites that dealt bonus damage to a large swimmer.',
  twinSuns: 'Second hits that used the remaining charge on a Sunwell mark.',
  risingCrest: 'Swimmers struck after the first hit of each crest.',
  pearlFeast: 'Hits that landed with double damage. One volley can land two.',
  soloBloom: 'Single-target strikes that gained the solo damage bonus.',
  deepHold: 'Large swimmers that received the longer slow.',
  conductiveTide: 'Charged strikes that gained damage against a slowed swimmer.',
  stormRelay: 'Hits by the receiving Coral that spent a spark before it expired.',
  forkedDischarge: 'Charged chains that reached a fifth swimmer.',
  longArc: 'Jumps that crossed a gap beyond the normal jump range.',
  patientHunter: 'Charged strikes that dealt double base damage to the primary target.',
  stowaway: 'Buds that burst after a direct Coral hit.',
  pressureBloom: 'Blast hits that gained damage against slowed swimmers.',
  giantBloom: 'Shots aimed at large swimmers that gained the larger blast radius.',
}

const damage = (amount: number) => formatDamage(amount).replace('<', '&lt;')

function metrics(kind: Species, row: Totals, total: number) {
  const share = total ? 100 * row.damage / total : 0
  const { key, label } = outcomes[kind]
  const note = row.discharges === undefined ? explanations[kind]
    : `Living Battery supplied ${row.discharges} of ${row.charges} charged strikes. The rest came from repeated hits on the same swimmer.`
  const mutations = Object.entries(row.triggers).map(([id, hits]) => {
    const mutation = mutationInfo(id)!
    return `<span data-note="${mutationNotes[id as MutationId]}" title="${mutationNotes[id as MutationId]}">${mutation.name} <b>${hits}</b></span>`
  })

  return `<span class="dealt" data-note="${damage(share)}% of all damage in this view. Damage excludes overkill.">
      <span>${damage(row.damage)} <small>${damage(share)}%</small></span>
      <i aria-hidden="true" style="--share:${share}%"></i></span>
    <span data-note="Kills go to the finishing attack, including lingering damage.">${row.kills}</span>
    <span data-note="Each activation counts once, even if it fires several shots or hits a whole school.">${row.attacks}</span>
    <span class="effects" data-note="${note}"><span>${effectNames[kind]} <b>${row.effects}</b></span>
      ${row[key] !== undefined ? `<span>${label} <b>${row[key]}</b></span>` : ''}
    </span>
    <span class="procs">${mutations.join('') || '—'}</span>`
}

// The chart image has a two-unit border, just like the pause chart.
function placement(plant: PlantSummary, live: boolean) {
  const map = battleMap(plant.reef, plant.chartVersion ?? (plant.previous ? 1 : plant.forked ? 3 : 2))
  const left = 50 + 50 * plant.x / (map.bounds.x + 2)
  const top = 50 + 50 * plant.z / (map.bounds.z + 2)
  const label = `${species[plant.kind].name} ${plant.number}`
  const pin = `<span class="site" style="background-image:url('${chartImage(map)}')">
      <i style="left:${left}%;top:${top}%"></i></span>`
  const status = plant.retired === 'lost' ? ' · Lost' : plant.retired === 'sold' ? ' · Sold' : ''
  const line = `<span><b>#${plant.number} · Lv ${plant.level}${status}</b>
    <small>${map.name}</small></span>`
  if (live) {
    return `<button data-find="${plant.id}" title="Find ${label} on the reef" aria-label="Find ${label} on ${map.name}">
      ${pin}${line}${icon('reset')}</button>`
  }
  return `<span class="archived">${pin}${line}</span>`
}

function groupRow(group: SpeciesSummary, total: number, photos: Record<string, string>, current: ReefId,
                  focus: number, live: ReadonlySet<number>, expanded: boolean) {
  const { kind, plants } = group
  const name = species[kind].name
  const entries = plants.map(plant => {
    const here = plant.reef === current
    const selected = here && plant.id === focus
    return `<div class="report-row plant${selected ? ' focused' : ''}">
        ${placement(plant, here && live.has(plant.id))}
        ${metrics(kind, plant, total)}
      </div>`
  }).join('')
  return `<details style="--tint:${colors[kind]}" data-species="${kind}" ${expanded ? 'open' : ''}>
    <summary class="report-row">
      <span class="family"><i aria-hidden="true"></i>${photos[kind] ? `<img alt="" src="${photos[kind]}">` : ''}
        <span><b>${name}</b><small>${plants.length} ${plants.length === 1 ? 'turret' : 'turrets'}</small></span>
      </span>
      ${metrics(kind, group, total)}
    </summary>
    ${entries}
  </details>`
}

export function createCombatReport(photos: Record<string, string>, allowExport: boolean) {
  const dialog = document.createElement('dialog')
  dialog.id = 'combat-report'
  dialog.setAttribute('aria-labelledby', 'report-title')
  document.body.append(dialog)
  let done: ((turret?: number) => void) | undefined

  // A native close event can land after the next shortcut has already
  // reopened the report. Finish this view before allowing the next one.
  function dismiss(turret?: number) {
    dialog.close()
    dialog.onclick = null
    dialog.replaceChildren()
    done?.(turret)
    done = undefined
  }

  dialog.addEventListener('cancel', event => {
    event.preventDefault()
    dismiss()
  })
  function explain(target: EventTarget | null) {
    const footer = dialog.querySelector<HTMLElement>('[data-default]')
    if (footer) {
      const item = target instanceof Element ? target.closest<HTMLElement>('[data-note]') : null
      const text = item?.dataset.note ?? footer.dataset.default!
      if (footer.textContent !== text) {
        footer.textContent = text
      }
    }
  }
  dialog.addEventListener('pointerover', event => explain(event.target))
  dialog.addEventListener('pointerleave', () => explain(null))
  dialog.addEventListener('keydown', event => {
    event.stopPropagation()
    if (!event.repeat && event.key.toLowerCase() === 't' && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault()
      dismiss()
    }
  })

  // Archived waves use the same counters and filters without a running game.
  function display(waves: WaveReport[], seed: number, current: ReefId, battle?: {
    selected: number
    focused?: Species
    live: ReadonlySet<number>
    finished: boolean
    run: Expedition
  }) {
    const visited = expeditionRoute.filter(id => id === current || waves.some(w => w.reef === id))
    const { selected = -1, live = new Set<number>(), focused, finished = true } = battle ?? {}
    const currentStarted = waves.some(w => w.reef === current)
    let reef: ReefId | undefined = (finished || !currentStarted) && visited.length > 1 ? undefined : current
    let wave: number | undefined
    const expanded = new Set<Species>()
    if (focused) {
      expanded.add(focused)
    }
    function draw() {
      const { totals, species: groups, partial } = summarizeCombat(waves, reef, wave)
      const rounds = waves.filter(w => w.reef === reef)
      const reefs = visited.map(id =>
        `<button data-reef="${id}" aria-pressed="${reef === id}">${battleMap(id).name}</button>`).join('')
      const scopes = visited.length === 1
        ? `<b>${battleMap(current).name}</b>`
        : `<div role="group" aria-label="Reef"><button data-reef="all" aria-pressed="${!reef}">Expedition</button>${reefs}</div>`
      const picker = rounds.length > 1
        ? `<div role="group" aria-label="Wave">
          <button data-wave="0" aria-pressed="${!wave}">All waves</button>
          ${rounds.map(w => `<button data-wave="${w.wave}" aria-label="Wave ${w.wave}" aria-pressed="${wave === w.wave}">${w.wave}</button>`).join('')}
          </div>` : rounds.length ? `<b>Wave ${rounds[0].wave}</b>` : ''
      const rows = groups.map(group =>
        groupRow(group, totals.damage, photos, current, selected, live, expanded.has(group.kind))).join('')
      const note = groups.some(group => group.kind === 'sponge') ? ' Sunwell earns the extra damage from its marks.' : ''
      const context = battle ? '' : 'Recorded waves only. '
      const help = partial ? 'Partial report · Some counters started on resume.' : context + 'Damage excludes overkill.' + note
      dialog.innerHTML = `<div class="report-header">
          <div class="report-title"><img src="/shell.svg" alt=""><h2 id="report-title">Turret report</h2></div>
          <div class="report-totals" aria-live="polite">
            <span><b>${damage(totals.damage)}</b>Damage</span>
            <span><b>${totals.kills}</b>Kills</span>
            <span><b>${totals.attacks}</b>Attacks</span>
          </div>
        </div>
        <div class="report-scopes">${scopes}${picker}</div>
        ${escapeButton(battle?.run.game.lastDamage, 'data-report')}
        <div class="report-list">${rows ? `
          <div class="report-row report-head">
            <span>Species</span><span>Damage</span><span>Kills</span><span>Attacks</span>
            <span>Effects</span><span>Mutation triggers</span>
          </div>
          ${rows}` : '<p>Start a wave to see how your turrets perform.</p>'}
        </div>
        <footer><span data-default="${rows ? help : ''}">${rows ? help : ''}</span>
          ${battle ? '<button data-feedback aria-haspopup="dialog">Feedback</button>' : ''}
          ${allowExport && rows ? `<button data-export title="Download one row per turret per wave">${icon('download')} Save CSV</button>` : ''}
          <button data-close autofocus>${menuIcon('back')} Back</button></footer>`
    }

    draw()
    dialog.showModal()
    const selectedRow = dialog.querySelector('.focused')
    selectedRow?.scrollIntoView({ block: 'nearest' })
    dialog.onclick = event => {
      const summary = event.target instanceof Element && event.target.closest('summary')
      if (summary) {
        requestAnimationFrame(() => {
          const family = summary.closest('details')
          if (family?.open && family.isConnected) {
            family.querySelector('.plant')?.scrollIntoView({ block: 'nearest' })
          }
        })
        return
      }
      const button = event.target instanceof Element && event.target.closest('button')
      if (!button) {
        return
      }
      if (button.hasAttribute('data-feedback') && battle) {
        showFeedback(battle.run)
        return
      }
      if (button.dataset.report === 'escapes' && battle?.run.game.lastDamage) {
        showEscapes(battle.run.game.lastDamage)
        return
      }
      if (button.hasAttribute('data-export')) {
        const csv = new Blob([combatCsv(waves, reef, wave)], { type: 'text/csv;charset=utf-8' })
        const link = document.createElement('a')
        link.href = URL.createObjectURL(csv)
        link.download = `reefkeeper-${seed}-${reef ?? 'expedition'}${wave ? '-wave-' + wave : ''}.csv`
        link.click()
        setTimeout(() => URL.revokeObjectURL(link.href), 1000)
        return
      }
      if (button.hasAttribute('data-close') || button.dataset.find) {
        dismiss(button.dataset.find ? Number(button.dataset.find) : undefined)
        return
      }

      expanded.clear()
      for (const row of dialog.querySelectorAll<HTMLDetailsElement>('details[open]')) {
        expanded.add(row.dataset.species as Species)
      }
      const scope = button.dataset.reef
      if (scope) {
        reef = visited.find(id => id === scope)
        wave = undefined
      } else {
        wave = Number(button.dataset.wave) || undefined
      }
      draw()
      const next = scope ? `[data-reef="${scope}"]` : `[data-wave="${wave ?? 0}"]`
      dialog.querySelector<HTMLButtonElement>(next)?.focus({ preventScroll: true })
    }
    return new Promise<number | undefined>(resolve => { done = resolve })
  }

  function show(expedition: Expedition, selected: number, canLocate: boolean) {
    const { game, seed } = expedition
    return display(game.report?.waves ?? [], seed, expedition.route[expedition.index], {
      selected,
      focused: game.turrets.find(t => t.id === selected)?.kind,
      live: new Set(canLocate ? game.turrets.map(t => t.id) : []),
      finished: !!expedition.result, run: expedition,
    })
  }

  function review(waves: WaveReport[], seed: number) {
    const last = waves.at(-1)
    if (last) {
      return display(waves, seed, last.reef)
    }
  }

  return { dialog, dismiss, show, review }
}
