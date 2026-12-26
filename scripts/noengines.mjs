import { build } from 'vite'
import { zipSync } from 'fflate'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'

const portal = 'distribution/lagoon/noengines/'
const project = JSON.parse(readFileSync(portal + 'project.json', 'utf8'))
const files = {}
for (const name of readdirSync('public')) files[name] = readFileSync('public/' + name)
const result = await build({ mode: 'noengines', base: './', build: { write: false } })
for (const part of result.output) {
  files[part.fileName] = Buffer.from(part.type === 'chunk' ? part.code : part.source)
}
// Load the player-provided script before the game module.
files['index.html'] = Buffer.from(files['index.html'].toString().replace('</head>',
  '  <script src=".no-engines-v1.js"></script>\n    <script src="bridge.js"></script>\n  </head>'))
files['bridge.js'] = readFileSync('distribution/noengines/bridge.js')
project.files = Object.keys(files)
for (const name of [project.cover, project.banner]) files[name] = readFileSync(portal + name)
files['project.json'] = Buffer.from(JSON.stringify(project))
writeFileSync('bubble-breakaway-noengines-lagoon.zip', zipSync(files, { level: 9 }))
