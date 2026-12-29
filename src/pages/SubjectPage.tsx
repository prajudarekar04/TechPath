import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowRight, PlayCircle } from 'lucide-react'
import { TIER, subjectById, topicById, topicHref } from '../lib/content'
import { SHOW_PROJECTS } from '../lib/nav'
import { categories } from '../lib/reference'
import NotFound from '../components/NotFound'
import { PageHeader, WrittenFor, usePageTitle } from '../components/ui'
import walks from '../../content/walkthroughs.yaml'

const MAP: Record<string, string> = { foundations: 'software-engineering', databases: 'databases', llm: 'ai-llm', rag: 'rag', 'ai-apps': 'agents-tools', security: 'security-observability', vbnet: 'vbnet', web: 'web', python: 'python', dsa: 'dsa', devops: 'devops' }

export default function SubjectPage() {
  const x = subjectById(useParams().id)
  const [tier, setTier] = useState('all')
  usePageTitle(x?.title ?? 'Subject')
  if (!x) return <NotFound />
  const refs = categories.filter((c) => c.subject === x.id)
  const walk = (walks as { id: string; subject: string; title: string }[]).find((w) => w.subject === x.id)
  const list = x.topics.filter((t) => tier === 'all' || t.tier === 'essential')
  return (
    <div className={`s-${x.id}`}>
      <p className="mb-2 text-sm"><Link className="link" to="/subjects">Subjects</Link></p>
      <PageHeader title={x.title} lead={x.purpose} />
      {x.versions && <div className="-mt-4 mb-6"><WrittenFor versions={x.versions} /></div>}
      <div className="mb-8 grid gap-6 rounded-[18px] bg-[var(--soft)] p-6 md:grid-cols-[1fr_300px]">
        <div><h2 className="font-bold text-[var(--strong)]">Why learn this?</h2><p className="prose-tp mt-1">{x.why}</p></div>
        <div className="flex items-center md:justify-end"><Link to={topicHref(x.topics[0].id)} className="btn btn-primary">Start: {x.topics[0].title}<ArrowRight size={16} aria-hidden className="shrink-0" /></Link></div>
      </div>
      {x.maintain && (
        <section aria-labelledby="maintain" className="card mb-8 p-6">
          <h2 id="maintain" className="text-xl font-bold">{x.maintain.title}</h2>
          <p className="prose-tp mt-1">{x.maintain.text}</p>
          <ul className="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-2">{x.maintain.links.map(([to, label, text]) => <li key={to}><Link className="link font-semibold" to={to}>{label}</Link><p className="text-[0.95rem] text-muted">{text}</p></li>)}</ul>
        </section>
      )}
      <div className="grid gap-8 lg:grid-cols-[1fr_280px]">
        <section aria-labelledby="topics" className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 id="topics" className="text-xl font-bold">Lessons</h2>
            <div className="flex gap-1.5"><button type="button" className="btn" aria-pressed={tier === 'all'} onClick={() => setTier('all')}>All</button><button type="button" className="btn" aria-pressed={tier !== 'all'} onClick={() => setTier('essential')}>Essential only</button></div>
          </div>
          <ol className="card divide-y divide-line px-5 py-1">
            {list.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 sm:flex-nowrap">
                <div className="min-w-0 flex-1 basis-60">
                  <Link to={topicHref(t.id)} className="font-semibold hover:underline">{t.index + 1}. {t.title}</Link>
                  <p className="text-sm text-muted">{t.summary}</p>
                  <p className="mt-0.5 text-xs text-muted">{TIER[t.tier]}{t.pre.length > 0 && <>. After {t.pre.map((p) => topicById(p)!.title).join(', ')}</>}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
        <aside className="space-y-6">
          <section><h2 className="font-bold">Practical example</h2><p className="mt-1 text-[0.95rem] text-muted">{x.example}</p>{walk && <Link to={`/labs/walkthroughs/${walk.id}`} className="btn mt-3"><PlayCircle size={17} aria-hidden />Play it step by step</Link>}</section>
          <section><h2 className="font-bold">Visualize and practise</h2>
            <ul className="mt-1 space-y-1 [&_a]:inline-flex [&_a]:min-h-9 [&_a]:items-center">
              <li><Link className="link" to={`/mindmaps/${MAP[x.id]}`}>Mind map of this subject</Link></li>
              <li><Link className="link" to={`/quizzes/${x.id}`}>Quiz on this subject</Link></li>
              {x.id === 'databases' && <li><Link className="link" to="/labs/databases">Compare the databases</Link></li>}
              {SHOW_PROJECTS && <li><Link className="link" to="/project">SmartDesk project</Link></li>}
            </ul></section>
          {refs.length > 0 && <section><h2 className="font-bold">Quick references</h2><ul className="mt-1 [&_a]:inline-flex [&_a]:min-h-9 [&_a]:items-center">{refs.map((c) => <li key={c.id}><Link className="link" to={`/reference?c=${c.id}`}>{c.title}</Link></li>)}</ul></section>}
        </aside>
      </div>
    </div>
  )
}
