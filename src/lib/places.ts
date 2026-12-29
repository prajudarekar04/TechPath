import type { Lesson } from './content'

/** The sections of a lesson that hold text, with their titles on the page. */
export const SECTION_TITLE: Record<string, string> = {
  intro: 'Simple introduction', why: 'Why does it exist?', how: 'How it works', deep: 'How it works', change: 'Before and after', diagram: 'See it in a system', example: 'Practical example',
  proscons: 'Advantages and limitations', revision: 'Quick revision',
}
/** How well a section explains something. The steps explain; the summary at the end only names it. */
export const PLACE_WEIGHT: Record<string, number> = { how: 1, deep: 0.95, change: 0.9, example: 0.8, intro: 0.75, proscons: 0.6, revision: 0.6, why: 0.5, diagram: 0.3 }
export const sectionOf = (place: string) => place.split('.')[0]

export interface Place { id: string; title: string; text: string }
/** The parts of a lesson that a search result can open. `how.0` is the first step, `deep.0` the first technical detail. */
export function placesOf(l: Lesson): Place[] {
  const part = (id: string, title: string, ...text: (string | undefined)[]) => ({ id, title, text: text.filter(Boolean).join('\n') })
  return [
    ...l.how.steps.map((s, i) => part(`how.${i}`, s.title, s.text)),
    ...(l.how.deeper ?? []).map((s, i) => part(`deep.${i}`, s.title, s.text)),
    ...(l.database ? [part('how.db', 'Questions about this database', ...Object.values(l.database))] : []),
    ...(l.change ? [part('change', l.change.title, l.change.why)] : []),
    part('example', l.example.title, l.example.text, l.example.code?.source, ...l.example.explain),
    part('intro', '', l.intro), part('proscons', '', ...l.pros, ...l.cons, l.useWhen, l.avoidWhen), part('revision', '', ...l.revision), part('why', '', l.why),
    part('diagram', '', ...l.diagram.nodes.map((n) => n.label)),
  ]
}
/** The address that opens a lesson at a place and marks the words there. */
export const placeHref = (topic: string, place: string, find = '') => `/topics/${topic}?${new URLSearchParams({ open: place, ...(find && { find }) })}`
export const placeLabel = (place: string, title: string) => { const s = SECTION_TITLE[sectionOf(place)]; return title && title !== s ? `${s} › ${title}` : s }
