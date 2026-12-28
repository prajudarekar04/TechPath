import { useEffect, useRef, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'

/** A lesson section with a real heading. Hidden text can still be found with the browser's "Find in page". */
export default function Collapse({ id, title, teaser, open, onToggle, children }: { id: string; title: string; teaser?: string; open: boolean; onToggle: (open: boolean) => void; children: ReactNode }) {
  const body = useRef<HTMLDivElement>(null)
  const cb = useRef(onToggle)
  cb.current = onToggle
  useEffect(() => {
    const el = body.current!
    if (open) el.removeAttribute('hidden'); else el.setAttribute('hidden', 'until-found')
  }, [open])
  useEffect(() => {
    const el = body.current!, found = () => cb.current(true)
    el.addEventListener('beforematch', found)
    return () => el.removeEventListener('beforematch', found)
  }, [])
  return (
    <section id={`sec-${id}`} className="scroll-mt-20 border-b border-line last:border-b-0">
      <h2><button type="button" aria-expanded={open} aria-controls={`body-${id}`} onClick={() => onToggle(!open)} className="flex min-h-14 w-full items-center gap-3 px-5 py-3 text-left hover:bg-[#fafbfc]">
        <ChevronDown size={18} aria-hidden className="lesson-chevron shrink-0 text-muted" />
        <span className="text-lg font-bold">{title}</span>
        {!open && teaser && <span className="ml-auto hidden truncate pl-4 text-sm text-muted md:block">{teaser}</span>}
      </button></h2>
      <div ref={body} id={`body-${id}`} ><div className="px-5 pb-6 sm:pl-[3.1rem]">{children}</div></div>
    </section>
  )
}
