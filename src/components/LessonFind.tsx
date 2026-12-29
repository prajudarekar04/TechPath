import { useEffect, useState, type ReactNode, type RefObject } from 'react'
import { ArrowDown, ArrowUp, X } from 'lucide-react'
import { fits, split, words } from '../lib/text'

const BLOCKS = 'h3, h4, p, li, dt, dd, td, th, pre, figcaption'
/** The smallest blocks of text that contain the typed words. If no block has all of them, those with one of them. */
function findIn(root: HTMLElement, query: string) {
  const typed = split(query)
  if (!typed.length || query.trim().length < 2) return []
  const blocks = [...root.querySelectorAll<HTMLElement>(BLOCKS)].filter((b) => !b.querySelector(BLOCKS) && !b.closest('#sec-quiz, #sec-next, .react-flow, [aria-hidden="true"]'))
    .map((el) => { const w = words(el.textContent ?? ''); return { el, n: typed.filter((q) => w.some((x) => fits(x, q))).length } })
  const all = blocks.filter((b) => b.n === typed.length)
  return (all.length ? all : blocks.filter((b) => b.n)).map((b) => b.el)
}
/** Marks the words with the CSS highlight registry, which does not change the page. */
function mark(blocks: HTMLElement[], query: string) {
  if (!('highlights' in CSS)) return
  CSS.highlights.delete('find-all')
  const typed = split(query).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), ranges: Range[] = []
  if (!typed.length || !blocks.length) return
  const re = new RegExp(`(?<![\\p{L}\\p{N}])(?:${typed.join('|')})`, 'giu')
  for (const b of blocks) for (const walk = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); walk.nextNode();) {
    const node = walk.currentNode as Text
    for (const m of node.data.matchAll(re)) { const r = new Range(); r.setStart(node, m.index); r.setEnd(node, m.index + m[0].length); ranges.push(r) }
  }
  CSS.highlights.set('find-all', new Highlight(...ranges))
}

/** The search box of a lesson. It opens the sections that contain the words and goes from place to place. `at` is the place to begin with. */
export default function LessonFind({ root, query, at, onQuery, onOpen, children }: { children: ReactNode; root: RefObject<HTMLDivElement | null>; query: string; at: string; onQuery: (q: string) => void; onOpen: (sections: string[]) => void }) {
  const [found, setFound] = useState<HTMLElement[] | null>(null)
  const [now, setNow] = useState(0)
  // How often the reader asked to go somewhere. Typing alone must not move the page away from the box.
  const [jump, setJump] = useState(0)
  // Not a layout effect: the lesson below this box is attached to `root` only after those have run.
  useEffect(() => {
    const list = root.current ? findIn(root.current, query) : []
    const start = at ? list.findIndex((el) => el.closest(`[data-place="${at}"], #sec-${at.split('.')[0]}`)?.matches(`[data-place="${at}"]`)) : -1
    const near = start >= 0 ? start : at ? list.findIndex((el) => el.closest(`#sec-${at.split('.')[0].replace('deep', 'how')}`)) : 0
    if (at) setJump((j) => j + 1)
    setFound(list); setNow(Math.max(0, near)); mark(list, query)
    if (list.length) onOpen([...new Set(list.map((el) => el.closest('section')!.id.slice(4)))])
    return () => mark([], '')
  }, [query, at])
  useEffect(() => {
    const el = found?.[now]
    if (!el) return
    el.setAttribute('data-found', '')
    if (jump) requestAnimationFrame(() => el.scrollIntoView({ block: 'center' }))
    return () => el.removeAttribute('data-found')
  }, [found, now, jump])
  const total = found?.length ?? 0
  const go = (step: number) => { setNow((n) => (n + step + total) % total); setJump((j) => j + 1) }
  return (
    <div className={`find-bar mb-3 ${query ? 'is-active' : ''}`} role="search" aria-label="This lesson">
      <input type="search" className="field min-w-0 basis-28 grow" placeholder="Find in this lesson" aria-label="Find in this lesson" value={query} onChange={(e) => { setJump(0); onQuery(e.target.value) }}
        onKeyDown={(e) => { if (e.key === 'Enter' && total) { e.preventDefault(); go(jump ? (e.shiftKey ? -1 : 1) : 0) } if (e.key === 'Escape') { e.preventDefault(); onQuery('') } }} />
      {!query && children}
      {query && <>
        <span role="status" className="text-sm text-muted" data-testid="find-count">{total ? `${now + 1} of ${total}` : found && 'Not in this lesson'}</span>
        <span className="flex">
          <button type="button" className="icon-btn" aria-label="Previous place" disabled={!total} onClick={() => go(-1)}><ArrowUp size={17} aria-hidden /></button>
          <button type="button" className="icon-btn" aria-label="Next place" disabled={!total} onClick={() => go(jump ? 1 : 0)}><ArrowDown size={17} aria-hidden /></button>
          <button type="button" className="icon-btn" aria-label="Clear" onClick={() => onQuery('')}><X size={17} aria-hidden /></button>
        </span>
      </>}
    </div>
  )
}
