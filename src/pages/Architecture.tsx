import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { MarkerType, ReactFlow, ReactFlowProvider, useReactFlow, type Edge, type Node } from '@xyflow/react'
import '@xyflow/react/dist/base.css'
import { ArrowRight, Maximize, Minus, Plus, RotateCcw } from 'lucide-react'
import raw from '../../content/architecture.yaml'
import { topicById, topicHref } from '../lib/content'
import { BoxNode, useWidth } from '../components/FlowDiagram'
import { BookmarkButton, PageHeader, usePageTitle } from '../components/ui'

type View = 'simple' | 'detailed'
interface ANode { id: string; label: string; layer: string; view: 'simple' | 'detailed' | 'simple-only'; topic: string; x: number; y: number; simple?: [number, number]; does: string; not: string; optional?: boolean }
interface AEdge { from: string; to: string; label: string; view: View | 'both'; guard?: boolean }
interface Scenario { id: string; title: string; question: string; steps: { node: string; text: string }[] }
const arch = raw as { layers: { id: string; label: string }[]; nodes: ANode[]; edges: AEdge[]; scenarios: Scenario[] }
const byId = new Map(arch.nodes.map((n) => [n.id, n]))
const inView = (n: ANode, v: View) => (v === 'detailed' ? n.view !== 'simple-only' : n.view !== 'detailed')
const nodeTypes = { box: BoxNode }

/** Fits the whole diagram on wide screens; on phones it zooms to the active step instead. */
function Camera({ sig, focus, width }: { sig: string; focus?: string; width: number }) {
  const flow = useReactFlow()
  const step = width < 480 ? focus : undefined
  useEffect(() => {
    const t = setTimeout(() => {
      if (step) flow.fitView({ nodes: [{ id: step }], maxZoom: 0.9 })
      else flow.fitView({ padding: '14px', maxZoom: 1.1 })
    }, 30)
    return () => clearTimeout(t)
  }, [sig, step, width, flow])
  return null
}
function Tools() {
  const flow = useReactFlow()
  return (
    <div className="absolute left-3 top-3 z-10 flex gap-1 rounded-xl border border-line bg-white p-1">
      <button type="button" className="icon-btn" aria-label="Zoom in" onClick={() => flow.zoomIn()}><Plus size={18} aria-hidden /></button>
      <button type="button" className="icon-btn" aria-label="Zoom out" onClick={() => flow.zoomOut()}><Minus size={18} aria-hidden /></button>
      <button type="button" className="icon-btn" aria-label="Show whole diagram" onClick={() => flow.fitView({ padding: '14px' })}><Maximize size={18} aria-hidden /></button>
    </div>
  )
}

