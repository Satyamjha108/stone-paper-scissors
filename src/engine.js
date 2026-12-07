/**
 * Stone Paper Scissors Royale Engine & Markov Pattern Predictor AI.
 * Supports Classic 3-Move and Elemental 5-Move variants,
 * plus 2P Pass & Play, Tactical Power Cards, and Endless Survival.
 */

export const MOVES_CLASSIC = ['stone', 'paper', 'scissors'];
export const MOVES_ELEMENTAL = ['stone', 'paper', 'scissors', 'flame', 'wave'];

export const MOVE_META = {
  stone: { id: 'stone', name: 'Stone', key: '1', emoji: '🪨', accent: '#38bdf8' },
  paper: { id: 'paper', name: 'Paper', key: '2', emoji: '📜', accent: '#f8fafc' },
  scissors: { id: 'scissors', name: 'Scissors', key: '3', emoji: '✂️', accent: '#fb7185' },
  flame: { id: 'flame', name: 'Flame', key: '4', emoji: '🔥', accent: '#f97316' },
  wave: { id: 'wave', name: 'Wave', key: '5', emoji: '🌊', accent: '#22d3ee' }
};

/**
 * Beats matrix: BEATS[winner][loser] = crisp action verb.
 * Classic 3: Stone > Scissors, Paper > Stone, Scissors > Paper.
 * Elemental 5: Balanced 2-win / 2-loss tournament graph:
 *   Stone    > Scissors, Flame
 *   Paper    > Stone, Wave
 *   Scissors > Paper, Wave
 *   Flame    > Paper, Scissors
 *   Wave     > Stone, Flame
 */
export const BEATS = {
  stone: { scissors: 'crushes', flame: 'smothers' },
  paper: { stone: 'wraps', wave: 'absorbs' },
  scissors: { paper: 'cuts', wave: 'parts' },
  flame: { paper: 'scorches', scissors: 'melts' },
  wave: { stone: 'erodes', flame: 'extinguishes' }
};

export function evaluateClash(p1Move, p2Move) {
  if (p1Move === p2Move) {
    return { winner: 0, verb: 'mirrors', text: 'Draw — Same Sign!' };
  }
  if (BEATS[p1Move]?.[p2Move]) {
    const verb = BEATS[p1Move][p2Move];
    return {
      winner: 1,
      verb,
      text: `${MOVE_META[p1Move].name} ${verb} ${MOVE_META[p2Move].name}`
    };
  }
  const verb = BEATS[p2Move]?.[p1Move] || 'defeats';
  return {
    winner: 2,
    verb,
    text: `${MOVE_META[p2Move].name} ${verb} ${MOVE_META[p1Move].name}`
  };
}

export class RPSEngine {
  constructor(config = {}) {
    this.configure(config);
  }

  configure({
    mode = 'bo5',
    opponent = 'tactician',
    variant = 'classic',
    powerCards = true,
    p1Name = 'You',
    p2Name = ''
  } = {}) {
    this.mode = ['bo3', 'bo5', 'bo7', 'endless'].includes(mode) ? mode : 'bo5';
    this.opponent = ['rookie', 'tactician', 'grandmaster', 'p2'].includes(opponent) ? opponent : 'tactician';
    this.variant = variant === 'elemental' ? 'elemental' : 'classic';
    this.powerCardsEnabled = Boolean(powerCards);

    const botTitles = {
      rookie: 'Rookie Bot',
      tactician: 'Tactician AI',
      grandmaster: 'Grandmaster AI',
      p2: 'Player 2'
    };

    this.p1Name = (p1Name || 'You').trim().slice(0, 14) || 'You';
    this.p2Name = (p2Name || botTitles[this.opponent]).trim().slice(0, 14) || botTitles[this.opponent];

    this.targetWins = this.mode === 'bo3' ? 2 : this.mode === 'bo5' ? 3 : this.mode === 'bo7' ? 4 : Infinity;
    this.moves = this.variant === 'elemental' ? MOVES_ELEMENTAL : MOVES_CLASSIC;

    this.reset();
  }

  reset() {
    this.scores = [0, 0];
    this.streaks = [0, 0];
    this.bestStreak = 0;
    this.ties = 0;
    this.round = 0;
    this.phase = 'WAIT_PICK';
    this.winner = 0;
    this.history = [];
    this.p1Pick = null;
    this.p1Cards = {
      shield: this.powerCardsEnabled ? 1 : 0,
      surge: this.powerCardsEnabled ? 1 : 0
    };
    this.p1ThrowCounts = Object.fromEntries(this.moves.map((m) => [m, 0]));
    this.transitions = new Map();
    this.aiConfidence = 0;
  }

