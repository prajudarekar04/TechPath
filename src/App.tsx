import { Component, lazy, Suspense, type ReactNode } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { Loading } from './components/ui'
import NotFound from './components/NotFound'
import Dashboard from './pages/Dashboard'

const Roadmap = lazy(() => import('./pages/Roadmap'))
const Subjects = lazy(() => import('./pages/Subjects'))
const SubjectPage = lazy(() => import('./pages/SubjectPage'))
const TopicPage = lazy(() => import('./pages/TopicPage'))
const Architecture = lazy(() => import('./pages/Architecture'))
const MindMaps = lazy(() => import('./pages/MindMaps'))
const MindMapPage = lazy(() => import('./pages/MindMapPage'))
const Labs = lazy(() => import('./pages/Labs'))
const Project = lazy(() => import('./pages/Project'))
const Quizzes = lazy(() => import('./pages/Quizzes'))
const Revision = lazy(() => import('./pages/Revision'))
const ProgressPage = lazy(() => import('./pages/ProgressPage'))

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? <div className="p-8"><Loading error /></div> : this.props.children }
}
const page = (el: ReactNode) => <Boundary><Suspense fallback={<Loading />}>{el}</Suspense></Boundary>

// HashRouter keeps every deep link and refresh working on GitHub Pages without server rules.
export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="roadmap" element={page(<Roadmap />)} />
          <Route path="subjects" element={page(<Subjects />)} />
          <Route path="subjects/:id" element={page(<SubjectPage />)} />
          <Route path="topics/:id" element={page(<TopicPage />)} />
          <Route path="architecture" element={page(<Architecture />)} />
          <Route path="mindmaps" element={page(<MindMaps />)} />
          <Route path="mindmaps/:id" element={page(<MindMapPage />)} />
          <Route path="labs" element={<Navigate to="/labs/walkthroughs" replace />} />
          <Route path="labs/:tab" element={page(<Labs />)} />
          <Route path="labs/:tab/:item" element={page(<Labs />)} />
          <Route path="project" element={page(<Project />)} />
          <Route path="project/:v" element={page(<Project />)} />
          <Route path="quizzes" element={page(<Quizzes />)} />
          <Route path="quizzes/:id" element={page(<Quizzes />)} />
          <Route path="revision" element={<Navigate to="/revision/due" replace />} />
          <Route path="revision/:tab" element={page(<Revision />)} />
          <Route path="progress" element={page(<ProgressPage />)} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}
