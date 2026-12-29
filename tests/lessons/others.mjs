// Checks for the lessons that are not Java. Each one gets the code exactly as the lesson shows it.
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { setTimeout as wait } from 'node:timers/promises'

const need = (ok, what) => { if (!ok) throw new Error(what) }
const docker = (args, input) => { const p = spawnSync('docker', args, { encoding: 'utf8', input, maxBuffer: 1e8 }); return { ok: p.status === 0, out: p.stdout ?? '', err: p.stderr ?? '' } }
const here = import.meta.dirname, hasDocker = docker(['info']).ok, tables = (n) => fs.readFileSync(path.join(here, `db/${n}.sql`), 'utf8'), started = []
process.on('exit', () => { if (started.length) docker(['rm', '-f', ...started]) })
if (!hasDocker) console.log('Docker is not running, so the database lessons are skipped')

/** Starts a database once and waits until it answers. */
const db = (image, env, ready) => { let up; return () => (up ??= (async () => {
  const name = `lesson-${image.replace(/\W/g, '-')}-${process.pid}`, r = docker(['run', '-d', '--rm', '--name', name, ...env, image]); need(r.ok, r.err); started.push(name)
  for (let i = 0, good = 0; i < 90; i++) { await wait(1000); good = docker(['exec', name, ...ready]).ok ? good + 1 : 0; if (good === 3) return name }
  throw new Error(`${image} did not start`)
})()) }
const MY = 'mysql:8.4', PG = 'pgvector/pgvector:pg17', TS = 'timescale/timescaledb:latest-pg17', MO = 'mongo:8', NE = 'neo4j:5', ES = 'elasticsearch:9.2.3'
const mysqlUp = db(MY, ['-e', 'MYSQL_ROOT_PASSWORD=x'], ['mysql', '-h127.0.0.1', '-uroot', '-px', '-e', 'select 1']), pgUp = db(PG, ['-e', 'POSTGRES_PASSWORD=x'], ['psql', '-h', '127.0.0.1', '-U', 'postgres', '-c', 'select 1']), tsUp = db(TS, ['-e', 'POSTGRES_PASSWORD=x'], ['psql', '-h', '127.0.0.1', '-U', 'postgres', '-c', 'select 1'])
const mongoUp = db(MO, [], ['mongosh', '--quiet', '--eval', 'db.runCommand({ping:1})']), neoUp = db(NE, ['-e', 'NEO4J_AUTH=none'], ['cypher-shell', 'RETURN 1']), esUp = db(ES, ['-e', 'discovery.type=single-node', '-e', 'xpack.security.enabled=false', '-e', 'cluster.routing.allocation.disk.threshold_enabled=false', '-e', 'ES_JAVA_OPTS=-Xms512m -Xmx512m'], ['curl', '-sf', 'localhost:9200'])
/** All databases start at the same time, because each one needs a while. */
export const startAll = () => { if (hasDocker) for (const up of [mysqlUp, pgUp, tsUp, mongoUp, neoUp, esUp]) up().catch(() => {}) }
let n = 0
/** Each lesson gets an own, empty database. Returns the rows as text. */
const mysql = async (sql, force) => { const c = await mysqlUp(), d = `t${++n}`, r = docker(['exec', '-i', c, 'mysql', '-uroot', '-px', '-N', ...(force ? ['--force'] : [])], `CREATE DATABASE ${d}; USE ${d};\n${sql}`); r.err = r.err.replace(/.*Using a password.*\n/, ''); need(force || r.ok, r.err); return force ? r : r.out }
const pgIn = (up) => async (sql) => { const c = await up(), d = `t${++n}`; docker(['exec', c, 'createdb', '-U', 'postgres', d]); const r = docker(['exec', '-i', c, 'psql', '-U', 'postgres', '-d', d, '-v', 'ON_ERROR_STOP=1', '-qAt', '-F', '\t'], sql); need(r.ok, r.err); return r.out }
const postgres = pgIn(pgUp), timescale = pgIn(tsUp), same = (want, got) => need(want === got.trim(), `expected:\n${want}\ngot:\n${got.trim()}`)
const D = (check) => (hasDocker ? check : async () => null), pgParams = (s, v) => Object.entries(v).reduce((a, [k, x]) => a.replaceAll(`:${k}`, x), s)

