import { forceCenter, forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY } from 'd3-force'
import type { Note } from '../db/db'
import { extractLinks } from './parseLinks'

export interface GraphNode {
  id: string
  title: string
  tags: string[]
  links: number
  radius: number
  x?: number
  y?: number
  vx?: number
  vy?: number
}

export interface GraphEdge {
  source: string | GraphNode
  target: string | GraphNode
}

export interface NotesGraph {
  nodes: GraphNode[]
  edges: GraphEdge[]
}

export function buildGraph(notes: Note[]): NotesGraph {
  const byTitle = new Map(notes.map((note) => [note.title.toLocaleLowerCase(), note]))
  const linksByNote = new Map(notes.map((note) => [note.id, extractLinks(note.content)]))
  const nodes = notes.map((note) => {
    const links = (linksByNote.get(note.id) ?? []).filter((title) => byTitle.has(title.toLocaleLowerCase()))
    return {
      id: note.id,
      title: note.title,
      tags: note.tags,
      links: links.length,
      radius: 5 + Math.min(links.length, 10) * 0.8,
    }
  })
  const edges: GraphEdge[] = []
  for (const note of notes) {
    for (const title of linksByNote.get(note.id) ?? []) {
      const target = byTitle.get(title.toLocaleLowerCase())
      if (target) edges.push({ source: note.id, target: target.id })
    }
  }
  return { nodes, edges }
}

export function layoutGraph(graph: NotesGraph): NotesGraph {
  const nodes = graph.nodes.map((node) => ({ ...node }))
  const edges = graph.edges.map((edge) => ({ ...edge }))
  forceSimulation(nodes)
    .force('link', forceLink<GraphNode, GraphEdge>(edges).id((node) => node.id).distance(100))
    .force('charge', forceManyBody().strength(-180))
    .force('center', forceCenter(360, 250))
    .force('x', forceX(360).strength(0.035))
    .force('y', forceY(250).strength(0.035))
    .force('collide', forceCollide<GraphNode>((node) => node.radius + 9))
    .stop()
    .tick(100)
  return { nodes, edges }
}
