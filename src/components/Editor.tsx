import { MarkdownEditor } from './MarkdownEditor'

interface Props {
  value: string
  onChange: (value: string) => void
  titles: string[]
  noteId: string
}

export function Editor({ value, onChange, titles, noteId }: Props) {
  return <MarkdownEditor key={noteId} value={value} onChange={onChange} titles={titles} label="Markdown note editor" />
}
