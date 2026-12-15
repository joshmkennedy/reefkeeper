import { species, type Species } from '../../../src/species.ts'
import { scenarios } from './cases.ts'
import { courses } from './lane.ts'
import { readBaseline } from './compare.ts'

// Render the reviewed baseline without running any simulations.
export function matrix() {
  const { results, lanes, schools, build } = readBaseline()
  const fullNames = (team: Species[]) => team.map(kind => species[kind].name).join(' + ')
  const groups = Map.groupBy(scenarios, s => s.reef)
  const lines = [
    '# Reefkeeper balance matrix', '',
    'Internal reference for `' + build + '`. [Method, placement and upgrade comparisons](../balance.md) · [Case definitions](../../tools/agent/balance/cases.ts) · [Wave results](../../tools/agent/balance/baseline.json)',
    '',
    'No Catalysts. ' + Object.keys(lanes).length + ' short controls, ' + scenarios.length + ' scripted cases and ' +
      Object.keys(schools).length + ' distinct reef encounters. Losses and challenging starts were selected deliberately. Totals describe this sample only.',
    '',
    '| Scope | Cases | Waves played | Clears |',
    '| --- | ---: | ---: | ---: |',
  ]
  for (const [reef, cases] of groups) {
    const group = cases.map(c => results[c.id])
    lines.push('| ' + [reef, group.length, group.reduce((n, r) => n + r.waves.length, 0),
      group.filter(r => r.status === 'won').length].join(' | ') + ' |')
  }
  lines.push('', '## Short courses', '',
    'Each cell counts swimmers stopped. The three numbers are levels **1 / 2 / 3**. A pair upgrades both plants together. Compare the same lineup across columns. Prices and roles vary across rows. The full results also record damage, attacks, effects and leaks by route.')
  const shapes = Object.keys(courses)
  const teams = new Set(Object.keys(lanes).map(key => key.split('/')[1]))
  for (const [school, title] of [[1, '10 Darts'], [16, '17 swimmers including Jelly, Puffer and Dart'],
    [19, '23 swimmers including Manta, Jelly, Crab, Eel and Dart']] as const) {
    lines.push('', '### School ' + school + ' · ' + title, '',
      '| Turrets | Straight | Bend | Winding | Early split | Late split | Early merge | Late merge |',
      '| --- | --- | --- | --- | --- | --- | --- | --- |')
    for (const team of teams) {
      const kills = shapes.map(shape => [1, 2, 3].map(level =>
        lanes[[shape, team, 'L' + level, school].join('/')].kills).join(' / '))
      lines.push('| ' + [fullNames(team.split('+') as Species[]), ...kills].join(' | ') + ' |')
    }
  }
  lines.push('', '## Playable reef cases', '',
    'All isolated starts have ten health. Pearls are the opening budget. The loadout lists the planting rotation. Expedition rows show desired recruits and the shopping rule. Actual recruitment depends on offers. The first leak is measured before healing. HP is remaining seed health at the end of the case.')
  for (const [reef, cases] of groups) {
    lines.push('', '### ' + reef[0].toUpperCase() + reef.slice(1), '',
      '| Case | Seed | Pearls | Loadout | Placement / spending | First leak | Outcome | HP | Question |',
      '| --- | ---: | ---: | --- | --- | --- | --- | ---: | --- |')
    for (const s of cases) {
      const { waves, status } = results[s.id]
      const last = waves.at(-1)!
      const leak = waves.find(w => Object.keys(w.leaks).length)?.at ?? '—'
      const notes = s.reef === 'expedition' ? ['shop ' + s.shop] : [
        ...(s.mutations ?? []), s.supports && 'shop ' + s.supports.join('+'),
        s.target?.join(' '), s.skipBuying && 'save W' + s.skipBuying.join(','),
      ]
      const plan = s.reef === 'expedition' ? `${s.layout} → ${s.crownLayout ?? 'spread'} on Crown`
        : (s.opening ? 'fixed → ' : '') + s.layout + ' / ' + (s.spending ?? 'mixed')
      lines.push('| ' + ['`' + s.id + '`', s.seed, waves[0].budget, [fullNames(s.plants), ...notes].filter(Boolean).join(' · '),
        plan, leak, status + ' ' + last.at, last.health, s.question].join(' | ') + ' |')
    }
  }
  return lines.join('\n') + '\n'
}
