// Runs every example of a reference or lesson that declares an `output` and compares the result.
// Usage: npm run test:examples [reference-id]     Needs: java 21+, python3, node, gcc, g++, git, bash.
// VB.NET examples also need the .NET SDK named in content/versions.yaml and are skipped without it.
// SQL examples run only when PG_URL points to an EMPTY throwaway PostgreSQL database.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFile, spawnSync } from 'node:child_process'
import { parseContent as parse } from './yaml.mjs'

const dir = path.resolve(import.meta.dirname, '../content/reference')
const only = process.argv[2]
const refs = fs.readdirSync(dir).filter((f) => !f.startsWith('_')).flatMap((f) => parse(fs.readFileSync(path.join(dir, f), 'utf8')))
const topics = path.resolve(import.meta.dirname, '../content/topics')
refs.push(...fs.readdirSync(topics, { recursive: true }).filter((f) => f.endsWith('.yaml')).map((f) => parse(fs.readFileSync(path.join(topics, f), 'utf8'))).filter((l) => l.example.code).map((l) => ({ id: l.id, example: l.example.code })))
const env = { DOTNET_NOLOGO: '1', DOTNET_CLI_TELEMETRY_OPTOUT: '1', ...process.env, GIT_AUTHOR_NAME: 'x', GIT_AUTHOR_EMAIL: 'x@example.com', GIT_COMMITTER_NAME: 'x', GIT_COMMITTER_EMAIL: 'x@example.com' }

const javaClass = (src) => `import java.math.*; import java.time.*; import java.time.format.*; import java.time.temporal.*; import java.util.*; import java.util.concurrent.*; import java.util.concurrent.atomic.*; import java.util.function.*; import java.util.stream.*;
public class Main { ${src.includes('static void main(') ? src : `public static void main(String[] args) throws Exception {
${src}
}`} }`
const sqlSetup = `
DROP TABLE IF EXISTS payment, orders, customers, accounts;
CREATE TABLE customers (id INT PRIMARY KEY, name TEXT);
CREATE TABLE orders (id INT PRIMARY KEY, customer_id INT REFERENCES customers, total DECIMAL(10,2), status TEXT);
CREATE TABLE accounts (id INT PRIMARY KEY, balance DECIMAL(10,2));
INSERT INTO customers VALUES (1,'Asha'),(2,'Ravi'),(3,'Neha');
INSERT INTO orders VALUES (1,1,40,'PAID'),(2,2,25,'OPEN'),(3,1,60,'PAID');
INSERT INTO accounts VALUES (1,500),(2,200);`
const run = {
  java: ['Main.java', javaClass, 'java Main.java'],
  python: ['main.py', (s) => s, 'python3 main.py'],
  javascript: ['main.mjs', (s) => s, 'node main.mjs'],
  c: ['main.c', (s) => s, 'gcc -std=c11 -Wall -Wextra -Wno-format-truncation -Werror main.c -o m && ./m'],
  cpp: ['main.cpp', (s) => s, 'g++ -std=c++17 -Wall -Wextra -Werror main.cpp -o m && ./m'],
  bash: ['main.sh', (s) => s, 'bash -e main.sh'],
  sql: ['main.sql', (s) => `\\set QUIET on\n${sqlSetup}\n${s}`, `psql "$PG_URL" -X -q -v ON_ERROR_STOP=1 -At -F ' | ' -f main.sql 2>/dev/null`],
}
const dotnet = parse('v: "{{dotnet}}"').v
const hasDotnet = spawnSync('dotnet', ['--list-sdks'], { encoding: 'utf8' }).stdout?.split('\n').some((l) => l.startsWith(`${dotnet}.`))
const vbproj = `<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><OutputType>Exe</OutputType><TargetFramework>net${dotnet}.0</TargetFramework>
<OptionStrict>On</OptionStrict><InvariantGlobalization>false</InvariantGlobalization><TreatWarningsAsErrors>true</TreatWarningsAsErrors></PropertyGroup></Project>`
const tidy = (s) => s.split('\n').map((l) => l.trimEnd()).join('\n').trim()
let ok = 0, skipped = 0
const bad = [], vb = []
for (const r of refs) {
  const e = r.example
  if (!e?.output || (only && only !== r.id)) continue
  if (e.lang === 'vb') { if (hasDotnet) vb.push(r); else skipped++; continue }
  if (!run[e.lang]) { bad.push(`${r.id}: cannot run ${e.lang}`); continue }
  if (e.lang === 'sql' && !process.env.PG_URL) { skipped++; continue }
  // Examples that use a package from PyPI run only where it is installed.
  const needs = e.lang === 'python' && e.source.match(/^(?:import|from) (pandas|fastapi|pytest|httpx|pydantic)/m)?.[1]
  if (needs && spawnSync('python3', ['-c', `import ${needs}`]).status) { skipped++; continue }
  const [file, wrap, cmd] = run[e.lang]
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'techunfold-'))
  fs.writeFileSync(path.join(tmp, file), wrap(e.source))
  const p = spawnSync('bash', ['-c', cmd], { cwd: tmp, env, encoding: 'utf8', timeout: 60_000 })
  if (p.status === 0 && tidy(p.stdout) === tidy(e.output)) ok++
  else bad.push(`${r.id}: expected\n${tidy(e.output)}\n  got (exit ${p.status})\n${tidy(p.stdout)}\n${p.stderr.split('\n').filter((l) => !l.startsWith('Picked up')).slice(0, 6).join('\n')}`)
  fs.rmSync(tmp, { recursive: true, force: true })
}
// Each VB.NET example is its own small project. Four are built at the same time.
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let r; (r = vb.shift());) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'techunfold-'))
    fs.writeFileSync(path.join(tmp, 'app.vbproj'), vbproj); fs.writeFileSync(path.join(tmp, 'Program.vb'), r.example.source)
    const [code, out] = await new Promise((done) => execFile('dotnet', ['run'], { cwd: tmp, env, timeout: 120_000 }, (e, stdout) => done([e?.code ?? 0, stdout])))
    if (code === 0 && tidy(out) === tidy(r.example.output)) ok++
    else bad.push(`${r.id}: expected\n${tidy(r.example.output)}\n  got (exit ${code})\n${tidy(out).slice(0, 1500)}`)
    fs.rmSync(tmp, { recursive: true, force: true })
  }
}))
console.log(`${ok} examples give the documented output, ${bad.length} do not, ${skipped} skipped (no PG_URL, .NET SDK or Python package)`)
for (const b of bad) console.log('\n✗ ' + b)
process.exit(bad.length ? 1 : 0)
