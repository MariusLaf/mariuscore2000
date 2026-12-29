import { IS_BETA } from './beta-storage.js';
import './shell.css';
import { renderHome } from './home.js';
import { markPlayed } from './prefs.js';

const manifestModules = import.meta.glob('../games/*/manifest.js', { eager: true });
const games = Object.values(manifestModules)
  .map((mod) => mod.default)
  .sort((a, b) => a.name.localeCompare(b.name, 'fr'));

const root = document.getElementById('app');
let activeGame = null;
let activeGameContainer = null;

function parseRoute() {
  const hash = window.location.hash.replace(/^#\/?/, '');
  if (hash.startsWith('game/')) {
    return { name: 'game', gameId: hash.slice('game/'.length) };
  }
  return { name: 'home' };
}

// Keep the screen awake while a game is open (scoreboards sit idle between rounds).
let wakeLock = null;
async function setWakeLock(on) {
  try {
    if (!on) {
      if (wakeLock) await wakeLock.release();
      wakeLock = null;
    } else if ('wakeLock' in navigator && !wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    }
  } catch (e) { /* unsupported or denied: ignore */ }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && activeGame) setWakeLock(true);
});

function goHome() {
  window.location.hash = '#/';
}

async function render() {
  if (activeGame && typeof activeGame.unmount === 'function' && activeGameContainer) {
    activeGame.unmount(activeGameContainer);
  }
  activeGame = null;
  activeGameContainer = null;
  root.innerHTML = '';
  setWakeLock(false);

  const route = parseRoute();

  if (route.name === 'home') {
    document.title = IS_BETA ? 'MariuScore Bêta' : 'MariuScore2000';
    // Un jeu en bêta (manifest.beta) reste jouable via son lien direct #/game/<id>
    // mais n'apparaît pas sur la grille publique.
    renderHome(root, games.filter((g) => !g.beta), (gameId) => {
      window.location.hash = `#/game/${gameId}`;
    });
    return;
  }

  const manifest = games.find((g) => g.id === route.gameId);
  if (!manifest) {
    goHome();
    return;
  }

  document.title = `${manifest.name} — MariuScore2000`;
  markPlayed(manifest.id);

  const backBar = document.createElement('div');
  backBar.className = 'game-back-bar';
  const backBtn = document.createElement('button');
  backBtn.type = 'button';
  backBtn.className = 'back-btn';
  backBtn.textContent = '← Accueil';
  backBtn.addEventListener('click', goHome);
  backBar.appendChild(backBtn);

  const gameContainer = document.createElement('div');
  gameContainer.className = `game-screen game-root game-${manifest.id}`;

  root.appendChild(backBar);
  root.appendChild(gameContainer);

  activeGame = manifest;
  setWakeLock(true);
  activeGameContainer = gameContainer;

  await manifest.mount(gameContainer);
}

window.addEventListener('hashchange', render);
render();
