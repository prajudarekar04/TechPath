import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import { ALL_SUBJECT_IDS, subjects, topicById, topicHref, topics, useLessons, type Lesson, type Topic } from '../lib/content'
import { dueTopics, reviewed, statusOf, toggleBookmark, useStore } from '../lib/store'
import FlowDiagram from '../components/FlowDiagram'
import NotFound from '../components/NotFound'
import Quiz, { shuffle } from '../components/Quiz'
import { Empty, Loading, NoteEditor, PageHeader, Rich, SubjectChip, Tabs, TopicLink, usePageTitle } from '../components/ui'

type Lessons = Map<string, Lesson>

function Due({ data }: { data: Lessons }) {
  const s = useStore()
  const list = dueTopics(s)
  const t = list[0]
  const extra = topics.filter((x) => ['learning', 'completed'].includes(statusOf(s, x.id)) && !list.includes(x))
  const [free, setFree] = useState<Topic>()
  const cur = free ?? t
  if (!cur) return <Empty><p>Nothing is due today. Completed topics come back after 3, 7, 21 and then every 60 days. Topics marked “Needs revision” appear at once.</p>{extra.length > 0 && <button type="button" className="btn mt-4" onClick={() => setFree(shuffle(extra)[0])}>Revise a random topic anyway</button>}</Empty>
  const l = data.get(cur.id)!
  const rate = (ok: boolean) => { reviewed(cur.id, ok); setFree(undefined) }
  return (
    <div className={`card s-${cur.subject} p-6`} data-testid="due">
      {!free && <p className="mb-2 text-sm text-muted">{list.length} {list.length === 1 ? 'topic' : 'topics'} to revise</p>}
      <SubjectChip id={cur.subject} /><h2 className="mt-2 text-2xl font-bold"><Link className="hover:underline" to={topicHref(cur.id)}>{cur.title}</Link></h2>
      <p className="prose-tp mt-1 text-lg"><Rich>{l.card.meaning}</Rich></p>
      <ol className="prose-tp my-4 list-decimal space-y-1 pl-5">{l.revision.map((x) => <li key={x}><Rich>{x}</Rich></li>)}</ol>
      <FlowDiagram key={cur.id} diagram={l.diagram} self={cur.id} />
      <div className="mt-4 flex flex-wrap gap-2"><button type="button" className="btn btn-primary" onClick={() => rate(true)}>I remember this</button><button type="button" className="btn" onClick={() => { rate(false); if (list.length > 1 && !free) setFree(list[1]) }}>Show it again later</button><Link className="btn" to={topicHref(cur.id)}>Open the lesson</Link></div>
    </div>
  )
}

function Cards({ data }: { data: Lessons }) {
  const [sub, setSub] = useState('foundations')
  const [q, setQ] = useState('')
  const list = topics.filter((t) => (q ? `${t.title} ${data.get(t.id)!.card.meaning}`.toLowerCase().includes(q.toLowerCase()) : t.subject === sub))
  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2"><select className="field max-w-full" aria-label="Subject" value={sub} onChange={(e) => { setSub(e.target.value); setQ('') }}>{subjects.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select><input type="search" className="field" aria-label="Search cards in all subjects" placeholder="Search all cards" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      {list.length === 0 && <Empty>No card contains “{q}”.</Empty>}
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{list.map((t) => { const l = data.get(t.id)!; return (
        <li key={t.id} className={`card s-${t.subject} flex flex-col gap-2.5 p-5`}><h2 className="text-lg font-bold text-[var(--strong)]"><Link className="hover:underline" to={topicHref(t.id)}>{t.title}</Link></h2><p><Rich>{l.card.meaning}</Rich></p><p className="text-[0.95rem]"><strong>Purpose: </strong><Rich>{l.card.purpose}</Rich></p><p className="text-[0.95rem]"><strong>Example: </strong><Rich>{l.card.example}</Rich></p><div className="mt-auto flex flex-wrap gap-1.5 pt-1">{l.related.slice(0, 3).map((r) => <TopicLink key={r.topic} topic={topicById(r.topic)!} />)}</div></li>) })}</ul>
    </>
  )
}

function Flip({ data }: { data: Lessons }) {
  const [sub, setSub] = useState('all')
  const [deck, setDeck] = useState(() => shuffle(topics))
  const [i, setI] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [again, setAgain] = useState<Topic[]>([])
  const start = (list: Topic[]) => { setDeck(shuffle(list)); setI(0); setFlipped(false); setAgain([]) }
  const pool = topics.filter((t) => sub === 'all' || t.subject === sub)
  const t = deck[i], card = t && data.get(t.id)!.card
  const next = (ok: boolean) => { if (!ok) setAgain([...again, t]); setFlipped(false); setI(i + 1) }
  return (
    <div data-testid="flip" className="mx-auto max-w-xl">
      <div className="mb-4 flex items-center gap-3"><select className="field max-w-full" aria-label="Deck" value={sub} onChange={(e) => { const v = e.target.value; setSub(v); start(topics.filter((x) => v === 'all' || x.subject === v)) }}><option value="all">All subjects</option>{subjects.map((x) => <option key={x.id} value={x.id}>{x.short}</option>)}</select>{t && <span className="text-sm text-muted">{i + 1} of {deck.length}</span>}</div>
      {!t ? <Empty><p>End of the deck. You knew {deck.length - again.length} of {deck.length}.</p><div className="mt-4 flex flex-wrap gap-2">{again.length > 0 && <button type="button" className="btn btn-primary" onClick={() => start(again)}>Repeat the {again.length} I missed</button>}<button type="button" className="btn" onClick={() => start(pool)}>Shuffle and start again</button></div></Empty> : (
        <>
          <button type="button" key={t.id} aria-label={flipped ? 'Turn card back' : `${t.title}. Turn card`} className={`flip s-${t.subject} block h-72 w-full ${flipped ? 'is-flipped' : ''}`} onClick={() => setFlipped(!flipped)}>
            <span className="flip-inner">
              <span aria-hidden={flipped} className="card flex flex-col items-center justify-center gap-3 !border-2 !border-[var(--mid)] !bg-[var(--soft)] p-6 text-center"><span className="text-3xl font-bold text-[var(--strong)]">{t.title}</span><span className="text-sm text-muted">Say it in your own words, then turn the card</span></span>
              <span aria-hidden={!flipped} className="flip-back card flex flex-col justify-center gap-3 overflow-y-auto !border-2 !border-[var(--mid)] p-6 text-left"><span className="text-lg"><Rich>{card.meaning}</Rich></span><span className="text-[0.95rem] text-muted"><strong>Example: </strong><Rich>{card.example}</Rich></span></span>
            </span>
          </button>
          <p className="sr-only" aria-live="polite">{flipped ? `${card.meaning} Example: ${card.example}` : ''}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">{flipped ? <><button type="button" className="btn btn-primary" onClick={() => next(true)}>I knew it</button><button type="button" className="btn" onClick={() => next(false)}>Not yet</button><Link className="btn" to={topicHref(t.id)}>Open lesson</Link></> : <button type="button" className="btn btn-primary" onClick={() => setFlipped(true)}>Turn card</button>}</div>
        </>
      )}
    </div>
  )
}

