import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Download, Search } from 'lucide-react'
import raw from '../../content/debug.yaml'
import NotFound from '../components/NotFound'
import { Back, PageHeader, Rich, TopicLink, usePageTitle } from '../components/ui'
import { topicById } from '../lib/content'

interface Step { title: string; ask: string; output?: string; hint: string; answer: string; output_after?: string }
interface Exercise { id: string; title: string; subject: string; folder: string; lead: string; situation: string; files: string[]; database: string; steps: Step[]; result: string; topics: string[] }
const sources = import.meta.glob<string>('../../samples/**/*.{vb,sql}', { query: '?raw', import: 'default', eager: true })
const short = (file: string) => file.split('/').at(-1)!

/** The program as in an editor: one tab for each file, and a search through all code files. */
function Program({ x }: { x: Exercise }) {
  const [file, setFile] = useState(x.files[0]), [q, setQ] = useState(''), [mark, setMark] = useState(0)
  const lines = (f: string) => sources[`../../samples/${x.folder}/${f}`].trimEnd().split('\n'), find = q.trim().toLowerCase()
  const hits = find.length < 2 ? [] : x.files.flatMap((f) => lines(f).flatMap((text, i) => (text.toLowerCase().includes(find) ? [{ f, n: i + 1, text: text.trim() }] : [])))
  const open = (f: string, n = 0) => { setFile(f); setMark(n); requestAnimationFrame(() => { const el = document.getElementById(n ? `line-${n}` : 'program-code'); if (n) el?.scrollIntoView({ block: 'nearest' }); else el?.scrollTo(0, 0) }) }
  return (
    <section aria-labelledby="program" className="min-w-0">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><h2 id="program" className="text-xl font-bold">The program</h2><a className="btn" href={`${import.meta.env.BASE_URL}samples/${x.folder}.zip`} download><Download size={16} aria-hidden />Download the project</a></div>
      <label className="flex min-h-11 items-center gap-2 rounded-xl border border-edge bg-surface px-3"><Search size={17} aria-hidden className="shrink-0 text-muted" /><span className="sr-only">Search in all code files</span><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search in all code files" className="min-w-0 flex-1 bg-transparent py-2 outline-none" autoComplete="off" spellCheck={false} /></label>
      <p role="status" className="mt-1 text-sm text-muted">{find.length < 2 ? 'This works like Find in Files in Visual Studio. It does not search the database.' : hits.length ? `${hits.length} ${hits.length === 1 ? 'line' : 'lines'} found` : 'Nothing found in the code files.'}</p>
      {hits.length > 0 && <ul aria-label="Lines found" className="mt-1 max-h-44 overflow-y-auto rounded-xl border border-line">{hits.map((h) => <li key={h.f + h.n}><button type="button" className="block w-full px-3 py-1.5 text-left hover:bg-hover" onClick={() => open(h.f, h.n)}><span className="block text-sm font-semibold">{short(h.f)}, line {h.n}</span><code className="block truncate text-sm text-muted">{h.text}</code></button></li>)}</ul>}
      <div role="group" aria-label="Files" className="mt-3 flex flex-wrap gap-1.5">{[...x.files, x.database].map((f) => <button key={f} type="button" className="btn !min-h-9 !px-3 !py-1 !text-sm" aria-pressed={f === file} onClick={() => open(f)}>{f === x.database ? 'Database' : short(f)}</button>)}</div>
      <pre id="program-code" tabIndex={0} aria-label={file} className="code-block mt-2 max-h-[45vh] lg:max-h-[55vh] overflow-auto !px-0"><code className="block w-max min-w-full">{lines(file).map((text, i) => <span key={i} id={`line-${i + 1}`} className={`block pr-4 ${mark === i + 1 ? 'bg-hover font-semibold' : ''}`}><span aria-hidden className="mr-3 inline-block w-10 select-none text-right text-muted">{i + 1}</span>{text || ' '}</span>)}</code></pre>
    </section>
  )
}

const Result = ({ text }: { text: string }) => <pre className="code-block my-3" tabIndex={0}><code>{text.trimEnd()}</code></pre>

function Investigation({ x }: { x: Exercise }) {
  const [hints, setHints] = useState<number[]>([]), [solved, setSolved] = useState(0), last = solved === x.steps.length
  return (
    <article className={`s-${x.subject}`}>
      <Back to={x.subject} at="practise" />
      <PageHeader title={x.title} lead={x.lead} />
      <section className="mb-8"><h2 className="text-xl font-bold">The situation</h2><p className="prose-tp mt-1"><Rich>{x.situation}</Rich></p></section>
      <div className="grid gap-8 lg:grid-cols-2">
        <section aria-labelledby="search" className="min-w-0">
          <h2 id="search" className="text-xl font-bold">Your investigation</h2>
          <p className="mb-3 text-muted">{last ? 'All steps are done.' : `Step ${solved + 1} of ${x.steps.length}.`} Look for your own answer before you open ours.</p>
          <ol className="card divide-y divide-line px-5">{x.steps.slice(0, solved + 1).map((s, i) => { const done = i < solved, hint = hints.includes(i); return (
            <li key={s.title} className="py-5"><h3 className="text-lg font-bold">{i + 1}. {s.title}</h3><p className="prose-tp mt-1"><Rich>{s.ask}</Rich></p>
              {s.output && <Result text={s.output} />}
              {hint && <p className="prose-tp mt-3"><strong>Hint: </strong><Rich>{s.hint}</Rich></p>}
              {done ? <div className="prose-tp mt-3 rounded-xl bg-code p-4"><strong>Answer: </strong><Rich>{s.answer}</Rich>{s.output_after && <Result text={s.output_after} />}</div>
                : <div className="mt-3 flex flex-wrap gap-2">{!hint && <button type="button" className="btn" onClick={() => setHints([...hints, i])}>Show a hint</button>}<button type="button" className="btn" onClick={() => setSolved(i + 1)}>Show the answer</button></div>}
            </li>) })}</ol>
          {last && <section className="mt-6"><h2 className="text-xl font-bold">What you did</h2><p className="prose-tp mt-1"><Rich>{x.result}</Rich></p></section>}
        </section>
        <div className="order-first min-w-0 lg:order-none"><div className="lg:sticky lg:top-24"><Program x={x} /></div></div>
      </div>
      <section className="mt-10"><h2 className="mb-1 text-xl font-bold">Try it on your computer</h2>
        <p className="prose-tp">The project contains the same files. With the .NET SDK 10, <code>dotnet run --project Check</code> closes the three tickets on Windows, macOS and Linux. <code>dotnet run --project App</code> opens the window and needs Windows. No database server is needed, and each start creates new example data.</p>
        <p className="prose-tp mt-2 text-muted">Tested by us: <code>Check</code> ran on Linux with both mistakes, with one repair and with both. The window was compiled there, but not opened on Windows.</p>
      </section>
      <section className="mt-6"><h2 className="mb-2 font-bold">Lessons</h2><div className="flex flex-wrap gap-1.5">{x.topics.map((t) => <TopicLink key={t} topic={topicById(t)!} />)}</div></section>
    </article>
  )
}

export default function Debug() {
  const { id } = useParams(), x = (raw as Exercise[]).find((e) => e.id === id)
  usePageTitle(x?.title ?? 'Page not found')
  return x ? <Investigation key={x.id} x={x} /> : <NotFound />
}
