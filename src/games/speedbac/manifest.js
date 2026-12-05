import styles from './speedbac.css?inline';

const FONT_HREF = 'https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;600;700;800&family=Inter:wght@400;500;600;700;800&display=swap';

let styleEl = null;
let fontEl = null;

export default {
  id: 'speedbac',
  name: 'Speed Bac',
  // L'éclair est littéralement le symbole de pénalité imprimé sur les cartes
  // du jeu (1 à 3 éclairs par lettre) : pas d'ambiguïté, pas besoin de SVG.
  icon: '⚡',
  description: "Compteur de pénalités pour le jeu de mots Speed Bac (cumul jusqu'à 40 points).",
  themeColor: '#f2a900',

  async mount(container) {
    styleEl = document.createElement('style');
    styleEl.dataset.game = 'speedbac';
    styleEl.textContent = styles;
    document.head.appendChild(styleEl);

    fontEl = document.createElement('link');
    fontEl.rel = 'stylesheet';
    fontEl.href = FONT_HREF;
    fontEl.dataset.game = 'speedbac';
    document.head.appendChild(fontEl);

    const { default: initSpeedBac } = await import('./speedbac.js');
    initSpeedBac(container);
  },

  unmount() {
    if (styleEl) { styleEl.remove(); styleEl = null; }
    if (fontEl) { fontEl.remove(); fontEl = null; }
  }
};
