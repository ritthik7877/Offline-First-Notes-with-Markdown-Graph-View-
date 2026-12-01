import ReactMarkdown from 'react-markdown'
import rehypeHighlight from 'rehype-highlight'
import remarkGfm from 'remark-gfm'

interface Props {
  content: string
  onOpenLink: (title: string) => void
}

interface MdNode {
  type: string
  value?: string
  url?: string
  children?: MdNode[]
}

function remarkWikiLinks() {
  return (tree: MdNode) => {
    const replace = (parent: MdNode) => {
      if (!parent.children) return
      parent.children = parent.children.flatMap((node) => {
        if (node.type !== 'text' || !node.value || !node.value.includes('[[')) {
          replace(node)
          return [node]
        }
        const parts: MdNode[] = []
        const pattern = /\[\[([^[\]]+)\]\]/g
        let cursor = 0
        for (const match of node.value.matchAll(pattern)) {
          const index = match.index ?? 0
          if (index > cursor) parts.push({ type: 'text', value: node.value.slice(cursor, index) })
          const title = match[1].trim()
          parts.push({ type: 'link', url: `#note=${encodeURIComponent(title)}`, children: [{ type: 'text', value: title }] })
          cursor = index + match[0].length
        }
        if (cursor === 0) return [node]
        if (cursor < node.value.length) parts.push({ type: 'text', value: node.value.slice(cursor) })
        return parts
      })
    }
    replace(tree)
  }
}

export function Preview({ content, onOpenLink }: Props) {
  return (
    <article className="markdown-body">
      {content.trim() ? (
        <ReactMarkdown
          remarkPlugins={[remarkGfm, remarkWikiLinks]}
          rehypePlugins={[rehypeHighlight]}
          components={{
            a: ({ href, children }) => {
              if (href?.startsWith('#note=')) {
                const title = decodeURIComponent(href.slice('#note='.length))
                return <button className="wiki-link" onClick={() => onOpenLink(title)}>{children}</button>
              }
              return <a href={href}>{children}</a>
            },
            input: ({ checked, ...props }) => <input {...props} checked={checked} disabled />,
          }}
        >
          {content}
        </ReactMarkdown>
      ) : <p className="preview-placeholder">Your note preview will appear here…</p>}
    </article>
  )
}
