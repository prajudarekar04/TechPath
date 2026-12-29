import { Link } from 'react-router-dom'
import paths from '../../content/paths.yaml'
import { subjects } from '../lib/content'
import { SUBJECT_ICON } from '../lib/subject-icons'
import { PageHeader, useHash, usePageTitle } from '../components/ui'

/** The only entrance to the lessons: choose a subject, or a goal that takes lessons from several subjects. */
export default function Subjects() {
  usePageTitle('Learn')
  useHash()
  return (
    <>
      <PageHeader title="Choose a subject" lead="Each subject has one page with everything in order: lessons, diagrams, practice." />
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {subjects.map((x) => { const Icon = SUBJECT_ICON[x.id]; return (
          <li key={x.id} className={`s-${x.id}`}>
            <Link to={`/subjects/${x.id}`} className="card flex h-full items-start gap-4 p-5 hover:border-[var(--mid)]">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--soft)] text-[var(--strong)]"><Icon size={20} aria-hidden /></span>
              <span><h2 className="text-lg font-bold">{x.title}</h2><p className="mt-0.5 text-[0.95rem] text-muted">{x.purpose}</p><p className="mt-1.5 text-sm font-semibold text-[var(--strong)]">{x.topics.length} lessons</p></span>
            </Link>
          </li>
        ) })}
      </ul>
      <section aria-labelledby="h-goals" id="goals" className="mt-12 scroll-mt-20">
        <h2 id="h-goals" className="text-2xl font-bold">Not sure where to start? Choose a goal</h2>
        <p className="mb-3 mt-1 text-muted">A goal is a short list of lessons, in some cases from several subjects.</p>
        <ul className="card grid px-5 py-2 sm:grid-cols-2 sm:gap-x-10">{(paths as { id: string; title: string; topics: string[] }[]).map((p) => <li key={p.id}><Link to={`/paths/${p.id}`} className="flex min-h-11 items-center justify-between gap-3 hover:underline"><span className="font-semibold">{p.title}</span><span className="shrink-0 text-sm text-muted">{p.topics.length} lessons</span></Link></li>)}</ul>
      </section>
    </>
  )
}
