import { ArrowDown, ArrowRight } from 'lucide-react'
import type { Change, ChangeState } from '../lib/content'
import { Rich } from './ui'

/** Shows the state before and after one action. What is new, changed or removed is worked out by comparing the two states. */
export default function BeforeAfter({ change }: { change: Omit<Change, 'why'> & { why?: string } }) {
  const { before, after, action, why } = change
  return (
    <div className="ba-wrap">
      <div className="ba">
        <section><h4 className="mb-2 font-bold">Before</h4><State me={before} other={after} side="before" /></section>
        <p className="ba-arrow text-edge-strong" aria-hidden><ArrowRight size={22} /><ArrowDown size={22} /></p>
        <section><h4 className="mb-2 font-bold">After: <span className="font-semibold"><Rich>{action}</Rich></span></h4><State me={after} other={before} side="after" /></section>
      </div>
      {why && <p className="prose-tp mt-4"><strong>Why: </strong><Rich>{why}</Rich></p>}
    </div>
  )
}

type Side = 'before' | 'after'
type Mark = 'new' | 'removed' | 'changed' | ''
const only = (side: Side): Mark => (side === 'after' ? 'new' : 'removed')
const Tag = ({ mark }: { mark: Mark }) => (mark ? <span className={`ba-tag ba-${mark}`}>{mark}</span> : null)

function State({ me, other, side }: { me: ChangeState; other: ChangeState; side: Side }) {
  if (me.tables) return <div className="space-y-4">{me.tables.map((t) => <Table key={t.name} t={t} old={other.tables!.find((x) => x.name === t.name)} side={side} />)}</div>
  if (me.code !== undefined) return <Lines me={me.code} other={other.code!} side={side} />
  if (me.commits) return <Commits me={me} other={other} side={side} />
  return <Boxes me={me} other={other} side={side} />
}

type Tbl = NonNullable<ChangeState['tables']>[number]
function Table({ t, old, side }: { t: Tbl; old?: Tbl; side: Side }) {
  const key = (r: string[]) => r.join('\u0000')
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-surface" role="region" aria-label={`${side}: ${t.name}`} tabIndex={0}>
      <table className="ba-table">
        <caption><Rich>{t.name}</Rich>{!old && <Tag mark={only(side)} />}</caption>
        <thead><tr>{t.head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{t.rows.map((r, i) => {
          const same = !old || old.rows.some((x) => key(x) === key(r))
          const twin = same ? undefined : old!.rows.find((x) => x[0] === r[0] && t.rows.filter((y) => y[0] === r[0]).length === 1)
          const mark: Mark = same ? '' : twin ? 'changed' : only(side)
          return <tr key={i} className={mark && `ba-row-${mark}`}>{r.map((c, k) => <td key={k} className={`${twin && twin[k] !== c ? 'font-bold' : ''} ${c.length <= 12 ? 'whitespace-nowrap' : ''}`}><Rich>{c}</Rich>{k === 0 && <Tag mark={mark} />}</td>)}</tr>
        })}</tbody>
      </table>
    </div>
  )
}

/** The lines both texts have in common (longest common subsequence). */
function shared(a: string[], b: string[]) {
  const len = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) len[i][j] = a[i] === b[j] ? len[i + 1][j + 1] + 1 : Math.max(len[i + 1][j], len[i][j + 1])
  const keep = new Set<number>()
  for (let i = 0, j = 0; i < a.length && j < b.length;) { if (a[i] === b[j]) { if (a[i].trim()) keep.add(i); i++; j++ } else if (len[i + 1][j] >= len[i][j + 1]) i++; else j++ }
  return keep
}
function Lines({ me, other, side }: { me: string; other: string; side: Side }) {
  const a = me.trimEnd().split('\n'), keep = shared(a, other.trimEnd().split('\n')), mark = only(side)
  return <pre className="code-block ba-code"><code>{a.map((l, i) => {
    const on = keep.size > 0 && !keep.has(i) && !!l.trim()
    return <span key={i} className={on ? `ba-line-${mark}` : undefined}><span aria-hidden className="ba-sign">{on ? (mark === 'new' ? '+' : '−') : ' '}</span><span>{on && <span className="sr-only">{mark}: </span>}{l || ' '}</span></span>
  })}</code></pre>
}

const W = 340
const color = (m: Mark) => (m === 'new' ? 'var(--color-good)' : m === 'removed' ? 'var(--color-bad)' : m === 'changed' ? 'var(--color-changed)' : 'var(--color-edge-strong)')
const MarkText = ({ x, y, mark, anchor = 'middle' }: { x: number; y: number; mark: Mark; anchor?: 'middle' | 'end' | 'start' }) => (mark ? <text x={x} y={y} textAnchor={anchor} fontSize="12" fontWeight="700" fill={color(mark)}>{mark}</text> : null)
const Svg = ({ h, label, children }: { h: number; label: string; children: React.ReactNode }) => <svg viewBox={`0 0 ${W} ${h}`} role="img" aria-label={label} className="ba-svg">{children}</svg>

