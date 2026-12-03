import { Game } from './core/Game.js';
import { registerServiceWorker } from './services/serviceWorker.js';

/** Boot the game once the DOM is ready. */
function boot() {
  const root = document.getElementById('app');
  if (!root) throw new Error('Missing #app root');

  try {
    const game = new Game(root);
    window.__fluton = game; // handy for debugging & automated smoke tests
    document.documentElement.classList.add('is-ready');
    registerServiceWorker();

    // Unlock audio on the first real gesture (browser autoplay policy).
    const unlock = () => {
      game.audio.unlock();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
  } catch (err) {
    console.error('[Fluton Jump] boot failed', err);
    const msg = document.createElement('div');
    msg.className = 'noscript';
    msg.textContent = 'Fluton Jump could not start. Please reload the page.';
    root.append(msg);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
