import { Suspense, lazy, useEffect, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { START, subjectById, topicById, topicHref, unlocks, useLessons, type Lesson, type Start, type Topic } from '../lib/content'
import { isDone, setStatus, startOf, statusOf, update, useStore, visitTopic } from '../lib/store'
import { YouAreHere } from '../components/BigPicture'
import Collapse from '../components/Collapse'
import NotFound from '../components/NotFound'
import Quiz from '../components/Quiz'
import { BookmarkButton, Code, Loading, NoteEditor, Rich, StatusSelect, SubjectChip, TierChip, TopicLink, usePageTitle } from '../components/ui'

const FlowDiagram = lazy(() => import('../components/FlowDiagram'))
const SECTIONS = ['intro', 'why', 'analogy', 'how', 'diagram', 'example', 'related', 'proscons', 'revision', 'quiz', 'task', 'next']

export default function TopicPage() {
  const t = topicById(useParams().id)
  return t ? <Topic_ key={t.id} t={t} /> : <NotFound />
}

function Topic_({ t }: { t: Topic }) {
  usePageTitle(t.title)
  const { data, error } = useLessons([t.subject])
  const lesson = data?.get(t.id)
  const s = useStore()
  const subject = subjectById(t.subject)!
  const [open, setOpen] = useState<Set<string>>(new Set(['intro', 'why']))
  useEffect(() => visitTopic(t.id), [t.id])
  const toggle = (id: string, v: boolean) => setOpen((o) => { const n = new Set(o); if (v) n.add(id); else n.delete(id); return n })
  const jump = (id: string) => {
    toggle(id, true)
    requestAnimationFrame(() => { const el = document.getElementById(`sec-${id}`); el?.scrollIntoView({ block: 'start' }); el?.querySelector('button')?.focus({ preventScroll: true }) })
  }
  const allOpen = open.size === SECTIONS.length
  const prev = subject.topics[t.index - 1], next = subject.topics[t.index + 1]
  const nextSubjectTopic = next ?? subjectById(s.phases[s.phases.indexOf(t.subject) + 1])?.topics[0]
  const start = startOf(s, t)
  const done = isDone(s, t.id)
  return (
    <article className={`s-${t.subject}`}>
      <div className="mb-3 flex flex-wrap items-center gap-2"><SubjectChip id={t.subject} /><TierChip topic={t} /><span className="text-sm text-muted">Topic {t.index + 1} of {subject.topics.length}</span></div>
      <h1 className="text-3xl font-bold sm:text-4xl">{t.title}</h1>
      <p className="prose-tp mt-2 text-lg text-muted">{t.summary}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <StatusSelect topic={t} />
        <select className="field" aria-label="How well do you know this already?" value={start} onChange={(e) => update((d) => { d.start[t.id] = e.target.value as Start })}>{Object.entries(START).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <BookmarkButton text item={{ kind: 'topic', id: t.id, title: t.title, href: topicHref(t.id) }} />
      </div>
      <div className="mt-6"><YouAreHere layer={t.layer} subject={t.subject} /></div>
      {start === 'familiar' && !done && lesson && (
        <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-[var(--soft)] px-4 py-3 text-[0.95rem]">You probably know this one. Check yourself first, then skip what you do not need.<button type="button" className="btn" onClick={() => jump('quiz')}>Go to the questions</button></p>
      )}
      <div className="mt-7 grid gap-8 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="min-w-0">
          {!lesson ? <Loading error={error || !!data} /> : (
            <>
              <div className="mb-2 flex justify-end"><button type="button" className="btn" aria-expanded={allOpen} onClick={() => setOpen(new Set(allOpen ? ['intro'] : SECTIONS))}>{allOpen ? 'Close all sections' : 'Open all sections'}</button></div>
              <div className="card overflow-hidden"><Sections t={t} l={lesson} open={open} toggle={toggle} next={nextSubjectTopic} /></div>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
                {prev ? <Link className="btn" to={topicHref(prev.id)}><ArrowLeft size={16} aria-hidden />{prev.title}</Link> : <span />}
                <div className="flex flex-wrap gap-2">
                  {!done && <button type="button" className="btn" onClick={() => setStatus(t.id, 'completed')}><Check size={16} aria-hidden />Mark as completed</button>}
                  {nextSubjectTopic && <Link className="btn btn-primary" to={topicHref(nextSubjectTopic.id)}>{nextSubjectTopic.title}<ArrowRight size={16} aria-hidden /></Link>}
                </div>
              </div>
            </>
          )}
        </div>
        <aside className="space-y-7 lg:sticky lg:top-6 lg:self-start">
          {lesson && <section><h2 className="mb-1 font-bold">Why am I learning this?</h2><p className="text-[0.95rem] text-muted"><Rich>{lesson.card.purpose}</Rich></p></section>}
          {t.pre.length > 0 && <section><h2 className="mb-2 font-bold">Know these first</h2><div className="flex flex-wrap gap-1.5">{t.pre.map((p) => <TopicLink key={p} topic={topicById(p)!} />)}</div></section>}
          <NoteEditor id={t.id} label="My notes" />
          {statusOf(s, t.id) !== 'known' && <button type="button" className="btn w-full" onClick={() => setStatus(t.id, 'known')}>I already understand this</button>}
        </aside>
      </div>
    </article>
  )
}

const DB: [keyof NonNullable<Lesson['database']>, string][] = [['problem', 'What problem does it solve?'], ['data', 'What kind of data does it store?'], ['why', 'Why was it introduced?'], ['vsSql', 'How is it different from SQL databases?'], ['when', 'When should you use it?'], ['unnecessary', 'When is it unnecessary?'], ['aiRole', 'How does it fit into an AI application?']]

function Sections({ t, l, open, toggle, next }: { t: Topic; l: Lesson; open: Set<string>; toggle: (id: string, v: boolean) => void; next?: Topic }) {
  const s = useStore()
  const [deep, setDeep] = useState(false)
  const [hint, setHint] = useState(false)
  // Diagrams and quizzes are created the first time their section opens.
  const [seen, setSeen] = useState(open)
  useEffect(() => setSeen((x) => new Set([...x, ...open])), [open])
  const Sec = (id: string, title: string, teaser: string, body: ReactNode) => <Collapse key={id} id={id} title={title} teaser={teaser} open={open.has(id)} onToggle={(v) => toggle(id, v)}>{body}</Collapse>
  const P = ({ children }: { children: string }) => <p className="prose-tp"><Rich>{children}</Rich></p>
  const leads = unlocks(t.id)
  return (
    <>
      {Sec('intro', 'Simple introduction', '', <P>{l.intro}</P>)}
      {Sec('why', 'Why does it exist?', 'The problem behind it', <P>{l.why}</P>)}
      {Sec('analogy', 'Real-world analogy', l.analogy.title, <><h3 className="mb-1 font-bold">{l.analogy.title}</h3><P>{l.analogy.text}</P></>)}
      {Sec('how', 'How it works', `${l.how.steps.length} steps`, <>
        <ol className="space-y-4">{l.how.steps.map((x, i) => <li key={i} className="flex gap-3.5"><span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-[var(--soft)] text-sm font-bold text-[var(--strong)]">{i + 1}</span><div><h3 className="font-bold"><Rich>{x.title}</Rich></h3><P>{x.text}</P></div></li>)}</ol>
        {l.database && <dl className="mt-6 grid gap-x-8 gap-y-4 border-t border-line pt-5 md:grid-cols-2">{DB.map(([k, q]) => <div key={k}><dt className="font-bold">{q}</dt><dd className="text-[0.95rem]"><Rich>{l.database![k]}</Rich></dd></div>)}</dl>}
        {l.how.deeper && <><button type="button" className="btn mt-5" aria-expanded={deep} onClick={() => setDeep(!deep)}>{deep ? 'Hide technical details' : 'Show technical details'}</button>{deep && <div className="mt-4 space-y-4 rounded-2xl bg-[#f3f4f9] p-5">{l.how.deeper.map((x) => <div key={x.title}><h3 className="font-bold"><Rich>{x.title}</Rich></h3><P>{x.text}</P></div>)}</div>}</>}
      </>)}
      {Sec('diagram', 'See it in a system', 'Interactive diagram', <>
        {seen.has('diagram') && <Suspense fallback={<Loading />}><FlowDiagram diagram={l.diagram} self={t.id} /></Suspense>}
        <div className="mt-2"><BookmarkButton text item={{ kind: 'diagram', id: t.id, title: `Diagram: ${t.title}`, href: topicHref(t.id) }} /></div>
      </>)}
      {Sec('example', 'Practical example', l.example.title, <><h3 className="mb-1 font-bold">{l.example.title}</h3><P>{l.example.text}</P>{l.example.code && <Code {...l.example.code} />}<h4 className="mb-1 mt-4 font-semibold">What to notice</h4><ul className="prose-tp list-disc space-y-1 pl-5">{l.example.explain.map((x) => <li key={x}><Rich>{x}</Rich></li>)}</ul></>)}
      {Sec('related', 'Related technologies', '', <ul className="space-y-3">{l.related.map((r) => { const x = topicById(r.topic)!; return <li key={r.topic}><Link className="link" to={topicHref(x.id)}>{x.title}</Link><p className="prose-tp"><Rich>{r.why}</Rich></p></li> })}</ul>)}
      {Sec('proscons', 'Advantages and limitations', 'When to use it, and when not', <>
        <div className="grid gap-6 md:grid-cols-2">
          {([['Advantages', l.pros], ['Limitations', l.cons]] as const).map(([h, xs]) => <div key={h}><h3 className="mb-1 font-bold">{h}</h3><ul className="list-disc space-y-1 pl-5">{xs.map((x) => <li key={x}><Rich>{x}</Rich></li>)}</ul></div>)}
          <div><h3 className="mb-1 font-bold">Use it when</h3><P>{l.useWhen}</P></div><div><h3 className="mb-1 font-bold">Skip it when</h3><P>{l.avoidWhen}</P></div>
        </div></>)}
      {Sec('revision', 'Quick revision', '5 points', <ol className="prose-tp list-decimal space-y-1.5 pl-5 marker:font-bold marker:text-[var(--strong)]">{l.revision.map((x) => <li key={x}><Rich>{x}</Rich></li>)}</ol>)}
      {Sec('quiz', 'Knowledge check', s.quiz[t.id] ? `Best: ${s.quiz[t.id].best.score} of ${s.quiz[t.id].best.total}` : `${l.quiz.length} questions`, seen.has('quiz') && <Quiz id={t.id} items={l.quiz.map((question) => ({ topic: t.id, question }))} />)}
      {Sec('task', 'Practical task', l.task.title, <>
        <h3 className="mb-1 font-bold">{l.task.title}</h3><P>{l.task.goal}</P>
        <ol className="prose-tp mt-3 list-decimal space-y-1.5 pl-5">{l.task.steps.map((x) => <li key={x}><Rich>{x}</Rich></li>)}</ol>
        <p className="prose-tp mt-4"><strong>You are done when: </strong><Rich>{l.task.done}</Rich></p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <label className="btn"><input type="checkbox" className="size-4" checked={!!s.tasks[t.id]} onChange={(e) => { const v = e.target.checked; update((d) => { if (v) d.tasks[t.id] = true; else delete d.tasks[t.id] }) }} />I finished this task</label>
          <button type="button" className="btn" aria-expanded={hint} onClick={() => setHint(!hint)}>{hint ? 'Hide hint' : 'Show a hint'}</button>
        </div>
        {hint && <p className="prose-tp mt-3 rounded-xl bg-[var(--soft)] px-4 py-3"><Rich>{l.task.hint}</Rich></p>}
      </>)}
      {Sec('next', 'Where to go next', next ? next.title : '', <div className="space-y-4">
        {t.pre.length > 0 && <div><h3 className="mb-1.5 font-bold">Before this topic</h3><div className="flex flex-wrap gap-1.5">{t.pre.map((p) => <TopicLink key={p} topic={topicById(p)!} />)}</div></div>}
        {leads.length > 0 && <div><h3 className="mb-1.5 font-bold">This topic prepares you for</h3><div className="flex flex-wrap gap-1.5">{leads.map((x) => <TopicLink key={x.id} topic={x} />)}</div></div>}
        {next && <div><h3 className="mb-1.5 font-bold">Next in your roadmap</h3><TopicLink topic={next} /></div>}
      </div>)}
    </>
  )
}
