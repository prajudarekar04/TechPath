import { useState } from 'react'
import { Link } from 'react-router-dom'
import { TIER, subjectById, subjects, topics } from '../lib/content'
import { SUBJECT_ICON } from '../lib/subject-icons'
import { matches } from '../lib/text'
import { Empty, PageHeader, TopicRow, usePageTitle } from '../components/ui'

/** Filters stay as they were when you come back from a lesson. */
let remembered: Record<string, string> = {}

export default function Subjects() {
  usePageTitle('Subjects')
  const [p, setP] = useState(remembered)
  const [limit, setLimit] = useState(20)
  const get = (k: string) => p[k] ?? ''
  const set = (k: string, v: string) => setP((prev) => (remembered = { ...prev, [k]: v }))
  const active = ['q', 'subject', 'tier'].some(get)
  const list = topics.filter((t) => (!get('subject') || t.subject === get('subject')) && (!get('tier') || t.tier === get('tier'))
    && matches(`${t.title} ${t.summary} ${t.id} ${subjectById(t.subject)!.title}`, get('q')))
  const Sel = ({ k, label, opts }: { k: string; label: string; opts: [string, string][] }) => (
    <select className="field max-w-full" aria-label={label} value={get(k)} onChange={(e) => set(k, e.target.value)}><option value="">{label}: any</option>{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
  )
  return (
    <>
      <PageHeader title="Subjects" lead={`${subjects.length} subjects, ${topics.length} topics. Open any lesson directly. No order is required.`} />
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {subjects.map((x) => { const Icon = SUBJECT_ICON[x.id]; return (
          <li key={x.id} className={`s-${x.id}`}>
            <Link to={`/subjects/${x.id}`} className="card flex h-full flex-col p-5 hover:border-[var(--mid)]">
              <span className="grid size-9 place-items-center rounded-xl bg-[var(--soft)] text-[var(--strong)]"><Icon size={19} aria-hidden /></span>
              <h2 className="mt-3 text-lg font-bold">{x.title}</h2>
              <p className="mb-4 mt-1 flex-1 text-[0.95rem] text-muted">{x.purpose}</p>
              <span className="text-sm font-semibold text-[var(--strong)]">{x.topics.length} lessons</span>
            </Link>
          </li>
        ) })}
      </ul>
      <section aria-labelledby="lib" className="mt-10">
        <h2 id="lib" className="mb-3 text-xl font-bold">Find a topic</h2>
        <div className="flex flex-wrap gap-2">
          <input type="search" className="field w-full sm:w-64" placeholder="Filter by word" aria-label="Filter topics by word" value={get('q')} onChange={(e) => set('q', e.target.value)} />
          {Sel({ k: 'subject', label: 'Subject', opts: subjects.map((x) => [x.id, x.short]) })}
          {Sel({ k: 'tier', label: 'Importance', opts: Object.entries(TIER) })}
          {active && <button type="button" className="btn" onClick={() => setP((remembered = {}))}>Clear filters</button>}
        </div>
        {active ? (
          <div className="mt-4">
            <p role="status" className="mb-1 text-sm text-muted" data-testid="filter-count">{list.length} {list.length === 1 ? 'topic' : 'topics'}</p>
            {list.length ? <div className="card divide-y divide-line px-5 py-1">{list.slice(0, limit).map((t) => <TopicRow key={t.id} topic={t} />)}</div> : <Empty>No topic matches these filters. Remove one and try again.</Empty>}
            {list.length > limit && <button type="button" className="btn mt-3" onClick={() => setLimit(limit + 40)}>Show more</button>}
          </div>
        ) : <p className="mt-3 text-muted">Type a word or choose a filter to see matching topics.</p>}
      </section>
    </>
  )
}
