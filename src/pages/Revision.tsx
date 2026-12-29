import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ALL_SUBJECT_IDS, LEVELS, subjectById, subjects, topicById, topicHref, topics, useLessons, type Lesson, type Topic } from '../lib/content'
import { useSession } from '../lib/session'
import NotFound from '../components/NotFound'
import Quiz, { shuffle } from '../components/Quiz'
import { Back, Empty, Loading, PageHeader, Rich, TopicLink, usePageTitle } from '../components/ui'

type Lessons = Map<string, Lesson>

function Cards({ data, subject }: { data: Lessons; subject?: string }) {
  const [sub, setSub] = useState(subject ?? 'foundations')
  const [q, setQ] = useState('')
  const list = topics.filter((t) => (q ? `${t.title} ${data.get(t.id)!.card.meaning}`.toLowerCase().includes(q.toLowerCase()) : t.subject === sub))
  return (
    <>
      {!subject && <div className="mb-4 flex flex-wrap gap-2"><select className="field max-w-full" aria-label="Subject" value={sub} onChange={(e) => { setSub(e.target.value); setQ('') }}>{subjects.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select><input type="search" className="field" aria-label="Search cards in all subjects" placeholder="Search all cards" value={q} onChange={(e) => setQ(e.target.value)} /></div>}
      {list.length === 0 && <Empty>No card contains “{q}”.</Empty>}
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{list.map((t) => { const l = data.get(t.id)!; return (
        <li key={t.id} className={`card s-${t.subject} flex flex-col gap-2.5 p-5`}><h2 className="text-lg font-bold text-[var(--strong)]"><Link className="hover:underline" to={topicHref(t.id)}>{t.title}</Link></h2><p><Rich>{l.card.meaning}</Rich></p><p className="text-[0.95rem]"><strong>Purpose: </strong><Rich>{l.card.purpose}</Rich></p><p className="text-[0.95rem]"><strong>Example: </strong><Rich>{l.card.example}</Rich></p><div className="mt-auto flex flex-wrap gap-1.5 pt-1">{l.related.slice(0, 3).map((r) => <TopicLink key={r.topic} topic={topicById(r.topic)!} />)}</div></li>) })}</ul>
    </>
  )
}

function Flip({ data, subject }: { data: Lessons; subject?: string }) {
  const [sub, setSub] = useState(subject ?? 'all')
  const [deck, setDeck] = useState(() => shuffle(topics.filter((t) => !subject || t.subject === subject)))
  const [i, setI] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [again, setAgain] = useState<Topic[]>([])
  const start = (list: Topic[]) => { setDeck(shuffle(list)); setI(0); setFlipped(false); setAgain([]) }
  const pool = topics.filter((t) => sub === 'all' || t.subject === sub)
  const t = deck[i], card = t && data.get(t.id)!.card
  const next = (ok: boolean) => { if (!ok) setAgain([...again, t]); setFlipped(false); setI(i + 1) }
  return (
    <div data-testid="flip" className="mx-auto max-w-xl">
      <div className="mb-4 flex items-center gap-3">{!subject && <select className="field max-w-full" aria-label="Deck" value={sub} onChange={(e) => { const v = e.target.value; setSub(v); start(topics.filter((x) => v === 'all' || x.subject === v)) }}><option value="all">All subjects</option>{subjects.map((x) => <option key={x.id} value={x.id}>{x.short}</option>)}</select>}{t && <span className="text-sm text-muted">{i + 1} of {deck.length}</span>}</div>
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
  const s = useSession()
  const [run, setRun] = useState(false)
  const items = Object.values(s.mistakes).flatMap((m) => { const question = LEVELS.flatMap((x) => { const l = data.get(m.topic); return l ? x.of(l) : [] }).find((q) => q.q === m.q); return question ? [{ topic: m.topic, question }] : [] })
  if (run) return <div className="card p-6"><Quiz items={items} showTopic onExit={() => setRun(false)} /></div>
  if (!items.length) return <Empty>No open mistakes. Questions you answer wrongly in a quiz are collected here until you get them right.</Empty>
  return <><button type="button" className="btn btn-primary mb-4" onClick={() => setRun(true)}>Practise {items.length} {items.length === 1 ? 'question' : 'questions'}</button><ul className="card divide-y divide-line px-5">{items.map((m) => <li key={m.topic + m.question.q} className="py-3"><p className="font-semibold"><Rich>{m.question.q}</Rich></p><p className="text-sm">From <Link className="link" to={topicHref(m.topic)}>{topicById(m.topic)!.title}</Link></p></li>)}</ul></>
}

const TABS: Record<string, [string, string, typeof Cards]> = {
  cards: ['Concept summaries', 'Every lesson topic in three sentences: what it is, why it exists and an example.', Cards],
  flip: ['Flip cards', 'Explain the term in your own words, then turn the card.', Flip],
  mistakes: ['Mistakes', 'Questions you answered wrongly in this session. The list disappears when you close this tab.', Mistakes],
}
export default function Revision() {
  const { tab = '' } = useParams()
  const subject = subjectById(useSearchParams()[0].get('s') ?? undefined)?.id
  const head = TABS[tab]
  usePageTitle(head?.[0] ?? 'Revision')
  const { data, error } = useLessons(ALL_SUBJECT_IDS)
  if (!head) return <NotFound />
  const [title, lead, View] = head
  return <><Back to={subject} at={tab === 'cards' ? 'finished' : 'practise'} /><PageHeader title={title} lead={lead} />{data ? <View key={subject} data={data} subject={subject} /> : <Loading error={error} />}</>
}
