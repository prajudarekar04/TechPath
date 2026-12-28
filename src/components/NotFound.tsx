import { Link } from 'react-router-dom'
import { PageHeader, usePageTitle } from './ui'

export default function NotFound() {
  usePageTitle('Page not found')
  return <><PageHeader title="This page does not exist" lead="The link may be old or mistyped." /><div className="flex gap-2"><Link className="btn btn-primary" to="/">Go to the homepage</Link><Link className="btn" to="/reference">Quick Reference</Link></div></>
}
