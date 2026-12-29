import casesRaw from '../../content/case-studies.yaml'
import debugRaw from '../../content/debug.yaml'
import labsRaw from '../../content/labs.yaml'
import walksRaw from '../../content/walkthroughs.yaml'
import { topicById } from './content'
import { maps } from './maps'

type Item = { to: string; label: string; text: string }
const labs = labsRaw as { match: { id: string; title: string; pairs: { topic: string }[] }[]; arrange: { id: string; title: string; topic: string }[]; scenarios: { topic: string }[] }
const of = (topic: string) => topicById(topic)!.subject
const most = (list: string[]) => [...new Set(list)].sort((a, b) => list.filter((x) => x === b).length - list.filter((x) => x === a).length)[0]

/** Each game, map and case has one home. The one map about a complete application belongs to AI Application Development. */
export const matchSubject = (m: { pairs: { topic: string }[] }) => most(m.pairs.map((p) => of(p.topic)))
export const mapSubject = (m: { subject?: string | null }) => m.subject ?? 'ai-apps'
export const scenarioCount = (s: string) => labs.scenarios.filter((x) => of(x.topic) === s).length

/** Step 3 of a subject: pictures and walkthroughs. */
export const seeIt = (s: string): Item[] => [
  ...maps.filter((m) => mapSubject(m) === s).map((m) => ({ to: `/mindmaps/${m.id}`, label: m.subject ? 'Mind map' : `Mind map: ${m.title}`, text: m.description })),
  ...(walksRaw as { id: string; title: string; question: string; subject: string }[]).filter((w) => w.subject === s).map((w) => ({ to: `/labs/walkthroughs/${w.id}`, label: `Step by step: ${w.title}`, text: w.question })),
  ...(s === 'databases' ? [{ to: '/labs/databases', label: 'Compare databases', text: 'Say what you need to store and see which type fits.' }] : []),
  ...(s === 'ai-apps' ? [{ to: '/architecture', label: 'Architecture Explorer', text: 'One complete AI-powered application, box by box.' }, { to: '/mindmaps/connect', label: 'How concepts connect', text: 'Pick a concept and see what it uses, supports or protects.' }] : []),
]

/** Step 4 of a subject: from easy to real situations. */
export const practise = (s: string): Item[] => [
  { to: `/quizzes/${s}`, label: 'Quiz', text: 'Ten questions, basics or real-world, with an explanation after each answer.' },
  { to: `/revision/flip?s=${s}`, label: 'Flip cards', text: 'Explain each term in your own words, then turn the card.' },
  ...labs.match.filter((m) => matchSubject(m) === s).map((m) => ({ to: `/labs/match/${m.id}`, label: m.title, text: 'Connect each term with its purpose.' })),
  ...labs.arrange.filter((a) => of(a.topic) === s).map((a) => ({ to: `/labs/arrange/${a.id}`, label: `Put in order: ${a.title}`, text: 'Bring the steps into the right order.' })),
  { to: `/labs/tasks?s=${s}`, label: 'Exercises', text: 'One small task to build for each lesson.' },
  ...(scenarioCount(s) ? [{ to: `/labs/scenarios?s=${s}`, label: 'Scenarios', text: 'Read a situation and decide what you would do.' }] : []),
  ...(debugRaw as { id: string; title: string; subject: string }[]).filter((d) => d.subject === s).map((d) => ({ to: `/debug/${d.id}`, label: `Find the mistake: ${d.title}`, text: 'Search a small program for the cause of a real problem.' })),
  ...(casesRaw as { id: string; title: string; subject: string }[]).filter((c) => c.subject === s).map((c) => ({ to: `/case-studies/${c.id}`, label: `Case study: ${c.title}`, text: 'Decide first, then read the reasoning.' })),
]

/** A sensible subject to continue with. */
export const NEXT_SUBJECT: Record<string, string> = { web: 'foundations', python: 'dsa', dsa: 'foundations', foundations: 'databases', databases: 'devops', devops: 'llm', llm: 'rag', rag: 'ai-apps', 'ai-apps': 'security', security: 'devops', vbnet: 'databases' }
