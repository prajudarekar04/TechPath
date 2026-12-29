import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search as SearchIcon, X } from 'lucide-react'
import { Ways } from './FindMenu'
import { AREAS } from '../lib/nav'
import { search, type Hit } from '../lib/search'

export default function SearchDialog({ open, start, onClose }: { open: boolean; start: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const go = useNavigate()
  const [q, setQ] = useState('')
  const [area, setArea] = useState('')
  const [active, setActive] = useState(0)
  const { hits, related, note } = useMemo(() => search(q, area), [q, area])
  const all = [...hits, ...related]
  useEffect(() => { if (open) { setQ(start); setArea(''); setActive(0); ref.current?.showModal() } else ref.current?.close() }, [open, start])
  useEffect(() => { document.getElementById(`hit-${active}`)?.scrollIntoView({ block: 'nearest' }) }, [active])
  const pick = (h?: Hit) => { if (h) { onClose(); go(h.href) } }
  const Row = (h: Hit, i: number) => (
    <div key={h.kind + h.href + h.title} id={`hit-${i}`} role="option" aria-selected={i === active} onClick={() => pick(h)} onPointerMove={() => setActive(i)} className={`s-${h.hue} flex cursor-pointer items-start gap-3 rounded-xl px-3 py-2 ${i === active ? 'bg-hover' : ''}`}>
      <span className="min-w-0 flex-1"><span className="block font-semibold">{h.title}</span><span className="line-clamp-1 text-sm text-muted">{h.place ?? h.sub.replace(/[`*]/g, '')}</span></span><span className="chip mt-0.5 shrink-0">{h.kind}</span>
    </div>
  )
  return (
    <dialog ref={ref} onClose={() => { if (!ref.current?.open) onClose() }} onClick={(e) => { if (e.target === ref.current) onClose() }} aria-label="Search TechUnfold" className="mx-auto mt-[8vh] w-[min(680px,calc(100vw-24px))] rounded-2xl border border-line p-0 text-ink shadow-xl">
      <div className="p-3">
        <div className="flex items-center gap-2 px-2">
          <SearchIcon size={18} aria-hidden className="shrink-0 text-muted" />
          <input type="search" autoFocus value={q} placeholder="Search lessons, references, diagrams and exercises" aria-label="Search TechUnfold" role="combobox" aria-expanded={all.length > 0} aria-controls="search-hits" aria-activedescendant={all[active] ? `hit-${active}` : undefined}
            className="min-h-11 min-w-0 flex-1 bg-transparent outline-none" onChange={(e) => { setQ(e.target.value); setActive(0) }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setActive(Math.max(0, Math.min(active + 1, all.length - 1))) }
              if (e.key === 'ArrowUp') { e.preventDefault(); setActive(Math.max(active - 1, 0)) }
              if (e.key === 'Escape') { e.preventDefault(); onClose() }
              if (e.key === 'Enter') { e.preventDefault(); pick(all[active]) }
            }} />
          <button type="button" className="icon-btn" aria-label="Close search" onClick={onClose}><X size={18} aria-hidden /></button>
        </div>
        <div className="flex flex-wrap gap-1.5 border-b border-line px-2 pb-3 pt-1" role="group" aria-label="Search in">
          {[['', 'Everything'], ...AREAS.map((a) => [a.id, a.label])].map(([id, label]) => <button key={id} type="button" className="btn !min-h-8 !px-3 !py-0.5 !text-sm" aria-pressed={area === id} onClick={() => { setArea(id); setActive(0) }}>{label}</button>)}
        </div>
        {note && <p className="px-3 pt-3 text-sm text-muted" data-testid="search-note">{note}</p>}
        <div id="search-hits" role="listbox" aria-label="Results" className="max-h-[58vh] overflow-y-auto pt-2">
          {hits.map((h, i) => Row(h, i))}
          {related.length > 0 && <div role="group" aria-labelledby="rel"><p id="rel" className="px-3 pb-1 pt-3 text-sm font-bold text-muted">Related</p>{related.map((h, i) => Row(h, hits.length + i))}</div>}
        </div>
        <p role="status" className={q.trim() && !hits.length ? 'px-3 py-4 text-muted' : 'sr-only'}>{q.trim() ? (hits.length ? `${hits.length} results, ${related.length} related` : `Nothing found for “${q}”${area ? ' in this area' : ''}. Try one shorter word, such as “index” or “git”.`) : ''}</p>
        {!q.trim() && <p className="px-3 py-3 text-sm text-muted">Try “HashMap”, “undo commit”, “Big-O” or “embedding”. A lesson opens at the place that explains your words. </p>}
        {!q.trim() && <nav aria-label="More ways to search" className="max-h-[52vh] overflow-y-auto border-t border-line pt-2"><Ways onPick={onClose} className="grid sm:grid-cols-2" /></nav>}
      </div>
    </dialog>
  )
}
