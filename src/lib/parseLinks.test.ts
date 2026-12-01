import { describe, expect, it } from 'vitest'
import { extractLinks, extractTags, updateWikiLinks } from './parseLinks'

describe('parseLinks', () => {
  it('deduplicates links and extracts unique tags', () => {
    expect(extractLinks('[[One]] and [[One]] then [[Two]]')).toEqual(['One', 'Two'])
    expect(extractTags('Try #Ideas and #ideas, then #work_2')).toEqual(['ideas', 'work_2'])
  })

  it('updates links on rename without changing partial titles', () => {
    expect(updateWikiLinks('[[Old]] [[ Old ]] [[Older]]', 'Old', 'New')).toBe('[[New]] [[New]] [[Older]]')
  })

  it('supports self-links and leaves missing targets parseable', () => {
    expect(extractLinks('[[Self]] [[Missing]]')).toEqual(['Self', 'Missing'])
  })
})
