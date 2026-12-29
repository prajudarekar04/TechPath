import { useSyncExternalStore } from 'react'
import { topicById, topicHref } from './content'

/** The last lessons that were opened, newest first. They stay in this browser until the reader removes them. Nothing is sent anywhere. */
const KEY = 'techpath:recent'
const read = (): string[] => { try { const x = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(x) ? x.filter((id) => topicById(id)).slice(0, 3) : [] } catch { return [] } }
let state = read()
const listeners = new Set<() => void>()
const set = (ids: string[]) => {
  state = ids
  try { if (ids.length) localStorage.setItem(KEY, JSON.stringify(ids)); else localStorage.removeItem(KEY) } catch { /* storage is blocked: the list lasts until reload */ }
  listeners.forEach((l) => l())
}
export const remember = (id: string) => { if (state[0] !== id) set([id, ...state.filter((x) => x !== id)].slice(0, 3)) }
export const forget = () => set([])
export const useRecent = () => useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l) } }, () => state).map((id) => ({ ...topicById(id)!, href: topicHref(id) }))
