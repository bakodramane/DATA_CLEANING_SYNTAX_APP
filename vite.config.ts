import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { readBuildId } from './build/buildId.ts'
import { contentSecurityPolicy } from './build/csp.ts'
import { withoutSchemaDialect } from './build/schemaDialect.ts'

// https://vite.dev/config/
export default defineConfig({
  base: process.env.VITE_BASE_PATH ?? './',
  define: {
    __BUILD_ID__: JSON.stringify(readBuildId(import.meta.dirname)),
  },
  plugins: [
    react(),
    contentSecurityPolicy(),
    withoutSchemaDialect(),
    VitePWA({
      // A new version waits until the analyst asks for it.
      registerType: 'prompt',
      includeAssets: [
        'favicon.svg',
        'icons/app-icon.svg',
        'icons/icon-192.png',
        'icons/icon-512.png',
        'icons/maskable-512.png',
      ],
      manifest: {
        name: 'Survey Data Cleaning Syntax Generator',
        short_name: 'Data Cleaning Syntax',
        description:
          'Offline-first app for generating transparent survey data-cleaning syntax from metadata.',
        lang: 'en',
        id: '.',
        start_url: '.',
        scope: '.',
        display: 'standalone',
        theme_color: '#17695a',
        background_color: '#f7f8f4',
        icons: [
          {
            src: 'icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: 'icons/app-icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
          },
          {
            src: 'icons/maskable-icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        cleanupOutdatedCaches: true,
        globPatterns: ['**/*.{css,html,js,json,png,svg,txt,woff2}'],
        navigateFallback: 'index.html',
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
})
