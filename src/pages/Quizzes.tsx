import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ALL_SUBJECT_IDS, subjectById, subjects, useLessons } from '../lib/content'
import { useSession } from '../lib/session'
import NotFound from '../components/NotFound'
import Quiz, { shuffle, type QuizItem } from '../components/Quiz'
import { Loading, PageHeader, usePageTitle } from '../components/ui'

function Run({ id }: { id: string }) {
  const { data, error } = useLessons(id === 'mixed' ? ALL_SUBJECT_IDS : [id])
  const go = useNavigate()
  const [n, setN] = useState(0)
  if (!data) return <Loading error={error} />
  const pool: QuizItem[] = [...data.values()].flatMap((l) => l.quiz.map((question) => ({ topic: l.id, question })))
  return <Pick key={n} pool={pool} id={id} onNew={() => setN(n + 1)} onExit={() => go('/quizzes')} />
}
function Pick({ pool, id, onNew, onExit }: { pool: QuizItem[]; id: string; onNew: () => void; onExit: () => void }) {
  const [items] = useState(() => shuffle(pool).slice(0, 10))
  return <div className="card p-6"><Quiz items={items} id={`subject:${id}`} showTopic onNew={onNew} onExit={onExit} /></div>
}

export default function Quizzes() {
  const { id } = useParams()
  const s = useSession()
  const x = subjectById(id)
  usePageTitle(x ? `${x.short} quiz` : 'Quizzes')
  if (id && !x && id !== 'mixed') return <NotFound />
  if (id) return <><p className="mb-2 text-sm"><Link className="link" to="/quizzes">Quizzes</Link></p><PageHeader title={x ? `${x.short} quiz` : 'Mixed quiz'} lead="Ten random questions with an explanation after each answer." /><Run key={id} id={id} /></>
  const mistakes = Object.keys(s.mistakes).length
  const Row = ({ id: q, title, cls }: { id: string; title: string; cls: string }) => { const r = s.quiz[`subject:${q}`]; return (
    <li className={`${cls} flex flex-wrap items-center gap-3 py-4`}><span className="size-4 rounded-md bg-[var(--mid)]" aria-hidden /><div className="min-w-0 flex-1 basis-52"><h2 className="font-bold">{title}</h2><p className="text-sm text-muted">{r ? `This session: ${r.score} of ${r.total}${r.tries > 1 ? `, ${r.tries} attempts` : ''}` : 'Ten random questions'}</p></div><Link className="btn" to={`/quizzes/${q}`} aria-label={`Start quiz: ${title}`}>Start quiz</Link></li>) }
  return (
    <>
      <PageHeader title="Quizzes" lead="Ten random questions at a time, with an explanation after each answer. Scores are kept only until you close this tab.">{mistakes > 0 && <Link className="btn btn-primary" to="/revision/mistakes">Repeat {mistakes} {mistakes === 1 ? 'mistake' : 'mistakes'}</Link>}</PageHeader>
      <ul className="card divide-y divide-line px-5">{subjects.map((y) => <Row key={y.id} id={y.id} title={y.title} cls={`s-${y.id}`} />)}<Row id="mixed" title="Mixed quiz from all subjects" cls="s-none" /></ul>
      <p className="mt-4 text-muted">Each lesson also has its own short knowledge check. For other kinds of practice, open the <Link className="link" to="/labs/scenarios">scenarios</Link>.</p>
    </>
  )
}
