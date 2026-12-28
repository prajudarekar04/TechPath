import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { BaseEdge, Handle, MarkerType, Position, ReactFlow, ReactFlowProvider, useReactFlow, type Edge, type EdgeProps, type Node, type NodeProps } from '@xyflow/react'
import '@xyflow/react/dist/base.css'
import { ArrowRight, Eye, EyeOff, Maximize, Minimize2, Minus, Plus, Star } from 'lucide-react'
import { topicById, topicHref } from '../lib/content'
import { useWidth } from '../components/FlowDiagram'
import NotFound from '../components/NotFound'
import { BookmarkButton, PageHeader, TopicLink, usePageTitle } from '../components/ui'
import { branchHue, connections, maps, type MindMap } from '../lib/maps'

type D = { label: string; cls: string; side: 1 | -1; star?: boolean; open?: boolean; title: string; onPick: () => void; onFold?: () => void; center?: boolean }
function MNode({ data: d }: NodeProps<Node<D>>) {
  const a = d.side === 1 ? Position.Left : Position.Right, b = d.side === 1 ? Position.Right : Position.Left
  return (
    <>
      {d.center ? <><Handle id="l" type="source" position={Position.Left} /><Handle id="r" type="source" position={Position.Right} /></> : <><Handle id="in" type="target" position={a} /><Handle id="out" type="source" position={b} /><Handle id="pin" type="target" position={b} /><Handle id="pout" type="source" position={a} /></>}
      <div className={`node nopan !p-0 ${d.cls}`}>
        <button type="button" title={d.title} className="flex h-full min-w-0 flex-1 items-center justify-center gap-1 px-2" onClick={d.onPick}>{d.star && <Star size={12} fill="currentColor" className="shrink-0" aria-label="Important" />}<span>{d.label}</span></button>
        {d.onFold && <button type="button" aria-expanded={d.open} aria-label={`${d.open ? 'Fold' : 'Unfold'} ${d.label}`} className="grid h-full w-8 shrink-0 place-items-center border-l border-[var(--mid)]" onClick={d.onFold}>{d.open ? <Minus size={14} aria-hidden /> : <Plus size={14} aria-hidden />}</button>}
      </div>
    </>
  )
}
/** Prerequisite arrow: arcs outside the column on one side, or crosses the middle to the other side. */
function PrereqEdge({ sourceX: x, sourceY: y, targetX: u, targetY: v, sourcePosition, markerEnd, data }: EdgeProps) {
  const out = (sourcePosition === Position.Right ? 1 : -1) * (24 + Math.min(70, Math.abs(v - y) * 0.16))
  const d = data?.cross ? `M${x},${y} C${(x + u) / 2},${y} ${(x + u) / 2},${v} ${u},${v}` : `M${x},${y} C${x + out},${y} ${u + out},${v} ${u},${v}`
  return <BaseEdge path={d} markerEnd={markerEnd} style={{ stroke: '#2b3252', strokeWidth: 1.4, strokeDasharray: '5 4', opacity: data?.cross ? 0.45 : 0.9 }} />
}
const edgeTypes = { prereq: PrereqEdge }
const nodeTypes = { m: MNode }
const PAD = { top: '14px', left: '14px', right: '14px', bottom: '64px' } as const
const LW = 178, LH = 40, GAP = 10, BW = 172

