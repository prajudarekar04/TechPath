import { useEffect, useState } from 'react'
import subjectsRaw from '../../content/subjects.yaml'

export type Tier = 'essential' | 'optional' | 'advanced'
export type Layer = 'practice' | 'frontend' | 'backend' | 'ai' | 'knowledge' | 'tools' | 'data' | 'guard'

export interface Topic { id: string; title: string; tier: Tier; layer: Layer; pre: string[]; summary: string; versions?: string; subject: string; index: number }
export interface Subject { id: string; title: string; short: string; purpose: string; why: string; example: string; versions?: string; topics: Topic[]; maintain?: { title: string; text: string; links: [to: string, label: string, text: string][] } }
export interface TitledText { title: string; text: string }
export interface DiagramNode { id: string; label: string; note: string; topic?: string; focus?: boolean }
export interface Diagram { caption: string; nodes: DiagramNode[]; edges: [string, string, string?][] }
export interface Question { q: string; options: string[]; answer: number; why: string }
/** One state of a before-and-after view. Exactly one of tables, code, commits or boxes is used. */
export interface ChangeState {
  tables?: { name: string; head: string[]; rows: string[][] }[]
  code?: string
  commits?: [id: string, lane: number, ...parents: string[]][]; refs?: Record<string, string>; head?: string
  boxes?: [id: string, label: string, column: number, row: number][]; links?: [from: string, to: string, label?: string][]
}
export interface Change { title: string; before: ChangeState; action: string; after: ChangeState; why: string }
export interface Lesson {
  id: string; intro: string; why: string; analogy?: TitledText & { match: [string, string][]; note?: string }
  how: { steps: TitledText[]; deeper?: TitledText[] }
  figure?: { file: string; caption: string; alt: string }; change?: Change
  diagram: Diagram
  example: TitledText & { code?: { lang: string; source: string; output?: string }; explain: string[] }
  database?: Record<'problem' | 'data' | 'why' | 'vsSql' | 'when' | 'unnecessary' | 'aiRole', string>
  related: { topic: string; why: string }[]
  pros: string[]; cons: string[]; useWhen: string; avoidWhen: string
  revision: string[]; basics: Question[]; quiz: Question[]
  task: { title: string; goal: string; steps: string[]; hint: string; done: string }
  card: { meaning: string; purpose: string; example: string }
}

export const subjects: Subject[] = (subjectsRaw as Subject[]).map((s) => ({
  ...s, topics: s.topics.map((t, index) => ({ versions: s.versions, ...t, subject: s.id, index })),
}))
export const topics: Topic[] = subjects.flatMap((s) => s.topics)
const topicMap = new Map(topics.map((t) => [t.id, t]))
const subjectMap = new Map(subjects.map((s) => [s.id, s]))
export const topicById = (id?: string) => (id ? topicMap.get(id) : undefined)
export const subjectById = (id?: string | null) => (id ? subjectMap.get(id) : undefined)
export const unlocks = (id: string) => topics.filter((t) => t.pre.includes(id))

export const TIER: Record<Tier, string> = { essential: 'Essential', optional: 'Optional', advanced: 'Advanced' }
/** The two kinds of quiz questions of every lesson. */
export const LEVELS = [
  { id: 'basics', label: 'Basics', text: 'Short questions about terms and simple facts. For students and beginners.', of: (l: Lesson) => l.basics },
  { id: 'real', label: 'Real-world', text: 'Read a situation from a project and decide. For those who know the basics.', of: (l: Lesson) => l.quiz },
] as const
export type Level = (typeof LEVELS)[number]
/** The name under which a quiz result is kept for this session. */
export const resultId = (id: string, level: Level) => `${id}:${level.id}`
export const topicHref = (id: string) => `/topics/${id}`

/** Lessons are split into one file per subject and loaded only when needed. */
type Bundle = { default: Record<string, unknown> }
const loaders: Record<string, () => Promise<Bundle>> = {
  foundations: () => import('../bundles/foundations'),
  web: () => import('../bundles/web'),
  python: () => import('../bundles/python'),
  dsa: () => import('../bundles/dsa'),
  devops: () => import('../bundles/devops'),
  databases: () => import('../bundles/databases'),
  llm: () => import('../bundles/llm'),
  rag: () => import('../bundles/rag'),
  'ai-apps': () => import('../bundles/ai-apps'),
  vbnet: () => import('../bundles/vbnet'),
  security: () => import('../bundles/security'),
}
const cache = new Map<string, Promise<Map<string, Lesson>>>()
export function loadSubject(id: string) {
  let p = cache.get(id)
  if (!p) {
    p = loaders[id]().then((m) => new Map((Object.values(m.default) as Lesson[]).map((l) => [l.id, l])))
    p.catch(() => cache.delete(id))
    cache.set(id, p)
  }
  return p
}

/** Loads the lessons of the given subjects. Returns null while loading. */
export function useLessons(ids: string[]) {
  const key = ids.join()
  const [state, set] = useState<{ key: string; data: Map<string, Lesson> | null; error: boolean }>({ key, data: null, error: false })
  useEffect(() => {
    let live = true
    Promise.all(key.split(',').filter(Boolean).map(loadSubject))
      .then((maps) => live && set({ key, data: new Map(maps.flatMap((m) => [...m])), error: false }))
      .catch(() => live && set({ key, data: null, error: true }))
    return () => { live = false }
  }, [key])
  return state.key === key ? state : { key, data: null, error: false }
}
export const ALL_SUBJECT_IDS = subjects.map((s) => s.id)
