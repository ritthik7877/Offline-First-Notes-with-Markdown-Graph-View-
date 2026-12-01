import { useEffect, useRef } from 'react'
import { autocompletion, type CompletionContext } from '@codemirror/autocomplete'
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands'
import { markdown } from '@codemirror/lang-markdown'
import { bracketMatching, defaultHighlightStyle, indentOnInput, syntaxHighlighting } from '@codemirror/language'
import { EditorState } from '@codemirror/state'
import { EditorView, keymap, lineNumbers } from '@codemirror/view'

interface Props {
  value: string
  onChange: (value: string) => void
  titles: string[]
  label: string
}

export function MarkdownEditor({ value, onChange, titles, label }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView | null>(null)
  const onChangeRef = useRef(onChange)
  const titlesRef = useRef(titles)
  const initialProps = useRef({ value, label })

  useEffect(() => { onChangeRef.current = onChange }, [onChange])
  useEffect(() => { titlesRef.current = titles }, [titles])

  useEffect(() => {
    if (!host.current) return
    const wikiCompletions = (context: CompletionContext) => {
      const before = context.matchBefore(/\[\[[\w\s-]*/)
      if (!before) return null
      return {
        from: before.from + 2,
        options: titlesRef.current.map((title) => ({ label: title, apply: `${title}]]` })),
      }
    }
    const instance = new EditorView({
      state: EditorState.create({
        doc: initialProps.current.value,
        extensions: [
          lineNumbers(),
          history(),
          markdown(),
          bracketMatching(),
          indentOnInput(),
          syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
          keymap.of([...defaultKeymap, ...historyKeymap]),
          autocompletion({ override: [wikiCompletions] }),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) onChangeRef.current(update.state.doc.toString())
          }),
          EditorView.contentAttributes.of({ 'aria-label': initialProps.current.label, spellcheck: 'true' }),
          EditorView.theme({
            '&': { height: '100%', backgroundColor: 'transparent', color: 'var(--text)' },
            '.cm-scroller': { overflow: 'auto', fontFamily: 'var(--mono)', fontSize: '13px' },
            '.cm-gutters': { backgroundColor: 'transparent', color: 'var(--muted)', border: 'none' },
            '.cm-activeLine': { backgroundColor: 'color-mix(in srgb, var(--accent) 5%, transparent)' },
            '.cm-focused': { outline: 'none' },
          }),
        ],
      }),
      parent: host.current,
    })
    view.current = instance
    return () => {
      instance.destroy()
      view.current = null
    }
  }, [])

  useEffect(() => {
    const current = view.current
    if (!current || current.state.doc.toString() === value) return
    current.dispatch({ changes: { from: 0, to: current.state.doc.length, insert: value } })
  }, [value])

  return <div className="editor-surface" ref={host} />
}
