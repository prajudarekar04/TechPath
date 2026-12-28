import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowDown, ArrowUp, Check, X } from 'lucide-react'
import labsRaw from '../../content/labs.yaml'
import walksRaw from '../../content/walkthroughs.yaml'
import cmpRaw from '../../content/databases-compare.yaml'
import { ALL_SUBJECT_IDS, subjectById, subjects, topicById, topicHref, useLessons } from '../lib/content'
import { recordLab, update, useStore } from '../lib/store'
import NotFound from '../components/NotFound'
import { shuffle } from '../components/Quiz'
import { Loading, PageHeader, Rich, SubjectChip, Tabs, usePageTitle } from '../components/ui'

interface Match { id: string; title: string; pairs: { term: string; purpose: string; topic: string }[] }
interface Arrange { id: string; title: string; topic: string; hint: string; steps: string[] }
interface Scenario { id: string; situation: string; topic: string; options: string[]; answer: number; why: string; tip: string }
interface Walk { id: string; subject: string; title: string; question: string; takeaway: string; steps: { title: string; actor: string; text: string; data: string; phase?: string }[] }
const labs = labsRaw as { match: Match[]; arrange: Arrange[]; scenarios: Scenario[] }
const walks = walksRaw as Walk[]
const cmp = cmpRaw as { note: string; questions: { id: string; label: string; pick: string[] }[]; rows: { topic: string; name: string; shape: string; asks: string; plm: string; strength: string; skip: string }[] }

const Picker = ({ base, items, current, prefix }: { base: string; items: { id: string; title: string }[]; current: string; prefix: string }) => {
  const s = useStore()
  return <ul className="mb-6 flex flex-wrap gap-x-5 gap-y-1">{items.map((i) => <li key={i.id}><Link to={`${base}/${i.id}`} aria-current={i.id === current ? 'page' : undefined} className={`inline-flex min-h-9 items-center gap-1.5 ${i.id === current ? 'font-bold underline decoration-2 underline-offset-8' : 'text-muted hover:text-ink'}`}>{i.title}{s.labs[`${prefix}:${i.id}`]?.done && <Check size={15} className="text-good" aria-label="solved" />}</Link></li>)}</ul>
}

const ACTOR: Record<string, [string, string]> = { user: ['User', 'none'], frontend: ['Frontend', 'foundations'], backend: ['Backend', 'foundations'], database: ['Database', 'databases'], llm: ['LLM', 'llm'], rag: ['RAG', 'rag'], tool: ['Tool', 'ai-apps'], agent: ['Agent', 'ai-apps'] }
function Walkthrough({ w }: { w: Walk }) {
  const [i, setI] = useState(0)
  const step = w.steps[i], [actor, hue] = ACTOR[step.actor]
  const go = (n: number) => { setI(n); if (n === w.steps.length - 1) recordLab(`walk:${w.id}`, true) }
  return (
    <div data-testid="walkthrough">
      <h2 className="text-xl font-bold">{w.title}</h2><p className="prose-tp mb-5 mt-1 text-muted">{w.question}</p>
      <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
        <ol>{w.steps.map((x, n) => { const [a, h] = ACTOR[x.actor]; return (
          <li key={n} className={`s-${h}`}>
            {x.phase && x.phase !== w.steps[n - 1]?.phase && <p className="pb-1 pt-3 text-sm font-bold">{x.phase}</p>}
            <button type="button" aria-current={n === i ? 'step' : undefined} onClick={() => go(n)} className={`flex min-h-11 w-full items-center gap-2.5 rounded-xl border-2 px-2.5 text-left text-[0.95rem] ${n === i ? 'border-[var(--strong)] bg-white font-semibold' : 'border-transparent hover:bg-white'} ${n > i ? 'text-muted' : ''}`}>
              <span className="chip w-[82px] justify-center">{a}</span><span>{x.title}</span></button>
          </li>) })}</ol>
        <div className="card min-w-0 self-start p-6" aria-live="polite">
          <p className="flex flex-wrap items-center gap-2 text-sm text-muted">Step {i + 1} of {w.steps.length}<span className={`chip s-${hue}`}>Done by: {actor}</span></p>
          <h3 className="mt-2 text-xl font-bold">{step.title}</h3><p className="prose-tp mt-1">{step.text}</p>
          <pre className="code-block mt-4" tabIndex={0}><code>{step.data}</code></pre>
          <div className="mt-5 flex gap-2"><button type="button" className="btn" disabled={i === 0} onClick={() => go(i - 1)}>Back</button>{i < w.steps.length - 1 ? <button type="button" className="btn btn-primary" onClick={() => go(i + 1)}>Next step</button> : <button type="button" className="btn" onClick={() => go(0)}>Start again</button>}</div>
          {i === w.steps.length - 1 && <p className="prose-tp mt-5 rounded-xl bg-good-soft px-4 py-3"><strong>Remember: </strong>{w.takeaway}</p>}
        </div>
      </div>
    </div>
  )
}

