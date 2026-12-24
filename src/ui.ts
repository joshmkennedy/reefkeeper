import { currentCombatVersion, preparationRefundPercent, type CombatVersion, type ShopCurrency } from './expeditionTypes.ts'
import { repeatUpgradeFee, rosterLimit, species, type Species } from './species.ts'
import { mutationInfo, mutationSavings } from './mutations.ts'
import { crossingDuration, crossingSlow } from './rooted.ts'
import { relicArt } from './relics.ts'
import { waveCountFor } from './encounters.ts'
import type { Reef } from './layout.ts'

const damageFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 })
export function formatDamage(amount: number) {
  return amount > 0 && amount < 0.05 ? '<0.1' : damageFormat.format(amount)
}

export const enemyNames = {
  dart: 'Darts',
  crab: 'Crabs',
  jelly: 'Jellies',
  puffer: 'Puffers',
  eel: 'Eels',
  manta: 'Mantas',
}

const icons = {
  crab: '<g stroke-width="1.7"><path d="M6 14a6 4.5 0 1 0 12 0 6 4.5 0 1 0-12 0ZM6 13 3 10m15 3 3-3M6 15l-3 1-1 2m6-1-2 2v2m12-6 3 1 1 2m-6-1 2 2v2"/><path d="M2 4q-3 6 3 6 4-1 2-6L5 7Zm20 0q3 6-3 6-4-1-2-6l2 3Z" fill="currentColor" stroke="none"/><path d="M10 13h.1m3.8 0h.1" stroke-width="2.3"/></g>',
  current: '<path d="M2 14q5 3 8-3t11-4q-5 0-4 4t5 3M2 18q3 3 7 0 3 3 6 0 4 3 7 0"/>',
  flower: '<path d="M12 18Q4 10 12 2q8 8 0 16Zm0 2Q3 19 2 8q8 2 10 12Zm0 0q9-1 10-12-8 2-10 12Z"/>',
  shop: '<path d="M3 13Q0 7 5 7Q5 3 9 4Q12 0 15 4Q19 3 19 7Q24 7 21 13M5 7l2 3m2-6 1 3m5-3-1 3m5 0-2 3"/><circle cx="12" cy="13" r="3.5"/><path d="M2 15Q12 19 22 15Q12 27 2 15Z"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="3"/>',
  report: '<path d="M3 20h18M5 16V9m7 7V4m7 12v-5" stroke-width="2.6"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
  play: '<path d="M6 4v16L20 12z" fill="currentColor"/>',
  sound: '<path d="M3 9v6h4l5 5V4L7 9zM16 8q4 4 0 8M19 5q7 7 0 14"/>',
  mute: '<path d="M3 9v6h4l5 5V4L7 9zM16 9l6 6m-6 0 6-6"/>',
  surge: '<path fill="currentColor" d="M2 4l10 8L2 20l4-8zm10 0 10 8-10 8 4-8z"/>',
  reset: '<circle cx="12" cy="12" r="7"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4m-10-2 2 2-2 2-2-2z"/>',
  seed: '<path d="M12 2Q1 14 6 19q6 6 12 0Q23 14 12 2Z"/><path d="M12 21v-9m0 6 4-4m-4 3-3-3"/>',
  help: '<path d="M6 8c0-8 13-8 13 0 0 4-7 4-7 8" stroke-width="3"/><path fill="currentColor" d="m12 18 2 2-2 2-2-2z"/>',
  damage: '<path d="M15 2 4 14h7l-2 8 11-13h-7Z"/>',
  interval: '<path d="M5 3h14M5 21h14M7 4c0 7 10 10 10 16M17 4c0 7-10 10-10 16"/><path fill="currentColor" d="m9 19 3-3 3 3ZM9 7h6l-3 3Z"/>',
  range: '<circle cx="12" cy="12" r="10" stroke-dasharray="4 3"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/>',
  view: '<path d="M1 12Q12 -3 23 12Q12 27 1 12Z"/><circle cx="12" cy="12" r="4"/>',
  chart: '<circle cx="12" cy="12" r="9"/><path fill="currentColor" d="m18 6-4 8-8 4 4-8Z"/><path d="M2 12h3m14 0h3M12 2v3m0 14v3"/>' ,
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.2" stroke-width="2.3"/>',
  fit: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6M12 8l4 4-4 4-4-4Z"/>',
  homeView: '<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/><circle cx="12" cy="12" r="2" fill="currentColor"/>',
  in: '<path d="M5 12h14m-7-7v14"/>',
  out: '<path d="M5 12h14"/>',
  cross: '<path d="M6 6l12 12M18 6 6 18"/>',
}

const menuIcons = {
  play: '<path d="M5 3 20 12 5 21Z" fill="currentColor" stroke="none"/>',
  guide: '<path d="M12 6Q6 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14"/><path d="M5 9q2-1 4 1m-4 3q2-1 4 1m6-4 2-2 2 2-2 4z"/>',
  settings: '<path d="m12 1 2 3 4-1 1 4 3 2-2 3 2 3-3 2-1 4-4-1-2 3-2-3-4 1-1-4-3-2 2-3-2-3 3-2 1-4 4 1Z"/><path fill="currentColor" d="m12 7 3 5-3 5-3-5z"/>',
  restart: '<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',
  back: '<path d="M20 12H4m7-7-7 7 7 7"/>',
}

