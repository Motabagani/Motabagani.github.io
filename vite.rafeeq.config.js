import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

// Standalone Rafeeq build for the mobile app. Entry is mobile/index.html, which
// mounts <RafeeqApp /> directly. Output goes to dist-rafeeq/, which Capacitor
// uses as its webDir. base:'./' keeps asset URLs relative so they load from the
// native WebView's bundle root.
export default defineConfig({
  root: resolve(__dirname, 'mobile'),
  base: './',
  // Serve the portfolio's public/ (images, fonts, Haa art, campus photos) so
  // Rafeeq's /images/... references resolve and get bundled into the app.
  publicDir: resolve(__dirname, 'public'),
  plugins: [react()],
  build: {
    outDir: resolve(__dirname, 'dist-rafeeq'),
    emptyOutDir: true,
    cssTarget: ['chrome80', 'edge80', 'firefox103', 'safari14'],
  },
  server: {
    port: process.env.PORT ? Number(process.env.PORT) : 5180,
    host: true,
  },
});
