import { useSyncExternalStore } from 'react'

/** Practice results of this browser tab only. Closing the tab deletes them. Nothing is sent anywhere. */
export interface Session {
  quiz: Record<string, { score: number; total: number; tries: number }>
  mistakes: Record<string, { topic: string; q: string }>
  solved: Record<string, true>
}
const KEY = 'techpath:session'
const empty = (): Session => ({ quiz: {}, mistakes: {}, solved: {} })

function read(): Session {
  try {
    const raw = JSON.parse(sessionStorage.getItem(KEY) ?? 'null')
    return raw && raw.quiz && raw.mistakes && raw.solved ? raw : empty()
  } catch { return empty() }
}
let state = read()
const listeners = new Set<() => void>()
function update(next: Partial<Session>) {
  state = { ...state, ...next }
  try { sessionStorage.setItem(KEY, JSON.stringify(state)) } catch { /* storage is blocked: results last until reload */ }
  listeners.forEach((l) => l())
}
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }
export const useSession = () => useSyncExternalStore(subscribe, () => state)

export function recordAnswer(topic: string, q: string, ok: boolean) {
  const { [`${topic}|${q}`]: _, ...rest } = state.mistakes
  update({ mistakes: ok ? rest : { ...rest, [`${topic}|${q}`]: { topic, q } } })
}
export function recordQuiz(id: string, score: number, total: number) {
  update({ quiz: { ...state.quiz, [id]: { score, total, tries: (state.quiz[id]?.tries ?? 0) + 1 } } })
}
export const recordSolved = (id: string) => update({ solved: { ...state.solved, [id]: true } })
export const clearSession = () => update(empty())
