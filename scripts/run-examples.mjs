// Runs every Quick Reference example that declares an `output` and compares the result.
// Usage: npm run test:examples [reference-id]     Needs: java 21+, python3, node, gcc, g++, git, bash.
// SQL examples run only when PG_URL points to an EMPTY throwaway PostgreSQL database.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { parse } from 'yaml'

const dir = path.resolve(import.meta.dirname, '../content/reference')
const only = process.argv[2]
const refs = fs.readdirSync(dir).filter((f) => !f.startsWith('_')).flatMap((f) => parse(fs.readFileSync(path.join(dir, f), 'utf8')))
const env = { ...process.env, GIT_AUTHOR_NAME: 'x', GIT_AUTHOR_EMAIL: 'x@example.com', GIT_COMMITTER_NAME: 'x', GIT_COMMITTER_EMAIL: 'x@example.com' }

const javaClass = (src) => `import java.math.*; import java.util.*; import java.util.concurrent.*; import java.util.concurrent.atomic.*; import java.util.function.*; import java.util.stream.*;
public class Main { public static void main(String[] args) throws Exception {
${src}
} }`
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
const tidy = (s) => s.split('\n').map((l) => l.trimEnd()).join('\n').trim()
let ok = 0, skipped = 0
const bad = []
for (const r of refs) {
  const e = r.example
  if (!e?.output || (only && only !== r.id)) continue
  if (!run[e.lang]) { bad.push(`${r.id}: cannot run ${e.lang}`); continue }
  if (e.lang === 'sql' && !process.env.PG_URL) { skipped++; continue }
  const [file, wrap, cmd] = run[e.lang]
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'techpath-'))
  fs.writeFileSync(path.join(tmp, file), wrap(e.source))
  const p = spawnSync('bash', ['-c', cmd], { cwd: tmp, env, encoding: 'utf8', timeout: 60_000 })
  if (p.status === 0 && tidy(p.stdout) === tidy(e.output)) ok++
  else bad.push(`${r.id}: expected\n${tidy(e.output)}\n  got (exit ${p.status})\n${tidy(p.stdout)}\n${p.stderr.split('\n').filter((l) => !l.startsWith('Picked up')).slice(0, 6).join('\n')}`)
  fs.rmSync(tmp, { recursive: true, force: true })
}
console.log(`${ok} examples give the documented output, ${bad.length} do not, ${skipped} skipped (no PG_URL)`)
for (const b of bad) console.log('\n✗ ' + b)
process.exit(bad.length ? 1 : 0)
