import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Handle, MarkerType, Position, ReactFlow, ReactFlowProvider, useReactFlow, type Edge, type Node, type NodeProps } from '@xyflow/react'
import '@xyflow/react/dist/base.css'
import dagre from '@dagrejs/dagre'
import { ArrowRight } from 'lucide-react'
import { topicById, topicHref, type Diagram } from '../lib/content'
import { Rich } from './ui'

/** Lets long class names such as TicketController wrap at a capital letter. */
const breakable = (s: string) => s.split(' ').map((w) => (w.length > 16 ? w.replace(/([a-z])([A-Z])/g, '$1\u200b$2') : w)).join(' ')

type Data = { label: string; cls: string; dir: 'LR' | 'TB'; pressed: boolean; onPick: () => void }
export function BoxNode({ data }: NodeProps<Node<Data>>) {
  return (
    <>
      <Handle type="target" position={data.dir === 'LR' ? Position.Left : Position.Top} isConnectable={false} />
      <button type="button" className={`node nopan ${data.cls}`} aria-pressed={data.pressed} onClick={data.onPick}>{breakable(data.label)}</button>
      <Handle type="source" position={data.dir === 'LR' ? Position.Right : Position.Bottom} isConnectable={false} />
    </>
  )
}
const nodeTypes = { box: BoxNode }
const W = 156, H = 54

export function useWidth() {
  const [width, set] = useState(0)
  const ref = useCallback((el: HTMLDivElement | null) => {
    if (!el) return
    const o = new ResizeObserver(([e]) => set(Math.round(e.contentRect.width)))
    o.observe(el)
    return () => o.disconnect()
  }, [])
  return [ref, width] as const
}

function layout(d: Diagram, dir: 'LR' | 'TB') {
  const g = new dagre.graphlib.Graph({ multigraph: true })
  g.setGraph({ rankdir: dir, nodesep: 22, ranksep: dir === 'LR' ? 34 : 30, marginx: 6, marginy: 6 })
  g.setDefaultEdgeLabel(() => ({}))
  d.nodes.forEach((n) => g.setNode(n.id, { width: W, height: H }))
  d.edges.forEach(([a, b, l], i) => g.setEdge(a, b, l ? { width: l.length * 6.4 + 10, height: 20, labelpos: 'c' } : {}, String(i)))
  dagre.layout(g)
  const { width = 0, height = 0 } = g.graph()
  return { pos: new Map(d.nodes.map((n) => { const p = g.node(n.id); return [n.id, { x: p.x - W / 2, y: p.y - H / 2 }] })), width, height }
}

function Fit({ sig }: { sig: string }) {
  const { fitView } = useReactFlow()
  useEffect(() => { const t = requestAnimationFrame(() => fitView({ padding: '8px', maxZoom: 1.1 })); return () => cancelAnimationFrame(t) }, [sig, fitView])
  return null
}

/** A lesson diagram. Horizontal when there is room, vertical on small screens. Click a box to read what it does. */
export default function FlowDiagram({ diagram, self }: { diagram: Diagram; self?: string }) {
  const [ref, width] = useWidth()
  const [picked, pick] = useState<string>()
  const { dir, l } = useMemo(() => {
    const lr = layout(diagram, 'LR')
    return width >= lr.width * 0.8 ? { dir: 'LR' as const, l: lr } : { dir: 'TB' as const, l: layout(diagram, 'TB') }
  }, [diagram, width])
  const scale = Math.min(1.1, (width - 16) / l.width)
  const nodes: Node<Data>[] = diagram.nodes.map((n) => {
    const t = topicById(n.topic)
    const cls = n.focus ? 'is-focus !bg-brand !text-white !border-brand' : `s-${t?.subject ?? 'none'}`
    return { id: n.id, type: 'box', position: l.pos.get(n.id)!, width: W, height: H, data: { label: n.label, dir, pressed: picked === n.id, cls: `${cls} ${picked === n.id ? 'is-active' : ''}`, onPick: () => pick(picked === n.id ? undefined : n.id) } }
  })
  const edges: Edge[] = diagram.edges.map(([source, target, label], i) => {
    const on = picked === source || picked === target
    return { id: `${i}`, source, target, label, labelBgPadding: [4, 2], labelBgStyle: { fill: 'var(--color-surface)' }, labelStyle: { fill: 'var(--color-muted)' }, style: { stroke: on ? 'var(--color-accent)' : 'var(--color-edge-strong)', strokeWidth: on ? 2 : 1.5 }, markerEnd: { type: MarkerType.ArrowClosed, color: on ? 'var(--color-accent)' : 'var(--color-edge-strong)' } }
  })
  const node = diagram.nodes.find((n) => n.id === picked)
  const topic = node?.topic !== self ? topicById(node?.topic) : undefined
  return (
    <figure>
      <div ref={ref} className="overflow-hidden rounded-2xl border border-line bg-surface" style={{ height: width ? Math.max(120, l.height * scale + 18) : 260 }}>
        {width > 0 && (
          <ReactFlowProvider>
            <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} minZoom={0.3} panOnDrag={false} zoomOnScroll={false} zoomOnPinch={false} zoomOnDoubleClick={false} preventScrolling={false}
              nodesDraggable={false} nodesConnectable={false} nodesFocusable={false} edgesFocusable={false} elementsSelectable={false} proOptions={{ hideAttribution: true }}>
              <Fit sig={`${dir}-${width}`} />
            </ReactFlow>
          </ReactFlowProvider>
        )}
      </div>
      <div className="mt-3 min-h-14 text-[0.95rem]" aria-live="polite">
        {node ? (
          <p><strong>{node.label}.</strong> <Rich>{node.note}</Rich>{' '}
            {topic && <Link className="link inline-flex items-center gap-1" to={topicHref(topic.id)}>Open {topic.title}<ArrowRight size={14} aria-hidden /></Link>}
          </p>
        ) : <figcaption className="text-muted"><Rich>{diagram.caption}</Rich> Select a box to see what it does.</figcaption>}
      </div>
    </figure>
  )
}
