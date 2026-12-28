import type { Change } from './content'
import catRaw from '../../content/reference/_categories.yaml'

export interface Snippet { lang: string; source: string }
export interface Reference {
  id: string; title: string; summary: string; keywords: string[]; category: string
  syntax?: Snippet
  table?: { head: string[]; rows: string[][] }
  example?: Snippet & { title?: string; output?: string }
  change?: Change
  uses: string[]; tip?: string; related: string[]; lessons: string[]
}
export interface Category { id: string; title: string; subject: string; text: string }
export const categories = catRaw as Category[]

const files = import.meta.glob<Reference[]>(['../../content/reference/*.yaml', '!**/_*.yaml'], { eager: true, import: 'default' })
export const references: Reference[] = categories.flatMap((c) => files[`../../content/reference/${c.id}.yaml`].map((r) => ({ ...r, category: c.id })))
const byId = new Map(references.map((r) => [r.id, r]))
export const referenceById = (id?: string) => (id ? byId.get(id) : undefined)
export const categoryById = (id: string) => categories.find((c) => c.id === id)!
export const referencesForTopic = (topic: string) => references.filter((r) => r.lessons.includes(topic))
