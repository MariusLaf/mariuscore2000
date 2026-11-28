import { createPlayerBoard, attachLogToggle } from '../../shared/player-board.js';
import { createGamesHistory, pickLeader } from '../../shared/games-history.js';
import { ICONS } from '../../shared/icons.js';

const TOTAL_ROUNDS = 10;
const DECK_SIZE = 70; // 56 cartes couleur + 14 cartes spéciales (jeu classique, sans les cartes d'extension)

const MARKUP = `
<div class="wrap">
  <div class="brand">
    <h1>Skull King<span class="dot">.</span></h1>
    <div class="header-actions">
      <span class="round-chip" id="roundChip">Manche 1 / ${TOTAL_ROUNDS}</span>
      <button class="icon-btn-sm" id="rankBtn" title="Classement">${ICONS.trophy}</button>
      <button class="icon-btn-sm" id="gamesHistoryBtn" title="Historique des parties">${ICONS.history}</button>
      <button class="icon-btn-sm" id="rulesBtn" title="Règles du compteur">${ICONS.info}</button>
      <button class="icon-btn-sm" id="undoBtn" title="Annuler la dernière manche">${ICONS.undo}</button>
      <button class="icon-btn-sm" id="resetBtn" title="Remettre les scores à zéro">${ICONS.refresh}</button>
      <button class="icon-btn-sm danger" id="resetAllBtn" title="Tout réinitialiser">${ICONS.trash}</button>
    </div>
  </div>

  <div id="winnerZone"></div>
  <div class="scoreboard" id="scoreboard"></div>
  <div id="roundZone"></div>

  <button class="log-toggle" id="logToggle">▸ Historique</button>
  <div class="log" id="log"></div>
</div>

<div id="rulesOverlay" class="modal-overlay hidden">
  <div class="modal-card">
    <h3 class="modal-title">Règles du compteur</h3>
    <p class="modal-message">Chaque manche (1 à ${TOTAL_ROUNDS}), touche « + saisir » sous un joueur : annonce d'abord son <b>pari</b> (nombre de plis qu'il pense remporter), puis touche « Passer aux plis » une fois la manche jouée pour saisir le nombre de <b>plis réellement remportés</b>. Le pari annoncé reste affiché à côté du score pendant que la manche se joue.<br><br>
    <b>Pari 0 réussi</b> (0 pli) : +10 points par carte distribuée ce tour.<br>
    <b>Pari 0 raté</b> (≥1 pli) : −10 points par carte distribuée.<br>
    <b>Pari ≥1 réussi</b> (pile le bon nombre de plis) : +20 points par pli annoncé, plus les bonus de capture (14 couleur +10, 14 noir +20, sirène capturée par un pirate +20, pirate capturé par le Skull King +30, Skull King capturé par une sirène +40).<br>
    <b>Pari ≥1 raté</b> : −10 points par pli d'écart, aucun bonus.<br><br>
    La partie se joue en ${TOTAL_ROUNDS} manches ; le score le plus haut gagne. Modes avancés (Kraken, Baleine blanche, Butin) non pris en charge.</p>
    <button class="modal-ok" id="rulesClose">Fermer</button>
  </div>
</div>

<div id="sheetZone"></div>
<div id="modalZone"></div>
`;

