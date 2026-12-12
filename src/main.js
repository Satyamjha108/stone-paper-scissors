import { RPSEngine, MOVE_META } from './engine.js';
import { ArenaRenderer } from './renderer.js';
import { SoundEngine } from './audio.js';

const CAREER_KEY = 'rps_career_stats_v1';

class RPSApp {
  constructor() {
    this.engine = new RPSEngine();
    this.sound = new SoundEngine();
    this.renderer = new ArenaRenderer(
      document.getElementById('p1-stage'),
      document.getElementById('p2-stage'),
      document.getElementById('clash-zone'),
      document.getElementById('clash-callout'),
      document.getElementById('confetti-canvas')
    );

    this.moveButtonsEl = document.getElementById('move-buttons');
    this.logList = document.getElementById('turn-log');
    this.telemetryEl = document.getElementById('telemetry-bars');
    this.confidencePill = document.getElementById('ai-confidence-pill');
    this.passCurtain = document.getElementById('pass-curtain');
    this.liveRegion = document.getElementById('sr-announcer');

    this.setupDialog = document.getElementById('setup-dialog');
    this.rulesDialog = document.getElementById('rules-dialog');
    this.statsDialog = document.getElementById('stats-dialog');
    this.victoryDialog = document.getElementById('victory-dialog');

    this.speedModes = ['normal', 'fast', 'instant'];
    this.speedIndex = Number(localStorage.getItem('rps_speed_idx') || 0) % 3;
    this.armedShield = false;
    this.armedSurge = false;
    this.career = this.loadCareerStats();

    this.initIntroSplash();
    this.initTheme();
    this.bindControls();
    this.startNewMatch(this.loadSavedConfig());
  }

  initIntroSplash() {
    const splash = document.getElementById('intro-splash');
    const skipBtn = document.getElementById('intro-skip-btn');
    const dismiss = () => splash.classList.add('is-done');
    skipBtn.addEventListener('click', dismiss);
    setTimeout(dismiss, 1450);
  }

  loadCareerStats() {
    try {
      const raw = localStorage.getItem(CAREER_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore invalid storage
    }
    return { matches: 0, wins: 0, bestStreak: 0, roundsWon: 0, throws: {} };
  }

  saveCareerStats() {
    localStorage.setItem(CAREER_KEY, JSON.stringify(this.career));
  }

  initTheme() {
    const saved = localStorage.getItem('rps_theme') || 'liquid-dark';
    document.documentElement.dataset.theme = saved;
    this.updateThemeBtn(saved);
  }

  updateThemeBtn(theme) {
    const labels = {
      'liquid-dark': '☀️ Light Glass',
      'liquid-light': '👑 Royal Gold',
      'royal-gold': '🌙 Dark Glass'
    };
    document.getElementById('theme-btn').textContent = labels[theme] || '🌙 Dark Glass';
  }

  loadSavedConfig() {
    try {
      const raw = localStorage.getItem('rps_config');
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore invalid storage
    }
    return { mode: 'bo5', opponent: 'tactician', variant: 'classic', powerCards: true, p1Name: 'You', p2Name: '' };
  }

  bindControls() {
    document.getElementById('new-match-btn').addEventListener('click', () => {
      this.populateSetupForm();
      this.setupDialog.showModal();
    });

    document.getElementById('rules-btn').addEventListener('click', () => this.rulesDialog.showModal());
    document.getElementById('stats-btn').addEventListener('click', () => {
      this.renderCareerStats();
      this.statsDialog.showModal();
    });

    document.getElementById('reset-career-btn').addEventListener('click', () => {
      this.career = { matches: 0, wins: 0, bestStreak: 0, roundsWon: 0, throws: {} };
      this.saveCareerStats();
      this.renderCareerStats();
    });

    document.getElementById('mute-btn').addEventListener('click', () => {
      this.syncMuteBtn(this.sound.toggleMute());
      this.syncMusicBtn(this.sound.musicEnabled);
    });
    this.syncMuteBtn(this.sound.muted);

    document.getElementById('music-btn').addEventListener('click', () => {
      const playing = this.sound.toggleMusic();
      this.syncMusicBtn(playing);
      this.syncMuteBtn(this.sound.muted);
    });

    const speedBtn = document.getElementById('speed-btn');
    const syncSpeed = () => {
      const cur = this.speedModes[this.speedIndex];
      speedBtn.textContent = cur === 'normal' ? '▶ 1×' : cur === 'fast' ? '⚡ 2×' : '⏭ Instant';
      speedBtn.setAttribute('aria-pressed', String(this.speedIndex > 0));
    };
    syncSpeed();
    speedBtn.addEventListener('click', () => {
      this.speedIndex = (this.speedIndex + 1) % this.speedModes.length;
      localStorage.setItem('rps_speed_idx', String(this.speedIndex));
      syncSpeed();
    });

    document.getElementById('theme-btn').addEventListener('click', () => {
      const order = ['liquid-dark', 'liquid-light', 'royal-gold'];
      const cur = document.documentElement.dataset.theme || 'liquid-dark';
      const next = order[(order.indexOf(cur) + 1) % order.length];
      document.documentElement.dataset.theme = next;
      localStorage.setItem('rps_theme', next);
      this.updateThemeBtn(next);
    });

    document.getElementById('card-shield-btn').addEventListener('click', () => {
      if (this.engine.phase !== 'WAIT_PICK' || this.engine.p1Cards.shield <= 0) return;
      this.armedShield = !this.armedShield;
      this.updateHUD();
    });

    document.getElementById('card-surge-btn').addEventListener('click', () => {
      if (this.engine.phase !== 'WAIT_PICK' || this.engine.p1Cards.surge <= 0) return;
      this.armedSurge = !this.armedSurge;
      this.updateHUD();
    });

    document.getElementById('curtain-ready-btn').addEventListener('click', () => {
      this.passCurtain.hidden = true;
      this.engine.phase = 'WAIT_P2_PICK';
      this.setMoveButtonsDisabled(false);
      document.getElementById('clash-callout').textContent = `${this.engine.p2Name}: Pick secret sign!`;
    });

    document.getElementById('setup-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const config = {
        opponent: document.getElementById('setup-opponent').value,
        mode: document.getElementById('setup-mode').value,
        variant: document.getElementById('setup-variant').value,
        p1Name: document.getElementById('setup-p1-name').value.trim() || 'You',
        p2Name: document.getElementById('setup-p2-name').value.trim(),
        powerCards: document.getElementById('setup-power-cards').checked
      };
      localStorage.setItem('rps_config', JSON.stringify(config));
      this.setupDialog.close();
      this.startNewMatch(config);
    });

