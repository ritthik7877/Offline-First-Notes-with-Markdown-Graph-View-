import type { Note } from '../db/db'
import { linkContext } from '../lib/parseLinks'

interface Props {
  target: Note
  notes: Note[]
  onOpen: (id: string) => void
}

export function BacklinksPanel({ target, notes, onOpen }: Props) {
  return (
    <div className="backlinks" aria-label={`Backlinks to ${target.title}`}>
      <span className="backlink-label">BACKLINKS</span>
      {notes.length ? notes.map((note) => (
        <button className="backlink-item" key={note.id} onClick={() => onOpen(note.id)}>
          <strong>{note.title}</strong>
          <span>{linkContext(note.content, target.title)}</span>
        </button>
      )) : <span className="no-backlinks">None yet</span>}
    </div>
  )
}
