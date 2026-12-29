// Types the queries of tests/search.yaml into the real search. Usage: npm run test:search
import fs from 'node:fs'
import path from 'node:path'
import { createServer } from 'vite'
import { parseContent } from '../scripts/yaml.mjs'

const want = parseContent(fs.readFileSync(path.join(import.meta.dirname, 'search.yaml'), 'utf8'))
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const { search } = await vite.ssrLoadModule('/src/lib/search.ts')
const wrong = []
let count = 0
const check = (query, ok, r, expected) => { count++; if (!ok) wrong.push(`${query}: expected ${expected}, got ${r.hits.slice(0, 3).map((h) => h.title).join(' | ') || 'nothing'}`) }
for (const [part, n] of [['first', 1], ['top3', 3]]) for (const [q, title] of Object.entries(want[part])) { const r = search(q); check(q, r.hits.slice(0, n).some((h) => h.title.startsWith(title)), r, `${title} in the first ${n}`) }
for (const q of want.note) { const r = search(q); check(q, !!r.note, r, 'a note') }
for (const q of want.nothing) { const r = search(q); check(q, !r.hits.length, r, 'nothing') }
await vite.close()
if (wrong.length) { console.error(`✗ ${wrong.length} of ${count} searches\n  - ${wrong.join('\n  - ')}`); process.exit(1) }
console.log(`✓ search OK: ${count} queries`)
