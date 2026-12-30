import styles from './san.css?inline';

const FONT_HREF = 'https://fonts.googleapis.com/css2?family=Russo+One&display=swap';

let styleEl = null;
let fontEl = null;

export default {
  id: 'san',
  name: 'San',
  icon: '<svg viewBox="0 0 28 38" width="1.5em" height="1.5em" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="1" y="1" width="26" height="36" rx="4" fill="#2c3847"/><rect x="5" y="14" width="5" height="19" fill="#e9b33c"/><rect x="11.5" y="6" width="5" height="27" fill="#4a9bd1"/><rect x="18" y="11" width="5" height="22" fill="#cf4640"/></svg>',
  description: "Duel à deux : victoires par Propagande, Corruption ou Hacking.",
  themeColor: '#4a9bd1',

  async mount(container) {
    styleEl = document.createElement('style');
    styleEl.dataset.game = 'san';
    styleEl.textContent = styles;
    document.head.appendChild(styleEl);

    fontEl = document.createElement('link');
    fontEl.rel = 'stylesheet';
    fontEl.href = FONT_HREF;
    document.head.appendChild(fontEl);

    const { default: initSan } = await import('./san.js');
    initSan(container);
  },

  unmount() {
    if (styleEl) { styleEl.remove(); styleEl = null; }
    if (fontEl) { fontEl.remove(); fontEl = null; }
  }
};
