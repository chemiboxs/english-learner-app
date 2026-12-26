import { execSync } from 'child_process'
import { readdirSync, readFileSync } from 'fs'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { parseDictionary } from './src/utils/dictionarySchema.ts'

let sha = 'dev'
try {
  sha = execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim()
} catch {
  // not a git repo or git unavailable — use fallback
}

/** Fails the build if a dictionary file is broken, so that bad content is never deployed. */
const validateDictionaries = (): Plugin => ({
  name: 'validate-dictionaries',
  apply: 'build',
  buildStart() {
    const folder = new URL('./src/data/', import.meta.url)
    const problems = readdirSync(folder)
      .filter(file => file.endsWith('.json'))
      .flatMap(file => {
        try {
          const data: unknown = JSON.parse(readFileSync(new URL(encodeURIComponent(file), folder), 'utf8'))
          const parsed = parseDictionary(file.replace(/\.json$/, ''), data)
          const found = parsed ? parsed.problems : ['the file name must contain "vocabulary", ".phrases", ".irreg" or "mix-ups"']
          return found.map(problem => `${file}: ${problem}`)
        } catch (error) {
          return [`${file}: ${String(error)}`]
        }
      })
    if (problems.length > 0) this.error(`Invalid dictionaries:\n${problems.join('\n')}`)
  },
})

export default defineConfig(({ command }) => ({
  plugins: [
    validateDictionaries(),
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Daily Lingo',
        short_name: 'Daily Lingo',
        description: 'Learn English words with example sentences',
        theme_color: '#e3e9e6',
        background_color: '#e3e9e6',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        // Relative to the manifest: the site is not at the root of its domain
        icons: [
          {
            src: 'icon-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            // The same picture fills the whole square, so Android may cut it to any shape
            src: 'icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        runtimeCaching: [
          {
            // Recorded sentences that were played once are there without the internet too. A recording that was
            // corrected later has the same name, so it is loaded again in the background for the next time
            urlPattern: /\/voice(s|-samples)\/.+\.m4a$/,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'voices',
              cacheableResponse: { statuses: [200] },
              expiration: { maxEntries: 3000 },
            },
          },
          {
            // Explanations that were opened once are there without the internet too
            urlPattern: /^https:\/\/simple\.wiktionary\.org\/w\/api\.php/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'explanations',
              cacheableResponse: { statuses: [200] },
              expiration: { maxEntries: 300, maxAgeSeconds: 90 * 24 * 60 * 60 },
            },
          },
        ],
      },
    }),
  ],
  define: {
    __COMMIT_SHA__: JSON.stringify(sha),
    // "npm run deploy" builds the app right before it is published. Empty while developing
    __DEPLOYED_AT__: JSON.stringify(command === 'build' ? new Date().toISOString() : ''),
  },
  server: {
    port: 3000,
    open: true,
  },
}))
