import raw from '../../content/problems.yaml'
import type { Change } from './content'
import { words } from './text'

export interface Problem {
  id: string; group: string; title: string; match: string[]; words: string; reproduced: boolean; means: string; check: string[]
  fix: string; change?: Omit<Change, 'title'>; trap: string; prove: string; lessons: string[]; references: string[]
}
export const problems = raw as Problem[]
export const GROUPS: [id: string, title: string][] = [
  ['errors', 'Error messages in the code'], ['results', 'Wrong or missing results'], ['data', 'Database'], ['start', 'Installation and start'],
  ['window', 'Windows: frozen, slow or empty'], ['web', 'Web Forms'], ['tools', 'Visual Studio, build and migration'],
]
const patterns = new Map(problems.map((p) => [p.id, p.match.map((m) => new RegExp(m))]))
const FILLER = new Set(words('a an the is was of to in on at and or not it my this that with for from by no i has have are be system exception error vb net microsoft line'))
const own = problems.map((p) => ({ p, main: new Set(words(`${p.title} ${p.words}`)), rest: new Set(words(`${p.means} ${p.check.join(' ')}`)) }))
const has = (set: Set<string>, w: string) => set.has(w) || (w.length > 3 && [...set].some((x) => x.startsWith(w)))

/** Finds problems for a pasted error message or a few typed words. A known message always comes before similar words. */
export function findProblems(text: string): { list: Problem[]; exact: boolean } {
  const t = text.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ')
  const exact = problems.filter((p) => patterns.get(p.id)!.some((r) => r.test(t)))
  if (exact.length) return { list: exact, exact: true }
  const typed = [...new Set(words(t))].filter((w) => w.length > 1 && !FILLER.has(w)).slice(0, 40)
  if (!typed.length) return { list: [], exact: false }
  const score = new Map<Problem, number>()
  for (const w of typed) {
    const found = own.map((o) => (has(o.main, w) ? 3 : has(o.rest, w) ? 1 : 0)), total = found.filter(Boolean).length
    // A word that fits few problems says more than a word that fits many.
    own.forEach((o, i) => { if (found[i]) score.set(o.p, (score.get(o.p) ?? 0) + found[i] * Math.log(1 + problems.length / total)) })
  }
  const best = Math.max(0, ...score.values())
  return { list: [...score].filter(([, s]) => s >= best / 2).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([p]) => p), exact: false }
}
