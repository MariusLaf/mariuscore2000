import styles from './gotfive.css?inline';

const FONT_HREF = 'https://fonts.googleapis.com/css2?family=Lilita+One&display=swap';

let styleEl = null;
let fontEl = null;

export default {
  id: 'gotfive',
  name: 'Got Five!',
  icon: '<svg viewBox="0 0 28 38" width="1.5em" height="1.5em" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="1.5" y="1.5" width="25" height="35" rx="4" fill="#ffffff" stroke="#A62A8F" stroke-width="2"/><text x="14" y="26" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="19" fill="#A62A8F">5</text></svg>',
  description: "Suivi des parties et des victoires pour Got Five!.",
  themeColor: '#A62A8F',

  async mount(container) {
    styleEl = document.createElement('style');
    styleEl.dataset.game = 'gotfive';
    styleEl.textContent = styles;
    document.head.appendChild(styleEl);

    fontEl = document.createElement('link');
    fontEl.rel = 'stylesheet';
    fontEl.href = FONT_HREF;
    document.head.appendChild(fontEl);

    const { default: initGotFive } = await import('./gotfive.js');
    initGotFive(container);
  },

  unmount() {
    if (styleEl) { styleEl.remove(); styleEl = null; }
    if (fontEl) { fontEl.remove(); fontEl = null; }
  }
};
