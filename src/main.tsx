import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/figtree'
import '@fontsource-variable/jetbrains-mono'
import './index.css'
import App from './App'

/** Addresses used to look like /#/topics/redis. Such links still work. */
const moveOldAddress = () => {
  const { hash, pathname, search } = location, base = import.meta.env.BASE_URL
  if (hash.startsWith('#/')) return base + hash.slice(2)
  // GitHub Pages adds "/" to an address that is also a folder.
  return pathname.length > base.length && pathname.endsWith('/') ? pathname.slice(0, -1) + search + hash : ''
}
const moved = moveOldAddress()
if (moved) history.replaceState(null, '', moved)
addEventListener('hashchange', () => { const to = moveOldAddress(); if (to) location.replace(to) })

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
