import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, Upload } from 'lucide-react'
import { subjects, topicById, topicHref, topics } from '../lib/content'
import { STATUS, exportState, importState, progress, resetState, statusOf, useStore, type Status } from '../lib/store'
import { PageHeader, StatusDot, usePageTitle } from '../components/ui'

export default function ProgressPage() {
  usePageTitle('My Progress')
  const s = useStore()
  const file = useRef<HTMLInputElement>(null)
  const dlg = useRef<HTMLDialogElement>(null)
  const [msg, setMsg] = useState('')
  const all = progress(s)
  const count = (k: Status) => topics.filter((t) => statusOf(s, t.id) === k).length
  const save = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([exportState()], { type: 'application/json' }))
    a.download = `techpath-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    setMsg('Backup file created.')
  }
  const load = async (f?: File) => { if (f) setMsg(importState(await f.text()) ? 'Backup restored.' : 'This file is not a TechPath backup. Nothing was changed.') }
  const labs = Object.values(s.labs).filter((l) => l.done).length
  return (
    <>
      <PageHeader title="My Progress" lead={`${all.done} of ${all.total} topics are completed or already understood.`} />
      <section aria-labelledby="map" className="card mb-8 p-5 sm:p-6">
        <h2 id="map" className="text-xl font-bold">Every topic at a glance</h2>
        <ul className="mb-5 mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">{(Object.keys(STATUS) as Status[]).map((k) => <li key={k} className="flex items-center gap-1.5"><StatusDot status={k} />{STATUS[k]}: {count(k)}</li>)}</ul>
        <div className="space-y-4">{subjects.map((x) => { const p = progress(s, x.topics); return (
          <div key={x.id} className="grid items-center gap-x-6 gap-y-1 md:grid-cols-[230px_minmax(0,1fr)_60px]"><Link to={`/subjects/${x.id}`} className="font-semibold hover:underline">{x.short}</Link>
            <ul className="flex flex-wrap gap-0.5">{x.topics.map((t) => <li key={t.id}><Link to={topicHref(t.id)} title={`${t.title}: ${STATUS[statusOf(s, t.id)]}`} aria-label={`${t.title}: ${STATUS[statusOf(s, t.id)]}`} className="grid size-7 place-items-center rounded-lg hover:bg-[#e9ecf3]"><StatusDot status={statusOf(s, t.id)} /></Link></li>)}</ul><span className="tabular-nums text-muted">{p.pct}%</span></div>) })}</div>
      </section>
      <div className="grid gap-8 md:grid-cols-2">
        <section><h2 className="mb-2 text-xl font-bold">Practice</h2><ul className="space-y-1.5"><li>{Object.keys(s.quiz).filter((k) => !k.startsWith('subject:')).length} knowledge checks taken</li><li>{Object.keys(s.tasks).length} practical tasks finished</li><li>{labs} lab exercises solved</li><li>{Object.values(s.project).flat().length} IntelliPLM build steps done</li><li>{Object.keys(s.mistakes).length} open mistakes. {Object.keys(s.mistakes).length > 0 && <Link className="link" to="/revision/mistakes">Practise them</Link>}</li></ul></section>
        <section><h2 className="mb-2 text-xl font-bold">Recently studied</h2>{s.recent.length ? <ul className="space-y-1.5">{s.recent.slice(0, 8).map((id) => <li key={id}><Link className="flex items-center gap-2 hover:underline" to={topicHref(id)}><StatusDot status={statusOf(s, id)} />{topicById(id)!.title}</Link></li>)}</ul> : <p className="text-muted">Topics you open appear here.</p>}</section>
      </div>
      <section className="mt-8 border-t border-line pt-6"><h2 className="text-xl font-bold">Your data</h2><p className="prose-tp mb-4 mt-1 text-muted">Progress, notes and bookmarks are kept only in this browser, on this device. Save a backup before you clear browser data or change computers.</p>
        <div className="flex flex-wrap gap-2"><button type="button" className="btn" onClick={save}><Download size={16} aria-hidden />Save a backup</button><button type="button" className="btn" onClick={() => file.current?.click()}><Upload size={16} aria-hidden />Restore a backup</button><input ref={file} type="file" accept="application/json,.json" className="hidden" aria-label="Backup file" onChange={(e) => { void load(e.target.files?.[0]); e.target.value = '' }} /><button type="button" className="btn text-bad" onClick={() => dlg.current?.showModal()}>Delete my data</button></div>
        <p role="status" className="mt-3 min-h-6 font-semibold">{msg}</p></section>
      <dialog ref={dlg} aria-labelledby="del" className="m-auto w-[min(440px,calc(100vw-32px))] rounded-2xl border border-line p-6 text-ink"><h2 id="del" className="text-xl font-bold">Delete all your data?</h2><p className="mt-2">Progress, notes, bookmarks and scores in this browser will be removed. This cannot be undone without a backup.</p><div className="mt-5 flex flex-wrap justify-end gap-2"><button type="button" autoFocus className="btn" onClick={() => dlg.current?.close()}>Keep my data</button><button type="button" className="btn !border-bad !bg-bad text-white" onClick={() => { resetState(); dlg.current?.close(); setMsg('All data was deleted.') }}>Delete everything</button></div></dialog>
    </>
  )
}
