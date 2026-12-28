import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { subjectById, topicById, topicHref, topics } from '../lib/content'
import { currentTopic, dueTopics, isDone, orderedSubjects, progress, statusOf, upcoming, useStore } from '../lib/store'
import { BigPicture } from '../components/BigPicture'
import { Progress, StatusDot, SubjectChip, usePageTitle } from '../components/ui'

const List = ({ title, ids, empty, more }: { title: string; ids: string[]; empty: string; more: [string, string] }) => {
  const s = useStore()
  return (
    <section>
      <div className="flex items-baseline justify-between gap-2"><h2 className="font-bold">{title}</h2>{ids.length > 0 && <Link className="link text-sm" to={more[0]}>{more[1]}</Link>}</div>
      {ids.length ? <ul className="mt-2 space-y-1">{ids.map((id) => { const t = topicById(id)!; return <li key={id}><Link to={topicHref(id)} className="flex min-h-9 items-center gap-2.5 hover:underline"><StatusDot status={statusOf(s, id)} />{t.title}</Link></li> })}</ul>
        : <p className="mt-2 text-sm text-muted">{empty}</p>}
    </section>
  )
}

export default function Dashboard() {
  usePageTitle('')
  const s = useStore()
  const all = progress(s), cur = currentTopic(s), subject = subjectById(cur.subject)!
  const fresh = s.recent.length === 0
  const due = dueTopics(s)
  const next = upcoming(s, 5).filter((t) => t.id !== cur.id).slice(0, 4)
  const doneIds = topics.filter((t) => isDone(s, t.id)).sort((a, b) => (s.reviews[b.id]?.at ?? 0) - (s.reviews[a.id]?.at ?? 0)).slice(0, 4).map((t) => t.id)
  const saved = s.bookmarks.slice(0, 4)
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">{fresh ? 'Welcome to TechPath' : 'Welcome back'}</h1>
        <p className="prose-tp mt-1.5 text-muted">{fresh ? 'See how a modern application works, one connected concept at a time. You already know Java, SQL and Windchill, so start there and build towards AI.' : due.length ? `${due.length} ${due.length === 1 ? 'topic is' : 'topics are'} ready for a short revision.` : 'Pick up where you stopped.'}</p>
      </div>

      <section className={`card s-${cur.subject} grid gap-6 p-6 md:grid-cols-[1fr_260px]`} aria-label="Continue learning">
        <div>
          <SubjectChip id={cur.subject} />
          <h2 className="mt-2.5 text-2xl font-bold">{cur.title}</h2>
          <p className="prose-tp mt-1 text-muted">{cur.summary}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to={topicHref(cur.id)} className="btn btn-primary">{fresh ? 'Start learning' : 'Continue learning'}<ArrowRight size={17} aria-hidden /></Link>
            {due.length > 0 && <Link to="/revision/due" className="btn">Revise {due.length} {due.length === 1 ? 'topic' : 'topics'}</Link>}
            {fresh && <Link to="/roadmap" className="btn">Mark what I already know</Link>}
          </div>
        </div>
        <div className="flex flex-col justify-center gap-4 md:border-l md:border-line md:pl-6">
          <div><p className="mb-1.5 font-semibold">{all.pct}% of all topics</p><div className="s-none"><Progress label="Overall progress" /></div></div>
          <div><p className="mb-1.5 font-semibold">{subject.short}</p><Progress list={subject.topics} label={`${subject.title} progress`} /></div>
        </div>
      </section>

      <section aria-labelledby="big">
        <h2 id="big" className="text-xl font-bold">Understand the Big Picture</h2>
        <p className="mb-3 text-muted">This is the path of one question through an AI-powered application. Select a stop to learn about it.</p>
        <div className="card p-4"><BigPicture /></div>
        <Link className="link mt-2 inline-flex min-h-8 items-center gap-1" to="/architecture">See it in detail in the Architecture Explorer<ArrowRight size={15} aria-hidden /></Link>
      </section>

      <section aria-labelledby="subs">
        <h2 id="subs" className="mb-3 text-xl font-bold">Your six subjects</h2>
        <ul className="grid gap-x-8 gap-y-1 md:grid-cols-2">
          {orderedSubjects(s).map((x) => <li key={x.id} className={`s-${x.id}`}><Link to={`/subjects/${x.id}`} className="block rounded-xl px-3 py-2.5 hover:bg-white"><span className="mb-1.5 flex items-center gap-2 font-semibold"><span className="grid size-6 place-items-center rounded-lg bg-[var(--soft)] text-sm text-[var(--strong)]">{x.number}</span>{x.title}</span><Progress list={x.topics} label={x.title} /></Link></li>)}
        </ul>
      </section>

      <div className="grid gap-8 border-t border-line pt-6 sm:grid-cols-2 xl:grid-cols-4">
        <List title="Coming up" ids={next.map((t) => t.id)} empty="You have opened every core topic." more={['/roadmap', 'Roadmap']} />
        <List title="Recently studied" ids={s.recent.slice(0, 4)} empty="Topics you open appear here." more={['/progress', 'All']} />
        <List title="Completed" ids={doneIds} empty="Mark a topic as completed and it appears here." more={['/progress', 'All']} />
        <section>
          <div className="flex items-baseline justify-between"><h2 className="font-bold">Bookmarks</h2>{saved.length > 0 && <Link className="link text-sm" to="/revision/bookmarks">All</Link>}</div>
          {saved.length ? <ul className="mt-2 space-y-1">{saved.map((b) => <li key={b.kind + b.id}><Link className="flex min-h-9 items-center hover:underline" to={b.href}>{b.title}</Link></li>)}</ul> : <p className="mt-2 text-sm text-muted">Use the bookmark button on a topic or diagram to keep it here.</p>}
        </section>
      </div>
    </div>
  )
}
