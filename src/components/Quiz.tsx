import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, RotateCcw, X } from 'lucide-react'
import { LEVELS, topicById, topicHref, type Level, type Question } from '../lib/content'
import { recordAnswer, recordQuiz } from '../lib/session'
import { Rich } from './ui'

export interface QuizItem { topic: string; question: Question }
export function shuffle<T>(list: T[]) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

/** Buttons to choose between Basics and Real-world questions. */
export const LevelSwitch = ({ level, onChange }: { level: Level; onChange: (l: Level) => void }) => (
  <div role="group" aria-label="Level" className="mb-5">
    <div className="flex flex-wrap gap-1.5">{LEVELS.map((x) => <button key={x.id} type="button" className="btn" aria-pressed={x === level} onClick={() => onChange(x)}>{x.label}</button>)}</div>
    <p className="mt-2 text-[0.95rem] text-muted">{level.text}</p>
  </div>
)

/** One question at a time, instant feedback, score at the end. `id` names the result kept for this session. */
export default function Quiz({ items, id, showTopic, onExit, onNew }: { items: QuizItem[]; id?: string; showTopic?: boolean; onExit?: () => void; onNew?: () => void }) {
  const [round, setRound] = useState(0)
  const [index, setIndex] = useState(0)
  const [chosen, choose] = useState<number | null>(null)
  const [answers, setAnswers] = useState<boolean[]>([])
  const heading = useRef<HTMLHeadingElement>(null)
  // The question list is fixed when the quiz starts, even if stored mistakes change meanwhile.
  const [list] = useState(items)
  const orders = useMemo(() => list.map((i) => shuffle(i.question.options.map((_, n) => n))), [list, round])
  const focus = () => requestAnimationFrame(() => heading.current?.focus())
  const done = index >= list.length

  if (done) {
    const score = answers.filter(Boolean).length
    const wrong = list.filter((_, i) => !answers[i])
    const weak = [...new Set(wrong.map((w) => w.topic))].map(topicById)
    return (
      <div>
        <h3 ref={heading} tabIndex={-1} className="text-2xl font-bold outline-none" data-testid="quiz-score">You scored {score} out of {list.length}</h3>
        <p className="mt-1 text-muted">{score === list.length ? 'Every answer was right.' : `${wrong.length} to look at again. Repeat them under Practice, Mistakes. The list is kept until you close this tab.`}</p>
        {showTopic && weak.length > 0 && <ul className="mt-3 space-y-1">{weak.map((t) => t && <li key={t.id}><Link className="link" to={topicHref(t.id)}>Revise {t.title}</Link></li>)}</ul>}
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary" onClick={() => { setRound(round + 1); setIndex(0); setAnswers([]); choose(null); focus() }}><RotateCcw size={16} aria-hidden />Try the same questions again</button>
          {onNew && <button type="button" className="btn" onClick={onNew}>New questions</button>}
          {onExit && <button type="button" className="btn" onClick={onExit}>Close quiz</button>}
        </div>
      </div>
    )
  }

  const { question: q, topic } = list[index]
  const answered = chosen !== null
  const answer = (o: number) => {
    if (answered) return
    choose(o)
    setAnswers([...answers, o === q.answer])
    recordAnswer(topic, q.q, o === q.answer)
  }
  const next = () => {
    if (index === list.length - 1 && id) recordQuiz(id, answers.filter(Boolean).length, list.length)
    setIndex(index + 1); choose(null); focus()
  }
  return (
    <div data-testid="quiz">
      <p className="mb-2 text-sm text-muted">Question {index + 1} of {list.length}{showTopic && <>, from <Link className="link" to={topicHref(topic)}>{topicById(topic)?.title}</Link></>}</p>
      <h3 ref={heading} tabIndex={-1} className="prose-tp text-lg font-semibold outline-none"><Rich>{q.q}</Rich></h3>
      <div className="mt-4 grid gap-2">
        {orders[index].map((o) => {
          const right = answered && o === q.answer, bad = answered && o === chosen && o !== q.answer
          return (
            <button key={o} type="button" aria-disabled={answered} data-correct={o === q.answer || undefined} onClick={() => answer(o)}
              className={`flex min-h-12 items-center gap-3 rounded-xl border-2 px-4 py-2.5 text-left ${right ? 'border-good bg-good-soft' : bad ? 'border-bad bg-bad-soft' : answered ? 'border-line opacity-70' : 'border-line bg-surface hover:border-edge-strong'}`}>
              <span className="min-w-0 flex-1"><Rich>{q.options[o]}</Rich></span>
              {right && <Check size={20} className="shrink-0 text-good" aria-label="Correct answer" />}{bad && <X size={20} className="shrink-0 text-bad" aria-label="Your answer" />}
            </button>
          )
        })}
      </div>
      <div aria-live="polite" className="mt-4 min-h-6">
        {answered && <p className="prose-tp"><strong>{chosen === q.answer ? 'Correct. ' : 'Not quite. '}</strong><Rich>{q.why}</Rich></p>}
      </div>
      {answered && <button type="button" className="btn btn-primary mt-3" onClick={next}>{index === list.length - 1 ? 'See my score' : 'Next question'}</button>}
    </div>
  )
}
