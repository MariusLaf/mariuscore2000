import { IS_BETA } from './beta-storage.js';
import { isHidden, setHidden, visibleGames } from './prefs.js';
import { createStats } from './stats.js';

export function renderHome(root, games, onSelect) {
  const wrap = document.createElement('div');
  wrap.className = 'home-screen';

  const header = document.createElement('header');
  header.className = 'home-header';
  header.innerHTML = `
    <div class="home-header-top">
      <h1>MariuScore2000${IS_BETA ? '<span class="beta-badge">bêta</span>' : ''}</h1>
      <div class="home-header-actions">
      <button type="button" class="feedback-btn" id="settingsBtn" title="Mes jeux">⚙️</button>
      <button type="button" class="feedback-btn" id="feedbackBtn" title="Suggérer un jeu ou signaler un bug">💡</button>
      </div>
    </div>
    <p>Choisis un jeu pour commencer à compter les points.</p>
  `;
  wrap.appendChild(header);

  const feedbackOverlay = document.createElement('div');
  feedbackOverlay.className = 'feedback-overlay hidden';
  feedbackOverlay.innerHTML = `
    <div class="feedback-card">
      <p>Un bug ou une idée de nouveau compteur de points ?<br>Hésite pas à me demander.</p>
      <p class="feedback-signature">Marius Laforge</p>
      <button type="button" class="feedback-close">Fermer</button>
    </div>
  `;
  wrap.appendChild(feedbackOverlay);

  header.querySelector('#feedbackBtn').addEventListener('click', () => {
    feedbackOverlay.classList.remove('hidden');
  });
  feedbackOverlay.querySelector('.feedback-close').addEventListener('click', () => {
    feedbackOverlay.classList.add('hidden');
  });
  feedbackOverlay.addEventListener('click', (e) => {
    if (e.target === feedbackOverlay) feedbackOverlay.classList.add('hidden');
  });

  const grid = document.createElement('div');
  grid.className = 'home-grid';

  function renderGrid() {
  grid.innerHTML = '';
  const shown = visibleGames(games);
  shown.forEach((manifest) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'game-card';
    if (manifest.themeColor) {
      card.style.setProperty('--card-accent', manifest.themeColor);
    }
    card.innerHTML = `
      <span class="game-card-icon">${manifest.icon || '🎲'}</span>
      <span class="game-card-name">${manifest.name}</span>
      <span class="game-card-desc">${manifest.description || ''}</span>
    `;
    card.addEventListener('click', () => onSelect(manifest.id));
    grid.appendChild(card);
  });

  if (shown.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'home-empty';
    empty.textContent = games.length ? 'Tous les jeux sont masqués : active-les avec ⚙️.' : 'Aucun jeu pour le moment.';
    grid.appendChild(empty);
  }
  }
  renderGrid();

  const settings = document.createElement('div');
  settings.className = 'feedback-overlay hidden';
  settings.innerHTML = `
    <div class="feedback-card settings-card">
      <p><strong>Mes jeux</strong></p>
      <div class="settings-list">
        ${games.map((g) => `
          <label class="settings-row">
            <span>${g.name}</span>
            <input type="checkbox" data-game="${g.id}" ${isHidden(g.id) ? '' : 'checked'}>
          </label>`).join('')}
      </div>
      <button type="button" class="feedback-close">Fermer</button>
    </div>
  `;
  wrap.appendChild(settings);
  settings.querySelectorAll('[data-game]').forEach((box) => {
    box.addEventListener('change', () => {
      setHidden(box.dataset.game, !box.checked);
      renderGrid();
    });
  });
  header.querySelector('#settingsBtn').addEventListener('click', () => settings.classList.remove('hidden'));
  settings.querySelector('.feedback-close').addEventListener('click', () => settings.classList.add('hidden'));
  settings.addEventListener('click', (e) => {
    if (e.target === settings) settings.classList.add('hidden');
  });

  wrap.appendChild(grid);

  // Un seul accès, discret, sous la grille : l'en-tête reste inchangé.
  const openStats = createStats(wrap, games);
  const statsLink = document.createElement('button');
  statsLink.type = 'button';
  statsLink.className = 'stats-link';
  statsLink.textContent = '📊 Statistiques';
  statsLink.addEventListener('click', openStats);
  wrap.appendChild(statsLink);

  // Depuis la bêta seulement : retour à la version normale, un niveau plus haut.
  if (IS_BETA) {
    const mainLink = document.createElement('a');
    mainLink.className = 'stats-link';
    mainLink.href = '../';
    mainLink.textContent = '↩ Version normale';
    wrap.appendChild(mainLink);
  }

  root.appendChild(wrap);
}