function svg(path: string, width: number) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`
}

export function icon(name: keyof typeof icons) {
  return svg(icons[name], 2)
}

export function menuIcon(name: keyof typeof menuIcons) {
  return svg(menuIcons[name], 1.95)
}

const art: Record<string, Parameters<typeof relicArt>[0]> = {
  burningSpore: 'burningSpore', feverTide: 'feverTide', overcharge: 'overcharge',
  sunrise: 'twinSuns',
  afterglow: 'prismStrike',
  sharedFeast: 'giantBite',
  ambush: 'patientHunter',
  brittleShell: 'splinter',
  riptide: 'haste',
  counterpoint: 'echoBeat',
  downbeat: 'haste',
  shellRhythm: 'pearlFeast',
  patientAim: 'patientHunter',
  fracture: 'splinter',
  refraction: 'twinSuns',
  tidePool: 'whirlpool',
  breakingWave: 'risingCrest',
  driftingSeed: 'harvest',
  seedBank: 'bloom',
  amberPearl: 'pearlFeast',
  splitShell: 'fork',
  sparePearl: 'harvest',
  longStem: 'soloBloom',
  crossPollination: 'bloom',
  reefPerfume: 'mirrorFan',
  longDrift: 'haste',
  deepSaturation: 'mirrorFan',
  afterbeat: 'echoBeat',
  pearlGuide: 'pearlFeast',
  undertow: 'whirlpool',
  needlepoint: 'prismStrike',
  wideWake: 'risingCrest',
  overdrive: 'overdrive', splinter: 'splinter',
  echoBeat: 'echoBeat', prismStrike: 'prismStrike',
  patientHunter: 'patientHunter', forkedDischarge: 'fork', longArc: 'reach', stormRelay: 'relay',
  deepHold: 'haste', conductiveTide: 'haste', giantBloom: 'bloom', pressureBloom: 'restore',
  stowaway: 'harvest', power: 'power', reach: 'reach', haste: 'haste', borrowedTide: 'restore',
  twinSuns: 'twinSuns', giantBite: 'giantBite', risingCrest: 'risingCrest',
  pearlFeast: 'pearlFeast', soloBloom: 'soloBloom', mirrorFan: 'mirrorFan',
}

export function mutationPortraits(id: string, photos: Record<string, string>) {
  const mutation = mutationInfo(id)
  if (!mutation?.kind) {
    return ''
  }

  // The owning species isn't always first in the prerequisite list.
  const kinds = [mutation.kind, ...mutation.requires.filter(kind => kind !== mutation.kind)]
  const portraits = kinds.map(kind =>
    `<img src="${photos[kind]}" alt="${species[kind].name}" title="${species[kind].name}" draggable="false">`
  ).join('')
  return `<span class="mutation-portraits">${portraits}</span>`
}

export function offerArt(id: string, prefix: string, photos?: Record<string, string>) {
  const emblem = relicArt(art[id] ?? 'harvest', prefix, true)
  const portraits = photos && mutationPortraits(id, photos)
  return portraits ? `<span class="mutation-art">${emblem}${portraits}</span>` : emblem
}

type GuideOptions = {
  version?: CombatVersion
  map?: Reef
  crossingDrag?: boolean
  shopCurrency?: ShopCurrency
  roster?: readonly Species[]
}

export function howToPlay(photos: Record<string, string>, options: GuideOptions = {}) {
  const { map, roster, version = currentCombatVersion, crossingDrag = true, shopCurrency = 'shells' } = options
  const opener = roster?.[0]
  const plantKeys = roster?.length === 1 ? '1' : '1–' + (roster?.length || rosterLimit)
  const route = map?.description ?? 'Swimmers enter through the blue gates.'
  const voyage = version >= 3 ? '5 reefs with ' + waveCountFor('temple', version) + ' waves each' : '3 reefs in 8 waves'
  const touch = matchMedia('(pointer: coarse)').matches
  const select = touch ? 'tap' : 'click'
  const crossing = crossingDrag
    ? `Orange bases take damage and slow swimmers by ${Math.round(crossingSlow * 100)}% for ${crossingDuration}s.`
    : 'Each swimmer that crosses your turret damages it.'
  const routeArt = (body: string) => `<svg viewBox="0 0 120 76" aria-hidden="true">
    <path d="M1 56C40 56 50 5 119 25" stroke="#65cabb" stroke-opacity=".27" stroke-width="11" fill="none"/>
    <path d="M1 56C40 56 50 5 119 25" stroke="#a3f5ef" stroke-dasharray="4 4" fill="none"/>
    ${body}
  </svg>`
  const chapters = [
    {
      picture: routeArt(`<image href="${photos.dart}" x="5" y="23" width="51" height="51"/>`),
      title: 'Guard the seed',
      text: `${route} Reclaim ${voyage}. Escapes drain shared seed health. At zero, the expedition ends.`,
    },
    {
      picture: routeArt(`<ellipse cx="63" cy="45" rx="45" ry="27" fill="#36c4aa33" stroke="#ffdc83"/><path d="M21 52Q49 33 89 22" fill="none" stroke="#ff9139" stroke-dasharray="1 6" stroke-linecap="round" stroke-width="4"/><image href="${photos[opener ?? 'coral']}" x="37" y="9" width="53" height="53"/>`),
      title: 'Plant a turret',
      text: `Drag ${opener ? species[opener].name : 'a turret'} onto the seabed or select it and ${select} to plant. Dots show reach. ${crossing}`,
    },
    {
      picture: routeArt(`<image href="${photos.jelly}" x="3" y="20" width="50" height="50"/><image href="${photos.spore}" x="67" width="52" height="52"/><path d="M77 25Q53-5 35 32" fill="none" stroke="#c5f279" stroke-width="3" stroke-dasharray="3 4"/>`),
      title: 'Choose an evolution',
      text: `Choose one opener for the expedition. Between reefs, take a free recruit or mutation. Your roster holds ${rosterLimit} species. Planting costs pearls.`,
    },
    {
      picture: `<svg viewBox="0 0 120 76" aria-hidden="true">
        <path d="M11 9h40l-8 32H19Z" stroke="#ffedb8" fill="#ffdf7140" stroke-width="1.4"/>
        <path d="M41 30Q61 19 88 46" stroke="#ffe7ad" stroke-dasharray="3 3" stroke-width="1.5" fill="none"/>
        <circle cx="94" cy="50" r="8" fill="none" stroke="#ffdd87"/>
        <path d="m90 47 4 17 3-5 8-1Z" fill="#fffcd4" stroke="#164450"/>
      </svg>`,
      title: 'Explore the reef',
      text: `Drag to pan, ${touch ? 'pinch' : 'scroll'} to zoom. ${touch ? 'Tap' : 'Click'} the map to travel, seed health to find the shrine or the crab for counters.`,
    },
  ]
  const stops = version >= 3 ? 'Temple, Ember and Mirror' : 'Temple and Kelp'
  const shopping = shopCurrency === 'shells'
    ? `<b>Shells</b> Reclaim reefs to earn shells. Shops open after ${stops}. Unspent shells carry over. A recruit’s mutations may appear in later offers.`
    : '<b>Shop</b> Spend pearls before entering the next reef. Set some aside for planting.'
  const blessings = version === 2
    ? 'Choose between waves. On Ember, choose before the first wave and after the second.'
    : version >= 6 ? 'Choose one of three random blessings after waves 1, 3, 5, 7 and 9.' : 'Choose one after each wave except the last.'
  const refund = preparationRefundPercent(version)
  const finalWave = version >= 17 ? ' Sales close when the final wave starts.' : ''
  const savings = version >= 20
    ? ` A species’ first mutation cuts each upgrade by ${mutationSavings} pearls for the expedition. A shared mutation counts for both species.`
    : ''
  const fieldNotes = `<p class="notes"><b>Pearls</b> Defeat swimmers and clear waves to earn pearls. Select a turret to upgrade, change targets or sell. Sales refund ${refund}% before a wave and 70% during combat. ${refund < 100 ? 'Moving costs at least 1 pearl.' : ''}${finalWave}</p>
    ${shopCurrency === 'shells' ? `<p class="notes"><b>Upgrades</b>${savings} Once two turrets of the same species reach a level, each additional one costs ${repeatUpgradeFee} extra pearls to reach it. Level 2 and level 3 count separately.</p>` : ''}
    <p class="notes"><b>Blessings</b> ${blessings} Combat bonuses last until the reef ends.</p>
    <p class="notes"><b>Between waves</b> Surviving turrets heal. Restore lost turrets for half their cost, including upgrades, before the next wave.</p>
    <p class="notes"><b>Between reefs</b> Your roster, mutations and pearls carry over. Buy new turrets and upgrades on each reef.</p>
    <p class="notes">${shopping}</p>
    <p class="notes"><b>Lineage</b> Earn Essence when you discover, acquire or win with a species or mutation. Spend it on permanent Catalysts between expeditions.</p>`
  return `<div class="manual" tabindex="0" aria-label="How to play">
    ${chapters.map(({ picture, title, text }) => `<section>
      <div class="seal">${picture}</div><div><h3>${title}</h3><p>${text}</p></div>
    </section>`).join('')}
    ${fieldNotes}
    <div class="bindings">${[[plantKeys, 'Plant'], ['Space', 'Start / pause'], ['WASD', 'Pan'], ['M', 'Overview'], ['R', 'Reset'], ['T', 'Turret report'], ['Esc', 'Cancel'], ['Right-drag', 'Orbit']].map(([key, action]) => `<span><b>${key}</b> ${action}</span>`).join('')}</div>
  </div>`
}
