import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowRight, PlayCircle } from 'lucide-react'
import { START, TIER, subjectById, topicById, topicHref } from '../lib/content'
import { isDone, startOf, statusOf, useStore } from '../lib/store'
import NotFound from '../components/NotFound'
import { PageHeader, Progress, StatusDot, StatusSelect, usePageTitle } from '../components/ui'
import walks from '../../content/walkthroughs.yaml'

const MAP: Record<string, string> = { foundations: 'software-engineering', databases: 'databases', llm: 'ai-llm', rag: 'rag', 'ai-apps': 'agents-tools', security: 'security-observability' }

export default function SubjectPage() {
  const x = subjectById(useParams().id)
  const s = useStore()
  const [tier, setTier] = useState('all')
  usePageTitle(x?.title ?? 'Subject')
  if (!x) return <NotFound />
  const next = x.topics.find((t) => !isDone(s, t.id))
  const walk = (walks as { id: string; subject: string; title: string }[]).find((w) => w.subject === x.id)
  const list = x.topics.filter((t) => tier === 'all' || t.tier === 'essential')
  return (
    <div className={`s-${x.id}`}>
      <p className="mb-2 text-sm"><Link className="link" to="/subjects">Subjects</Link></p>
      <PageHeader title={x.title} lead={x.purpose} />
      <div className="mb-8 grid gap-6 rounded-[18px] bg-[var(--soft)] p-6 md:grid-cols-[1fr_300px]">
        <div><h2 className="font-bold text-[var(--strong)]">Why learn this?</h2><p className="prose-tp mt-1">{x.why}</p></div>
        <div className="flex flex-col justify-center gap-3">
          <div className="[--soft:#fff]"><Progress list={x.topics} label={`${x.title} progress`} /></div>
          {next ? <Link to={topicHref(next.id)} className="btn btn-primary">Next: {next.title}<ArrowRight size={16} aria-hidden className="shrink-0" /></Link> : <Link to={`/quizzes/${x.id}`} className="btn btn-primary">All done. Take the quiz</Link>}
        </div>
      </div>
      <div className="grid gap-8 lg:grid-cols-[1fr_280px]">
        <section aria-labelledby="topics" className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 id="topics" className="text-xl font-bold">Topics</h2>
            <div className="flex gap-1.5"><button type="button" className="btn" aria-pressed={tier === 'all'} onClick={() => setTier('all')}>All</button><button type="button" className="btn" aria-pressed={tier !== 'all'} onClick={() => setTier('essential')}>Essential only</button></div>
          </div>
          <ol className="card divide-y divide-line px-5 py-1">
            {list.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 sm:flex-nowrap">
                <StatusDot status={statusOf(s, t.id)} />
                <div className="min-w-0 flex-1 basis-60">
                  <Link to={topicHref(t.id)} className="font-semibold hover:underline">{t.index + 1}. {t.title}</Link>
                  <p className="text-sm text-muted">{t.summary}</p>
                  <p className="mt-0.5 text-xs text-muted">{TIER[t.tier]}, {START[startOf(s, t)].toLowerCase()}{t.pre.length > 0 && <>. After {t.pre.map((p) => topicById(p)!.title).join(', ')}</>}</p>
                </div>
                <StatusSelect topic={t} />
              </li>
            ))}
          </ol>
        </section>
        <aside className="space-y-6">
          <section><h2 className="font-bold">Practical example</h2><p className="mt-1 text-[0.95rem] text-muted">{x.example}</p>{walk && <Link to={`/labs/walkthroughs/${walk.id}`} className="btn mt-3"><PlayCircle size={17} aria-hidden />Play it step by step</Link>}</section>
          <section><h2 className="font-bold">Practise and remember</h2>
            <ul className="mt-1 space-y-1 [&_a]:inline-flex [&_a]:min-h-9 [&_a]:items-center">
              <li><Link className="link" to={`/mindmaps/${MAP[x.id]}`}>Mind map of this subject</Link></li>
              <li><Link className="link" to={`/quizzes/${x.id}`}>Quiz on this subject</Link></li>
              {x.id === 'databases' && <li><Link className="link" to="/labs/databases">Compare the databases</Link></li>}
              <li><Link className="link" to="/project">IntelliPLM project</Link></li>
            </ul></section>
        </aside>
      </div>
    </div>
  )
}
