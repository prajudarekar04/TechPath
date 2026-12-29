// Runs the code samples of content/evolution/*.yaml in the real versions and writes the results to content/evolution/_checks.json.
// Usage: node scripts/check-versions.mjs [technology …]      Needs Docker for most technologies, the newest .NET SDK (DOTNET=path) for
// dotnet and vbnet, Maven for spring-boot and npm for angular. Not part of the normal build: run it after a sample has changed.
//
// For every sample four things are tried: the old and the new code, each in the version before the change and in the version with the change.
import { execFile, spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { parseContent } from './yaml.mjs'

const root = path.resolve(import.meta.dirname, '../content/evolution'), OUT = path.join(root, '_checks.json')
const work = process.env.WORK ?? path.join(os.tmpdir(), 'techunfold-versions')
fs.mkdirSync(work, { recursive: true })
const run = (cmd, args, { input, ...o } = {}) => new Promise((done) => {
  const p = execFile(cmd, args, { timeout: 240_000, maxBuffer: 1e7, ...o }, (e, out, err) => done({ ok: !e, out, err: `${err}\n${out}`.replace(/\x1b\[\d*m/g, '') }))
  if (input !== undefined) { p.stdin.on('error', () => {}); p.stdin.end(input) }
})
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let nr = 0
const folder = (files) => { const d = path.join(work, `j${process.pid}-${nr++}`); for (const [f, t] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), t) } fs.chmodSync(d, 0o777); return d }
const inImage = async (image, files, cmd) => { const d = folder(files), r = await run('docker', ['run', '--rm', '--network', 'none', '-v', `${d}:/w`, '-w', '/w', image, 'sh', '-c', cmd]); fs.rmSync(d, { recursive: true, force: true }); return r }

/** Starts a database once per version. `sql` sends a script to it and starts with an empty database each time. */
const servers = new Map()
async function server(image, args, ready) {
  if (!servers.has(image)) servers.set(image, (async () => {
    const id = await new Promise((done) => { let s = ''; const p = spawn('docker', ['run', '-d', '--rm', ...args, image]); p.stdout.on('data', (d) => { s += d }); p.on('close', () => done(s.trim())) })
    for (let i = 0; i < 100; i++) { if ((await run('docker', ['exec', '-i', id, 'sh', '-c', ready[0]], { input: ready[1] ?? '' })).ok) return id; await sleep(3000) }
    throw new Error(`${image} does not start`)
  })())
  return servers.get(image)
}
const DOTNET = process.env.DOTNET ?? 'dotnet'
const project = (ext, target, extra) => `<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><OutputType>Exe</OutputType><TargetFramework>${target}</TargetFramework><ImplicitUsings>disable</ImplicitUsings><NuGetAudit>false</NuGetAudit><CheckEolTargetFramework>false</CheckEolTargetFramework><SatelliteResourceLanguages>en</SatelliteResourceLanguages><TreatWarningsAsErrors>false</TreatWarningsAsErrors>${extra}</PropertyGroup><ItemGroup>${target === 'net48' ? '<PackageReference Include="Microsoft.NETFramework.ReferenceAssemblies" Version="1.0.3" /><Reference Include="System.Web" />' : ''}</ItemGroup></Project>`
async function build(files) {
  const d = folder(files), r = await run(DOTNET, ['build', '-v', 'q', '--nologo'], { cwd: d, env: { ...process.env, DOTNET_CLI_TELEMETRY_OPTOUT: '1', DOTNET_NOLOGO: '1', MSBUILDDISABLENODEREUSE: '1' } })
  fs.rmSync(d, { recursive: true, force: true }); return { ...r, out: '' }
}

