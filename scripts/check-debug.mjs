// Proves the debugging exercises: the program shows the error, each repair has the result that the page tells, and the window compiles.
// Usage: npm run test:debug     Needs: the .NET SDK 10. The Windows program is compiled, not started.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { parseContent } from './yaml.mjs'

const root = path.resolve(import.meta.dirname, '..'), x = parseContent(fs.readFileSync(path.join(root, 'content/debug.yaml'), 'utf8')).find((d) => d.id === 'ticket-hours')
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'debug-')), bad = []
fs.cpSync(path.join(root, 'samples', x.folder), dir, { recursive: true, filter: (f) => !/[\\/](bin|obj)$/.test(f) })
const dotnet = (...args) => { const p = spawnSync('dotnet', args, { cwd: dir, encoding: 'utf8' }); return { status: p.status, out: (p.stdout ?? '') + (p.status && !p.stdout ? p.stderr ?? p.error : '') } }
const edit = (file, from, to) => { const f = path.join(dir, file), s = fs.readFileSync(f, 'utf8'), next = s.replace(from, to); if (next === s) throw new Error(`${file} has changed, so the repair does not fit`); fs.writeFileSync(f, next) }
const expect = (name, text) => { const r = dotnet('run', '--project', 'Check').out.replace(/\r/g, '').trim(); if (r === text.trim()) console.log(`✓ ${name}`); else bad.push(`${name}\nexpected:\n${text}\ngot:\n${r}`) }

expect('the program with both mistakes', x.steps[0].output)
const app = dotnet('build', 'App', '-v', 'q'); if (app.status === 0) console.log('✓ the window compiles'); else bad.push(app.out)
edit('Database/tables.sql', /-- 2011[\s\S]*?END;\n/, ''); expect('without the trigger', x.steps[4].output_after)
edit('Core/TicketService.vb', 'For i = 1 To', 'For i = 0 To'); expect('with both repairs', x.steps[5].output_after)
fs.rmSync(dir, { recursive: true, force: true })
for (const b of bad) console.log(`✗ ${b}`)
process.exit(bad.length ? 1 : 0)
