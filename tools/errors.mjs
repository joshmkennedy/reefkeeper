import { parseArgs } from 'node:util'
import { buildPattern } from '../src/build.ts'
import { query } from './queryD1.mjs'
import { revision } from './revision.ts'

export async function readErrors(args) {
  const build = args.current ? revision() : args.build
  if (!!args.local === !!args.remote || (args.current && args.build !== undefined) ||
      (build !== undefined && (typeof build !== 'string' || !buildPattern.test(build)))) {
    throw Error('Invalid filters')
  }

  // Local Wrangler uses --command, so only the exact canonical build ID can
  // enter this fixed SELECT. No campaign data or identifiers are queried.
  return query(args, `SELECT build, source, code, bundle, line, col,
      sum(reports) AS reports, min(day) AS firstUTC, max(day) AS lastUTC
    FROM software_errors
    WHERE day >= date('now', '-29 days') ${build ? "AND build = '" + build + "'" : ''}
    GROUP BY build, source, code, bundle, line, col
    ORDER BY lastUTC DESC, reports DESC, build, source, code, bundle, line, col LIMIT 100`)
}

async function main() {
  const { values } = parseArgs({ options: {
    local: { type: 'boolean' }, remote: { type: 'boolean' }, json: { type: 'boolean' },
    current: { type: 'boolean' }, build: { type: 'string' },
  } })
  const rows = await readErrors(values)
  if (values.json) {
    console.log(JSON.stringify(rows))
    return
  }
  console.log(values.local ? 'Local D1' : 'Remote D1', '· latest 100 software errors · 30 UTC days')
  console.table(rows)
}

if (import.meta.main) {
  main().catch(() => {
    console.error('Error query failed. Choose --local or --remote, check D1 access and use --current or an exact --build.')
    process.exitCode = 1
  })
}
