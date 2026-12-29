// Checks every content file. Usage: node scripts/validate-content.mjs [subject-id]
// With a subject id it checks only that subject's lessons (handy while writing).
import fs from 'node:fs'
import path from 'node:path'
import { codeHash, parseContent as parse } from './yaml.mjs'

const root = path.resolve(import.meta.dirname, '../content')
const only = process.argv[2]
const errors = []
const read = (f) => {
  try { return parse(fs.readFileSync(path.join(root, f), 'utf8')) }
  catch (e) { errors.push(`${f}: ${e.message.split('\n')[0]}`); return null }
}
const subjects = read('subjects.yaml') ?? []
const topics = new Map(subjects.flatMap((s) => s.topics.map((t) => [t.id, { ...t, subject: s.id }])))
const isStr = (v) => typeof v === 'string' && v.trim().length > 0

for (const [id, t] of topics) {
  if (!['essential', 'optional', 'advanced'].includes(t.tier)) errors.push(`subjects: ${id} bad tier`)
  if (!['practice', 'frontend', 'backend', 'ai', 'knowledge', 'tools', 'data', 'guard'].includes(t.layer)) errors.push(`subjects: ${id} bad layer`)
  for (const p of t.pre) if (!topics.has(p)) errors.push(`subjects: ${id} unknown prerequisite ${p}`)
}
for (const s of subjects) if (!fs.existsSync(path.join(root, `../src/bundles/${s.id}.ts`))) errors.push(`subjects: ${s.id} needs src/bundles/${s.id}.ts`)
const seen = new Map()
const visit = (id, trail) => {
  if (trail.includes(id)) return errors.push(`subjects: prerequisite loop ${[...trail, id].join(' > ')}`)
  if (seen.has(id)) return
  topics.get(id)?.pre.forEach((p) => visit(p, [...trail, id]))
  seen.set(id, true)
}
topics.forEach((_, id) => visit(id, []))

function checkDiagram(where, d, E) {
  if (!d || !Array.isArray(d.nodes) || !Array.isArray(d.edges)) return E('diagram needs nodes and edges')
  const ids = new Set(d.nodes.map((n) => n.id))
  if (ids.size !== d.nodes.length) E('diagram has duplicate node ids')
  for (const n of d.nodes) {
    if (!isStr(n.id) || !isStr(n.label) || !isStr(n.note)) E(`diagram node ${n.id} needs string id, label, note`)
    if (isStr(n.label) && n.label.length > 28) E(`diagram label too long: ${n.label}`)
    if (n.topic && !topics.has(n.topic)) E(`diagram links to unknown topic ${n.topic}`)
  }
  const used = new Set()
  for (const e of d.edges) {
    if (!Array.isArray(e) || !ids.has(e[0]) || !ids.has(e[1])) E(`diagram has a bad edge ${JSON.stringify(e)}`)
    else { used.add(e[0]); used.add(e[1]) }
    if (e?.[2] && String(e[2]).length > 22) E(`edge label too long: ${e[2]}`)
  }
  for (const id of ids) if (!used.has(id)) E(`diagram node ${id} is not connected`)
}

