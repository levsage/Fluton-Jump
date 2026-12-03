import { el, fmt, clear, toast } from './dom.js';
import { levelFromXp } from '../services/ProfileService.js';
import { STATE } from '../core/states.js';

const LOGO_SVG = `
<svg class="logo__mark" viewBox="0 0 120 120" aria-hidden="true">
  <defs>
    <radialGradient id="flBody" cx="38%" cy="32%" r="72%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="62%" stop-color="#a8e6ff"/>
      <stop offset="100%" stop-color="#59c8ff"/>
    </radialGradient>
    <radialGradient id="flHalo" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="rgba(110,205,255,0.55)"/>
      <stop offset="100%" stop-color="rgba(110,205,255,0)"/>
    </radialGradient>
  </defs>
  <circle cx="60" cy="60" r="58" fill="url(#flHalo)"/>
  <g>
    <circle cx="60" cy="64" r="30" fill="url(#flBody)"/>
    <circle cx="46" cy="46" r="12" fill="url(#flBody)"/>
    <circle cx="76" cy="46" r="10" fill="url(#flBody)"/>
    <circle cx="34" cy="72" r="10" fill="url(#flBody)"/>
    <circle cx="86" cy="72" r="11" fill="url(#flBody)"/>
    <ellipse cx="52" cy="74" rx="4.5" ry="5.5" fill="#fff"/>
    <ellipse cx="70" cy="74" rx="4.5" ry="5.5" fill="#fff"/>
    <circle cx="52.5" cy="75" r="2.4" fill="#122040"/>
    <circle cx="70.5" cy="75" r="2.4" fill="#122040"/>
    <path d="M55 85q5 5 11 0" stroke="#122040" stroke-width="2" fill="none" stroke-linecap="round"/>
    <ellipse cx="43" cy="83" rx="3.4" ry="2.2" fill="#ffb3c9" opacity=".7"/>
    <ellipse cx="79" cy="83" rx="3.4" ry="2.2" fill="#ffb3c9" opacity=".7"/>
  </g>
</svg>`;

export class UIManager {
  constructor(game) {
    this.game = game;
    this.host = game.root.querySelector('#ui');
    this.layer = el('div', { class: 'ui-layer' });
    this.live = el('div', { class: 'ui-live' });
    this.host.append(this.live, this.layer);
    this.current = null;
  }

  render(state) {
    clear(this.layer);
    clear(this.live);
    this.current = state;
    switch (state) {
      case STATE.MENU:
        this.layer.append(this.menuScreen());
        break;
      case STATE.PLAYING:
        this.live.append(this.liveChrome());
        break;
      case STATE.PAUSED:
        this.layer.append(this.pauseScreen());
        break;
      case STATE.OVER:
        this.layer.append(this.gameOverScreen());
        break;
      case STATE.DRESSING:
        this.layer.append(this.dressingScreen());
        break;
      case STATE.LEADERBOARD:
        this.layer.append(this.leaderboardScreen());
        break;
      case STATE.HOW_TO:
        this.layer.append(this.howToScreen());
        break;
      default:
        break;
    }
    this.attachRipples();
  }

  /** Little bounce on the wallet chip when an orb lands. */
  pulseWallet() {
    this.layer.querySelectorAll('.wallet-value, .chip--wallet').forEach((node) => {
      node.classList.remove('is-pop');
      void node.offsetWidth;
      node.classList.add('is-pop');
    });
  }

  syncLive(world) {
    const s = this.live.querySelector('.live-score');
    if (s) s.textContent = fmt.int(world.score);
  }

