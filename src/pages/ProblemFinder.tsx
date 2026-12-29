import { useDeferredValue, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import BeforeAfter from '../components/BeforeAfter'
import NotFound from '../components/NotFound'
import { LookupTabs, PageHeader, Rich, TopicLink, usePageTitle } from '../components/ui'
import { topicById } from '../lib/content'
import { GROUPS, findProblems, problems, type Problem } from '../lib/problems'
import { referenceById } from '../lib/reference'

// Kept while the page is open, so that the text is still there after looking at one result. It is never stored or sent.
let lastText = ''

const Part = ({ title, children }: { title: string; children: ReactNode }) => <section><h2 className="mb-1.5 text-xl font-bold">{title}</h2>{children}</section>
const Text = ({ children }: { children: string }) => <p className="prose-tp"><Rich>{children}</Rich></p>
const Row = ({ p }: { p: Problem }) => <li className="py-3"><Link className="font-semibold hover:underline" to={`/fix/${p.id}`}>{p.title}</Link><p className="line-clamp-2 text-[0.95rem] text-muted"><Rich>{p.means}</Rich></p></li>

function Detail({ p }: { p: Problem }) {
  return (
    <article className="s-vbnet">
      <p className="mb-2 text-sm"><Link className="link" to="/fix">VB.NET problem finder</Link></p>
      <h1 className="text-3xl font-bold [overflow-wrap:anywhere]">{p.title}</h1>
      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_270px]">
        <div className="min-w-0 space-y-7">
          <Part title="What it means"><Text>{p.means}</Text></Part>
          <Part title="Check this first"><ol className="prose-tp list-decimal space-y-1.5 pl-6">{p.check.map((c) => <li key={c}><Rich>{c}</Rich></li>)}</ol></Part>
          <Part title="Repair"><Text>{p.fix}</Text>{p.change && <div className="mt-4"><BeforeAfter change={{ title: p.title, ...p.change }} /></div>}</Part>
          <Part title="The repair that makes it worse"><Text>{p.trap}</Text></Part>
          <Part title="Prove it"><Text>{p.prove}</Text></Part>
        </div>
        <aside className="space-y-7">
          <section><h2 className="mb-2 font-bold">Understand the reason</h2><div className="flex flex-wrap gap-1.5">{p.lessons.map((id) => <TopicLink key={id} topic={topicById(id)!} />)}</div></section>
          <section><h2 className="mb-1 font-bold">Quick references</h2><ul>{p.references.map((id) => <li key={id}><Link className="link inline-flex min-h-8 items-center" to={`/reference/${id}`}>{referenceById(id)!.title}</Link></li>)}</ul></section>
          <p className="text-sm text-muted">{p.reproduced ? 'We caused this problem with a small test program before writing this page.' : 'This page is based on documentation and common practice. We have not caused this problem in a test.'}</p>
        </aside>
      </div>
    </article>
  )
}

export default function ProblemFinder() {
  const { id } = useParams()
  const p = problems.find((x) => x.id === id)
  const [text, setText] = useState(lastText)
  const shown = useDeferredValue(text)
  usePageTitle(p?.title ?? 'VB.NET problem finder')
  if (p) return <Detail key={p.id} p={p} />
  if (id) return <NotFound />
  const { list, exact } = findProblems(shown), typed = shown.trim() !== ''
  const status = !typed ? '' : !list.length ? 'No match. Try fewer words, or choose from the list.' : exact ? `Known message: ${list.length} ${list.length === 1 ? 'problem fits' : 'problems fit'}.` : `This message is not in the list. ${list.length} similar ${list.length === 1 ? 'problem' : 'problems'}:`
  return (
    <div className="s-vbnet">
      <PageHeader title="VB.NET problem finder" lead="For existing applications. Start with what you see, and get from there to a repair that you can prove." />
      <LookupTabs at="/fix" />
      <div className="card p-6">
        <label htmlFor="message" className="font-bold">Paste an error message, or describe what you see</label>
        <textarea id="message" rows={3} className="field mt-2 w-full py-2" aria-describedby="message-note" spellCheck={false} maxLength={20000} placeholder="Example: could not load file or assembly" value={text} onChange={(e) => { lastText = e.target.value; setText(e.target.value) }} />
        <p id="message-note" className="mt-1 text-sm text-muted">The text stays in your browser. It is not sent or stored.</p>
        <p role="status" className={status ? 'mt-3 font-semibold' : ''}>{status}</p>
        {typed && list.length > 0 && <ul data-testid="found" className="divide-y divide-line">{list.map((x) => <Row key={x.id} p={x} />)}</ul>}
      </div>
      <section aria-labelledby="health" className="mt-8 rounded-[18px] bg-[var(--soft)] p-6">
        <h2 id="health" className="text-xl font-bold text-[var(--strong)]">Check a whole solution</h2>
        <p className="prose-tp mt-1">This PowerShell script gives you a first report on an unknown solution: platform, largest files, longest procedures, hidden errors, SQL joined with text, COM and more. It only reads files on your computer and sends nothing. Open it in an editor before you run it.</p>
        <p className="mt-4 flex flex-wrap items-center gap-3"><a className="btn btn-primary" href={`${import.meta.env.BASE_URL}samples/vb-health-check.ps1`} download>Download the health check</a><code className="code-inline [overflow-wrap:anywhere]">.\vb-health-check.ps1 -Path C:\Source\MyApp</code></p>
      </section>
      <h2 className="mb-1 mt-9 text-xl font-bold">All problems</h2>
      <div className="grid gap-x-10 gap-y-6 lg:grid-cols-2">{GROUPS.map(([g, title]) => <section key={g} aria-labelledby={`g-${g}`}><h3 id={`g-${g}`} className="mt-3 font-bold text-[var(--strong)]">{title}</h3><ul>{problems.filter((x) => x.group === g).map((x) => <li key={x.id}><Link className="link inline-block py-1.5" to={`/fix/${x.id}`}>{x.title}</Link></li>)}</ul></section>)}</div>
    </div>
  )
}