/** The optional before-and-after view of a lesson or reference. */
function checkChange(c, E) {
  for (const k of ['title', 'action', 'why']) if (!isStr(c[k])) E(`change.${k} must be text`)
  const kinds = ['tables', 'code', 'commits', 'boxes'], kind = kinds.find((k) => c.before?.[k])
  if (!kind || !c.after?.[kind]) return E('change needs before and after with the same kind: tables, code, commits or boxes')
  if (JSON.stringify(c.before) === JSON.stringify(c.after)) E('change: before and after are equal')
  for (const [side, s] of [['before', c.before], ['after', c.after]]) {
    const F = (m) => E(`change.${side}: ${m}`)
    if (kinds.filter((k) => s[k]).length !== 1) F('use only one kind')
    s.tables?.forEach((t) => { if (!isStr(t.name) || !t.rows?.every((r) => r.length === t.head?.length && r.every((x) => typeof x === 'string'))) F(`table ${t.name}: every row needs one text for each column (quote numbers)`) })
    if (s.commits) {
      const ids = new Set()
      for (const [id, lane, ...parents] of s.commits) { if (!isStr(id) || id.length > 4 || ![0, 1].includes(lane)) F(`commit ${id} needs a short id and lane 0 or 1`); parents.forEach((p) => ids.has(p) || F(`parent ${p} must come before ${id}`)); ids.add(id) }
      for (const [n, id] of Object.entries(s.refs ?? {})) if (!ids.has(id)) F(`${n} points to unknown commit ${id}`)
      if (s.head && !s.refs?.[s.head]) F(`unknown head ${s.head}`)
    }
    if (s.boxes) {
      const ids = new Set(s.boxes.map((b) => b[0])), places = new Set(s.boxes.map((b) => `${b[2]},${b[3]}`))
      if (ids.size !== s.boxes.length || places.size !== s.boxes.length) F('two boxes share an id or a place')
      s.boxes.forEach((b) => { if (!isStr(b[1]) || b[1].length > 30 || b[1].split(' ').some((w) => w.length > 15) || !(b[2] >= 0 && b[2] <= 1) || !Number.isInteger(b[3])) F(`box ${b[0]} needs a label up to 30 characters, a column from 0 to 1 and a row`) })
      s.links?.forEach((l) => { if (!ids.has(l[0]) || !ids.has(l[1]) || l[2]?.length > 24) F(`bad link ${JSON.stringify(l)}`) })
    }
  }
}

function checkLesson(file, id, t) {
  const E = (m) => errors.push(`${id}: ${m}`)
  const l = read(file)
  if (!l) return
  const str = (o, keys, where) => keys.forEach((k) => isStr(o?.[k]) || E(`${where}${k} must be text`))
  const list = (v, min, max, name) => {
    if (!Array.isArray(v) || v.length < min || v.length > max) { E(`${name} needs ${min}-${max} items`); return [] }
    return v
  }
  const strs = (v, min, max, name) => list(v, min, max, name).forEach((x, i) => isStr(x) || E(`${name}[${i}] must be text (quote it?)`))
  if (l.id !== id) E('id does not match file name')
  str(l, ['intro', 'why', 'useWhen', 'avoidWhen'], '')
  if (l.analogy) {
    str(l.analogy, ['title', 'text'], 'analogy.')
    if ((l.analogy.text ?? '').split(/\s+/).length > 25) E('analogy.text must be quick to read: at most 25 words')
    list(l.analogy.match, 2, 5, 'analogy.match').forEach((m) => (Array.isArray(m) && m.length === 2 && m.every(isStr)) || E('analogy.match needs pairs: [everyday thing, technical thing]'))
    if (l.analogy.note && (!isStr(l.analogy.note) || l.analogy.note.split(/\s+/).length > 25)) E('analogy.note must be text with at most 25 words')
  }
  list(l.how?.steps, 3, 7, 'how.steps').forEach((s) => str(s, ['title', 'text'], 'how.steps.'))
  if (l.how?.deeper) list(l.how.deeper, 1, 5, 'how.deeper').forEach((s) => str(s, ['title', 'text'], 'how.deeper.'))
  if (!isStr(l.diagram?.caption)) E('diagram.caption missing')
  if (l.diagram?.nodes?.length < 4 || l.diagram?.nodes?.length > 9) E('diagram needs 4-9 nodes')
  if (!l.diagram?.nodes?.some((n) => n.focus)) E('diagram needs a focus node')
  checkDiagram(id, l.diagram, E)
  if (l.figure) {
    str(l.figure, ['file', 'caption', 'alt'], 'figure.')
    const file = path.join(root, `figures/${l.figure.file}.svg`)
    figures.add(`${l.figure.file}.svg`)
    if (!fs.existsSync(file)) E(`missing figures/${l.figure.file}.svg`)
    else if (/<script|<foreignObject|\son\w+=|href=|#[0-9a-f]{3,6}\b(?!\))/i.test(fs.readFileSync(file, 'utf8'))) E(`figures/${l.figure.file}.svg: no scripts, links or fixed colours, use the names from src/index.css`)
  }
  if (l.change) { checkChange(l.change, E); changes++ }
  str(l.example, ['title', 'text'], 'example.')
  if (l.example?.code) str(l.example.code, ['lang', 'source'], 'example.code.')
  if (l.example?.code?.output !== undefined) str(l.example.code, ['output'], 'example.code.')
  strs(l.example?.explain, 2, 4, 'example.explain')
  if (l.database) str(l.database, ['problem', 'data', 'why', 'vsSql', 'when', 'unnecessary', 'aiRole'], 'database.')
  list(l.related, 3, 5, 'related').forEach((r) => {
    if (!topics.has(r.topic) || r.topic === id) E(`related: bad topic ${r.topic}`)
    str(r, ['why'], 'related.')
  })
  strs(l.pros, 2, 4, 'pros'); strs(l.cons, 2, 4, 'cons'); strs(l.revision, 5, 5, 'revision')
  for (const [key, min, max] of [['basics', 2, 5], ['quiz', 3, 5]]) list(l[key], min, max, key).forEach((q, i) => {
    str(q, ['q', 'why'], `${key}[${i}].`)
    strs(q.options, 4, 4, `${key}[${i}].options`)
    if (new Set(q.options).size !== q.options?.length) E(`${key}[${i}] repeats an option`)
    if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer > 3) E(`${key}[${i}].answer must be 0-3`)
  })
  const asked = [...(l.basics ?? []), ...(l.quiz ?? [])].map((q) => q.q)
  if (new Set(asked).size !== asked.length) E('the same question is asked twice')
  str(l.task, ['title', 'goal', 'hint', 'done'], 'task.')
  strs(l.task?.steps, 3, 6, 'task.steps')
  str(l.card, ['meaning', 'purpose', 'example'], 'card.')
}

