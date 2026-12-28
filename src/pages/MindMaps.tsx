import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { PageHeader, usePageTitle } from '../components/ui'
import { branchHue, maps } from '../lib/maps'

export default function MindMaps() {
  usePageTitle('Mind Maps')
  return (
    <>
      <PageHeader title="Mind Maps" lead="See how ideas group together. Open a map, fold its branches, and select any topic to read it." />
      <Link to="/mindmaps/connect" className="mb-6 flex items-center gap-4 rounded-[18px] bg-brand p-6 text-white hover:bg-[#3d4670]">
        <span className="flex-1"><span className="block text-xl font-bold">How Concepts Connect</span><span className="mt-1 block text-[#dfe3f2]">Pick a concept and see what it uses, supports or protects, across all subjects.</span></span><ArrowRight aria-hidden />
      </Link>
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {maps.map((m) => (
          <li key={m.id}><Link to={`/mindmaps/${m.id}`} className="card flex h-full flex-col p-5 hover:border-[#b9c0d1]">
            <h2 className="text-lg font-bold">{m.title}</h2><p className="mb-4 mt-1 flex-1 text-[0.95rem] text-muted">{m.description}</p>
            <span className="flex flex-wrap gap-1.5">{m.branches.map((b, i) => <span key={b.label} className={`chip s-${branchHue(b, i)}`}>{b.label}</span>)}</span>
          </Link></li>
        ))}
      </ul>
    </>
  )
}
