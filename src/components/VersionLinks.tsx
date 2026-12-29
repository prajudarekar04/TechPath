import { Link } from 'react-router-dom'
import { latest, versionName, versionsHref, type Brief } from '../lib/evolution'

/** Leads from a lesson or reference page to the versions of its technology. */
export default function VersionLinks({ of }: { of: Brief[] }) {
  return of.length ? (
    <section>
      <h2 className="mb-1 font-bold">Versions</h2>
      <ul>{of.map((t) => <li key={t.id}><Link className="link inline-flex min-h-8 items-center" to={versionsHref(t)}>{versionName(t, t.versions.find((v) => !v.step)!)} to {latest(t).name ?? latest(t).id}</Link></li>)}</ul>
    </section>
  ) : null
}
