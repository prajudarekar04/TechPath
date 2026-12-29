import { Suspense, lazy } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Search } from 'lucide-react'
import { subjects, topics } from '../lib/content'
import { AREAS } from '../lib/nav'
import { BigPicture } from '../components/BigPicture'
import FindMenu from '../components/FindMenu'
import { useOpenSearch } from '../components/Layout'
import { usePageTitle } from '../components/ui'
import { forget, useRecent } from '../lib/recent'
import categories from '../../content/reference/_categories.yaml'

const Figure = lazy(() => import('../components/Figure'))
const TRY = ['REST API', 'Undo a commit', 'SQL join', 'Big-O', 'Docker', 'Embeddings']

export default function Home() {
  usePageTitle('')
  const openSearch = useOpenSearch(), recent = useRecent()
  return (
    <div className="space-y-12">
      <section className="grid items-center gap-10 pt-2 lg:grid-cols-[minmax(0,1fr)_400px] lg:pt-6">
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
      </section>

      <nav aria-label="Areas">
        <ul className="card grid divide-y divide-line sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-5 lg:divide-x">
          {AREAS.map((a) => <li key={a.id} className={`s-${a.hue}`}><Link to={a.to} className="group block h-full p-5"><a.icon size={22} aria-hidden className="text-[var(--strong)]" /><span className="mt-2 block text-lg font-bold group-hover:underline">{a.label}</span><span className="mt-0.5 block text-[0.95rem] text-muted">{a.text}</span></Link></li>)}
        </ul>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="ref">
          <h2 id="ref" className="text-2xl font-bold">Need a quick answer?</h2>
          <p className="mb-3 mt-1 text-muted">Open a category of the Quick Reference.</p>
          <ul className="grid gap-x-6 sm:grid-cols-2">{(categories as { id: string; title: string }[]).map((c) => <li key={c.id}><Link to={`/reference?c=${c.id}`} className="link flex min-h-10 items-center">{c.title}</Link></li>)}</ul>
        </section>
        <section aria-labelledby="subs">
          <h2 id="subs" className="text-2xl font-bold">Want to learn it properly?</h2>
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
