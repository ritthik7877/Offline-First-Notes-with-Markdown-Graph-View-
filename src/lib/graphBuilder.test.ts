import { describe, expect, it } from 'vitest'
import { buildGraph } from './graphBuilder'
import type { Note } from '../db/db'

const note = (id: string, title: string, content: string): Note => ({
  id, title, content, tags: [], links: [], createdAt: 0, updatedAt: 0,
})

describe('buildGraph', () => {
  it('deduplicates edges, ignores missing targets, and keeps self-links', () => {
    const graph = buildGraph([
      note('a', 'A', '[[B]] [[B]] [[Missing]] [[A]]'),
      note('b', 'B', ''),
    ])
    expect(graph.edges).toEqual([{ source: 'a', target: 'b' }, { source: 'a', target: 'a' }])
    expect(graph.nodes[0].links).toBe(2)
  })
})
