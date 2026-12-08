import { afterEach, describe, expect, it } from 'vitest';
import { gameState } from '../../src/systems/GameState';
import { allLevels } from '../../src/levels/worlds';
import { validateLevel } from '../../src/utils/validateLevel';
afterEach(() => gameState.reset());
describe('Glitch Protocol', () => {
  it('registers four valid stages', () => {
    const levels = allLevels();
    expect(levels.map(level => level.id)).toEqual(['1-1','1-2','1-3','1-4']);
    for (const level of levels) expect(validateLevel(level).errors).toEqual([]);
    expect(levels.slice(2).map(level => level.requiredCoins)).toEqual([5,8]);
  });
  it('rolls back attempt rewards without restoring lost lives', () => {
    gameState.startRun('1-1');
    gameState.addCoin();
    gameState.startLevel('1-2');
    gameState.addCoin();
    gameState.addScore(100);
    gameState.loseLife();
    gameState.startLevel('1-2');
    expect([gameState.coins,gameState.score,gameState.levelCoins,gameState.lives]).toEqual([1,10,0,2]);
  });
});
