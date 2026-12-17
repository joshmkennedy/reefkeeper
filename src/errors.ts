import { validError, type ErrorSource, type ErrorReport } from './errorSchema.ts'

function codeFor(error: unknown) {
  if (error instanceof TypeError) {
    return 'TypeError'
  }
  if (error instanceof RangeError) {
    return 'RangeError'
  }
  if (error instanceof ReferenceError) {
    return 'ReferenceError'
  }
  if (error instanceof SyntaxError) {
    return 'SyntaxError'
  }
  if (error instanceof DOMException) {
    return 'DOMException'
  }
  return error instanceof Error ? 'Error' : 'Unknown'
}

// Keep only the logical bundle and generated position, never the browser's
// filename, function names, message or full stack.
function frame(origin: string, location: string) {
  const prefix = origin + '/assets/'
  if (!location.startsWith(prefix)) {
    return
  }
  const match = /^([A-Za-z]+)-[A-Za-z0-9_-]{8}\.js:(\d{1,7}):(\d{1,7})$/.exec(location.slice(prefix.length))
  if (match) {
    return { bundle: match[1], line: Number(match[2]), col: Number(match[3]) }
  }
}

function errorFrame(origin: string, error: unknown, event?: ErrorEvent) {
  if (event?.filename) {
    return frame(origin, `${event.filename}:${event.lineno}:${event.colno}`)
  }
  if (error instanceof Error && typeof error.stack === 'string') {
    for (const line of error.stack.slice(0, 4096).split('\n', 16)) {
      // V8 uses "at fn (url:line:col)" or "at url:line:col".
      // Safari and Firefox use "fn@url:line:col".
      const match = /^(?:\s*at (?:.*\()?|[^@]*@)(https?:\/\/[^\s()]+)\)?$/.exec(line)
      if (match) {
        return frame(origin, match[1])
      }
    }
  }
  return { bundle: 'unknown', line: 0, col: 0 }
}

let send: ((source: ErrorSource, error: unknown, event?: ErrorEvent) => void) | undefined

export function reportError(source: ErrorSource, error: unknown, event?: ErrorEvent) {
  try {
    send?.(source, error, event)
  } catch {
    // Even inspecting a thrown object or starting a fetch can throw.
  }
}

export function installErrorReporting(page: Window, local?: (report: ErrorReport) => void) {
  try {
    const navigation = page.performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    const release = navigation?.serverTiming?.find(entry => entry.name === 'reef-errors')?.description
    const build = page.document.querySelector<HTMLMetaElement>('meta[name=reef-build]')?.content
    if ((!release && !local) || !build || page.navigator.webdriver || send) {
      return
    }

    const seen = new WeakSet<object>()
    const sent = new Set<string>()
    send = (source, error, event) => {
      const query = new URLSearchParams(page.location.search)
      if (sent.size >= 5 || query.has('check') || (!local && query.has('practice')) || query.has('history')) {
        return
      }
      if (error && typeof error === 'object') {
        if (seen.has(error)) {
          return
        }
        seen.add(error)
      }

      const position = errorFrame(page.location.origin, error, event) ??
        (local ? { bundle: 'unknown', line: 0, col: 0 } : undefined)
      const report = { build, source, code: codeFor(error), ...position }
      if (!validError(report)) {
        return
      }
      const body = JSON.stringify(report)
      if (sent.has(body)) {
        return
      }
      sent.add(body)
      if (local) {
        local(report)
        return
      }
      if (!release) {
        return
      }
      void page.fetch('/api/errors', {
        method: 'POST', body, keepalive: true, credentials: 'omit', mode: 'same-origin',
        redirect: 'error', referrerPolicy: 'no-referrer',
        headers: { 'Content-Type': 'application/json', 'X-Reefkeeper': release },
      }).catch(() => {})
    }
    page.addEventListener('error', event => reportError('uncaught', event.error, event))
    page.addEventListener('unhandledrejection', event => reportError('rejection', event.reason))
  } catch {
    // Optional diagnostics must never prevent startup.
  }
}
