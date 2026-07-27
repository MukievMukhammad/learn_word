import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // BASE_PATH задаётся в CI для GitHub Pages (/learn_word/); локально — относительный.
  base: process.env.BASE_PATH ?? './',
  // Разрешаем внешний хост туннеля (cloudflare) для preview.
  preview: { host: true, allowedHosts: true },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icon.svg'],
      manifest: {
        name: 'Топография памяти — заучивание слов',
        short_name: 'Слова',
        description:
          'Заучивание иностранных слов по кривой Эббингауза: темы, импорт, сопки, интервальные повторения.',
        theme_color: '#34437A',
        background_color: '#FAF9F6',
        display: 'standalone',
        orientation: 'portrait',
        start_url: './',
        scope: './',
        icons: [
          { src: 'icon.svg', sizes: '192x192', type: 'image/svg+xml', purpose: 'any' },
          { src: 'icon.svg', sizes: '512x512', type: 'image/svg+xml', purpose: 'any' },
          { src: 'icon.svg', sizes: '512x512', type: 'image/svg+xml', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
      },
    }),
  ],
})
