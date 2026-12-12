import { waveCount } from './game.ts'
import type { Level } from './layout.ts'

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

const menuIcons = {
  play: '<path d="M5 3 20 12 5 21Z" fill="currentColor" stroke="none"/>',
  guide: '<path d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14"/>',
  settings:
    '<path d="M3 7h4m5 0h9M3 17h9m5 0h4"/><circle cx="9.5" cy="7" r="2.5"/><circle cx="14.5" cy="17" r="2.5"/>',
  restart: '<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',
  back: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  levels: '<path d="m2 6 6-3 8 3 6-3v15l-6 3-8-3-6 3zM8 3v15m8-12v15"/>',
}

function svg(path: string, width: number) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`
}

export function icon(name: keyof typeof icons) {
  return svg(icons[name], 1.7)
}

export function menuIcon(name: keyof typeof menuIcons) {
  return svg(menuIcons[name], 1.65)
}

export function howToPlay(map?: Level) {
  const route = map?.description ?? 'Follow the currents from the blue gates.'
  const planting = map
    ? ' The info button shows attack stats. An orange planting ring warns that each crossing damages your defense. Surviving defenses recover between waves.'
    : ''
  const upgrades = map
    ? ' Select a planted defense to change its target or sell it. Selling refunds the full cost between waves and 70% during combat.'
    : ''
  const navigation = map ? ' Right-drag to orbit, press M for an overview and Esc to cancel.' : ''

  return `<p>Protect the orange seed for ${waveCount} waves. ${route} Each creature that reaches the seed costs health.</p>
    <p><b>Plant</b> Drag a defense onto open seabed or select a card (1–3) and tap to plant. Orange dots show the route it covers.${planting}</p>
    <p><b>Defend</b> Open Counters under the wave number to see which defenses work best. Use pearls from defeated creatures to plant or upgrade. Choose a blessing between waves.${upgrades}</p>
    <p><b>Navigate</b> Drag or use WASD to pan. Pinch or scroll to zoom. Tap the minimap to travel. Space starts or pauses a wave.${navigation}</p>`
}
