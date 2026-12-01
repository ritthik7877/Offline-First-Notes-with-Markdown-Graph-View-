# Fieldnotes

Offline-first Markdown notes with `[[wiki links]]`, backlinks, tags, and an interactive knowledge graph. All note data stays in your browser's IndexedDB; there is no backend.

## Setup

```powershell
npm install
npm run dev
```

For a production build:

```powershell
npm run build
npm run preview
```

Open the preview URL once while online, then use browser DevTools → Network → Offline and reload to verify the cached app shell and local notes work without a network connection. Service workers require HTTPS or localhost.

Run the Lighthouse PWA audit against the production preview:

```powershell
npm run build
npm run preview
npx lighthouse@11 http://localhost:4173 --only-categories=pwa
```

Lighthouse 12+ removed the PWA category, so the command pins v11 for that audit.

## Features

- Create, rename, delete, and undo deletion of Markdown notes.
- Split-pane CodeMirror source editor and live Markdown preview with GFM tables, task lists, and highlighted code.
- `[[Note Title]]` links, autocomplete, auto-creation for missing targets, backlinks with context, and rename propagation.
- Search across note titles and content, sort by title or recent edit, and filter by `#tags`.
- Interactive force-directed graph with tag filtering, orphan visibility, pan, zoom, neighbour highlighting, and active-note emphasis.
- Debounced (500 ms) autosave; data stored in Dexie/IndexedDB.
- Offline installable PWA with precached app assets and online/offline status.
- Import Markdown files or ZIPs; export notes as a ZIP of `.md` files. JSON backup import/export is also available.
- Light/dark theme and keyboard-accessible controls.

## Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl+N` / `⌘N` | Create a note |
| `Ctrl+K` / `⌘K` | Open quick switcher / command palette |
| `Ctrl+/` / `⌘/` | Toggle editor preview |
| `Escape` | Close the command palette |

## Offline caching

`vite-plugin-pwa` generates a service worker and web app manifest during `npm run build`. The worker precaches the built HTML, JavaScript, CSS, SVG assets, and fonts, and serves the app shell as the navigation fallback. IndexedDB is independent of the service worker cache, so edits persist locally when offline. A successful first-time precache dispatches an “Offline ready” toast. Use localhost or HTTPS for service-worker support.

## Tests

```powershell
npm test
```

Pure link parsing and graph-building tests cover duplicate links, missing targets, self-links, and rename updates.
