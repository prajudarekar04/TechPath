import { useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { SlidersHorizontal } from 'lucide-react'
import { WAYS } from '../lib/nav'

/** The other ways to find something. Shown in the menu next to search and in the empty search window. */
export function Ways({ onPick, className = '' }: { onPick?: () => void; className?: string }) {
  const { pathname, search } = useLocation()
  return (
    <ul className={className}>
      {WAYS.map(({ to, label, text, icon: Icon }) => (
        <li key={to}><Link to={to} onClick={onPick} aria-current={to === pathname + search ? 'page' : undefined} className="flex min-h-11 items-start gap-3 rounded-xl px-3 py-2 hover:bg-hover aria-[current]:bg-hover">
          <Icon size={18} aria-hidden className="mt-1 shrink-0 text-muted" /><span><span className="block font-semibold">{label}</span><span className="block text-sm text-muted">{text}</span></span>
        </Link></li>
      ))}
    </ul>
  )
}

/** A small button next to a search field. It opens a menu with the other ways to find something. */
export default function FindMenu({ id, label, className }: { id: string; label?: string; className: string }) {
  const menu = useRef<HTMLDivElement>(null), at = useLocation()
  useEffect(() => { menu.current?.hidePopover?.() }, [at])
  return (
    <>
      <button type="button" className={className} aria-label="More ways to search" title="More ways to search" popoverTarget={id}><SlidersHorizontal size={18} aria-hidden />{label && <span className="hidden sm:inline">{label}</span>}</button>
      <div ref={menu} id={id} popover="auto" role="group" aria-label="More ways to search" className="find-menu"><Ways onPick={() => menu.current?.hidePopover()} /></div>
    </>
  )
}
