import { isDeepStrictEqual } from 'node:util'
import { readFileSync, renameSync, writeFileSync } from 'node:fs'
import type { Result, Snapshot } from './simulate.ts'
import type { laneReport } from './lane.ts'

const baseline = new URL('./baseline.json', import.meta.url)

type Lanes = ReturnType<typeof laneReport>

export function readBaseline(): Snapshot & { lanes: Lanes } {
  return JSON.parse(readFileSync(baseline, 'utf8'))
}

// Keep one line per wave so a reviewed change produces a small Git diff.
export function saveBaseline(snapshot: Snapshot & { lanes: Lanes }) {
  const lines = ['{', '  "build": ' + JSON.stringify(snapshot.build) + ',']
  for (const key of ['lanes', 'schools'] as const) {
    lines.push('  "' + key + '": {')
    lines.push(Object.entries(snapshot[key]).map(([id, value]) =>
      '    ' + JSON.stringify(id) + ': ' + JSON.stringify(value)).join(',\n'))
    lines.push('  },')
  }
  lines.push('  "results": {')
  lines.push(Object.entries(snapshot.results).map(([key, { conditions, status, waves }]) => [
    '    ' + JSON.stringify(key) + ': {',
    '      "conditions": ' + JSON.stringify(conditions) + ',',
    '      "status": ' + JSON.stringify(status) + ',',
    '      "waves": [',
    waves.map(wave => '        ' + JSON.stringify(wave)).join(',\n'),
    '      ]',
    '    }',
  ].join('\n')).join(',\n'))
  lines.push('  }', '}', '')
  const temporary = new URL('./baseline.json.tmp', import.meta.url)
  writeFileSync(temporary, lines.join('\n'))
  renameSync(temporary, baseline)
}

type Change = { at: string; field: string; before: unknown; after: unknown }

function fields(at: string, field: string, before: unknown, after: unknown, changes: Change[]) {
  if (isDeepStrictEqual(before, after)) {
    return
  }
  if (before && after && typeof before === 'object' && typeof after === 'object' &&
      !Array.isArray(before) && !Array.isArray(after)) {
    for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
      fields(at, field ? field + '.' + key : key, Reflect.get(before, key), Reflect.get(after, key), changes)
    }
  } else {
    changes.push({ at, field, before, after })
  }
}

function ending(r: Result) {
  const last = r.waves.at(-1)!
  return r.status + ' ' + last.at + ' · ' + last.health + ' hp · ' + last.pearls + 'p'
}

export function compareLanes(before: Lanes, after: Lanes, team?: string) {
  const changes: Change[] = []
  for (const id of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (!team || id.split('/')[1] === team) {
      fields(id, '', before[id], after[id], changes)
    }
  }
  return changes
}

export function compare(before: Snapshot, after: Snapshot, ids = new Set([...Object.keys(before.results), ...Object.keys(after.results)])) {
  const differences = []
  for (const id of ids) {
    const old = before.results[id]
    const current = after.results[id]
    const changes: Change[] = []
    if (!old || !current || !isDeepStrictEqual(old.conditions, current.conditions)) {
      const kind = !old ? 'added' : !current ? 'removed' : 'setup changed'
      fields('setup', 'conditions', old?.conditions, current?.conditions, changes)
      differences.push({ id, kind, changes })
      continue
    }

    const previous = new Map(old.waves.map(w => [w.at, w]))
    const next = new Map(current.waves.map(w => [w.at, w]))
    for (const at of new Set([...previous.keys(), ...next.keys()])) {
      const a = previous.get(at)
      const b = next.get(at)
      if (!a || !b) {
        changes.push({ at, field: 'reached', before: !!a, after: !!b })
        continue
      }
      fields(at, 'school', before.schools[a.incoming], after.schools[b.incoming], changes)
      fields(at, '', a, b, changes)
    }
    if (changes.length || old.status !== current.status) {
      const kind = old.status !== current.status ? old.status + ' → ' + current.status : 'changed'
      differences.push({ id, kind, before: ending(old), after: ending(current), changes })
    }
  }
  return differences
}

export function describe(differences: ReturnType<typeof compare>) {
  return differences.map(({ id, kind, before, after, changes }) => {
    const first = changes[0]
    const health = changes.find(c => c.field === 'health')
    const start = first ? ' · first ' + first.at + ' ' + first.field : ''
    const hp = health ? ' · ' + health.at + ' health ' + health.before + ' → ' + health.after : ''
    const end = before && before !== after ? ' · ' + before + ' → ' + after : ''
    return id + ' · ' + kind + start + hp + end
  }).join('\n')
}
