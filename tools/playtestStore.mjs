import { appendFile, mkdir, readdir } from 'node:fs/promises'
import { createReadStream } from 'node:fs'
import { createInterface } from 'node:readline'
import { homedir } from 'node:os'
import { join } from 'node:path'

export const directory = join(homedir(), '.local', 'share', 'reefkeeper', 'playtests')

export async function readEvents(folder = directory, { mode, build, run, overview } = {}) {
  const combat = new Set(['spawn', 'frame', 'hit', 'mark', 'dose', 'control', 'kill'])
  const fires = new Set()
  await mkdir(folder, { recursive: true, mode: 0o700 })
  const events = []
  const seen = new Set()
  for (const name of (await readdir(folder)).sort()) {
    if (!/^\d{4}-\d{2}-\d{2}\.jsonl$/.test(name)) continue
    const lines = createInterface({ input: createReadStream(join(folder, name)), crlfDelay: Infinity })
    for await (const line of lines) {
      if (!line) continue
      try {
        const batch = JSON.parse(line)
        if (batch.schema !== 1 || seen.has(batch.id)) continue
        if ((mode && mode !== batch.mode) || (build && build !== batch.build) || (run && run !== batch.run)) continue
        seen.add(batch.id)
        for (const event of batch.events) {
          if (overview) {
            if (combat.has(event.type)) continue
            if (event.type === 'fire') {
              const key = [batch.mode, batch.build, batch.run, event.reef, event.wave, event.kind].join('/')
              if (fires.has(key)) continue
              fires.add(key)
            }
            delete event.swimmers
            delete event.routes
            delete event.combat
          }
          events.push({ ...event, build: batch.build, mode: batch.mode, run: batch.run, seed: batch.seed })
        }
      } catch {
        console.warn('Skipped an incomplete playtest batch in', name)
      }
    }
  }
  return events.sort((a, b) => a.at - b.at)
}

export async function appendBatch(batch, folder = directory) {
  if (batch?.schema !== 1 || !['campaign','practice','check'].includes(batch.mode) ||
      !Number.isSafeInteger(batch.seed) || !/^[\da-f-]{8,64}$/.test(batch.id) ||
      !/^[\da-f-]{8,80}$/.test(batch.run) || !/^[\w.-]{1,64}$/.test(batch.build) ||
      !Array.isArray(batch.events) || !batch.events.every(e => typeof e?.type === 'string' &&
        Number.isFinite(e.at) && Number.isFinite(e.t) && Number.isSafeInteger(e.wave) && typeof e.reef === 'string')) {
    throw new Error('Invalid playtest batch')
  }
  await mkdir(folder, { recursive: true, mode: 0o700 })
  const file = join(folder, new Date().toISOString().slice(0, 10) + '.jsonl')
  await appendFile(file, JSON.stringify(batch) + '\n', { mode: 0o600 })
}