export default function Architecture() {
  usePageTitle('Architecture Explorer')
  const [view, setView] = useState<View>('simple')
  const [picked, pick] = useState<string>()
  const [scenario, setScenario] = useState('')
  const [step, setStep] = useState(0)
  const [resets, setResets] = useState(0)
  const [ref, width] = useWidth()
  const sc = arch.scenarios.find((s) => s.id === scenario)
  const active = sc ? sc.steps[step].node : picked
  const node = byId.get(active ?? '')
  const visited = new Set(sc?.steps.slice(0, step + 1).map((x) => x.node))
  const phone = width < 480 && view === 'simple'
  const edges = arch.edges.filter((e) => e.view === 'both' || e.view === view)

  const { nodes, flowEdges } = useMemo(() => {
    const near = new Set(edges.filter((e) => e.from === active || e.to === active).flatMap((e) => [e.from, e.to]))
    const nodes: Node[] = arch.nodes.filter((n) => inView(n, view)).map((n) => {
      const guard = n.layer === 'guard', col = n.id === 'security' ? 0 : 1
      const w = guard && !phone ? (view === 'simple' ? 96 : 120) : 150, h = guard && !phone ? (view === 'simple' ? 600 : 700) : 54
      const [x, y] = phone ? (guard ? [col * 160, 780] : [n.simple![0] > 100 ? 160 : 0, n.simple![1]]) : guard ? [(view === 'simple' ? 520 : 1175) + col * (view === 'simple' ? 110 : 132), 60] : view === 'simple' ? n.simple! : [n.x, n.y]
      const dim = sc ? !visited.has(n.id) : !!active && n.id !== active && !near.has(n.id) && !guard
      const cls = `s-${topicById(n.topic)!.subject} ${view === 'detailed' ? `!text-[16px] ${guard ? '!px-1' : ''}` : guard ? '!text-xs !px-1' : ''} ${n.optional ? '!border-dashed' : ''} ${n.id === active ? 'is-active' : ''} ${dim ? 'is-dim' : ''}`
      return { id: n.id, type: 'box', position: { x, y }, width: w, height: h, data: { label: n.label, dir: 'TB', cls, pressed: n.id === active, onPick: () => { setScenario(''); pick(n.id) } } }
    })
    const flowEdges: Edge[] = edges.filter((e) => !e.guard).map((e, i) => {
      const on = e.from === active || e.to === active
      return { id: `${view}${i}`, source: e.from, target: e.to, label: on || view === 'simple' ? e.label : undefined, labelBgPadding: [4, 2], labelBgStyle: { fill: '#fff' }, labelStyle: { fill: '#5b6380' }, zIndex: on ? 1 : 0, style: { stroke: on ? '#2b3252' : '#b4bbcd', strokeWidth: on ? 2.2 : 1.3 }, markerEnd: { type: MarkerType.ArrowClosed, color: on ? '#2b3252' : '#b4bbcd' } }
    })
    return { nodes, flowEdges }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, active, scenario, step, phone])

  const reset = () => { setView('simple'); pick(undefined); setScenario(''); setStep(0); setResets(resets + 1) }
  const conn = (dir: 'from' | 'to') => edges.filter((e) => e[dir === 'from' ? 'to' : 'from'] === active)
  const Conn = ({ dir }: { dir: 'from' | 'to' }) => {
    const list = conn(dir)
    return <div><h3 className="text-sm font-bold">{dir === 'from' ? 'Incoming' : 'Outgoing'}</h3>{list.length ? <ul>{list.map((e) => { const o = byId.get(e[dir])!; return <li key={o.id} className="text-sm"><button type="button" className="link min-h-7" onClick={() => { setScenario(''); pick(o.id) }}>{o.label}</button> <span className="text-muted">{e.label}</span></li> })}</ul> : <p className="text-sm text-muted">None in this view</p>}</div>
  }
  return (
    <>
      <PageHeader title="Architecture Explorer" lead="One AI-powered application, box by box. Select a box to see its job, its limits and what it is connected to.">
        <BookmarkButton text item={{ kind: 'architecture', id: 'main', title: 'Architecture Explorer', href: '/architecture' }} />
      </PageHeader>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button type="button" className="btn" aria-pressed={view === 'simple'} onClick={() => { setView('simple'); setScenario(''); if (picked && !inView(byId.get(picked)!, 'simple')) pick(undefined) }}>Simple</button>
        <button type="button" className="btn" aria-pressed={view === 'detailed'} onClick={() => { setView('detailed'); if (picked && !inView(byId.get(picked)!, 'detailed')) pick(undefined) }}>Detailed</button>
        <select className="field max-w-full" aria-label="Play an example scenario" value={scenario} onChange={(e) => { setScenario(e.target.value); setStep(0); pick(undefined); if (e.target.value) setView('detailed') }}>
          <option value="">Play an example…</option>{arch.scenarios.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
        </select>
        <button type="button" className="btn" onClick={reset}><RotateCcw size={16} aria-hidden />Reset diagram</button>
      </div>
      <div className={`grid gap-4 ${view === 'simple' ? 'lg:grid-cols-[minmax(0,1fr)_310px]' : ''}`}>
        <div ref={ref} className={`card relative overflow-hidden ${phone ? 'h-[860px]' : view === 'detailed' ? 'h-[56vh] min-h-[400px]' : 'h-[66vh] min-h-[430px]'}`} data-testid="arch-canvas">
          {width > 0 && <ReactFlowProvider>
            <ReactFlow nodes={nodes} edges={flowEdges} nodeTypes={nodeTypes} minZoom={0.2} maxZoom={2} zoomOnScroll={false} panOnDrag={!phone} preventScrolling={false} nodesDraggable={false} nodesConnectable={false} nodesFocusable={false} edgesFocusable={false} elementsSelectable={false}>
              <Camera sig={`${view}-${resets}-${phone}`} focus={sc ? active : undefined} width={width} />
            </ReactFlow>
            {!phone && <Tools />}
          </ReactFlowProvider>}
        </div>
        <aside className="card p-5" aria-live="polite" data-testid="arch-panel">
          {sc && (
            <div className="mb-4 border-b border-line pb-4">
              <p className="text-sm text-muted">“{sc.question}”</p>
              <p className="mt-2 text-sm font-semibold">Step {step + 1} of {sc.steps.length}</p>
              <p className="mt-0.5">{sc.steps[step].text}</p>
              <div className="mt-3 flex gap-2"><button type="button" className="btn" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</button><button type="button" className="btn btn-primary" disabled={step === sc.steps.length - 1} onClick={() => setStep(step + 1)}>Next step</button></div>
            </div>
          )}
          {node ? (
            <div className={view === 'simple' ? 'space-y-3' : 'grid gap-x-8 gap-y-3 md:grid-cols-3'}>
              <div><p className="text-sm text-muted">{arch.layers.find((l) => l.id === node.layer)!.label}</p><h2 className="text-xl font-bold">{node.label}</h2>{node.optional && <p className="chip s-none mt-1">Optional, add only when needed</p>}</div>
              <div><h3 className="text-sm font-bold">Its job</h3><p className="text-[0.95rem]">{node.does}</p></div>
              <div><h3 className="text-sm font-bold">Its limits</h3><p className="text-[0.95rem]">{node.not}</p></div>
              {node.layer === 'guard' ? <p className="text-[0.95rem]"><strong>Connected to every layer.</strong> It supports all the other boxes.</p> : !sc && <><Conn dir="from" /><Conn dir="to" /></>}
              <Link className="btn self-start justify-self-start" to={topicHref(node.topic)}>Learn: {topicById(node.topic)!.title}<ArrowRight size={16} aria-hidden className="shrink-0" /></Link>
            </div>
          ) : (
            <div className="space-y-3 text-[0.95rem]"><h2 className="text-lg font-bold">Start here</h2><p>Follow the arrows from the user down to the data, and then to the response. Security and observability support all layers.</p><p>Next, open the detailed view or play an example to watch one request move through the system.</p><p className="text-muted">A dashed border means optional. You rarely need every box.</p></div>
          )}
        </aside>
      </div>
    </>
  )
}
