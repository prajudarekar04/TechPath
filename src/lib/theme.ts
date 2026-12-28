import { useSyncExternalStore } from 'react'

/** The colours themselves are in src/index.css. index.html applies the saved choice before the first paint. */
export type Theme = 'system' | 'light' | 'dark'
const KEY = 'techpath:theme'
const scheme = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')!
const listeners = new Set<() => void>()

const current = (): Theme => (scheme.content === 'light' || scheme.content === 'dark' ? scheme.content : 'system')

/** Colours the browser's own bar on phones like the page. */
function paintBrowserBar() {
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!.content = getComputedStyle(document.documentElement).backgroundColor
}
function apply(value: string | null) {
  scheme.content = value === 'light' || value === 'dark' ? value : 'light dark'
  paintBrowserBar()
  listeners.forEach((l) => l())
}
export function setTheme(t: Theme) {
  try { if (t === 'system') localStorage.removeItem(KEY); else localStorage.setItem(KEY, t) } catch { /* storage is blocked: the choice lasts until reload */ }
  apply(t)
}
export const useTheme = () => useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l) } }, current)

window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) apply(e.key ? e.newValue : null) })
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', paintBrowserBar)
paintBrowserBar()
