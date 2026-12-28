import { Link } from 'react-router-dom'
import raw from '../../content/paths.yaml'
import { PageHeader, usePageTitle } from '../components/ui'
import { topicById, topicHref } from '../lib/content'

const paths = raw as { id: string; title: string; for: string; outcome: string; subject: string; topics: string[] }[]

export default function Paths() {
  usePageTitle('Learning paths')
  return (
    <>
      <PageHeader title="Learning paths" lead="A suggested order for a goal. Nothing is locked, so skip what you know and start where you like." />
      <div className="space-y-5">
        {paths.map((p) => (
          <section key={p.id} aria-labelledby={`path-${p.id}`} className={`card s-${p.subject} grid gap-x-10 gap-y-4 p-6 lg:grid-cols-[320px_minmax(0,1fr)]`}>
            <div><h2 id={`path-${p.id}`} className="text-xl font-bold">{p.title}</h2><p className="mt-1 text-[0.95rem] text-muted">{p.for}</p><p className="mt-2 text-[0.95rem]"><strong>At the end: </strong>{p.outcome}</p></div>
            <ol className="grid content-start gap-x-6 sm:grid-cols-2">{p.topics.map((id, i) => <li key={id}><Link to={topicHref(id)} className="flex min-h-10 items-center gap-3 hover:underline"><span className="grid size-6 shrink-0 place-items-center rounded-lg bg-[var(--soft)] text-sm font-bold text-[var(--strong)]">{i + 1}</span>{topicById(id)!.title}</Link></li>)}</ol>
          </section>
        ))}
      </div>
    </>
  )
}
