import casesRaw from '../../content/case-studies.yaml'
import labsRaw from '../../content/labs.yaml'
import pathsRaw from '../../content/paths.yaml'
import problemsRaw from '../../content/problems.yaml'
import searchRaw from '../../content/search.yaml'
import projectRaw from '../../content/project.yaml'
import walksRaw from '../../content/walkthroughs.yaml'
import { subjectById, subjects, topicHref, topics } from './content'
import { connections, maps } from './maps'
import debugRaw from '../../content/debug.yaml'
import { LOOKUPS, SHOW_PROJECTS, TOOLS, locate } from './nav'
import { latest, technologies, versionName, versionsHref } from './evolution'
import { categories, categoryById, references } from './reference'
import { split, words } from './text'
import { PLACE_WEIGHT, placeHref, placeLabel, sectionOf } from './places'
import lessonWords from 'virtual:lesson-words'

export interface Hit { title: string; kind: string; sub: string; href: string; hue: string; area: string; place?: string }
interface Doc extends Hit { topic?: string; fields: [weight: number, words: Set<string>][]; techs: Set<string>; links: string[] }

interface Tech { names: string[]; categories?: string[]; subject?: string; lessons: string[] }
const config = searchRaw as { filler: string[]; tech: Record<string, Tech>; join: Record<string, string>; same: string[][] }
const joins = Object.entries(config.join).sort((a, b) => b[0].length - a[0].length)
  .map(([from, to]) => [new RegExp(`(?<![\\p{L}\\p{N}])${from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'giu'), ` ${to} `] as const)
/** Writes names of several words, such as "SQL Server", as one word. */
const joined = (s: string) => joins.reduce((t, [from, to]) => t.replace(from, to), s)
const terms = (s: string) => new Set(words(joined(s)))
const FILLER = new Set(config.filler)
const techOf = new Map(Object.entries(config.tech).flatMap(([id, t]) => t.names.map((n) => [n, id])))
const SAME = new Map<string, string[]>()
for (const group of config.same) for (const w of group) SAME.set(words(w)[0], [...(SAME.get(words(w)[0]) ?? []), ...group.map((x) => words(x)[0]).filter((x) => x !== words(w)[0])])

const refHref = (id: string) => `/reference/${id}`
const doc = (kind: string, title: string, sub: string, href: string, hue: string, keys = '', links: string[] = [], body = '', techs: string[] = [], named = ''): Doc => {
  const [t, k] = [terms(title), terms(keys)]
  return {
    kind, title, sub, href, hue, area: locate(href.split('?')[0])?.id ?? '', links, fields: [[kind === 'Version change' ? 5 : 8, t], [5, k], [named ? 3 : 2, terms(`${sub} ${named}`)], [1, terms(body)]],
    techs: new Set([...techs, ...[...t, ...k].flatMap((w) => techOf.get(w) ?? [])]),
  }
}
const techsWith = (test: (t: Tech) => boolean | undefined) => Object.entries(config.tech).filter(([, t]) => test(t)).map(([id]) => id)
/** The visible text of a reference without its links. */
const refBody = (r: (typeof references)[number]) => [r.table?.head, r.table?.rows, r.syntax?.source, r.example?.title, r.uses, r.tip, r.change?.title, r.change?.why].flat(3).filter(Boolean).join(' ')

const docs: Doc[] = [
  ...references.map((r) => doc('Reference', r.title, r.summary, refHref(r.id), categoryById(r.category).subject, `${r.keywords.join(' ')} ${categoryById(r.category).title}`, [...r.related.map(refHref), ...r.lessons.map(topicHref)], refBody(r), techsWith((t) => t.categories?.includes(r.category)))),
  ...topics.map((t) => doc('Lesson', t.title, t.summary, topicHref(t.id), t.subject, `${t.id} ${subjectById(t.subject)!.short}`, [
    ...t.pre.map(topicHref), ...topics.filter((x) => x.pre.includes(t.id)).map((x) => topicHref(x.id)),
    ...connections.filter((c) => c.from === t.id || c.to === t.id).map((c) => topicHref(c.from === t.id ? c.to : c.from)),
    ...references.filter((r) => r.lessons.includes(t.id)).map((r) => refHref(r.id)),
  ], lessonWords[t.id].words.replace(/!?\.[\d.]+/g, ''), techsWith((x) => x.lessons.includes(t.id) || x.subject === t.subject), lessonWords[t.id].words.split(' ').filter((w) => w.includes('!')).map((w) => w.split('!')[0]).join(' '))),
  ...subjects.map((s) => doc('Subject', s.title, s.purpose, `/subjects/${s.id}`, s.id)),
  ...categories.map((c) => doc('Category', `${c.title} reference`, c.text, `/reference?c=${c.id}`, c.subject)),
  ...technologies.map((t) => doc('Versions', `${t.title} versions`, `${versionName(t, t.versions[0])} to ${versionName(t, latest(t))}: what each version supports, what changed and what to check before an upgrade.`, versionsHref(t), categoryById(t.category).subject, `version upgrade migration lts release support compare ${t.versions.map((v) => versionName(t, v)).join(' ')}`, t.lessons.map(topicHref))),
  ...technologies.flatMap((t) => t.features.map((f) => { const v = t.versions.find((x) => x.id === (f.until ?? f.since))!; return doc('Version change', `${f.title.replace(/`/g, '')} (${f.until ? 'removed in ' : ''}${versionName(t, v)})`, f.text.replace(/`/g, ''), versionsHref(t, { v: v.id, f: f.id }), categoryById(t.category).subject, t.title) })),
  ...(pathsRaw as { id: string; title: string; outcome: string; subject: string }[]).map((p) => doc('Goal', p.title, p.outcome, `/paths/${p.id}`, p.subject, 'learning path')),
  ...maps.map((m) => doc('Mind map', `${m.title} mind map`, m.description, `/mindmaps/${m.id}`, m.subject ?? 'none', 'diagram')),
  ...(walksRaw as { id: string; title: string; question: string; subject: string }[]).map((w) => doc('Walkthrough', w.title, w.question, `/labs/walkthroughs/${w.id}`, w.subject)),
  ...(casesRaw as { id: string; title: string; area: string; situation: string; subject: string; topics: string[]; references: string[] }[]).map((c) => doc('Case study', c.title, c.situation, `/case-studies/${c.id}`, c.subject, `${c.area} case study studies`, [...c.topics.map(topicHref), ...c.references.map(refHref)])),
  ...(problemsRaw as { id: string; title: string; words: string; means: string; lessons: string[]; references: string[] }[]).map((x) => doc('Problem', x.title, x.means.replace(/`/g, ''), `/fix/${x.id}`, 'vbnet', `vbnet error fix ${x.words}`, [...x.lessons.map(topicHref), ...x.references.map(refHref)])),
  ...(debugRaw as { id: string; title: string; situation: string; subject: string; topics: string[] }[]).map((d) => doc('Exercise', d.title, d.situation.replace(/\*/g, ''), `/debug/${d.id}`, d.subject, 'debugging practice find bug mistake unknown program', d.topics.map(topicHref))),
  ...(!SHOW_PROJECTS ? [] : (projectRaw as { versions: { version: number; title: string; goal: string; subject: string; tech: string[]; concepts: string[] }[] }).versions.map((v) => doc('Project step', `SmartDesk ${v.version}: ${v.title}`, v.goal, `/project/${v.version}`, v.subject, v.tech.join(' '), v.concepts.map(topicHref)))),
  ...(['match', 'arrange'] as const).flatMap((k) => (labsRaw as Record<string, { id: string; title: string }[]>)[k].map((m) => doc('Exercise', m.title, k === 'match' ? 'Match each term with its purpose' : 'Put the steps into the right order', `/labs/${k}/${m.id}`, 'none', 'practice lab'))),
  ...subjects.map((s) => doc('Quiz', `${s.short} quiz`, 'Basics and real-world questions', `/quizzes/${s.id}`, s.id, 'test practice beginner student level')),
  ...[...LOOKUPS, ...TOOLS].map(([to, label, text]) => doc('Page', label, text, to, 'none')),
]
const byHref = new Map(docs.map((d) => [d.href, d]))

/** How well a page fits one typed word. Title counts most, then keywords, the summary and the text. */
function fit(d: Doc, typed: string, stem: string, last = true): number {
  const other = SAME.get(stem) ?? [], start = !techOf.has(typed) && typed.length > 2
  let best = 0
  for (const [weight, set] of d.fields) {
    if (weight <= best) break
    if (set.has(stem)) best = Math.max(best, weight)
    else if (other.some((x) => set.has(x))) best = Math.max(best, weight * 0.6)
    else if (start && (last || weight > 1)) for (const x of set) if (x.startsWith(typed)) { best = Math.max(best, weight * 0.6); break }
  }
  return best
}

/** The part of a lesson that explains the typed words best, so that the result can open it directly. */
function placed(d: Doc, topic: string[]): Hit {
  if (d.kind !== 'Lesson') return d
  const id = d.href.slice('/topics/'.length), { places, words: list } = lessonWords[id], found = new Set<string>()
  const score = places.map(([p, title]) => ({ p, title, n: 0, head: new Set(words(title)) }))
  for (const w of topic) {
    const stem = words(w)[0], same = SAME.get(stem) ?? []
    let best: [rank: number, word: string, at: number[]][] = []
    for (const entry of list.split(' ')) {
      const [word, ...at] = entry.replace('!', '').split('.'), s = words(word)[0], rank = s === stem ? 3 : same.includes(s) ? 2 : w.length > 2 && word.startsWith(w) ? 1 : 0
      if (rank && at.length) best.push([rank, word, at.map(Number)])
    }
    const top = Math.max(0, ...best.map((b) => b[0]))
    best = best.filter((b) => b[0] === top)
    if (best.length) found.add(top === 1 ? w : best[0][1])
    for (const [, , at] of best) for (const i of new Set(at)) score[i].n += (score[i].head.has(stem) ? 3 : 1) * PLACE_WEIGHT[sectionOf(score[i].p)]
  }
  const best = score.reduce((a, b) => (b.n > a.n ? b : a))
  return best.n ? { ...d, place: placeLabel(best.p, best.title), href: placeHref(id, best.p, [...found].join(' ')) } : d
}

export interface Result { hits: Hit[]; related: Hit[]; note: string }
const NONE: Result = { hits: [], related: [], note: '' }
const TECH_NAME: Record<string, string> = { java: 'Java', spring: 'Spring Boot', python: 'Python', vbnet: 'VB.NET', csharp: 'C#', cpp: 'C++', javascript: 'JavaScript', angular: 'Angular', node: 'Node.js', css: 'CSS', html: 'HTML', sql: 'SQL', mysql: 'MySQL', postgresql: 'PostgreSQL', oracle: 'Oracle', sqlserver: 'SQL Server', git: 'Git', linux: 'Linux' }

/** `hits` fit the typed words. `related` are pages that the best hits link to. `note` says it when a page does not fit completely. */
export function search(query: string, area = ''): Result {
  const all = [...new Set(split(joined(query)))], useful = all.filter((w) => !FILLER.has(w)), typed = useful.length ? useful : all
  if (!typed.length) return NONE
  const pool = docs.filter((d) => !area || d.area === area)
  const techs = [...new Set(typed.flatMap((w) => techOf.get(w) ?? []))], topic = typed.filter((w) => !techOf.has(w))
  const own = (d: Doc) => techs.filter((t) => d.techs.has(t)).length
  const title = (d: Doc) => { const t = words(joined(d.title)).join(' '), q = words(typed.join(' ')).join(' '); return t === q ? 12 : t.startsWith(q) ? 5 : 0 }
  const kind = (d: Doc) => (['Reference', 'Lesson', 'Versions'].includes(d.kind) ? 1 : 0)
  // "java 8" asks for the version.
  const numbered = techs.length > 0 && topic.some((w) => /^\d/.test(w))
  const order = <T extends { score: number }>(list: T[]) => list.filter((x) => x.score > 0).sort((a, b) => b.score - a.score)
  const finish = (list: { d: Doc; score: number }[], note = ''): Result => {
    const hits = list.filter((x) => x.score >= list[0].score * 0.25).slice(0, 12).map((x) => x.d), shown = new Set(hits.map((h) => h.href)), votes = new Map<string, number>()
    if (!note) hits.slice(0, 5).forEach((h, i) => h.links.forEach((l) => { if (!shown.has(l)) votes.set(l, (votes.get(l) ?? 0) + 5 - i) }))
    return { hits: hits.map((h) => placed(h, topic)), note, related: [...votes].sort((a, b) => b[1] - a[1]).map(([href]) => byHref.get(href)!).filter((d) => d && (!area || d.area === area)).slice(0, 6).map((d) => placed(d, topic)) }
  }

  // Only the name of a technology: its own pages, those with the name in the title first.
  if (!topic.length) {
    const list = order(pool.map((d) => ({ d, score: own(d) ? own(d) * (techs.reduce((n, t) => n + Math.max(...config.tech[t].names.map((x) => fit(d, x, words(x)[0]))), 1) + title(d) + kind(d)) : 0 })))
    return list.length ? finish(list) : NONE
  }

  // A word that fits few pages says more than a word that fits many.
  const stems = words(topic.join(' ')), found = topic.map((w, i) => docs.map((d) => fit(d, w, stems[i], w === typed.at(-1))))
  const weight = found.map((f) => Math.log(1 + docs.length / (f.filter(Boolean).length || 1))), total = weight.reduce((a, b) => a + b, 0)
  const scored = docs.map((d, i) => {
    const covered = weight.reduce((n, w, k) => n + (found[k][i] ? w : 0), 0) / total, mine = own(d), other = techs.length > 0 && !mine && d.techs.size > 0
    // A general page answers a question about a technology only when the topic is in its title or keywords.
    const vague = techs.length > 0 && !mine && Math.max(...found.map((f) => f[i])) < 3
    const base = weight.reduce((n, w, k) => n + w * found[k][i], 0) * covered + (covered === 1 ? title(d) + kind(d) : 0)
    return { d, covered, other, score: vague ? 0 : base * (1 + 1.5 * mine) * (other ? 0.3 : 1) * (numbered && d.kind === 'Versions' ? 3 : 1) }
  }).filter((x) => x.score > 0 && (!area || x.d.area === area))
  const names = techs.map((t) => TECH_NAME[t] ?? t).join(' or '), fitting = order(scored.filter((x) => !x.other && x.covered >= 0.4)), full = scored.filter((x) => x.covered === 1)
  if (full.some((x) => !x.other)) return finish(order([...full, ...fitting.filter((x) => x.covered < 1 && x.score >= fitting[0].score * 0.4)]))
  if (full.length) return finish(order(full), `There is no page about this for ${names} yet. These pages cover the same topic for another technology.`)
  if (fitting.length) return finish(fitting, 'No page contains all of these words. These contain the most important ones.')
  if (techs.length) { const r = search(techs.map((t) => config.tech[t].names[0]).join(' '), area); return { ...r, related: [], hits: r.hits.slice(0, 5), note: `Nothing found for “${topic.join(' ')}”. These are the main pages about ${names}.` } }
  return NONE
}
