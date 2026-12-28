import { Link } from 'react-router-dom'
import { PageHeader, usePageTitle } from './ui'

export default function NotFound() {
  usePageTitle('Page not found')
  return <><PageHeader title="This page does not exist" lead="The link may be old or mistyped." /><Link className="btn btn-primary" to="/subjects">Browse all subjects</Link></>
}
