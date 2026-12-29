import { BookOpen, Library } from 'lucide-react'

/** The SmartDesk project is not finished. With false, search and the sitemap leave it out, but its pages can still be opened. */
export const SHOW_PROJECTS: boolean = false

/** The site has two doors. Everything about a subject is on the page of that subject, see src/lib/activities.ts. */
export const AREAS = [
  { id: 'learn', label: 'Learn', to: '/subjects', icon: BookOpen, hue: 'foundations', text: 'Choose a subject. Its page has the lessons, diagrams and practice in one order.' },
  { id: 'reference', label: 'Quick Reference', to: '/reference', icon: Library, hue: 'databases', text: 'Short answers: syntax, commands, examples and definitions.' },
] as const

/** The views of the Quick Reference. The same tabs stand above each of them. */
export const LOOKUPS = [
  ['/reference', 'References', 'Syntax, commands and tables by category.'],
  ['/reference?view=versions', 'Versions & Evolution', 'What changed in each version of a technology.'],
  ['/terms', 'Index A–Z', 'Every term, method and keyword, with a link to the exact place that explains it.'],
  ['/fix', 'VB.NET problem finder', 'Paste an error message or choose what you see: first checks, repair and proof.'],
] as const

/** Pages that search can find and that have no list of their own. */
export const TOOLS = [
  ['/architecture', 'Architecture Explorer', 'One application, box by box. Select a part to see its job, its limits and its connections.'],
  ['/mindmaps/connect', 'How concepts connect', 'Pick a concept and see what it uses, supports or protects.'],
  ['/labs/databases', 'Compare databases', 'Say what you need to store and see which type fits.'],
  ['/labs/scenarios', 'Scenarios', 'Read a situation and decide what you would do.'],
  ['/labs/tasks', 'Exercises', 'One small implementation task for each lesson.'],
  ['/revision/flip', 'Flip cards', 'Explain a term in your own words, then turn the card.'],
  ['/revision/cards', 'Concept summaries', 'Every lesson topic in three sentences.'],
  ['/revision/mistakes', 'Mistakes', 'Repeat the questions you got wrong in this session.'],
] as const

/** Finds the area that a page belongs to. */
export const locate = (path: string) => (/^\/(reference|terms|fix)(\/|$)/.test(path) ? AREAS[1] : path === '/' || path.startsWith('/project') ? undefined : AREAS[0])
