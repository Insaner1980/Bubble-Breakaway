import { zipSync, unzipSync } from 'fflate'
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import assert from 'node:assert/strict'

function readBuild(dir) {
  const files = Object.create(null)
  for (const entry of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue
    const name = entry.parentPath.replaceAll('\\', '/').slice(dir.length + 1)
    const key = (name ? name + '/' : '') + entry.name
    assert.match(key, /^(index\.html|[\w-]+\.(webp|txt)|assets\/[\w-]+\.(js|css|woff2|webp))$/)
    files[key] = new Uint8Array(readFileSync(dir + '/' + key))
  }
  assert.ok(files['index.html'])
  return files
}

const web = readBuild('dist')
for (const [dir, tag] of [
  ['dist', 'web'],
  ['dist', 'itch'],
  ['dist', 'coolmath'],
  ['dist-gamepix', 'gamepix'],
  ['dist-crazygames', 'crazygames'],
]) {
  const files = dir === 'dist' ? Object.assign(Object.create(null),web) : readBuild(dir)
  if (tag === 'itch' || tag === 'coolmath') {
    const meta = tag === 'itch'
      ? '<meta name="author" content="Finnvek">'
      : '<meta name="referrer" content="no-referrer">'
    const html = Buffer.from(files['index.html']).toString()
    files['index.html'] = new TextEncoder().encode(html.replace('</head>', meta + '</head>'))
  }
  const code = Object.entries(files).filter(([k]) => /\.(html|js|css)$/.test(k))
    .map(([, v]) => Buffer.from(v).toString()).join('')
  assert.equal(code.includes('integration.gamepix.com'), tag === 'gamepix')
  assert.equal(code.includes('sdk.crazygames.com'), tag === 'crazygames')
  const zip = 'bubble-breakaway-' + tag + '.zip'
  writeFileSync(zip, zipSync(files, { level: 9 }))
  const bytes = readFileSync(zip)
  assert.deepEqual(unzipSync(bytes), files)
  console.log(
    zip,
    bytes.length,
    'bytes, unpacked',
    Object.values(files).reduce((n, f) => n + f.length, 0),
    Object.keys(files),
  )
}
