import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateClash, RPSEngine, MOVES_ELEMENTAL } from '../src/engine.js';

describe('RPSEngine', () => {
  it('resolves classic and elemental 5-move clashes accurately', () => {
    assert.equal(evaluateClash('stone', 'scissors').winner, 1);
    assert.equal(evaluateClash('paper', 'stone').winner, 1);
    assert.equal(evaluateClash('flame', 'paper').winner, 1);
    assert.equal(evaluateClash('wave', 'flame').winner, 1);
    assert.equal(evaluateClash('stone', 'stone').winner, 0);
  });

  it('supports elemental 5-move mode and Markov prediction', () => {
    const engine = new RPSEngine({ variant: 'elemental', opponent: 'tactician', mode: 'bo5' });
    assert.deepEqual(engine.moves, MOVES_ELEMENTAL);
    const res = engine.resolveRound('flame', 'paper', { useShield: false, useSurge: false });
    assert.equal(res.winner, 1);
    assert.equal(engine.scores[0], 1);
  });
});
