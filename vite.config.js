import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The phone version of Rafeeq (public/rafeeq-app, an Expo web export) routes on
// the client, so any /rafeeq-app/... path that isn't a file gets its index.html.
// The worker does the same in production.
const phoneAppFallback = {
  name: 'rafeeq-phone-fallback',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      const path = (req.url || '').split('?')[0]
      if (/^\/rafeeq-app(\/|$)/.test(path) && !/\.[a-z0-9]+$/i.test(path)) req.url = '/rafeeq-app/index.html'
      next()
    })
  },
}

// https://vite.dev/config/
export default defineConfig({
  // Relative asset URLs keep the build portable: it works both as a GitHub
  // user site (/<file>) and as a project site (/<repository>/<file>).
  base: '/',
  plugins: [react(), phoneAppFallback],
  // Honor a PORT assigned by the harness (autoPort) instead of always grabbing
  // 5173, which may already be taken by another dev server.
  server: {
    port: process.env.PORT ? Number(process.env.PORT) : 5173,
    // Bind IPv4 + IPv6 (0.0.0.0), not just the default localhost — which newer
    // Node resolves to ::1 only, leaving Safari's 127.0.0.1 attempt refused.
    host: true,
  },
  build: {
    // Target a range that spans old Safari (needs -webkit-backdrop-filter) AND
    // modern Chromium/Edge (need the *standard* backdrop-filter). With the
    // default target the minifier kept only the -webkit- form, so the header
    // glass rendered in Safari but not Edge/Chrome. This keeps both.
    cssTarget: ['chrome80', 'edge80', 'firefox103', 'safari14'],
  },
})