function build(m: MindMap, folded: Set<string>, prereq: boolean, go: (h: string) => void, fold: (b: string) => void) {
  const nodes: Node<D>[] = [], edges: Edge[] = []
  const half = Math.ceil(m.branches.length / 2)
  const place = (from: number, to: number, side: 1 | -1) => {
    const size = (i: number) => (folded.has(m.branches[i].label) ? 1 : Math.max(1, m.branches[i].children?.length ?? 0))
    const idx = Array.from({ length: to - from }, (_, k) => from + k)
    const total = idx.reduce((a, i) => a + size(i) * (LH + GAP) + 16, -16)
    let y = -total / 2
    for (const i of idx) {
      const b = m.branches[i], n = size(i), h = n * (LH + GAP) - GAP, hue = `s-${branchHue(b, i)}`, id = `b${i}`, open = !folded.has(b.label)
      nodes.push({ id, type: 'm', width: BW, height: 44, position: { x: side === 1 ? 190 : -190 - BW, y: y + h / 2 - 22 }, data: { label: b.label, side, open, cls: `${hue} !bg-[var(--strong)] !text-white !border-[var(--strong)]`, title: b.topic ? `Open ${topicById(b.topic)!.title}` : `Fold or unfold ${b.label}`, onPick: () => (b.topic ? go(topicHref(b.topic)) : fold(b.label)), onFold: b.children?.length ? () => fold(b.label) : undefined } })
      edges.push({ id: `c${i}`, source: 'center', sourceHandle: side === 1 ? 'r' : 'l', target: id, targetHandle: 'in', className: hue, style: { stroke: 'var(--mid)', strokeWidth: 3 } })
      if (open) b.children?.forEach((c, k) => {
        const cid = `t-${c.topic}`
        nodes.push({ id: cid, type: 'm', width: LW, height: LH, position: { x: side === 1 ? 420 : -420 - LW, y: y + k * (LH + GAP) }, data: { label: c.label, side, star: c.key, cls: `${hue} ${c.key ? '!border-[var(--strong)] !border-2' : ''}`, title: `Open ${topicById(c.topic)!.title}`, onPick: () => go(topicHref(c.topic!)) } })
        edges.push({ id: `${id}-${cid}`, source: id, sourceHandle: 'out', target: cid, targetHandle: 'in', className: hue, style: { stroke: 'var(--mid)', strokeWidth: 1.8 } })
      })
      y += n * (LH + GAP) + 16
    }
  }
  nodes.push({ id: 'center', type: 'm', width: 190, height: 74, position: { x: -95, y: -37 }, data: { label: m.center, side: 1, center: true, cls: '!bg-brand !text-white !border-brand !text-lg !rounded-2xl', title: 'Open the subject', onPick: () => go(m.subject ? `/subjects/${m.subject}` : '/project') } })
  place(0, half, 1); place(half, m.branches.length, -1)
  if (prereq) {
    const on = new Map(nodes.filter((n) => n.id.startsWith('t-')).map((n) => [n.id, n]))
    on.forEach((n, id) => topicById(id.slice(2))!.pre.forEach((p) => {
      const src = on.get(`t-${p}`)
      const cross = !!src && src.data.side !== n.data.side
      if (src) edges.push({ id: `p-${p}-${id}`, source: src.id, sourceHandle: cross ? 'pout' : 'out', target: id, targetHandle: cross ? 'in' : 'pin', type: 'prereq', data: { cross }, zIndex: cross ? 0 : 2, markerEnd: { type: MarkerType.ArrowClosed, color: '#2b3252' } })
    }))
  }
  return { nodes, edges }
}

function Camera({ sig, wide }: { sig: string; wide: boolean }) {
  const pad = wide ? { ...PAD, left: '70px', right: '70px' } as const : PAD
  const flow = useReactFlow()
  useEffect(() => { const t = setTimeout(() => flow.fitView({ padding: pad, maxZoom: 1.1 }), 40); return () => clearTimeout(t) }, [sig, wide, flow]) // eslint-disable-line
  return (
    <div className="absolute bottom-3 left-3 z-10 flex gap-1 rounded-xl border border-line bg-white p-1">
      <button type="button" className="icon-btn" aria-label="Zoom in" onClick={() => flow.zoomIn()}><Plus size={18} aria-hidden /></button>
      <button type="button" className="icon-btn" aria-label="Zoom out" onClick={() => flow.zoomOut()}><Minus size={18} aria-hidden /></button>
      <button type="button" className="btn" onClick={() => flow.fitView({ padding: pad })}>Fit</button>
    </div>
  )
}

