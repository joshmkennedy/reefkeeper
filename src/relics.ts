// Large ceremonial illustrations sit behind the smaller collectible seals.
const drawings = {
  power: `<g stroke-linejoin="round">
    <path fill="#772d48" d="M13 30Q52 20 88 41Q100 25 112 41Q151 19 187 30Q160 38 148 62Q131 82 106 72C100 99 145 88 138 111C133 96 87 106 94 72Q72 82 52 62Q40 39 13 30Z"/>
    <path fill="url(#tide)" d="M10 24Q56 14 88 35Q100 21 112 35Q145 14 190 24Q164 31 145 55Q129 72 104 66Q93 83 116 95Q90 90 93 67Q68 72 55 55Q37 31 10 24Z"/>
    <path fill="#4a2751" stroke="#ffa35b" d="M32 27Q61 24 87 44L78 56Q58 39 32 27M168 27Q139 24 113 44L122 56Q142 39 168 27"/>
    <path fill="none" stroke="#ffe1a3" stroke-width="1.8" d="M36 28Q64 31 80 48M164 28Q136 31 120 48M49 39L68 57 85 61M151 39L132 57 115 61"/>
    <path fill="#fff6af" stroke="#d86837" stroke-width="2" d="M102 5L77 53H94L86 87L122 39H104L116 5Z"/>
    <path fill="white" stroke="none" d="M104 8L84 49H99L91 71L114 43H100L111 8Z"/>
    <g fill="#fff6cb"><circle cx="67" cy="43" r="2"/><circle cx="133" cy="43" r="2"/><circle cx="73" cy="49" r="1.3"/><circle cx="127" cy="49" r="1.3"/></g>
  </g>`,
  reach: `<path fill="url(#tide)" d="M97 96Q66 37 117 3q-8 15-3 25l-13 9 12-2q-1 19-16 34l-3-18Q90 70 97 96ZM89 95Q46 82 41 19q22 12 28 27L56 40q29 18 33 55ZM104 95q4-48 59-59l-17 22-17 6 13 1q-5 20-38 30Z"/>
    <path d="M101 98Q81 65 112 12M91 98Q58 67 47 29M102 98q24-34 51-54" fill="none"/>`,
  harvest: `<path fill="url(#tide)" d="M100 96Q-2 47 45 32q-2-20 23-16Q76 1 99 11q21-10 34 6 23-2 24 17 43 13-57 62Z"/>
    <path d="m100 90-55-58m55 58L68 16m32 74-1-79m1 79 33-73m-33 73 57-56" stroke="#285c8b" fill="none" stroke-width="3"/>
    <path fill="#285480" d="M30 59q68 23 142-3-65 76-142 3Z"/>
    <g fill="url(#nacre)"><circle cx="70" cy="62" r="13"/><circle cx="128" cy="62" r="14"/><circle cx="99" cy="51" r="23"/></g>`,
  haste: `<path fill="url(#tide)" d="M17 72q66 5 77-38t62-20q-30 2-24 23 6 15 38 1-42 59-153 34ZM41 88q81 4 123-29-38 53-123 29Z"/>
    <path fill="#fff1ad" d="M17 50q41-29 49-20L78 9l-3 18 16-4q-8 16-22 16T17 50Z"/>`,
  restore: `<path fill="url(#tide)" d="M100 98Q58 48 100 3q42 45 0 95ZM92 98Q41 77 49 23q35 12 43 75ZM108 98q8-63 43-75 8 54-43 75ZM79 98Q42 90 23 51q28 8 56 47ZM121 98q28-39 56-47-19 39-56 47Z"/>
    <path fill="#fffec1" d="M100 25q1 27 16 30-14 0-16 27-2-27-16-27 15-3 16-30Z"/>`,
}

export function relicArt(name: keyof typeof drawings, id: string = name) {
  const scene = drawings[name].replaceAll('#tide', '#tide-' + id).replaceAll('#nacre', '#nacre-' + id)
  return `<svg class="relic-art" viewBox="0 0 200 112" aria-hidden="true">
    <defs><linearGradient id="tide-${id}" x2=".25" y2="1">
      <stop stop-color="#ffffc9"/><stop offset=".4" stop-color="var(--gem)"/><stop offset="1" stop-color="#063552"/>
    </linearGradient>${name === 'harvest' ? `<radialGradient id="nacre-${id}" cx=".35" cy=".28" r=".7"><stop stop-color="white"/><stop offset=".5" stop-color="#c9feff"/><stop offset=".86" stop-color="#7591c4"/><stop offset="1" stop-color="#f9c5ec"/></radialGradient>` : ''}</defs>
    <g fill="none" stroke="#ffe2a7"><circle cx="100" cy="56" r="48" opacity=".48"/>
      <circle cx="100" cy="56" r="54" stroke-dasharray="1 6" opacity=".62"/>
      ${scene}
    </g>
    <path fill="#fff9c7" d="m38 5 2 10 5 2-5 2-2 9-2-9-5-2 5-2zm122 66 2 9 6 1-6 2-2 9-2-9-5-2 5-1z"/>
  </svg>`
}