/** Quick Reference entries: content/reference/<category>.yaml */
function checkReferences() {
  const all = new Map(), cats = read('reference/_categories.yaml') ?? []
  const files = fs.readdirSync(path.join(root, 'reference')).filter((f) => !f.startsWith('_')).map((f) => f.replace('.yaml', ''))
  for (const f of files) if (!cats.some((c) => c.id === f)) errors.push(`reference/${f}.yaml is not listed in _categories.yaml`)
  for (const c of cats) {
    if (!subjects.some((s) => s.id === c.subject)) errors.push(`reference category ${c.id}: unknown subject ${c.subject}`)
    for (const r of read(`reference/${c.id}.yaml`) ?? []) {
      if (all.has(r.id)) errors.push(`reference ${r.id} is used twice`)
      all.set(r.id, r)
    }
  }
  const known = ['id', 'title', 'summary', 'keywords', 'syntax', 'table', 'example', 'change', 'uses', 'tip', 'related', 'lessons']
  for (const [id, r] of all) {
    const E = (m) => errors.push(`reference ${id}: ${m}`)
    for (const k of Object.keys(r)) if (!known.includes(k)) E(`unknown field ${k}`)
    if (!/^[a-z0-9-]+$/.test(id)) E('id may contain only a-z, 0-9 and -')
    if (!isStr(r.title) || !isStr(r.summary)) E('title and summary are needed')
    if (r.summary?.length > 260) E('summary is too long, keep it to one or two sentences')
    if (!r.syntax && !r.table && !r.example) E('needs syntax, a table or an example')
    for (const k of ['syntax', 'example']) if (r[k] && (!isStr(r[k].lang) || !isStr(r[k].source))) E(`${k} needs lang and source`)
    if (r.table && !r.table.rows?.every((x) => x.length === r.table.head.length && x.every((c) => typeof c === 'string'))) E('every table row needs one text for each column (quote numbers)')
    for (const k of ['keywords', 'uses']) if (!r[k]?.length || !r[k].every(isStr)) E(`${k} needs a list of texts`)
    if (r.change) { checkChange(r.change, E); changes++ }
    if (!r.lessons?.length) E('link at least one lesson')
    r.lessons?.forEach((t) => { if (!topics.has(t)) E(`unknown lesson ${t}`) })
    if (!r.related?.length) E('link at least one related reference')
    r.related?.forEach((x) => { if (!all.has(x) || x === id) E(`unknown related reference ${x}`) })
  }
  refCount = all.size
  return all
}

