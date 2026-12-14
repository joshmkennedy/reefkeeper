import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'

export function revision() {
  let revision = 'local'
  try {
    revision = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8', stdio: ['ignore','pipe','ignore'] }).trim()
  } catch {
    // Source archives can also serve a local playtest.
  }
  const hash = createHash('sha256')
  for (const name of readdirSync('src', { recursive: true, encoding: 'utf8' }).filter(n => /\.(js|ts|css)$/.test(n)).sort()) {
    hash.update(name).update(readFileSync('src/' + name))
  }
  return revision + '.' + hash.digest('hex').slice(0, 10)
}
