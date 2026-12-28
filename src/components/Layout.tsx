import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { BarChart3, FlaskConical, Hammer, LayoutDashboard, Library, ListChecks, Menu, Network, NotebookPen, Route as RouteIcon, Search as SearchIcon, Waypoints, X } from 'lucide-react'
import { useSaveFailed } from '../lib/store'
import SearchDialog from './Search'

const NAV = [
  ['/', 'Dashboard', LayoutDashboard], ['/roadmap', 'Learning Roadmap', RouteIcon], ['/subjects', 'Subjects', Library], ['/architecture', 'Architecture Explorer', Waypoints], ['/mindmaps', 'Mind Maps', Network],
  ['/labs', 'Practical Labs', FlaskConical], ['/project', 'IntelliPLM Project', Hammer], ['/quizzes', 'Quizzes', ListChecks], ['/revision', 'Revision & Notes', NotebookPen], ['/progress', 'My Progress', BarChart3],
] as const

const Brand = () => <span className="flex items-center gap-2.5 text-lg font-bold"><img src="./favicon.svg" alt="" width={30} height={30} />TechPath</span>
const Links = () => (
  <ul className="space-y-0.5">
    {NAV.map(([to, label, Icon]) => (
      <li key={to}><NavLink to={to} end={to === '/'} className={({ isActive }) => `flex min-h-11 items-center gap-3 rounded-xl px-3 font-medium ${isActive ? 'bg-brand text-white' : 'text-[#444c6b] hover:bg-[#e9ecf3]'}`}><Icon size={19} aria-hidden />{label}</NavLink></li>
    ))}
  </ul>
)

export default function Layout() {
  const { pathname } = useLocation()
  const drawer = useRef<HTMLDialogElement>(null)
  const main = useRef<HTMLElement>(null)
  const first = useRef(true)
  const [searching, setSearching] = useState(false)
  const saveFailed = useSaveFailed()
  useEffect(() => {
    if (first.current) { first.current = false; return }
    window.scrollTo(0, 0)
    main.current?.focus({ preventScroll: true })
  }, [pathname])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearching(true) } }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    <div className="lg:grid lg:grid-cols-[250px_minmax(0,1fr)]">
      <button type="button" className="btn sr-only !fixed left-3 top-3 z-50 focus:not-sr-only" onClick={() => main.current?.focus()}>Skip to content</button>
      <aside className="sticky top-0 hidden h-dvh flex-col gap-5 overflow-y-auto border-r border-line bg-white p-4 lg:flex">
        <NavLink to="/" className="px-2 pt-1"><Brand /></NavLink>
        <button type="button" onClick={() => setSearching(true)} className="flex min-h-11 items-center gap-2 rounded-xl border border-line bg-canvas px-3 text-muted hover:border-[#b9c0d1]"><SearchIcon size={17} aria-hidden />Search<kbd className="ml-auto font-sans text-xs">Ctrl K</kbd></button>
        <nav aria-label="Main"><Links /></nav>
      </aside>
      <header className="sticky top-0 z-20 flex items-center gap-1 border-b border-line bg-white px-3 py-2 lg:hidden">
        <button type="button" className="icon-btn" aria-label="Open menu" onClick={() => drawer.current?.showModal()}><Menu size={22} aria-hidden /></button>
        <NavLink to="/"><Brand /></NavLink>
        <button type="button" className="icon-btn ml-auto" aria-label="Search" onClick={() => setSearching(true)}><SearchIcon size={20} aria-hidden /></button>
      </header>
      <dialog ref={drawer} aria-label="Menu" onClick={(e) => { if (e.target === drawer.current || (e.target as Element).closest('a')) drawer.current?.close() }} className="m-0 h-dvh max-h-none w-[min(300px,85vw)] border-0 bg-white p-0 text-ink">
        <div className="min-h-full p-4">
          <div className="mb-4 flex items-center justify-between"><Brand /><button type="button" autoFocus className="icon-btn" aria-label="Close menu" onClick={() => drawer.current?.close()}><X size={20} aria-hidden /></button></div>
          <nav aria-label="Main menu"><Links /></nav>
        </div>
      </dialog>
      <main ref={main} tabIndex={-1} className="mx-auto w-full min-w-0 max-w-[1240px] px-4 py-6 outline-none sm:px-6 lg:px-10 lg:py-9">
        {saveFailed && <p role="alert" className="mb-4 rounded-xl bg-bad-soft px-4 py-3 text-bad">Your browser is not letting TechPath save. Progress and notes will be lost when you close this tab. Check private mode or storage settings.</p>}
        <Outlet />
      </main>
      <SearchDialog open={searching} onClose={() => setSearching(false)} />
    </div>
  )
}