  attachRipples() {
    this.layer.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('pointerdown', () => btn.classList.add('is-press'));
      btn.addEventListener('pointerup', () => btn.classList.remove('is-press'));
      btn.addEventListener('pointerleave', () => btn.classList.remove('is-press'));
    });
  }

  // --- shared pieces ------------------------------------------------------
  topBar({ title, onBack }) {
    return el('div', { class: 'topbar' }, [
      el('button', {
        class: 'icon-btn',
        'aria-label': 'Back to menu',
        onClick: onBack,
        html: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      }),
      el('h2', { class: 'topbar__title' }, title),
      el('div', { class: 'topbar__spacer' }),
    ]);
  }

  walletChip() {
    return el('span', { class: 'chip chip--wallet' }, [
      el('i', { class: 'dot dot--orb' }),
      el('span', { class: 'wallet-value' }, fmt.int(this.game.wallet.balance)),
    ]);
  }

  liveChrome() {
    return el('div', { class: 'live-chrome' });
  }

  // --- menu ---------------------------------------------------------------
  menuScreen() {
    const game = this.game;
    const profile = game.profile;
    const lvl = levelFromXp(profile.profile.xp);
    const nameInput = el('input', {
      class: 'name-input',
      type: 'text',
      maxlength: '14',
      value: profile.name,
      'aria-label': 'Player name',
      spellcheck: 'false',
      autocomplete: 'off',
    });
    nameInput.addEventListener('change', () => game.setName(nameInput.value));
    nameInput.addEventListener('blur', () => {
      nameInput.value = profile.name;
    });

    return el('section', { class: 'screen screen--menu' }, [
      el('div', { class: 'menu-hero' }, [
        el('div', { class: 'logo' }, [
          el('div', { class: 'logo__mark-wrap', html: LOGO_SVG }),
          el('h1', { class: 'logo__title' }, [
            el('span', null, 'Fluton'),
            el('span', { class: 'logo__title-2' }, 'Jump'),
          ]),
          el('p', { class: 'logo__tag' }, 'Bounce the endless sky.'),
        ]),
      ]),

      el('div', { class: 'card menu-card' }, [
        el('div', { class: 'player-row' }, [
          el('div', { class: 'avatar' }, [el('span', { class: 'avatar__puff' })]),
          el('div', { class: 'player-row__body' }, [
            nameInput,
            el('div', { class: 'level-line' }, [
              el('span', { class: 'level-pill' }, `LV ${lvl.level}`),
              el('div', { class: 'xp' }, [
                el('i', { style: { width: `${Math.round(lvl.progress * 100)}%` } }),
              ]),
              el('span', { class: 'xp-label' }, `${lvl.into}/${lvl.need} XP`),
            ]),
          ]),
          this.walletChip(),
        ]),
        el('div', { class: 'menu-stats' }, [
          this.statTile('BEST SCORE', fmt.int(profile.best)),
          this.statTile('BEST ALT', fmt.metres(profile.profile.bestMetres)),
          this.statTile('RUNS', fmt.int(profile.profile.runs)),
        ]),
        el('button', { class: 'btn btn--primary btn--hero', onClick: () => game.startRun() }, [
          el('span', {
            class: 'btn__play',
            html: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M8 5.5v13l11-6.5-11-6.5Z" fill="currentColor"/></svg>',
          }),
          'PLAY',
        ]),
        el('div', { class: 'menu-actions' }, [
          this.tileBtn(
            'Dressing Room',
            'Spend orbs on skins',
            'dressing',
            () => game.openDressingRoom(),
            '👕',
          ),
          this.tileBtn('Leaderboard', 'Top 20 local runs', 'board', () => game.openLeaderboard(), '🏆'),
          this.tileBtn('How to play', 'Controls & tips', 'howto', () => game.openHowTo(), '❔'),
        ]),
        el('div', { class: 'toggle-row' }, [
          this.toggle('Music', game.settings.get('music'), (v) => {
            game.settings.set('music', v);
            game.audio.setMusic(v);
          }),
          this.toggle('Sound', game.settings.get('sfx'), (v) => {
            game.settings.set('sfx', v);
            game.audio.setSfx(v);
          }),
        ]),
      ]),

      el('p', { class: 'footnote' }, 'Arrow keys / A-D to move · Space to shoot · P to pause'),
    ]);
  }

  statTile(label, value) {
    return el('div', { class: 'stat-tile' }, [
      el('span', { class: 'stat-tile__label' }, label),
      el('span', { class: 'stat-tile__value' }, value),
    ]);
  }

  tileBtn(title, sub, kind, onClick, glyph) {
    return el('button', { class: `tile tile--${kind}`, onClick }, [
      el('span', { class: 'tile__glyph' }, glyph),
      el('span', { class: 'tile__text' }, [
        el('span', { class: 'tile__title' }, title),
        el('span', { class: 'tile__sub' }, sub),
      ]),
    ]);
  }

  toggle(label, value, onChange) {
    const btn = el(
      'button',
      {
        class: `toggle ${value ? 'is-on' : ''}`,
        role: 'switch',
        'aria-checked': String(!!value),
        'aria-label': label,
        onClick: () => {
          const next = !btn.classList.contains('is-on');
          btn.classList.toggle('is-on', next);
          btn.setAttribute('aria-checked', String(next));
          onChange(next);
        },
      },
      [el('span', { class: 'toggle__knob' })],
    );
    return el('div', { class: 'toggle-wrap' }, [el('span', { class: 'toggle__label' }, label), btn]);
  }

  // --- pause --------------------------------------------------------------
  pauseScreen() {
    const game = this.game;
    return el('section', { class: 'screen screen--overlay' }, [
      el('div', { class: 'card card--sheet' }, [
        el('h2', { class: 'sheet-title' }, 'Paused'),
        el('p', { class: 'sheet-sub' }, 'Catch your breath. The sky waits.'),
        el('div', { class: 'stack' }, [
          el('button', { class: 'btn btn--primary', onClick: () => game.resume() }, 'Resume'),
          el('button', { class: 'btn', onClick: () => game.startRun() }, 'Restart run'),
          el('button', { class: 'btn btn--ghost', onClick: () => game.quitToMenu() }, 'Quit to menu'),
        ]),
      ]),
    ]);
  }

  // --- game over ----------------------------------------------------------
  gameOverScreen() {
    const game = this.game;
    const run = game.lastRun ?? { score: 0, metres: 0, orbs: 0, rank: null };
    const newBest = !!run.newBest;
    return el('section', { class: 'screen screen--overlay screen--over' }, [
      el(
        'p',
        { class: 'over-headline' },
        newBest ? 'A new personal best' : `${fmt.metres(run.metres)} climbed`,
      ),
      el('div', { class: `card card--sheet ${newBest ? 'card--celebrate' : ''}` }, [
        el(
          'p',
          { class: 'over-kicker' },
          run.reason === 'mite' ? 'The mites got you' : 'You fell out of the sky',
        ),
        el('h2', { class: 'sheet-title sheet-title--big' }, newBest ? 'New best!' : 'Run over'),
        el('div', { class: 'over-score' }, [
          el('span', { class: 'over-score__label' }, 'SCORE'),
          el('strong', null, fmt.int(run.score)),
        ]),
        el('div', { class: 'result-grid' }, [
          this.resultCell('Altitude', fmt.metres(run.metres)),
          this.resultCell('Flutons', fmt.int(run.orbs)),
          this.resultCell('Mites', fmt.int(run.mites ?? 0)),
          this.resultCell('Rank', run.rank ? `#${run.rank}` : '—'),
        ]),
        el('div', { class: 'xp-result' }, [
          el('div', { class: 'level-line' }, [
            el('span', { class: 'level-pill' }, `LV ${run.level ?? 1}`),
            el('div', { class: 'xp' }, [
              el('i', { style: { width: `${Math.round((run.xp?.progress ?? 0) * 100)}%` } }),
            ]),
            el(
              'span',
              { class: 'xp-label' },
              run.levelsGained > 0 ? `LEVEL UP ×${run.levelsGained}` : 'XP gained',
            ),
          ]),
        ]),
        el('div', { class: 'stack' }, [
          el('button', { class: 'btn btn--primary', onClick: () => game.startRun() }, 'Jump again'),
          el('div', { class: 'btn-row' }, [
            el('button', { class: 'btn btn--ghost', onClick: () => game.openLeaderboard() }, 'Leaderboard'),
            el('button', { class: 'btn btn--ghost', onClick: () => game.quitToMenu() }, 'Menu'),
          ]),
        ]),
      ]),
    ]);
  }

  resultCell(label, value) {
    return el('div', { class: 'result-cell' }, [
      el('span', { class: 'result-cell__label' }, label),
      el('span', { class: 'result-cell__value' }, value),
    ]);
  }

  // --- dressing room ------------------------------------------------------
  dressingScreen() {
    const game = this.game;
    const grid = el('div', { class: 'skin-grid' });

    const refresh = () => {
      clear(grid);
      const walletEl = this.layer.querySelector('.wallet-value');
      if (walletEl) walletEl.textContent = fmt.int(game.wallet.balance);
      for (const item of game.skins.list()) {
        const buyable = !item.owned && game.wallet.balance >= item.price;
        const card = el(
          'div',
          {
            class: `skin-card ${item.active ? 'is-active' : ''} ${item.owned ? 'is-owned' : ''}`,
            style: { '--s1': item.swatches[0], '--s2': item.swatches[1], '--s3': item.swatches[2] },
          },
          [
            el('div', { class: 'skin-preview' }, [
              el('span', { class: 'skin-puff' }),
              item.active ? el('span', { class: 'skin-badge' }, 'Equipped') : null,
            ]),
            el('div', { class: 'skin-body' }, [
              el('h3', { class: 'skin-name' }, item.name),
              el('p', { class: 'skin-blurb' }, item.blurb),
            ]),
            el(
              'button',
              {
                class: `btn btn--skin ${item.active ? 'is-current' : buyable || item.owned ? '' : 'is-locked'}`,
                disabled: item.active ? '' : null,
                onClick: () => {
                  const res = game.buyOrEquipSkin(item.id);
                  if (res.ok) {
                    toast(res.equipped ? `${item.name} equipped` : `${item.name} unlocked!`, 1400);
                    refresh();
                  } else if (res.reason === 'funds') {
                    toast(`Need ${item.price - game.wallet.balance} more flutons`, 1700);
                  }
                },
              },
              item.active ? 'Equipped' : item.owned ? 'Equip' : `${item.price} ✦`,
            ),
          ],
        );
        grid.append(card);
      }
    };
    refresh();

    return el('section', { class: 'screen screen--panel' }, [
      this.topBar({ title: 'Dressing Room', onBack: () => game.backToMenu() }),
      el('div', { class: 'panel-head' }, [
        el('p', { class: 'panel-sub' }, 'Every run earns flutons. Spend them on a new look.'),
        this.walletChip(),
      ]),
      grid,
    ]);
  }

  // --- leaderboard --------------------------------------------------------
  leaderboardScreen() {
    const game = this.game;
    const rows = game.leaderboard.top(20);
    const list = el('ol', { class: 'board' });

    if (rows.length === 0) {
      list.append(el('li', { class: 'board__empty' }, 'No runs yet — be the first puff on the board.'));
    }
    rows.forEach((r, i) => {
      const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}`;
      list.append(
        el('li', { class: `board__row ${i < 3 ? `board__row--p${i + 1}` : ''}` }, [
          el('span', { class: 'board__rank' }, medal),
          el('span', { class: `board__avatar skin-${r.skin}` }),
          el('span', { class: 'board__who' }, [
            el('span', { class: 'board__name' }, r.name),
            el('span', { class: 'board__meta' }, [
              `LV ${r.level}`,
              `· ${fmt.metres(r.metres)}`,
              `· ${fmt.date(r.date)}`,
            ]),
          ]),
          el('span', { class: 'board__score' }, fmt.int(r.score)),
        ]),
      );
    });

    const clearBtn = el(
      'button',
      {
        class: 'btn btn--ghost btn--danger',
        onClick: () => {
          game.leaderboard.clear();
          game.audio.play('ui');
          game.setState(STATE.LEADERBOARD);
          toast('Local leaderboard cleared');
        },
      },
      'Clear local board',
    );

    return el('section', { class: 'screen screen--panel' }, [
      this.topBar({ title: 'Leaderboard', onBack: () => game.backToMenu() }),
      el('div', { class: 'panel-head' }, [
        el('p', { class: 'panel-sub' }, 'Your top 20 runs, stored on this device.'),
      ]),
      list,
      rows.length ? clearBtn : null,
    ]);
  }

  // --- how to play --------------------------------------------------------
  howToScreen() {
    const game = this.game;
    const row = (keys, label) =>
      el('div', { class: 'howto-row' }, [
        el('span', { class: 'keys' }, keys),
        el('span', { class: 'howto-label' }, label),
      ]);

    return el('section', { class: 'screen screen--panel' }, [
      this.topBar({ title: 'How to play', onBack: () => game.backToMenu() }),
      el('div', { class: 'howto' }, [
        el(
          'p',
          { class: 'howto-lead' },
          'Climb as high as you can. There is no finish line — only your next best.',
        ),
        el('div', { class: 'howto-card' }, [
          el('h3', null, 'Controls'),
          row(['←', '→', 'A', 'D'], 'Drift left and right'),
          row(['Space', '↑', 'W'], 'Shoot an energy bolt'),
          row(['P', 'Esc'], 'Pause'),
          el('p', { class: 'howto-note' }, 'On touch, hold the ◀ ▶ pads. Tap ⚡ to shoot.'),
        ]),
        el('div', { class: 'howto-card' }, [
          el('h3', null, 'What you will meet'),
          el('ul', { class: 'legend' }, [
            el('li', null, [
              el('i', { class: 'legend__swatch swatch--normal' }),
              'Cloud platform — bounce forever',
            ]),
            el('li', null, [
              el('i', { class: 'legend__swatch swatch--moving' }),
              'Drifter — slides side to side',
            ]),
            el('li', null, [
              el('i', { class: 'legend__swatch swatch--breaking' }),
              'Cracked — crumbles after one bounce',
            ]),
            el('li', null, [
              el('i', { class: 'legend__swatch swatch--vanish' }),
              'Mirage — vanishes on contact',
            ]),
            el('li', null, [el('i', { class: 'legend__swatch swatch--spring' }), 'Boing pad — super jump']),
            el('li', null, [el('i', { class: 'legend__swatch swatch--orb' }), 'Fluton — score + currency']),
            el('li', null, [
              el('i', { class: 'legend__swatch swatch--mite' }),
              'Soot mite — stomp it or shoot it',
            ]),
            el('li', null, [
              el('i', { class: 'legend__swatch swatch--power' }),
              'Power-up — jetpack, magnet, shield, float',
            ]),
          ]),
        ]),
        el('div', { class: 'howto-card' }, [
          el('h3', null, 'Tips'),
          el('ul', { class: 'tips' }, [
            el('li', null, 'Landing on a mite pops you back up — stomp to gain height and points.'),
            el('li', null, 'Shoot early: one bolt clears the lane above you.'),
            el('li', null, 'Save the jetpack for a wall of mites, not for a quick boost.'),
            el('li', null, 'Magnet plus an orb cluster is the fastest way to fund a skin.'),
          ]),
        ]),
        el('button', { class: 'btn btn--primary', onClick: () => game.startRun() }, 'Got it — jump!'),
      ]),
    ]);
  }
}