function Compact({ m }: { m: MindMap }) {
  const [hide, setHide] = useState(false)
  const [shown, setShown] = useState<Set<string>>(new Set())
  return (
    <div>
      <button type="button" className="btn mb-4" aria-pressed={hide} onClick={() => { setHide(!hide); setShown(new Set()) }}>{hide ? <Eye size={17} aria-hidden /> : <EyeOff size={17} aria-hidden />}{hide ? 'Show all meanings' : 'Hide meanings and test myself'}</button>
      <div className="gap-6 md:columns-2">
        {m.branches.map((b, i) => (
          <section key={b.label} className={`s-${branchHue(b, i)} mb-6 break-inside-avoid`}>
            <h2 className="rounded-xl bg-[var(--soft)] px-3 py-1.5 font-bold text-[var(--strong)]">{b.topic ? <Link className="hover:underline" to={topicHref(b.topic)}>{b.label}</Link> : b.label}</h2>
            <ul className="mt-2 space-y-2 border-l-2 border-[var(--mid)] pl-4">
              {b.children?.map((c) => { const t = topicById(c.topic)!, vis = !hide || shown.has(t.id); return (
                <li key={t.id}><Link className="font-semibold hover:underline" to={topicHref(t.id)}>{c.label}</Link>{c.key && <Star size={12} fill="currentColor" className="ml-1 inline text-[var(--strong)]" aria-label="Important" />}
                  {vis ? <p className="text-sm text-muted">{t.summary}</p> : <button type="button" className="link block min-h-8 text-sm" onClick={() => setShown(new Set([...shown, t.id]))}>Show meaning</button>}</li>
              ) })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}

function MapView({ m }: { m: MindMap }) {
  usePageTitle(`${m.title} mind map`)
  const go = useNavigate()
  const [mode, setMode] = useState<'map' | 'compact'>(() => (window.innerWidth < 640 ? 'compact' : 'map'))
  const [folded, setFolded] = useState<Set<string>>(new Set())
  const [prereq, setPrereq] = useState(false)
  const [full, setFull] = useState(false)
  const [ref, width] = useWidth()
  const fold = (b: string) => setFolded((f) => { const n = new Set(f); if (n.has(b)) n.delete(b); else n.add(b); return n })
  const { nodes, edges } = useMemo(() => build(m, folded, prereq, go, fold), [m, folded, prereq, go])
  useEffect(() => {
    if (!full) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setFull(false) }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [full])
  const allFolded = folded.size === m.branches.length
  return (
    <>
      <p className="mb-2 text-sm"><Link className="link" to="/mindmaps">Mind Maps</Link></p>
      <PageHeader title={m.title} lead={m.description}><BookmarkButton text item={{ kind: 'map', id: m.id, title: `Mind map: ${m.title}`, href: `/mindmaps/${m.id}` }} /></PageHeader>
      <div className="mb-4 flex flex-wrap gap-2">
        <button type="button" className="btn" aria-pressed={mode === 'map'} onClick={() => setMode('map')}>Map</button>
        <button type="button" className="btn" aria-pressed={mode === 'compact'} onClick={() => setMode('compact')}>Revision list</button>
      </div>
      {mode === 'compact' ? <Compact m={m} /> : (
        <div className={full ? 'fixed inset-0 z-40 flex flex-col bg-canvas p-3' : ''} {...(full ? { role: 'dialog', 'aria-modal': true, 'aria-label': `${m.title}, full screen` } : {})}>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <button type="button" className="btn" onClick={() => setFolded(allFolded ? new Set() : new Set(m.branches.map((b) => b.label)))}>{allFolded ? 'Unfold all' : 'Fold all'}</button>
            <button type="button" className="btn" aria-pressed={prereq} onClick={() => setPrereq(!prereq)}>Show what comes first</button>
            <button type="button" className="btn" onClick={() => { if (!full) setFolded(new Set()); setFull(!full) }}>{full ? <Minimize2 size={16} aria-hidden /> : <Maximize size={16} aria-hidden />}{full ? 'Close full screen' : 'Whole map on one screen'}</button>
            <span className="text-sm text-muted">{prereq ? 'Dashed arrows go from what to learn first to what follows.' : 'A star marks the most important ideas.'}</span>
          </div>
          <div ref={ref} className={`card relative overflow-hidden ${full ? 'min-h-0 flex-1' : 'h-[68vh] min-h-[420px]'}`} data-testid="mindmap">
            {width > 0 && <ReactFlowProvider><ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes} minZoom={0.15} maxZoom={2} zoomOnScroll={full} preventScrolling={full} nodesDraggable={false} nodesConnectable={false} nodesFocusable={false} edgesFocusable={false} elementsSelectable={false}><Camera wide={prereq} sig={`${width}-${full}-${[...folded].join()}`} /></ReactFlow></ReactFlowProvider>}
          </div>
        </div>
      )}
    </>
  )
}

const NAME: Record<string, string> = { 'what-is-rag': 'RAG', mcp: 'Model Context Protocol (MCP)', 'layered-architecture': 'The backend' }
function Connect() {
  usePageTitle('How Concepts Connect')
  const ids = [...new Set(connections.flatMap((c) => [c.from, c.to]))].map((id) => topicById(id)!).sort((a, b) => a.title.localeCompare(b.title))
  const [sel, setSel] = useState('')
  const list = connections.filter((c) => !sel || c.from === sel || c.to === sel)
  return (
    <>
      <p className="mb-2 text-sm"><Link className="link" to="/mindmaps">Mind Maps</Link></p>
      <PageHeader title="How Concepts Connect" lead="Relationships are easier to remember than definitions. Read each line as one sentence." />
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <label htmlFor="concept" className="font-semibold">Show links of</label>
        <select id="concept" className="field max-w-full" value={sel} onChange={(e) => setSel(e.target.value)}><option value="">every concept</option>{ids.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}</select>
        {sel && <button type="button" className="btn" onClick={() => setSel('')}>Show all</button>}
      </div>
      <ul className="card divide-y divide-line px-5" data-testid="connections">
        {list.map((c) => { const a = topicById(c.from)!, b = topicById(c.to)!; const other = sel === c.from ? b : a; return (
          <li key={c.from + c.verb + c.to} className="grid gap-x-6 gap-y-1.5 py-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center">
            <div className="flex flex-wrap items-center gap-2"><TopicLink topic={a} label={NAME[a.id]} /><span className="inline-flex items-center gap-1.5 text-sm font-semibold">{c.verb}<ArrowRight size={14} aria-hidden /></span><TopicLink topic={b} label={NAME[b.id]} /></div>
            <p className="text-[0.95rem] text-muted">{c.why}{sel && <> <button type="button" className="link" onClick={() => setSel(other.id)}>Follow {other.title}</button></>}</p>
          </li>
        ) })}
      </ul>
    </>
  )
}

export default function MindMapPage() {
  const { id } = useParams()
  if (id === 'connect') return <Connect />
  const m = maps.find((x) => x.id === id)
  return m ? <MapView key={m.id} m={m} /> : <NotFound />
}
