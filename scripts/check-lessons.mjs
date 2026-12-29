// Checks the code of lessons that cannot run alone, because it is a part of a larger application.
// Usage: npm run test:lessons [lesson-id]     Needs: Java 21+ and Maven for the Java lessons, Docker for the databases, Git.
// The parts that a lesson leaves out are in tests/lessons/. The results go to content/_checked.json, and the site shows them.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { codeHash, parseContent } from './yaml.mjs'
import { javaFile } from './java-parts.mjs'

const root = path.resolve(import.meta.dirname, '..'), here = path.join(root, 'tests/lessons'), OUT = path.join(root, 'content/_checked.json')
const only = process.argv[2], results = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {}
const topics = path.join(root, 'content/topics'), lessons = new Map(fs.readdirSync(topics, { recursive: true }).filter((f) => f.endsWith('.yaml')).map((f) => parseContent(fs.readFileSync(path.join(topics, f), 'utf8'))).map((l) => [l.id, l]))
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lessons-')), bad = [], today = new Date().toISOString().slice(0, 10)
const sh = (cmd, args, opts = {}) => { const p = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1e8, ...opts }); return { ok: p.status === 0, out: p.stdout ?? '', err: (p.stderr ?? '').split('\n').filter((l) => !l.startsWith('Picked up')).join('\n') || String(p.error ?? '') } }
const pass = (id, how, on) => { const h = codeHash(lessons.get(id).example.code.source), old = results[id]; results[id] = old?.hash === h && old.how === how && old.on === on ? old : { how, on, hash: h, date: today } }
const fail = (id, text) => { bad.push(`${id}: ${text}`); delete results[id] }

// Java: every lesson becomes one class. All are compiled together with the real libraries, then the checks of each one run.
const fixtures = fs.readdirSync(path.join(here, 'java')).filter((f) => /^[a-z]/.test(f)).map((f) => f.replace('.java', '')).filter((id) => !only || id === only)
if (fixtures.length) {
  const src = path.join(tmp, 'src'), out = path.join(tmp, 'out'), names = []; fs.mkdirSync(src); fs.mkdirSync(out)
  fs.copyFileSync(path.join(here, 'java/Shared.java'), path.join(src, 'Shared.java'))
  for (const id of fixtures) {
    if (lessons.get(id)?.example.code?.lang !== 'java') { bad.push(`${id}: no Java example with this id`); continue }
    const name = `L_${id.replace(/-/g, '_')}`; names.push(id); fs.writeFileSync(path.join(src, `${name}.java`), javaFile(name, lessons.get(id).example.code.source, fs.readFileSync(path.join(here, `java/${id}.java`), 'utf8')))
  }
  const cp = path.join(tmp, 'cp.txt'), mvn = sh('mvn', ['-q', '-B', 'dependency:build-classpath', `-Dmdep.outputFile=${cp}`], { cwd: here })
  if (!mvn.ok) { console.error(mvn.out.slice(-1500), mvn.err.slice(-1500)); process.exit(1) }
  const libs = fs.readFileSync(cp, 'utf8').trim(), files = fs.readdirSync(src).map((f) => path.join(src, f))
  const javac = sh('javac', ['-parameters', '-proc:none', '-nowarn', '-Xmaxerrs', '400', '-d', out, '-cp', libs, ...files])
  if (!javac.ok) {
    const errors = {}; for (const m of javac.err.matchAll(/L_(\w+)\.java:(\d+): error: (.*(?:\n(?!\/).*){0,4})/g)) (errors[m[1].replace(/_/g, '-')] ??= []).push(`line ${m[2]}: ${m[3]}`)
    for (const [id, e] of Object.entries(errors)) fail(id, `does not compile\n   ${e.slice(0, only ? 20 : 4).join('\n   ')}`)
    if (!Object.keys(errors).length) bad.push(javac.err.slice(0, 2000))
    if (only) console.log(fs.readFileSync(path.join(src, `L_${only.replace(/-/g, '_')}.java`), 'utf8'))
  } else {
    const run = sh('java', ['-XX:+EnableDynamicAgentLoading', '-cp', `${out}:${libs}`, 'lessons.Shared', ...names.map((id) => `L_${id.replace(/-/g, '_')}`)])
    for (const id of names) {
      const line = run.out.split('\n').find((l) => l.startsWith(`@L_${id.replace(/-/g, '_')} `))?.split(' ').slice(1).join(' ') ?? `no result ${run.err.slice(0, 500)}`
      if (line === 'ran') pass(id, 'run', 'Java 21'); else if (line === 'compiled') pass(id, 'compiled', 'Java 21'); else fail(id, line.replaceAll('\\n', '\n   '))
    }
  }
}

// The other languages: a small script for each lesson. "LESSON" stands for the code of the lesson.
const { others, startAll } = await import('../tests/lessons/others.mjs')
if (!only) startAll()
for (const [id, check] of Object.entries(others)) {
  if (only && id !== only) continue
  const code = lessons.get(id)?.example.code; if (!code) { bad.push(`${id}: no example with this id`); continue }
  const dir = path.join(tmp, id); fs.mkdirSync(dir)
  try { const r = await check(code.source, { sh, dir, here }); if (r) pass(id, r.how ?? 'run', r.on); else console.log(`- ${id} skipped`) } catch (e) { fail(id, e.message.slice(0, 1500)) }
}
fs.rmSync(tmp, { recursive: true, force: true })
fs.writeFileSync(OUT, JSON.stringify(Object.fromEntries(Object.entries(results).filter(([id]) => lessons.has(id)).sort(([a], [b]) => a.localeCompare(b))), null, 1) + '\n')
const all = Object.values(results), n = (how) => all.filter((r) => r.how === how).length
console.log(`${n('run')} lessons ran, ${n('compiled')} compiled, ${bad.length} failed`)
for (const b of bad) console.log(`\n✗ ${b}`)
process.exit(bad.length ? 1 : 0)
