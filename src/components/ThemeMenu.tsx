import { Monitor, Moon, Sun } from 'lucide-react'
import { setTheme, useTheme, type Theme } from '../lib/theme'

const OPTIONS: [Theme, string, typeof Sun][] = [['system', 'System', Monitor], ['light', 'Light', Sun], ['dark', 'Dark', Moon]]

export default function ThemeMenu() {
  const theme = useTheme()
  const Icon = OPTIONS.find(([id]) => id === theme)![2]
  return (
    <>
      <button type="button" className="icon-btn" aria-label="Theme" title="Theme" popoverTarget="theme-menu"><Icon size={20} aria-hidden /></button>
      <fieldset id="theme-menu" popover="auto" className="theme-menu">
        <legend className="sr-only">Theme</legend>
        {OPTIONS.map(([id, label, I]) => (
          <label key={id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 hover:bg-hover">
            <input type="radio" name="theme" checked={theme === id} onChange={() => setTheme(id)} className="size-4" /><I size={18} aria-hidden />{label}
          </label>
        ))}
      </fieldset>
    </>
  )
}
