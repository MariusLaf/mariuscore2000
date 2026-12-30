import { createPlayerBoard } from '../../shared/player-board.js';
import { createGamesHistory } from '../../shared/games-history.js';
import { ICONS } from '../../shared/icons.js';

const MAX_PLAYERS = 2;
const VICTORIES = [
  { id: 'propagande', label: 'Propagande', icon: '📣' },
  { id: 'corruption', label: 'Corruption', icon: '💰' },
  { id: 'hacking', label: 'Hacking', icon: '💻' }
];

const MARKUP = `
<div class="wrap">
  <div class="brand">
    <h1>San<span class="dot">.</span></h1>
    <div class="header-actions">
      <button class="icon-btn-sm" id="gamesHistoryBtn" title="Historique des parties">${ICONS.history}</button>
      <button class="icon-btn-sm" id="infoBtn" title="Comment ça marche">${ICONS.info}</button>
      <button class="icon-btn-sm" id="undoBtn" title="Annuler la dernière partie">${ICONS.undo}</button>
    </div>
  </div>

  <div class="scoreboard" id="scoreboard"></div>

  <p class="section-label" id="winnerLabel"></p>
  <div class="winner-list" id="winnerGrid"></div>
  <p class="section-label" id="confirmation"></p>
</div>

<div id="infoOverlay" class="modal-overlay hidden">
  <div class="modal-card">
    <h3 class="modal-title">Comment ça marche</h3>
    <p class="modal-message">Ajoute les deux joueurs. À la fin de chaque partie, touche le type de victoire sous le nom du gagnant : Propagande (bannière au bout de la piste), Corruption (12 cartes dans ta zone) ou Hacking (tous les Virus adverses éliminés). En cas d'erreur, annule la dernière partie ou supprime-la depuis l'historique.</p>
    <button class="modal-ok" id="infoClose">Fermer</button>
  </div>
</div>
`;

export default function initSan(container) {
  container.innerHTML = MARKUP;

  const STORAGE_KEY = 'san-state-v1';

  function loadState() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (parsed && Array.isArray(parsed.players)) return parsed;
    } catch (e) {}
    return { players: [], log: [] };
  }
  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  const state = loadState();
  const scoreboard = container.querySelector('#scoreboard');
  const winnerGrid = container.querySelector('#winnerGrid');
  const confirmation = container.querySelector('#confirmation');
  const infoOverlay = container.querySelector('#infoOverlay');

  container.querySelector('#infoBtn').addEventListener('click', () => infoOverlay.classList.remove('hidden'));
  container.querySelector('#infoClose').addEventListener('click', () => infoOverlay.classList.add('hidden'));

  // Les victoires sont calculées depuis l'historique : supprimer une partie les corrige.
  const gamesHistory = createGamesHistory({
    container,
    button: container.querySelector('#gamesHistoryBtn'),
    storageKey: 'san-games-history-v1',
    showScores: false,
    onChange: () => { confirmation.textContent = ''; render(); }
  });

  const playerBoard = createPlayerBoard({
    container: scoreboard,
    getPlayers: () => state.players,
    getCurrentIndex: () => -1,
    setCurrentIndex: () => {},
    newPlayer: () => ({ score: 0 }),
    renderStat: (p) => `<p class="chip-extra">${p.score > 1 ? 'victoires' : 'victoire'}</p>`,
    beforeChange: () => {},
    afterChange: () => { saveState(); render(); }
  });

  function declareWinner(winner, victory) {
    const players = state.players.map((p) => ({ name: p.name, score: p.id === winner.id ? 1 : 0 }));
    gamesHistory.record(winner.name, players, winner.id, victory.label);
    confirmation.textContent = 'Partie enregistrée : ' + winner.name + ' a gagné par ' + victory.label + '.';
    render();
  }

  container.querySelector('#undoBtn').addEventListener('click', () => {
    if (gamesHistory.list().length === 0) return;
    gamesHistory.removeLast();
    confirmation.textContent = 'Dernière partie annulée.';
  });

  function render() {
    const games = gamesHistory.list();
    state.players.forEach((p) => { p.score = games.filter((g) => g.winnerId === p.id).length; });
    playerBoard.render();
    scoreboard.classList.toggle('full', state.players.length >= MAX_PLAYERS);

    const ready = state.players.length >= 2;
    container.querySelector('#winnerLabel').textContent = ready ? 'Qui a gagné, et comment ?' : 'Ajoute les 2 joueurs';
    winnerGrid.innerHTML = '';
    if (!ready) return;
    state.players.forEach((p) => {
      const block = document.createElement('section');
      block.className = 'winner-block';
      const title = document.createElement('h2');
      title.textContent = p.name;
      block.appendChild(title);
      const row = document.createElement('div');
      row.className = 'winner-row';
      VICTORIES.forEach((victory) => {
        const count = games.filter((g) => g.winnerId === p.id && g.detail === victory.label).length;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `winner-btn ${victory.id}`;
        btn.innerHTML = `<span class="v-icon">${victory.icon}</span><span class="v-label">${victory.label}</span><span class="v-count">${count}</span>`;
        btn.addEventListener('click', () => declareWinner(p, victory));
        row.appendChild(btn);
      });
      block.appendChild(row);
      winnerGrid.appendChild(block);
    });
  }

  render();
}
