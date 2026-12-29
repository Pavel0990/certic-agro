import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    // App instalable que abre sin internet. Solo se guardan los archivos de la
    // app: las respuestas de Supabase nunca pasan por la caché.
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['apple-touch-icon.png', 'favicon.png'],
      manifest: {
        id: '/',
        name: 'CERTIC AGRO',
        short_name: 'Certic Agro',
        description: 'Fincas, labores, gastos, cosechas, ventas y mercado agrícola.',
        lang: 'es-DO',
        start_url: '/',
        display: 'standalone',
        theme_color: '#1e6b3f',
        background_color: '#eeeeec',
        icons: [
          { src: 'icono-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icono-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icono-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,png,woff2}'] },
    }),
  ],
})