const RUNNERS = {
  java: { error: /error: .+(?:(?:\n.*){2}\n\s+symbol:.+)?|Exception.+/, slots: 4, at: (v) => ({ 9: 'azul/zulu-openjdk:9', 10: 'azul/zulu-openjdk:10', 14: 'azul/zulu-openjdk:14', 15: 'azul/zulu-openjdk:15', 22: 'azul/zulu-openjdk:22' })[v] ?? `eclipse-temurin:${v}-jdk`,
    run: (image, c, code, v) => {
      const imports = ['java.util.*', 'java.util.function.*', 'java.util.stream.*', 'java.util.concurrent.*', 'java.time.*', 'java.net.*', ...(+v >= 11 ? ['java.net.http.*'] : [])].map((i) => `import ${i};`).join('\n')
      const text = c.file ? code : `${imports}\nclass Main {\n${c.member ? `${c.setup ?? ''}\n${code}\n` : ''}public static void main(String[] args) throws Exception {\n${c.member ? '' : `${c.setup ?? ''}\n${code}`}\n}}`
      return inImage(image, { 'Main.java': text }, 'javac Main.java && java Main')
    } },
  python: { error: /^\w*(?:Error|Exception)\b.*$/m, slots: 4, at: (v) => `python:${v}-slim`, run: (image, c, code) => inImage(image, { 'main.py': `${c.setup ?? ''}\n${code}` }, 'python main.py') },
  node: { error: /^\w*(?:Error|TypeError)\b.*$|^\w+Error: .*$/m, slots: 4, at: (v) => `node:${v}-slim`, run: (image, c, code) => inImage(image, { [c.commonjs ? 'main.cjs' : 'main.mjs']: `${c.setup ?? ''}\n${code}` }, `node ${c.commonjs ? 'main.cjs' : 'main.mjs'}`) },
  dotnet: { error: /error CS\d+: Feature .+?(?= \[\/)|error CS\d+: .+?(?= \[\/)/, slots: 3, at: (v) => ({ 4.8: 'net48', 3.1: 'netcoreapp3.1' })[v] ?? `net${v}.0`,
    run: (target, c, code) => {
      const use = 'using System; using System.IO; using System.Linq; using System.Collections.Generic;\n'
      return build({ 'app.csproj': project('cs', target, ''), 'Main.cs': c.file ? code : c.member ? `${use}${c.setup ?? ''}\n${code}` : `${use}class Program { static void Main() {\n${c.setup ?? ''}\n${code}\n} }`, ...(c.file || c.member ? { 'Start.cs': 'class Program { static void Main() { } }' } : {}) })
    } },
  vbnet: { error: /error BC\d+: [^[]+/, slots: 3, at: (v) => v,
    run: (v, c, code) => build({ 'app.vbproj': project('vb', 'net48', `<LangVersion>${v === '17' || +v > 17 ? 'latest' : v}</LangVersion><MyType>Empty</MyType><OptionStrict>On</OptionStrict><RootNamespace></RootNamespace><GenerateAssemblyInfo>false</GenerateAssemblyInfo><GenerateTargetFrameworkAttribute>false</GenerateTargetFrameworkAttribute>`),
      'Main.vb': `Imports System\nImports System.Linq\nImports System.Threading\nImports System.Threading.Tasks\nImports System.Collections.Generic\nImports Microsoft.VisualBasic\nClass Ticket\n${c.member ? `${c.setup ?? ''}\n${code}` : ''}\nEnd Class\nModule Program\nSub Main()\n${c.member ? '' : `${c.setup ?? ''}\n${code}`}\nEnd Sub\nEnd Module` }) },
  mysql: { error: /ERROR .+/, slots: 1, at: (v) => `mysql:${v}`,
    run: async (image, c, code) => {
      const id = await server(image, ['-e', 'MYSQL_ROOT_PASSWORD=Test_1234'], ['mysql -h127.0.0.1 -uroot -pTest_1234 -e "select 1"'])
      return run('docker', ['exec', '-i', id, 'mysql', '-h127.0.0.1', '-uroot', '-pTest_1234'], { input: `DROP DATABASE IF EXISTS t; CREATE DATABASE t; USE t;\n${c.setup ?? ''}\n${code}` })
    } },
  postgresql: { error: /ERROR:.+/, slots: 1, at: (v) => `postgres:${v}-alpine`,
    run: async (image, c, code) => {
      const id = await server(image, ['-e', 'POSTGRES_PASSWORD=x'], ['psql -h 127.0.0.1 -U postgres -c "select 1"'])
      await run('docker', ['exec', '-i', id, 'psql', '-U', 'postgres'], { input: 'DROP DATABASE IF EXISTS t;\nDROP ROLE IF EXISTS app;\nCREATE DATABASE t;' })
      return run('docker', ['exec', '-i', id, 'psql', '-U', 'postgres', '-v', 'ON_ERROR_STOP=1', '-q', 't'], { input: `${c.setup ?? ''}\n${code}` })
    } },
  oracle: { error: /ORA-\d+:.+/, slots: 1, label: (image) => /:(\d+)/.exec(image)[1], at: (v) => ({ '11.2': 'gvenzl/oracle-xe:11-slim', '12.1': 'gvenzl/oracle-xe:18-slim', '12.2': 'gvenzl/oracle-xe:18-slim', 19: 'gvenzl/oracle-xe:21-slim', 21: 'gvenzl/oracle-xe:21-slim', 23: 'gvenzl/oracle-free:23-slim' })[v], before: { 19: 'gvenzl/oracle-xe:18-slim', 21: 'gvenzl/oracle-xe:18-slim' },
    run: async (image, c, code) => {
      const pdb = { 'gvenzl/oracle-xe:11-slim': 'XE', 'gvenzl/oracle-free:23-slim': 'FREEPDB1' }[image] ?? 'XEPDB1', at = (u) => `sqlplus -s -l ${u}@//localhost/${pdb}`
      const id = await server(image, ['-e', 'ORACLE_PASSWORD=x1234'], [`healthcheck.sh && ${at('system/x1234')}`, 'WHENEVER SQLERROR EXIT FAILURE\nSELECT 1 FROM dual;\n'])
      await run('docker', ['exec', '-i', id, 'sh', '-c', at('system/x1234')], { input: 'DROP USER t1 CASCADE;\nCREATE USER t1 IDENTIFIED BY x1234 QUOTA UNLIMITED ON users;\nGRANT UNLIMITED TABLESPACE, CREATE SESSION, CREATE TABLE, CREATE SEQUENCE, CREATE TRIGGER TO t1;\n' })
      return run('docker', ['exec', '-i', id, 'sh', '-c', at('t1/x1234')], { input: `SET SQLBLANKLINES ON FEEDBACK OFF\nWHENEVER SQLERROR EXIT FAILURE\n${c.setup ?? ''}\n${code}\nEXIT SUCCESS\n` })
    } },
  sqlserver: { error: /Msg \d+[\s\S]*?\n(.+)/, slots: 1, at: (v) => (v === '2016' ? undefined : `mcr.microsoft.com/mssql/server:${v}-latest`), before: {},
    run: async (image, c, code) => {
      const sqlcmd = '$(ls /opt/mssql-tools*/bin/sqlcmd | tail -1) -S 127.0.0.1 -U sa -P Test_1234 -C -b -f 65001'
      const id = await server(image, ['-e', 'ACCEPT_EULA=Y', '-e', 'MSSQL_SA_PASSWORD=Test_1234'], [`${sqlcmd} -Q "select 1"`])
      await run('docker', ['exec', '-i', id, 'sh', '-c', `${sqlcmd} -Q "DROP DATABASE IF EXISTS t; CREATE DATABASE t"`])
      return run('docker', ['exec', '-i', id, 'sh', '-c', `${sqlcmd} -d t -i /dev/stdin`], { input: `SET NOCOUNT ON;\n${c.setup ?? ''}\n${code}\n` })
    } },
  'spring-boot': { error: /ERROR.+\.java:\[\d+,\d+\] (.+)|ERROR.+(package .+ does not exist)/, slots: 3, at: (v) => ({ 2.7: '2.7.18', '3.0': '3.0.13', 3.1: '3.1.12', 3.2: '3.2.12', 3.4: '3.4.13', 3.5: '3.5.16', '4.0': '4.0.11', 4.1: '4.1.4', 4.2: '4.2.1' })[v],
    run: async (v, c, code) => {
      const dep = (g, a) => `<dependency><groupId>${g}</groupId><artifactId>${a}</artifactId></dependency>`, type = /class (\w+)/.exec(code)[1]
      const at = code.search(/^(?!import|\s*$)/m)
      const d = folder({ 'pom.xml': `<project xmlns="http://maven.apache.org/POM/4.0.0"><modelVersion>4.0.0</modelVersion><parent><groupId>org.springframework.boot</groupId><artifactId>spring-boot-starter-parent</artifactId><version>${v}</version><relativePath/></parent><groupId>x</groupId><artifactId>x</artifactId><version>1</version><properties><java.version>17</java.version></properties><dependencies>${['web', 'data-jpa', 'security', 'test'].map((a) => dep('org.springframework.boot', `spring-boot-starter-${a}`)).join('')}</dependencies></project>`,
        [`src/main/java/${type}.java`]: `${code.slice(0, at)}\n${c.setup ?? ''}\n${code.slice(at)}` })
      const r = await run('mvn', ['-q', '-B', 'compile'], { cwd: d }); fs.rmSync(d, { recursive: true, force: true }); return { ...r, out: '' }
    } },
  angular: { error: /error (?:TS|NG)[-\d]+: .+/, slots: 3, at: (v) => v,
    run: async (v, c, code) => {
      const home = path.join(work, `angular${v}`)
      if (!angular.has(v)) angular.set(v, (async () => {
        if (fs.existsSync(path.join(home, 'ready'))) return
        const ts = { 14: '4.8', 15: '4.9', 16: '5.1', 17: '5.2', 18: '5.4', 19: '5.6', 20: '5.8', 21: '5.9', 22: '6.0' }[v]
        fs.mkdirSync(home, { recursive: true }); fs.writeFileSync(path.join(home, 'package.json'), '{"private":true}')
        const r = await run('npm', ['i', '--no-audit', '--no-fund', '--legacy-peer-deps', ...['core', 'common', 'compiler', 'compiler-cli', 'forms', 'platform-browser'].map((p) => `@angular/${p}@${v}`), 'rxjs@7', 'zone.js', `typescript@${ts}`, 'tslib'], { cwd: home })
        if (!r.ok) throw new Error(r.err); fs.writeFileSync(path.join(home, 'ready'), '')
      })())
      await angular.get(v)
      const name = `s${nr++}`
      fs.writeFileSync(path.join(home, `${name}.ts`), `${c.setup ?? ''}\n${code}`)
      fs.writeFileSync(path.join(home, `${name}.json`), JSON.stringify({ compilerOptions: { target: 'es2022', module: 'es2022', moduleResolution: +v < 16 ? 'node' : 'bundler', strict: true, experimentalDecorators: true, skipLibCheck: true, noEmit: false, outDir: `out/${name}`, rootDir: '.', types: [] }, angularCompilerOptions: { strictTemplates: true }, files: [`${name}.ts`] }))
      const r = await run('npx', ['ngc', '-p', `${name}.json`], { cwd: home }); return { ...r, out: '' }
    } },
}
const angular = new Map()

const only = process.argv.slice(2), read = () => (fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {})
let problems = 0
for (const f of fs.readdirSync(root).filter((x) => x.endsWith('.yaml')).sort()) {
  const tech = parseContent(fs.readFileSync(path.join(root, f), 'utf8')), runner = RUNNERS[tech.id]
  if (!runner || (only.length && !only.includes(tech.id))) continue
  const ids = tech.versions.map((v) => v.id), jobs = tech.features.filter((x) => x.code).map((x) => ({ x, at: x.until ?? x.since })), list = {}
  await Promise.all(Array.from({ length: runner.slots }, async () => {
    for (let job; (job = jobs.shift());) {
      const { x, at } = job, before = x.testBefore ?? ids[ids.indexOf(at) - 1], c = x.code
      const places = { before: before && (runner.before?.[at] ?? runner.at(before)), at: runner.at(at) }
      const r = {}
      for (const [when, where] of Object.entries(places)) for (const kind of ['old', 'new']) {
        if (!where || !c[kind]) continue
        const one = await runner.run(where, c, c[kind], when === 'at' ? at : before)
        if (kind === 'new' && c.expect === 'error') one.ok = !one.ok
        r[`${kind}-${when}`] = one
      }
      if (!Object.keys(r).length) continue   // no image of this version, so nothing is claimed
      const message = (o) => { const all = [...o.err.matchAll(new RegExp(runner.error, 'gm'))].filter((x) => !x[0].includes("'Program'")), m = all.find((x) => x[0].includes('Feature')) ?? all[0]; return (m?.[1] ?? m?.[0] ?? '').replace(/\s+/g, ' ').replace(/check the manual that .+ to use near/, '… near').replace(/(cannot find symbol).*?symbol: */, '$1: ').trim().slice(0, 200) }
      const differs = (a, b) => r[a]?.ok && r[b]?.ok && r[a].out.trim() !== r[b].out.trim()
      const result = Object.fromEntries(Object.entries(r).map(([k, o]) => [k, o.ok]))
      const fail = x.until ? r['old-at'] : r['new-before'], other = x.until ? ['old-before', 'old-at'] : ['new-before', 'new-at']
      if (fail && !fail.ok) result.message = message(fail)
      if (differs(...other)) result.prints = [r[other[0]].out.trim().slice(0, 80), r[other[1]].out.trim().slice(0, 80)]
      if (c.expect === 'error' && !r['new-before']?.ok) result.message = 'The statement runs without an error.'
      const label = (v, where) => (where ? runner.label?.(where) ?? v : null)
      result.on = [label(before, places.before), label(at, places.at)]
      const wrong = [['old-before', true], ['new-at', true]].filter(([k, want]) => r[k] && r[k].ok !== want)
      const silent = fail?.ok && !result.prints && !x.preview
      if (wrong.length || silent) { problems++; console.log(`✗ ${tech.id}/${x.id}`, silent ? 'no difference between the versions' : '', ...wrong.map(([k]) => `\n    ${k} on ${k.endsWith('at') ? places.at : places.before}: ${message(r[k]) || r[k].err.trim().slice(-300)}`)) }
      else { list[x.id] = result; console.log(`✓ ${tech.id}/${x.id}`, places.before ?? '-', '→', places.at, '|', result.message ?? JSON.stringify(result.prints ?? ''), '| old code still works:', result['old-at']) }
    }
  }))
  const results = read()   // read again: another run may have written meanwhile
  results[tech.id] = Object.fromEntries(tech.features.filter((x) => list[x.id]).map((x) => [x.id, list[x.id]]))
  fs.writeFileSync(OUT, `${JSON.stringify(Object.fromEntries(Object.entries(results).sort()), null, 1)}\n`)
}
for (const id of servers.values()) await run('docker', ['stop', '-t', '1', await id])
console.log(problems ? `${problems} samples need a look` : 'All samples behave as described')
process.exit(problems ? 1 : 0)
