import styles from './skullking.css?inline';

const FONT_HREF = 'https://fonts.googleapis.com/css2?family=Pirata+One&family=Inter:wght@400;500;600;700;800&display=swap';

let styleEl = null;
let fontEl = null;

export default {
  id: 'skullking',
  name: 'Skull King',
  icon: '🏴‍☠️',
  description: "Compteur de points pour le jeu de plis Skull King (paris et bonus, 10 manches).",
  themeColor: '#b5261f',

  async mount(container) {
    styleEl = document.createElement('style');
    styleEl.dataset.game = 'skullking';
    styleEl.textContent = styles;
    document.head.appendChild(styleEl);

    fontEl = document.createElement('link');
    fontEl.rel = 'stylesheet';
    fontEl.href = FONT_HREF;
    fontEl.dataset.game = 'skullking';
    document.head.appendChild(fontEl);

    const { default: initSkullKing } = await import('./skullking.js');
    initSkullKing(container);
  },

  unmount() {
    if (styleEl) { styleEl.remove(); styleEl = null; }
    if (fontEl) { fontEl.remove(); fontEl = null; }
  }
};
