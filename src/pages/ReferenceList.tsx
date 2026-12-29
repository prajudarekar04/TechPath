import { lazy, Suspense, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Empty, Loading, LookupTabs, PageHeader, Rich, usePageTitle } from '../components/ui'
import { categories, references } from '../lib/reference'
import { technologies, technologiesOf } from '../lib/evolution'
import { matches } from '../lib/text'

const Versions = lazy(() => import('../components/Versions'))

export default function ReferenceList() {
  const [params, setParams] = useSearchParams()
  const cat = categories.find((c) => c.id === params.get('c'))
  const [q, setQ] = useState('')
  const hasVersions = cat ? technologiesOf(cat.id).length > 0 : true, versions = params.get('view') === 'versions' && hasVersions
  const tech = versions ? technologies.find((t) => t.id === params.get('tech') && t.category === cat?.id) ?? (cat && technologiesOf(cat.id)[0]) : undefined
  usePageTitle(versions ? `${tech?.title ?? 'All'} versions` : cat ? `${cat.title} reference` : 'Quick Reference')
  const found = references.filter((r) => (!cat || r.category === cat.id) && matches(`${r.title} ${r.summary} ${r.keywords.join(' ')}`, q))
  const groups = categories.map((c) => ({ c, list: found.filter((r) => r.category === c.id) })).filter((g) => g.list.length)
  const choose = (id: string) => setParams(id ? { c: id } : {})
  return (
    <>
      <PageHeader title="Quick Reference" lead="Short explanations, syntax, commands and examples. Each entry links to the lesson that goes deeper." />
      {!cat && <LookupTabs at={versions ? '/reference?view=versions' : '/reference'} />}
      <div className="grid gap-x-10 gap-y-5 lg:grid-cols-[230px_minmax(0,1fr)]">
        <aside>
          <select className="field w-full lg:hidden" aria-label="Category" value={cat?.id ?? ''} onChange={(e) => choose(e.target.value)}><option value="">All categories</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select>
          <nav aria-label="Categories" className="sticky top-20 hidden lg:block">
            <ul>{[{ id: '', title: 'All categories' }, ...categories].map((c) => <li key={c.id}><Link to={c.id ? `/reference?c=${c.id}` : '/reference'} aria-current={(cat?.id ?? '') === c.id ? 'true' : undefined} className={`flex min-h-9 items-center rounded-lg px-2.5 text-[0.95rem] ${(cat?.id ?? '') === c.id ? 'bg-hover font-bold' : 'hover:bg-hover'}`}>{c.title}</Link></li>)}</ul>
          </nav>
        </aside>
        <div className="min-w-0">
          {cat && hasVersions && (
            <nav aria-label="Views" className="view-tabs mb-5">
              {[['', 'References'], ['versions', 'Versions & Evolution']].map(([id, label]) => <Link key={label} to={`/reference?${new URLSearchParams({ ...(cat && { c: cat.id }), ...(id && { view: id }) })}`} aria-current={versions === !!id ? 'page' : undefined}>{label}</Link>)}
            </nav>
          )}
          {versions ? <Suspense fallback={<Loading />}><Versions category={cat?.id} /></Suspense> : <>
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <input type="search" className="field w-full sm:w-80" placeholder={cat ? `Filter ${cat.title}` : 'Filter references'} aria-label="Filter references" value={q} onChange={(e) => setQ(e.target.value)} />
            <p role="status" className="text-sm text-muted" data-testid="ref-count">{found.length} {found.length === 1 ? 'entry' : 'entries'}</p>
          </div>
          {!groups.length && <Empty>No entry{cat ? ` in ${cat.title}` : ''} matches “{q}”.{cat && <> <button type="button" className="link" onClick={() => choose('')}>Look in all categories</button></>}</Empty>}
          {!cat && !q ? (
            <ul className="grid gap-4 sm:grid-cols-2">{categories.map((c) => { const list = references.filter((r) => r.category === c.id); return (
              <li key={c.id} className={`s-${c.subject}`}><Link to={`/reference?c=${c.id}`} className="card block h-full border-l-4 border-l-[var(--mid)] p-5 hover:border-[var(--mid)]">
                <h2 className="text-lg font-bold">{c.title}</h2><p className="mt-0.5 text-[0.95rem] text-muted">{c.text}</p><p className="mt-2 text-sm font-semibold text-[var(--strong)]">{list.length} entries</p>
              </Link></li>) })}</ul>
          ) : <div className="space-y-8">
            {groups.map(({ c, list }) => (
              <section key={c.id} aria-labelledby={`cat-${c.id}`} className={`s-${c.subject}`}>
                <h2 id={`cat-${c.id}`} className="mb-2 text-xl font-bold">{c.title}</h2>
                <ul className="card divide-y divide-line px-5">{list.map((r) => <li key={r.id} className="py-3"><Link to={`/reference/${r.id}`} className="font-semibold text-[var(--strong)] hover:underline">{r.title}</Link><p className="text-[0.95rem] text-muted"><Rich>{r.summary}</Rich></p></li>)}</ul>
              </section>
            ))}
          </div>}
          </>}
        </div>
      </div>
    </>
  )
}
