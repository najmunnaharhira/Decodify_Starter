import { expect, test, type Page } from '@playwright/test';

async function startStage(page: Page, stage: number) {
  await page.goto('/');
  await page.waitForFunction(() => (window as any).__DECODIFY__?.scene.isActive('Title'));
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => (window as any).__DECODIFY__?.scene.isActive('LevelSelect'));
  await page.keyboard.press('u');
  await page.waitForFunction(() => {
    const scene = (window as any).__DECODIFY__.scene.getScene('LevelSelect');
    return scene.cards.length === 4 && scene.cards.every((card: any) => !card.locked);
  });
  await page.keyboard.press(String(stage));
  await page.waitForFunction((id) => {
    const game = (window as any).__DECODIFY__;
    return game.scene.isActive('Game') && game.scene.getScene('Game').levelDef?.id === id;
  }, '1-' + stage);
}

for (const stage of [3,4]) {
  test('stage ' + stage + ' signal gate blocks and unlocks', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/llm/v1/chat/completions', route => route.fulfill({json: {choices: []}}));
    await startStage(page, stage);
    await page.evaluate(() => {
      const s = (window as any).__DECODIFY__.scene.getScene('Game');
      s.player.body.reset(s.level.goal.x, s.level.goal.y - 30);
    });
    await page.waitForTimeout(350);
    expect(await page.evaluate(() => (window as any).__DECODIFY__.scene.isActive('Game'))).toBe(true);
    await page.evaluate(() => {
      const s = (window as any).__DECODIFY__.scene.getScene('Game');
      const coins = s.groups.coins.getChildren().slice(0, s.levelDef.requiredCoins);
      for (const coin of coins) s.handleCoin(coin);
      s.player.body.reset(s.level.goal.x, s.level.goal.y - 30);
    });
    await page.waitForFunction(() => (window as any).__DECODIFY__.scene.isActive('Result'));
    expect(await page.evaluate(() => (window as any).__DECODIFY__.scene.getScene('Result').result.outcome)).toBe('complete');
    expect(errors).toEqual([]);
  });
}

for (const online of [true,false]) {
  test('NPC uses ' + (online ? 'validated mock AI' : 'authored fallback on invalid response'), async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    const lines = ['Mock guide: five signals.', 'Watch the sentinel.', 'Keep moving.'];
    let called = 0;
    await page.route('**/llm/v1/chat/completions', async route => {
      called++;
      await route.fulfill({ json: { choices: [{ message: { content: online ? JSON.stringify(lines) : 'invalid JSON' } }] } });
    });
    await startStage(page, 3);
    await page.evaluate(() => {
      const s = (window as any).__DECODIFY__.scene.getScene('Game');
      const npc = s.groups.npcs.getChildren()[0];
      s.player.body.reset(npc.x,npc.y);
    });
    await expect.poll(() => called).toBe(1);
    await expect.poll(() => page.evaluate(() => {
      const game = (window as any).__DECODIFY__;
      const npc = game.scene.getScene('Game').groups.npcs.getChildren()[0];
      return npc.lines[0];
    })).toBe(online ? lines[0] : 'Collect five signals to unlock the exit.');
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => (window as any).__DECODIFY__.scene.isActive('Game'))).toBe(true);
    expect(errors).toEqual([]);
  });
}

test('network failure leaves authored NPC dialogue and controls working', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  let called = 0;
  await page.route('**/llm/v1/chat/completions', route => {
    called++;
    return route.abort('failed');
  });
  await startStage(page, 3);
  await page.evaluate(() => {
    const s = (window as any).__DECODIFY__.scene.getScene('Game');
    const npc = s.groups.npcs.getChildren()[0];
    s.player.body.reset(npc.x, npc.y);
  });
  await expect.poll(() => called).toBe(1);
  await expect.poll(() => page.evaluate(() => {
    const s = (window as any).__DECODIFY__.scene.getScene('Game');
    const npc = s.groups.npcs.getChildren()[0];
    return s.guideRequested.get(npc)?.pending;
  })).toBe(false);
  expect(await page.evaluate(() => (window as any).__DECODIFY__.scene.getScene('Game').groups.npcs.getChildren()[0].lines[0])).toBe('Collect five signals to unlock the exit.');
  const x = await page.evaluate(() => (window as any).__DECODIFY__.scene.getScene('Game').player.x);
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(300);
  await page.keyboard.up('ArrowRight');
  expect(await page.evaluate(() => (window as any).__DECODIFY__.scene.getScene('Game').player.x)).toBeGreaterThan(x + 10);
  expect(errors).toEqual([]);
});
