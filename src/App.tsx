import { Component, lazy, Suspense, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { Loading } from './components/ui'
import NotFound from './components/NotFound'
import Home from './pages/Home'
import { AREAS, SHOW_PROJECTS } from './lib/nav'

const AreaPage = lazy(() => import('./pages/AreaPage'))
const Paths = lazy(() => import('./pages/Paths'))
const ReferenceList = lazy(() => import('./pages/ReferenceList'))
const TermIndex = lazy(() => import('./pages/TermIndex'))
const ReferencePage = lazy(() => import('./pages/ReferencePage'))
const ProblemFinder = lazy(() => import('./pages/ProblemFinder'))
const CaseStudies = lazy(() => import('./pages/CaseStudies'))
const Subjects = lazy(() => import('./pages/Subjects'))
const SubjectPage = lazy(() => import('./pages/SubjectPage'))
const TopicPage = lazy(() => import('./pages/TopicPage'))
const Architecture = lazy(() => import('./pages/Architecture'))
const MindMaps = lazy(() => import('./pages/MindMaps'))
const MindMapPage = lazy(() => import('./pages/MindMapPage'))
const Labs = lazy(() => import('./pages/Labs'))
const Debug = lazy(() => import('./pages/Debug'))
const Project = lazy(() => import('./pages/Project'))
const Quizzes = lazy(() => import('./pages/Quizzes'))
const Revision = lazy(() => import('./pages/Revision'))

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? <div className="p-8"><Loading error /></div> : this.props.children }
}
const page = (el: ReactNode) => <Boundary><Suspense fallback={<Loading />}>{el}</Suspense></Boundary>

/** Addresses of earlier versions still lead to a useful page. */
const MOVED: Record<string, string> = {
  ...(SHOW_PROJECTS ? {} : { projects: '/practice' }), debug: '/debug/ticket-hours',
  roadmap: '/paths', index: '/terms', progress: '/subjects', revision: '/revision/flip', 'revision/due': '/revision/flip', 'revision/notes': '/revision/cards', 'revision/bookmarks': '/revision/cards', 'mindmaps/ai-plm': '/mindmaps/ai-application', 'topics/function-calling': '/topics/tool-calling',
}

// Every address also exists as a file on GitHub Pages, see scripts/pages.mjs.
export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="paths" element={page(<Paths />)} />
          <Route path="reference" element={page(<ReferenceList />)} />
          <Route path="reference/:id" element={page(<ReferencePage />)} />
          {AREAS.filter((a) => !['learn', 'reference'].includes(a.id)).map(({ id }) => <Route key={id} path={id} element={page(<AreaPage key={id} id={id} />)} />)}
          <Route path="terms" element={page(<TermIndex />)} />
          <Route path="fix" element={page(<ProblemFinder />)} />
          <Route path="fix/:id" element={page(<ProblemFinder />)} />
          <Route path="debug/:id" element={page(<Debug />)} />
          <Route path="case-studies" element={page(<CaseStudies />)} />
          <Route path="case-studies/:id" element={page(<CaseStudies />)} />
          <Route path="subjects" element={page(<Subjects />)} />
          <Route path="subjects/:id" element={page(<SubjectPage />)} />
          <Route path="topics/:id" element={page(<TopicPage />)} />
          <Route path="architecture" element={page(<Architecture />)} />
          <Route path="mindmaps" element={page(<MindMaps />)} />
          <Route path="mindmaps/:id" element={page(<MindMapPage />)} />
          <Route path="labs" element={<Navigate to="/practice" replace />} />
          <Route path="labs/:tab" element={page(<Labs />)} />
          <Route path="labs/:tab/:item" element={page(<Labs />)} />
          <Route path="project" element={page(<Project />)} />
          <Route path="project/:v" element={page(<Project />)} />
          <Route path="quizzes" element={page(<Quizzes />)} />
          <Route path="quizzes/:id" element={page(<Quizzes />)} />
          {Object.entries(MOVED).map(([from, to]) => <Route key={from} path={from} element={<Navigate to={to} replace />} />)}
          <Route path="revision/:tab" element={page(<Revision />)} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
