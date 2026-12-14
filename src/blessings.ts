import { relicArt } from './relics.ts'
import type { Reward } from './game.ts'

const colors = {
  power: '#ff986d',
  reach: '#84ed9a',
  harvest: '#87dfff',
  haste: '#ba9aff',
  restore: '#6affcb',
}

export function medallion(reward: Reward, id: string) {
  return `<span class="relic" style="--gem:${colors[reward.id]}">${relicArt(reward.id, id)}</span>`
}

// Stack identical effects in the HUD and recap. Keep the full pick order in history.
export function trophies(gifts: readonly Reward[], prefix: string) {
  const counts = new Map<Reward['id'], number>()
  for (const gift of gifts) {
    counts.set(gift.id, (counts.get(gift.id) ?? 0) + 1)
  }

  return [...counts].map(([id, count]) => {
    const gift = gifts.find((item) => item.id === id)!
    const badge = count > 1 ? `<b class="stack">×${count}</b>` : ''
    return `<span class="token" title="${gift.name} ×${count}">${medallion(gift, prefix + id)}${badge}</span>`
  }).join('')
}

export function highlightValues(description: string) {
  return description.replace(/\+?\d+(?:\.\d+)?(?:%|°|s\b)?/g, '<strong>$&</strong>')
}

export function blessing(reward: Reward, index: number) {
  return `<button data-action="gift-${index}" style="--gem:${colors[reward.id]}">
    <i class="finial"></i>${relicArt(reward.id)}
    <span class="lifetime">${reward.id === 'restore' || reward.id === 'harvest' ? 'Instant' : 'Rest of this reef'}</span>
    <b>${reward.name}</b><small>${highlightValues(reward.description)}</small></button>`
}
