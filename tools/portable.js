// Bundle the completed Vite output for file://. GLB, fonts and WASM are data URIs.
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

const read = (file) => readFile(path.join('dist', file), 'utf8')
let html = await read('index.html')
const script = html.match(/<script [^>]+src="([^"]+)"[^>]*><\/script>/)
const style = html.match(/<link [^>]*href="([^"]+\.css)"[^>]*>/)
if (!style || !script) throw new Error('Expected one script and one stylesheet')
const css = await read(style[1])
const js = await read(script[1])
const notices = await read('assets/NOTICE.txt')
const embedded = js.replace(/<\/script/gi, '<\\/script')
html = html
  .replace(style[0], () => '<style>' + css + '</style>')
  .replace(script[0], '')
  .replace(
    '</body>',
    () =>
      '<script type="module">' +
      embedded +
      '</script>\n<!--\n' +
      notices.replaceAll('--', '- -') +
      '-->\n</body>'
  )
await writeFile('dist/Urban-Garage-N150.html', html)
console.log('dist/Urban-Garage-N150.html • ' + Buffer.byteLength(html) + ' bytes')
