import { Link } from 'react-router-dom'
import { Search } from 'lucide-react'
import { AREAS } from '../lib/nav'
import { useOpenSearch } from '../components/Layout'
import { usePageTitle } from '../components/ui'
import { forget, useRecent } from '../lib/recent'

const TRY = ['REST API', 'Undo a commit', 'SQL join', 'Big-O', 'Docker']
const TITLE = { learn: 'Learn a subject', reference: 'Look something up' }

/** One sentence, search and two choices. Everything else has its place behind these doors. */
export default function Home() {
  usePageTitle('')
  const openSearch = useOpenSearch(), recent = useRecent()
  return (
    <div className="mx-auto max-w-3xl py-4 lg:py-12">
      <h1 className="text-4xl font-bold sm:text-5xl">Understand technology. Look it up. Build with it.</h1>
      <p className="mt-4 text-lg text-muted">Free lessons and quick references for students and developers.</p>
      <button type="button" onClick={() => openSearch()} className="mt-7 flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 border-edge bg-surface px-5 text-left text-lg text-muted hover:border-brand"><Search size={20} aria-hidden className="shrink-0" />Search a topic or command</button>
      <p className="mt-3 flex flex-wrap items-center gap-x-4 text-[0.95rem] text-muted">Try {TRY.map((t) => <button key={t} type="button" className="link min-h-8" onClick={() => openSearch(t)}>{t}</button>)}</p>
      <ul aria-label="What do you want to do?" className="mt-9 grid gap-4 sm:grid-cols-2">
        {AREAS.map((a) => <li key={a.id} className={`s-${a.hue}`}><Link to={a.to} className="card block h-full p-6 hover:border-[var(--mid)]"><a.icon size={26} aria-hidden className="text-[var(--strong)]" /><h2 className="mt-3 text-xl font-bold">{TITLE[a.id]}</h2><p className="mt-1 text-muted">{a.text}</p></Link></li>)}
      </ul>
      {recent.length > 0 && (
        <nav aria-label="Continue" className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.95rem]">
          <span className="font-bold">Continue</span>{recent.map((t) => <Link key={t.id} className="link inline-flex min-h-8 items-center" to={t.href}>{t.title}</Link>)}
          <button type="button" className="min-h-8 text-sm text-muted underline" title="These lessons are remembered only in this browser" onClick={forget}>Clear list</button>
        </nav>
      )}
    </div>
  )
}
