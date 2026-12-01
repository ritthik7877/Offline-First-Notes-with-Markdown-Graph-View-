import { useCallback, useEffect, useState } from 'react'
import { liveQuery } from 'dexie'
import { deleteNote, listNotes, restoreNote, saveNote, type Note } from '../db/db'

export function useNotes() {
  const [notes, setNotes] = useState<Note[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      setNotes(await listNotes())
      setError(null)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to load notes')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const subscription = liveQuery(listNotes).subscribe({
      next: (items) => {
        setNotes(items)
        setLoading(false)
        setError(null)
      },
      error: (reason: unknown) => {
        setError(reason instanceof Error ? reason.message : 'Unable to load notes')
        setLoading(false)
      },
    })
    return () => subscription.unsubscribe()
  }, [])

  const save = useCallback(async (note: Pick<Note, 'id' | 'title' | 'content'>) => {
    await saveNote(note)
    await refresh()
  }, [refresh])

  const remove = useCallback(async (id: string) => {
    const deleted = await deleteNote(id)
    await refresh()
    return deleted
  }, [refresh])

  const undoDelete = useCallback(async (note: Note) => {
    await restoreNote(note)
    await refresh()
  }, [refresh])

  return { notes, loading, error, refresh, save, remove, undoDelete }
}
