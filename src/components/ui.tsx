import { Fragment, useEffect, useState, type ReactNode } from 'react'
import { LOOKUPS } from '../lib/nav'
import { Link, useLocation } from 'react-router-dom'
import { Check, Copy, TriangleAlert } from 'lucide-react'
import { TIER, subjectById, topicHref, type Topic } from '../lib/content'

/** Renders `code`, **bold**, *names of menus* and links to sample files, such as [text](samples/file.ps1), inside content strings. Everything else is plain text. */
export function Rich({ children }: { children: string }) {
  return <>{children.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^\s*](?:[^*`]*[^\s*`])?\*|\[[^\]]+\]\(samples\/[\w.-]+\))/g).map((p, i) =>
    p.length > 2 && p.startsWith('`') && p.endsWith('`') ? <code key={i} className="code-inline">{p.slice(1, -1)}</code>
      : p.length > 4 && p.startsWith('**') && p.endsWith('**') ? <strong key={i}>{p.slice(2, -2)}</strong>
        : p.length > 2 && p.startsWith('*') && p.endsWith('*') ? <em key={i}>{p.slice(1, -1)}</em>
          : p.startsWith('[') && p.endsWith(')') && p.includes('](samples/') ? <a key={i} className="link" href={import.meta.env.BASE_URL + p.slice(p.indexOf('](') + 2, -1)} download>{p.slice(1, p.indexOf(']('))}</a>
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
  useEffect(() => { document.title = title ? `${title} – TechUnfold` : 'TechUnfold' }, [title])
}

export function SubjectChip({ id }: { id: string }) {
  const s = subjectById(id)
  return s ? <Link to={`/subjects/${id}`} className={`chip s-${id} hover:underline`}>{s.short}</Link> : null
}
/** Goes to the part of a page that the address names, such as #practise. */
export function useHash() {
  const { hash, key } = useLocation()
  useEffect(() => { if (hash) requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView()) }, [hash, key])
}

/** The way back from a map, game or case to the step of its subject. */
export const Back = ({ to, at }: { to?: string; at: 'see' | 'practise' | 'finished' }) => { const s = subjectById(to); return <p className="mb-2 text-sm">{s ? <Link className="link" to={`/subjects/${s.id}#${at}`}>Back to {s.title}</Link> : <Link className="link" to="/subjects">All subjects</Link>}</p> }

/** The views of the Quick Reference. */
export const LookupTabs = ({ at }: { at: string }) => <nav aria-label="Views" className="view-tabs mb-5">{LOOKUPS.map(([to, label]) => <Link key={to} to={to} aria-current={to === at ? 'page' : undefined}>{label}</Link>)}</nav>

export const TierChip = ({ topic }: { topic: Topic }) => <span className="chip s-none">{TIER[topic.tier]}</span>

export function TopicRow({ topic }: { topic: Topic }) {
  return (
    <div className="flex items-start gap-3 py-2.5">
      <div className="min-w-0 flex-1">
        <Link to={topicHref(topic.id)} className="font-semibold hover:underline">{topic.title}</Link>
        <p className="text-sm text-muted">{topic.summary}</p>
      </div>
      <SubjectChip id={topic.subject} />
    </div>
  )
}

export function TopicLink({ topic, label }: { topic: Topic; label?: string }) {
  return <Link to={topicHref(topic.id)} className={`chip s-${topic.subject} hover:underline`}>{label ?? topic.title}</Link>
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
        <button type="button" className="flex min-h-8 items-center gap-1 rounded-lg px-2 font-semibold hover:bg-hover" onClick={copy}>
          {state === 'ok' ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
          <span aria-live="polite">{state === 'ok' ? 'Copied' : state === 'fail' ? 'Copy blocked by browser' : 'Copy'}</span>
        </button>
      </div>
      <pre className="code-block" tabIndex={0}><code>{source.trimEnd()}</code></pre>
    </div>
  )
}

export const Loading = ({ error }: { error?: boolean }) => error
  ? <div className="card flex flex-wrap items-center gap-3 p-5" role="alert"><TriangleAlert size={20} aria-hidden />The content could not be loaded. Check your connection.<button type="button" className="btn" onClick={() => location.reload()}>Try again</button></div>
  : <p className="p-5 text-muted" role="status">Loading…</p>

export const Empty = ({ children }: { children: ReactNode }) => <div className="card p-6 text-muted">{children}</div>

/** What a program prints. */
export const Output = ({ text }: { text?: string }) => (text ? <><h3 className="text-sm font-bold">Output</h3><pre className="code-block mt-1" tabIndex={0}><code>{text.trimEnd()}</code></pre></> : null)

/** The versions a page was written for. They come from content/versions.yaml. */
export const WrittenFor = ({ versions }: { versions?: string }) => (versions ? <p className="written-for mt-2 text-[0.95rem] text-muted"><strong>Written for:</strong> {versions}</p> : null)
