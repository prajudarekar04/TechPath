import { Suspense, lazy, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { LEVELS, resultId, subjectById, topicById, topicHref, unlocks, useLessons, type Lesson, type Level, type Topic } from '../lib/content'
import { referencesForTopic } from '../lib/reference'
import { useSession } from '../lib/session'
import { YouAreHere } from '../components/BigPicture'
import BeforeAfter from '../components/BeforeAfter'
import Collapse from '../components/Collapse'
import NotFound from '../components/NotFound'
import LessonFind from '../components/LessonFind'
import Quiz, { LevelSwitch } from '../components/Quiz'
import Figure from '../components/Figure'
import VersionLinks from '../components/VersionLinks'
import { remember } from '../lib/recent'
import { placeHref, sectionOf } from '../lib/places'
import checked from '../../content/_checked.json'
import exercisesRaw from '../../content/debug.yaml'
import { technologies } from '../lib/evolution'
import { Code, Output, WrittenFor, Loading, Rich, SubjectChip, TierChip, TopicLink, usePageTitle } from '../components/ui'

const FlowDiagram = lazy(() => import('../components/FlowDiagram'))
const SECTIONS = ['intro', 'why', 'analogy', 'how', 'change', 'diagram', 'example', 'related', 'proscons', 'revision', 'quiz', 'task', 'next']

export default function TopicPage() {
  const t = topicById(useParams().id)
  return t ? <Topic_ key={t.id} t={t} /> : <NotFound />
}

function Topic_({ t }: { t: Topic }) {
  usePageTitle(t.title)
  useEffect(() => remember(t.id), [t.id])
  const { data, error } = useLessons([t.subject])
  const lesson = data?.get(t.id)
  const subject = subjectById(t.subject)!
  // /topics/redis?open=task opens that section, ?open=how.1 one step in it, and &find=cache also marks a word.
  const [params, setParams] = useSearchParams(), visit = useLocation().key
  const place = params.get('open') ?? '', find = params.get('find') ?? '', section = sectionOf(place).replace('deep', 'how'), wanted = SECTIONS.includes(section) ? section : ''
  const [open, setOpen] = useState<Set<string>>(new Set(wanted ? [wanted] : ['intro', 'why']))
  const [deep, setDeep] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const toggle = (id: string, v: boolean) => setOpen((o) => { const n = new Set(o); if (v) n.add(id); else n.delete(id); return n })
  useEffect(() => {
    if (!lesson || !wanted || find) return
    setOpen((o) => new Set([...o, wanted])); if (place.startsWith('deep')) setDeep(true)
    requestAnimationFrame(() => requestAnimationFrame(() => (document.querySelector(`[data-place="${CSS.escape(place)}"]`) ?? document.getElementById(`sec-${wanted}`))?.scrollIntoView()))
  }, [lesson, visit])
  const search = (q: string) => setParams(q ? { find: q } : {}, { replace: true, preventScrollReset: true })
  const sections = SECTIONS.filter((x) => x !== 'change' || lesson?.change)
  const allOpen = sections.every((x) => open.has(x))
  const prev = subject.topics[t.index - 1], next = subject.topics[t.index + 1]
  const refs = referencesForTopic(t.id)
  return (
    <article className={`s-${t.subject}`}>
      <div className="mb-3 flex flex-wrap items-center gap-2"><SubjectChip id={t.subject} /><TierChip topic={t} /><span className="text-sm text-muted">Lesson {t.index + 1} of {subject.topics.length}</span></div>
      <h1 className="text-3xl font-bold sm:text-4xl">{t.title}</h1>
      <p className="prose-tp mt-2 text-lg text-muted">{t.summary}</p>
      <WrittenFor versions={t.versions} />
      <div className="mt-7 grid gap-8 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="min-w-0">
          {!lesson ? <Loading error={error || !!data} /> : (
            <>
              <LessonFind root={root} query={find} at={place} onQuery={search} onOpen={(x) => setOpen(new Set(x))}><button type="button" className="btn" aria-expanded={allOpen} onClick={() => setOpen(new Set(allOpen ? ['intro'] : sections))}>{allOpen ? 'Close all sections' : 'Open all sections'}</button></LessonFind>
              <div ref={root} className="card overflow-hidden"><Sections t={t} l={lesson} open={open} toggle={toggle} next={next} deep={deep || !!find} setDeep={setDeep} /></div>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
                {prev ? <Link className="btn" to={topicHref(prev.id)}><ArrowLeft size={16} aria-hidden />{prev.title}</Link> : <span />}
                {next ? <Link className="btn btn-primary" to={topicHref(next.id)}>Next: {next.title}<ArrowRight size={16} aria-hidden /></Link> : <Link className="btn btn-primary" to={`/subjects/${subject.id}#see`}>Lessons finished. See it and practise<ArrowRight size={16} aria-hidden /></Link>}
              </div>
            </>
          )}
        </div>
        <aside className="space-y-7 lg:sticky lg:top-24 lg:self-start">
          {lesson && <Contents t={t} l={lesson} />}
          {lesson && <section><h2 className="mb-1 font-bold">Why am I learning this?</h2><p className="text-[0.95rem] text-muted"><Rich>{lesson.card.purpose}</Rich></p></section>}
          <section><h2 className="mb-2 font-bold">Where it fits</h2><YouAreHere layer={t.layer} subject={t.subject} /></section>
          {t.pre.length > 0 && <section><h2 className="mb-2 font-bold">Know these first</h2><div className="flex flex-wrap gap-1.5">{t.pre.map((p) => <TopicLink key={p} topic={topicById(p)!} />)}</div></section>}
          {refs.length > 0 && <section><h2 className="mb-1 font-bold">Quick references</h2><ul>{refs.map((r) => <li key={r.id}><Link className="link inline-flex min-h-8 items-center" to={`/reference/${r.id}`}>{r.title}</Link></li>)}</ul></section>}
          <VersionLinks of={technologies.filter((x) => x.lessons.includes(t.id))} />
        </aside>
      </div>
    </article>
  )
}

/** What the lesson explains, with links to each part. */
function Contents({ t, l }: { t: Topic; l: Lesson }) {
  const link = (place: string, title: string) => <li key={place}><Link replace className="link inline-block py-1 leading-snug" to={placeHref(t.id, place)}><Rich>{title}</Rich></Link></li>
  return (
    <nav aria-label="In this lesson">
      <h2 className="mb-1 font-bold">In this lesson</h2>
      <ul className="text-[0.95rem]">
        {l.how.steps.map((s, i) => link(`how.${i}`, s.title))}{l.how.deeper?.map((s, i) => link(`deep.${i}`, s.title))}{l.change && link('change', `Before and after: ${l.change.title}`)}{link('example', `Example: ${l.example.title}`)}
      </ul>
    </nav>
  )
}

const DB: [keyof NonNullable<Lesson['database']>, string][] = [['problem', 'What problem does it solve?'], ['data', 'What kind of data does it store?'], ['why', 'Why was it introduced?'], ['vsSql', 'How is it different from SQL databases?'], ['when', 'When should you use it?'], ['unnecessary', 'When is it unnecessary?'], ['aiRole', 'How does it fit into an AI application?']]

/** Defined out here: inside `Sections` it would be a new component on every update, and every paragraph would be built again. */
const exercises = exercisesRaw as { id: string; title: string; topics: string[] }[]
/** Says how the code of an example was checked. The results come from npm run test:lessons. */
function Tested({ id }: { id: string }) {
  const r = (checked as Record<string, { how: string; on: string }>)[id]
  if (!r) return null
  const java = r.on.startsWith('Java')
  return <p className="tested mb-3 text-[0.95rem] text-muted"><strong>{r.how === 'run' ? 'Tested with' : 'Compiled with'} {r.on}{r.how === 'run' ? '.' : ', not run.'}</strong>{java && ' Parts of the application that are not shown here were replaced by small stand-ins.'}</p>
}
const P = ({ children }: { children: string }) => <p className="prose-tp"><Rich>{children}</Rich></p>

function Sections({ t, l, open, toggle, next, deep, setDeep }: { t: Topic; l: Lesson; deep: boolean; setDeep: (v: boolean) => void; open: Set<string>; toggle: (id: string, v: boolean) => void; next?: Topic }) {
  const quiz = useSession().quiz
  const [level, setLevel] = useState<Level>(LEVELS[0])
  const results = LEVELS.flatMap((x) => { const r = quiz[resultId(t.id, x)]; return r ? [`${x.label} ${r.score} of ${r.total}`] : [] }).join(', ')
  const [hint, setHint] = useState(false)
  // Diagrams and quizzes are created the first time their section opens.
  const [seen, setSeen] = useState(open)
  useEffect(() => setSeen((x) => new Set([...x, ...open])), [open])
  const Sec = (id: string, title: string, teaser: string, body: ReactNode) => <Collapse key={id} id={id} title={title} teaser={teaser} open={open.has(id)} onToggle={(v) => toggle(id, v)}>{body}</Collapse>
  const leads = unlocks(t.id)
  return (
    <>
      {Sec('intro', 'Simple introduction', '', <P>{l.intro}</P>)}
      {Sec('why', 'Why does it exist?', 'The problem behind it', <P>{l.why}</P>)}
      {l.analogy && Sec('analogy', 'Real-world analogy', l.analogy.title, <>
        <h3 className="mb-1 font-bold">{l.analogy.title}</h3><P>{l.analogy.text}</P>
        <dl data-testid="match" className="mt-4 max-w-2xl divide-y divide-line border-y border-line">{l.analogy.match.map(([real, tech]) => <div key={real} className="grid grid-cols-2 gap-4 py-2"><dt className="text-muted"><Rich>{real}</Rich></dt><dd className="font-semibold"><Rich>{tech}</Rich></dd></div>)}</dl>
        {l.analogy.note && <p className="prose-tp mt-4"><strong>Remember: </strong><Rich>{l.analogy.note}</Rich></p>}
      </>)}
      {Sec('how', 'How it works', `${l.how.steps.length} steps`, <>
        {l.figure && seen.has('how') && <Figure {...l.figure} />}
        <ol className="space-y-4">{l.how.steps.map((x, i) => <li key={i} data-place={`how.${i}`} className="flex scroll-mt-28 gap-3.5"><span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-[var(--soft)] text-sm font-bold text-[var(--strong)]">{i + 1}</span><div><h3 className="font-bold"><Rich>{x.title}</Rich></h3><P>{x.text}</P></div></li>)}</ol>
        {l.database && <dl className="mt-6 grid gap-x-8 gap-y-4 border-t border-line pt-5 md:grid-cols-2">{DB.map(([k, q]) => <div key={k}><dt className="font-bold">{q}</dt><dd className="text-[0.95rem]"><Rich>{l.database![k]}</Rich></dd></div>)}</dl>}
        {l.how.deeper && <><button type="button" className="btn mt-5" aria-expanded={deep} onClick={() => setDeep(!deep)}>{deep ? 'Hide technical details' : 'Show technical details'}</button>{deep && <div className="mt-4 space-y-4 rounded-2xl bg-code p-5">{l.how.deeper.map((x, i) => <div key={x.title} data-place={`deep.${i}`} className="scroll-mt-28"><h3 className="font-bold"><Rich>{x.title}</Rich></h3><P>{x.text}</P></div>)}</div>}</>}
      </>)}
      {l.change && Sec('change', 'Before and after', l.change.title, <><h3 className="mb-3 font-bold">{l.change.title}</h3><BeforeAfter change={l.change} /></>)}
      {Sec('diagram', 'See it in a system', 'Interactive diagram', <>
        {seen.has('diagram') && <Suspense fallback={<Loading />}><FlowDiagram diagram={l.diagram} self={t.id} /></Suspense>}
      </>)}
      {Sec('example', 'Practical example', l.example.title, <><h3 className="mb-1 font-bold">{l.example.title}</h3><P>{l.example.text}</P>{l.example.code && <><Code lang={l.example.code.lang} source={l.example.code.source} /><Output text={l.example.code.output} /><Tested id={t.id} /></>}<h4 className="mb-1 mt-4 font-semibold">What to notice</h4><ul className="prose-tp list-disc space-y-1 pl-5">{l.example.explain.map((x) => <li key={x}><Rich>{x}</Rich></li>)}</ul></>)}
      {Sec('related', 'Related technologies', '', <ul className="space-y-3">{l.related.map((r) => { const x = topicById(r.topic)!; return <li key={r.topic}><Link className="link" to={topicHref(x.id)}>{x.title}</Link><p className="prose-tp"><Rich>{r.why}</Rich></p></li> })}</ul>)}
      {Sec('proscons', 'Advantages and limitations', 'When to use it, and when not', <>
        <div className="grid gap-6 md:grid-cols-2">
          {([['Advantages', l.pros], ['Limitations', l.cons]] as const).map(([h, xs]) => <div key={h}><h3 className="mb-1 font-bold">{h}</h3><ul className="list-disc space-y-1 pl-5">{xs.map((x) => <li key={x}><Rich>{x}</Rich></li>)}</ul></div>)}
          <div><h3 className="mb-1 font-bold">Use it when</h3><P>{l.useWhen}</P></div><div><h3 className="mb-1 font-bold">Skip it when</h3><P>{l.avoidWhen}</P></div>
        </div></>)}
      {Sec('revision', 'Quick revision', '5 points', <ol className="prose-tp list-decimal space-y-1.5 pl-5 marker:font-bold marker:text-[var(--strong)]">{l.revision.map((x) => <li key={x}><Rich>{x}</Rich></li>)}</ol>)}
      {Sec('quiz', 'Knowledge check', results ? `This session: ${results}` : 'Basics and real-world', seen.has('quiz') && <><LevelSwitch level={level} onChange={setLevel} /><Quiz key={level.id} id={resultId(t.id, level)} items={level.of(l).map((question) => ({ topic: t.id, question }))} /></>)}
      {Sec('task', 'Practical task', l.task.title, <>
        {exercises.filter((x) => x.topics[0] === t.id).map((x) => <p key={x.id} className="mb-5"><strong>Practise it here: </strong><Link className="link" to={`/debug/${x.id}`}>{x.title}</Link>, a small program with a mistake to find.</p>)}<h3 className="mb-1 font-bold">{l.task.title}</h3><P>{l.task.goal}</P>
        <ol className="prose-tp mt-3 list-decimal space-y-1.5 pl-5">{l.task.steps.map((x) => <li key={x}><Rich>{x}</Rich></li>)}</ol>
        <p className="prose-tp mt-4"><strong>You are done when: </strong><Rich>{l.task.done}</Rich></p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="button" className="btn" aria-expanded={hint} onClick={() => setHint(!hint)}>{hint ? 'Hide hint' : 'Show a hint'}</button>
        </div>
        {hint && <p className="prose-tp mt-3 rounded-xl bg-[var(--soft)] px-4 py-3"><Rich>{l.task.hint}</Rich></p>}
      </>)}
      {Sec('next', 'Where to go next', next ? next.title : '', <div className="space-y-4">
        {t.pre.length > 0 && <div><h3 className="mb-1.5 font-bold">Before this topic</h3><div className="flex flex-wrap gap-1.5">{t.pre.map((p) => <TopicLink key={p} topic={topicById(p)!} />)}</div></div>}
        {leads.length > 0 && <div><h3 className="mb-1.5 font-bold">This topic prepares you for</h3><div className="flex flex-wrap gap-1.5">{leads.map((x) => <TopicLink key={x.id} topic={x} />)}</div></div>}
        {next && <div><h3 className="mb-1.5 font-bold">Next lesson</h3><TopicLink topic={next} /></div>}
      </div>)}
    </>
  )
}