  recordP1Move(move) {
    if (this.history.length > 0) {
      const prev = this.history[this.history.length - 1].p1;
      if (!this.transitions.has(prev)) {
        this.transitions.set(prev, new Map());
      }
      const row = this.transitions.get(prev);
      row.set(move, (row.get(move) || 0) + 1);
    }
    this.p1ThrowCounts[move] = (this.p1ThrowCounts[move] || 0) + 1;
  }

  chooseAIMove() {
    const pool = this.moves;
    const countersFor = (predicted) => pool.filter((m) => Boolean(BEATS[m]?.[predicted]));

    if (this.opponent === 'rookie' || this.history.length < 2) {
      this.aiConfidence = 20;
      return pool[Math.floor(Math.random() * pool.length)];
    }

    const lastRound = this.history[this.history.length - 1];
    const transitionRow = this.transitions.get(lastRound.p1);
    let predictedMove = null;
    let confidence = 34;

    // Tactician uses 1st-order Markov transition frequency from Player 1's previous move
    if (transitionRow && transitionRow.size > 0) {
      let total = 0;
      let topCount = 0;
      for (const [mv, count] of transitionRow.entries()) {
        total += count;
        if (count > topCount) {
          topCount = count;
          predictedMove = mv;
        }
      }
      if (total > 0) {
        confidence = Math.min(92, Math.round((topCount / total) * 100));
      }
    }

    // Grandmaster blends Markov chain + Win-Stay / Lose-Shift + overall bias
    if (this.opponent === 'grandmaster') {
      if (lastRound.winner === 1 && Math.random() < 0.6) {
        // Players often repeat winning throws
        predictedMove = lastRound.p1;
        confidence = Math.max(confidence, 68);
      } else if (!predictedMove) {
        let maxFreq = -1;
        for (const m of pool) {
          if ((this.p1ThrowCounts[m] || 0) > maxFreq) {
            maxFreq = this.p1ThrowCounts[m] || 0;
            predictedMove = m;
          }
        }
      }
      // Small unpredictability factor to avoid getting exploited
      if (Math.random() < 0.14) {
        predictedMove = pool[Math.floor(Math.random() * pool.length)];
      }
    } else if (Math.random() < 0.28 || !predictedMove) {
      this.aiConfidence = 32;
      return pool[Math.floor(Math.random() * pool.length)];
    }

    this.aiConfidence = confidence;
    const counters = countersFor(predictedMove);
    return counters[Math.floor(Math.random() * counters.length)];
  }

  resolveRound(p1Move, p2Move, { useShield = false, useSurge = false } = {}) {
    if (!this.moves.includes(p1Move) || !this.moves.includes(p2Move)) return null;
    this.round += 1;

    const evalRes = evaluateClash(p1Move, p2Move);
    this.recordP1Move(p1Move);

    let shieldedLoss = false;
    let surgedWin = false;
    let p1Delta = 0;
    let p2Delta = 0;

    let actualShield = false;
    let actualSurge = false;
    if (this.powerCardsEnabled && useShield && this.p1Cards.shield > 0) {
      this.p1Cards.shield -= 1;
      actualShield = true;
    }
    if (this.powerCardsEnabled && useSurge && this.p1Cards.surge > 0) {
      this.p1Cards.surge -= 1;
      actualSurge = true;
    }

    if (evalRes.winner === 1) {
      p1Delta = actualSurge ? 2 : 1;
      surgedWin = actualSurge;
      this.scores[0] += p1Delta;
      this.streaks[0] += 1;
      this.streaks[1] = 0;
      this.bestStreak = Math.max(this.bestStreak, this.streaks[0]);
    } else if (evalRes.winner === 2) {
      if (actualShield) {
        shieldedLoss = true;
        this.ties += 1;
      } else {
        p2Delta = 1;
        this.scores[1] += 1;
        this.streaks[1] += 1;
        this.streaks[0] = 0;
      }
    } else {
      this.ties += 1;
    }

    let matchOver = false;
    if (this.mode === 'endless') {
      if (evalRes.winner === 2 && !shieldedLoss) {
        matchOver = true;
        this.winner = 2;
        this.phase = 'GAME_OVER';
      }
    } else if (this.scores[0] >= this.targetWins) {
      matchOver = true;
      this.winner = 1;
      this.phase = 'GAME_OVER';
    } else if (this.scores[1] >= this.targetWins) {
      matchOver = true;
      this.winner = 2;
      this.phase = 'GAME_OVER';
    }

    const entry = {
      round: this.round,
      p1: p1Move,
      p2: p2Move,
      winner: shieldedLoss ? 0 : evalRes.winner,
      rawWinner: evalRes.winner,
      shieldedLoss,
      surgedWin,
      text: shieldedLoss ? `🛡️ Shield negated ${evalRes.text}!` : surgedWin ? `⚡ 2× Surge! ${evalRes.text}!` : evalRes.text
    };
    this.history.push(entry);

    return {
      ...entry,
      p1Delta,
      p2Delta,
      matchOver,
      matchWinner: this.winner
    };
  }
}