export default function initSkullKing(container) {
  container.innerHTML = MARKUP;

  const STORAGE_KEY = 'skullking-state-v1';

  function freshState() {
    return { players: [], log: [], history: [], round: 1, entries: {}, gameRecorded: false };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && Array.isArray(parsed.players) ? parsed : null;
    } catch (e) { return null; }
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
    catch (e) { /* storage unavailable, continue silently */ }
  }

  let state = Object.assign(freshState(), loadState() || {});
  if (!state.entries || typeof state.entries !== 'object') state.entries = {};

  const scoreboard = container.querySelector('#scoreboard');
  const roundZone = container.querySelector('#roundZone');
  const sheetZone = container.querySelector('#sheetZone');
  const winnerZoneEl = container.querySelector('#winnerZone');
  const logEl = container.querySelector('#log');
  const roundChip = container.querySelector('#roundChip');
  const rulesOverlay = container.querySelector('#rulesOverlay');

  container.querySelector('#rulesBtn').addEventListener('click', () => rulesOverlay.classList.remove('hidden'));
  container.querySelector('#rulesClose').addEventListener('click', () => rulesOverlay.classList.add('hidden'));

  const gamesHistory = createGamesHistory({
    container,
    button: container.querySelector('#gamesHistoryBtn'),
    storageKey: 'skullking-games-history-v1'
  });

  function escapeAttr(s) { return String(s).replace(/"/g, '&quot;'); }
  function fmtDelta(n) { return (n >= 0 ? '+' : '') + n; }
  function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }

  // Au-delà de 7 joueurs, le paquet de 70 cartes ne suffit plus pour distribuer
  // autant de cartes que le numéro de la manche (voir règles, "Mise en place").
  function cardsForRound(round, playerCount) {
    if (playerCount <= 0) return round;
    const maxPerRound = Math.floor(DECK_SIZE / playerCount);
    return clamp(round, 1, Math.max(1, maxPerRound));
  }

  function showRanking() {
    const modalZone = container.querySelector('#modalZone');
    const sorted = state.players.slice().sort((a, b) => b.score - a.score);
    const medals = ['🥇', '🥈', '🥉'];
    let rank = 0;
    const rows = sorted.map((p, i) => {
      if (i === 0 || p.score !== sorted[i - 1].score) rank = i + 1; // ex æquo : même rang
      return `<div class="rank-row${i === 0 ? ' first' : ''}">
        <span class="rank-pos">${medals[rank - 1] || rank}</span>
        <span class="rank-name">${escapeAttr(p.name)}</span>
        <span class="rank-score">${p.score}</span>
      </div>`;
    }).join('');
    modalZone.innerHTML = `
      <div class="modal-overlay" id="modalOverlay">
        <div class="modal-box">
          <h3 class="modal-title">Classement</h3>
          ${rows || '<p>Aucun joueur.</p>'}
          <div class="modal-actions"><button class="modal-cancel" id="modalCancel">Fermer</button></div>
        </div>
      </div>`;
    container.querySelector('#modalCancel').onclick = () => { modalZone.innerHTML = ''; };
    container.querySelector('#modalOverlay').addEventListener('click', (e) => {
      if (e.target.id === 'modalOverlay') modalZone.innerHTML = '';
    });
  }
  container.querySelector('#rankBtn').addEventListener('click', showRanking);

  function showConfirm(message, onConfirm) {
    const modalZone = container.querySelector('#modalZone');
    modalZone.innerHTML = `
      <div class="modal-overlay" id="modalOverlay">
        <div class="modal-box">
          <p>${message}</p>
          <div class="modal-actions">
            <button class="modal-cancel" id="modalCancel">Annuler</button>
            <button class="modal-confirm" id="modalConfirm">Confirmer</button>
          </div>
        </div>
      </div>
    `;
    container.querySelector('#modalCancel').onclick = () => { modalZone.innerHTML = ''; };
    container.querySelector('#modalOverlay').addEventListener('click', (e) => {
      if (e.target.id === 'modalOverlay') modalZone.innerHTML = '';
    });
    container.querySelector('#modalConfirm').onclick = () => { modalZone.innerHTML = ''; onConfirm(); };
  }

  function pushHistorySnapshot() {
    state.history = state.history || [];
    state.history.push(JSON.stringify({
      players: state.players, log: state.log,
      round: state.round, entries: state.entries, gameRecorded: state.gameRecorded
    }));
    if (state.history.length > 20) state.history.shift();
  }

  function undo() {
    if (!state.history || state.history.length === 0) return;
    const prev = JSON.parse(state.history.pop());
    Object.assign(state, prev);
    saveState();
    render();
  }

  function entryFor(id) {
    const defaults = {
      bid: 0, bidTouched: false, bidConfirmed: false,
      tricks: 0, tricksTouched: false, tricksConfirmed: false,
      bonus14: 0, bonus14Black: false, mermaid: 0, pirate: 0, skullking: false
    };
    if (!state.entries[id]) state.entries[id] = {};
    const e = state.entries[id];
    Object.keys(defaults).forEach((k) => { if (e[k] === undefined) e[k] = defaults[k]; });
    return e;
  }

  function isBidSet(e) { return e.bidConfirmed || e.bidTouched; }
  function isDone(e) { return e.tricksConfirmed || e.tricksTouched; }
  function doneCount() { return state.players.filter((p) => isDone(entryFor(p.id))).length; }
  function bidSuccess(e) { return e.tricks === e.bid; }

  function roundScore(e, cards) {
    if (!bidSuccess(e)) {
      if (e.bid === 0) return -10 * cards;
      return -10 * Math.abs(e.tricks - e.bid);
    }
    if (e.bid === 0) return 10 * cards;
    return 20 * e.bid
      + e.bonus14 * 10
      + (e.bonus14Black ? 20 : 0)
      + e.mermaid * 20
      + e.pirate * 30
      + (e.skullking ? 40 : 0);
  }

  function addLog(text) {
    state.log.unshift({ text });
    if (state.log.length > 40) state.log.length = 40;
  }

  function validateRound() {
    if (state.players.length === 0 || state.round > TOTAL_ROUNDS) return;
    pushHistorySnapshot();
    const cards = cardsForRound(state.round, state.players.length);
    const parts = [];
    state.players.forEach((p) => {
      const e = entryFor(p.id);
      const total = roundScore(e, cards);
      p.score += total;
      p.rounds += 1;
      parts.push(`${p.name} ${bidSuccess(e) ? '✓' : '✗'} pari ${e.bid}/${e.tricks} ${fmtDelta(total)}`);
    });
    addLog(`Manche ${state.round} — ${parts.join(', ')}`);
    state.round += 1;
    state.entries = {};
    if (!state.gameRecorded && state.round > TOTAL_ROUNDS) {
      const winner = pickLeader(state.players);
      if (winner) {
        state.gameRecorded = true;
        gamesHistory.record(winner.name, state.players);
      }
    }
    saveState();
    render();
  }

  function winnerIfOver() {
    if (state.round <= TOTAL_ROUNDS || state.players.length === 0) return null;
    return pickLeader(state.players);
  }

  function maybeRecordUnfinishedGame() {
    if (state.gameRecorded) return;
    if (!state.players.some((p) => p.score !== 0 || p.rounds > 0)) return;
    gamesHistory.record(pickLeader(state.players).name, state.players);
  }

  function resetGame() {
    if (state.players.length === 0) return;
    showConfirm('Démarrer une nouvelle partie ? Les scores actuels seront remis à zéro.', () => {
      maybeRecordUnfinishedGame();
      pushHistorySnapshot();
      state.players.forEach((p) => { p.score = 0; p.rounds = 0; });
      state.log = [];
      state.round = 1;
      state.entries = {};
      state.gameRecorded = false;
      saveState();
      render();
    });
  }

  function resetAll() {
    showConfirm('Tout réinitialiser ? Les joueurs seront supprimés et il faudra recommencer la partie de zéro.', () => {
      maybeRecordUnfinishedGame();
      state = freshState();
      saveState();
      render();
    });
  }

  const playerBoard = createPlayerBoard({
    container: scoreboard,
    getPlayers: () => state.players,
    getCurrentIndex: () => -1, // pas de joueur actif : tout le monde parie en même temps
    setCurrentIndex: () => {},
    newPlayer: () => ({ score: 0, rounds: 0 }),
    renderStat: (p) => {
      if (state.round > TOTAL_ROUNDS) return '';
      const e = entryFor(p.id);
      const bidSet = isBidSet(e);
      const done = isDone(e);
      const success = bidSuccess(e);
      const cards = cardsForRound(state.round, state.players.length);
      const bidBadge = bidSet ? `<div class="chip-bid">Pari : ${e.bid}</div>` : '';
      const label = done
        ? (success ? '✓ ' : '✗ ') + fmtDelta(roundScore(e, cards))
        : (bidSet ? '+ saisir plis' : '+ saisir');
      return `${bidBadge}<button type="button" class="chip-entry${done ? ' has-entry' : ''}${done && success ? ' is-hit' : ''}${done && !success ? ' is-miss' : ''}${p.id === sheetId ? ' editing' : ''}" data-entry="${p.id}">${label}</button>`;
    },
    beforeChange: () => pushHistorySnapshot(),
    afterChange: () => { saveState(); render(); }
  });

  let sheetId = null;   // player whose entry sheet is open
  let sheetView = 'bid'; // 'bid' | 'tricks', sub-step of the open sheet

  function openSheet(id) {
    sheetId = id;
    sheetView = isBidSet(entryFor(id)) ? 'tricks' : 'bid';
    renderSheet();
  }

  function renderRoundZone() {
    if (state.players.length === 0) {
      roundZone.innerHTML = '<div class="empty">Ajoute un joueur pour commencer la partie 👇</div>';
      return;
    }
    if (state.round > TOTAL_ROUNDS) {
      roundZone.innerHTML = '<div class="empty">Partie terminée — lance une nouvelle partie 🔄</div>';
      return;
    }
    const cards = cardsForRound(state.round, state.players.length);
    roundZone.innerHTML = `
      <div class="round-title">Manche ${state.round} / ${TOTAL_ROUNDS} · ${cards} pli${cards > 1 ? 's' : ''}</div>
      <div class="main-actions">
        <button class="btn btn-validate" id="validateBtn">Valider la manche · ${doneCount()}/${state.players.length}</button>
      </div>
    `;
    container.querySelector('#validateBtn').onclick = validateRound;
  }

  function closeSheet() {
    sheetId = null;
    sheetZone.innerHTML = '';
    saveState();
    render();
  }

  function nextPlayerId(id) {
    const i = state.players.findIndex((p) => p.id === id);
    return i >= 0 && i + 1 < state.players.length ? state.players[i + 1].id : null;
  }

  function stepperRow(label, key, value, min, max, suffix) {
    return `<div class="field-row">
      <span class="field-label">${label}</span>
      <div class="stepper">
        <button class="step-btn" data-step="${key}:-1">−</button>
        <span class="stepper-value">${value}${suffix || ''}</span>
        <button class="step-btn" data-step="${key}:1">+</button>
      </div>
    </div>`;
  }

  function toggleRow(label, key, on, bonusText) {
    return `<div class="field-row">
      <span class="field-label">${label}</span>
      <button class="toggle toggle-bonus${on ? ' on' : ''}" data-toggle="${key}">${bonusText}</button>
    </div>`;
  }

  function renderBidView(p, e, cards) {
    return `
      <div class="sheet-total">${e.bid}</div>
      <div class="sheet-count">plis annoncés sur ${cards}</div>

      ${stepperRow('Pari (plis annoncés)', 'bid', e.bid, 0, cards)}

      <div class="sheet-actions">
        <button class="btn btn-validate" id="nextStepBtn">Passer aux plis ›</button>
      </div>
    `;
  }

  function renderTricksView(p, e, cards, next) {
    const success = bidSuccess(e);
    const total = roundScore(e, cards);
    const showBonus = e.bid > 0 && success;
    let countText = `Pari annoncé : ${e.bid} pli${e.bid > 1 ? 's' : ''}`;
    if (isDone(e)) countText = success ? '✓ pari réussi' : `✗ pari raté (écart de ${Math.abs(e.tricks - e.bid)})`;

    return `
      <div class="sheet-total${success ? '' : ' is-miss'}">${fmtDelta(total)}</div>
      <div class="sheet-count">${countText}</div>

      ${stepperRow('Plis remportés', 'tricks', e.tricks, 0, cards)}

      ${showBonus ? `
        <div class="bonus-section">
          <div class="bonus-title">Bonus de capture (pari réussi)</div>
          ${stepperRow('14 couleur capturés', 'bonus14', e.bonus14, 0, 3)}
          ${toggleRow('14 noir (atout) capturé', 'bonus14Black', e.bonus14Black, '+20')}
          ${stepperRow('Sirène(s) capturée(s) par un pirate', 'mermaid', e.mermaid, 0, 2)}
          ${stepperRow('Pirate(s) capturé(s) par le Skull King', 'pirate', e.pirate, 0, 5)}
          ${toggleRow('Skull King capturé par une sirène', 'skullking', e.skullking, '+40')}
        </div>
      ` : ''}

      <div class="sheet-actions">
        <button class="btn btn-ghost" id="backStepBtn">‹ Revoir le pari</button>
        <button class="btn btn-validate" id="okBtn">${next ? 'Suivant ›' : 'OK'}</button>
      </div>
    `;
  }

  function renderSheet() {
    const p = state.players.find((pl) => pl.id === sheetId);
    if (!p) { sheetZone.innerHTML = ''; return; }
    const e = entryFor(p.id);
    const next = nextPlayerId(p.id);
    const cards = cardsForRound(state.round, state.players.length);
    const refresh = () => { saveState(); renderSheet(); };
    renderScoreboard();
    const doneBtn = roundZone.querySelector('#validateBtn');
    if (doneBtn) doneBtn.textContent = `Valider la manche · ${doneCount()}/${state.players.length}`;

    sheetZone.innerHTML = `
      <div class="sheet-overlay" id="sheetOverlay">
        <div class="sheet">
          <div class="sheet-players">
            ${state.players.map((pl) => {
              const pe = entryFor(pl.id);
              return `<button class="sp${pl.id === p.id ? ' cur' : ''}${isDone(pe) ? ' done' : ''}" data-goto="${pl.id}">${isDone(pe) ? '✓ ' : ''}${escapeAttr(pl.name)}</button>`;
            }).join('')}
          </div>
          <div class="sheet-top">
            <span class="sheet-player">${escapeAttr(p.name)}</span>
            <button class="sheet-clear" id="sheetClear" title="Remettre à 0">↺</button>
          </div>
          ${sheetView === 'bid' ? renderBidView(p, e, cards) : renderTricksView(p, e, cards, next)}
        </div>
      </div>`;

    sheetZone.querySelector('#sheetOverlay').addEventListener('click', (ev) => {
      if (ev.target.id === 'sheetOverlay') closeSheet();
    });
    sheetZone.querySelectorAll('[data-goto]').forEach((b) => {
      b.onclick = () => { saveState(); openSheet(b.getAttribute('data-goto')); };
    });
    const cur = sheetZone.querySelector('.sp.cur');
    if (cur) cur.scrollIntoView({ inline: 'center', block: 'nearest' });

    sheetZone.querySelector('#sheetClear').onclick = () => {
      if (sheetView === 'bid') Object.assign(e, { bid: 0, bidTouched: false, bidConfirmed: false });
      else Object.assign(e, { tricks: 0, tricksTouched: false, tricksConfirmed: false, bonus14: 0, bonus14Black: false, mermaid: 0, pirate: 0, skullking: false });
      refresh();
    };

    const stepLimits = { bid: [0, cards], tricks: [0, cards], bonus14: [0, 3], mermaid: [0, 2], pirate: [0, 5] };
    sheetZone.querySelectorAll('[data-step]').forEach((b) => {
      b.onclick = () => {
        const [key, delta] = b.getAttribute('data-step').split(':');
        const [min, max] = stepLimits[key];
        e[key] = clamp(e[key] + parseInt(delta, 10), min, max);
        if (key === 'bid') e.bidTouched = true; else e.tricksTouched = true;
        refresh();
      };
    });
    sheetZone.querySelectorAll('[data-toggle]').forEach((b) => {
      b.onclick = () => {
        const key = b.getAttribute('data-toggle');
        e[key] = !e[key];
        e.tricksTouched = true;
        refresh();
      };
    });

    const nextStepBtn = sheetZone.querySelector('#nextStepBtn');
    if (nextStepBtn) nextStepBtn.onclick = () => {
      e.bidConfirmed = true;
      e.bidTouched = true;
      sheetView = 'tricks';
      refresh();
    };
    const backStepBtn = sheetZone.querySelector('#backStepBtn');
    if (backStepBtn) backStepBtn.onclick = () => { sheetView = 'bid'; refresh(); };
    const okBtn = sheetZone.querySelector('#okBtn');
    if (okBtn) okBtn.onclick = () => {
      e.tricksConfirmed = true;
      e.tricksTouched = true;
      saveState();
      if (next) openSheet(next); else closeSheet();
    };
  }

  // Re-render the tiles and rebind their "saisir" buttons (also called live while the sheet is open)
  function renderScoreboard() {
    playerBoard.render();
    scoreboard.querySelectorAll('[data-entry]').forEach((btn) => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        openSheet(btn.getAttribute('data-entry'));
      });
    });
  }

  function render() {
    if (sheetId) renderSheet();
    const winner = winnerIfOver();
    winnerZoneEl.innerHTML = winner
      ? `<div class="winner-banner">🏴‍☠️ ${escapeAttr(winner.name)} gagne avec ${winner.score} points !</div>`
      : '';
    roundChip.textContent = state.round > TOTAL_ROUNDS ? 'Partie terminée' : `Manche ${state.round} / ${TOTAL_ROUNDS}`;

    renderScoreboard();
    renderRoundZone();

    logEl.innerHTML = (state.log || []).slice(0, 12).map((entry) =>
      `<div class="log-item"><span><b>${escapeAttr(entry.text)}</b></span></div>`
    ).join('');
  }

  container.querySelector('#resetBtn').onclick = resetGame;
  container.querySelector('#resetAllBtn').onclick = resetAll;
  container.querySelector('#undoBtn').onclick = undo;
  attachLogToggle(container.querySelector('#logToggle'), logEl, 'Historique');

  render();
}