function MatchGame({ m }: { m: Match }) {
  const [seed, setSeed] = useState(0)
  const right = useMemo(() => shuffle(m.pairs.map((p) => p.purpose)), [m, seed])
  const [term, setTerm] = useState<string>()
  const [solved, setSolved] = useState<string[]>([])
  const [bad, setBad] = useState<string>()
  const [misses, setMisses] = useState(0)
  const tryIt = (purpose: string) => {
    if (!term) return
    if (m.pairs.find((p) => p.term === term)!.purpose === purpose) {
      const n = [...solved, term]
      setSolved(n); setTerm(undefined); setBad(undefined)
      if (n.length === m.pairs.length) recordLab(`match:${m.id}`, true)
    } else { setBad(purpose); setMisses(misses + 1) }
  }
  const all = solved.length === m.pairs.length
  const cls = 'flex min-h-14 w-full items-center gap-2 rounded-xl border-2 px-4 py-2 text-left'
  return (
    <div data-testid="match">
      <h2 className="text-xl font-bold">{m.title}</h2><p className="mb-4 mt-1 text-muted">Select a term, then the purpose that fits it.</p>
      <div className="grid grid-cols-[2fr_3fr] gap-3 sm:gap-6">
        <ul className="space-y-2" aria-label="Terms">{m.pairs.map((p) => { const ok = solved.includes(p.term); return <li key={p.term}><button type="button" aria-pressed={term === p.term} aria-disabled={ok} onClick={() => { if (!ok) { setTerm(p.term); setBad(undefined) } }} className={`${cls} font-semibold ${ok ? 'border-good bg-good-soft' : term === p.term ? 'border-brand bg-brand text-white' : 'border-line bg-white hover:border-[#8d97b8]'}`}>{p.term}{ok && <Check size={16} className="ml-auto text-good" aria-label="matched" />}</button></li> })}</ul>
        <ul className="space-y-2" aria-label="Purposes">{right.map((x) => { const p = m.pairs.find((y) => y.purpose === x)!, ok = solved.includes(p.term); return <li key={x}><button type="button" aria-disabled={ok || !term} onClick={() => !ok && tryIt(x)} className={`${cls} ${ok ? 'border-good bg-good-soft' : bad === x ? 'border-bad bg-bad-soft' : 'border-line bg-white hover:border-[#8d97b8]'}`}><span>{ok && <strong>{p.term}: </strong>}{x}</span>{bad === x && <X size={16} className="ml-auto shrink-0 text-bad" aria-hidden />}</button></li> })}</ul>
      </div>
      <p role="status" className="mt-4 min-h-6 font-semibold">{all ? (misses ? `All matched, with ${misses} wrong ${misses === 1 ? 'try' : 'tries'}.` : 'All matched on the first try.') : bad ? `That is not what ${term} is for. Try another one.` : term ? `Now choose the purpose of ${term}.` : ''}</p>
      {all && <button type="button" className="btn mt-2" onClick={() => { setSeed(seed + 1); setSolved([]); setMisses(0) }}>Play again</button>}
    </div>
  )
}

