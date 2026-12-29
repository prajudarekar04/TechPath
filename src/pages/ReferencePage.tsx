import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import NotFound from '../components/NotFound'
import BeforeAfter from '../components/BeforeAfter'
import VersionLinks from '../components/VersionLinks'
import { technologiesOf } from '../lib/evolution'
import { Code, Output, Rich, TopicLink, WrittenFor, usePageTitle } from '../components/ui'
import { subjectById, topicById } from '../lib/content'
import { categoryById, referenceById, references } from '../lib/reference'

const Block = ({ title, children }: { title: string; children: ReactNode }) => <section><h2 className="mb-2 text-xl font-bold">{title}</h2>{children}</section>

export default function ReferencePage() {
  const r = referenceById(useParams().id)
  usePageTitle(r ? `${r.title} (quick reference)` : 'Reference')
  if (!r) return <NotFound />
  const cat = categoryById(r.category), subject = subjectById(cat.subject)!
  const same = references.filter((x) => x.category === r.category), i = same.indexOf(r), prev = same[i - 1], next = same[i + 1]
  return (
    <article className={`s-${cat.subject}`}>
      <p className="mb-2 text-sm"><Link className="link" to="/reference">Quick Reference</Link> <span aria-hidden>/</span> <Link className="link" to={`/reference?c=${cat.id}`}>{cat.title}</Link></p>
      <h1 className="text-3xl font-bold">{r.title}</h1>
      <p className="prose-tp mt-2 text-lg"><Rich>{r.summary}</Rich></p>
      <WrittenFor versions={subject.versions} />
      <div className="mt-7 grid gap-8 lg:grid-cols-[minmax(0,1fr)_270px]">
        <div className="min-w-0 space-y-7">
          {r.table && (
            <div className="card overflow-x-auto" role="region" aria-label={`${r.title}: overview`} tabIndex={0}>
              <table className="ref-table"><thead><tr>{r.table.head.map((h, n) => <th key={n} scope="col">{h}</th>)}</tr></thead>
                <tbody>{r.table.rows.map((row, n) => <tr key={n}>{row.map((c, k) => k === 0 ? <th key={k} scope="row"><Rich>{c}</Rich></th> : <td key={k}><Rich>{c}</Rich></td>)}</tr>)}</tbody></table>
            </div>
          )}
          {r.syntax && <Block title="Syntax"><Code {...r.syntax} /></Block>}
          {r.example && <Block title={r.example.title ? `Example: ${r.example.title}` : 'Example'}><Code lang={r.example.lang} source={r.example.source} /><Output text={r.example.output} /></Block>}
          {r.change && <Block title={`Before and after: ${r.change.title}`}><BeforeAfter change={r.change} /></Block>}
          {r.tip && <p className="prose-tp rounded-xl bg-[var(--soft)] px-5 py-4"><strong>Good to know: </strong><Rich>{r.tip}</Rich></p>}
          <Block title="Common uses"><ul className="list-disc space-y-1 pl-5">{r.uses.map((u) => <li key={u}><Rich>{u}</Rich></li>)}</ul></Block>
        </div>
        <aside className="space-y-7">
          <section><h2 className="mb-2 font-bold">Related references</h2><ul>{r.related.map((id) => <li key={id}><Link className="link inline-flex min-h-8 items-center" to={`/reference/${id}`}>{referenceById(id)!.title}</Link></li>)}</ul></section>
          <VersionLinks of={technologiesOf(cat.id)} />
          <section><h2 className="mb-2 font-bold">Learn it in depth</h2><div className="flex flex-wrap gap-1.5">{r.lessons.map((id) => <TopicLink key={id} topic={topicById(id)!} />)}</div><p className="mt-3 text-[0.95rem]"><Link className="link" to={`/subjects/${subject.id}`}>Subject: {subject.title}</Link></p></section>
        </aside>
      </div>
      <nav aria-label={`More in ${cat.title}`} className="mt-9 flex flex-wrap justify-between gap-2">{prev ? <Link className="btn" to={`/reference/${prev.id}`}><ArrowLeft size={16} aria-hidden />{prev.title}</Link> : <span />}{next && <Link className="btn" to={`/reference/${next.id}`}>{next.title}<ArrowRight size={16} aria-hidden /></Link>}</nav>
    </article>
  )
}
