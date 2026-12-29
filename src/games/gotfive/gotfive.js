import { createPlayerBoard } from '../../shared/player-board.js';
import { createGamesHistory } from '../../shared/games-history.js';
import { ICONS } from '../../shared/icons.js';

const MAX_PLAYERS = 4;

const MARKUP = `
<div class="wrap">
  <div class="brand">
    <h1>Got Five<span class="dot">!</span></h1>
    <div class="header-actions">
      <button class="icon-btn-sm" id="gamesHistoryBtn" title="Historique des parties">${ICONS.history}</button>
      <button class="icon-btn-sm" id="infoBtn" title="Comment ça marche">${ICONS.info}</button>
      <button class="icon-btn-sm" id="undoBtn" title="Annuler la dernière partie">${ICONS.undo}</button>
    </div>
  </div>

  <div class="scoreboard" id="scoreboard"></div>

  <p class="section-label" id="winnerLabel"></p>
  <div class="winner-grid" id="winnerGrid"></div>
  <p class="section-label" id="confirmation"></p>
</div>

<div id="infoOverlay" class="modal-overlay hidden">
  <div class="modal-card">
    <h3 class="modal-title">Comment ça marche</h3>
    <p class="modal-message">Ajoute les joueurs (4 au maximum). À la fin de chaque partie, touche le nom du gagnant : la victoire est comptée et la partie entre dans l'historique. En cas d'erreur, annule la dernière partie ou supprime-la depuis l'historique.</p>
    <button class="modal-ok" id="infoClose">Fermer</button>
  </div>
</div>
`;

export default function initGotFive(container) {
  container.innerHTML = MARKUP;

  const STORAGE_KEY = 'gotfive-state-v1';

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
    storageKey: 'gotfive-games-history-v1',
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

  function declareWinner(winner) {
    const players = state.players.map((p) => ({ name: p.name, score: p.id === winner.id ? 1 : 0 }));
    gamesHistory.record(winner.name, players, winner.id);
    confirmation.textContent = 'Partie enregistrée : ' + winner.name + ' a gagné.';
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
    container.querySelector('#winnerLabel').textContent = ready ? 'Qui a gagné la partie ?' : 'Ajoute au moins 2 joueurs';
    winnerGrid.innerHTML = '';
    if (!ready) return;
    state.players.forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'winner-btn';
      btn.textContent = p.name;
      btn.addEventListener('click', () => declareWinner(p));
      winnerGrid.appendChild(btn);
    });
  }

  render();
}
