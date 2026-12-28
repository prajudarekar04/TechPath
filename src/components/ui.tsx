import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Bookmark as BookmarkIcon, Check, Copy, TriangleAlert } from 'lucide-react'
import { START, TIER, subjectById, topicHref, type Topic } from '../lib/content'
import { STATUS, isDone, progress, saveNote, setStatus, statusOf, toggleBookmark, useStore, type Bookmark, type Status } from '../lib/store'

/** Renders `code` and **bold** inside content strings. Everything else is plain text. */
export function Rich({ children }: { children: string }) {
  return <>{children.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).map((p, i) =>
    p.length > 2 && p.startsWith('`') && p.endsWith('`') ? <code key={i} className="code-inline">{p.slice(1, -1)}</code>
      : p.length > 4 && p.startsWith('**') && p.endsWith('**') ? <strong key={i}>{p.slice(2, -2)}</strong>
        : <Fragment key={i}>{p}</Fragment>)}</>
}

export function PageHeader({ title, lead, children }: { title: string; lead?: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-bold">{title}</h1>
        {lead && <p className="prose-tp mt-1.5 text-muted">{lead}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  )
}

export function usePageTitle(title: string) {
  useEffect(() => { document.title = title ? `${title} – TechPath` : 'TechPath' }, [title])
}

export function SubjectChip({ id }: { id: string }) {
  const s = subjectById(id)
  return s ? <Link to={`/subjects/${id}`} className={`chip s-${id} hover:underline`}>{s.short}</Link> : null
}
export const TierChip = ({ topic }: { topic: Topic }) => <span className="chip s-none">{TIER[topic.tier]}</span>
export const StartChip = ({ start }: { start: keyof typeof START }) => <span className="chip s-none">{START[start]}</span>

export function Progress({ list, label }: { list?: Topic[]; label: string }) {
  const p = progress(useStore(), list)
  return (
    <div className="flex items-center gap-3 text-sm">
      <div role="progressbar" aria-label={label} aria-valuenow={p.pct} aria-valuemin={0} aria-valuemax={100} className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--soft)]">
        <div className="h-full rounded-full bg-[var(--strong)]" style={{ width: `${p.pct}%` }} />
      </div>
      <span className="tabular-nums text-muted">{p.done} of {p.total}</span>
    </div>
  )
}

const DOT: Record<Status, string> = { 'not-started': 'bg-white border-[#a9b0c4]', learning: 'bg-[#a3cbef] border-[#1d5a92]', revision: 'bg-[#f0ce8e] border-[#855000]', completed: 'bg-[#1f6b3f] border-[#1f6b3f]', known: 'bg-[#a9d8b8] border-[#1f6b3f]' }
export const StatusDot = ({ status }: { status: Status }) => <span title={STATUS[status]} className={`inline-block size-3 shrink-0 rounded-full border-2 ${DOT[status]}`}><span className="sr-only">{STATUS[status]}</span></span>

