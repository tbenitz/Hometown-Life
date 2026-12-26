import { build } from 'esbuild'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
const read = (file) => readFileSync(file, 'utf8')
const bundle = async (file, define = {}) =>
  (
    await build({
      entryPoints: [file],
      bundle: true,
      write: false,
      minify: true,
      format: 'iife',
      target: 'es2022',
      legalComments: 'eof',
      define,
    })
  ).outputFiles[0].text
const worker = existsSync('src/worker.js') ? await bundle('src/worker.js') : ''
const main = await bundle('src/main.js', { __WORKER__: JSON.stringify(worker) })
let css = read('src/style.css').replace(
  /fontfile\(([^,]+),\s*(\d+)\)/g,
  (_, font, w) =>
    'url(data:font/woff2;base64,' +
    readFileSync(
      'node_modules/@fontsource/' + font + '/files/' + font + '-latin-' + w + '-normal.woff2',
    ).toString('base64') +
    ')',
)
const notices = '<!--\n' + read('THIRD_PARTY_NOTICES.txt').replaceAll('--', '—') + '\n-->'
writeFileSync(
  'index.html',
  read('src/index.html')
    .replace('</body>', () => notices + '</body>')
    .replace('__STYLE__', () => css)
    .replace('__SCRIPT__', () => main.replace(/<\/script/gi, '<\\/script')),
)
