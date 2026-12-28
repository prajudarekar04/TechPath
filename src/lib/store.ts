import { useSyncExternalStore } from 'react'
import { subjects, topicById, topics, type Start, type Topic } from './content'

export type Status = 'not-started' | 'learning' | 'revision' | 'completed' | 'known'
export const STATUS: Record<Status, string> = {
  'not-started': 'Not started', learning: 'Learning', revision: 'Needs revision', completed: 'Completed', known: 'Already understood',
}
export type BookmarkKind = 'topic' | 'diagram' | 'map' | 'architecture'
export interface Bookmark { kind: BookmarkKind; id: string; title: string; href: string }
export interface Score { score: number; total: number; at: number }
export interface State {
  version: 1
  status: Record<string, Status>
  start: Record<string, Start>
  reviews: Record<string, { at: number; count: number }>
  recent: string[]
  bookmarks: Bookmark[]
  notes: Record<string, { text: string; at: number }>
  mistakes: Record<string, { topic: string; q: string; at: number }>
  quiz: Record<string, { best: Score; last: Score; tries: number }>
  labs: Record<string, { done: boolean; tries: number }>
  tasks: Record<string, boolean>
  project: Record<string, number[]>
  phases: string[]
}
const KEY = 'techpath:v1'
const empty = (): State => ({
  version: 1, status: {}, start: {}, reviews: {}, recent: [], bookmarks: [], notes: {}, mistakes: {},
  quiz: {}, labs: {}, tasks: {}, project: {}, phases: subjects.map((s) => s.id),
})

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
/** Accepts saved or imported data only if every part has the expected basic type. */
function clean(raw: unknown): State | null {
  if (!isObj(raw) || raw.version !== 1) return null
  const out = empty() as unknown as Record<string, unknown>
  for (const [k, def] of Object.entries(out)) {
    const v = raw[k]
    if (Array.isArray(def) ? Array.isArray(v) : isObj(def) ? isObj(v) : false) out[k] = v
  }
  const s = out as unknown as State
  s.recent = s.recent.filter((id) => topicById(id))
  s.status = Object.fromEntries(Object.entries(s.status).filter(([id, v]) => topicById(id) && v in STATUS))
  s.start = Object.fromEntries(Object.entries(s.start).filter(([, v]) => ['familiar', 'revise', 'new'].includes(v)))
  s.reviews = Object.fromEntries(Object.entries(s.reviews).filter(([id, v]) => topicById(id) && isObj(v) && typeof v.at === 'number' && typeof v.count === 'number'))
  s.notes = Object.fromEntries(Object.entries(s.notes).filter(([, v]) => isObj(v) && typeof v.text === 'string' && typeof v.at === 'number'))
  s.bookmarks = s.bookmarks.filter((b) => isObj(b) && ['topic', 'diagram', 'map', 'architecture'].includes(b.kind) && typeof b.id === 'string' && typeof b.title === 'string' && typeof b.href === 'string' && /^\/(?!\/)/.test(b.href))
  s.mistakes = Object.fromEntries(Object.entries(s.mistakes).filter(([, v]) => isObj(v) && typeof v.topic === 'string' && typeof v.q === 'string'))
  const score = (x: unknown) => isObj(x) && typeof x.score === 'number' && typeof x.total === 'number'
  s.quiz = Object.fromEntries(Object.entries(s.quiz).filter(([, v]) => isObj(v) && score(v.best) && score(v.last)))
  s.labs = Object.fromEntries(Object.entries(s.labs).filter(([, v]) => isObj(v)))
  s.project = Object.fromEntries(Object.entries(s.project).filter(([, v]) => Array.isArray(v)))
  const ids = subjects.map((x) => x.id)
  s.phases = [...new Set([...s.phases.filter((id) => ids.includes(id)), ...ids])]
  return s
}

let saveFailed = false
function read(): State {
  try { return clean(JSON.parse(localStorage.getItem(KEY) ?? 'null')) ?? empty() } catch { return empty() }
}
let state = read()
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
export function update(fn: (draft: State) => void) {
  const next = structuredClone(state)
  fn(next)
  state = next
  try { localStorage.setItem(KEY, JSON.stringify(state)); saveFailed = false } catch { saveFailed = true }
  emit()
}
window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) { state = read(); emit() } })
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }
export const useStore = () => useSyncExternalStore(subscribe, () => state)
export const useSaveFailed = () => useSyncExternalStore(subscribe, () => saveFailed)

