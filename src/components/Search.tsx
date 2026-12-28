import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search as SearchIcon, X } from 'lucide-react'
import { subjectById, subjects, topicHref, topics } from '../lib/content'
import { useStore } from '../lib/store'
import maps from '../../content/mindmaps.yaml'

interface Hit { title: string; sub: string; href: string; subject: string; text: string }
const pages: Hit[] = [
  ['Dashboard', '/', 'home start'], ['Learning Roadmap', '/roadmap', 'plan phases sequence'], ['Architecture Explorer', '/architecture', 'diagram system layers'], ['How Concepts Connect', '/mindmaps/connect', 'relationships links'],
  ['Compare databases', '/labs/databases', 'comparison which database'], ['Walkthroughs', '/labs/walkthroughs', 'rag flow step by step'], ['Match the concept', '/labs/match', 'game practice'], ['Arrange the workflow', '/labs/arrange', 'order steps'],
  ['Scenarios', '/labs/scenarios', 'real world choose technology'], ['IntelliPLM project', '/project', 'windchill assistant build versions'], ['Quizzes', '/quizzes', 'test questions'], ['Flip cards', '/revision/flip', 'flashcards'], ['My notes', '/revision/notes', 'notes'], ['My progress', '/progress', 'export backup'],
].map(([title, href, text]) => ({ title, href, sub: 'Page', subject: 'none', text }))
const index: Hit[] = [
  ...topics.map((t) => ({ title: t.title, sub: `${subjectById(t.subject)!.short}. ${t.summary}`, href: topicHref(t.id), subject: t.subject, text: t.id.replaceAll('-', ' ') })),
  ...subjects.map((s) => ({ title: s.title, sub: 'Subject', href: `/subjects/${s.id}`, subject: s.id, text: s.purpose })),
  ...(maps as { id: string; title: string; subject: string | null; description: string }[]).map((m) => ({ title: `${m.title} mind map`, sub: 'Mind map', href: `/mindmaps/${m.id}`, subject: m.subject ?? 'none', text: m.description })),
  ...pages,
]
export function search(query: string, notes: Record<string, { text: string }> = {}) {
  const words = query.toLowerCase().split(/[\s,]+/).filter(Boolean)
  if (!words.length) return []
  return index.map((h) => {
    const title = h.title.toLowerCase(), note = notes[h.href.split('/')[2]]?.text ?? '', all = `${title} ${h.sub} ${h.text} ${note}`.toLowerCase()
    let score = 0
    for (const w of words) {
      if (!all.includes(w)) return { h, score: 0 }
      score += title.startsWith(w) ? 6 : title.includes(w) ? 4 : h.text.includes(w) ? 2 : 1
    }
    return { h, score }
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 12).map((x) => x.h)
}

export default function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const go = useNavigate()
  const { notes } = useStore()
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const hits = useMemo(() => search(q, notes), [q, notes])
  useEffect(() => { if (open) { setQ(''); setActive(0); ref.current?.showModal() } else ref.current?.close() }, [open])
  const pick = (h?: Hit) => { if (h) { onClose(); go(h.href) } }
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose() }} aria-label="Search TechPath" className="mx-auto mt-[10vh] w-[min(640px,calc(100vw-24px))] rounded-2xl border border-line p-0 text-ink shadow-xl">
      <div className="p-3">
        <div className="flex items-center gap-2 px-2">
          <SearchIcon size={18} aria-hidden className="shrink-0 text-muted" />
          <input type="search" autoFocus value={q} placeholder="Search topics, maps and pages" aria-label="Search topics, maps and pages" role="combobox" aria-expanded={hits.length > 0} aria-controls="search-hits" aria-activedescendant={hits[active] ? `hit-${active}` : undefined}
            className="min-h-11 min-w-0 flex-1 bg-transparent outline-none" onChange={(e) => { setQ(e.target.value); setActive(0) }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setActive(Math.min(active + 1, hits.length - 1)) }
              if (e.key === 'ArrowUp') { e.preventDefault(); setActive(Math.max(active - 1, 0)) }
              if (e.key === 'Escape') { e.preventDefault(); onClose() }
              if (e.key === 'Enter') { e.preventDefault(); pick(hits[active]) }
            }} />
          <button type="button" className="icon-btn" aria-label="Close search" onClick={onClose}><X size={18} aria-hidden /></button>
        </div>
        <div id="search-hits" role="listbox" aria-label="Results" className="max-h-[55vh] overflow-y-auto">
          {hits.map((h, i) => (
            <div key={h.href} id={`hit-${i}`} role="option" aria-selected={i === active} onClick={() => pick(h)} onPointerMove={() => setActive(i)} className={`s-${h.subject} flex cursor-pointer items-start gap-3 rounded-xl px-3 py-2 ${i === active ? 'bg-[#eef0f6]' : ''}`}>
              <span className="mt-1.5 size-2.5 shrink-0 rounded-full bg-[var(--strong)]" /><span><span className="block font-semibold">{h.title}</span><span className="line-clamp-1 text-sm text-muted">{h.sub}</span></span>
            </div>
          ))}
        </div>
        {q.trim() && !hits.length && <p className="px-3 py-4 text-muted">Nothing found for “{q}”. Try one shorter word, such as “vector” or “index”.</p>}
        {!q.trim() && <p className="px-3 py-3 text-sm text-muted">Try “chunk”, “index” or “injection”.</p>}
      </div>
    </dialog>
  )
}
