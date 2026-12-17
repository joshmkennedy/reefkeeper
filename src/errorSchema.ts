import { buildPattern } from './build.ts'

const sources = ['startup', 'placement', 'uncaught', 'rejection'] as const
const codes = ['Error', 'TypeError', 'RangeError', 'ReferenceError', 'SyntaxError', 'DOMException', 'Unknown'] as const
const bundles = ['index', 'main', 'combatReport', 'sceneryWorker', 'unknown'] as const
export type ErrorSource = typeof sources[number]

export type ErrorReport = {
  build: string
  source: ErrorSource
  code: typeof codes[number]
  bundle: typeof bundles[number]
  line: number
  col: number
}

function position(n: number) {
  return Number.isSafeInteger(n) && n >= 1 && n <= 1_000_000
}

// Treat the browser as untrusted. There are no free text fields, even for
// exception names. A missing frame has exactly one representation.
export function validError(value: unknown): value is ErrorReport {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length !== 6) {
    return false
  }
  const { build, source, code, bundle, line, col } = value as ErrorReport
  return typeof build === 'string' && buildPattern.test(build) && sources.includes(source) &&
    codes.includes(code) && bundles.includes(bundle) &&
    (bundle === 'unknown' ? line === 0 && col === 0 : position(line) && position(col))
}