export function StatusSelect({ topic }: { topic: Topic }) {
  const s = useStore()
  return (
    <select className="field" aria-label={`Status of ${topic.title}`} value={statusOf(s, topic.id)} onChange={(e) => setStatus(topic.id, e.target.value as Status)}>
      {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
    </select>
  )
}

export function BookmarkButton({ item, text }: { item: Bookmark; text?: boolean }) {
  const on = useStore().bookmarks.some((b) => b.kind === item.kind && b.id === item.id)
  const label = on ? 'Remove bookmark' : 'Bookmark'
  return (
    <button type="button" className={text ? 'btn' : 'icon-btn'} aria-label={text ? undefined : `${label}: ${item.title}`} title={label} onClick={() => toggleBookmark(item)}>
      <BookmarkIcon size={18} fill={on ? 'currentColor' : 'none'} aria-hidden />{text && (on ? 'Bookmarked' : 'Bookmark')}
    </button>
  )
}

export function TopicRow({ topic, extra }: { topic: Topic; extra?: ReactNode }) {
  const s = useStore()
  return (
    <div className={`s-${topic.subject} flex items-center gap-3 py-2.5`}>
      <StatusDot status={statusOf(s, topic.id)} />
      <div className="min-w-0 flex-1">
        <Link to={topicHref(topic.id)} className="font-semibold hover:underline">{topic.title}</Link>
        <p className="text-sm text-muted">{topic.summary}</p>
      </div>
      {extra}
    </div>
  )
}

export function TopicLink({ topic, label }: { topic: Topic; label?: string }) {
  const done = isDone(useStore(), topic.id)
  return <Link to={topicHref(topic.id)} className={`chip s-${topic.subject} hover:underline`}>{done && <Check size={13} aria-label="done" />}{label ?? topic.title}</Link>
}

export function Code({ source, lang }: { source: string; lang?: string }) {
  const [state, set] = useState<'idle' | 'ok' | 'fail'>('idle')
  const copy = () => {
    const done = (v: 'ok' | 'fail') => { set(v); setTimeout(() => set('idle'), 1800) }
    if (!navigator.clipboard) return done('fail')
    navigator.clipboard.writeText(source).then(() => done('ok'), () => done('fail'))
  }
  return (
    <div className="my-3 min-w-0">
      <div className="mb-1 flex items-center justify-between text-xs text-muted">
        <span className="font-mono">{lang}</span>
        <button type="button" className="flex min-h-8 items-center gap-1 rounded-lg px-2 font-semibold hover:bg-[#e9ecf3]" onClick={copy}>
          {state === 'ok' ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
          <span aria-live="polite">{state === 'ok' ? 'Copied' : state === 'fail' ? 'Copy blocked by browser' : 'Copy'}</span>
        </button>
      </div>
      <pre className="code-block" tabIndex={0}><code>{source.trimEnd()}</code></pre>
    </div>
  )
}

/** Saves while typing, so nothing is lost when the page is closed. */
export function NoteEditor({ id, label, rows = 5 }: { id: string; label: string; rows?: number }) {
  const saved = useStore().notes[id]
  const [text, setText] = useState(saved?.text ?? '')
  const latest = useRef(text)
  useEffect(() => { if ((saved?.text ?? '') !== latest.current) { latest.current = saved?.text ?? ''; setText(latest.current) } }, [saved?.text])
  return (
    <div>
      <label className="mb-1 block text-sm font-semibold" htmlFor={`note-${id}`}>{label}</label>
      <textarea id={`note-${id}`} className="field w-full leading-relaxed" rows={rows} value={text} placeholder="Explain it in your own words…"
        onChange={(e) => { latest.current = e.target.value; setText(e.target.value); saveNote(id, e.target.value) }} />
      <p className="mt-1 text-xs text-muted">{saved ? `Saved in this browser, ${new Date(saved.at).toLocaleString()}` : 'Notes save automatically in this browser.'}</p>
    </div>
  )
}

export const Loading = ({ error }: { error?: boolean }) => error
  ? <div className="card flex flex-wrap items-center gap-3 p-5" role="alert"><TriangleAlert size={20} aria-hidden />The content could not be loaded. Check your connection.<button type="button" className="btn" onClick={() => location.reload()}>Try again</button></div>
  : <p className="p-5 text-muted" role="status">Loading…</p>

export const Empty = ({ children }: { children: ReactNode }) => <div className="card p-6 text-muted">{children}</div>

export function Tabs({ base, items, current }: { base: string; items: [string, string][]; current: string }) {
  return (
    <nav aria-label="Sections" className="mb-6 flex flex-wrap gap-1.5">
      {items.map(([id, label]) => <Link key={id} to={`${base}/${id}`} aria-current={id === current ? 'page' : undefined} className={`btn ${id === current ? 'btn-primary' : ''}`}>{label}</Link>)}
    </nav>
  )
}
