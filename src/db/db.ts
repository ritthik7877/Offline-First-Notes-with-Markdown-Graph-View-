import Dexie, { type Table } from 'dexie'
import { extractLinks, extractTags, updateWikiLinks } from '../lib/parseLinks'

export interface Note {
  id: string
  title: string
  content: string
  tags: string[]
  links: string[]
  createdAt: number
  updatedAt: number
}

class NotesDatabase extends Dexie {
  notes!: Table<Note, string>

  constructor() {
    super('fieldnotes')
    this.version(1).stores({
      notes: 'id, title, updatedAt, *tags, *links',
    })
  }
}

export const db = new NotesDatabase()

export function normalizeTitle(title: string): string {
  return title.trim() || 'Untitled'
}

export async function listNotes(): Promise<Note[]> {
  return db.notes.orderBy('updatedAt').reverse().toArray()
}

export async function saveNote(note: Pick<Note, 'id' | 'title' | 'content'>): Promise<Note> {
  const existing = await db.notes.get(note.id)
  const title = normalizeTitle(note.title)
  const updated: Note = {
    ...existing,
    ...note,
    title,
    tags: extractTags(note.content),
    links: extractLinks(note.content),
    createdAt: existing?.createdAt ?? Date.now(),
    updatedAt: Date.now(),
  }
  await db.transaction('rw', db.notes, async () => {
    if (existing && existing.title !== title) {
      const all = await db.notes.toArray()
      await Promise.all(all
        .filter((other) => other.id !== note.id && other.content.includes('[['))
        .map((other) => {
          const content = updateWikiLinks(other.content, existing.title, title)
          return content === other.content ? undefined : db.notes.put({
            ...other,
            content,
            links: extractLinks(content),
            tags: extractTags(content),
            updatedAt: Date.now(),
          })
        }))
    }
    await db.notes.put(updated)
  })
  return updated
}

export async function deleteNote(id: string): Promise<Note | undefined> {
  const note = await db.notes.get(id)
  if (note) await db.notes.delete(id)
  return note
}

export async function restoreNote(note: Note): Promise<void> {
  await db.notes.put(note)
}

export async function importNotes(notes: Array<{ title: string; content: string }>): Promise<void> {
  await db.transaction('rw', db.notes, async () => {
    for (const item of notes) {
      const title = normalizeTitle(item.title.replace(/\.md$/i, ''))
      const existing = await db.notes.where('title').equalsIgnoreCase(title).first()
      const id = existing?.id ?? crypto.randomUUID()
      await saveNote({ id, title, content: item.content })
    }
  })
}