/** The version overviews: content/evolution/<technology>.yaml */
function checkEvolution() {
  const cats = (read('reference/_categories.yaml') ?? []).map((c) => c.id), tested = JSON.parse(fs.readFileSync(path.join(root, 'evolution/_checks.json'), 'utf8')), known = new Set()
  const fields = {
    version: ['id', 'name', 'released', 'releasedText', 'lts', 'end', 'endText', 'step', 'docs', 'facts', 'about', 'issues', 'upgrade'],
    feature: ['id', 'title', 'area', 'since', 'until', 'sinceText', 'untilText', 'preview', 'testBefore', 'text', 'code'],
  }
  for (const f of fs.readdirSync(path.join(root, 'evolution')).filter((x) => x.endsWith('.yaml'))) {
    const t = read(`evolution/${f}`)
    if (!t) continue
    const E = (m) => errors.push(`evolution/${f}: ${m}`), ids = t.versions?.map((v) => v.id) ?? []
    known.add(t.id)
    if (f !== `${t.id}.yaml`) E('id does not match file name')
    for (const k of ['title', 'kind', 'what', 'checked']) if (!isStr(t[k])) E(`${k} must be text`)
    if (!cats.includes(t.category)) E(`unknown category ${t.category}`)
    t.lessons?.forEach((x) => { if (!topics.has(x)) E(`unknown lesson ${x}`) })
    if (!t.sources?.length || !t.sources.every(([a, b]) => isStr(a) && /^https:/.test(b))) E('sources needs pairs: [name, https address]')
    if (new Set(ids).size !== ids.length) E('a version is listed twice')
    if (t.versions?.at(-1)?.step) E('the last version is the newest one, so it cannot be a step')
    for (const v of t.versions ?? []) {
      const V = (m) => E(`version ${v.id}: ${m}`)
      for (const k of Object.keys(v)) if (!fields.version.includes(k)) V(`unknown field ${k}`)
      if (!isStr(v.id)) V('quote the id')
      for (const k of ['released', 'end']) if ((k === 'released' || v[k]) && !/^\d{4}-(0[1-9]|1[0-2])$/.test(v[k])) V(`${k} must be a month such as "2026-09"`)
      if (v.end && !t.support) V('an end date needs "support" at the top of the file')
      if (!v.step && (!isStr(v.about) || !/^https:/.test(v.docs))) V('a main version needs about and docs')
      for (const [k, x] of Object.entries(v.facts ?? {})) if (!isStr(x)) V(`fact ${k} must be text (quote it?)`)
      for (const k of ['issues', 'upgrade']) if (v[k] && !v[k].every(isStr)) V(`${k} needs texts`)
    }
    const main = t.versions?.filter((v) => !v.step) ?? []
    main.forEach((v, i) => { if (i && v.released < main[i - 1].released) E(`version ${v.id} is older than the one before it`) })
    const seen = new Set()
    for (const x of t.features ?? []) {
      const F = (m) => E(`feature ${x.id}: ${m}`)
      if (seen.has(x.id)) F('is used twice'); seen.add(x.id)
      for (const k of Object.keys(x)) if (!fields.feature.includes(k)) F(`unknown field ${k}`)
      for (const k of ['title', 'text', 'area']) if (!isStr(x[k])) F(`${k} must be text`)
      for (const k of ['since', 'until']) if ((k === 'since' || x[k]) && !ids.includes(x[k])) F(`${k}: unknown version ${x[k]}`)
      if (x.until && ids.indexOf(x.until) <= ids.indexOf(x.since)) F('until must be later than since')
      if (x.code && !(isStr(x.code.lang) && (isStr(x.code.old) || isStr(x.code.new)))) F('code needs lang and old or new')
    }
    for (const id of Object.keys(tested[t.id] ?? {})) if (!seen.has(id)) E(`_checks.json has a result for the unknown feature ${id}, run: npm run test:versions ${t.id}`)
    evolution += seen.size
  }
  return known.size
}

