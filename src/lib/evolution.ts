import { useEffect, useState } from 'react'
import briefRaw from 'virtual:versions-brief'

/** One version of a technology. `step` marks a version that is named only because a feature arrived in it. */
export interface Version {
  id: string; name?: string; released: string; releasedText?: string; lts?: boolean; end?: string; endText?: string; step?: boolean
  docs?: string; facts?: Record<string, string>; about?: string; issues?: string[]; upgrade?: string[]
}
/** Results of scripts/check-versions.mjs: did the old and the new code work before and at the change? */
export interface Tested { 'old-before'?: boolean; 'old-at'?: boolean; 'new-before'?: boolean; 'new-at'?: boolean; message?: string; prints?: [string, string]; on: [string | null, string] }
/** Something that exists from version `since` on, and up to but not in version `until`. */
export interface Feature {
  id: string; title: string; area: string; since: string; until?: string; sinceText?: string; untilText?: string; preview?: boolean; text: string
  code?: { lang: string; old?: string; new?: string; setup?: string }; tested?: Tested
}
export interface Evolution {
  id: string; title: string; kind: string; category: string; lessons: string[]; what: string; support?: string; ltsNote?: string; checked: string
  sources: [label: string, url: string][]; versions: Version[]; features: Feature[]
}
export type Brief = Pick<Evolution, 'id' | 'title' | 'kind' | 'category' | 'lessons' | 'versions'> & { features: Pick<Feature, 'id' | 'title' | 'text' | 'since' | 'until' | 'sinceText' | 'untilText'>[] }

const ORDER = ['java', 'spring-boot', 'python', 'vbnet', 'dotnet', 'mysql', 'postgresql', 'oracle', 'sqlserver', 'angular', 'node']
const place = (id: string) => (ORDER.indexOf(id) + 1 || ORDER.length + 1)
export const technologies = (briefRaw as Brief[]).sort((a, b) => place(a.id) - place(b.id))
export const technologiesOf = (category: string) => technologies.filter((t) => t.category === category)
export const versionName = (t: Pick<Evolution, 'title'>, v: Version) => v.name ?? `${t.title} ${v.id}`
/** The newest version, and the newest one with long-term support. */
export const latest = (t: Pick<Evolution, 'versions'>) => t.versions[t.versions.length - 1]
export const latestLts = (t: Pick<Evolution, 'versions'>) => [...t.versions].reverse().find((v) => v.lts)
export const versionsHref = (t: Pick<Evolution, 'id' | 'category'>, more: Record<string, string> = {}) => `/reference?${new URLSearchParams({ c: t.category, view: 'versions', tech: t.id, ...more })}`

const files = import.meta.glob<Evolution>('../../content/evolution/*.yaml', { import: 'default' })
export function useEvolution(id: string) {
  const [state, set] = useState<{ id: string; data?: Evolution; error?: boolean }>({ id })
  useEffect(() => {
    let live = true
    files[`../../content/evolution/${id}.yaml`]().then((data) => live && set({ id, data }), () => live && set({ id, error: true }))
    return () => { live = false }
  }, [id])
  return state.id === id ? state : { id }
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
/** "2014-03" becomes "March 2014". */
export const month = (s: string) => `${MONTHS[+s.slice(5, 7) - 1]} ${s.slice(0, 4)}`
/** A month as a number of years, for the chart. Support lasts until the end of its month. */
export const years = (s: string, end = false) => +s.slice(0, 4) + (+s.slice(5, 7) - (end ? 0 : 1)) / 12
export const now = () => { const d = new Date(); return d.getFullYear() + (d.getMonth() + d.getDate() / 31) / 12 }
export const ended = (v: Version) => !!v.end && years(v.end, true) < now()
