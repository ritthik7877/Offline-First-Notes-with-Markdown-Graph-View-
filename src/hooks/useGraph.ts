import { useEffect, useMemo, useState } from 'react'
import type { Note } from '../db/db'
import { buildGraph, layoutGraph } from '../lib/graphBuilder'

export function useGraph(notes: Note[]) {
  const [debouncedNotes, setDebouncedNotes] = useState(notes)
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedNotes(notes), 250)
    return () => window.clearTimeout(timer)
  }, [notes])
  return useMemo(() => layoutGraph(buildGraph(debouncedNotes)), [debouncedNotes])
}