function ArrangeGame({ a }: { a: Arrange }) {
  const mix = () => { let x = shuffle(a.steps); while (x.every((s, i) => s === a.steps[i])) x = shuffle(a.steps); return x }
  const [order, setOrder] = useState(mix)
  const [checked, setChecked] = useState(false)
  const [hint, setHint] = useState(false)
  const [drag, setDrag] = useState<number>()
  const [msg, setMsg] = useState('')
  const move = (from: number, to: number) => { if (to < 0 || to >= order.length || from === to) return; const n = [...order]; const [x] = n.splice(from, 1); n.splice(to, 0, x); setOrder(n); setChecked(false); setMsg(`${x}: position ${to + 1} of ${n.length}`) }
  const good = order.filter((s, i) => s === a.steps[i]).length, all = good === order.length
  return (
    <div data-testid="arrange">
      <h2 className="text-xl font-bold">{a.title}</h2><p className="mb-4 mt-1 text-muted">Drag the steps into the right order, or use the arrows.</p>
      <ol className="max-w-2xl space-y-2">
        {order.map((s, i) => { const ok = checked && s === a.steps[i], no = checked && !ok; return (
          <li key={s} draggable onDragStart={(e) => { setDrag(i); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', s) }} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (drag !== undefined) move(drag, i); setDrag(undefined) }} onDragEnd={() => setDrag(undefined)}
            className={`flex cursor-grab items-center gap-3 rounded-xl border-2 py-1 pl-4 pr-1 ${ok ? 'border-good bg-good-soft' : no ? 'border-bad bg-bad-soft' : 'border-line bg-white'} ${drag === i ? 'opacity-50' : ''}`}>
            <span className="w-5 font-bold tabular-nums text-muted">{i + 1}</span><span className="flex-1" data-step>{s}{checked && <span className="sr-only">{ok ? ', correct position' : ', wrong position'}</span>}</span>
            <button type="button" className="icon-btn" disabled={i === 0} aria-label={`Move up: ${s}`} onClick={() => move(i, i - 1)}><ArrowUp size={18} aria-hidden /></button>
            <button type="button" className="icon-btn" disabled={i === order.length - 1} aria-label={`Move down: ${s}`} onClick={() => move(i, i + 1)}><ArrowDown size={18} aria-hidden /></button>
          </li>) })}
      </ol>
      <p className="sr-only" aria-live="polite">{msg}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="btn btn-primary" onClick={() => { setChecked(true); recordLab(`arrange:${a.id}`, all) }}>Check order</button>
        <button type="button" className="btn" onClick={() => setHint(!hint)} aria-expanded={hint}>{hint ? 'Hide hint' : 'Show a hint'}</button>
        <button type="button" className="btn" onClick={() => { setOrder(mix()); setChecked(false) }}>Mix again</button>
        <button type="button" className="btn" onClick={() => { setOrder(a.steps); setChecked(false) }}>Show the answer</button>
      </div>
      {hint && <p className="mt-3">{a.hint}</p>}
      <p role="status" className="mt-3 min-h-6 font-semibold">{checked && (all ? 'Correct. That is the right order.' : `${good} of ${order.length} steps are in the right place.`)}</p>
      <p className="mt-1">Learn more: <Link className="link" to={topicHref(a.topic)}>{topicById(a.topic)!.title}</Link></p>
    </div>
  )
}

function Scenarios() {
  const s = useStore()
  const [i, setI] = useState(() => Math.max(0, labs.scenarios.findIndex((x) => !s.labs[`scenario:${x.id}`]?.done)))
  const [chosen, choose] = useState<number>()
  const x = labs.scenarios[i], done = chosen !== undefined
  const solved = labs.scenarios.filter((y) => s.labs[`scenario:${y.id}`]?.done).length
  const order = useMemo(() => shuffle(x.options.map((_, n) => n)), [x])
  const go = (n: number) => { setI(n); choose(undefined) }
  return (
    <div data-testid="scenario" className="max-w-3xl">
      <p className="text-sm text-muted">Situation {i + 1} of {labs.scenarios.length}. Solved: {solved}</p>
      <h2 className="mt-2 text-xl font-semibold leading-snug">{x.situation}</h2>
      <p className="mb-3 mt-3 font-semibold">What would you choose?</p>
      <div className="grid gap-2">{order.map((n) => <button key={n} type="button" data-correct={n === x.answer || undefined} aria-disabled={done} onClick={() => { if (!done) { choose(n); recordLab(`scenario:${x.id}`, n === x.answer) } }} className={`min-h-12 rounded-xl border-2 px-4 py-2.5 text-left ${done && n === x.answer ? 'border-good bg-good-soft' : done && n === chosen ? 'border-bad bg-bad-soft' : 'border-line bg-white hover:border-[#8d97b8]'}`}>{x.options[n]}</button>)}</div>
      <div aria-live="polite" className="mt-4 min-h-24">{done && <><p><strong>{chosen === x.answer ? 'Good choice. ' : 'There is a better choice. '}</strong>{x.why}</p><p className="mt-2 text-muted"><strong>Tip: </strong>{x.tip}</p><Link className="link mt-2 inline-block" to={topicHref(x.topic)}>Learn: {topicById(x.topic)!.title}</Link></>}</div>
      <div className="mt-4 flex gap-2"><button type="button" className="btn" disabled={i === 0} onClick={() => go(i - 1)}>Previous</button><button type="button" className="btn btn-primary" onClick={() => go((i + 1) % labs.scenarios.length)}>{i === labs.scenarios.length - 1 ? 'Back to the first' : 'Next situation'}</button></div>
    </div>
  )
}

function Compare() {
  const [need, setNeed] = useState('')
  const pick = cmp.questions.find((q) => q.id === need)?.pick ?? []
  const cols: [string, keyof typeof cmp.rows[number]][] = [['Stores', 'shape'], ['Good question for it', 'asks'], ['PLM example', 'plm'], ['Strength', 'strength'], ['Not needed when', 'skip']]
  return (
    <>
      <p className="prose-tp mb-4 rounded-xl bg-[#e4f0fb] px-4 py-3">{cmp.note}</p>
      <div className="mb-5 flex flex-wrap items-center gap-2"><label htmlFor="need" className="font-semibold">I need to store</label><select id="need" className="field max-w-full" value={need} onChange={(e) => setNeed(e.target.value)}><option value="">choose your data…</option>{cmp.questions.map((q) => <option key={q.id} value={q.id}>{q.label}</option>)}</select></div>
      <div className="space-y-3" data-testid="compare">
        {cmp.rows.map((r) => { const hit = pick.includes(r.topic); return (
          <section key={r.topic} className={`card s-databases p-5 ${hit ? '!border-2 !border-[var(--strong)]' : pick.length ? 'opacity-50' : ''}`}>
            <h2 className="font-bold"><Link className="hover:underline" to={topicHref(r.topic)}>{r.name}</Link>{hit && <span className="chip ml-2">Good fit{pick.length > 1 && r.topic === 'relational-databases' ? ', often enough' : ''}</span>}</h2>
            <dl className="mt-2 grid gap-x-6 gap-y-2 text-[0.95rem] sm:grid-cols-2 lg:grid-cols-5">{cols.map(([h, k]) => <div key={k}><dt className="text-sm text-muted">{h}</dt><dd>{r[k]}</dd></div>)}</dl>
          </section>) })}
      </div>
    </>
  )
}

function Tasks() {
  const { data, error } = useLessons(ALL_SUBJECT_IDS)
  const s = useStore()
  const [sub, setSub] = useState('foundations')
  if (!data) return <Loading error={error} />
  return (
    <>
      <p className="mb-4 text-muted">{Object.keys(s.tasks).length} tasks finished. The full steps are in each lesson.</p>
      <select className="field mb-4 max-w-full" aria-label="Subject" value={sub} onChange={(e) => setSub(e.target.value)}>{subjects.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select>
      <ul className="card divide-y divide-line px-5">{subjectById(sub)!.topics.map((t) => { const l = data.get(t.id); return l && (
        <li key={t.id} className="flex items-start gap-3 py-3"><input type="checkbox" className="mt-1.5 size-4" aria-label={`Finished: ${l.task.title}`} checked={!!s.tasks[t.id]} onChange={(e) => { const v = e.target.checked; update((d) => { if (v) d.tasks[t.id] = true; else delete d.tasks[t.id] }) }} />
          <div><Link to={topicHref(t.id)} className="font-semibold hover:underline"><Rich>{l.task.title}</Rich></Link><p className="text-sm text-muted"><Rich>{l.task.goal}</Rich> <span className="whitespace-nowrap">({t.title})</span></p></div></li>) })}</ul>
    </>
  )
}

const TABS: [string, string][] = [['walkthroughs', 'Walkthroughs'], ['match', 'Match the concept'], ['arrange', 'Arrange the workflow'], ['scenarios', 'Scenarios'], ['databases', 'Compare databases'], ['tasks', 'Practical tasks']]
export default function Labs() {
  const { tab = 'walkthroughs', item } = useParams()
  const go = useNavigate()
  usePageTitle('Practical Labs')
  if (!TABS.some(([id]) => id === tab)) return <NotFound />
  const find = <T extends { id: string }>(list: T[]) => (item ? list.find((x) => x.id === item) : list[0])
  const w = find(walks), m = find(labs.match), a = find(labs.arrange)
  const missing = <NotFound />
  return (
    <>
      <PageHeader title="Practical Labs" lead="Learn by doing. Follow a request step by step, sort, match and decide." />
      <Tabs base="/labs" items={TABS} current={tab} />
      {tab === 'walkthroughs' && (w ? <><div className="mb-6 flex flex-wrap items-center gap-2"><select className="field max-w-full" aria-label="Choose a walkthrough" value={w.id} onChange={(e) => go(`/labs/walkthroughs/${e.target.value}`)}>{walks.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select><SubjectChip id={w.subject} /></div><Walkthrough key={w.id} w={w} /></> : missing)}
      {tab === 'match' && (m ? <><Picker base="/labs/match" items={labs.match} current={m.id} prefix="match" /><MatchGame key={m.id} m={m} /></> : missing)}
      {tab === 'arrange' && (a ? <><Picker base="/labs/arrange" items={labs.arrange} current={a.id} prefix="arrange" /><ArrangeGame key={a.id} a={a} /></> : missing)}
      {tab === 'scenarios' && <Scenarios />}
      {tab === 'databases' && <Compare />}
      {tab === 'tasks' && <Tasks />}
    </>
  )
}
