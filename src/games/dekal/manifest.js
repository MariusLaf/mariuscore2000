import styles from './dekal.css?inline';

const FONT_HREF = 'https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;600;700;800&family=Inter:wght@400;500;600;700;800&display=swap';

let styleEl = null;
let fontEl = null;

export default {
  id: 'dekal',
  name: 'Dékal',
  // Grille de 4 tuiles (plutôt qu'une carte à jouer) : Dékal se joue avec des
  // tuiles numérotées disposées en grille 4×4, pas des cartes classiques.
  icon: '<svg viewBox="0 0 24 24" width="20" height="20" xmlns="http://www.w3.org/2000/svg" fill="currentColor" aria-hidden="true"><rect x="2" y="2" width="9" height="9" rx="1.5"/><rect x="13" y="2" width="9" height="9" rx="1.5"/><rect x="2" y="13" width="9" height="9" rx="1.5"/><rect x="13" y="13" width="9" height="9" rx="1.5"/></svg>',
  description: "Compteur de points pour le jeu de tuiles Dékal (cumul jusqu'à 100 points).",
  themeColor: '#8b5cf6',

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
