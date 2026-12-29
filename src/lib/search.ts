import casesRaw from '../../content/case-studies.yaml'
import labsRaw from '../../content/labs.yaml'
import pathsRaw from '../../content/paths.yaml'
import problemsRaw from '../../content/problems.yaml'
import projectRaw from '../../content/project.yaml'
import walksRaw from '../../content/walkthroughs.yaml'
import { subjectById, subjects, topicHref, topics } from './content'
import { connections, maps } from './maps'
import { AREAS, locate } from './nav'
import { categories, categoryById, references } from './reference'
import { words } from './text'

export interface Hit { title: string; kind: string; sub: string; href: string; hue: string; area: string }
interface Doc extends Hit { titleWords: string[]; keyWords: string[]; restWords: string[]; links: string[] }

const refHref = (id: string) => `/reference/${id}`
const doc = (kind: string, title: string, sub: string, href: string, hue: string, keys = '', links: string[] = []): Doc =>
  ({ kind, title, sub, href, hue, area: locate(href.split('?')[0]).area?.id ?? '', links, titleWords: words(title), keyWords: words(keys), restWords: words(sub) })

const docs: Doc[] = [
  ...references.map((r) => doc('Reference', r.title, r.summary, refHref(r.id), categoryById(r.category).subject, `${r.keywords.join(' ')} ${categoryById(r.category).title}`, [...r.related.map(refHref), ...r.lessons.map(topicHref)])),
  ...topics.map((t) => doc('Lesson', t.title, t.summary, topicHref(t.id), t.subject, `${t.id} ${subjectById(t.subject)!.short}`, [
    ...t.pre.map(topicHref), ...topics.filter((x) => x.pre.includes(t.id)).map((x) => topicHref(x.id)),
    ...connections.filter((c) => c.from === t.id || c.to === t.id).map((c) => topicHref(c.from === t.id ? c.to : c.from)),
    ...references.filter((r) => r.lessons.includes(t.id)).map((r) => refHref(r.id)),
  ])),
  ...subjects.map((s) => doc('Subject', s.title, s.purpose, `/subjects/${s.id}`, s.id)),
  ...categories.map((c) => doc('Category', `${c.title} reference`, c.text, `/reference?c=${c.id}`, c.subject)),
  ...(pathsRaw as { title: string; outcome: string; subject: string }[]).map((p) => doc('Learning path', p.title, p.outcome, '/paths', p.subject)),
  ...maps.map((m) => doc('Mind map', `${m.title} mind map`, m.description, `/mindmaps/${m.id}`, m.subject ?? 'none', 'diagram')),
  ...(walksRaw as { id: string; title: string; question: string; subject: string }[]).map((w) => doc('Walkthrough', w.title, w.question, `/labs/walkthroughs/${w.id}`, w.subject)),
  ...(casesRaw as { id: string; title: string; area: string; situation: string; subject: string; topics: string[]; references: string[] }[]).map((c) => doc('Case study', c.title, c.situation, `/case-studies/${c.id}`, c.subject, c.area, [...c.topics.map(topicHref), ...c.references.map(refHref)])),
  ...(problemsRaw as { id: string; title: string; words: string; means: string; lessons: string[]; references: string[] }[]).map((x) => doc('Problem', x.title, x.means.replace(/`/g, ''), `/fix/${x.id}`, 'vbnet', `vbnet error fix ${x.words}`, [...x.lessons.map(topicHref), ...x.references.map(refHref)])),
  ...(projectRaw as { versions: { version: number; title: string; goal: string; subject: string; tech: string[]; concepts: string[] }[] }).versions.map((v) => doc('Project step', `SmartDesk ${v.version}: ${v.title}`, v.goal, `/project/${v.version}`, v.subject, v.tech.join(' '), v.concepts.map(topicHref))),
  ...(['match', 'arrange'] as const).flatMap((k) => (labsRaw as Record<string, { id: string; title: string }[]>)[k].map((m) => doc('Exercise', m.title, k === 'match' ? 'Match each term with its purpose' : 'Put the steps into the right order', `/labs/${k}/${m.id}`, 'none', 'practice lab'))),
  ...subjects.map((s) => doc('Quiz', `${s.short} quiz`, 'Basics and real-world questions', `/quizzes/${s.id}`, s.id, 'test practice beginner student level')),
  ...AREAS.flatMap((a) => a.links.map(([to, label, text]) => doc('Page', label, text, to, 'none', a.label))),
]
const byHref = new Map(docs.map((d) => [d.href, d]))

function rank(typed: string[], area: string, need: number) {
  return docs.filter((d) => !area || d.area === area).map((d) => {
    let score = 0, found = 0
    for (const w of typed) {
      const best = d.titleWords.includes(w) ? 8 : d.titleWords.some((x) => x.startsWith(w)) ? 6 : d.keyWords.includes(w) ? 5 : d.keyWords.some((x) => x.startsWith(w)) ? 3 : d.restWords.some((x) => x.startsWith(w)) ? 1 : 0
      if (best) found++
      score += best
    }
    if (d.titleWords.join(' ').startsWith(typed.join(' '))) score += 6
    if (score && ['Reference', 'Lesson'].includes(d.kind)) score += 1
    return { d, score: found >= need ? score : 0 }
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).map((x) => x.d)
}

/** `hits` contain the typed words. `related` are pages that the best hits link to. */
export function search(query: string, area = ''): { hits: Hit[]; related: Hit[]; partial: boolean } {
  const typed = words(query)
  if (!typed.length) return { hits: [], related: [], partial: false }
  let list = rank(typed, area, typed.length)
  const partial = !list.length && typed.length > 1
  if (partial) list = rank(typed, area, 1)
  const hits = list.slice(0, 12), shown = new Set(hits.map((h) => h.href)), votes = new Map<string, number>()
  hits.slice(0, 5).forEach((h, i) => h.links.forEach((l) => { if (!shown.has(l)) votes.set(l, (votes.get(l) ?? 0) + 5 - i) }))
  const related = partial ? [] : [...votes].sort((a, b) => b[1] - a[1]).map(([href]) => byHref.get(href)!).filter((d) => !area || d.area === area).slice(0, 6)
  return { hits, related, partial }
}
