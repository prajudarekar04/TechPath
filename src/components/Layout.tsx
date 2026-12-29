import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation, useOutletContext } from 'react-router-dom'
import { Menu, Search as SearchIcon, X } from 'lucide-react'
import ThemeMenu from './ThemeMenu'
import FindMenu from './FindMenu'
import { AREAS, hasTabs, locate } from '../lib/nav'

// The search index covers all content, so it is loaded when search is first used.
const loadSearch = () => import('./Search')
const SearchDialog = lazy(loadSearch)
const REPO = 'https://github.com/prajudarekar04/TechUnfold'
export const useOpenSearch = () => useOutletContext<(text?: string) => void>()

/** The icon library has no brand logos, so the GitHub mark is drawn here. */
const GitHubMark = ({ size }: { size: number }) => <svg viewBox="0 0 16 16" width={size} height={size} fill="currentColor" aria-hidden><path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z" /></svg>

const Brand = () => <span className="flex items-center gap-2.5 text-lg font-bold"><img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={30} height={30} />TechUnfold</span>

export default function Layout() {
  const { pathname } = useLocation()
  const { area, link } = locate(pathname)
  const drawer = useRef<HTMLDialogElement>(null)
  const main = useRef<HTMLElement>(null)
  const first = useRef(true)
  const [searching, setSearching] = useState(false)
  const [used, setUsed] = useState(false)
  const [start, setStart] = useState('')
  const openSearch = useCallback((text = '') => { setStart(text); setUsed(true); setSearching(true) }, [])
  // Built pages have this link, see scripts/pages.mjs. It must follow the address when a reader goes on inside the site.
  useEffect(() => { document.querySelector<HTMLLinkElement>('link[rel=canonical]')?.setAttribute('href', location.origin + location.pathname) }, [pathname])
  useEffect(() => {
    if (first.current) { first.current = false; return }
    window.scrollTo(0, 0)
    main.current?.focus({ preventScroll: true })
  }, [pathname])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch() } }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [openSearch])
  const wide = 'mx-auto w-full max-w-[1240px] px-4 sm:px-6 lg:px-8'
  return (
    <div className="flex min-h-dvh flex-col">
      <button type="button" className="btn sr-only !fixed left-3 top-3 z-50 focus:not-sr-only" onClick={() => main.current?.focus()}>Skip to content</button>
      <header className="sticky top-0 z-20 border-b border-line bg-surface">
        <div className={`${wide} flex min-h-14 items-center gap-1 lg:min-h-16 lg:gap-6`}>
          <button type="button" className="icon-btn -ml-2 lg:hidden" aria-label="Open menu" onClick={() => drawer.current?.showModal()}><Menu size={22} aria-hidden /></button>
          <Link to="/" aria-label="TechUnfold home"><Brand /></Link>
          <nav aria-label="Main" className="hidden lg:block">
            <ul className="flex gap-1">{AREAS.map((a) => <li key={a.id}><Link to={a.to} aria-current={a === area ? (pathname === a.to ? 'page' : 'true') : undefined} className={`flex min-h-10 items-center rounded-xl px-3 font-semibold ${a === area ? 'bg-brand text-white' : 'text-muted hover:bg-hover'}`}>{a.label}</Link></li>)}</ul>
          </nav>
          <button type="button" className="icon-btn ml-auto lg:hidden" aria-label="Search" onClick={() => openSearch()}><SearchIcon size={20} aria-hidden /></button>
          <div className="ml-auto hidden rounded-xl border border-line bg-canvas lg:flex"><button type="button" onClick={() => openSearch()} onPointerEnter={() => void loadSearch()} className="flex min-h-10 w-44 items-center gap-2 rounded-l-xl px-3 text-muted hover:bg-hover"><SearchIcon size={17} aria-hidden />Search<kbd className="ml-auto font-sans text-xs">Ctrl K</kbd></button><FindMenu id="find-header" className="grid min-h-10 w-10 place-items-center rounded-r-xl border-l border-line text-muted hover:bg-hover hover:text-ink" /></div>
          <div className="-mr-2 flex lg:-ml-4">
            <a href={REPO} target="_blank" rel="noopener" className="icon-btn hidden lg:inline-grid" aria-label="TechUnfold on GitHub (opens in a new tab)" title="TechUnfold on GitHub"><GitHubMark size={19} /></a>
            <ThemeMenu />
          </div>
        </div>
      </header>
      {area && hasTabs(area, pathname) && (
        <nav aria-label={`${area.label} pages`} className="border-b border-line bg-surface">
          <ul className={`${wide} flex gap-x-5 overflow-x-auto`}>
            {area.links.map(([to, label]) => <li key={to} className="shrink-0"><Link to={to} aria-current={link === to ? (pathname === to ? 'page' : 'true') : undefined} className={`flex min-h-11 items-center border-b-2 text-[0.95rem] ${link === to ? 'border-brand font-bold' : 'border-transparent text-muted hover:text-ink'}`}>{label}</Link></li>)}
          </ul>
        </nav>
      )}
      <dialog ref={drawer} aria-label="Menu" onClick={(e) => { if (e.target === drawer.current || (e.target as Element).closest('a')) drawer.current?.close() }} className="m-0 h-dvh max-h-none w-[min(320px,88vw)] border-0 bg-surface p-0 text-ink">
        <div className="min-h-full p-4">
          <div className="mb-3 flex items-center justify-between"><Link to="/"><Brand /></Link><button type="button" autoFocus className="icon-btn" aria-label="Close menu" onClick={() => drawer.current?.close()}><X size={20} aria-hidden /></button></div>
          <nav aria-label="Main menu">
            <ul className="space-y-1">{AREAS.map((a) => <li key={a.id}><Link to={a.to} aria-current={a === area ? (pathname === a.to ? 'page' : 'true') : undefined} className={`flex min-h-12 items-center gap-3 rounded-xl px-3 font-semibold ${a === area ? 'bg-brand text-white' : 'hover:bg-hover'}`}><a.icon size={19} aria-hidden />{a.label}</Link></li>)}</ul>
          </nav>
        </div>
      </dialog>
      <main ref={main} tabIndex={-1} className={`${wide} min-w-0 flex-1 py-6 outline-none lg:py-9`}><Outlet context={openSearch} /></main>
      <footer className="border-t border-line bg-surface"><div className={`${wide} flex flex-wrap gap-x-6 gap-y-2 py-5 text-sm text-muted`}><p className="mr-auto">Free and open source. All example data is fictional.</p><a className="link inline-flex items-center gap-1.5" href={REPO} target="_blank" rel="noopener"><GitHubMark size={15} />Star on GitHub<span className="sr-only"> (opens in a new tab)</span></a><a className="link" href={`${REPO}/blob/main/CONTRIBUTING.md`}>Contribute</a><a className="link" href={`${REPO}/issues`}>Report a mistake</a></div></footer>
      {used && <Suspense fallback={null}><SearchDialog open={searching} start={start} onClose={() => setSearching(false)} /></Suspense>}
    </div>
  )
}
