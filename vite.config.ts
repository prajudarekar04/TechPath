import fs from 'node:fs'
import path from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import type { Lesson } from './src/lib/content'
import type { Evolution } from './src/lib/evolution'
import { VERSIONS_FILE, parseContent } from './scripts/yaml.mjs'

const LESSON_WORDS = '\0lesson-words'
/** For the search: the different words of every lesson. The lessons themselves are loaded only when a lesson is opened. */
function lessonWords() {
  const lessons: [string, Set<string>][] = [], root = path.resolve(import.meta.dirname, 'content/topics')
  for (const f of fs.readdirSync(root, { recursive: true }) as string[]) {
    if (!f.endsWith('.yaml')) continue
    const l = parseContent(fs.readFileSync(path.join(root, f), 'utf8')) as Lesson
    const text = [l.intro, ...l.revision, l.card.meaning, l.card.purpose, l.example.title, ...[...l.how.steps, ...(l.how.deeper ?? [])].flatMap((s) => [s.title, s.text]), ...l.diagram.nodes.map((n) => n.label)]
    lessons.push([l.id, new Set(text.join(' ').toLowerCase().split(/[^\p{L}\p{N}+#]+/u).filter((w) => w.length > 1))])
  }
  // A word that stands in very many lessons does not help to find one of them.
  const count = new Map<string, number>()
  for (const [, set] of lessons) for (const w of set) count.set(w, (count.get(w) ?? 0) + 1)
  return Object.fromEntries(lessons.map(([id, set]) => [id, [...set].filter((w) => count.get(w)! <= lessons.length / 4).join(' ')]))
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
  resolveId: (id) => ({ 'virtual:lesson-words': LESSON_WORDS, 'virtual:versions-brief': VERSIONS_BRIEF })[id],
  load(id) {
    const data = id === LESSON_WORDS ? lessonWords() : id === VERSIONS_BRIEF ? versionsBrief() : undefined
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
  base: './', // relative paths: works under any GitHub Pages repository name
  plugins: [yaml(), react(), tailwindcss()],
  // third-party-licenses.md lists the notices of the libraries inside the published files.
  build: { chunkSizeWarningLimit: 700, license: { fileName: 'third-party-licenses.md' } },
})
