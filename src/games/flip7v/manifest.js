import styles from './flip7v.css?inline';

const FONT_HREF = 'https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Inter:wght@400;500;600;700;800&display=swap';

let styleEl = null;
let fontEl = null;

export default {
  id: 'flip7v',
  name: 'Flip 7 Vengeance',
  icon: '<svg viewBox="0 0 28 38" width="1.5em" height="1.5em" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="1.5" y="1.5" width="25" height="35" rx="4" fill="#fff6dc" stroke="#8e2440" stroke-width="2"/><text x="14" y="26" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="19" fill="#3a0f2e">7</text></svg>',
  description: "Compteur pour Flip 7 With a Vengeance, avec mode Brutal (objectif 200).",
  themeColor: '#8e2440',

  async mount(container) {
    styleEl = document.createElement('style');
    styleEl.dataset.game = 'flip7v';
    styleEl.textContent = styles;
    document.head.appendChild(styleEl);

    fontEl = document.createElement('link');
    fontEl.rel = 'stylesheet';
    fontEl.href = FONT_HREF;
    fontEl.dataset.game = 'flip7v';
    document.head.appendChild(fontEl);

    const { default: initFlip7v } = await import('./flip7v.js');
    initFlip7v(container);
  },

  unmount() {
    if (styleEl) { styleEl.remove(); styleEl = null; }
    if (fontEl) { fontEl.remove(); fontEl = null; }
  }
};
