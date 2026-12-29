import fs from 'node:fs'
import path from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import type { Lesson, Subject } from './src/lib/content'
import type { Reference } from './src/lib/reference'
import { PLACE_WEIGHT, placesOf, sectionOf } from './src/lib/places'
import { words } from './src/lib/text'
import type { Evolution } from './src/lib/evolution'
import { base } from './scripts/site.mjs'
import { VERSIONS_FILE, parseContent } from './scripts/yaml.mjs'

const LESSON_WORDS = '\0lesson-words', TERMS = '\0term-index', content = path.resolve(import.meta.dirname, 'content')
const read = (f: string) => parseContent(fs.readFileSync(path.join(content, f), 'utf8'))
const lessons = () => (fs.readdirSync(path.join(content, 'topics'), { recursive: true }) as string[]).filter((f) => f.endsWith('.yaml')).map((f) => read(`topics/${f}`) as Lesson)
/** For the search: the places of every lesson and the words in them, as "word.0.3". "word!" stands in the title of a step or is code in it, so the lesson explains it. The lessons themselves are loaded only when a lesson is opened. */
function lessonWords() {
  const all = lessons().map((l) => {
    const places = placesOf(l), at = new Map<string, number[]>()
    places.forEach((p, i) => { for (const w of new Set(words(`${p.title} ${p.text}`))) if (!at.has(w) || PLACE_WEIGHT[sectionOf(p.id)] > 0.6) at.set(w, [...(at.get(w) ?? []), i]) })
    for (const w of words(`${l.card.meaning} ${l.card.purpose}`)) if (!at.has(w)) at.set(w, [])
    const named = new Set(places.filter((p) => ['how', 'deep'].includes(sectionOf(p.id))).flatMap((p) => words([p.title, ...(p.text.match(/`[^`]+`/g) ?? [])].join(' '))))
    return { id: l.id, places, at, named }
  })
  // A word that stands in very many lessons does not help to find one of them, unless the lesson explains it.
  const count = new Map<string, number>()
  for (const { at } of all) for (const w of at.keys()) count.set(w, (count.get(w) ?? 0) + 1)
  return Object.fromEntries(all.map(({ id, places, at, named }) => [id, {
    places: places.map((p) => [p.id, p.title.replace(/[`*]/g, '')]), words: [...at].filter(([w]) => named.has(w) || count.get(w)! <= all.length / 4).map(([w, n]) => [named.has(w) ? `${w}!` : w, ...n].join('.')).join(' '),
  }]))
}

