import styles from './dekal.css?inline';

const FONT_HREF = 'https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;600;700;800&family=Inter:wght@400;500;600;700;800&display=swap';

let styleEl = null;
let fontEl = null;

export default {
  id: 'dekal',
  name: 'Dékal',
  // Tuile hexagonale (plutôt qu'une carte à jouer) : les vraies tuiles Dékal
  // sont des hexagones colorés avec un chiffre blanc, pas des cartes classiques.
  icon: '<svg viewBox="0 0 24 24" width="20" height="20" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><polygon points="12,2 20.7,7 20.7,17 12,22 3.3,17 3.3,7" fill="#2f9e8f"/><text x="12" y="16" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="11" fill="#ffffff">5</text></svg>',
  description: "Compteur de points pour le jeu de tuiles Dékal (cumul jusqu'à 100 points).",
  themeColor: '#7a1628',

  async mount(container) {
    styleEl = document.createElement('style');
    styleEl.dataset.game = 'dekal';
    styleEl.textContent = styles;
    document.head.appendChild(styleEl);

    fontEl = document.createElement('link');
    fontEl.rel = 'stylesheet';
    fontEl.href = FONT_HREF;
    fontEl.dataset.game = 'dekal';
    document.head.appendChild(fontEl);

    const { default: initDekal } = await import('./dekal.js');
    initDekal(container);
  },

  unmount() {
    if (styleEl) { styleEl.remove(); styleEl = null; }
    if (fontEl) { fontEl.remove(); fontEl = null; }
  }
};
