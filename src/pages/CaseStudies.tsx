import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import raw from '../../content/case-studies.yaml'
import NotFound from '../components/NotFound'
import { Back, PageHeader, Rich, TopicLink, usePageTitle } from '../components/ui'
import { topicById } from '../lib/content'
import { referenceById } from '../lib/reference'

interface Case { id: string; title: string; area: string; subject: string; situation: string; decisions: { question: string; answer: string }[]; result: string; topics: string[]; references: string[] }
const cases = raw as Case[]

function Study({ c }: { c: Case }) {
  const [open, setOpen] = useState<number[]>([])
  return (
    <article className={`s-${c.subject}`}>
      <Back to={c.subject} at="practise" />
      <PageHeader title={c.title} />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_270px]">
        <div className="space-y-7">
          <section><h2 className="text-xl font-bold">The situation</h2><p className="prose-tp mt-1"><Rich>{c.situation}</Rich></p></section>
          <section><h2 className="mb-1 text-xl font-bold">Your decisions</h2><p className="mb-3 text-muted">Think of your own answer first.</p>
            <ol className="card divide-y divide-line px-5">{c.decisions.map((d, i) => { const on = open.includes(i); return <li key={d.question} className="py-4"><h3 className="font-bold">{i + 1}. {d.question}</h3>{on && <p className="prose-tp mt-1.5"><Rich>{d.answer}</Rich></p>}<button type="button" className="btn mt-3" aria-expanded={on} aria-label={`${on ? 'Hide' : 'Show'} the reasoning for question ${i + 1}`} onClick={() => setOpen(on ? open.filter((x) => x !== i) : [...open, i])}>{on ? 'Hide the reasoning' : 'Show the reasoning'}</button></li> })}</ol></section>
          <section><h2 className="text-xl font-bold">One possible result</h2>{open.length === c.decisions.length ? <p className="prose-tp mt-1"><Rich>{c.result}</Rich></p> : <p className="mt-1 text-muted">Open the reasoning of all {c.decisions.length} questions to see it.</p>}</section>
        </div>
        <aside className="space-y-7"><section><h2 className="mb-2 font-bold">Lessons</h2><div className="flex flex-wrap gap-1.5">{c.topics.map((t) => <TopicLink key={t} topic={topicById(t)!} />)}</div></section><section><h2 className="mb-1 font-bold">Quick references</h2><ul>{c.references.map((r) => <li key={r}><Link className="link inline-flex min-h-8 items-center" to={`/reference/${r}`}>{referenceById(r)!.title}</Link></li>)}</ul></section></aside>
      </div>
    </article>
  )
}

export default function CaseStudies() {
  const { id } = useParams()
  const c = cases.find((x) => x.id === id)
  usePageTitle(c?.title ?? 'Case studies')
  return c ? <Study key={c.id} c={c} /> : <NotFound />
}
