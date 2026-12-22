import { createPlayerBoard, attachLogToggle } from '../../shared/player-board.js';
import { createGamesHistory, pickLeader } from '../../shared/games-history.js';
import { ICONS } from '../../shared/icons.js';

const TARGET = 200;
const FLIP7_BONUS = 15;

const MARKUP = `
<div class="wrap">
  <div class="brand">
    <h1>Vengeance<span class="dot">.</span></h1>
    <div class="header-actions">
      <span class="round-chip" id="roundChip">Manche 1</span>
      <button class="icon-btn-sm" id="rankBtn" title="Classement">${ICONS.trophy}</button>
      <button class="icon-btn-sm" id="gamesHistoryBtn" title="Historique des parties">${ICONS.history}</button>
      <button class="icon-btn-sm" id="rulesBtn" title="Règles du compteur">${ICONS.info}</button>
      <button class="icon-btn-sm" id="undoBtn" title="Annuler la dernière manche">${ICONS.undo}</button>
      <button class="icon-btn-sm" id="resetBtn" title="Remettre les scores à zéro">${ICONS.refresh}</button>
      <button class="icon-btn-sm danger" id="resetAllBtn" title="Tout réinitialiser">${ICONS.trash}</button>
    </div>
  </div>

  <button type="button" class="toggle brutal-toggle" id="brutalBtn"></button>
  <div id="winnerZone"></div>
  <div class="scoreboard" id="scoreboard"></div>
  <div id="roundZone"></div>

  <button class="log-toggle" id="logToggle">▸ Historique</button>
  <div class="log" id="log"></div>
</div>

<div id="rulesOverlay" class="modal-overlay hidden">
  <div class="modal-card">
    <h3 class="modal-title">Règles du compteur</h3>
    <p class="modal-message">Chaque manche, touche « + saisir » sous le joueur puis les cartes devant lui, ou saisis son total (onglet Manuel). Calcul : somme des Nombres, puis ÷2 (arrondi en dessous), puis les malus, puis +15 pour un Flip 7. Le Zéro met la manche à 0 sauf Flip 7. Le 🍀13 est le deuxième 13 permis par le Lucky 13. Après un Unlucky 7, ne sélectionne que les cartes encore devant le joueur. Mode Brutal : une manche peut être négative, un joueur raté peut recevoir des malus, et le Flip 7 permet de prendre +15 ou de retirer 15 à un autre. La partie se termine à la fin de la manche où quelqu'un atteint 200 points.</p>
    <button class="modal-ok" id="rulesClose">Fermer</button>
  </div>
</div>

<div id="sheetZone"></div>
<div id="modalZone"></div>
`;

