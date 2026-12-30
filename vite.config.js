import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// La version bêta est la même app, construite depuis la branche `beta` et
// publiée sous /beta/ (voir .github/workflows/deploy.yml).
const isBeta = process.env.BETA === '1';
const appName = isBeta ? 'MariuScore Bêta' : 'MariuScore2000';

export default defineConfig({
  base: './',
  plugins: [
    // iOS nomme l'icône d'après cette balise, pas d'après le manifeste.
    {
      name: 'beta-ios-title',
      transformIndexHtml: (html) => isBeta
        ? html.replace('apple-mobile-web-app-title" content="MariuScore2000"', 'apple-mobile-web-app-title" content="Mariu Bêta"')
        : html
    },
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon-192.png', 'icons/icon-512.png'],
      manifest: {
        name: appName,
        short_name: isBeta ? 'Mariu Bêta' : 'MariuScore',
        description: "Compteur de points pour tes jeux de société, en un seul endroit.",
        start_url: '.',
        scope: '.',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#1b1b1b',
        theme_color: '#1b1b1b',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,webmanifest}'],
        // Sans cela, le service worker principal servirait sa propre page à la place de /beta/.
        navigateFallbackDenylist: isBeta ? [] : [/\/beta(\/|$)/]
      }
    })
  ]
});
