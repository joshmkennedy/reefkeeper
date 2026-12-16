// Large ceremonial illustrations sit behind the smaller collectible seals.
const drawings = {
  overcharge: `<g fill="url(#tide)">
    <path d="M73 95Q22 57 68 17Q39 55 73 95M128 16Q177 54 128 95Q156 54 128 16"/>
    <path d="M57 76 22 59 42 59 24 27 59 62 43 63ZM143 34 178 51 158 51 176 83 141 48 157 47Z"/>
    <path fill="#ffda79" stroke="#fff3b7" stroke-width="2" d="M116 3 68 61H97L83 106 134 43H104Z"/>
  </g>`,
  burningSpore: `<g fill="url(#tide)">
    <ellipse cx="100" cy="91" rx="64" ry="10" fill="none" stroke="#ffc264" stroke-width="3"/>
    <path d="M94 92Q46 88 61 35L81 58Q73 39 104 4Q99 29 121 41L137 22Q155 87 106 92Z"/>
    <path fill="#ffbf5b" d="M100 88Q75 83 93 55L98 64 107 41Q137 81 100 88"/>
    <circle cx="100" cy="76" r="9" fill="#fff5aa"/><circle cx="44" cy="43" r="6"/><circle cx="152" cy="60" r="4"/>
  </g>`,
  feverTide: `<g fill="url(#tide)">
    <path d="M37 65Q36 51 64 14Q119 95 57 96Q38 94 37 65Z"/>
    <path fill="#ffec97" d="M59 50 63 64 79 68 63 72 59 85 55 72 42 68 55 64Z"/>
    <circle cx="99" cy="50" r="5"/><circle cx="114" cy="42" r="4"/>
    <path d="M130 42Q130 35 146 9Q182 59 145 60Q130 58 130 42Z"/>
    <circle cx="103" cy="74" r="5"/><circle cx="122" cy="81" r="4"/><circle cx="145" cy="87" r="10" fill="#ffec97"/>
  </g>`,
  overdrive: `<g fill="url(#tide)">
    <path d="M29 58 44 41V77L29 65ZM51 36 65 23V87L51 81ZM72 19 87 8V97L72 91Z"/>
    <path fill="#ffe6a0" d="M92 18 131 54 92 95 106 55ZM128 12 173 54 128 101 143 55Z"/>
  </g>`,
  splinter: `<g fill="url(#tide)">
    <path d="M34 97 66 50 95 40 87 67Z M103 31 126 5 123 27Z M119 45 154 19 141 44Z M124 60 171 54 145 73Z"/>
    <path fill="#fff1a0" d="M101 30 106 46 125 49 108 56 104 75 97 58 80 53 97 46Z"/>
  </g>`,
  echoBeat: `<g stroke-linejoin="round" fill="url(#tide)">
    <path d="M95 100C80 75 67 54 81 27L99 4L117 27C131 54 118 75 103 100Z"/>
    <path d="M95 87Q58 64 66 26Q38 52 66 81ZM105 87Q142 64 134 26Q162 52 134 81Z"/>
    <path fill="none" stroke="#86ffe5" stroke-width="3" stroke-linecap="round" d="M48 28Q24 54 47 81M152 28Q176 54 153 81"/>
    <path fill="#073444" d="M79 57L91 54L98 28L104 66L110 51L121 55L112 58L102 82L97 46L93 60Z"/>
  </g>`,
  prismStrike: `<g stroke-linejoin="round" fill="url(#tide)">
    <path d="M62 95L112 22L150 6L134 44L61 98Z"/>
    <path fill="#e8fdff" d="M64 95L150 6L126 40Z"/>
    <path d="M54 84L71 25L92 13L88 37ZM73 102L131 68L155 64L143 85Z"/>
    <path fill="#fffacd" d="M65 45L71 78L101 87L71 91L63 109L60 91L36 84L60 78Z"/>
  </g>`,
  patientHunter: `<g stroke-linejoin="round">
    <ellipse cx="100" cy="54" rx="43" ry="34" fill="#123846" stroke="#cba96e" stroke-width="3"/>
    <ellipse cx="100" cy="54" rx="35" ry="27" fill="#062231" stroke="#74b9b3"/>
    <path fill="url(#tide)" d="M100 4L117 39L109 61L100 91L91 61L83 39Z"/>
    <path fill="#fff5c4" stroke="none" d="M100 11L105 44L100 70L95 44Z"/>
    <path fill="url(#tide)" d="M48 50L69 54L48 58ZM152 50L131 54L152 58Z"/>
    <path fill="none" stroke="#78b5aa" d="M72 103H128"/>
    <circle cx="72" cy="103" r="5" fill="#3c8b8b" stroke="#8bd5c4"/>
    <circle cx="100" cy="103" r="5" fill="#3c8b8b" stroke="#8bd5c4"/>
    <circle cx="128" cy="103" r="7" fill="url(#tide)" stroke="#fff2b6"/>
  </g>`,
  whirlpool: `<g fill="url(#tide)">
    <path d="M40 57C29 6 145 -13 159 45C137 10 74 22 75 48L91 42L66 76L25 47Z"/>
    <path d="M160 55C171 106 55 125 41 67C63 102 126 90 125 64L109 70L134 36L175 65Z"/>
    <circle cx="100" cy="56" r="13"/>
  </g>`,
  upwelling: `<g fill="url(#tide)">
    <path d="M100 103Q86 62 39 53Q86 47 100 79Q114 47 161 53Q114 62 100 103Z"/>
    <path d="M100 92Q102 53 70 26Q100 36 100 57Q100 36 130 26Q98 53 100 92Z"/>
    <circle cx="100" cy="20" r="15"/><circle cx="52" cy="31" r="9"/><circle cx="148" cy="31" r="9"/>
  </g>`,
  carapace: `<path fill="url(#tide)" d="M100 3Q118 21 151 22Q151 77 100 108Q49 77 49 22Q82 21 100 3Z"/>
    <path fill="#123955" d="M100 17L139 32Q134 72 100 94Q66 72 61 32Z"/>
    <path fill="url(#tide)" d="M100 79Q64 55 100 29Q136 55 100 79ZM90 77Q67 65 69 44ZM110 77Q133 65 131 44Z"/>`,
  rebirth: `<path fill="url(#tide)" d="M100 3L112 39L153 31L122 61L134 102L100 77L66 102L78 61L47 31L88 39Z"/>
    <path fill="#0e3651" d="M100 28Q105 53 130 55Q105 60 100 82Q95 60 70 55Q95 53 100 28Z"/>
    <circle cx="100" cy="55" r="9" fill="#fff9cf"/>`,
  prism: `<g fill="url(#tide)" stroke-linejoin="round">
    <path d="M100 2L122 46L100 81L78 46ZM61 93L38 42L72 54L90 89ZM139 93L162 42L128 54L110 89Z"/>
    <path d="M100 2V81M38 42L90 89M162 42L110 89M48 83L100 103L152 83L100 94Z"/>
  </g>`,
  twinSuns: `<g fill="url(#tide)" stroke-linejoin="round">
    <path d="M76 7l7 19 18-8-8 19 19 6-19 7 8 18-18-8-7 19-7-19-18 8 8-18-19-7 19-6-8-19 18 8Z"/>
    <path d="M124 33l7 19 18-8-8 19 19 6-19 7 8 18-18-8-7 19-7-19-18 8 8-18-19-7 19-6-8-19 18 8Z"/>
    <g fill="#fffad1"><circle cx="76" cy="43" r="11"/><circle cx="124" cy="69" r="11"/></g>
    <path d="M117 10q27 7 35 34-12-18-35-34ZM83 102Q56 95 48 68q12 18 35 34Z"/>
  </g>`,
  giantBite: `<g fill="url(#tide)" stroke-linejoin="round">
    <path d="M42 39Q100-20 158 39L141 36Q145 58 124 69Q130 50 122 31L110 50L100 28L90 50L78 31Q70 50 76 69Q55 58 59 36Z"/>
    <path d="M47 58Q100 105 153 58Q139 87 116 95L100 107 84 95Q61 87 47 58Z"/>
    <path fill="#fff9d6" d="M78 79L88 59L96 85ZM104 85L112 59L122 79Z"/>
  </g>`,
  risingCrest: `<g fill="url(#tide)" stroke-linejoin="round">
    <path d="M34 79C69 79 68 12 116 12Q150 11 158 45C137 25 122 40 131 55Q115 51 117 36C100 46 107 106 34 79Z"/>
    <path d="M43 88Q85 99 109 67Q130 39 163 68Q136 56 119 80Q90 119 43 88Z"/>
    <circle cx="78" cy="22" r="6"/><circle cx="59" cy="43" r="4"/>
  </g>`,
  pearlFeast: `<g fill="url(#tide)" stroke-linejoin="round">
    <path d="M99 80C31 83 14 27 51 34Q61 9 83 21Q100-2 117 21Q139 9 149 34C186 27 169 83 101 80L124 102H76Z"/>
    <path fill="none" d="M51 34Q63 64 100 80Q137 64 149 34M83 21Q82 61 100 80Q118 61 117 21"/>
    <circle cx="100" cy="61" r="22" fill="#11435b"/><circle cx="100" cy="61" r="17" fill="#82e4da"/>
    <circle cx="94" cy="55" r="8" stroke="none" fill="#ffffdf"/>
  </g>`,
  mirrorFan: `<g stroke-linejoin="round">
    <path fill="url(#tide)" d="M94 55Q80 41 54 12Q33 17 37 33Q16 42 27 56Q16 70 37 79Q33 95 54 100Q80 70 94 57ZM106 55Q120 41 146 12Q167 17 163 33Q184 42 173 56Q184 70 163 79Q167 95 146 100Q120 70 106 57Z"/>
    <path fill="none" d="M37 33Q58 35 94 56Q58 77 37 79M27 56H94M163 33Q142 35 106 56Q142 77 163 79M173 56H106"/>
    <path fill="#fff9d5" d="M100 26Q102 51 119 56Q102 61 100 86Q98 61 81 56Q98 51 100 26Z"/>
  </g>`,
  soloBloom: `<g fill="url(#tide)" stroke-linejoin="round">
    <path d="M100 71C108 35 72 11 37 29Q43 68 86 73L55 80Q81 104 100 71Z"/>
    <path d="M100 71C92 35 128 11 163 29Q157 68 114 73L145 80Q119 104 100 71Z"/>
    <path d="M100 4C79 20 71 42 100 69C129 42 121 20 100 4ZM100 57C83 63 77 83 100 106C123 83 117 63 100 57Z"/>
    <path fill="#fffadc" stroke="none" d="M100 37Q101 60 127 64Q101 68 100 90Q99 68 73 64Q99 60 100 37Z"/>
  </g>`,
  relay: `<g fill="url(#tide)" stroke-linejoin="round">
    <path d="M48 63Q25 7 100 15L83 6Q148 3 152 51Q135 14 65 33L76 28Q56 31 48 63Z"/>
    <path d="M152 49Q175 105 100 97L117 106Q52 109 48 61Q65 98 135 79L124 84Q144 81 152 49Z"/>
    <circle cx="50" cy="60" r="11"/><circle cx="150" cy="52" r="11"/>
    <path fill="#fff8bd" stroke="#ffaf57" stroke-width="2" d="M59 60L110 30L102 51L141 52L90 82L98 61Z"/>
    <path fill="#fff" stroke="none" d="M48 54l-5 7 9-3zm100-8-5 7 9-3z"/>
  </g>`,
  fork: `<g fill="url(#tide)" stroke-linejoin="round" stroke-width="1.6">
    <path d="M98 104L86 69L69 68L48 37L78 58L85 55L68 31L94 46L90 18L101 6L110 18L106 46L132 31L115 55L122 58L152 37L131 68L114 69L102 104Z"/>
    <path fill="#fff7be" d="M100 88L95 55L81 43L97 50L100 14L103 50L119 43L105 55Z"/>
    <circle cx="46" cy="35" r="6"/><circle cx="68" cy="26" r="4"/><circle cx="132" cy="26" r="4"/><circle cx="154" cy="35" r="6"/>
  </g>`,
  bloom: `<g fill="url(#tide)">
    <path d="M100 99Q75 82 78 46Q56 56 45 48Q49 13 100 16Q151 13 155 48Q144 56 122 46Q125 82 100 99Z"/>
    <path fill="#193449" d="M50 47Q100 25 150 47Q100 67 50 47Z"/>
    <path d="M99 98Q68 84 58 64Q91 67 99 98ZM101 98Q132 84 142 64Q109 67 101 98Z"/>
    <path fill="none" d="M70 40Q81 15 100 16Q119 15 130 40M89 51L100 94L111 51"/>
    <g fill="#fff9d1"><circle cx="100" cy="44" r="8"/><circle cx="81" cy="46" r="4"/><circle cx="119" cy="46" r="4"/>
      <circle cx="49" cy="68" r="3"/><circle cx="151" cy="68" r="3"/><circle cx="75" cy="10" r="2"/><circle cx="125" cy="10" r="2"/></g>
  </g>`,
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

// The same fine ring and glints frame rendered recruits and illustrated relics.
export const recruitColors = {
  drum: '#62f6d0', urchin: '#8eafff',
  coral: '#ff986d', anemone: '#fa9bff', spore: '#abf479', sponge: '#ffd274', maw: '#ff937b',
  veil: '#94efa3', reed: '#7edfff', clam: '#92f5e9', orchid: '#e6a1ff',
}

export function recruitArt(photo: string) {
  return illustration(`<image href="${photo}" x="40" y="-4" width="120" height="120"/>`)
}

function illustration(scene: string, colors = '') {
  return `<svg class="relic-art" viewBox="0 0 200 112" aria-hidden="true">
    ${colors}
    <g fill="none" stroke="#ffe2a7"><circle cx="100" cy="56" r="48" opacity=".48"/>
      <circle cx="100" cy="56" r="54" stroke-dasharray="1 6" opacity=".62"/>
      ${scene}
    </g>
    <path fill="#fff9c7" d="m38 5 2 10 5 2-5 2-2 9-2-9-5-2 5-2zm122 66 2 9 6 1-6 2-2 9-2-9-5-2 5-1z"/>
  </svg>`
}

export function relicArt(name: keyof typeof drawings, id: string = name, raised = false) {
  const scene = drawings[name].replaceAll('#tide', '#tide-' + id).replaceAll('#nacre', '#nacre-' + id)
  const artwork = raised ? `<g filter="url(#relief-${id})">${scene}</g>` : scene
  const metal = raised
    ? '<stop stop-color="#fff9dc"/><stop offset=".2" stop-color="#ffe3a2"/><stop offset=".45" stop-color="var(--gem)"/><stop offset=".72" stop-color="#9d6d41"/><stop offset="1" stop-color="#17384b"/>'
    : '<stop stop-color="#ffffc9"/><stop offset=".4" stop-color="var(--gem)"/><stop offset="1" stop-color="#063552"/>'

  const relief = raised ? `<filter id="relief-${id}" x="-20%" y="-20%" width="140%" height="150%" color-interpolation-filters="sRGB">
    <feGaussianBlur in="SourceAlpha" stdDeviation=".8" result="surface"/>
    <feSpecularLighting in="surface" surfaceScale="4" specularConstant=".6" specularExponent="24" lighting-color="#fff2cf" result="shine">
      <feDistantLight azimuth="235" elevation="50"/>
    </feSpecularLighting>
    <feComposite in="shine" in2="SourceAlpha" operator="in" result="highlight"/>
    <feComposite in="SourceGraphic" in2="highlight" operator="arithmetic" k1="0" k2="1" k3=".5" k4="0"/>
    <feDropShadow dx="0" dy="3" stdDeviation="2" flood-color="#00101f" flood-opacity=".7"/>
  </filter>` : ''

  return illustration(artwork, `<defs><linearGradient id="tide-${id}" x2=".25" y2="1">${metal}</linearGradient>
    ${name === 'harvest' ? `<radialGradient id="nacre-${id}" cx=".35" cy=".28" r=".7"><stop stop-color="white"/><stop offset=".5" stop-color="#c9feff"/><stop offset=".86" stop-color="#7591c4"/><stop offset="1" stop-color="#f9c5ec"/></radialGradient>` : ''}${relief}</defs>`)
}