/** For the index from A to Z: every term with the places that explain it, best first. "r" = reference, "v" = version change, "l" = place in a lesson. */
function termIndex() {
  const { add, drop } = read('index.yaml') as { add: string[]; drop: string[] }
  const key = (s: string) => s.toLowerCase().replace(/\(.*\)$/, '').replace(/[\s-]/g, ''), skip = new Set(drop.map(key))
  const terms = new Map<string, { name: string; at: Set<string> }>()
  const put = (name: string, place?: string) => {
    const k = key(name), t = terms.get(k) ?? { name, at: new Set<string>() }
    if (skip.has(k) || k.length < 2) return
    if (/[A-Z]/.test(name) && !/[A-Z]/.test(t.name)) t.name = name   // "ArrayList" is a better name than "array list"
    if (place) t.at.add(place)
    terms.set(k, t)
  }
  const code = (s: string) => [...s.matchAll(/`([^`]+)`/g)].map((m) => m[1]).filter((x) => /^[@.]?[A-Za-z][\w.+#-]*(\(\.*\))?$/.test(x))
  for (const c of read('reference/_categories.yaml') as { id: string }[]) for (const r of read(`reference/${c.id}.yaml`) as Reference[]) {
    r.keywords.forEach((k) => put(k, `r:${r.id}`))
    ;[r.title, ...(r.table?.rows.map((x) => x.slice(0, 2).join(' ')) ?? [])].flatMap(code).forEach((k) => put(k, `r:${r.id}`))
  }
  for (const t of versionsBrief()) for (const f of t.features) code(f.title).forEach((k) => put(k, `v:${t.id}#${f.id}`))
  for (const s of read('subjects.yaml') as Subject[]) for (const t of s.topics) put(t.title, `l:${t.id}`)
  add.forEach((k) => put(k))
  const places = lessons().flatMap((l) => placesOf(l).map((p) => ({ lesson: l.id, ...p, title_: ` ${words(p.title).join(' ')} `, text_: ` ${words(p.text).join(' ')} `, code: code(`${p.title} ${p.text}`).map((x) => x.replace(/\(.*\)$/, '')) })))
  for (const t of terms.values()) {
    // A plain word often means something else in running text. "filter" counts only in a heading or as code, "Set" only as the code `Set`, and "JWT" in capitals.
    const name = t.name.replace(/\(.*\)$/, ''), lower = /^[a-z]+$/.test(name), upper = /^[A-Z]{2,}$/.test(name) && new RegExp(`(?<![\\w.])${name}(?!\\w)`), capital = /^(\d+|[A-Z][a-z]*)$/.test(name)
    const w = ` ${words(name).join(' ')} `, best = new Map<string, [score: number, place: string]>()
    for (const p of places) {
      const inTitle = upper ? upper.test(p.title) : !capital && p.title_.includes(w), inText = upper ? upper.test(p.text) : !lower && !capital && p.text_.includes(w)
      const score = (inTitle ? 3 : p.code.includes(name) ? 2 : inText ? 1 : 0) * PLACE_WEIGHT[sectionOf(p.id)]
      if (score > (best.get(p.lesson)?.[0] ?? 0.55)) best.set(p.lesson, [score, p.id])
    }
    for (const [id, [, place]] of [...best].sort((a, b) => b[1][0] - a[1][0]).slice(0, 4)) if (!t.at.has(`l:${id}`)) t.at.add(`l:${id}#${place}`)
  }
  return [...terms.values()].filter((t) => t.at.size).map((t) => [t.name, ...t.at]).sort((a, b) => a[0].replace(/^\W+/, '').localeCompare(b[0].replace(/^\W+/, ''), 'en', { sensitivity: 'base' }))
}

const VERSIONS_BRIEF = '\0versions-brief', evolution = path.resolve(import.meta.dirname, 'content/evolution')
/** For the page lists and the search: every technology without its code samples and notes. The complete files are loaded when they are opened. */
const versionsBrief = () => fs.readdirSync(evolution).filter((f) => f.endsWith('.yaml')).map((f) => {
  const { id, title, kind, category, lessons, versions, features } = parseContent(fs.readFileSync(path.join(evolution, f), 'utf8')) as Evolution
  return {
    id, title, kind, category, lessons, versions: versions.map(({ id, name, released, releasedText, lts, step }) => ({ id, name, released, releasedText, lts, step })),
    features: features.map(({ id, title, text, since, until, sinceText, untilText }) => ({ id, title, text, since, until, sinceText, untilText })),
  }
})

/** Turns every content/*.yaml file into a plain JavaScript module at build time. */
const yaml = (): Plugin => ({
  name: 'techunfold-yaml',
  enforce: 'pre',
  resolveId: (id) => ({ 'virtual:term-index': TERMS, 'virtual:lesson-words': LESSON_WORDS, 'virtual:versions-brief': VERSIONS_BRIEF })[id],
  load(id) {
    const data = id === LESSON_WORDS ? lessonWords() : id === TERMS ? termIndex() : id === VERSIONS_BRIEF ? versionsBrief() : undefined
    if (data) return { code: `export default ${JSON.stringify(data)}`, moduleType: 'js' }
  },
  transform(code, id) {
    if (!id.endsWith('.yaml')) return
    if (code.includes('{{')) this.addWatchFile(VERSIONS_FILE)
    const data = parseContent(code)
    if (path.dirname(id) === evolution) {
      // The results of scripts/check-versions.mjs go to the sample they belong to.
      const file = path.join(evolution, '_checks.json'), tech = data as Evolution, tested = JSON.parse(fs.readFileSync(file, 'utf8'))[tech.id]
      this.addWatchFile(file)
      for (const f of tech.features) f.tested = tested?.[f.id]
    }
    return { code: `export default ${JSON.stringify(data)}`, map: null, moduleType: 'js' }
  },
})

export default defineConfig({
  base, // absolute, because pages such as /topics/redis are one level deeper
  plugins: [yaml(), react(), tailwindcss()],
  // third-party-licenses.md lists the notices of the libraries inside the published files.
  build: { chunkSizeWarningLimit: 700, license: { fileName: 'third-party-licenses.md' } },
})
