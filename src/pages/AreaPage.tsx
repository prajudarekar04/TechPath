import { Link } from 'react-router-dom'
import { PageHeader, usePageTitle } from '../components/ui'
import { AREAS } from '../lib/nav'

/** Overview of one area. The entries come from src/lib/nav.ts. */
export default function AreaPage({ id }: { id: string }) {
  const area = AREAS.find((a) => a.id === id)!
  usePageTitle(area.label)
  return (
    <>
      <PageHeader title={area.label} lead={area.text} />
      <ul className={`s-${area.hue} grid gap-4 md:grid-cols-2`}>
        {area.links.map(([to, label, text]) => <li key={to}><Link to={to} className="card block h-full p-5 hover:border-[var(--mid)]"><h2 className="text-lg font-bold">{label}</h2><p className="mt-1 text-muted">{text}</p></Link></li>)}
      </ul>
    </>
  )
}
