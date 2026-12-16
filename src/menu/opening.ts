import { recruitArt, recruitColors } from '../relics.ts'
import { openers, species, type Opener } from '../species.ts'

const tactics: Record<Opener, string> = {
  coral: 'Nearby turrets power stronger chains of lightning.',
  drum: 'Rapid hits build speed until a lull breaks the rhythm.',
  urchin: 'Stronger alone. Every third distant hit deals double damage.',
}

export function openingChoice(photos: Record<string, string>) {
  return `<div class="openers">
    <h2>Choose your first species</h2>
    <p>One choice for all five reefs</p>
    <div class="reward-choices">${openers.map(kind => `<button data-menu="choose" data-starter="${kind}" style="--gem:${recruitColors[kind]}">
      <i class="finial"></i>${recruitArt(photos[kind])}
      <b>${species[kind].name}</b>
      <small>${tactics[kind]}</small>
    </button>`).join('')}</div>
  </div>`
}
