import { execFileSync } from 'node:child_process'

export async function query(args, sql) {
  if (args.local) {
    const output = execFileSync('node_modules/.bin/wrangler',
      ['d1', 'execute', 'HISTORY', '--local', '--json', '--command', sql], {
        encoding: 'utf8', maxBuffer: 8 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'],
        env: { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_WRITE_LOGS: 'false' },
      })
    return JSON.parse(output)[0].results
  }

  const { CLOUDFLARE_ACCOUNT_ID: account, PLAYTEST_DATABASE_ID: db, PLAYTEST_READ_TOKEN: token } = process.env
  if (!token || !/^[a-f0-9]{32}$/i.test(account ?? '') || !/^[a-f0-9-]{36}$/i.test(db ?? '')) {
    throw Error('Missing credentials')
  }
  const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/d1/database/${db}/query`, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(30000),
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ sql }),
  })
  if (!response.ok) {
    throw Error()
  }
  const { success, result } = await response.json()
  if (!success || !result[0].success) {
    throw Error()
  }
  return result[0].results
}
