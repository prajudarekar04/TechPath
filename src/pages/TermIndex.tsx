import { useDeferredValue, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import terms from 'virtual:term-index'
import lessonWords from 'virtual:lesson-words'
import { Empty, LookupTabs, PageHeader, usePageTitle } from '../components/ui'
import { subjectById, subjects, topicById, topicHref } from '../lib/content'
import { technologies, versionsHref } from '../lib/evolution'
import { placeHref, placeLabel } from '../lib/places'
import { categoryById, referenceById } from '../lib/reference'
import { matches } from '../lib/text'

interface Entry { term: string; letter: string; places: { href: string; title: string; part: string; subject: string }[] }
const ENTRIES: Entry[] = terms.map(([term, ...places]) => {
  const first = term.replace(/^\W+/, '')[0]?.toUpperCase() ?? '#', named = (p: string) => p[0] === 'r' && matches(referenceById(p.slice(2))!.title, term)
  return {
    term, letter: /[A-Z]/.test(first) ? first : '#',
    // The build puts references first. Of these, one with the term in its title comes first.
    places: places.toSorted((a, b) => +named(b) - +named(a)).map((p) => {
      const kind = p[0], [id, at] = p.slice(2).split('#')
      if (kind === 'r') { const r = referenceById(id)!; return { href: `/reference/${id}`, title: r.title, part: 'Quick reference', subject: categoryById(r.category).subject } }
      if (kind === 'v') { const t = technologies.find((x) => x.id === id)!, f = t.features.find((x) => x.id === at)!; return { href: versionsHref(t, { v: f.until ?? f.since, f: at }), title: `${t.title} versions`, part: f.title.replace(/`/g, ''), subject: categoryById(t.category).subject } }
      const t = topicById(id)!, title = lessonWords[id].places.find(([x]) => x === at)?.[1] ?? ''
      return { href: at ? placeHref(id, at, term.replace(/\(.*\)$/, '')) : topicHref(id), title: t.title, part: at ? placeLabel(at, title) : 'Lesson', subject: t.subject }
    }),
  }
})

/** Every term from A to Z, with links to the places that explain it. The filter is in the address, so a filtered list can be shared. */
export default function TermIndex() {
  usePageTitle('Index A–Z')
  const [params, setParams] = useSearchParams(), q = params.get('q') ?? '', subject = subjectById(params.get('s'))?.id ?? ''
  const set = (k: string, v: string) => { const n = new URLSearchParams(params); if (v) n.set(k, v); else n.delete(k); setParams(n, { replace: true }) }
  const typed = useDeferredValue(q)
  const groups = useMemo(() => {
    const flat = (s: string) => s.toLowerCase().replace(/[\s-]/g, ''), list = ENTRIES.map((e) => (subject ? { ...e, places: e.places.filter((p) => p.subject === subject) } : e)).filter((e) => e.places.length && (matches(e.term, typed) || flat(e.term).includes(flat(typed))))
    const by = new Map<string, Entry[]>()
    for (const e of list) by.set(e.letter, [...(by.get(e.letter) ?? []), e])
    return [...by]
  }, [typed, subject])
  const count = groups.reduce((n, [, l]) => n + l.length, 0)
  return (
    <>
      <PageHeader title="Index A–Z" lead="Every term, method and keyword of the site. Each link opens the exact place that explains it." />
      <LookupTabs at="/terms" />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input type="search" className="field w-full sm:w-80" placeholder="Filter, such as HashMap" aria-label="Filter the index" value={q} onChange={(e) => set('q', e.target.value)} />
        <select className="field w-full sm:w-auto" aria-label="Subject" value={subject} onChange={(e) => set('s', e.target.value)}><option value="">All subjects</option>{subjects.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</select>
        <p role="status" className="text-sm text-muted" data-testid="term-count">{count} {count === 1 ? 'term' : 'terms'}</p>
      </div>
      {count > 40 && <nav aria-label="Letters" className="mb-6 flex flex-wrap gap-1">{groups.map(([l]) => <button key={l} type="button" className="btn !min-h-9 !px-3 !py-1" aria-label={`Go to ${l}`} onClick={() => { const h = document.getElementById(`letter-${l}`); h?.scrollIntoView(); h?.focus({ preventScroll: true }) }}>{l}</button>)}</nav>}
      {!count && <Empty>No term matches “{q}”{subject && ' in this subject'}. The search (Ctrl K) also looks in the text of the lessons.</Empty>}
      <div className="space-y-7">
        {groups.map(([l, list]) => (
          <section key={l} className="term-group" aria-labelledby={`letter-${l}`}>
            <h2 id={`letter-${l}`} tabIndex={-1} className="mb-2 scroll-mt-20 text-xl font-bold outline-none">{l}</h2>
            <dl className="card divide-y divide-line px-5">
              {list.map((e) => (
                <div key={e.term} className="grid gap-x-6 gap-y-1 py-2.5 sm:grid-cols-[14rem_minmax(0,1fr)]">
                  <dt className="font-semibold [overflow-wrap:anywhere]">{e.term}</dt>
                  <dd><ul className="space-y-1">{e.places.map((p) => <li key={p.href} className="text-[0.95rem]"><Link className="link" to={p.href}>{p.title}</Link> <span className="text-muted">{p.part}</span></li>)}</ul></dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </>
  )
}
