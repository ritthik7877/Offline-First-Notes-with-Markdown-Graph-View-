export function extractLinks(content: string): string[] {
  const found = content.matchAll(/\[\[([^[\]]+)\]\]/g)
  return [...new Set([...found].map((match) => match[1].trim()).filter(Boolean))]
}

export function extractTags(content: string): string[] {
  const found = content.matchAll(/(?:^|\s)#([\p{L}\d_-]+)/gu)
  return [...new Set([...found].map((match) => match[1].toLowerCase()))]
}

export function updateWikiLinks(content: string, previousTitle: string, nextTitle: string): string {
  const escaped = previousTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return content.replace(new RegExp(`\\[\\[\\s*${escaped}\\s*\\]\\]`, 'gi'), `[[${nextTitle}]]`)
}

export function linkContext(content: string, title: string): string {
  const escaped = title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = new RegExp(`.{0,55}\\[\\[\\s*${escaped}\\s*\\]\\].{0,55}`, 'i').exec(content)
  return match?.[0].replace(/\s+/g, ' ').trim() ?? ''
}