export default function initFlip7v(container) {
  container.innerHTML = MARKUP;

  const STORAGE_KEY = 'flip7v-state-v1';

  function freshState() {
    return { players: [], log: [], history: [], currentIndex: 0, round: 1, entries: {}, gameRecorded: false, brutal: false };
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
  const brutalBtn = container.querySelector('#brutalBtn');

  container.querySelector('#rulesBtn').addEventListener('click', () => rulesOverlay.classList.remove('hidden'));
  container.querySelector('#rulesClose').addEventListener('click', () => rulesOverlay.classList.add('hidden'));

  const gamesHistory = createGamesHistory({
    container,
    button: container.querySelector('#gamesHistoryBtn'),
    storageKey: 'flip7v-games-history-v1'
  });

  function showRanking() {
    const modalZone = container.querySelector('#modalZone');
    const sorted = state.players.slice().sort((a, b) => b.score - a.score);
    const medals = ['🥇', '🥈', '🥉'];
    let rank = 0;
    const rows = sorted.map((p, i) => {
      if (i === 0 || p.score !== sorted[i - 1].score) rank = i + 1; // ex æquo : même rang
      const left = Math.max(0, TARGET - p.score);
      return `<div class="rank-row${i === 0 ? ' first' : ''}">
        <span class="rank-pos">${medals[rank - 1] || rank}</span>
        <span class="rank-name">${escapeAttr(p.name)}</span>
        <span class="rank-left">${left > 0 ? left + ' restants' : 'objectif atteint'}</span>
        <span class="rank-score">${p.score}</span>
      </div>`;
    }).join('');
    modalZone.innerHTML = `
      <div class="modal-overlay" id="modalOverlay">
        <div class="modal-box">
          <h3 class="modal-title">Classement — objectif ${TARGET}</h3>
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

  function escapeAttr(s) { return String(s).replace(/"/g, '&quot;'); }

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
      players: state.players, log: state.log, currentIndex: state.currentIndex,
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

  const MODS = [2, 4, 6, 8, 10];
  const L13 = '13b'; // second 13 (Lucky 13)

  function entryFor(id) {
    // Fill missing fields in place: callers keep a reference to the returned object
    const defaults = { mode: 'cards', nums: [], mods: [], half: false, bust: false, pts: 0, flip7: false, steal: null, confirmed: false };
    if (!state.entries[id]) state.entries[id] = {};
    const e = state.entries[id];
    Object.keys(defaults).forEach((k) => { if (e[k] === undefined) e[k] = defaults[k]; });
    return e;
  }

  function isDone(e) {
    return e.confirmed || e.bust || e.nums.length > 0 || e.mods.length > 0 || e.half || e.pts !== 0 || e.flip7;
  }

  function doneCount() { return state.players.filter((p) => isDone(entryFor(p.id))).length; }

  function isFlip7(e) { return !e.bust && (e.mode === 'cards' ? e.nums.length >= 7 : e.flip7); }

  const valueOf = (n) => (n === L13 ? 13 : n);

  function clamp(v) { return state.brutal ? v : Math.max(0, v); }

  // Player who loses 15 points because of this Flip 7 (mode Brutal only)
  function stealTarget(e) {
    if (!state.brutal || !isFlip7(e)) return null;
    return state.players.find((p) => p.id === e.steal) || null;
  }

  function entryTotal(e) {
    const bonus = isFlip7(e) && !stealTarget(e) ? FLIP7_BONUS : 0;
    const malus = e.mods.reduce((a, n) => a + n, 0);
    // A busted player only scores (negative) modifiers in Brutal mode
    if (e.bust) return clamp(0 - malus);
    if (e.mode === 'manual') return clamp(e.pts) + bonus;
    if (e.nums.includes(0) && !isFlip7(e)) return clamp(0 - malus);
    let sum = e.nums.reduce((a, n) => a + valueOf(n), 0);
    if (e.half) sum = Math.floor(sum / 2);
    return clamp(sum - malus) + bonus;
  }

  // Points removed from a player by other players' Flip 7
  function penaltyFor(id) {
    return state.players.reduce((total, p) => {
      const target = stealTarget(entryFor(p.id));
      return total + (target && target.id === id && p.id !== id ? FLIP7_BONUS : 0);
    }, 0);
  }

  const roundTotal = (p) => entryTotal(entryFor(p.id)) - penaltyFor(p.id);
  const signed = (v) => (v < 0 ? '−' + Math.abs(v) : '+' + v);

  function addLog(text, delta) {
    state.log.unshift({ text, delta });
    if (state.log.length > 40) state.log.length = 40;
  }

  function validateRound() {
    if (state.players.length === 0) return;
    pushHistorySnapshot();
    const parts = [];
    const totals = state.players.map(roundTotal); // computed before entries change
    state.players.forEach((p, i) => {
      const e = entryFor(p.id);
      const total = totals[i];
      p.score += total;
      if (!state.brutal) p.score = Math.max(0, p.score);
      p.rounds += 1;
      if (e.bust) p.busts += 1;
      if (isFlip7(e)) p.flips += 1;
      parts.push(`${p.name} ${e.bust ? 'raté ' + (total ? signed(total) : '') : (isFlip7(e) ? 'Flip 7 ' : '') + signed(total)}`.trim());
    });
    addLog(`Manche ${state.round} — ${parts.join(', ')}`, 0);
    state.round += 1;
    state.entries = {};
    if (!state.gameRecorded) {
      const winner = bestAtOrAboveTarget();
      if (winner) {
        state.gameRecorded = true;
        gamesHistory.record(winner.name, state.players);
      }
    }
    saveState();
    render();
    showRanking();
  }

  function bestAtOrAboveTarget() {
    const reached = state.players.filter((p) => p.score >= TARGET);
    if (reached.length === 0) return null;
    return reached.reduce((a, b) => (b.score > a.score ? b : a));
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
      state.players.forEach((p) => { p.score = 0; p.rounds = 0; p.busts = 0; p.flips = 0; });
      state.log = [];
      state.currentIndex = 0;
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
    getCurrentIndex: () => -1, // pas de joueur actif à Flip 7
    setCurrentIndex: () => {},
    newPlayer: () => ({ score: 0, rounds: 0, busts: 0, flips: 0 }),
    renderStat: (p) => {
      const e = entryFor(p.id);
      const done = isDone(e);
      const total = roundTotal(p);
      const label = e.bust ? '✗ Raté' + (total ? ' ' + signed(total) : '')
        : done ? (isFlip7(e) ? '⭐ ' : '✓ ') + signed(total)
        : total ? '+ saisir (' + signed(total) + ')' : '+ saisir';
      return `<button type="button" class="chip-entry${e.bust ? ' is-bust' : ''}${isFlip7(e) ? ' is-flip' : ''}${done ? ' has-entry' : ''}${p.id === sheetId ? ' editing' : ''}" data-entry="${p.id}">${label}</button>`;
    },
    beforeChange: () => pushHistorySnapshot(),
    afterChange: () => { saveState(); render(); }
  });

  let sheetId = null; // player whose card sheet is open

  function renderRoundZone() {
    if (state.players.length === 0) {
      roundZone.innerHTML = '<div class="empty">Ajoute un joueur pour commencer la partie 👇</div>';
      return;
    }
    roundZone.innerHTML = `
      <div class="round-title">Manche ${state.round}</div>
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

  function renderSheet() {
    const p = state.players.find((pl) => pl.id === sheetId);
    if (!p) { sheetZone.innerHTML = ''; return; }
    const e = entryFor(p.id);
    const manual = e.mode === 'manual';
    const next = nextPlayerId(p.id);
    const total = roundTotal(p);
    const others = state.players.filter((pl) => pl.id !== p.id);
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
              return `<button class="sp${pl.id === p.id ? ' cur' : ''}${isDone(pe) ? ' done' : ''}${pe.bust ? ' bust' : ''}" data-goto="${pl.id}">${isDone(pe) ? (pe.bust ? '✗ ' : '✓ ') : ''}${escapeAttr(pl.name)}</button>`;
            }).join('')}
          </div>
          <div class="sheet-top">
            <span class="sheet-player">${escapeAttr(p.name)}</span>
            <div class="sheet-tabs">
              <button class="sheet-tab${manual ? '' : ' on'}" data-mode="cards">Cartes</button>
              <button class="sheet-tab${manual ? ' on' : ''}" data-mode="manual">Manuel</button>
            </div>
            <button class="sheet-clear" id="sheetClear" title="Effacer">↺</button>
          </div>
          <div class="sheet-total">${total}</div>
          <div class="sheet-count">${e.bust ? 'Raté' : isFlip7(e) ? '⭐ Flip 7 !' : manual ? '&nbsp;' : e.nums.includes(0) ? 'Zéro : 0 sauf Flip 7 · ' + e.nums.length + '/7' : e.nums.length + '/7 cartes'}${penaltyFor(p.id) ? ' · −' + penaltyFor(p.id) + ' (Flip 7 adverse)' : ''}</div>
          ${state.brutal && isFlip7(e) && others.length ? `
            <div class="steal-row">
              <button class="toggle${stealTarget(e) ? '' : ' on'}" data-steal="">+15 pour moi</button>
              ${others.map((o) => `<button class="toggle${e.steal === o.id ? ' on' : ''}" data-steal="${o.id}">−15 à ${escapeAttr(o.name)}</button>`).join('')}
            </div>` : ''}
          ${manual ? `
            <div class="manual">
              <button class="step-btn" data-step="-1">−</button>
              <input class="pts-input" type="number" inputmode="numeric" ${state.brutal ? '' : 'min="0"'} value="${e.pts}">
              <button class="step-btn" data-step="1">+</button>
              <button class="toggle toggle-flip${e.flip7 ? ' on' : ''}" id="manualFlip">Flip 7 +${FLIP7_BONUS}</button>
            </div>
            <div class="manual-quick">${[5, 10, 20].map((v) => `<button class="toggle" data-add="${v}">+${v}</button>`).join('')}</div>
          ` : `
            <div class="num-grid">
              ${[0,1,2,3,4,5,6,7,8,9,10,11,12,13,L13].map((n) => `<button class="num${e.nums.includes(n) ? ' on' : ''}" data-num="${n}">${n === L13 ? '🍀13' : n}</button>`).join('')}
            </div>
            <div class="mod-row">
              ${MODS.map((m) => `<button class="mod${e.mods.includes(m) ? ' on' : ''}" data-mod="${m}">−${m}</button>`).join('')}
              <button class="mod${e.half ? ' on' : ''}" id="halfBtn">÷2</button>
            </div>
          `}
          <div class="sheet-actions">
            <button class="btn btn-bust${e.bust ? ' on' : ''}" id="bustBtn">Raté</button>
            <button class="btn btn-validate" id="okBtn">${next ? 'Suivant ›' : 'OK'}</button>
          </div>
        </div>
      </div>`;

    sheetZone.querySelector('#sheetOverlay').addEventListener('click', (ev) => {
      if (ev.target.id === 'sheetOverlay') closeSheet();
    });
    sheetZone.querySelectorAll('[data-goto]').forEach((b) => {
      b.onclick = () => { saveState(); sheetId = b.getAttribute('data-goto'); renderSheet(); };
    });
    const cur = sheetZone.querySelector('.sp.cur');
    if (cur) cur.scrollIntoView({ inline: 'center', block: 'nearest' });
    sheetZone.querySelectorAll('[data-mode]').forEach((b) => {
      b.onclick = () => { e.mode = b.getAttribute('data-mode'); refresh(); };
    });
    sheetZone.querySelector('#sheetClear').onclick = () => {
      Object.assign(e, { nums: [], mods: [], half: false, bust: false, pts: 0, flip7: false, steal: null, confirmed: false });
      refresh();
    };
    sheetZone.querySelectorAll('[data-num]').forEach((b) => {
      b.onclick = () => {
        const raw = b.getAttribute('data-num');
        const n = raw === L13 ? L13 : parseInt(raw, 10);
        e.bust = false;
        e.nums = e.nums.includes(n) ? e.nums.filter((x) => x !== n) : e.nums.concat(n);
        refresh();
      };
    });
    sheetZone.querySelectorAll('[data-mod]').forEach((b) => {
      b.onclick = () => {
        const m = parseInt(b.getAttribute('data-mod'), 10);
        if (!state.brutal) e.bust = false;
        e.mods = e.mods.includes(m) ? e.mods.filter((x) => x !== m) : e.mods.concat(m);
        refresh();
      };
    });
    const half = sheetZone.querySelector('#halfBtn');
    if (half) half.onclick = () => { e.bust = false; e.half = !e.half; refresh(); };
    sheetZone.querySelectorAll('[data-steal]').forEach((b) => {
      b.onclick = () => { e.steal = b.getAttribute('data-steal') || null; refresh(); };
    });
    sheetZone.querySelectorAll('[data-step]').forEach((b) => {
      b.onclick = () => { e.bust = false; e.pts = clamp(e.pts + parseInt(b.getAttribute('data-step'), 10)); refresh(); };
    });
    sheetZone.querySelectorAll('[data-add]').forEach((b) => {
      b.onclick = () => { e.bust = false; e.pts += parseInt(b.getAttribute('data-add'), 10); refresh(); };
    });
    const input = sheetZone.querySelector('.pts-input');
    if (input) input.addEventListener('change', (ev) => { e.bust = false; e.pts = clamp(parseInt(ev.target.value, 10) || 0); refresh(); });
    const mf = sheetZone.querySelector('#manualFlip');
    if (mf) mf.onclick = () => { e.bust = false; e.flip7 = !e.flip7; refresh(); };

    // Raté = 0 pt and jump straight to the next player
    sheetZone.querySelector('#bustBtn').onclick = () => {
      e.bust = !e.bust;
      e.confirmed = e.bust;
      saveState();
      // In Brutal mode stay on the player: he can still receive modifiers
      if (e.bust && !state.brutal && next) { sheetId = next; renderSheet(); }
      else if (e.bust && !state.brutal) closeSheet();
      else renderSheet();
    };
    sheetZone.querySelector('#okBtn').onclick = () => {
      e.confirmed = true;
      saveState();
      if (next) { sheetId = next; renderSheet(); } else closeSheet();
    };
  }

  // Re-render the tiles and rebind their "saisir" buttons (also called live while the sheet is open)
  function renderScoreboard() {
    playerBoard.render();
    scoreboard.querySelectorAll('[data-entry]').forEach((btn) => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        sheetId = btn.getAttribute('data-entry');
        renderSheet();
      });
    });
  }

  function render() {
    if (sheetId) renderSheet();
    const winner = state.players.length ? bestAtOrAboveTarget() : null;
    winnerZoneEl.innerHTML = winner
      ? `<div class="winner-banner">🎉 ${escapeAttr(winner.name)} gagne avec ${winner.score} points !</div>`
      : '';
    roundChip.textContent = 'Manche ' + state.round;
    brutalBtn.classList.toggle('on', state.brutal);
    brutalBtn.textContent = state.brutal ? '🔥 Mode Brutal activé' : 'Mode Brutal désactivé';

    renderScoreboard();
    renderRoundZone();

    logEl.innerHTML = (state.log || []).slice(0, 12).map((entry) =>
      `<div class="log-item"><span><b>${escapeAttr(entry.text)}</b></span></div>`
    ).join('');
  }

  brutalBtn.onclick = () => { state.brutal = !state.brutal; saveState(); render(); };
  container.querySelector('#resetBtn').onclick = resetGame;
  container.querySelector('#resetAllBtn').onclick = resetAll;
  container.querySelector('#undoBtn').onclick = undo;
  attachLogToggle(container.querySelector('#logToggle'), logEl, 'Historique');

  render();
}