/** A commit graph. Time runs downwards. Branch names stand on the outside, so that they never cover a line. */
function Commits({ me, other, side }: { me: ChangeState; other: ChangeState; side: Side }) {
  const list = me.commits!, old = new Set(other.commits!.map((c) => c[0])), refs = Object.entries(me.refs ?? {})
  const at = new Map(list.map(([id, lane], i) => [id, { x: 100 + lane * 110, y: 32 + i * 62 }]))
  const label = `${side}: ` + list.map(([id, , ...parents]) => `commit ${id}${parents.length ? ` after ${parents.join(' and ')}` : ''}${old.has(id) ? '' : ` (${only(side)})`}`).join(', ') + '. ' + refs.map(([n, c]) => `${n} points to ${c}${n === me.head ? ' and is checked out' : ''}`).join(', ')
  return (
    <Svg h={Math.max(list.length, other.commits!.length) * 62 + 8} label={label}>
      {list.flatMap(([id, , ...parents]) => parents.map((p) => { const a = at.get(p)!, b = at.get(id)!, mid = (a.y + b.y) / 2; return <path key={p + id} d={`M${a.x},${a.y} C${a.x},${mid} ${b.x},${mid} ${b.x},${b.y}`} fill="none" stroke={old.has(id) ? 'var(--color-edge-strong)' : color(only(side))} strokeWidth="2.5" /> }))}
      {list.map(([id, lane]) => {
        const { x, y } = at.get(id)!, mark = old.has(id) ? '' : only(side)
        return <g key={id}><circle cx={x} cy={y} r="19" fill="var(--soft)" stroke={mark ? color(mark) : 'var(--strong)'} strokeWidth={mark ? 3 : 2} /><text x={x} y={y + 5} textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--strong)">{id}</text><MarkText x={x + (lane ? -25 : 25)} y={y + 4} mark={mark} anchor={lane ? 'end' : 'start'} /></g>
      })}
      {refs.map(([name, c]) => {
        const p = at.get(c)!, i = refs.filter(([, d]) => d === c).findIndex(([n]) => n === name), text = name === me.head ? `${name} ●` : name, w = text.length * 7.6 + 16, moved = other.refs?.[name] !== c
        const x = p.x > W / 2 ? p.x + 27 : p.x - 27 - w, y = p.y - 13 + i * 30
        return <g key={name}><rect x={x} y={y} width={w} height="26" rx="8" fill={moved && side === 'after' ? 'var(--color-brand)' : 'var(--color-surface)'} stroke="var(--color-accent)" strokeWidth="1.5" /><text x={x + w / 2} y={y + 17.5} textAnchor="middle" fontSize="13" fontWeight="600" fill={moved && side === 'after' ? '#fff' : 'var(--color-ink)'}>{text}</text></g>
      })}
    </Svg>
  )
}

/** Splits a box label into at most two lines. */
function twoLines(s: string) {
  if (s.length <= 15) return [s]
  const w = s.split(' '); let i = 1
  while (i < w.length - 1 && w.slice(0, i + 1).join(' ').length <= 15) i++
  return [w.slice(0, i).join(' '), w.slice(i).join(' ')].filter(Boolean)
}
const BW = 126, BH = 46
/** Boxes on a grid of two columns, with links between them. */
function Boxes({ me, other, side }: { me: ChangeState; other: ChangeState; side: Side }) {
  const boxes = me.boxes!, links = me.links ?? []
  const old = new Map(other.boxes!.map((b) => [b[0], b[1]])), had = new Map((other.links ?? []).map((l) => [`${l[0]}>${l[1]}`, l[2]]))
  const at = new Map(boxes.map(([id, , col, row]) => [id, { x: 85 + col * 170, y: 40 + row * 92 }]))
  const mark = (id: string, label: string): Mark => (!old.has(id) ? only(side) : old.get(id) !== label ? 'changed' : '')
  const name = (id: string) => boxes.find((b) => b[0] === id)![1]
  const rows = Math.max(...[...boxes, ...other.boxes!].map((b) => b[3])) + 1
  const label = `${side}: ` + [...boxes.map(([id, l]) => `${l}${mark(id, l) ? ` (${mark(id, l)})` : ''}`), ...links.map(([a, b, l]) => `${name(a)} to ${name(b)}${l ? `, ${l}` : ''}`)].join('; ')
  const arrow = `ba-${side}-${boxes.map((b) => b[0]).join('')}`
  return (
    <Svg h={rows * 92 - 6} label={label}>
      <defs>{(['', only(side)] as Mark[]).map((m) => <marker key={m} id={`${arrow}-${m}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill={color(m)} /></marker>)}</defs>
      {links.map(([a, b, l]) => {
        const p = at.get(a)!, q = at.get(b)!, m: Mark = had.has(`${a}>${b}`) ? '' : only(side), flat = p.y === q.y, s = flat ? Math.sign(q.x - p.x) : Math.sign(q.y - p.y)
        const from = flat ? [p.x + s * BW / 2, p.y] : [p.x, p.y + s * BH / 2], to = flat ? [q.x - s * BW / 2, q.y] : [q.x, q.y - s * BH / 2]
        return <g key={`${a}>${b}`}><line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={color(m)} strokeWidth="2" markerEnd={`url(#${arrow}-${m})`} />{l && <text x={(from[0] + to[0]) / 2} y={(from[1] + to[1]) / 2 + (flat ? -8 : 4)} textAnchor="middle" fontSize="12.5" fontWeight="600" fill="var(--color-ink)" stroke="var(--color-surface)" strokeWidth="5" paintOrder="stroke">{l}</text>}</g>
      })}
      {boxes.map(([id, l]) => {
        const { x, y } = at.get(id)!, m = mark(id, l), t = twoLines(l)
        return <g key={id}><rect x={x - BW / 2} y={y - BH / 2} width={BW} height={BH} rx="11" fill="var(--soft)" stroke={m ? color(m) : 'var(--mid)'} strokeWidth={m ? 2.5 : 1.5} />{t.map((s, i) => <text key={i} x={x} y={y + 5 + (i - (t.length - 1) / 2) * 16} textAnchor="middle" fontSize="13.5" fontWeight="600" fill="var(--strong)">{s}</text>)}<MarkText x={x + BW / 2 - 4} y={y - BH / 2 - 5} mark={m} anchor="end" /></g>
      })}
    </Svg>
  )
}