export const exportState = () => JSON.stringify(state, null, 2)
export function importState(text: string) {
  let next: State | null = null
  try { next = clean(JSON.parse(text)) } catch { /* handled below */ }
  if (!next) return false
  const ready = next
  update((d) => { Object.assign(d, ready) })
  return true
}
export const resetState = () => update((d) => { Object.assign(d, empty()) })

export const statusOf = (s: State, id: string): Status => s.status[id] ?? 'not-started'
export const startOf = (s: State, t: Topic): Start => s.start[t.id] ?? t.start
export const isDone = (s: State, id: string) => ['completed', 'known'].includes(statusOf(s, id))

export function setStatus(id: string, status: Status) {
  update((d) => {
    d.status[id] = status
    if (status === 'completed') d.reviews[id] ??= { at: Date.now(), count: 0 }
    if (status === 'not-started') { delete d.status[id]; delete d.reviews[id] }
  })
}
export function visitTopic(id: string) {
  if (state.recent[0] === id && state.status[id]) return
  update((d) => {
    d.recent = [id, ...d.recent.filter((x) => x !== id)].slice(0, 12)
    d.status[id] ??= 'learning'
  })
}
export function toggleBookmark(b: Bookmark) {
  update((d) => {
    const i = d.bookmarks.findIndex((x) => x.kind === b.kind && x.id === b.id)
    if (i >= 0) d.bookmarks.splice(i, 1); else d.bookmarks.unshift(b)
  })
}
export function saveNote(id: string, text: string) {
  update((d) => { if (text.trim()) d.notes[id] = { text, at: Date.now() }; else delete d.notes[id] })
}

export function progress(s: State, list: Topic[] = topics) {
  const done = list.filter((t) => isDone(s, t.id)).length
  return { done, total: list.length, pct: list.length ? Math.round((done / list.length) * 100) : 0 }
}
export const orderedSubjects = (s: State) => s.phases.map((id) => subjects.find((x) => x.id === id)!)
export function upcoming(s: State, n: number) {
  return orderedSubjects(s).flatMap((x) => x.topics).filter((t) => t.tier !== 'advanced' && ['not-started'].includes(statusOf(s, t.id))).slice(0, n)
}
export function currentTopic(s: State): Topic {
  const learning = s.recent.find((id) => statusOf(s, id) === 'learning')
  return topicById(learning) ?? upcoming(s, 1)[0] ?? topics.find((t) => !isDone(s, t.id)) ?? topics[0]
}

/** Simple spaced repetition: a completed topic comes back after 3, 7, 21 and then every 60 days. */
const GAPS = [3, 7, 21, 60]
const DAY = 86_400_000
export function dueTopics(s: State) {
  return topics.filter((t) => {
    const st = statusOf(s, t.id)
    if (st === 'revision') return true
    const r = s.reviews[t.id]
    return st === 'completed' && !!r && Date.now() - r.at >= GAPS[Math.min(r.count, GAPS.length - 1)] * DAY
  })
}
export function reviewed(id: string, ok: boolean) {
  update((d) => {
    d.status[id] = ok ? 'completed' : 'revision'
    d.reviews[id] = { at: Date.now(), count: ok ? (d.reviews[id]?.count ?? 0) + 1 : 0 }
  })
}
export const qKey = (topic: string, q: string) => `${topic}|${q}`
export function recordAnswer(topic: string, q: string, ok: boolean) {
  update((d) => { if (ok) delete d.mistakes[qKey(topic, q)]; else d.mistakes[qKey(topic, q)] = { topic, q, at: Date.now() } })
}
export function recordQuiz(id: string, score: number, total: number) {
  update((d) => {
    const last = { score, total, at: Date.now() }
    const old = d.quiz[id]
    d.quiz[id] = { last, tries: (old?.tries ?? 0) + 1, best: old && old.best.score / old.best.total >= score / total ? old.best : last }
  })
}
export function recordLab(id: string, done: boolean) {
  update((d) => { d.labs[id] = { done: done || !!d.labs[id]?.done, tries: (d.labs[id]?.tries ?? 0) + 1 } })
}
