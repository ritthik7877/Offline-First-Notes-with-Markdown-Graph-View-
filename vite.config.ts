import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons-192.png', 'icons-512.png'],
      manifest: {
        name: 'Fieldnotes — Offline Markdown Notes',
        short_name: 'Fieldnotes',
        description: 'A private, offline-first home for your thoughts and connections.',
        theme_color: '#f7f8f6',
        background_color: '#f7f8f6',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: '/icons-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icons-192.svg', sizes: '192x192', type: 'image/svg+xml', purpose: 'any maskable' },
          { src: '/icons-512.svg', sizes: '512x512', type: 'image/svg+xml', purpose: 'any maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
