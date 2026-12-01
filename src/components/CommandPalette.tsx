import { useEffect, useRef, useState } from 'react'
import { Search } from 'lucide-react'
import type { Note } from '../db/db'

interface Props {
  notes: Note[]
  onClose: () => void
  onOpen: (id: string) => void
  onCreate: () => void
  commands: Array<{ label: string; action: () => void }>
}

export function CommandPalette({ notes, onClose, onOpen, onCreate, commands }: Props) {
  const [search, setSearch] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  useEffect(() => { inputRef.current?.focus() }, [])
  const results = notes.filter((note) => note.title.toLocaleLowerCase().includes(search.toLocaleLowerCase())).slice(0, 6)
  return (
    <div className="palette-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="command-palette" role="dialog" aria-modal="true" aria-label="Quick switcher and command palette">
        <div className="palette-search"><Search size={17} /><input ref={inputRef} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search notes or type a command…" onKeyDown={(event) => { if (event.key === 'Escape') onClose(); if (event.key === 'Enter' && results[0]) onOpen(results[0].id) }} /><kbd>ESC</kbd></div>
        <div className="palette-section">{search ? 'NOTES' : 'QUICK ACTIONS'}</div>
        {search ? results.map((note) => <button className="palette-item" key={note.id} onClick={() => onOpen(note.id)}><span className="palette-file">↗</span><span>{note.title}</span></button>) :
          <>{commands.map((command) => <button className="palette-item" key={command.label} onClick={command.action}><span className="palette-file">⌘</span><span>{command.label}</span></button>)}<button className="palette-item" onClick={onCreate}><span className="palette-file">＋</span><span>Create a new note</span></button></>}
        {!results.length && search && <div className="palette-empty">No notes found.</div>}
      </section>
    </div>
  )
}
