// Shared header-action icons, used by every game's .icon-btn-sm buttons instead
// of emoji (rendering varies across platforms and didn't match the app's flat,
// single-color icon style). Plain inline SVG, stroke="currentColor" so each
// icon follows the button's own color (including the .danger state) without
// any extra CSS.

const SVG_ATTRS = 'viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';

export const ICONS = {
  // Classement — barres façon podium : tout en traits droits, pas de courbe
  // fine qui devienne floue à 18px (contrairement à une coupe de trophée).
  trophy: `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" stroke="none" aria-hidden="true"><rect x="4" y="13" width="4" height="7" rx="1"/><rect x="10" y="9" width="4" height="11" rx="1"/><rect x="16" y="15" width="4" height="5" rx="1"/></svg>`,

  // Historique des parties
  history: `<svg ${SVG_ATTRS}><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>`,

  // Règles du compteur
  info: `<svg ${SVG_ATTRS}><circle cx="12" cy="12" r="9"/><circle cx="12" cy="8" r="0.6" fill="currentColor" stroke="none"/><path d="M12 11.5v4.5"/></svg>`,

  // Annuler la dernière action
  undo: `<svg ${SVG_ATTRS}><path d="M9 14 4 9l5-5"/><path d="M4 9h11a4 4 0 0 1 0 8h-1"/></svg>`,

  // Nouvelle partie / remettre les scores à zéro
  refresh: `<svg ${SVG_ATTRS}><path d="M20 11A8 8 0 0 0 6 5.3L4 7"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14 5.7l2-1.7"/><path d="M20 20v-4h-4"/></svg>`,

  // Tout réinitialiser
  trash: `<svg ${SVG_ATTRS}><path d="M4 7h16"/><path d="M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"/><path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>`
};
