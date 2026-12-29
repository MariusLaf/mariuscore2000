// Statistiques des victoires, calculées à partir des historiques de parties
// que chaque jeu enregistre déjà (voir src/shared/games-history.js).

// Jeux dont la clé de stockage ne suit pas « <id>-games-history-v1 ».
const KEY_PREFIX = { le5000: 'jeu5000' };
// Noms par défaut : ce ne sont pas des personnes.
const DEFAULT_NAME = /^(joueur|équipe) \d+$/;

const clean = (name) => String(name).normalize('NFC').trim().replace(/\s+/g, ' ');
const keyOf = (name) => clean(name).toLowerCase();

function loadHistory(id) {
  try {
    const list = JSON.parse(localStorage.getItem(`${KEY_PREFIX[id] || id}-games-history-v1`));
    return Array.isArray(list) ? list : [];
  } catch (e) { return []; }
}

// Au Jass un « joueur » enregistré est une équipe « A & B » : chacun compte.
function members(gameId, name) {
  return gameId === 'jass' ? String(name).split(' & ') : [name];
}

export function computeStats(gameIds) {
  const players = new Map();
  let total = 0;
  gameIds
    .flatMap((id) => loadHistory(id).map((game) => ({ id, game })))
    // La plus récente d'abord : son orthographe du nom est celle affichée.
    .sort((a, b) => String(b.game.date).localeCompare(String(a.game.date)))
    .forEach(({ id, game }) => {
      if (!game.players || game.players.length < 2) return;
      total += 1;
      const winners = new Set(members(id, game.winnerName).map(keyOf));
      game.players.flatMap((p) => members(id, p.name)).forEach((raw) => {
        const key = keyOf(raw);
        if (!key || DEFAULT_NAME.test(key)) return;
        const stat = players.get(key) || { name: clean(raw), wins: 0, played: 0 };
        stat.played += 1;
        if (winners.has(key)) stat.wins += 1;
        players.set(key, stat);
      });
    });
  const rows = [...players.values()].sort((a, b) =>
    b.wins - a.wins || a.played - b.played || a.name.localeCompare(b.name, 'fr'));
  return { total, rows };
}

const escapeHtml = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

export function createStats(wrap, games) {
  const overlay = document.createElement('div');
  overlay.className = 'feedback-overlay hidden';
  overlay.innerHTML = `
    <div class="feedback-card settings-card">
      <p><strong>Statistiques</strong></p>
      <select class="stats-filter" aria-label="Jeu"></select>
      <div class="settings-list"></div>
      <button type="button" class="feedback-close">Fermer</button>
    </div>
  `;
  wrap.appendChild(overlay);
  const select = overlay.querySelector('select');
  const body = overlay.querySelector('.settings-list');

  function render() {
    const ids = select.value ? [select.value] : games.map((g) => g.id);
    const { total, rows } = computeStats(ids);
    if (!rows.length) {
      body.innerHTML = '<p>Aucune partie terminée pour l\'instant.</p>';
      return;
    }
    body.innerHTML = `
      <table class="stats-table">
        <thead><tr><th>Joueur</th><th>Victoires</th><th>Parties</th><th>%</th></tr></thead>
        <tbody>${rows.map((r) => `
          <tr><td>${escapeHtml(r.name)}</td><td>${r.wins}</td><td>${r.played}</td><td>${Math.round((100 * r.wins) / r.played)}</td></tr>`).join('')}
        </tbody>
      </table>
      <p class="stats-total">${total} partie${total > 1 ? 's' : ''} sur cet appareil</p>`;
  }

  select.addEventListener('change', render);
  overlay.querySelector('.feedback-close').addEventListener('click', () => overlay.classList.add('hidden'));
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) overlay.classList.add('hidden');
  });

  return function open() {
    // Seuls les jeux qui ont des parties sont proposés.
    const played = games.filter((g) => computeStats([g.id]).total > 0);
    select.innerHTML = '<option value="">Tous les jeux</option>' +
      played.map((g) => `<option value="${g.id}">${g.name}</option>`).join('');
    render();
    overlay.classList.remove('hidden');
  };
}
