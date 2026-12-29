// Préférences de la page d'accueil, propres à chaque appareil.
// On mémorise les jeux MASQUÉS : un nouveau jeu apparaît donc par défaut.
const HIDDEN_KEY = 'shell-hidden-games-v1';
const RECENT_KEY = 'shell-recent-games-v1';
const RECENT_MAX = 3;

function load(key) {
  try {
    const list = JSON.parse(localStorage.getItem(key));
    return Array.isArray(list) ? list : [];
  } catch (e) { return []; }
}
function save(key, list) {
  try { localStorage.setItem(key, JSON.stringify(list)); } catch (e) {}
}

export function isHidden(id) { return load(HIDDEN_KEY).includes(id); }

export function setHidden(id, hidden) {
  const list = load(HIDDEN_KEY).filter((x) => x !== id);
  if (hidden) list.push(id);
  save(HIDDEN_KEY, list);
}

export function markPlayed(id) {
  save(RECENT_KEY, [id, ...load(RECENT_KEY).filter((x) => x !== id)].slice(0, RECENT_MAX));
}

// Jeux visibles : les derniers joués d'abord, puis les autres dans l'ordre reçu.
export function visibleGames(games) {
  const recent = load(RECENT_KEY);
  const rank = (g) => (recent.includes(g.id) ? recent.indexOf(g.id) : RECENT_MAX);
  return games.filter((g) => !isHidden(g.id)).sort((a, b) => rank(a) - rank(b));
}
