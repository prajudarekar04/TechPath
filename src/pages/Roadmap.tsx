import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowUp, ChevronDown, StickyNote } from 'lucide-react'
import { START, TIER, topicById, topicHref, type Topic } from '../lib/content'
import { currentTopic, isDone, orderedSubjects, setStatus, startOf, statusOf, update, useStore } from '../lib/store'
import { NoteEditor, PageHeader, Progress, StatusDot, StatusSelect, usePageTitle } from '../components/ui'

function Row({ t }: { t: Topic }) {
  const s = useStore()
  const [note, setNote] = useState(false)
  const missing = t.pre.filter((p) => !isDone(s, p)).map((p) => topicById(p)!)
  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 sm:flex-nowrap">
        <StatusDot status={statusOf(s, t.id)} />
        <div className="min-w-0 flex-1 basis-56">
          <Link to={topicHref(t.id)} className="font-semibold hover:underline">{t.title}</Link>
          <p className="text-xs text-muted">{TIER[t.tier]}, {START[startOf(s, t)].toLowerCase()}</p>
          {missing.length > 0 && !isDone(s, t.id) && <p className="text-xs text-muted">Better after: {missing.map((m, i) => <span key={m.id}>{i > 0 && ', '}<Link className="underline" to={topicHref(m.id)}>{m.title}</Link></span>)}</p>}
        </div>
        <button type="button" className="icon-btn" aria-expanded={note} aria-label={`Notes for ${t.title}`} title="Notes" onClick={() => setNote(!note)}><StickyNote size={18} aria-hidden fill={s.notes[t.id] ? '#f0ce8e' : 'none'} /></button>
        <StatusSelect topic={t} />
      </div>
      {note && <div className="mt-3 sm:pl-6"><NoteEditor id={t.id} label={`Notes: ${t.title}`} rows={3} /></div>}
    </li>
  )
}

export default function Roadmap() {
  usePageTitle('Learning Roadmap')
  const s = useStore()
  const phases = orderedSubjects(s)
  const [open, setOpen] = useState(() => new Set([currentTopic(s).subject]))
  const [core, setCore] = useState(false)
  const [msg, setMsg] = useState('')
  const move = (i: number, by: number) => {
    update((d) => { const [x] = d.phases.splice(i, 1); d.phases.splice(i + by, 0, x) })
    setMsg(`${phases[i].title} is now phase ${i + by + 1}`)
  }
  const familiar = phases.flatMap((p) => p.topics).filter((t) => startOf(s, t) === 'familiar' && !isDone(s, t.id))
  return (
    <>
      <PageHeader title="Learning Roadmap" lead="A suggested order with no deadlines. Skip what you know, move phases, and come back to anything at any time.">
        <button type="button" className="btn" aria-pressed={core} onClick={() => setCore(!core)}>Essential only</button>
        {familiar.length > 0 && <button type="button" className="btn" onClick={() => { familiar.forEach((t) => setStatus(t.id, 'known')); setMsg(`${familiar.length} familiar topics are marked as already understood`) }}>I already know the {familiar.length} familiar topics</button>}
      </PageHeader>
      <p role="status" className={msg ? 'mb-4 text-sm font-semibold text-good' : 'sr-only'}>{msg}</p>
      <ol>
        {phases.map((p, i) => {
          const isOpen = open.has(p.id), list = p.topics.filter((t) => !core || t.tier === 'essential')
          return (
            <li key={p.id} className={`s-${p.id} relative pb-5 pl-12 sm:pl-16`}>
              {i < phases.length - 1 && <span aria-hidden className="absolute bottom-0 left-[17px] top-4 w-0.5 bg-[var(--mid)] sm:left-[21px]" />}
              <span aria-hidden className="absolute left-0 top-3 grid size-9 place-items-center rounded-full border-2 border-[var(--mid)] bg-[var(--soft)] font-bold text-[var(--strong)] sm:size-11">{i + 1}</span>
              <div className="card">
                <div className="flex items-start gap-1 p-4 sm:p-5">
                  <div className="min-w-0 flex-1">
                    <h2><button type="button" aria-expanded={isOpen} onClick={() => setOpen((o) => { const n = new Set(o); if (isOpen) n.delete(p.id); else n.add(p.id); return n })} className="flex w-full items-center gap-2 text-left text-lg font-bold"><ChevronDown size={18} aria-hidden className="lesson-chevron shrink-0 text-muted" />{p.title}</button></h2>
                    <p className="mb-3 mt-1 text-[0.95rem] text-muted">{p.purpose}</p>
                    <Progress list={list} label={`${p.title} progress`} />
                  </div>
                  <button type="button" className="icon-btn" disabled={i === 0} aria-label={`Move ${p.title} earlier`} onClick={() => move(i, -1)}><ArrowUp size={18} aria-hidden /></button>
                  <button type="button" className="icon-btn" disabled={i === phases.length - 1} aria-label={`Move ${p.title} later`} onClick={() => move(i, 1)}><ArrowDown size={18} aria-hidden /></button>
                </div>
                {isOpen && <ul className="divide-y divide-line border-t border-line px-4 sm:px-5">{list.map((t) => <Row key={t.id} t={t} />)}</ul>}
              </div>
            </li>
          )
        })}
      </ol>
    </>
  )
}
