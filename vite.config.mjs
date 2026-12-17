import { defineConfig } from 'vite'
import { revision } from './tools/revision.ts'
import { appendBatch, readEvents } from './tools/playtestStore.mjs'

// Development and local previews only. The Cloudflare Worker uses a separate endpoint and store.
function journal(server) {
  server.middlewares.use('/__playtests', async (req, res) => {
    const host = req.headers.host ?? ''
    const local = ['::1', '127.0.0.1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)
    const origin = req.headers.origin
    if (!local || !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) ||
        (origin && origin !== 'http://' + host && origin !== 'https://' + host) ||
        req.headers['x-reefkeeper'] !== '1' || req.headers['sec-fetch-site'] === 'cross-site') {
      res.writeHead(403).end()
      return
    }
    res.setHeader('Cache-Control', 'no-store')
    try {
      if (req.method === 'GET') {
        res.setHeader('Content-Type', 'application/json')
        const params = new URL(req.url, 'http://localhost').searchParams
        const events = await readEvents(undefined, {
          overview: params.has('overview'), mode: params.get('mode'), run: params.get('run'), build: params.get('build'),
        })
        res.end(JSON.stringify(events))
        return
      }
      if (req.method !== 'POST' || req.headers['content-type'] !== 'application/json') {
        res.writeHead(400).end()
        return
      }
      let body = ''
      req.setEncoding('utf8')
      for await (const data of req) {
        body += data
        if (body.length > 65536) {
          res.writeHead(413).end()
          return
        }
      }
      await appendBatch(JSON.parse(body))
      res.writeHead(204).end()
    } catch (error) {
      console.warn('Playtest journal unavailable', error.message)
      res.writeHead(error instanceof SyntaxError || error.message === 'Invalid playtest batch' ? 400 : 503).end()
    }
  })
}

export default defineConfig({
  preview: { headers: { 'Server-Timing': 'reef-journal' } },
  plugins: [{
    name: 'local-playtests',
    configureServer: journal,
    configurePreviewServer: journal,
    transformIndexHtml() {
      return [{ tag: 'meta', attrs: { name: 'reef-build', content: revision() }, injectTo: 'head' }]
    },
  }],
})
