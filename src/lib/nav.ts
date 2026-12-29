import { ArrowDownAZ, BookOpen, Database, FileText, Hammer, History, Library, ListChecks, Share2, Waypoints, Wrench } from 'lucide-react'

/** The Projects area is not finished. With false, it is missing in the menus and in search, but its pages can still be opened. */
export const SHOW_PROJECTS: boolean = false

const ALL = [
  { id: 'learn', label: 'Learn', to: '/subjects', icon: BookOpen, hue: 'foundations', text: 'Structured lessons by subject, with suggested learning paths.', links: [
    ['/subjects', 'Subjects', 'All lessons by subject, with filters.'],
    ['/paths', 'Learning paths', 'A suggested order of lessons for a goal.'],
  ] },
  { id: 'reference', label: 'Quick Reference', to: '/reference', icon: Library, hue: 'databases', text: 'Short answers: syntax, commands, examples and definitions.', links: [
    ['/reference', 'All references', 'Syntax, commands and tables by category.'],
    ['/terms', 'Index A–Z', 'Every term, method and keyword, with a link to the exact place that explains it.'],
    ['/fix', 'VB.NET problem finder', 'Paste an error message or choose what you see: first checks, repair and proof.'],
    ['/revision/cards', 'Concept summaries', 'Every lesson topic in three sentences.'],
  ] },
  { id: 'visualize', label: 'Visualize', to: '/visualize', icon: Waypoints, hue: 'llm', text: 'Architecture diagrams, mind maps and step-by-step walkthroughs.', links: [
    ['/architecture', 'Architecture Explorer', 'One application, box by box. Select a part to see its job, its limits and its connections.'],
    ['/mindmaps', 'Mind maps', 'See how the topics of a subject group together.'],
    ['/mindmaps/connect', 'How concepts connect', 'Pick a concept and see what it uses, supports or protects.'],
    ['/labs/walkthroughs', 'Walkthroughs', 'Follow one request step by step and look at the data at each stop.'],
  ] },
  { id: 'practice', label: 'Practice', to: '/practice', icon: ListChecks, hue: 'rag', text: 'Quizzes, exercises, real situations and a program with a mistake to find.', links: [
    ['/quizzes', 'Quizzes', 'Basics or real-world questions from a subject, with an explanation after each answer.'],
    ['/debug/ticket-hours', 'Find the mistake', 'Search a small VB.NET program for the cause of a real problem, with hints and a solution in steps.'],
    ['/labs/tasks', 'Exercises', 'One small implementation task for each lesson.'],
    ['/case-studies', 'Case studies', 'Situations from e-commerce, banking, cloud and the maintenance of older programs. Decide first, then read the reasoning.'],
    ['/labs/match', 'Match', 'Connect each term with its purpose.'],
    ['/labs/arrange', 'Arrange', 'Put the steps of a workflow into the right order.'],
    ['/labs/scenarios', 'Scenarios', 'Read a situation and decide what you would do.'],
    ['/labs/databases', 'Compare databases', 'Say what you need to store and see which type fits.'],
    ['/revision/flip', 'Flip cards', 'Explain a term in your own words, then turn the card.'],
    ['/revision/mistakes', 'Mistakes', 'Repeat the questions you got wrong in this session.'],
  ] },
  { id: 'projects', label: 'Projects', to: '/projects', icon: Hammer, hue: 'security', text: 'A project in ten versions.', links: [
    ['/project', 'SmartDesk project', 'Build an AI-powered support assistant in ten small versions, from a REST API to a guarded agent. Sample data is included.'],
  ] },
] as const satisfies { id: string; label: string; to: string; icon: unknown; hue: string; text: string; links: readonly (readonly [string, string, string])[] }[]
export type Area = (typeof ALL)[number]
/** The areas of the site. The header, the area pages and search all use this list. */
export const AREAS: readonly Area[] = ALL.filter((a) => SHOW_PROJECTS || a.id !== 'projects')

/** Small tools that help to find something. They stand in one menu next to search instead of in tabs of their own. */
export const WAYS = [
  { to: '/terms', label: 'Index A–Z', text: 'Look up a term, method or keyword', icon: ArrowDownAZ },
  { to: '/revision/cards', label: 'Concept summaries', text: 'Any topic in three sentences', icon: FileText },
  { to: '/reference?view=versions', label: 'Compare versions', text: 'What changed in Java, Python or .NET', icon: History },
  { to: '/fix', label: 'Find an error', text: 'First checks for a VB.NET error message', icon: Wrench },
  { to: '/labs/databases', label: 'Choose a database', text: 'Say what you store and see what fits', icon: Database },
  { to: '/mindmaps/connect', label: 'Find connections', text: 'See what a concept uses and supports', icon: Share2 },
]

/** The tools of the Quick Reference are in the menu next to search, so that area has no tabs. */
export const hasTabs = (area: Area, path: string) => area.id !== 'reference' && !isDetail(path)

/** A page about one single thing, such as one reference or lesson. It has its own link back, so the tabs of the area are hidden. */
export const isDetail = (path: string) => /^\/(topics|reference|fix|subjects|quizzes|case-studies|mindmaps)\/./.test(path) && path !== '/mindmaps/connect'

/** Finds the area and the entry that a page belongs to. The longest matching address wins. */
export function locate(path: string) {
  const under = (to: string) => path === to || path.startsWith(`${to}/`)
  if (under('/topics')) return { area: AREAS[0], link: undefined }
  let best: { area: Area; link: string } | undefined
  for (const area of AREAS) for (const [to] of area.links) if (under(to) && to.length > (best?.link.length ?? 0)) best = { area, link: to }
  return best ?? { area: AREAS.find((a) => under(a.to)), link: undefined }
}
