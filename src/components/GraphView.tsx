import { useMemo, useRef, useState } from 'react'
import type { GraphNode } from '../lib/graphBuilder'
import type { Note } from '../db/db'
import { useGraph } from '../hooks/useGraph'

interface Props {
  notes: Note[]
  activeId: string | null
  onOpen: (id: string) => void
}

function endpointId(endpoint: string | GraphNode): string {
  return typeof endpoint === 'string' ? endpoint : endpoint.id
}

export function GraphView({ notes, activeId, onOpen }: Props) {
  const graph = useGraph(notes)
  const [tag, setTag] = useState('')
  const [showOrphans, setShowOrphans] = useState(true)
  const [hovered, setHovered] = useState<string | null>(null)
  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 })
  const dragging = useRef(false)
  const lastPoint = useRef({ x: 0, y: 0 })
  const tags = useMemo(() => [...new Set(notes.flatMap((note) => note.tags))].sort(), [notes])
  const visible = useMemo(() => {
    const nodes = graph.nodes.filter((node) => (!tag || node.tags.includes(tag)) && (showOrphans || graph.edges.some((edge) => endpointId(edge.source) === node.id || endpointId(edge.target) === node.id)))
    const ids = new Set(nodes.map((node) => node.id))
    return { nodes, edges: graph.edges.filter((edge) => ids.has(endpointId(edge.source)) && ids.has(endpointId(edge.target))) }
  }, [graph, tag, showOrphans])
  const connected = (id: string) => new Set(visible.edges.flatMap((edge) => {
    const source = endpointId(edge.source)
    const target = endpointId(edge.target)
    return source === id ? [target] : target === id ? [source] : []
  }))
  const hoveredNeighbours = hovered ? connected(hovered) : new Set<string>()
  const position = (node: GraphNode) => ({ x: node.x ?? 360, y: node.y ?? 250 })

  return (
    <section className="graph-panel" aria-label="Knowledge graph">
      <div className="graph-controls">
        <div><h2>Knowledge graph</h2><p>{visible.nodes.length} notes · {visible.edges.length} connections</p></div>
        <div className="graph-filters">
          <label className="sr-only" htmlFor="graph-tag">Filter graph by tag</label>
          <select id="graph-tag" value={tag} onChange={(event) => setTag(event.target.value)}><option value="">All tags</option>{tags.map((item) => <option key={item} value={item}>#{item}</option>)}</select>
          <label className="check-label"><input type="checkbox" checked={showOrphans} onChange={(event) => setShowOrphans(event.target.checked)} /> Show orphans</label>
        </div>
      </div>
      <svg
        className="graph-canvas"
        viewBox="0 0 720 500"
        role="img"
        aria-label="Interactive map of linked notes"
        onWheel={(event) => {
          event.preventDefault()
          setTransform((current) => ({ ...current, scale: Math.max(0.5, Math.min(2.5, current.scale * (event.deltaY < 0 ? 1.1 : 0.9))) }))
        }}
        onPointerDown={(event) => { if (event.target === event.currentTarget) { dragging.current = true; lastPoint.current = { x: event.clientX, y: event.clientY }; event.currentTarget.setPointerCapture(event.pointerId) } }}
        onPointerMove={(event) => {
          if (!dragging.current) return
          const dx = event.clientX - lastPoint.current.x
          const dy = event.clientY - lastPoint.current.y
          lastPoint.current = { x: event.clientX, y: event.clientY }
          setTransform((current) => ({ ...current, x: current.x + dx / current.scale, y: current.y + dy / current.scale }))
        }}
        onPointerUp={() => { dragging.current = false }}
      >
        <g transform={`translate(${transform.x} ${transform.y}) scale(${transform.scale})`}>
          {visible.edges.map((edge, index) => {
            const source = visible.nodes.find((node) => node.id === endpointId(edge.source))
            const target = visible.nodes.find((node) => node.id === endpointId(edge.target))
            if (!source || !target) return null
            const from = position(source)
            const to = position(target)
            return <line key={`${source.id}-${target.id}-${index}`} x1={from.x} y1={from.y} x2={to.x} y2={to.y} className={`graph-edge ${hovered && !hoveredNeighbours.has(source.id) && !hoveredNeighbours.has(target.id) && hovered !== source.id && hovered !== target.id ? 'dimmed' : ''}`} />
          })}
          {visible.nodes.map((node) => {
            const point = position(node)
            const dim = hovered !== null && hovered !== node.id && !hoveredNeighbours.has(node.id)
            return (
              <g key={node.id} className={`graph-node ${dim ? 'dimmed' : ''}`} transform={`translate(${point.x} ${point.y})`} onMouseEnter={() => setHovered(node.id)} onMouseLeave={() => setHovered(null)} onClick={() => onOpen(node.id)} tabIndex={0} role="button" aria-label={`Open note ${node.title}`} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') onOpen(node.id) }}>
                <circle r={node.radius + (activeId === node.id ? 4 : 0)} className={activeId === node.id ? 'active' : ''} />
                <text y={node.radius + 16} textAnchor="middle">{node.title.length > 20 ? `${node.title.slice(0, 18)}…` : node.title}</text>
              </g>
            )
          })}
        </g>
      </svg>
      {notes.length === 0 && <div className="graph-empty">Create a note and link it with <code>[[another note]]</code> to grow your graph.</div>}
    </section>
  )
}
