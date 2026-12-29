import { Link, useParams } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import raw from '../../content/paths.yaml'
import NotFound from '../components/NotFound'
import { PageHeader, usePageTitle } from '../components/ui'
import { topicById, topicHref } from '../lib/content'

const paths = raw as { id: string; title: string; for: string; outcome: string; subject: string; topics: string[] }[]

/** One goal with its lessons in order. The list of goals is on the page Learn. */
export default function Paths() {
  const p = paths.find((x) => x.id === useParams().id)
  usePageTitle(p?.title ?? 'Page not found')
  if (!p) return <NotFound />
  return (
    <div className={`s-${p.subject} max-w-3xl`}>
      <p className="mb-2 text-sm"><Link className="link" to="/subjects#goals">All goals</Link></p>
      <PageHeader title={p.title} lead={p.for} />
      <Link to={topicHref(p.topics[0])} className="btn btn-primary -mt-2 mb-6">Start with lesson 1<ArrowRight size={16} aria-hidden /></Link>
      <ol className="card divide-y divide-line px-5 py-1">{p.topics.map((id, i) => { const t = topicById(id)!; return <li key={id} className="py-3"><Link to={topicHref(id)} className="font-semibold hover:underline">{i + 1}. {t.title}</Link><p className="text-[0.95rem] text-muted">{t.summary}</p></li> })}</ol>
      <p className="prose-tp mt-6 rounded-[18px] bg-[var(--soft)] p-5"><strong>At the end: </strong>{p.outcome}</p>
    </div>
  )
}
