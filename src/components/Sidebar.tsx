import { ArrowDownAZ, FileDown, FileUp, Plus, Search } from 'lucide-react'
import type { Note } from '../db/db'

interface Props {
  notes: Note[]
  activeNoteId: string | null
  query: string
  selectedTag: string
  sort: 'updated' | 'title'
  tags: string[]
  results: Note[]
  importing: boolean
  onQueryChange: (value: string) => void
  onTagChange: (value: string) => void
  onSortToggle: () => void
  onCreate: () => void
  onSelect: (id: string) => void
  onImport: () => void
  onExportZip: () => void
  onExportJson: () => void
}

export function Sidebar({
  notes, activeNoteId, query, selectedTag, sort, tags, results, importing,
  onQueryChange, onTagChange, onSortToggle, onCreate, onSelect, onImport, onExportZip, onExportJson,
}: Props) {
  return (
    <aside className="sidebar" aria-label="Notes sidebar">
      <div className="sidebar-heading"><span>YOUR NOTES <span className="note-count">{notes.length}</span></span><button aria-label="Create note" className="add-button" onClick={onCreate}><Plus size={16} /></button></div>
      <label className="search-field"><Search size={15} /><input value={query} onChange={(event) => onQueryChange(event.target.value)} placeholder="Search notes…" aria-label="Search notes by title or content" /><kbd>⌘ K</kbd></label>
      <div className="filter-row">
        <label htmlFor="tag-filter">Filter</label>
        <select id="tag-filter" value={selectedTag} onChange={(event) => onTagChange(event.target.value)}><option value="">All tags</option>{tags.map((tag) => <option value={tag} key={tag}>#{tag}</option>)}</select>
        <button className="sort-button" title={`Sort by ${sort === 'updated' ? 'title' : 'recently updated'}`} aria-label="Toggle note sort order" onClick={onSortToggle}><ArrowDownAZ size={15} /></button>
      </div>
      <ul className="note-list">
        {results.map((note) => (
          <li key={note.id}>
            <button className={`note-row ${activeNoteId === note.id ? 'selected' : ''}`} onClick={() => onSelect(note.id)}>
              <span className="note-row-title">{note.title || 'Untitled'}</span>
              <span className="note-row-meta">{note.tags.length ? note.tags.slice(0, 2).map((tag) => `#${tag}`).join(' ') : (note.content.replace(/[#*_[\]]/g, '').slice(0, 42) || 'Empty note')}</span>
            </button>
          </li>
        ))}
        {!results.length && <li className="empty-sidebar">{query || selectedTag ? 'No matching notes.' : 'Your notebook is empty. Create a note to begin.'}</li>}
      </ul>
      <div className="sidebar-footer">
        <button onClick={onImport} disabled={importing}><FileUp size={15} />{importing ? 'Importing…' : 'Import notes'}</button>
        <button onClick={onExportZip} disabled={!notes.length}><FileDown size={15} />Export ZIP</button>
        <button onClick={onExportJson} disabled={!notes.length}>JSON</button>
      </div>
    </aside>
  )
}
