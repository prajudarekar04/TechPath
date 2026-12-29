import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Download } from 'lucide-react'
import raw from '../../content/project.yaml'
import { topicById } from '../lib/content'
import NotFound from '../components/NotFound'
import { Code, PageHeader, Rich, TopicLink, usePageTitle } from '../components/ui'

interface Version { version: number; title: string; goal: string; subject: string; build: string; concepts: string[]; tech: string[]; adds: string[]; change: string; steps: string[]; code: { lang: string; source: string }; test: string[]; learned: string }
const project = raw as { name: string; tagline: string; scenario: string; adapt: string; samples: { file: string; label: string; from: number }[]; components: Record<string, string>; versions: Version[] }

function Sample({ x }: { x: { file: string; label: string } }) {
  return <a className="link inline-flex min-h-9 items-center gap-1.5" href={import.meta.env.BASE_URL + x.file} download><Download size={15} aria-hidden />{x.label}</a>
}

export default function Project() {
  const { v } = useParams()
  const n = Number(v), ver = project.versions.find((x) => x.version === n)
  usePageTitle(ver ? `SmartDesk version ${n}` : 'SmartDesk Project')
  if (v && !ver) return <NotFound />
  if (!ver) return (
    <>
      <PageHeader title={project.name} lead={project.tagline} />
      <p className="prose-tp">{project.scenario}</p><p className="prose-tp mb-6 mt-3 text-muted">{project.adapt}</p>
      <ol className="grid gap-3 md:grid-cols-2">
        {project.versions.map((x) => (
          <li key={x.version} className={`s-${x.subject}`}><Link to={`/project/${x.version}`} className="card flex h-full items-start gap-4 p-5 hover:border-[var(--mid)]">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--soft)] font-bold text-[var(--strong)]">{x.version}</span>
            <span><span className="block text-lg font-bold">{x.title}</span><span className="block text-[0.95rem] text-muted">{x.goal}</span></span>
          </Link></li>))}
      </ol>
      <section className="mt-8"><h2 className="text-xl font-bold">Sample files</h2><p className="mb-2 text-muted">Fictional data for your own build. No real system is needed.</p><ul className="grid gap-x-6 sm:grid-cols-2">{project.samples.map((x) => <li key={x.file}><Sample x={x} /></li>)}</ul></section>
    </>
  )
  const have = new Set(project.versions.filter((x) => x.version < n).flatMap((x) => x.adds))
  const samples = project.samples.filter((x) => x.from === n)
  const prev = project.versions[n - 2], next = project.versions[n]
  return (
    <div className={`s-${ver.subject}`}>
      <p className="mb-2 text-sm"><Link className="link" to="/project">SmartDesk project</Link>, version {n} of {project.versions.length}</p>
      <PageHeader title={ver.title} lead={ver.goal} />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0 space-y-8">
          <section><h2 className="text-xl font-bold">What you build</h2><p className="prose-tp mt-1"><Rich>{ver.build}</Rich></p></section>
          <section><h2 className="text-xl font-bold">How the architecture changes</h2><p className="prose-tp mb-3 mt-1"><Rich>{ver.change}</Rich></p>
            <ul className="flex flex-wrap gap-2" aria-label="Components after this version">{Object.entries(project.components).map(([id, label]) => { const isNew = ver.adds.includes(id), old = have.has(id); return <li key={id} className={`rounded-xl border-2 px-3 py-2 text-sm font-semibold ${isNew ? 'border-[var(--strong)] bg-[var(--soft)] text-[var(--strong)]' : old ? 'border-edge bg-surface' : 'border-dashed border-line text-muted'}`}>{label}<span className="block text-xs font-normal">{isNew ? 'new in this version' : old ? 'already there' : 'comes later'}</span></li> })}</ul></section>
          <section><h2 className="text-xl font-bold">Build steps</h2><ol className="prose-tp mt-2 list-decimal space-y-2 pl-5">{ver.steps.map((x) => <li key={x}><Rich>{x}</Rich></li>)}</ol>
            {samples.length > 0 && <div className="mt-4"><h3 className="font-bold">Files for this version</h3><ul>{samples.map((x) => <li key={x.file}><Sample x={x} /></li>)}</ul></div>}</section>
          <section><h2 className="text-xl font-bold">The key piece of code</h2><Code {...ver.code} /></section>
          <section><h2 className="text-xl font-bold">How to test it</h2><ul className="prose-tp mt-1 list-disc space-y-1.5 pl-5">{ver.test.map((x) => <li key={x}><Rich>{x}</Rich></li>)}</ul></section>
          <p className="prose-tp rounded-xl bg-[var(--soft)] px-5 py-4"><strong>What you learned: </strong><Rich>{ver.learned}</Rich></p>
          <div className="flex flex-wrap justify-between gap-2">{prev ? <Link className="btn" to={`/project/${n - 1}`}><ArrowLeft size={16} aria-hidden />{prev.title}</Link> : <span />}{next && <Link className="btn btn-primary" to={`/project/${n + 1}`}>{next.title}<ArrowRight size={16} aria-hidden /></Link>}</div>
        </div>
        <aside className="space-y-6"><section><h2 className="mb-2 font-bold">Concepts you need</h2><div className="flex flex-wrap gap-1.5">{ver.concepts.map((c) => <TopicLink key={c} topic={topicById(c)!} />)}</div></section><section><h2 className="mb-1 font-bold">Technologies</h2><ul className="list-disc pl-5 text-[0.95rem]">{ver.tech.map((t) => <li key={t}>{t}</li>)}</ul></section></aside>
      </div>
    </div>
  )
}