/** The words of the search: content/search.yaml */
function checkSearch() {
  const s = read('search.yaml'), cats = (read('reference/_categories.yaml') ?? []).map((c) => c.id)
  for (const [id, t] of Object.entries(s?.tech ?? {})) {
    if (!t.names?.every(isStr)) errors.push(`search ${id}: names needs texts`)
    t.categories?.forEach((c) => { if (!cats.includes(c)) errors.push(`search ${id}: unknown category ${c}`) })
    t.lessons?.forEach((x) => { if (!topics.has(x)) errors.push(`search ${id}: unknown lesson ${x}`) })
    if (t.subject && !subjects.some((x) => x.id === t.subject)) errors.push(`search ${id}: unknown subject ${t.subject}`)
  }
}

const GROUPS = ['errors', 'data', 'results', 'start', 'window', 'web', 'tools']
const figures = new Set()
let techs = 0, evolution = 0
let changes = 0, count = 0, refCount = 0
for (const [id, t] of topics) {
  if (only && t.subject !== only) continue
  const file = `topics/${t.subject}/${id}.yaml`
  if (!fs.existsSync(path.join(root, file))) { errors.push(`${id}: missing ${file}`); continue }
  checkLesson(file, id, t); count++
}

if (!only) {
  for (const f of fs.readdirSync(path.join(root, 'figures'))) if (!figures.has(f)) errors.push(`figures/${f} is not used`)
  const ref = (where, id) => { if (id && !topics.has(id)) errors.push(`${where}: unknown topic ${id}`) }
  const arch = read('architecture.yaml')
  const archIds = new Set(arch?.nodes.map((n) => n.id))
  arch?.nodes.forEach((n) => ref(`architecture ${n.id}`, n.topic))
  arch?.edges.forEach((e) => { if (!archIds.has(e.from) || !archIds.has(e.to)) errors.push(`architecture edge ${e.from}-${e.to}`) })
  arch?.scenarios.forEach((s) => s.steps.forEach((x) => { if (!archIds.has(x.node)) errors.push(`architecture scenario ${s.id}: ${x.node}`) }))
  const walk = (m, n) => { ref(`mindmap ${m}`, n.topic); n.children?.forEach((c) => walk(m, c)) }
  read('mindmaps.yaml')?.forEach((m) => m.branches.forEach((b) => walk(m.id, b)))
  read('connections.yaml')?.forEach((c) => { ref('connections', c.from); ref('connections', c.to) })
  read('project.yaml')?.versions.forEach((v) => v.concepts.forEach((c) => ref(`project v${v.version}`, c)))
  const labs = read('labs.yaml')
  labs?.match.forEach((m) => m.pairs.forEach((p) => ref(`match ${m.id}`, p.topic)))
  labs?.arrange.forEach((m) => ref(`arrange ${m.id}`, m.topic))
  labs?.scenarios.forEach((m) => { ref(`scenario ${m.id}`, m.topic); if (!(m.answer in m.options)) errors.push(`scenario ${m.id}: bad answer`) })
  read('walkthroughs.yaml')?.forEach((w) => { if (!subjects.some((s) => s.id === w.subject)) errors.push(`walkthrough ${w.id}`); if (w.steps.length < 5) errors.push(`walkthrough ${w.id} too short`) })
  read('databases-compare.yaml')?.rows.forEach((r) => ref('compare', r.topic))
  const refs = checkReferences()
  techs = checkEvolution(); checkSearch()
  const unique = (name, list) => { const ids = list.map((x) => x.id); ids.forEach((id, i) => { if (ids.indexOf(id) !== i) errors.push(`${name}: ${id} is used twice`) }) }
  const paths = read('paths.yaml') ?? []; unique('paths', paths)
  paths.forEach((p) => { p.topics.forEach((t) => ref(`path ${p.id}`, t)); for (const k of ['title', 'for', 'outcome']) if (!isStr(p[k])) errors.push(`path ${p.id}: ${k} must be text`) })
  const problems = read('problems.yaml') ?? []; unique('problems', problems)
  for (const x of problems) {
    const E = (m) => errors.push(`problem ${x.id}: ${m}`)
    for (const k of ['title', 'words', 'means', 'fix', 'trap', 'prove']) if (!isStr(x[k])) E(`${k} must be text`)
    if (!GROUPS.includes(x.group)) E(`unknown group ${x.group}`)
    if (typeof x.reproduced !== 'boolean') E('reproduced must be true or false')
    if (!(x.check?.length >= 2 && x.check.length <= 5) || !x.check.every(isStr)) E('check needs 2-5 texts')
    if (!x.match?.length) E('match needs at least one pattern')
    x.match?.forEach((m) => { try { new RegExp(m); if (m !== m.toLowerCase()) E(`write ${m} in small letters`) } catch { E(`bad pattern ${m}`) } })
    if (x.change) checkChange({ title: x.title, ...x.change }, E)
    x.lessons.forEach((t) => ref(`problem ${x.id}`, t)); x.references.forEach((r) => { if (!refs.has(r)) E(`unknown reference ${r}`) })
  }
  const debug = read('debug.yaml') ?? []; unique('debugging exercises', debug)
  for (const d of debug) {
    const E = (m) => errors.push(`debugging exercise ${d.id}: ${m}`)
    for (const k of ['title', 'lead', 'situation', 'result']) if (!isStr(d[k])) E(`${k} must be text`)
    for (const f of [...d.files, d.database]) if (!fs.existsSync(path.join(root, '../samples', d.folder, f))) E(`samples/${d.folder}/${f} does not exist`)
    if (!(d.steps?.length > 2) || !d.steps.every((s) => ['title', 'ask', 'hint', 'answer'].every((k) => isStr(s[k])))) E('every step needs title, ask, hint and answer')
    d.topics.forEach((t) => ref(`debugging exercise ${d.id}`, t))
  }
  // A test result belongs to one exact version of the code.
  for (const [id, r] of Object.entries(JSON.parse(fs.readFileSync(path.join(root, '_checked.json'), 'utf8')))) {
    const s = subjects.find((x) => x.topics.some((t) => t.id === id)), l = s && read(`topics/${s.id}/${id}.yaml`)
    if (!l?.example.code || codeHash(l.example.code.source) !== r.hash) errors.push(`${id}: the example has changed since its last test. Run npm run test:lessons ${id}, or delete its entry in content/_checked.json`)
  }
  const cases = read('case-studies.yaml') ?? []; unique('case studies', cases)
  cases.forEach((c) => {
    c.topics.forEach((t) => ref(`case study ${c.id}`, t))
    c.references.forEach((r) => { if (!refs.has(r)) errors.push(`case study ${c.id}: unknown reference ${r}`) })
    if (!isStr(c.situation) || !isStr(c.result) || !c.decisions?.length || !c.decisions.every((d) => isStr(d.question) && isStr(d.answer))) errors.push(`case study ${c.id}: situation, decisions and result are needed`)
  })
}

if (errors.length) { console.error(`✗ ${errors.length} content problem(s)\n` + errors.map((e) => '  - ' + e).join('\n')); process.exit(1) }
console.log(`✓ content OK: ${count} lessons${only ? '' : `, ${refCount} references, ${changes} before-and-after views, ${figures.size} figures, versions of ${techs} technologies with ${evolution} features`}`)
