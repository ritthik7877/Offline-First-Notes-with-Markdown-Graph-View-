import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Check, Command, Menu, Network, Plus, Trash2, Undo2, X } from 'lucide-react'
import { useNotes } from './hooks/useNotes'
import { useOnlineStatus } from './hooks/useOnlineStatus'
import { useUIStore } from './state/uiStore'
import { importNotes, type Note } from './db/db'
import { BacklinksPanel } from './components/BacklinksPanel'
import { Sidebar } from './components/Sidebar'
import { ThemeToggle } from './components/ThemeToggle'
import { CommandPalette } from './components/CommandPalette'
import './App.css'

const Editor = lazy(() => import('./components/Editor').then((module) => ({ default: module.Editor })))
const Preview = lazy(() => import('./components/Preview').then((module) => ({ default: module.Preview })))
const GraphView = lazy(() => import('./components/GraphView').then((module) => ({ default: module.GraphView })))

function makeId() {
  return crypto.randomUUID()
}

function App() {
  const { notes, loading, error, save, remove, undoDelete: restoreDeleted } = useNotes()
  const online = useOnlineStatus()
  const { activeNoteId, setActiveNote, view, setView, theme, toggleTheme } = useUIStore()
  const currentNoteId = activeNoteId ?? notes[0]?.id ?? null
  const activeNote = notes.find((note) => note.id === currentNoteId) ?? null
  const [draft, setDraft] = useState<{ noteId: string; title: string; content: string } | null>(null)
  const title = draft?.noteId === currentNoteId ? draft.title : activeNote?.title ?? ''
  const content = draft?.noteId === currentNoteId ? draft.content : activeNote?.content ?? ''
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<'updated' | 'title'>('updated')
  const [selectedTag, setSelectedTag] = useState('')
  const [previewVisible, setPreviewVisible] = useState(true)
  const [mobilePreview, setMobilePreview] = useState(false)
  const [mobileList, setMobileList] = useState(true)
  const [saved, setSaved] = useState(true)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Note | null>(null)
  const [undo, setUndo] = useState<Note | null>(null)
  const [toast, setToast] = useState('')
  const [importing, setImporting] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const saveTimer = useRef<number | undefined>(undefined)
  const undoTimer = useRef<number | undefined>(undefined)
  const toastTimer = useRef<number | undefined>(undefined)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  const announce = useCallback((message: string) => {
    setToast(message)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(''), 2600)
  }, [])

  const createNote = useCallback(async (requestedTitle?: string) => {
    const newTitle = requestedTitle?.trim() || 'Untitled'
    const note: Note = {
      id: makeId(), title: newTitle, content: '', tags: [], links: [],
      createdAt: Date.now(), updatedAt: Date.now(),
    }
    await save(note)
    setDraft({ noteId: note.id, title: note.title, content: '' })
    setActiveNote(note.id)
    setView('editor')
    setMobileList(false)
    return note
  }, [save, setActiveNote, setView])

  const persist = useCallback((nextTitle: string, nextContent: string, id = currentNoteId) => {
    if (!id) return
    setSaved(false)
    window.clearTimeout(saveTimer.current)
    saveTimer.current = window.setTimeout(() => {
      void save({ id, title: nextTitle, content: nextContent }).then(() => setSaved(true)).catch((reason: unknown) => {
        announce(`Could not save note: ${reason instanceof Error ? reason.message : String(reason)}`)
      })
    }, 500)
  }, [currentNoteId, save, announce])

  const changeTitle = (value: string) => {
    if (currentNoteId) setDraft({ noteId: currentNoteId, title: value, content })
    persist(value, content)
  }
  const changeContent = (value: string) => {
    if (currentNoteId) setDraft({ noteId: currentNoteId, title, content: value })
    persist(title, value)
  }

  const openByTitle = async (target: string) => {
    const existing = notes.find((note) => note.title.toLocaleLowerCase() === target.toLocaleLowerCase())
    if (existing) { setActiveNote(existing.id); setMobileList(false) }
    else await createNote(target)
  }

  const deleteNote = async () => {
    if (!deleteTarget) return
    const deleted = await remove(deleteTarget.id)
    setDeleteTarget(null)
    if (deleted) {
      setUndo(deleted)
      window.clearTimeout(undoTimer.current)
      undoTimer.current = window.setTimeout(() => setUndo(null), 5000)
      if (currentNoteId === deleted.id) {
        const next = notes.find((note) => note.id !== deleted.id)
        setActiveNote(next?.id ?? null)
      }
    }
  }

  const undoDelete = async () => {
    if (!undo) return
    await restoreDeleted(undo)
    setUndo(null)
  }

  const searchResults = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase()
    return [...notes]
      .filter((note) => (!selectedTag || note.tags.includes(selectedTag)) &&
        (!normalized || note.title.toLocaleLowerCase().includes(normalized) || note.content.toLocaleLowerCase().includes(normalized)))
      .sort((a, b) => sort === 'title' ? a.title.localeCompare(b.title) : b.updatedAt - a.updatedAt)
  }, [notes, query, selectedTag, sort])

  const tags = useMemo(() => [...new Set(notes.flatMap((note) => note.tags))].sort(), [notes])
  const backlinks = useMemo(() => activeNote ? notes.filter((note) =>
    note.id !== activeNote.id && note.links.some((link) => link.toLocaleLowerCase() === activeNote.title.toLocaleLowerCase()),
  ) : [], [activeNote, notes])

  const exportZip = async () => {
    const { default: JSZip } = await import('jszip')
    const zip = new JSZip()
    for (const note of notes) {
      const safeName = Array.from(note.title, (character) =>
        character.charCodeAt(0) < 32 || '<>:"/\\|?*'.includes(character) ? '-' : character,
      ).join('').trim() || note.id
      let filename = `${safeName}.md`
      let suffix = 2
      while (zip.files[filename]) filename = `${safeName} (${suffix++}).md`
      zip.file(filename, note.content)
    }
    const blob = await zip.generateAsync({ type: 'blob' })
    download(blob, 'fieldnotes-export.zip')
  }

  const exportJson = async () => {
    download(new Blob([JSON.stringify(notes, null, 2)], { type: 'application/json' }), 'fieldnotes-backup.json')
  }

  const importFile = async (file: File) => {
    setImporting(true)
    try {
      const imported: Array<{ title: string; content: string }> = []
      if (file.name.toLowerCase().endsWith('.zip')) {
        const { default: JSZip } = await import('jszip')
        const zip = await JSZip.loadAsync(file)
        for (const entry of Object.values(zip.files)) {
          if (!entry.dir && entry.name.toLowerCase().endsWith('.md')) {
            imported.push({ title: entry.name.split('/').pop()!.replace(/\.md$/i, ''), content: await entry.async('string') })
          }
        }
      } else if (file.name.toLowerCase().endsWith('.json')) {
        const parsed: unknown = JSON.parse(await file.text())
        if (!Array.isArray(parsed) || !parsed.every((item) => item && typeof item.title === 'string' && typeof item.content === 'string')) {
          throw new Error('Invalid notes JSON backup')
        }
        imported.push(...parsed)
      } else if (file.name.toLowerCase().endsWith('.md')) {
        imported.push({ title: file.name.replace(/\.md$/i, ''), content: await file.text() })
      } else throw new Error('Choose a Markdown, ZIP, or JSON file')
      if (imported.length === 0) throw new Error('No Markdown notes found in this file')
      await importNotes(imported)
      announce(`Imported ${imported.length} note${imported.length === 1 ? '' : 's'}`)
    } catch (reason) {
      announce(`Import failed: ${reason instanceof Error ? reason.message : String(reason)}`)
    } finally {
      setImporting(false)
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return
      if (event.key.toLowerCase() === 'n') {
        event.preventDefault()
        void createNote()
      } else if (event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen((open) => !open)
      } else if (event.key === '/') {
        event.preventDefault()
        setPreviewVisible((visible) => !visible)
        setMobilePreview((visible) => !visible)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [createNote])

  useEffect(() => {
    const onReady = () => announce('Offline ready — your notes are saved on this device')
    window.addEventListener('app:offline-ready', onReady)
    return () => window.removeEventListener('app:offline-ready', onReady)
  }, [announce])

  if (loading) return <main className="loading-screen" aria-live="polite"><div className="loading-mark">f.</div><p>Opening your notebook…</p></main>

  const commands = [
    { label: 'New note', action: () => void createNote() },
    { label: 'Show knowledge graph', action: () => setView('graph') },
    { label: 'Back to editor', action: () => setView('editor') },
    { label: 'Toggle preview', action: () => setPreviewVisible((visible) => !visible) },
    { label: 'Export Markdown ZIP', action: () => void exportZip() },
  ]

  return (
    <main className="app-shell">
      <header className="topbar">
        <button className="brand" aria-label="fieldnotes home" onClick={() => { setView('editor'); setMobileList(true) }}><span className="brand-mark">f.</span><span>fieldnotes</span></button>
        <div className="topbar-center"><span className="workspace-label">PERSONAL SPACE</span><span className="topbar-divider">/</span><span>{view === 'graph' ? 'Knowledge graph' : activeNote?.title ?? 'Your notebook'}</span></div>
        <div className="topbar-actions">
          <button className="icon-button mobile-nav-toggle" title="Show notes list" aria-label="Show notes list" onClick={() => setMobileList((visible) => !visible)}><Menu size={17} /></button>
          <span className={`status-badge ${online ? 'is-online' : 'is-offline'}`}><span className="status-dot" />{online ? 'Online' : 'Offline'}</span>
          <ThemeToggle theme={theme} onToggle={toggleTheme} />
          <button className="icon-button graph-toggle" title="Knowledge graph" aria-label="Open knowledge graph" onClick={() => { setView(view === 'graph' ? 'editor' : 'graph'); setMobileList(false) }}><Network size={17} /></button>
          <button className="avatar" title="Keyboard shortcuts" aria-label="Show command palette" onClick={() => setPaletteOpen(true)}>R</button>
        </div>
      </header>

      <div className={`workspace ${mobileList ? 'show-list' : ''}`}>
        <Sidebar
          notes={notes}
          activeNoteId={view === 'editor' ? currentNoteId : null}
          query={query}
          selectedTag={selectedTag}
          sort={sort}
          tags={tags}
          results={searchResults}
          importing={importing}
          onQueryChange={setQuery}
          onTagChange={setSelectedTag}
          onSortToggle={() => setSort(sort === 'updated' ? 'title' : 'updated')}
          onCreate={() => void createNote()}
          onSelect={(id) => { setActiveNote(id); setView('editor'); setMobileList(false) }}
          onImport={() => fileInput.current?.click()}
          onExportZip={() => void exportZip()}
          onExportJson={() => void exportJson()}
        />

        <section className="main-content">
          {view === 'graph' ? <Suspense fallback={<div className="loading-screen" aria-live="polite">Building your graph…</div>}><GraphView notes={notes} activeId={currentNoteId} onOpen={(id) => { setActiveNote(id); setView('editor'); setMobileList(false) }} /></Suspense> :
            activeNote ? (
              <>
                <div className="note-toolbar">
                  <div className="breadcrumb"><span>NOTES</span><span className="breadcrumb-slash">/</span><span>{activeNote.title}</span></div>
                  <div className="toolbar-actions">
                    <span className="save-status">{saved ? <><Check size={13} /> Saved</> : <><span className="saving-dot" /> Saving…</>}</span>
                    <button className="toolbar-button desktop-toggle" onClick={() => setPreviewVisible((visible) => !visible)}>{previewVisible ? 'Hide preview' : 'Show preview'} <kbd>⌘ /</kbd></button>
                    <button className="toolbar-button mobile-preview-toggle" onClick={() => setMobilePreview((preview) => !preview)}>{mobilePreview ? 'Edit' : 'Preview'}</button>
                    <button className="icon-button delete-button" aria-label="Delete note" title="Delete note" onClick={() => setDeleteTarget(activeNote)}><Trash2 size={15} /></button>
                  </div>
                </div>
                <div className={`editor-layout ${!previewVisible ? 'preview-hidden' : ''} ${mobilePreview ? 'mobile-preview' : ''}`}>
                  <div className="editor-pane">
                    <input className="note-title-input" aria-label="Note title" value={title} onChange={(event) => changeTitle(event.target.value)} placeholder="Untitled note" />
                    <div className="editor-label"><span>MARKDOWN</span><span>Start typing…</span></div>
                    <Suspense fallback={<div className="editor-surface" aria-live="polite">Opening editor…</div>}><Editor noteId={activeNote.id} value={content} onChange={changeContent} titles={notes.map((note) => note.title).filter((noteTitle) => noteTitle !== activeNote.title)} /></Suspense>
                  </div>
                  <div className="preview-pane">
                    <div className="preview-label"><span>PREVIEW</span><span>Rendered view</span></div>
                    <Suspense fallback={<article className="markdown-body preview-placeholder">Loading preview…</article>}><Preview content={content} onOpenLink={(target) => void openByTitle(target)} /></Suspense>
                  </div>
                </div>
                <div className="note-bottom">
                  <span>{activeNote.content.length} characters</span>
                  <BacklinksPanel target={activeNote} notes={backlinks} onOpen={setActiveNote} />
                  <span className="keyboard-hint">Markdown supported</span>
                </div>
              </>
            ) : (
              <div className="welcome-empty">
                <div className="empty-illustration"><span>f.</span><i /><i /><i /></div>
                <p className="eyebrow">A QUIETER KIND OF THINKING</p>
                <h1>Make room for<br />your thoughts.</h1>
                <p className="welcome-copy">A private space for notes, ideas, and the connections between them. Everything stays on this device.</p>
                <button className="primary-button" onClick={() => void createNote()}><Plus size={16} /> Create your first note</button>
                <span className="welcome-shortcut">or press <kbd>⌘ N</kbd> anytime</span>
              </div>
            )}
        </section>
      </div>

      <footer className="app-footer"><span><span className="footer-dot" /> All changes saved locally</span><span>Fieldnotes · your thoughts, connected</span><button onClick={() => setPaletteOpen(true)}><Command size={12} /> Shortcuts</button></footer>

      <input ref={fileInput} className="sr-only" type="file" aria-label="Import Markdown, ZIP, or JSON notes" accept=".md,.markdown,.zip,.json" multiple onChange={(event) => {
        const files = Array.from(event.target.files ?? [])
        if (files.length > 1) {
          void Promise.all(files.map(async (file) => {
            await importNotes([{ title: file.name.replace(/\.md$/i, ''), content: await file.text() }])
          })).then(() => announce(`Imported ${files.length} notes`)).catch((reason: unknown) => announce(`Import failed: ${String(reason)}`))
        } else if (files[0]) void importFile(files[0])
      }} />

      {toast && <div className="toast" role="status">{toast}</div>}
      {undo && <div className="undo-toast" role="status"><span>Note deleted</span><button onClick={() => void undoDelete()}><Undo2 size={14} /> Undo</button><span className="undo-countdown">5s</span></div>}

      {deleteTarget && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDeleteTarget(null) }}>
        <section className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="delete-title">
          <button className="modal-close" aria-label="Close dialog" onClick={() => setDeleteTarget(null)}><X size={16} /></button>
          <span className="modal-icon"><Trash2 size={18} /></span><h2 id="delete-title">Delete this note?</h2>
          <p>“{deleteTarget.title}” will be removed from your notebook. You can undo this for 5 seconds.</p>
          <div className="modal-actions"><button className="secondary-button" onClick={() => setDeleteTarget(null)}>Cancel</button><button className="danger-button" onClick={() => void deleteNote()}>Delete note</button></div>
        </section>
      </div>}

      {paletteOpen && <CommandPalette notes={notes} onClose={() => setPaletteOpen(false)} onOpen={(id) => { setActiveNote(id); setView('editor'); setPaletteOpen(false) }} onCreate={() => { setPaletteOpen(false); void createNote() }} commands={commands} />}
      {error && <div className="error-banner" role="alert">Couldn’t load local notes: {error}</div>}
    </main>
  )

}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}

export default App