function Mistakes({ data }: { data: Lessons }) {
  const s = useStore()
  const [run, setRun] = useState(false)
  const items = Object.values(s.mistakes).flatMap((m) => { const question = data.get(m.topic)?.quiz.find((q) => q.q === m.q); return question ? [{ topic: m.topic, question }] : [] })
  if (run) return <div className="card p-6"><Quiz items={items} showTopic onExit={() => setRun(false)} /></div>
  if (!items.length) return <Empty>No open mistakes. Questions you answer wrongly are collected here until you get them right.</Empty>
  return <><button type="button" className="btn btn-primary mb-4" onClick={() => setRun(true)}>Practise {items.length} {items.length === 1 ? 'question' : 'questions'}</button><ul className="card divide-y divide-line px-5">{items.map((m) => <li key={m.topic + m.question.q} className="py-3"><p className="font-semibold"><Rich>{m.question.q}</Rich></p><p className="text-sm">From <Link className="link" to={topicHref(m.topic)}>{topicById(m.topic)!.title}</Link></p></li>)}</ul></>
}

function Notes() {
  const s = useStore()
  const [add, setAdd] = useState('')
  const [q, setQ] = useState('')
  // Keep a note on screen after its text is deleted, so the editor does not vanish while typing.
  const [ids] = useState(() => Object.entries(s.notes).filter(([id]) => topicById(id)).sort((a, b) => b[1].at - a[1].at).map(([id]) => id))
  const list = [...new Set([...(add ? [add] : []), ...ids])].filter((id) => !q || `${topicById(id)!.title} ${s.notes[id]?.text ?? ''}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section><NoteEditor id="general" label="General notes" rows={12} /></section>
      <section>
        <div className="mb-4 flex flex-wrap gap-2"><select className="field max-w-full" aria-label="Write a note for a topic" value={add} onChange={(e) => setAdd(e.target.value)}><option value="">Add a note to a topic…</option>{topics.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}</select>{ids.length > 0 && <input type="search" className="field" placeholder="Search notes" aria-label="Search notes" value={q} onChange={(e) => setQ(e.target.value)} />}</div>
        {list.length ? <ul className="space-y-6">{list.map((id) => <li key={id}><NoteEditor id={id} label={topicById(id)!.title} rows={4} /><Link className="link text-sm" to={topicHref(id)}>Open lesson</Link></li>)}</ul> : <Empty>{q ? 'No note contains this text.' : 'You have no topic notes yet. Write one here, or in any lesson.'}</Empty>}
      </section>
    </div>
  )
}

function Bookmarks() {
  const s = useStore()
  if (!s.bookmarks.length) return <Empty>No bookmarks yet. Use the bookmark button on a topic, diagram or mind map.</Empty>
  return <ul className="card divide-y divide-line px-5">{s.bookmarks.map((b) => <li key={b.kind + b.id} className="flex items-center gap-3 py-2"><Link className="flex-1 font-semibold hover:underline" to={b.href}>{b.title}</Link><button type="button" className="icon-btn" aria-label={`Remove bookmark: ${b.title}`} onClick={() => toggleBookmark(b)}><Trash2 size={18} aria-hidden /></button></li>)}</ul>
}

const TABS: [string, string][] = [['due', 'Revise now'], ['cards', 'Concept cards'], ['flip', 'Flip cards'], ['mistakes', 'Mistakes'], ['notes', 'Notes'], ['bookmarks', 'Bookmarks']]
export default function Revision() {
  const { tab = 'due' } = useParams()
  usePageTitle('Revision & Notes')
  const need = ['due', 'cards', 'flip', 'mistakes'].includes(tab)
  const { data, error } = useLessons(need ? ALL_SUBJECT_IDS : [])
  if (!TABS.some(([id]) => id === tab)) return <NotFound />
  const V = { due: Due, cards: Cards, flip: Flip, mistakes: Mistakes }[tab]
  return (
    <>
      <PageHeader title="Revision & Notes" lead="Short definitions, diagrams and the questions you missed." />
      <Tabs base="/revision" items={TABS} current={tab} />
      {V ? (data ? <V data={data} /> : <Loading error={error} />) : tab === 'notes' ? <Notes /> : <Bookmarks />}
    </>
  )
}
