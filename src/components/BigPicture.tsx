import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowRight, BookOpen, Bot, Database, Monitor, Server, MessageSquareReply, UserRound } from 'lucide-react'
import { topicHref, type Layer } from '../lib/content'

export const STATIONS = [
  { id: 'user', label: 'User', hint: 'asks a question', topic: 'user-prompts', subject: 'llm', icon: UserRound },
  { id: 'frontend', label: 'Frontend', hint: 'sends JSON', topic: 'json-api', subject: 'foundations', icon: Monitor },
  { id: 'backend', label: 'Backend', hint: 'checks and decides', topic: 'layered-architecture', subject: 'foundations', icon: Server },
  { id: 'ai', label: 'AI layer', hint: 'prompts the model', topic: 'ai-app-architecture', subject: 'ai-apps', icon: Bot },
  { id: 'knowledge', label: 'Knowledge and tools', hint: 'bring real facts', topic: 'what-is-rag', subject: 'rag', icon: BookOpen },
  { id: 'data', label: 'Databases', hint: 'keep the data', topic: 'relational-databases', subject: 'databases', icon: Database },
  { id: 'response', label: 'Response', hint: 'checked, with sources', topic: 'sources-citations', subject: 'rag', icon: MessageSquareReply },
]

/** The path of one request. Each stop opens its lesson. */
export function BigPicture() {
  return (
    <ol className="flex flex-col items-stretch gap-1 lg:flex-row lg:items-center">
      {STATIONS.map((s, i) => (
        <Fragment key={s.id}>
          {i > 0 && <li aria-hidden className="grid place-items-center text-[#8d97b8]"><ArrowRight size={16} className="hidden lg:block" /><ArrowDown size={16} className="lg:hidden" /></li>}
          <li className={`s-${s.subject} min-w-0 flex-1`}>
            <Link to={topicHref(s.topic)} className="flex h-full items-center gap-3 rounded-2xl border-2 border-[var(--mid)] bg-[var(--soft)] px-3 py-2.5 text-[var(--strong)] hover:border-[var(--strong)] lg:min-h-32 lg:flex-col lg:justify-center lg:gap-1.5 lg:px-1.5 lg:text-center">
              <s.icon size={22} aria-hidden className="shrink-0" />
              <span><span className="block font-bold leading-tight">{s.label}</span><span className="block text-xs leading-snug">{s.hint}</span></span>
            </Link>
          </li>
        </Fragment>
      ))}
    </ol>
  )
}

const WHERE: Record<Layer, { on: string[]; text: string }> = {
  practice: { on: [], text: 'This is a working practice. It supports every part of the application while you build it.' },
  frontend: { on: ['frontend', 'backend'], text: 'It works between the frontend and the backend.' },
  backend: { on: ['backend'], text: 'It lives in the backend, the part that checks and decides.' },
  ai: { on: ['ai'], text: 'It belongs to the AI layer, called by the backend.' },
  knowledge: { on: ['knowledge'], text: 'It helps bring the right document text to the model.' },
  tools: { on: ['ai', 'knowledge'], text: 'It connects the AI layer to live systems and data.' },
  data: { on: ['data'], text: 'It lives in the data layer, behind the backend.' },
  guard: { on: STATIONS.map((s) => s.id), text: 'It protects or watches every stop on the path.' },
}
/** "You are here": shows where a topic sits on the same path in every lesson. */
export function YouAreHere({ layer, subject }: { layer: Layer; subject: string }) {
  const w = WHERE[layer]
  return (
    <div className={`s-${subject}`}>
      <ol className="flex flex-wrap items-center gap-x-1 gap-y-1.5 text-xs font-semibold" aria-label="Where this topic fits">
        {STATIONS.map((s, i) => {
          const on = w.on.includes(s.id)
          return <Fragment key={s.id}>{i > 0 && <li aria-hidden className="text-[#a3abc0]">›</li>}<li aria-current={on ? 'location' : undefined} className={`rounded-full border px-2.5 py-0.5 ${on ? 'border-[var(--strong)] bg-[var(--soft)] text-[var(--strong)]' : 'border-line text-[#6b7391]'}`}>{s.label}</li></Fragment>
        })}
      </ol>
      <p className="mt-1.5 text-sm text-muted">{w.text}</p>
    </div>
  )
}
