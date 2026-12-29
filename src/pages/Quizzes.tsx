import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ALL_SUBJECT_IDS, LEVELS, resultId, subjectById, useLessons, type Level } from '../lib/content'
import { useSession } from '../lib/session'
import NotFound from '../components/NotFound'
import Quiz, { LevelSwitch, shuffle, type QuizItem } from '../components/Quiz'
import { Back, Loading, PageHeader, usePageTitle } from '../components/ui'

function Run({ id, level }: { id: string; level: Level }) {
  const { data, error } = useLessons(id === 'mixed' ? ALL_SUBJECT_IDS : [id])
  const go = useNavigate()
  const [n, setN] = useState(0)
  if (!data) return <Loading error={error} />
  const pool: QuizItem[] = [...data.values()].flatMap((l) => level.of(l).map((question) => ({ topic: l.id, question })))
  return <Pick key={n} pool={pool} id={resultId(`subject:${id}`, level)} onNew={() => setN(n + 1)} onExit={() => go(id === 'mixed' ? '/subjects' : `/subjects/${id}#practise`)} />
}
function Pick({ pool, id, onNew, onExit }: { pool: QuizItem[]; id: string; onNew: () => void; onExit: () => void }) {
  const [items] = useState(() => shuffle(pool).slice(0, 10))
  return <div className="card p-6"><Quiz items={items} id={id} showTopic onNew={onNew} onExit={onExit} /></div>
}

export default function Quizzes() {
  const { id } = useParams()
  const s = useSession()
  // The level is part of the address, for example /quizzes/rag?level=real.
  const [params, setParams] = useSearchParams(), level = LEVELS.find((l) => l.id === params.get('level')) ?? LEVELS[0]
  const Levels = <LevelSwitch level={level} onChange={(l) => setParams({ level: l.id }, { replace: true })} />
  const x = subjectById(id), last = s.quiz[resultId(`subject:${id}`, level)]
  const mixed = id === 'mixed', mistakes = Object.keys(s.mistakes).length
  usePageTitle(x ? `${x.short} quiz` : 'Mixed quiz')
  if (!x && !mixed) return <NotFound />
  return (
    <>
      <Back to={x?.id} at="practise" />
      <PageHeader title={x ? `${x.short} quiz` : 'Mixed quiz'} lead="Ten random questions with an explanation after each answer.">{mistakes > 0 && <Link className="btn" to="/revision/mistakes">Repeat {mistakes} {mistakes === 1 ? 'mistake' : 'mistakes'}</Link>}</PageHeader>
      {Levels}
      {last && <p className="mb-3 text-muted">This session: {last.score} of {last.total}</p>}
      <Run key={id! + level.id} id={id!} level={level} />
      {x && <p className="mt-4 text-muted">When you know several subjects, try the <Link className="link" to="/quizzes/mixed">mixed quiz</Link>.</p>}
    </>
  )
}