    document.getElementById('rematch-btn').addEventListener('click', () => {
      this.victoryDialog.close();
      this.startNewMatch(this.loadSavedConfig());
    });

    document.getElementById('victory-setup-btn').addEventListener('click', () => {
      this.victoryDialog.close();
      this.populateSetupForm();
      this.setupDialog.showModal();
    });

    [this.setupDialog, this.rulesDialog, this.statsDialog, this.victoryDialog].forEach((dlg) => {
      dlg.addEventListener('close', () => { dlg.returnValue = ''; });
    });

    document.addEventListener('keydown', (e) => {
      if (document.querySelector('dialog[open]')) return;
      if (e.target.closest('input, select, textarea')) return;

      if (!this.passCurtain.hidden && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        document.getElementById('curtain-ready-btn').click();
        return;
      }

      const k = e.key.toLowerCase();
      const keyMap = { '1': 'stone', r: 'stone', '2': 'paper', p: 'paper', '3': 'scissors', s: 'scissors', '4': 'flame', '5': 'wave' };
      if (keyMap[k] && this.engine.moves.includes(keyMap[k])) {
        e.preventDefault();
        this.handleMoveChoice(keyMap[k]);
      } else if (k === 'm') {
        this.syncMuteBtn(this.sound.toggleMute());
        this.syncMusicBtn(this.sound.musicEnabled);
      } else if (k === 'q') {
        document.getElementById('card-shield-btn').click();
      } else if (k === 'd') {
        document.getElementById('card-surge-btn').click();
      }
    });

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e, dialog) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
        let pressedOutside = false;
        dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e, dialog); });
        dialog.addEventListener('pointerup', (e) => {
          if (pressedOutside && outside(e, dialog)) dialog.close();
        });
      }
    }
  }

  syncMuteBtn(muted) {
    const btn = document.getElementById('mute-btn');
    btn.setAttribute('aria-pressed', String(muted));
    btn.textContent = muted ? '🔇' : '🔊';
  }

  syncMusicBtn(playing) {
    const btn = document.getElementById('music-btn');
    btn.setAttribute('aria-pressed', String(Boolean(playing)));
  }

  populateSetupForm() {
    document.getElementById('setup-opponent').value = this.engine.opponent;
    document.getElementById('setup-mode').value = this.engine.mode;
    document.getElementById('setup-variant').value = this.engine.variant;
    document.getElementById('setup-p1-name').value = this.engine.p1Name;
    document.getElementById('setup-p2-name').value = this.engine.opponent === 'p2' ? this.engine.p2Name : '';
    document.getElementById('setup-power-cards').checked = this.engine.powerCardsEnabled;
  }

  renderCareerStats() {
    const rate = this.career.matches > 0 ? Math.round((this.career.wins / this.career.matches) * 100) : 0;
    let topSign = '—';
    let topCount = 0;
    for (const [m, count] of Object.entries(this.career.throws || {})) {
      if (count > topCount) {
        topCount = count;
        topSign = `${MOVE_META[m]?.emoji || ''} ${MOVE_META[m]?.name || m}`;
      }
    }
    document.getElementById('stat-matches').textContent = String(this.career.matches);
    document.getElementById('stat-wins').textContent = String(this.career.wins);
    document.getElementById('stat-winrate').textContent = `${rate}%`;
    document.getElementById('stat-streak').textContent = String(this.career.bestStreak);
    document.getElementById('stat-rounds').textContent = String(this.career.roundsWon);
    document.getElementById('stat-fav').textContent = topSign;
  }

  startNewMatch(config) {
    this.engine.configure(config);
    this.armedShield = false;
    this.armedSurge = false;
    this.logList.innerHTML = '';
    this.passCurtain.hidden = true;

    const modeLabels = { bo3: 'First to 2', bo5: 'Best of 5', bo7: 'First to 4', endless: 'Endless Survival' };
    document.getElementById('mode-pill').textContent = `${modeLabels[this.engine.mode]} · ${this.engine.p2Name}`;
    document.getElementById('p1-name').textContent = this.engine.p1Name;
    document.getElementById('p2-name').textContent = this.engine.p2Name;
    document.getElementById('target-tag').textContent = modeLabels[this.engine.mode];

    this.buildMoveButtons();
    this.renderer.setIdle('Ready', this.engine.opponent === 'p2' ? 'P2 Ready' : 'AI Ready');
    document.getElementById('clash-callout').textContent = 'Pick your weapon!';
    document.getElementById('clash-callout').className = 'clash-callout';
    this.updateHUD();
  }

  buildMoveButtons() {
    this.moveButtonsEl.innerHTML = '';
    this.engine.moves.forEach((mId) => {
      const m = MOVE_META[mId];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'move-btn';
      btn.dataset.move = mId;
      btn.innerHTML = `
        <span class="move-emoji" aria-hidden="true">${m.emoji}</span>
        <span class="move-title">${m.name}</span>
        <span class="move-key">Key ${m.key}</span>`;
      btn.addEventListener('click', () => this.handleMoveChoice(mId));
      this.moveButtonsEl.appendChild(btn);
    });
  }

  setMoveButtonsDisabled(disabled) {
    this.moveButtonsEl.querySelectorAll('.move-btn').forEach((b) => { b.disabled = disabled; });
  }

  async handleMoveChoice(moveId) {
    if (this.engine.phase === 'GAME_OVER' || this.engine.phase === 'ANIMATING') return;

    if (this.engine.opponent === 'p2') {
      if (this.engine.phase === 'WAIT_PICK') {
        this.engine.p1Pick = moveId;
        this.engine.phase = 'WAIT_CURTAIN';
        this.setMoveButtonsDisabled(true);
        document.getElementById('curtain-text').textContent = `${this.engine.p1Name} locked a secret sign!`;
        this.passCurtain.hidden = false;
        return;
      }
      if (this.engine.phase === 'WAIT_P2_PICK') {
        await this.executeClash(this.engine.p1Pick, moveId);
        return;
      }
      return;
    }

    if (this.engine.phase !== 'WAIT_PICK') return;
    const p2Move = this.engine.chooseAIMove();
    await this.executeClash(moveId, p2Move);
  }

  async executeClash(p1Move, p2Move) {
    this.engine.phase = 'ANIMATING';
    this.setMoveButtonsDisabled(true);

    const useShield = this.armedShield;
    const useSurge = this.armedSurge;
    this.armedShield = false;
    this.armedSurge = false;

    await this.renderer.animateCadence(this.speedModes[this.speedIndex], (beat) => {
      this.sound.cadenceBeat(beat);
    });

    const result = this.engine.resolveRound(p1Move, p2Move, { useShield, useSurge });
    this.renderer.revealClash(result);

    if (result.shieldedLoss) {
      this.sound.shieldBlock();
    } else {
      this.sound.clashImpact(result.winner === 2 ? p2Move : p1Move, result.winner);
    }

    try {
      navigator.vibrate?.(result.winner === 1 ? 40 : result.winner === 2 ? [35, 30, 50] : 20);
    } catch {
      // ignore
    }

    this.career.throws[p1Move] = (this.career.throws[p1Move] || 0) + 1;
    if (result.winner === 1) this.career.roundsWon += 1;
    this.saveCareerStats();

    this.pushLog(`R${result.round}: ${MOVE_META[p1Move].emoji} vs ${MOVE_META[p2Move].emoji} — ${result.text}`, result.winner);
    this.liveRegion.textContent = result.text;

    if (result.matchOver) {
      this.sound.victory();
      this.recordMatchOutcome();
      this.updateHUD();
      this.showVictoryModal();
      return;
    }

    this.engine.phase = 'WAIT_PICK';
    this.setMoveButtonsDisabled(false);
    this.updateHUD();
  }

  updateHUD() {
    document.getElementById('p1-score').textContent = String(this.engine.scores[0]);
    document.getElementById('p2-score').textContent = String(this.engine.scores[1]);
    document.getElementById('round-tag').textContent = `Round ${this.engine.round + 1}`;

    const s1 = document.getElementById('p1-streak');
    const s2 = document.getElementById('p2-streak');
    s1.hidden = this.engine.streaks[0] < 2;
    s1.textContent = `🔥 ${this.engine.streaks[0]}`;
    s2.hidden = this.engine.streaks[1] < 2;
    s2.textContent = `🔥 ${this.engine.streaks[1]}`;

    const powerBar = document.getElementById('power-bar');
    powerBar.hidden = !this.engine.powerCardsEnabled || this.engine.opponent === 'p2';
    const shBtn = document.getElementById('card-shield-btn');
    const suBtn = document.getElementById('card-surge-btn');
    shBtn.disabled = this.engine.p1Cards.shield <= 0 || this.engine.phase !== 'WAIT_PICK';
    suBtn.disabled = this.engine.p1Cards.surge <= 0 || this.engine.phase !== 'WAIT_PICK';
    shBtn.setAttribute('aria-pressed', String(this.armedShield));
    suBtn.setAttribute('aria-pressed', String(this.armedSurge));
    shBtn.textContent = `🛡️ Shield (${this.engine.p1Cards.shield})`;
    suBtn.textContent = `⚡ 2× Surge (${this.engine.p1Cards.surge})`;

    this.confidencePill.textContent = this.engine.opponent === 'p2'
      ? '2P Mode'
      : `AI Read: ${this.engine.aiConfidence}%`;

    const totalThrows = Object.values(this.engine.p1ThrowCounts).reduce((a, b) => a + b, 0);
    this.telemetryEl.innerHTML = this.engine.moves.map((mId) => {
      const m = MOVE_META[mId];
      const count = this.engine.p1ThrowCounts[mId] || 0;
      const pct = totalThrows > 0 ? Math.round((count / totalThrows) * 100) : 0;
      return `
        <div class="tel-row">
          <span>${m.emoji} ${m.name}</span>
          <div class="tel-track"><div class="tel-fill" style="width:${pct}%"></div></div>
          <span class="tel-val">${pct}%</span>
        </div>`;
    }).join('');
  }

  pushLog(text, winner) {
    const li = document.createElement('li');
    li.className = `log-item ${winner === 1 ? 'log-win' : winner === 2 ? 'log-loss' : 'log-tie'}`;
    li.textContent = text;
    this.logList.prepend(li);
    while (this.logList.children.length > 20) {
      this.logList.lastElementChild.remove();
    }
  }

  recordMatchOutcome() {
    this.career.matches += 1;
    if (this.engine.winner === 1) this.career.wins += 1;
    this.career.bestStreak = Math.max(this.career.bestStreak, this.engine.bestStreak);
    this.saveCareerStats();
  }

  showVictoryModal() {
    this.renderer.launchConfetti();
    const isP1Win = this.engine.winner === 1;
    const headline = this.engine.mode === 'endless'
      ? `Survival Ended — ${this.engine.scores[0]} Wins!`
      : isP1Win ? `${this.engine.p1Name} Wins the Duel!` : `${this.engine.p2Name} Wins the Duel!`;
    document.getElementById('victory-headline').textContent = headline;
    document.getElementById('victory-summary').textContent =
      `Final Score: ${this.engine.scores[0]} – ${this.engine.scores[1]} · Ties: ${this.engine.ties} · Best Streak: ${this.engine.bestStreak}`;
    this.victoryDialog.showModal();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.rpsApp = new RPSApp();
});
