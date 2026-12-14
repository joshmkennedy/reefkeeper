import type { Trial } from '../play.ts'

// Observe only events that have already happened. Keep the board and the
// legal actions identical when comparing the prompt with and without recap.
export function observeCombat(trial: Trial) {
  const signals: {
    damage: Record<string, number>
    interactions: Record<string, number>
    escapes: { route: number; enemy: string; health: number }[]
  }[] = []
  const start = trial.waves.length
  const previous = trial.onEvent
  trial.onEvent = (event, fields) => {
    previous?.(event, fields)
    const i = trial.waves.length - 1 - start
    const wave = signals[i] ??= { damage: {}, interactions: {}, escapes: [] }
    function count(key: string) {
      wave.interactions[key] = (wave.interactions[key] ?? 0) + 1
    }
    if (event === 'hit') {
      const { kind, marked, slow, poison, lured, control } = fields
      const key = String(kind)
      wave.damage[key] = (wave.damage[key] ?? 0) + Number(fields.damage) + Number(fields.shared)
      if (marked) {
        count('marked-' + kind)
      }
      if (slow && kind === 'spore') {
        count('slow-blast')
      }
      if (poison && kind === 'maw') {
        count('poison-bite')
      }
      if (poison && slow && kind === 'maw') {
        count('slow-poison-bite')
      }
      if (lured && kind === 'veil') {
        count('lured-poison-tick')
      }
      if (control === 'clam' && kind === 'reed') {
        count('pinned-pierce')
      }
    } else if (event === 'leak') {
      wave.escapes.push({ route: Number(fields.route), enemy: String(fields.enemy), health: Math.ceil(Number(fields.hp)) })
    } else if (event === 'control' || event === 'mark' || event === 'dose') {
      count(event === 'control' ? String(fields.kind) + '-control' : event)
    }
  }
  return signals
}