export const others = {
  'json-api': async (code) => {
    const box = {}, run = async (reply) => { globalThis.fetch = async (url, o) => (box.sent = { url, ...o }, reply); globalThis.document = { querySelector: () => box }; await new (Object.getPrototypeOf(async () => {}).constructor)(code)() }, old = globalThis.fetch
    await run(new Response('{"number":"TCK-103"}', { status: 201 })); same('TCK-103 was created', box.textContent); same('{"title":"Correct tax rounding on invoices","owner":"meera"}', box.sent.body)
    for (const [body, want] of [['{"detail":"The title is missing"}', 'The title is missing'], ['<html>', 'Request failed (502)']]) { let m; await run(new Response(body, { status: 502 })).catch((e) => { m = e.message }); same(want, m ?? 'no error') }
    globalThis.fetch = old; delete globalThis.document; return { on: `Node.js ${process.versions.node.split('.')[0]}` }
  },
  'git-github': async (code, { sh, dir }) => git(code, sh, dir, 'mkdir -p smartdesk/src/main/java/com/example/smartdesk smartdesk/src/test smartdesk/target; cd smartdesk; echo x > src/main/java/com/example/smartdesk/Ticket.java; echo x > src/test/T.java; echo x > pom.xml; echo secret > .env; echo x > target/a; cd ..', 'test "$(git ls-tree -r --name-only origin/main | tr "\\n" " ")" = ".gitignore pom.xml src/main/java/com/example/smartdesk/Ticket.java src/test/T.java "'),
  'branching-merging': async (code, { sh, dir }) => {
    const f = 'src/main/java/com/example/smartdesk/TicketController.java', [first, second] = code.split(/^# CONFLICT.*$/m); need(second, 'the CONFLICT line is missing')
    const [before, rebase] = first.split(/^(?=git rebase )/m), start = `git clone -q https://github.com/YOUR-USER/smartdesk.git . ; mkdir -p src/main/java/com/example/smartdesk; echo base > ${f}; git add .; git commit -qm base; git push -qu origin main; mvn() { test "$1" = verify; }`
    const change = `echo new >> ${f}\ngit add src`, other = `( git clone -q https://github.com/YOUR-USER/smartdesk.git ../other && cd ../other && echo other >> ${f} && git commit -qam other && git push -q )`
    return git(before.replace('git add src', change).replace(/^# main has moved/m, `${other}\n# main has moved`) + `! ${rebase.trim()}\ngrep -q '<<<<<<<' ${f}\nprintf 'base\\nother\\nnew\\n' > ${f}\n` + second, sh, path.join(dir, 'w'), start, `test "$(git show origin/feature/submit-review:${f} | tr '\\n' ' ')" = "base other new " && test "$(git rev-list --merges --count HEAD)" = 0`)
  },
  'relational-databases': D(async (s) => { const r = await mysql(s, true); need(/ERROR 1452.*foreign key/.test(r.err) && r.err.trim().split('\n').length === 1, r.err || 'the last INSERT was accepted'); return { on: 'MySQL 8.4' } }),
  'sql-revision': D(async (s) => { for (const run of [mysql, postgres]) same('ravi\t4\t2026-01-01 00:00:00', await run(`${tables('tickets')}\nINSERT INTO ticket (id, number, title, state, owner, created_at) VALUES (11,'TCK-111','a','OPEN','ravi','2026-01-01'),(12,'TCK-112','b','OPEN','ravi','2026-01-02'),(13,'TCK-113','c','OPEN','ravi','2026-01-03');\n${s}`)); return { on: 'MySQL 8.4 and PostgreSQL 17' } }),
  postgresql: D(async (s) => { const [a, b] = s.split('-- Three sections'); need(b, 'the comment changed'); same('SKU-015\tBasic T-shirt\nTG-07\tx', await postgres(`${a.replace('-- Products made of cotton', `INSERT INTO product VALUES ('SKU-015','Basic T-shirt','{"material":"cotton","weightGrams":180}'),('SKU-040','Laptop 14','{"memoryGb":16}');`)}\nINSERT INTO guide_section (doc, body, embedding) VALUES ('TG-07','x','[0.1,0.8,0.3]');\n-- Three sections${b}`)); return { on: 'PostgreSQL 17 with pgvector' } }),
  'tables-joins': D(async (s) => { for (const run of [mysql, postgres]) same('TCK-102\tUpdate checkout page layout\tTechnical Review\tlee\t2026-02-20 10:00:00\nTCK-103\tOPEN', await run(tables('tickets') + s)); return { on: 'MySQL 8.4 and PostgreSQL 17' } }),
  indexing: D(async (s) => { const out = await mysql(`${tables('tickets')}\n${s}\nINSERT INTO ticket (id, number, title, state, owner) WITH RECURSIVE r AS (SELECT 200 i UNION ALL SELECT i+1 FROM r WHERE i < 1100) SELECT i, CONCAT('T-', i), 'x', IF(i % 20 = 0, 'OPEN', 'RESOLVED'), 'ravi' FROM r; ANALYZE TABLE ticket;\n${s.split('-- 2.')[0]}`), last = out.trim().split('\n').at(-1); need(/idx_ticket_state_updated/.test(last) && !/filesort/.test(last), `the index is not used: ${last}`); return { on: 'MySQL 8.4' } }),
  normalisation: D(async (s) => { const pre = `CREATE TABLE app_user (username VARCHAR(50) PRIMARY KEY, display_name VARCHAR(100), email VARCHAR(100)); CREATE TABLE ticket (id BIGINT PRIMARY KEY); CREATE TABLE product (number VARCHAR(40) PRIMARY KEY); CREATE TABLE ticket_import (number VARCHAR(20), title VARCHAR(200), owner VARCHAR(50), owner_email VARCHAR(100), products VARCHAR(200)); INSERT INTO ticket_import VALUES ('TCK-103','a','meera','meera@example.com','SKU-200,SKU-015'),('TCK-101','a','ravi','ravi@example.com',''),('TCK-102','a','ravi','r@example.com','');\n`; for (const run of [mysql, postgres]) same('ravi\t2', await run(pre + s)); return { on: 'MySQL 8.4 and PostgreSQL 17' } }),
  mongodb: D(async (code) => { const c = await mongoUp(), r = docker(['exec', '-i', c, 'mongosh', '--quiet', 'shop'], code); need(!/Error/.test(r.out + r.err) && /productNumber: 'SKU-015', name: 'Basic T-shirt'/.test(r.out) && /_id: 'cotton', products: 1/.test(r.out), r.out + r.err); return { on: 'MongoDB 8' } }),
  'document-databases': D(async (code) => { const c = await mongoUp(), r = docker(['exec', '-i', c, 'mongosh', '--quiet', 'docs'], `print(db.p.insertMany(${JSON.stringify(JSON.parse(code))}).acknowledged, db.p.countDocuments({'attributes.memoryGb': 16}))`); need(/true 1/.test(r.out), r.out + r.err); return { on: 'MongoDB 8' } }),
  'vector-databases': D(async (s) => { const rows = (await postgres(s)).trim().split('\n').map((x) => x.split('\t')); same('TG-07,TG-03', rows.map((x) => x[0]).join()); return { on: 'PostgreSQL 17 with pgvector' } }),
  'embeddings-storage': D(async (s) => { const v = `'${JSON.stringify(Array(1024).fill(0.1))}'`; same('TG-07\tC\t4.2\tx', await postgres(pgParams(s.replace('-- The backend', `INSERT INTO doc_chunk VALUES ('a','TG-07','C','4.2','x','h','all','embed-model-v1',${v}),('b','TG-08','C','1','secret','h','ticket-board','embed-model-v1',${v});\n-- The backend`), { groups_of_user: "'{all}'::text[]", question_vector: v }))); return { on: 'PostgreSQL 17 with pgvector' } }),
  'rag-vector-databases': D(async (s) => { const v = `'${JSON.stringify(Array(1536).fill(0.1))}'`; same('a\t4.2\t7\tx\t1', await postgres(pgParams(s.replace('-- Online', `INSERT INTO doc_chunk VALUES ('a','TG-07',4,'4.2',7,'all','x',${v}),('b','TG-08',1,'1',1,'board','secret',${v});\n-- Online`), { user_groups: "'{all}'::text[]", question_vector: v }))); return { on: 'PostgreSQL 17 with pgvector' } }),
  elasticsearch: D(async (code) => {
    const c = await esUp(), call = (m, p, b) => { const r = docker(['exec', '-i', c, 'curl', '-s', '-X', m, `localhost:9200${p}`, '-H', 'Content-Type: application/json', '-d', '@-'], b); return JSON.parse(r.out) }, at = new Date().toISOString(), k = { type: 'keyword' }
    call('PUT', '/logs', JSON.stringify({ mappings: { properties: { level: k, ticketNumber: k, server: k, message: { type: 'text' }, '@timestamp': { type: 'date' } } } }))
    for (const t of ['TCK-102', 'TCK-103']) call('POST', '/logs/_doc?refresh=true', JSON.stringify({ level: 'ERROR', ticketNumber: t, server: 'app-1', message: 'WF-2041: Task assignee is disabled', '@timestamp': at }))
    const r = call('POST', '/logs/_search', code); need(r.hits?.total.value === 1 && r.aggregations.per_server.buckets[0].key === 'app-1', JSON.stringify(r).slice(0, 600)); return { on: 'Elasticsearch 9' }
  }),
  'full-text-search': D(async (s) => { const [my, pg] = s.split('-- PostgreSQL'), rows = "INSERT INTO guide_section VALUES (1,'TG-07','4.2 Disabled assignee','The assignee is disabled.'),(2,'TG-03','2.1 Reset a password','Use the login page.'),(3,'TG-04','Printing','Choose a printer.');", t = `CREATE TABLE guide_section (id INT PRIMARY KEY, doc VARCHAR(20), title VARCHAR(200), body TEXT); ${rows}\n`; need(/^TG-07\t4\.2 Disabled assignee\t0?\.?\d/.test(await mysql(t + my)), 'MySQL result'); same('TG-07\t4.2 Disabled assignee', await postgres(t + pg)); return { on: 'MySQL 8.4 and PostgreSQL 17' } }),
  'graph-databases': D(async (s) => {
    const [cy, sql] = s.split('-- SQL (MySQL 8 or PostgreSQL)'), t = "CREATE TABLE package_link (parent_name VARCHAR(50), child_name VARCHAR(50)); INSERT INTO package_link VALUES ('http-client','tls-utils'),('payments','http-client'),('shop','payments'),('shop','http-client');\n"
    for (const run of [mysql, postgres]) { const rows = (await run(t + sql)).trim().split('\n').sort().join(); same('http-client\t1,payments\t2,shop\t2', rows) }
    const c = await neoUp(), r = docker(['exec', '-i', c, 'cypher-shell', '--format', 'plain'], `CREATE (t:Package {name:'tls-utils'}), (h:Package {name:'http-client'})-[:USES]->(t), (:Package {name:'payments'})-[:USES]->(h);\n${cy}`); need(/"http-client", 1\n"payments", 2/.test(r.out), r.out + r.err); return { on: 'Neo4j 5, MySQL 8.4 and PostgreSQL 17' }
  }),
  'time-series-databases': D(async (s) => { const [a, b] = s.split('-- Average and p95'), out = await timescale(`${a}\nINSERT INTO api_timing SELECT now() - i * INTERVAL '10 seconds', 'app-1', '/api/tickets', 100 + i % 10 FROM generate_series(1, 100) i;\n-- Average and p95${b}`); need(/app-1\t10\d/.test(out), out); return { on: 'TimescaleDB on PostgreSQL 17' } }),
  'token-cost-monitoring': D(async (s) => {
    const t = "CREATE TABLE model_price (model VARCHAR(20), input_price DECIMAL(10,2), output_price DECIMAL(10,2)); INSERT INTO model_price VALUES ('m', 3, 15); CREATE TABLE llm_usage (feature VARCHAR(20), prompt_version VARCHAR(10), model VARCHAR(20), input_tokens INT, output_tokens INT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP); INSERT INTO llm_usage (feature, prompt_version, model, input_tokens, output_tokens) VALUES ('chat','v5','m',900000,100000),('chat','v5','m',900000,100000),('chat','v4','m',300000,100000);\n"
    for (const run of [mysql, postgres]) same('chat\tv5\t2\t900000\t100000\t8.40\nchat\tv4\t1\t300000\t100000\t2.40', (await run(t + s)).replace(/\.0+(?=\t)/g, '')); return { on: 'MySQL 8.4 and PostgreSQL 17' }
  }),
}

/** Runs a Git lesson. A folder on this computer takes the place of GitHub. */
function git(code, sh, dir, before, after) {
  fs.mkdirSync(dir, { recursive: true }); const hub = path.join(dir, '../hub.git'); fs.rmSync(hub, { recursive: true, force: true })
  const env = { PATH: process.env.PATH, HOME: path.dirname(dir), GIT_EDITOR: 'true', GIT_PAGER: 'cat', GIT_CONFIG_COUNT: '4', GIT_CONFIG_KEY_0: `url.${hub}.insteadOf`, GIT_CONFIG_VALUE_0: 'https://github.com/YOUR-USER/smartdesk.git', GIT_CONFIG_KEY_1: 'user.name', GIT_CONFIG_VALUE_1: 'Example', GIT_CONFIG_KEY_2: 'user.email', GIT_CONFIG_VALUE_2: 'user@example.com', GIT_CONFIG_KEY_3: 'init.defaultBranch', GIT_CONFIG_VALUE_3: 'main' }
  const r = sh('bash', ['-e', '-c', `git init -q --bare -b main '${hub}'\n${before}\n${code}\n${after}`], { cwd: dir, env }); need(r.ok, r.err.slice(-900) + r.out.slice(-600)); return { on: 'Git' }
}
