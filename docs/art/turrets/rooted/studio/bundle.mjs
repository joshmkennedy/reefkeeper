import { rolldown } from 'rolldown'
import { readFile, writeFile } from 'node:fs/promises'

const bundle = await rolldown({ input: 'viewer.js' })
const { output } = await bundle.generate({ format: 'iife', minify: true })
const html = await readFile('index.html', 'utf8')
const license = await readFile('../../../../../node_modules/three/LICENSE', 'utf8')
const code = output[0].code.replaceAll('</script', '<\\/script')
const page = html.replace(
  /<script type="module" src="\.\/viewer\.js"><\/script>/,
  () => '<script>\n/*! Three.js\n' + license + '*/\n' + code + '\n</script>',
)
if (!page.includes(code)) {
  throw Error('Missing inline viewer')
}
await writeFile('offline.html', page)
await bundle.close()
