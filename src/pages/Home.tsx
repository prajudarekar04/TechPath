import { Suspense, lazy } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, Library, ListChecks, Search } from 'lucide-react'
import { subjects, topics } from '../lib/content'
import { BigPicture } from '../components/BigPicture'
import FindMenu from '../components/FindMenu'
import { useOpenSearch } from '../components/Layout'
import { usePageTitle } from '../components/ui'
import { forget, useRecent } from '../lib/recent'
import categories from '../../content/reference/_categories.yaml'

const Figure = lazy(() => import('../components/Figure'))
const TRY = ['REST API', 'Undo a commit', 'SQL join', 'Big-O', 'Docker', 'Embeddings']

/** The three reasons why people come here. */
const STARTS = [
  { to: '/subjects', title: 'Learn something', hue: 'foundations', icon: BookOpen, text: 'Lessons in small steps, with diagrams, code and a short quiz.', links: [['/paths', 'Learning paths'], ['/architecture', 'Explore an application']] },
  { to: '/reference', title: 'Get a quick answer', hue: 'databases', icon: Library, text: 'Syntax, commands and examples that you can copy.', links: [['/terms', 'Index A–Z'], ['/fix', 'Find a VB.NET error']] },
  { to: '/practice', title: 'Practise or solve a problem', hue: 'rag', icon: ListChecks, text: 'Quizzes, exercises and real situations.', links: [['/debug/ticket-hours', 'Find the mistake'], ['/quizzes', 'Quizzes']] },
] as const

export default function Home() {
  usePageTitle('')
  const openSearch = useOpenSearch(), recent = useRecent()
  return (
    <div className="space-y-12">
      <section className="grid items-center gap-x-10 gap-y-8 pt-2 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div>
        <h1 className="max-w-[22ch] text-4xl font-bold sm:text-5xl">Understand technology. Look it up. Build with it.</h1>
        <p className="prose-tp mt-4 text-lg text-muted">TechUnfold is a free, open-source place for students, developers and technology enthusiasts to find technical information quickly, understand concepts visually and practise their skills.</p>
        <div className="mt-6 flex max-w-2xl rounded-2xl border-2 border-edge bg-surface text-muted hover:border-brand">
          <button type="button" onClick={() => openSearch()} className="flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-l-2xl pl-5 pr-2 text-left text-lg"><Search size={20} aria-hidden className="shrink-0" />Search a topic or command</button>
          <FindMenu id="find-home" label="More ways" className="m-1.5 flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl px-3 text-[0.95rem] font-semibold hover:bg-hover hover:text-ink" />
        </div>
        <p className="mt-3 flex flex-wrap items-center gap-x-4 text-[0.95rem] text-muted">Try {TRY.map((t) => <button key={t} type="button" className="link min-h-8" onClick={() => openSearch(t)}>{t}</button>)}</p>
        {recent.length > 0 && (
          <nav aria-label="Continue" className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.95rem]">
            <span className="font-bold">Continue</span>{recent.map((t) => <Link key={t.id} className="link inline-flex min-h-8 items-center" to={t.href}>{t.title}</Link>)}
            <button type="button" className="min-h-8 text-sm text-muted underline" title="These lessons are remembered only in this browser" onClick={forget}>Clear list</button>
          </nav>
        )}
        </div>
        <Link to="/topics/indexing?open=how" className="card s-databases hidden p-6 pb-1 hover:border-[var(--mid)] lg:block">
          <span className="chip s-databases">From a lesson</span><span className="mb-3 mt-2 block text-lg font-bold">Why does an index make a search fast?</span>
          <Suspense fallback={<span className="block h-72" />}><Figure file="index-tree" caption="Each step rules out most of the values." alt="A search tree with three levels. The path from the root to one value is marked." /></Suspense>
        </Link>
        <ul aria-label="What do you want to do?" className="grid gap-3 md:grid-cols-3 md:gap-4 lg:col-span-2">
          {STARTS.map((x) => (
            <li key={x.to} className={`s-${x.hue}`}><article className="card relative h-full p-4 hover:border-[var(--mid)] has-[h2_a:focus-visible]:outline-2 has-[h2_a:focus-visible]:outline-offset-2 has-[h2_a:focus-visible]:outline-brand md:p-5">
              <h2 className="flex items-center gap-3 text-xl font-bold"><x.icon size={24} aria-hidden className="shrink-0 text-[var(--strong)]" /><Link to={x.to} className="outline-none after:absolute after:inset-0 hover:underline">{x.title}</Link></h2>
              <p className="mt-1.5 text-muted">{x.text}</p>
              <p className="mt-2 flex flex-wrap gap-x-4">{x.links.map(([to, label]) => <Link key={to} to={to} className="link relative z-1 inline-flex min-h-8 items-center">{label}</Link>)}</p>
            </article></li>))}
        </ul>
      </section>

      <div className="grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="ref">
          <h2 id="ref" className="text-2xl font-bold">Quick Reference by category</h2>
          <p className="mb-3 mt-1 text-muted">Syntax, commands and tables on one page each.</p>
          <ul className="grid gap-x-6 sm:grid-cols-2">{(categories as { id: string; title: string }[]).map((c) => <li key={c.id}><Link to={`/reference?c=${c.id}`} className="link flex min-h-10 items-center">{c.title}</Link></li>)}</ul>
        </section>
        <section aria-labelledby="subs">
          <h2 id="subs" className="text-2xl font-bold">All subjects</h2>
          <p className="mb-3 mt-1 text-muted">{topics.length} lessons in {subjects.length} subjects. Start anywhere, or follow a <Link className="link" to="/paths">learning path</Link>.</p>
          <ul>{subjects.map((s) => <li key={s.id} className={`s-${s.id}`}><Link to={`/subjects/${s.id}`} className="flex min-h-11 items-center gap-3 rounded-xl hover:underline"><span aria-hidden className="size-3.5 shrink-0 rounded-md bg-[var(--mid)]" /><span className="font-semibold">{s.title}</span><span className="ml-auto shrink-0 text-sm text-muted">{s.topics.length} lessons</span></Link></li>)}</ul>
        </section>
      </div>

      <section aria-labelledby="big">
        <h2 id="big" className="text-2xl font-bold">See how the parts fit together</h2>
        <p className="mb-3 mt-1 text-muted">This is the path of one question through an AI-powered application. Select a stop to learn about it.</p>
        <div className="card p-4"><BigPicture /></div>
        <Link className="link mt-2 inline-flex min-h-8 items-center gap-1" to="/architecture">Open the Architecture Explorer<ArrowRight size={15} aria-hidden /></Link>
      </section>
    </div>
  )
}
