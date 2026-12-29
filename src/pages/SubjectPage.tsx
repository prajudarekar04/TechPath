import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { TIER, subjectById, topicHref } from '../lib/content'
import { NEXT_SUBJECT, practise, seeIt } from '../lib/activities'
import { categories } from '../lib/reference'
import NotFound from '../components/NotFound'
import { PageHeader, WrittenFor, useHash, usePageTitle } from '../components/ui'

/** Every subject has the same five steps, so readers always know where to start and when they are done. */
const STEPS = [['start', 'Start here'], ['lessons', 'Lessons'], ['see', 'See it'], ['practise', 'Practise'], ['finished', 'Finished']] as const

function Step({ n, children, extra }: { n: number; children: ReactNode; extra?: ReactNode }) {
  const [id, title] = STEPS[n - 1]
  return (
    <section id={id} aria-labelledby={`h-${id}`} className="scroll-mt-20">
      <div className="mb-3 flex flex-wrap items-center gap-3"><span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--soft)] font-bold text-[var(--strong)]">{n}</span><h2 id={`h-${id}`} className="mr-auto text-2xl font-bold">{title}</h2>{extra}</div>
      {children}
    </section>
  )
}
const Items = ({ list }: { list: { to: string; label: string; text: string }[] }) => <ul className="card divide-y divide-line px-5 py-1">{list.map((x) => <li key={x.to} className="py-3"><Link to={x.to} className="font-semibold hover:underline">{x.label}</Link><p className="text-[0.95rem] text-muted">{x.text}</p></li>)}</ul>

export default function SubjectPage() {
  const x = subjectById(useParams().id)
  const [all, setAll] = useState(true)
  usePageTitle(x?.title ?? 'Subject')
  // A page that belongs to a subject leads back to its step, for example /subjects/databases#practise.
  useHash()
  if (!x) return <NotFound />
  const refs = categories.filter((c) => c.subject === x.id), next = subjectById(NEXT_SUBJECT[x.id])!
  return (
    <div className={`s-${x.id} max-w-4xl`}>
      <p className="mb-2 text-sm"><Link className="link" to="/subjects">All subjects</Link></p>
      <PageHeader title={x.title} lead={x.purpose} />
      <nav aria-label="Steps of this subject" className="-mt-3 mb-8"><ol className="flex flex-wrap items-center gap-x-1 gap-y-1">{STEPS.map(([id, title], i) => <li key={id} className="flex items-center gap-1">{i > 0 && <ArrowRight size={14} aria-hidden className="text-muted" />}<Link replace to={`#${id}`} className="link inline-flex min-h-9 items-center px-1.5">{title}</Link></li>)}</ol></nav>
      <div className="space-y-12">
        <Step n={1}>
          <div className="rounded-[18px] bg-[var(--soft)] p-6">
            <p className="prose-tp">{x.why}</p>
            {x.versions && <WrittenFor versions={x.versions} />}
            <Link to={topicHref(x.topics[0].id)} className="btn btn-primary mt-4">Start with lesson 1: {x.topics[0].title}<ArrowRight size={16} aria-hidden className="shrink-0" /></Link>
          </div>
          {x.maintain && (
            <section aria-labelledby="maintain" className="card mt-4 p-6">
              <h3 id="maintain" className="text-lg font-bold">{x.maintain.title}</h3>
              <p className="prose-tp mt-1">{x.maintain.text}</p>
              <ul className="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-2">{x.maintain.links.map(([to, label, text]) => <li key={to}><Link className="link font-semibold" to={to}>{label}</Link><p className="text-[0.95rem] text-muted">{text}</p></li>)}</ul>
            </section>
          )}
        </Step>
        <Step n={2} extra={<div className="flex gap-1.5"><button type="button" className="btn" aria-pressed={all} onClick={() => setAll(true)}>All {x.topics.length}</button><button type="button" className="btn" aria-pressed={!all} onClick={() => setAll(false)}>Essential only</button></div>}>
          <ol className="card divide-y divide-line px-5 py-1">
            {x.topics.filter((t) => all || t.tier === 'essential').map((t) => (
              <li key={t.id} className="flex items-start gap-3 py-3"><div className="min-w-0 flex-1"><Link to={topicHref(t.id)} className="font-semibold hover:underline">{t.index + 1}. {t.title}</Link><p className="text-[0.95rem] text-muted">{t.summary}</p></div>{t.tier !== 'essential' && <span className="chip s-none mt-1 shrink-0">{TIER[t.tier]}</span>}</li>
            ))}
          </ol>
        </Step>
        <Step n={3}><Items list={seeIt(x.id)} /></Step>
        <Step n={4}><Items list={practise(x.id)} /></Step>
        <Step n={5}>
          <div className="card p-6">
            <p className="prose-tp"><strong>You should now be able to do this: </strong>{x.example}</p>
            <p className="prose-tp mt-3"><strong>To repeat it later: </strong><Link className="link" to={`/revision/cards?s=${x.id}`}>every lesson in three sentences</Link>{refs.length > 0 && <>, or the quick reference for {refs.map((c, i) => <span key={c.id}>{i > 0 && (i === refs.length - 1 ? ' and ' : ', ')}<Link className="link" to={`/reference?c=${c.id}`}>{c.title}</Link></span>)}</>}.</p>
            <Link className="btn btn-primary mt-5" to={`/subjects/${next.id}`}>Next subject: {next.title}<ArrowRight size={16} aria-hidden className="shrink-0" /></Link>
          </div>
        </Step>
      </div>
    </div>
  )
}
